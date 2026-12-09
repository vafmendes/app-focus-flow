import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { TaskCard } from '@/components/TaskCard';
import { TaskFormModal } from '@/components/TaskFormModal';
import { Radius, Spacing, Typography, useAppTheme } from '@/constants/theme';
import { useFocusStore } from '@/features/focus/focus.store';
import { filterTasks } from '@/features/tasks/task.service';
import { useTaskStore } from '@/features/tasks/task.store';
import type { Task, TaskFilter, TaskInput } from '@/features/tasks/task.types';

const FILTER_OPTIONS: { key: TaskFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'pending', label: 'Pendentes' },
  { key: 'completed', label: 'Concluídas' },
];

export default function TasksScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  const tasks = useTaskStore((state) => state.tasks);
  const selectedTaskId = useTaskStore((state) => state.selectedTaskId);
  const isHydrated = useTaskStore((state) => state.isHydrated);
  const storageError = useTaskStore((state) => state.storageError);
  const addTask = useTaskStore((state) => state.addTask);
  const editTask = useTaskStore((state) => state.editTask);
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const selectTask = useTaskStore((state) => state.selectTask);
  const clearStorageError = useTaskStore((state) => state.clearStorageError);

  const setTimerTask = useFocusStore((state) => state.setTimerTask);

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const visibleTasks = useMemo(() => filterTasks(tasks, filter), [tasks, filter]);
  const pendingCount = useMemo(
    () => tasks.filter((task) => !task.completedAt).length,
    [tasks],
  );
  const completedCount = tasks.length - pendingCount;

  const openCreateModal = () => {
    setEditingTask(null);
    setModalVisible(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setModalVisible(true);
  };

  const handleSubmit = async (input: TaskInput) => {
    if (editingTask) {
      return editTask(editingTask.id, input);
    }
    return addTask(input);
  };

  const handleDelete = (task: Task) => {
    const message = `Excluir "${task.title}"? Essa ação não pode ser desfeita.`;

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        void deleteTask(task.id);
      }
      return;
    }

    Alert.alert('Excluir tarefa', message, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void deleteTask(task.id);
        },
      },
    ]);
  };

  const handleSelectForFocus = async (taskId: string) => {
    selectTask(taskId);
    await setTimerTask(taskId);
    router.push('/focus');
  };

  return (
    <ScreenContainer
      isLoading={!isHydrated}
      errorMessage={storageError}
      onDismissError={clearStorageError}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.text }]}>Tarefas</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {pendingCount} {pendingCount === 1 ? 'pendente' : 'pendentes'} · {completedCount}{' '}
            {completedCount === 1 ? 'concluída' : 'concluídas'}
          </Text>
        </View>

        <Pressable
          onPress={openCreateModal}
          accessibilityRole="button"
          accessibilityLabel="Criar nova tarefa"
          style={({ pressed }) => [
            styles.addButton,
            {
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            },
          ]}>
          <Ionicons name="add" size={18} color={colors.primaryText} />
          <Text style={[styles.addButtonText, { color: colors.primaryText }]}>
            Nova
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.filterRow,
          { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
        ]}>
        {FILTER_OPTIONS.map((option) => {
          const active = filter === option.key;
          return (
            <Pressable
              key={option.key}
              onPress={() => setFilter(option.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Filtrar tarefas: ${option.label}`}
              style={({ pressed }) => [
                styles.filterChip,
                {
                  backgroundColor: active ? colors.surface : 'transparent',
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <Text
                style={[
                  styles.filterText,
                  { color: active ? colors.text : colors.textSecondary },
                ]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {visibleTasks.length === 0 ? (
        tasks.length === 0 ? (
          <EmptyState
            icon="leaf-outline"
            title="Sua lista está tranquila"
            description="Adicione uma tarefa simples para organizar sua próxima sessão de foco."
            actionLabel="Criar primeira tarefa"
            onAction={openCreateModal}
          />
        ) : (
          <EmptyState
            icon="checkmark-done-outline"
            title={
              filter === 'pending'
                ? 'Nenhuma tarefa pendente'
                : 'Nenhuma tarefa concluída ainda'
            }
            description={
              filter === 'pending'
                ? 'Você concluiu todas as tarefas pendentes. Crie outra ou aproveite o momento.'
                : 'Conclua uma tarefa para vê-la registrada aqui.'
            }
          />
        )
      ) : (
        <View style={styles.list}>
          {visibleTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isSelected={task.id === selectedTaskId}
              onToggle={(id) => {
                void toggleTask(id);
              }}
              onSelectForFocus={(id) => {
                void handleSelectForFocus(id);
              }}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          ))}
        </View>
      )}

      <TaskFormModal
        visible={modalVisible}
        editingTask={editingTask}
        onClose={() => setModalVisible(false)}
        onSubmit={handleSubmit}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  titleBlock: {
    gap: 2,
    flex: 1,
  },
  title: {
    ...Typography.titleLarge,
  },
  subtitle: {
    ...Typography.caption,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.pill,
  },
  addButtonText: {
    ...Typography.bodyMedium,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  filterChip: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  filterText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  list: {
    gap: Spacing.md,
  },
});
