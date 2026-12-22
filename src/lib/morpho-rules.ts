/**
 * Règles « morphologie → exercices ».
 *
 * Elles suivent les ouvrages de référence d'anatomie pour la musculation, reformulés avec nos mots (aucun
 * extrait), et la mécanique des leviers. Les textes sont dans src/i18n/locales/morpho-fr.ts et
 * morpho-en.ts, une entrée par `id`.
 *
 * Quand ces auteurs déconseillent un exercice pour une morphologie, il est dans `caution` : l'app le signale
 * (« d'après certains spécialistes… ») et explique comment limiter le risque, sans le bloquer.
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
  /** exercices déconseillés à cette morphologie par certains spécialistes : signalés, jamais bloqués */
  caution?: string[];
};

export const RULES = [
  // --- squat ---
  {
    id: 'squatLongFemursShortTibias', movement: 'squat', when: { femurs: 'high', tibias: 'low' }, effect: 0, evidence: 'authors',
    picks: ['leg_extensions'],
  },
  {
    id: 'squatLongFemurs', movement: 'squat', when: { femurs: 'high' }, effect: -1, evidence: 'study',
    picks: ['hack_squat', 'leg_press', 'box_squat', 'leg_extensions'],
    caution: ['barbell_squat', 'barbell_full_squat', 'front_barbell_squat'],
  },
  {
    id: 'squatLongFemursLongTibias', movement: 'squat', when: { femurs: 'high', tibias: 'high' }, effect: 0, evidence: 'authors',
    picks: ['hack_squat'],
  },
  {
    id: 'squatShortFemurs', movement: 'squat', when: { femurs: 'low' }, effect: 1, evidence: 'study',
    picks: ['barbell_squat', 'front_barbell_squat', 'leg_press'],
  },
  {
    id: 'squatStiffAnkles', movement: 'squat', when: { ankles: 'low' }, effect: -1, evidence: 'study',
    picks: ['hack_squat', 'leg_press', 'leg_extensions'],
    caution: ['barbell_squat', 'barbell_full_squat', 'front_barbell_squat'],
  },
  {
    id: 'squatMobileAnkles', movement: 'squat', when: { ankles: 'high' }, effect: 1, evidence: 'study',
    picks: ['barbell_squat', 'front_barbell_squat'],
  },
  {
    id: 'squatLongTibias', movement: 'squat', when: { tibias: 'high' }, effect: 0, evidence: 'authors',
    picks: ['leg_press', 'hack_squat'],
  },
  // --- soulevé de terre ---
  {
    id: 'deadliftLongFemursShortArms', movement: 'deadlift', when: { femurs: 'high', arms: 'low' }, effect: -1, evidence: 'authors',
    picks: ['rack_pulls', 'hyperextensions_back_extensions'],
    caution: ['barbell_deadlift', 'stiff-legged_barbell_deadlift', 'romanian_deadlift'],
  },
  {
    id: 'deadliftLongArms', movement: 'deadlift', when: { arms: 'high' }, effect: 1, evidence: 'mechanics',
    picks: ['barbell_deadlift', 'romanian_deadlift'],
  },
  {
    id: 'deadliftShortArms', movement: 'deadlift', when: { arms: 'low' }, effect: -1, evidence: 'mechanics',
    picks: ['rack_pulls', 'sumo_deadlift', 'hyperextensions_back_extensions'],
    caution: ['barbell_deadlift'],
  },
  {
    id: 'deadliftLongTorso', movement: 'deadlift', when: { torso: 'high' }, effect: 0, evidence: 'authors',
    picks: ['sumo_deadlift', 'hyperextensions_back_extensions'],
  },
  {
    id: 'deadliftLongFemurs', movement: 'deadlift', when: { femurs: 'high' }, effect: 1, evidence: 'authors',
    picks: ['barbell_deadlift', 'romanian_deadlift'],
  },
  // --- ischios ---
  {
    id: 'hamstringsLongFemurs', movement: 'hamstrings', when: { femurs: 'high' }, effect: 1, evidence: 'authors',
    picks: ['good_morning', 'romanian_deadlift', 'stiff-legged_barbell_deadlift', 'seated_leg_curl'],
  },
  // --- mollets ---
  {
    id: 'calvesShort', movement: 'calves', when: { calves: 'low' }, effect: -1, evidence: 'authors',
    picks: ['standing_calf_raises', 'seated_calf_raise', 'calf_press_on_the_leg_press_machine'],
  },
  {
    id: 'calvesLong', movement: 'calves', when: { calves: 'high' }, effect: 1, evidence: 'authors',
    picks: ['standing_calf_raises', 'seated_calf_raise'],
  },
  {
    id: 'calvesLongTibias', movement: 'calves', when: { tibias: 'high' }, effect: -1, evidence: 'authors',
    picks: ['standing_calf_raises', 'seated_calf_raise', 'calf_press_on_the_leg_press_machine'],
  },
  {
    id: 'calvesShortTibias', movement: 'calves', when: { tibias: 'low' }, effect: 1, evidence: 'authors',
    picks: ['standing_calf_raises', 'seated_calf_raise'],
  },
  {
    id: 'calvesStiffAnkles', movement: 'calves', when: { ankles: 'low' }, effect: 0, evidence: 'authors',
    picks: ['seated_calf_raise', 'standing_calf_raises'],
  },
  // --- pectoraux ---
  {
    id: 'benchLongForearms', movement: 'bench', when: { forearms: 'high' }, effect: -1, evidence: 'authors',
    picks: ['butterfly', 'floor_press', 'cable_crossover', 'dumbbell_floor_press'],
    caution: ['barbell_bench_press_-_medium_grip', 'wide-grip_barbell_bench_press', 'dumbbell_flyes', 'dips_-_chest_version'],
  },
  {
    id: 'benchLongArms', movement: 'bench', when: { arms: 'high' }, effect: -1, evidence: 'study',
    picks: ['floor_press', 'butterfly', 'cable_crossover', 'dumbbell_floor_press'],
    caution: ['barbell_bench_press_-_medium_grip', 'wide-grip_barbell_bench_press', 'dips_-_chest_version', 'pushups'],
  },
  {
    id: 'benchShortArms', movement: 'bench', when: { arms: 'low' }, effect: 1, evidence: 'study',
    picks: ['barbell_bench_press_-_medium_grip', 'incline_dumbbell_press', 'pushups'],
  },
  {
    id: 'benchShortForearms', movement: 'bench', when: { forearms: 'low' }, effect: 1, evidence: 'authors',
    picks: ['barbell_bench_press_-_medium_grip', 'incline_dumbbell_press'],
  },
  {
    id: 'benchFlatRibcage', movement: 'bench', when: { ribcage: 'low' }, effect: -1, evidence: 'authors',
    picks: ['floor_press', 'butterfly', 'dumbbell_floor_press', 'cable_crossover'],
    caution: ['barbell_bench_press_-_medium_grip', 'wide-grip_barbell_bench_press', 'dips_-_chest_version'],
  },
  {
    id: 'benchThickRibcage', movement: 'bench', when: { ribcage: 'high' }, effect: 1, evidence: 'authors',
    picks: ['barbell_bench_press_-_medium_grip', 'incline_dumbbell_press'],
  },
  {
    id: 'benchWideClavicles', movement: 'bench', when: { clavicles: 'high' }, effect: -1, evidence: 'authors',
    picks: ['floor_press', 'dumbbell_floor_press', 'butterfly'],
    caution: ['barbell_bench_press_-_medium_grip', 'wide-grip_barbell_bench_press', 'decline_barbell_bench_press'],
  },
  {
    id: 'benchNarrowClavicles', movement: 'bench', when: { clavicles: 'low' }, effect: 1, evidence: 'authors',
    picks: ['barbell_bench_press_-_medium_grip', 'dumbbell_bench_press', 'incline_dumbbell_press'],
  },
  // --- développé épaules ---
  {
    id: 'overheadLongForearms', movement: 'overhead', when: { forearms: 'high' }, effect: -1, evidence: 'authors',
    picks: ['seated_dumbbell_press', 'machine_shoulder_military_press'],
    caution: ['standing_barbell_press_behind_neck', 'barbell_shoulder_press', 'standing_military_press'],
  },
  {
    id: 'overheadShortForearms', movement: 'overhead', when: { forearms: 'low' }, effect: 1, evidence: 'authors',
    picks: ['barbell_shoulder_press', 'seated_dumbbell_press'],
  },
  {
    id: 'overheadNarrowClavicles', movement: 'overhead', when: { clavicles: 'low' }, effect: -1, evidence: 'authors',
    picks: ['seated_dumbbell_press', 'machine_shoulder_military_press'],
    caution: ['standing_barbell_press_behind_neck'],
  },
  {
    id: 'overheadWideClavicles', movement: 'overhead', when: { clavicles: 'high' }, effect: 1, evidence: 'authors',
    picks: ['seated_dumbbell_press', 'barbell_shoulder_press'],
  },
  // --- élévations et arrière d'épaule ---
  {
    id: 'lateralNarrowClavicles', movement: 'lateral', when: { clavicles: 'low' }, effect: 0, evidence: 'authors',
    picks: ['side_lateral_raise', 'cable_seated_lateral_raise', 'one-arm_incline_lateral_raise'],
  },
  {
    id: 'lateralWideClavicles', movement: 'lateral', when: { clavicles: 'high' }, effect: 0, evidence: 'authors',
    picks: ['reverse_machine_flyes', 'seated_bent-over_rear_delt_raise', 'face_pull'],
  },
  {
    id: 'lateralLongArms', movement: 'lateral', when: { arms: 'high' }, effect: -1, evidence: 'mechanics',
    picks: ['cable_seated_lateral_raise', 'side_lateral_raise'],
  },
  // --- dos ---
  {
    id: 'backLongArms', movement: 'back', when: { arms: 'high' }, effect: -1, evidence: 'authors',
    picks: ['seated_cable_rows', 'one-arm_dumbbell_row', 'v-bar_pulldown'],
    caution: ['pullups'],
  },
  {
    id: 'backShortArms', movement: 'back', when: { arms: 'low' }, effect: 1, evidence: 'authors',
    picks: ['pullups', 'wide-grip_lat_pulldown', 'seated_cable_rows'],
  },
  {
    id: 'backLongTorso', movement: 'back', when: { torso: 'high' }, effect: 0, evidence: 'authors',
    picks: ['one_arm_lat_pulldown', 'one-arm_dumbbell_row', 'hyperextensions_back_extensions'],
  },
  {
    id: 'backWideClavicles', movement: 'back', when: { clavicles: 'high' }, effect: 0, evidence: 'authors',
    picks: ['seated_cable_rows', 'one-arm_dumbbell_row', 'reverse_machine_flyes'],
  },
  {
    id: 'backLimitedSupination', movement: 'back', when: { supination: 'low' }, effect: -1, evidence: 'authors',
    picks: ['v-bar_pulldown', 'wide-grip_lat_pulldown', 'seated_cable_rows'],
    caution: ['underhand_cable_pulldowns', 'chin-up'],
  },
  {
    id: 'backElbowAngle', movement: 'back', when: { elbows: 'high' }, effect: -1, evidence: 'authors',
    picks: ['v-bar_pulldown', 'wide-grip_lat_pulldown', 'one_arm_lat_pulldown'],
    caution: ['chin-up', 'underhand_cable_pulldowns'],
  },
  // --- biceps ---
  {
    id: 'bicepsLongForearms', movement: 'biceps', when: { forearms: 'high' }, effect: -1, evidence: 'authors',
    picks: ['drag_curl', 'standing_one-arm_cable_curl', 'hammer_curls'],
    caution: ['preacher_curl', 'machine_preacher_curls'],
  },
  {
    id: 'bicepsShortForearms', movement: 'biceps', when: { forearms: 'low' }, effect: 1, evidence: 'authors',
    picks: ['preacher_curl', 'machine_preacher_curls', 'ez-bar_curl'],
  },
  {
    id: 'bicepsElbowAngle', movement: 'biceps', when: { elbows: 'high' }, effect: -1, evidence: 'authors',
    picks: ['dumbbell_bicep_curl', 'standing_one-arm_cable_curl', 'hammer_curls', 'ez-bar_curl'],
    caution: ['barbell_curl'],
  },
  {
    id: 'bicepsLimitedSupination', movement: 'biceps', when: { supination: 'low' }, effect: -1, evidence: 'authors',
    picks: ['ez-bar_curl', 'dumbbell_bicep_curl', 'hammer_curls', 'reverse_barbell_curl'],
    caution: ['barbell_curl'],
  },
  {
    id: 'bicepsEasySupination', movement: 'biceps', when: { supination: 'high' }, effect: 1, evidence: 'authors',
    picks: ['barbell_curl', 'ez-bar_curl'],
  },
  {
    id: 'bicepsShortMuscle', movement: 'biceps', when: { biceps: 'low' }, effect: 0, evidence: 'authors',
    picks: ['hammer_curls', 'reverse_barbell_curl', 'ez-bar_curl'],
  },
  {
    id: 'bicepsLongMuscle', movement: 'biceps', when: { biceps: 'high' }, effect: 1, evidence: 'authors',
    picks: ['ez-bar_curl', 'dumbbell_bicep_curl'],
  },
  // --- triceps ---
  {
    id: 'tricepsLongForearms', movement: 'triceps', when: { forearms: 'high' }, effect: -1, evidence: 'authors',
    picks: ['cable_rope_overhead_triceps_extension', 'triceps_pushdown_-_rope_attachment'],
    caution: ['machine_triceps_extension'],
  },
  {
    id: 'tricepsShortForearms', movement: 'triceps', when: { forearms: 'low' }, effect: 1, evidence: 'authors',
    picks: ['lying_triceps_press', 'machine_triceps_extension', 'triceps_pushdown'],
  },
  {
    id: 'tricepsElbowAngle', movement: 'triceps', when: { elbows: 'high' }, effect: 0, evidence: 'authors',
    picks: ['triceps_pushdown_-_rope_attachment', 'cable_rope_overhead_triceps_extension'],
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
  /** slugs à faire avec précaution */
  caution: string[];
};

const MAX_PICKS = 4;

/** Conseils par mouvement. Les mouvements où rien ne ressort ont une liste de règles vide. */
export function adviceFor(profile: MorphoProfile): MovementAdvice[] {
  const matched = (RULES as readonly MatchedRule[]).filter((r) => matches(r, profile));
  // un exercice déconseillé par une règle n'est jamais mis en avant par une autre, même pour un autre mouvement
  const allCaution = new Set(matched.flatMap((r) => r.caution ?? []));
  return MOVEMENTS.map((movement) => {
    const rules = matched.filter((r) => r.movement === movement);
    const up = rules.some((r) => r.effect === 1);
    const down = rules.some((r) => r.effect === -1);
    const caution = [...new Set(rules.flatMap((r) => r.caution ?? []))];
    // un choix de chaque règle à tour de rôle : une seule règle ne remplit pas toute la liste
    const picks: string[] = [];
    for (let i = 0; i < 6; i++)
      for (const r of rules) {
        const slug = r.picks[i];
        if (slug && !allCaution.has(slug) && !picks.includes(slug)) picks.push(slug);
      }
    return {
      movement,
      rules,
      picks,
      caution,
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

export type MorphoMarks = { recommended: ReadonlySet<string>; caution: ReadonlySet<string> };

/** Ce qui est signalé partout dans l'app : exactement ce que montre l'écran Morphologie. La précaution l'emporte. */
export function marksFor(profile: MorphoProfile, library: LibraryExercise[], equipment: Equipment | null | undefined): MorphoMarks {
  const advice = adviceFor(profile);
  const caution = new Set(advice.flatMap((a) => a.caution));
  const recommended = new Set<string>();
  for (const a of advice)
    for (const ex of pickExercises(a.picks, library, equipment)) if (ex.slug) recommended.add(ex.slug);
  return { recommended, caution };
}

/** Règles qui concernent un exercice précis (carte « Pour ta morpho » de sa page). */
export function rulesForExercise(slug: string | null | undefined, profile: MorphoProfile): MatchedRule[] {
  if (!slug) return [];
  return (RULES as readonly MatchedRule[])
    .filter((r) => matches(r, profile))
    .filter((r) => r.caution?.includes(slug) || r.picks.includes(slug))
    .sort((a, b) => Number(!!b.caution?.includes(slug)) - Number(!!a.caution?.includes(slug)));
}
