import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CoachScreen } from '@/components/coach/coach-screen';
import { MuscleTiles } from '@/components/exercise/figure-tiles';
import { HealthConsentCard } from '@/components/health/health-consent-card';
import { Button } from '@/components/ui/button';
import { Choices } from '@/components/ui/choices';
import { Row, Rows, Switch } from '@/components/ui/list';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { TextTabs } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { ExercisePicker } from '@/components/workout/exercise-picker';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWeight } from '@/hooks/use-weight';
import { useAccount, useUserAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth-context';
import { exerciseName, useExerciseLibrary } from '@/lib/exercises';
import {
  fetchImported,
  fileExercises,
  findRoutines,
  importMeasures,
  importRoutines,
  importWorkouts,
  matchExercises,
  newWorkouts,
  removeImported,
  routineKey,
  type ImportError,
  type Target,
} from '@/lib/import-history';
import { IMPORT_SOURCES, parseFile, SOURCE_NAMES, type ImportMeasure, type ImportSource, type ImportWorkout } from '@/lib/import-parse';
import { pickTextFiles } from '@/lib/pick-files';
import { MAX_ROUTINES, useRoutines, useUserRoutines } from '@/lib/routines';
import { formatNumber } from '@/lib/workout-math';

const MAX_BYTES = 20 * 1024 * 1024;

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
type Done = { workouts: number; routines: number; measures: number };

/**
 * Import de l'historique depuis Hevy ou Strong : fichiers, vérification des exercices, envoi.
 * Ouvert pendant l'inscription avec ?start=1&from=hevy : le dernier bouton ramène alors aux questions de départ.
 */
export default function ImportHistoryScreen() {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const lang = i18n.language;
  const { start, from: fromApp } = useLocalSearchParams<{ start?: string; from?: string }>();
  const starting = start === '1';
  const userId = useAuth().session?.user.id;
  const account = useUserAccount(userId);
  const consented = !!account?.healthConsentAt;
  const library = useExerciseLibrary((s) => s.exercises);

  const [imported, setImported] = useState<Imported | null>(null);
  const [data, setData] = useState<Loaded | null>(null);
  const [pounds, setPounds] = useState(false);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** choix faits à la main, par nom dans le fichier */
  const [picked, setPicked] = useState<Record<string, Target>>({});
  const [withMeasures, setWithMeasures] = useState(true);
  /** routines décochées ou recochées à la main */
  const [routineChoice, setRoutineChoice] = useState<Record<string, boolean>>({});
  const [showMatched, setShowMatched] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [step, setStep] = useState<'menu' | 'library' | 'muscle'>('menu');
  /** séances déjà envoyées ; null quand aucun envoi n'est en cours */
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [guide, setGuide] = useState<ImportSource>(fromApp === 'strong' ? 'strong' : 'hevy');
  const [removing, setRemoving] = useState<ImportSource | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  useEffect(() => {
    void useExerciseLibrary.getState().load();
    void fetchImported().then(setImported);
  }, []);

  useEffect(() => {
    // page rouverte directement : l'accord déjà donné n'est pas encore connu
    if (!userId) return;
    void useAccount.getState().load(userId);
    void useRoutines.getState().load(userId);
  }, [userId]);

  const mine = useUserRoutines(userId);
  const found = useMemo(() => findRoutines(data?.workouts ?? []), [data]);
  // celles qui existent déjà sous ce nom ne sont ni proposées ni écrasées
  const routines = useMemo(() => {
    const names = new Set(mine.map((r) => routineKey(r.name)));
    return found.filter((r) => !names.has(r.key));
  }, [found, mine]);
  const room = Math.max(0, MAX_ROUTINES - mine.length);
  const chosen = useMemo(
    () => routines.filter((r, i) => routineChoice[r.key] ?? i < room).slice(0, room),
    [routines, routineChoice, room],
  );

  // seulement les exercices des séances à envoyer et des routines à créer
  const exercises = useMemo(
    () => fileExercises([...new Set([...(data?.fresh ?? data?.workouts ?? []), ...routines.map((r) => r.last)])]),
    [data, routines],
  );
  const guessed = useMemo(() => matchExercises(exercises, library), [exercises, library]);
  const targetOf = useCallback((name: string) => picked[name] ?? guessed.get(name), [picked, guessed]);

  const number = (n: number) => formatNumber(n, lang);
  const weight = useWeight();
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
      setRoutineChoice({});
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
        assistNote: (kg) => t('imports.assist', { weights: kg.map((v) => weight.number(v)).join(' / '), unit: weight.unit }),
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
    const made = chosen.length ? await importRoutines(userId, chosen, targets) : { added: 0, error: null };
    if (made.error) {
      setProgress(null);
      setData({ ...data, fresh: [] });
      setProblem(t(made.error === 'limit' ? 'routines.limit' : 'imports.errors.routines'));
      return;
    }
    const measures = data.measures.length && withMeasures && consented ? await importMeasures(userId, data.measures) : 0;
    setProgress(null);
    if (measures === null) setProblem(t('imports.errors.measures'));
    setDone({ workouts: added, routines: made.added, measures: measures ?? 0 });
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
    const sources = IMPORT_SOURCES.filter((s) => imported?.some((w) => w.source === s));
    return (
      <CoachScreen
        key={done ? 'done' : 'start'}
        title={t('imports.title')}
        intro={done ? undefined : t('imports.intro')}
        fallback="/account"
        footer={
          done ? (
            starting && router.canGoBack() ? (
              <Button label={t('onboarding.continue')} onPress={() => router.back()} />
            ) : (
              <Button label={t('imports.seeProgress')} onPress={() => router.replace('/progress')} />
            )
          ) : (
            <Button label={t('imports.choose')} loading={reading} onPress={choose} />
          )
        }>
        {done ? (
          <View style={styles.block}>
            <Text variant="heading" tone="okText" accessibilityLiveRegion="polite">
              {done.workouts || done.routines || done.measures ? t('imports.done') : t('imports.nothingNew')}
            </Text>
            {done.workouts ? <Text tone="ink2">{t('imports.doneWorkouts', { count: done.workouts })}</Text> : null}
            {done.routines ? <Text tone="ink2">{t('imports.doneRoutines', { count: done.routines })}</Text> : null}
            {done.measures ? <Text tone="ink2">{t('imports.doneMeasures', { count: done.measures })}</Text> : null}
            {done.workouts ? <Text tone="ink2">{t('imports.doneHint')}</Text> : null}
          </View>
        ) : null}
        {problem ? <Problem text={problem} /> : null}

        {done ? null : (
          <>
            <TextTabs items={IMPORT_SOURCES.map((s) => ({ key: s, label: SOURCE_NAMES[s] }))} value={guide} onChange={setGuide} />
            <View style={styles.steps}>
              {(['step1', 'step2', 'step3'] as const).map((k, i) => (
                <View key={k} style={styles.step}>
                  <Text variant="bodyStrong" style={styles.stepNumber}>
                    {i + 1}
                  </Text>
                  <Text style={styles.flex}>{t(`imports.${guide}.${k}`)}</Text>
                </View>
              ))}
            </View>
            <Text variant="caption" tone="ink2">
              {t('imports.chooseHint')}
            </Text>
          </>
        )}

        {sources.length ? (
          <Rows title={t('imports.alreadyTitle')}>
            {sources.map((s) => (
              <Row
                key={s}
                label={SOURCE_NAMES[s]}
                hint={t('imports.remove')}
                value={t('progress.workouts', { count: imported?.filter((w) => w.source === s).length ?? 0 })}
                onPress={() => setRemoving(s)}
              />
            ))}
          </Rows>
        ) : null}

        <Sheet visible={!!removing} onClose={() => setRemoving(null)} title={t('imports.removeTitle')}>
          <View style={styles.sheet}>
            <Text tone="ink2">{t('imports.removeBody', { app: removing ? SOURCE_NAMES[removing] : '' })}</Text>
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
  const runLabel = todo.length
    ? t('imports.run', { count: todo.length }) + (chosen.length ? t('imports.andRoutines', { count: chosen.length }) : '')
    : chosen.length
      ? t('imports.runRoutines', { count: chosen.length })
      : t('imports.runMeasures');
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
    return <Row key={name} label={name} hint={label} onPress={busy ? undefined : () => edit(name)} />;
  };

  return (
    <CoachScreen
      key="check"
      title={t('imports.checkTitle')}
      intro={t('imports.checkIntro')}
      footer={
        <>
          {problem ? <Problem text={problem} /> : null}
          {busy && todo.length ? (
            <Text variant="label" tone="ink2" accessibilityLiveRegion="polite">
              {t('imports.sending', { done: number(progress), total: number(todo.length) })}
            </Text>
          ) : null}
          <Button
            label={runLabel}
            loading={busy}
            disabled={(!todo.length && !chosen.length && !sendsMeasures) || ((!!todo.length || !!chosen.length) && !library.length)}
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
        <View style={styles.block}>
          <Text variant="heading">{t('imports.summary', { count: data.workouts.length, sets: number(sets) })}</Text>
          <Text tone="ink2">{from === to ? from : t('imports.period', { from, to })}</Text>
          {known ? <Text tone="ink2">{t('imports.known', { count: known })}</Text> : null}
          {data.skippedRows ? (
            <Text variant="caption" tone="ink2">
              {t('imports.skipped', { count: data.skippedRows })}
            </Text>
          ) : null}
        </View>
      ) : null}

      {data.unitUnknown ? (
        <View style={styles.block}>
          <Choices
            label={t('imports.unit')}
            items={[
              { key: 'kg', label: 'kg' },
              { key: 'lb', label: 'lb' },
            ]}
            selected={(k) => (k === 'lb') === pounds}
            onSelect={(k) => (busy ? undefined : void read(data.texts, k === 'lb'))}
          />
          <Text variant="caption" tone="ink2">
            {t('imports.unitHint')}
          </Text>
        </View>
      ) : null}

      {routines.length ? (
        <View style={styles.block}>
          <Rows title={t('imports.routines')}>
            {routines.map((r) => {
              const on = chosen.includes(r);
              return (
                <Row
                  key={r.key}
                  label={r.name}
                  hint={`${t('imports.routineTimes', { count: r.times })}, ${t('imports.routineSize', { count: r.last.exercises.length })}`}
                  role="switch"
                  checked={on}
                  trailing={<Switch on={on} />}
                  onPress={
                    busy
                      ? undefined
                      : () => {
                          if (!on && chosen.length >= room) return setProblem(t('routines.limit'));
                          setProblem(null);
                          // on fige les choix affichés : décocher l'une ne doit pas en cocher une autre
                          setRoutineChoice({ ...Object.fromEntries(routines.map((x) => [x.key, chosen.includes(x)])), [r.key]: !on });
                        }
                  }
                />
              );
            })}
          </Rows>
          <Text variant="caption" tone="ink2">
            {t('imports.routinesHint', { app: SOURCE_NAMES[data.source] })}
          </Text>
        </View>
      ) : null}

      {toCheck.length ? (
        <View style={styles.block}>
          <Rows title={t('imports.toCheck', { count: toCheck.length })}>{toCheck.map((e) => row(e.name))}</Rows>
          <Text variant="caption" tone="ink2">
            {t('imports.toCheckHint')}
          </Text>
        </View>
      ) : null}

      {matched.length ? (
        <View>
          <Rows>
            <Row
              label={t('imports.matched', { count: matched.length })}
              trailing={<Ionicons name={showMatched ? 'chevron-up' : 'chevron-down'} size={18} color={theme.ink2} />}
              expanded={showMatched}
              onPress={() => setShowMatched((v) => !v)}
            />
            {showMatched ? matched.map((e) => row(e.name)) : null}
          </Rows>
        </View>
      ) : null}

      {data.measures.length ? (
        <View style={styles.block}>
          {consented ? (
            <Rows>
              <Row
                label={t('imports.measures', { count: data.measures.length })}
                hint={t('imports.measuresHint')}
                role="switch"
                checked={withMeasures}
                trailing={<Switch on={withMeasures} />}
                onPress={busy ? undefined : () => setWithMeasures((v) => !v)}
              />
            </Rows>
          ) : (
            <>
              <Text variant="heading">{t('imports.measures', { count: data.measures.length })}</Text>
              <Text tone="ink2">{t('imports.needConsent')}</Text>
            </>
          )}
          {data.otherFields ? (
            <Text variant="caption" tone="ink2">
              {t('imports.otherFields')}
            </Text>
          ) : null}
        </View>
      ) : null}
      {data.measures.length && !consented ? <HealthConsentCard userId={userId} compact /> : null}

      <Sheet visible={!!editing && step !== 'library'} onClose={() => setEditing(null)} title={editing ?? ''}>
        {step === 'menu' ? (
          <>
            <SheetAction icon="search" label={t('imports.pick')} hint={t('imports.pickHint')} onPress={() => setStep('library')} />
            <SheetAction
              icon="add-circle-outline"
              label={t('imports.create')}
              hint={t('imports.createHint')}
              onPress={() => setStep('muscle')}
            />
          </>
        ) : (
          <>
            <Text tone="ink2" style={styles.sheetText}>
              {t('imports.muscle')}
            </Text>
            <MuscleTiles
              selected={(m) => edited?.kind === 'new' && edited.primary_muscle === m}
              onSelect={(m) => {
                // matériel et type de suivi : déduits du nom et des séries du fichier
                const file = exercises.find((e) => e.name === editing);
                const base = file && matchExercises([file], []).get(file.name);
                if (base?.kind === 'new') setTarget({ ...base, primary_muscle: m });
              }}
            />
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
  block: { gap: Spacing.two },
  steps: { gap: 12 },
  step: { flexDirection: 'row', gap: Spacing.two },
  stepNumber: { width: 20 },
  sheet: { gap: Spacing.three, paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
  sheetText: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
