// Lancé avant l’affichage de la vitrine (djym.app).
(function () {
  // Avant le 24 décembre 2026, l’app était à cette adresse : les icônes installées à l’époque ouvrent toujours « / ».
  var installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  // Retour de Google : Supabase renvoie ici si l’adresse de l’app n’est pas dans sa liste.
  var signingIn = /[?&](code|error)=/.test(location.search) || /(access_token|error)=/.test(location.hash);
  if (installed || signingIn) {
    location.replace('/app/' + location.search + location.hash);
    return;
  }
  // Mêmes statistiques de visite que l’app (public/boot.js) : sans cookie, sans donnée personnelle.
  if (location.hostname === 'djym.app') {
    var sa = document.createElement('script');
    sa.async = true;
    sa.src = 'https://scripts.simpleanalyticscdn.com/latest.js';
    document.head.appendChild(sa);
  }
})();
