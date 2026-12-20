import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWorkoutSync } from '@/lib/use-workout-sync';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; key: string; icon: IconName }[] = [
  { name: 'index', key: 'home', icon: 'home-outline' },
  { name: 'workout', key: 'workout', icon: 'barbell-outline' },
  { name: 'routines', key: 'routines', icon: 'list-outline' },
  { name: 'exercises', key: 'exercises', icon: 'fitness-outline' },
  { name: 'profile', key: 'profile', icon: 'person-outline' },
];

export default function TabLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  useWorkoutSync();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.ink,
        tabBarInactiveTintColor: theme.ink2,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.line },
        tabBarLabelStyle: { fontFamily: Fonts.medium, fontSize: 11 },
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(`tabs.${tab.key}`),
            tabBarIcon: ({ color, size }) => <Ionicons name={tab.icon} size={size} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
