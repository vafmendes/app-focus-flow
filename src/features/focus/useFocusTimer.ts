import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useFocusStore } from '@/features/focus/focus.store';
import { formatDurationClock } from '@/utils/date';

const UI_TICK_INTERVAL_MS = 500;

/**
 * Mounts a single global interval and AppState foreground listener
 * so there are never duplicate intervals for the same active session.
 */
export function useFocusTimerRunner() {
  const status = useFocusStore((state) => state.timer.status);
  const endAtMs = useFocusStore((state) => state.timer.endAtMs);
  const syncTimer = useFocusStore((state) => state.syncTimer);

  const appStateRef = useRef<string>(AppState.currentState ?? 'active');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (status !== 'running' || endAtMs === null) {
      return;
    }

    void syncTimer(Date.now());

    intervalRef.current = setInterval(() => {
      void syncTimer(Date.now());
    }, UI_TICK_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [status, endAtMs, syncTimer]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;

      if (
        (previousState === 'background' || previousState === 'inactive') &&
        nextState === 'active'
      ) {
        void syncTimer(Date.now());
      }
    });

    return () => {
      subscription.remove();
    };
  }, [syncTimer]);
}

export function useFocusTimer() {
  const timer = useFocusStore((state) => state.timer);
  const settings = useFocusStore((state) => state.settings);
  const lastCompletedMode = useFocusStore((state) => state.lastCompletedMode);
  const startTimer = useFocusStore((state) => state.startTimer);
  const pauseTimer = useFocusStore((state) => state.pauseTimer);
  const resumeTimer = useFocusStore((state) => state.resumeTimer);
  const completeEarly = useFocusStore((state) => state.completeEarly);
  const cancelTimer = useFocusStore((state) => state.cancelTimer);
  const startShortBreak = useFocusStore((state) => state.startShortBreak);
  const prepareMode = useFocusStore((state) => state.prepareMode);
  const dismissCompletionPrompt = useFocusStore((state) => state.dismissCompletionPrompt);
  const setFocusDuration = useFocusStore((state) => state.setFocusDuration);
  const setShortBreakDuration = useFocusStore((state) => state.setShortBreakDuration);
  const setTimerTask = useFocusStore((state) => state.setTimerTask);

  const progress =
    timer.plannedDurationSeconds > 0
      ? Math.min(
          1,
          Math.max(
            0,
            (timer.plannedDurationSeconds - timer.remainingSeconds) /
              timer.plannedDurationSeconds,
          ),
        )
      : 0;

  return {
    timer,
    settings,
    lastCompletedMode,
    progress,
    formattedTime: formatDurationClock(timer.remainingSeconds),
    startTimer,
    pauseTimer,
    resumeTimer,
    completeEarly,
    cancelTimer,
    startShortBreak,
    prepareMode,
    dismissCompletionPrompt,
    setFocusDuration,
    setShortBreakDuration,
    setTimerTask,
  };
}
