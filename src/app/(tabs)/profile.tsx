import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { GlassCard, ScreenGlow, useGlow } from '@/components/ui/glass';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { useTabBarSpace } from '@/components/ui/tab-bar-space';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, MaxContentWidth, Radius, Spacing, THEME_NAMES, Themes, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supportedLanguages, type Language } from '@/i18n';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchMeasurements, type Measurement } from '@/lib/body';
import { CYCLE_LENGTHS, cycleStatus, useCycle, useUserCycle } from '@/lib/cycle';
import { formatMinutes } from '@/lib/feed';
import { clearLocalData } from '@/lib/local-data';
import { useMorphology, useUserMorphology } from '@/lib/morphology';
import { useFasting } from '@/lib/fasting';
import { useMealPlan } from '@/lib/meal-plan';
import { useNutrition } from '@/lib/nutrition';
import { usePrefs } from '@/lib/prefs';
import { TRAINING_GOALS } from '@/lib/progression';
import { disablePush } from '@/lib/push';
import {
  deleteAccount,
  exportData,
  fetchProfileStats,
  pickAvatar,
  removeAvatar,
  setLanguage,
  useProfile,
  type ProfileStats,
} from '@/lib/profile';
import { supabase } from '@/lib/supabase';
import { useRecipes } from '@/lib/recipes';
import { useSupplements } from '@/lib/supplements';
import { formatNumber } from '@/lib/workout-math';

type IconName = ComponentProps<typeof Ionicons>['name'];

const CREDITS = [
  { key: 'data', url: 'https://github.com/yuhonas/free-exercise-db' },
  { key: 'illustrations', url: 'https://github.com/everkinetic/data' },
  { key: 'fonts', url: 'https://github.com/Omnibus-Type/Archivo' },
  { key: 'code', url: 'https://github.com/0xcsanta/djym' },
  { key: 'ciqual', url: 'https://ciqual.anses.fr' },
  { key: 'off', url: 'https://world.openfoodfacts.org' },
  { key: 'mediapipe', url: 'https://github.com/google-ai-edge/mediapipe' },
  { key: 'zxing', url: 'https://github.com/Sec-ant/zxing-wasm' },
  { key: 'ansur', url: 'https://www.openlab.psu.edu/ansur2/' },
] as const;

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuth().session?.user;
  const userId = user?.id;
  const lang = i18n.language;
  const displayName = useProfile((s) => (s.userId === userId ? s.displayName : ''));
  const avatarUrl = useProfile((s) => (s.userId === userId ? s.avatarUrl : null));
  const tabSpace = useTabBarSpace();
  const cameraGlow = useGlow(16);
  const currentTheme = usePrefs((s) => s.theme);
  const goal = usePrefs((s) => s.weeklyGoal);
  const trainingGoal = usePrefs((s) => s.trainingGoal);
  const warmupPrompt = usePrefs((s) => s.warmupPrompt);
  const stretchPrompt = usePrefs((s) => s.stretchPrompt);
  const currentLang: Language = lang.startsWith('fr') ? 'fr' : 'en';

  const [stats, setStats] = useState<ProfileStats | null>(null);
  // undefined = pas encore chargé, null = aucune pesée
  const [lastWeight, setLastWeight] = useState<Measurement | null | undefined>(undefined);
  const [sheet, setSheet] = useState<
    'name' | 'photo' | 'language' | 'goal' | 'training' | 'cycle' | 'health' | 'delete' | null
  >(null);
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const morphoReady = Object.keys(useUserMorphology(userId).profile).length > 0;
  const [withdrawing, setWithdrawing] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const cycle = useUserCycle(userId);
  const cycleNow = cycleStatus(cycle);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      void useProfile.getState().load(userId);
      void fetchProfileStats().then((s) => s && setStats(s));
      void fetchMeasurements().then((list) => {
        if (list) setLastWeight(list.find((m) => m.weight_kg !== null) ?? null);
      });
    }, [userId]),
  );

  const runExport = async () => {
    setExporting(true);
    setNotice(null);
    const ok = await exportData();
    setExporting(false);
    setNotice({ text: t(ok ? 'profile.exportDone' : 'profile.exportError'), error: !ok });
  };

  const changePhoto = async (action: 'choose' | 'remove') => {
    setSheet(null);
    if (!userId) return;
    setPhotoBusy(true);
    setPhotoError(false);
    const result = action === 'choose' ? await pickAvatar(userId) : (await removeAvatar(userId)) ? 'ok' : 'error';
    setPhotoBusy(false);
    setPhotoError(result === 'error');
  };

  const since = user?.created_at
    ? new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(new Date(user.created_at))
    : null;

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.three, paddingBottom: tabSpace }]}>
        <Text variant="display" accessibilityRole="header">
          {t('profile.title')}
        </Text>

        {/* Identité : photo modifiable, nom, email */}
        <GlassCard style={styles.idCard}>
          <Pressable
            onPress={() => setSheet('photo')}
            disabled={photoBusy}
            accessibilityRole="button"
            accessibilityLabel={t('profile.photo.change')}
            style={styles.avatarWrap}>
            <Avatar url={avatarUrl} name={displayName || user?.email || ''} size={104} ring />
            {photoBusy ? (
              <View style={[styles.avatarBusy, { backgroundColor: theme.glass }]}>
                <ActivityIndicator color={theme.ink} />
              </View>
            ) : null}
            <View style={[styles.camera, cameraGlow, { backgroundColor: theme.primary, borderColor: theme.bg }]}>
              <Ionicons name="camera" size={16} color={theme.onPrimary} />
            </View>
          </Pressable>
          {photoError ? (
            <Text variant="caption" tone="danger" style={styles.center} accessibilityLiveRegion="polite">
              {t('profile.photo.error')}
            </Text>
          ) : null}
          <Pressable
            onPress={() => setSheet('name')}
            accessibilityRole="button"
            accessibilityLabel={t('profile.editName')}
            style={styles.nameRow}>
            <Text variant="title" tone={displayName ? 'ink' : 'accentText'} numberOfLines={1} style={styles.shrink}>
              {displayName || t('profile.noName')}
            </Text>
            <Ionicons name="pencil" size={16} color={theme.ink2} />
          </Pressable>
          <View style={styles.idMeta}>
            <Text variant="caption" tone="ink2" numberOfLines={1}>
              {user?.email}
            </Text>
            {since ? (
              <View style={[styles.sincePill, { backgroundColor: theme.tabActive }]}>
                <Text variant="caption" style={{ color: theme.accentText, fontFamily: Fonts.semibold }}>
                  {t('profile.memberSince', { date: since })}
                </Text>
              </View>
            ) : null}
          </View>
        </GlassCard>

        {/* Totaux */}
        <GlassCard>
          <Text variant="label" tone="ink2" style={styles.upper}>
            {t('profile.lifetime')}
          </Text>
          <View style={styles.statsRow}>
            <Stat label={t('profile.stats.workouts')} value={stats ? formatNumber(stats.workouts, lang) : '–'} />
            <Stat
              label={t('profile.stats.volume')}
              value={
                !stats
                  ? '–'
                  : stats.volumeKg >= 10000
                    ? formatNumber(Math.round(stats.volumeKg / 100) / 10, lang)
                    : formatNumber(Math.round(stats.volumeKg), lang)
              }
              unit={stats && stats.volumeKg >= 10000 ? 't' : 'kg'}
            />
            <Stat label={t('profile.stats.time')} value={stats ? formatMinutes(stats.minutes) : '–'} />
          </View>
        </GlassCard>

        {/* Corps */}
        <Pressable
          onPress={() => router.push('/body')}
          accessibilityRole="button">
          <GlassCard style={styles.rowCard}>
            <View style={[styles.iconBox, { backgroundColor: theme.tabActive }]}>
              <Ionicons name="body-outline" size={22} color={theme.accentText} />
            </View>
            <View style={styles.flex}>
              <Text variant="heading">{t('profile.body')}</Text>
              {lastWeight ? (
                <Text variant="caption" tone="ink2">
                  {t('profile.lastWeight')} : {formatNumber(lastWeight.weight_kg as number, lang, 1)} kg ·{' '}
                  {new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(
                    new Date(`${lastWeight.measured_on}T12:00:00`),
                  )}
                </Text>
              ) : lastWeight === null ? (
                <Text variant="caption" tone="ink2">
                  {t('profile.bodyEmpty')}
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.ink2} />
          </GlassCard>
        </Pressable>

        {/* Morphologie */}
        <Pressable onPress={() => router.push('/morphology')} accessibilityRole="button">
          <GlassCard style={styles.rowCard}>
            <View style={[styles.iconBox, { backgroundColor: theme.tabActive }]}>
              <Ionicons name="accessibility-outline" size={22} color={theme.accentText} />
            </View>
            <View style={styles.flex}>
              <Text variant="heading">{t('morpho.entry')}</Text>
              <Text variant="caption" tone="ink2">
                {t('morpho.entryHint')}
              </Text>
            </View>
            {morphoReady ? (
              <Text variant="label" tone="accentText">
                {t('morpho.entryDone')}
              </Text>
            ) : null}
            <Ionicons name="chevron-forward" size={20} color={theme.ink2} />
          </GlassCard>
        </Pressable>

        {/* Réglages */}
        <Section title={t('profile.settings')}>
          <Text variant="label" tone="ink2">
            {t('profile.theme')}
          </Text>
          <View style={styles.themes} accessibilityRole="radiogroup">
            {THEME_NAMES.map((name) => {
              const c = Themes[name];
              const on = currentTheme === name;
              return (
                <Pressable
                  key={name}
                  onPress={() => usePrefs.getState().setTheme(name)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={t(`profile.themes.${name}`)}
                  style={[styles.themeCard, { backgroundColor: c.bg, borderColor: on ? c.primary : theme.line }]}>
                  <View style={[styles.swatchBar, { backgroundColor: c.surface2 }]}>
                    <View style={[styles.swatchFill, { backgroundColor: c.primary }]} />
                  </View>
                  <View style={[styles.swatchBtn, { backgroundColor: c.primary }]}>
                    <Text variant="caption" style={{ color: c.onPrimary, fontFamily: Fonts.bold }}>
                      djym
                    </Text>
                  </View>
                  <View style={styles.themeFoot}>
                    <Text variant="label" style={{ color: c.ink, fontFamily: Fonts.semibold }}>
                      {t(`profile.themes.${name}`)}
                    </Text>
                    {on ? <Ionicons name="checkmark-circle" size={20} color={c.primary} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Row
            icon="language-outline"
            label={t('profile.language')}
            value={t(`profile.languages.${currentLang}`)}
            onPress={() => setSheet('language')}
          />
          <Row
            icon="flag-outline"
            label={t('profile.weeklyGoal')}
            value={t('home.goalOption', { count: goal })}
            onPress={() => setSheet('goal')}
          />
          <Row
            icon="barbell-outline"
            label={t('profile.trainingGoal')}
            value={t(`profile.trainingGoalShort.${trainingGoal}`)}
            onPress={() => setSheet('training')}
          />
          <Row
            icon="calendar-outline"
            label={t('cycle.title')}
            value={
              cycleNow
                ? cycleNow.done
                  ? t('cycle.doneShort')
                  : t('cycle.weekOf', { week: cycleNow.week, weeks: cycleNow.weeks })
                : t('cycle.none')
            }
            onPress={() => setSheet('cycle')}
          />
          <Row
            icon="flame-outline"
            label={t('coach.settings.warmup')}
            value={t(warmupPrompt ? 'coach.settings.on' : 'coach.settings.off')}
            onPress={() => usePrefs.getState().setPrompt('warmupPrompt', !warmupPrompt)}
          />
          <Row
            icon="body-outline"
            label={t('coach.settings.stretch')}
            value={t(stretchPrompt ? 'coach.settings.on' : 'coach.settings.off')}
            onPress={() => usePrefs.getState().setPrompt('stretchPrompt', !stretchPrompt)}
          />
        </Section>

        {/* Santé */}
        <Section title={t('profile.health')}>
          <Row
            icon="person-circle-outline"
            label={t('profile.myProfile')}
            hint={t('profile.myProfileHint')}
            onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })}
          />
          <Row
            icon="shield-checkmark-outline"
            label={t('consent.title')}
            value={consented ? t('consent.given') : t('consent.notGiven')}
            onPress={() => {
              setConfirmWithdraw(false);
              setSheet('health');
            }}
          />
          <Row icon="medkit-outline" label={t('supplements.title')} onPress={() => router.push('/supplements')} />
        </Section>

        {/* Données */}
        <Section title={t('profile.data')}>
          {/* lecture de fichier : web seulement pour l'instant (l'app mobile demandera expo-document-picker) */}
          {Platform.OS === 'web' ? (
            <Row
              icon="cloud-upload-outline"
              label={t('imports.entry')}
              hint={t('imports.entryHint')}
              onPress={() => router.push('/import-history')}
            />
          ) : null}
          <Row
            icon="download-outline"
            label={t('profile.export')}
            hint={t('profile.exportHint')}
            onPress={runExport}
            busy={exporting}
          />
          {notice ? (
            <Text variant="caption" tone={notice.error ? 'danger' : 'okText'} accessibilityLiveRegion="polite">
              {notice.text}
            </Text>
          ) : null}
          <Row icon="lock-closed-outline" label={t('profile.privacy')} onPress={() => router.push('/privacy')} />
          <Row icon="document-text-outline" label={t('legal.terms')} onPress={() => router.push('/terms')} />
          <Row icon="information-circle-outline" label={t('legal.mentions')} onPress={() => router.push('/legal')} />
        </Section>

        {/* Compte */}
        <Section title={t('profile.account')}>
          <Row
            icon="log-out-outline"
            label={t('auth.signOut')}
            onPress={async () => {
              // téléphone partagé : plus de rappels pour ce compte sur cet appareil
              await disablePush().catch(() => undefined);
              await supabase.auth.signOut();
              clearLocalData();
            }}
          />
          <Row icon="trash-outline" label={t('profile.deleteAccount')} danger onPress={() => setSheet('delete')} />
        </Section>

        <GlassCard>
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
        </GlassCard>

        <Sheet visible={sheet === 'photo'} onClose={() => setSheet(null)} title={t('profile.photo.title')}>
          <SheetAction label={t('profile.photo.choose')} icon="images-outline" onPress={() => changePhoto('choose')} />
          {avatarUrl ? (
            <SheetAction label={t('profile.photo.remove')} icon="trash-outline" danger onPress={() => changePhoto('remove')} />
          ) : null}
        </Sheet>

        {sheet === 'name' && userId ? (
          <NameSheet userId={userId} initial={displayName} onClose={() => setSheet(null)} />
        ) : null}

        <Sheet visible={sheet === 'language'} onClose={() => setSheet(null)} title={t('profile.language')}>
          {supportedLanguages.map((l) => (
            <SheetAction
              key={l}
              label={t(`profile.languages.${l}`)}
              selected={currentLang === l}
              onPress={() => {
                setSheet(null);
                void setLanguage(userId, l);
              }}
            />
          ))}
        </Sheet>

        <Sheet visible={sheet === 'goal'} onClose={() => setSheet(null)} title={t('home.goalSheet')}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <SheetAction
              key={n}
              label={t('home.goalOption', { count: n })}
              selected={goal === n}
              onPress={() => {
                usePrefs.getState().setWeeklyGoal(n);
                setSheet(null);
              }}
            />
          ))}
        </Sheet>

        <Sheet visible={sheet === 'training'} onClose={() => setSheet(null)} title={t('profile.trainingGoal')}>
          <Text tone="ink2" style={styles.sheetHint}>
            {t('profile.trainingGoalHint')}
          </Text>
          {TRAINING_GOALS.map((g) => (
            <SheetAction
              key={g}
              label={t(`profile.trainingGoals.${g}`)}
              selected={trainingGoal === g}
              onPress={() => {
                usePrefs.getState().setTrainingGoal(g);
                setSheet(null);
              }}
            />
          ))}
        </Sheet>

        <Sheet visible={sheet === 'cycle'} onClose={() => setSheet(null)} title={t('cycle.title')}>
          <Text tone="ink2" style={styles.sheetHint}>
            {t('cycle.hint')}
          </Text>
          {CYCLE_LENGTHS.map((w) => (
            <SheetAction
              key={w}
              label={t('cycle.option', { weeks: w, work: w - 1 })}
              selected={cycle?.weeks === w && !cycleNow?.done}
              onPress={() => {
                if (userId) useCycle.getState().start(userId, w);
                setSheet(null);
              }}
            />
          ))}
          {cycle ? (
            <SheetAction
              label={t('cycle.stop')}
              icon="close-circle-outline"
              onPress={() => {
                useCycle.getState().stop();
                setSheet(null);
              }}
            />
          ) : null}
        </Sheet>

        <Sheet visible={sheet === 'health'} onClose={() => setSheet(null)} title={t('consent.title')}>
          {consented ? (
            <View style={styles.sheetPad}>
              {account?.healthConsentAt ? (
                <Text tone="ink2">
                  {t('consent.givenOn', { date: new Date(account.healthConsentAt).toLocaleDateString(lang) })}
                </Text>
              ) : null}
              <Text tone="ink2">{t('consent.withdrawHint')}</Text>
              {confirmWithdraw ? (
                <Button
                  variant="danger"
                  label={t('consent.withdrawConfirm')}
                  loading={withdrawing}
                  onPress={async () => {
                    if (!userId) return;
                    setWithdrawing(true);
                    const ok = await useAccount.getState().withdrawConsent(userId);
                    if (ok) {
                      await disablePush().catch(() => undefined);
                      useSupplements.getState().clear();
                      useNutrition.getState().clear();
                      useRecipes.getState().clear();
                      useFasting.setState({ fast: null, eatUntil: null });
                      useMealPlan.setState({ items: [], weeks: {}, extras: [] });
                      useMorphology.getState().clear();
                    }
                    setWithdrawing(false);
                    setSheet(null);
                    setNotice({ text: t(ok ? 'consent.withdrawn' : 'consent.error'), error: !ok });
                  }}
                />
              ) : (
                <Button variant="secondary" label={t('consent.withdraw')} onPress={() => setConfirmWithdraw(true)} />
              )}
            </View>
          ) : (
            <View style={styles.sheetPad}>
              <HealthConsentCard userId={userId} compact />
            </View>
          )}
        </Sheet>

        {sheet === 'delete' ? <DeleteSheet onClose={() => setSheet(null)} /> : null}
      </ScrollView>
    </View>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text style={[styles.unit, { color: theme.ink2 }]}> {unit}</Text> : null}
      </Text>
      <Text variant="caption" tone="ink2">
        {label}
      </Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="label" tone="ink2" style={styles.upper} accessibilityRole="header">
        {title}
      </Text>
      <GlassCard style={styles.sectionCard}>{children}</GlassCard>
    </View>
  );
}

function Row({
  icon,
  label,
  value,
  hint,
  danger,
  busy,
  onPress,
}: {
  icon: IconName;
  label: string;
  value?: string;
  hint?: string;
  danger?: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      style={({ pressed }) => [styles.row, { opacity: pressed || busy ? 0.6 : 1 }]}>
      <Ionicons name={icon} size={20} color={danger ? theme.danger : theme.ink2} />
      <View style={styles.flex}>
        <Text variant="bodyStrong" style={{ color: danger ? theme.danger : theme.ink }}>
          {label}
        </Text>
        {hint ? (
          <Text variant="caption" tone="ink2">
            {hint}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="label" tone="ink2">
          {value}
        </Text>
      ) : null}
      {!danger ? <Ionicons name="chevron-forward" size={18} color={theme.ink2} /> : null}
    </Pressable>
  );
}

function NameSheet({ userId, initial, onClose }: { userId: string; initial: string; onClose: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setSaving(true);
    const ok = await useProfile.getState().setDisplayName(userId, name);
    setSaving(false);
    if (ok) onClose();
    else setError(t('profile.errorSave'));
  };
  return (
    <Sheet visible onClose={onClose} title={t('profile.editName')}>
      <View style={styles.form}>
        <TextField
          label={t('profile.nameLabel')}
          value={name}
          onChangeText={setName}
          placeholder={t('profile.namePlaceholder')}
          maxLength={50}
          autoFocus
          autoCapitalize="words"
          autoComplete="given-name"
          returnKeyType="done"
          onSubmitEditing={save}
          hint={t('profile.nameHint')}
          error={error}
        />
        <Button label={t('profile.save')} onPress={save} loading={saving} />
      </View>
    </Sheet>
  );
}

function DeleteSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const word = t('profile.deleteWord');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = typed.trim().toUpperCase() === word;
  const confirm = async () => {
    if (!ok) return;
    setBusy(true);
    setError(null);
    // en cas de succès, la déconnexion renvoie vers l'écran de connexion
    const done = await deleteAccount();
    if (done) clearLocalData({ everything: true });
    else {
      setBusy(false);
      setError(t('profile.deleteError'));
    }
  };
  return (
    <Sheet visible onClose={busy ? () => {} : onClose} title={t('profile.deleteTitle')}>
      <View style={styles.form}>
        <Text tone="ink2">{t('profile.deleteBody')}</Text>
        <TextField
          label={t('profile.deleteConfirmLabel', { word })}
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder={word}
          error={error}
        />
        <Button variant="danger" label={t('profile.deleteConfirm')} onPress={confirm} loading={busy} disabled={!ok} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sheetHint: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  sheetPad: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  upper: { textTransform: 'uppercase', letterSpacing: 0.6 },
  content: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.six,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  center: { textAlign: 'center' },
  idCard: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.four },
  avatarWrap: { width: 104, height: 104, marginBottom: Spacing.one },
  avatarBusy: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 52, alignItems: 'center', justifyContent: 'center' },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: TouchTarget - 8, maxWidth: '100%' },
  idMeta: { alignItems: 'center', gap: Spacing.two },
  sincePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  sectionCard: { paddingVertical: Spacing.two, gap: Spacing.two },
  statsRow: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, gap: 2 },
  statValue: { fontFamily: Fonts.display, fontSize: 24, lineHeight: 28 },
  unit: { fontFamily: Fonts.medium, fontSize: 13 },
  rowCard: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  section: { gap: Spacing.two, marginTop: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: TouchTarget },
  themes: { flexDirection: 'row', gap: Spacing.three },
  themeCard: { flex: 1, borderWidth: 2, borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.two },
  swatchBar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  swatchFill: { width: '65%', height: '100%', borderRadius: 4 },
  swatchBtn: { height: 30, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  themeFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 22 },
  form: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.two },
});
