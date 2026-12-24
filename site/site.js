const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- La barre se charge au défilement ---------- */
const load = $('.load'), stack = $('.stack'), out = $('.tally output');
const plates = $$('.plate'), minis = $$('.mini b'), shots = $$('.shot'), steps = $$('.step');
const TOTAL = [20, 70, 110, 140, 160]; // barre seule, puis 2 × 25, 20, 15, 10 kg
let loaded = 0, shown = 20, countId = 0;

function count(to) {
  cancelAnimationFrame(countId);
  if (calm) { out.textContent = shown = to; return; }
  const from = shown, t0 = performance.now();
  (function tick(now) {
    const p = Math.min(1, Math.max(0, now - t0) / 420);
    shown = Math.round(from + (to - from) * (1 - (1 - p) ** 3));
    out.textContent = shown;
    if (p < 1) countId = requestAnimationFrame(tick);
  })(t0);
}

function setLoaded(n) {
  if (n === loaded) return;
  const more = n > loaded;
  loaded = n;
  plates.forEach((p, i) => p.classList.toggle('on', i < n));
  minis.forEach((p, i) => p.classList.toggle('on', i < n));
  const at = Math.max(0, n - 1);
  steps.forEach((s, i) => { s.classList.toggle('on', i === at); s.classList.toggle('past', i < at); });
  shots.forEach((s, i) => s.classList.toggle('on', i <= at));
  count(TOTAL[n]);
  if (more) setTimeout(() => { // le choc, quand le disque touche la pile
    stack.classList.remove('hit'); void stack.offsetWidth; stack.classList.add('hit');
  }, 400);
}

function onScroll() {
  const vh = innerHeight, r = load.getBoundingClientRect();
  const run = r.height - vh;
  const p = -r.top / run; // 0 quand la scène se fige, 1 quand elle repart
  setLoaded(r.top > vh * 0.45 ? 0 : Math.min(4, Math.max(1, Math.floor(p * 4) + 1)));
  if (r.top < vh && r.bottom > 0 && !calm)
    plates.forEach((el, i) => el.style.setProperty('--r', (p * (i % 2 ? -150 : 150) + i * 25).toFixed(1) + 'deg'));
}
let queued = false;
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
onScroll();

/* ---------- Les gestes bougent seulement quand on les voit ---------- */
const reel = $('.reel');
new IntersectionObserver(([e]) => reel.classList.toggle('play', e.isIntersecting && !calm)).observe(reel);

/* ---------- Guide d’installation ---------- */
const guide = $('.guide'), tabs = $$('[role=tab]');
const page = $('.s-page');
// pour chaque étape : ce qui s’affiche dans le téléphone de démonstration, et ce qu’il faut toucher
const SCENES = {
  ios: [[], ['.s-pop', '.s-bar em'], ['.s-sheet'], ['.s-add'], ['.s-home']],
  android: [[], ['.s-cpop', '.s-chrome em'], ['.s-cadd'], ['.s-home']],
};
let os = 'ios', step = 0, timer = 0, touched = false;

function show(n) {
  step = n;
  if (os === 'desktop') return;
  $$('.show', guide).forEach((e) => e.classList.remove('show'));
  $$('.tap', guide).forEach((e) => e.classList.remove('tap'));
  const [layer, tap] = SCENES[os][n];
  if (layer) $(layer).classList.add('show');
  if (tap) $(tap).classList.add('tap');
  page.classList.toggle('dim', !!layer);
  $$('.steps.' + os + ' li').forEach((li, i) => {
    li.classList.toggle('on', i === n);
    const b = $('button', li);
    if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
}
function play() {
  clearInterval(timer);
  if (touched || calm || os === 'desktop') return;
  timer = setInterval(() => show((step + 1) % SCENES[os].length), 4200);
}
function pick(name) {
  os = guide.dataset.os = name;
  tabs.forEach((t) => { const on = t.dataset.os === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  guide.setAttribute('aria-labelledby', 'tab-' + name);
  show(0);
  play();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(t.dataset.os));
  t.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const next = tabs[(i + d + tabs.length) % tabs.length];
    pick(next.dataset.os); next.focus();
  });
});
$$('.steps').forEach((ol) => $$('button', ol).forEach((b, i) => b.addEventListener('click', () => {
  touched = true; clearInterval(timer); show(i);
})));
const ua = navigator.userAgent;
pick(/android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : 'desktop');
clearInterval(timer);
new IntersectionObserver(([e]) => { if (e.isIntersecting) play(); else clearInterval(timer); }, { threshold: 0.35 }).observe(guide);

$('.copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('https://djym.app/app'); b.textContent = 'Adresse copiée'; }
  catch { b.textContent = 'djym.app/app'; }
  setTimeout(() => { b.textContent = 'Copier l’adresse'; }, 2500);
});

/* ---------- Sur téléphone, « Installer » lance la mini vidéo dans une fenêtre flottante et ouvre djym ---------- */
// La fenêtre flottante (« picture-in-picture ») reste au-dessus de djym jusqu’à ce qu’on la ferme.
// Safari et Chrome n’ont pas la même commande. Si le téléphone ne sait pas le faire, le lien mène au guide de la page.
const phone = /android.*mobile/i.test(ua) ? 'android' : /iphone|ipod/i.test(ua) ? 'iphone' : null;
const film = $('.film');
if (phone) {
  const APP = 'https://djym.app/app/', PIP = 'picture-in-picture';
  const safari = typeof film.webkitSetPresentationMode === 'function';
  const canFloat = () => (safari ? film.webkitSupportsPresentationMode(PIP) : !!document.pictureInPictureEnabled && !!film.requestPictureInPicture);
  const isFloating = () => (safari ? film.webkitPresentationMode === PIP : document.pictureInPictureElement === film);
  const links = $$('a[href="#installer"], .go .btn').map((el) => ({ el, text: el.textContent }));
  let waiting = false;

  film.preload = 'auto'; // prête avant qu’on touche le bouton
  film.src = `assets/film/installer-${phone}.mp4`;

  const label = (text) => links.forEach((l) => { l.el.textContent = text ?? l.text; });
  const openApp = () => {
    waiting = false;
    // onglet bloqué par le navigateur : la vidéo flotte déjà, le bouton devient « Ouvrir djym »
    if (!window.open(APP, '_blank')) label('Ouvrir djym');
  };
  const toGuide = () => {
    waiting = false;
    film.pause();
    $('#installer').scrollIntoView();
  };

  links.forEach(({ el }) => el.addEventListener('click', (e) => {
    if (!isFloating() && !canFloat()) return; // lien normal
    e.preventDefault();
    if (waiting) return;
    if (isFloating()) { openApp(); return; }
    waiting = true;
    film.currentTime = 0;
    film.play().catch(() => {});
    if (safari) { try { film.webkitSetPresentationMode(PIP); } catch { /* vérifié juste après */ } }
    else film.requestPictureInPicture().catch(() => {});
    // On laisse à la vidéo le temps de se réduire, sinon elle peut se couper quand l’onglet s’ouvre.
    // Rester sous 1 s : au-delà, Safari ne relie plus l’ouverture de l’onglet au toucher et la bloque.
    setTimeout(() => { if (isFloating()) openApp(); else setTimeout(() => (isFloating() ? openApp() : toGuide()), 900); }, 700);
  }));

  const changed = () => {
    if (isFloating()) film.play().catch(() => {}); // certains navigateurs mettent en pause au passage
    else { film.pause(); label(); }
  };
  film.addEventListener('webkitpresentationmodechanged', changed);
  film.addEventListener('enterpictureinpicture', changed);
  film.addEventListener('leavepictureinpicture', changed);
}
