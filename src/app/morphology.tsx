import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AdviceCard } from '@/components/morphology/advice-card';
import { BodyCamera, type BodyCameraError, type BodyTakes, type Facing } from '@/components/morphology/body-camera';
import { BodyFigure } from '@/components/morphology/body-figure';
import { GirthResult } from '@/components/morphology/girth-result';
import { MorphoConsent } from '@/components/morphology/morpho-consent';
import { PhotoResult } from '@/components/morphology/photo-result';
import { TapeSheet } from '@/components/morphology/tape-sheet';
import { TraitRow } from '@/components/morphology/trait-row';
import { Button } from '@/components/ui/button';
import { Page } from '@/components/ui/page';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { PagePadding, Spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useTheme } from '@/hooks/use-theme';
import { isSurelyAdult, useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { fetchLatestWeight } from '@/lib/body';
import { useExerciseLibrary } from '@/lib/exercises';
import { adviceFor, PHOTO_TRAITS, TEST_TRAITS, type Level, type TestTrait, type Trait } from '@/lib/morpho-rules';
import { useMorphology, useUserMorphology } from '@/lib/morphology';
import { toCentimeters, type Ratios } from '@/lib/morpho-measure';
import { analyzeBodyPhoto, analyzeSidePhoto, canAnalyzePhoto, canGuidePhoto, type PoseResult } from '@/lib/pose';
import { girthsOf } from '@/lib/silhouette';
import { askMotion } from '@/lib/tilt';
import { primeVoice } from '@/lib/voice';

type PhotoError = Exclude<Extract<PoseResult, { ok: false }>['error'], 'cancel'>;

const LEVELS: Level[] = ['low', 'mid', 'high'];
const isTest = (trait: Trait): trait is TestTrait => (TEST_TRAITS as readonly Trait[]).includes(trait);

/**
 * Analyse de morphologie : accord, photo (ou saisie manuelle), profil, puis exercices conseillés.
 * ?start=1 : ouvert depuis les questions de départ (l'accord vient d'y être donné) ; « Continuer » y ramène.
 */
export default function MorphologyScreen() {
  const { t } = useTranslation();
  const userId = useAuth().session?.user.id;
  const morpho = useUserMorphology(userId);
  const adult = isSurelyAdult(useUserAccount(userId)?.birthYear);
  const starting = useLocalSearchParams<{ start?: string }>().start === '1';
  /** 'side' : seulement la photo de profil, pour les tours */
  const [photoOpen, setPhotoOpen] = useState<'all' | 'side' | null>(starting && canAnalyzePhoto ? 'all' : null);
  /** la photo analysée, montrée sous les points tant que la page est ouverte ; elle n'est jamais enregistrée */
  const [picture, setPicture] = useState<string | null>(null);

  const leave = useBack(starting ? '/' : '/profile');

  useEffect(() => {
    void useExerciseLibrary.getState().load();
  }, []);
  // sexe et taille servent aux moyennes et aux centimètres, même si la page est ouverte directement
  useEffect(() => {
    if (userId) void useAccount.getState().load(userId);
  }, [userId]);

  return (
    <Page
      title={t('morpho.title')}
      onBack={() => {
        if (photoOpen && morpho.consented && !(starting && !morpho.hasPhoto)) setPhotoOpen(null);
        else leave();
      }}
      footer={starting && morpho.consented && !photoOpen ? <Button label={t('morpho.onboarding.continue')} onPress={leave} /> : undefined}>
      {!morpho.consented ? (
        <Intro
          onAccept={(withPhoto) => {
            if (!userId) return;
            useMorphology.getState().accept(userId);
            setPhotoOpen(withPhoto ? 'all' : null);
          }}
        />
      ) : photoOpen ? (
        <PhotoStep
          adult={adult}
          side={photoOpen === 'side'}
          onDone={() => setPhotoOpen(null)}
          onMeasure={({ front, depths }) => {
            if (front) {
              useMorphology.getState().setMeasure(front.measure, depths);
              setPicture(front.picture);
            } else if (depths) useMorphology.getState().setDepths(depths);
            setPhotoOpen(null);
          }}
        />
      ) : (
        <Result
          userId={userId}
          picture={picture}
          starting={starting}
          onPhoto={() => setPhotoOpen('all')}
          onSide={() => setPhotoOpen('side')}
          onClear={() => {
            setPicture(null);
            useMorphology.getState().clear();
          }}
        />
      )}
    </Page>
  );
}

function Intro({ onAccept }: { onAccept: (withPhoto: boolean) => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [missing, setMissing] = useState(false);
  const go = (withPhoto: boolean) => (agreed ? onAccept(withPhoto) : setMissing(true));
  return (
    <>
      <Text>{t('morpho.intro.body')}</Text>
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
        <Button variant={canAnalyzePhoto ? 'ghost' : 'primary'} label={t('morpho.intro.withoutPhoto')} onPress={() => go(false)} />
        {canAnalyzePhoto ? null : (
          <Text variant="caption" tone="ink2">
            {t('morpho.guide.native')}
          </Text>
        )}
        <Button variant="ghost" label={t('morpho.intro.policy')} onPress={() => router.push('/privacy')} />
      </View>
    </>
  );
}

type PhotoStepProps = { adult: boolean; side: boolean; onDone: () => void; onMeasure: (takes: BodyTakes) => void };

function PhotoStep({ adult, side, onDone, onMeasure }: PhotoStepProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PhotoError | BodyCameraError | null>(null);
  const [live, setLive] = useState<Facing | null>(null);
  /** caméra en direct refusée ou en panne : le bouton ouvre l'appareil photo du téléphone */
  const [guided, setGuided] = useState(canGuidePhoto);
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
    const begin = () => setBusy(true);
    const result = await (side ? analyzeSidePhoto(source, begin) : analyzeBodyPhoto(source, begin));
    if (!alive.current) return;
    setBusy(false);
    if (!result.ok) {
      if (result.error !== 'cancel') setError(result.error);
    } else if ('depths' in result) onMeasure({ front: null, depths: result.depths });
    else onMeasure({ front: result, depths: null });
  };

  const start = async (facing: Facing) => {
    setError(null);
    // les deux autorisations se demandent pendant l'appui
    primeVoice();
    await askMotion();
    if (alive.current) setLive(facing);
  };

  if (busy)
    return (
      <View style={styles.busy}>
        <ActivityIndicator size="large" color={theme.accentText} />
        <Text variant="heading" accessibilityLiveRegion="polite">
          {t('morpho.analyzing')}
        </Text>
        <Text tone="ink2" style={styles.center}>
          {t('morpho.analyzingHint')}
        </Text>
      </View>
    );

  return (
    <>
      {error ? (
        <Text tone="danger" accessibilityLiveRegion="polite">
          {t(`morpho.errors.${error}`)}
        </Text>
      ) : null}
      {live ? (
        <BodyCamera
          initialFacing={live}
          sideOnly={side}
          onClose={() => setLive(null)}
          onError={(e) => {
            setLive(null);
            setError(e);
            if (e !== 'load') setGuided(false);
          }}
          onDone={onMeasure}
        />
      ) : null}
      <View style={styles.figure}>
        {side ? null : <BodyFigure label={t('morpho.guide.steps.stand')} />}
      </View>
      <View style={styles.points}>
        <Text variant="bodyStrong">{t('morpho.guide.steps.helper')}</Text>
        <Text>{t(guided ? 'morpho.guide.steps.placeLive' : 'morpho.guide.steps.place')}</Text>
        <Text>
          {t(side ? 'morpho.guide.steps.sideStand' : 'morpho.guide.steps.stand')} {t('morpho.guide.steps.frame')}
        </Text>
        {side ? null : <Text>{t(guided ? 'morpho.guide.steps.takes' : 'morpho.guide.steps.several')}</Text>}
        <Text>{t(adult ? 'morpho.guide.steps.clothes' : 'morpho.guide.steps.clothesNeutral')}</Text>
        <Text tone="ink2">
          {t('morpho.intro.points.private')} {t('morpho.guide.alone')}
        </Text>
      </View>
      <View style={styles.buttons}>
        {guided ? (
          <>
            <Button label={t('morpho.guide.withHelp')} onPress={() => start('environment')} />
            <Button variant="secondary" label={t('morpho.guide.solo')} onPress={() => start('user')} />
          </>
        ) : (
          <Button label={t('morpho.guide.camera')} onPress={() => run('camera')} />
        )}
        <Button variant="ghost" label={t(side ? 'morpho.guide.libraryOne' : 'morpho.guide.library')} onPress={() => run('library')} />
        <Button variant="ghost" label={t(side ? 'morpho.guide.cancel' : 'morpho.intro.withoutPhoto')} onPress={onDone} />
      </View>
      <Text variant="caption" tone="ink2">
        {t('morpho.guide.download')}
      </Text>
    </>
  );
}

type ResultProps = {
  userId: string | undefined;
  picture: string | null;
  starting: boolean;
  onPhoto: () => void;
  onSide: () => void;
  onClear: () => void;
};

function Result({ userId, picture, starting, onPhoto, onSide, onClear }: ResultProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { profile, readings, hasPhoto, photo, figure, tall, widths, depths, tape } = useUserMorphology(userId);
  const account = useUserAccount(userId);
  const equipment = account?.equipment;
  const library = useExerciseLibrary((s) => s.exercises);
  // photo tout juste prise : son résultat ; rien de rempli : le profil ; sinon ce qu'il change
  const [tab, setTab] = useState<'advice' | 'photo' | 'profile'>(() =>
    picture ? 'photo' : Object.keys(profile).length ? 'advice' : 'profile',
  );
  const [editing, setEditing] = useState<Trait | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [taping, setTaping] = useState(false);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    void fetchLatestWeight(userId).then((kg) => {
      if (alive) setWeightKg(kg);
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  const heightCm = account?.heightCm ?? null;
  const sex = account?.sex;
  const girths = heightCm ? girthsOf(widths, depths, { heightCm, weightKg, sex }) : {};
  const lengths = () => {
    if (!photo || !heightCm) return {};
    const all = (key: 'ratio' | 'mean') => Object.fromEntries(PHOTO_TRAITS.map((k) => [k, photo[k][key]])) as Ratios;
    return toCentimeters(all('ratio'), all('mean'), sex, heightCm, tall).mine;
  };

  const advice = useMemo(() => adviceFor(profile), [profile]);
  const marked = advice.filter((a) => a.rules.length);
  const neutral = advice.filter((a) => !a.rules.length);
  const started = Object.keys(profile).length > 0;
  const neutralList = neutral.map((a) => t(`morpho.movements.${a.movement}`).toLocaleLowerCase(i18n.language)).join(', ');

  return (
    <>
      <TextTabs
        items={[
          { key: 'advice', label: t('morpho.advice.title') },
          ...(photo ? [{ key: 'photo', label: t('morpho.photo.title') } as const] : []),
          { key: 'profile', label: t('morpho.profile.title') },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'photo' ? null : (
        <View style={styles.figure}>
          <BodyFigure profile={profile} label={t('morpho.profile.title')} />
        </View>
      )}

      {tab === 'photo' && photo ? (
        <>
          <PhotoResult
            readings={photo}
            profile={profile}
            figure={figure}
            picture={picture}
            tall={tall}
            heightCm={heightCm}
            sex={sex}
            onFigure={(next) => useMorphology.getState().setFigure(next)}
          />
          {heightCm ? (
            <GirthResult girths={girths} ready={!!widths} hasSide={!!depths} weighed={!!weightKg} onSide={onSide} />
          ) : null}
          <View style={styles.buttons}>
            <Button variant={starting ? 'secondary' : 'primary'} label={t('morpho.photo.next')} onPress={() => setTab('advice')} />
            {heightCm ? <Button variant="ghost" label={t('morpho.tape.title')} onPress={() => setTaping(true)} /> : null}
            <Button variant="ghost" label={t('morpho.profile.redo')} onPress={onPhoto} />
          </View>
          {taping ? (
            <TapeSheet
              found={{ ...lengths(), ...girths }}
              tape={tape}
              onSave={(next) => useMorphology.getState().setTape(next)}
              onClose={() => setTaping(false)}
            />
          ) : null}
        </>
      ) : tab === 'advice' ? (
        <>
          <Text tone="ink2">{t(!started ? 'morpho.advice.start' : marked.length ? 'morpho.advice.hint' : 'morpho.advice.empty')}</Text>
          {marked.length ? (
            <View style={[styles.list, { borderBottomColor: theme.line }]}>
              {marked.map((a) => (
                <AdviceCard key={a.movement} advice={a} library={library} equipment={equipment} />
              ))}
            </View>
          ) : null}
          {marked.length ? (
            <Text variant="caption" tone="ink2">
              {t('morpho.recommended.legend')} {neutral.length ? t('morpho.advice.neutral', { list: neutralList }) : ''}
            </Text>
          ) : null}
        </>
      ) : (
        <>
          <Text tone="ink2">{t(hasPhoto ? 'morpho.profile.fromPhoto' : 'morpho.profile.manual')}</Text>
          <View style={[styles.list, { borderBottomColor: theme.line }]}>
            {PHOTO_TRAITS.map((trait) => (
              <TraitRow key={trait} trait={trait} level={profile[trait]} reading={readings[trait]} onPress={() => setEditing(trait)} />
            ))}
          </View>
          {canAnalyzePhoto ? (
            <Button variant="secondary" label={t(hasPhoto ? 'morpho.profile.redo' : 'morpho.profile.addPhoto')} onPress={onPhoto} />
          ) : null}
          <View style={styles.tests}>
            <Text variant="heading" accessibilityRole="header">
              {t('morpho.tests.title')}
            </Text>
            <Text tone="ink2">{t('morpho.tests.hint')}</Text>
          </View>
          <View style={[styles.list, { borderBottomColor: theme.line }]}>
            {TEST_TRAITS.map((trait) => (
              <TraitRow key={trait} trait={trait} level={profile[trait]} onPress={() => setEditing(trait)} />
            ))}
          </View>
          <Button variant="ghost" label={t('morpho.delete')} onPress={() => setConfirmDelete(true)} />
        </>
      )}
      <Text variant="caption" tone="ink2">
        {t('morpho.disclaimer')}
      </Text>

      {editing ? (
        <TraitSheet trait={editing} level={profile[editing]} unsure={!!readings[editing]?.unsure} onClose={() => setEditing(null)} />
      ) : null}

      <Sheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} title={t('morpho.delete')}>
        <View style={styles.sheetPad}>
          <Text tone="ink2">{t('morpho.deleteHint')}</Text>
          <Button variant="danger" label={t('morpho.deleteConfirm')} onPress={onClear} />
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
  points: { gap: 12 },
  buttons: { gap: Spacing.two },
  figure: { alignItems: 'center' },
  busy: { alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.six },
  list: { borderBottomWidth: 1 },
  tests: { gap: Spacing.one, marginTop: Spacing.three },
  sheetPad: { gap: 12, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
