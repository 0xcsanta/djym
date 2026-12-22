/**
 * Zones musculaires de l'entraînement. Plus fin que le muscle de la bibliothèque pour les épaules
 * (avant, côté, arrière), regroupé pour le dos. Sert à l'échauffement, aux étirements, à l'équilibre,
 * à la récupération, au point faible et aux séances personnalisées.
 */
import type { Equipment } from '@/lib/account';
import { isCompound, patternOf } from '@/lib/exercise-guides';
import type { LibraryExercise } from '@/lib/exercises';

export const ZONES = [
  'chest', 'back', 'front_shoulder', 'side_shoulder', 'rear_shoulder', 'biceps', 'triceps', 'forearms', 'traps',
  'abs', 'lower_back', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors',
] as const;
export type Zone = (typeof ZONES)[number];
export type Region = 'upper' | 'lower' | 'full';

type Ex = Pick<LibraryExercise, 'slug' | 'primary_muscle'>;

function zoneOfMuscle(muscle: string): Zone | null {
  if (muscle === 'lats' || muscle === 'back') return 'back';
  if (muscle === 'shoulders') return 'front_shoulder';
  return (ZONES as readonly string[]).includes(muscle) ? (muscle as Zone) : null;
}

/** Zone principale d'un exercice. Null pour le cardio, le cou ou « autre ». */
export function zoneOf(ex: Ex): Zone | null {
  if (ex.primary_muscle !== 'shoulders') return zoneOfMuscle(ex.primary_muscle);
  switch (patternOf(ex)) {
    case 'rear_raise':
    case 'face_pull':
    case 'cuff':
      return 'rear_shoulder';
    case 'lateral_raise':
    case 'upright_row':
      return 'side_shoulder';
    default:
      return 'front_shoulder';
  }
}

/** Zones qui aident, sans la principale. Un tirage aide avec l'arrière de l'épaule, une poussée avec l'avant. */
export function helperZones(ex: Ex & Pick<LibraryExercise, 'secondary_muscles'>): Zone[] {
  const main = zoneOf(ex);
  const out = new Set<Zone>();
  for (const m of ex.secondary_muscles) {
    const z = m === 'shoulders' && main === 'back' ? 'rear_shoulder' : zoneOfMuscle(m);
    if (z && z !== main) out.add(z);
  }
  return [...out];
}

const LOWER: ReadonlySet<Zone> = new Set<Zone>(['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors']);
const NEUTRAL: ReadonlySet<Zone> = new Set<Zone>(['abs', 'lower_back']);

/** Haut, bas ou tout le corps, d'après les zones d'une séance. Null si on ne peut pas savoir. */
export function regionOf(zones: Zone[]): Region | null {
  const counted = zones.filter((z) => !NEUTRAL.has(z));
  if (!counted.length) return null;
  const lower = counted.filter((z) => LOWER.has(z)).length / counted.length;
  // un seul exercice de jambes dans une grosse séance du haut ne change pas l'échauffement
  return lower >= 0.75 ? 'lower' : lower <= 0.25 ? 'upper' : 'full';
}

export const REGION_ZONES: Record<Region, Zone[]> = {
  upper: ['chest', 'back', 'front_shoulder', 'rear_shoulder', 'biceps', 'triceps', 'forearms'],
  lower: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors'],
  full: ['chest', 'back', 'quadriceps', 'hamstrings', 'calves', 'triceps', 'rear_shoulder'],
};

/** Zones travaillées par une liste d'exercices, une entrée par exercice (l'ordre et les doublons comptent). */
export function zonesOfExercises(ids: string[], library: LibraryExercise[]): Zone[] {
  const byId = new Map(library.map((e) => [e.id, e]));
  return ids.flatMap((id) => {
    const ex = byId.get(id);
    const z = ex ? zoneOf(ex) : null;
    return z ? [z] : [];
  });
}

/** Zone opposée, celle qu'on peut travailler pendant que l'autre se repose. */
export const ANTAGONIST: Partial<Record<Zone, Zone>> = {
  biceps: 'triceps',
  triceps: 'biceps',
  chest: 'back',
  back: 'chest',
  front_shoulder: 'rear_shoulder',
  rear_shoulder: 'front_shoulder',
  side_shoulder: 'rear_shoulder',
  quadriceps: 'hamstrings',
  hamstrings: 'quadriceps',
  abs: 'lower_back',
  lower_back: 'abs',
  adductors: 'abductors',
  abductors: 'adductors',
};

/** Exercices choisis pour chaque zone, du plus classique au plus simple à faire chez soi. */
export const PICKS: Record<Zone, { compound: string[]; isolation: string[] }> = {
  chest: {
    compound: ['barbell_bench_press_-_medium_grip', 'dumbbell_bench_press', 'incline_dumbbell_press', 'machine_bench_press', 'dumbbell_floor_press', 'pushups', 'bench_press_-_with_bands', 'incline_push-up'],
    isolation: ['butterfly', 'cable_crossover', 'dumbbell_flyes', 'incline_dumbbell_flyes', 'cross_over_-_with_bands', 'isometric_chest_squeezes'],
  },
  back: {
    compound: ['wide-grip_lat_pulldown', 'seated_cable_rows', 'bent_over_barbell_row', 'one-arm_dumbbell_row', 'pullups', 'bent_over_two-dumbbell_row', 'chin-up'],
    isolation: ['straight-arm_pulldown', 'rope_straight-arm_pulldown', 'straight-arm_dumbbell_pullover'],
  },
  front_shoulder: {
    compound: ['seated_dumbbell_press', 'machine_shoulder_military_press', 'standing_military_press', 'dumbbell_shoulder_press', 'arnold_dumbbell_press', 'shoulder_press_-_with_bands'],
    isolation: ['front_dumbbell_raise', 'front_cable_raise', 'front_plate_raise'],
  },
  side_shoulder: {
    compound: ['upright_cable_row', 'standing_dumbbell_upright_row', 'upright_row_-_with_bands'],
    isolation: ['side_lateral_raise', 'cable_seated_lateral_raise', 'seated_side_lateral_raise', 'lateral_raise_-_with_bands'],
  },
  rear_shoulder: {
    compound: ['face_pull', 'cable_rope_rear-delt_rows', 'barbell_rear_delt_row'],
    isolation: ['reverse_machine_flyes', 'seated_bent-over_rear_delt_raise', 'cable_rear_delt_fly', 'reverse_flyes', 'back_flyes_-_with_bands', 'band_pull_apart'],
  },
  biceps: {
    compound: ['chin-up'],
    isolation: ['ez-bar_curl', 'dumbbell_bicep_curl', 'standing_biceps_cable_curl', 'hammer_curls', 'concentration_curls', 'preacher_curl', 'incline_dumbbell_curl'],
  },
  triceps: {
    compound: ['close-grip_barbell_bench_press', 'dip_machine', 'dips_-_triceps_version', 'push-ups_-_close_triceps_position', 'bench_dips'],
    isolation: ['triceps_pushdown_-_rope_attachment', 'triceps_pushdown', 'cable_rope_overhead_triceps_extension', 'standing_dumbbell_triceps_extension', 'tricep_dumbbell_kickback', 'speed_band_overhead_triceps'],
  },
  forearms: {
    compound: [],
    isolation: ['seated_palm-up_barbell_wrist_curl', 'seated_palms-down_barbell_wrist_curl', 'seated_dumbbell_palms-up_wrist_curl', 'seated_dumbbell_palms-down_wrist_curl'],
  },
  traps: {
    compound: [],
    isolation: ['barbell_shrug', 'dumbbell_shrug', 'cable_shrugs'],
  },
  abs: {
    compound: [],
    isolation: ['cable_crunch', 'crunches', 'hanging_leg_raise', 'reverse_crunch', 'ab_crunch_machine', 'oblique_crunches'],
  },
  lower_back: {
    compound: ['barbell_deadlift'],
    isolation: ['hyperextensions_back_extensions', 'hyperextensions_with_no_hyperextension_bench'],
  },
  quadriceps: {
    compound: ['barbell_squat', 'leg_press', 'hack_squat', 'dumbbell_squat', 'split_squat_with_dumbbells', 'goblet_squat', 'dumbbell_rear_lunge', 'bodyweight_squat', 'squats_-_with_bands', 'bodyweight_walking_lunge'],
    isolation: ['leg_extensions', 'single-leg_leg_extension'],
  },
  hamstrings: {
    compound: ['romanian_deadlift', 'stiff-legged_barbell_deadlift', 'stiff-legged_dumbbell_deadlift', 'band_good_morning'],
    isolation: ['lying_leg_curls', 'seated_leg_curl', 'standing_leg_curl', 'band_good_morning_pull_through'],
  },
  glutes: {
    compound: ['barbell_hip_thrust', 'barbell_glute_bridge', 'single_leg_glute_bridge', 'butt_lift_bridge', 'hip_lift_with_band'],
    isolation: ['one-legged_cable_kickback', 'pull_through', 'glute_kickback', 'hip_extension_with_bands'],
  },
  calves: {
    compound: [],
    isolation: ['standing_calf_raises', 'seated_calf_raise', 'calf_press_on_the_leg_press_machine', 'standing_dumbbell_calf_raise', 'calf_raises_-_with_bands'],
  },
  adductors: {
    compound: [],
    isolation: ['thigh_adductor', 'cable_hip_adduction', 'band_hip_adductions'],
  },
  abductors: {
    compound: [],
    isolation: ['thigh_abductor', 'monster_walk'],
  },
};

const GEAR: Record<Exclude<Equipment, 'gym'>, string[]> = {
  home: ['dumbbell', 'band', 'bodyweight', 'kettlebell'],
  bodyweight: ['bodyweight', 'band'],
};
/** À la maison sans appui : ces exercices demandent un banc ou un support qu'on n'a pas forcément. */
const NEEDS_BENCH: ReadonlySet<string> = new Set([
  'dumbbell_bench_press', 'incline_dumbbell_press', 'dumbbell_flyes', 'incline_dumbbell_flyes', 'incline_dumbbell_curl',
  'straight-arm_dumbbell_pullover', 'bench_press_-_with_bands', 'pullups', 'chin-up', 'hanging_leg_raise', 'dips_-_triceps_version',
]);

/** Exercices d'une zone faisables avec le matériel donné. */
export function picksFor(
  zone: Zone,
  kind: 'compound' | 'isolation',
  library: LibraryExercise[],
  equipment: Equipment | null | undefined,
): LibraryExercise[] {
  const bySlug = new Map(library.filter((e) => e.slug).map((e) => [e.slug as string, e]));
  const list = PICKS[zone][kind].flatMap((s) => bySlug.get(s) ?? []);
  if (equipment !== 'home' && equipment !== 'bodyweight') return list;
  return list.filter((e) => GEAR[equipment].includes(e.equipment) && !NEEDS_BENCH.has(e.slug as string));
}

export const isCompoundExercise = (ex: Ex) => isCompound(patternOf(ex));
