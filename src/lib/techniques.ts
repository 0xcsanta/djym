/**
 * Techniques d'intensification expliquées, et comment les appliquer à un exercice (séance en cours ou
 * routine) : ajouter des séries, écrire la consigne dans la note, ou enchaîner avec un autre exercice.
 * Textes écrits pour djym.
 */
import type { Equipment } from '@/lib/account';
import type { L } from '@/lib/exercise-guides';
import type { LibraryExercise, Tracking } from '@/lib/exercises';
import type { MorphoMarks } from '@/lib/morpho-rules';
import { weightStep } from '@/lib/progression';
import { parseNumber } from '@/lib/workout-math';
import type { SetType, Values } from '@/lib/workout-store';
import { ANTAGONIST, isCompoundExercise, picksFor, zoneOf, type Zone } from '@/lib/zones';

const l = (fr: string, en: string): L => ({ fr, en });

export type TechniqueGoal = 'muscle' | 'strength' | 'endurance' | 'feel' | 'recovery' | 'time';

export type Technique = {
  id: string;
  /** sets : modifie les séries ; note : consigne seule ; partner : enchaîne avec un autre exercice ; info : explication seule */
  kind: 'sets' | 'note' | 'partner' | 'info';
  name: L;
  /** en quelques mots, sans jargon */
  short: L;
  /** simple et sans risque : accessible quand on débute */
  easy?: boolean;
  /** à quoi ça sert, le plus important d'abord */
  goals: readonly TechniqueGoal[];
  why: L;
  what: L;
  how: L;
  when: L;
  careful: L;
  /** consigne écrite dans la note de l'exercice (sans « 8–10 », lu comme une fourchette de répétitions) */
  note?: L;
};

export const TECHNIQUES = [
  {
    id: 'drop', kind: 'sets',
    name: l('Série dégressive', 'Drop set'),
    short: l('Lourd, puis plus léger, sans t’arrêter.', 'Heavy, then lighter, without stopping.'),
    goals: ['muscle', 'endurance'],
    why: l('Prendre du muscle : tu commences lourd et tu atteins l’échec plusieurs fois dans la même série.', 'Building muscle: you start heavy and reach failure several times in one set.'),
    what: l('Tu continues la série avec moins de poids quand tu n’en peux plus.', 'You carry on the set with less weight once you cannot do more.'),
    how: l('À l’échec, retire environ 20 % et repars tout de suite, sans repos. Une ou deux baisses, pas plus.', 'At failure, take off about 20% and go again right away, with no rest. One or two drops, no more.'),
    when: l('Sur la dernière série d’un exercice. Pratique avec des machines, des haltères, ou des pompes en passant sur les genoux.', 'On the last set of an exercise. Handy with machines, dumbbells, or push-ups by dropping to your knees.'),
    careful: l('Fatigue beaucoup : garde-la pour un ou deux exercices par séance.', 'Very tiring: keep it for one or two exercises per session.'),
    note: l('Dégressive : à l’échec, baisse de 20 % et repars sans repos.', 'Drop set: at failure, take off 20% and go again without rest.'),
  },
  {
    id: 'rest_pause', kind: 'sets',
    name: l('Repos-pause', 'Rest-pause'),
    short: l('Une mini-pause, puis une ou deux de plus.', 'A tiny break, then one or two more.'),
    goals: ['strength', 'muscle'],
    why: l('Gagner en force : tu fais plus de répétitions avec une charge lourde que dans une série normale.', 'Getting stronger: you do more reps with a heavy load than in a normal set.'),
    what: l('Une très courte pause en fin de série pour gratter une ou deux répétitions.', 'A very short pause at the end of a set to squeeze out one or two more reps.'),
    how: l('À l’échec, repose la charge 10 à 15 secondes, puis refais une ou deux répétitions.', 'At failure, put the weight down for 10 to 15 seconds, then do one or two more reps.'),
    when: l('Sur la dernière série. Très utile pour progresser aux tractions quand on débute.', 'On the last set. Very useful for improving at pull-ups when you start.'),
    careful: l('Évite sur les soulevés de terre et les squats lourds : le dos lâche avant les muscles.', 'Avoid it on heavy deadlifts and squats: your back gives out before your muscles.'),
    note: l('Repos-pause : à l’échec, pose 10 à 15 s, puis refais 1 ou 2 répétitions.', 'Rest-pause: at failure, rest 10 to 15 s, then do 1 or 2 more reps.'),
  },
  {
    id: 'pre', kind: 'partner',
    name: l('Pré-fatigue', 'Pre-fatigue'),
    short: l('Un petit exercice d’abord, pour bien sentir le muscle.', 'A small exercise first, to really feel the muscle.'),
    goals: ['feel', 'muscle'],
    why: l('Apprendre à sentir un muscle que tu n’arrives pas à faire travailler. Pas faite pour battre tes charges.', 'Learning to feel a muscle you struggle to use. Not meant for lifting your heaviest.'),
    what: l('Un exercice d’isolation juste avant l’exercice de base, pour mieux sentir le muscle visé.', 'An isolation exercise right before the compound one, to feel the target muscle better.'),
    how: l('Fais l’isolation en t’arrêtant 2 ou 3 répétitions avant l’échec, puis enchaîne le mouvement de base sans repos.', 'Do the isolation move, stop 2 or 3 reps short of failure, then go straight into the compound move.'),
    when: l('Surtout pour les petits muscles : arrière d’épaule avant un rowing, biceps, triceps.', 'Mostly for small muscles: rear delts before rowing, biceps, triceps.'),
    careful: l('Moins intéressante pour les pectoraux, le dos et les cuisses : les muscles qui aident prennent le relais, et tu soulèves moins lourd.', 'Less useful for chest, back and thighs: the helping muscles take over, and you lift less.'),
    note: l('Pré-fatigue : arrête-toi 2 ou 3 répétitions avant l’échec, puis enchaîne.', 'Pre-fatigue: stop 2 or 3 reps short of failure, then move on.'),
  },
  {
    id: 'post', kind: 'partner',
    name: l('Post-fatigue', 'Post-fatigue'),
    short: l('Le gros exercice d’abord, un petit pour finir.', 'The big exercise first, a small one to finish.'),
    goals: ['muscle'],
    why: l('Prendre du muscle : tu profites d’abord du lourd, puis tu épuises le muscle visé jusqu’au bout.', 'Building muscle: you get the heavy work first, then fully exhaust the target muscle.'),
    what: l('L’inverse : l’exercice de base lourd d’abord, puis l’isolation pour finir le muscle.', 'The other way round: the heavy compound first, then isolation to finish the muscle.'),
    how: l('Termine ta série lourde, puis enchaîne tout de suite une isolation plus légère du même muscle.', 'Finish your heavy set, then go straight into a lighter isolation move for the same muscle.'),
    when: l('Pour un muscle en retard : développé couché puis écartés, presse puis extensions, rowing puis élévations buste penché.', 'For a lagging muscle: bench press then flyes, leg press then extensions, rows then bent-over raises.'),
    careful: l('Prévois des charges légères sur l’isolation : le muscle est déjà fatigué.', 'Go light on the isolation move: the muscle is already tired.'),
    note: l('Post-fatigue : enchaîne sans repos après l’exercice de base.', 'Post-fatigue: go straight in after the compound exercise.'),
  },
  {
    id: 'antagonist', kind: 'partner',
    name: l('Superset', 'Superset'),
    short: l('Deux muscles opposés à la suite : tu gagnes du temps.', 'Two opposite muscles back to back: you save time.'),
    easy: true,
    goals: ['time', 'endurance'],
    why: l('Gagner du temps sans perdre de travail, et améliorer un peu ton endurance.', 'Saving time without losing work, and improving your endurance a little.'),
    what: l('Deux muscles opposés à la suite : l’un récupère pendant que l’autre travaille.', 'Two opposite muscles back to back: one recovers while the other works.'),
    how: l('Une série de chaque, sans repos entre les deux, puis tu souffles.', 'One set of each with no rest in between, then take a break.'),
    when: l('Pour gagner du temps : biceps et triceps, pectoraux et dos, avant et arrière de la cuisse.', 'To save time: biceps and triceps, chest and back, front and back of the thigh.'),
    careful: l('Le cœur travaille plus : tes charges baissent un peu, c’est normal.', 'Your heart works harder: your weights drop a bit, that is normal.'),
  },
  {
    id: 'hundred', kind: 'sets',
    name: l('Série de 100', 'Set of 100'),
    short: l('Très léger et très long : 100 répétitions.', 'Very light and very long: 100 reps.'),
    goals: ['endurance', 'recovery'],
    why: l('Réveiller un point faible : plus de sang dans le muscle, plus d’endurance, une meilleure récupération. Pas faite pour la force.', 'Waking up a weak point: more blood in the muscle, more endurance, better recovery. Not meant for strength.'),
    what: l('Une seule série très longue et légère, pour faire venir le sang dans un muscle en retard.', 'A single very long, light set to bring blood to a lagging muscle.'),
    how: l('Choisis une charge très légère. Enchaîne 100 répétitions, avec quelques secondes de pause si besoin.', 'Pick a very light load. Do 100 reps, with a few seconds of rest if needed.'),
    when: l('En fin de séance, pour un muscle que tu n’as pas travaillé ce jour-là et que tu ne travailleras pas le lendemain. En isolation, plutôt à la machine ou à la poulie.', 'At the end of a session, for a muscle you did not train that day and will not train the next. Isolation moves, ideally on a machine or cable.'),
    careful: l('Une seule série suffit. Si l’articulation chauffe, arrête.', 'One set is enough. If the joint heats up, stop.'),
    note: l('Série de 100 : très léger, quelques secondes de pause si besoin.', 'Set of 100: very light, a few seconds of rest if needed.'),
  },
  {
    id: 'super_slow', kind: 'sets',
    name: l('Super-lent', 'Super slow'),
    short: l('10 secondes pour monter, sans élan.', '10 seconds on the way up, no momentum.'),
    easy: true,
    goals: ['feel'],
    why: l('Mieux sentir et contrôler un muscle, sans élan. Un outil d’apprentissage plus que de force.', 'Feeling and controlling a muscle better, without momentum. A learning tool more than a strength one.'),
    what: l('Tu montes la charge très lentement pour que le muscle travaille sans élan.', 'You lift the load very slowly so the muscle works without momentum.'),
    how: l('Compte 10 secondes pour monter, avec de petits arrêts, puis redescends vite mais sous contrôle. 3 à 5 répétitions.', 'Take 10 seconds on the way up with short stops, then lower quickly but under control. 3 to 5 reps.'),
    when: l('Pour apprendre à sentir un muscle, d’abord à la machine ou en isolation. Au plus un tiers de tes séances, deux tiers pour un point faible.', 'To learn to feel a muscle, first on machines or isolation moves. A third of your sessions at most, two thirds for a weak point.'),
    careful: l('Baisse nettement la charge, et ne bloque pas ta respiration.', 'Cut the load clearly, and do not hold your breath.'),
    note: l('Super-lent : 10 s pour monter, redescente rapide mais contrôlée.', 'Super slow: 10 s on the way up, quick but controlled on the way down.'),
  },
  {
    id: 'negatives', kind: 'note',
    name: l('Descente freinée', 'Slow descent'),
    short: l('Tu retiens le poids pendant la descente.', 'You hold the weight back on the way down.'),
    goals: ['muscle', 'strength'],
    why: l('Prendre du muscle et de la force : la descente freinée est la partie qui fait le plus progresser.', 'Building muscle and strength: the slow descent is the part that drives the most progress.'),
    what: l('Tu freines la descente, là où le muscle est le plus fort.', 'You brake the way down, where the muscle is strongest.'),
    how: l('Freine un peu plus à chaque répétition. Termine la série sur une descente la plus lente possible.', 'Brake a little more with each rep. Finish the set on the slowest descent you can.'),
    when: l('Aux tractions : monte avec une chaise, puis redescends lentement. Très efficace pour réussir ses premières.', 'On pull-ups: step up with a chair, then lower slowly. Very effective for getting your first ones.'),
    careful: l('Donne de grosses courbatures : compte plus de repos avant de retravailler ce muscle.', 'Causes strong soreness: allow more rest before training that muscle again.'),
    note: l('Négatives : freine la descente de plus en plus, finis sur une descente très lente.', 'Negatives: brake the descent more and more, finish on a very slow one.'),
  },
  {
    id: 'unilateral', kind: 'note',
    name: l('Un côté à la fois', 'One side at a time'),
    short: l('Un bras ou une jambe après l’autre.', 'One arm or one leg after the other.'),
    easy: true,
    goals: ['feel', 'strength'],
    why: l('Mieux se concentrer sur un muscle en retard. Chaque côté pousse aussi un peu plus fort que les deux ensemble.', 'Focusing better on a lagging muscle. Each side also pushes a bit harder than both together.'),
    what: l('Un bras ou une jambe après l’autre, pour mieux se concentrer et corriger une différence.', 'One arm or leg at a time, to focus better and fix a difference between sides.'),
    how: l('Commence par le côté le plus faible, puis fais le même nombre de répétitions de l’autre côté.', 'Start with your weaker side, then match the number of reps on the other side.'),
    when: l('En isolation, sur machine, poulie ou haltère.', 'On isolation moves with a machine, cable or dumbbell.'),
    careful: l('Garde le buste droit : ne te tords pas pour finir.', 'Keep your torso straight: do not twist to finish.'),
    note: l('Un côté à la fois, le plus faible d’abord.', 'One side at a time, weaker side first.'),
  },
  {
    id: 'tension', kind: 'note',
    name: l('Tension continue', 'Continuous tension'),
    short: l('Le muscle ne se relâche jamais, et ça brûle.', 'The muscle never relaxes, and it burns.'),
    easy: true,
    goals: ['muscle', 'endurance'],
    why: l('Prendre du muscle avec des charges modérées : le muscle travaille sans pause et finit par brûler.', 'Building muscle with moderate loads: the muscle works without a break until it burns.'),
    what: l('Le muscle ne se relâche jamais pendant la série.', 'The muscle never relaxes during the set.'),
    how: l('Ne tends pas complètement le bras ou la jambe et ne laisse pas la charge se poser entre les répétitions.', 'Do not fully straighten your arm or leg, and do not let the weight rest between reps.'),
    when: l('Avec des charges modérées et des séries longues. Ménage les articulations.', 'With moderate loads and long sets. Easy on your joints.'),
    careful: l('Ça brûle vite : normal. Continue de respirer.', 'It burns quickly, which is normal. Keep breathing.'),
    note: l('Tension continue : ne relâche jamais le muscle entre les répétitions.', 'Continuous tension: never relax the muscle between reps.'),
  },
  {
    id: 'stop_go', kind: 'note',
    name: l('Stop and go', 'Stop and go'),
    short: l('Une seconde d’arrêt en bas, puis tu repars.', 'A one-second stop at the bottom, then go.'),
    goals: ['strength'],
    why: l('Gagner en force au départ du mouvement, là où tu ne peux plus compter sur l’élan. Utile aussi pour les sprints.', 'Getting stronger off the start, where momentum no longer helps. Useful for sprinting too.'),
    what: l('Un arrêt en bas du mouvement qui supprime le rebond.', 'A stop at the bottom that removes the bounce.'),
    how: l('Marque une seconde d’arrêt en bas, sans relâcher, puis repars franchement.', 'Pause for one second at the bottom without relaxing, then drive up.'),
    when: l('Pour gagner en force au départ du mouvement : développé couché, squat sur boîte, tirages.', 'To get stronger off the bottom: bench press, box squat, rows.'),
    careful: l('Baisse un peu la charge et garde le dos gainé pendant l’arrêt.', 'Lower the load a bit and keep your back tight during the pause.'),
    note: l('Stop and go : une seconde d’arrêt en bas, sans relâcher.', 'Stop and go: pause for one second at the bottom, without relaxing.'),
  },
  {
    id: 'circuit', kind: 'info',
    name: l('Circuit', 'Circuit'),
    short: l('Plusieurs exercices à la suite, sans pause.', 'Several exercises in a row, no break.'),
    easy: true,
    goals: ['endurance', 'time'],
    why: l('Travailler l’endurance et le souffle en peu de temps, tout en gardant de la force.', 'Training endurance and cardio in little time while keeping some strength.'),
    what: l('Plusieurs exercices à la suite, sans repos, pour travailler tout le corps en peu de temps.', 'Several exercises in a row with no rest, to train your whole body in little time.'),
    how: l('Enchaîne une série de chaque, souffle une à deux minutes, puis recommence. Dans djym : menu d’un exercice, puis « Superset avec l’exercice suivant ».', 'Do one set of each, breathe for one to two minutes, then start again. In djym: exercise menu, then “Superset with next exercise”.'),
    when: l('Peu de temps, ou envie de travailler aussi le souffle.', 'When you are short on time or want to work your cardio too.'),
    careful: l('Pas la meilleure méthode si ton seul but est de prendre du muscle.', 'Not the best method if building muscle is your only goal.'),
  },
] as const satisfies Technique[];

export type TechniqueId = (typeof TECHNIQUES)[number]['id'];
export type PartnerTechnique = 'pre' | 'post' | 'antagonist';

const byId = new Map<string, Technique>(TECHNIQUES.map((x) => [x.id, x]));
export const techniqueById = (id: TechniqueId): Technique => byId.get(id) as Technique;

/** Techniques applicables à un exercice : rien pour le cardio, ni pour les durées (gainage). */
export function techniquesFor(tracking: Tracking): Technique[] {
  if (tracking !== 'weight_reps' && tracking !== 'reps') return [];
  return (TECHNIQUES as readonly Technique[]).filter((x) => x.kind !== 'info');
}

type SetLike = { type: SetType; values: Values; done?: boolean };

const MAX_NOTE = 500;
function withNote(notes: string, note: string): string {
  if (notes.includes(note)) return notes;
  return (notes.trim() ? `${notes.trim()}\n${note}` : note).slice(0, MAX_NOTE);
}

/**
 * Applique une technique aux séries et à la note d'un exercice. Sans effet sur les séries déjà validées.
 * Appliquée deux fois, elle ne double rien.
 */
export function applyTechnique<S extends SetLike>(
  id: TechniqueId,
  ex: { sets: S[]; notes: string; equipment: string; tracking: Tracking },
  lang: 'fr' | 'en',
  make: (type: SetType, values: Values) => S,
): { sets: S[]; notes: string; reps?: number } {
  const tech = techniqueById(id);
  const notes = tech.note ? withNote(ex.notes, tech.note[lang]) : ex.notes;
  const already = notes === ex.notes;
  let sets = ex.sets;
  let reps: number | undefined;

  const lastWork = ex.sets.findLast((s) => s.type === 'normal' || s.type === 'failure');
  const weight = ex.tracking === 'weight_reps' ? parseNumber(lastWork?.values.weight) : null;
  const scaled = (factor: number): Values => {
    if (!weight) return lastWork?.values.weight === '0' ? { weight: '0' } : {};
    const step = weightStep(ex.equipment);
    return { weight: String(Math.round(Math.max(step, Math.round((weight * factor) / step) * step) * 100) / 100) };
  };

  if (id === 'drop' && !ex.sets.some((s) => s.type === 'drop'))
    sets = [...ex.sets, make('drop', scaled(0.8)), make('drop', scaled(0.64))];
  if (id === 'rest_pause') {
    const at = ex.sets.findLastIndex((s) => s.type === 'normal' && !s.done);
    if (at >= 0 && !already) sets = ex.sets.map((s, i) => (i === at ? { ...s, type: 'failure' as const } : s));
  }
  if (id === 'hundred' && !ex.sets.some((s) => s.values.reps === '100'))
    sets = [...ex.sets, make('normal', { ...scaled(0.3), reps: '100' })];
  if (id === 'super_slow') {
    reps = 4;
    sets = ex.sets.map((s) => (s.done || s.type === 'warmup' ? s : { ...s, values: { ...s.values, reps: '4' } }));
  }
  return { sets, notes, reps };
}

/** Exercice à enchaîner : lequel, et s'il se place avant ou après. */
export type Partner = { exercise: LibraryExercise; place: 'before' | 'after' };

const MAX_PARTNERS = 5;

export function partnersFor(
  id: PartnerTechnique,
  ex: LibraryExercise,
  library: LibraryExercise[],
  equipment: Equipment | null | undefined,
  marks: MorphoMarks,
  used: ReadonlySet<string>,
): Partner[] {
  const zone = zoneOf(ex);
  if (!zone) return [];
  const compound = isCompoundExercise(ex);
  let kind: 'compound' | 'isolation';
  let place: Partner['place'];
  let target: Zone | undefined = zone;
  if (id === 'antagonist') {
    target = ANTAGONIST[zone];
    kind = compound ? 'compound' : 'isolation';
    place = 'after';
  } else {
    kind = compound ? 'isolation' : 'compound';
    // pré-fatigue : l'isolation d'abord ; post-fatigue : le mouvement de base d'abord
    place = (id === 'pre') === compound ? 'before' : 'after';
  }
  if (!target) return [];
  const pool = picksFor(target, kind, library, equipment);
  const list = pool.length || id !== 'antagonist' ? pool : picksFor(target, 'isolation', library, equipment);
  return list
    .filter((e) => e.id !== ex.id && !used.has(e.id) && !(e.slug && marks.caution.has(e.slug)))
    .slice(0, MAX_PARTNERS)
    .map((exercise) => ({ exercise, place }));
}
