/**
 * Échauffement et étirements guidés. L'échauffement suit une routine de base (sangle abdominale,
 * avant-bras, épaules), puis un petit circuit léger pour le haut ou le bas du corps.
 * Les étirements visent les muscles de la séance, sans forcer. Textes écrits pour djym, sans réseau.
 */
import type { L } from '@/lib/exercise-guides';
import { REGION_ZONES, type Region, type Zone } from '@/lib/zones';

export type GuidedStep = {
  id: string;
  name: L;
  text: L;
  /** exercice de la bibliothèque, pour montrer son illustration */
  slug?: string;
  /** répétitions (par côté si sides = 2) */
  reps?: number;
  /** durée en secondes (par côté si sides = 2) */
  seconds?: number;
  sides?: 1 | 2;
};
export type GuidedKind = 'warmup' | 'stretch';

const l = (fr: string, en: string): L => ({ fr, en });

const BASE: GuidedStep[] = [
  {
    id: 'crunch', slug: 'crunches', reps: 20,
    name: l('Crunchs', 'Crunches'),
    text: l('Enroule le haut du dos sans tirer sur la nuque. Souffle en montant.', 'Curl your upper back without pulling on your neck. Breathe out on the way up.'),
  },
  {
    id: 'plank', slug: 'plank', seconds: 30,
    name: l('Gainage', 'Plank'),
    text: l('Corps droit, ventre serré. Respire normalement.', 'Body straight, core tight. Breathe normally.'),
  },
  {
    id: 'fingers', reps: 50,
    name: l('Ouvrir les doigts', 'Finger openings'),
    text: l('Ouvre les mains en grand, contre un élastique posé autour des doigts si tu en as un, puis referme.', 'Open your hands wide, against a rubber band around your fingers if you have one, then close.'),
  },
  {
    id: 'wrists', reps: 50,
    name: l('Flexions des poignets', 'Wrist curls'),
    text: l('Avant-bras posés sur les cuisses, paumes vers le haut, avec une charge très légère ou à vide.', 'Forearms on your thighs, palms up, with a very light weight or none.'),
  },
  {
    id: 'rot_in', slug: 'internal_rotation_with_band', reps: 20, sides: 2,
    name: l('Rotation d’épaule vers l’intérieur', 'Inward shoulder rotation'),
    text: l('Coude contre le corps, plié à 90 degrés. Ramène la main vers le ventre avec un élastique souple, ou sans rien.', 'Elbow tucked in, bent at 90 degrees. Bring your hand to your stomach with a light band, or nothing.'),
  },
  {
    id: 'rot_out', slug: 'external_rotation_with_band', reps: 20, sides: 2,
    name: l('Rotation d’épaule vers l’extérieur', 'Outward shoulder rotation'),
    text: l('Même position, ouvre la main vers l’extérieur. Lentement, sans décoller le coude.', 'Same position, open your hand outward. Slowly, keeping your elbow in place.'),
  },
];

const HINGE: GuidedStep = {
  id: 'hinge', slug: 'stiff-legged_dumbbell_deadlift', reps: 20,
  name: l('Soulevé de terre jambes tendues', 'Straight-leg deadlift'),
  text: l('Très léger. Dos plat, recule les fesses, puis redresse-toi.', 'Very light. Back flat, push your hips back, then stand up.'),
};

const UPPER: GuidedStep[] = [
  {
    id: 'curl', slug: 'dumbbell_bicep_curl', reps: 20,
    name: l('Curl léger', 'Light curl'),
    text: l('Petits poids ou élastique. Coudes fixes, sans forcer.', 'Small weights or a band. Elbows fixed, no strain.'),
  },
  {
    id: 'lateral', slug: 'side_lateral_raise', reps: 20,
    name: l('Élévations latérales', 'Lateral raises'),
    text: l('Monte les bras sur les côtés jusqu’à l’horizontale.', 'Raise your arms to the sides until horizontal.'),
  },
  {
    id: 'front', slug: 'front_dumbbell_raise', reps: 20,
    name: l('Élévations frontales', 'Front raises'),
    text: l('Monte les bras devant toi jusqu’à hauteur des yeux.', 'Raise your arms in front of you to eye level.'),
  },
  {
    id: 'upright', slug: 'standing_dumbbell_upright_row', reps: 20,
    name: l('Tirage menton', 'Upright row'),
    text: l('Monte les poids le long du corps, coudes vers l’extérieur.', 'Raise the weights along your body, elbows out.'),
  },
  HINGE,
  {
    id: 'triceps', slug: 'triceps_pushdown', reps: 20,
    name: l('Extensions des triceps', 'Triceps extensions'),
    text: l('À la poulie, avec un élastique, ou quelques pompes mains surélevées.', 'On the cable, with a band, or a few push-ups with raised hands.'),
  },
  {
    id: 'rear', slug: 'seated_bent-over_rear_delt_raise', reps: 20,
    name: l('Élévations buste penché', 'Bent-over raises'),
    text: l('Buste penché, dos plat, ouvre les bras sur les côtés.', 'Lean forward with a flat back and open your arms to the sides.'),
  },
];

const LOWER: GuidedStep[] = [
  {
    id: 'calves', slug: 'standing_dumbbell_calf_raise', reps: 25,
    name: l('Mollets debout', 'Standing calf raises'),
    text: l('Monte sur la pointe des pieds. Des mollets chauds aident à protéger les genoux.', 'Rise onto your toes. Warm calves help protect your knees.'),
  },
  {
    id: 'squat', slug: 'bodyweight_squat', reps: 25,
    name: l('Squats sans charge', 'Bodyweight squats'),
    text: l('Descends un peu plus bas au fil des répétitions, dos plat.', 'Go a little lower as you warm up, back flat.'),
  },
  HINGE,
  {
    id: 'adductors', reps: 20, sides: 2,
    name: l('Adducteurs', 'Adductors'),
    text: l('Debout, tiens-toi à un support. Ramène la jambe vers l’intérieur devant l’autre, sans à-coup, avec un élastique si tu en as un.', 'Standing, hold a support. Bring your leg across in front of the other one, smoothly, with a band if you have one.'),
  },
];

export function warmupSteps(region: Region): GuidedStep[] {
  const circuit =
    region === 'upper' ? UPPER : region === 'lower' ? LOWER : [...UPPER, ...LOWER.filter((s) => s.id !== HINGE.id)];
  return [...BASE, ...circuit];
}
/** Refaire un tour : seulement le petit circuit, la base est déjà chaude. */
export const warmupRepeat = (region: Region) => warmupSteps(region).slice(BASE.length);

type Stretch = GuidedStep & { zones: Zone[] };
const HOLD = 25;

const STRETCHES: Stretch[] = [
  {
    id: 'chest', zones: ['chest', 'front_shoulder'], seconds: HOLD, sides: 2,
    name: l('Pectoraux contre un montant', 'Chest against a post'),
    text: l('Avant-bras contre un cadre de porte, coude à 90 degrés. Avance d’un petit pas jusqu’à sentir l’étirement.', 'Forearm against a door frame, elbow at 90 degrees. Take a small step forward until you feel the stretch.'),
  },
  {
    id: 'front_delt', zones: ['front_shoulder', 'side_shoulder'], seconds: HOLD,
    name: l('Avant des épaules', 'Front of the shoulders'),
    text: l('Mains derrière toi, posées sur un support à hauteur des hanches. Plie doucement les genoux.', 'Hands behind you on a support at hip height. Slowly bend your knees.'),
  },
  {
    id: 'rear_delt', zones: ['rear_shoulder', 'side_shoulder', 'traps'], seconds: HOLD, sides: 2,
    name: l('Arrière de l’épaule', 'Rear shoulder'),
    text: l('Bras devant toi, tire le coude vers le cou avec l’autre main.', 'Arm across your body, pull your elbow toward your neck with the other hand.'),
  },
  {
    id: 'lats', zones: ['back'], seconds: HOLD, sides: 2,
    name: l('Grand dorsal', 'Lats'),
    text: l('Tiens un support solide à une main, recule les fesses et tourne légèrement le buste pour allonger le côté.', 'Hold a solid support with one hand, sit back and turn your torso slightly to lengthen your side.'),
  },
  {
    id: 'mid_back', zones: ['back', 'traps', 'lower_back'], seconds: HOLD, sides: 2,
    name: l('Milieu du dos, assis', 'Mid back, seated'),
    text: l('Assis jambes un peu pliées, attrape le pied opposé avec une main, puis tends doucement la jambe.', 'Sit with your legs slightly bent, grab the opposite foot with one hand, then gently straighten your leg.'),
  },
  {
    id: 'biceps', zones: ['biceps'], seconds: HOLD, sides: 2,
    name: l('Biceps', 'Biceps'),
    text: l('Main posée derrière toi sur un dossier, bras tendu. Tourne-toi très lentement dans l’autre sens, sans à-coup.', 'Hand resting behind you on a chair back, arm straight. Turn away very slowly, no jerking.'),
  },
  {
    id: 'triceps', zones: ['triceps'], seconds: HOLD, sides: 2,
    name: l('Triceps', 'Triceps'),
    text: l('Bras levé contre la tête, coude plié. Appuie doucement le coude contre un mur ou avec l’autre main.', 'Arm raised by your head, elbow bent. Gently press your elbow against a wall or with your other hand.'),
  },
  {
    id: 'forearm_in', zones: ['forearms', 'biceps', 'back'], seconds: HOLD,
    name: l('Avant-bras', 'Forearms'),
    text: l('Paumes l’une contre l’autre devant toi, doigts vers le haut. Descends les mains jusqu’à sentir l’étirement.', 'Palms together in front of you, fingers up. Lower your hands until you feel the stretch.'),
  },
  {
    id: 'forearm_out', zones: ['forearms'], seconds: HOLD,
    name: l('Dessus des avant-bras', 'Top of the forearms'),
    text: l('Dos des mains l’un contre l’autre, doigts vers le bas. Monte doucement les mains.', 'Backs of your hands together, fingers down. Gently raise your hands.'),
  },
  {
    id: 'quads', zones: ['quadriceps'], seconds: HOLD, sides: 2,
    name: l('Quadriceps', 'Quads'),
    text: l('Debout, tiens-toi à un support et ramène le talon vers la fesse. Ne cambre pas le dos.', 'Standing, hold a support and bring your heel to your glute. Do not arch your back.'),
  },
  {
    id: 'hamstrings', zones: ['hamstrings', 'glutes', 'lower_back'], seconds: HOLD, sides: 2,
    name: l('Ischios', 'Hamstrings'),
    text: l('Talon posé sur un support bas, jambe presque tendue. Penche-toi lentement, dos plat.', 'Heel on a low support, leg almost straight. Lean forward slowly, back flat.'),
  },
  {
    id: 'glutes', zones: ['glutes', 'quadriceps', 'abductors'], seconds: HOLD, sides: 2,
    name: l('Fessiers, en fente', 'Glutes, in a lunge'),
    text: l('Grand pas en avant, pied au sol ou sur un support bas. Laisse descendre le bassin en douceur.', 'Take a big step forward, foot on the floor or a low step. Let your hips sink gently.'),
  },
  {
    id: 'adductors', zones: ['adductors'], seconds: HOLD,
    name: l('Adducteurs', 'Adductors'),
    text: l('Assis, plantes de pieds l’une contre l’autre. Laisse descendre les genoux sans appuyer dessus.', 'Sit with the soles of your feet together. Let your knees drop without pushing on them.'),
  },
  {
    id: 'calves', zones: ['calves'], seconds: HOLD, sides: 2,
    name: l('Mollet, jambe tendue', 'Calf, leg straight'),
    text: l('Avant du pied sur une marche, talon dans le vide, jambe tendue. Laisse descendre le talon.', 'Ball of your foot on a step, heel hanging, leg straight. Let your heel drop.'),
  },
  {
    id: 'soleus', zones: ['calves'], seconds: HOLD, sides: 2,
    name: l('Mollet, genou plié', 'Calf, knee bent'),
    text: l('Même position, genou un peu plié : l’étirement descend vers la cheville.', 'Same position, knee slightly bent: the stretch moves toward your ankle.'),
  },
];

const HANG: GuidedStep = {
  id: 'hang', seconds: 30,
  name: l('Suspension à une barre', 'Hang from a bar'),
  text: l('Laisse-toi pendre, dos relâché, pour soulager la colonne. Garde les pieds au sol si besoin. Pas de barre ? Passe cette étape.', 'Hang with your back relaxed to take the pressure off your spine. Keep your feet down if needed. No bar? Skip this step.'),
};

const MAX_STRETCHES = 7;

/** Étirements des zones travaillées (les plus travaillées d'abord), puis la suspension. */
export function stretchSteps(zones: Zone[]): GuidedStep[] {
  const counts = new Map<Zone, number>();
  for (const z of zones) counts.set(z, (counts.get(z) ?? 0) + 1);
  const order = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([z]) => z);
  const wanted = order.some((z) => STRETCHES.some((s) => s.zones.includes(z))) ? order : REGION_ZONES.full;
  const chosen: Stretch[] = [];
  const take = (s: Stretch | undefined) => {
    if (s && chosen.length < MAX_STRETCHES && !chosen.includes(s)) chosen.push(s);
  };
  // un étirement par zone, le plus direct, avant d'en ajouter un deuxième
  for (const z of wanted) take(STRETCHES.find((s) => s.zones[0] === z) ?? STRETCHES.find((s) => s.zones.includes(z)));
  for (const z of wanted) for (const s of STRETCHES) if (s.zones[0] === z) take(s);
  return [...chosen, HANG];
}

/** Durée approximative en minutes, transitions comprises. */
export function guidedMinutes(steps: GuidedStep[]): number {
  const seconds = steps.reduce((sum, s) => {
    const sides = s.sides ?? 1;
    // les petits mouvements des doigts et des poignets vont plus vite
    const perRep = (s.reps ?? 0) >= 50 ? 1 : 1.6;
    return sum + sides * ((s.seconds ?? 0) + (s.reps ?? 0) * perRep) + 5 * sides;
  }, 0);
  return Math.max(1, Math.round(seconds / 60));
}
