/**
 * Catalogue de programmes prêts à l'emploi (Push Pull Legs, Haut / Bas, Full body…).
 * Chaque programme ajoute plusieurs routines d'un coup. Les exercices sont désignés par leur slug
 * dans la bibliothèque, les charges restent vides : chacun met les siennes à la première séance.
 */
import { randomUUID } from 'expo-crypto';

import type { LibraryExercise } from '@/lib/exercises';
import type { Routine, RoutineSet } from '@/lib/routines';

type L = { fr: string; en: string };

/** Un exercice du programme : séries × répétitions (ou secondes pour le gainage). */
type Item = {
  slug: string;
  sets: number;
  /** répétitions minimum et maximum (« 8–10 ») ; une seule valeur si fixe */
  reps?: [number, number?];
  seconds?: number;
  rest: number;
};

export type ProgramRoutine = { name: L; items: Item[] };

export type Program = {
  id: string;
  name: L;
  /** préfixe ajouté au nom des routines (« PPL · Push ») */
  short: string;
  days: number;
  level: 'beginner' | 'intermediate';
  goal: 'muscle' | 'strength' | 'home' | 'glutes';
  /** durée moyenne d'une séance, en minutes */
  minutes: number;
  summary: L;
  howTo: L;
  routines: ProgramRoutine[];
};

const x = (slug: string, sets: number, reps: [number, number?], rest: number): Item => ({ slug, sets, reps, rest });
const hold = (slug: string, sets: number, seconds: number, rest: number): Item => ({ slug, sets, seconds, rest });

// --- séances réutilisées par plusieurs programmes --------------------------------------------

const PUSH: ProgramRoutine = {
  name: { fr: 'Push', en: 'Push' },
  items: [
    x('barbell_bench_press_-_medium_grip', 4, [6, 8], 150),
    x('incline_dumbbell_press', 3, [8, 10], 120),
    x('seated_dumbbell_press', 3, [8, 10], 120),
    x('side_lateral_raise', 3, [12, 15], 60),
    x('triceps_pushdown_-_rope_attachment', 3, [10, 12], 60),
    x('cable_rope_overhead_triceps_extension', 3, [10, 12], 60),
  ],
};

const PULL: ProgramRoutine = {
  name: { fr: 'Pull', en: 'Pull' },
  items: [
    x('wide-grip_lat_pulldown', 4, [8, 10], 120),
    x('bent_over_barbell_row', 3, [6, 8], 150),
    x('seated_cable_rows', 3, [10, 12], 90),
    x('face_pull', 3, [12, 15], 60),
    x('ez-bar_curl', 3, [8, 10], 60),
    x('hammer_curls', 3, [10, 12], 60),
  ],
};

const LEGS: ProgramRoutine = {
  name: { fr: 'Jambes', en: 'Legs' },
  items: [
    x('barbell_squat', 4, [6, 8], 180),
    x('romanian_deadlift', 3, [8, 10], 150),
    x('leg_press', 3, [10, 12], 120),
    x('lying_leg_curls', 3, [10, 12], 60),
    x('leg_extensions', 3, [12, 15], 60),
    x('standing_calf_raises', 4, [10, 15], 60),
  ],
};

const UPPER_A: ProgramRoutine = {
  name: { fr: 'Haut du corps A (force)', en: 'Upper A (strength)' },
  items: [
    x('barbell_bench_press_-_medium_grip', 4, [5, 6], 180),
    x('bent_over_barbell_row', 4, [6, 8], 150),
    x('standing_military_press', 3, [6, 8], 150),
    x('wide-grip_lat_pulldown', 3, [8, 10], 90),
    x('dumbbell_bicep_curl', 3, [10, 12], 60),
    x('triceps_pushdown', 3, [10, 12], 60),
  ],
};

const LOWER_A: ProgramRoutine = {
  name: { fr: 'Bas du corps A (force)', en: 'Lower A (strength)' },
  items: [
    x('barbell_squat', 4, [5, 6], 180),
    x('romanian_deadlift', 3, [8], 150),
    x('leg_press', 3, [10], 120),
    x('seated_leg_curl', 3, [10, 12], 60),
    x('standing_calf_raises', 4, [10, 12], 60),
    hold('plank', 3, 45, 60),
  ],
};

const UPPER_B: ProgramRoutine = {
  name: { fr: 'Haut du corps B (volume)', en: 'Upper B (volume)' },
  items: [
    x('incline_dumbbell_press', 4, [8, 10], 120),
    x('one-arm_dumbbell_row', 4, [8, 10], 90),
    x('seated_dumbbell_press', 3, [10], 90),
    x('close-grip_front_lat_pulldown', 3, [10, 12], 90),
    x('side_lateral_raise', 3, [12, 15], 60),
    x('hammer_curls', 3, [10, 12], 60),
    x('cable_rope_overhead_triceps_extension', 3, [10, 12], 60),
  ],
};

const LOWER_B: ProgramRoutine = {
  name: { fr: 'Bas du corps B (volume)', en: 'Lower B (volume)' },
  items: [
    x('barbell_deadlift', 3, [5], 180),
    x('split_squat_with_dumbbells', 3, [8, 10], 90),
    x('barbell_hip_thrust', 3, [8, 10], 120),
    x('leg_extensions', 3, [12, 15], 60),
    x('seated_calf_raise', 4, [12, 15], 60),
    x('hanging_leg_raise', 3, [10, 15], 60),
  ],
};

// --- catalogue ------------------------------------------------------------------------------

export const PROGRAMS: Program[] = [
  {
    id: 'ppl',
    name: { fr: 'Push Pull Legs', en: 'Push Pull Legs' },
    short: 'PPL',
    days: 3,
    level: 'intermediate',
    goal: 'muscle',
    minutes: 65,
    summary: {
      fr: 'Le grand classique pour prendre du muscle : poussée, tirage, puis jambes.',
      en: 'The classic muscle-building split: push, pull, then legs.',
    },
    howTo: {
      fr: 'Enchaîne Push, Pull et Jambes avec un jour de repos après, ou deux fois de suite (6 jours) si tu récupères bien. Choisis une charge qui laisse 1 à 2 répétitions en réserve et ajoute du poids quand tu atteins le haut de la fourchette sur toutes les séries.',
      en: 'Rotate Push, Pull and Legs with a rest day after, or run it twice in a row (6 days) if you recover well. Pick a weight that leaves 1–2 reps in reserve, and add weight once you hit the top of the rep range on every set.',
    },
    routines: [PUSH, PULL, LEGS],
  },
  {
    id: 'upper_lower',
    name: { fr: 'Haut / Bas', en: 'Upper / Lower' },
    short: 'H/B',
    days: 4,
    level: 'intermediate',
    goal: 'strength',
    minutes: 60,
    summary: {
      fr: 'Chaque muscle deux fois par semaine : une séance lourde et une séance volume.',
      en: 'Every muscle twice a week: one heavy session and one volume session.',
    },
    howTo: {
      fr: 'Semaine type : Haut A, Bas A, repos, Haut B, Bas B, puis deux jours de repos. Les séances A sont plus lourdes (peu de répétitions), les B plus volumineuses.',
      en: 'Typical week: Upper A, Lower A, rest, Upper B, Lower B, then two rest days. A days are heavier (low reps), B days carry more volume.',
    },
    routines: [UPPER_A, LOWER_A, UPPER_B, LOWER_B],
  },
  {
    id: 'full_body',
    name: { fr: 'Full body débutant', en: 'Beginner full body' },
    short: 'FB',
    days: 3,
    level: 'beginner',
    goal: 'muscle',
    minutes: 50,
    summary: {
      fr: 'Tout le corps à chaque séance, trois fois par semaine. Idéal pour démarrer.',
      en: 'Whole body every session, three times a week. Ideal to get started.',
    },
    howTo: {
      fr: 'Fais A, B puis C sur trois jours non consécutifs (lundi, mercredi, vendredi par exemple). Commence léger pour apprendre les mouvements, puis ajoute un peu de charge chaque semaine.',
      en: 'Do A, B then C on three non-consecutive days (e.g. Monday, Wednesday, Friday). Start light to learn the movements, then add a little weight every week.',
    },
    routines: [
      {
        name: { fr: 'Full body A', en: 'Full body A' },
        items: [
          x('barbell_squat', 3, [8], 150),
          x('dumbbell_bench_press', 3, [8, 10], 120),
          x('seated_cable_rows', 3, [10], 90),
          x('dumbbell_shoulder_press', 3, [10], 90),
          x('lying_leg_curls', 3, [10, 12], 60),
          hold('plank', 3, 30, 60),
        ],
      },
      {
        name: { fr: 'Full body B', en: 'Full body B' },
        items: [
          x('romanian_deadlift', 3, [8, 10], 150),
          x('incline_dumbbell_press', 3, [10], 90),
          x('wide-grip_lat_pulldown', 3, [10], 90),
          x('leg_press', 3, [10, 12], 120),
          x('side_lateral_raise', 3, [12, 15], 60),
          x('cable_crunch', 3, [12, 15], 60),
        ],
      },
      {
        name: { fr: 'Full body C', en: 'Full body C' },
        items: [
          x('barbell_deadlift', 3, [5], 180),
          x('machine_bench_press', 3, [10], 90),
          x('one-arm_dumbbell_row', 3, [10], 90),
          x('dumbbell_lunges', 3, [10], 90),
          x('face_pull', 3, [15], 60),
          x('dumbbell_bicep_curl', 2, [12], 60),
          x('triceps_pushdown', 2, [12], 60),
        ],
      },
    ],
  },
  {
    id: 'strength_5x5',
    name: { fr: 'Force 5×5', en: 'Strength 5×5' },
    short: '5×5',
    days: 3,
    level: 'beginner',
    goal: 'strength',
    minutes: 45,
    summary: {
      fr: 'Trois mouvements de base par séance, 5 séries de 5. Simple et redoutable pour gagner en force.',
      en: 'Three big lifts per session, 5 sets of 5. Simple and very effective for strength.',
    },
    howTo: {
      fr: 'Alterne A et B, trois fois par semaine (A, B, A puis B, A, B la semaine suivante). Quand tu réussis toutes les répétitions, ajoute 2,5 kg à la séance suivante (5 kg au soulevé de terre).',
      en: 'Alternate A and B three times a week (A, B, A, then B, A, B the next week). When you complete every rep, add 2.5 kg next session (5 kg on the deadlift).',
    },
    routines: [
      {
        name: { fr: 'Séance A', en: 'Workout A' },
        items: [
          x('barbell_squat', 5, [5], 180),
          x('barbell_bench_press_-_medium_grip', 5, [5], 180),
          x('bent_over_barbell_row', 5, [5], 180),
        ],
      },
      {
        name: { fr: 'Séance B', en: 'Workout B' },
        items: [
          x('barbell_squat', 5, [5], 180),
          x('standing_military_press', 5, [5], 180),
          x('barbell_deadlift', 1, [5], 180),
        ],
      },
    ],
  },
  {
    id: 'pplul',
    name: { fr: 'Hybride 5 jours', en: '5-day hybrid' },
    short: 'PPLHB',
    days: 5,
    level: 'intermediate',
    goal: 'muscle',
    minutes: 65,
    summary: {
      fr: 'Push Pull Legs puis Haut / Bas : chaque muscle deux fois par semaine en 5 séances.',
      en: 'Push Pull Legs then Upper / Lower: every muscle twice a week in 5 sessions.',
    },
    howTo: {
      fr: 'Semaine type : Push, Pull, Jambes, repos, Haut, Bas, repos. Très populaire pour la prise de muscle quand on a 5 jours.',
      en: 'Typical week: Push, Pull, Legs, rest, Upper, Lower, rest. A popular choice for building muscle when you have 5 days.',
    },
    routines: [
      PUSH,
      PULL,
      LEGS,
      { ...UPPER_B, name: { fr: 'Haut du corps', en: 'Upper' } },
      { ...LOWER_B, name: { fr: 'Bas du corps', en: 'Lower' } },
    ],
  },
  {
    id: 'glutes',
    name: { fr: 'Fessiers & jambes', en: 'Glutes & legs' },
    short: 'Fessiers',
    days: 3,
    level: 'beginner',
    goal: 'glutes',
    minutes: 55,
    summary: {
      fr: 'Deux séances bas du corps centrées sur les fessiers, une séance haut du corps.',
      en: 'Two glute-focused lower body days and one upper body day.',
    },
    howTo: {
      fr: 'Fais Fessiers A, Haut du corps, puis Fessiers B, avec un jour de repos entre chaque. Sur la presse, place les pieds haut sur le plateau pour solliciter davantage les fessiers.',
      en: 'Do Glutes A, Upper, then Glutes B, with a rest day between each. On the leg press, place your feet high on the platform to work the glutes more.',
    },
    routines: [
      {
        name: { fr: 'Fessiers A', en: 'Glutes A' },
        items: [
          x('barbell_hip_thrust', 4, [8, 10], 120),
          x('barbell_squat', 3, [8], 150),
          x('romanian_deadlift', 3, [10], 120),
          x('split_squat_with_dumbbells', 3, [10], 90),
          x('seated_leg_curl', 3, [12], 60),
        ],
      },
      {
        name: { fr: 'Haut du corps', en: 'Upper body' },
        items: [
          x('wide-grip_lat_pulldown', 3, [10], 90),
          x('dumbbell_shoulder_press', 3, [10], 90),
          x('seated_cable_rows', 3, [10, 12], 90),
          x('incline_dumbbell_press', 3, [10], 90),
          x('side_lateral_raise', 3, [15], 60),
          x('triceps_pushdown', 3, [12], 60),
        ],
      },
      {
        name: { fr: 'Fessiers B', en: 'Glutes B' },
        items: [
          x('leg_press', 4, [10, 12], 120),
          x('dumbbell_step_ups', 3, [10], 90),
          x('barbell_glute_bridge', 3, [12], 90),
          x('lying_leg_curls', 3, [12], 60),
          x('standing_calf_raises', 3, [12], 60),
        ],
      },
    ],
  },
  {
    id: 'home',
    name: { fr: 'Maison : haltères', en: 'Home: dumbbells' },
    short: 'Maison',
    days: 2,
    level: 'beginner',
    goal: 'home',
    minutes: 40,
    summary: {
      fr: 'Deux haltères et le poids du corps suffisent. Pas besoin de banc.',
      en: 'A pair of dumbbells and your bodyweight are enough. No bench needed.',
    },
    howTo: {
      fr: 'Alterne A et B, deux ou trois fois par semaine. Quand une série devient facile, ajoute des répétitions avant d’ajouter du poids.',
      en: 'Alternate A and B two or three times a week. When a set gets easy, add reps before adding weight.',
    },
    routines: [
      {
        name: { fr: 'Maison A', en: 'Home A' },
        items: [
          x('goblet_squat', 3, [12], 90),
          x('dumbbell_floor_press', 3, [10, 12], 90),
          x('one-arm_dumbbell_row', 3, [10, 12], 90),
          x('dumbbell_shoulder_press', 3, [10, 12], 90),
          x('single_leg_glute_bridge', 3, [12], 60),
          hold('plank', 3, 30, 60),
        ],
      },
      {
        name: { fr: 'Maison B', en: 'Home B' },
        items: [
          x('dumbbell_rear_lunge', 3, [10], 90),
          x('pushups', 3, [8, 15], 90),
          x('stiff-legged_dumbbell_deadlift', 3, [10, 12], 90),
          x('side_lateral_raise', 3, [12, 15], 60),
          x('hammer_curls', 3, [12], 60),
          x('dead_bug', 3, [10], 60),
        ],
      },
    ],
  },
];

export function programById(id: string | undefined): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}

export const pick = (l: L, lang: string) => (lang.startsWith('fr') ? l.fr : l.en);

/** « 8–10 » ou « 5 ». */
export function repRange(item: Item): string | null {
  if (!item.reps) return null;
  const [min, max] = item.reps;
  return max && max !== min ? `${min}–${max}` : String(min);
}

/**
 * Transforme les séances d'un programme en routines prêtes à enregistrer.
 * Un exercice absent de la bibliothèque est ignoré (la routine reste utilisable).
 */
export function programToRoutines(
  program: Program,
  library: LibraryExercise[],
  lang: string,
  rangeNote: (range: string) => string,
): Routine[] {
  const bySlug = new Map(library.filter((e) => e.slug).map((e) => [e.slug as string, e]));
  return program.routines
    .map((r): Routine => ({
      id: randomUUID(),
      name: `${program.short} · ${pick(r.name, lang)}`.slice(0, 80),
      notes: '',
      exercises: r.items.flatMap((item) => {
        const ex = bySlug.get(item.slug);
        if (!ex) return [];
        const range = repRange(item);
        const set: RoutineSet = {
          type: 'normal',
          weight: null,
          reps: ex.tracking === 'weight_reps' || ex.tracking === 'reps' ? (item.reps?.[0] ?? null) : null,
          seconds: ex.tracking === 'duration' ? (item.seconds ?? null) : null,
        };
        return [
          {
            id: randomUUID(),
            exerciseId: ex.id,
            restSeconds: item.rest,
            notes: range && range.includes('–') ? rangeNote(range) : '',
            sets: Array.from({ length: item.sets }, () => ({ ...set })),
          },
        ];
      }),
    }))
    .filter((r) => r.exercises.length > 0);
}
