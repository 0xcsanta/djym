/**
 * Catalogue de programmes prêts à l'emploi (Push Pull Legs, Haut / Bas, Full body…).
 * Chaque programme ajoute plusieurs routines d'un coup. Les exercices sont désignés par leur slug
 * dans la bibliothèque, les charges restent vides : chacun met les siennes à la première séance.
 */
import { randomUUID } from 'expo-crypto';

import type { LibraryExercise } from '@/lib/exercises';
import { plannedMinutes } from '@/lib/rest';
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
  /** exercices qui se suivent avec le même numéro : enchaînés sans repos */
  superset?: number;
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
  summary: L;
  howTo: L;
  routines: ProgramRoutine[];
};

const x = (slug: string, sets: number, reps: [number, number?], rest: number): Item => ({ slug, sets, reps, rest });
/** Relie des exercices en superset ou en circuit. */
const chain = (group: number, ...items: Item[]): Item[] => items.map((i) => ({ ...i, superset: group }));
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
  {
    id: 'home_plus',
    name: { fr: 'Maison : haltères + élastiques', en: 'Home: dumbbells + bands' },
    short: 'Maison+',
    days: 3,
    level: 'intermediate',
    goal: 'home',
    summary: {
      fr: 'Haut, bas, puis une séance courte pour les muscles souvent oubliés. Les élastiques remplacent les poulies.',
      en: 'Upper, lower, then a short day for the muscles people forget. Bands replace the cables.',
    },
    howTo: {
      fr: 'Garde au moins un jour de repos entre deux séances, par exemple lundi, mercredi et vendredi. Avec un élastique, laisse 0 kg et prends-en un plus dur quand tu atteins le haut de la fourchette.',
      en: 'Leave at least one rest day between sessions, for example Monday, Wednesday and Friday. With a band, leave 0 kg and move to a stronger one when you reach the top of the range.',
    },
    routines: [
      {
        name: { fr: 'Haut', en: 'Upper' },
        items: [
          x('dumbbell_floor_press', 4, [8, 12], 90),
          x('one-arm_dumbbell_row', 4, [8, 12], 90),
          x('dumbbell_shoulder_press', 3, [8, 12], 90),
          x('band_pull_apart', 3, [15, 20], 45),
          ...chain(1, x('dumbbell_bicep_curl', 3, [10, 12], 60), x('speed_band_overhead_triceps', 3, [12, 15], 60)),
        ],
      },
      {
        name: { fr: 'Bas', en: 'Lower' },
        items: [
          x('goblet_squat', 4, [10, 15], 90),
          x('stiff-legged_dumbbell_deadlift', 4, [10, 12], 90),
          x('split_squat_with_dumbbells', 3, [10, 12], 90),
          x('hip_lift_with_band', 3, [15, 20], 60),
          x('standing_dumbbell_calf_raise', 4, [15, 20], 45),
          x('reverse_crunch', 3, [12, 15], 45),
        ],
      },
      {
        name: { fr: 'Points oubliés', en: 'Forgotten muscles' },
        items: [
          x('seated_bent-over_rear_delt_raise', 4, [12, 15], 60),
          x('side_lateral_raise', 3, [12, 15], 60),
          x('band_good_morning_pull_through', 3, [15, 20], 60),
          x('external_rotation_with_band', 2, [15, 20], 45),
          ...chain(1, x('hammer_curls', 3, [10, 12], 60), x('tricep_dumbbell_kickback', 3, [12, 15], 60)),
          hold('side_bridge', 2, 30, 45),
        ],
      },
    ],
  },
  {
    id: 'home_bands',
    name: { fr: 'Maison : élastiques seulement', en: 'Home: bands only' },
    short: 'Élastiques',
    days: 2,
    level: 'beginner',
    goal: 'home',
    summary: {
      fr: 'Tout le corps avec un ou deux élastiques. Idéal en appartement ou en voyage.',
      en: 'Whole body with one or two bands. Ideal in a flat or when travelling.',
    },
    howTo: {
      fr: 'Alterne A et B, deux fois par semaine pour commencer, puis trois. Laisse 0 kg, cherche des répétitions lentes, et change d’élastique quand c’est trop facile. Vérifie son état et son point d’accroche avant chaque séance.',
      en: 'Alternate A and B, twice a week to start, then three times. Leave 0 kg, aim for slow reps, and change bands when it gets too easy. Check the band and its anchor before each session.',
    },
    routines: [
      {
        name: { fr: 'Élastiques A', en: 'Bands A' },
        items: [
          x('squats_-_with_bands', 3, [15, 20], 75),
          x('pushups', 3, [8, 15], 75),
          x('back_flyes_-_with_bands', 3, [12, 15], 60),
          x('shoulder_press_-_with_bands', 3, [12, 15], 60),
          x('band_good_morning', 3, [12, 15], 60),
          x('crunches', 3, [15, 20], 45),
        ],
      },
      {
        name: { fr: 'Élastiques B', en: 'Bands B' },
        items: [
          x('hip_lift_with_band', 3, [15, 20], 60),
          x('cross_over_-_with_bands', 3, [12, 15], 60),
          x('band_pull_apart', 3, [15, 20], 45),
          x('lateral_raise_-_with_bands', 3, [12, 15], 60),
          x('speed_band_overhead_triceps', 3, [12, 15], 60),
          x('monster_walk', 2, [15, 20], 45),
          x('calf_raises_-_with_bands', 3, [20, 25], 45),
        ],
      },
    ],
  },
  {
    id: 'home_split',
    name: { fr: 'Maison : haut / bas', en: 'Home: upper / lower' },
    short: 'Maison 4j',
    days: 4,
    level: 'intermediate',
    goal: 'home',
    summary: {
      fr: 'Quatre séances aux haltères, chaque muscle deux fois par semaine. Après quelques mois de pratique.',
      en: 'Four dumbbell sessions, every muscle twice a week. For after a few months of training.',
    },
    howTo: {
      fr: 'Semaine type : Haut A, Bas A, repos, Haut B, Bas B, puis deux jours de repos. Quand tes haltères deviennent trop légers, ralentis la descente avant d’en acheter d’autres.',
      en: 'Typical week: Upper A, Lower A, rest, Upper B, Lower B, then two rest days. When your dumbbells get too light, slow down the lowering before buying more.',
    },
    routines: [
      {
        name: { fr: 'Haut A', en: 'Upper A' },
        items: [
          x('dumbbell_floor_press', 4, [8, 10], 90),
          x('bent_over_two-dumbbell_row', 4, [8, 10], 90),
          x('side_lateral_raise', 3, [12, 15], 60),
          x('dumbbell_bicep_curl', 3, [10, 12], 60),
          x('standing_dumbbell_triceps_extension', 3, [10, 12], 60),
        ],
      },
      {
        name: { fr: 'Bas A', en: 'Lower A' },
        items: [
          x('dumbbell_squat', 4, [10, 12], 90),
          x('stiff-legged_dumbbell_deadlift', 4, [10, 12], 90),
          x('single_leg_glute_bridge', 3, [12, 15], 60),
          x('standing_dumbbell_calf_raise', 4, [15, 20], 45),
          hold('plank', 3, 40, 45),
        ],
      },
      {
        name: { fr: 'Haut B', en: 'Upper B' },
        items: [
          x('dumbbell_shoulder_press', 4, [8, 10], 90),
          x('one-arm_dumbbell_row', 4, [10, 12], 90),
          x('push-ups_-_close_triceps_position', 3, [8, 15], 75),
          x('seated_bent-over_rear_delt_raise', 3, [12, 15], 60),
          x('hammer_curls', 3, [10, 12], 60),
        ],
      },
      {
        name: { fr: 'Bas B', en: 'Lower B' },
        items: [
          x('dumbbell_rear_lunge', 4, [10, 12], 90),
          x('plie_dumbbell_squat', 3, [12, 15], 90),
          x('hyperextensions_with_no_hyperextension_bench', 3, [12, 15], 60),
          x('dumbbell_seated_one-leg_calf_raise', 3, [15, 20], 45),
          x('reverse_crunch', 3, [12, 15], 45),
        ],
      },
    ],
  },
  {
    id: 'home_express',
    name: { fr: 'Express 20 minutes', en: '20-minute express' },
    short: 'Express',
    days: 3,
    level: 'beginner',
    goal: 'home',
    summary: {
      fr: 'Un circuit complet avec une paire d’haltères : les exercices s’enchaînent, tu souffles à la fin du tour.',
      en: 'A full-body circuit with a pair of dumbbells: exercises run back to back, you rest at the end of the round.',
    },
    howTo: {
      fr: 'Fais une série de chaque exercice à la suite, repose-toi, puis recommence : trois tours en tout. Alterne A et B avec un jour de repos entre les deux.',
      en: 'Do one set of each exercise in a row, rest, then repeat: three rounds in all. Alternate A and B with a rest day in between.',
    },
    routines: [
      {
        name: { fr: 'Circuit A', en: 'Circuit A' },
        items: chain(
          1,
          x('goblet_squat', 3, [12, 15], 90),
          x('pushups', 3, [8, 12], 90),
          x('bent_over_two-dumbbell_row', 3, [12, 15], 90),
          x('butt_lift_bridge', 3, [15, 20], 90),
          x('crunches', 3, [15, 20], 90),
        ),
      },
      {
        name: { fr: 'Circuit B', en: 'Circuit B' },
        items: chain(
          1,
          x('dumbbell_rear_lunge', 3, [10, 12], 90),
          x('dumbbell_shoulder_press', 3, [10, 12], 90),
          x('stiff-legged_dumbbell_deadlift', 3, [12, 15], 90),
          x('one-arm_dumbbell_row', 3, [10, 12], 90),
          x('dead_bug', 3, [10, 12], 90),
        ),
      },
    ],
  },
];

export function programById(id: string | undefined): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}

export const pick = (l: L, lang: string) => (lang.startsWith('fr') ? l.fr : l.en);

/** Durée moyenne d'une séance du programme, en minutes. */
export function programMinutes(p: Program): number {
  const all = p.routines.map((r) => plannedMinutes(r.items.map((it) => ({ restSeconds: it.rest, sets: Array.from({ length: it.sets }, () => ({})) }))));
  return Math.round(all.reduce((a, n) => a + n, 0) / all.length / 5) * 5;
}

/** « 8–10 » ou « 5 ». */
export function repRange(item: Item): string | null {
  if (!item.reps) return null;
  const [min, max] = item.reps;
  return max && max !== min ? `${min}–${max}` : String(min);
}

/** Nom complet, quand la personne a déjà une routine « Push » : « Push (PPL) ». */
const fullName = (p: Program, name: string) => `${name} (${p.short})`;

/** Les routines du programme sont-elles déjà dans la liste ? (« PPL · Push » : anciens noms) */
export function hasProgram(p: Program, routines: { name: string }[], lang: string): boolean {
  const names = new Set(routines.map((r) => r.name));
  return p.routines.every((r) => {
    const name = pick(r.name, lang);
    return [name, fullName(p, name), `${p.short} · ${name}`].some((n) => names.has(n));
  });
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
  /** noms déjà pris */
  taken: string[] = [],
): Routine[] {
  const bySlug = new Map(library.filter((e) => e.slug).map((e) => [e.slug as string, e]));
  return program.routines
    .map((r): Routine => ({
      id: randomUUID(),
      name: (taken.includes(pick(r.name, lang)) ? fullName(program, pick(r.name, lang)) : pick(r.name, lang)).slice(0, 80),
      notes: '',
      exercises: r.items.flatMap((item) => {
        const ex = bySlug.get(item.slug);
        if (!ex) return [];
        const range = repRange(item);
        const set: RoutineSet = {
          type: 'normal',
          // élastique : pas de kilos à noter, 0 permet de valider la série directement
          weight: ex.equipment === 'band' ? 0 : null,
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
            superset: item.superset ?? null,
          },
        ];
      }),
    }))
    .filter((r) => r.exercises.length > 0);
}
