import { StyleSheet, Text, View } from 'react-native';

import {
  Radius,
  Spacing,
  Typography,
  getCardShadow,
  useAppTheme,
} from '@/constants/theme';
import type { ConsistencyDay } from '@/features/statistics/statistics.service';

interface ConsistencyGridProps {
  days: ConsistencyDay[];
}

export function ConsistencyGrid({ days }: ConsistencyGridProps) {
  const { colors, isDark } = useAppTheme();

  const levelColor = (intensity: 0 | 1 | 2 | 3): string => {
    if (intensity === 0) return colors.surfaceSubtle;
    if (intensity === 1) return isDark ? '#214A43' : '#CBE5DF';
    if (intensity === 2) return isDark ? '#357D71' : '#7DBBB0';
    return colors.primary;
  };

  const activeDaysCount = days.filter((day) => day.minutes > 0).length;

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
      accessibilityLabel={`Consistência nos últimos 28 dias: ${activeDaysCount} dias com sessões concluídas`}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Consistência (28 dias)</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {activeDaysCount} {activeDaysCount === 1 ? 'dia ativo' : 'dias ativos'}
        </Text>
      </View>

      <View style={styles.grid}>
        {days.map((day) => (
          <View
            key={day.dateKey}
            style={[
              styles.cell,
              {
                backgroundColor: levelColor(day.intensity),
                borderColor: day.isToday ? colors.text : 'transparent',
                borderWidth: day.isToday ? 1.5 : 0,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.legendRow}>
        <Text style={[styles.legendText, { color: colors.textMuted }]}>Menos</Text>
        <View style={styles.legendDots}>
          {([0, 1, 2, 3] as const).map((level) => (
            <View
              key={level}
              style={[styles.legendDot, { backgroundColor: levelColor(level) }]}
            />
          ))}
        </View>
        <Text style={[styles.legendText, { color: colors.textMuted }]}>Mais</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  title: {
    ...Typography.titleSmall,
  },
  subtitle: {
    ...Typography.caption,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  cell: {
    width: '12.2%',
    aspectRatio: 1,
    borderRadius: Radius.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.xs,
  },
  legendDots: {
    flexDirection: 'row',
    gap: 4,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  legendText: {
    ...Typography.micro,
  },
});
