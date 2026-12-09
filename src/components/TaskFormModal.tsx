import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Radius, Spacing, Typography, useAppTheme } from '@/constants/theme';
import {
  MAX_TASK_TITLE_LENGTH,
  PRIORITY_METADATA,
  validateTaskTitle,
} from '@/features/tasks/task.service';
import type { Task, TaskInput, TaskPriority } from '@/features/tasks/task.types';

interface TaskFormModalProps {
  visible: boolean;
  editingTask?: Task | null;
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<{ ok: boolean; error?: string }>;
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export function TaskFormModal({
  visible,
  editingTask,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      {visible ? (
        <TaskFormContent
          key={editingTask?.id ?? 'new-task'}
          editingTask={editingTask}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Modal>
  );
}

interface TaskFormContentProps {
  editingTask?: Task | null;
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<{ ok: boolean; error?: string }>;
}

function TaskFormContent({
  editingTask,
  onClose,
  onSubmit,
}: TaskFormContentProps) {
  const { colors } = useAppTheme();
  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [priority, setPriority] = useState<TaskPriority>(
    editingTask?.priority ?? 'medium',
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = async () => {
    const validation = validateTaskTitle(title);
    if (!validation.valid) {
      setError(validation.error ?? 'Título inválido.');
      return;
    }

    setIsSubmitting(true);
    const result = await onSubmit({ title: validation.normalizedTitle, priority });
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Não foi possível salvar a tarefa.');
      return;
    }

    onClose();
  };

  const priorityColors: Record<TaskPriority, { bg: string; fg: string; border: string }> = {
    low: {
      bg: colors.neutralBadge,
      fg: colors.neutralBadgeText,
      border: colors.border,
    },
    medium: {
      bg: colors.warningLight,
      fg: colors.warning,
      border: colors.warning,
    },
    high: {
      bg: colors.dangerLight,
      fg: colors.danger,
      border: colors.danger,
    },
  };

  const priorityIcons = {
    low: 'arrow-down-circle-outline',
    medium: 'remove-circle-outline',
    high: 'arrow-up-circle-outline',
  } as const;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}>
      <Pressable style={styles.backdrop} onPress={onClose} />

      <View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {editingTask ? 'Editar tarefa' : 'Nova tarefa'}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Fechar formulário"
            hitSlop={8}>
            <Ionicons name="close" size={22} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              O que você quer focar?
            </Text>
            <Text style={[styles.counter, { color: colors.textMuted }]}>
              {title.trim().length}/{MAX_TASK_TITLE_LENGTH}
            </Text>
          </View>

          <TextInput
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              if (error) setError(null);
            }}
            placeholder="Ex.: Revisar resumo de arquitetura"
            placeholderTextColor={colors.textMuted}
            maxLength={MAX_TASK_TITLE_LENGTH}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => {
              void handleSave();
            }}
            accessibilityLabel="Título da tarefa"
            style={[
              styles.input,
              {
                backgroundColor: colors.background,
                borderColor: error ? colors.danger : colors.border,
                color: colors.text,
              },
            ]}
          />

          {error ? (
            <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.danger }]}>
              {error}
            </Text>
          ) : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Prioridade
          </Text>

          <View style={styles.priorityRow}>
            {PRIORITIES.map((item) => {
              const selected = priority === item;
              const palette = priorityColors[item];
              return (
                <Pressable
                  key={item}
                  onPress={() => setPriority(item)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={PRIORITY_METADATA[item].label}
                  style={({ pressed }) => [
                    styles.priorityChip,
                    {
                      backgroundColor: selected ? palette.bg : colors.background,
                      borderColor: selected ? palette.border : colors.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <Ionicons
                    name={priorityIcons[item]}
                    size={16}
                    color={selected ? palette.fg : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.priorityText,
                      { color: selected ? palette.fg : colors.textSecondary },
                    ]}>
                    {PRIORITY_METADATA[item].shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.footer}>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancelar"
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                backgroundColor: colors.surfaceSubtle,
                opacity: pressed ? 0.75 : 1,
              },
            ]}>
            <Text style={[styles.secondaryButtonText, { color: colors.textSecondary }]}>
              Cancelar
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void handleSave();
            }}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel={editingTask ? 'Salvar alterações' : 'Criar tarefa'}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: pressed ? colors.primaryPressed : colors.primary,
                opacity: isSubmitting ? 0.6 : 1,
              },
            ]}>
            <Text style={[styles.primaryButtonText, { color: colors.primaryText }]}>
              {editingTask ? 'Salvar' : 'Criar tarefa'}
            </Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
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
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    ...Typography.titleMedium,
  },
  fieldGroup: {
    gap: Spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    ...Typography.caption,
  },
  counter: {
    ...Typography.micro,
    fontVariant: ['tabular-nums'],
  },
  input: {
    ...Typography.body,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  errorText: {
    ...Typography.caption,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  priorityChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  priorityText: {
    ...Typography.caption,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...Typography.bodyMedium,
    fontWeight: '600',
  },
  primaryButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...Typography.bodyMedium,
    fontWeight: '600',
  },
});
