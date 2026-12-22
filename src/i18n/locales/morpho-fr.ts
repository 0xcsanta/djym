/**
 * Textes de l'analyse de morphologie (français). Règles : src/lib/morpho-rules.ts.
 * Ton : on décrit des leviers, jamais un « bon » ou un « mauvais » corps, et rien n'est interdit.
 */
export const morphoFr = {
  title: 'Ta morphologie',
  back: 'Retour',
  entry: 'Morphologie et exercices',
  entryHint: 'Longueur des bras, des cuisses, des clavicules : ce que ça change pour toi.',
  entryDone: 'Voir',

  intro: {
    title: 'Des exercices choisis pour ton corps',
    body: 'Deux personnes de même taille n’ont pas les mêmes leviers. Des cuisses longues changent le squat, des avant-bras longs changent le curl. djym repère tes proportions et t’explique quoi régler.',
    points: {
      private: 'La photo est analysée sur ton téléphone. Elle n’est ni envoyée, ni enregistrée.',
      stored: 'Seul le résultat (« bras longs », par exemple) est gardé, sur cet appareil uniquement.',
      control: 'Tu peux tout corriger ou tout effacer quand tu veux.',
    },
    consent: 'J’accepte que djym analyse mes proportions sur cet appareil pour me conseiller des exercices.',
    consentNeeded: 'Coche la case pour continuer.',
    withPhoto: 'Commencer avec une photo',
    withoutPhoto: 'Remplir sans photo',
    policy: 'Lire la politique de confidentialité',
  },

  guide: {
    title: 'La photo',
    steps: {
      place: 'Pose le téléphone à hauteur de hanche, bien vertical, à environ 3 mètres. Utilise le retardateur ou demande à quelqu’un.',
      stand: 'Tiens-toi droit, de face, pieds sous les hanches, bras tendus légèrement écartés du corps.',
      frame: 'On doit te voir en entier, des pieds à la tête, avec un peu de marge.',
      clothes: 'Torse nu ou en brassière de sport, c’est plus précis. Si tu préfères, garde un t-shirt près du corps.',
    },
    alone: 'Ne prends que toi en photo.',
    camera: 'Prendre la photo',
    library: 'Choisir une photo',
    download: 'La première fois, l’outil d’analyse (19 Mo) se télécharge. Mieux vaut être en Wi-Fi.',
    native: 'L’analyse par photo marche pour l’instant dans la version web (djym.app). Tu peux remplir ton profil sans photo.',
  },

  analyzing: 'Analyse sur ton téléphone…',
  analyzingHint: 'Quelques secondes. Rien n’est envoyé.',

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
    armsClose: 'Tes bras sont collés au corps ou trop levés. Écarte-les juste un peu, tendus vers le bas.',
    tilted: 'La photo est penchée. Garde le téléphone bien vertical, à hauteur de hanche.',
    small: 'Tu es trop loin ou la photo est trop petite. Rapproche-toi en restant visible en entier.',
    unstable: 'La mesure n’est pas assez stable sur cette photo. Essaie avec un fond simple et plus de lumière.',
  },
  retry: 'Refaire une photo',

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
    progress: '{{done}} sur {{total}}',
  },

  traits: {
    clavicles: {
      name: 'Clavicules',
      about: 'La largeur de tes épaules, côté os.',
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
      levels: { low: 'Courts', mid: 'Moyens', high: 'Longs' },
      meaning: {
        low: 'Petit levier : les charges montent facilement sur les curls et les extensions.',
        mid: 'Proportion courante.',
        high: 'Grand levier : à poids égal, un curl ou une extension est plus dur pour toi. Ce n’est pas un manque de force.',
      },
    },
    femurs: {
      name: 'Cuisses (fémurs)',
      about: 'Leur longueur par rapport au buste.',
      levels: { low: 'Courtes', mid: 'Moyennes', high: 'Longues' },
      meaning: {
        low: 'Tu peux squatter bas en restant assez droit.',
        mid: 'Proportion courante : ton squat penche normalement.',
        high: 'En squat, tu dois te pencher davantage pour garder l’équilibre. C’est de la géométrie, pas une mauvaise technique.',
      },
    },
    tibias: {
      name: 'Tibias',
      about: 'Leur longueur par rapport aux cuisses.',
      levels: { low: 'Courts', mid: 'Moyens', high: 'Longs' },
      meaning: {
        low: 'Tes genoux avancent peu quand tu plies les jambes, donc les hanches reculent plus.',
        mid: 'Proportion courante.',
        high: 'Tes genoux peuvent avancer loin, ce qui aide à rester droit en squat. Les mollets, étirés sur un os long, paraissent souvent plus fins.',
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
        high: 'Toutes les prises te sont ouvertes, barre droite comprise.',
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
    more: 'Pourquoi et comment',
    less: 'Réduire',
    how: 'Comment régler',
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
    see: 'Voir mon analyse',
  },

  rules: {
    squatLongFemurs: {
      why: 'Tes cuisses sont longues par rapport à ton buste : pour garder l’équilibre, tu te penches plus. Les fessiers et le bas du dos travaillent davantage, les quadriceps un peu moins.',
      do: 'Écarte un peu plus les pieds, pointes vers l’extérieur, et surélève les talons (cale ou chaussures d’haltérophilie). Pour cibler les quadriceps, le hack squat et la presse règlent le problème.',
    },
    squatShortFemurs: {
      why: 'Tes cuisses sont courtes par rapport à ton buste : tu restes droit même en descendant bas.',
      do: 'Le squat à la barre peut être ton exercice principal pour les cuisses, en descendant aussi bas que tu restes stable.',
    },
    squatStiffAnkles: {
      why: 'Tes chevilles limitent l’avancée du genou, ce qui penche le buste ou décolle les talons.',
      do: 'Mets une cale de 1 à 2 cm sous les talons, ou des chaussures d’haltérophilie. Étire aussi tes mollets genou plié, quelques minutes par semaine.',
    },
    squatMobileAnkles: {
      why: 'Tes chevilles souples laissent avancer les genoux, ce qui aide à rester droit.',
      do: 'Profites-en pour travailler en grande amplitude, talons au sol.',
    },
    squatLongTibias: {
      why: 'Avec des tibias longs, tes genoux avancent loin : le buste reste plus droit.',
      do: 'Laisse les genoux dépasser les pointes de pieds, c’est normal chez toi.',
    },
    squatShortTibias: {
      why: 'Avec des tibias courts par rapport aux cuisses, les hanches reculent plus quand tu descends.',
      do: 'Sur la presse, essaie les pieds un peu plus bas sur le plateau pour faire travailler les quadriceps, talons bien posés.',
    },
    deadliftLongArms: {
      why: 'Tes bras longs te font partir de plus haut : le trajet de la barre est plus court et ton dos plus relevé.',
      do: 'Le soulevé de terre classique devrait bien te convenir. Garde la barre contre les jambes.',
    },
    deadliftShortArms: {
      why: 'Avec des bras courts, tu dois descendre plus bas pour saisir la barre, ce qui penche le dos au départ.',
      do: 'Essaie la trap bar, le sumo, ou une barre surélevée de quelques centimètres sur des cales.',
    },
    deadliftLongTorso: {
      why: 'Un buste long donne plus de levier à tenir au bas du dos. Dans une étude sur des débutants, les bustes longs s’en sortaient un peu mieux en sumo.',
      do: 'Compare le sumo et le classique sur quelques semaines, et garde un exercice pour les lombaires.',
    },
    deadliftLongFemurs: {
      why: 'Avec des cuisses longues, tes hanches partent haut et ton dos est assez penché. C’est ta position normale.',
      do: 'Ne cherche pas à t’asseoir pour partir : épaules juste au-dessus de la barre, dos plat, et pousse dans le sol.',
    },
    hamstringsLongFemurs: {
      why: 'Des cuisses longues étirent beaucoup l’arrière de la cuisse quand tu te penches : les exercices jambes presque tendues sont efficaces chez toi.',
      do: 'Mets le soulevé de terre roumain au centre, avec une charge modérée et une descente lente.',
    },
    hamstringsLongTibias: {
      why: 'Aux machines à ischios, un tibia long fait un levier plus long : à poids égal, c’est plus dur pour toi.',
      do: 'Ne compare pas tes charges à celles des autres. Règle le boudin juste au-dessus des talons, toujours au même endroit.',
    },
    calvesShort: {
      why: 'Ton mollet est court, avec un long tendon. Il prend en général du volume plus lentement.',
      do: 'Travaille-le 2 à 3 fois par semaine, avec une pause d’une seconde en bas, bien étiré. Et de la patience.',
    },
    calvesLong: {
      why: 'Ton mollet descend bas : il répond en général bien au travail.',
      do: 'Quelques séries par semaine en grande amplitude suffisent souvent.',
    },
    calvesStiffAnkles: {
      why: 'Des chevilles raides raccourcissent le mouvement en bas, là où le mollet travaille étiré.',
      do: 'Descends lentement et marque 2 secondes en bas. Tu travailles le mollet et la souplesse en même temps.',
    },
    benchLongArms: {
      why: 'Avec des bras longs, la barre fait plus de chemin et l’épaule est plus étirée en bas. En moyenne, les bras longs vont avec un développé couché un peu moins lourd.',
      do: 'Descends sous contrôle, coudes à environ 45° du corps. Si l’épaule tire en bas, passe aux haltères ou à la machine : pour prendre du muscle, c’est aussi efficace.',
    },
    benchShortArms: {
      why: 'Avec des bras courts, la barre fait peu de chemin : c’est un avantage au développé couché.',
      do: 'Garde-le comme exercice principal et ajoute un écarté, qui étire plus les pectoraux.',
    },
    benchFlatRibcage: {
      why: 'Avec une cage plate, tes coudes passent plus bas que tes épaules avant que la barre touche la poitrine.',
      do: 'Serre les omoplates, garde les coudes assez près du corps et arrête-toi 2 ou 3 cm au-dessus de la poitrine si l’épaule tire.',
    },
    benchThickRibcage: {
      why: 'Avec une cage épaisse, la barre touche la poitrine plus tôt : trajet plus court, épaule moins étirée.',
      do: 'Le développé couché à la barre te va bien. Va jusqu’à toucher la poitrine, sans rebond.',
    },
    benchWideClavicles: {
      why: 'Avec des clavicules longues, l’avant de l’épaule prend souvent une bonne part du travail, et garder les omoplates serrées demande plus d’attention.',
      do: 'Serre les omoplates avant chaque série. Un écarté en premier exercice aide à mieux sentir les pectoraux.',
    },
    benchNarrowClavicles: {
      why: 'La bonne largeur de prise dépend de tes épaules : la tienne sera plus serrée que celle des autres.',
      do: 'Prends environ une fois et demie la largeur de tes épaules, avant-bras verticaux en bas. Plus large, l’épaule est plus sollicitée.',
    },
    overheadLongForearms: {
      why: 'Avec des avant-bras longs, descendre très bas étire beaucoup l’épaule.',
      do: 'Arrête la descente vers le menton ou les oreilles, coudes un peu en avant. Évite de commencer par la version derrière la nuque.',
    },
    overheadShortForearms: {
      why: 'Avec des avant-bras courts, l’épaule reste dans une position confortable tout en bas.',
      do: 'Tu peux travailler en amplitude complète, barre ou haltères.',
    },
    overheadNarrowClavicles: {
      why: 'Avec des clavicules courtes, la barre derrière la nuque laisse peu de place à l’épaule.',
      do: 'Reste devant la tête, avec des haltères ou une machine.',
    },
    lateralNarrowClavicles: {
      why: 'Les os ne s’élargissent pas, mais le côté de l’épaule, si. C’est lui qui change le plus ta largeur.',
      do: 'Place les élévations latérales tôt dans la séance, 2 à 3 fois par semaine, sans hausser les épaules.',
    },
    lateralWideClavicles: {
      why: 'Avec des épaules larges, l’avant travaille déjà beaucoup sur les développés. L’arrière prend facilement du retard.',
      do: 'Ajoute un exercice d’arrière d’épaule à chaque séance du haut du corps.',
    },
    lateralLongArms: {
      why: 'Bras longs, long levier : une élévation avec 8 kg te demande plus qu’à quelqu’un aux bras courts.',
      do: 'Prends plus léger sans complexe, coudes un peu pliés. L’épaule travaille tout autant.',
    },
    backLongArms: {
      why: 'Tes bras longs allongent les tractions et les tirages : faire moins de répétitions que les autres est normal.',
      do: 'Pars bras tendus, tire les coudes vers les hanches et arrête-toi quand ils arrivent au corps. Inutile de forcer pour passer le menton très haut.',
    },
    backShortArms: {
      why: 'Avec des bras courts, tes tractions sont plus courtes, donc plus accessibles.',
      do: 'Fais des tractions ton exercice principal, et leste-toi quand tu passes 10 répétitions propres.',
    },
    backLongTorso: {
      why: 'Avec un buste long, le grand dorsal paraît souvent haut et le bas du dos a plus à tenir.',
      do: 'Ajoute un tirage à un bras, coude vers la hanche, et un exercice pour les lombaires.',
    },
    backWideClavicles: {
      why: 'Avec des clavicules longues, le milieu du dos est plus difficile à recruter à fond.',
      do: 'Mets des tirages horizontaux et marque une seconde omoplates serrées.',
    },
    backLimitedSupination: {
      why: 'Les prises paumes vers toi tordent tes poignets et tes coudes.',
      do: 'Préfère les poignées neutres (paumes face à face) ou les poignées qui tournent.',
    },
    bicepsLongForearms: {
      why: 'Un avant-bras long, c’est un long levier : le curl est plus dur pour toi à poids égal.',
      do: 'Prends plus léger. Laisse les coudes reculer un peu, ou travaille à la poulie. Au pupitre, garde une petite flexion en bas.',
    },
    bicepsShortForearms: {
      why: 'Avec un avant-bras court, les charges montent bien et le pupitre reste confortable.',
      do: 'Travaille strict et en grande amplitude, avec un exercice bras derrière le corps pour bien étirer le biceps.',
    },
    bicepsElbowAngle: {
      why: 'Ton avant-bras part vers l’extérieur : une barre droite force sur les poignets et les coudes.',
      do: 'Choisis la barre EZ, les haltères ou la poulie à un bras, qui suivent ton angle naturel.',
    },
    bicepsLimitedSupination: {
      why: 'Tourner les paumes vers le haut te coûte : la barre droite sera inconfortable.',
      do: 'Barre EZ, prise marteau ou curl inversé : le muscle travaille, le poignet reste tranquille.',
    },
    bicepsShortMuscle: {
      why: 'Le creux près du coude vient de l’attache du tendon. Le muscle juste dessous, lui, peut le remplir.',
      do: 'Ajoute du curl marteau ou inversé. Contrôle bien la fin de la descente, sans relâcher d’un coup.',
    },
    bicepsLongMuscle: {
      why: 'Ton biceps descend près du coude : il travaille bien sur toute la longueur.',
      do: 'Profite de l’étirement, par exemple avec le curl incliné, bras derrière le corps.',
    },
    tricepsLongForearms: {
      why: 'Long levier, coude plus sollicité : la barre au front est vite dure sur les articulations.',
      do: 'Préfère la corde à la poulie ou le développé couché prise serrée. Laisse les coudes s’ouvrir un peu.',
    },
    tricepsShortForearms: {
      why: 'Avec un avant-bras court, les extensions sont confortables et se chargent bien.',
      do: 'Garde une extension bras au-dessus de la tête, qui étire le mieux le triceps.',
    },
  },
};

type Texts<T> = { [K in keyof T]: T[K] extends string ? string : Texts<T[K]> };
export type MorphoTexts = Texts<typeof morphoFr>;
