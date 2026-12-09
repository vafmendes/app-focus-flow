import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import {
  Radius,
  Spacing,
  Typography,
  getCardShadow,
  useAppTheme,
} from '@/constants/theme';
import type { DailyStat } from '@/features/statistics/statistics.service';

interface WeeklyChartProps {
  days: DailyStat[];
}

export function WeeklyChart({ days }: WeeklyChartProps) {
  const { colors } = useAppTheme();

  const maxMinutes = Math.max(25, ...days.map((day) => day.minutes));
  const chartWidth = 320;
  const chartHeight = 148;
  const barAreaHeight = 96;
  const topOffset = 22;
  const slotWidth = chartWidth / Math.max(1, days.length);
  const barWidth = 22;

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
      accessibilityLabel={`Resumo dos últimos 7 dias: ${days
        .map((d) => `${d.weekdayLabel} ${d.minutes} minutos`)
        .join(', ')}`}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Últimos 7 dias</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Minutos focados por dia
        </Text>
      </View>

      <View style={styles.svgContainer}>
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {days.map((day, index) => {
            const xCenter = index * slotWidth + slotWidth / 2;
            const barX = xCenter - barWidth / 2;
            const ratio = day.minutes > 0 ? day.minutes / maxMinutes : 0;
            const barHeight = day.minutes > 0 ? Math.max(8, ratio * barAreaHeight) : 4;
            const barY = topOffset + (barAreaHeight - barHeight);

            const fill =
              day.minutes === 0
                ? colors.surfaceSubtle
                : day.isToday
                  ? colors.primary
                  : colors.breakAccent;

            return (
              <ReactFragmentWrapper key={day.dateKey}>
                {day.minutes > 0 ? (
                  <SvgText
                    x={xCenter}
                    y={barY - 6}
                    fontSize={10}
                    fontWeight="600"
                    fill={colors.textSecondary}
                    textAnchor="middle">
                    {day.minutes}m
                  </SvgText>
                ) : null}

                <Rect
                  x={barX}
                  y={barY}
                  width={barWidth}
                  height={barHeight}
                  rx={6}
                  ry={6}
                  fill={fill}
                />

                <SvgText
                  x={xCenter}
                  y={topOffset + barAreaHeight + 18}
                  fontSize={11}
                  fontWeight={day.isToday ? '700' : '500'}
                  fill={day.isToday ? colors.primary : colors.textSecondary}
                  textAnchor="middle">
                  {day.weekdayLabel}
                </SvgText>
              </ReactFragmentWrapper>
            );
          })}
        </Svg>
      </View>
    </View>
  );
}

function ReactFragmentWrapper({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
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
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  title: {
    ...Typography.titleSmall,
  },
  subtitle: {
    ...Typography.caption,
  },
  svgContainer: {
    width: '100%',
    alignItems: 'center',
  },
});
