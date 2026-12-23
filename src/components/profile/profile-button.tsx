import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { Avatar } from '@/components/ui/avatar';
import { PressScale } from '@/components/ui/motion';
import { useAuth } from '@/lib/auth-context';
import { useProfile } from '@/lib/profile';

/** Photo de profil en haut à droite d'un onglet : ouvre le profil et les réglages. */
export function ProfileButton() {
  const { t } = useTranslation();
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user.id;
  const name = useProfile((s) => (s.userId === userId ? s.displayName : ''));
  const url = useProfile((s) => (s.userId === userId ? s.avatarUrl : null));

  useEffect(() => {
    if (userId) void useProfile.getState().load(userId);
  }, [userId]);

  return (
    <PressScale onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel={t('profile.title')} hitSlop={8}>
      <Avatar url={url} name={name || session?.user.email || ''} size={44} />
    </PressScale>
  );
}
