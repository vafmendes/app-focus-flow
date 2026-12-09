import type { FocusSession } from '@/features/focus/focus.types';
import { calculateFocusStatistics } from '@/features/statistics/statistics.service';

function makeLocalIso(year: number, month: number, day: number, hour = 10): string {
  return new Date(year, month - 1, day, hour, 0, 0, 0).toISOString();
}

describe('Statistics calculation', () => {
  it('calculates daily, weekly, total, streak, and ignores cancelled sessions', () => {
    const referenceDate = new Date(2026, 11, 9, 14, 0, 0, 0); // 2026-12-09

    const sessions: FocusSession[] = [
      // Today: 25 min + 15 min = 40 min (2 sessions)
      {
        id: 's1',
        taskId: 't1',
        startedAt: makeLocalIso(2026, 12, 9, 9),
        endedAt: makeLocalIso(2026, 12, 9, 9),
        durationSeconds: 25 * 60,
        status: 'completed',
      },
      {
        id: 's2',
        startedAt: makeLocalIso(2026, 12, 9, 11),
        endedAt: makeLocalIso(2026, 12, 9, 11),
        durationSeconds: 15 * 60,
        status: 'completed',
      },
      // Cancelled today (must NOT count)
      {
        id: 's-cancelled',
        startedAt: makeLocalIso(2026, 12, 9, 12),
        endedAt: makeLocalIso(2026, 12, 9, 12),
        durationSeconds: 10 * 60,
        status: 'cancelled',
      },
      // Yesterday (Dec 8): 30 min
      {
        id: 's3',
        startedAt: makeLocalIso(2026, 12, 8, 16),
        endedAt: makeLocalIso(2026, 12, 8, 16),
        durationSeconds: 30 * 60,
        status: 'completed',
      },
      // Two days ago (Dec 7): 45 min
      {
        id: 's4',
        startedAt: makeLocalIso(2026, 12, 7, 15),
        endedAt: makeLocalIso(2026, 12, 7, 15),
        durationSeconds: 45 * 60,
        status: 'completed',
      },
      // 10 days ago (Nov 29): outside 7-day window, inside 28-day & total
      {
        id: 's5',
        startedAt: makeLocalIso(2026, 11, 29, 10),
        endedAt: makeLocalIso(2026, 11, 29, 10),
        durationSeconds: 60 * 60,
        status: 'completed',
      },
    ];

    const stats = calculateFocusStatistics(sessions, referenceDate);

    expect(stats.todayMinutes).toBe(40);
    expect(stats.todaySessionsCount).toBe(2);
    expect(stats.weekMinutes).toBe(40 + 30 + 45);
    expect(stats.weekSessionsCount).toBe(4);
    expect(stats.totalMinutes).toBe(40 + 30 + 45 + 60);
    expect(stats.totalCompletedSessions).toBe(5);
    expect(stats.currentStreakDays).toBe(3); // Dec 9, Dec 8, Dec 7
    expect(stats.last7Days).toHaveLength(7);
    expect(stats.last7Days[6].isToday).toBe(true);
    expect(stats.last7Days[6].minutes).toBe(40);
    expect(stats.last28Days).toHaveLength(28);
    expect(stats.recentCompletedSessions.every((s) => s.status === 'completed')).toBe(true);
  });

  it('returns zeroed metrics when there are no completed sessions', () => {
    const stats = calculateFocusStatistics([], new Date(2026, 11, 9, 12, 0, 0));
    expect(stats.todayMinutes).toBe(0);
    expect(stats.weekMinutes).toBe(0);
    expect(stats.totalCompletedSessions).toBe(0);
    expect(stats.currentStreakDays).toBe(0);
  });
});
