import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { useEffect, type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

import { Pop } from '@/components/ui/motion';
import { TAB_BAR_HEIGHT, useTabBarInset } from '@/components/ui/tab-bar-space';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { useWorkoutSync } from '@/lib/use-workout-sync';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; key: string; icon: IconName; active: IconName }[] = [
  { name: 'index', key: 'today', icon: 'home-outline', active: 'home' },
  { name: 'train', key: 'train', icon: 'barbell-outline', active: 'barbell' },
  { name: 'nutrition', key: 'nutrition', icon: 'nutrition-outline', active: 'nutrition' },
  { name: 'progress', key: 'progress', icon: 'stats-chart-outline', active: 'stats-chart' },
];

export default function TabLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const inset = useTabBarInset();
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
        animation: 'fade',
        // l'onglet ouvert est en clair, les autres en gris : le bleu reste pour l'action de l'écran
        tabBarActiveTintColor: theme.ink,
        tabBarInactiveTintColor: theme.ink2,
        tabBarStyle: {
          // posée par-dessus le contenu : dans la PWA iPhone, une barre dans le flux peut sortir de l'écran
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: TAB_BAR_HEIGHT + inset,
          paddingTop: 0,
          paddingBottom: inset,
          backgroundColor: theme.bg,
          borderTopWidth: 1,
          borderTopColor: theme.line,
          boxShadow: 'none',
        },
        tabBarItemStyle: { paddingTop: 2 },
        tabBarIconStyle: { height: 26, flexShrink: 0 },
        tabBarLabelStyle: { fontFamily: Fonts.semibold, fontSize: 12, lineHeight: 16 },
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(`tabs.${tab.key}`),
            tabBarIcon: ({ color, focused }) => (
              <Pop on={focused} from={0.7}>
                <Ionicons name={focused ? tab.active : tab.icon} size={23} color={color as string} />
              </Pop>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
