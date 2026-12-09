import {
  formatDayMonthPtBr,
  formatWeekdayShortPtBr,
  getLastNDaysKeys,
  toLocalDateKey,
} from '@/utils/date';

import type { FocusSession } from '@/features/focus/focus.types';

export interface DailyStat {
  dateKey: string;
  weekdayLabel: string;
  dayLabel: string;
  minutes: number;
  sessionsCount: number;
  isToday: boolean;
}

export interface ConsistencyDay {
  dateKey: string;
  dayLabel: string;
  minutes: number;
  sessionsCount: number;
  intensity: 0 | 1 | 2 | 3;
  isToday: boolean;
}

export interface FocusStatistics {
  todayMinutes: number;
  todaySessionsCount: number;
  weekMinutes: number;
  weekSessionsCount: number;
  totalMinutes: number;
  totalCompletedSessions: number;
  currentStreakDays: number;
  last7Days: DailyStat[];
  last28Days: ConsistencyDay[];
  recentCompletedSessions: FocusSession[];
}

function getConsistencyIntensity(minutes: number): 0 | 1 | 2 | 3 {
  if (minutes <= 0) return 0;
  if (minutes < 25) return 1;
  if (minutes < 60) return 2;
  return 3;
}

function computeCurrentStreakDays(
  minutesByDay: Map<string, number>,
  last28Keys: string[],
): number {
  const todayKey = last28Keys[last28Keys.length - 1];
  const yesterdayKey = last28Keys[last28Keys.length - 2];

  const hasToday = (minutesByDay.get(todayKey) ?? 0) > 0;
  const hasYesterday = (minutesByDay.get(yesterdayKey) ?? 0) > 0;

  if (!hasToday && !hasYesterday) {
    return 0;
  }

  let streak = 0;
  const startIndex = hasToday ? last28Keys.length - 1 : last28Keys.length - 2;

  for (let i = startIndex; i >= 0; i -= 1) {
    const key = last28Keys[i];
    if ((minutesByDay.get(key) ?? 0) > 0) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

export function calculateFocusStatistics(
  sessions: FocusSession[],
  referenceDate: Date = new Date(),
): FocusStatistics {
  const completedSessions = sessions.filter((session) => session.status === 'completed');

  const todayKey = toLocalDateKey(referenceDate);
  const last7Keys = getLastNDaysKeys(7, referenceDate);
  const last28Keys = getLastNDaysKeys(28, referenceDate);

  const secondsByDay = new Map<string, number>();
  const countByDay = new Map<string, number>();

  let totalSeconds = 0;

  for (const session of completedSessions) {
    const dateKey = toLocalDateKey(session.endedAt || session.startedAt);
    secondsByDay.set(dateKey, (secondsByDay.get(dateKey) ?? 0) + session.durationSeconds);
    countByDay.set(dateKey, (countByDay.get(dateKey) ?? 0) + 1);
    totalSeconds += session.durationSeconds;
  }

  const minutesByDay = new Map<string, number>();
  for (const [key, seconds] of secondsByDay.entries()) {
    minutesByDay.set(key, Math.round(seconds / 60));
  }

  const todayMinutes = minutesByDay.get(todayKey) ?? 0;
  const todaySessionsCount = countByDay.get(todayKey) ?? 0;

  const last7Days: DailyStat[] = last7Keys.map((dateKey) => ({
    dateKey,
    weekdayLabel: formatWeekdayShortPtBr(dateKey),
    dayLabel: formatDayMonthPtBr(dateKey),
    minutes: minutesByDay.get(dateKey) ?? 0,
    sessionsCount: countByDay.get(dateKey) ?? 0,
    isToday: dateKey === todayKey,
  }));

  const weekMinutes = last7Days.reduce((sum, day) => sum + day.minutes, 0);
  const weekSessionsCount = last7Days.reduce((sum, day) => sum + day.sessionsCount, 0);

  const last28Days: ConsistencyDay[] = last28Keys.map((dateKey) => {
    const minutes = minutesByDay.get(dateKey) ?? 0;
    return {
      dateKey,
      dayLabel: formatDayMonthPtBr(dateKey),
      minutes,
      sessionsCount: countByDay.get(dateKey) ?? 0,
      intensity: getConsistencyIntensity(minutes),
      isToday: dateKey === todayKey,
    };
  });

  const currentStreakDays = computeCurrentStreakDays(minutesByDay, last28Keys);

  const recentCompletedSessions = [...completedSessions]
    .sort((a, b) => b.endedAt.localeCompare(a.endedAt))
    .slice(0, 10);

  return {
    todayMinutes,
    todaySessionsCount,
    weekMinutes,
    weekSessionsCount,
    totalMinutes: Math.round(totalSeconds / 60),
    totalCompletedSessions: completedSessions.length,
    currentStreakDays,
    last7Days,
    last28Days,
    recentCompletedSessions,
  };
}
