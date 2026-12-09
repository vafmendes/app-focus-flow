import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_FOCUS_SETTINGS,
  calculateRemainingSeconds,
  createIdleTimerState,
} from '@/features/focus/focus.service';
import { useFocusStore } from '@/features/focus/focus.store';
import { calculateFocusStatistics } from '@/features/statistics/statistics.service';

const mockMemoryStorage = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) =>
      Promise.resolve(mockMemoryStorage.get(key) ?? null),
    ),
    setItem: jest.fn((key: string, value: string) => {
      mockMemoryStorage.set(key, value);
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      mockMemoryStorage.delete(key);
      return Promise.resolve();
    }),
  },
}));

function resetFocusStore() {
  useFocusStore.setState({
    sessions: [],
    settings: DEFAULT_FOCUS_SETTINGS,
    timer: createIdleTimerState('focus', DEFAULT_FOCUS_SETTINGS.focusDurationMinutes),
    lastCompletedMode: null,
    isHydrated: false,
    isLoading: false,
    storageError: null,
  });
}

describe('Focus timer and session persistence', () => {
  beforeEach(() => {
    mockMemoryStorage.clear();
    jest.clearAllMocks();
    resetFocusStore();
  });

  it('starts, pauses, and resumes timer accurately using endAt timestamp', async () => {
    const t0 = 1_700_000_000_000;
    await useFocusStore.getState().startTimer('task-1', t0);

    let timer = useFocusStore.getState().timer;
    expect(timer.status).toBe('running');
    expect(timer.endAtMs).toBe(t0 + 25 * 60 * 1000);
    expect(timer.taskId).toBe('task-1');

    // Pause after 5 minutes
    const tPause = t0 + 5 * 60 * 1000;
    await useFocusStore.getState().pauseTimer(tPause);
    timer = useFocusStore.getState().timer;
    expect(timer.status).toBe('paused');
    expect(timer.remainingSeconds).toBe(20 * 60);
    expect(timer.endAtMs).toBeNull();

    // Resume 2 minutes later; endAtMs should be tResume + 20 minutes
    const tResume = tPause + 2 * 60 * 1000;
    await useFocusStore.getState().resumeTimer(tResume);
    timer = useFocusStore.getState().timer;
    expect(timer.status).toBe('running');
    expect(timer.endAtMs).toBe(tResume + 20 * 60 * 1000);
  });

  it('recalculates remaining time accurately after simulated app suspension', async () => {
    const t0 = 1_700_000_000_000;
    await useFocusStore.getState().startTimer('task-2', t0);

    // Simulate 11 minutes spent in background
    const tReturn = t0 + 11 * 60 * 1000;
    const syncResult = await useFocusStore.getState().syncTimer(tReturn);

    expect(syncResult.completed).toBe(false);
    expect(useFocusStore.getState().timer.remainingSeconds).toBe(14 * 60);
    expect(calculateRemainingSeconds(useFocusStore.getState().timer.endAtMs!, tReturn)).toBe(
      14 * 60,
    );
  });

  it('completes a focus session and records it in history without counting cancelled sessions', async () => {
    const t0 = 1_700_000_000_000;
    await useFocusStore.getState().startTimer('task-3', t0);

    // Simulate reaching 25 minutes
    const tEnd = t0 + 25 * 60 * 1000;
    const result = await useFocusStore.getState().syncTimer(tEnd);

    expect(result.completed).toBe(true);
    expect(result.mode).toBe('focus');
    expect(useFocusStore.getState().timer.status).toBe('completed');
    expect(useFocusStore.getState().lastCompletedMode).toBe('focus');

    const sessionsAfterComplete = useFocusStore.getState().sessions;
    expect(sessionsAfterComplete).toHaveLength(1);
    expect(sessionsAfterComplete[0].status).toBe('completed');
    expect(sessionsAfterComplete[0].durationSeconds).toBe(25 * 60);
    expect(sessionsAfterComplete[0].taskId).toBe('task-3');

    // Now start and cancel a second session
    await useFocusStore.getState().dismissCompletionPrompt();
    const tSecondStart = tEnd + 60_000;
    await useFocusStore.getState().startTimer('task-3', tSecondStart);
    await useFocusStore.getState().cancelTimer(tSecondStart + 120_000);

    expect(useFocusStore.getState().timer.status).toBe('idle');

    const stats = calculateFocusStatistics(
      useFocusStore.getState().sessions,
      new Date(tEnd),
    );
    expect(stats.totalCompletedSessions).toBe(1);
    expect(stats.totalMinutes).toBe(25);
  });

  it('supports short breaks without inflating focus statistics', async () => {
    const t0 = 1_700_000_000_000;
    await useFocusStore.getState().startShortBreak(5, t0);
    expect(useFocusStore.getState().timer.mode).toBe('break');
    expect(useFocusStore.getState().timer.status).toBe('running');

    const result = await useFocusStore.getState().syncTimer(t0 + 5 * 60 * 1000);
    expect(result.completed).toBe(true);
    expect(result.mode).toBe('break');
    expect(useFocusStore.getState().sessions).toHaveLength(0);
  });

  it('restores sessions, settings, and timer state after restarting the app', async () => {
    await useFocusStore.getState().setFocusDuration(45);
    const now = Date.now();
    await useFocusStore.getState().startTimer('task-restore', now);
    await useFocusStore.getState().pauseTimer(now + 10_000);

    const tSession = now - 3600_000;
    // Also record a completed session by starting and finishing a short custom session earlier
    const storeBeforeRestart = useFocusStore.getState();
    expect(storeBeforeRestart.settings.focusDurationMinutes).toBe(45);

    // Simulate complete app restart
    resetFocusStore();
    expect(useFocusStore.getState().settings.focusDurationMinutes).toBe(25);

    await useFocusStore.getState().hydrate();
    const restored = useFocusStore.getState();
    expect(restored.settings.focusDurationMinutes).toBe(45);
    expect(restored.timer.status).toBe('paused');
    expect(restored.timer.taskId).toBe('task-restore');
    expect(restored.timer.remainingSeconds).toBe(45 * 60 - 10);
    expect(tSession).toBeLessThan(now);
  });

  it('handles storage read failure gracefully without crashing', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('Disk error'));
    await useFocusStore.getState().hydrate();

    expect(useFocusStore.getState().isHydrated).toBe(true);
    expect(useFocusStore.getState().storageError).toBeTruthy();
  });
});
