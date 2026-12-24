/*
 * Notifications de djym, chargé par le service worker (voir workbox-config.js).
 * Elles arrivent sans contenu : on demande au serveur ce qu'elles annoncent, et le texte est écrit ici,
 * selon la langue du téléphone.
 */
var WHAT = 'https://vwthcdkxqaqjgxjlbzyl.supabase.co/functions/v1/push-reminders';
var TEXTS = {
  supplements: { fr: 'Pense à tes compléments du jour.', en: 'Time for today’s supplements.', url: '/app/supplements' },
  report: { fr: 'Ton bilan de la semaine est prêt.', en: 'Your weekly report is ready.', url: '/app/report?kind=week&offset=-1' },
};

/** Ce que la notification annonce. Sans réponse en 5 s, le rappel des compléments, le plus courant. */
function kinds() {
  var late = new Promise(function (resolve) {
    setTimeout(resolve, 5000, null);
  });
  var asked = self.registration.pushManager
    .getSubscription()
    .then(function (sub) {
      return (
        sub &&
        fetch(WHAT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'what', endpoint: sub.endpoint }),
        })
      );
    })
    .then(function (res) {
      return res && res.ok ? res.json() : null;
    })
    .catch(function () {
      return null;
    });
  return Promise.race([asked, late]).then(function (data) {
    var known = ((data && data.kinds) || []).filter(function (k) {
      return Object.prototype.hasOwnProperty.call(TEXTS, k);
    });
    return known.length ? known : ['supplements'];
  });
}

self.addEventListener('push', function (event) {
  var lang = String((self.navigator && self.navigator.language) || 'fr').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en';
  event.waitUntil(
    kinds().then(function (list) {
      return Promise.all(
        list.map(function (kind) {
          return self.registration.showNotification('djym', {
            body: TEXTS[kind][lang],
            icon: '/app/icon-192.png',
            badge: '/app/icon-192.png',
            tag: 'djym-' + kind,
            data: { url: TEXTS[kind].url },
          });
        }),
      );
    }),
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/app/';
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
