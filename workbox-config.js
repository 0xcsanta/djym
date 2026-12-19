// Génère dist/sw.js : le service worker qui met l'app en cache pour qu'elle s'ouvre sans réseau.
module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{js,html,css,ttf,ico,json,png,svg,woff2}'],
  swDest: 'dist/sw.js',
  // L'app est une page unique : toute URL inconnue renvoie index.html.
  navigateFallback: '/index.html',
  skipWaiting: true,
  clientsClaim: true,
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
};
