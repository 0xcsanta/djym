import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Wordmark } from '@/components/brand/wordmark';
import { MorphoConsent } from '@/components/morphology/morpho-consent';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Choices } from '@/components/ui/choices';
import { GOAL_ART, GymArt } from '@/components/ui/gym-art';
import { Row, Rows } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { PictureChoice, PictureChoices } from '@/components/ui/picture-choice';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Barbell } from '@/components/workout/barbell';
import { MaxContentWidth, PagePadding, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { prefersPounds } from '@/i18n';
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
import { IMPORT_SOURCES, SOURCE_NAMES, type ImportSource } from '@/lib/import-parse';
import { useMorphology } from '@/lib/morphology';
import { canAnalyzePhoto } from '@/lib/pose';
import { usePrefs } from '@/lib/prefs';
import { setWeightUnit } from '@/lib/profile';
import { pick, programById, programMinutes } from '@/lib/programs';
import { TRAINING_GOALS, type TrainingGoal } from '@/lib/progression';
import { localDay } from '@/lib/supplements';
import { fromFeet, fromUnit, toFeet, WEIGHT_UNITS, type WeightUnit } from '@/lib/units';
import { parseNumber, PLATES } from '@/lib/workout-math';

type Step = 'welcome' | 'goal' | 'experience' | 'days' | 'equipment' | 'consent' | 'body' | 'morpho' | 'import' | 'done';
const DAYS = [2, 3, 4, 5, 6];
/** taille en cm -> ce qu'on montre dans les cases pieds et pouces */
function feetText(cm: string): { ft: string; inch: string } {
  const n = parseNumber(cm);
  if (n === null) return { ft: '', inch: '' };
  const { ft, inch } = toFeet(n);
  return { ft: String(ft), inch: String(inch) };
}
/** poids accepté : 25 à 350 kg */
const WEIGHT_RANGE: Record<WeightUnit, [number, number]> = { kg: [25, 350], lb: [55, 770] };

/**
 * Questions de départ, juste après l'inscription (ou depuis le profil avec ?edit=1) :
 * CGU et âge, objectif, expérience, jours, matériel, puis consentement aux données de santé
 * (séparé et facultatif), profil physique et analyse de morphologie (facultative, à faire plus tard
 * si on veut), import de l'historique de Hevy ou de Strong (facultatif). À la fin, un programme du catalogue est conseillé.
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
    ...(editing ? [] : (['morpho'] as Step[])),
    // l'import lit un fichier avec le navigateur : web seulement
    ...(editing || Platform.OS !== 'web' ? [] : (['import'] as Step[])),
    ...(editing ? [] : (['done'] as Step[])),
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
  // en pieds et pouces, `height` reste la taille en cm : elle ne change que si on touche aux cases
  const [feet, setFeet] = useState(() => feetText(height));
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState<WeightUnit>(() => (!account.onboardedAt && prefersPounds() ? 'lb' : usePrefs.getState().weightUnit));
  const [errors, setErrors] = useState<{ birthYear?: string; height?: string; weight?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [morphoAgreed, setMorphoAgreed] = useState(false);
  const [morphoMissing, setMorphoMissing] = useState(false);

  const typeFeet = (part: Partial<typeof feet>) => {
    const typed = { ...feet, ...part };
    setFeet(typed);
    const ft = parseNumber(typed.ft);
    const inch = parseNumber(typed.inch) ?? 0;
    // plus de 11 pouces : refusé comme une taille impossible
    setHeight(ft === null ? (typed.inch ? '0' : '') : inch < 12 ? String(fromFeet(ft, inch)) : '0');
  };
  const changeUnit = (u: WeightUnit) => {
    setUnit(u);
    if (u === 'lb') setFeet(feetText(height));
  };

  const next = () => setIndex((i) => Math.min(i + 1, flow.length - 1));
  const canBack = editing || (index > 0 && step !== 'morpho' && step !== 'import' && step !== 'done');
  const back = () => {
    if (step === 'morpho' || step === 'import' || step === 'done') return;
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
      if (h !== null && (h < 100 || h > 250)) e.height = t(unit === 'lb' ? 'onboarding.errors.heightFeet' : 'onboarding.errors.height');
      if (w !== null && (w < WEIGHT_RANGE[unit][0] || w > WEIGHT_RANGE[unit][1]))
        e.weight = t('onboarding.errors.weight', { min: WEIGHT_RANGE[unit][0], max: WEIGHT_RANGE[unit][1], unit });
      setErrors(e);
      if (e.birthYear || e.height || e.weight) return;
    }
    setSaving(true);
    setSaveError(null);
    const now = new Date().toISOString();
    let ok = await useAccount.getState().update(userId, {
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
      const saved = await addMeasurement(userId, {
        measured_on: localDay(),
        weight_kg: unit === 'lb' ? fromUnit(w, unit) : Math.round(w * 10) / 10,
        body_fat_pct: null,
        waist_cm: null,
        chest_cm: null,
        arm_cm: null,
        thigh_cm: null,
        notes: null,
      });
      ok = !!saved;
    }
    setSaving(false);
    if (!ok) return setSaveError(t('onboarding.errors.save'));
    usePrefs.getState().setTrainingGoal(goal);
    usePrefs.getState().setWeeklyGoal(days);
    if (unit !== usePrefs.getState().weightUnit) void setWeightUnit(userId, unit);
    if (editing) router.back();
    // sans accord pour les données de santé, on ne propose pas l'analyse ici (elle reste dans le profil)
    else setIndex(flow.indexOf('morpho') + (consent ? 0 : 1));
  };

  /** Accord donné ici, puis photo sur l'écran Morphologie ; au retour, on arrive sur le programme conseillé. */
  const startMorpho = () => {
    if (!userId) return;
    if (!morphoAgreed) return setMorphoMissing(true);
    useMorphology.getState().accept(userId);
    router.push({ pathname: '/morphology', params: { start: '1' } });
    next();
  };

  /** Mode d'emploi et choix du fichier sur l'écran d'import ; au retour, on arrive sur le programme conseillé. */
  const startImport = (from: ImportSource) => {
    router.push(`/import-history?start=1&from=${from}`);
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
            <View style={styles.brand}>
              <Wordmark />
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
            <PictureChoices>
              {TRAINING_GOALS.map((g) => (
                <PictureChoice
                  key={g}
                  figure={<GymArt name={GOAL_ART[g]} size={70} />}
                  label={t(`profile.trainingGoalShort.${g}`)}
                  hint={t(`onboarding.goals.${g}`)}
                  selected={g === goal}
                  onPress={() => setGoal(g)}
                />
              ))}
            </PictureChoices>
          </>
        );
      case 'experience':
        return (
          <>
            <Title title={t('onboarding.experienceTitle')} />
            <Options
              items={EXPERIENCES.map((x) => ({
                key: x,
                label: t(`onboarding.experiences.${x}`),
                hint: t(`onboarding.experienceHints.${x}`),
              }))}
              value={experience}
              onChange={setExperience}
            />
          </>
        );
      case 'days':
        return (
          <>
            <Title title={t('onboarding.daysTitle')} hint={t('onboarding.daysHint')} />
            <Options
              items={DAYS.map((d) => ({ key: String(d), label: t('today.goalOption', { count: d }) }))}
              value={String(days)}
              onChange={(d) => setDays(Number(d))}
            />
          </>
        );
      case 'equipment':
        return (
          <>
            <Title title={t('onboarding.equipmentTitle')} />
            <PictureChoices>
              {EQUIPMENTS.map((x) => (
                <PictureChoice
                  key={x}
                  figure={<GymArt name={x} size={74} />}
                  label={t(`onboarding.equipments.${x}`)}
                  hint={t(`onboarding.equipmentHints.${x}`)}
                  selected={x === equipment}
                  onPress={() => setEquipment(x)}
                />
              ))}
            </PictureChoices>
          </>
        );
      case 'consent':
        return (
          <>
            <Title title={t('consent.title')} hint={t('consent.intro')} />
            {(['what', 'why', 'where', 'withdrawInfo'] as const).map((k) => (
              <Text key={k} tone="ink2">
                {t(`consent.${k}`)}
              </Text>
            ))}
            <Text>{t('consent.optional')}</Text>
          </>
        );
      case 'body':
        return consent ? (
          <>
            <Title title={t('onboarding.bodyTitle')} hint={t('onboarding.bodyHint')} />
            <Choices
              label={t('onboarding.sex')}
              items={SEXES.map((x) => ({ key: x, label: t(`onboarding.sexes.${x}`) }))}
              selected={(x) => x === sex}
              onSelect={(x) => setSex(x === sex ? null : x)}
            />
            <TextField
              label={t('onboarding.birthYear')}
              placeholder="1998"
              value={birthYear}
              onChangeText={(v) => setBirthYear(v.replace(/[^0-9]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              error={errors.birthYear}
            />
            <Choices
              label={t('settings.unit')}
              items={WEIGHT_UNITS.map((u) => ({ key: u, label: t(`settings.units.${u}`) }))}
              selected={(u) => u === unit}
              onSelect={changeUnit}
            />
            <View style={styles.pair}>
              {unit === 'lb' ? (
                <>
                  <View style={styles.flex}>
                    <TextField
                      label={t('onboarding.feet')}
                      placeholder="5"
                      value={feet.ft}
                      onChangeText={(v) => typeFeet({ ft: v.replace(/[^0-9]/g, '').slice(0, 1) })}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={styles.flex}>
                    <TextField
                      label={t('onboarding.inches')}
                      placeholder="9"
                      value={feet.inch}
                      onChangeText={(v) => typeFeet({ inch: v.replace(/[^0-9.,]/g, '').slice(0, 4) })}
                      keyboardType="decimal-pad"
                    />
                  </View>
                </>
              ) : (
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
              )}
              <View style={styles.flex}>
                <TextField
                  label={t('onboarding.weight', { unit })}
                  placeholder={unit === 'lb' ? '160' : '72'}
                  value={weight}
                  onChangeText={(v) => setWeight(v.slice(0, 5))}
                  keyboardType="decimal-pad"
                  error={errors.weight}
                />
              </View>
            </View>
            {unit === 'lb' && errors.height ? (
              <Text tone="danger" variant="label" accessibilityLiveRegion="polite">
                {errors.height}
              </Text>
            ) : null}
          </>
        ) : (
          <>
            <Title title={t('onboarding.noConsentTitle')} hint={t('onboarding.noConsentHint')} />
          </>
        );
      case 'morpho':
        return (
          <>
            <Title title={t('morpho.onboarding.title')} hint={t('morpho.onboarding.hint')} />
            <MorphoConsent
              agreed={morphoAgreed}
              missing={morphoMissing}
              onChange={(v) => {
                setMorphoAgreed(v);
                if (v) setMorphoMissing(false);
              }}
            />
            <Text variant="caption" tone="ink2">
              {t('morpho.onboarding.where')}
            </Text>
          </>
        );
      case 'import':
        return (
          <>
            <Title title={t('imports.onboarding.title')} hint={t('imports.onboarding.hint')} />
            <PictureChoices>
              {IMPORT_SOURCES.map((s) => (
                <PictureChoice
                  key={s}
                  figure={<AppInitial name={SOURCE_NAMES[s]} />}
                  label={t('imports.onboarding.from', { app: SOURCE_NAMES[s] })}
                  hint={t('imports.onboarding.fromHint')}
                  onPress={() => startImport(s)}
                />
              ))}
            </PictureChoices>
            <Text variant="caption" tone="ink2">
              {t('imports.onboarding.where')}
            </Text>
          </>
        );
      case 'done':
        return (
          <>
            <Barbell plates={PLATES[unit].slice(0, 4)} unit={unit} />
            <Title title={t('onboarding.doneTitle')} hint={t('onboarding.doneHint')} />
            {program ? (
              <View style={styles.program}>
                <Text variant="heading">{pick(program.name, lang)}</Text>
                <Text tone="ink2">{pick(program.summary, lang)}</Text>
                <Text tone="ink2">
                  {t('programs.days', { count: program.days })}, {t('programs.minutes', { count: programMinutes(program) })}
                </Text>
              </View>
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
    if (step === 'import') return <Button variant="secondary" label={t('imports.onboarding.skip')} onPress={next} />;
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
      <View style={[styles.top, { paddingTop: insets.top + Spacing.two }]}>
        {canBack ? <IconButton icon="chevron-back" label={t('common.back')} onPress={back} /> : <View style={styles.side} />}
        <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
          <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: theme.active }]} />
        </View>
        <View style={styles.side} />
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
      <Text variant="display" accessibilityRole="header">
        {title}
      </Text>
      {hint ? <Text tone="ink2">{hint}</Text> : null}
    </View>
  );
}

/** L'app d'où l'on vient : son initiale, pas son logo (marque déposée). */
function AppInitial({ name }: { name: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.initial, { backgroundColor: theme.ink }]}>
      <Text variant="display" style={{ color: theme.bg }}>
        {name[0]}
      </Text>
    </View>
  );
}

/** Une réponse par ligne, la coche montre celle qui est choisie. */
function Options<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { key: T; label: string; hint?: string }[];
  value: T;
  onChange: (key: T) => void;
}) {
  const theme = useTheme();
  return (
    <View accessibilityRole="radiogroup">
      <Rows>
        {items.map((it) => (
          <Row
            key={it.key}
            label={it.label}
            hint={it.hint}
            role="radio"
            checked={it.key === value}
            tone={it.key === value ? 'accentText' : 'ink'}
            trailing={<Ionicons name="checkmark" size={24} color={theme.accentText} style={{ opacity: it.key === value ? 1 : 0 }} />}
            onPress={() => onChange(it.key)}
          />
        ))}
      </Rows>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  initial: { width: 60, height: 60, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  side: { width: TouchTarget, height: TouchTarget },
  track: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: PagePadding,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  brand: { paddingVertical: Spacing.four },
  title: { gap: Spacing.two },
  pair: { flexDirection: 'row', gap: Spacing.three },
  program: { gap: Spacing.one },
  footer: {
    gap: Spacing.two,
    paddingHorizontal: PagePadding,
    paddingTop: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
