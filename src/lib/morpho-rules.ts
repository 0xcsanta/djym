/**
 * Règles « morphologie → exercices ».
 *
 * Écrites pour djym à partir des principes de mécanique (leviers, amplitude), de la littérature
 * scientifique quand elle existe et des ouvrages d'anatomie pour la musculation. Les textes sont dans
 * src/i18n/locales/morpho-fr.ts et morpho-en.ts, une entrée par `id`.
 *
 * Principe : la morphologie change le ressenti et les réglages, jamais le droit de faire un exercice.
 * Aucune règle n'interdit quoi que ce soit.
 */
import type { Equipment } from '@/lib/account';
import type { LibraryExercise } from '@/lib/exercises';

/** Repères mesurables sur une photo de face. */
export const PHOTO_TRAITS = ['clavicles', 'torso', 'arms', 'forearms', 'femurs', 'tibias'] as const;
/** Repères qu'une photo ne montre pas : petits tests à faire soi-même. */
export const TEST_TRAITS = ['ankles', 'biceps', 'calves', 'elbows', 'supination', 'ribcage'] as const;

export type PhotoTrait = (typeof PHOTO_TRAITS)[number];
export type TestTrait = (typeof TEST_TRAITS)[number];
export type Trait = PhotoTrait | TestTrait;

/**
 * low = court, raide, plat, droit… · mid = dans la moyenne · high = long, souple, épais, marqué…
 * Le sens exact de chaque niveau est écrit dans morpho.traits.<trait>.
 */
export type Level = 'low' | 'mid' | 'high';
export type MorphoProfile = Partial<Record<Trait, Level>>;

export const MOVEMENTS = [
  'squat', 'deadlift', 'hamstrings', 'calves', 'bench', 'overhead', 'lateral', 'back', 'biceps', 'triceps',
] as const;
export type Movement = (typeof MOVEMENTS)[number];

/**
 * D'où vient la règle :
 * study = appuyée par au moins une étude · mechanics = logique de levier ou d'amplitude ·
 * authors = observation d'auteurs et de coachs, peu ou pas testée.
 */
export type Evidence = 'study' | 'mechanics' | 'authors';

export type Rule = {
  id: string;
  movement: Movement;
  when: MorphoProfile;
  /** 1 = plutôt favorable, -1 = demande une adaptation, 0 = simple conseil de réglage */
  effect: 1 | 0 | -1;
  evidence: Evidence;
  /** exercices conseillés (slugs de la bibliothèque), du plus utile au moins utile */
  picks: string[];
  /** exercices à régler avec soin : le conseil s'affiche aussi sur leur page */
  care?: string[];
};

export const RULES = [
  // --- squat ------------------------------------------------------------------------------------
  {
    id: 'squatLongFemurs', movement: 'squat', when: { femurs: 'high' }, effect: -1, evidence: 'study',
    picks: ['hack_squat', 'leg_press', 'smith_machine_squat', 'goblet_squat', 'leg_extensions'],
    care: ['barbell_squat', 'front_barbell_squat'],
  },
  {
    id: 'squatShortFemurs', movement: 'squat', when: { femurs: 'low' }, effect: 1, evidence: 'study',
    picks: ['barbell_squat', 'front_barbell_squat', 'split_squat_with_dumbbells'],
  },
  {
    id: 'squatStiffAnkles', movement: 'squat', when: { ankles: 'low' }, effect: -1, evidence: 'study',
    picks: ['goblet_squat', 'leg_press', 'hack_squat'],
    care: ['barbell_squat', 'front_barbell_squat'],
  },
  {
    id: 'squatMobileAnkles', movement: 'squat', when: { ankles: 'high' }, effect: 1, evidence: 'study',
    picks: ['barbell_squat', 'front_barbell_squat'],
  },
  {
    id: 'squatLongTibias', movement: 'squat', when: { tibias: 'high' }, effect: 1, evidence: 'mechanics',
    picks: ['barbell_squat', 'split_squat_with_dumbbells'],
  },
  {
    id: 'squatShortTibias', movement: 'squat', when: { tibias: 'low' }, effect: 0, evidence: 'mechanics',
    picks: ['leg_press', 'goblet_squat', 'leg_extensions'],
  },
  // --- soulevé de terre -------------------------------------------------------------------------
  {
    id: 'deadliftLongArms', movement: 'deadlift', when: { arms: 'high' }, effect: 1, evidence: 'mechanics',
    picks: ['barbell_deadlift', 'romanian_deadlift'],
  },
  {
    id: 'deadliftShortArms', movement: 'deadlift', when: { arms: 'low' }, effect: -1, evidence: 'mechanics',
    picks: ['trap_bar_deadlift', 'rack_pulls', 'sumo_deadlift'],
    care: ['barbell_deadlift'],
  },
  {
    id: 'deadliftLongTorso', movement: 'deadlift', when: { torso: 'high' }, effect: 0, evidence: 'study',
    picks: ['sumo_deadlift', 'trap_bar_deadlift', 'hyperextensions_back_extensions'],
    care: ['barbell_deadlift'],
  },
  {
    id: 'deadliftLongFemurs', movement: 'deadlift', when: { femurs: 'high' }, effect: 0, evidence: 'mechanics',
    picks: ['romanian_deadlift', 'trap_bar_deadlift', 'barbell_deadlift'],
    care: ['barbell_deadlift'],
  },
  // --- ischios ----------------------------------------------------------------------------------
  {
    id: 'hamstringsLongFemurs', movement: 'hamstrings', when: { femurs: 'high' }, effect: 1, evidence: 'mechanics',
    picks: ['romanian_deadlift', 'good_morning', 'hyperextensions_back_extensions'],
  },
  {
    id: 'hamstringsLongTibias', movement: 'hamstrings', when: { tibias: 'high' }, effect: 0, evidence: 'mechanics',
    picks: ['seated_leg_curl', 'lying_leg_curls', 'romanian_deadlift'],
    care: ['seated_leg_curl', 'lying_leg_curls'],
  },
  // --- mollets ----------------------------------------------------------------------------------
  {
    id: 'calvesShort', movement: 'calves', when: { calves: 'low' }, effect: -1, evidence: 'authors',
    picks: ['standing_calf_raises', 'calf_press_on_the_leg_press_machine', 'seated_calf_raise'],
  },
  {
    id: 'calvesLong', movement: 'calves', when: { calves: 'high' }, effect: 1, evidence: 'authors',
    picks: ['standing_calf_raises', 'seated_calf_raise'],
  },
  {
    id: 'calvesStiffAnkles', movement: 'calves', when: { ankles: 'low' }, effect: 0, evidence: 'mechanics',
    picks: ['calf_press_on_the_leg_press_machine', 'seated_calf_raise', 'standing_calf_raises'],
    care: ['standing_calf_raises'],
  },
  // --- développé couché -------------------------------------------------------------------------
  {
    id: 'benchLongArms', movement: 'bench', when: { arms: 'high' }, effect: -1, evidence: 'study',
    picks: ['dumbbell_bench_press', 'machine_bench_press', 'cable_crossover', 'butterfly', 'dumbbell_floor_press'],
    care: ['barbell_bench_press_-_medium_grip'],
  },
  {
    id: 'benchShortArms', movement: 'bench', when: { arms: 'low' }, effect: 1, evidence: 'study',
    picks: ['barbell_bench_press_-_medium_grip', 'incline_dumbbell_press', 'cable_crossover'],
  },
  {
    id: 'benchFlatRibcage', movement: 'bench', when: { ribcage: 'low' }, effect: -1, evidence: 'study',
    picks: ['dumbbell_bench_press_with_neutral_grip', 'floor_press', 'butterfly', 'machine_bench_press'],
    care: ['barbell_bench_press_-_medium_grip', 'dips_-_chest_version'],
  },
  {
    id: 'benchThickRibcage', movement: 'bench', when: { ribcage: 'high' }, effect: 1, evidence: 'study',
    picks: ['barbell_bench_press_-_medium_grip', 'incline_dumbbell_press'],
  },
  {
    id: 'benchWideClavicles', movement: 'bench', when: { clavicles: 'high' }, effect: 0, evidence: 'authors',
    picks: ['dumbbell_bench_press_with_neutral_grip', 'butterfly', 'cable_crossover'],
    care: ['barbell_bench_press_-_medium_grip'],
  },
  {
    id: 'benchNarrowClavicles', movement: 'bench', when: { clavicles: 'low' }, effect: 0, evidence: 'mechanics',
    picks: ['barbell_bench_press_-_medium_grip', 'dumbbell_bench_press', 'incline_dumbbell_press'],
    care: ['barbell_bench_press_-_medium_grip'],
  },
  // --- développé épaules ------------------------------------------------------------------------
  {
    id: 'overheadLongForearms', movement: 'overhead', when: { forearms: 'high' }, effect: -1, evidence: 'authors',
    picks: ['seated_dumbbell_press', 'machine_shoulder_military_press'],
    care: ['barbell_shoulder_press', 'standing_barbell_press_behind_neck'],
  },
  {
    id: 'overheadShortForearms', movement: 'overhead', when: { forearms: 'low' }, effect: 1, evidence: 'authors',
    picks: ['barbell_shoulder_press', 'seated_dumbbell_press'],
  },
  {
    id: 'overheadNarrowClavicles', movement: 'overhead', when: { clavicles: 'low' }, effect: 0, evidence: 'authors',
    picks: ['seated_dumbbell_press', 'machine_shoulder_military_press'],
    care: ['standing_barbell_press_behind_neck'],
  },
  // --- élévations et arrière d'épaule -----------------------------------------------------------
  {
    id: 'lateralNarrowClavicles', movement: 'lateral', when: { clavicles: 'low' }, effect: 0, evidence: 'mechanics',
    picks: ['side_lateral_raise', 'cable_seated_lateral_raise', 'one-arm_incline_lateral_raise'],
  },
  {
    id: 'lateralWideClavicles', movement: 'lateral', when: { clavicles: 'high' }, effect: 0, evidence: 'authors',
    picks: ['face_pull', 'reverse_machine_flyes', 'side_lateral_raise'],
  },
  {
    id: 'lateralLongArms', movement: 'lateral', when: { arms: 'high' }, effect: 0, evidence: 'mechanics',
    picks: ['side_lateral_raise', 'cable_seated_lateral_raise'],
    care: ['side_lateral_raise'],
  },
  // --- dos --------------------------------------------------------------------------------------
  {
    id: 'backLongArms', movement: 'back', when: { arms: 'high' }, effect: -1, evidence: 'mechanics',
    picks: ['v-bar_pulldown', 'one_arm_lat_pulldown', 'seated_cable_rows', 'band_assisted_pull-up'],
    care: ['pullups'],
  },
  {
    id: 'backShortArms', movement: 'back', when: { arms: 'low' }, effect: 1, evidence: 'mechanics',
    picks: ['pullups', 'wide-grip_lat_pulldown', 'seated_cable_rows'],
  },
  {
    id: 'backLongTorso', movement: 'back', when: { torso: 'high' }, effect: 0, evidence: 'authors',
    picks: ['one_arm_lat_pulldown', 'one-arm_dumbbell_row', 'hyperextensions_back_extensions'],
  },
  {
    id: 'backWideClavicles', movement: 'back', when: { clavicles: 'high' }, effect: 0, evidence: 'authors',
    picks: ['seated_cable_rows', 'one-arm_dumbbell_row', 'face_pull'],
  },
  {
    id: 'backLimitedSupination', movement: 'back', when: { supination: 'low' }, effect: 0, evidence: 'mechanics',
    picks: ['v-bar_pulldown', 'one_arm_lat_pulldown', 'wide-grip_lat_pulldown'],
    care: ['underhand_cable_pulldowns'],
  },
  // --- biceps -----------------------------------------------------------------------------------
  {
    id: 'bicepsLongForearms', movement: 'biceps', when: { forearms: 'high' }, effect: -1, evidence: 'mechanics',
    picks: ['standing_one-arm_cable_curl', 'hammer_curls', 'drag_curl', 'ez-bar_curl'],
    care: ['preacher_curl', 'machine_preacher_curls', 'barbell_curl'],
  },
  {
    id: 'bicepsShortForearms', movement: 'biceps', when: { forearms: 'low' }, effect: 1, evidence: 'mechanics',
    picks: ['ez-bar_curl', 'machine_preacher_curls', 'incline_dumbbell_curl'],
  },
  {
    id: 'bicepsElbowAngle', movement: 'biceps', when: { elbows: 'high' }, effect: -1, evidence: 'mechanics',
    picks: ['ez-bar_curl', 'hammer_curls', 'standing_one-arm_cable_curl'],
    care: ['barbell_curl'],
  },
  {
    id: 'bicepsLimitedSupination', movement: 'biceps', when: { supination: 'low' }, effect: -1, evidence: 'mechanics',
    picks: ['ez-bar_curl', 'hammer_curls', 'reverse_barbell_curl'],
    care: ['barbell_curl'],
  },
  {
    id: 'bicepsShortMuscle', movement: 'biceps', when: { biceps: 'low' }, effect: 0, evidence: 'authors',
    picks: ['hammer_curls', 'reverse_barbell_curl', 'standing_one-arm_cable_curl'],
  },
  {
    id: 'bicepsLongMuscle', movement: 'biceps', when: { biceps: 'high' }, effect: 1, evidence: 'authors',
    picks: ['incline_dumbbell_curl', 'ez-bar_curl'],
  },
  // --- triceps ----------------------------------------------------------------------------------
  {
    id: 'tricepsLongForearms', movement: 'triceps', when: { forearms: 'high' }, effect: -1, evidence: 'mechanics',
    picks: ['triceps_pushdown_-_rope_attachment', 'cable_rope_overhead_triceps_extension', 'close-grip_barbell_bench_press'],
    care: ['lying_triceps_press'],
  },
  {
    id: 'tricepsShortForearms', movement: 'triceps', when: { forearms: 'low' }, effect: 1, evidence: 'mechanics',
    picks: ['lying_triceps_press', 'cable_rope_overhead_triceps_extension', 'triceps_pushdown'],
  },
] as const satisfies readonly Rule[];

export type RuleId = (typeof RULES)[number]['id'];
export type MatchedRule = Rule & { id: RuleId };

function matches(rule: Rule, profile: MorphoProfile): boolean {
  return (Object.entries(rule.when) as [Trait, Level][]).every(([trait, level]) => profile[trait] === level);
}

export type Verdict = 'good' | 'mixed' | 'adapt' | 'neutral';

export type MovementAdvice = {
  movement: Movement;
  verdict: Verdict;
  rules: MatchedRule[];
  /** slugs conseillés, sans doublon */
  picks: string[];
};

const MAX_PICKS = 4;

/** Conseils par mouvement. Les mouvements où rien ne ressort ont une liste de règles vide. */
export function adviceFor(profile: MorphoProfile): MovementAdvice[] {
  return MOVEMENTS.map((movement) => {
    const rules = (RULES as readonly MatchedRule[]).filter((r) => r.movement === movement && matches(r, profile));
    const up = rules.some((r) => r.effect === 1);
    const down = rules.some((r) => r.effect === -1);
    // un exercice « à régler » pour une règle n'est pas mis en avant par une autre
    const care = new Set(rules.filter((r) => r.effect === -1).flatMap((r) => r.care ?? []));
    // un choix de chaque règle à tour de rôle : une seule règle ne remplit pas toute la liste
    const picks: string[] = [];
    for (let i = 0; i < 6; i++)
      for (const r of rules) {
        const slug = r.picks[i];
        if (slug && !care.has(slug) && !picks.includes(slug)) picks.push(slug);
      }
    return {
      movement,
      rules,
      picks,
      verdict: up && down ? 'mixed' : up ? 'good' : down ? 'adapt' : 'neutral',
    };
  });
}

const HOME_GEAR = ['dumbbell', 'band', 'bodyweight', 'kettlebell'];

/** Exercices de la bibliothèque à montrer, en privilégiant le matériel que la personne a. */
export function pickExercises(
  slugs: string[],
  library: LibraryExercise[],
  equipment: Equipment | null | undefined,
): LibraryExercise[] {
  const bySlug = new Map(library.filter((e) => e.slug).map((e) => [e.slug, e]));
  const found = slugs.map((s) => bySlug.get(s)).filter((e): e is LibraryExercise => !!e);
  if (equipment === 'home' || equipment === 'bodyweight') {
    const gear = equipment === 'home' ? HOME_GEAR : ['bodyweight', 'band'];
    const usable = found.filter((e) => gear.includes(e.equipment));
    if (usable.length) return usable.slice(0, MAX_PICKS);
  }
  return found.slice(0, MAX_PICKS);
}

/** Règles qui concernent un exercice précis (carte « Pour ta morpho » de sa page). */
export function rulesForExercise(slug: string | null | undefined, profile: MorphoProfile): { rule: MatchedRule; care: boolean }[] {
  if (!slug) return [];
  return (RULES as readonly MatchedRule[])
    .filter((r) => matches(r, profile))
    .map((rule) => ({ rule, care: !!rule.care?.includes(slug), pick: rule.picks.includes(slug) }))
    .filter((x) => x.care || x.pick)
    .map(({ rule, care }) => ({ rule, care }));
}
