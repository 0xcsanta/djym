import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Choice } from '@/components/coach/choice';
import { CoachScreen } from '@/components/coach/coach-screen';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { GlassCard } from '@/components/ui/glass';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { ExercisePicker } from '@/components/workout/exercise-picker';
import { Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, MUSCLE_FILTERS, useExerciseLibrary } from '@/lib/exercises';
import {
  fetchImported,
  fileExercises,
  importMeasures,
  importWorkouts,
  matchExercises,
  newWorkouts,
  removeImported,
  type ImportError,
  type Target,
} from '@/lib/import-history';
import { parseFile, type ImportMeasure, type ImportSource, type ImportWorkout } from '@/lib/import-parse';
import { pickTextFiles } from '@/lib/pick-files';
import { formatNumber } from '@/lib/workout-math';

const MAX_BYTES = 20 * 1024 * 1024;
const APP: Record<ImportSource, string> = { hevy: 'Hevy', strong: 'Strong' };

type Loaded = {
  /** gardé pour relire un fichier Strong en livres */
  texts: string[];
  source: ImportSource;
  workouts: ImportWorkout[];
  /** séances pas encore sur le compte ; null si la vérification a échoué (hors ligne) */
  fresh: ImportWorkout[] | null;
  unitUnknown: boolean;
  skippedRows: number;
  measures: ImportMeasure[];
  otherFields: boolean;
};

type Imported = { id: string; source: ImportSource }[];
type Done = { workouts: number; measures: number };

/** Import de l'historique depuis Hevy ou Strong : fichiers, vérification des exercices, envoi. */
export default function ImportHistoryScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const lang = i18n.language;
  const userId = useAuth().session?.user.id;
  const consented = !!useUserAccount(userId)?.healthConsentAt;
  const library = useExerciseLibrary((s) => s.exercises);

  const [imported, setImported] = useState<Imported | null>(null);
  const [data, setData] = useState<Loaded | null>(null);
  const [pounds, setPounds] = useState(false);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** choix faits à la main, par nom dans le fichier */
  const [picked, setPicked] = useState<Record<string, Target>>({});
  const [withMeasures, setWithMeasures] = useState(true);
  const [showMatched, setShowMatched] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [step, setStep] = useState<'menu' | 'library' | 'muscle'>('menu');
  /** séances déjà envoyées ; null quand aucun envoi n'est en cours */
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [removing, setRemoving] = useState<ImportSource | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  useEffect(() => {
    void useExerciseLibrary.getState().load();
    void fetchImported().then(setImported);
  }, []);

  // seulement les exercices des séances à envoyer
  const exercises = useMemo(() => fileExercises(data?.fresh ?? data?.workouts ?? []), [data]);
  const guessed = useMemo(() => matchExercises(exercises, library), [exercises, library]);
  const targetOf = useCallback((name: string) => picked[name] ?? guessed.get(name), [picked, guessed]);

  const number = (n: number) => formatNumber(n, lang);
  const date = (d: Date) => new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);

  if (!userId) return null;

  const read = async (texts: string[], inPounds: boolean) => {
    const files = texts.map((x) => parseFile(x, inPounds));
    const logs = files.filter((f) => f.kind === 'workouts');
    const bodies = files.filter((f) => f.kind === 'measures');
    const workouts = logs.flatMap((f) => f.workouts);
    const measures = bodies.flatMap((f) => f.measures);
    if (new Set(logs.map((f) => f.source)).size > 1) return setProblem(t('imports.errors.oneApp'));
    if (!workouts.length && !measures.length)
      return setProblem(t(files.every((f) => f.kind === 'unknown') ? 'imports.errors.unknown' : 'imports.errors.empty'));
    const already = await fetchImported();
    setImported(already);
    setPounds(inPounds);
    setData({
      texts,
      source: logs[0]?.source ?? 'hevy',
      workouts,
      fresh: already && (await newWorkouts(userId, workouts, new Set(already.map((w) => w.id)))),
      unitUnknown: logs.some((f) => f.unitUnknown),
      skippedRows: logs.reduce((n, f) => n + f.skippedRows, 0),
      measures,
      otherFields: bodies.some((f) => f.otherFields),
    });
  };

  const choose = async () => {
    setProblem(null);
    try {
      const texts = await pickTextFiles('.csv,text/csv,text/comma-separated-values', MAX_BYTES);
      if (!texts.length) return;
      setReading(true);
      setPicked({});
      setDone(null);
      await read(texts, false);
    } catch {
      setProblem(t('imports.errors.unreadable'));
    } finally {
      setReading(false);
    }
  };

  const errorText = (e: ImportError) => t(`imports.errors.${e}`);

  const run = async () => {
    if (!data) return;
    setProblem(null);
    const todo = data.fresh ?? data.workouts;
    const targets = new Map(exercises.map((e) => [e.name, targetOf(e.name) as Target]));
    setProgress(0);
    let added = 0;
    let sent = 0;
    if (todo.length) {
      const res = await importWorkouts({
        userId,
        source: data.source,
        workouts: todo,
        targets,
        untitled: t('imports.untitled'),
        assistNote: (kg) => t('imports.assist', { kg: kg.map(number).join(' / ') }),
        onProgress: (n) => {
          sent = n;
          setProgress(n);
        },
      });
      added = res.added;
      if (!res.ok) {
        setProgress(null);
        setData({ ...data, fresh: todo.slice(sent) });
        setProblem(added ? `${errorText(res.error)} ${t('imports.partial', { count: added })}` : errorText(res.error));
        return;
      }
    }
    const measures = data.measures.length && withMeasures && consented ? await importMeasures(userId, data.measures) : 0;
    setProgress(null);
    if (measures === null) setProblem(t('imports.errors.measures'));
    setDone({ workouts: added, measures: measures ?? 0 });
    setData(null);
    void fetchImported().then(setImported);
  };

  const remove = async () => {
    if (!removing) return;
    setRemoveBusy(true);
    const ok = await removeImported(removing);
    setRemoveBusy(false);
    setRemoving(null);
    setProblem(ok ? null : t('imports.errors.network'));
    setDone(null);
    void fetchImported().then(setImported);
  };

  // --- fichier pas encore choisi, ou import terminé -------------------------------------------
  if (!data) {
    const sources = (['hevy', 'strong'] as const).filter((s) => imported?.some((w) => w.source === s));
    return (
      <CoachScreen key={done ? 'done' : 'start'} title={t('imports.title')} intro={t('imports.intro')}>
        {done ? (
          <GlassCard style={styles.card}>
            <View style={styles.head}>
              <Ionicons name="checkmark-circle" size={26} color={theme.okText} />
              <Text variant="heading" style={styles.flex} accessibilityLiveRegion="polite">
                {done.workouts || done.measures ? t('imports.done') : t('imports.nothingNew')}
              </Text>
            </View>
            {done.workouts ? <Text tone="ink2">{t('imports.doneWorkouts', { count: done.workouts })}</Text> : null}
            {done.measures ? <Text tone="ink2">{t('imports.doneMeasures', { count: done.measures })}</Text> : null}
            {done.workouts ? <Text tone="ink2">{t('imports.doneHint')}</Text> : null}
            <Button label={t('imports.seeHome')} onPress={() => router.replace('/')} />
          </GlassCard>
        ) : null}
        {problem ? <Problem text={problem} /> : null}

        {(['hevy', 'strong'] as const).map((s) => (
          <GlassCard key={s} style={styles.card}>
            <Text variant="heading">{APP[s]}</Text>
            {(['step1', 'step2', 'step3'] as const).map((k, i) => (
              <View key={k} style={styles.step}>
                <Text variant="bodyStrong" tone="accentText">
                  {i + 1}
                </Text>
                <Text tone="ink2" style={styles.flex}>
                  {t(`imports.${s}.${k}`)}
                </Text>
              </View>
            ))}
          </GlassCard>
        ))}

        <Button
          label={t('imports.choose')}
          loading={reading}
          onPress={choose}
          icon={<Ionicons name="document-outline" size={20} color={theme.onPrimary} />}
        />
        <Text variant="caption" tone="ink2">
          {t('imports.chooseHint')}
        </Text>

        {sources.map((s) => (
          <GlassCard key={s} style={styles.card}>
            <Text variant="heading">{t('imports.already', { count: imported?.filter((w) => w.source === s).length ?? 0, app: APP[s] })}</Text>
            <Text variant="caption" tone="ink2">
              {t('imports.alreadyHint')}
            </Text>
            <Button variant="secondary" label={t('imports.remove')} onPress={() => setRemoving(s)} />
          </GlassCard>
        ))}

        <Sheet visible={!!removing} onClose={() => setRemoving(null)} title={t('imports.removeTitle')}>
          <View style={styles.sheet}>
            <Text tone="ink2">{t('imports.removeBody', { app: removing ? APP[removing] : '' })}</Text>
            <Button variant="danger" label={t('imports.removeConfirm')} loading={removeBusy} onPress={remove} />
          </View>
        </Sheet>
      </CoachScreen>
    );
  }

  // --- vérification avant l'envoi ---------------------------------------------------------------
  const todo = data.fresh ?? data.workouts;
  const known = data.workouts.length - todo.length;
  const sets = data.workouts.reduce((n, w) => n + w.exercises.reduce((k, e) => k + e.sets.length, 0), 0);
  const toCheck = exercises.filter((e) => guessed.get(e.name)?.kind === 'new');
  const matched = exercises.filter((e) => guessed.get(e.name)?.kind === 'existing');
  const from = data.workouts.length ? date(data.workouts[0].start) : '';
  const to = data.workouts.length ? date(data.workouts[data.workouts.length - 1].start) : '';
  const sendsMeasures = data.measures.length > 0 && withMeasures && consented;
  const busy = progress !== null;
  const edited = editing ? targetOf(editing) : undefined;

  const setTarget = (target: Target) => {
    if (editing) setPicked((p) => ({ ...p, [editing]: target }));
    setEditing(null);
  };
  const edit = (name: string) => {
    setStep('menu');
    setEditing(name);
  };

  const row = (name: string) => {
    const target = targetOf(name);
    if (!target) return null;
    const label =
      target.kind === 'existing'
        ? exerciseName(target.exercise, lang)
        : t('imports.newExercise', { muscle: t(`muscles.${target.primary_muscle}`), equipment: t(`equipment.${target.equipment}`) });
    return (
      <Pressable
        key={name}
        onPress={() => edit(name)}
        disabled={busy}
        accessibilityRole="button"
        accessibilityHint={t('imports.change')}
        style={({ pressed }) => [styles.row, { borderTopColor: theme.line, opacity: pressed ? 0.6 : 1 }]}>
        <View style={styles.flex}>
          <Text variant="bodyStrong">{name}</Text>
          <Text variant="caption" tone="ink2">
            {label}
          </Text>
        </View>
        <Ionicons name="pencil" size={16} color={theme.ink2} />
      </Pressable>
    );
  };

  return (
    <CoachScreen
      key="check"
      title={t('imports.checkTitle')}
      intro={t('imports.checkIntro')}
      footer={
        <>
          {problem ? <Problem text={problem} /> : null}
          {busy ? (
            <Text variant="label" tone="ink2" accessibilityLiveRegion="polite">
              {t('imports.sending', { done: number(progress), total: number(todo.length) })}
            </Text>
          ) : null}
          <Button
            label={todo.length ? t('imports.run', { count: todo.length }) : t('imports.runMeasures')}
            loading={busy}
            disabled={(!todo.length && !sendsMeasures) || (!!todo.length && !library.length)}
            onPress={run}
          />
          {busy ? null : (
            <Button
              variant="ghost"
              label={t('imports.other')}
              onPress={() => {
                setData(null);
                setProblem(null);
              }}
            />
          )}
        </>
      }>
      {data.workouts.length ? (
        <GlassCard style={styles.card}>
          <Text variant="heading">{t('imports.summary', { count: data.workouts.length, sets: number(sets) })}</Text>
          <Text tone="ink2">{from === to ? from : t('imports.period', { from, to })}</Text>
          {known ? <Text tone="ink2">{t('imports.known', { count: known })}</Text> : null}
          {data.skippedRows ? (
            <Text variant="caption" tone="ink2">
              {t('imports.skipped', { count: data.skippedRows })}
            </Text>
          ) : null}
        </GlassCard>
      ) : null}

      {data.unitUnknown ? (
        <GlassCard style={styles.card}>
          <Text variant="heading">{t('imports.unit')}</Text>
          <Text tone="ink2">{t('imports.unitHint')}</Text>
          <View style={styles.choices}>
            <Choice label="kg" selected={!pounds} disabled={busy} onPress={() => void read(data.texts, false)} />
            <Choice label="lb" selected={pounds} disabled={busy} onPress={() => void read(data.texts, true)} />
          </View>
        </GlassCard>
      ) : null}

      {toCheck.length ? (
        <GlassCard style={styles.card}>
          <Text variant="heading">{t('imports.toCheck', { count: toCheck.length })}</Text>
          <Text tone="ink2">{t('imports.toCheckHint')}</Text>
          <View>{toCheck.map((e) => row(e.name))}</View>
        </GlassCard>
      ) : null}

      {matched.length ? (
        <GlassCard style={styles.card}>
          <Text variant="heading">{t('imports.matched', { count: matched.length })}</Text>
          {showMatched ? <View>{matched.map((e) => row(e.name))}</View> : <Text tone="ink2">{t('imports.matchedHint')}</Text>}
          <Button variant="secondary" label={t(showMatched ? 'imports.hide' : 'imports.show')} onPress={() => setShowMatched((v) => !v)} />
        </GlassCard>
      ) : null}

      {data.measures.length ? (
        <GlassCard style={styles.card}>
          <Text variant="heading">{t('imports.measures', { count: data.measures.length })}</Text>
          <Text tone="ink2">{t('imports.measuresHint')}</Text>
          {data.otherFields ? (
            <Text variant="caption" tone="ink2">
              {t('imports.otherFields')}
            </Text>
          ) : null}
          {consented ? (
            <Checkbox checked={withMeasures} onChange={setWithMeasures} accessibilityLabel={t('imports.withMeasures')}>
              <Text>{t('imports.withMeasures')}</Text>
            </Checkbox>
          ) : (
            <Text tone="ink2">{t('imports.needConsent')}</Text>
          )}
        </GlassCard>
      ) : null}
      {data.measures.length && !consented ? <HealthConsentCard userId={userId} compact /> : null}

      <Sheet visible={!!editing && step !== 'library'} onClose={() => setEditing(null)} title={editing ?? ''}>
        {step === 'menu' ? (
          <>
            <SheetAction icon="search" label={t('imports.pick')} hint={t('imports.pickHint')} onPress={() => setStep('library')} />
            <SheetAction icon="add-circle-outline" label={t('imports.create')} hint={t('imports.createHint')} onPress={() => setStep('muscle')} />
          </>
        ) : (
          <>
            <Text tone="ink2" style={styles.sheetText}>
              {t('imports.muscle')}
            </Text>
            {MUSCLE_FILTERS.map((m) => (
              <SheetAction
                key={m}
                label={t(`muscles.${m}`)}
                selected={edited?.kind === 'new' && edited.primary_muscle === m}
                onPress={() => {
                  // matériel et type de suivi : déduits du nom et des séries du fichier
                  const file = exercises.find((e) => e.name === editing);
                  const base = file && matchExercises([file], []).get(file.name);
                  if (base?.kind === 'new') setTarget({ ...base, primary_muscle: m });
                }}
              />
            ))}
          </>
        )}
      </Sheet>
      <ExercisePicker
        single
        visible={!!editing && step === 'library'}
        onClose={() => setEditing(null)}
        onAdd={([exercise]) => exercise && setTarget({ kind: 'existing', exercise })}
      />
    </CoachScreen>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <Text tone="danger" accessibilityLiveRegion="polite">
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  step: { flexDirection: 'row', gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: TouchTarget + 8,
    paddingVertical: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  choices: { flexDirection: 'row', gap: Spacing.two },
  sheet: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  sheetText: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
