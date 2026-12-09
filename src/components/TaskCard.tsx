import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  Radius,
  Spacing,
  Typography,
  getCardShadow,
  useAppTheme,
} from '@/constants/theme';
import { PRIORITY_METADATA } from '@/features/tasks/task.service';
import type { Task, TaskPriority } from '@/features/tasks/task.types';

interface TaskCardProps {
  task: Task;
  isSelected?: boolean;
  onToggle: (taskId: string) => void;
  onSelectForFocus?: (taskId: string) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
}

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const PRIORITY_ICONS: Record<TaskPriority, IoniconName> = {
  high: 'arrow-up-circle-outline',
  medium: 'remove-circle-outline',
  low: 'arrow-down-circle-outline',
};

export function TaskCard({
  task,
  isSelected = false,
  onToggle,
  onSelectForFocus,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const { colors } = useAppTheme();
  const isCompleted = Boolean(task.completedAt);

  const priorityStyleMap: Record<
    TaskPriority,
    { bg: string; fg: string }
  > = {
    high: { bg: colors.dangerLight, fg: colors.danger },
    medium: { bg: colors.warningLight, fg: colors.warning },
    low: { bg: colors.neutralBadge, fg: colors.neutralBadgeText },
  };

  const priorityTheme = priorityStyleMap[task.priority];
  const priorityMeta = PRIORITY_METADATA[task.priority];

  return (
    <View
      style={[
        styles.card,
        getCardShadow(colors),
        {
          backgroundColor: colors.surface,
          borderColor: isSelected && !isCompleted ? colors.primary : colors.border,
          borderWidth: isSelected && !isCompleted ? 1.5 : 1,
          opacity: isCompleted ? 0.78 : 1,
        },
      ]}>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => onToggle(task.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isCompleted }}
          accessibilityLabel={
            isCompleted
              ? `Marcar "${task.title}" como pendente`
              : `Concluir tarefa "${task.title}"`
          }
          hitSlop={8}
          style={({ pressed }) => [
            styles.checkbox,
            {
              backgroundColor: isCompleted ? colors.primary : 'transparent',
              borderColor: isCompleted ? colors.primary : colors.textMuted,
              opacity: pressed ? 0.7 : 1,
            },
          ]}>
          {isCompleted ? (
            <Ionicons name="checkmark" size={16} color={colors.primaryText} />
          ) : null}
        </Pressable>

        <View style={styles.content}>
          <Text
            style={[
              styles.title,
              {
                color: isCompleted ? colors.textMuted : colors.text,
                textDecorationLine: isCompleted ? 'line-through' : 'none',
              },
            ]}>
            {task.title}
          </Text>

          <View style={styles.badgesRow}>
            <View
              style={[styles.badge, { backgroundColor: priorityTheme.bg }]}
              accessibilityLabel={priorityMeta.label}>
              <Ionicons
                name={PRIORITY_ICONS[task.priority]}
                size={13}
                color={priorityTheme.fg}
              />
              <Text style={[styles.badgeText, { color: priorityTheme.fg }]}>
                {priorityMeta.shortLabel}
              </Text>
            </View>

            {isSelected && !isCompleted ? (
              <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="radio-button-on" size={12} color={colors.primary} />
                <Text style={[styles.badgeText, { color: colors.primary }]}>
                  Em foco
                </Text>
              </View>
            ) : null}

            {isCompleted ? (
              <View style={[styles.badge, { backgroundColor: colors.successLight }]}>
                <Ionicons name="checkmark-circle-outline" size={13} color={colors.success} />
                <Text style={[styles.badgeText, { color: colors.success }]}>
                  Concluída
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {onSelectForFocus || onEdit || onDelete ? (
        <View style={[styles.actionsRow, { borderTopColor: colors.surfaceSubtle }]}>
          {onSelectForFocus && !isCompleted ? (
            <Pressable
              onPress={() => onSelectForFocus(task.id)}
              accessibilityRole="button"
              accessibilityLabel={`Associar "${task.title}" à sessão de foco`}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  backgroundColor: isSelected ? colors.primaryLight : colors.surfaceSubtle,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              <Ionicons
                name={isSelected ? 'timer' : 'timer-outline'}
                size={15}
                color={isSelected ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.actionText,
                  { color: isSelected ? colors.primary : colors.textSecondary },
                ]}>
                {isSelected ? 'Selecionada' : 'Focar'}
              </Text>
            </Pressable>
          ) : null}

          <View style={styles.trailingActions}>
            {onEdit ? (
              <Pressable
                onPress={() => onEdit(task)}
                accessibilityRole="button"
                accessibilityLabel={`Editar tarefa "${task.title}"`}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.iconButton,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}>
                <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
              </Pressable>
            ) : null}

            {onDelete ? (
              <Pressable
                onPress={() => onDelete(task)}
                accessibilityRole="button"
                accessibilityLabel={`Excluir tarefa "${task.title}"`}
                hitSlop={6}
                style={({ pressed }) => [
                  styles.iconButton,
                  {
                    backgroundColor: colors.dangerLight,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}>
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: Radius.sm,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  content: {
    flex: 1,
    gap: Spacing.sm,
  },
  title: {
    ...Typography.bodyMedium,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  badgeText: {
    ...Typography.micro,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  actionText: {
    ...Typography.caption,
  },
  trailingActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginLeft: 'auto',
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
