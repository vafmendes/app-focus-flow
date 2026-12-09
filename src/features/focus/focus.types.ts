export type FocusSessionStatus = 'completed' | 'cancelled';

export interface FocusSession {
  id: string;
  taskId?: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  status: FocusSessionStatus;
}

export type TimerMode = 'focus' | 'break';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface FocusSettings {
  focusDurationMinutes: number;
  shortBreakMinutes: number;
}

export interface PersistedTimerState {
  mode: TimerMode;
  status: TimerStatus;
  plannedDurationSeconds: number;
  remainingSeconds: number;
  endAtMs: number | null;
  startedAtIso: string | null;
  taskId?: string;
}
