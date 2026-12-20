import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { ActiveWorkout } from '@/components/workout/active-workout';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { useWorkout } from '@/lib/workout-store';

/**
 * Séance en cours, en plein écran (sans la barre d'onglets).
 * Quand la séance se termine ou est abandonnée, on revient à l'onglet Entraînement.
 */
export default function WorkoutRoute() {
  const theme = useTheme();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const active = useWorkout((s) => (s.active && s.active.userId === userId ? s.active : null));

  useEffect(() => {
    if (!active) router.dismissTo({ pathname: '/train', params: { section: 'workout' } });
  }, [active, router]);

  if (!active) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return <ActiveWorkout workout={active} />;
}
