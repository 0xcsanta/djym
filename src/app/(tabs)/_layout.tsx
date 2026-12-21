import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { useEffect, type ComponentProps } from 'react';
import { useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import { glassBlur } from '@/components/ui/glass';
import { TAB_BAR_HEIGHT, useTabBarOffset } from '@/components/ui/tab-bar-space';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { useWorkoutSync } from '@/lib/use-workout-sync';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; key: string; icon: IconName; active: IconName }[] = [
  { name: 'index', key: 'home', icon: 'home-outline', active: 'home' },
  { name: 'train', key: 'train', icon: 'barbell-outline', active: 'barbell' },
  { name: 'nutrition', key: 'nutrition', icon: 'nutrition-outline', active: 'nutrition' },
  { name: 'profile', key: 'profile', icon: 'person-outline', active: 'person' },
];

export default function TabLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const offset = useTabBarOffset();
  // pilule centrée, pas plus large que 420 px (utile sur ordinateur)
  const { width } = useWindowDimensions();
  const barWidth = Math.min(width - 32, 420);
  useWorkoutSync();
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);

  useEffect(() => {
    if (userId) void useAccount.getState().load(userId);
  }, [userId]);

  // premier passage : les questions de départ (seulement une fois le profil lu, pour ne rien deviner hors ligne)
  if (account?.loaded && !account.onboardedAt) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accentText,
        tabBarInactiveTintColor: theme.ink2,
        tabBarActiveBackgroundColor: theme.tabActive,
        // barre flottante en forme de pilule, en verre, posée au-dessus du contenu
        tabBarStyle: [
          {
            position: 'absolute',
            left: (width - barWidth) / 2,
            width: barWidth,
            bottom: offset,
            height: TAB_BAR_HEIGHT,
            paddingTop: 0,
            paddingBottom: 0,
            paddingHorizontal: 6,
            borderRadius: TAB_BAR_HEIGHT / 2,
            borderWidth: 1,
            borderTopWidth: 1,
            borderColor: theme.glassLine,
            borderTopColor: theme.glassEdge,
            backgroundColor: theme.tabBar,
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.5)',
          },
          glassBlur,
        ],
        tabBarItemStyle: { marginVertical: 6, borderRadius: (TAB_BAR_HEIGHT - 12) / 2, overflow: 'hidden' },
        tabBarLabelStyle: { fontFamily: Fonts.semibold, fontSize: 11 },
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(`tabs.${tab.key}`),
            tabBarIcon: ({ color, focused }) => (
              <Ionicons name={focused ? tab.active : tab.icon} size={22} color={color as string} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
