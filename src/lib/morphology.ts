/**
 * Profil de morphologie : proportions et largeurs mesurées sur la photo, corrections, petits tests et mesures au mètre.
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
import { movePoints, readTrait, type Figure, type PoseMeasure, type Ratios, type Reading } from '@/lib/morpho-measure';
import { PHOTO_TRAITS, TEST_TRAITS, type Level, type MorphoProfile, type PhotoTrait, type Trait } from '@/lib/morpho-rules';
import type { Depths, Girth, Widths } from '@/lib/silhouette';

/** Mesures prises au mètre ruban, en cm, pour les comparer à celles de la photo. */
export type Tape = Partial<Record<PhotoTrait | Girth, number>>;

type State = {
  userId: string | null;
  /** accord explicite pour cette analyse */
  consentAt: string | null;
  ratios: Ratios | null;
  /** points posés sur la photo ; absents des analyses faites avant leur affichage */
  figure: Figure | null;
  /** échelle et largeurs vues de face, épaisseurs vues de profil ; en part de la taille */
  tall: number | null;
  widths: Widths | null;
  depths: Depths | null;
  tape: Tape;
  /** réponses et corrections de la personne ; elles passent avant la photo */
  answers: MorphoProfile;
  accept: (userId: string) => void;
  /** `depths` : null sans photo de profil */
  setMeasure: (measure: PoseMeasure, depths: Depths | null) => void;
  setDepths: (depths: Depths) => void;
  /** points déplacés à la main sur la photo */
  setFigure: (figure: Figure) => void;
  setTape: (tape: Tape) => void;
  setAnswer: (trait: Trait, level: Level | null) => void;
  clear: () => void;
};

const EMPTY = { userId: null, consentAt: null, ratios: null, figure: null, tall: null, widths: null, depths: null, tape: {}, answers: {} };

export const useMorphology = create<State>()(
  persist(
    (set) => ({
      ...EMPTY,
      accept: (userId) =>
        set((s) => (s.userId === userId && s.consentAt ? s : { ...EMPTY, userId, consentAt: new Date().toISOString() })),
      // une nouvelle photo remplace les corrections faites sur l'ancienne, pas les petits tests
      setMeasure: ({ ratios, figure, tall, widths }, depths) =>
        set((s) => ({
          ratios,
          figure,
          tall,
          widths,
          depths,
          answers: Object.fromEntries(TEST_TRAITS.filter((k) => s.answers[k]).map((k) => [k, s.answers[k]])),
        })),
      setDepths: (depths) => set({ depths }),
      setFigure: (figure) => set((s) => (s.ratios && s.figure ? { figure, ratios: movePoints(s.ratios, s.figure, figure) } : s)),
      setTape: (tape) => set({ tape }),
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
      partialize: ({ userId, consentAt, ratios, figure, tall, widths, depths, tape, answers }) => ({
        userId, consentAt, ratios, figure, tall, widths, depths, tape, answers,
      }),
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
} & Pick<State, 'tall' | 'widths' | 'depths' | 'tape'>;

const NOTHING: Morphology = {
  consented: false, profile: {}, readings: {}, hasPhoto: false, photo: null, figure: null, tall: null, widths: null, depths: null, tape: {},
};

/** Profil du compte connecté uniquement. */
export function useUserMorphology(userId: string | undefined): Morphology {
  const mine = useMorphology((s) => !!userId && s.userId === userId && !!s.consentAt);
  const ratios = useMorphology((s) => s.ratios);
  const figure = useMorphology((s) => s.figure);
  const answers = useMorphology((s) => s.answers);
  const tall = useMorphology((s) => s.tall);
  const widths = useMorphology((s) => s.widths);
  const depths = useMorphology((s) => s.depths);
  const tape = useMorphology((s) => s.tape);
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
    return { consented: true, profile: { ...profile, ...answers }, readings, hasPhoto: !!ratios, photo, figure, tall, widths, depths, tape };
  }, [mine, ratios, figure, answers, sex, tall, widths, depths, tape]);
}
