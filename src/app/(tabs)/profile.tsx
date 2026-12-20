import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();
  return (
    <PlaceholderScreen section="profile">
      <View style={{ gap: Spacing.three, marginTop: Spacing.four }}>
        <Text tone="ink2">{session?.user.email}</Text>
        <Button variant="secondary" label={t('auth.signOut')} onPress={() => supabase.auth.signOut()} />
      </View>
    </PlaceholderScreen>
  );
}
