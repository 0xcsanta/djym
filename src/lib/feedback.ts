/**
 * Avis sur djym, demandé à la fin d'une séance : après 3, 10, 50 puis 100 séances faites dans l'app,
 * tant que la personne n'a pas répondu. Une seule réponse par compte (table feedback).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { supabase } from '@/lib/supabase';

export const FEEDBACK_STEPS = [3, 10, 50, 100] as const;
export const FEEDBACK_LENGTH = 1000;
export const RATINGS = [1, 2, 3, 4, 5] as const;

type FeedbackState = {
  /** compte -> dernière étape où on a demandé ; ANSWERED : elle a répondu */
  asked: Record<string, number>;
  setAsked: (userId: string, step: number) => void;
};
const ANSWERED = 1000;

export const useFeedback = create<FeedbackState>()(
  persist(
    (set) => ({
      asked: {},
      setAsked: (userId, step) => set((s) => ({ asked: { ...s.asked, [userId]: step } })),
    }),
    { name: 'djym-feedback', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export type FeedbackDue = { step: number; workouts: number };

/** Faut-il demander un avis maintenant ? null si non, ou sans réseau : on redemandera à la prochaine séance. */
export async function feedbackDue(userId: string): Promise<FeedbackDue | null> {
  const asked = useFeedback.getState().asked[userId] ?? 0;
  if (asked >= FEEDBACK_STEPS[FEEDBACK_STEPS.length - 1]) return null;
  // les séances importées de Hevy ou Strong ne comptent pas : elles ne disent rien de djym
  const { count, error } = await supabase.from('workouts').select('id', { count: 'exact', head: true }).is('source', null);
  if (error || count === null) return null;
  const step = FEEDBACK_STEPS.filter((s) => s <= count).pop() ?? 0;
  if (step <= asked) return null;
  // déjà répondu depuis un autre appareil ?
  const sent = await supabase.from('feedback').select('user_id').maybeSingle();
  if (sent.error) return null;
  if (sent.data) {
    useFeedback.getState().setAsked(userId, ANSWERED);
    return null;
  }
  return { step, workouts: count };
}

export async function sendFeedback(userId: string, input: { rating: number | null; message: string; workouts: number }): Promise<boolean> {
  const { error } = await supabase
    .from('feedback')
    .insert({ rating: input.rating, message: input.message.trim().slice(0, FEEDBACK_LENGTH) || null, workouts: input.workouts });
  // 23505 : une réponse existe déjà
  if (error && error.code !== '23505') return false;
  useFeedback.getState().setAsked(userId, ANSWERED);
  return true;
}
