import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { MorphoConsent } from '@/components/morphology/morpho-consent';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { GlassCard, ScreenGlow } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Fonts, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  EQUIPMENTS,
  EXPERIENCES,
  MIN_AGE,
  recommendProgram,
  SEXES,
  useAccount,
  type Equipment,
  type Experience,
  type Sex,
} from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { addMeasurement } from '@/lib/body';
import { useMorphology } from '@/lib/morphology';
import { canAnalyzePhoto } from '@/lib/pose';
import { usePrefs } from '@/lib/prefs';
import { pick, programById } from '@/lib/programs';
import { TRAINING_GOALS, type TrainingGoal } from '@/lib/progression';
import { localDay } from '@/lib/supplements';
import { parseNumber } from '@/lib/workout-math';

type Step = 'welcome' | 'goal' | 'experience' | 'days' | 'equipment' | 'consent' | 'body' | 'morpho' | 'done';
const DAYS = [2, 3, 4, 5, 6];

type IconName = ComponentProps<typeof Ionicons>['name'];
const GOAL_ICON: Record<TrainingGoal, IconName> = { strength: 'barbell', hypertrophy: 'body', endurance: 'repeat' };
const EQUIPMENT_ICON: Record<Equipment, IconName> = { gym: 'business', home: 'home', bodyweight: 'walk' };
const EXPERIENCE_ICON: Record<Experience, IconName> = { beginner: 'leaf', intermediate: 'trending-up', advanced: 'flame' };

/**
 * Questions de départ, juste après l'inscription (ou depuis le profil avec ?edit=1) :
 * CGU et âge, objectif, expérience, jours, matériel, puis consentement aux données de santé
 * (séparé et facultatif), profil physique et analyse de morphologie (facultative, à faire plus tard
 * si on veut). À la fin, un programme du catalogue est conseillé.
 */
export default function OnboardingScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const editing = edit === '1';
  const userId = useAuth().session?.user.id;
  const account = useAccount();
  const lang = i18n.language;

  const needsTerms = !account.termsAcceptedAt;
  // étapes figées à l'ouverture : l'enregistrement change le profil, pas le parcours en cours
  const [flow] = useState<Step[]>(() => [
    ...(editing && !needsTerms ? [] : (['welcome'] as Step[])),
    'goal',
    'experience',
    'days',
    'equipment',
    ...(account.healthConsentAt ? [] : (['consent'] as Step[])),
    'body',
    ...(editing ? [] : (['morpho', 'done'] as Step[])),
  ]);

  const [index, setIndex] = useState(0);
  const step = flow[Math.min(index, flow.length - 1)];
  const [terms, setTerms] = useState(!needsTerms);
  const [termsError, setTermsError] = useState(false);
  const [goal, setGoal] = useState<TrainingGoal>(account.trainingGoal ?? usePrefs.getState().trainingGoal);
  const [experience, setExperience] = useState<Experience>(account.experience ?? 'beginner');
  const [days, setDays] = useState(account.daysPerWeek ?? 3);
  const [equipment, setEquipment] = useState<Equipment>(account.equipment ?? 'gym');
  const [consent, setConsent] = useState<boolean>(!!account.healthConsentAt);
  const [sex, setSex] = useState<Sex | null>(account.sex);
  const [birthYear, setBirthYear] = useState(account.birthYear ? String(account.birthYear) : '');
  const [height, setHeight] = useState(account.heightCm ? String(account.heightCm) : '');
  const [weight, setWeight] = useState('');
  const [errors, setErrors] = useState<{ birthYear?: string; height?: string; weight?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [morphoAgreed, setMorphoAgreed] = useState(false);
  const [morphoMissing, setMorphoMissing] = useState(false);

  const next = () => setIndex((i) => Math.min(i + 1, flow.length - 1));
  const canBack = editing || (index > 0 && step !== 'morpho' && step !== 'done');
  const back = () => {
    if (step === 'morpho' || step === 'done') return;
    if (index === 0) {
      if (editing) router.back();
      return;
    }
    setIndex((i) => i - 1);
  };

  const finish = async (withBody: boolean) => {
    if (!userId) return;
    const year = withBody ? parseNumber(birthYear) : null;
    const h = withBody ? parseNumber(height) : null;
    const w = withBody ? parseNumber(weight) : null;
    if (withBody) {
      const thisYear = new Date().getFullYear();
      const e: typeof errors = {};
      if (year !== null && (year < 1900 || year > thisYear - MIN_AGE)) e.birthYear = t('onboarding.errors.birthYear', { age: MIN_AGE });
      if (h !== null && (h < 100 || h > 250)) e.height = t('onboarding.errors.height');
      if (w !== null && (w < 25 || w > 350)) e.weight = t('onboarding.errors.weight');
      setErrors(e);
      if (e.birthYear || e.height || e.weight) return;
    }
    setSaving(true);
    setSaveError(null);
    const now = new Date().toISOString();
    const ok = await useAccount.getState().update(userId, {
      termsAcceptedAt: account.termsAcceptedAt ?? now,
      onboardedAt: account.onboardedAt ?? now,
      trainingGoal: goal,
      experience,
      daysPerWeek: days,
      equipment,
      healthConsentAt: consent ? (account.healthConsentAt ?? now) : null,
      ...(consent && withBody
        ? { sex, birthYear: year === null ? null : Math.round(year), heightCm: h === null ? null : Math.round(h * 10) / 10 }
        : {}),
    });
    if (ok && consent && withBody && w !== null) {
      await addMeasurement(userId, {
        measured_on: localDay(),
        weight_kg: Math.round(w * 10) / 10,
        body_fat_pct: null,
        waist_cm: null,
        chest_cm: null,
        arm_cm: null,
        thigh_cm: null,
        notes: null,
      });
    }
    setSaving(false);
    if (!ok) return setSaveError(t('onboarding.errors.save'));
    usePrefs.getState().setTrainingGoal(goal);
    usePrefs.getState().setWeeklyGoal(days);
    if (editing) router.back();
    // sans accord pour les données de santé, on ne propose pas l'analyse ici (elle reste dans le profil)
    else setIndex(flow.indexOf(consent ? 'morpho' : 'done'));
  };

  /** Accord donné ici, puis photo sur l'écran Morphologie ; au retour, on arrive sur le programme conseillé. */
  const startMorpho = () => {
    if (!userId) return;
    if (!morphoAgreed) return setMorphoMissing(true);
    useMorphology.getState().accept(userId);
    router.push({ pathname: '/morphology', params: { start: '1' } });
    next();
  };

  const onContinue = () => {
    if (step === 'welcome') {
      if (!terms) return setTermsError(true);
      return next();
    }
    if (step === 'body') return finish(consent);
    next();
  };

  const program = programById(recommendProgram({ equipment, daysPerWeek: days, experience, trainingGoal: goal }));
  const progress = (Math.min(index, flow.length - 1) + 1) / flow.length;

  const body = (() => {
    switch (step) {
      case 'welcome':
        return (
          <>
            <View style={[styles.logo, { backgroundColor: theme.primary }]}>
              <Ionicons name="barbell" size={34} color={theme.onPrimary} />
            </View>
            <Title title={t('onboarding.welcomeTitle')} hint={t('onboarding.welcomeHint')} />
            <Checkbox
              checked={terms}
              onChange={(v) => {
                setTerms(v);
                if (v) setTermsError(false);
              }}
              error={termsError}
              accessibilityLabel={t('legal.acceptLabel')}>
              <Text variant="label" tone={termsError ? 'danger' : 'ink2'}>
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
          </>
        );
      case 'goal':
        return (
          <>
            <Title title={t('onboarding.goalTitle')} hint={t('onboarding.goalHint')} />
            {TRAINING_GOALS.map((g) => (
              <Choice
                key={g}
                icon={GOAL_ICON[g]}
                title={t(`profile.trainingGoalShort.${g}`)}
                hint={t(`onboarding.goals.${g}`)}
                selected={goal === g}
                onPress={() => setGoal(g)}
              />
            ))}
          </>
        );
      case 'experience':
        return (
          <>
            <Title title={t('onboarding.experienceTitle')} />
            {EXPERIENCES.map((x) => (
              <Choice
                key={x}
                icon={EXPERIENCE_ICON[x]}
                title={t(`onboarding.experiences.${x}`)}
                hint={t(`onboarding.experienceHints.${x}`)}
                selected={experience === x}
                onPress={() => setExperience(x)}
              />
            ))}
          </>
        );
      case 'days':
        return (
          <>
            <Title title={t('onboarding.daysTitle')} hint={t('onboarding.daysHint')} />
            <View style={styles.chips}>
              {DAYS.map((d) => {
                const on = d === days;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setDays(d)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={t('home.goalOption', { count: d })}
                    style={[
                      styles.dayChip,
                      { backgroundColor: on ? theme.primary : theme.surface2, borderColor: on ? theme.primary : theme.line },
                    ]}>
                    <Text variant="title" style={{ color: on ? theme.onPrimary : theme.ink }}>
                      {d}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text tone="ink2" style={styles.center}>
              {t('home.goalOption', { count: days })}
            </Text>
          </>
        );
      case 'equipment':
        return (
          <>
            <Title title={t('onboarding.equipmentTitle')} />
            {EQUIPMENTS.map((x) => (
              <Choice
                key={x}
                icon={EQUIPMENT_ICON[x]}
                title={t(`onboarding.equipments.${x}`)}
                hint={t(`onboarding.equipmentHints.${x}`)}
                selected={equipment === x}
                onPress={() => setEquipment(x)}
              />
            ))}
          </>
        );
      case 'consent':
        return (
          <>
            <View style={[styles.logo, { backgroundColor: theme.surface2 }]}>
              <Ionicons name="shield-checkmark" size={32} color={theme.accentText} />
            </View>
            <Title title={t('consent.title')} hint={t('consent.intro')} />
            <GlassCard style={styles.consentCard}>
              {(['what', 'why', 'where', 'withdrawInfo'] as const).map((k) => (
                <View key={k} style={styles.consentRow}>
                  <Ionicons name="checkmark-circle" size={18} color={theme.accentText} />
                  <Text tone="ink2" style={styles.flex}>
                    {t(`consent.${k}`)}
                  </Text>
                </View>
              ))}
            </GlassCard>
            <Text variant="caption" tone="ink2">
              {t('consent.optional')}
            </Text>
          </>
        );
      case 'body':
        return consent ? (
          <>
            <Title title={t('onboarding.bodyTitle')} hint={t('onboarding.bodyHint')} />
            <Text variant="label" tone="ink2">
              {t('onboarding.sex')}
            </Text>
            <View style={styles.segment}>
              {SEXES.map((x) => {
                const on = x === sex;
                return (
                  <Pressable
                    key={x}
                    onPress={() => setSex(on ? null : x)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.segmentItem, { backgroundColor: on ? theme.primary : theme.surface2 }]}>
                    <Text variant="label" style={{ color: on ? theme.onPrimary : theme.ink, fontFamily: Fonts.semibold }}>
                      {t(`onboarding.sexes.${x}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextField
              label={t('onboarding.birthYear')}
              placeholder="1998"
              value={birthYear}
              onChangeText={(v) => setBirthYear(v.replace(/[^0-9]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              error={errors.birthYear}
            />
            <View style={styles.pair}>
              <View style={styles.flex}>
                <TextField
                  label={t('onboarding.height')}
                  placeholder="175"
                  value={height}
                  onChangeText={(v) => setHeight(v.slice(0, 5))}
                  keyboardType="decimal-pad"
                  error={errors.height}
                />
              </View>
              <View style={styles.flex}>
                <TextField
                  label={t('onboarding.weight')}
                  placeholder="72"
                  value={weight}
                  onChangeText={(v) => setWeight(v.slice(0, 5))}
                  keyboardType="decimal-pad"
                  error={errors.weight}
                />
              </View>
            </View>
          </>
        ) : (
          <>
            <Title title={t('onboarding.noConsentTitle')} hint={t('onboarding.noConsentHint')} />
          </>
        );
      case 'morpho':
        return (
          <>
            <View style={[styles.logo, { backgroundColor: theme.surface2 }]}>
              <Ionicons name="star" size={32} color={theme.accentText} />
            </View>
            <Title title={t('morpho.onboarding.title')} hint={t('morpho.onboarding.hint')} />
            <GlassCard style={styles.consentCard}>
              <MorphoConsent
                agreed={morphoAgreed}
                missing={morphoMissing}
                onChange={(v) => {
                  setMorphoAgreed(v);
                  if (v) setMorphoMissing(false);
                }}
              />
            </GlassCard>
            <Text variant="caption" tone="ink2">
              {t('morpho.onboarding.where')}
            </Text>
          </>
        );
      case 'done':
        return (
          <>
            <View style={[styles.logo, { backgroundColor: theme.primary }]}>
              <Ionicons name="sparkles" size={32} color={theme.onPrimary} />
            </View>
            <Title title={t('onboarding.doneTitle')} hint={t('onboarding.doneHint')} />
            {program ? (
              <GlassCard style={styles.programCard}>
                <Text variant="caption" tone="accentText" style={styles.upper}>
                  {t('onboarding.recommended')}
                </Text>
                <Text variant="title">{pick(program.name, lang)}</Text>
                <Text tone="ink2">{pick(program.summary, lang)}</Text>
                <Text variant="caption" tone="ink2">
                  {t('programs.days', { count: program.days })} · {t('programs.minutes', { count: program.minutes })}
                </Text>
              </GlassCard>
            ) : null}
          </>
        );
    }
  })();

  const footer = (() => {
    if (step === 'consent')
      return (
        <>
          <Button
            label={t('consent.accept')}
            onPress={() => {
              setConsent(true);
              next();
            }}
          />
          <Button
            variant="ghost"
            label={t('consent.decline')}
            onPress={() => {
              setConsent(false);
              next();
            }}
          />
        </>
      );
    if (step === 'body')
      return (
        <>
          <Button label={editing ? t('onboarding.save') : t('onboarding.continue')} onPress={onContinue} loading={saving} />
          {consent ? <Button variant="ghost" label={t('onboarding.skip')} onPress={() => finish(false)} /> : null}
        </>
      );
    if (step === 'morpho')
      return (
        <>
          <Button label={t(canAnalyzePhoto ? 'morpho.onboarding.now' : 'morpho.onboarding.nowManual')} onPress={startMorpho} />
          <Button variant="ghost" label={t('morpho.onboarding.later')} onPress={next} />
        </>
      );
    if (step === 'done')
      return (
        <>
          {program ? (
            <Button
              label={t('onboarding.seeProgram')}
              onPress={() => router.replace({ pathname: '/program/[id]', params: { id: program.id } })}
            />
          ) : null}
          <Button variant="ghost" label={t('onboarding.later')} onPress={() => router.replace('/')} />
        </>
      );
    return <Button label={t('onboarding.continue')} onPress={onContinue} />;
  })();

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: theme.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenGlow />
      <View style={[styles.top, { paddingTop: insets.top + Spacing.two }]}>
        <Pressable
          onPress={back}
          disabled={!canBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('body.back')}
          style={[styles.backBtn, { opacity: canBack ? 1 : 0 }]}>
          <Ionicons name="chevron-back" size={26} color={theme.accentText} />
        </Pressable>
        <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
          <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: theme.primary }]} />
        </View>
        <View style={styles.backBtn} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {body}
        {saveError ? (
          <Text tone="danger" variant="label" accessibilityLiveRegion="polite">
            {saveError}
          </Text>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.three }]}>{footer}</View>
    </KeyboardAvoidingView>
  );
}

function Title({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.title}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {hint ? <Text tone="ink2">{hint}</Text> : null}
    </View>
  );
}

function Choice({
  icon,
  title,
  hint,
  selected,
  onPress,
}: {
  icon: IconName;
  title: string;
  hint: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }}>
      <GlassCard style={[styles.choice, { borderColor: selected ? theme.primary : theme.glassLine }]}>
        <View style={[styles.choiceIcon, { backgroundColor: selected ? theme.primary : theme.surface2 }]}>
          <Ionicons name={icon} size={22} color={selected ? theme.onPrimary : theme.accentText} />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{title}</Text>
          <Text variant="caption" tone="ink2">
            {hint}
          </Text>
        </View>
        <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? theme.accentText : theme.ink2} />
      </GlassCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  upper: { textTransform: 'uppercase', letterSpacing: 0.8, fontFamily: Fonts.bold },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  backBtn: { width: TouchTarget, height: TouchTarget, alignItems: 'center', justifyContent: 'center' },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingTop: Spacing.four,
    gap: Spacing.three,
  },
  logo: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  title: { gap: Spacing.two },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1.5 },
  choiceIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', gap: Spacing.two, justifyContent: 'center' },
  dayChip: { width: 56, height: 64, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  consentCard: { gap: 12, padding: 16 },
  consentRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  segment: { flexDirection: 'row', gap: Spacing.two },
  segmentItem: { flex: 1, minHeight: TouchTarget, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: Spacing.three },
  programCard: { gap: Spacing.two, padding: 18 },
  footer: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
