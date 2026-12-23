/**
 * Profil de morphologie : proportions mesurées sur la photo, corrections et petits tests.
 *
 * Donnée de santé au sens du RGPD : gardée uniquement sur l'appareil, jamais envoyée, après un accord
 * explicite donné sur l'écran. Effacée à la demande, à la déconnexion, au retrait de l'accord santé
 * et à la suppression du compte. La photo n'est jamais enregistrée, seulement la position des articulations.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useUserAccount } from '@/lib/account';
import { readTrait, type Figure, type PoseMeasure, type Ratios, type Reading } from '@/lib/morpho-measure';
import { PHOTO_TRAITS, TEST_TRAITS, type Level, type MorphoProfile, type PhotoTrait, type Trait } from '@/lib/morpho-rules';

type State = {
  userId: string | null;
  /** accord explicite pour cette analyse */
  consentAt: string | null;
  ratios: Ratios | null;
  /** points posés sur la photo ; absents des analyses faites avant leur affichage */
  figure: Figure | null;
  /** réponses et corrections de la personne ; elles passent avant la photo */
  answers: MorphoProfile;
  accept: (userId: string) => void;
  setMeasure: (measure: PoseMeasure) => void;
  setAnswer: (trait: Trait, level: Level | null) => void;
  clear: () => void;
};

const EMPTY = { userId: null, consentAt: null, ratios: null, figure: null, answers: {} };

export const useMorphology = create<State>()(
  persist(
    (set) => ({
      ...EMPTY,
      accept: (userId) =>
        set((s) => (s.userId === userId && s.consentAt ? s : { ...EMPTY, userId, consentAt: new Date().toISOString() })),
      // une nouvelle photo remplace les corrections faites sur l'ancienne, pas les petits tests
      setMeasure: ({ ratios, figure }) =>
        set((s) => ({
          ratios,
          figure,
          answers: Object.fromEntries(TEST_TRAITS.filter((k) => s.answers[k]).map((k) => [k, s.answers[k]])),
        })),
      setAnswer: (trait, level) =>
        set((s) => {
          const answers = { ...s.answers };
          if (level) answers[trait] = level;
          else delete answers[trait];
          return { answers };
        }),
      clear: () => set({ ...EMPTY }),
    }),
    {
      name: 'djym-morphology',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, consentAt, ratios, figure, answers }) => ({ userId, consentAt, ratios, figure, answers }),
    },
  ),
);

export type Morphology = {
  consented: boolean;
  profile: MorphoProfile;
  /** lecture de la photo, pour les jauges ; absent si pas de photo ou si la personne a corrigé */
  readings: Partial<Record<Trait, Reading>>;
  hasPhoto: boolean;
  /** ce que la photo a donné, même là où la personne a corrigé */
  photo: Record<PhotoTrait, Reading> | null;
  figure: Figure | null;
};

const NOTHING: Morphology = { consented: false, profile: {}, readings: {}, hasPhoto: false, photo: null, figure: null };

/** Profil du compte connecté uniquement. */
export function useUserMorphology(userId: string | undefined): Morphology {
  const mine = useMorphology((s) => !!userId && s.userId === userId && !!s.consentAt);
  const ratios = useMorphology((s) => s.ratios);
  const figure = useMorphology((s) => s.figure);
  const answers = useMorphology((s) => s.answers);
  const sex = useUserAccount(userId)?.sex;
  return useMemo(() => {
    if (!mine) return NOTHING;
    const profile: MorphoProfile = {};
    const readings: Morphology['readings'] = {};
    const photo = ratios ? ({} as Record<PhotoTrait, Reading>) : null;
    if (ratios && photo)
      for (const trait of PHOTO_TRAITS) {
        const reading = readTrait(trait, ratios[trait], sex);
        photo[trait] = reading;
        profile[trait] = reading.level;
        if (!answers[trait]) readings[trait] = reading;
      }
    return { consented: true, profile: { ...profile, ...answers }, readings, hasPhoto: !!ratios, photo, figure };
  }, [mine, ratios, figure, answers, sex]);
}
