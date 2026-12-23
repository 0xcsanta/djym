import type { MorphoTexts } from './morpho-fr';

/** Body proportion analysis texts (English). Same keys as morpho-fr.ts. */
export const morphoEn: MorphoTexts = {
  title: 'Your proportions',
  entry: 'Proportions and exercises',
  entryDone: 'View',

  intro: {
    body: 'Two people of the same height do not have the same levers. Long thighs change the squat, long forearms change the curl. djym spots your proportions and explains what to adjust.',
    points: {
      private: 'The photo is analysed on your phone. It is never sent or saved.',
      stored: 'Only the result (“long arms”, for example) and the position of your joints are kept, on this device only.',
      control: 'You can correct or erase everything whenever you want.',
    },
    consent: 'I agree to djym analysing my proportions on this device to suggest exercises.',
    consentNeeded: 'Tick the box to continue.',
    withPhoto: 'Start with a photo',
    withoutPhoto: 'Fill in without a photo',
    policy: 'Read the privacy policy',
  },

  guide: {
    steps: {
      helper: 'It works best if you ask someone to take your photo.',
      placeLive: 'The phone must be upright, at your hip height, about 3 metres away from you (4 big steps). djym gives spoken directions and takes the photo by itself.',
      place: 'The phone must be upright, at your hip height, about 3 metres away from you (4 big steps). If you are alone, use the timer.',
      stand: 'Stand tall, facing the camera, feet under your hips, arms straight and slightly away from your body.',
      frame: 'Your whole body must be visible, head to feet, with a little margin.',
      clothesNeutral: 'Wear fitted sportswear: shoulders, hips and knees are easier to see.',
      clothes: 'Shirtless or in a sports bra is more accurate. If you prefer, keep a fitted t-shirt on.',
    },
    alone: 'You must be the only person in the picture.',
    withHelp: 'Someone takes my photo',
    solo: 'I take it myself',
    camera: 'Take the photo',
    library: 'Choose a photo',
    download: 'The first time, the analysis tool (19 MB) is downloaded. Wi-Fi is best.',
    native: 'Photo analysis currently works in the web version (djym.app). You can fill in your profile without a photo.',
  },

  onboarding: {
    title: 'Exercises picked for your build',
    hint: 'From one photo, djym estimates your proportions and puts a star on the exercises that suit you best. It is optional.',
    now: 'Take the photo now',
    nowManual: 'Fill in my profile now',
    later: 'Later',
    where: 'You can do it any time in Profile > Proportions and exercises.',
    continue: 'Continue',
  },

  recommended: {
    label: 'Suggested for you',
    filter: 'For you',
    caution: 'With caution',
    cautionList: 'Do with caution',
    legend: 'The star marks these exercises across the app. The triangle flags the ones some specialists advise against for your build.',
  },

  analyzing: 'Analysing on your phone…',
  analyzingHint: 'A few seconds. Nothing is sent.',

  live: {
    starting: 'Getting the camera ready…',
    hold: 'Perfect, hold still',
    done: 'Done, photo taken.',
    degrees: 'It leans by {{count}}°. Aim for 0.',
    voice: 'Spoken instructions',
    flip: 'Switch camera',
    ok: 'done',
    todo: 'to fix',
    steps: {
      phone: 'Phone',
      distance: 'Distance',
      pose: 'Pose',
    },
    hints: {
      level: 'Tilt your phone less',
      roll: 'Your phone leans sideways',
      nobody: 'Stand in front of the camera, head to feet',
      many: 'You need to be alone in front of the camera',
      farther: 'Move back',
      closer: 'Come closer',
      center: 'Move to the middle',
      raise: 'Raise the phone to hip height',
      lower: 'Lower the phone to hip height',
      hidden: 'I can barely see you, add some light',
      turned: 'Face the camera',
      leaning: 'Stand up straighter',
      posture: 'Legs and arms straight, feet under your hips',
      armsClose: 'Arms straight down, slightly out',
      tilted: 'Stand up straighter',
    },
  },

  errors: {
    unsupported: 'This browser cannot run the analysis. Update it, or fill in your profile without a photo.',
    load: 'The analysis tool did not load. Check your connection and try again.',
    image: 'This image cannot be opened. Try another photo.',
    nobody: 'I cannot see a full person in the photo.',
    many: 'There are several people in the photo. You need to be alone.',
    cropped: 'Part of your body is missing. You must be visible head to feet, with a little margin.',
    hidden: 'A shoulder, arm or leg is hard to see. Try with more light and more fitted clothes.',
    turned: 'You are not quite facing the camera. Point your shoulders and hips at it.',
    posture: 'Stand tall, legs and arms straight, feet under your hips.',
    leaning: 'The phone is probably tilted up or down. Set it upright, at hip height, 3 metres away.',
    camera: 'The guided camera does not work on this device. Tap “Take the photo” to open your camera app.',
    cameraDenied: 'The camera is blocked. Allow it in your browser settings, or tap “Take the photo” to open your camera app.',
    armsClose: 'Your arms are against your body or raised too high. Move them out just a little, straight down.',
    tilted: 'The photo is tilted. Keep the phone upright, at hip height.',
    small: 'You are too far away or the photo is too small. Move closer while staying fully visible.',
    unstable: 'The measurement is not stable enough on this photo. Try a plain background and more light.',
  },

  photo: {
    title: 'Your photo',
    standOut: 'What stands out: {{list}}.',
    nothing: 'Your proportions are close to average.',
    item: '{{level}} {{name}}',
    percent: '{{value}}%',
    lengthValue: '{{value}} in',
    lengthUnit: 'in',
    lengthName: 'Inches',
    percentName: 'Percentages',
    mean: 'avg {{value}}',
    length: 'About {{value}}. At your height, the average is {{mean}}.',
    needHeight: 'Your height is missing, so lengths cannot be worked out.',
    addHeight: 'Add my height',
    average: 'The average is {{mean}}%.',
    corrected: 'You corrected this: {{level}}. Your answer is the one used for the advice.',
    figure: 'The points placed on your body',
    how: 'djym places 12 points on your joints and compares the distances between them. Lengths are estimated from your height: a rough idea, not a tape measurement.',
    temporary: 'Your photo is erased as soon as you leave this page. Only the points stay, on this device.',
    old: 'Retake the photo to see where djym places the points.',
    next: 'See my suggested exercises',
  },

  profile: {
    title: 'Your profile',
    fromPhoto: 'Estimated from your photo: a rough idea, not a tape measurement. Tap a line to correct it.',
    manual: 'Filled in by you. Tap a line to change it.',
    unknown: 'To fill in',
    unsure: 'Borderline',
    unsureHint: 'You are close to the line between two categories: also trust what you feel.',
    edit: 'You are more…',
    clearTrait: 'I don’t know',
    redo: 'Retake the photo',
    addPhoto: 'Measure with a photo',
    gauge: '{{name}}: {{value}}',
  },

  tests: {
    title: 'Quick tests',
    hint: 'A photo does not show everything. These tests take a minute each and are optional.',
  },

  traits: {
    clavicles: {
      name: 'Collarbones',
      about: 'The width of your shoulders, bone-wise.',
      measure: 'Your shoulder width is {{value}}% of the length from your shoulders to your ankles.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'Rather narrow shoulders. Your chest has a short path and is often easy to feel. The side of the shoulder is the muscle that changes your width the most.',
        mid: 'Common shoulder width: the usual settings suit you.',
        high: 'Rather wide shoulders. On the bench press, the front of the shoulder tends to take over, and the mid back needs more attention.',
      },
    },
    torso: {
      name: 'Torso',
      about: 'The length between your shoulders and hips.',
      measure: 'Your torso is {{value}}% of the length from your shoulders to your ankles.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'Short torso, so relatively long legs. Your back has less leverage to hold when you lean over.',
        mid: 'Common balance between torso and legs.',
        high: 'Long torso. Your lower back has more leverage to hold when you lean over, so train it regularly.',
      },
    },
    arms: {
      name: 'Arms',
      about: 'Total arm length, from shoulder to wrist.',
      measure: 'Your arm, down to the wrist, is {{value}}% of the length from your shoulders to your ankles.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'The bar travels less when you push or pull, but you must go lower to pick it up from the floor.',
        mid: 'Common length: the usual settings suit you.',
        high: 'The bar travels further when you push or pull: at equal weight, you do more work. In return, you start higher on the deadlift.',
      },
    },
    forearms: {
      name: 'Forearms',
      about: 'Their length compared with your upper arm.',
      measure: 'Your forearm is {{value}}% of the length of your upper arm.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'Short lever: weights go up easily on curls, extensions and presses.',
        mid: 'Common proportion.',
        high: 'Long lever: at equal weight, a curl or extension is harder for you. On presses your elbows go lower, which exposes your chest and shoulders more.',
      },
    },
    femurs: {
      name: 'Thighs (femurs)',
      about: 'Their length compared with your torso.',
      measure: 'Your thighs are {{value}}% of the length of your torso.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'You can squat deep while staying fairly upright.',
        mid: 'Common proportion: your squat leans a normal amount.',
        high: 'In a squat, you must lean further forward to stay balanced. That is your build, not bad technique. The deadlift, on the other hand, often suits you.',
      },
    },
    tibias: {
      name: 'Shins',
      about: 'Their length compared with your thighs.',
      measure: 'Your shins are {{value}}% of the length of your thighs.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'Your calves look full quickly. Your thighs need a little more work.',
        mid: 'Common proportion.',
        high: 'On a long bone, calves look slimmer and need more work.',
      },
    },
    ankles: {
      name: 'Ankles',
      about: 'How far your knee can go forward with your heel down.',
      how: 'Barefoot facing a wall, bring your knee to the wall without lifting your heel. Move your foot back little by little, then measure from your big toe to the wall.',
      levels: { low: 'Stiff', mid: 'Average', high: 'Mobile' },
      options: { low: 'Under 9 cm', mid: '9 to 13 cm', high: 'Over 13 cm' },
      meaning: {
        low: 'Your knee does not go far: in a squat you lean more or your heels lift. It can be worked around, and it improves.',
        mid: 'Common mobility.',
        high: 'Your knees travel freely, a real plus for going deep.',
      },
    },
    biceps: {
      name: 'Biceps',
      about: 'The space between the muscle and the elbow crease.',
      how: 'Bend your elbow to a right angle, palm towards you, and squeeze hard. Count how many fingers fit between the end of your biceps and the elbow crease.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      options: { low: '3 fingers or more', mid: '2 fingers', high: '1 finger or less' },
      meaning: {
        low: 'There is a gap near the elbow. That is where the tendon attaches, and training does not move it. The muscle underneath, however, can fill that area.',
        mid: 'Common length.',
        high: 'The muscle reaches close to the elbow and fills the whole arm.',
      },
    },
    calves: {
      name: 'Calves',
      about: 'How low the muscle reaches.',
      how: 'Rise onto your toes in front of a mirror and see where the bulging part of your calf ends.',
      levels: { low: 'High', mid: 'Average', high: 'Low' },
      options: { low: 'In the top third', mid: 'Around the middle', high: 'Below the middle' },
      meaning: {
        low: 'Short muscle and long tendon: springy for running and jumping, but slower to gain size.',
        mid: 'Common length.',
        high: 'Long muscle: it usually gains size more easily.',
      },
    },
    elbows: {
      name: 'Elbows',
      about: 'The angle between upper arm and forearm with a straight arm.',
      how: 'Arms straight by your sides, palms forward. See whether your forearm points outwards or stays in line with your upper arm.',
      levels: { low: 'Straight', mid: 'Slight angle', high: 'Marked angle' },
      options: { low: 'In line', mid: 'Slightly outwards', high: 'Clearly outwards' },
      meaning: {
        low: 'Your forearm follows your upper arm: a straight bar sits well in your hands.',
        mid: 'Common angle.',
        high: 'A straight bar forces your wrists to twist to follow it. An EZ bar or dumbbells fix that.',
      },
    },
    supination: {
      name: 'Palms up',
      about: 'How easily your palms turn towards the ceiling.',
      how: 'Elbows tucked and bent at a right angle, turn your palms towards the ceiling without moving your elbows.',
      levels: { low: 'Hard', mid: 'Average', high: 'Easy' },
      options: { low: 'They stay tilted', mid: 'Flat, with some effort', high: 'Flat, effortless' },
      meaning: {
        low: 'Your wrists dislike palms-up grips. Neutral grips (palms facing each other) will be more comfortable.',
        mid: 'Common range.',
        high: 'A straight bar held palms up suits you. Palms down may be less comfortable.',
      },
    },
    ribcage: {
      name: 'Rib cage',
      about: 'How deep your torso is from the side.',
      how: 'Look at yourself from the side in a mirror, without puffing out your chest.',
      levels: { low: 'Flat', mid: 'Average', high: 'Deep' },
      options: { low: 'Rather flat', mid: 'In between', high: 'Rather deep' },
      meaning: {
        low: 'On the bench press, the bar goes lower relative to your shoulder, which is stretched further.',
        mid: 'Common depth.',
        high: 'The bar reaches your chest sooner: shorter path, less stretch on your chest.',
      },
    },
  },

  advice: {
    title: 'Your exercises',
    hint: 'What probably suits you best, and how to adjust the rest.',
    empty: 'Nothing stands out in your profile. Good news: classic settings suit you, so pick the exercises you enjoy.',
    neutral: 'Nothing to change for: {{list}}.',
    toTry: 'Worth trying',
    start: 'Add a photo or fill in your proportions to see which exercises suit you.',
  },
  verdicts: { good: 'Natural fit', mixed: 'Pros and cons', adapt: 'Adjust it', neutral: 'Good to know' },
  evidence: {
    title: 'Where this comes from',
    study: 'Study',
    mechanics: 'Mechanics',
    authors: 'Experience',
    studyHint: 'Study: at least one scientific study points this way, often with few people and a modest effect.',
    mechanicsHint: 'Mechanics: it follows from levers and range of motion.',
    authorsHint: 'Experience: observed by coaches and authors, with little or no testing in studies.',
  },
  movements: {
    squat: 'Squat and thighs',
    deadlift: 'Deadlift',
    hamstrings: 'Hamstrings',
    calves: 'Calves',
    bench: 'Chest',
    overhead: 'Overhead press',
    lateral: 'Side and rear shoulder',
    back: 'Back',
    biceps: 'Biceps',
    triceps: 'Triceps',
  },

  disclaimer:
    'These tips are starting points, not rules. Your proportions decide neither your potential nor what you are allowed to do. Try things, keep what feels right and progresses. This is not medical advice: if something hurts, see a health professional.',
  delete: 'Erase my analysis',
  deleteConfirm: 'Erase permanently',
  deleteHint: 'Your proportions profile will be erased from this device. Nothing is kept anywhere else.',

  card: {
    title: 'For your build',
    notForYou: 'Not recommended for you',
    insteadOf: 'Suggested instead of: {{list}}.',
    instead: 'Do instead: {{list}}.',
    inFavor: 'In your favour',
    care: 'If you do it anyway: light weight, controlled movement, and stop if it hurts.',
    source: 'According to some specialists in strength training anatomy. A starting point, not a ban.',
    more: 'What to do? See the full diagnosis',
    less: 'Show less',
    why: 'Why?',
  },

  rules: {
    squatLongFemursShortTibias: {
      why: 'Long thighs and short shins: the hack squat will probably feel weaker, and the leg extension stronger.',
      do: 'Lean on the leg extension, and do not judge your progress by your hack squat numbers.',
    },
    squatLongFemurs: {
      why: 'Your thighs are long for your torso: in a squat you have to lean to stay balanced. Glutes and lower back take over from the quads, and your back is more exposed.',
      do: 'For quads, rely mostly on machines. If you squat: heels raised, wider stance, and stop going down as soon as your torso tips forward. A bench behind you (box squat) gives a marker, to touch gently.',
    },
    squatLongFemursLongTibias: {
      why: 'Long thighs and long shins: you will probably be stronger on the hack squat and lack power on the leg extension.',
      do: 'Put the hack squat first, and go light on the leg extension without worrying about it.',
    },
    squatShortFemurs: {
      why: 'Your thighs are short for your torso: you stay upright on the way down, and most of the work goes to the quads.',
      do: 'The barbell squat can be your main thigh exercise.',
    },
    squatStiffAnkles: {
      why: 'Your ankles stop your knees from moving forward: hips go back, your back leans, and your lower back rounds if you go too deep.',
      do: 'Raise your heels (wedge or lifting shoes), do not go below thighs parallel to the floor, and stretch your calves often.',
    },
    squatMobileAnkles: {
      why: 'Your mobile ankles let your knees move forward: your torso stays more upright.',
      do: 'You can go deeper than most, as long as your lower back does not round.',
    },
    squatLongTibias: {
      why: 'With long shins, moving your feet slightly on the leg press or hack squat changes the work a lot, and the twist on your knees.',
      do: 'Find a placement your knees like, then always use the same one.',
    },
    deadliftLongFemursShortArms: {
      why: 'Long legs and short arms: to reach a bar on the floor you may have to round your back.',
      do: 'Shorten the movement: bar on blocks or a rack, or stop just below the knee.',
    },
    deadliftLongArms: {
      why: 'Your long arms let you start higher: you have less distance to go down to the bar.',
      do: 'The conventional deadlift should suit you. Keep the bar against your legs and your back flat.',
    },
    deadliftShortArms: {
      why: 'With short arms you have to bend further to grab the bar. The lift gets harder and riskier for your back.',
      do: 'Start from a raised bar, or try the sumo stance, where your back leans less at the start.',
    },
    deadliftLongTorso: {
      why: 'Long torso and shorter legs: at the start your thighs are almost level with the floor, which takes a lot of energy. Your lower back also has more to hold.',
      do: 'Give your lower back priority with one dedicated exercise a week, and add weight slowly.',
    },
    deadliftLongFemurs: {
      why: 'Long thighs and a short torso: you start with half-bent legs, a strong position. Your back leans a bit more, and works more.',
      do: 'It is often a better lift for you than the squat. Keep your back flat from start to finish.',
    },
    hamstringsLongFemurs: {
      why: 'Your short torso puts less leverage on your back when you bend over: exercises with almost straight legs suit you. On long thighs, size still takes longer to show.',
      do: 'Make a hip hinge with almost straight legs the centre of your hamstring work, back flat.',
    },
    calvesShort: {
      why: 'Your calf ends high, with a long tendon. It is explosive but harder to grow.',
      do: 'Give it more time than most, with a full range of motion, and be patient: it does respond in the end.',
    },
    calvesLong: {
      why: 'Your calf reaches low: it grows easily.',
      do: 'Simple, regular work is usually enough.',
    },
    calvesLongTibias: {
      why: 'On a long shin, the calf is often short and fills less of the space. Results show more slowly.',
      do: 'Spend more time on your calves than most, and sometimes put them first in the workout.',
    },
    calvesShortTibias: {
      why: 'On a short shin, the calf looks full quickly.',
      do: 'Keep it regular, and put your energy into your thighs instead.',
    },
    calvesStiffAnkles: {
      why: 'Stiff ankles reduce the range your calf can work through.',
      do: 'Stretch your calves often, on training days and on the others.',
    },
    benchLongForearms: {
      why: 'Forearm length is what mostly sets your range on the bench press. Yours take you very low: chest, shoulders and biceps are stretched hard, and injury risk rises with the weight.',
      do: 'Shorten the descent: floor press, or a folded towel on your chest to stop the bar earlier. For flyes, pick a machine where the elbow does the pushing. On cables, cross your hands fully.',
    },
    benchLongArms: {
      why: 'With long arms the bar travels much further, and your chest is stretched hard at the bottom. You look weaker while doing more work.',
      do: 'Do not chase full range with heavy weight: stop before your chest, or switch to the floor press. Same for dips and push-ups.',
    },
    benchShortArms: {
      why: 'With short arms the bar does not travel far: you can load more, with less risk.',
      do: 'The bench press can be your main exercise.',
    },
    benchShortForearms: {
      why: 'With short forearms your elbows do not go very low: your chest is stretched less, so less exposed.',
      do: 'You can use the full range of motion, without bouncing.',
    },
    benchFlatRibcage: {
      why: 'With a flat rib cage the bar goes lower before touching your chest: your pecs are stretched hard.',
      do: 'Limit the descent, especially with heavy weight. On the floor press, rib cage depth no longer matters.',
    },
    benchThickRibcage: {
      why: 'With a thick rib cage the bar touches your chest early: short path, less stretch on the pecs, heavier weights.',
      do: 'The barbell bench press suits you.',
    },
    benchWideClavicles: {
      why: 'With wide shoulders it is harder to keep your shoulder blades together. Your shoulders roll forward and take work from your chest.',
      do: 'The floor press holds your shoulder blades better: you will feel your chest more. Avoid heavy weight on a narrow bench.',
    },
    benchNarrowClavicles: {
      why: 'With narrow shoulders your shoulder blades stay together easily: your chest does its job.',
      do: 'Presses suit you. A narrow bench is not a problem.',
    },
    overheadLongForearms: {
      why: 'With long forearms your elbows go very low: the shoulder is stretched too far to push hard, and more exposed.',
      do: 'Stop the descent at ear level. Avoid pressing behind the neck.',
    },
    overheadShortForearms: {
      why: 'With short forearms your elbows do not go very low: the shoulder starts from a strong position.',
      do: 'Overhead presses, barbell or dumbbell, suit you.',
    },
    overheadNarrowClavicles: {
      why: 'With short collarbones your shoulder blades lack room to move: lowering behind the neck gets blocked quickly.',
      do: 'Stay in front of your head and do not go as low.',
    },
    overheadWideClavicles: {
      why: 'With long collarbones your shoulder blades move freely: lowering the weight feels easy.',
      do: 'You can use a normal range, as long as your shoulder does not pull.',
    },
    lateralNarrowClavicles: {
      why: 'Bones do not get wider: the side of the shoulder is what will give you width. In your case, the traps tend to take over.',
      do: 'Prioritise lateral raises, without going above horizontal, and limit direct trap work. If you feel your traps too much, use a cable.',
    },
    lateralWideClavicles: {
      why: 'With wide shoulders the front grows quickly. The rear shoulder and lower traps lag behind.',
      do: 'Add bent-over lateral raises and rows.',
    },
    lateralLongArms: {
      why: 'Long arms, long lever: you will be weaker than others on every raise, with the same muscle.',
      do: 'If your gym has a lateral raise machine you push with your elbows, use it: arm length no longer matters. Otherwise, go lighter.',
    },
    backLongArms: {
      why: 'Long arms: pull-ups have a longer range, so they are harder, and your arms pull instead of your back. Pulling very high puts your shoulder at risk.',
      do: 'Do not force your chin over the bar. Rows are a little less affected.',
    },
    backShortArms: {
      why: 'With short arms the range is shorter: you can pull heavy, and feel your back more easily.',
      do: 'Make pull-ups your main exercise.',
    },
    backLongTorso: {
      why: 'On a long torso the lats look high, with a gap above the hips, even when they are developed. The lower back also gets less support.',
      do: 'Aim for the lower lats, elbow towards the hip, and keep one lower back exercise.',
    },
    backWideClavicles: {
      why: 'With wide shoulders, the lower traps are often poorly recruited.',
      do: 'Do more rows, shoulder blades squeezed at the end of each rep.',
    },
    backLimitedSupination: {
      why: 'Your hands do not turn easily palms towards you: that grip strains your wrists and elbows.',
      do: 'Use neutral handles (palms facing each other) or an angled bar.',
    },
    backElbowAngle: {
      why: 'With a marked elbow angle, a straight bar held palms towards you twists your wrists.',
      do: 'Pick neutral handles or a single-arm pulldown.',
    },
    bicepsLongForearms: {
      why: 'A long forearm makes a poor lever: curls are harder for you. Preacher benches and machines lock your elbows forward and stop you from compensating.',
      do: 'Let your elbows drift slightly behind your torso, and use a rather wide grip on the bar.',
    },
    bicepsShortForearms: {
      why: 'With a short forearm you lift heavy on every arm exercise, and machines fit you.',
      do: 'Make the most of preacher benches and machines, with a rather narrow grip on the bar.',
    },
    bicepsElbowAngle: {
      why: 'Your forearm angles outwards: a straight bar forces your wrists to bend, and the strain can reach your elbow and shoulder.',
      do: 'Use dumbbells or a single-arm cable, which leave your hand free. An EZ bar helps, but is not always enough.',
    },
    bicepsLimitedSupination: {
      why: 'Your hands do not turn fully palms up: a straight bar strains your wrists, elbows and shoulders.',
      do: 'EZ bar or dumbbells. Reverse curls, palms down, will be easy for you.',
    },
    bicepsEasySupination: {
      why: 'Your palms turn up easily: a straight bar suits you, especially if your arms are straight. The palms-down grip, on the other hand, may be uncomfortable.',
      do: 'Straight-bar curls are fine. For reverse curls, prefer an EZ bar or dumbbells.',
    },
    bicepsShortMuscle: {
      why: 'Your biceps ends high: it grows more slowly but peaks better. You cannot lengthen it, but you can fill the gap from below by building the top of your forearm.',
      do: 'Add hammer or reverse curls. Do not fully straighten your arms: your range is shorter than other people’s.',
    },
    bicepsLongMuscle: {
      why: 'Your biceps reaches close to the elbow: it grows easily, with a less marked peak.',
      do: 'Classic curls are enough. Keep a slight bend at the bottom, especially with heavy weight.',
    },
    tricepsLongForearms: {
      why: 'Long lever: extensions are harder for you. Machines that lock your elbows fit you poorly.',
      do: 'On a cable with arms raised, forearm length matters less and your elbow suffers less. With a bar, use a narrow grip and let your elbows open slightly.',
    },
    tricepsShortForearms: {
      why: 'With a short forearm you are strong on extensions, and machines fit you.',
      do: 'With a bar, use a rather wide grip.',
    },
    tricepsElbowAngle: {
      why: 'If a straight bar bothers you on biceps, it will bother you on triceps too.',
      do: 'Use a rope or an EZ bar.',
    },
  },
};
