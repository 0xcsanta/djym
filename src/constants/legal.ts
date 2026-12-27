/**
 * Mentions légales et conditions générales d'utilisation (CGU) de djym, en FR et EN.
 * Textes originaux.
 */
import type { LegalDoc } from '@/constants/privacy';

export const LEGAL_UPDATED = '2026-12-22';

export const MENTIONS: Record<'fr' | 'en', LegalDoc> = {
  fr: {
    title: 'Mentions légales',
    intro: 'Informations prévues par la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique (LCEN).',
    sections: [
      {
        title: 'Éditeur',
        body: [
          'djym est un projet personnel, gratuit et open source, édité par un particulier à titre non professionnel.',
          'Conformément à l’article 6, III, 2 de la LCEN, l’éditeur a choisi de ne pas publier ses coordonnées personnelles : elles ont été communiquées à l’hébergeur.',
          'Contact : contact@djym.app.',
        ],
      },
      {
        title: 'Hébergement',
        body: [
          'Site djym.app : GitHub Pages, GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis (github.com).',
          'Base de données et comptes : Supabase, Inc., serveurs situés dans l’Union européenne (Irlande) (supabase.com).',
        ],
      },
      {
        title: 'Propriété intellectuelle',
        body: [
          'Le code de djym est publié sous licence MIT. La liste des exercices vient de free-exercise-db (domaine public), les dessins au trait d’Everkinetic (Greg Priday, licence CC BY-SA 4.0) et la police Archivo est sous licence SIL Open Font License. Les images d’exercices en 3D ont été créées pour djym avec une IA (Gemini).',
          'Les valeurs nutritionnelles viennent de la table Ciqual 2020 de l’ANSES (licence ouverte Etalab) et les produits emballés d’Open Food Facts (base sous licence ODbL, contenus sous licence CC BY-SA). Les poids de portions courantes s’appuient sur FoodData Central de l’USDA (domaine public).',
          'djym n’est affilié à aucune autre application de suivi d’entraînement.',
        ],
      },
      {
        title: 'Données personnelles',
        body: ['Voir la politique de confidentialité, accessible depuis le profil et l’écran d’inscription.'],
      },
    ],
  },
  en: {
    title: 'Legal notice',
    intro: 'Information required by French law no. 2004-575 of 21 June 2004 on confidence in the digital economy (LCEN).',
    sections: [
      {
        title: 'Publisher',
        body: [
          'djym is a free, open source personal project, published by a private individual on a non-professional basis.',
          'As allowed by article 6, III, 2 of the LCEN, the publisher has chosen not to publish personal contact details; they have been provided to the host.',
          'Contact: contact@djym.app.',
        ],
      },
      {
        title: 'Hosting',
        body: [
          'djym.app website: GitHub Pages, GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, United States (github.com).',
          'Database and accounts: Supabase, Inc., servers located in the European Union (Ireland) (supabase.com).',
        ],
      },
      {
        title: 'Intellectual property',
        body: [
          'djym’s code is released under the MIT license. The exercise list comes from free-exercise-db (public domain), the line drawings from Everkinetic (Greg Priday, CC BY-SA 4.0 license), and the Archivo font is under the SIL Open Font License. The 3D exercise images were made for djym with an AI (Gemini).',
          'Nutrition values come from the ANSES Ciqual 2020 table (Etalab open licence) and packaged products from Open Food Facts (database under the ODbL licence, contents under CC BY-SA). Usual portion weights draw on USDA FoodData Central (public domain).',
          'djym is not affiliated with any other workout tracking app.',
        ],
      },
      {
        title: 'Personal data',
        body: ['See the privacy policy, available from your profile and the sign-up screen.'],
      },
    ],
  },
};

export const TERMS: Record<'fr' | 'en', LegalDoc> = {
  fr: {
    title: 'Conditions d’utilisation',
    intro:
      'Ces conditions encadrent l’utilisation de djym. En créant un compte, tu les acceptes. Elles sont écrites simplement : si un point n’est pas clair, ouvre un ticket sur le dépôt du projet.',
    sections: [
      {
        title: 'Le service',
        body: [
          'djym est un carnet de musculation gratuit : séances, routines, programmes, progression, mensurations et compléments. Il n’y a ni abonnement, ni publicité, ni achat dans l’app.',
          'Le code est open source (licence MIT) : tu peux le lire, le copier et le modifier selon cette licence.',
        ],
      },
      {
        title: 'Ton compte',
        body: [
          'Il faut avoir 15 ans ou plus pour créer un compte.',
          'Un compte est personnel. Garde ton mot de passe pour toi : tu es responsable de ce qui est fait avec ton compte.',
          'Tu peux supprimer ton compte à tout moment dans Profil > Données et confidentialité > Supprimer mon compte : toutes tes données sont alors effacées.',
        ],
      },
      {
        title: 'Santé et sécurité',
        body: [
          'djym n’est pas un dispositif médical et ne remplace pas l’avis d’un médecin, d’un kiné, d’un diététicien ou d’un coach diplômé.',
          'Les charges suggérées, programmes, conseils liés à ta morphologie, estimations de calories et repères de dose de compléments sont donnés à titre indicatif, à partir de règles générales. Ils ne tiennent pas compte de ton état de santé.',
          'Demande l’avis d’un professionnel de santé avant de commencer un programme ou un complément, en particulier si tu as un problème de santé, une blessure, un traitement, si tu es enceinte ou allaites, ou si tu es mineur.',
          'Échauffe-toi, utilise une technique et des charges adaptées à ton niveau, et arrête-toi en cas de douleur ou de malaise. Tu t’entraînes sous ta propre responsabilité.',
          'Les objectifs de calories et de macronutriments sont des estimations générales (formule de Mifflin-St Jeor). djym ne propose pas de régime : si tu as ou as eu un trouble du comportement alimentaire, n’utilise pas le suivi des calories sans l’accord d’un professionnel.',
          'L’analyse de photo de repas est faite par une intelligence artificielle : elle peut se tromper d’aliment ou de quantité. Vérifie toujours le résultat avant de l’enregistrer.',
        ],
      },
      {
        title: 'Utilisation correcte',
        body: [
          'Tu t’engages à ne pas : tenter d’accéder aux données d’un autre compte, perturber ou surcharger le service (envois automatisés massifs par exemple), contourner les limites (20 routines, 20 compléments, 3 analyses photo par jour), ni utiliser djym pour quelque chose d’illégal.',
          'En cas d’abus, un compte peut être suspendu ou supprimé.',
        ],
      },
      {
        title: 'Disponibilité',
        body: [
          'djym est fourni « tel quel », par un particulier, sans garantie de disponibilité permanente ni d’absence d’erreur. Le service peut évoluer, être interrompu pour maintenance ou s’arrêter ; dans ce dernier cas, tu seras prévenu pour pouvoir exporter tes données.',
          'Pense à exporter tes données de temps en temps (Profil > Données et confidentialité > Exporter mes données).',
        ],
      },
      {
        title: 'Responsabilité',
        body: [
          'Dans les limites prévues par la loi, l’éditeur ne peut être tenu responsable des dommages liés à l’utilisation de l’app, notamment une blessure due à l’entraînement, ou la perte de données.',
          'Rien dans ces conditions ne limite les droits que la loi te garantit en tant que consommateur.',
        ],
      },
      {
        title: 'Données personnelles',
        body: ['Leur traitement est décrit dans la politique de confidentialité.'],
      },
      {
        title: 'Modifications et droit applicable',
        body: [
          'Ces conditions peuvent évoluer ; la date de mise à jour est indiquée en haut de la page. En cas de changement important, l’app te prévient.',
          'Elles sont soumises au droit français. En cas de désaccord, on cherche d’abord une solution à l’amiable ; à défaut, les tribunaux français sont compétents.',
        ],
      },
    ],
  },
  en: {
    title: 'Terms of use',
    intro:
      'These terms govern the use of djym. By creating an account, you accept them. They are written plainly: if something is unclear, open an issue on the project repository.',
    sections: [
      {
        title: 'The service',
        body: [
          'djym is a free workout log: workouts, routines, programs, progression, body measurements and supplements. There is no subscription, no advertising and no in-app purchase.',
          'The code is open source (MIT license): you may read, copy and modify it under that license.',
        ],
      },
      {
        title: 'Your account',
        body: [
          'You must be 15 or older to create an account.',
          'An account is personal. Keep your password to yourself: you are responsible for what is done with your account.',
          'You can delete your account at any time in Profile > Data and privacy > Delete my account: all your data is then erased.',
        ],
      },
      {
        title: 'Health and safety',
        body: [
          'djym is not a medical device and does not replace advice from a doctor, physiotherapist, dietitian or qualified coach.',
          'Suggested loads, programs, tips based on your proportions, calorie estimates and supplement dose guidelines are indicative only, based on general rules. They do not take your health into account.',
          'Ask a health professional before starting a program or a supplement, especially if you have a health condition, an injury, a treatment, if you are pregnant or breastfeeding, or if you are a minor.',
          'Warm up, use technique and loads suited to your level, and stop if you feel pain or unwell. You train at your own risk.',
          'Calorie and macronutrient targets are general estimates (Mifflin-St Jeor equation). djym does not prescribe diets: if you have or have had an eating disorder, do not use calorie tracking without a professional’s approval.',
          'Meal photo analysis is done by artificial intelligence: it can get a food or an amount wrong. Always check the result before saving it.',
        ],
      },
      {
        title: 'Acceptable use',
        body: [
          'You agree not to: try to access another account’s data, disrupt or overload the service (for example with massive automated requests), bypass the limits (20 routines, 20 supplements, 3 photo analyses per day), or use djym for anything illegal.',
          'In case of abuse, an account may be suspended or deleted.',
        ],
      },
      {
        title: 'Availability',
        body: [
          'djym is provided “as is”, by a private individual, with no guarantee of permanent availability or freedom from errors. The service may change, be interrupted for maintenance or shut down; in that case you will be notified so you can export your data.',
          'Remember to export your data from time to time (Profile > Data and privacy > Export my data).',
        ],
      },
      {
        title: 'Liability',
        body: [
          'To the extent permitted by law, the publisher cannot be held liable for damage related to the use of the app, including training injuries or data loss.',
          'Nothing in these terms limits the rights the law grants you as a consumer.',
        ],
      },
      {
        title: 'Personal data',
        body: ['How it is processed is described in the privacy policy.'],
      },
      {
        title: 'Changes and governing law',
        body: [
          'These terms may change; the update date is shown at the top of the page. If there is a significant change, the app will let you know.',
          'They are governed by French law. In case of disagreement, we first look for an amicable solution; failing that, French courts have jurisdiction.',
        ],
      },
    ],
  },
};
