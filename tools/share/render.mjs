// Dessine l'aperçu affiché quand on partage le lien djym.app (Messages, WhatsApp…) : public/og.jpg, 1200 × 630.
// Lancer : npm install --no-save playwright, puis BROWSER_PATH=/chemin/du/navigateur node tools/share/render.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const ROOT = process.env.DJYM_ROOT ?? fileURLToPath(new URL('../../', import.meta.url));
const FONT = ROOT + 'assets/fonts/ArchivoExpanded-ExtraBold.ttf';
const PAGE = `<style>@font-face{font-family:X;src:url(/font.ttf)}</style>
<script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script><body>`;

const server = http
  .createServer((req, res) => {
    if (req.url === '/') return res.setHeader('content-type', 'text/html').end(PAGE);
    try {
      const font = req.url === '/font.ttf';
      const data = readFileSync(font ? FONT : ROOT + 'node_modules/three' + req.url);
      res.setHeader('content-type', font ? 'font/ttf' : 'text/javascript').end(data);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(0, '127.0.0.1');

const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);

const url = await page.evaluate(async () => {
  const T = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  await document.fonts.load('40px X');

  const W = 1200, H = 630, SS = 3;
  const BG = '#080907', LIME = '#D4FF3A', INK = '#F2F5EA';

  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.toneMapping = T.NeutralToneMapping;
  r.setSize(W * SS, H * SS);
  const scene = new T.Scene();
  scene.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.42;
  const light = (color, power, x, y, z) => {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
  };
  light('#ffffff', 1.1, 0, 90, 120);
  // deux lumières de côté, pour éclairer les faces intérieures des disques
  light('#ffffff', 2.3, 120, 20, 50);
  light('#ffffff', 2.3, -120, 20, 50);

  // L'axe de la barre est X : chaque pièce est un profil [x, rayon] tourné autour de cet axe.
  const lathe = (pts, mat) => {
    const g = new T.LatheGeometry(pts.map(([x, rad]) => new T.Vector2(rad, x)), 160);
    g.rotateZ(-Math.PI / 2);
    mat.side = T.DoubleSide;
    scene.add(new T.Mesh(g, mat));
  };
  const steel = (o) => new T.MeshStandardMaterial({ color: '#c9ced4', metalness: 1, roughness: 0.28, ...o });
  const rubber = (color) => new T.MeshStandardMaterial({ color, roughness: 0.45 });

  // Face d'un disque, avec « djym » écrit en arc en haut et en bas.
  const face = (R, hub, color, ink) => {
    const N = 2048, c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.fillStyle = color;
    g.fillRect(0, 0, N, N);
    g.translate(N / 2, N / 2);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '250px X';
    const mid = ((R * 0.8 + hub) / 2 / R) * (N / 2);
    for (const at of [0, Math.PI]) {
      let a = at - g.measureText('djym').width / 2 / mid;
      for (const ch of 'djym') {
        const half = g.measureText(ch).width / 2 / mid;
        a += half;
        g.save();
        g.rotate(a);
        g.fillText(ch, 0, -mid);
        g.restore();
        a += half;
      }
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };

  // Un disque : k = -1 à gauche, 1 à droite ; x0 = bord intérieur, celui qu'on voit.
  const plate = (k, x0, t, R, color, ink) => {
    const hub = R * 0.34, rec = 2.2, X = (d) => k * (x0 + d);
    lathe([[X(rec), R * 0.8], [X(0.4), R * 0.835], [X(0), R * 0.86], [X(0), R * 0.955], [X(1), R * 0.985], [X(2.2), R],
      [X(t - 2.2), R], [X(t), R * 0.95], [X(t), hub]], rubber(color));
    const g = new T.RingGeometry(hub * 0.98, R * 0.805, 160, 1);
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / R / 2, 0.5 + p.getY(i) / R / 2);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: face(R, hub, color, ink), roughness: 0.5 }));
    m.rotation.y = (-k * Math.PI) / 2;
    m.position.x = X(rec);
    scene.add(m);
    lathe([[X(rec), hub], [X(0.6), hub * 0.97], [X(0.6), hub * 0.66], [X(0), hub * 0.6], [X(0), 6]], steel());
  };

  // Barre moletée, bagues, puis les disques.
  const kn = document.createElement('canvas');
  kn.width = kn.height = 64;
  const g = kn.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#fff';
  g.lineWidth = 7;
  for (let i = -64; i < 128; i += 16) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 64, 64);
    g.moveTo(i + 64, 0);
    g.lineTo(i, 64);
    g.stroke();
  }
  const bump = new T.CanvasTexture(kn);
  bump.wrapS = bump.wrapT = T.RepeatWrapping;
  bump.repeat.set(5, 60);
  const IN = 112;
  lathe([[-IN, 3.3], [IN, 3.3]], steel({ color: '#aab0b7', roughness: 0.4, bumpMap: bump, bumpScale: 2 }));
  for (const k of [-1, 1]) {
    lathe([[k * (IN - 9), 3], [k * (IN - 9), 8.6], [k * (IN - 8), 9.4], [k * (IN - 1), 9.4], [k * IN, 8.6]], steel({ roughness: 0.18 }));
    plate(k, IN, 18, 56, LIME, BG);
    plate(k, IN + 19, 16, 56, '#22251f', INK);
  }

  const cam = new T.PerspectiveCamera(38, W / H, 1, 2000);
  cam.position.set(0, 0, 205);
  cam.setViewOffset(W, H, 0, -92, W, H); // la barre passe sous le mot
  r.render(scene, cam);

  const o = document.createElement('canvas');
  o.width = W;
  o.height = H;
  const c = o.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.fillStyle = BG;
  c.fillRect(0, 0, W, H);
  c.drawImage(r.domElement, 0, 0, W, H);
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.font = '206px X';
  c.fillText('djym', W / 2, 318);
  return o.toDataURL('image/jpeg', 0.9);
});

const file = Buffer.from(url.split(',')[1], 'base64');
writeFileSync(ROOT + 'public/og.jpg', file);
console.log('public/og.jpg', Math.round(file.length / 1024), 'Ko');
await browser.close();
server.close();
