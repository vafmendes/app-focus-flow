import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ConsistencyGrid } from '@/components/ConsistencyGrid';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatCard } from '@/components/StatCard';
import { WeeklyChart } from '@/components/WeeklyChart';
import {
  Radius,
  Spacing,
  Typography,
  getCardShadow,
  useAppTheme,
} from '@/constants/theme';
import { useFocusStore } from '@/features/focus/focus.store';
import { calculateFocusStatistics } from '@/features/statistics/statistics.service';
import { useTaskStore } from '@/features/tasks/task.store';
import {
  formatDayMonthPtBr,
  formatMinutesLabel,
  formatTimePtBr,
  toLocalDateKey,
} from '@/utils/date';

export default function StatisticsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const sessions = useFocusStore((state) => state.sessions);
  const isHydrated = useFocusStore((state) => state.isHydrated);
  const storageError = useFocusStore((state) => state.storageError);
  const clearStorageError = useFocusStore((state) => state.clearStorageError);

  const tasks = useTaskStore((state) => state.tasks);

  const taskTitlesById = useMemo(() => {
    const map = new Map<string, string>();
    for (const task of tasks) {
      map.set(task.id, task.title);
    }
    return map;
  }, [tasks]);

  const stats = useMemo(() => calculateFocusStatistics(sessions), [sessions]);

  return (
    <ScreenContainer
      isLoading={!isHydrated}
      errorMessage={storageError}
      onDismissError={clearStorageError}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Estatísticas</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Acompanhe seu ritmo e consistência sem pressão.
        </Text>
      </View>

      {stats.totalCompletedSessions === 0 ? (
        <EmptyState
          icon="analytics-outline"
          title="Nenhuma sessão concluída ainda"
          description="Complete sua primeira sessão de foco para visualizar minutos focados, sequência e resumo semanal."
          actionLabel="Ir para o foco"
          onAction={() => router.push('/focus')}
        />
      ) : (
        <>
          <View style={styles.gridRow}>
            <StatCard
              icon="sunny-outline"
              label="Foco hoje"
              value={formatMinutesLabel(stats.todayMinutes)}
              subtitle={`${stats.todaySessionsCount} ${
                stats.todaySessionsCount === 1 ? 'sessão' : 'sessões'
              }`}
              accent="primary"
            />
            <StatCard
              icon="calendar-outline"
              label="Últimos 7 dias"
              value={formatMinutesLabel(stats.weekMinutes)}
              subtitle={`${stats.weekSessionsCount} ${
                stats.weekSessionsCount === 1 ? 'sessão' : 'sessões'
              }`}
              accent="break"
            />
          </View>

          <View style={styles.gridRow}>
            <StatCard
              icon="checkmark-done-outline"
              label="Sessões concluídas"
              value={String(stats.totalCompletedSessions)}
              subtitle={`${formatMinutesLabel(stats.totalMinutes)} no total`}
              accent="success"
            />
            <StatCard
              icon="flame-outline"
              label="Sequência atual"
              value={`${stats.currentStreakDays} ${
                stats.currentStreakDays === 1 ? 'dia' : 'dias'
              }`}
              subtitle="Dias consecutivos"
              accent="primary"
            />
          </View>

          <WeeklyChart days={stats.last7Days} />

          <ConsistencyGrid days={stats.last28Days} />

          <View
            style={[
              styles.historyCard,
              getCardShadow(colors),
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.historyTitle, { color: colors.text }]}>
              Sessões recentes
            </Text>

            <View style={styles.historyList}>
              {stats.recentCompletedSessions.map((session) => {
                const taskTitle = session.taskId
                  ? taskTitlesById.get(session.taskId) ?? 'Tarefa removida'
                  : 'Sessão livre';
                const minutes = Math.max(1, Math.round(session.durationSeconds / 60));
                const dateLabel = formatDayMonthPtBr(toLocalDateKey(session.endedAt));
                const timeLabel = formatTimePtBr(session.endedAt);

                return (
                  <View
                    key={session.id}
                    style={[
                      styles.historyItem,
                      { borderTopColor: colors.surfaceSubtle },
                    ]}>
                    <View
                      style={[
                        styles.historyDot,
                        { backgroundColor: colors.primaryLight },
                      ]}>
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={colors.primary}
                      />
                    </View>
                    <View style={styles.historyTextGroup}>
                      <Text
                        style={[styles.historyTask, { color: colors.text }]}
                        numberOfLines={1}>
                        {taskTitle}
                      </Text>
                      <Text style={[styles.historyMeta, { color: colors.textSecondary }]}>
                        {dateLabel} às {timeLabel}
                      </Text>
                    </View>
                    <Text style={[styles.historyDuration, { color: colors.primary }]}>
                      {formatMinutesLabel(minutes)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.xs,
  },
  title: {
    ...Typography.titleLarge,
  },
  subtitle: {
    ...Typography.body,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  historyCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  historyTitle: {
    ...Typography.titleSmall,
    marginBottom: Spacing.xs,
  },
  historyList: {
    gap: Spacing.xs,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
  },
  historyDot: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTextGroup: {
    flex: 1,
    gap: 2,
  },
  historyTask: {
    ...Typography.bodyMedium,
  },
  historyMeta: {
    ...Typography.micro,
  },
  historyDuration: {
    ...Typography.caption,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
