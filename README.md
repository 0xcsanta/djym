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
cp .env.example .env   # puis remplis les valeurs Supabase / then fill in your Supabase values
npm run web            # navigateur / browser
npm start              # QR code pour Expo Go sur téléphone / QR code for Expo Go
```

## Scripts
| Commande | Rôle |
|---|---|
| `npm run web` | Lance l'app dans le navigateur |
| `npm run build:web` | Construit la PWA dans `dist/` (avec le service worker hors ligne) |
| `npm run typecheck` | Vérifie les types TypeScript |
| `npm run lint` | Lint |

## Structure
```
src/app/          écrans (Expo Router) — (tabs)/ = les 5 onglets
src/components/   composants réutilisables
src/i18n/         traductions fr / en
src/lib/          client Supabase, utilitaires
public/           manifest PWA, icônes, index.html
supabase/         migrations SQL (à venir)
```

## Licence
[MIT](LICENSE)
