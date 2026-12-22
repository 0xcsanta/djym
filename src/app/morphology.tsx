import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AdviceCard } from '@/components/morphology/advice-card';
import { BodyFigure } from '@/components/morphology/body-figure';
import { MorphoConsent, Point } from '@/components/morphology/morpho-consent';
import { TraitRow } from '@/components/morphology/trait-row';
import { Button } from '@/components/ui/button';
import { GlassCard, ScreenGlow } from '@/components/ui/glass';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isSurelyAdult, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { useExerciseLibrary } from '@/lib/exercises';
import { adviceFor, PHOTO_TRAITS, TEST_TRAITS, type Level, type TestTrait, type Trait } from '@/lib/morpho-rules';
import { useMorphology, useUserMorphology } from '@/lib/morphology';
import { analyzeBodyPhoto, canAnalyzePhoto, type PoseResult } from '@/lib/pose';

type PhotoError = Exclude<Extract<PoseResult, { ok: false }>['error'], 'cancel'>;

const LEVELS: Level[] = ['low', 'mid', 'high'];
const isTest = (trait: Trait): trait is TestTrait => (TEST_TRAITS as readonly Trait[]).includes(trait);

/**
 * Analyse de morphologie : accord, photo (ou saisie manuelle), profil, puis exercices conseillés.
 * ?start=1 : ouvert depuis les questions de départ (l'accord vient d'y être donné) ; « Continuer » y ramène.
 */
export default function MorphologyScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuth().session?.user.id;
  const morpho = useUserMorphology(userId);
  const adult = isSurelyAdult(useUserAccount(userId)?.birthYear);
  const starting = useLocalSearchParams<{ start?: string }>().start === '1';
  const [photoOpen, setPhotoOpen] = useState(starting && canAnalyzePhoto);

  const leave = () => (router.canGoBack() ? router.back() : router.replace(starting ? '/' : '/profile'));

  useEffect(() => {
    void useExerciseLibrary.getState().load();
  }, []);

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <ScreenGlow />
      <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
        <Pressable
          onPress={() => {
            if (photoOpen && morpho.consented && !(starting && !morpho.hasPhoto)) setPhotoOpen(false);
            else leave();
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('morpho.back')}
          style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={26} color={theme.accentText} />
        </Pressable>
        <Text variant="bodyStrong" style={styles.headerTitle} accessibilityRole="header">
          {t('morpho.title')}
        </Text>
        <View style={styles.headerBtn} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
        {!morpho.consented ? (
          <Intro
            onAccept={(withPhoto) => {
              if (!userId) return;
              useMorphology.getState().accept(userId);
              setPhotoOpen(withPhoto);
            }}
          />
        ) : photoOpen ? (
          <PhotoStep adult={adult} onDone={() => setPhotoOpen(false)} />
        ) : (
          <Result userId={userId} onPhoto={() => setPhotoOpen(true)} />
        )}
      </ScrollView>
      {starting && morpho.consented && !photoOpen ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.three, borderTopColor: theme.line }]}>
          <Button label={t('morpho.onboarding.continue')} onPress={leave} />
        </View>
      ) : null}
    </View>
  );
}

function Intro({ onAccept }: { onAccept: (withPhoto: boolean) => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [missing, setMissing] = useState(false);
  const go = (withPhoto: boolean) => (agreed ? onAccept(withPhoto) : setMissing(true));
  return (
    <GlassCard>
      <Text variant="title">{t('morpho.intro.title')}</Text>
      <Text tone="ink2">{t('morpho.intro.body')}</Text>
      <MorphoConsent
        agreed={agreed}
        missing={missing}
        onChange={(v) => {
          setAgreed(v);
          if (v) setMissing(false);
        }}
      />
      <View style={styles.buttons}>
        {canAnalyzePhoto ? <Button label={t('morpho.intro.withPhoto')} onPress={() => go(true)} /> : null}
        <Button variant={canAnalyzePhoto ? 'secondary' : 'primary'} label={t('morpho.intro.withoutPhoto')} onPress={() => go(false)} />
        {canAnalyzePhoto ? null : (
          <Text variant="caption" tone="ink2">
            {t('morpho.guide.native')}
          </Text>
        )}
        <Button variant="ghost" label={t('morpho.intro.policy')} onPress={() => router.push('/privacy')} />
      </View>
    </GlassCard>
  );
}

function PhotoStep({ adult, onDone }: { adult: boolean; onDone: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PhotoError | null>(null);
  // si l'écran est quitté pendant l'analyse, on ignore le résultat
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = async (source: 'camera' | 'library') => {
    setError(null);
    const result = await analyzeBodyPhoto(source, () => setBusy(true));
    if (!alive.current) return;
    setBusy(false);
    if (result.ok) {
      useMorphology.getState().setRatios(result.measure.ratios);
      onDone();
    } else if (result.error !== 'cancel') setError(result.error);
  };

  if (busy)
    return (
      <GlassCard style={styles.busy}>
        <ActivityIndicator size="large" color={theme.accentText} />
        <Text variant="heading" accessibilityLiveRegion="polite">
          {t('morpho.analyzing')}
        </Text>
        <Text tone="ink2" style={styles.center}>
          {t('morpho.analyzingHint')}
        </Text>
      </GlassCard>
    );

  return (
    <GlassCard>
      <Text variant="title">{t('morpho.guide.title')}</Text>
      {error ? (
        <View style={[styles.error, { backgroundColor: theme.dangerSurface }]}>
          <Ionicons name="alert-circle-outline" size={20} color={theme.danger} />
          <Text variant="label" style={styles.flex} accessibilityLiveRegion="polite">
            {t(`morpho.errors.${error}`)}
          </Text>
        </View>
      ) : null}
      <View style={styles.figure}>
        <BodyFigure label={t('morpho.guide.steps.stand')} />
      </View>
      <View style={styles.points}>
        <Point icon="phone-portrait-outline" text={t('morpho.guide.steps.place')} />
        <Point icon="body-outline" text={t('morpho.guide.steps.stand')} />
        <Point icon="scan-outline" text={t('morpho.guide.steps.frame')} />
        <Point icon="shirt-outline" text={t(adult ? 'morpho.guide.steps.clothes' : 'morpho.guide.steps.clothesNeutral')} />
        <Point icon="lock-closed-outline" text={`${t('morpho.intro.points.private')} ${t('morpho.guide.alone')}`} />
      </View>
      <View style={styles.buttons}>
        <Button label={t('morpho.guide.camera')} onPress={() => run('camera')} />
        <Button variant="secondary" label={t('morpho.guide.library')} onPress={() => run('library')} />
        <Button variant="ghost" label={t('morpho.intro.withoutPhoto')} onPress={onDone} />
      </View>
      <Text variant="caption" tone="ink2">
        {t('morpho.guide.download')}
      </Text>
    </GlassCard>
  );
}

function Result({ userId, onPhoto }: { userId: string | undefined; onPhoto: () => void }) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { profile, readings, hasPhoto } = useUserMorphology(userId);
  const equipment = useUserAccount(userId)?.equipment;
  const library = useExerciseLibrary((s) => s.exercises);
  const [editing, setEditing] = useState<Trait | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const advice = useMemo(() => adviceFor(profile), [profile]);
  const marked = advice.filter((a) => a.rules.length);
  const neutral = advice.filter((a) => !a.rules.length);
  const testsDone = TEST_TRAITS.filter((k) => profile[k]).length;
  const started = Object.keys(profile).length > 0;
  const neutralList = neutral.map((a) => t(`morpho.movements.${a.movement}`).toLocaleLowerCase(i18n.language)).join(', ');

  return (
    <>
      <GlassCard>
        <Text variant="title">{t('morpho.profile.title')}</Text>
        <View style={styles.figure}>
          <BodyFigure profile={profile} label={t('morpho.profile.title')} />
        </View>
        <Text variant="caption" tone="ink2">
          {t(hasPhoto ? 'morpho.profile.fromPhoto' : 'morpho.profile.manual')}
        </Text>
        <View style={styles.rows}>
          {PHOTO_TRAITS.map((trait) => (
            <TraitRow key={trait} trait={trait} level={profile[trait]} reading={readings[trait]} onPress={() => setEditing(trait)} />
          ))}
        </View>
        {canAnalyzePhoto ? (
          <Button variant="secondary" label={t(hasPhoto ? 'morpho.profile.redo' : 'morpho.profile.addPhoto')} onPress={onPhoto} />
        ) : null}
      </GlassCard>

      <GlassCard>
        <View style={styles.titleRow}>
          <Text variant="heading" style={styles.flex} accessibilityRole="header">
            {t('morpho.tests.title')}
          </Text>
          <Text variant="label" tone="ink2">
            {t('morpho.tests.progress', { done: testsDone, total: TEST_TRAITS.length })}
          </Text>
        </View>
        <Text variant="caption" tone="ink2">
          {t('morpho.tests.hint')}
        </Text>
        <View style={styles.rows}>
          {TEST_TRAITS.map((trait) => (
            <TraitRow key={trait} trait={trait} level={profile[trait]} onPress={() => setEditing(trait)} />
          ))}
        </View>
      </GlassCard>

      {started ? (
        <View style={styles.section}>
          <Text variant="title" accessibilityRole="header">
            {t('morpho.advice.title')}
          </Text>
          <Text tone="ink2">{t(marked.length ? 'morpho.advice.hint' : 'morpho.advice.empty')}</Text>
          {marked.length ? (
            <Text tone="ink2">
              <Ionicons name="star" size={14} color={theme.accentText} />{' '}
              {t('morpho.recommended.legend')}
            </Text>
          ) : null}
        </View>
      ) : null}
      {marked.map((a, i) => (
        <AdviceCard key={a.movement} advice={a} library={library} equipment={equipment} initiallyOpen={i === 0} />
      ))}
      {marked.length && neutral.length ? <Text tone="ink2">{t('morpho.advice.neutral', { list: neutralList })}</Text> : null}

      {marked.length ? (
        <GlassCard style={styles.legend}>
          <Text variant="heading">{t('morpho.evidence.title')}</Text>
          {(['studyHint', 'mechanicsHint', 'authorsHint'] as const).map((k) => (
            <Text key={k} variant="caption" tone="ink2">
              {t(`morpho.evidence.${k}`)}
            </Text>
          ))}
        </GlassCard>
      ) : null}

      <Text variant="caption" tone="ink2">
        {t('morpho.disclaimer')}
      </Text>
      <Button variant="ghost" label={t('morpho.delete')} onPress={() => setConfirmDelete(true)} />

      {editing ? (
        <TraitSheet trait={editing} level={profile[editing]} unsure={!!readings[editing]?.unsure} onClose={() => setEditing(null)} />
      ) : null}

      <Sheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} title={t('morpho.delete')}>
        <View style={styles.sheetPad}>
          <Text tone="ink2">{t('morpho.deleteHint')}</Text>
          <Button variant="danger" label={t('morpho.deleteConfirm')} onPress={() => useMorphology.getState().clear()} />
        </View>
      </Sheet>
    </>
  );
}

/** Détail d'une proportion ou d'un test : ce que ça veut dire, comment l'évaluer, et la réponse. */
function TraitSheet({ trait, level, unsure, onClose }: { trait: Trait; level: Level | undefined; unsure: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const answered = useMorphology((s) => !!s.answers[trait]);
  const choose = (next: Level | null) => {
    useMorphology.getState().setAnswer(trait, next);
    onClose();
  };
  return (
    <Sheet visible onClose={onClose} title={t(`morpho.traits.${trait}.name`)}>
      <View style={styles.sheetPad}>
        <Text tone="ink2">{t(`morpho.traits.${trait}.about`)}</Text>
        {isTest(trait) ? <Text>{t(`morpho.traits.${trait}.how`)}</Text> : null}
        {level ? <Text>{t(`morpho.traits.${trait}.meaning.${level}`)}</Text> : null}
        {unsure ? (
          <Text variant="caption" tone="ink2">
            {t('morpho.profile.unsureHint')}
          </Text>
        ) : null}
        <Text variant="label" tone="ink2">
          {t('morpho.profile.edit')}
        </Text>
      </View>
      {LEVELS.map((l) => (
        <SheetAction
          key={l}
          label={
            isTest(trait)
              ? `${t(`morpho.traits.${trait}.options.${l}`)} (${t(`morpho.traits.${trait}.levels.${l}`).toLocaleLowerCase()})`
              : t(`morpho.traits.${trait}.levels.${l}`)
          }
          selected={level === l}
          onPress={() => choose(l)}
        />
      ))}
      {answered ? <SheetAction label={t('morpho.profile.clearTrait')} icon="help-circle-outline" onPress={() => choose(null)} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget + 8,
    paddingHorizontal: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  headerBtn: { width: 56, minHeight: TouchTarget, justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center' },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.three, gap: Spacing.three },
  points: { gap: 12 },
  footer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  buttons: { gap: Spacing.two },
  figure: { alignItems: 'center' },
  busy: { alignItems: 'center', paddingVertical: Spacing.five },
  error: { flexDirection: 'row', gap: Spacing.two, padding: 12, borderRadius: 14 },
  rows: { gap: Spacing.two },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  section: { gap: Spacing.one, marginTop: Spacing.two },
  legend: { gap: Spacing.two },
  sheetPad: { gap: 12, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
