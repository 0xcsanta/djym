/**
 * Lit un repas écrit en toutes lettres : « 1 banane, 1 steak de 300 g, un verre de lait ».
 *
 * Tout est fait par des règles et des tables, sans IA : les quantités sont lues ici, les aliments courants viennent de
 * src/constants/common-foods.ts, les autres sont cherchés dans la table Ciqual par la base (fonction match_foods).
 * La personne relit toujours la liste avant de l'enregistrer.
 */
import { COMMON_FOODS, UNIT_GRAMS, type Unit } from '@/constants/common-foods';

export type TextLang = 'fr' | 'en';

/** Au-delà, la base ne cherche pas. */
export const MAX_TEXT_ITEMS = 20;
export const MAX_GRAMS = 2000;

export type Common = {
  code: number;
  one: number;
  portion: number;
  units: Partial<Record<Unit, number>>;
  raw?: number;
  cooked?: number;
};

export type ParsedItem = {
  /** ce que la personne a écrit, sans la quantité : « Steak » */
  name: string;
  /** mots à chercher dans la table Ciqual */
  query: string;
  grams: number;
  /** aliment courant reconnu, avec le code Ciqual voulu (cru, cuit) */
  code: number | null;
  /** autres versions du même aliment à proposer (cru, cuit) */
  variants: number[];
  /** reconnu en entier : inutile de demander à la base */
  exact: boolean;
  /** le poids vient de la personne ou d'un repère connu ; faux : 100 g au hasard, à vérifier */
  sure: boolean;
  /** nombre et mesure lus, pour recalculer le poids si la base trouve un aliment courant sous un autre nom */
  count: number | null;
  unit: Unit | null;
  factor: number;
  /** poids écrit par la personne */
  weighed: boolean;
};

// ---------------------------------------------------------------------------
// Mots
// ---------------------------------------------------------------------------

const lower = (s: string) => s.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/[’‘`]/g, "'").normalize('NFC');
/** Même longueur que le texte de départ : une position dans l'un vaut dans l'autre. */
const flat = (s: string) => [...s].map((c) => (c.normalize('NFD').replace(/[̀-ͯ]/g, '')[0] ?? ' ').toLowerCase()).join('');

const SMALL: Record<TextLang, Set<string>> = {
  fr: new Set(['de', 'd', 'du', 'des', 'la', 'le', 'les', 'l', 'a', 'au', 'aux', 'en', 'un', 'une', 'mon', 'ma', 'mes', 'environ', 'bien', 'petit', 'petite', 'gros', 'grosse']),
  en: new Set(['of', 'the', 'a', 'an', 'some', 'my', 'about', 'and', 'with', 's']),
};
/** Un « s » qui fait partie du mot. */
const KEEP_S = new Set(['ananas', 'mais', 'pois', 'noix', 'radis', 'cassis', 'couscous', 'anis', 'jus', 'riz', 'os', 'gras', 'frais', 'hummus', 'houmous', 'asparagus', 'swiss', 'pastis', 'cidre', 'maquis']);

function singular(w: string, lang: TextLang): string {
  if (w.length <= 3 || KEEP_S.has(w)) return w;
  if (lang === 'en') {
    if (/rries$/.test(w)) return `${w.slice(0, -3)}y`;
    if (/(?:ch|sh|to)es$/.test(w)) return w.slice(0, -2);
    return /[^s]s$/.test(w) ? w.slice(0, -1) : w;
  }
  if (/(?:eau|ou|eu)x$/.test(w)) return w.slice(0, -1);
  return /[^s]s$/.test(w) ? w.slice(0, -1) : w;
}

/** Mots utiles, sans accents, au singulier, sans « de », « la »… */
export function words(s: string, lang: TextLang): string[] {
  return flat(lower(s))
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !SMALL[lang].has(w))
    .map((w) => singular(w, lang));
}

const key = (ws: string[]) => ws.join(' ');

type Entry = Common & { size: number };
const BOOK: Record<TextLang, Map<string, Entry>> = { fr: new Map(), en: new Map() };
const BY_CODE = new Map<number, Common>();
for (const [fr, en, code, one, portion, extra] of COMMON_FOODS) {
  const { raw, cooked, ...units } = extra ?? {};
  const common: Common = { code, one, portion: portion ?? one, units, raw, cooked };
  for (const [lang, names] of [['fr', fr], ['en', en]] as const)
    for (const name of names.split('|')) {
      const ws = words(name, lang);
      if (!BOOK[lang].has(key(ws))) BOOK[lang].set(key(ws), { ...common, size: ws.length });
    }
  for (const c of [code, raw, cooked]) if (c && !BY_CODE.has(c)) BY_CODE.set(c, common);
}

const RAW = /^(?:cru|crue|raw|uncooked|sec|seche|dry)$/;
const COOKED = /^(?:cuit|cuite|cooked|grille|grillee|grilled|poele|poelee|roti|rotie|roasted|baked|boiled|bouilli|bouillie|vapeur|steamed|fried)$/;

type Found = { entry: Entry; code: number; exact: boolean };

/** Cherche les mots dans le dictionnaire : tels quels, puis sans « cru » ou « cuit », puis seulement le début. */
function look(text: string, lang: TextLang): Found | null {
  const other: TextLang = lang === 'fr' ? 'en' : 'fr';
  for (const l of [lang, other]) {
    const ws = words(text, l);
    const whole = BOOK[l].get(key(ws));
    if (whole) return { entry: whole, code: whole.code, exact: true };
    const bare = ws.filter((w) => !RAW.test(w) && !COOKED.test(w));
    if (bare.length === ws.length) continue;
    const entry = BOOK[l].get(key(bare));
    if (!entry) continue;
    const wanted = ws.some((w) => RAW.test(w)) ? entry.raw : entry.cooked;
    return { entry, code: wanted ?? entry.code, exact: true };
  }
  for (const l of [lang, other]) {
    const ws = words(text, l);
    for (let i = ws.length - 1; i > 0; i--) {
      const entry = BOOK[l].get(key(ws.slice(0, i)));
      if (entry) return { entry, code: entry.code, exact: false };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Quantités
// ---------------------------------------------------------------------------

const NUMBERS: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12,
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12,
  demi: 0.5, demie: 0.5, half: 0.5,
};

const WEIGHT = /(\d+(?:\.\d+)?)\s*(kg|kilos?|g|gr|grs|grammes?|grams?|ml|cl|dl|l|litres?|liters?|oz|ounces?|lbs?|pounds?)(?![a-z])/;
const TO_GRAMS: [RegExp, number][] = [
  [/^(?:kg|kilo)/, 1000],
  [/^g/, 1],
  [/^ml/, 1],
  [/^cl/, 10],
  [/^dl/, 100],
  [/^(?:oz|ounce)/, 28.35],
  [/^(?:lb|pound)/, 453.6],
  [/^l/, 1000],
];

/** Mesures de cuisine, en tête du reste : « cuillère à soupe de miel ». L'ordre compte. */
const UNITS: [RegExp, Unit][] = [
  [/^(?:petites? cuilleres?|cuil(?:l?eres?|\.)? ?(?:a|de) ?(?:cafe|the)|c\.? ?a\.? ?(?:cafe|the|c\.?)|cac|cc|teaspoons?|tsps?|tsp\.)(?![a-z])/, 'teaspoon'],
  [/^(?:grandes? cuilleres?|cuil(?:l?eres?|\.)?(?: ?(?:a|de) ?(?:soupe|table))?|c\.? ?a\.? ?(?:soupe|s\.?)|cas|cs|tablespoons?|tbsps?|tbsp\.|spoons?|spoonfuls?)(?![a-z])/, 'spoon'],
  [/^(?:verres?|glass(?:es)?)(?![a-z])/, 'glass'],
  [/^(?:tasses?|mugs?|cups?)(?![a-z])/, 'cup'],
  [/^(?:bols?|bowls?)(?![a-z])/, 'bowl'],
  [/^(?:assiettes?|plates?|platefuls?)(?![a-z])/, 'plate'],
  [/^(?:tranches?|rondelles?|slices?)(?![a-z])/, 'slice'],
  [/^(?:parts?|morceaux?|portions?|pieces?|servings?)(?![a-z])/, 'part'],
  [/^(?:poignees?|handfuls?)(?![a-z])/, 'handful'],
  [/^(?:canettes?|cans?)(?![a-z])/, 'can'],
  [/^(?:boites?|conserves?|tins?)(?![a-z])/, 'tin'],
  [/^(?:bouteilles?|bottles?)(?![a-z])/, 'bottle'],
  [/^(?:pots?|tubs?)(?![a-z])/, 'pot'],
  [/^(?:carres?|squares?)(?![a-z])/, 'square'],
  [/^(?:boules?|doses?|scoops?|dosettes?)(?![a-z])/, 'scoop'],
  [/^(?:pintes?|pints?)(?![a-z])/, 'pint'],
];

/** Texte et sa version simplifiée, coupés au même endroit : le nom affiché garde ses accents. */
class Cutter {
  text: string;
  flat: string;
  constructor(s: string) {
    this.text = s;
    this.flat = flat(s);
  }
  cut(re: RegExp): RegExpExecArray | null {
    const m = re.exec(this.flat);
    if (!m) return null;
    const end = m.index + m[0].length;
    const drop = (s: string) => `${s.slice(0, m.index)} ${s.slice(end)}`;
    this.text = drop(this.text);
    this.flat = drop(this.flat);
    const lead = this.flat.length - this.flat.trimStart().length;
    this.text = this.text.slice(lead);
    this.flat = this.flat.slice(lead);
    return m;
  }
}

/** Petit mot resté devant le nom : « de riz », « d'eau », « d'un avocat ». En français, « the » est du thé. */
const LEAD: Record<TextLang, RegExp> = {
  fr: /^(?:(?:de la|de|du|des|la|le|les)(?![a-z'])\s*|(?:de l|d|l)'\s*|une? (?=[a-z])|[-:.()/]+\s*)/,
  en: /^(?:(?:of the|of an?|of|the)(?![a-z])\s*|[-:.()/]+\s*)/,
};
/** Avant le nombre, « un » et « une » comptent : on ne les enlève pas. */
const ARTICLE = /^(?:(?:de la|du|des|la|les)(?![a-z'])\s*|[-:.()/]+\s*)/;
/** « j'ai mangé une banane » */
const TALK = /^(?:j'ai|j ai|on a|i)?\s*(?:mange|bu|pris|ate|had|drank)\s+/;

function parseItem(raw: string, lang: TextLang): ParsedItem | null {
  const c = new Cutter(raw.trim());
  const weight = c.cut(WEIGHT);
  let grams: number | null = null;
  if (weight) grams = Number(weight[1]) * (TO_GRAMS.find(([re]) => re.test(weight[2]))?.[1] ?? 1);

  // nombre en tête : 2, 1/2, 1 1/2, « deux », « une demi »
  c.cut(/^[^:\d]{1,30}:\s*/); // « ce midi : … »
  c.cut(TALK);
  while (c.cut(ARTICLE));
  let count: number | null = null;
  const mult = c.cut(/(?:^|\s)x\s?(\d{1,2})(?![\d.])\s*$/) ?? c.cut(/^(\d{1,2})\s?x(?![a-z])/);
  if (mult) count = Number(mult[1]);
  else {
    const frac = c.cut(/^(?:(\d+)\s+)?(\d)\s*\/\s*(\d)(?!\d)/);
    if (frac && Number(frac[3])) count = Number(frac[1] ?? 0) + Number(frac[2]) / Number(frac[3]);
    else {
      const digits = c.cut(/^(\d+(?:\.\d+)?)(?![\d%])(?!\s*%)/);
      if (digits) count = c.cut(/^demie?(?![a-z])[- ]?/) ? Number(digits[1]) / 2 : Number(digits[1]);
      else {
        const word = c.cut(/^(?:une? |an? )?(?:moitie|demie?|half)(?![a-z])[- ]?(?:an? )?/);
        if (word) count = 0.5;
        else {
          const quarter = c.cut(/^(?:(?:un|a) )?(?:quart|quarter)(?![a-z])/);
          if (quarter) count = 0.25;
          else {
            const m = /^([a-z]+)(?![a-z])/.exec(c.flat);
            if (m && m[1] in NUMBERS && c.flat.length > m[1].length) {
              count = NUMBERS[m[1]];
              c.cut(/^[a-z]+/);
            }
          }
        }
      }
    }
  }
  // « 1 banane et demie »
  if (c.cut(/\set demie?\s*$/)) count = (count ?? 1) + 0.5;
  while (c.cut(LEAD[lang]));

  let factor = 1;
  const size = () => {
    const s = c.cut(/^(petite?s?|small|grande?s?|gros(?:se)?s?|large|big|moyen(?:ne)?s?|medium|belles?|beaux?)(?![a-z])/);
    if (!s) return false;
    if (/^(petit|small)/.test(s[1])) factor = 0.8;
    else if (/^(grand|gros|large|big)/.test(s[1])) factor = 1.2;
    return true;
  };
  // « petit suisse », « petits pois » : le mot fait partie du nom
  const named = () => look(c.text, lang)?.exact && /^petits? (?:pois|suisse|beurre)/.test(c.flat);
  let unit: Unit | null = null;
  const unitOf = () => UNITS.find(([re]) => c.cut(re))?.[1] ?? null;
  // « morceau de sucre », « gousse d'ail » : un aliment courant porte déjà cette mesure
  const whole = look(c.text, lang);
  const measured = UNITS.some(([re]) => re.test(c.flat));
  if (!(measured && whole?.exact)) unit = unitOf();
  if (!unit && !named() && size() && !unit) unit = unitOf();
  while (c.cut(LEAD[lang]));

  // « riz 200 » : un nombre seul à la fin est un poids
  if (grams === null) {
    const tail = c.cut(/\s(\d{2,4})\s*$/);
    if (tail) grams = Number(tail[1]);
    else if (count !== null && count >= 50 && !unit) {
      grams = count;
      count = null;
    }
  }

  const name = c.text.replace(/[()\s]+/g, ' ').replace(/^[\s\-:.,'%]+|(?:\s(?:de|du|d|of))?[\s\-:.,']*$/gi, '').slice(0, 80);
  const query = words(name, lang).join(' ');
  if (!/[a-z]{2}/.test(query)) return null;

  const found = look(name, lang);
  const base: ParsedItem = {
    name: name[0].toUpperCase() + name.slice(1),
    query,
    grams: 0,
    code: found?.code ?? null,
    variants: found ? [found.entry.code, found.entry.raw, found.entry.cooked].filter((x): x is number => !!x && x !== found.code) : [],
    exact: !!found?.exact,
    sure: true,
    count,
    unit,
    factor,
    weighed: grams !== null,
  };
  if (grams !== null) return { ...base, grams: clamp(grams * (count ?? 1)) };
  return { ...base, ...gramsFor(base, found?.entry ?? null) };
}

const clamp = (g: number) => Math.min(MAX_GRAMS, Math.max(1, Math.round(g)));

/** Poids d'un aliment courant, ou repère par défaut (`sure` faux si rien ne permet de le savoir). */
export function gramsFor(it: Pick<ParsedItem, 'count' | 'unit' | 'factor'>, common: Common | null): { grams: number; sure: boolean } {
  const n = it.count ?? 1;
  if (it.unit) return { grams: clamp((common?.units[it.unit] ?? UNIT_GRAMS[it.unit]) * n * it.factor), sure: true };
  if (common) return { grams: clamp((it.count === null ? common.portion : common.one * n) * it.factor), sure: true };
  return { grams: clamp(100 * n * it.factor), sure: false };
}

/** Nombre de lettres à changer pour passer d'un mot à l'autre (2 au maximum, au-delà peu importe). */
function distance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** Aliment courant mal orthographié : « bannane », « spagetti ». À n'utiliser que si la table ne connaît pas le mot. */
export function fuzzyCommon(query: string): Common | null {
  if (query.length < 5) return null;
  const max = query.length >= 9 ? 2 : 1;
  let best: Common | null = null;
  let least = max + 1;
  for (const lang of ['fr', 'en'] as const)
    for (const [name, common] of BOOK[lang]) {
      const d = distance(query, name);
      if (d < least) [best, least] = [common, d];
    }
  return best;
}

/** Repère de poids d'un code Ciqual, si c'est un aliment courant. */
export const commonByCode = (code: number): Common | null => BY_CODE.get(code) ?? null;

const FRACTIONS: Record<string, string> = { '½': ' 1/2', '¼': ' 1/4', '¾': ' 3/4', '⅓': ' 1/3', '⅔': ' 2/3' };

/** Découpe le texte (virgules, retours à la ligne, « et », « avec »…) et lit chaque aliment. */
export function parseMeal(text: string, lang: TextLang): ParsedItem[] {
  const clean = lower(text)
    .replace(/[½¼¾⅓⅔]/g, (c) => FRACTIONS[c])
    .replace(/(\d)[,.](\d)/g, '$1.$2')
    .replace(/[×✕]/g, 'x')
    // fin de phrase, mais pas « c. à s. » ni « cuil. »
    .replace(/([a-zà-ÿ]{3,})\.(?=\s|$)/gi, (m, w: string) => (/^(?:cuil|tbsp|tsp)$/i.test(w) ? m : `${w},`));
  const chunks = clean.split(/[\n\r;,•]+|\s\+\s/).flatMap((chunk) => {
    if (!chunk.trim()) return [];
    const one = parseItem(chunk, lang);
    if (one?.exact) return [chunk];
    // « 1 et demi » n'est pas une liste
    return chunk.split(/\s(?:et|avec|and|with|plus|puis)\s(?!demie?\b)/i);
  });
  return chunks.flatMap((c) => parseItem(c, lang) ?? []).slice(0, MAX_TEXT_ITEMS);
}
