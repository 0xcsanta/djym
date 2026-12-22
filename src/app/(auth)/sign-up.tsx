import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AuthScreen, FormError } from '@/components/auth/auth-screen';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { authErrorKey, isValidEmail, PASSWORD_MIN_LENGTH } from '@/lib/auth-errors';
import i18n from '@/i18n';
import { isLeakedPassword } from '@/lib/leaked-password';
import { supabase } from '@/lib/supabase';

export default function SignUpScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ email?: string; password?: string }>({});
  const [accepted, setAccepted] = useState(false);
  const [acceptError, setAcceptError] = useState(false);

  const signUp = async () => {
    setError(null);
    const next: typeof fieldError = {};
    if (!isValidEmail(email)) next.email = t('auth.errors.emailInvalid');
    if (password.length < PASSWORD_MIN_LENGTH) next.password = t('auth.errors.passwordTooShort');
    setFieldError(next);
    setAcceptError(!accepted);
    if (next.email || next.password || !accepted) return;

    setLoading(true);
    if (await isLeakedPassword(password)) {
      setLoading(false);
      return setFieldError({ password: t('auth.errors.passwordLeaked') });
    }
    const { error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // la langue choisit la version de l'email (français ou anglais) et celle du profil
      options: {
        data: { language: i18n.language === 'fr' ? 'fr' : 'en', terms_accepted_at: new Date().toISOString() },
      },
    });
    setLoading(false);
    if (err) return setError(t(authErrorKey(err)));
    router.push({ pathname: '/verify', params: { email: email.trim(), mode: 'signup' } });
  };

  return (
    <AuthScreen back title={t('auth.signUpTitle')} subtitle={t('auth.signUpSubtitle')}>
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
        />
        <TextField
          label={t('auth.password')}
          hint={t('auth.passwordHint')}
          value={password}
          onChangeText={setPassword}
          error={fieldError.password}
          password
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={signUp}
        />
        <Checkbox
          checked={accepted}
          onChange={(v) => {
            setAccepted(v);
            if (v) setAcceptError(false);
          }}
          error={acceptError}
          accessibilityLabel={t('legal.acceptLabel')}>
          <Text variant="label" tone={acceptError ? 'danger' : 'ink2'}>
            {t('legal.acceptStart')}
            <Text variant="label" tone="accentText" onPress={() => router.push('/terms')} accessibilityRole="link">
              {t('legal.terms')}
            </Text>
            {t('legal.acceptAnd')}
            <Text variant="label" tone="accentText" onPress={() => router.push('/privacy')} accessibilityRole="link">
              {t('legal.privacy')}
            </Text>
            .
          </Text>
        </Checkbox>
        <FormError message={error} />
        <Button label={t('auth.signUp')} onPress={signUp} loading={loading} />
      </View>
      <View style={styles.footer}>
        <Text tone="ink2">{t('auth.haveAccount')}</Text>
        <Link href="/sign-in" replace asChild>
          <Button variant="ghost" label={t('auth.signIn')} />
        </Link>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.three },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' },
});
