/** Correction d'une séance terminée : brouillon à l'écran, puis seules les séries changées partent vers Supabase. */
import { randomUUID } from 'expo-crypto';

import type { Tracking } from '@/lib/exercises';
import type { LoggedWorkout } from '@/lib/feed';
import { doubtOf, type Doubt } from '@/lib/set-doubt';
import { supabase } from '@/lib/supabase';
import { parseNumber } from '@/lib/workout-math';
import { columnsOf, isComplete, valuesOf, type Field, type SetType, type Values } from '@/lib/workout-store';

export type DraftSet = { id: string; position: number; type: SetType; values: Values; isNew?: boolean };
export type DraftExercise = { id: string; exerciseId: string; tracking: Tracking; sets: DraftSet[] };

export const MAX_SETS = 60;

/** Null tant que la séance lue n'a pas l'identifiant de ses séries (copie gardée sur l'appareil). */
export function draftOf(w: LoggedWorkout, trackingOf: (exerciseId: string) => Tracking): DraftExercise[] | null {
  if (w.workout_exercises.some((ex) => ex.sets.some((s) => !s.id))) return null;
  return w.workout_exercises.map((ex) => {
    const tracking = trackingOf(ex.exercise_id);
    return {
      id: ex.id,
      exerciseId: ex.exercise_id,
      tracking,
      sets: ex.sets.map((s) => ({ id: s.id as string, position: s.position, type: s.set_type, values: valuesOf(s, tracking) })),
    };
  });
}

/** Une série de plus, avec les chiffres de la dernière. */
export function withNewSet(ex: DraftExercise): DraftExercise {
  const last = ex.sets[ex.sets.length - 1];
  const position = Math.max(-1, ...ex.sets.map((s) => s.position)) + 1;
  return { ...ex, sets: [...ex.sets, { id: randomUUID(), position, type: last?.type ?? 'normal', values: { ...last?.values }, isNew: true }] };
}

export type EditProblem = 'incomplete' | 'empty' | Doubt;

/** Ce qui empêche d'enregistrer, ou qui demande confirmation. Les séries laissées telles quelles ne sont pas jugées. */
export function problemOf(before: DraftExercise[], after: DraftExercise[]): EditProblem | null {
  if (!after.some((ex) => ex.sets.length)) return 'empty';
  const changed = changedSets(before, after);
  if (changed.some(({ ex, set }) => !isComplete(set.values, ex.tracking))) return 'incomplete';
  for (const { ex, set } of changed) {
    const others = before.find((b) => b.id === ex.id)?.sets.filter((s) => s.id !== set.id) ?? [];
    const top = (f: Field) => Math.max(0, ...others.map((s) => parseNumber(s.values[f]) ?? 0));
    const doubt = doubtOf(set.values, ex.tracking, {
      bestWeight: top('weight') || null,
      bestReps: top('reps'),
      doneWeight: 0,
      doneReps: 0,
    });
    // comparé à cette séance seulement : on ne parle pas de maximum
    if (doubt) return { ...doubt, best: null };
  }
  return null;
}

const same = (a: Values, b: Values) => (['weight', 'reps', 'seconds', 'km', 'minutes'] as const).every((f) => parseNumber(a[f]) === parseNumber(b[f]));

function changedSets(before: DraftExercise[], after: DraftExercise[]) {
  const old = new Map(before.flatMap((ex) => ex.sets.map((s) => [s.id, s])));
  return after.flatMap((ex) =>
    ex.sets
      .filter((s) => {
        const o = old.get(s.id);
        return !o || !same(o.values, s.values);
      })
      .map((set) => ({ ex, set })),
  );
}

/** Ce qu'il faut écrire : séries changées ou ajoutées, séries retirées, exercices qui n'ont plus de série. */
export function editPlan(before: DraftExercise[], after: DraftExercise[]) {
  const kept = new Set(after.flatMap((ex) => ex.sets.map((s) => s.id)));
  const emptied = after.filter((ex) => !ex.sets.length).map((ex) => ex.id);
  return {
    rows: changedSets(before, after).map(({ ex, set }) => ({
      id: set.id,
      workout_exercise_id: ex.id,
      position: set.position,
      set_type: set.type,
      ...columnsOf(set.values, ex.tracking),
    })),
    removedSets: before.filter((ex) => !emptied.includes(ex.id)).flatMap((ex) => ex.sets.filter((s) => !kept.has(s.id)).map((s) => s.id)),
    removedExercises: emptied,
  };
}

/** Écrit les corrections. Si une étape échoue, on peut relancer sans rien doubler : chaque série garde son identifiant. */
export async function saveEdit(before: DraftExercise[], after: DraftExercise[]): Promise<boolean> {
  const plan = editPlan(before, after);
  if (plan.rows.length) {
    const { error } = await supabase.from('sets').upsert(plan.rows, { onConflict: 'id' });
    if (error) return false;
  }
  if (plan.removedSets.length) {
    const { error } = await supabase.from('sets').delete().in('id', plan.removedSets);
    if (error) return false;
  }
  if (plan.removedExercises.length) {
    const { error } = await supabase.from('workout_exercises').delete().in('id', plan.removedExercises);
    if (error) return false;
  }
  return true;
}
