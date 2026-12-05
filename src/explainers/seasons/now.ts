// „Ten miesiąc we Włoszech”: wybór z kalendarza sezonów na dziś (panel startowy i skrót w nagłówku).
// Czysty moduł bez DOM i bez globali przeglądarki na górze pliku, żeby npm run check mógł go sprawdzać.
import { PRODUCE, SAGRE, FEASTS, type Produce, type Sagra, type Feast } from './data';

/** Data jako lokalne RRRR-MM-DD (nie toISOString: to UTC i wieczorem przesuwa dzień). */
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** „Dziś” z zegara przeglądarki. Do testów: ?today=2027-04-10 w adresie. */
export function today(): Date {
  if (typeof location !== 'undefined') {
    const q = new URLSearchParams(location.search).get('today');
    const m = q?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  }
  return new Date();
}

/** Sagra na liście „This month”:
 *  - `on`: trwa (start ≤ dziś ≤ end, oba znane),
 *  - `dated`: potwierdzona edycja jeszcze przed nami albo w toku bez znanego startu (pokazujemy jej tekst `d2026`),
 *  - `usual`: bez potwierdzonej daty albo po minionej edycji, tylko zwyczajowy termin. Nie wymyślamy dat. */
export type SagraPick = { s: Sagra; status: 'on' | 'dated' | 'usual' };
export interface SeasonNow {
  month: number;
  produce: Produce[];
  feasts: Feast[];
  sagre: SagraPick[];
  /** Miesiąc, z którego są sagry `usual`, gdy w bieżącym nie ma żadnej (inaczej równy `month`). */
  sagreMonth: number;
}

const nextM = (m: number) => (m % 12) + 1;
/** Ile dni naprzód szukamy najbliższej potwierdzonej sagry spoza bieżącego miesiąca. */
const AHEAD_DAYS = 62;

export function seasonNow(date: Date, opts: { produce?: number; sagre?: number; knownDish?: (id: string) => boolean } = {}): SeasonNow {
  const nP = opts.produce ?? 4, nS = opts.sagre ?? 3, known = opts.knownDish ?? (() => true);
  const month = date.getMonth() + 1;
  const iso = isoDate(date);
  const ahead = isoDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + AHEAD_DAYS));

  // produkty: najpierw szczyt sezonu, potem te z daniami w bazie; reszta w kolejności z data.ts
  const rank = (p: Produce) => (p.peak.includes(month) ? 0 : 2) + (p.dishes.some(known) ? 0 : 1);
  const produce = PRODUCE.filter((p) => p.months.includes(month))
    .map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p).slice(0, nP);

  const feasts = FEASTS.filter((f) => f.months.includes(month));

  const on: SagraPick[] = [], dated: SagraPick[] = [], usual: SagraPick[] = [];
  for (const s of SAGRE) {
    const live = s.confirmed && !!s.end && s.end >= iso;
    if (live && s.start && s.start <= iso) on.push({ s, status: 'on' });
    // potwierdzona edycja, która zaczyna się w najbliższych ~2 miesiącach (albo trwa, a startu nie znamy)
    else if (live && (s.start ?? s.end!) <= ahead) dated.push({ s, status: 'dated' });
    // bez daty, po minionej edycji albo z edycją za daleko: tylko zwyczajowy termin
    else if (s.months.includes(month)) usual.push({ s, status: 'usual' });
  }
  dated.sort((a, b) => (a.s.start ?? a.s.end!).localeCompare(b.s.start ?? b.s.end!));
  let sagre = [...on, ...dated, ...usual].slice(0, nS);
  let sagreMonth = month;
  // w tym miesiącu nic: zwyczajowe terminy z najbliższego miesiąca, który coś ma (grudzień → styczeń)
  if (!sagre.length) {
    for (let k = 1, m = nextM(month); k < 12; k++, m = nextM(m)) {
      const next = SAGRE.filter((s) => s.months.includes(m)).slice(0, 2);
      if (next.length) { sagre = next.map((s) => ({ s, status: 'usual' })); sagreMonth = m; break; }
    }
  }
  return { month, produce, feasts, sagre, sagreMonth };
}
