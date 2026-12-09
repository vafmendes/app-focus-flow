import { Platform, useColorScheme } from 'react-native';

export const Colors = {
  light: {
    background: '#F6F8F6',
    surface: '#FFFFFF',
    surfaceSubtle: '#EDF2EF',
    border: '#DCE4DF',
    text: '#16201D',
    textSecondary: '#55655F',
    textMuted: '#7A8882',
    primary: '#2B6E63',
    primaryPressed: '#225950',
    primaryLight: '#E3F0ED',
    primaryText: '#FFFFFF',
    breakAccent: '#3F7D96',
    breakLight: '#E5F0F5',
    success: '#2D7A56',
    successLight: '#E4F3EB',
    warning: '#B87324',
    warningLight: '#FBF0E2',
    danger: '#BD4B48',
    dangerLight: '#FAEAE9',
    neutralBadge: '#E9EEEC',
    neutralBadgeText: '#4E5D57',
    tabBarBackground: '#FFFFFF',
    tabBarBorder: '#E3EAE6',
    shadow: '#16201D',
  },
  dark: {
    background: '#101514',
    surface: '#18201E',
    surfaceSubtle: '#212C29',
    border: '#2B3834',
    text: '#EDF2F0',
    textSecondary: '#A3B1AC',
    textMuted: '#7B8A84',
    primary: '#56B2A3',
    primaryPressed: '#459B8D',
    primaryLight: '#1A332F',
    primaryText: '#0D1816',
    breakAccent: '#64A8C4',
    breakLight: '#1A2E38',
    success: '#57B585',
    successLight: '#193225',
    warning: '#E09B4B',
    warningLight: '#352818',
    danger: '#E0736F',
    dangerLight: '#361E1E',
    neutralBadge: '#25302D',
    neutralBadgeText: '#B7C4BF',
    tabBarBackground: '#151C1A',
    tabBarBorder: '#24302C',
    shadow: '#000000',
  },
} as const;

export type ThemeColors = (typeof Colors)['light'] | (typeof Colors)['dark'];

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const Typography = {
  heroTimer: {
    fontSize: 52,
    lineHeight: 60,
    fontWeight: '700' as const,
    letterSpacing: -1,
  },
  titleLarge: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  titleMedium: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  titleSmall: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  micro: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600' as const,
  },
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'sans-serif',
    mono: 'monospace',
  },
  web: {
    sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
});

export function getCardShadow(colors: ThemeColors) {
  return Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 1,
    },
    default: {},
  });
}

export function useAppTheme() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  return {
    isDark,
    colors: Colors[isDark ? 'dark' : 'light'],
  };
}
