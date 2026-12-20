/**
 * Politique de confidentialité de djym (texte original, FR et EN).
 * À relire avant la sortie publique : ajouter une adresse email de contact dédiée.
 */
export const PRIVACY_UPDATED = '2026-12-20';

type Section = { title: string; body: string[] };

export const PRIVACY: Record<'fr' | 'en', { title: string; intro: string; sections: Section[] }> = {
  fr: {
    title: 'Politique de confidentialité',
    intro:
      'djym est un carnet de musculation gratuit et open source. Cette page explique quelles données l’app utilise, pourquoi, et comment tu gardes la main dessus. En résumé : on ne garde que ce qui sert à faire marcher l’app, rien n’est vendu, et il n’y a ni publicité ni pisteur.',
    sections: [
      {
        title: 'Les données que djym enregistre',
        body: [
          'Ton compte : ton adresse email et ton mot de passe. Le mot de passe est chiffré par notre hébergeur, personne ne peut le lire. Si tu te connectes avec Google, on reçoit seulement ton email.',
          'Ton profil : ton prénom ou pseudo et ta photo si tu en ajoutes, et la langue de l’app. La photo est réduite à 400 × 400 pixels et rangée dans un espace privé que seul ton compte peut lire.',
          'Ton entraînement : tes séances, séries, routines et exercices perso.',
          'Ton corps, si tu choisis de le noter : poids, masse grasse et mensurations. Ces informations peuvent être considérées comme des données de santé. Tu les ajoutes volontairement, et tu peux les supprimer à tout moment.',
        ],
      },
      {
        title: 'Pourquoi',
        body: [
          'Uniquement pour faire fonctionner l’app : afficher ton historique, tes records, tes graphiques et tes rapports. Tes données ne servent pas à faire de la publicité, ne sont pas vendues et ne sont pas utilisées pour entraîner une intelligence artificielle.',
          'Base légale : l’exécution du service que tu demandes en créant un compte, et ton consentement pour les données de corps.',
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
          '• Resend : envoi des emails de code de vérification (Union européenne).',
          '• Google : seulement si tu choisis « Continuer avec Google ».',
          '• Simple Analytics : statistiques de visite du site djym.app (pages vues, pays, type d’appareil), sans cookie et sans aucune donnée personnelle (Union européenne). Tes séances et ton compte ne lui sont jamais envoyés.',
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
          'Accès et portabilité : Profil > Exporter mes données te donne un fichier CSV avec toutes tes séries et mensurations.',
          'Rectification : tu peux modifier ou supprimer une séance, une routine, une mesure, ton nom ou ta photo directement dans l’app.',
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
          'Your profile: your first name or nickname and your photo if you add them, and the app language. The photo is shrunk to 400 × 400 pixels and kept in private storage that only your account can read.',
          'Your training: your workouts, sets, routines and custom exercises.',
          'Your body, if you choose to log it: weight, body fat and measurements. This may be considered health data. You add it voluntarily and can delete it at any time.',
        ],
      },
      {
        title: 'Why',
        body: [
          'Only to make the app work: showing your history, records, charts and reports. Your data is not used for advertising, is not sold, and is not used to train artificial intelligence.',
          'Legal basis: providing the service you ask for when you create an account, and your consent for body data.',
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
          '• Resend: sending verification code emails (European Union).',
          '• Google: only if you choose “Continue with Google”.',
          '• Simple Analytics: visit statistics for the djym.app website (page views, country, device type), with no cookies and no personal data (European Union). Your workouts and account are never sent to it.',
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
          'Access and portability: Profile > Export my data gives you a CSV file with all your sets and measurements.',
          'Correction: you can edit or delete a workout, routine, measurement your name or your photo directly in the app.',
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
