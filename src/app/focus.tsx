import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { FocusTimer } from '@/components/FocusTimer';
import { ScreenContainer } from '@/components/ScreenContainer';
import { TaskPickerModal } from '@/components/TaskPickerModal';
import {
  Radius,
  Spacing,
  Typography,
  getCardShadow,
  useAppTheme,
} from '@/constants/theme';
import {
  BREAK_DURATION_PRESETS,
  FOCUS_DURATION_PRESETS,
  MAX_FOCUS_MINUTES,
  MIN_FOCUS_MINUTES,
} from '@/features/focus/focus.service';
import { useFocusStore } from '@/features/focus/focus.store';
import { useFocusTimer } from '@/features/focus/useFocusTimer';
import { useTaskStore } from '@/features/tasks/task.store';

export default function FocusScreen() {
  const { colors } = useAppTheme();
  const [pickerVisible, setPickerVisible] = useState(false);

  const tasks = useTaskStore((state) => state.tasks);
  const selectedTaskId = useTaskStore((state) => state.selectedTaskId);
  const selectTask = useTaskStore((state) => state.selectTask);

  const isHydrated = useFocusStore((state) => state.isHydrated);
  const storageError = useFocusStore((state) => state.storageError);
  const clearStorageError = useFocusStore((state) => state.clearStorageError);

  const {
    timer,
    settings,
    lastCompletedMode,
    progress,
    formattedTime,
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
  } = useFocusTimer();

  const activeTaskId = timer.taskId ?? selectedTaskId;
  const associatedTask = useMemo(
    () => tasks.find((task) => task.id === activeTaskId && !task.completedAt),
    [tasks, activeTaskId],
  );

  const isIdle = timer.status === 'idle';
  const isRunning = timer.status === 'running';
  const isPaused = timer.status === 'paused';
  const isCompleted = timer.status === 'completed';

  const handleSelectTask = async (taskId?: string) => {
    selectTask(taskId);
    await setTimerTask(taskId);
  };

  const handleCancel = () => {
    const message =
      timer.mode === 'focus'
        ? 'Cancelar a sessão atual? Sessões canceladas não entram nas suas estatísticas.'
        : 'Encerrar esta pausa agora?';

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        void cancelTimer();
      }
      return;
    }

    Alert.alert(
      timer.mode === 'focus' ? 'Cancelar sessão' : 'Encerrar pausa',
      message,
      [
        { text: 'Continuar', style: 'cancel' },
        {
          text: timer.mode === 'focus' ? 'Cancelar sessão' : 'Encerrar pausa',
          style: 'destructive',
          onPress: () => {
            void cancelTimer();
          },
        },
      ],
    );
  };

  return (
    <ScreenContainer
      isLoading={!isHydrated}
      errorMessage={storageError}
      onDismissError={clearStorageError}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Foco</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {timer.mode === 'break'
            ? 'Descanse a mente antes do próximo ciclo.'
            : 'Mantenha atenção em uma coisa de cada vez.'}
        </Text>
      </View>

      {isIdle ? (
        <View
          style={[
            styles.modeSwitch,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
          ]}>
          <Pressable
            onPress={() => {
              void prepareMode('focus');
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: timer.mode === 'focus' }}
            style={[
              styles.modeButton,
              {
                backgroundColor: timer.mode === 'focus' ? colors.surface : 'transparent',
              },
            ]}>
            <Text
              style={[
                styles.modeButtonText,
                { color: timer.mode === 'focus' ? colors.text : colors.textSecondary },
              ]}>
              Foco
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void prepareMode('break');
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: timer.mode === 'break' }}
            style={[
              styles.modeButton,
              {
                backgroundColor: timer.mode === 'break' ? colors.surface : 'transparent',
              },
            ]}>
            <Text
              style={[
                styles.modeButtonText,
                { color: timer.mode === 'break' ? colors.text : colors.textSecondary },
              ]}>
              Pausa curta
            </Text>
          </Pressable>
        </View>
      ) : null}

      {timer.mode === 'focus' ? (
        <Pressable
          onPress={() => {
            if (isIdle) setPickerVisible(true);
          }}
          disabled={!isIdle}
          accessibilityRole={isIdle ? 'button' : 'text'}
          accessibilityLabel={
            associatedTask
              ? `Tarefa associada: ${associatedTask.title}`
              : 'Sessão livre sem tarefa associada'
          }
          style={({ pressed }) => [
            styles.taskPill,
            getCardShadow(colors),
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed && isIdle ? 0.8 : 1,
            },
          ]}>
          <Ionicons
            name={associatedTask ? 'bookmark-outline' : 'sparkles-outline'}
            size={18}
            color={colors.primary}
          />
          <View style={styles.taskPillTextGroup}>
            <Text style={[styles.taskPillLabel, { color: colors.textMuted }]}>
              TAREFA ASSOCIADA
            </Text>
            <Text style={[styles.taskPillTitle, { color: colors.text }]} numberOfLines={1}>
              {associatedTask ? associatedTask.title : 'Sessão livre (sem tarefa)'}
            </Text>
          </View>
          {isIdle ? (
            <Text style={[styles.changeLabel, { color: colors.primary }]}>Alterar</Text>
          ) : null}
        </Pressable>
      ) : null}

      <View style={styles.timerArea}>
        <FocusTimer
          formattedTime={formattedTime}
          progress={progress}
          status={timer.status}
          mode={timer.mode}
        />
      </View>

      {isIdle ? (
        <View style={styles.durationSection}>
          <Text style={[styles.durationLabel, { color: colors.textSecondary }]}>
            {timer.mode === 'focus' ? 'Duração da sessão' : 'Duração da pausa'}
          </Text>

          <View style={styles.presetsRow}>
            {(timer.mode === 'focus' ? FOCUS_DURATION_PRESETS : BREAK_DURATION_PRESETS).map(
              (minutes) => {
                const currentMinutes =
                  timer.mode === 'focus'
                    ? settings.focusDurationMinutes
                    : settings.shortBreakMinutes;
                const active = currentMinutes === minutes;
                const activeColor =
                  timer.mode === 'break' ? colors.breakAccent : colors.primary;
                const activeBg =
                  timer.mode === 'break' ? colors.breakLight : colors.primaryLight;

                return (
                  <Pressable
                    key={minutes}
                    onPress={() => {
                      if (timer.mode === 'focus') {
                        void setFocusDuration(minutes);
                      } else {
                        void setShortBreakDuration(minutes);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${minutes} minutos`}
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        backgroundColor: active ? activeBg : colors.surface,
                        borderColor: active ? activeColor : colors.border,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.presetText,
                        { color: active ? activeColor : colors.textSecondary },
                      ]}>
                      {minutes} min
                    </Text>
                  </Pressable>
                );
              },
            )}
          </View>

          {timer.mode === 'focus' ? (
            <View style={styles.fineAdjustRow}>
              <Pressable
                onPress={() => {
                  void setFocusDuration(settings.focusDurationMinutes - 5);
                }}
                disabled={settings.focusDurationMinutes <= MIN_FOCUS_MINUTES}
                accessibilityRole="button"
                accessibilityLabel="Diminuir 5 minutos"
                style={({ pressed }) => [
                  styles.adjustButton,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity:
                      settings.focusDurationMinutes <= MIN_FOCUS_MINUTES
                        ? 0.4
                        : pressed
                          ? 0.75
                          : 1,
                  },
                ]}>
                <Text style={[styles.adjustText, { color: colors.textSecondary }]}>-5 min</Text>
              </Pressable>

              <Text style={[styles.adjustValue, { color: colors.textSecondary }]}>
                {settings.focusDurationMinutes} minutos
              </Text>

              <Pressable
                onPress={() => {
                  void setFocusDuration(settings.focusDurationMinutes + 5);
                }}
                disabled={settings.focusDurationMinutes >= MAX_FOCUS_MINUTES}
                accessibilityRole="button"
                accessibilityLabel="Aumentar 5 minutos"
                style={({ pressed }) => [
                  styles.adjustButton,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity:
                      settings.focusDurationMinutes >= MAX_FOCUS_MINUTES
                        ? 0.4
                        : pressed
                          ? 0.75
                          : 1,
                  },
                ]}>
                <Text style={[styles.adjustText, { color: colors.textSecondary }]}>+5 min</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}

      {isCompleted ? (
        <View
          style={[
            styles.completionCard,
            getCardShadow(colors),
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View
            style={[
              styles.completionBadge,
              {
                backgroundColor:
                  lastCompletedMode === 'break' ? colors.breakLight : colors.successLight,
              },
            ]}>
            <Ionicons
              name={lastCompletedMode === 'break' ? 'sunny-outline' : 'checkmark-circle'}
              size={22}
              color={lastCompletedMode === 'break' ? colors.breakAccent : colors.success}
            />
          </View>

          <Text style={[styles.completionTitle, { color: colors.text }]}>
            {lastCompletedMode === 'break'
              ? 'Pausa finalizada'
              : 'Sessão de foco concluída'}
          </Text>
          <Text style={[styles.completionDesc, { color: colors.textSecondary }]}>
            {lastCompletedMode === 'break'
              ? 'Tudo pronto para iniciar um novo ciclo de concentração quando quiser.'
              : `Sua sessão foi registrada nas estatísticas. Deseja fazer uma pausa curta de ${settings.shortBreakMinutes} min?`}
          </Text>

          <View style={styles.completionActions}>
            {lastCompletedMode === 'break' ? (
              <Pressable
                onPress={() => {
                  void dismissCompletionPrompt();
                }}
                accessibilityRole="button"
                accessibilityLabel="Preparar nova sessão de foco"
                style={({ pressed }) => [
                  styles.mainControl,
                  {
                    backgroundColor: pressed ? colors.primaryPressed : colors.primary,
                  },
                ]}>
                <Text style={[styles.mainControlText, { color: colors.primaryText }]}>
                  Voltar ao foco
                </Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  onPress={() => {
                    void startShortBreak(settings.shortBreakMinutes);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Iniciar pausa curta de ${settings.shortBreakMinutes} minutos`}
                  style={({ pressed }) => [
                    styles.mainControl,
                    {
                      backgroundColor: colors.breakAccent,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}>
                  <Ionicons name="cafe-outline" size={18} color={colors.primaryText} />
                  <Text style={[styles.mainControlText, { color: colors.primaryText }]}>
                    Iniciar pausa ({settings.shortBreakMinutes} min)
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    void dismissCompletionPrompt();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Pular pausa e voltar para nova sessão de foco"
                  style={({ pressed }) => [
                    styles.secondaryControl,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <Text style={[styles.secondaryControlText, { color: colors.textSecondary }]}>
                    Agora não
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.controlsArea}>
          {isIdle ? (
            <Pressable
              onPress={() => {
                void startTimer(activeTaskId);
              }}
              accessibilityRole="button"
              accessibilityLabel={
                timer.mode === 'break' ? 'Iniciar pausa curta' : 'Iniciar sessão de foco'
              }
              style={({ pressed }) => [
                styles.mainControl,
                {
                  backgroundColor:
                    timer.mode === 'break'
                      ? colors.breakAccent
                      : pressed
                        ? colors.primaryPressed
                        : colors.primary,
                },
              ]}>
              <Ionicons name="play" size={20} color={colors.primaryText} />
              <Text style={[styles.mainControlText, { color: colors.primaryText }]}>
                {timer.mode === 'break' ? 'Iniciar pausa' : 'Iniciar foco'}
              </Text>
            </Pressable>
          ) : null}

          {isRunning ? (
            <Pressable
              onPress={() => {
                void pauseTimer();
              }}
              accessibilityRole="button"
              accessibilityLabel="Pausar timer"
              style={({ pressed }) => [
                styles.mainControl,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderWidth: 1,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <Ionicons name="pause" size={20} color={colors.text} />
              <Text style={[styles.mainControlText, { color: colors.text }]}>Pausar</Text>
            </Pressable>
          ) : null}

          {isPaused ? (
            <Pressable
              onPress={() => {
                void resumeTimer();
              }}
              accessibilityRole="button"
              accessibilityLabel="Retomar timer"
              style={({ pressed }) => [
                styles.mainControl,
                {
                  backgroundColor:
                    timer.mode === 'break'
                      ? colors.breakAccent
                      : pressed
                        ? colors.primaryPressed
                        : colors.primary,
                },
              ]}>
              <Ionicons name="play" size={20} color={colors.primaryText} />
              <Text style={[styles.mainControlText, { color: colors.primaryText }]}>
                Retomar
              </Text>
            </Pressable>
          ) : null}

          {isRunning || isPaused ? (
            <View style={styles.secondaryControlsRow}>
              <Pressable
                onPress={() => {
                  void completeEarly();
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  timer.mode === 'break' ? 'Concluir pausa agora' : 'Concluir sessão agora'
                }
                style={({ pressed }) => [
                  styles.secondaryControl,
                  styles.flexOne,
                  {
                    backgroundColor: colors.primaryLight,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}>
                <Ionicons name="checkmark-outline" size={18} color={colors.primary} />
                <Text style={[styles.secondaryControlText, { color: colors.primary }]}>
                  Concluir
                </Text>
              </Pressable>

              <Pressable
                onPress={handleCancel}
                accessibilityRole="button"
                accessibilityLabel={
                  timer.mode === 'break' ? 'Encerrar pausa' : 'Cancelar sessão'
                }
                style={({ pressed }) => [
                  styles.secondaryControl,
                  styles.flexOne,
                  {
                    backgroundColor: colors.dangerLight,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}>
                <Ionicons name="close-outline" size={18} color={colors.danger} />
                <Text style={[styles.secondaryControlText, { color: colors.danger }]}>
                  {timer.mode === 'break' ? 'Encerrar' : 'Cancelar'}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      )}

      <TaskPickerModal
        visible={pickerVisible}
        tasks={tasks}
        selectedTaskId={activeTaskId}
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
  },
  title: {
    ...Typography.titleLarge,
  },
  subtitle: {
    ...Typography.body,
  },
  modeSwitch: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  modeButton: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  modeButtonText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  taskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  taskPillTextGroup: {
    flex: 1,
    gap: 2,
  },
  taskPillLabel: {
    ...Typography.micro,
    letterSpacing: 0.6,
  },
  taskPillTitle: {
    ...Typography.bodyMedium,
  },
  changeLabel: {
    ...Typography.caption,
    fontWeight: '600',
  },
  timerArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  durationSection: {
    gap: Spacing.md,
  },
  durationLabel: {
    ...Typography.caption,
    textAlign: 'center',
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  presetChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  presetText: {
    ...Typography.caption,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  fineAdjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  adjustButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  adjustText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  adjustValue: {
    ...Typography.caption,
    minWidth: 84,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  controlsArea: {
    gap: Spacing.md,
  },
  mainControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    borderRadius: Radius.pill,
  },
  mainControlText: {
    ...Typography.titleSmall,
  },
  secondaryControlsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  secondaryControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
  },
  secondaryControlText: {
    ...Typography.bodyMedium,
    fontWeight: '600',
  },
  flexOne: {
    flex: 1,
  },
  completionCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  completionBadge: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completionTitle: {
    ...Typography.titleMedium,
    textAlign: 'center',
  },
  completionDesc: {
    ...Typography.body,
    textAlign: 'center',
  },
  completionActions: {
    width: '100%',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
});
