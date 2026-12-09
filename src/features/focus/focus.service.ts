import { generateId } from '@/utils/id';

import type {
  FocusSession,
  FocusSessionStatus,
  FocusSettings,
  PersistedTimerState,
  TimerMode,
} from './focus.types';

export const DEFAULT_FOCUS_MINUTES = 25;
export const DEFAULT_BREAK_MINUTES = 5;

export const FOCUS_DURATION_PRESETS = [15, 25, 45, 60] as const;
export const BREAK_DURATION_PRESETS = [5, 10, 15] as const;

export const MIN_FOCUS_MINUTES = 5;
export const MAX_FOCUS_MINUTES = 90;
export const MIN_BREAK_MINUTES = 1;
export const MAX_BREAK_MINUTES = 30;

export const DEFAULT_FOCUS_SETTINGS: FocusSettings = {
  focusDurationMinutes: DEFAULT_FOCUS_MINUTES,
  shortBreakMinutes: DEFAULT_BREAK_MINUTES,
};

export function clampFocusMinutes(minutes: number): number {
  return Math.min(MAX_FOCUS_MINUTES, Math.max(MIN_FOCUS_MINUTES, Math.round(minutes)));
}

export function clampBreakMinutes(minutes: number): number {
  return Math.min(MAX_BREAK_MINUTES, Math.max(MIN_BREAK_MINUTES, Math.round(minutes)));
}

export function createIdleTimerState(
  mode: TimerMode,
  durationMinutes: number,
  taskId?: string,
): PersistedTimerState {
  const durationSeconds = Math.max(60, Math.round(durationMinutes) * 60);
  return {
    mode,
    status: 'idle',
    plannedDurationSeconds: durationSeconds,
    remainingSeconds: durationSeconds,
    endAtMs: null,
    startedAtIso: null,
    taskId,
  };
}

/**
 * Computes remaining seconds from an absolute end timestamp.
 * Never depends on decremented interval counters.
 */
export function calculateRemainingSeconds(endAtMs: number, nowMs: number = Date.now()): number {
  const diffMs = endAtMs - nowMs;
  if (diffMs <= 0) {
    return 0;
  }
  return Math.ceil(diffMs / 1000);
}

export function computeEndTimestamp(remainingSeconds: number, nowMs: number = Date.now()): number {
  return nowMs + Math.max(0, remainingSeconds) * 1000;
}

export function computeElapsedSeconds(
  plannedDurationSeconds: number,
  remainingSeconds: number,
): number {
  return Math.max(0, plannedDurationSeconds - Math.max(0, remainingSeconds));
}

export function buildFocusSession(params: {
  taskId?: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  status: FocusSessionStatus;
}): FocusSession {
  return {
    id: generateId(),
    taskId: params.taskId,
    startedAt: params.startedAt,
    endedAt: params.endedAt,
    durationSeconds: Math.max(0, Math.round(params.durationSeconds)),
    status: params.status,
  };
}
