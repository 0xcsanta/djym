import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

const CREDITS = [
  { key: 'data', url: 'https://github.com/yuhonas/free-exercise-db' },
  { key: 'illustrations', url: 'https://github.com/everkinetic/data' },
  { key: 'fonts', url: 'https://github.com/Omnibus-Type/Archivo' },
  { key: 'code', url: 'https://github.com/0xcsanta/djym' },
] as const;

export default function ProfileScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { session } = useAuth();
  return (
    <PlaceholderScreen section="profile">
      <View style={styles.account}>
        <Text tone="ink2">{session?.user.email}</Text>
        <Button variant="secondary" label={t('auth.signOut')} onPress={() => supabase.auth.signOut()} />
      </View>

      <View style={[styles.credits, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text variant="heading" accessibilityRole="header">
          {t('credits.title')}
        </Text>
        {CREDITS.map((c) => (
          <Pressable key={c.key} onPress={() => Linking.openURL(c.url)} accessibilityRole="link">
            <Text variant="caption" tone="ink2">
              {t(`credits.${c.key}`)}{' '}
              <Text variant="caption" tone="accentText">
                {c.url.replace('https://', '')}
              </Text>
            </Text>
          </Pressable>
        ))}
      </View>
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  account: { gap: Spacing.three, marginTop: Spacing.four },
  credits: { gap: Spacing.three, marginTop: Spacing.five, padding: Spacing.three, borderRadius: Radius.lg, borderWidth: 1 },
});
