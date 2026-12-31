// Génère dist/sw.js : le service worker qui met l'app en cache pour qu'elle s'ouvre sans réseau.
// Il reste à la racine, alors que l'app est dans /app : le déplacer couperait les notifications déjà activées.
module.exports = {
  globDirectory: 'dist/app/',
  modifyURLPrefix: { '': '/app/' },
  globPatterns: ['**/*.{js,html,css,ttf,ico,json,png,svg,webp,woff2}'],
  // Les illustrations d'exercices (≈ 9 Mo) ne sont pas téléchargées d'avance :
  // chacune est gardée en cache la première fois qu'elle s'affiche (voir runtimeCaching).
  // Le détecteur de posture (≈ 19 Mo) non plus : seulement si on lance l'analyse de morphologie.
  // Le lecteur de codes-barres (≈ 1 Mo) : au premier scan.
  // Le corps en 3D (≈ 0,3 Mo) : la première fois qu'on ouvre Progrès.
  // Les photos des recettes : à leur premier affichage.
  globIgnores: ['exercise-media/**', 'recipes/**', 'pose/**', 'barcode/**', 'body3d/**'],
  swDest: 'dist/sw.js',
  // L'app est une page unique : toute URL inconnue de /app renvoie index.html. La vitrine n'est pas concernée.
  navigateFallback: '/app/index.html',
  navigateFallbackAllowlist: [/^\/app(\/|$)/],
  navigateFallbackDenylist: [/^\/app\/(exercise-media|recipes|pose|barcode|body3d)\//],
  // push-sw.js : notifications (rappel des compléments) ; move-sw.js : suite du déménagement vers /app
  importScripts: ['/app/push-sw.js', '/app/move-sw.js'],
  skipWaiting: true,
  clientsClaim: true,
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  runtimeCaching: [
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/app/pose/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'pose',
        expiration: { maxEntries: 10, maxAgeSeconds: 180 * 24 * 3600 },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/app/barcode/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'barcode',
        expiration: { maxEntries: 6, maxAgeSeconds: 180 * 24 * 3600 },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/app/body3d/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'body3d',
        expiration: { maxEntries: 4, maxAgeSeconds: 365 * 24 * 3600 },
      },
    },
    {
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/app/recipes/'),
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'recipes',
        expiration: { maxEntries: 300, maxAgeSeconds: 180 * 24 * 3600 },
      },
    },
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/app/exercise-media/'),
      // affichée tout de suite depuis le cache, puis mise à jour en arrière-plan : une image refaite garde le même nom
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'exercise-media',
        expiration: { maxEntries: 600, maxAgeSeconds: 365 * 24 * 3600 },
      },
    },
  ],
};
