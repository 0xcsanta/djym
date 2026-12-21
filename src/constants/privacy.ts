/**
 * Politique de confidentialité de djym (texte original, FR et EN).
 * À relire avant la sortie publique : ajouter une adresse email de contact dédiée.
 */
export const PRIVACY_UPDATED = '2026-12-21';

export type LegalSection = { title: string; body: string[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };

export const PRIVACY: Record<'fr' | 'en', LegalDoc> = {
  fr: {
    title: 'Politique de confidentialité',
    intro:
      'djym est un carnet de musculation gratuit et open source. Cette page explique quelles données l’app utilise, pourquoi, et comment tu gardes la main dessus. En résumé : on ne garde que ce qui sert à faire marcher l’app, rien n’est vendu, et il n’y a ni publicité ni pisteur.',
    sections: [
      {
        title: 'Les données que djym enregistre',
        body: [
          'Ton compte : ton adresse email et ton mot de passe. Le mot de passe est chiffré par notre hébergeur, personne ne peut le lire. Si tu te connectes avec Google, on reçoit seulement ton email.',
          'Ton profil : ton prénom ou pseudo et ta photo si tu en ajoutes, la langue de l’app, et tes réponses aux questions de départ (objectif, expérience, jours d’entraînement par semaine, matériel). La photo est réduite à 400 × 400 pixels et rangée dans un espace privé que seul ton compte peut lire.',
          'Ton entraînement : tes séances, séries, routines et exercices perso.',
          'Ton journal alimentaire, si tu l’utilises : les aliments notés, leur quantité, le repas et la date.',
          'Tes notifications, si tu les actives : l’adresse technique d’abonnement de ton navigateur et l’heure de rappel choisie.',
        ],
      },
      {
        title: 'Tes données de santé',
        body: [
          'Certaines informations sont des données de santé au sens du RGPD (article 9) : ton sexe, ton année de naissance, ta taille, ton poids et tes mensurations, les compléments alimentaires que tu suis et ton journal alimentaire.',
          'djym ne les enregistre que si tu donnes ton accord explicite, séparé du reste (écran « Données de santé » au démarrage ou dans Profil). Sans cet accord, l’app marche quand même, sans ces fonctions. La base de données refuse elle-même de les enregistrer tant que l’accord n’est pas donné.',
          'Tu peux retirer ton accord à tout moment dans Profil > Données de santé : tes mensurations, ton sexe, ton année de naissance, ta taille, tes compléments et ton journal alimentaire sont alors effacés tout de suite.',
          'Les doses de compléments affichées sont des repères généraux (sources publiques EFSA et ANSES), pas un avis médical.',
        ],
      },
      {
        title: 'Photo de repas analysée par IA',
        body: [
          'Cette fonction est facultative et limitée à 3 analyses par jour. Quand tu l’utilises, la photo est réduite (768 pixels maximum) puis envoyée par notre serveur à OpenRouter, un service qui fait tourner le modèle d’IA open source Gemma (Google). Elle part sans ton nom, ton email ni ton identifiant.',
          'OpenRouter et ses hébergeurs sont situés hors de l’Union européenne (surtout aux États-Unis). L’app te prévient avant chaque photo ; en la prenant, tu acceptes ce transfert pour cette analyse (article 49.1.a du RGPD). Nous demandons à OpenRouter de n’utiliser que des hébergeurs qui ne gardent pas les données et ne s’en servent pas pour entraîner leurs modèles.',
          'La photo n’est enregistrée nulle part par djym : seule la liste des aliments que tu valides va dans ton journal. Ne photographie que ton assiette (pas de visage ni de document).',
          'Le résultat est une estimation : tu vérifies et corriges toujours les quantités avant d’enregistrer.',
        ],
      },
      {
        title: 'Pourquoi',
        body: [
          'Uniquement pour faire fonctionner l’app : afficher ton historique, tes records, tes graphiques et tes rapports, te proposer un programme et des charges adaptés, calculer tes objectifs nutritionnels, et te rappeler tes compléments si tu le demandes. Tes données ne servent pas à faire de la publicité, ne sont pas vendues et ne sont pas utilisées pour entraîner une intelligence artificielle.',
          'Base légale : l’exécution du service que tu demandes en créant un compte, et ton consentement explicite pour les données de santé (article 9.2.a du RGPD).',
        ],
      },
      {
        title: 'Âge minimum',
        body: [
          'djym est réservé aux personnes de 15 ans ou plus, âge à partir duquel on peut consentir seul au traitement de ses données en France. L’année de naissance, si tu la donnes, sert aussi à le vérifier.',
        ],
      },
      {
        title: 'Où elles sont stockées',
        body: [
          'Sur les serveurs de Supabase, dans l’Union européenne (Irlande). Chaque compte ne peut lire que ses propres données : c’est vérifié par la base de données elle-même.',
          'Une copie de travail est gardée sur ton téléphone pour que l’app marche sans réseau en salle. Elle s’efface quand tu te déconnectes ou désinstalles l’app.',
        ],
      },
      {
        title: 'Qui y a accès',
        body: [
          'Personne d’autre que toi dans l’app. Les prestataires techniques suivants traitent certaines données pour nous, dans le seul but de faire tourner le service :',
          '• Supabase : hébergement de la base de données et des comptes (Union européenne).',
          '• GitHub : hébergement du site djym.app (fichiers de l’app seulement, aucune donnée de compte).',
          '• Resend : envoi des emails de code de vérification (Union européenne).',
          '• Google : seulement si tu choisis « Continuer avec Google ».',
          '• OpenRouter : analyse des photos de repas, seulement si tu utilises cette fonction (hors Union européenne, voir plus haut).',
          '• Open Food Facts : quand tu cherches un produit par code-barres, ton téléphone envoie seulement ce numéro à leur base publique (association française). Aucune donnée de compte.',
          '• Apple, Google ou Mozilla (selon ton téléphone ou ton navigateur) : acheminement des notifications si tu les actives. La notification leur arrive vide, sans aucune information sur toi ni sur tes compléments ; le texte est écrit par l’app sur ton téléphone.',
          '• Simple Analytics : statistiques de visite du site djym.app (pages vues, pays, type d’appareil), sans cookie et sans aucune donnée personnelle (Union européenne). Tes séances et ton compte ne lui sont jamais envoyés.',
        ],
      },
      {
        title: 'Cookies',
        body: [
          'djym n’utilise aucun cookie publicitaire ni de mesure d’audience. Le stockage local de ton navigateur sert seulement à garder ta session, tes réglages et ta séance en cours : c’est indispensable au fonctionnement, donc aucun bandeau n’est nécessaire.',
        ],
      },
      {
        title: 'Combien de temps',
        body: [
          'Tant que ton compte existe. Quand tu supprimes ton compte, toutes tes données sont effacées tout de suite de la base. Les sauvegardes techniques de l’hébergeur disparaissent ensuite automatiquement, en quelques jours.',
        ],
      },
      {
        title: 'Tes droits',
        body: [
          'Accès et portabilité : Profil > Exporter mes données te donne des fichiers CSV avec tes séries, tes mensurations, ton profil, tes compléments et ton journal alimentaire.',
          'Rectification : tu peux modifier ou supprimer une séance, une routine, une mesure, un complément, un aliment du journal, ton profil, ton nom ou ta photo directement dans l’app.',
          'Retrait du consentement : Profil > Données de santé.',
          'Effacement : Profil > Supprimer mon compte efface ton compte et toutes tes données.',
          'Si tu penses que tes droits ne sont pas respectés, tu peux contacter la CNIL (cnil.fr).',
        ],
      },
      {
        title: 'Contact',
        body: [
          'Pour toute question sur tes données, ouvre un ticket sur le dépôt du projet : github.com/0xcsanta/djym.',
        ],
      },
    ],
  },
  en: {
    title: 'Privacy policy',
    intro:
      'djym is a free, open source workout log. This page explains which data the app uses, why, and how you stay in control. In short: we only keep what the app needs to work, nothing is sold, and there are no ads or trackers.',
    sections: [
      {
        title: 'What djym stores',
        body: [
          'Your account: your email address and password. The password is encrypted by our host; nobody can read it. If you sign in with Google, we only receive your email.',
          'Your profile: your first name or nickname and your photo if you add them, the app language, and your answers to the starting questions (goal, experience, training days per week, equipment). The photo is shrunk to 400 × 400 pixels and kept in private storage that only your account can read.',
          'Your training: your workouts, sets, routines and custom exercises.',
          'Your food diary, if you use it: the foods you log, their amount, the meal and the date.',
          'Your notifications, if you turn them on: your browser’s technical subscription address and the reminder time you chose.',
        ],
      },
      {
        title: 'Your health data',
        body: [
          'Some information is health data under the GDPR (article 9): your sex, birth year, height, weight and body measurements, the supplements you track and your food diary.',
          'djym only stores it if you give explicit consent, separate from everything else (“Health data” screen at the start or in Profile). Without it, the app still works, without these features. The database itself refuses to store this data until consent is given.',
          'You can withdraw consent at any time in Profile > Health data: your measurements, sex, birth year, height, supplements and food diary are then deleted immediately.',
          'Supplement doses shown are general guidelines (public EFSA and ANSES sources), not medical advice.',
        ],
      },
      {
        title: 'Meal photos analysed by AI',
        body: [
          'This feature is optional and limited to 3 analyses per day. When you use it, the photo is downscaled (768 pixels max) and sent by our server to OpenRouter, a service that runs the open source AI model Gemma (Google). It is sent without your name, email or user ID.',
          'OpenRouter and its hosts are located outside the European Union (mainly in the United States). The app tells you before each photo; by taking it, you agree to this transfer for that analysis (GDPR article 49.1.a). We ask OpenRouter to use only hosts that do not keep the data or use it to train their models.',
          'djym does not store the photo anywhere: only the list of foods you confirm goes into your diary. Only photograph your plate (no faces or documents).',
          'The result is an estimate: you always check and fix the amounts before saving.',
        ],
      },
      {
        title: 'Why',
        body: [
          'Only to make the app work: showing your history, records, charts and reports, suggesting a program and loads that fit you, calculating your nutrition targets, and reminding you of your supplements if you ask. Your data is not used for advertising, is not sold, and is not used to train artificial intelligence.',
          'Legal basis: providing the service you ask for when you create an account, and your explicit consent for health data (GDPR article 9.2.a).',
        ],
      },
      {
        title: 'Minimum age',
        body: [
          'djym is for people aged 15 or over, the age from which you can consent alone to the processing of your data in France. Your birth year, if you give it, is also used to check this.',
        ],
      },
      {
        title: 'Where it is stored',
        body: [
          'On Supabase servers in the European Union (Ireland). Each account can only read its own data; the database itself enforces this.',
          'A working copy is kept on your phone so the app works without a connection at the gym. It is cleared when you sign out or uninstall the app.',
        ],
      },
      {
        title: 'Who can access it',
        body: [
          'Nobody but you inside the app. The following technical providers process some data on our behalf, only to run the service:',
          '• Supabase: database and account hosting (European Union).',
          '• GitHub: hosting of the djym.app website (app files only, no account data).',
          '• Resend: sending verification code emails (European Union).',
          '• Google: only if you choose “Continue with Google”.',
          '• OpenRouter: meal photo analysis, only if you use that feature (outside the European Union, see above).',
          '• Open Food Facts: when you look up a product by barcode, your phone only sends that number to their public database (a French non-profit). No account data.',
          '• Apple, Google or Mozilla (depending on your phone or browser): delivering notifications if you turn them on. The notification reaches them empty, with no information about you or your supplements; the text is written by the app on your phone.',
          '• Simple Analytics: visit statistics for the djym.app website (page views, country, device type), with no cookies and no personal data (European Union). Your workouts and account are never sent to it.',
        ],
      },
      {
        title: 'Cookies',
        body: [
          'djym uses no advertising or analytics cookies. Your browser’s local storage only keeps your session, your settings and your current workout: this is strictly necessary for the app to work, so no consent banner is needed.',
        ],
      },
      {
        title: 'How long',
        body: [
          'As long as your account exists. When you delete your account, all your data is removed from the database immediately. The host’s technical backups then expire automatically within a few days.',
        ],
      },
      {
        title: 'Your rights',
        body: [
          'Access and portability: Profile > Export my data gives you CSV files with your sets, measurements, profile, supplements and food diary.',
          'Correction: you can edit or delete a workout, routine, measurement, supplement, diary entry, your profile, your name or your photo directly in the app.',
          'Withdrawing consent: Profile > Health data.',
          'Erasure: Profile > Delete my account removes your account and all your data.',
          'If you believe your rights are not respected, you can contact your data protection authority (in France, the CNIL: cnil.fr).',
        ],
      },
      {
        title: 'Contact',
        body: ['For any question about your data, open an issue on the project repository: github.com/0xcsanta/djym.'],
      },
    ],
  },
};
