import { create } from 'zustand';

import {
  DEFAULT_FOCUS_SETTINGS,
  buildFocusSession,
  calculateRemainingSeconds,
  clampBreakMinutes,
  clampFocusMinutes,
  computeElapsedSeconds,
  computeEndTimestamp,
  createIdleTimerState,
} from '@/features/focus/focus.service';
import type {
  FocusSession,
  FocusSettings,
  PersistedTimerState,
  TimerMode,
} from '@/features/focus/focus.types';
import { STORAGE_KEYS, readJson, writeJson } from '@/storage/storage';
import { nowIso } from '@/utils/date';

interface FocusStoreState {
  sessions: FocusSession[];
  settings: FocusSettings;
  timer: PersistedTimerState;
  lastCompletedMode: TimerMode | null;
  isHydrated: boolean;
  isLoading: boolean;
  storageError: string | null;
  hydrate: () => Promise<void>;
  setFocusDuration: (minutes: number) => Promise<void>;
  setShortBreakDuration: (minutes: number) => Promise<void>;
  setTimerTask: (taskId?: string) => Promise<void>;
  startTimer: (taskId?: string, nowMs?: number) => Promise<void>;
  pauseTimer: (nowMs?: number) => Promise<void>;
  resumeTimer: (nowMs?: number) => Promise<void>;
  syncTimer: (nowMs?: number) => Promise<{ completed: boolean; mode?: TimerMode }>;
  completeEarly: (nowMs?: number) => Promise<void>;
  cancelTimer: (nowMs?: number) => Promise<void>;
  startShortBreak: (durationMinutes?: number, nowMs?: number) => Promise<void>;
  prepareMode: (mode: TimerMode) => Promise<void>;
  dismissCompletionPrompt: () => Promise<void>;
  clearStorageError: () => void;
}

async function persistSessions(
  sessions: FocusSession[],
  setError: (error: string | null) => void,
): Promise<void> {
  const result = await writeJson(STORAGE_KEYS.SESSIONS, sessions);
  if (!result.ok) {
    setError('Não foi possível salvar o histórico de sessões.');
  }
}

async function persistSettings(
  settings: FocusSettings,
  setError: (error: string | null) => void,
): Promise<void> {
  const result = await writeJson(STORAGE_KEYS.SETTINGS, settings);
  if (!result.ok) {
    setError('Não foi possível salvar as configurações.');
  }
}

async function persistTimer(
  timer: PersistedTimerState,
  setError: (error: string | null) => void,
): Promise<void> {
  const result = await writeJson(STORAGE_KEYS.TIMER, timer);
  if (!result.ok) {
    setError('Não foi possível salvar o estado do timer.');
  }
}

export const useFocusStore = create<FocusStoreState>((set, get) => ({
  sessions: [],
  settings: DEFAULT_FOCUS_SETTINGS,
  timer: createIdleTimerState('focus', DEFAULT_FOCUS_SETTINGS.focusDurationMinutes),
  lastCompletedMode: null,
  isHydrated: false,
  isLoading: false,
  storageError: null,

  hydrate: async () => {
    if (get().isLoading) return;
    set({ isLoading: true });

    const [sessionsRes, settingsRes, timerRes] = await Promise.all([
      readJson<FocusSession[]>(STORAGE_KEYS.SESSIONS, []),
      readJson<FocusSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_FOCUS_SETTINGS),
      readJson<PersistedTimerState | null>(STORAGE_KEYS.TIMER, null),
    ]);

    const safeSessions = Array.isArray(sessionsRes.data) ? sessionsRes.data : [];
    const safeSettings: FocusSettings = {
      focusDurationMinutes: clampFocusMinutes(
        settingsRes.data?.focusDurationMinutes ?? DEFAULT_FOCUS_SETTINGS.focusDurationMinutes,
      ),
      shortBreakMinutes: clampBreakMinutes(
        settingsRes.data?.shortBreakMinutes ?? DEFAULT_FOCUS_SETTINGS.shortBreakMinutes,
      ),
    };

    const defaultIdle = createIdleTimerState('focus', safeSettings.focusDurationMinutes);
    let restoredTimer = timerRes.data ?? defaultIdle;
    let nextSessions = safeSessions;
    let lastCompletedMode: TimerMode | null = null;

    if (restoredTimer.status === 'running' && restoredTimer.endAtMs !== null) {
      const remaining = calculateRemainingSeconds(restoredTimer.endAtMs, Date.now());
      if (remaining <= 0) {
        if (restoredTimer.mode === 'focus' && restoredTimer.startedAtIso) {
          const completedSession = buildFocusSession({
            taskId: restoredTimer.taskId,
            startedAt: restoredTimer.startedAtIso,
            endedAt: new Date(restoredTimer.endAtMs).toISOString(),
            durationSeconds: restoredTimer.plannedDurationSeconds,
            status: 'completed',
          });
          nextSessions = [completedSession, ...safeSessions];
          await persistSessions(nextSessions, (err) => set({ storageError: err }));
        }

        lastCompletedMode = restoredTimer.mode;
        restoredTimer = {
          ...restoredTimer,
          status: 'completed',
          remainingSeconds: 0,
          endAtMs: null,
        };
        await persistTimer(restoredTimer, (err) => set({ storageError: err }));
      } else {
        restoredTimer = {
          ...restoredTimer,
          remainingSeconds: remaining,
        };
      }
    } else if (restoredTimer.status === 'completed') {
      lastCompletedMode = restoredTimer.mode;
    }

    const hasReadError = Boolean(sessionsRes.error || settingsRes.error || timerRes.error);

    set({
      sessions: nextSessions,
      settings: safeSettings,
      timer: restoredTimer,
      lastCompletedMode,
      isHydrated: true,
      isLoading: false,
      storageError: hasReadError ? 'Alguns dados locais não puderam ser restaurados.' : null,
    });
  },

  setFocusDuration: async (minutes) => {
    const clamped = clampFocusMinutes(minutes);
    const nextSettings: FocusSettings = {
      ...get().settings,
      focusDurationMinutes: clamped,
    };

    const currentTimer = get().timer;
    const nextTimer =
      currentTimer.status === 'idle' && currentTimer.mode === 'focus'
        ? createIdleTimerState('focus', clamped, currentTimer.taskId)
        : currentTimer;

    set({ settings: nextSettings, timer: nextTimer, storageError: null });
    await persistSettings(nextSettings, (err) => set({ storageError: err }));
    if (nextTimer !== currentTimer) {
      await persistTimer(nextTimer, (err) => set({ storageError: err }));
    }
  },

  setShortBreakDuration: async (minutes) => {
    const clamped = clampBreakMinutes(minutes);
    const nextSettings: FocusSettings = {
      ...get().settings,
      shortBreakMinutes: clamped,
    };

    const currentTimer = get().timer;
    const nextTimer =
      currentTimer.status === 'idle' && currentTimer.mode === 'break'
        ? createIdleTimerState('break', clamped, currentTimer.taskId)
        : currentTimer;

    set({ settings: nextSettings, timer: nextTimer, storageError: null });
    await persistSettings(nextSettings, (err) => set({ storageError: err }));
    if (nextTimer !== currentTimer) {
      await persistTimer(nextTimer, (err) => set({ storageError: err }));
    }
  },

  setTimerTask: async (taskId) => {
    const current = get().timer;
    if (current.taskId === taskId) return;

    const nextTimer: PersistedTimerState = {
      ...current,
      taskId,
    };
    set({ timer: nextTimer });
    if (current.status === 'running' || current.status === 'paused') {
      await persistTimer(nextTimer, (err) => set({ storageError: err }));
    }
  },

  startTimer: async (taskId, nowMs = Date.now()) => {
    const { settings, timer } = get();
    const durationMinutes =
      timer.mode === 'focus' ? settings.focusDurationMinutes : settings.shortBreakMinutes;
    const plannedDurationSeconds =
      timer.status === 'idle' ? timer.plannedDurationSeconds : durationMinutes * 60;
    const effectiveTaskId = taskId !== undefined ? taskId : timer.taskId;

    const nextTimer: PersistedTimerState = {
      mode: timer.mode,
      status: 'running',
      plannedDurationSeconds,
      remainingSeconds: plannedDurationSeconds,
      endAtMs: computeEndTimestamp(plannedDurationSeconds, nowMs),
      startedAtIso: new Date(nowMs).toISOString(),
      taskId: effectiveTaskId,
    };

    set({ timer: nextTimer, lastCompletedMode: null, storageError: null });
    await persistTimer(nextTimer, (err) => set({ storageError: err }));
  },

  pauseTimer: async (nowMs = Date.now()) => {
    const current = get().timer;
    if (current.status !== 'running' || current.endAtMs === null) return;

    const remaining = calculateRemainingSeconds(current.endAtMs, nowMs);
    if (remaining <= 0) {
      await get().syncTimer(nowMs);
      return;
    }

    const nextTimer: PersistedTimerState = {
      ...current,
      status: 'paused',
      remainingSeconds: remaining,
      endAtMs: null,
    };

    set({ timer: nextTimer, storageError: null });
    await persistTimer(nextTimer, (err) => set({ storageError: err }));
  },

  resumeTimer: async (nowMs = Date.now()) => {
    const current = get().timer;
    if (current.status !== 'paused') return;

    const nextTimer: PersistedTimerState = {
      ...current,
      status: 'running',
      endAtMs: computeEndTimestamp(current.remainingSeconds, nowMs),
    };

    set({ timer: nextTimer, storageError: null });
    await persistTimer(nextTimer, (err) => set({ storageError: err }));
  },

  syncTimer: async (nowMs = Date.now()) => {
    const current = get().timer;
    if (current.status !== 'running' || current.endAtMs === null) {
      return { completed: false };
    }

    const remaining = calculateRemainingSeconds(current.endAtMs, nowMs);

    if (remaining > 0) {
      if (remaining !== current.remainingSeconds) {
        set({
          timer: {
            ...current,
            remainingSeconds: remaining,
          },
        });
      }
      return { completed: false };
    }

    let nextSessions = get().sessions;
    if (current.mode === 'focus' && current.startedAtIso) {
      const completedSession = buildFocusSession({
        taskId: current.taskId,
        startedAt: current.startedAtIso,
        endedAt: new Date(current.endAtMs).toISOString(),
        durationSeconds: current.plannedDurationSeconds,
        status: 'completed',
      });
      nextSessions = [completedSession, ...nextSessions];
      await persistSessions(nextSessions, (err) => set({ storageError: err }));
    }

    const completedTimer: PersistedTimerState = {
      ...current,
      status: 'completed',
      remainingSeconds: 0,
      endAtMs: null,
    };

    set({
      sessions: nextSessions,
      timer: completedTimer,
      lastCompletedMode: current.mode,
    });
    await persistTimer(completedTimer, (err) => set({ storageError: err }));

    return { completed: true, mode: current.mode };
  },

  completeEarly: async (nowMs = Date.now()) => {
    const current = get().timer;
    if (current.status !== 'running' && current.status !== 'paused') return;

    const remaining =
      current.status === 'running' && current.endAtMs !== null
        ? calculateRemainingSeconds(current.endAtMs, nowMs)
        : current.remainingSeconds;

    const elapsedSeconds = Math.max(
      1,
      computeElapsedSeconds(current.plannedDurationSeconds, remaining),
    );

    let nextSessions = get().sessions;
    if (current.mode === 'focus') {
      const session = buildFocusSession({
        taskId: current.taskId,
        startedAt: current.startedAtIso ?? nowIso(),
        endedAt: new Date(nowMs).toISOString(),
        durationSeconds: elapsedSeconds,
        status: 'completed',
      });
      nextSessions = [session, ...nextSessions];
      await persistSessions(nextSessions, (err) => set({ storageError: err }));
    }

    const completedTimer: PersistedTimerState = {
      ...current,
      status: 'completed',
      remainingSeconds: 0,
      endAtMs: null,
    };

    set({
      sessions: nextSessions,
      timer: completedTimer,
      lastCompletedMode: current.mode,
    });
    await persistTimer(completedTimer, (err) => set({ storageError: err }));
  },

  cancelTimer: async (nowMs = Date.now()) => {
    const { timer, settings, sessions } = get();
    if (timer.status !== 'running' && timer.status !== 'paused') return;

    const remaining =
      timer.status === 'running' && timer.endAtMs !== null
        ? calculateRemainingSeconds(timer.endAtMs, nowMs)
        : timer.remainingSeconds;

    const elapsedSeconds = computeElapsedSeconds(timer.plannedDurationSeconds, remaining);

    let nextSessions = sessions;
    if (timer.mode === 'focus' && timer.startedAtIso) {
      const cancelledSession = buildFocusSession({
        taskId: timer.taskId,
        startedAt: timer.startedAtIso,
        endedAt: new Date(nowMs).toISOString(),
        durationSeconds: elapsedSeconds,
        status: 'cancelled',
      });
      nextSessions = [cancelledSession, ...sessions];
      await persistSessions(nextSessions, (err) => set({ storageError: err }));
    }

    const resetMinutes =
      timer.mode === 'focus' ? settings.focusDurationMinutes : settings.shortBreakMinutes;
    const resetTimer = createIdleTimerState(timer.mode, resetMinutes, timer.taskId);

    set({
      sessions: nextSessions,
      timer: resetTimer,
      lastCompletedMode: null,
    });
    await persistTimer(resetTimer, (err) => set({ storageError: err }));
  },

  startShortBreak: async (durationMinutes, nowMs = Date.now()) => {
    const { settings, timer } = get();
    const breakMinutes = clampBreakMinutes(durationMinutes ?? settings.shortBreakMinutes);
    const plannedDurationSeconds = breakMinutes * 60;

    const breakTimer: PersistedTimerState = {
      mode: 'break',
      status: 'running',
      plannedDurationSeconds,
      remainingSeconds: plannedDurationSeconds,
      endAtMs: computeEndTimestamp(plannedDurationSeconds, nowMs),
      startedAtIso: new Date(nowMs).toISOString(),
      taskId: timer.taskId,
    };

    set({ timer: breakTimer, lastCompletedMode: null, storageError: null });
    await persistTimer(breakTimer, (err) => set({ storageError: err }));
  },

  prepareMode: async (mode) => {
    const { settings, timer } = get();
    const minutes =
      mode === 'focus' ? settings.focusDurationMinutes : settings.shortBreakMinutes;
    const nextTimer = createIdleTimerState(mode, minutes, timer.taskId);

    set({ timer: nextTimer, lastCompletedMode: null });
    await persistTimer(nextTimer, (err) => set({ storageError: err }));
  },

  dismissCompletionPrompt: async () => {
    const { settings, timer } = get();
    const nextTimer = createIdleTimerState(
      'focus',
      settings.focusDurationMinutes,
      timer.taskId,
    );
    set({ timer: nextTimer, lastCompletedMode: null });
    await persistTimer(nextTimer, (err) => set({ storageError: err }));
  },

  clearStorageError: () => set({ storageError: null }),
}));
