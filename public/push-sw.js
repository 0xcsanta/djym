/*
 * Notifications de djym, chargé par le service worker (voir workbox-config.js).
 * Les notifications arrivent sans contenu : le texte est choisi ici, selon la langue du téléphone.
 */
self.addEventListener('push', function (event) {
  var fr = String((self.navigator && self.navigator.language) || 'fr').toLowerCase().indexOf('fr') === 0;
  var body = fr ? 'Pense à tes compléments du jour.' : 'Time for today’s supplements.';
  event.waitUntil(
    self.registration.showNotification('djym', {
      body: body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'djym-supplements',
      data: { url: '/supplements' },
    }),
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var client = list[i];
        if ('focus' in client) {
          if ('navigate' in client) client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
