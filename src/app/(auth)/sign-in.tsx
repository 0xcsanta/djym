import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AuthScreen, Divider, FormError } from '@/components/auth/auth-screen';
import { Wordmark } from '@/components/brand/wordmark';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { authErrorKey, isValidEmail } from '@/lib/auth-errors';
import { signInWithProvider } from '@/lib/oauth';
import { supabase } from '@/lib/supabase';

export default function SignInScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setError(null);
    if (!isValidEmail(email)) return setError(t('auth.errors.emailInvalid'));
    setLoading('email');
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(null);
    if (!err) return; // la session change, le routeur affiche l'app
    if (err.code === 'email_not_confirmed') {
      await supabase.auth.resend({ type: 'signup', email: email.trim() });
      router.push({ pathname: '/verify', params: { email: email.trim(), mode: 'signup' } });
      return;
    }
    setError(t(authErrorKey(err)));
  };

  const google = async () => {
    setError(null);
    setLoading('google');
    try {
      await signInWithProvider('google');
    } catch (err) {
      setError(t(authErrorKey(err as Error)));
    } finally {
      setLoading(null);
    }
  };

  return (
    <AuthScreen
      header={
        <View style={styles.brand}>
          <Wordmark />
          <Text tone="ink2">{t('auth.tagline')}</Text>
        </View>
      }>
      <View style={styles.group}>
        <Button
          variant="secondary"
          label={t('auth.continueWithGoogle')}
          onPress={google}
          loading={loading === 'google'}
          icon={<Ionicons name="logo-google" size={20} color={theme.ink} />}
        />
        <Button
          variant="secondary"
          label={t('auth.continueWithApple')}
          disabled
          badge={t('auth.soon')}
          icon={<Ionicons name="logo-apple" size={20} color={theme.ink} />}
        />
      </View>

      <Divider label={t('auth.or')} />

      <View style={styles.group}>
        <TextField
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <TextField
          label={t('auth.password')}
          value={password}
          onChangeText={setPassword}
          password
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={signIn}
        />
        <View style={styles.forgot}>
          <Link href={{ pathname: '/forgot-password', params: { email } }} asChild>
            <Button variant="ghost" label={t('auth.forgotPassword')} />
          </Link>
        </View>
        <FormError message={error} />
        <Button label={t('auth.signIn')} onPress={signIn} loading={loading === 'email'} />
      </View>

      <View style={styles.footer}>
        <Text tone="ink2">{t('auth.noAccount')}</Text>
        <Link href="/sign-up" asChild>
          <Button variant="ghost" label={t('auth.createAccount')} />
        </Link>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  brand: { gap: Spacing.two, marginTop: Spacing.five, marginBottom: Spacing.two },
  group: { gap: Spacing.three },
  forgot: { alignItems: 'flex-end', marginTop: -Spacing.two },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' },
});
