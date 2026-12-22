import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { MorphoMark, useMorphoMarks } from '@/components/morphology/recommended';
import { useStartRoutine } from '@/components/routine/use-start-routine';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass';
import { Text } from '@/components/ui/text';
import { Fonts, Spacing } from '@/constants/theme';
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
  const groups = supersetInfo(routine?.exercises ?? [], theme.primary);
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
      intro={t('coach.custom.intro')}
      footer={
        <>
          {error && error.id === routine?.id ? (
            <Text variant="label" tone="danger" accessibilityLiveRegion="polite">
              {error.text}
            </Text>
          ) : saved ? (
            <Text variant="label" style={{ color: theme.okText }} accessibilityLiveRegion="polite">
              {t('coach.custom.saved')}
            </Text>
          ) : null}
          <Button label={t('coach.custom.begin')} disabled={!ready} onPress={() => routine && start(routine)} />
          <Button variant="secondary" label={t('coach.custom.save')} disabled={!ready || saved} loading={saving} onPress={save} />
        </>
      }>
      <Group title={t('coach.custom.muscles')} hint={t('coach.custom.musclesHint', { max: MAX_ZONES })}>
        {ZONES.map((z) => {
          const on = zones.includes(z);
          return (
            <Choice key={z} label={t(`coach.zones.${z}`)} selected={on} disabled={!on && zones.length >= MAX_ZONES} onPress={() => toggle(z)} />
          );
        })}
      </Group>
      <Group title={t('coach.custom.equipment')}>
        {GEAR.map((g) => (
          <Choice key={g} label={t(`coach.custom.gear.${g}`)} selected={equipment === g} onPress={() => setGear(g)} />
        ))}
      </Group>
      <Group title={t('coach.custom.technique')} hint={technique ? pick(techniqueById(technique).why, lang) : undefined}>
        <Choice label={t('coach.custom.none')} selected={!technique} onPress={() => setTechnique(null)} />
        {SESSION_TECHNIQUES.map((x) => (
          <Choice key={x.id} label={pick(x.name, lang)} selected={technique === x.id} onPress={() => setTechnique(x.id)} />
        ))}
      </Group>

      <Text variant="heading" accessibilityRole="header">
        {t('coach.custom.preview')}
      </Text>
      {!zones.length ? (
        <Text tone="ink2">{t('coach.custom.empty')}</Text>
      ) : !library.length ? (
        <ActivityIndicator color={theme.ink2} />
      ) : !ready || !routine ? (
        <Text tone="ink2">{t('coach.custom.nothing')}</Text>
      ) : (
        <GlassCard style={styles.preview}>
          {routine.exercises.map((x, i) => {
            const ex = byId.get(x.exerciseId);
            const g = groups[i];
            return (
              <View key={x.id} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: theme.glassLine }]}>
                {g ? <View style={[styles.link, { backgroundColor: g.color }]} /> : null}
                <View style={styles.flex}>
                  <Text variant="bodyStrong">
                    <MorphoMark slug={ex?.slug} marks={marks} />
                    {ex ? exerciseName(ex, lang) : '…'}
                  </Text>
                  <Text variant="caption" tone="ink2">
                    {[
                      t('coach.custom.sets', { count: x.sets.length }),
                      g?.first ? t(g.size > 2 ? 'superset.circuit' : 'superset.superset', { letter: g.letter, count: g.size }) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  {x.notes ? (
                    <Text variant="caption" tone="ink2">
                      {x.notes}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
          <Button
            variant="ghost"
            label={t('coach.custom.shuffle')}
            icon={<Ionicons name="shuffle" size={20} color={theme.accentText} />}
            onPress={() => setVariant((v) => v + 1)}
          />
        </GlassCard>
      )}
      {sheet}
    </CoachScreen>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text variant="bodyStrong" style={{ fontFamily: Fonts.bold }}>
        {title}
      </Text>
      {hint ? (
        <Text variant="caption" tone="ink2">
          {hint}
        </Text>
      ) : null}
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  group: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  preview: { gap: 0, paddingVertical: Spacing.two },
  row: { flexDirection: 'row', gap: 10, paddingVertical: 12 },
  link: { width: 3, borderRadius: 2 },
});
