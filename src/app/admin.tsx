import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AdminDashboard } from '@/components/admin/dashboard';
import { AuthScreen, FormError } from '@/components/auth/auth-screen';
import { Button } from '@/components/ui/button';
import { OtpInput } from '@/components/ui/otp-input';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  adminSignOut,
  fetchAdminStats,
  hasAdminSession,
  requestAdminCode,
  verifyAdminCode,
  type AdminStats,
} from '@/lib/admin';
import { authErrorKey, isValidEmail, OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from '@/lib/auth-errors';

/** djym.app/app/admin : réservée à un seul compte, connexion par code reçu par email. */
export default function AdminScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [state, setState] = useState<'loading' | 'out' | 'in'>('loading');
  const [error, setError] = useState<string | null>(null);

  /** Charge les chiffres ; renvoie le message à afficher si l'accès est refusé. */
  const load = useCallback(async () => {
    const result = await fetchAdminStats();
    if (result === 'forbidden') {
      const refusal = t('admin.forbidden');
      await adminSignOut();
      setStats(null);
      setError(refusal);
      setState('out');
      return refusal;
    }
    setError(result === 'error' ? t('admin.loadError') : null);
    if (result !== 'error') setStats(result);
    setState('in');
    return null;
  }, [t]);

  useEffect(() => {
    void hasAdminSession().then((yes) => {
      if (yes) void load();
      else setState('out');
    });
  }, [load]);

  const leave = async () => {
    await adminSignOut();
    setStats(null);
    setError(null);
    setState('out');
  };

  if (state === 'loading') {
    return (
      <View style={[styles.loading, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.ink2} />
      </View>
    );
  }
  return state === 'out' ? <Login error={error} onDone={load} /> : <AdminDashboard stats={stats} error={error} onRefresh={load} onLeave={leave} />;
}

function Login({ error: initialError, onDone }: { error: string | null; onDone: () => Promise<string | null> }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const send = async () => {
    if (busy) return;
    if (!isValidEmail(email)) return setError(t('auth.errors.emailInvalid'));
    setBusy(true);
    setError(null);
    const ok = await requestAdminCode(email);
    setBusy(false);
    if (!ok) return setError(t('auth.errors.generic'));
    setCode('');
    setStep('code');
    setCooldown(RESEND_COOLDOWN_SECONDS);
  };

  const verify = async (value = code) => {
    if (value.length !== OTP_LENGTH || busy) return;
    setBusy(true);
    setError(null);
    const err = await verifyAdminCode(email, value);
    if (err) {
      setCode('');
      setError(t(authErrorKey(err)));
    } else {
      const refusal = await onDone();
      if (refusal) {
        setCode('');
        setError(refusal);
      }
    }
    setBusy(false);
  };

  if (step === 'email') {
    return (
      <AuthScreen title={t('admin.title')} subtitle={t('admin.loginHint')}>
        <View style={styles.form}>
          <TextField
            label={t('auth.email')}
            value={email}
            onChangeText={setEmail}
            placeholder={t('auth.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            autoFocus
            returnKeyType="send"
            onSubmitEditing={send}
          />
          <FormError message={error} />
          <Button label={t('auth.sendCode')} onPress={send} loading={busy} />
        </View>
      </AuthScreen>
    );
  }
  return (
    <AuthScreen title={t('admin.codeTitle')} subtitle={t('admin.codeHint', { email: email.trim() })}>
      <View style={styles.form}>
        <OtpInput length={OTP_LENGTH} value={code} onChange={setCode} onComplete={verify} error={!!error} accessibilityLabel={t('auth.codeLabel')} />
        <FormError message={error} />
        <Button label={t('auth.verify')} onPress={() => verify()} loading={busy} disabled={code.length !== OTP_LENGTH} />
        <Button
          variant="ghost"
          label={cooldown > 0 ? t('auth.resendIn', { seconds: cooldown }) : t('auth.resend')}
          onPress={send}
          disabled={cooldown > 0}
        />
        <Button
          variant="ghost"
          label={t('auth.changeEmail')}
          onPress={() => {
            setError(null);
            setStep('email');
          }}
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  form: { gap: Spacing.three },
});
