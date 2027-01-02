// Lancé avant l'app (fichier séparé plutôt que dans index.html : la politique de sécurité
// du site, la « CSP », interdit tout script écrit directement dans la page).

// Dossier de l'app : « /app/ » en ligne, « / » avec npm run web.
var base = new URL('.', document.currentScript.src).pathname;

// Anti-clickjacking : djym ne s'affiche jamais à l'intérieur d'un autre site (iframe).
// GitHub Pages ne permet pas d'envoyer l'en-tête qui fait ça, d'où cette version en JavaScript.
// L'autre site peut bloquer le changement de page : djym reste alors caché, et rien d'autre ne se charge.
if (window.top !== window.self) {
  document.documentElement.style.setProperty('display', 'none', 'important');
  try {
    window.top.location.replace(window.location.href);
  } catch (e) {
    // interdit par l'iframe (sandbox)
  }
  window.stop();
  throw new Error('djym ne s’affiche pas dans un autre site');
}

// Thème choisi dans Réglages (src/lib/prefs.ts) : fond de la bonne couleur avant même le démarrage de l'app.
// Sans choix, index.html suit le réglage du téléphone.
try {
  var mode = JSON.parse(localStorage.getItem('djym-prefs')).state.themeMode;
  if (mode === 'light' || mode === 'dark') document.documentElement.setAttribute('data-theme', mode);
} catch (e) {
  // rien d'enregistré, ou stockage bloqué
}

// Ancienne adresse, d'avant le déménagement dans /app (/verify des emails, /admin…) : GitHub Pages affiche cette page
// à la place (404.html), et on repart sur la nouvelle.
var moved = (location.pathname + '/').indexOf(base) !== 0 && !/^\/i\//.test(location.pathname);
if (moved) location.replace(base.slice(0, -1) + location.pathname + location.search + location.hash);

// Lien d'invitation (/i/fr-1…) : l'adresse ne sert qu'à choisir la phrase de l'aperçu, l'app démarre à l'accueil
// et compte un clic pour cette phrase (src/lib/invite.ts).
if (/^\/i\//.test(location.pathname)) {
  window.djymInvite = (location.pathname.match(/^\/i\/((?:fr|en)-[1-9])(?:\.html)?$/) || [])[1];
  history.replaceState(null, '', base);
}

// PWA installée sur iPhone : iOS 26 donne à la page une hauteur plus petite que l'écran
// (bug WebKit 313800), ce qui laisse une bande vide en bas. On lui donne la hauteur de l'écran ;
// l'app gère elle-même les marges sous l'heure et au-dessus de la barre d'accueil.
if (navigator.standalone === true) {
  document.documentElement.style.height = screen.height + 'px';
  // marque lue par public/move-sw.js
  if ('caches' in window) {
    caches
      .open('djym-standalone')
      .then(function (cache) {
        return cache.put('/standalone', new Response('1'));
      })
      .catch(function () {});
  }
}

// Le service worker (cache hors ligne) n'existe qu'après `npm run build:web`.
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js');
  });
}

// Statistiques de visite Simple Analytics : sans cookie, sans donnée personnelle, seulement sur djym.app.
// Les identifiants dans les adresses (/routine/<uuid>) sont remplacés par :id avant l'envoi.
window.djymAnalyticsPath = function (args) {
  return args.path.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':id');
};
if (location.hostname === 'djym.app' && !moved) {
  var sa = document.createElement('script');
  sa.async = true;
  sa.src = 'https://scripts.simpleanalyticscdn.com/latest.js';
  sa.setAttribute('data-path-overwriter', 'djymAnalyticsPath');
  document.head.appendChild(sa);
}
