/**
 * Politique de confidentialité de djym (texte original, FR et EN).
 */
import { captchaOn } from '@/lib/captcha';

export const PRIVACY_UPDATED = captchaOn ? '2027-01-02' : '2026-12-28';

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
          'Ton entraînement : tes séances, séries, routines et exercices perso. Si tu importes ton historique depuis Hevy ou Strong, le fichier est lu sur ton appareil ; seules les séances et les mesures que tu valides sont enregistrées, avec le nom de l’app d’où elles viennent.',
          'Ton journal alimentaire, si tu l’utilises : les aliments notés, leur quantité, le repas et la date, et tes recettes (nom, ingrédients, poids).',
          'Tes notifications, si tu les actives : l’adresse technique d’abonnement de ton navigateur, l’heure de rappel choisie, ton fuseau horaire et le type de la dernière notification envoyée (compléments ou bilan de la semaine).',
          'Ton avis sur djym, si tu en envoies un : ta note, ton message, la date et ton nombre de séances. L’équipe de djym le lit, seulement pour améliorer l’app.',
        ],
      },
      {
        title: 'Tes données de santé',
        body: [
          'Certaines informations sont des données de santé au sens du RGPD (article 9) : ton sexe, ton année de naissance, ta taille, ton poids et tes mensurations, les compléments alimentaires que tu suis, ton journal alimentaire et tes recettes. Le planning de tes repas, ta liste de courses et les heures du minuteur de jeûne restent sur ton téléphone et ne nous sont jamais envoyés.',
          'djym ne les enregistre que si tu donnes ton accord explicite, séparé du reste (écran « Données de santé » au démarrage ou dans Profil). Sans cet accord, l’app marche quand même, sans ces fonctions. La base de données refuse elle-même de les enregistrer tant que l’accord n’est pas donné.',
          'Tu peux retirer ton accord à tout moment dans Profil > Données et confidentialité > Données de santé : tes mensurations, ton sexe, ton année de naissance, ta taille, tes compléments, ton journal alimentaire, tes recettes, ton planning de repas et le minuteur de jeûne sont alors effacés tout de suite.',
          'Les doses de compléments affichées sont des repères généraux (sources publiques EFSA et ANSES), pas un avis médical.',
        ],
      },
      {
        title: 'Photos analysées par IA (repas et tableau nutritionnel)',
        body: [
          'Cette fonction est facultative et limitée à 3 analyses de repas par jour. Quand tu l’utilises, la photo est réduite (768 pixels maximum) puis envoyée par notre serveur à OpenRouter, un service qui fait tourner le modèle d’IA open source Gemma (Google). Elle part sans ton nom, ton email ni ton identifiant.',
          'OpenRouter et ses hébergeurs sont situés hors de l’Union européenne (surtout aux États-Unis). L’app te prévient avant chaque photo ; en la prenant, tu acceptes ce transfert pour cette analyse (article 49.1.a du RGPD). Nous demandons à OpenRouter de n’utiliser que des hébergeurs qui ne gardent pas les données et ne s’en servent pas pour entraîner leurs modèles.',
          'Quand un produit est inconnu, tu peux aussi photographier son tableau nutritionnel (1 lecture par jour, comptée à part). La photo est réduite à 1280 pixels maximum et suit exactement le même chemin.',
          'La photo n’est enregistrée nulle part par djym : seule la liste des aliments que tu valides va dans ton journal. Ne photographie que ton assiette ou l’emballage (pas de visage ni de document).',
          'Le résultat est une estimation : tu vérifies et corriges toujours les quantités avant d’enregistrer.',
        ],
      },
      {
        title: 'Analyse de ta morphologie',
        body: [
          'Cette fonction est facultative et demande un accord à part. Elle estime tes proportions (longueur des bras, des cuisses, des clavicules…) pour te conseiller des exercices, et tes tours de poitrine, de taille, de cuisse et de bras. Ton dernier poids noté, ta taille et ton sexe servent au calcul, fait sur ton téléphone.',
          'La photo est analysée directement sur ton téléphone par un outil open source (MediaPipe) hébergé par djym. Elle n’est envoyée à personne, ni à nous, ni à une intelligence artificielle en ligne, et elle n’est pas enregistrée : elle reste affichée le temps de lire le résultat, puis disparaît quand tu quittes la page.',
          'Seul le résultat (des proportions, des largeurs, la position de tes articulations, les mesures au mètre que tu notes pour comparer et tes réponses aux petits tests) est gardé, uniquement sur ton appareil. Ce sont des données de santé : elles s’effacent avec le bouton « Effacer mon analyse », quand tu te déconnectes, quand tu retires ton accord pour les données de santé ou quand tu supprimes ton compte.',
          'Les conseils viennent de règles écrites à l’avance, que tu peux lire dans le code. Aucune décision n’est prise à ta place, et ce n’est pas un avis médical.',
        ],
      },
      {
        title: 'Pourquoi',
        body: [
          'Uniquement pour faire fonctionner l’app : afficher ton historique, tes records, tes graphiques et tes rapports, te proposer un programme et des charges adaptés, calculer tes objectifs nutritionnels, et te rappeler tes compléments si tu le demandes. Tes données ne servent pas à faire de la publicité, ne sont pas vendues et ne sont pas utilisées pour entraîner une intelligence artificielle.',
          'Base légale : l’exécution du service que tu demandes en créant un compte, et ton consentement explicite pour les données de santé (article 9.2.a du RGPD). Pour l’avis que tu choisis d’envoyer : notre intérêt légitime à améliorer l’app.',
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
          'Une copie de travail est gardée sur ton téléphone pour que l’app marche sans réseau en salle. Elle s’efface quand tu te déconnectes ou désinstalles l’app, sauf une séance pas encore envoyée, gardée pour ne pas la perdre.',
        ],
      },
      {
        title: 'Qui y a accès',
        body: [
          'Personne d’autre que toi dans l’app (sauf l’avis que tu nous envoies). Les prestataires techniques suivants traitent certaines données pour nous, dans le seul but de faire tourner le service :',
          '• Supabase : hébergement de la base de données et des comptes (Union européenne).',
          '• GitHub : hébergement du site djym.app (fichiers de l’app seulement, aucune donnée de compte).',
          '• Resend : envoi des emails de code de vérification (Union européenne).',
          '• Google : seulement si tu choisis « Continuer avec Google ».',
          '• OpenRouter : analyse des photos de repas et de tableaux nutritionnels, seulement si tu utilises cette fonction (hors Union européenne, voir plus haut).',
          '• Open Food Facts : quand tu cherches un produit par code-barres, ton téléphone envoie seulement ce numéro à leur base publique (association française). Aucune donnée de compte. L’image de la caméra est lue sur ton téléphone, elle n’est ni envoyée ni enregistrée.',
          ...(captchaOn ? ['• Cloudflare Turnstile : vérification anti-robots, seulement quand tu crées un compte, te connectes avec un mot de passe ou demandes un code (voir « Vérification anti-robots »).'] : []),
          '• Have I Been Pwned : quand tu choisis un mot de passe, l’app vérifie qu’il n’a pas déjà fuité. Ton téléphone n’envoie que les 5 premiers caractères d’une empreinte calculée sur place, jamais le mot de passe ni ton email.',
          '• Apple, Google ou Mozilla (selon ton téléphone ou ton navigateur) : acheminement des notifications si tu les actives. La notification leur arrive vide, sans aucune information sur toi ni sur tes compléments ; le texte est écrit par l’app sur ton téléphone.',
          '• Simple Analytics : statistiques de visite du site djym.app (pages vues, pays, type d’appareil), sans cookie et sans aucune donnée personnelle (Union européenne). Tes séances et ton compte ne lui sont jamais envoyés.',
          '• Liens d’invitation : quand quelqu’un ouvre un lien « Envoyer djym à un pote », djym ajoute 1 au compteur de la phrase envoyée. Rien n’est enregistré sur la personne qui ouvre ni sur celle qui envoie.',
        ],
      },
      ...(captchaOn
        ? [
            {
              title: 'Vérification anti-robots',
              body: [
                'Quand tu crées un compte, te connectes avec un mot de passe ou demandes un code, Cloudflare Turnstile vérifie que tu n’es pas un robot. Rien n’est chargé ni envoyé avant que tu touches le bouton. « Continuer avec Google » ne passe pas par cette vérification.',
                'Cloudflare reçoit ton adresse IP, la signature technique de ta connexion (empreinte TLS), le type de ton navigateur et l’adresse du site, et fait faire de petits calculs à ton navigateur. Il ne reçoit ni ton email, ni ton mot de passe, ni aucune donnée de l’app.',
                'Base légale : notre intérêt légitime à protéger les comptes et l’envoi des emails contre les robots. Cloudflare traite ces données pour nous, et aussi pour son propre compte afin d’améliorer sa détection des robots. Il n’indique pas de durée de conservation pour ces données. Détails : cloudflare.com/turnstile-privacy-policy.',
                'Cloudflare est une entreprise américaine : ces données peuvent quitter l’Union européenne. Pour la vérification faite pour nous, le transfert est encadré par le cadre de protection des données UE–États-Unis et les clauses contractuelles types de la Commission européenne.',
                'Tu peux t’opposer à ce traitement en écrivant à contact@djym.app.',
              ],
            },
          ]
        : []),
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
          'Accès et portabilité : Profil > Données et confidentialité > Exporter mes données te donne des fichiers CSV avec tes séries, tes mensurations, ton profil, tes compléments, ton journal alimentaire et tes recettes.',
          'Rectification : tu peux modifier ou supprimer une séance, une routine, une mesure, un complément, un aliment du journal, une recette, ton profil, ton nom ou ta photo directement dans l’app.',
          'Retrait du consentement : Profil > Données et confidentialité > Données de santé.',
          'Effacement : Profil > Données et confidentialité > Supprimer mon compte efface ton compte et toutes tes données.',
          'Si tu penses que tes droits ne sont pas respectés, tu peux contacter la CNIL (cnil.fr).',
        ],
      },
      {
        title: 'Contact',
        body: [
          'Pour toute question sur tes données ou pour exercer tes droits, écris à contact@djym.app.',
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
          'Your training: your workouts, sets, routines and custom exercises. If you import your history from Hevy or Strong, the file is read on your device; only the workouts and measurements you confirm are stored, with the name of the app they come from.',
          'Your food diary, if you use it: the foods you log, their amount, the meal and the date, and your recipes (name, ingredients, weight).',
          'Your notifications, if you turn them on: your browser’s technical subscription address, the reminder time you chose, your time zone and the type of the last notification sent (supplements or weekly report).',
          'Your feedback on djym, if you send some: your rating, your message, the date and your number of workouts. The djym team reads it, only to improve the app.',
        ],
      },
      {
        title: 'Your health data',
        body: [
          'Some information is health data under the GDPR (article 9): your sex, birth year, height, weight and body measurements, the supplements you track, your food diary and your recipes. Your meal plan, your shopping list and the fasting timer’s times stay on your phone and are never sent to us.',
          'djym only stores it if you give explicit consent, separate from everything else (“Health data” screen at the start or in Profile). Without it, the app still works, without these features. The database itself refuses to store this data until consent is given.',
          'You can withdraw consent at any time in Profile > Data and privacy > Health data: your measurements, sex, birth year, height, supplements, food diary, recipes, meal plan and fasting timer are then deleted immediately.',
          'Supplement doses shown are general guidelines (public EFSA and ANSES sources), not medical advice.',
        ],
      },
      {
        title: 'Photos analysed by AI (meals and nutrition tables)',
        body: [
          'This feature is optional and limited to 3 meal analyses per day. When you use it, the photo is downscaled (768 pixels max) and sent by our server to OpenRouter, a service that runs the open source AI model Gemma (Google). It is sent without your name, email or user ID.',
          'OpenRouter and its hosts are located outside the European Union (mainly in the United States). The app tells you before each photo; by taking it, you agree to this transfer for that analysis (GDPR article 49.1.a). We ask OpenRouter to use only hosts that do not keep the data or use it to train their models.',
          'When a product is unknown, you can also photograph its nutrition table (1 reading per day, counted separately). The photo is downscaled to 1280 pixels max and follows exactly the same path.',
          'djym does not store the photo anywhere: only the list of foods you confirm goes into your diary. Only photograph your plate or the packaging (no faces or documents).',
          'The result is an estimate: you always check and fix the amounts before saving.',
        ],
      },
      {
        title: 'Analysis of your proportions',
        body: [
          'This feature is optional and needs its own consent. It estimates your proportions (arm, thigh, collarbone length…) to suggest exercises, and your chest, waist, thigh and arm measurements. Your last logged weight, your height and your sex are used in the calculation, which runs on your phone.',
          'The photo is analysed directly on your phone by an open source tool (MediaPipe) hosted by djym. It is not sent to anyone, neither to us nor to an online artificial intelligence, and it is not saved: it stays on screen while you read the result, then disappears when you leave the page.',
          'Only the result (proportions, widths, the position of your joints, any tape measurements you enter to compare and your answers to the quick tests) is kept, on your device only. This is health data: it is erased with the “Erase my analysis” button, when you sign out, when you withdraw your health data consent or when you delete your account.',
          'The suggestions come from rules written in advance, which you can read in the code. No decision is made for you, and this is not medical advice.',
        ],
      },
      {
        title: 'Why',
        body: [
          'Only to make the app work: showing your history, records, charts and reports, suggesting a program and loads that fit you, calculating your nutrition targets, and reminding you of your supplements if you ask. Your data is not used for advertising, is not sold, and is not used to train artificial intelligence.',
          'Legal basis: providing the service you ask for when you create an account, and your explicit consent for health data (GDPR article 9.2.a). For the feedback you choose to send: our legitimate interest in improving the app.',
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
          'A working copy is kept on your phone so the app works without a connection at the gym. It is cleared when you sign out or uninstall the app, except a workout not uploaded yet, kept so you do not lose it.',
        ],
      },
      {
        title: 'Who can access it',
        body: [
          'Nobody but you inside the app (except the feedback you send us). The following technical providers process some data on our behalf, only to run the service:',
          '• Supabase: database and account hosting (European Union).',
          '• GitHub: hosting of the djym.app website (app files only, no account data).',
          '• Resend: sending verification code emails (European Union).',
          '• Google: only if you choose “Continue with Google”.',
          '• OpenRouter: analysis of meal and nutrition table photos, only if you use that feature (outside the European Union, see above).',
          '• Open Food Facts: when you look up a product by barcode, your phone only sends that number to their public database (a French non-profit). No account data. The camera picture is read on your phone, it is never sent or saved.',
          ...(captchaOn ? ['• Cloudflare Turnstile: anti-bot check, only when you create an account, sign in with a password or ask for a code (see “Anti-bot check”).'] : []),
          '• Have I Been Pwned: when you choose a password, the app checks that it has not already leaked. Your phone only sends the first 5 characters of a fingerprint computed on the device, never the password or your email.',
          '• Apple, Google or Mozilla (depending on your phone or browser): delivering notifications if you turn them on. The notification reaches them empty, with no information about you or your supplements; the text is written by the app on your phone.',
          '• Simple Analytics: visit statistics for the djym.app website (page views, country, device type), with no cookies and no personal data (European Union). Your workouts and account are never sent to it.',
          '• Invite links: when someone opens a “Send djym to a friend” link, djym adds 1 to the counter of the phrase that was sent. Nothing is recorded about the person who opens it or the one who sent it.',
        ],
      },
      ...(captchaOn
        ? [
            {
              title: 'Anti-bot check',
              body: [
                'When you create an account, sign in with a password or ask for a code, Cloudflare Turnstile checks that you are not a robot. Nothing is loaded or sent before you tap the button. “Continue with Google” does not use this check.',
                'Cloudflare receives your IP address, the technical signature of your connection (TLS fingerprint), your browser type and the site address, and has your browser run small computations. It never receives your email, your password or any data from the app.',
                'Legal basis: our legitimate interest in protecting accounts and email sending from bots. Cloudflare processes this data for us, and also on its own behalf to improve its bot detection. It does not state how long it keeps this data. Details: cloudflare.com/turnstile-privacy-policy.',
                'Cloudflare is an American company: this data may leave the European Union. For the check done for us, the transfer is covered by the EU–US Data Privacy Framework and the European Commission’s standard contractual clauses.',
                'You can object to this processing by writing to contact@djym.app.',
              ],
            },
          ]
        : []),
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
          'Access and portability: Profile > Data and privacy > Export my data gives you CSV files with your sets, measurements, profile, supplements, food diary and recipes.',
          'Correction: you can edit or delete a workout, routine, measurement, supplement, diary entry, recipe, your profile, your name or your photo directly in the app.',
          'Withdrawing consent: Profile > Data and privacy > Health data.',
          'Erasure: Profile > Data and privacy > Delete my account removes your account and all your data.',
          'If you believe your rights are not respected, you can contact your data protection authority (in France, the CNIL: cnil.fr).',
        ],
      },
      {
        title: 'Contact',
        body: ['For any question about your data, or to exercise your rights, write to contact@djym.app.'],
      },
    ],
  },
};
