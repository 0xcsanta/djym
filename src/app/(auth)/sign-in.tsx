import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AuthScreen, Divider, FormError } from '@/components/auth/auth-screen';
import { CaptchaNote } from '@/components/auth/captcha-note';
import { Wordmark } from '@/components/brand/wordmark';
import { Button } from '@/components/ui/button';
import { SafariNotice } from '@/components/ui/safari-notice';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { authErrorKey, isValidEmail, PASSWORD_MIN_LENGTH } from '@/lib/auth-errors';
import { captchaToken } from '@/lib/captcha';
import { isLeakedPassword } from '@/lib/leaked-password';
import { signInWithProvider } from '@/lib/oauth';
import { supabase } from '@/lib/supabase';

/** Connexion et inscription au même endroit : un email, un mot de passe, puis l'un des deux boutons. */
export default function SignInScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState<'signUp' | 'signIn' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ email?: string; password?: string }>({});
  const address = email.trim();

  const toVerify = () => router.push({ pathname: '/verify', params: { email: address, mode: 'signup' } });

  /** Null si on est connecté ou envoyé vers la vérification de l'email. */
  const trySignIn = async () => {
    const { error: err } = await supabase.auth.signInWithPassword({ email: address, password, options: { captchaToken: await captchaToken() } });
    if (!err) return null; // la session change, le routeur affiche l'app
    if (err.code !== 'email_not_confirmed') return err;
    await supabase.auth.resend({ type: 'signup', email: address, options: { captchaToken: await captchaToken() } });
    toVerify();
    return null;
  };

  const check = (minLength: number, short: string) => {
    const next: typeof fieldError = {};
    if (!isValidEmail(email)) next.email = t('auth.errors.emailInvalid');
    if (password.length < minLength) next.password = t(short);
    setError(null);
    setFieldError(next);
    return !next.email && !next.password;
  };

  const signIn = async () => {
    if (!check(1, 'auth.errors.passwordMissing')) return;
    setLoading('signIn');
    const err = await trySignIn();
    setLoading(null);
    if (err) setError(t(authErrorKey(err)));
  };

  // les conditions d'utilisation et l'âge sont demandés juste après, au début des questions de départ
  const signUp = async () => {
    if (!check(PASSWORD_MIN_LENGTH, 'auth.errors.passwordTooShort')) return;
    setLoading('signUp');
    if (await isLeakedPassword(password)) {
      setLoading(null);
      return setFieldError({ password: t('auth.errors.passwordLeaked') });
    }
    const { data, error: err } = await supabase.auth.signUp({
      email: address,
      password,
      // la langue choisit la version de l'email (français ou anglais) et celle du profil
      options: { data: { language: i18n.language === 'fr' ? 'fr' : 'en' }, captchaToken: await captchaToken() },
    });
    // compte déjà créé : Supabase répond sans erreur mais n'envoie aucun code. On essaie de connecter la personne.
    if (err?.code === 'user_already_exists' || err?.code === 'email_exists' || (!err && data.user?.identities?.length === 0)) {
      const refused = await trySignIn();
      setLoading(null);
      if (refused) setError(t(refused.code === 'invalid_credentials' ? 'auth.errors.userExists' : authErrorKey(refused)));
      return;
    }
    setLoading(null);
    if (err) return setError(t(authErrorKey(err)));
    toVerify();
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
      <SafariNotice />
      <View style={styles.group}>
        <TextField
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          error={fieldError.email}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <TextField
          label={t('auth.password')}
          hint={t('auth.passwordHint')}
          value={password}
          onChangeText={setPassword}
          error={fieldError.password}
          password
          autoComplete="current-password"
          textContentType="password"
        />
        <FormError message={error} />
        <View style={styles.buttons}>
          <Button label={t('auth.createAccount')} onPress={signUp} loading={loading === 'signUp'} disabled={!!loading && loading !== 'signUp'} />
          <Button
            variant="secondary"
            label={t('auth.signIn')}
            onPress={signIn}
            loading={loading === 'signIn'}
            disabled={!!loading && loading !== 'signIn'}
          />
          <Link href={{ pathname: '/forgot-password', params: { email } }} asChild>
            <Button variant="ghost" label={t('auth.forgotPassword')} />
          </Link>
        </View>
        <CaptchaNote />
      </View>

      <Divider label={t('auth.or')} />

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

      <View style={styles.footer}>
        {(['terms', 'privacy'] as const).map((page) => (
          <Text key={page} variant="caption" tone="ink2" style={styles.legal} onPress={() => router.push(`/${page}`)} accessibilityRole="link">
            {t(`auth.${page}`)}
          </Text>
        ))}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  brand: { gap: Spacing.two, marginTop: Spacing.five, marginBottom: Spacing.two },
  group: { gap: Spacing.three },
  buttons: { gap: Spacing.two },
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: Spacing.four },
  legal: { paddingVertical: Spacing.two, textDecorationLine: 'underline' },
});
