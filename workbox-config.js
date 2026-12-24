// Génère dist/sw.js : le service worker qui met l'app en cache pour qu'elle s'ouvre sans réseau.
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{js,html,css,ttf,ico,json,png,svg,webp,woff2}'],
  // Les illustrations d'exercices (≈ 9 Mo) ne sont pas téléchargées d'avance :
  // chacune est gardée en cache la première fois qu'elle s'affiche (voir runtimeCaching).
  // Le détecteur de posture (≈ 19 Mo) non plus : seulement si on lance l'analyse de morphologie.
  // Le lecteur de codes-barres (≈ 1 Mo) : au premier scan.
  // Le corps en 3D (≈ 0,3 Mo) : la première fois qu'on ouvre Progrès.
  globIgnores: ['exercise-media/**', 'pose/**', 'barcode/**', 'body3d/**'],
  swDest: 'dist/sw.js',
  // L'app est une page unique : toute URL inconnue renvoie index.html.
  navigateFallback: '/index.html',
  navigateFallbackDenylist: [/^\/exercise-media\//, /^\/pose\//, /^\/barcode\//, /^\/body3d\//],
  // notifications (rappel des compléments) : gérées dans public/push-sw.js
  importScripts: ['push-sw.js'],
  skipWaiting: true,
  clientsClaim: true,
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  runtimeCaching: [
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/pose/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'pose',
        expiration: { maxEntries: 10, maxAgeSeconds: 180 * 24 * 3600 },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/barcode/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'barcode',
        expiration: { maxEntries: 6, maxAgeSeconds: 180 * 24 * 3600 },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/body3d/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'body3d',
        expiration: { maxEntries: 4, maxAgeSeconds: 365 * 24 * 3600 },
      },
    },
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/exercise-media/'),
      // affichée tout de suite depuis le cache, puis mise à jour en arrière-plan : une image refaite garde le même nom
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'exercise-media',
        expiration: { maxEntries: 600, maxAgeSeconds: 365 * 24 * 3600 },
      },
    },
  ],
};
