/**
 * Séance personnalisée : choisis tes muscles, ton matériel et une technique, djym compose la séance.
 * Tout se calcule sur l'appareil, à partir de la bibliothèque.
 */
import { randomUUID } from 'expo-crypto';

import type { Equipment } from '@/lib/account';
import type { LibraryExercise } from '@/lib/exercises';
import type { MorphoMarks } from '@/lib/morpho-rules';
import { GOAL_RANGES, type TrainingGoal } from '@/lib/progression';
import type { Routine, RoutineExercise, RoutineSet } from '@/lib/routines';
import { normalizeSupersets } from '@/lib/superset';
import { applyTechnique, techniqueById, TECHNIQUES, type TechniqueId } from '@/lib/techniques';
import type { SetType, Values } from '@/lib/workout-store';
import { ANTAGONIST, isCompoundExercise, picksFor, type Zone } from '@/lib/zones';

export const MAX_ZONES = 4;
/** Techniques proposées pour toute une séance. Pas la série de 100 : elle vise un muscle non travaillé ce jour-là. */
export const SESSION_TECHNIQUES = TECHNIQUES.filter((x) => x.id !== 'hundred');
const HEAVY_ZONES: Zone[] = ['quadriceps', 'hamstrings', 'lower_back'];

export type SessionPlan = {
  zones: Zone[];
  technique: TechniqueId | null;
  equipment: Equipment;
  goal: TrainingGoal;
  /** change à chaque « Autre proposition » pour varier les exercices */
  variant: number;
};

type Slot = { zone: Zone; ex: LibraryExercise; group?: number };

/** Les exercices conseillés pour la morphologie passent devant, ceux à faire avec précaution sont écartés. */
function pool(zone: Zone, kind: 'compound' | 'isolation', plan: SessionPlan, library: LibraryExercise[], marks: MorphoMarks) {
  const list = picksFor(zone, kind, library, plan.equipment).filter((e) => !(e.slug && marks.caution.has(e.slug)));
  if (!list.length) return [];
  const starred = list.filter((e) => e.slug && marks.recommended.has(e.slug));
  const rest = list.filter((e) => !starred.includes(e));
  const ordered = [...starred, ...rest];
  const shift = plan.variant % ordered.length;
  return [...ordered.slice(shift), ...ordered.slice(0, shift)];
}

function choose(plan: SessionPlan, library: LibraryExercise[], marks: MorphoMarks): Slot[] {
  const used = new Set<string>();
  const take = (zone: Zone, kind: 'compound' | 'isolation'): Slot | null => {
    const ex = pool(zone, kind, plan, library, marks).find((e) => !used.has(e.id));
    if (!ex) return null;
    used.add(ex.id);
    return { zone, ex };
  };
  /** Un exercice du type voulu, sinon de l'autre type. */
  const any = (zone: Zone, kind: 'compound' | 'isolation') =>
    take(zone, kind) ?? take(zone, kind === 'compound' ? 'isolation' : 'compound');
  const keep = (list: (Slot | null)[]) => list.filter((s): s is Slot => !!s);

  const { zones, technique } = plan;
  if (technique === 'antagonist') {
    // chaque zone avec son opposée, une seule fois par paire
    const pairs: [Zone, Zone | undefined][] = [];
    const seen = new Set<Zone>();
    for (const z of zones) {
      if (seen.has(z)) continue;
      const other = ANTAGONIST[z];
      seen.add(z);
      if (other) seen.add(other);
      pairs.push([z, other]);
    }
    const rounds = pairs.length > 1 ? 1 : 2;
    let group = 1;
    return pairs.flatMap(([a, b]) =>
      Array.from({ length: rounds + 1 }, (_, i) => {
        const kind = i === 0 ? ('compound' as const) : ('isolation' as const);
        const g = group++;
        return keep([any(a, kind), b ? any(b, kind) : null]).map((s) => ({ ...s, group: g }));
      }).flat(),
    );
  }
  if (technique === 'pre' || technique === 'post') {
    return zones.flatMap((z, i) => {
      const pair = keep([take(z, 'compound'), take(z, 'isolation')]);
      const linked = (technique === 'pre' ? pair.reverse() : pair).map((s) => ({ ...s, group: i + 1 }));
      return zones.length <= 2 ? [...linked, ...keep([any(z, 'compound')])] : linked;
    });
  }
  if (technique === 'circuit') {
    const rounds = zones.length <= 2 ? 2 : 1;
    const list = Array.from({ length: rounds }, (_, i) => keep(zones.map((z) => any(z, i === 0 ? 'compound' : 'isolation')))).flat();
    return list.map((s) => ({ ...s, group: 1 }));
  }
  // classique : mouvement de base, puis isolation ; un exercice de plus quand il y a peu de muscles
  return zones.flatMap((z) =>
    keep([
      any(z, 'compound'),
      zones.length <= 2 ? any(z, 'compound') : null,
      any(z, 'isolation'),
      zones.length === 1 ? any(z, 'isolation') : null,
    ]),
  );
}

export function buildSession(
  plan: SessionPlan,
  library: LibraryExercise[],
  marks: MorphoMarks,
  lang: 'fr' | 'en',
  name: string,
  rangeNote: (range: string) => string,
): Routine {
  const slots = choose(plan, library, marks);
  const [low, high] = GOAL_RANGES[plan.goal];
  const { technique } = plan;

  const lastOfZone = new Map<Zone, number>();
  slots.forEach((s, i) => lastOfZone.set(s.zone, i));

  const exercises = slots.map((s, i): RoutineExercise => {
    const { ex } = s;
    const compound = isCompoundExercise(ex);
    // l'isolation se fait un peu plus léger et plus long, surtout en objectif force
    const range: [number, number] = compound ? [low, high] : [Math.max(10, low), Math.max(15, high)];
    const reps = ex.tracking === 'weight_reps' || ex.tracking === 'reps';
    const base: RoutineSet = {
      type: 'normal',
      weight: ex.equipment === 'band' ? 0 : null,
      reps: reps ? range[0] : null,
      seconds: ex.tracking === 'duration' ? 30 : null,
    };
    let sets = Array.from({ length: 3 }, () => ({ ...base }));
    const range1 = rangeNote(`${range[0]}–${range[1]}`);
    let notes = reps ? range1 : '';
    // la technique s'applique au dernier exercice de chaque muscle, une fois le gros du travail fait
    const kind = technique ? techniqueById(technique).kind : null;
    // repos-pause sur un squat ou un soulevé de terre : le dos lâcherait avant les muscles
    const unsafe = technique === 'rest_pause' && compound && HEAVY_ZONES.includes(s.zone);
    if (technique && reps && !unsafe && (kind === 'sets' || kind === 'note') && lastOfZone.get(s.zone) === i) {
      // les séries super-lentes sont courtes : la fourchette habituelle ne s'applique plus
      if (technique === 'super_slow') notes = '';
      const res = applyTechnique(
        technique,
        { sets: sets.map((x) => toLike(x)), notes, equipment: ex.equipment, tracking: ex.tracking },
        lang,
        (type, values) => ({ type, values }),
      );
      sets = res.sets.map((x) => fromLike(x, base));
      notes = res.notes;
    }
    if (technique === 'pre' && !compound && s.group) notes = `${notes}\n${techniqueById('pre').note?.[lang] ?? ''}`.trim();
    return {
      id: randomUUID(),
      exerciseId: ex.id,
      restSeconds: technique === 'circuit' ? 90 : compound ? (plan.goal === 'strength' ? 180 : 120) : 60,
      notes,
      sets,
      superset: s.group ?? null,
    };
  });

  return { id: randomUUID(), name: name.slice(0, 80), notes: '', exercises: normalizeSupersets(exercises) };
}

type Like = { type: SetType; values: Values };
const toLike = (s: RoutineSet): Like => ({
  type: s.type,
  values: { weight: s.weight === null ? undefined : String(s.weight), reps: s.reps === null ? undefined : String(s.reps) },
});
const fromLike = (s: Like, base: RoutineSet): RoutineSet => ({
  ...base,
  type: s.type,
  weight: s.values.weight === undefined ? null : Number(s.values.weight),
  reps: s.values.reps === undefined ? null : Number(s.values.reps),
});
