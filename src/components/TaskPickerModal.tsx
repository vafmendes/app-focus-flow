import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Radius, Spacing, Typography, useAppTheme } from '@/constants/theme';
import { PRIORITY_METADATA, sortTasks } from '@/features/tasks/task.service';
import type { Task } from '@/features/tasks/task.types';

interface TaskPickerModalProps {
  visible: boolean;
  tasks: Task[];
  selectedTaskId?: string;
  onSelect: (taskId?: string) => void;
  onClose: () => void;
}

export function TaskPickerModal({
  visible,
  tasks,
  selectedTaskId,
  onSelect,
  onClose,
}: TaskPickerModalProps) {
  const { colors } = useAppTheme();
  const pendingTasks = sortTasks(tasks).filter((task) => !task.completedAt);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              Associar tarefa ao foco
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Fechar seleção de tarefa"
              hitSlop={8}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            <Pressable
              onPress={() => {
                onSelect(undefined);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: !selectedTaskId }}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: !selectedTaskId ? colors.primaryLight : colors.background,
                  borderColor: !selectedTaskId ? colors.primary : colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              <Ionicons
                name="sparkles-outline"
                size={18}
                color={!selectedTaskId ? colors.primary : colors.textSecondary}
              />
              <View style={styles.optionTextGroup}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>
                  Sessão livre (sem tarefa)
                </Text>
                <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
                  Focar sem vincular a uma tarefa específica
                </Text>
              </View>
            </Pressable>

            {pendingTasks.map((task) => {
              const selected = task.id === selectedTaskId;
              return (
                <Pressable
                  key={task.id}
                  onPress={() => {
                    onSelect(task.id);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.option,
                    {
                      backgroundColor: selected ? colors.primaryLight : colors.background,
                      borderColor: selected ? colors.primary : colors.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <Ionicons
                    name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                  <View style={styles.optionTextGroup}>
                    <Text style={[styles.optionTitle, { color: colors.text }]} numberOfLines={2}>
                      {task.title}
                    </Text>
                    <Text style={[styles.optionSub, { color: colors.textSecondary }]}>
                      {PRIORITY_METADATA[task.priority].label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}

            {pendingTasks.length === 0 ? (
              <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
                Nenhuma tarefa pendente no momento. Você pode criar tarefas na aba Tarefas.
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(16, 21, 20, 0.45)',
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '75%',
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.titleMedium,
  },
  list: {
    maxHeight: 360,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  optionTextGroup: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    ...Typography.bodyMedium,
  },
  optionSub: {
    ...Typography.caption,
  },
  emptyHint: {
    ...Typography.caption,
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
});
