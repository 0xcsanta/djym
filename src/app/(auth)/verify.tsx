import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AuthScreen, FormError } from '@/components/auth/auth-screen';
import { CaptchaNote } from '@/components/auth/captcha-note';
import { Button } from '@/components/ui/button';
import { OtpInput } from '@/components/ui/otp-input';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';
import { authErrorKey, OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from '@/lib/auth-errors';
import { captchaToken } from '@/lib/captcha';
import { supabase } from '@/lib/supabase';

/**
 * mode=signup : confirmer l'inscription. mode=recovery : code reçu pour le mot de passe oublié.
 * Le bouton de l'email ouvre /verify?mode=…&email=…&code=… : le code est rempli et validé tout seul.
 */
export default function VerifyScreen() {
  const { t } = useTranslation();
  const { setRecovering } = useAuth();
  const params = useLocalSearchParams<{ email: string; mode: 'signup' | 'recovery'; code?: string }>();
  // un « + » non encodé dans l'URL devient une espace ; une adresse email n'en contient jamais
  const email = (params.email ?? '').replace(/ /g, '+');
  const mode = params.mode === 'recovery' ? 'recovery' : 'signup';
  const linkCode = (params.code ?? '').replace(/\D/g, '').slice(0, OTP_LENGTH);
  const [code, setCode] = useState(linkCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const verify = async (value = code) => {
    if (value.length !== OTP_LENGTH || loading) return;
    setError(null);
    setInfo(null);
    setLoading(true);
    if (mode === 'recovery') setRecovering(true); // avant la session, pour rester sur ces écrans
    const { error: err } = await supabase.auth.verifyOtp({
      email,
      token: value,
      type: mode === 'recovery' ? 'recovery' : 'email',
    });
    setLoading(false);
    if (err) {
      if (mode === 'recovery') setRecovering(false);
      setCode('');
      return setError(t(authErrorKey(err)));
    }
    if (mode === 'recovery') router.replace('/new-password');
    // mode signup : la session arrive, le routeur affiche l'app
  };

  const linkHandled = useRef(false);
  useEffect(() => {
    if (linkHandled.current || !email || linkCode.length !== OTP_LENGTH) return;
    linkHandled.current = true;
    verify(linkCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'ouverture depuis l'email
  }, []);

  const resend = async () => {
    setError(null);
    setInfo(null);
    const options = { captchaToken: await captchaToken() };
    const { error: err } =
      mode === 'recovery'
        ? await supabase.auth.resetPasswordForEmail(email, options)
        : await supabase.auth.resend({ type: 'signup', email, options });
    if (err) return setError(t(authErrorKey(err)));
    setInfo(t('auth.codeSent'));
    setCooldown(RESEND_COOLDOWN_SECONDS);
  };

  return (
    <AuthScreen back title={t('auth.verifyTitle')} subtitle={t('auth.verifySubtitle', { email })}>
      <View style={styles.group}>
        <OtpInput
          length={OTP_LENGTH}
          value={code}
          onChange={setCode}
          onComplete={verify}
          error={!!error}
          accessibilityLabel={t('auth.codeLabel')}
        />
        <FormError message={error} />
        {info ? (
          <Text variant="label" tone="okText" style={styles.center} accessibilityLiveRegion="polite">
            {info}
          </Text>
        ) : null}
        <Button label={t('auth.verify')} onPress={() => verify()} loading={loading} disabled={code.length !== OTP_LENGTH} />
        <Text variant="label" tone="ink2" style={styles.center}>
          {t('auth.codeSpam')}
        </Text>
        <Button
          variant="ghost"
          label={cooldown > 0 ? t('auth.resendIn', { seconds: cooldown }) : t('auth.resend')}
          onPress={resend}
          disabled={cooldown > 0}
        />
        <CaptchaNote />
        <Button variant="ghost" label={t('auth.changeEmail')} onPress={() => router.back()} />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.three },
  center: { textAlign: 'center' },
});
