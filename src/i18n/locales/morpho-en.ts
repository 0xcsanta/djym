import type { MorphoTexts } from './morpho-fr';

/** Body proportion analysis texts (English). Same keys as morpho-fr.ts. */
export const morphoEn: MorphoTexts = {
  title: 'Your proportions',
  back: 'Back',
  entry: 'Proportions and exercises',
  entryHint: 'Arm, thigh and collarbone length: what it changes for you.',
  entryDone: 'View',

  intro: {
    title: 'Exercises picked for your build',
    body: 'Two people of the same height do not have the same levers. Long thighs change the squat, long forearms change the curl. djym spots your proportions and explains what to adjust.',
    points: {
      private: 'The photo is analysed on your phone. It is never sent or saved.',
      stored: 'Only the result (“long arms”, for example) is kept, on this device only.',
      control: 'You can correct or erase everything whenever you want.',
    },
    consent: 'I agree to djym analysing my proportions on this device to suggest exercises.',
    consentNeeded: 'Tick the box to continue.',
    withPhoto: 'Start with a photo',
    withoutPhoto: 'Fill in without a photo',
    policy: 'Read the privacy policy',
  },

  guide: {
    title: 'The photo',
    steps: {
      place: 'Set your phone at hip height, upright, about 3 metres away. Use the timer or ask someone.',
      stand: 'Stand tall, facing the camera, feet under your hips, arms straight and slightly away from your body.',
      frame: 'Your whole body must be visible, head to feet, with a little margin.',
      clothes: 'Shirtless or in a sports bra is more accurate. If you prefer, keep a fitted t-shirt on.',
    },
    alone: 'Only photograph yourself.',
    camera: 'Take the photo',
    library: 'Choose a photo',
    download: 'The first time, the analysis tool (19 MB) is downloaded. Wi-Fi is best.',
    native: 'Photo analysis currently works in the web version (djym.app). You can fill in your profile without a photo.',
  },

  analyzing: 'Analysing on your phone…',
  analyzingHint: 'A few seconds. Nothing is sent.',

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
    armsClose: 'Your arms are against your body or raised too high. Move them out just a little, straight down.',
    tilted: 'The photo is tilted. Keep the phone upright, at hip height.',
    small: 'You are too far away or the photo is too small. Move closer while staying fully visible.',
    unstable: 'The measurement is not stable enough on this photo. Try a plain background and more light.',
  },
  retry: 'Take another photo',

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
    progress: '{{done}} of {{total}}',
  },

  traits: {
    clavicles: {
      name: 'Collarbones',
      about: 'The width of your shoulders, bone-wise.',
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
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'Short lever: weights go up easily on curls and extensions.',
        mid: 'Common proportion.',
        high: 'Long lever: at equal weight, a curl or extension is harder for you. It is not a lack of strength.',
      },
    },
    femurs: {
      name: 'Thighs (femurs)',
      about: 'Their length compared with your torso.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'You can squat deep while staying fairly upright.',
        mid: 'Common proportion: your squat leans a normal amount.',
        high: 'In a squat, you must lean further forward to stay balanced. That is geometry, not bad technique.',
      },
    },
    tibias: {
      name: 'Shins',
      about: 'Their length compared with your thighs.',
      levels: { low: 'Short', mid: 'Average', high: 'Long' },
      meaning: {
        low: 'Your knees do not travel far when you bend your legs, so your hips go further back.',
        mid: 'Common proportion.',
        high: 'Your knees can travel far forward, which helps you stay upright in a squat. Calves stretched over a long bone often look slimmer.',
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
        high: 'Every grip is open to you, straight bar included.',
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
        high: 'The bar reaches your chest sooner: shorter path, less shoulder stretch.',
      },
    },
  },

  advice: {
    title: 'Your exercises',
    hint: 'What probably suits you best, and how to adjust the rest.',
    empty: 'Nothing stands out in your profile. Good news: classic settings suit you, so pick the exercises you enjoy.',
    neutral: 'Nothing to change for: {{list}}.',
    toTry: 'Worth trying',
    more: 'Why and how',
    less: 'Show less',
    how: 'How to adjust',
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
    see: 'See my analysis',
  },

  rules: {
    squatLongFemurs: {
      why: 'Your thighs are long compared with your torso: to stay balanced, you lean further forward. Glutes and lower back work more, quads a little less.',
      do: 'Take a slightly wider stance with toes out, and raise your heels (wedge or lifting shoes). To target the quads, the hack squat and leg press solve the problem.',
    },
    squatShortFemurs: {
      why: 'Your thighs are short compared with your torso: you stay upright even when you go deep.',
      do: 'The barbell squat can be your main thigh exercise, as deep as you stay stable.',
    },
    squatStiffAnkles: {
      why: 'Your ankles limit how far your knees go, which tips your torso forward or lifts your heels.',
      do: 'Put a 1 to 2 cm wedge under your heels, or wear lifting shoes. Also stretch your calves with a bent knee for a few minutes a week.',
    },
    squatMobileAnkles: {
      why: 'Your mobile ankles let your knees travel, which helps you stay upright.',
      do: 'Make the most of it with a full range of motion, heels down.',
    },
    squatLongTibias: {
      why: 'With long shins, your knees travel far forward: your torso stays more upright.',
      do: 'Let your knees go past your toes, that is normal for you.',
    },
    squatShortTibias: {
      why: 'With shins that are short compared with your thighs, your hips go further back as you descend.',
      do: 'On the leg press, try your feet slightly lower on the platform to work the quads, heels flat.',
    },
    deadliftLongArms: {
      why: 'Your long arms let you start higher: the bar path is shorter and your back more upright.',
      do: 'The conventional deadlift should suit you well. Keep the bar against your legs.',
    },
    deadliftShortArms: {
      why: 'With short arms, you must go lower to grab the bar, which tips your back forward at the start.',
      do: 'Try the trap bar, the sumo stance, or a bar raised a few centimetres on blocks.',
    },
    deadliftLongTorso: {
      why: 'A long torso gives your lower back more leverage to hold. In one study on beginners, longer torsos did slightly better with sumo.',
      do: 'Compare sumo and conventional over a few weeks, and keep one exercise for your lower back.',
    },
    deadliftLongFemurs: {
      why: 'With long thighs, your hips start high and your back leans quite a bit. That is your normal position.',
      do: 'Do not try to sit down into the start: shoulders just over the bar, flat back, and push into the floor.',
    },
    hamstringsLongFemurs: {
      why: 'Long thighs stretch the back of your leg a lot when you lean over: exercises with nearly straight legs work well for you.',
      do: 'Build around the Romanian deadlift, with a moderate weight and a slow descent.',
    },
    hamstringsLongTibias: {
      why: 'On leg curl machines, a long shin makes a longer lever: at equal weight, it is harder for you.',
      do: 'Do not compare your weights with others. Set the pad just above your heels, always in the same place.',
    },
    calvesShort: {
      why: 'Your calf muscle is short with a long tendon. It usually gains size more slowly.',
      do: 'Train it 2 to 3 times a week, with a one second pause at the bottom, fully stretched. And be patient.',
    },
    calvesLong: {
      why: 'Your calf muscle reaches low: it usually responds well to training.',
      do: 'A few sets a week through a full range are often enough.',
    },
    calvesStiffAnkles: {
      why: 'Stiff ankles shorten the bottom of the movement, where the calf works stretched.',
      do: 'Go down slowly and hold 2 seconds at the bottom. You train the calf and your mobility at once.',
    },
    benchLongArms: {
      why: 'With long arms, the bar travels further and the shoulder is more stretched at the bottom. On average, long arms go with a slightly lighter bench press.',
      do: 'Lower under control, elbows about 45° from your body. If your shoulder pulls at the bottom, switch to dumbbells or a machine: they build muscle just as well.',
    },
    benchShortArms: {
      why: 'With short arms, the bar does not travel far: an advantage on the bench press.',
      do: 'Keep it as your main exercise and add a fly, which stretches the chest more.',
    },
    benchFlatRibcage: {
      why: 'With a flat rib cage, your elbows drop below your shoulders before the bar touches your chest.',
      do: 'Squeeze your shoulder blades, keep your elbows fairly close and stop 2 or 3 cm above your chest if your shoulder pulls.',
    },
    benchThickRibcage: {
      why: 'With a deep rib cage, the bar reaches your chest sooner: shorter path, less shoulder stretch.',
      do: 'The barbell bench press suits you. Touch your chest, without bouncing.',
    },
    benchWideClavicles: {
      why: 'With long collarbones, the front of the shoulder often takes a good share of the work, and keeping your shoulder blades squeezed needs more focus.',
      do: 'Squeeze your shoulder blades before every set. Starting with a fly helps you feel your chest better.',
    },
    benchNarrowClavicles: {
      why: 'The right grip width depends on your shoulders: yours will be narrower than other people’s.',
      do: 'Grip about one and a half times your shoulder width, forearms vertical at the bottom. Any wider puts more stress on the shoulder.',
    },
    overheadLongForearms: {
      why: 'With long forearms, going very low stretches the shoulder a lot.',
      do: 'Stop around chin or ear level, elbows slightly forward. Avoid starting with the behind-the-neck version.',
    },
    overheadShortForearms: {
      why: 'With short forearms, your shoulder stays comfortable at the bottom.',
      do: 'You can use a full range of motion, with a barbell or dumbbells.',
    },
    overheadNarrowClavicles: {
      why: 'With short collarbones, a bar behind the neck leaves little room for the shoulder.',
      do: 'Stay in front of your head, with dumbbells or a machine.',
    },
    lateralNarrowClavicles: {
      why: 'Bones do not get wider, but the side of the shoulder does. It is what changes your width the most.',
      do: 'Put lateral raises early in your workout, 2 to 3 times a week, without shrugging.',
    },
    lateralWideClavicles: {
      why: 'With wide shoulders, the front already works a lot on presses. The rear easily falls behind.',
      do: 'Add a rear shoulder exercise to every upper body workout.',
    },
    lateralLongArms: {
      why: 'Long arms, long lever: a raise with 8 kg asks more of you than of someone with short arms.',
      do: 'Go lighter without worry, elbows slightly bent. Your shoulder works just as hard.',
    },
    backLongArms: {
      why: 'Your long arms lengthen pull-ups and pulldowns: doing fewer reps than others is normal.',
      do: 'Start with straight arms, drive your elbows to your hips and stop when they reach your body. No need to force your chin very high.',
    },
    backShortArms: {
      why: 'With short arms, your pull-ups are shorter, so more accessible.',
      do: 'Make pull-ups your main exercise, and add weight once you pass 10 clean reps.',
    },
    backLongTorso: {
      why: 'With a long torso, the lats often look high and the lower back has more to hold.',
      do: 'Add a one-arm pulldown, elbow to hip, and an exercise for your lower back.',
    },
    backWideClavicles: {
      why: 'With long collarbones, the mid back is harder to work fully.',
      do: 'Include horizontal rows and hold one second with your shoulder blades squeezed.',
    },
    backLimitedSupination: {
      why: 'Palms-up grips twist your wrists and elbows.',
      do: 'Prefer neutral handles (palms facing each other) or rotating handles.',
    },
    bicepsLongForearms: {
      why: 'A long forearm is a long lever: at equal weight, the curl is harder for you.',
      do: 'Go lighter. Let your elbows drift back a little, or use a cable. On the preacher bench, keep a slight bend at the bottom.',
    },
    bicepsShortForearms: {
      why: 'With short forearms, weights go up well and the preacher bench stays comfortable.',
      do: 'Work strictly through a full range, with one exercise where your arm is behind your body to stretch the biceps.',
    },
    bicepsElbowAngle: {
      why: 'Your forearm points outwards: a straight bar strains your wrists and elbows.',
      do: 'Choose the EZ bar, dumbbells or a one-arm cable, which follow your natural angle.',
    },
    bicepsLimitedSupination: {
      why: 'Turning your palms up is hard for you: a straight bar will be uncomfortable.',
      do: 'EZ bar, hammer grip or reverse curl: the muscle works, the wrist stays relaxed.',
    },
    bicepsShortMuscle: {
      why: 'The gap near your elbow comes from where the tendon attaches. The muscle just underneath can fill it.',
      do: 'Add hammer or reverse curls. Control the end of the descent, without letting go suddenly.',
    },
    bicepsLongMuscle: {
      why: 'Your biceps reaches close to the elbow: it works well along its whole length.',
      do: 'Use the stretch, for example with the incline curl, arms behind your body.',
    },
    tricepsLongForearms: {
      why: 'Long lever, more elbow stress: skull crushers quickly get hard on the joints.',
      do: 'Prefer the rope pushdown or the close-grip bench press. Let your elbows open a little.',
    },
    tricepsShortForearms: {
      why: 'With short forearms, extensions are comfortable and easy to load.',
      do: 'Keep one extension with your arms overhead, which stretches the triceps the most.',
    },
  },
};
