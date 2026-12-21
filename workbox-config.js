// Génère dist/sw.js : le service worker qui met l'app en cache pour qu'elle s'ouvre sans réseau.
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{js,html,css,ttf,ico,json,png,svg,woff2}'],
  // Les illustrations d'exercices (≈ 9 Mo) ne sont pas téléchargées d'avance :
  // chacune est gardée en cache la première fois qu'elle s'affiche (voir runtimeCaching).
  globIgnores: ['exercise-media/**'],
  swDest: 'dist/sw.js',
  // L'app est une page unique : toute URL inconnue renvoie index.html.
  navigateFallback: '/index.html',
  navigateFallbackDenylist: [/^\/exercise-media\//],
  // notifications (rappel des compléments) : gérées dans public/push-sw.js
  importScripts: ['push-sw.js'],
  skipWaiting: true,
  clientsClaim: true,
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  runtimeCaching: [
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/exercise-media/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'exercise-media',
        expiration: { maxEntries: 600, maxAgeSeconds: 365 * 24 * 3600 },
      },
    },
  ],
};
