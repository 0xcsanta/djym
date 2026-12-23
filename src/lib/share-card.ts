/**
 * Carte de fin de séance au format story (1080 × 1920), dessinée dans un canvas (web).
 * Sur iPhone, le partage ouvre la feuille de partage (Instagram, Messages…) ;
 * sinon l'image est téléchargée. Sur l'app native, on partage un texte.
 */
import { Platform, Share } from 'react-native';

import { Fonts } from '@/constants/theme';

export type CardData = {
  title: string;
  caption: string;
  date: string;
  stats: { value: string; label: string }[];
  records: string[];
  recordsTitle: string;
  footer: string;
  colors: { bg: string; primary: string; ink: string; ink2: string; tile: string };
};

export const W = 1080;
export const H = 1920;

export async function loadFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(
    [Fonts.display, Fonts.bold, Fonts.semibold, Fonts.regular].map((f) => document.fonts.load(`48px "${f}"`).catch(() => null)),
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  return lines;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Fond et halo de la couleur d'accent. */
export function background(ctx: CanvasRenderingContext2D, c: { bg: string; primary: string }) {
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  const halo = ctx.createRadialGradient(W * 0.25, 0, 0, W * 0.25, 0, H * 0.75);
  halo.addColorStop(0, `${c.primary}66`);
  halo.addColorStop(0.5, `${c.primary}14`);
  halo.addColorStop(1, `${c.primary}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);
}

export async function drawCard(d: CardData): Promise<Blob | null> {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { colors: c } = d;

  background(ctx, c);

  const x = 96;
  let y = 200;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = c.ink;
  ctx.font = `120px "${Fonts.display}"`;
  ctx.fillText('djym', x, y);

  y += 170;
  ctx.fillStyle = c.primary;
  ctx.font = `40px "${Fonts.bold}"`;
  ctx.fillText(d.caption.toUpperCase(), x, y);

  y += 40;
  ctx.fillStyle = c.ink;
  ctx.font = `92px "${Fonts.display}"`;
  for (const line of wrap(ctx, d.title, W - 2 * x, 2)) {
    y += 104;
    ctx.fillText(line, x, y);
  }
  y += 64;
  ctx.fillStyle = c.ink2;
  ctx.font = `40px "${Fonts.regular}"`;
  ctx.fillText(d.date, x, y);

  // tuiles de stats (2 colonnes)
  y += 70;
  const gap = 32;
  const tileW = (W - 2 * x - gap) / 2;
  const tileH = 230;
  d.stats.slice(0, 4).forEach((s, i) => {
    const tx = x + (i % 2) * (tileW + gap);
    const ty = y + Math.floor(i / 2) * (tileH + gap);
    ctx.fillStyle = c.tile;
    roundRect(ctx, tx, ty, tileW, tileH, 44);
    ctx.fill();
    ctx.fillStyle = c.ink;
    // un grand nombre (« 13 464 kg ») est réduit pour tenir dans sa tuile
    ctx.font = `76px "${Fonts.display}"`;
    const size = Math.floor(Math.min(76, (76 * (tileW - 88)) / ctx.measureText(s.value).width));
    ctx.font = `${size}px "${Fonts.display}"`;
    ctx.fillText(s.value, tx + 44, ty + 120);
    ctx.fillStyle = c.ink2;
    ctx.font = `36px "${Fonts.regular}"`;
    ctx.fillText(s.label, tx + 44, ty + 180);
  });
  y += 2 * tileH + gap;

  // records
  if (d.records.length) {
    y += 110;
    ctx.fillStyle = c.primary;
    ctx.font = `40px "${Fonts.bold}"`;
    ctx.fillText(d.recordsTitle.toUpperCase(), x, y);
    ctx.font = `44px "${Fonts.bold}"`;
    ctx.fillStyle = c.ink;
    for (const r of d.records.slice(0, 4)) {
      y += 76;
      ctx.fillText(`🏆 ${wrap(ctx, r, W - 2 * x - 70, 1)[0] ?? r}`, x, y);
    }
  }

  ctx.fillStyle = c.ink2;
  ctx.font = `36px "${Fonts.regular}"`;
  ctx.fillText(d.footer, x, H - 110);

  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

/** Partage la carte ; renvoie false si rien n'a pu être partagé. */
export const shareCard = (d: CardData, text: string) => shareImage(() => drawCard(d), text, 'djym-seance.png');

/** Dessine puis partage une image. Sur l'app native, on partage seulement le texte. */
export async function shareImage(draw: () => Promise<Blob | null>, text: string, name: string): Promise<boolean> {
  if (Platform.OS !== 'web') {
    await Share.share({ message: text });
    return true;
  }
  const blob = await draw();
  if (!blob) return false;
  const file = new File([blob], name, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return true;
    } catch {
      return false; // partage annulé
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}
