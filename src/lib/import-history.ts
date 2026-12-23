/**
 * Import de l'historique : relie les exercices du fichier à ceux de djym, puis envoie les séances par lots.
 * Relancer le même import ne crée pas de double (l'identifiant d'une séance vient de son heure de début).
 */
import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';

import { IMPORT_NAMES } from '@/constants/import-names';
import { fetchMeasurements } from '@/lib/body';
import { normalize, saveCustomExercise, useExerciseLibrary, type LibraryExercise, type Tracking } from '@/lib/exercises';
import type { ImportMeasure, ImportSource, ImportWorkout } from '@/lib/import-parse';
import { MAX_ROUTINE_EXERCISES, MAX_ROUTINE_SETS, useRoutines, type Routine, type SaveError } from '@/lib/routines';
import { supabase } from '@/lib/supabase';
import { normalizeSupersets } from '@/lib/superset';
import { useWorkout } from '@/lib/workout-store';

// ---------------------------------------------------------------------------
// Correspondance des exercices
// ---------------------------------------------------------------------------

/** Exercice trouvé dans le fichier, avec ce que ses séries contiennent. */
export type FileExercise = { name: string; workouts: number; weight: boolean; reps: boolean; time: boolean; distance: boolean };

/** Où vont ses séries : un exercice existant, ou un exercice perso à créer. */
export type Target =
  | { kind: 'existing'; exercise: LibraryExercise }
  | { kind: 'new'; primary_muscle: string; equipment: string; tracking: Tracking };

export function fileExercises(workouts: ImportWorkout[]): FileExercise[] {
  const map = new Map<string, FileExercise>();
  for (const w of workouts) {
    const seen = new Set<string>();
    for (const e of w.exercises) {
      const f = map.get(e.name) ?? { name: e.name, workouts: 0, weight: false, reps: false, time: false, distance: false };
      map.set(e.name, f);
      if (!seen.has(e.name)) f.workouts += 1;
      seen.add(e.name);
      for (const s of e.sets) {
        f.weight ||= !!s.weight;
        f.reps ||= !!s.reps;
        f.time ||= !!s.seconds;
        f.distance ||= !!s.meters;
      }
    }
  }
  return [...map.values()].sort((a, b) => b.workouts - a.workouts || a.name.localeCompare(b.name));
}

/** « Push-Ups » et « push up » donnent la même chose ; l'ordre des mots ne compte pas. */
function wordsKey(name: string): string {
  const words = normalize(name)
    .replace(/\b(push|pull|chin|sit|step)-?ups?\b/g, '$1 up')
    .match(/[a-z0-9]+/g);
  return [...new Set((words ?? []).filter((w) => w !== 'the' && w !== 'with' && w !== 'and').map((w) => w.replace(/([^s])s$/, '$1')))]
    .sort()
    .join(' ');
}

const spelled = (name: string) => normalize(name).replace(/[^a-z0-9]+/g, ' ').trim();
const ALIASES = new Map(
  Object.entries(IMPORT_NAMES).flatMap(([slug, names]) => names.flatMap((n) => [[wordsKey(n), slug] as const, [spelled(n), slug] as const])),
);

/** Avec une assistance, le poids noté allège : ce n'est pas une charge et il fausserait les records. */
const isAssisted = (name: string) => /\bassist/i.test(name);

function fits(ex: LibraryExercise, f: FileExercise): boolean {
  if (ex.tracking === 'weight_reps' || ex.tracking === 'reps') return f.reps;
  return ex.tracking === 'duration' ? f.time : f.distance || f.time;
}

/** Relie chaque exercice du fichier : d'abord ses exercices perso, puis la bibliothèque, sinon un exercice à créer. */
export function matchExercises(list: FileExercise[], library: LibraryExercise[]): Map<string, Target> {
  const own = new Map(library.filter((e) => e.owner_id).map((e) => [wordsKey(e.name_en), e]));
  const bySlug = new Map(library.filter((e) => e.slug).map((e) => [e.slug as string, e]));
  const byName = new Map<string, LibraryExercise>();
  for (const e of library.filter((x) => !x.owner_id)) for (const n of [e.name_fr, e.name_en]) byName.set(wordsKey(n), e);
  return new Map(
    list.map((f) => {
      const key = wordsKey(f.name);
      const common = isAssisted(f.name) ? undefined : (bySlug.get(ALIASES.get(spelled(f.name)) ?? ALIASES.get(key) ?? '') ?? byName.get(key));
      const found = [own.get(key), common].find((e) => e && fits(e, f));
      return [f.name, found ? { kind: 'existing', exercise: found } : guess(f)];
    }),
  );
}

/** Muscle deviné d'après le nom, du plus précis au plus général. */
const MUSCLE_WORDS: [RegExp, string][] = [
  [/wrist|forearm|farmer|avant.bras|poignet/, 'forearms'],
  [/tricep|skull|pushdown|pressdown|kickback \((cable|dumbbell)/, 'triceps'],
  [/leg curl|hamstring|romanian|stiff|good morning|nordic|ischio/, 'hamstrings'],
  [/calf|calves|mollet/, 'calves'],
  [/hip thrust|glute|kickback|fessier/, 'glutes'],
  [/adduct/, 'adductors'],
  [/abduct|clamshell/, 'abductors'],
  [/squat|leg press|leg extension|lunge|wall sit|step.?up|quad|sissy|presse|fente/, 'quadriceps'],
  [/deadlift|back extension|hyperextension|souleve|lombaire/, 'lower_back'],
  [/shrug|trap/, 'traps'],
  [/lateral raise|front raise|shoulder|overhead press|military|delt|upright row|epaule|elevation/, 'shoulders'],
  [/pulldown|pull.?up|chin.?up|pullover|lat |traction|tirage vertical/, 'lats'],
  [/row|rowing|tirage/, 'back'],
  [/curl|bicep/, 'biceps'],
  [/bench|chest|fly|push.?up|pec|dip|pompe|couche|ecarte/, 'chest'],
  [/crunch|sit.?up|plank|\bab\b|abs|core|oblique|twist|leg raise|knee raise|toes to bar|hollow|gainage|abdo|side bend|v up|dragon flag|dead bug|bird dog|rotation/, 'abs'],
  [/neck|cou\b/, 'neck'],
  [/run|bike|cycl|walk|treadmill|swim|elliptical|stair|cardio|hiit|jump rope|course|velo|marche/, 'cardio'],
  [/clean|snatch|jerk|thruster|burpee|kettlebell swing/, 'full_body'],
];

const EQUIPMENT_WORDS: [RegExp, string][] = [
  [/dumbbell|haltere/, 'dumbbell'],
  [/barbell|barre|ez bar/, 'barbell'],
  [/kettlebell/, 'kettlebell'],
  [/cable|poulie/, 'cable'],
  [/band|elastique/, 'band'],
  [/machine|smith|plate loaded|sled/, 'machine'],
];

function guess(f: FileExercise): Target {
  const name = normalize(f.name);
  const find = (list: [RegExp, string][]) => list.find(([re]) => re.test(name))?.[1];
  const loaded = f.weight && !isAssisted(f.name);
  const equipment = find(EQUIPMENT_WORDS) ?? (loaded ? 'other' : 'bodyweight');
  const tracking: Tracking = f.reps
    ? loaded || !['bodyweight', 'band'].includes(equipment) && !isAssisted(f.name) ? 'weight_reps' : 'reps'
    : f.distance ? 'distance_duration' : 'duration';
  return { kind: 'new', primary_muscle: find(MUSCLE_WORDS) ?? (f.reps ? 'other' : 'cardio'), equipment, tracking };
}

// ---------------------------------------------------------------------------
// Envoi
// ---------------------------------------------------------------------------

/** Identifiant stable d'une séance importée : le même compte et la même heure donnent toujours le même. */
async function workoutId(userId: string, key: string): Promise<string> {
  const h = await digestStringAsync(CryptoDigestAlgorithm.SHA256, `djym-import|${userId}|${key}`);
  const variant = ((parseInt(h[16], 16) & 3) | 8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Séances déjà importées sur ce compte. Null si la lecture échoue (hors ligne). */
export async function fetchImported(): Promise<{ id: string; source: ImportSource }[] | null> {
  const all: { id: string; source: ImportSource }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('workouts')
      .select('id, source')
      .not('source', 'is', null)
      .order('id')
      .range(from, from + 999);
    if (error || !data) return null;
    all.push(...(data as { id: string; source: ImportSource }[]));
    if (data.length < 1000) return all;
  }
}

/** Retire les séances venues d'une app. Les séances faites dans djym ne bougent pas. */
export async function removeImported(source: ImportSource): Promise<boolean> {
  const { error } = await supabase.from('workouts').delete().eq('source', source);
  if (!error) refreshHistory();
  return !error;
}

/** Séances du fichier qui ne sont pas encore sur le compte. */
export async function newWorkouts(userId: string, workouts: ImportWorkout[], imported: ReadonlySet<string>): Promise<ImportWorkout[]> {
  const ids = await Promise.all(workouts.map((w) => workoutId(userId, w.key)));
  return workouts.filter((_, i) => !imported.has(ids[i]));
}

/** `limit` : trop d'exercices perso ou de séances sur ce compte. */
export type ImportError = 'network' | 'limit' | 'other';

const errorKind = (message: string): ImportError =>
  /fetch|network|timeout|load failed/i.test(message) ? 'network' : /limit/i.test(message) ? 'limit' : 'other';

const BATCH = 20;

export type ImportResult = { ok: true; added: number } | { ok: false; error: ImportError; added: number };

export async function importWorkouts(opts: {
  userId: string;
  source: ImportSource;
  workouts: ImportWorkout[];
  targets: ReadonlyMap<string, Target>;
  /** nom des séances sans titre */
  untitled: string;
  /** note d'une série avec assistance (« Assistance : 20 kg ») */
  assistNote: (kg: number[]) => string;
  onProgress: (done: number) => void;
}): Promise<ImportResult> {
  const { userId, source, workouts, targets } = opts;
  let added = 0;
  try {
    const exercises = await resolveTargets(userId, workouts, targets);
    if (typeof exercises === 'string') return { ok: false, error: exercises, added };

    for (let i = 0; i < workouts.length; i += BATCH) {
      const batch = await Promise.all(
        workouts.slice(i, i + BATCH).map(async (w) => toPayload(await workoutId(userId, w.key), w, exercises, opts)),
      );
      const { data, error } = await supabase.rpc('import_workouts', { p_source: source, p_workouts: batch });
      if (error) return { ok: false, error: errorKind(error.message), added };
      added += Number(data ?? 0);
      opts.onProgress(Math.min(i + BATCH, workouts.length));
    }
    return { ok: true, added };
  } catch {
    return { ok: false, error: 'network', added };
  } finally {
    if (added) refreshHistory();
  }
}

/** Dernières séries et records affichés pendant une séance : à relire après un import. */
function refreshHistory() {
  const { history, loadHistory } = useWorkout.getState();
  const ids = Object.keys(history);
  if (ids.length) void loadHistory(ids);
}

/** Crée les exercices perso qui manquent et renvoie l'exercice djym de chaque nom du fichier. */
async function resolveTargets(
  userId: string,
  workouts: ImportWorkout[],
  targets: ReadonlyMap<string, Target>,
): Promise<Map<string, LibraryExercise> | ImportError> {
  const found = new Map<string, LibraryExercise>();
  for (const name of new Set(workouts.flatMap((w) => w.exercises.map((e) => e.name)))) {
    const target = targets.get(name);
    if (!target) return 'other';
    if (target.kind === 'existing') {
      found.set(name, target.exercise);
      continue;
    }
    // déjà créé par un essai précédent interrompu
    const label = name.trim().slice(0, 80);
    const mine = useExerciseLibrary.getState().exercises.find((e) => e.owner_id === userId && e.name_en === label);
    if (mine) {
      found.set(name, mine);
      continue;
    }
    const res = await saveCustomExercise(userId, { ...target, name: label, secondary_muscles: [] });
    if (!res.ok) return res.offline ? 'network' : 'limit';
    found.set(name, res.exercise);
  }
  return found;
}

function toPayload(
  id: string,
  w: ImportWorkout,
  exercises: ReadonlyMap<string, LibraryExercise>,
  opts: { untitled: string; assistNote: (kg: number[]) => string },
) {
  return {
    id,
    routine_id: null,
    name: [...w.name.trim()].slice(0, 80).join('') || opts.untitled,
    notes: w.notes.slice(0, 2000),
    started_at: w.start.toISOString(),
    ended_at: w.end.toISOString(),
    exercises: normalizeSupersets(w.exercises).map((e) => {
      const assisted = isAssisted(e.name);
      const exercise = exercises.get(e.name);
      // au poids du corps, djym note 0 kg quand l'exercice accepte une charge
      const unloaded = exercise?.tracking === 'weight_reps' ? 0 : null;
      const help = assisted ? [...new Set(e.sets.map((s) => s.weight).filter((kg): kg is number => !!kg))] : [];
      return {
        id: randomUUID(),
        exercise_id: exercise?.id,
        rest_seconds: null,
        notes: [e.notes, help.length ? opts.assistNote(help) : ''].filter(Boolean).join('\n').slice(0, 500),
        superset_group: e.superset,
        sets: e.sets.map((s) => ({
          id: randomUUID(),
          set_type: s.type,
          weight_kg: assisted ? unloaded : (s.weight ?? unloaded),
          reps: s.reps,
          rpe: s.rpe,
          duration_seconds: s.seconds,
          distance_m: s.meters,
          completed_at: null,
        })),
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// Routines
// ---------------------------------------------------------------------------

/** Nom donné d'office à une séance commencée sans routine (« Afternoon workout 💪 »). */
const AUTO_NAME =
  /^((early |late )?(morning|midday|noon|lunch|afternoon|evening|night)( time)? workout|(seance|entrainement) (du |de la |de l.|d.)?(matin|matinal|midi|apres-midi|soir|nuit)e?)\b/;

export const routineKey = (name: string) => normalize(name).trim();

/** Une routine retrouvée : la dernière séance faite sous ce nom lui sert de modèle. */
export type FoundRoutine = { key: string; name: string; times: number; last: ImportWorkout };

/**
 * Ni Hevy ni Strong n'exportent les routines, mais une séance porte le nom de la routine qui l'a lancée.
 * Les plus faites d'abord.
 */
export function findRoutines(workouts: ImportWorkout[]): FoundRoutine[] {
  const found = new Map<string, FoundRoutine>();
  for (const w of workouts) {
    const key = routineKey(w.name);
    if (!key || AUTO_NAME.test(key) || !w.exercises.length) continue;
    const r = found.get(key);
    const last = r && r.last.start > w.start ? r.last : w;
    found.set(key, { key, name: last.name.trim(), times: (r?.times ?? 0) + 1, last });
  }
  return [...found.values()].sort((a, b) => b.times - a.times || a.name.localeCompare(b.name));
}

/** Les fichiers ne donnent pas les temps de repos : le même que pour un exercice ajouté à la main. */
const REST = 90;

function toRoutine(r: FoundRoutine, exercises: ReadonlyMap<string, LibraryExercise>): Routine {
  return {
    id: randomUUID(),
    name: [...r.name].slice(0, 80).join(''),
    notes: '',
    exercises: normalizeSupersets(r.last.exercises.slice(0, MAX_ROUTINE_EXERCISES)).map((e) => {
      const exercise = exercises.get(e.name) as LibraryExercise;
      const { tracking } = exercise;
      return {
        id: randomUUID(),
        exerciseId: exercise.id,
        restSeconds: tracking === 'distance_duration' ? 0 : REST,
        notes: '',
        superset: e.superset,
        sets: e.sets.slice(0, MAX_ROUTINE_SETS).map((s) => ({
          type: s.type,
          weight: tracking === 'weight_reps' && !isAssisted(e.name) ? s.weight || null : null,
          reps: tracking === 'weight_reps' || tracking === 'reps' ? s.reps : null,
          seconds: tracking === 'duration' || tracking === 'distance_duration' ? s.seconds : null,
        })),
      };
    }),
  };
}

/** Enregistre les routines retrouvées. S'arrête à la première erreur : relancer reprend où ça s'est arrêté. */
export async function importRoutines(
  userId: string,
  list: FoundRoutine[],
  targets: ReadonlyMap<string, Target>,
): Promise<{ added: number; error: ImportError | SaveError | null }> {
  let added = 0;
  try {
    const exercises = await resolveTargets(userId, list.map((r) => r.last), targets);
    if (typeof exercises === 'string') return { added, error: exercises };
    for (const r of list) {
      const res = await useRoutines.getState().save(userId, toRoutine(r, exercises));
      if (!res.ok) return { added, error: res.error };
      added += 1;
    }
    return { added, error: null };
  } catch {
    return { added, error: 'network' };
  }
}

/** Ajoute les mesures absentes du compte (même jour et mêmes valeurs = déjà là). Null si l'envoi échoue. */
export async function importMeasures(userId: string, list: ImportMeasure[]): Promise<number | null> {
  const existing = await fetchMeasurements();
  if (!existing) return null;
  const key = (m: ImportMeasure) =>
    [m.measured_on, m.weight_kg, m.body_fat_pct, m.waist_cm, m.chest_cm, m.arm_cm, m.thigh_cm].join('|');
  const known = new Set(existing.map(key));
  const rows = list.filter((m) => !known.has(key(m)) && known.add(key(m))).map((m) => ({ ...m, notes: null, user_id: userId }));
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase.from('body_measurements').insert(rows.slice(i, i + 200));
    if (error) return null;
  }
  return rows.length;
}
