# djym

**FR** — Application open source de suivi de musculation : séances, routines, graphiques de progression, records personnels et rapports hebdo/mensuels. Tout est gratuit.
**EN** — Open source workout tracker: log sets, routines, progress charts, personal records and weekly/monthly reports. Everything is free.

> 🚧 En construction / Work in progress.

## Stack
- [Expo](https://expo.dev) (React Native + TypeScript), [Expo Router](https://docs.expo.dev/router/introduction/)
- [Supabase](https://supabase.com) (auth + Postgres + RLS)
- PWA d'abord (installable depuis Safari → « Sur l'écran d'accueil »), app native plus tard / PWA first, native app later

## Démarrer / Getting started
```bash
npm install
npm run web            # navigateur / browser
npm start              # QR code pour Expo Go sur téléphone / QR code for Expo Go
```

Crée un fichier `.env` à la racine / Create a `.env` file at the root:
```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

## Scripts
| Commande | Rôle |
|---|---|
| `npm run web` | Lance l'app dans le navigateur |
| `npm run build:web` | Construit tout le site dans `dist/` : la vitrine, et la PWA dans `dist/app/` (avec le service worker hors ligne) |
| `npm run pose` | Prépare le détecteur de posture dans `public/pose/` (inclus dans `build:web`) |
| `npm run typecheck` | Vérifie les types TypeScript |
| `npm run lint` | Lint |
| `npm test` | Tests automatiques (calculs, séance, import), lancés aussi avant chaque `build:web` |

## Structure
```
src/app/          écrans (Expo Router) — (tabs)/ = les 4 onglets
src/components/   composants réutilisables
src/i18n/         traductions fr / en
src/lib/          client Supabase, utilitaires
public/           manifest PWA, icônes, index.html
site/             vitrine de djym.app (HTML, CSS et JS simples) ; l'app est sur djym.app/app
supabase/         migrations SQL (schéma, sécurité, exercices, aliments) et fonctions serveur
```

## Crédits
- Liste des exercices : [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (données dans le domaine public ; ses images ne sont pas utilisées). Noms français et anglais retravaillés par djym.
- Images d’exercices en 3D : créées pour djym avec Gemini, détourées par `tools/illustrations/cutout`. Fichiers dans `public/exercise-media/djym/`.
- Dessins au trait : [Everkinetic](https://github.com/everkinetic/data), par Greg Priday, sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Fichiers non modifiés dans `public/exercise-media/everkinetic/`.
- Silhouette des muscles : [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter), par Hicham ELABBASSI, licence MIT (tracés dans `src/constants/body-map.ts`).
- Police : [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License.
- Valeurs nutritionnelles : [table Ciqual 2020](https://ciqual.anses.fr) de l'ANSES, licence ouverte Etalab (`supabase/migrations/20261220221000_seed_foods.sql`).
- Photos des recettes : [Wikimedia Commons](https://commons.wikimedia.org), recadrées. Auteur, licence et page d'origine de chaque photo dans `src/constants/meal-photos.ts` ; chaque fichier de `public/recipes/` garde sa propre licence.
- Produits emballés : [Open Food Facts](https://world.openfoodfacts.org), base sous licence ODbL, interrogée en direct par code-barres.
- Détection de posture : [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0), version 0.10.21 figée, exécutée dans le navigateur et servie par djym (`tools/pose-assets.mjs`).
- Proportions moyennes : enquête [ANSUR II](https://www.openlab.psu.edu/ansur2/) (données publiques) ; repères du détecteur calculés sur des photos du jeu [COCO](https://cocodataset.org) (aucune photo dans ce dépôt).
- Corps en 3D : maillage de base de [MakeHuman](https://github.com/makehumancommunity/makehuman) (CC0, domaine public), retravaillé par djym (`tools/body3d/`).
- Affichage 3D : [three.js](https://github.com/mrdoob/three.js), licence MIT. Il sert aussi à dessiner la barre et les disques (`tools/barbell/render.mjs`).

Exercise list: free-exercise-db (public domain data). 3D exercise images: made for djym with Gemini. Line drawings: Everkinetic by Greg Priday, CC BY-SA 4.0 (this licence covers those files only; the code is MIT). Muscle silhouette: react-native-body-highlighter by Hicham ELABBASSI (MIT). Nutrition values: ANSES Ciqual 2020 (Etalab open licence). Recipe photos: Wikimedia Commons, cropped, each under its own licence (see `src/constants/meal-photos.ts`). Packaged products: Open Food Facts (ODbL). Pose detection: MediaPipe (Apache 2.0), running in the browser. Average proportions: ANSUR II survey (public data). 3D body: MakeHuman base mesh (CC0), reworked by djym. 3D rendering: three.js (MIT).

## Licence
[MIT](LICENSE)
