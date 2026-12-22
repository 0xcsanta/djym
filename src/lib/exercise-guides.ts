/**
 * Fiches d'exercices : comment faire, respiration, tête, erreurs fréquentes et risques.
 * Chaque exercice de la bibliothèque est rangé dans un type de mouvement (d'après son slug et son muscle),
 * et c'est le type de mouvement qui porte les conseils. Textes écrits pour djym, sans réseau ni IA.
 */
import type { LibraryExercise } from '@/lib/exercises';

export type L = { fr: string; en: string };
const l = (fr: string, en: string): L => ({ fr, en });

// --- respiration et tête : quelques consignes partagées -----------------------------------------

const BREATH = {
  heavy: l(
    'Inspire avant de démarrer, souffle en finissant l’effort. Si c’est très lourd, un blocage très bref au moment le plus dur aide à garder le dos solide. Jamais de longue apnée, et n’inspire pas à cet instant.',
    'Breathe in before you start, breathe out as you finish the effort. On very heavy reps, a very short hold at the hardest point helps keep your back solid. Never hold for long, and do not breathe in at that moment.',
  ),
  light: l(
    'Souffle pendant l’effort, inspire au retour. Ne bloque pas ta respiration, surtout sur les séries longues.',
    'Breathe out during the effort, in on the way back. Do not hold your breath, especially on long sets.',
  ),
  pull: l(
    'Inspire bras tendus, puis souffle en finissant de tirer.',
    'Breathe in with your arms straight, then breathe out as you finish the pull.',
  ),
  abs: l(
    'Souffle pendant la contraction : vider l’air aide les abdos à travailler. Inspire au retour.',
    'Breathe out as you contract: emptying your lungs helps your abs work. Breathe in on the way back.',
  ),
  open: l(
    'Inspire à fond pendant la descente pour ouvrir la cage thoracique, souffle en remontant.',
    'Breathe in deeply on the way down to open your rib cage, breathe out on the way up.',
  ),
  hold: l(
    'Respire par petites respirations régulières. Ne bloque jamais ton souffle pendant la tenue.',
    'Take small, regular breaths. Never hold your breath during the hold.',
  ),
  burst: l(
    'Prends ton air avant l’élan, souffle au moment de l’explosion, puis reprends ton souffle avant de recommencer.',
    'Take your breath before the drive, breathe out as you explode, then breathe again before the next rep.',
  ),
  cardio: l(
    'Respire régulièrement, par le nez et la bouche. À allure facile, tu dois pouvoir dire une phrase entière.',
    'Breathe steadily through your nose and mouth. At an easy pace, you should be able to say a full sentence.',
  ),
} as const;

const HEAD = {
  bench: l(
    'Tête posée et immobile. Ne la décolle pas et ne la tourne pas pendant la série.',
    'Head resting and still. Do not lift it or turn it during the set.',
  ),
  ahead: l(
    'Tête droite et immobile, regard devant toi. Ne la tourne pas sur le côté, même pour te voir dans le miroir.',
    'Head straight and still, eyes ahead. Do not turn it sideways, even to look in the mirror.',
  ),
  up: l(
    'Regard devant toi ou très légèrement vers le haut : cela aide à garder le dos plat. Ne tourne jamais la tête.',
    'Eyes ahead or very slightly up: it helps you keep a flat back. Never turn your head.',
  ),
  abs: l(
    'Regarde tes abdos, menton un peu rentré. La tête suit le buste, tes mains ne tirent pas dessus.',
    'Look at your abs, chin slightly tucked. Your head follows your torso, your hands never pull on it.',
  ),
  down: l(
    'Menton légèrement vers la poitrine, regard vers le bas. Relever la tête peut donner des fourmillements dans les mains.',
    'Chin slightly toward your chest, eyes down. Lifting your head can cause tingling in your hands.',
  ),
  floor: l(
    'Regarde le sol, la nuque dans la ligne du dos.',
    'Look at the floor, neck in line with your back.',
  ),
} as const;

type Breath = keyof typeof BREATH;
type Head = keyof typeof HEAD;

export type Guide = { how: L; breath: L; head: L; mistakes: L[]; risk: L };

const g = (breath: Breath, head: Head, how: L, mistakes: L[], risk: L): Guide => ({
  how,
  breath: BREATH[breath],
  head: HEAD[head],
  mistakes,
  risk,
});

// --- conseils par type de mouvement -------------------------------------------------------------

const GUIDES = {
  // jambes
  squat: g(
    'heavy', 'up',
    l(
      'Pieds à peu près à la largeur des épaules, un peu ouverts. Descends lentement en reculant les fesses, dos plat, puis pousse le sol avec tout le pied.',
      'Feet about shoulder-width apart, slightly turned out. Lower slowly while sitting back, back flat, then push the floor with your whole foot.',
    ),
    [
      l('Arrondir le bas du dos en bas du mouvement', 'Rounding your lower back at the bottom'),
      l('Laisser les genoux rentrer vers l’intérieur', 'Letting your knees cave in'),
      l('Décoller les talons : mets une petite cale si tes chevilles sont raides', 'Lifting your heels: use a small wedge if your ankles are stiff'),
    ],
    l(
      'Le bas du dos et les genoux encaissent. Descends seulement aussi bas que ton dos reste plat : avec de longues cuisses, c’est souvent moins bas.',
      'Your lower back and knees take the load. Only go as low as your back stays flat: with long thighs, that is often higher.',
    ),
  ),
  front_squat: g(
    'heavy', 'ahead',
    l(
      'La charge est devant toi : garde le buste droit et les coudes hauts. Descends entre tes jambes, lentement, puis remonte sans basculer en avant.',
      'The load sits in front: keep your torso upright and elbows high. Sink between your legs slowly, then stand up without tipping forward.',
    ),
    [
      l('Baisser les coudes : la charge t’entraîne vers l’avant', 'Dropping your elbows: the load pulls you forward'),
      l('Descendre trop vite', 'Going down too fast'),
      l('Prendre aussi lourd qu’au squat classique', 'Loading it as heavy as a regular squat'),
    ],
    l('Les poignets et les genoux travaillent beaucoup. Commence léger le temps de trouver l’équilibre.', 'Wrists and knees work hard. Start light while you find your balance.'),
  ),
  box_squat: g(
    'heavy', 'up',
    l(
      'Recule les fesses et pose-toi en douceur sur le support, sans relâcher le dos. Remonte aussitôt, ou après une à deux secondes assis.',
      'Push your hips back and touch the box gently without relaxing your back. Stand up right away, or after one to two seconds seated.',
    ),
    [
      l('Se laisser tomber sur le support', 'Dropping onto the box'),
      l('Balancer le buste pour repartir', 'Rocking your torso to get up'),
    ],
    l('Un choc sur le support remonte directement dans la colonne. Contrôle toute la descente.', 'Hitting the box sends the shock straight up your spine. Control the whole way down.'),
  ),
  machine_squat: g(
    'heavy', 'bench',
    l(
      'Cale tout le dos contre l’appui, pieds un peu en avant. Descends lentement, puis pousse sans claquer les genoux en haut.',
      'Press your whole back into the pad, feet slightly forward. Lower slowly, then push without snapping your knees straight.',
    ),
    [
      l('Décoller le bas du dos de l’appui', 'Letting your lower back come off the pad'),
      l('Placer les pieds trop en arrière : les genoux forcent', 'Placing your feet too far back: your knees take over'),
      l('Verrouiller les genoux d’un coup sec', 'Locking your knees sharply'),
    ],
    l('La machine guide le mouvement, on charge donc vite trop lourd pour les genoux.', 'The machine guides the path, so it is easy to load more than your knees can handle.'),
  ),
  leg_press: g(
    'heavy', 'bench',
    l(
      'Fesses et dos bien collés au siège. Laisse venir le plateau lentement, puis pousse avec tout le pied. Pieds hauts : plus de fessiers et d’ischios. Pieds bas : plus de quadriceps.',
      'Hips and back pressed into the seat. Let the platform come down slowly, then push with your whole foot. Feet high: more glutes and hamstrings. Feet low: more quads.',
    ),
    [
      l('Descendre si bas que les fesses se décollent', 'Going so low that your hips lift off'),
      l('Rebondir en bas', 'Bouncing at the bottom'),
      l('Verrouiller les genoux en haut', 'Locking your knees at the top'),
    ],
    l('Quand les fesses se décollent, le bas du dos s’arrondit sous la charge : c’est là qu’on se blesse.', 'When your hips lift, your lower back rounds under load: that is how people get hurt.'),
  ),
  lunge: g(
    'light', 'ahead',
    l(
      'Un pied devant, un pied derrière, buste droit. Descends à la verticale puis repousse avec le pied avant. Un grand pas vise les fessiers, un petit pas les quadriceps.',
      'One foot forward, one back, torso upright. Lower straight down, then push through the front foot. A long step targets the glutes, a short one the quads.',
    ),
    [
      l('Laisser le genou avant rentrer vers l’intérieur', 'Letting the front knee cave in'),
      l('Cogner le genou arrière au sol', 'Banging the back knee on the floor'),
      l('Partir lourd avant d’être stable', 'Going heavy before you are stable'),
    ],
    l('Le genou avant supporte presque tout. Un pas trop court et une descente rapide l’irritent.', 'The front knee takes most of the load. A short step and a fast descent irritate it.'),
  ),
  step_up: g(
    'light', 'ahead',
    l(
      'Pose tout le pied sur un support stable. Monte en poussant avec cette jambe, puis redescends lentement en la gardant sous contrôle.',
      'Place your whole foot on a stable step. Push up with that leg, then come down slowly under control.',
    ),
    [
      l('Prendre son élan avec la jambe au sol', 'Pushing off with the leg on the floor'),
      l('Choisir un support trop haut', 'Using a step that is too high'),
    ],
    l('Vérifie que le support ne bouge pas : une chute avec des poids fait mal.', 'Check that the step cannot move: falling with weights hurts.'),
  ),
  pistol: g(
    'light', 'ahead',
    l(
      'Sur une jambe, descends lentement en reculant les fesses, l’autre jambe devant toi. Tiens-toi à un support ou vise une chaise au début.',
      'On one leg, lower slowly while sitting back, the other leg in front. Hold a support or aim for a chair at first.',
    ),
    [
      l('Se laisser tomber sur la fin', 'Dropping at the end'),
      l('Tordre le bassin pour remonter', 'Twisting your hips to stand up'),
    ],
    l('Le genou porte tout ton poids très plié. Avance par étapes, de plus en plus bas.', 'Your knee carries your full weight while deeply bent. Progress in stages, a little lower each time.'),
  ),
  sissy: g(
    'light', 'ahead',
    l(
      'Tiens-toi à un support. Avance les genoux en laissant partir le buste en arrière, corps droit des genoux aux épaules, puis remonte avec les cuisses.',
      'Hold a support. Move your knees forward while leaning back, body straight from knees to shoulders, then come up with your thighs.',
    ),
    [l('Descendre trop bas dès les premières séances', 'Going too low in your first sessions'), l('Ajouter du poids trop tôt', 'Adding weight too soon')],
    l('C’est l’un des exercices les plus durs pour les genoux. Évite-le si les tiens sont sensibles.', 'One of the hardest exercises on the knees. Avoid it if yours are sensitive.'),
  ),
  leg_extension: g(
    'light', 'bench',
    l(
      'Dos calé, tends les jambes sans à-coup, serre les cuisses deux secondes, puis redescends lentement. Des séries longues et légères conviennent mieux.',
      'Back supported, straighten your legs smoothly, squeeze your thighs for two seconds, then lower slowly. Long, light sets work best.',
    ),
    [
      l('Lancer la charge d’un coup', 'Throwing the weight up'),
      l('Prendre trop lourd', 'Going too heavy'),
      l('Compter seulement là-dessus pour grossir des cuisses', 'Relying only on this to build your thighs'),
    ],
    l('Le genou est dans une position fragile, sans l’aide des ischios. Au moindre inconfort, allège ou change d’exercice.', 'The knee is in a fragile position without help from the hamstrings. At the slightest discomfort, go lighter or switch.'),
  ),
  leg_curl: g(
    'light', 'bench',
    l(
      'Bassin collé à l’appui, ramène les talons vers les fesses, serre une seconde, puis reviens lentement sans relâcher à la fin.',
      'Hips pressed into the pad, bring your heels toward your glutes, squeeze for a second, then return slowly without relaxing at the end.',
    ),
    [
      l('Décoller les hanches pour finir la répétition', 'Lifting your hips to finish the rep'),
      l('Laisser la charge te tendre les jambes d’un coup', 'Letting the weight snap your legs straight'),
    ],
    l('Les ischios se blessent surtout étirés sous une charge lourde : le début du mouvement doit rester doux.', 'Hamstrings mostly get injured when stretched under a heavy load: keep the start of the rep smooth.'),
  ),
  nordic: g(
    'light', 'ahead',
    l(
      'Chevilles bloquées, corps droit des genoux à la tête. Freine la descente le plus longtemps possible, puis aide-toi des mains pour remonter.',
      'Ankles locked, body straight from knees to head. Brake the descent as long as you can, then use your hands to come back up.',
    ),
    [l('Plier les hanches pour tricher', 'Bending at the hips to cheat'), l('Tomber sans freiner', 'Falling without braking')],
    l('Très dur pour les ischios : deux ou trois répétitions suffisent au début.', 'Very hard on the hamstrings: two or three reps are enough at first.'),
  ),
  deadlift: g(
    'heavy', 'up',
    l(
      'Barre contre les tibias, dos plat, épaules en arrière, ventre serré. Pousse le sol avec les jambes et garde la charge près du corps tout du long.',
      'Bar against your shins, back flat, shoulders back, core tight. Push the floor away with your legs and keep the load close to your body throughout.',
    ),
    [
      l('Arrondir le dos, surtout au décollage', 'Rounding your back, especially off the floor'),
      l('Laisser la barre s’éloigner des jambes', 'Letting the bar drift away from your legs'),
      l('Se pencher en arrière en haut', 'Leaning back at the top'),
    ],
    l(
      'C’est le mouvement qui charge le plus les lombaires. Arrête la série dès que le dos s’arrondit. En prise mixte (une main de chaque côté), change de main régulièrement et garde les bras tendus.',
      'This is the lift that loads your lower back the most. Stop the set as soon as your back rounds. With a mixed grip, switch hands regularly and keep your arms straight.',
    ),
  ),
  stiff_leg: g(
    'heavy', 'up',
    l(
      'Jambes presque tendues, dos plat. Recule les fesses et laisse glisser la charge le long des cuisses, puis remonte en serrant les fessiers.',
      'Legs almost straight, back flat. Push your hips back and slide the load down your thighs, then stand up by squeezing your glutes.',
    ),
    [
      l('Arrondir le dos pour descendre plus bas', 'Rounding your back to go lower'),
      l('Se pencher au lieu de reculer les fesses', 'Bending over instead of pushing your hips back'),
      l('Rebondir en bas', 'Bouncing at the bottom'),
    ],
    l('Les ischios sont étirés sous la charge et les lombaires tiennent le dos. Arrête la descente là où ton dos commence à bouger.', 'Your hamstrings stretch under load and your lower back holds the spine. Stop where your back starts to move.'),
  ),
  good_morning: g(
    'heavy', 'up',
    l(
      'Charge sur le haut du dos, genoux un peu pliés. Recule les fesses en penchant le buste, dos plat, puis redresse-toi avec les fessiers.',
      'Load on your upper back, knees slightly bent. Push your hips back as you lean forward, back flat, then stand up with your glutes.',
    ),
    [l('Arrondir le dos', 'Rounding your back'), l('Charger lourd', 'Going heavy'), l('Descendre vite', 'Lowering fast')],
    l('La charge est loin des hanches : un petit poids pèse déjà beaucoup sur le bas du dos. Reste léger.', 'The load is far from your hips: even a small weight is a lot for your lower back. Stay light.'),
  ),
  pull_through: g(
    'light', 'up',
    l(
      'Dos à la poulie ou à l’élastique, prise entre les jambes. Recule les fesses, dos plat, puis avance les hanches en serrant les fessiers.',
      'Back to the cable or band, handle between your legs. Push your hips back with a flat back, then drive your hips forward and squeeze your glutes.',
    ),
    [l('Tirer avec les bras', 'Pulling with your arms'), l('Cambrer en fin de mouvement', 'Arching your back at the end')],
    l('Peu risqué si le dos reste plat. Garde de l’équilibre : la charge te tire vers l’arrière.', 'Low risk if your back stays flat. Mind your balance: the load pulls you backward.'),
  ),
  swing: g(
    'burst', 'ahead',
    l(
      'Dos plat, envoie la charge vers l’arrière entre les jambes, puis avance les hanches d’un coup sec. Les bras guident, les fessiers poussent.',
      'Back flat, hike the weight back between your legs, then snap your hips forward. Your arms guide, your glutes push.',
    ),
    [l('Soulever avec les épaules', 'Lifting with your shoulders'), l('Arrondir le dos quand la charge redescend', 'Rounding your back as the weight comes down')],
    l('Le bas du dos encaisse le retour de la charge. Arrête-toi dès que le geste devient brouillon.', 'Your lower back absorbs the weight coming back. Stop as soon as your form gets sloppy.'),
  ),
  bridge: g(
    'light', 'bench',
    l(
      'Pieds à plat près des fesses. Pousse dans les talons pour monter le bassin, serre les fessiers une à deux secondes, redescends lentement.',
      'Feet flat near your hips. Push through your heels to raise your hips, squeeze your glutes for one to two seconds, lower slowly.',
    ),
    [l('Cambrer le bas du dos pour monter plus haut', 'Arching your lower back to go higher'), l('Pousser avec la nuque', 'Pushing with your neck')],
    l('Si tu le sens dans le bas du dos, monte moins haut et rentre un peu le bassin. Mets une mousse sous la barre.', 'If you feel it in your lower back, go less high and tuck your pelvis slightly. Use a pad under the bar.'),
  ),
  hip_kickback: g(
    'light', 'floor',
    l(
      'Pousse la jambe vers l’arrière sans bouger le dos, serre le fessier en haut, puis reviens lentement.',
      'Push your leg back without moving your back, squeeze your glute at the top, then return slowly.',
    ),
    [l('Cambrer pour lever la jambe plus haut', 'Arching your back to lift the leg higher'), l('Balancer la jambe', 'Swinging your leg')],
    l('Le bassin doit rester fixe : si le dos se creuse, ce sont les lombaires qui forcent.', 'Your pelvis must stay still: if your back arches, your lower back takes over.'),
  ),
  hip_side: g(
    'light', 'ahead',
    l(
      'Écarte ou rapproche la jambe sans à-coup, marque une seconde en fin de mouvement, puis freine le retour. Travaille en séries longues.',
      'Move your leg out or in smoothly, pause for a second at the end, then control the return. Use long sets.',
    ),
    [l('Pencher le buste pour s’aider', 'Leaning your torso to help'), l('Partir d’un écart trop grand', 'Starting from too wide a stretch')],
    l('Les adducteurs se déchirent facilement quand on les étire en force. Échauffe-les et monte la charge doucement.', 'Adductors tear easily when stretched under force. Warm them up and add load slowly.'),
  ),
  hip_flexion: g(
    'light', 'ahead',
    l('Buste droit, monte le genou vers la poitrine contre la résistance, puis redescends lentement.', 'Torso upright, raise your knee toward your chest against the resistance, then lower slowly.'),
    [l('Se pencher en arrière', 'Leaning back'), l('Lâcher la jambe au retour', 'Letting your leg drop')],
    l('Garde le ventre serré : le muscle qui lève la cuisse tire aussi sur le bas du dos.', 'Keep your core tight: the muscle lifting your thigh also pulls on your lower back.'),
  ),
  back_extension: g(
    'light', 'up',
    l(
      'Hanches calées sur le support. Descends doucement, puis remonte jusqu’à aligner le buste et les jambes, sans aller plus loin.',
      'Hips set on the pad. Lower gently, then come up until your torso lines up with your legs, no further.',
    ),
    [l('Remonter en à-coup', 'Jerking your way up'), l('Se cambrer fort en haut', 'Over-arching at the top')],
    l('Bon pour renforcer les lombaires, à condition d’y aller lentement et sans douleur.', 'Great for a stronger lower back, as long as you go slowly and without pain.'),
  ),
  calf_standing: g(
    'light', 'ahead',
    l(
      'Avant du pied sur le bord d’un support. Descends le talon pour bien étirer, monte le plus haut possible, serre une seconde.',
      'Ball of your foot on the edge of a step. Lower your heel for a full stretch, rise as high as you can, squeeze for a second.',
    ),
    [l('Faire de petites répétitions rapides', 'Doing short, fast reps'), l('Plier les genoux pour s’aider', 'Bending your knees to help')],
    l('Garde le dos droit si la charge est sur les épaules, et n’étire pas le tendon d’Achille en rebondissant.', 'Keep your back straight if the load is on your shoulders, and do not bounce on your Achilles tendon.'),
  ),
  calf_seated: g(
    'light', 'ahead',
    l(
      'Genoux pliés, charge sur les cuisses près des genoux. Descends bien le talon, puis monte haut et serre une seconde. Le soléaire, muscle profond du mollet, fait l’essentiel.',
      'Knees bent, load on your thighs near your knees. Lower your heels fully, then rise high and squeeze for a second. The soleus, the deep calf muscle, does most of the work.',
    ),
    [l('Rebondir en bas', 'Bouncing at the bottom'), l('Couper l’amplitude', 'Cutting the range short')],
    l('Peu risqué. Protège tes cuisses avec une mousse si la barre appuie.', 'Low risk. Use a pad on your thighs if the bar digs in.'),
  ),
  tibialis: g(
    'light', 'ahead',
    l('Talons sur le support, lève la pointe des pieds le plus haut possible, puis redescends lentement.', 'Heels on the step, raise your toes as high as you can, then lower slowly.'),
    [l('Aller trop vite', 'Going too fast'), l('Charger trop lourd', 'Loading too heavy')],
    l('Tiens-toi à quelque chose : l’équilibre sur les talons est précaire.', 'Hold on to something: balancing on your heels is tricky.'),
  ),
  jump: g(
    'burst', 'ahead',
    l(
      'Fléchis un peu, saute, puis réceptionne-toi en douceur sur l’avant du pied, genoux souples. Privilégie la qualité : peu de répétitions, bien récupérées.',
      'Dip slightly, jump, then land softly on the balls of your feet with soft knees. Quality first: few reps, well rested.',
    ),
    [l('Atterrir jambes tendues', 'Landing with straight legs'), l('Continuer quand la fatigue s’installe', 'Carrying on once fatigue sets in')],
    l('Chaque réception multiplie ton poids sur les genoux et les chevilles. Sol souple, bonnes chaussures, muscles bien chauds.', 'Each landing multiplies your weight on knees and ankles. Soft floor, good shoes, warm muscles.'),
  ),
  sprint: g(
    'cardio', 'ahead',
    l('Pousse fort dans le sol, corps gainé, bras actifs. Récupère assez entre les passages pour garder de la vitesse.', 'Push hard into the ground, core tight, arms active. Rest enough between runs to keep your speed.'),
    [l('Démarrer à fond sans échauffement', 'Going all out without warming up'), l('Perdre le gainage avec la fatigue', 'Losing your core tension when tired')],
    l('Les ischios et les mollets se claquent surtout à froid. Monte l’allure par paliers.', 'Hamstrings and calves mostly tear when cold. Build up your pace in steps.'),
  ),

  // pectoraux
  bench: g(
    'heavy', 'bench',
    l(
      'Fesses et tête sur le banc, pieds fixes au sol, pouces autour de la barre. Descends lentement vers la poitrine, puis pousse sans décoller les fesses.',
      'Hips and head on the bench, feet planted, thumbs around the bar. Lower slowly to your chest, then press without lifting your hips.',
    ),
    [
      l('Faire rebondir la charge sur la poitrine', 'Bouncing the load off your chest'),
      l('Décoller les fesses ou bouger les pieds', 'Lifting your hips or moving your feet'),
      l('Écarter les coudes à fond, surtout avec de longs avant-bras', 'Flaring your elbows all the way, especially with long forearms'),
    ],
    l('L’avant des épaules est très étiré en bas. Lourd à la barre, fais-toi assurer. Si tes coudes tirent, ne les verrouille pas en haut.', 'The front of your shoulders is stretched hard at the bottom. When going heavy with a bar, use a spotter. If your elbows ache, do not lock them out.'),
  ),
  guillotine: g(
    'light', 'bench',
    l('Comme un développé couché, mais la barre descend vers le haut de la poitrine. Charge légère, descente très lente.', 'Like a bench press, but the bar comes down toward your upper chest. Light load, very slow descent.'),
    [l('Prendre sa charge de développé couché', 'Using your bench press weight'), l('Le faire seul', 'Doing it alone')],
    l('La barre passe au-dessus du cou et les épaules sont très sollicitées. Seulement léger, avec quelqu’un à côté ou des sécurités.', 'The bar travels over your neck and your shoulders work hard. Light only, with a spotter or safety pins.'),
  ),
  incline_press: g(
    'heavy', 'bench',
    l(
      'Banc peu incliné, 30 à 45 degrés. Descends vers le haut de la poitrine, épaules basses et en arrière, puis pousse droit au-dessus.',
      'Bench at a low incline, 30 to 45 degrees. Lower toward your upper chest, shoulders down and back, then press straight up.',
    ),
    [l('Trop incliner le banc : ce sont les épaules qui travaillent', 'Setting the bench too steep: your shoulders take over'), l('Cambrer fort pour soulever plus', 'Over-arching to lift more')],
    l('Les épaules aident beaucoup : échauffe-les bien et garde une charge plus légère qu’au développé couché.', 'Your shoulders help a lot: warm them up well and go lighter than on the flat bench.'),
  ),
  machine_press: g(
    'heavy', 'bench',
    l(
      'Règle le siège pour avoir les poignées à hauteur du milieu de la poitrine. Dos collé, pousse sans hausser les épaules, reviens lentement.',
      'Set the seat so the handles are level with mid-chest. Back against the pad, press without shrugging, return slowly.',
    ),
    [l('Mal régler le siège', 'Setting the seat wrong'), l('Laisser les plaques se reposer entre les répétitions', 'Letting the stack rest between reps')],
    l('Ne laisse pas les poignées reculer trop loin derrière toi : l’épaule est étirée sous la charge.', 'Do not let the handles travel too far behind you: your shoulder gets stretched under load.'),
  ),
  floor_press: g(
    'heavy', 'bench',
    l('Allongé au sol, descends jusqu’à poser les bras en douceur, marque un court arrêt, puis pousse.', 'Lying on the floor, lower until your arms touch gently, pause briefly, then press.'),
    [l('Cogner les coudes au sol', 'Banging your elbows on the floor'), l('Écarter trop les coudes', 'Flaring your elbows too much')],
    l('Le sol limite la descente, ce qui ménage les épaules. Attention seulement en prenant et en reposant les poids.', 'The floor limits the range, which is easier on your shoulders. Just take care when picking up and putting down the weights.'),
  ),
  pushup: g(
    'light', 'floor',
    l(
      'Corps gainé, droit des talons à la tête. Descends la poitrine entre les mains, puis pousse. Trop dur : mains surélevées ou genoux au sol.',
      'Body tight, straight from heels to head. Lower your chest between your hands, then push. Too hard: raise your hands or drop to your knees.',
    ),
    [l('Laisser tomber le bassin', 'Letting your hips sag'), l('Ne faire que la moitié du mouvement', 'Doing only half the movement'), l('Avancer la tête pour toucher le sol', 'Poking your head forward to reach the floor')],
    l('Si tes poignets tirent, tiens des poignées ou des haltères pour les garder droits.', 'If your wrists ache, hold handles or dumbbells to keep them straight.'),
  ),
  dips: g(
    'heavy', 'down',
    l(
      'Descends lentement, coudes vers l’arrière. Buste penché en avant : plus de pectoraux. Buste droit : plus de triceps. Remonte sans élan.',
      'Lower slowly, elbows pointing back. Leaning forward: more chest. Upright: more triceps. Come up without momentum.',
    ),
    [l('Descendre trop bas', 'Going too low'), l('Se balancer', 'Swinging'), l('Laisser les épaules remonter vers les oreilles', 'Letting your shoulders rise to your ears')],
    l('L’avant de l’épaule est très étiré en bas. Arrête la descente quand le bras est parallèle au sol.', 'The front of your shoulder is stretched hard at the bottom. Stop when your upper arm is parallel to the floor.'),
  ),
  fly: g(
    'light', 'bench',
    l('Coudes légèrement pliés et bloqués. Ouvre les bras lentement jusqu’à sentir l’étirement, puis referme comme pour enlacer un arbre.', 'Elbows slightly bent and fixed. Open your arms slowly until you feel a stretch, then close as if hugging a tree.'),
    [l('Prendre lourd', 'Going heavy'), l('Descendre plus bas que le banc', 'Going lower than the bench'), l('Transformer le geste en développé', 'Turning it into a press')],
    l('Bras ouverts, le poids tire très fort sur l’épaule et le biceps. Jamais lourd sur cet exercice.', 'With open arms, the weight pulls hard on your shoulder and biceps. Never go heavy on this one.'),
  ),
  cable_fly: g(
    'light', 'ahead',
    l('Coudes un peu pliés, rapproche les mains devant toi, serre les pectoraux une à deux secondes, puis reviens lentement.', 'Elbows slightly bent, bring your hands together in front of you, squeeze your chest for one to two seconds, then return slowly.'),
    [l('Laisser les bras partir loin en arrière', 'Letting your arms travel far back'), l('Pousser avec les épaules', 'Pushing with your shoulders')],
    l('Moins risqué que les écartés aux haltères, mais limite l’ouverture si l’avant de l’épaule tire.', 'Safer than dumbbell flyes, but limit the opening if the front of your shoulder pulls.'),
  ),
  pullover: g(
    'open', 'bench',
    l('Coudes un peu pliés, emmène la charge derrière la tête lentement, puis ramène-la au-dessus de toi sans plier davantage les bras.', 'Elbows slightly bent, take the load behind your head slowly, then bring it back above you without bending your arms more.'),
    [l('Descendre trop loin derrière', 'Going too far back'), l('Cambrer le bas du dos', 'Arching your lower back')],
    l('L’épaule est dans une position étirée fragile : charge modérée, et tiens bien le poids au-dessus de ton visage.', 'Your shoulder is in a fragile, stretched position: moderate load, and keep a firm grip above your face.'),
  ),
  isometric: g(
    'hold', 'ahead',
    l('Appuie fort et régulièrement, sans à-coup, en gardant la position. Monte en force sur les premières secondes.', 'Press hard and steadily, without jerking, while holding the position. Build up the force over the first seconds.'),
    [l('Bloquer sa respiration', 'Holding your breath'), l('Hausser les épaules', 'Shrugging your shoulders')],
    l('Pousser fort en apnée fait monter la tension. Continue de respirer.', 'Pushing hard while holding your breath raises blood pressure. Keep breathing.'),
  ),
  throw: g(
    'burst', 'ahead',
    l('Appuis solides, ventre serré. Lance avec tout le corps, des jambes jusqu’aux bras, et accompagne le geste jusqu’au bout.', 'Solid stance, core tight. Throw with your whole body, from legs to arms, and follow through.'),
    [l('Lancer seulement avec les bras', 'Throwing with your arms only'), l('Prendre un ballon trop lourd : le geste ralentit', 'Using a ball that is too heavy: the movement slows down')],
    l('Échauffe bien les épaules, et vérifie qu’il n’y a personne autour.', 'Warm up your shoulders well, and check that nobody is around.'),
  ),

  // épaules
  overhead_press: g(
    'heavy', 'ahead',
    l(
      'Ventre serré, coudes un peu en avant du corps. Pousse au-dessus de la tête, puis redescends sous contrôle. Un dossier aide à garder le dos en place.',
      'Core tight, elbows slightly in front of your body. Press overhead, then lower under control. A backrest helps keep your back in place.',
    ),
    [l('Se cambrer pour finir la répétition', 'Arching your back to finish the rep'), l('Pousser vers l’avant au lieu de la verticale', 'Pressing forward instead of straight up'), l('Descendre plus bas que ta souplesse le permet', 'Lowering further than your mobility allows')],
    l('Se cambrer écrase le bas du dos, et l’épaule n’aime pas forcer à froid. Fais toujours des séries légères avant.', 'Arching compresses your lower back, and shoulders dislike heavy work when cold. Always do lighter sets first.'),
  ),
  behind_neck: g(
    'heavy', 'ahead',
    l('Descends seulement jusqu’à hauteur des oreilles, lentement, puis pousse. Garde une charge modérée.', 'Lower only to ear level, slowly, then press. Keep the load moderate.'),
    [l('Descendre jusqu’à la nuque', 'Lowering to your neck'), l('Avancer la tête', 'Pushing your head forward')],
    l('Derrière la nuque, l’épaule est au bout de son amplitude. Si tu sens une gêne, pousse devant : c’est aussi efficace.', 'Behind the neck, your shoulder is at the end of its range. If it feels uncomfortable, press in front: it works just as well.'),
  ),
  handstand: g(
    'light', 'floor',
    l('Pieds contre un mur, corps gainé. Descends lentement la tête vers un tapis, puis pousse.', 'Feet against a wall, body tight. Lower your head slowly toward a mat, then push.'),
    [l('Descendre trop vite sur la tête', 'Dropping onto your head'), l('Creuser le dos', 'Arching your back')],
    l('Réservé aux pratiquants avancés. Une chute touche directement la nuque : mets un tapis.', 'For advanced lifters only. A fall lands on your neck: use a mat.'),
  ),
  lateral_raise: g(
    'light', 'ahead',
    l('Coudes un peu pliés, monte les bras sur les côtés jusqu’à l’horizontale, puis redescends lentement. 10 à 25 répétitions, plutôt léger.', 'Elbows slightly bent, raise your arms to the sides until horizontal, then lower slowly. 10 to 25 reps, on the light side.'),
    [l('Se balancer pour monter', 'Swinging to get the weight up'), l('Hausser les épaules', 'Shrugging'), l('Prendre trop lourd', 'Going too heavy')],
    l('Monter bien au-dessus de l’horizontale peut pincer les tendons de l’épaule.', 'Going well above horizontal can pinch your shoulder tendons.'),
  ),
  front_raise: g(
    'light', 'ahead',
    l('Bras presque tendus, monte devant toi jusqu’à hauteur des yeux, puis redescends lentement.', 'Arms almost straight, raise in front of you to eye level, then lower slowly.'),
    [l('Prendre son élan avec le dos', 'Using your back for momentum'), l('En faire beaucoup alors que tu fais déjà des développés', 'Doing a lot when you already press often')],
    l('L’avant de l’épaule travaille déjà dans tous les développés : garde cet exercice léger, et n’oublie pas l’arrière.', 'The front of your shoulder already works in every press: keep this light and do not forget the rear.'),
  ),
  rear_raise: g(
    'light', 'down',
    l('Buste penché ou soutenu, ouvre les bras sur les côtés, coudes un peu pliés, serre une seconde, puis redescends lentement.', 'Torso leaning or supported, open your arms to the sides, elbows slightly bent, squeeze for a second, then lower slowly.'),
    [l('Tirer avec le dos au lieu de l’arrière d’épaule', 'Pulling with your back instead of your rear delts'), l('Donner des coups de buste', 'Jerking your torso')],
    l('Penché sans appui, garde le dos plat ou pose la poitrine sur un banc incliné.', 'When bent over without support, keep your back flat or rest your chest on an incline bench.'),
  ),
  face_pull: g(
    'pull', 'ahead',
    l('Tire vers le haut de la poitrine ou le visage, coudes ouverts, serre les omoplates une seconde, puis reviens lentement.', 'Pull toward your upper chest or face, elbows wide, squeeze your shoulder blades for a second, then return slowly.'),
    [l('Se pencher en arrière pour tirer plus lourd', 'Leaning back to pull heavier'), l('Coller les coudes au corps', 'Keeping your elbows tucked in')],
    l('Très bon pour l’équilibre des épaules. Charge légère et geste propre.', 'Great for shoulder balance. Light load and clean form.'),
  ),
  upright_row: g(
    'light', 'ahead',
    l('Monte la charge le long du corps, coudes vers le haut et l’extérieur, puis redescends lentement. Une prise un peu large est plus confortable.', 'Raise the load along your body, elbows up and out, then lower slowly. A slightly wider grip feels better.'),
    [l('Éloigner la charge du corps', 'Letting the load drift away from your body'), l('Monter les coudes bien plus haut que les épaules', 'Raising your elbows well above your shoulders')],
    l('En prise serrée et haute, l’épaule peut pincer et les poignets forcer. Si c’est inconfortable, fais plutôt des élévations latérales.', 'With a narrow grip and high elbows, your shoulder can pinch and your wrists strain. If it feels wrong, do lateral raises instead.'),
  ),
  cuff: g(
    'light', 'ahead',
    l('Coude plié à 90 degrés et fixe. Tourne l’avant-bras lentement, sans à-coup. Séries longues de 15 à 30 répétitions, très légères.', 'Elbow bent at 90 degrees and fixed. Rotate your forearm slowly, no jerking. Long, very light sets of 15 to 30 reps.'),
    [l('Prendre lourd', 'Going heavy'), l('Décoller le coude', 'Letting your elbow drift')],
    l('Ces petits muscles protègent l’épaule. On les renforce doucement, jamais jusqu’à la douleur.', 'These small muscles protect your shoulder. Strengthen them gently, never to the point of pain.'),
  ),

  // dos
  row: g(
    'pull', 'up',
    l('Buste penché, dos plat, genoux un peu pliés. Tire vers le ventre en serrant les omoplates, puis redescends en gardant le dos immobile.', 'Torso leaning, back flat, knees slightly bent. Pull toward your stomach and squeeze your shoulder blades, then lower with your back still.'),
    [l('Arrondir le dos', 'Rounding your back'), l('Se redresser à chaque répétition', 'Standing up on every rep'), l('Tirer seulement avec les bras', 'Pulling with your arms only')],
    l('Les lombaires tiennent la position pendant toute la série. S’ils fatiguent avant le dos, choisis un rowing avec appui.', 'Your lower back holds the position for the whole set. If it tires before your back does, choose a supported row.'),
  ),
  row_supported: g(
    'pull', 'ahead',
    l('Cale-toi bien. Tire le coude vers l’arrière, serre l’omoplate une seconde, puis laisse revenir lentement en étirant le dos.', 'Get well set. Pull your elbow back, squeeze your shoulder blade for a second, then let it return slowly to stretch your back.'),
    [l('Tourner le buste ou se pencher en arrière pour tirer', 'Twisting or leaning back to pull'), l('Raccourcir l’étirement', 'Cutting the stretch short')],
    l('Garde le dos plat même au retour : ne te laisse pas tirer vers l’avant par la charge.', 'Keep your back flat on the way back too: do not let the load pull you forward.'),
  ),
  inverted_row: g(
    'pull', 'ahead',
    l('Corps droit et gainé, tire la poitrine vers la barre ou les poignées, puis redescends lentement. Plus tu es à l’horizontale, plus c’est dur.', 'Body straight and tight, pull your chest to the bar or handles, then lower slowly. The more horizontal you are, the harder it gets.'),
    [l('Laisser tomber les hanches', 'Letting your hips drop'), l('Finir avec le menton au lieu de la poitrine', 'Reaching with your chin instead of your chest')],
    l('Vérifie que le support tient bien avant de t’y suspendre.', 'Check that the support is secure before hanging from it.'),
  ),
  pull_up: g(
    'pull', 'ahead',
    l('Pars les bras presque tendus, poitrine sortie, et amène les coudes vers les côtes. Redescends lentement. Un élastique ou des descentes freinées aident au début.', 'Start with your arms almost straight, chest out, and drive your elbows toward your ribs. Lower slowly. A band or slow negatives help at first.'),
    [l('Se laisser tomber en bas', 'Dropping at the bottom'), l('Se balancer', 'Swinging'), l('Tendre complètement les bras d’un coup', 'Snapping your arms fully straight')],
    l('Relâcher d’un coup en bas tire sur les épaules et les biceps. Garde les coudes à peine pliés.', 'Letting go at the bottom yanks your shoulders and biceps. Keep your elbows very slightly bent.'),
  ),
  pulldown: g(
    'pull', 'ahead',
    l('Poitrine sortie, tire la barre vers le haut de la poitrine, coudes vers le bas, puis remonte lentement sans tout relâcher.', 'Chest out, pull the bar to your upper chest, elbows down, then let it up slowly without letting go of the tension.'),
    [l('Se balancer en arrière', 'Rocking backward'), l('Tirer la barre trop bas, vers le ventre', 'Pulling the bar too low, to your stomach')],
    l('Ne laisse pas la charge te tirer les bras d’un coup en haut : le dos et les épaules sont étirés à ce moment-là.', 'Do not let the load yank your arms up: your back and shoulders are fully stretched at that point.'),
  ),
  behind_neck_pull: g(
    'pull', 'ahead',
    l('Penche un peu le buste et descends la barre jusqu’au haut de la nuque, sans forcer. Charge modérée.', 'Lean forward slightly and bring the bar to the top of your neck without forcing. Moderate load.'),
    [l('Avancer la tête pour laisser passer la barre', 'Poking your head forward to clear the bar'), l('Tirer d’un coup', 'Yanking the bar')],
    l('L’épaule est au bout de son amplitude et la barre peut heurter la nuque. Devant, c’est plus sûr et aussi efficace.', 'Your shoulder is at the end of its range and the bar can hit your neck. In front is safer and just as effective.'),
  ),
  straight_pulldown: g(
    'pull', 'ahead',
    l('Bras presque tendus, ramène la charge vers les cuisses avec le dos, serre une seconde, puis remonte lentement.', 'Arms almost straight, bring the load to your thighs using your back, squeeze for a second, then let it up slowly.'),
    [l('Plier les coudes : les triceps prennent le relais', 'Bending your elbows: your triceps take over'), l('Pencher tout le corps pour pousser', 'Leaning your whole body into it')],
    l('Peu risqué. Limite la montée des bras si l’épaule tire.', 'Low risk. Do not let your arms go as high if your shoulder pulls.'),
  ),
  shrug: g(
    'heavy', 'ahead',
    l('Bras détendus, monte les épaules vers les oreilles le plus haut possible, tiens une seconde, puis redescends lentement.', 'Arms relaxed, raise your shoulders toward your ears as high as you can, hold for a second, then lower slowly.'),
    [l('Faire rouler les épaules', 'Rolling your shoulders'), l('Plier les bras pour tirer', 'Bending your arms to pull'), l('Avancer la tête', 'Pushing your head forward')],
    l('Garde le dos droit et la tête fixe : la nuque est sous tension. Pose et reprends la charge avec les jambes.', 'Keep your back straight and head still: your neck is under tension. Pick up and put down the load with your legs.'),
  ),

  // bras
  curl: g(
    'light', 'ahead',
    l('Coudes fixes près du corps. Monte la charge en pliant seulement les bras, serre le biceps, puis redescends lentement.', 'Elbows fixed near your body. Raise the load by bending only your arms, squeeze your biceps, then lower slowly.'),
    [l('Balancer le buste', 'Swinging your torso'), l('Avancer les coudes', 'Moving your elbows forward'), l('Laisser tomber la charge à la descente', 'Dropping the weight on the way down')],
    l('Si une barre droite te gêne les poignets, prends une barre EZ ou des haltères.', 'If a straight bar bothers your wrists, use an EZ bar or dumbbells.'),
  ),
  concentration: g(
    'light', 'floor',
    l('Bras calé contre la cuisse, monte lentement, serre fort le biceps deux secondes, puis redescends sans relâcher.', 'Arm braced against your thigh, raise slowly, squeeze your biceps hard for two seconds, then lower without relaxing.'),
    [l('S’aider en levant l’épaule', 'Helping with your shoulder'), l('Prendre trop lourd', 'Going too heavy')],
    l('Peu risqué. Appuie ta main libre sur l’autre cuisse pour soulager le dos.', 'Low risk. Rest your free hand on the other thigh to take the strain off your back.'),
  ),
  preacher: g(
    'light', 'ahead',
    l('Aisselles contre le haut du pupitre, bras posés. Monte sans décoller les coudes, puis redescends lentement en gardant une légère flexion.', 'Armpits against the top of the pad, arms resting. Curl up without lifting your elbows, then lower slowly, keeping a slight bend.'),
    [l('Tendre complètement les bras avec une charge lourde', 'Fully straightening your arms with a heavy load'), l('Rebondir en bas', 'Bouncing at the bottom')],
    l('En bas, tout le poids tire sur le tendon du biceps. C’est là qu’il peut lâcher : reste modéré et contrôle la fin de descente.', 'At the bottom, all the weight pulls on your biceps tendon. That is where it can tear: stay moderate and control the end of the descent.'),
  ),
  incline_curl: g(
    'light', 'bench',
    l('Assis sur un banc incliné, bras pendants derrière le corps. Monte sans avancer les coudes, puis redescends lentement en étirant.', 'Sitting on an incline bench, arms hanging behind your body. Curl without moving your elbows forward, then lower slowly into the stretch.'),
    [l('Avancer les bras pour s’aider', 'Bringing your arms forward to help'), l('Trop allonger le banc', 'Setting the bench too flat')],
    l('Le biceps est très étiré au départ : commence chaque série en douceur, avec une charge légère.', 'Your biceps is stretched hard at the start: begin each set gently, with a light load.'),
  ),
  hammer_curl: g(
    'light', 'ahead',
    l('Poignets droits et fermes, coudes fixes. Monte en pliant les bras, puis redescends lentement. L’avant-bras travaille autant que le biceps.', 'Wrists straight and firm, elbows fixed. Curl up, then lower slowly. Your forearm works as much as your biceps.'),
    [l('Casser les poignets', 'Letting your wrists bend'), l('Se balancer', 'Swinging')],
    l('L’extérieur du coude et le poignet peuvent s’irriter si tu charges trop vite. Monte par petits paliers.', 'The outside of your elbow and your wrist can get irritated if you add load too fast. Go up in small steps.'),
  ),
  pushdown: g(
    'light', 'ahead',
    l('Coudes collés au corps et immobiles. Tends les bras vers le bas, serre les triceps une seconde, puis remonte lentement.', 'Elbows tucked in and still. Straighten your arms downward, squeeze your triceps for a second, then let it up slowly.'),
    [l('Écarter ou avancer les coudes', 'Flaring or moving your elbows'), l('Pousser avec le poids du corps', 'Pushing with your body weight')],
    l('Doux pour les coudes. Si les tiens sont sensibles, préfère la corde à la barre droite.', 'Easy on the elbows. If yours are sensitive, use the rope rather than a straight bar.'),
  ),
  overhead_triceps: g(
    'light', 'ahead',
    l('Bras près de la tête, coudes vers le plafond, ventre serré. Descends la charge derrière la nuque lentement, puis tends les bras.', 'Arms near your head, elbows to the ceiling, core tight. Lower the load behind your neck slowly, then straighten your arms.'),
    [l('Se cambrer', 'Arching your back'), l('Laisser les coudes s’ouvrir', 'Letting your elbows flare out')],
    l('Le coude est très plié sous la charge et le bas du dos a tendance à se creuser. Assis avec un dossier, c’est plus sûr.', 'Your elbow is deeply bent under load and your lower back tends to arch. Sitting with a backrest is safer.'),
  ),
  lying_triceps: g(
    'light', 'bench',
    l('Allongé, bras à la verticale. Plie seulement les coudes pour descendre vers le front ou derrière la tête, puis tends les bras.', 'Lying down, arms vertical. Bend only your elbows to lower toward your forehead or behind your head, then straighten your arms.'),
    [l('Écarter les coudes', 'Flaring your elbows'), l('Bouger les bras au lieu des avant-bras', 'Moving your upper arms instead of your forearms')],
    l('Les coudes n’aiment pas les charges lourdes ici : préfère 10 répétitions ou plus. La charge passe au-dessus du visage, tiens-la bien.', 'Elbows dislike heavy loads here: aim for 10 reps or more. The load passes over your face, so grip it firmly.'),
  ),
  triceps_kickback: g(
    'light', 'floor',
    l('Buste penché, bras collé au corps, parallèle au sol. Tends l’avant-bras vers l’arrière, serre deux secondes, puis reviens lentement.', 'Torso leaning, upper arm tucked in and parallel to the floor. Straighten your forearm back, squeeze for two seconds, then return slowly.'),
    [l('Balancer le poids', 'Swinging the weight'), l('Laisser tomber le coude', 'Letting your elbow drop')],
    l('Peu risqué avec une charge légère. Pose une main sur un appui pour soulager le dos.', 'Low risk with a light load. Rest one hand on a support to spare your back.'),
  ),
  close_press: g(
    'heavy', 'bench',
    l('Mains à la largeur des épaules, coudes près du corps. Descends vers le bas de la poitrine, puis pousse en tendant les bras.', 'Hands shoulder-width apart, elbows close to your body. Lower to your lower chest, then press by straightening your arms.'),
    [l('Prendre une prise trop serrée', 'Gripping too narrow'), l('Écarter les coudes', 'Flaring your elbows')],
    l('Une prise très serrée tord les poignets. Garde au moins la largeur des épaules, et fais-toi assurer quand c’est lourd.', 'A very narrow grip twists your wrists. Keep at least shoulder width, and use a spotter when heavy.'),
  ),
  bench_dips: g(
    'light', 'ahead',
    l('Mains sur le bord d’un banc, dos tout près du banc. Descends un peu, coudes vers l’arrière, puis pousse.', 'Hands on the edge of a bench, back close to it. Lower a little, elbows pointing back, then push.'),
    [l('Éloigner le corps du banc', 'Letting your body drift away from the bench'), l('Descendre très bas', 'Going very low')],
    l('L’épaule part en arrière sous la charge. Reste sur une petite amplitude, surtout avec du poids sur les cuisses.', 'Your shoulders are pulled back under load. Keep the range short, especially with weight on your thighs.'),
  ),
  wrist: g(
    'light', 'floor',
    l('Avant-bras posés sur les cuisses ou un banc. Bouge seulement les poignets, lentement, sur 15 à 25 répétitions.', 'Forearms resting on your thighs or a bench. Move only your wrists, slowly, for 15 to 25 reps.'),
    [l('Prendre trop lourd', 'Going too heavy'), l('Ne travailler que la flexion et oublier l’extension', 'Only training flexion and forgetting extension')],
    l('Les poignets sont fragiles : pas d’à-coup, et équilibre toujours les deux sens.', 'Wrists are fragile: no jerking, and always balance both directions.'),
  ),
  grip: g(
    'hold', 'ahead',
    l('Serre fort et tiens, ou ouvre et referme les doigts lentement. Garde les épaules basses.', 'Squeeze hard and hold, or open and close your fingers slowly. Keep your shoulders down.'),
    [l('Bloquer sa respiration', 'Holding your breath'), l('En faire juste avant un gros tirage', 'Doing it right before heavy pulling')],
    l('Écarte les pieds : un disque qui glisse tombe droit dessus.', 'Keep your feet clear: a slipping plate falls straight on them.'),
  ),
  forearm_rotation: g(
    'light', 'floor',
    l('Avant-bras posé et fixe, tourne la main lentement d’un côté à l’autre avec un poids très léger.', 'Forearm resting and still, slowly rotate your hand from side to side with a very light weight.'),
    [l('Tourner avec l’épaule', 'Rotating from your shoulder'), l('Aller vite', 'Going fast')],
    l('Le coude supporte mal les rotations lourdes. Reste léger.', 'Elbows do not cope well with heavy rotation. Stay light.'),
  ),

  // abdos
  crunch: g(
    'abs', 'abs',
    l('Bas du dos au sol, enroule le haut du buste comme pour rapprocher les côtes du bassin. Serre une à deux secondes, puis redescends lentement.', 'Lower back on the floor, curl your upper body as if bringing your ribs to your hips. Squeeze for one to two seconds, then lower slowly.'),
    [l('Tirer sur la nuque avec les mains', 'Pulling on your neck with your hands'), l('Monter tout le buste d’un bloc, avec de l’élan', 'Lifting your whole torso in one block, with momentum')],
    l('Se redresser entièrement pieds bloqués fait travailler les hanches et tire sur le bas du dos. Un petit enroulé suffit.', 'Sitting all the way up with your feet locked works your hips and pulls on your lower back. A short curl is enough.'),
  ),
  leg_raise: g(
    'abs', 'bench',
    l('Monte les genoux ou les jambes en enroulant le bassin vers le ventre, puis redescends lentement. Plie les jambes si c’est trop dur.', 'Raise your knees or legs while curling your hips toward your stomach, then lower slowly. Bend your legs if it is too hard.'),
    [l('Balancer les jambes', 'Swinging your legs'), l('Laisser le bas du dos se creuser en descendant', 'Letting your lower back arch on the way down')],
    l('Lever les jambes sans enrouler le bassin tire sur les lombaires. Arrête la descente avant que le dos se creuse.', 'Raising your legs without curling your hips pulls on your lower back. Stop lowering before your back arches.'),
  ),
  plank: g(
    'hold', 'floor',
    l('Corps droit de la tête aux talons, ventre et fessiers serrés. Tiens la position, puis arrête-toi dès que le bassin descend.', 'Body straight from head to heels, stomach and glutes tight. Hold, and stop as soon as your hips drop.'),
    [l('Creuser le bas du dos', 'Letting your lower back sag'), l('Lever les fesses', 'Raising your hips'), l('Tenir longtemps en mauvaise position', 'Holding for a long time in a bad position')],
    l('Si tu le sens dans le bas du dos, la série est finie.', 'If you feel it in your lower back, the set is over.'),
  ),
  dead_bug: g(
    'abs', 'bench',
    l('Sur le dos, bas du dos plaqué au sol. Tends un bras et la jambe opposée lentement, reviens, puis change de côté.', 'On your back, lower back pressed to the floor. Slowly extend one arm and the opposite leg, return, then switch sides.'),
    [l('Laisser le dos décoller', 'Letting your back lift off'), l('Aller vite', 'Going fast')],
    l('Très sûr. Descends moins la jambe si le dos se creuse.', 'Very safe. Lower your leg less if your back arches.'),
  ),
  mountain: g(
    'light', 'floor',
    l('En position de pompe, ventre serré, ramène un genou vers la poitrine ou le coude, puis l’autre, sans lever les fesses.', 'In a push-up position, core tight, bring one knee toward your chest or elbow, then the other, without raising your hips.'),
    [l('Rebondir avec les fesses en l’air', 'Bouncing with your hips up'), l('Laisser le bassin tomber', 'Letting your hips drop')],
    l('Les poignets portent ton poids : fais des pauses ou tiens des poignées s’ils tirent.', 'Your wrists carry your weight: take breaks or use handles if they ache.'),
  ),
  twist: g(
    'abs', 'ahead',
    l('Bassin fixe, tourne le buste lentement d’un côté, puis de l’autre. La tête suit le buste.', 'Hips still, rotate your torso slowly to one side, then the other. Your head follows your torso.'),
    [l('Tourner vite avec de l’élan', 'Twisting fast with momentum'), l('Arrondir le dos', 'Rounding your back'), l('Charger lourd', 'Going heavy')],
    l('Les disques du dos aiment peu les torsions sous charge. Amplitude modérée, geste lent.', 'Your spinal discs do not like loaded twisting. Moderate range, slow movement.'),
  ),
  anti_rotation: g(
    'hold', 'ahead',
    l('De profil à la poulie, mains devant la poitrine. Tends les bras et empêche ton buste de tourner, tiens deux secondes, reviens.', 'Side-on to the cable, hands at your chest. Straighten your arms and stop your torso from turning, hold for two seconds, return.'),
    [l('Laisser les hanches tourner', 'Letting your hips rotate'), l('Se tenir trop loin de la poulie avec trop de charge', 'Standing too far from the cable with too much load')],
    l('Très sûr pour le dos si le buste reste droit.', 'Very safe for your back if your torso stays straight.'),
  ),
  side_bend: g(
    'light', 'ahead',
    l('Penche-toi sur le côté lentement, sans partir vers l’avant, puis remonte avec les muscles de la taille. Un seul poids à la fois.', 'Bend to the side slowly, without leaning forward, then come up using your side muscles. One weight at a time.'),
    [l('Tenir un poids dans chaque main : ils s’équilibrent et ne servent à rien', 'Holding a weight in each hand: they cancel out'), l('Prendre très lourd', 'Going very heavy')],
    l('Pas d’à-coup : le bas du dos est comprimé d’un seul côté.', 'No jerking: your lower back is compressed on one side.'),
  ),
  rollout: g(
    'abs', 'floor',
    l('À genoux, ventre très serré, avance lentement, puis reviens avec les abdos. Commence par une petite distance.', 'On your knees, core very tight, roll out slowly, then come back with your abs. Start with a short distance.'),
    [l('Creuser le bas du dos', 'Letting your lower back sag'), l('Aller trop loin trop tôt', 'Going too far too soon')],
    l('Dur pour le bas du dos et les épaules. Reviens avant que le dos se creuse.', 'Hard on your lower back and shoulders. Come back before your back sags.'),
  ),

  // autres
  olympic: g(
    'burst', 'ahead',
    l('Dos plat, charge près du corps. Pousse fort avec les jambes et les hanches, puis glisse-toi sous la charge ou accompagne-la. Apprends le geste à vide.', 'Back flat, load close to your body. Drive hard with your legs and hips, then drop under the load or follow it up. Learn the movement unloaded.'),
    [l('Tirer avec les bras trop tôt', 'Pulling with your arms too early'), l('Continuer fatigué, geste dégradé', 'Carrying on when tired, with worse form'), l('Charger avant de maîtriser', 'Adding weight before you master it')],
    l('Mouvement technique et rapide : dos, épaules et poignets encaissent la moindre erreur. Quelques conseils en salle au début valent le coup.', 'A fast, technical lift: your back, shoulders and wrists pay for every mistake. Getting coached at first is worth it.'),
  ),
  get_up: g(
    'light', 'ahead',
    l('Bras tendu et verrouillé au-dessus de toi quand la charge y est, ventre serré. Bouge lentement, étape par étape.', 'Arm straight and locked when the load is overhead, core tight. Move slowly, step by step.'),
    [l('Aller vite', 'Rushing'), l('Plier le bras qui porte', 'Bending the loaded arm')],
    l('Une charge au-dessus du visage demande de la stabilité : apprends le mouvement sans poids.', 'A load above your face demands stability: learn the movement without weight.'),
  ),
  balance: g(
    'hold', 'ahead',
    l('Fixe un point devant toi, genoux souples, et tiens l’équilibre. Garde un support à portée de main.', 'Look at a fixed point ahead, knees soft, and hold your balance. Keep a support within reach.'),
    [l('Se raidir complètement', 'Going completely stiff'), l('Regarder ses pieds', 'Looking at your feet')],
    l('Le vrai risque est la chute : dégage l’espace autour de toi.', 'The real risk is falling: clear the space around you.'),
  ),
  neck: g(
    'light', 'ahead',
    l('Bouge lentement, sans à-coup, avec très peu de résistance. Séries longues de 15 à 25 répétitions, ou poussée fixe contre ta main.', 'Move slowly, no jerking, with very little resistance. Long sets of 15 to 25 reps, or a steady push against your hand.'),
    [l('Charger lourd', 'Going heavy'), l('Aller au bout de l’amplitude en forçant', 'Forcing the end of the range')],
    l('Les vertèbres du cou sont fragiles. Arrête tout de suite en cas de vertige, de fourmillements ou de douleur.', 'Neck vertebrae are fragile. Stop right away if you feel dizziness, tingling or pain.'),
  ),
  cardio: g(
    'cardio', 'ahead',
    l('Commence doucement cinq minutes, trouve une allure régulière, puis ralentis progressivement à la fin.', 'Start easy for five minutes, find a steady pace, then slow down gradually at the end.'),
    [l('Partir trop vite', 'Starting too fast'), l('Augmenter durée et vitesse en même temps', 'Increasing time and speed together')],
    l('Les chocs répétés fatiguent genoux et tibias : augmente le volume petit à petit et change de chaussures quand elles sont usées.', 'Repeated impact tires your knees and shins: build up slowly and replace worn-out shoes.'),
  ),
  general: g(
    'light', 'ahead',
    l('Choisis une charge que tu contrôles du début à la fin. Monte sans élan, serre une seconde, puis redescends plus lentement que tu n’es monté.', 'Pick a load you control from start to finish. Lift without momentum, squeeze for a second, then lower more slowly than you lifted.'),
    [l('Charger trop vite', 'Adding load too fast'), l('Couper l’amplitude', 'Cutting the range short'), l('S’aider avec tout le corps', 'Using your whole body to help')],
    l('Garde le dos plat et échauffe-toi avec une ou deux séries légères.', 'Keep your back flat and warm up with one or two light sets.'),
  ),
} as const satisfies Record<string, Guide>;

export type Pattern = keyof typeof GUIDES;

// --- classement des exercices -------------------------------------------------------------------

type Rule = [RegExp, Pattern];

/** Pour chaque muscle, la première règle qui correspond au slug l'emporte ; la dernière sert de repli. */
const ANY = /^/;
const RULES: Record<string, Rule[]> = {
  abs: [
    [/windmill|bent_press|figure_8|pass_between/, 'get_up'],
    [/ab_roller|rollout|fallout/, 'rollout'],
    [/cable_crunch|rope_crunch/, 'crunch'],
    [/side_bend/, 'side_bend'],
    [/^plank$|side_bridge/, 'plank'],
    [/dead_bug/, 'dead_bug'],
    [/spider_crawl/, 'mountain'],
    [/slam|overhead_throw|sledgehammer/, 'throw'],
    [/pallof/, 'anti_rotation'],
    [/twist|judo|wood_chop|cable_lift|landmine|spell_caster/, 'twist'],
    [/reverse_crunch|leg_raise|hip_raise|leg_pull|leg_tuck|pull-in|hanging|bottoms_up|butt-ups|gorilla|cocoons|jackknife_sit|wind_sprints/, 'leg_raise'],
    [ANY, 'crunch'],
  ],
  biceps: [
    [/preacher|spider|prone|lying_against|over_incline/, 'preacher'],
    [/hammer|reverse|zottman/, 'hammer_curl'],
    [/concentration/, 'concentration'],
    [/incline|lying_supine/, 'incline_curl'],
    [ANY, 'curl'],
  ],
  quadriceps: [
    [/mountain/, 'mountain'],
    [/lunge|split_squat|one_leg_barbell/, 'lunge'],
    [/jump|hop_|hop$|hops|leap|bound|butt_kick|skipping|push-off|box_shuffle/, 'jump'],
    [/sprint/, 'sprint'],
    [/step_up/, 'step_up'],
    [/pistol|high_box/, 'pistol'],
    [/box_squat|to_a_bench/, 'box_squat'],
    [/^front_|frankenstein|zercher|overhead|goblet/, 'front_squat'],
    [/clean|snatch|jerk/, 'olympic'],
    [/deadlift/, 'deadlift'],
    [/leg_press/, 'leg_press'],
    [/leg_ext/, 'leg_extension'],
    [/sissy/, 'sissy'],
    [/hip_flexion/, 'hip_flexion'],
    [/^hack|stance_hack|chair_squat|machine/, 'machine_squat'],
    [ANY, 'squat'],
  ],
  shoulders: [
    [/throw|return_push/, 'throw'],
    [/battling/, 'cardio'],
    [/kneeling_arm|sled_overhead/, 'sprint'],
    [/behind_neck|behind_the_neck|bradford/, 'behind_neck'],
    [/turkish|halo|pirate/, 'get_up'],
    [/clean|snatch|jerk|thruster|push_press|rack_delivery/, 'olympic'],
    [/handstand/, 'handstand'],
    [/upright|^dumbbell_raise/, 'upright_row'],
    [/face_pull|rear-delt_row|rear_delt_row|row_to_neck/, 'face_pull'],
    [/rear|reverse|back_flyes|pull_apart|bent_over/, 'rear_raise'],
    [/rotation|cuban/, 'cuff'],
    [/front|scaption|over_head|shoulder_raise|straight_raises|anti-gravity|single_dumbbell_raise|car_drivers/, 'front_raise'],
    [/lateral|deltoid|iron_cross|partials/, 'lateral_raise'],
    [ANY, 'overhead_press'],
  ],
  chest: [
    [/chest_push|chest_pass|heavy_bag/, 'throw'],
    [/push-?_?up|wipers|drop_push/, 'pushup'],
    [/isometric|svend/, 'isometric'],
    [/pullover|around_the/, 'pullover'],
    [/crossover|cross_over|cable_fl|cable_iron|butterfly/, 'cable_fly'],
    [/fly/, 'fly'],
    [/dips/, 'dips'],
    [/floor_press/, 'floor_press'],
    [/guillotine|neck_press/, 'guillotine'],
    [/leverage|machine|smith|cable/, 'machine_press'],
    [/incline/, 'incline_press'],
    [ANY, 'bench'],
  ],
  hamstrings: [
    [/linear|moving_claw/, 'sprint'],
    [/jump|hops|skip/, 'jump'],
    [/lunge/, 'lunge'],
    [/swing/, 'swing'],
    [/pull_through/, 'pull_through'],
    [/good_morning/, 'good_morning'],
    [/romanian|stiff|one-legged/, 'stiff_leg'],
    [/deadlift/, 'deadlift'],
    [/ham_raise|manual_hamstring/, 'nordic'],
    [/curl|slides/, 'leg_curl'],
    [/hyperextension/, 'hip_kickback'],
    [ANY, 'olympic'],
  ],
  back: [
    [/(^|[_-])chins?([_-]|$)/, 'pull_up'],
    [/shrug/, 'shrug'],
    [/inverted|bodyweight_mid|suspended/, 'inverted_row'],
    [/seated|leverage|lying|incline|bench|one-arm_dumbbell|renegade/, 'row_supported'],
    [ANY, 'row'],
  ],
  lats: [
    [/throw|slam/, 'throw'],
    [/behind_the_neck|rear_pull/, 'behind_neck_pull'],
    [/straight-arm|incline_pushdown/, 'straight_pulldown'],
    [/pullover/, 'pullover'],
    [/pull-?_?ups?|(^|[_-])chins?([_-]|$)|muscle_up|rope_climb|london/, 'pull_up'],
    [/row/, 'row_supported'],
    [ANY, 'pulldown'],
  ],
  triceps: [
    [/throw/, 'throw'],
    [/bench_dip/, 'bench_dips'],
    [/dip/, 'dips'],
    [/push-up|body-up|body_tricep/, 'pushup'],
    [/kickback|bent-over/, 'triceps_kickback'],
    [/floor_press/, 'floor_press'],
    [/powerlifting/, 'bench'],
    [/pushdown|machine_triceps|cable_one_arm/, 'pushdown'],
    [/lying|skull|incline|decline|pronated|supinated|tate|low_cable/, 'lying_triceps'],
    [/close-grip|board|bench_press|jm_|pin_press/, 'close_press'],
    [ANY, 'overhead_triceps'],
  ],
  glutes: [
    [/deadlift/, 'deadlift'],
    [/bridge|thrust|hip_lift/, 'bridge'],
    [/jump/, 'jump'],
    [/pull_through/, 'pull_through'],
    [/step-up/, 'step_up'],
    [/squat/, 'squat'],
    [/balance/, 'balance'],
    [ANY, 'hip_kickback'],
  ],
  calves: [
    [/balance/, 'balance'],
    [/reverse/, 'tibialis'],
    [/seated/, 'calf_seated'],
    [ANY, 'calf_standing'],
  ],
  traps: [
    [/upright|high_pull/, 'upright_row'],
    [/scapular/, 'pull_up'],
    [ANY, 'shrug'],
  ],
  forearms: [
    [/clean/, 'olympic'],
    [/pinch|squeeze|finger/, 'grip'],
    [/pronation|supination|rotations/, 'forearm_rotation'],
    [ANY, 'wrist'],
  ],
  lower_back: [
    [/hyper/, 'back_extension'],
    [/good_morning/, 'good_morning'],
    [ANY, 'deadlift'],
  ],
  adductors: [
    [/carioca/, 'sprint'],
    [/bound|jump|hops/, 'jump'],
    [ANY, 'hip_side'],
  ],
  abductors: [[ANY, 'hip_side']],
  neck: [[ANY, 'neck']],
  cardio: [
    [/prowler/, 'sprint'],
    [ANY, 'cardio'],
  ],
};

/** Type de mouvement d'un exercice. « general » pour un exercice perso : on ne connaît que son muscle. */
export function patternOf(ex: Pick<LibraryExercise, 'slug' | 'primary_muscle'>): Pattern {
  if (!ex.slug) return 'general';
  const slug = ex.slug;
  return RULES[ex.primary_muscle]?.find(([re]) => re.test(slug))?.[1] ?? 'general';
}

export function guideFor(ex: Pick<LibraryExercise, 'slug' | 'primary_muscle'>): Guide {
  return GUIDES[patternOf(ex)];
}

/** Mouvements « de base » : plusieurs articulations bougent, donc plusieurs muscles et plus de récupération. */
const COMPOUND: ReadonlySet<Pattern> = new Set<Pattern>([
  'squat', 'front_squat', 'box_squat', 'machine_squat', 'leg_press', 'lunge', 'step_up', 'pistol', 'deadlift', 'stiff_leg',
  'good_morning', 'nordic', 'swing', 'jump', 'sprint', 'bench', 'guillotine', 'incline_press', 'machine_press', 'floor_press',
  'pushup', 'dips', 'bench_dips', 'close_press', 'overhead_press', 'behind_neck', 'handstand', 'upright_row', 'row',
  'row_supported', 'inverted_row', 'pull_up', 'pulldown', 'behind_neck_pull', 'olympic', 'get_up', 'throw',
]);
export const isCompound = (p: Pattern) => COMPOUND.has(p);
