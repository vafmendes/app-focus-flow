import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Radius, Spacing, Typography, useAppTheme } from '@/constants/theme';
import type { TimerMode, TimerStatus } from '@/features/focus/focus.types';

interface FocusTimerProps {
  formattedTime: string;
  progress: number;
  status: TimerStatus;
  mode: TimerMode;
  size?: number;
}

const STATUS_LABELS: Record<TimerStatus, string> = {
  idle: 'Pronto para começar',
  running: 'Em andamento',
  paused: 'Pausado',
  completed: 'Concluído',
};

export function FocusTimer({
  formattedTime,
  progress,
  status,
  mode,
  size = 248,
}: FocusTimerProps) {
  const { colors } = useAppTheme();

  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.min(1, Math.max(0, progress));
  const strokeDashoffset = circumference * (1 - clampedProgress);

  const accentColor = mode === 'break' ? colors.breakAccent : colors.primary;
  const badgeBg = mode === 'break' ? colors.breakLight : colors.primaryLight;
  const modeLabel = mode === 'break' ? 'Pausa curta' : 'Sessão de foco';

  return (
    <View
      style={styles.container}
      accessibilityRole="timer"
      accessibilityLabel={`${modeLabel}, ${STATUS_LABELS[status]}, tempo restante ${formattedTime}`}>
      <View style={[styles.ringWrapper, { width: size, height: size }]}>
        <Svg width={size} height={size} style={styles.svg}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.surfaceSubtle}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={accentColor}
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>

        <View style={styles.centerContent}>
          <View style={[styles.modePill, { backgroundColor: badgeBg }]}>
            <Text style={[styles.modeText, { color: accentColor }]}>{modeLabel}</Text>
          </View>

          <Text
            style={[styles.timeText, { color: colors.text }]}
            maxFontSizeMultiplier={1.25}>
            {formattedTime}
          </Text>

          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            {STATUS_LABELS[status]}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.lg,
  },
  modePill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  modeText: {
    ...Typography.micro,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  timeText: {
    ...Typography.heroTimer,
    fontVariant: ['tabular-nums'],
    marginTop: Spacing.xs,
  },
  statusText: {
    ...Typography.caption,
  },
});
