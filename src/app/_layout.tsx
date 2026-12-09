import { useEffect } from 'react';
import { Platform } from 'react-native';
import { DarkTheme, DefaultTheme, Tabs, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppTheme } from '@/constants/theme';
import { useFocusStore } from '@/features/focus/focus.store';
import { useFocusTimerRunner } from '@/features/focus/useFocusTimer';
import { useTaskStore } from '@/features/tasks/task.store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isDark, colors } = useAppTheme();

  const hydrateTasks = useTaskStore((state) => state.hydrate);
  const tasksHydrated = useTaskStore((state) => state.isHydrated);

  const hydrateFocus = useFocusStore((state) => state.hydrate);
  const focusHydrated = useFocusStore((state) => state.isHydrated);

  useFocusTimerRunner();

  useEffect(() => {
    void Promise.all([hydrateTasks(), hydrateFocus()]);
  }, [hydrateTasks, hydrateFocus]);

  useEffect(() => {
    if (tasksHydrated && focusHydrated) {
      void SplashScreen.hideAsync();
    }
  }, [tasksHydrated, focusHydrated]);

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.background,
          card: colors.tabBarBackground,
          text: colors.text,
          border: colors.tabBarBorder,
          primary: colors.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.background,
          card: colors.tabBarBackground,
          text: colors.text,
          border: colors.tabBarBorder,
          primary: colors.primary,
        },
      };

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navTheme}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textMuted,
            tabBarStyle: {
              backgroundColor: colors.tabBarBackground,
              borderTopColor: colors.tabBarBorder,
              borderTopWidth: 1,
              height: Platform.OS === 'ios' ? 84 : 64,
              paddingTop: 6,
              paddingBottom: Platform.OS === 'ios' ? 24 : 8,
            },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '600',
            },
          }}>
          <Tabs.Screen
            name="index"
            options={{
              title: 'Início',
              tabBarAccessibilityLabel: 'Aba Início',
              tabBarIcon: ({ focused, size }) => (
                <Ionicons
                  name={focused ? 'home' : 'home-outline'}
                  size={size}
                  color={focused ? colors.primary : colors.textMuted}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="tasks"
            options={{
              title: 'Tarefas',
              tabBarAccessibilityLabel: 'Aba Tarefas',
              tabBarIcon: ({ focused, size }) => (
                <Ionicons
                  name={focused ? 'checkbox' : 'checkbox-outline'}
                  size={size}
                  color={focused ? colors.primary : colors.textMuted}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="focus"
            options={{
              title: 'Foco',
              tabBarAccessibilityLabel: 'Aba Foco',
              tabBarIcon: ({ focused, size }) => (
                <Ionicons
                  name={focused ? 'timer' : 'timer-outline'}
                  size={size}
                  color={focused ? colors.primary : colors.textMuted}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="statistics"
            options={{
              title: 'Estatísticas',
              tabBarAccessibilityLabel: 'Aba Estatísticas',
              tabBarIcon: ({ focused, size }) => (
                <Ionicons
                  name={focused ? 'bar-chart' : 'bar-chart-outline'}
                  size={size}
                  color={focused ? colors.primary : colors.textMuted}
                />
              ),
            }}
          />
        </Tabs>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
