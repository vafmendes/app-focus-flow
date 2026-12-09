import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import {
  Radius,
  Spacing,
  Typography,
  getCardShadow,
  useAppTheme,
} from '@/constants/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

interface StatCardProps {
  icon: IoniconName;
  label: string;
  value: string;
  subtitle?: string;
  accent?: 'primary' | 'break' | 'success';
}

export function StatCard({
  icon,
  label,
  value,
  subtitle,
  accent = 'primary',
}: StatCardProps) {
  const { colors } = useAppTheme();

  const accentPalette = {
    primary: { bg: colors.primaryLight, fg: colors.primary },
    break: { bg: colors.breakLight, fg: colors.breakAccent },
    success: { bg: colors.successLight, fg: colors.success },
  }[accent];

  return (
    <View
      style={[
        styles.card,
        getCardShadow(colors),
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
      accessible
      accessibilityLabel={`${label}: ${value}${subtitle ? `, ${subtitle}` : ''}`}>
      <View style={[styles.iconBox, { backgroundColor: accentPalette.bg }]}>
        <Ionicons name={icon} size={18} color={accentPalette.fg} />
      </View>

      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  value: {
    ...Typography.titleMedium,
    fontVariant: ['tabular-nums'],
  },
  label: {
    ...Typography.caption,
  },
  subtitle: {
    ...Typography.micro,
  },
});
