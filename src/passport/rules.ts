// Reguły paszportu: pieczątki regionów, odznaki i rangi. Liczone wyłącznie z istniejącego zapisu postępu
// (src/progress.ts), bez własnego zapisu. Plik jest lekki, bo korzysta z niego też powiadomienie na mapie.
import { dishes, dishesByRegion, regionsMeta, type DishEntry } from '../data';
import { markOf } from '../progress';
import type { Category } from '../categories';

/** Dania, które liczą się do paszportu: „Kanon 200” (10 na region). */
export const canon = (list: DishEntry[] = dishes) => list.filter((d) => d.canon);
export const regionCodes = () => [...regionsMeta.keys()].sort();
export const triedIn = (code: string) => canon(dishesByRegion(code)).filter((d) => markOf(d.id) === 'tried');
/** Region ma pieczątkę, gdy spróbowano w nim co najmniej jednego dania. */
export const stampedRegions = () => regionCodes().filter((c) => triedIn(c).length > 0);
export const completeRegions = () => regionCodes().filter((c) => { const all = canon(dishesByRegion(c)); return all.length > 0 && all.every((d) => markOf(d.id) === 'tried'); });

/** Makroregiony ISTAT. */
export const MACRO: Record<string, 'north' | 'centre' | 'south' | 'islands'> = {
  '01': 'north', '02': 'north', '03': 'north', '04': 'north', '05': 'north', '06': 'north', '07': 'north', '08': 'north',
  '09': 'centre', '10': 'centre', '11': 'centre', '12': 'centre',
  '13': 'south', '14': 'south', '15': 'south', '16': 'south', '17': 'south', '18': 'south', '19': 'islands', '20': 'islands',
};

export interface Badge {
  id: string;
  /** Nazwa po włosku na odznace i po angielsku w opisie. */
  it: string; en: string;
  how: string;
  /** Postęp: ile jest i ile trzeba. */
  progress: () => { have: number; need: number };
  /** Kolor medalu. */
  tier: 'bronze' | 'silver' | 'gold';
  glyph: string;
}

const triedDishes = () => canon().filter((d) => markOf(d.id) === 'tried');
const triedOf = (cat: Category, extra: (d: DishEntry) => boolean = () => true) => triedDishes().filter((d) => d.category === cat && extra(d)).length;
const totalOf = (cat: Category, extra: (d: DishEntry) => boolean = () => true) => canon().filter((d) => d.category === cat && extra(d)).length;
const isDop = (d: DishEntry) => !!d.tags?.includes('DOP');

export const BADGES: Badge[] = [
  { id: 'first', it: 'Primo timbro', en: 'First stamp', how: 'Try your first dish from the Canon 200.', tier: 'bronze', glyph: 'stamp',
    progress: () => ({ have: Math.min(1, triedDishes().length), need: 1 }) },
  { id: 'ten', it: 'Dieci assaggi', en: 'Ten tastes', how: 'Try 10 dishes, anywhere in Italy.', tier: 'bronze', glyph: 'ten',
    progress: () => ({ have: Math.min(10, triedDishes().length), need: 10 }) },
  { id: 'north-south', it: 'Da nord a sud', en: 'North to south', how: 'Try a dish in the North, the Centre, the South and on the islands.', tier: 'silver', glyph: 'compass',
    progress: () => ({ have: new Set(stampedRegions().map((c) => MACRO[c])).size, need: 4 }) },
  { id: 'islands', it: 'Isolano', en: 'Islander', how: 'Get a stamp from both Sicily and Sardinia.', tier: 'bronze', glyph: 'island',
    progress: () => ({ have: stampedRegions().filter((c) => c === '19' || c === '20').length, need: 2 }) },
  { id: 'cheese', it: 'Via dei formaggi', en: 'Cheese trail', how: 'Try 5 DOP cheeses.', tier: 'silver', glyph: 'cheese',
    progress: () => ({ have: Math.min(5, triedOf('formaggio', isDop)), need: Math.min(5, totalOf('formaggio', isDop)) }) },
  { id: 'pasta', it: 'Pastaio', en: 'Pasta maker', how: 'Try 10 first courses: pasta, risotto or soup.', tier: 'silver', glyph: 'fork',
    progress: () => ({ have: Math.min(10, triedOf('primo')), need: 10 }) },
  { id: 'sweet', it: 'Dolce vita', en: 'Sweet tooth', how: 'Try 5 desserts.', tier: 'bronze', glyph: 'cake',
    progress: () => ({ have: Math.min(5, triedOf('dolce')), need: 5 }) },
  { id: 'street', it: 'Cibo di strada', en: 'Street smart', how: 'Try 5 street foods.', tier: 'bronze', glyph: 'cone',
    progress: () => ({ have: Math.min(5, triedOf('street')), need: 5 }) },
  { id: 'complete', it: 'Regione completa', en: 'Full house', how: 'Try all 10 Canon dishes of one region.', tier: 'gold', glyph: 'star',
    progress: () => ({ have: completeRegions().length ? 10 : Math.max(0, ...regionCodes().map((c) => triedIn(c).length)), need: 10 }) },
  { id: 'fifty', it: 'Cinquanta', en: 'Fifty', how: 'Try 50 dishes.', tier: 'silver', glyph: 'fifty',
    progress: () => ({ have: Math.min(50, triedDishes().length), need: 50 }) },
  { id: 'grand-tour', it: 'Grand Tour', en: 'Grand Tour', how: 'Get a stamp from all 20 regions.', tier: 'gold', glyph: 'boot',
    progress: () => ({ have: stampedRegions().length, need: regionCodes().length }) },
  { id: 'all', it: 'Tutto!', en: 'All of it', how: 'Try every dish of the Canon 200.', tier: 'gold', glyph: 'crown',
    progress: () => ({ have: triedDishes().length, need: canon().length }) },
];
export const unlocked = (b: Badge) => { const p = b.progress(); return p.need > 0 && p.have >= p.need; };

/** Ranga na stronie posiadacza: zależy od liczby spróbowanych dań. Kapelusz postaci 8-bit rośnie z rangą. */
export const RANKS = [
  { min: 0, it: 'Turista', en: 'Tourist', hat: 'none' },
  { min: 1, it: 'Assaggiatore', en: 'Taster', hat: 'cap' },
  { min: 20, it: 'Buongustaio', en: 'Gourmet', hat: 'beret' },
  { min: 60, it: 'Intenditore', en: 'Connoisseur', hat: 'bun' },
  { min: 120, it: 'Maestro', en: 'Master', hat: 'chef' },
  { min: 200, it: 'Leggenda', en: 'Legend', hat: 'chef' },
] as const;
export const rankFor = (n: number) => [...RANKS].reverse().find((r) => n >= r.min)!;
export const triedCount = () => triedDishes().length;

/** Na pieczątkach: włoska nazwa regionu (skrócona, żeby zmieściła się w 8-bitowym napisie) i stolica. */
export const STAMP_TEXT: Record<string, { name: string; city: string }> = {
  '01': { name: 'PIEMONTE', city: 'TORINO' }, '02': { name: "VALLE D'AOSTA", city: 'AOSTA' }, '03': { name: 'LOMBARDIA', city: 'MILANO' },
  '04': { name: 'TRENTINO-A.A.', city: 'TRENTO' }, '05': { name: 'VENETO', city: 'VENEZIA' }, '06': { name: 'FRIULI V.G.', city: 'TRIESTE' },
  '07': { name: 'LIGURIA', city: 'GENOVA' }, '08': { name: 'EMILIA-ROM.', city: 'BOLOGNA' }, '09': { name: 'TOSCANA', city: 'FIRENZE' },
  '10': { name: 'UMBRIA', city: 'PERUGIA' }, '11': { name: 'MARCHE', city: 'ANCONA' }, '12': { name: 'LAZIO', city: 'ROMA' },
  '13': { name: 'ABRUZZO', city: "L'AQUILA" }, '14': { name: 'MOLISE', city: 'CAMPOBASSO' }, '15': { name: 'CAMPANIA', city: 'NAPOLI' },
  '16': { name: 'PUGLIA', city: 'BARI' }, '17': { name: 'BASILICATA', city: 'POTENZA' }, '18': { name: 'CALABRIA', city: 'CATANZARO' },
  '19': { name: 'SICILIA', city: 'PALERMO' }, '20': { name: 'SARDEGNA', city: 'CAGLIARI' },
};
