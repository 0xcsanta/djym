import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AuthScreen, FormError } from '@/components/auth/auth-screen';
import { CaptchaNote } from '@/components/auth/captcha-note';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { authErrorKey, isValidEmail } from '@/lib/auth-errors';
import { captchaToken } from '@/lib/captcha';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setError(null);
    if (!isValidEmail(email)) return setError(t('auth.errors.emailInvalid'));
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { captchaToken: await captchaToken() });
    setLoading(false);
    if (err) return setError(t(authErrorKey(err)));
    router.push({ pathname: '/verify', params: { email: email.trim(), mode: 'recovery' } });
  };

  return (
    <AuthScreen back title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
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
          onSubmitEditing={send}
        />
        <FormError message={error} />
        <Button label={t('auth.sendCode')} onPress={send} loading={loading} />
        <CaptchaNote />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({ group: { gap: Spacing.three } });
