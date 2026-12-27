/**
 * Textes de l'analyse de morphologie (français). Règles : src/lib/morpho-rules.ts.
 * Ton : on décrit des leviers, jamais un « bon » ou un « mauvais » corps, et rien n'est interdit.
 */
export const morphoFr = {
  title: 'Ta morphologie',
  entry: 'Morphologie et exercices',
  entryDone: 'Voir',

  intro: {
    body: 'Deux personnes de même taille n’ont pas les mêmes leviers. Des cuisses longues changent le squat, des avant-bras longs changent le curl. djym repère tes proportions et t’explique quoi régler.',
    points: {
      private: 'La photo est analysée sur ton téléphone. Elle n’est ni envoyée, ni enregistrée.',
      stored: 'Seuls le résultat (« bras longs », tour de taille estimé…) et la position de tes articulations sont gardés, sur cet appareil uniquement.',
      control: 'Tu peux tout corriger ou tout effacer quand tu veux.',
    },
    consent: 'J’accepte que djym analyse mes proportions et mes mensurations sur cet appareil pour me conseiller des exercices.',
    consentNeeded: 'Coche la case pour continuer.',
    withPhoto: 'Commencer avec une photo',
    withoutPhoto: 'Remplir sans photo',
    policy: 'Lire la politique de confidentialité',
  },

  guide: {
    steps: {
      helper: 'Le mieux, c’est de demander à quelqu’un de te prendre en photo.',
      placeLive: 'Le téléphone doit être bien vertical, à hauteur de tes hanches, à environ 3 mètres de toi (4 grands pas). djym guide à voix haute et prend la photo tout seul.',
      place: 'Le téléphone doit être bien vertical, à hauteur de tes hanches, à environ 3 mètres de toi (4 grands pas). Sans aide, utilise le retardateur.',
      stand: 'Tiens-toi droit, de face, pieds sous les hanches, bras tendus et bien décollés du corps, comme un A.',
      sideStand: 'Tiens-toi droit, de profil, bras tendus devant toi à hauteur d’épaules : on voit mieux la poitrine et le ventre.',
      takes: 'djym prend 3 photos de face, puis 2 de profil pour estimer tes tours de taille, de poitrine et de cuisse. Compte une minute.',
      several: 'Prends 2 ou 3 photos si tu peux, en te replaçant entre chaque : djym garde la valeur du milieu.',
      frame: 'On doit te voir en entier, des pieds à la tête, avec un peu de marge.',
      clothesNeutral: 'Mets une tenue de sport près du corps : on voit mieux les épaules, les hanches et les genoux.',
      clothes: 'Torse nu ou en brassière de sport, c’est plus précis. Si tu préfères, garde un t-shirt près du corps.',
    },
    alone: 'Il faut être seul sur l’image.',
    withHelp: 'On me prend en photo',
    solo: 'Je me prends en photo',
    camera: 'Prendre la photo',
    library: 'Choisir jusqu’à 3 photos',
    libraryOne: 'Choisir une photo',
    cancel: 'Annuler',
    download: 'La première fois, l’outil d’analyse (19 Mo) se télécharge. Mieux vaut être en Wi-Fi.',
    native: 'L’analyse par photo marche pour l’instant dans la version web (djym.app). Tu peux remplir ton profil sans photo.',
  },

  onboarding: {
    title: 'Des exercices choisis pour ton corps',
    hint: 'Avec une photo, djym estime tes proportions et marque d’une étoile les exercices qui te conviennent le mieux. C’est facultatif.',
    now: 'Prendre la photo maintenant',
    nowManual: 'Remplir mon profil maintenant',
    later: 'Plus tard',
    where: 'Tu pourras le faire quand tu veux dans Profil > Morphologie et exercices.',
    continue: 'Continuer',
  },

  recommended: {
    label: 'Conseillé pour toi',
    filter: 'Pour toi',
    caution: 'Avec précaution',
    cautionList: 'À faire avec précaution',
    legend: 'L’étoile marque ces exercices partout dans l’app. Le triangle signale ceux que certains spécialistes déconseillent pour ta morphologie.',
  },

  analyzing: 'Analyse sur ton téléphone…',
  analyzingHint: 'Quelques secondes. Rien n’est envoyé.',

  live: {
    starting: 'La caméra se prépare…',
    hold: 'Parfait, ne bouge plus',
    done: 'C’est bon, tu peux bouger.',
    skipSide: 'Terminer sans le profil',
    take: {
      front: 'De face, photo {{n}} sur {{total}}',
      side: 'De profil, photo {{n}} sur {{total}}',
    },
    pause: {
      again: 'C’est pris. Fais deux pas sur place et reprends la pose',
      differ: 'Les photos ne sont pas d’accord, on en refait une. Replace-toi',
      side: 'Face terminée. Mets-toi de profil, bras tendus devant toi',
    },
    degrees: 'Il penche de {{count}}°. Vise 0.',
    voice: 'Consignes à voix haute',
    flip: 'Changer de caméra',
    ok: 'c’est bon',
    todo: 'à corriger',
    steps: {
      phone: 'Téléphone',
      distance: 'Distance',
      pose: 'Pose',
    },
    hints: {
      level: 'Penche moins ton téléphone',
      roll: 'Ton téléphone penche sur le côté',
      nobody: 'Place-toi devant la caméra, en entier',
      many: 'Il faut être seul devant la caméra',
      farther: 'Éloigne-toi',
      closer: 'Rapproche-toi',
      center: 'Mets-toi au milieu',
      raise: 'Monte le téléphone à hauteur de hanche',
      lower: 'Baisse le téléphone à hauteur de hanche',
      hidden: 'Je te vois mal, ajoute de la lumière',
      turned: 'Mets-toi bien de face',
      leaning: 'Tiens-toi plus droit',
      posture: 'Jambes et bras tendus, pieds sous les hanches',
      armsClose: 'Écarte un peu plus les bras, comme un A',
      profile: 'Mets-toi bien de profil',
      armsForward: 'Tends les bras devant toi, à hauteur d’épaules',
      tilted: 'Tiens-toi plus droit',
    },
  },

  errors: {
    unsupported: 'Ce navigateur ne peut pas faire l’analyse. Mets-le à jour, ou remplis ton profil sans photo.',
    load: 'L’outil d’analyse ne s’est pas chargé. Vérifie ta connexion et réessaie.',
    image: 'Cette image ne s’ouvre pas. Essaie avec une autre photo.',
    nobody: 'Je ne vois personne en entier sur la photo.',
    many: 'Il y a plusieurs personnes sur la photo. Il faut être seul.',
    cropped: 'Il manque une partie du corps. On doit te voir des pieds à la tête, avec un peu de marge.',
    hidden: 'Une épaule, un bras ou une jambe est mal visible. Essaie avec plus de lumière et une tenue plus près du corps.',
    turned: 'Tu n’es pas tout à fait de face. Mets les épaules et les hanches face à l’appareil.',
    posture: 'Tiens-toi droit, jambes et bras tendus, pieds sous les hanches.',
    leaning: 'Le téléphone est sans doute penché vers le haut ou vers le bas. Mets-le bien vertical, à hauteur de hanche, à 3 mètres.',
    camera: 'La caméra guidée ne marche pas sur cet appareil. Touche « Prendre la photo » pour ouvrir ton appareil photo.',
    cameraDenied: 'La caméra est bloquée. Autorise-la dans les réglages du navigateur, ou touche « Prendre la photo » pour ouvrir ton appareil photo.',
    profile: 'Tu n’es pas tout à fait de profil. Tourne-toi jusqu’à ce qu’une épaule cache l’autre.',
    armsForward: 'Tends les bras devant toi, à hauteur d’épaules, pour qu’on voie ta poitrine et ton ventre.',
    armsClose: 'Tes bras sont collés au corps ou trop levés. Écarte-les un peu, tendus vers le bas.',
    tilted: 'La photo est penchée. Garde le téléphone bien vertical, à hauteur de hanche.',
    small: 'Tu es trop loin ou la photo est trop petite. Rapproche-toi en restant visible en entier.',
    unstable: 'La mesure n’est pas assez stable sur cette photo. Essaie avec un fond simple et plus de lumière.',
  },

  photo: {
    title: 'Ta photo',
    standOut: 'Ce qui ressort : {{list}}.',
    nothing: 'Tes proportions sont dans la moyenne.',
    item: '{{name}} {{level}}',
    percent: '{{value}} %',
    lengthValue: '{{value}} cm',
    lengthUnit: 'cm',
    lengthName: 'Centimètres',
    percentName: 'Pourcentages',
    mean: 'moy. {{value}}',
    length: 'Environ {{value}}. À ta taille, la moyenne est de {{mean}}.',
    needHeight: 'Il manque ta taille pour calculer les longueurs.',
    addHeight: 'Ajouter ma taille',
    average: 'La moyenne est de {{mean}} %.',
    corrected: 'Tu as corrigé : {{level}}. C’est ta réponse qui compte pour les conseils.',
    figure: 'Les points posés sur ton corps',
    how: 'djym pose 12 points sur tes articulations et compare les distances entre eux. L’échelle vient de ta taille, du haut du crâne aux chevilles : un ordre d’idée, pas une mesure au mètre.',
    temporary: 'Ta photo s’efface dès que tu quittes cette page. Seuls les points restent, sur cet appareil.',
    old: 'Refais la photo pour voir où djym pose les points.',
    next: 'Voir mes exercices conseillés',
  },

  points: {
    open: 'Corriger les points',
    title: 'Corriger les points',
    hint: 'Touche près d’un point et fais glisser ton doigt : il suit le mouvement. Vise le milieu de l’articulation. Les flèches servent au réglage fin.',
    save: 'Enregistrer les points',
    joints: {
      shoulder: 'Épaule',
      elbow: 'Coude',
      wrist: 'Poignet',
      hip: 'Hanche',
      knee: 'Genou',
      ankle: 'Cheville',
    },
    move: {
      left: '{{name}} : vers la gauche',
      right: '{{name}} : vers la droite',
      up: '{{name}} : vers le haut',
      down: '{{name}} : vers le bas',
    },
  },

  girths: {
    title: 'Tes tours estimés',
    chest: 'Tour de poitrine',
    waist: 'Tour de taille',
    thigh: 'Tour de cuisse',
    arm: 'Tour de bras',
    about: 'environ {{value}}',
    needSide: 'Il manque le profil',
    unseen: 'Pas assez visible',
    addSide: 'Ajouter la photo de profil',
    redo: 'Refais la photo pour estimer aussi tes tours de poitrine, de taille, de cuisse et de bras.',
    how: 'Une photo ne montre pas la forme exacte du corps : ces tours peuvent être faux de plusieurs centimètres. Pour suivre tes progrès, le mètre ruban reste plus précis.',
    weighed: 'Ton dernier poids noté sert aussi au calcul.',
    unweighed: 'Note ton poids dans Mensurations pour un calcul plus juste.',
  },

  tape: {
    title: 'Comparer au mètre ruban',
    hint: 'Mesure-toi au mètre et note ce que tu trouves : djym te montre l’écart avec la photo. Demande à quelqu’un de t’aider, c’est plus juste. Ces chiffres restent sur cet appareil.',
    unit: 'cm',
    found: 'Photo : {{value}}.',
    gap: 'Écart : {{value}}.',
    save: 'Enregistrer',
    copy: 'Copier le tableau',
    copied: 'Copié',
    columns: 'Mesure;Photo (cm);Mètre (cm);Écart (cm)',
    how: {
      clavicles: 'Dans le dos, d’une pointe d’épaule à l’autre (les deux os).',
      torso: 'Hauteur du sol à la pointe de l’épaule, moins hauteur du sol à l’os sur le côté de la hanche.',
      arms: 'De la pointe de l’épaule à l’os du poignet, bras tendu.',
      forearms: 'Du pli du coude, côté extérieur, à l’os du poignet.',
      femurs: 'De l’os sur le côté de la hanche au milieu du genou, sur le côté.',
      tibias: 'Du milieu du genou, sur le côté, à l’os de la cheville.',
      chest: 'Autour de la poitrine, au niveau des tétons, bras baissés, sans gonfler.',
      waist: 'Au niveau du nombril, ventre relâché.',
      thigh: 'Juste sous la fesse, debout, sans contracter.',
      arm: 'Au plus large du bras, bras tendu et relâché.',
    },
  },

  profile: {
    title: 'Ton profil',
    fromPhoto: 'Estimé d’après ta photo : un ordre d’idée, pas une mesure au mètre. Touche une ligne pour la corriger.',
    manual: 'Rempli par toi. Touche une ligne pour la changer.',
    unknown: 'À remplir',
    unsure: 'Limite',
    unsureHint: 'Tu es proche de la limite entre deux catégories : fie-toi aussi à ce que tu ressens.',
    edit: 'Toi, c’est plutôt…',
    clearTrait: 'Je ne sais pas',
    redo: 'Refaire la photo',
    addPhoto: 'Mesurer avec une photo',
    gauge: '{{name}} : {{value}}',
  },

  tests: {
    title: 'Les petits tests',
    hint: 'Une photo ne montre pas tout. Ces tests prennent une minute chacun et sont facultatifs.',
  },

  traits: {
    clavicles: {
      name: 'Clavicules',
      about: 'La largeur de tes épaules, côté os.',
      measure: 'La largeur de tes épaules fait {{value}} % de la longueur entre tes épaules et tes chevilles.',
      levels: { low: 'Courtes', mid: 'Moyennes', high: 'Longues' },
      meaning: {
        low: 'Épaules plutôt étroites. Les pectoraux ont un trajet court, souvent faciles à sentir. Le côté de l’épaule est le muscle qui change le plus ta largeur.',
        mid: 'Largeur d’épaules courante : les réglages habituels te vont.',
        high: 'Épaules plutôt larges. Au développé couché, l’avant de l’épaule a tendance à prendre le travail, et le milieu du dos demande plus d’attention.',
      },
    },
    torso: {
      name: 'Buste',
      about: 'La longueur entre les épaules et les hanches.',
      measure: 'Ton buste fait {{value}} % de la longueur entre tes épaules et tes chevilles.',
      levels: { low: 'Court', mid: 'Moyen', high: 'Long' },
      meaning: {
        low: 'Buste court, donc jambes longues en proportion. Le dos a moins de levier à tenir quand tu te penches.',
        mid: 'Proportion courante entre buste et jambes.',
        high: 'Buste long. Le bas du dos a plus de levier à tenir quand tu te penches, il mérite un travail régulier.',
      },
    },
    arms: {
      name: 'Bras',
      about: 'La longueur totale du bras, de l’épaule au poignet.',
      measure: 'Ton bras, jusqu’au poignet, fait {{value}} % de la longueur entre tes épaules et tes chevilles.',
      levels: { low: 'Courts', mid: 'Moyens', high: 'Longs' },
      meaning: {
        low: 'La barre fait moins de chemin quand tu pousses ou tires, mais tu dois descendre plus bas pour la prendre au sol.',
        mid: 'Longueur courante : les réglages habituels te vont.',
        high: 'La barre fait plus de chemin quand tu pousses ou tires : à charge égale, tu travailles plus. En échange, tu pars de plus haut au soulevé de terre.',
      },
    },
    forearms: {
      name: 'Avant-bras',
      about: 'Leur longueur par rapport au haut du bras.',
      measure: 'Ton avant-bras fait {{value}} % de la longueur du haut de ton bras.',
      levels: { low: 'Courts', mid: 'Moyens', high: 'Longs' },
      meaning: {
        low: 'Petit levier : les charges montent facilement sur les curls, les extensions et les développés.',
        mid: 'Proportion courante.',
        high: 'Grand levier : à poids égal, un curl ou une extension est plus dur pour toi. Aux développés, tes coudes descendent plus bas, ce qui expose plus les pectoraux et les épaules.',
      },
    },
    femurs: {
      name: 'Cuisses (fémurs)',
      about: 'Leur longueur par rapport au buste.',
      measure: 'Tes cuisses font {{value}} % de la longueur de ton buste.',
      levels: { low: 'Courtes', mid: 'Moyennes', high: 'Longues' },
      meaning: {
        low: 'Tu peux squatter bas en restant assez droit.',
        mid: 'Proportion courante : ton squat penche normalement.',
        high: 'En squat, tu dois te pencher davantage pour garder l’équilibre. C’est ta morphologie, pas une mauvaise technique. Le soulevé de terre, lui, te va souvent bien.',
      },
    },
    tibias: {
      name: 'Tibias',
      about: 'Leur longueur par rapport aux cuisses.',
      measure: 'Tes tibias font {{value}} % de la longueur de tes cuisses.',
      levels: { low: 'Courts', mid: 'Moyens', high: 'Longs' },
      meaning: {
        low: 'Les mollets paraissent vite volumineux. Les cuisses demandent un peu plus de travail.',
        mid: 'Proportion courante.',
        high: 'Sur un os long, les mollets paraissent plus fins et demandent plus de travail.',
      },
    },
    ankles: {
      name: 'Chevilles',
      about: 'Jusqu’où ton genou peut avancer, talon au sol.',
      how: 'Pieds nus face à un mur, avance le genou pour toucher le mur sans décoller le talon. Recule le pied petit à petit, puis mesure du gros orteil au mur.',
      levels: { low: 'Raides', mid: 'Moyennes', high: 'Souples' },
      options: { low: 'Moins de 9 cm', mid: '9 à 13 cm', high: 'Plus de 13 cm' },
      meaning: {
        low: 'Le genou avance peu : en squat, tu te penches plus ou tes talons décollent. Ça se compense, et ça s’améliore.',
        mid: 'Mobilité courante.',
        high: 'Tes genoux avancent librement, un vrai plus pour descendre bas.',
      },
    },
    biceps: {
      name: 'Biceps',
      about: 'La place entre le muscle et le pli du coude.',
      how: 'Plie le coude à angle droit, paume vers toi, et contracte fort. Compte combien de doigts passent entre la fin du biceps et le pli du coude.',
      levels: { low: 'Court', mid: 'Moyen', high: 'Long' },
      options: { low: '3 doigts ou plus', mid: '2 doigts', high: '1 doigt ou moins' },
      meaning: {
        low: 'Il reste un creux près du coude. C’est l’attache du tendon, l’entraînement ne la déplace pas. En revanche, le muscle placé dessous peut remplir cette zone.',
        mid: 'Longueur courante.',
        high: 'Le muscle descend près du coude et remplit tout le bras.',
      },
    },
    calves: {
      name: 'Mollets',
      about: 'La hauteur où s’arrête le muscle.',
      how: 'Monte sur la pointe des pieds devant un miroir et regarde où s’arrête la partie bombée du mollet.',
      levels: { low: 'Hauts', mid: 'Moyens', high: 'Bas' },
      options: { low: 'Dans le tiers du haut', mid: 'Vers le milieu', high: 'Sous le milieu' },
      meaning: {
        low: 'Muscle court et tendon long : du ressort pour courir et sauter, mais un volume plus lent à gagner.',
        mid: 'Longueur courante.',
        high: 'Muscle long : en général, il prend du volume plus facilement.',
      },
    },
    elbows: {
      name: 'Coudes',
      about: 'L’angle entre le bras et l’avant-bras, bras tendu.',
      how: 'Bras le long du corps, tendus, paumes vers l’avant. Regarde si l’avant-bras part vers l’extérieur ou s’il reste dans l’axe du bras.',
      levels: { low: 'Droits', mid: 'Angle léger', high: 'Angle marqué' },
      options: { low: 'Dans l’axe', mid: 'Un peu vers l’extérieur', high: 'Nettement vers l’extérieur' },
      meaning: {
        low: 'Ton avant-bras suit l’axe du bras : la barre droite tombe bien dans les mains.',
        mid: 'Angle courant.',
        high: 'Une barre droite oblige tes poignets à se tordre pour suivre. Une barre EZ ou des haltères règlent ça.',
      },
    },
    supination: {
      name: 'Paumes vers le haut',
      about: 'L’aisance à tourner les paumes vers le plafond.',
      how: 'Coudes collés au corps et pliés à angle droit, tourne les paumes vers le plafond sans bouger les coudes.',
      levels: { low: 'Difficile', mid: 'Moyen', high: 'Facile' },
      options: { low: 'Elles restent penchées', mid: 'À plat, en forçant un peu', high: 'À plat, sans effort' },
      meaning: {
        low: 'Tes poignets n’aiment pas les prises paumes vers le haut. Les prises neutres (paumes face à face) seront plus confortables.',
        mid: 'Aisance courante.',
        high: 'La barre droite, paumes vers le haut, te convient. Paumes vers le bas, ça peut être moins confortable.',
      },
    },
    ribcage: {
      name: 'Cage thoracique',
      about: 'L’épaisseur de ton torse, vu de profil.',
      how: 'Regarde-toi de profil dans un miroir, sans gonfler la poitrine.',
      levels: { low: 'Plate', mid: 'Moyenne', high: 'Épaisse' },
      options: { low: 'Plutôt plate', mid: 'Entre les deux', high: 'Plutôt épaisse' },
      meaning: {
        low: 'Au développé couché, la barre descend plus bas par rapport à l’épaule, qui est donc plus étirée.',
        mid: 'Épaisseur courante.',
        high: 'La barre touche la poitrine plus tôt : trajet plus court, épaule moins étirée.',
      },
    },
  },

  advice: {
    title: 'Tes exercices',
    hint: 'Ce qui te convient sans doute le mieux, et comment régler le reste.',
    empty: 'Rien de particulier ne ressort de ton profil. Bonne nouvelle : les réglages classiques te vont, choisis les exercices que tu aimes.',
    neutral: 'Rien à changer pour : {{list}}.',
    toTry: 'À essayer',
    start: 'Ajoute une photo ou remplis tes proportions pour voir les exercices qui te conviennent.',
  },
  verdicts: { good: 'À l’aise', mixed: 'Du pour et du contre', adapt: 'À adapter', neutral: 'À savoir' },
  evidence: {
    title: 'D’où ça vient',
    study: 'Étude',
    mechanics: 'Mécanique',
    authors: 'Expérience',
    studyHint: 'Étude : au moins une étude scientifique va dans ce sens, souvent sur peu de personnes et avec un effet modéré.',
    mechanicsHint: 'Mécanique : ça se déduit des leviers et de l’amplitude.',
    authorsHint: 'Expérience : observation d’entraîneurs et d’auteurs, peu ou pas vérifiée par des études.',
  },
  movements: {
    squat: 'Squat et cuisses',
    deadlift: 'Soulevé de terre',
    hamstrings: 'Ischios',
    calves: 'Mollets',
    bench: 'Pectoraux',
    overhead: 'Développé épaules',
    lateral: 'Côté et arrière d’épaule',
    back: 'Dos',
    biceps: 'Biceps',
    triceps: 'Triceps',
  },

  disclaimer:
    'Ces conseils sont des points de départ, pas des règles. Ta morphologie ne décide ni de ton potentiel, ni de ce que tu as le droit de faire. Essaie, garde ce que tu sens bien et qui progresse. Ce n’est pas un avis médical : en cas de douleur, vois un professionnel de santé.',
  delete: 'Effacer mon analyse',
  deleteConfirm: 'Effacer définitivement',
  deleteHint: 'Ton profil de morphologie sera effacé de cet appareil. Rien n’est gardé ailleurs.',

  card: {
    title: 'Pour ta morphologie',
    notForYou: 'Pas recommandé pour toi',
    insteadOf: 'Conseillé à la place de : {{list}}.',
    instead: 'À la place : {{list}}.',
    inFavor: 'En ta faveur',
    care: 'Si tu le fais quand même : charge légère, mouvement contrôlé, et stop si ça fait mal.',
    source: 'D’après certains spécialistes de l’anatomie en musculation. Un point de départ, pas une interdiction.',
    more: 'Que faire ? Voir le diagnostic complet',
    less: 'Réduire',
    why: 'Pourquoi ?',
  },

  rules: {
    squatLongFemursShortTibias: {
      why: 'Cuisses longues et tibias courts : tu seras sans doute moins à l’aise au hack squat, et plutôt fort au leg extension.',
      do: 'Appuie-toi sur le leg extension, et ne juge pas tes progrès sur tes charges au hack squat.',
    },
    squatLongFemurs: {
      why: 'Tes cuisses sont longues par rapport à ton buste : au squat, tu dois te pencher pour garder l’équilibre. Les fessiers et le bas du dos prennent le travail à la place des quadriceps, et le dos est plus exposé.',
      do: 'Pour les quadriceps, passe surtout par les machines. Si tu squattes : talons surélevés, pieds plus écartés, et arrête la descente dès que ton buste plonge. Un banc derrière toi (box squat) donne un repère, à toucher doucement.',
    },
    squatLongFemursLongTibias: {
      why: 'Cuisses longues et tibias longs : tu seras sans doute plus fort au hack squat, et tu manqueras de puissance au leg extension.',
      do: 'Mets le hack squat en premier, et prends léger au leg extension sans t’en inquiéter.',
    },
    squatShortFemurs: {
      why: 'Tes cuisses sont courtes par rapport à ton buste : tu restes droit en descendant, et le travail va surtout aux quadriceps.',
      do: 'Le squat à la barre peut être ton exercice principal pour les cuisses.',
    },
    squatStiffAnkles: {
      why: 'Tes chevilles bloquent l’avancée des genoux : les fesses reculent, le dos se penche, et le bas du dos s’arrondit si tu descends trop.',
      do: 'Surélève les talons (cale ou chaussures d’haltérophilie), ne descends pas plus bas que les cuisses à l’horizontale, et étire souvent tes mollets.',
    },
    squatMobileAnkles: {
      why: 'Tes chevilles souples laissent avancer les genoux : ton buste reste plus droit.',
      do: 'Tu peux descendre plus bas que la moyenne, tant que le bas du dos ne s’arrondit pas.',
    },
    squatLongTibias: {
      why: 'Avec des tibias longs, déplacer un peu les pieds sur la presse ou le hack squat change beaucoup le travail, et la torsion au genou.',
      do: 'Trouve un placement confortable pour les genoux, puis garde toujours le même.',
    },
    deadliftLongFemursShortArms: {
      why: 'Jambes longues et bras courts : pour attraper la barre au sol, tu risques d’arrondir le dos.',
      do: 'Raccourcis le mouvement : barre posée sur des cales ou un support, ou arrêt juste sous le genou.',
    },
    deadliftLongArms: {
      why: 'Tes bras longs te font partir de plus haut : tu as moins à descendre pour prendre la barre.',
      do: 'Le soulevé de terre classique devrait bien te convenir. Garde la barre contre les jambes et le dos plat.',
    },
    deadliftShortArms: {
      why: 'Avec des bras courts, tu dois te pencher davantage pour saisir la barre. L’exercice devient plus dur et plus risqué pour le dos.',
      do: 'Pars d’une barre surélevée, ou essaie le sumo, où le dos est moins penché au départ.',
    },
    deadliftLongTorso: {
      why: 'Buste long et jambes plus courtes : au départ, tes cuisses sont presque à l’horizontale, ce qui demande beaucoup d’énergie. Ton bas du dos a aussi plus à tenir.',
      do: 'Donne la priorité aux lombaires, avec un exercice dédié chaque semaine, et monte les charges doucement.',
    },
    deadliftLongFemurs: {
      why: 'Cuisses longues et buste court : tu pars jambes à demi fléchies, une position forte. Ton dos se penche un peu plus, et travaille plus.',
      do: 'C’est souvent un meilleur exercice pour toi que le squat. Dos plat du début à la fin.',
    },
    hamstringsLongFemurs: {
      why: 'Ton buste court fait moins levier sur le dos quand tu te penches : les exercices jambes presque tendues te conviennent. Sur des cuisses longues, le volume met quand même plus de temps à se voir.',
      do: 'Mets un exercice penché, jambes presque tendues, au centre de ton travail des ischios, dos plat.',
    },
    calvesShort: {
      why: 'Ton mollet s’arrête haut, avec un long tendon. Il est explosif, mais prend du volume plus difficilement.',
      do: 'Donne-lui plus de temps que la moyenne, en grande amplitude, et sois patient : il finit par répondre.',
    },
    calvesLong: {
      why: 'Ton mollet descend bas : il prend du volume facilement.',
      do: 'Un travail simple et régulier suffit en général.',
    },
    calvesLongTibias: {
      why: 'Sur un tibia long, le mollet est souvent court et remplit moins l’espace. Les résultats se voient plus lentement.',
      do: 'Passe plus de temps sur tes mollets que la moyenne, et place-les parfois en début de séance.',
    },
    calvesShortTibias: {
      why: 'Sur un tibia court, le mollet paraît vite volumineux.',
      do: 'Garde un travail régulier, et mets plutôt ton énergie sur les cuisses.',
    },
    calvesStiffAnkles: {
      why: 'Des chevilles raides réduisent l’amplitude de travail du mollet.',
      do: 'Étire tes mollets souvent, les jours de séance comme les autres.',
    },
    benchLongForearms: {
      why: 'C’est surtout la longueur des avant-bras qui fixe l’amplitude au développé couché. Les tiens t’emmènent très bas : pectoraux, épaules et biceps sont très étirés, et le risque de blessure monte avec la charge.',
      do: 'Réduis la descente : développé au sol, ou une serviette pliée sur la poitrine pour arrêter la barre plus tôt. Pour les écartés, choisis une machine où c’est le coude qui pousse. À la poulie, croise bien les mains.',
    },
    benchLongArms: {
      why: 'Avec des bras longs, la barre fait beaucoup plus de chemin, et les pectoraux sont très étirés en bas. Tu parais moins fort alors que tu travailles plus.',
      do: 'Ne cherche pas l’amplitude complète avec du lourd : arrête-toi avant la poitrine, ou passe au développé au sol. Pareil pour les dips et les pompes.',
    },
    benchShortArms: {
      why: 'Avec des bras courts, la barre fait peu de chemin : tu peux charger plus, avec moins de risque.',
      do: 'Le développé couché peut être ton exercice principal.',
    },
    benchShortForearms: {
      why: 'Avec des avant-bras courts, tes coudes descendent peu : les pectoraux sont moins étirés, donc moins exposés.',
      do: 'Tu peux travailler en amplitude complète, sans rebond.',
    },
    benchFlatRibcage: {
      why: 'Avec une cage plate, la barre descend plus bas avant de toucher la poitrine : les pectoraux sont très étirés.',
      do: 'Limite la descente, surtout avec du lourd. Au développé au sol, l’épaisseur de la cage ne compte plus.',
    },
    benchThickRibcage: {
      why: 'Avec une cage épaisse, la barre touche la poitrine tôt : trajet court, pectoraux moins étirés, charges plus lourdes.',
      do: 'Le développé couché à la barre te va bien.',
    },
    benchWideClavicles: {
      why: 'Avec des épaules larges, il est plus dur de garder les omoplates serrées. Les épaules partent en avant et prennent le travail des pectoraux.',
      do: 'Le développé au sol bloque mieux les omoplates : tu sentiras plus les pectoraux. Sur un banc étroit, évite le lourd.',
    },
    benchNarrowClavicles: {
      why: 'Avec des épaules étroites, tes omoplates restent serrées facilement : les pectoraux font bien le travail.',
      do: 'Les développés te vont bien. Un banc étroit ne te gêne pas.',
    },
    overheadLongForearms: {
      why: 'Avec des avant-bras longs, tes coudes descendent très bas : l’épaule est trop étirée pour pousser fort, et plus exposée.',
      do: 'Arrête la descente au niveau des oreilles. Évite la barre derrière la nuque.',
    },
    overheadShortForearms: {
      why: 'Avec des avant-bras courts, tes coudes descendent peu : l’épaule part d’une position forte.',
      do: 'Les développés, barre ou haltères, te conviennent bien.',
    },
    overheadNarrowClavicles: {
      why: 'Avec des clavicules courtes, les omoplates manquent de place pour bouger : la descente derrière la nuque est vite bloquée.',
      do: 'Reste devant la tête et descends un peu moins bas.',
    },
    overheadWideClavicles: {
      why: 'Avec des clavicules longues, tes omoplates bougent librement : la descente se fait sans gêne.',
      do: 'Tu peux descendre normalement, tant que l’épaule ne tire pas.',
    },
    lateralNarrowClavicles: {
      why: 'Les os ne s’élargissent pas : c’est le côté de l’épaule qui te donnera de la largeur. Chez toi, les trapèzes ont tendance à prendre sa place.',
      do: 'Mets la priorité sur les élévations latérales, sans dépasser l’horizontale, et limite le travail direct des trapèzes. Si tu les sens trop, passe à la poulie.',
    },
    lateralWideClavicles: {
      why: 'Avec des épaules larges, l’avant se développe vite. L’arrière de l’épaule et le bas des trapèzes suivent moins bien.',
      do: 'Ajoute des élévations buste penché en avant et des tirages horizontaux.',
    },
    lateralLongArms: {
      why: 'Bras longs, long levier : tu seras moins fort que d’autres sur toutes les élévations, à muscle égal.',
      do: 'Si ta salle a une machine à élévations latérales où l’on pousse avec le coude, choisis-la : la longueur du bras n’y compte plus. Sinon, prends plus léger.',
    },
    backLongArms: {
      why: 'Bras longs : l’amplitude des tractions est plus grande, donc c’est plus dur, et tes bras tirent à la place du dos. Se hisser très haut met l’épaule en danger.',
      do: 'Ne force pas pour passer le menton au-dessus de la barre. Les tirages horizontaux sont un peu moins pénalisés.',
    },
    backShortArms: {
      why: 'Avec des bras courts, l’amplitude est réduite : tu peux tirer lourd, et tu sens plus facilement ton dos.',
      do: 'Fais des tractions ton exercice principal.',
    },
    backLongTorso: {
      why: 'Sur un buste long, le grand dorsal paraît haut, avec un vide au-dessus des hanches, même quand il est développé. Le bas du dos est aussi moins soutenu.',
      do: 'Vise le bas du dorsal, coude vers la hanche, et garde un exercice pour les lombaires.',
    },
    backWideClavicles: {
      why: 'Avec des épaules larges, on recrute souvent mal le bas des trapèzes.',
      do: 'Fais plus de tirages horizontaux, omoplates bien serrées en fin de mouvement.',
    },
    backLimitedSupination: {
      why: 'Tes mains tournent mal paumes vers toi : cette prise force sur les poignets et les coudes.',
      do: 'Utilise des poignées neutres (paumes face à face) ou une barre coudée.',
    },
    backElbowAngle: {
      why: 'Avec un angle marqué au coude, une barre droite tenue paumes vers toi tord les poignets.',
      do: 'Choisis des poignées neutres ou un tirage à un bras.',
    },
    bicepsLongForearms: {
      why: 'Un avant-bras long fait un mauvais levier : le curl est plus dur pour toi. Le pupitre et les machines bloquent tes coudes en avant et t’empêchent de compenser.',
      do: 'Laisse les coudes reculer un peu derrière le buste, et prends une prise plutôt large à la barre.',
    },
    bicepsShortForearms: {
      why: 'Avec un avant-bras court, tu soulèves lourd sur tous les exercices de bras, et les machines sont à ta taille.',
      do: 'Profite du pupitre et des machines, avec une prise plutôt serrée à la barre.',
    },
    bicepsElbowAngle: {
      why: 'Ton avant-bras part vers l’extérieur : une barre droite oblige tes poignets à casser, et la gêne peut remonter au coude et à l’épaule.',
      do: 'Prends des haltères ou la poulie à un bras, qui laissent la main libre. La barre EZ aide, mais ne suffit pas toujours.',
    },
    bicepsLimitedSupination: {
      why: 'Tes mains tournent mal paumes vers le haut : la barre droite force sur les poignets, les coudes et les épaules.',
      do: 'Barre EZ ou haltères. Le curl inversé, paumes vers le bas, sera en revanche facile pour toi.',
    },
    bicepsEasySupination: {
      why: 'Tes paumes tournent facilement vers le haut : la barre droite te convient, surtout si tes bras sont droits. À l’inverse, la prise paumes vers le bas peut être inconfortable.',
      do: 'Curl à la barre droite sans souci. Pour le curl inversé, préfère une barre EZ ou des haltères.',
    },
    bicepsShortMuscle: {
      why: 'Ton biceps s’arrête haut : il grossit moins vite, mais fait un plus beau pic. On ne peut pas l’allonger, mais on peut remplir le creux par le dessous, en développant le haut de l’avant-bras.',
      do: 'Ajoute du curl marteau ou inversé. Ne tends pas complètement les bras : ton amplitude est plus courte que celle des autres.',
    },
    bicepsLongMuscle: {
      why: 'Ton biceps descend près du coude : il prend du volume facilement, avec un pic moins marqué.',
      do: 'Les curls classiques suffisent. Garde une légère flexion en bas, surtout avec du lourd.',
    },
    tricepsLongForearms: {
      why: 'Long levier : les extensions sont plus dures pour toi. Les machines qui fixent les coudes te vont mal.',
      do: 'À la poulie, bras levés, la longueur de l’avant-bras compte moins et le coude souffre moins. À la barre, prise serrée et coudes qui s’ouvrent un peu.',
    },
    tricepsShortForearms: {
      why: 'Avec un avant-bras court, tu es fort aux extensions, et les machines sont à ta taille.',
      do: 'À la barre, prends une prise plutôt large.',
    },
    tricepsElbowAngle: {
      why: 'Si la barre droite te gêne aux biceps, elle te gênera aussi aux triceps.',
      do: 'Prends la corde ou une barre EZ.',
    },
  },
};

type Texts<T> = { [K in keyof T]: T[K] extends string ? string : Texts<T[K]> };
export type MorphoTexts = Texts<typeof morphoFr>;
