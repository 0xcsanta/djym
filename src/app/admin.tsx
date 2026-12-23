import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AuthScreen, FormError } from '@/components/auth/auth-screen';
import { Bars } from '@/components/ui/bars';
import { Button } from '@/components/ui/button';
import { Grow } from '@/components/ui/motion';
import { OtpInput } from '@/components/ui/otp-input';
import { IconButton, Page } from '@/components/ui/page';
import { Segmented } from '@/components/ui/segmented';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import INVITES from '@/constants/invites.json';
import { Radius, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import {
  adminSignOut,
  fetchAdminStats,
  hasAdminSession,
  requestAdminCode,
  verifyAdminCode,
  type AdminStats,
  type Signups,
} from '@/lib/admin';
import { authErrorKey, isValidEmail, OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from '@/lib/auth-errors';

type Period = 'week' | 'month' | 'total';

/** djym.app/admin : réservée à un seul compte, connexion par code reçu par email. */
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
  return state === 'out' ? <Login error={error} onDone={load} /> : <Stats stats={stats} error={error} onRefresh={load} onLeave={leave} />;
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

function Stats({ stats, error, onRefresh, onLeave }: { stats: AdminStats | null; error: string | null; onRefresh: () => Promise<unknown>; onLeave: () => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const back = useBack('/');
  const [period, setPeriod] = useState<Period>('week');
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const number = (n: number) => new Intl.NumberFormat(i18n.language).format(n);

  // les versions française et anglaise d'une phrase portent le même numéro : on les additionne
  const clicks = (code: string) => stats?.invites.find((s) => s.code === code)?.[period] ?? 0;
  const rows = INVITES[lang].phrases
    .map((phrase, i) => {
      const fr = clicks(`fr-${i + 1}`);
      const en = clicks(`en-${i + 1}`);
      return { phrase, fr, en, sum: fr + en };
    })
    .sort((a, b) => b.sum - a.sum);
  const total = rows.reduce((n, r) => n + r.sum, 0);
  const best = rows[0]?.sum ?? 0;

  return (
    <Page title={t('admin.title')} onBack={back} right={<IconButton icon="refresh" label={t('admin.refresh')} onPress={() => void onRefresh()} />}>
      <FormError message={error} />
      {stats ? (
        <>
          <SignupsChart signups={stats.signups} />
          <Text variant="heading" accessibilityRole="header" style={styles.section}>
            {t('admin.invites')}
          </Text>
          <Segmented
            items={[
              { key: 'week', label: t('admin.periods.week') },
              { key: 'month', label: t('admin.periods.month') },
              { key: 'total', label: t('admin.periods.total') },
            ]}
            value={period}
            onChange={setPeriod}
          />
          <View>
            <Text variant="display">{number(total)}</Text>
            <Text tone="ink2">{t('admin.clicks', { count: total })}</Text>
          </View>
          <View style={styles.rows}>
            {rows.map((r) => (
              <View key={r.phrase} style={styles.row}>
                <View style={styles.line}>
                  <Text variant="bodyStrong" style={styles.phrase}>
                    {r.phrase}
                  </Text>
                  <Text variant="bodyStrong">{number(r.sum)}</Text>
                </View>
                <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
                  <Grow
                    axis="width"
                    value={best ? r.sum / best : 0}
                    style={[styles.bar, { backgroundColor: r.sum && r.sum === best ? theme.primary : theme.ink2 }]}
                  />
                </View>
                {r.en ? (
                  <Text variant="caption" tone="ink2">
                    {t('admin.split', { fr: number(r.fr), en: number(r.en) })}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
          <Text variant="caption" tone="ink2">
            {t('admin.note')}
          </Text>
        </>
      ) : null}
      <Button variant="ghost" label={t('auth.signOut')} onPress={onLeave} />
    </Page>
  );
}

/** Une barre par semaine ; toucher une barre affiche son nombre au-dessus. */
function SignupsChart({ signups: { total, weeks } }: { signups: Signups }) {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState(weeks.length - 1);
  // « 2026-12-21 » est un jour, pas une heure : midi évite de tomber la veille selon le fuseau
  const day = (iso: string) => new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' }).format(new Date(`${iso}T12:00:00`));
  const when = (i: number) => (i === weeks.length - 1 ? t('admin.thisWeek') : t('admin.weekOf', { date: day(weeks[i].week) }));
  const week = weeks[selected];
  if (!week) return null;
  return (
    <View style={styles.chart}>
      <Text variant="heading" accessibilityRole="header">
        {t('admin.signups')}
      </Text>
      <View accessibilityLiveRegion="polite">
        <Text variant="display">{new Intl.NumberFormat(i18n.language).format(week.signups)}</Text>
        <Text tone="ink2">{when(selected)}</Text>
      </View>
      <Bars
        values={weeks.map((w) => w.signups)}
        labels={weeks.map((w, i) => `${when(i)}, ${w.signups}`)}
        from={day(weeks[0].week)}
        to={t('admin.thisWeek')}
        selected={selected}
        onSelect={setSelected}
        label={t('admin.signups')}
      />
      <Text variant="caption" tone="ink2">
        {t('admin.accounts', { count: total })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: Spacing.two },
  section: { marginTop: Spacing.three },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  form: { gap: Spacing.three },
  rows: { gap: Spacing.four, paddingVertical: Spacing.two },
  row: { gap: Spacing.two },
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.three },
  phrase: { flex: 1 },
  track: { height: 10, borderRadius: Radius.pill, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: Radius.pill },
});
