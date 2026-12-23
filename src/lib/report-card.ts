/**
 * Image d'un rapport au format story (1080 × 1920), dessinée dans un canvas (web).
 * Elle est faite de blocs empilés. S'il manque de la place, on raccourcit les listes en partant du bas.
 */
import { bodyShapes } from '@/components/body3d/body-map-2d';
import { Colors, Fonts } from '@/constants/theme';
import type { BodyScene, Heat } from '@/lib/body-scene';
import type { CalendarDay } from '@/lib/report-details';
import { background, H, loadFonts, roundRect, W } from '@/lib/share-card';

export type CardBlock =
  /** chiffres deux par deux ; `up` : hausse, écrite en vert */
  | { type: 'tiles'; items: { value: string; label: string; note?: string; up?: string }[] }
  | { type: 'calendar'; letters: string[]; weeks: CalendarDay[][] }
  | { type: 'rows'; title: string; items: { label: string; hint: string; value: string }[] }
  | { type: 'bars'; title: string; items: { label: string; value: string; part: number; up?: string; color?: string }[] }
  | { type: 'columns'; title: string; items: { value: string; label: string }[] }
  | { type: 'body'; heat: Heat; scene: BodyScene | null }
  | { type: 'kcal'; title: string; days: { kcal: number | null; label: string }[]; band: { low: number; high: number } | null };

export type ReportCard = { title: string; view?: string; date: string; blocks: CardBlock[]; /** à quoi se comparent les hausses, s'il y en a */ hint: string; footer: string };

type Ctx = CanvasRenderingContext2D;

const X = 96;
const INNER = W - 2 * X;
const TOP = 440;
const BOTTOM = H - 190;
const GAP = 56;
const MAX_GAP = 84;
const TITLE = 62;
const TILE = 172;
const TILE_GAP = 20;
const ROW = 96;
const BAR = 54;
const BODY = 640;
const PLOT = 220;
/** on garde au moins autant de lignes dans une liste, sinon on enlève tout le bloc */
const MIN_LINES = 1;

const cellHeight = (weeks: number) => (weeks > 1 ? 54 : 92);

function heightOf(b: CardBlock): number {
  switch (b.type) {
    case 'tiles': {
      const lines = Math.ceil(b.items.length / 2);
      return lines * TILE + (lines - 1) * TILE_GAP;
    }
    case 'calendar':
      return 44 + b.weeks.length * (cellHeight(b.weeks.length) + 8) - 8;
    case 'rows':
      return TITLE + b.items.length * ROW - 20;
    case 'bars':
      return TITLE + b.items.length * BAR - 14;
    case 'columns':
      return TITLE + 96;
    case 'body':
      return BODY;
    case 'kcal':
      return TITLE + PLOT + 44;
  }
}

const total = (blocks: CardBlock[]) => blocks.reduce((a, b) => a + heightOf(b), 0) + GAP * Math.max(0, blocks.length - 1);

/** Enlève des lignes, puis des blocs, en partant du bas, jusqu'à ce que tout tienne. */
function fit(blocks: CardBlock[]): CardBlock[] {
  const out = blocks.map((b) => ({ ...b }));
  while (out.length > 1 && total(out) > BOTTOM - TOP) {
    const last = [...out].reverse().find((b) => (b.type === 'rows' || b.type === 'bars') && b.items.length > MIN_LINES);
    if (last && (last.type === 'rows' || last.type === 'bars')) last.items = last.items.slice(0, -1) as never;
    else out.pop();
  }
  return out;
}

/** Écrit sur une ligne : réduit un peu la taille si besoin, puis coupe avec « … ». */
function write(ctx: Ctx, text: string, x: number, y: number, o: { font: string; size: number; color: string; max: number; align?: CanvasTextAlign; min?: number }) {
  const set = (size: number) => (ctx.font = `${size}px "${o.font}"`);
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'left';
  set(o.size);
  const wide = ctx.measureText(text).width;
  if (wide > o.max) set(Math.max(o.min ?? o.size * 0.8, Math.floor((o.size * o.max) / wide)));
  let shown = text;
  while (shown.length > 1 && ctx.measureText(shown).width > o.max) shown = `${shown.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
  ctx.fillText(shown, x, y);
  const width = ctx.measureText(shown).width;
  ctx.textAlign = 'left';
  return width;
}

function pill(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, Math.min(w, h) / 2);
  ctx.fill();
}

const heading = (ctx: Ctx, text: string, y: number) => write(ctx, text, X, y + 32, { font: Fonts.bold, size: 38, color: Colors.primary, max: INNER });

function draw(ctx: Ctx, b: CardBlock, y: number) {
  switch (b.type) {
    case 'tiles': {
      const w = (INNER - TILE_GAP) / 2;
      b.items.forEach((it, i) => {
        // un dernier chiffre seul prend toute la largeur
        const wide = i === b.items.length - 1 && i % 2 === 0 ? INNER : w;
        const x = X + (i % 2) * (w + TILE_GAP);
        const ty = y + Math.floor(i / 2) * (TILE + TILE_GAP);
        ctx.fillStyle = Colors.surface;
        roundRect(ctx, x, ty, wide, TILE, 36);
        ctx.fill();
        const max = wide - 64;
        // sans précision en dessous, le chiffre et son nom sont centrés
        const down = it.note ? 0 : 16;
        const up = it.up ? write(ctx, it.up, x + wide - 32, ty + 70 + down, { font: Fonts.bold, size: 32, color: Colors.okText, max: 130, align: 'right' }) + 16 : 0;
        write(ctx, it.value, x + 32, ty + 72 + down, { font: Fonts.display, size: 56, min: 30, color: Colors.ink, max: max - up });
        write(ctx, it.label, x + 32, ty + 114 + down, { font: Fonts.regular, size: 32, min: 25, color: Colors.ink2, max });
        if (it.note) write(ctx, it.note, x + 32, ty + 150, { font: Fonts.semibold, size: 28, min: 23, color: Colors.ink, max });
      });
      return;
    }
    case 'calendar': {
      const w = (INNER - 6 * 10) / 7;
      const h = cellHeight(b.weeks.length);
      b.letters.forEach((l, i) => write(ctx, l, X + i * (w + 10) + w / 2, y + 24, { font: Fonts.regular, size: 28, color: Colors.ink2, max: w, align: 'center' }));
      b.weeks.forEach((week, r) =>
        week.forEach((d, i) => {
          if (!d.inside) return;
          const x = X + i * (w + 10);
          const ty = y + 44 + r * (h + 8);
          const on = d.workouts.length > 0;
          ctx.fillStyle = on ? Colors.primary : Colors.surface2;
          ctx.globalAlpha = d.future && !on ? 0.5 : 1;
          roundRect(ctx, x, ty, w, h, 16);
          ctx.fill();
          write(ctx, String(d.date.getDate()), x + w / 2, ty + h / 2 + 11, {
            font: on ? Fonts.bold : Fonts.regular,
            size: 32,
            color: on ? Colors.onPrimary : Colors.ink2,
            max: w,
            align: 'center',
          });
          ctx.globalAlpha = 1;
        }),
      );
      return;
    }
    case 'rows':
      heading(ctx, b.title, y);
      b.items.forEach((it, i) => {
        const ty = y + TITLE + i * ROW;
        const right = write(ctx, it.value, W - X, ty + 46, { font: Fonts.bold, size: 38, color: Colors.okText, max: 280, align: 'right' });
        write(ctx, it.label, X, ty + 32, { font: Fonts.bold, size: 38, color: Colors.ink, max: INNER - right - 32 });
        write(ctx, it.hint, X, ty + 70, { font: Fonts.regular, size: 30, color: Colors.ink2, max: INNER - right - 32 });
      });
      return;
    case 'bars': {
      heading(ctx, b.title, y);
      const changes = b.items.some((it) => it.up);
      const end = W - X - (changes ? 96 : 0);
      const widest = (font: string, texts: string[]) => {
        ctx.font = `32px "${font}"`;
        return Math.max(...texts.map((s) => ctx.measureText(s).width));
      };
      const name = Math.min(450, Math.max(200, widest(Fonts.regular, b.items.map((it) => it.label)) + 28));
      const value = Math.min(260, widest(Fonts.bold, b.items.map((it) => it.value)));
      const track = end - value - 24 - (X + name);
      b.items.forEach((it, i) => {
        const ty = y + TITLE + i * BAR;
        write(ctx, it.label, X, ty + 28, { font: Fonts.regular, size: 32, min: 25, color: Colors.ink, max: name - 20 });
        pill(ctx, X + name, ty + 8, track, 20, Colors.surface2);
        pill(ctx, X + name, ty + 8, Math.max(20, track * Math.min(1, it.part)), 20, it.color ?? Colors.primary);
        write(ctx, it.value, end, ty + 28, { font: Fonts.bold, size: 32, color: Colors.ink, max: 260, align: 'right' });
        if (it.up) write(ctx, it.up, W - X, ty + 28, { font: Fonts.semibold, size: 28, color: Colors.okText, max: 84, align: 'right' });
      });
      return;
    }
    case 'columns': {
      heading(ctx, b.title, y);
      const w = INNER / b.items.length;
      b.items.forEach((it, i) => {
        write(ctx, it.value, X + i * w, y + TITLE + 48, { font: Fonts.display, size: 48, color: Colors.ink, max: w - 20 });
        write(ctx, it.label, X + i * w, y + TITLE + 88, { font: Fonts.regular, size: 30, min: 24, color: Colors.ink2, max: w - 20 });
      });
      return;
    }
    case 'body': {
      const w = 430;
      const left = (W - 2 * w) / 2;
      if (b.scene) {
        try {
          const { scene } = b;
          [0, Math.PI].forEach((a, i) => ctx.drawImage(scene.photo(a, w, BODY), left + i * w, y));
          return;
        } catch {
          // la carte graphique a lâché : on prend le dessin
        }
      }
      const k = BODY / 1400;
      bodyShapes(b.heat).forEach(({ x, shapes }, i) => {
        ctx.save();
        ctx.translate(left + i * w + (w - 620 * k) / 2, y);
        ctx.scale(k, k);
        ctx.translate(-x, -100);
        for (const s of shapes) {
          ctx.fillStyle = s.fill;
          ctx.fill(new Path2D(s.d));
        }
        ctx.restore();
      });
      return;
    }
    case 'kcal': {
      heading(ctx, b.title, y);
      const base = y + TITLE + PLOT;
      const top = Math.max(b.band ? b.band.high * 1.15 : 0, ...b.days.map((d) => (d.kcal ?? 0) * 1.05), 1);
      const at = (v: number) => (v / top) * PLOT;
      if (b.band) {
        ctx.fillStyle = Colors.doneRow;
        ctx.fillRect(X, base - at(b.band.high), INNER, at(b.band.high) - at(b.band.low));
      }
      const w = INNER / b.days.length;
      const pad = b.days.length > 7 ? 4 : 18;
      b.days.forEach((d, i) => {
        const inside = !!b.band && d.kcal !== null && Math.round(d.kcal) >= b.band.low && Math.round(d.kcal) <= b.band.high;
        const h = d.kcal ? Math.max(8, at(d.kcal)) : 6;
        ctx.fillStyle = !d.kcal ? Colors.surface2 : !b.band ? Colors.primary : inside ? Colors.ok : Colors.ghost;
        roundRect(ctx, X + i * w + pad, base - h, w - 2 * pad, h, Math.min(10, h / 2, (w - 2 * pad) / 2));
        ctx.fill();
        if (!d.label) return;
        const edge = b.days.length > 7;
        write(ctx, d.label, edge ? (i ? W - X : X) : X + i * w + w / 2, base + 38, {
          font: Fonts.regular,
          size: 28,
          color: Colors.ink2,
          max: 200,
          align: edge ? (i ? 'right' : 'left') : 'center',
        });
      });
    }
  }
}

export async function drawReportCard(card: ReportCard): Promise<Blob | null> {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  background(ctx, Colors);

  write(ctx, 'djym', X, 170, { font: Fonts.display, size: 64, color: Colors.ink, max: INNER });
  write(ctx, card.title, X, 310, { font: Fonts.display, size: 92, color: Colors.ink, max: INNER });
  const view = card.view ? write(ctx, card.view, X, 374, { font: Fonts.bold, size: 40, color: Colors.primary, max: 400 }) + 24 : 0;
  write(ctx, card.date, X + view, 374, { font: Fonts.regular, size: 40, color: Colors.ink2, max: INNER - view });

  const blocks = fit(card.blocks);
  const spare = BOTTOM - TOP - total(blocks);
  const gap = Math.min(MAX_GAP, GAP + spare / Math.max(1, blocks.length - 1));
  let y = TOP;
  for (const b of blocks) {
    draw(ctx, b, y);
    y += heightOf(b) + gap;
  }

  if (blocks.some((b) => (b.type === 'tiles' || b.type === 'bars') && b.items.some((it) => it.up)))
    write(ctx, card.hint, W - X, H - 110, { font: Fonts.regular, size: 28, color: Colors.ink2, max: INNER - 180, align: 'right' });
  write(ctx, card.footer, X, H - 110, { font: Fonts.regular, size: 36, color: Colors.ink2, max: INNER });
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}
