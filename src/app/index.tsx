import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ScreenContainer } from '@/components/ScreenContainer';
import { StatCard } from '@/components/StatCard';
import { TaskPickerModal } from '@/components/TaskPickerModal';
import {
  Radius,
  Spacing,
  Typography,
  getCardShadow,
  useAppTheme,
} from '@/constants/theme';
import { useFocusStore } from '@/features/focus/focus.store';
import { useFocusTimer } from '@/features/focus/useFocusTimer';
import { calculateFocusStatistics } from '@/features/statistics/statistics.service';
import { PRIORITY_METADATA, pickNextPendingTask } from '@/features/tasks/task.service';
import { useTaskStore } from '@/features/tasks/task.store';
import { formatMinutesLabel, getGreetingPtBr } from '@/utils/date';

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [pickerVisible, setPickerVisible] = useState(false);

  const tasks = useTaskStore((state) => state.tasks);
  const selectedTaskId = useTaskStore((state) => state.selectedTaskId);
  const selectTask = useTaskStore((state) => state.selectTask);
  const tasksHydrated = useTaskStore((state) => state.isHydrated);
  const taskStorageError = useTaskStore((state) => state.storageError);
  const clearTaskError = useTaskStore((state) => state.clearStorageError);

  const sessions = useFocusStore((state) => state.sessions);
  const focusHydrated = useFocusStore((state) => state.isHydrated);
  const focusStorageError = useFocusStore((state) => state.storageError);
  const clearFocusError = useFocusStore((state) => state.clearStorageError);

  const {
    timer,
    settings,
    formattedTime,
    prepareMode,
    setTimerTask,
    startTimer,
  } = useFocusTimer();

  const stats = useMemo(() => calculateFocusStatistics(sessions), [sessions]);
  const activeTask = useMemo(
    () => pickNextPendingTask(tasks, selectedTaskId),
    [tasks, selectedTaskId],
  );
  const pendingCount = useMemo(
    () => tasks.filter((task) => !task.completedAt).length,
    [tasks],
  );

  const isTimerActive = timer.status === 'running' || timer.status === 'paused';

  const handleStartFocus = async () => {
    if (isTimerActive) {
      router.push('/focus');
      return;
    }
    if (timer.mode !== 'focus' || timer.status === 'completed') {
      await prepareMode('focus');
    }
    const targetTaskId = activeTask?.id;
    await setTimerTask(targetTaskId);
    await startTimer(targetTaskId);
    router.push('/focus');
  };

  const handleSelectTask = async (taskId?: string) => {
    selectTask(taskId);
    await setTimerTask(taskId);
  };

  const errorMessage = taskStorageError ?? focusStorageError;

  return (
    <ScreenContainer
      isLoading={!tasksHydrated || !focusHydrated}
      errorMessage={errorMessage}
      onDismissError={() => {
        clearTaskError();
        clearFocusError();
      }}>
      <View style={styles.header}>
        <Text style={[styles.brand, { color: colors.primary }]}>FocusFlow</Text>
        <Text style={[styles.greeting, { color: colors.text }]}>
          {getGreetingPtBr()}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Respire fundo e escolha um bloco de atenção plena.
        </Text>
      </View>

      {isTimerActive ? (
        <Pressable
          onPress={() => router.push('/focus')}
          accessibilityRole="button"
          accessibilityLabel={`Sessão ${timer.status === 'running' ? 'em andamento' : 'pausada'}, ${formattedTime} restantes. Toque para abrir o timer`}
          style={({ pressed }) => [
            styles.activeBanner,
            {
              backgroundColor:
                timer.mode === 'break' ? colors.breakLight : colors.primaryLight,
              borderColor:
                timer.mode === 'break' ? colors.breakAccent : colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <View style={styles.activeBannerLeft}>
            <Ionicons
              name={timer.status === 'running' ? 'pulse' : 'pause-circle-outline'}
              size={22}
              color={timer.mode === 'break' ? colors.breakAccent : colors.primary}
            />
            <View>
              <Text style={[styles.activeBannerTitle, { color: colors.text }]}>
                {timer.mode === 'break' ? 'Pausa em andamento' : 'Foco em andamento'}
              </Text>
              <Text style={[styles.activeBannerTime, { color: colors.textSecondary }]}>
                {formattedTime} restantes · {timer.status === 'paused' ? 'Pausado' : 'Ativo'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </Pressable>
      ) : null}

      <View
        style={[
          styles.heroCard,
          getCardShadow(colors),
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}>
        <View style={styles.heroHeader}>
          <Text style={[styles.sectionEyebrow, { color: colors.textMuted }]}>
            PRÓXIMO PASSO
          </Text>
          {pendingCount > 0 ? (
            <Pressable
              onPress={() => setPickerVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Trocar tarefa selecionada para o foco"
              hitSlop={8}>
              <Text style={[styles.linkText, { color: colors.primary }]}>
                {activeTask ? 'Trocar' : 'Escolher'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {activeTask ? (
          <View style={styles.selectedTaskBox}>
            <Text style={[styles.selectedTaskTitle, { color: colors.text }]}>
              {activeTask.title}
            </Text>
            <Text style={[styles.selectedTaskMeta, { color: colors.textSecondary }]}>
              {PRIORITY_METADATA[activeTask.priority].label} · Sessão de{' '}
              {settings.focusDurationMinutes} min
            </Text>
          </View>
        ) : (
          <View style={styles.selectedTaskBox}>
            <Text style={[styles.selectedTaskTitle, { color: colors.text }]}>
              Sessão livre de {settings.focusDurationMinutes} minutos
            </Text>
            <Text style={[styles.selectedTaskMeta, { color: colors.textSecondary }]}>
              Crie uma tarefa ou comece um bloco livre de concentração.
            </Text>
          </View>
        )}

        <Pressable
          onPress={() => {
            void handleStartFocus();
          }}
          accessibilityRole="button"
          accessibilityLabel={
            isTimerActive ? 'Ir para a sessão de foco atual' : 'Iniciar sessão de foco'
          }
          style={({ pressed }) => [
            styles.primaryButton,
            {
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            },
          ]}>
          <Ionicons
            name={isTimerActive ? 'timer-outline' : 'play'}
            size={18}
            color={colors.primaryText}
          />
          <Text style={[styles.primaryButtonText, { color: colors.primaryText }]}>
            {isTimerActive ? 'Abrir sessão atual' : 'Iniciar foco'}
          </Text>
        </Pressable>

        {pendingCount === 0 ? (
          <Pressable
            onPress={() => router.push('/tasks')}
            accessibilityRole="button"
            accessibilityLabel="Ir para a aba de tarefas para adicionar uma tarefa"
            style={({ pressed }) => [
              styles.secondaryAction,
              {
                backgroundColor: colors.surfaceSubtle,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <Ionicons name="add-circle-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.secondaryActionText, { color: colors.textSecondary }]}>
              Adicionar tarefa
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Progresso de hoje</Text>
        <Pressable
          onPress={() => router.push('/statistics')}
          accessibilityRole="button"
          accessibilityLabel="Ver todas as estatísticas"
          hitSlop={8}>
          <Text style={[styles.linkText, { color: colors.primary }]}>Ver detalhes</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <StatCard
          icon="time-outline"
          label="Foco hoje"
          value={formatMinutesLabel(stats.todayMinutes)}
          subtitle={`${stats.todaySessionsCount} ${
            stats.todaySessionsCount === 1 ? 'sessão' : 'sessões'
          }`}
          accent="primary"
        />
        <StatCard
          icon="flame-outline"
          label="Na semana"
          value={formatMinutesLabel(stats.weekMinutes)}
          subtitle={
            stats.currentStreakDays > 0
              ? `${stats.currentStreakDays} ${
                  stats.currentStreakDays === 1 ? 'dia seguido' : 'dias seguidos'
                }`
              : `${pendingCount} ${pendingCount === 1 ? 'tarefa pendente' : 'tarefas pendentes'}`
          }
          accent="break"
        />
      </View>

      <TaskPickerModal
        visible={pickerVisible}
        tasks={tasks}
        selectedTaskId={activeTask?.id}
        onSelect={(taskId) => {
          void handleSelectTask(taskId);
        }}
        onClose={() => setPickerVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.xs,
    paddingTop: Spacing.xs,
  },
  brand: {
    ...Typography.caption,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  greeting: {
    ...Typography.titleLarge,
  },
  subtitle: {
    ...Typography.body,
  },
  activeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  activeBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  activeBannerTitle: {
    ...Typography.titleSmall,
  },
  activeBannerTime: {
    ...Typography.caption,
    fontVariant: ['tabular-nums'],
  },
  heroCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionEyebrow: {
    ...Typography.micro,
    letterSpacing: 0.8,
  },
  linkText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  selectedTaskBox: {
    gap: Spacing.xs,
  },
  selectedTaskTitle: {
    ...Typography.titleMedium,
  },
  selectedTaskMeta: {
    ...Typography.caption,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: Radius.pill,
  },
  primaryButtonText: {
    ...Typography.titleSmall,
  },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
  },
  secondaryActionText: {
    ...Typography.bodyMedium,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.titleSmall,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
});
