/**
 * Données personnelles gardées sur l'appareil : effacées à la déconnexion et à la suppression du compte.
 */
import { useAccount } from '@/lib/account';
import { useBodyCache } from '@/lib/body-cache';
import { useCycle } from '@/lib/cycle';
import { useExerciseLibrary } from '@/lib/exercises';
import { useFasting } from '@/lib/fasting';
import { useFeedback } from '@/lib/feedback';
import { useHomeCache } from '@/lib/home-cache';
import { useMealPlan } from '@/lib/meal-plan';
import { useMorphology } from '@/lib/morphology';
import { useNutrition } from '@/lib/nutrition';
import { useProfile } from '@/lib/profile';
import { useRecipes } from '@/lib/recipes';
import { useRoutines } from '@/lib/routines';
import { useSupplements } from '@/lib/supplements';
import { useWeakPoint } from '@/lib/weak-point';
import { useWorkout } from '@/lib/workout-store';

/**
 * `everything` : compte supprimé, on efface aussi les séances pas encore envoyées.
 * Sinon elles restent sur l'appareil jusqu'à la prochaine connexion, pour ne pas les perdre.
 */
export function clearLocalData({ everything = false } = {}) {
  for (const store of [useAccount, useBodyCache, useCycle, useFasting, useHomeCache, useMealPlan, useMorphology, useNutrition, useProfile, useRecipes, useRoutines, useSupplements, useWeakPoint])
    (store as { setState: (s: unknown, replace: true) => void; getInitialState: () => unknown }).setState(store.getInitialState(), true);
  if (everything) useFeedback.setState({ asked: {} });
  // la bibliothèque est commune, sauf les exercices perso ; elle sera relue à la prochaine connexion
  useExerciseLibrary.setState((s) => ({ exercises: s.exercises.filter((e) => !e.owner_id), loadedAt: null }));
  useWorkout.setState(everything ? { active: null, rest: null, history: {}, pending: [], lastFinished: null } : { history: {}, lastFinished: null });
}
