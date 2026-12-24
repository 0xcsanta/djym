import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { StyleArt } from '@/components/coach/style-art';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { MuscleFigure } from '@/components/exercise/muscle-figure';
import { Button } from '@/components/ui/button';
import { GymArt } from '@/components/ui/gym-art';
import { Row, Rows } from '@/components/ui/list';
import { IconButton } from '@/components/ui/page';
import { PictureChoice, PictureChoices } from '@/components/ui/picture-choice';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { Tile, Tiles } from '@/components/ui/tiles';
import { SupersetFrame } from '@/components/workout/superset-frame';
import { PagePadding, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount, type Equipment } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import { usePrefs } from '@/lib/prefs';
import { pick } from '@/lib/programs';
import { MAX_ROUTINES, useRoutines, type Routine } from '@/lib/routines';
import { buildSession, MAX_ZONES, SESSION_TECHNIQUES } from '@/lib/session-builder';
import { supersetInfo } from '@/lib/superset';
import { techniqueById, type TechniqueId } from '@/lib/techniques';
import { ZONES, type Zone } from '@/lib/zones';

const GEAR: Equipment[] = ['gym', 'home', 'bodyweight'];

/** Séance personnalisée : muscles + matériel + technique, djym compose, puis on lance ou on enregistre. */
export default function CustomSessionScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const goal = usePrefs((s) => s.trainingGoal);
  const library = useExerciseLibrary((s) => s.exercises);
  const marks = useMorphoMarks();
  const { start, sheet } = useStartRoutine();
  const [zones, setZones] = useState<Zone[]>([]);
  const [chosenGear, setGear] = useState<Equipment | null>(null);
  const equipment = chosenGear ?? account?.equipment ?? 'gym';
  const [technique, setTechnique] = useState<TechniqueId | null>(null);
  const [ask, setAsk] = useState<'zones' | 'gear' | 'technique' | null>(null);
  const [variant, setVariant] = useState(0);
  const [saving, setSaving] = useState(false);
  // contenu enregistré : le message disparaît dès que la séance change
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    void useExerciseLibrary.getState().load();
  }, []);

  const routine = useMemo<Routine | null>(() => {
    if (!zones.length || !library.length) return null;
    const name = t('coach.custom.name', { zones: zones.map((z) => t(`coach.zones.${z}`)).join(', ') });
    return buildSession({ zones, technique, equipment, goal, variant }, library, marks, lang, name, (range) =>
      t('programs.rangeNote', { range }),
    );
  }, [zones, technique, equipment, goal, variant, library, marks, lang, t]);

  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const groups = supersetInfo(routine?.exercises ?? [], theme.accentText);
  const ready = !!routine?.exercises.length;

  const toggle = (z: Zone) => setZones((list) => (list.includes(z) ? list.filter((x) => x !== z) : [...list, z]));

  const save = async () => {
    if (!userId || !routine) return;
    if (useRoutines.getState().routines.length >= MAX_ROUTINES) return setError({ id: routine.id, text: t('routines.limit') });
    setSaving(true);
    setError(null);
    const res = await useRoutines.getState().save(userId, routine);
    setSaving(false);
    if (res.ok) return setSavedId(routine.id);
    setError({
      id: routine.id,
      text: t(res.error === 'limit' ? 'routines.limit' : res.error === 'offline' ? 'routines.offline' : 'routines.error'),
    });
  };
  const saved = !!routine && savedId === routine.id;

  return (
    <CoachScreen
      title={t('coach.custom.title')}
      footer={
        <>
          {error && error.id === routine?.id ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {error.text}
            </Text>
          ) : saved ? (
            <Text variant="label" tone="okText" accessibilityLiveRegion="polite">
              {t('coach.custom.saved')}
            </Text>
          ) : null}
          <Button label={t('coach.custom.begin')} disabled={!ready} onPress={() => routine && start(routine)} />
          {ready && !saved ? <Button variant="ghost" label={t('coach.custom.save')} loading={saving} onPress={save} /> : null}
        </>
      }>
      <Rows card>
        <Row
          icon="body-outline"
          label={t('coach.custom.muscles')}
          value={zones.map((z) => t(`coach.zones.${z}`)).join(', ') || t('coach.custom.pick')}
          valueTone={zones.length ? 'ink2' : 'accentText'}
          onPress={() => setAsk('zones')}
        />
        <Row icon="barbell-outline" label={t('coach.custom.equipment')} value={t(`coach.custom.gear.${equipment}`)} onPress={() => setAsk('gear')} />
        <Row
          icon="flash-outline"
          label={t('coach.custom.technique')}
          value={technique ? pick(techniqueById(technique).name, lang) : t('coach.custom.none')}
          onPress={() => setAsk('technique')}
        />
      </Rows>

      {!zones.length ? null : !library.length ? (
        <ActivityIndicator color={theme.ink2} />
      ) : !ready || !routine ? (
        <Text tone="ink2">{t('coach.custom.nothing')}</Text>
      ) : (
        <View>
          <View style={styles.head}>
            <Text variant="heading" accessibilityRole="header" style={styles.flex}>
              {t('coach.custom.preview')}
            </Text>
            <IconButton
              icon="shuffle"
              size={22}
              tone="accentText"
              label={t('coach.custom.shuffle')}
              onPress={() => setVariant((v) => v + 1)}
            />
          </View>
          {routine.exercises.map((x, i) => {
            const ex = byId.get(x.exerciseId);
            return (
              <SupersetFrame key={x.id} info={groups[i]}>
                <View style={[styles.row, { borderTopColor: theme.line }]}>
                  <View style={styles.flex}>
                    <Text variant="bodyStrong">
                      <MorphoMark slug={ex?.slug} marks={marks} />
                      {ex ? exerciseName(ex, lang) : '…'}
                    </Text>
                    {x.notes ? (
                      <Text variant="caption" tone="ink2">
                        {x.notes}
                      </Text>
                    ) : null}
                  </View>
                  <Text variant="label" tone="ink2">
                    {t('today.sets', { count: x.sets.length })}
                  </Text>
                </View>
              </SupersetFrame>
            );
          })}
        </View>
      )}

      <Sheet visible={ask === 'zones'} onClose={() => setAsk(null)} title={t('coach.custom.muscles')}>
        <View style={styles.sheet}>
          <Text tone="ink2">{t('coach.custom.musclesHint', { max: MAX_ZONES })}</Text>
          <Tiles>
            {ZONES.map((z) => {
              const on = zones.includes(z);
              return (
                <Tile
                  key={z}
                  figure={<MuscleFigure muscle={z} size={64} />}
                  label={t(`coach.zones.${z}`)}
                  role="checkbox"
                  selected={on}
                  disabled={!on && zones.length >= MAX_ZONES}
                  onPress={() => toggle(z)}
                />
              );
            })}
          </Tiles>
          <Button label={t('nutrition.plan.ok')} disabled={!zones.length} onPress={() => setAsk(null)} />
        </View>
      </Sheet>
      <Sheet visible={ask === 'gear'} onClose={() => setAsk(null)} title={t('coach.custom.equipment')}>
        <PictureChoices inset>
          {GEAR.map((g) => (
            <PictureChoice
              key={g}
              figure={<GymArt name={g} size={74} />}
              label={t(`coach.custom.gear.${g}`)}
              selected={equipment === g}
              onPress={() => {
                setGear(g);
                setAsk(null);
              }}
            />
          ))}
        </PictureChoices>
      </Sheet>
      <Sheet visible={ask === 'technique'} onClose={() => setAsk(null)} title={t('coach.custom.technique')}>
        <SheetAction
          label={t('coach.custom.none')}
          selected={!technique}
          onPress={() => {
            setTechnique(null);
            setAsk(null);
          }}
        />
        {SESSION_TECHNIQUES.map((x) => (
          <SheetAction
            key={x.id}
            label={pick(x.name, lang)}
            figure={<StyleArt id={x.id} size={42} />}
            hint={pick(x.short, lang)}
            selected={technique === x.id}
            onPress={() => {
              setTechnique(x.id);
              setAsk(null);
            }}
          />
        ))}
      </Sheet>
      {sheet}
    </CoachScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', marginRight: -10, marginTop: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingVertical: 8, borderTopWidth: 1 },
  sheet: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
