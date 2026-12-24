/*
 * L'app était sur djym.app, elle est sur djym.app/app depuis le 24 décembre 2026. Chargé par le service worker
 * (voir workbox-config.js) pour que les téléphones déjà installés ne voient pas la différence, même sans réseau.
 */
var MEDIA = /^\/(exercise-media|pose|barcode|body3d)\//;
/** polices et images de l'interface : même nom dans la nouvelle version (« /assets/hero » et les autres sont à la vitrine) */
var ASSETS = /^\/assets\/(assets|node_modules)\//;

/** Images et outils déjà téléchargés : rangés sous leur nouvelle adresse au lieu d'être téléchargés à nouveau. */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    Promise.all(
      ['exercise-media', 'pose', 'barcode', 'body3d'].map(function (name) {
        return caches.open(name).then(function (cache) {
          return cache.keys().then(function (requests) {
            return Promise.all(
              requests.map(function (request) {
                var path = new URL(request.url).pathname;
                if (!MEDIA.test(path)) return null;
                return cache
                  .match(request)
                  .then(function (response) {
                    return response && cache.put('/app' + path, response);
                  })
                  .then(function () {
                    return cache.delete(request);
                  });
              }),
            );
          });
        });
      }),
    ).catch(function () {
      // au pire, ces fichiers seront téléchargés à nouveau
    }),
  );
});

/** Icône installée sur iPhone : public/boot.js laisse cette marque. Elle ouvre toujours « / », on va droit à l'app. */
function installedOnIphone() {
  return caches.open('djym-standalone').then(function (cache) {
    return cache.match('/standalone');
  });
}

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET' || /^\/app(\/|$)/.test(url.pathname)) return;

  // l'ancienne version, encore ouverte juste après la mise à jour, demande ses fichiers à l'ancienne adresse :
  // sans ses polices, elle resterait sur un écran vide
  if (MEDIA.test(url.pathname) || ASSETS.test(url.pathname)) {
    event.respondWith(
      caches.match('/app' + url.pathname, { ignoreSearch: true }).then(function (found) {
        return found || fetch('/app' + url.pathname);
      }),
    );
    return;
  }

  if (event.request.mode !== 'navigate') return;
  var toApp = function () {
    var path = /^\/i\//.test(url.pathname) ? '/' : url.pathname;
    return Response.redirect('/app' + path + url.search, 302);
  };
  var fromNetwork = function () {
    return fetch(event.request).catch(toApp);
  };
  event.respondWith(
    url.pathname === '/'
      ? installedOnIphone().then(
          function (yes) {
            return yes ? toApp() : fromNetwork();
          },
          fromNetwork,
        )
      : fromNetwork(),
  );
});
