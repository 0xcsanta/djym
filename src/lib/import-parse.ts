/**
 * Lecture des fichiers d'export de Hevy et de Strong (CSV). Tout se passe sur l'appareil.
 *
 * Hevy : une ligne par série, dates « 7 Nov 2026, 16:17 » à l'heure locale, kg ou lb selon le compte.
 * Strong : une ligne par série, date ISO ; l'unité du poids n'est pas toujours écrite (`unitUnknown`).
 */
import type { SetType } from '@/lib/workout-store';

export const IMPORT_SOURCES = ['hevy', 'strong'] as const;
export type ImportSource = (typeof IMPORT_SOURCES)[number];
export const SOURCE_NAMES: Record<ImportSource, string> = { hevy: 'Hevy', strong: 'Strong' };

export type ImportSet = {
  type: SetType;
  weight: number | null;
  reps: number | null;
  rpe: number | null;
  seconds: number | null;
  meters: number | null;
};

export type ImportExercise = { name: string; notes: string; superset: number | null; sets: ImportSet[] };

export type ImportWorkout = {
  /** heure locale de début à la minute + rang : sert à reconnaître la séance si on relance l'import */
  key: string;
  name: string;
  notes: string;
  start: Date;
  end: Date;
  exercises: ImportExercise[];
};

export type ImportMeasure = {
  measured_on: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
};

export type ParsedFile =
  | { kind: 'workouts'; source: ImportSource; workouts: ImportWorkout[]; unitUnknown: boolean; skippedRows: number }
  | { kind: 'measures'; measures: ImportMeasure[]; otherFields: boolean }
  | { kind: 'unknown' };

const LB = 0.45359237;
const MILE = 1609.344;
const INCH = 2.54;
/** Limites de la base (save_workout). */
const MAX_EXERCISES = 60;
const MAX_SETS = 60;

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

/** Lit un CSV : guillemets, retours à la ligne dans une cellule, séparateur « , », « ; » ou tabulation. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const sep = guessSeparator(src);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.length > 1 || row[0].trim()) rows.push(row);
    row = [];
    cell = '';
  };
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n') endRow();
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) endRow();
  return rows;
}

function guessSeparator(src: string): string {
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (const c of src) {
    if (c === '"') quoted = !quoted;
    else if (!quoted && c === '\n') break;
    else if (!quoted && c in counts) counts[c] += 1;
  }
  return Object.keys(counts).reduce((a, b) => (counts[b] > counts[a] ? b : a));
}

// ---------------------------------------------------------------------------
// Dates, durées et nombres
// ---------------------------------------------------------------------------

/** Début des noms de mois (anglais, français, espagnol, allemand, italien, portugais). */
const MONTHS: string[][] = [
  ['jan', 'ene', 'gen'],
  ['feb', 'fev'],
  ['mar', 'mrz'],
  ['apr', 'avr', 'abr'],
  ['may', 'mai', 'mag'],
  ['juin', 'jun', 'giu'],
  ['juil', 'jul', 'lug'],
  ['aug', 'aou', 'ago'],
  ['sep', 'set'],
  ['oct', 'okt', 'ott', 'out'],
  ['nov'],
  ['dec', 'dez', 'dic'],
];

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function monthOf(word: string): number {
  const w = plain(word);
  return MONTHS.findIndex((names) => names.some((n) => w.startsWith(n)));
}

/** Date écrite à l'heure locale. Null si elle est illisible ou impossible (31 février, dans le futur…). */
export function parseDate(raw: string): Date | null {
  const s = raw.trim().replace(/[  ]/g, ' ');
  let parts: [number, number, number, number, number] | null = null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(s);
  if (iso) parts = [+iso[1], +iso[2] - 1, +iso[3], +(iso[4] ?? 12), +(iso[5] ?? 0)];
  else {
    const time = String.raw`(?:\D+?(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?)?`;
    const dayFirst = new RegExp(String.raw`^(\d{1,2})\.?\s+(?:de\s+)?(\p{L}+)\.?,?\s+(?:de\s+)?(\d{4})${time}`, 'iu').exec(s);
    const monthFirst = dayFirst ? null : new RegExp(String.raw`^(\p{L}+)\.?\s+(\d{1,2}),?\s+(\d{4})${time}`, 'iu').exec(s);
    const m = dayFirst ?? monthFirst;
    if (!m) return null;
    let hour = +(m[4] ?? 12);
    const half = m[6]?.toLowerCase();
    if (half === 'p' && hour < 12) hour += 12;
    if (half === 'a' && hour === 12) hour = 0;
    parts = [+m[3], monthOf(dayFirst ? m[2] : m[1]), +(dayFirst ? m[1] : m[2]), hour, +(m[5] ?? 0)];
  }
  const [y, mo, d, h, mi] = parts;
  if (mo < 0 || mo > 11 || h > 23 || mi > 59 || y < 1990) return null;
  const date = new Date(y, mo, d, h, mi);
  if (date.getMonth() !== mo || date.getDate() !== d) return null;
  return date.getTime() > Date.now() + 24 * 3600 * 1000 ? null : date;
}

const two = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** « 1h 5m », « 45m », « 32s », « 01:05:00 » ou un nombre de secondes. */
export function parseDuration(raw: string): number {
  const s = raw.trim().toLowerCase();
  if (/^\d+([.,]\d+)?$/.test(s)) return Math.round(Number(s.replace(',', '.')));
  const clock = /^(\d+):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (clock) return clock[3] ? +clock[1] * 3600 + +clock[2] * 60 + +clock[3] : +clock[1] * 60 + +clock[2];
  const unit = (u: string) => Number(new RegExp(String.raw`(\d+)\s*${u}`).exec(s)?.[1] ?? 0);
  return unit('h') * 3600 + unit('m') * 60 + unit('s');
}

function num(raw: string | undefined, max: number): number | null {
  if (!raw?.trim()) return null;
  const n = Number(raw.trim().replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : null;
}

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

// ---------------------------------------------------------------------------
// Fichiers
// ---------------------------------------------------------------------------

/** Accès aux cellules par nom de colonne (« Weight (kg) » et « weight_kg » se lisent pareil). */
function table(rows: string[][]) {
  const columns = new Map(rows[0].map((h, i) => [plain(h).replace(/[^a-z0-9]/g, ''), i]));
  return {
    has: (...names: string[]) => names.every((n) => columns.has(n)),
    lines: rows.slice(1).map((r) => (...names: string[]) => {
      for (const n of names) {
        const i = columns.get(n);
        if (i !== undefined && r[i]?.trim()) return r[i].trim();
      }
      return '';
    }),
  };
}

type Table = ReturnType<typeof table>;
type Line = Table['lines'][number];

/** `pounds` : pour un fichier Strong sans unité, si la personne notait ses charges en livres. */
export function parseFile(text: string, pounds = false): ParsedFile {
  const rows = parseCsv(text);
  if (rows.length < 1) return { kind: 'unknown' };
  const t = table(rows);
  if (t.has('starttime', 'exercisetitle')) return parseHevy(t);
  if (t.has('date', 'exercisename', 'setorder')) return parseStrong(t, pounds);
  if (t.has('date') && (t.has('weightkg') || t.has('weightlbs') || t.has('fatpercent'))) return parseMeasures(t);
  return { kind: 'unknown' };
}

const HEVY_TYPES: Record<string, SetType> = { warmup: 'warmup', failure: 'failure', drop: 'drop', dropset: 'drop' };

function parseHevy(t: Table): ParsedFile {
  const build = builder();
  for (const line of t.lines) {
    const start = parseDate(line('starttime'));
    const name = line('exercisetitle');
    if (!start || !name) {
      build.skip();
      continue;
    }
    const end = parseDate(line('endtime'));
    const kg = num(line('weightkg'), 9999.99);
    const lb = num(line('weightlbs', 'weightlb'), 99999);
    const km = num(line('distancekm'), 9999);
    const miles = num(line('distancemiles', 'distancemi'), 9999);
    const superset = line('supersetid');
    build.add({
      start,
      seconds: end ? (end.getTime() - start.getTime()) / 1000 : 0,
      workout: line('title'),
      workoutNotes: line('description'),
      exercise: name,
      notes: line('exercisenotes'),
      superset: superset ? superset : null,
      first: line('setindex') === '0',
      set: {
        type: HEVY_TYPES[line('settype').toLowerCase().replace(/[^a-z]/g, '')] ?? 'normal',
        weight: kg ?? (lb === null ? null : lb * LB),
        reps: num(line('reps'), 1000),
        rpe: num(line('rpe'), 10),
        seconds: num(line('durationseconds'), 360000),
        meters: km !== null ? km * 1000 : miles === null ? null : miles * MILE,
      },
    });
  }
  return { kind: 'workouts', source: 'hevy', unitUnknown: false, ...build.done() };
}

const STRONG_TYPES: Record<string, SetType> = { w: 'warmup', d: 'drop', f: 'failure' };

function parseStrong(t: Table, pounds: boolean): ParsedFile {
  const build = builder();
  const known = t.has('weightkg') || t.has('weightlbs') || t.has('weightlb') || t.has('weightunit');
  for (const line of t.lines) {
    const start = parseDate(line('date'));
    const name = line('exercisename');
    const order = line('setorder').toLowerCase();
    // lignes de repos ou de note : pas des séries
    if (order.startsWith('rest')) continue;
    if (order.startsWith('note')) {
      if (start) build.note(line('notes'));
      continue;
    }
    if (!start || !name) {
      build.skip();
      continue;
    }
    const inPounds = known ? t.has('weightlbs') || t.has('weightlb') || /^lb/i.test(line('weightunit')) : pounds;
    const weight = num(line('weightkg', 'weightlbs', 'weightlb', 'weight'), 99999);
    const distance = num(line('distancemeters', 'distancem', 'distancekm', 'distance'), 999999);
    const unit = t.has('distancemeters') || t.has('distancem') ? 'm' : line('distanceunit').toLowerCase() || (inPounds ? 'mi' : 'km');
    build.add({
      start,
      seconds: parseDuration(line('duration', 'workoutduration', 'durationsec')),
      workout: line('workoutname'),
      workoutNotes: line('workoutnotes'),
      exercise: name,
      notes: line('notes'),
      superset: null,
      first: order === '1',
      set: {
        type: STRONG_TYPES[order] ?? 'normal',
        weight: weight === null ? null : inPounds ? weight * LB : weight,
        reps: num(line('reps'), 1000),
        rpe: num(line('rpe'), 10),
        seconds: num(line('seconds'), 360000),
        meters: distance === null ? null : distance * (unit === 'm' ? 1 : unit.startsWith('mi') ? MILE : 1000),
      },
    });
  }
  return { kind: 'workouts', source: 'strong', unitUnknown: !known, ...build.done() };
}

type RawSet = {
  start: Date;
  seconds: number;
  workout: string;
  workoutNotes: string;
  exercise: string;
  notes: string;
  superset: string | null;
  /** série n° 1 : une deuxième d'affilée veut dire que l'exercice a été ajouté deux fois */
  first: boolean;
  set: ImportSet;
};

/** Regroupe les lignes en séances, exercices et séries, dans l'ordre du fichier. */
function builder() {
  type Draft = ImportExercise & { group: string | null; started: boolean };
  const workouts = new Map<string, Omit<ImportWorkout, 'exercises'> & { exercises: Draft[] }>();
  const perMinute = new Map<string, number>();
  let skippedRows = 0;
  let last: Draft | null = null;
  let lastWorkout: unknown = null;

  return {
    skip: () => {
      skippedRows += 1;
    },
    note: (text: string) => {
      if (last && text && !last.notes.includes(text)) last.notes = [last.notes, text].filter(Boolean).join('\n');
    },
    add: (r: RawSet) => {
      const set = cleanSet(r.set);
      if (!set) {
        skippedRows += 1;
        return;
      }
      const minute = `${dayKey(r.start)} ${two(r.start.getHours())}:${two(r.start.getMinutes())}`;
      const id = `${minute}|${r.workout}`;
      let w = workouts.get(id);
      if (!w) {
        const rank = perMinute.get(minute) ?? 0;
        perMinute.set(minute, rank + 1);
        // une séance laissée ouverte des jours entiers fausserait le temps total
        const seconds = r.seconds > 0 && r.seconds <= 24 * 3600 ? r.seconds : 0;
        w = {
          key: `${minute}#${rank}`,
          name: r.workout,
          notes: r.workoutNotes,
          start: r.start,
          end: new Date(r.start.getTime() + seconds * 1000),
          exercises: [],
        };
        workouts.set(id, w);
      }
      const same = lastWorkout === w && last && last.name === r.exercise && last.group === r.superset;
      if (!same || !last || (r.first && last.started) || last.sets.length >= MAX_SETS) {
        last = { name: r.exercise, notes: r.notes, superset: null, group: r.superset, started: false, sets: [] };
        w.exercises.push(last);
        lastWorkout = w;
      } else if (r.notes && !last.notes.includes(r.notes)) last.notes = [last.notes, r.notes].filter(Boolean).join('\n');
      last.started ||= r.first;
      last.sets.push(set);
    },
    done: () => {
      const list = [...workouts.values()].map(({ exercises, ...w }): ImportWorkout => {
        const kept = exercises.slice(0, MAX_EXERCISES);
        skippedRows += exercises.slice(MAX_EXERCISES).reduce((n, e) => n + e.sets.length, 0);
        const groups = [...new Set(kept.map((e) => e.group).filter((g) => g !== null))];
        return {
          ...w,
          exercises: kept.map(({ group, name, notes, sets }) => ({ name, notes, sets, superset: group === null ? null : groups.indexOf(group) + 1 })),
        };
      });
      return { workouts: list.sort((a, b) => a.start.getTime() - b.start.getTime()), skippedRows };
    },
  };
}

/** Arrondit aux précisions de la base ; null si la série ne contient rien. */
function cleanSet(s: ImportSet): ImportSet | null {
  const reps = s.reps ? Math.round(s.reps) : null;
  const seconds = s.seconds ? Math.round(s.seconds) : null;
  const meters = s.meters ? round(Math.min(s.meters, 9999999), 1) : null;
  if (!reps && !seconds && !meters) return null;
  return {
    type: s.type,
    weight: s.weight === null || (!s.weight && !reps) ? null : round(Math.min(s.weight, 9999.99), 2),
    reps,
    seconds,
    meters,
    rpe: s.rpe !== null && s.rpe >= 1 ? round(s.rpe, 1) : null,
  };
}

function parseMeasures(t: Table): ParsedFile {
  const measures: ImportMeasure[] = [];
  let otherFields = false;
  /** hors de ces bornes, c'est une faute de frappe */
  const between = (n: number | null, min: number, max: number) => (n !== null && n >= min && n <= max ? round(n, 1) : null);
  const girth = (line: Line, name: string) => {
    const cm = num(line(`${name}cm`), 9999);
    const inches = num(line(`${name}in`, `${name}inches`), 9999);
    return cm ?? (inches === null ? null : inches * INCH);
  };
  const mean = (a: number | null, b: number | null) => (a !== null && b !== null ? (a + b) / 2 : (a ?? b));
  for (const line of t.lines) {
    const date = parseDate(line('date'));
    if (!date) continue;
    const lb = num(line('weightlbs', 'weightlb'), 9999);
    const kg = num(line('weightkg'), 9999) ?? (lb === null ? null : lb * LB);
    const m: ImportMeasure = {
      measured_on: dayKey(date),
      weight_kg: kg !== null && kg >= 20 && kg <= 400 ? round(kg, 2) : null,
      body_fat_pct: between(num(line('fatpercent'), 9999), 1, 80),
      waist_cm: between(girth(line, 'waist'), 30, 250),
      chest_cm: between(girth(line, 'chest'), 40, 250),
      arm_cm: between(mean(girth(line, 'leftbicep'), girth(line, 'rightbicep')), 10, 100),
      thigh_cm: between(mean(girth(line, 'leftthigh'), girth(line, 'rightthigh')), 20, 150),
    };
    if (['neck', 'shoulder', 'abdomen', 'hips', 'leftforearm', 'rightforearm', 'leftcalf', 'rightcalf'].some((n) => girth(line, n) !== null))
      otherFields = true;
    if (Object.entries(m).some(([k, v]) => k !== 'measured_on' && v !== null)) measures.push(m);
  }
  return { kind: 'measures', measures, otherFields };
}
