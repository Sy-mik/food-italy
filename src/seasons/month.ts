// Widok miesiąca modułu Seasons (/seasons/#month/<m>[/<region>]). Czysty moduł bez DOM i bez src/data.ts
// (import.meta.glob), żeby npm run check mógł go sprawdzać; dania i regiony dostaje przez `opts`.
// Wybór pozycji robi seasonNow() z „This month in Italy”, tu tylko filtr regionu i podział na sekcje.
import { seasonNow, type SagraPick } from '../explainers/seasons/now';
import { SEASON_OF } from '../explainers/seasons/members';
import type { Feast, Produce } from '../explainers/seasons/data';
import cheeseFile from '../../data/seasons/cheese.json';
import type { CheeseSeason } from './schema';

/** Sery z data/seasons/cheese.json (walidacja w npm run check). */
export const CHEESE_SEASONS = cheeseFile as CheeseSeason[];

export interface ProduceRow { p: Produce; peak: boolean; starts: boolean; ends: boolean }
export interface CookRow { dish: string; via: Produce[] }
export interface MonthView {
  month: number;
  region?: string;
  /** W sezonie (w wybranym regionie), najpierw szczyt. */
  produce: ProduceRow[];
  /** Przy filtrze regionu: reszta Włoch, żeby cienki widok regionu nie był pusty. */
  elsewhere: ProduceRow[];
  /** Dania z bazy powiązane z produktami w sezonie (Produce.dishes i SEASON_OF). */
  cook: CookRow[];
  feasts: Feast[];
  /** Sery, które w tym miesiącu się robi, zakłada do dołów albo otwiera (przy filtrze: tylko z regionu). */
  cheese: CheeseSeason[];
  /** Sagry w tym miesiącu i potwierdzone edycje w najbliższych ~2 miesiącach. */
  sagre: SagraPick[];
  coming: SagraPick[];
  /** Miesiąc sagr `usual`, gdy w wybranym nic nie ma (jak w seasonNow). */
  sagreMonth: number;
}
export interface MonthOpts {
  /** Kod regionu dania z bazy (undefined: dania nie ma). */
  dishRegion: (id: string) => string | undefined;
  /** Kod regionu z włoskiej nazwy sagry („Emilia-Romagna” → "08"). */
  regionOfName: (name: string) => string | undefined;
}

const prevM = (m: number) => (m === 1 ? 12 : m - 1);
const nextM = (m: number) => (m % 12) + 1;

/** Data, od której liczymy miesiąc `m`: dziś dla bieżącego, inaczej 1. dzień najbliższego takiego miesiąca. */
export function dateForMonth(m: number, now: Date) {
  const cur = now.getMonth() + 1;
  if (m === cur) return now;
  return new Date(now.getFullYear() + (m < cur ? 1 : 0), m - 1, 1);
}

export function monthView(m: number, region: string | undefined, now: Date, opts: MonthOpts): MonthView {
  const date = dateForMonth(m, now);
  const current = date === now;
  const n = seasonNow(date, { produce: 999, sagre: 999, knownDish: (id) => !!opts.dishRegion(id) });

  const row = (p: Produce): ProduceRow => ({
    p, peak: p.peak.includes(m), starts: !p.months.includes(prevM(m)), ends: p.months.length < 12 && !p.months.includes(nextM(m)),
  });
  const inRegion = (p: Produce) => !region || p.regions.includes(region);
  const produce = n.produce.filter(inRegion).map(row);
  const elsewhere = region ? n.produce.filter((p) => !inRegion(p)).map(row) : [];

  // dania: z produktów w sezonie (najpierw szczyt), przy filtrze tylko dania z tego regionu
  const cookMap = new Map<string, Produce[]>();
  const viaSeason = new Map<string, string[]>();
  for (const [dish, key] of Object.entries(SEASON_OF)) if (key.startsWith('produce:')) viaSeason.set(key.slice(8), [...(viaSeason.get(key.slice(8)) ?? []), dish]);
  // wszystkie produkty w sezonie, nie tylko regionu: danie z regionu może wynikać z produktu uprawianego gdzie indziej
  for (const p of [...n.produce].sort((a, b) => Number(b.peak.includes(m)) - Number(a.peak.includes(m)))) {
    for (const d of new Set([...p.dishes, ...(viaSeason.get(p.id) ?? [])])) {
      const r = opts.dishRegion(d);
      if (!r || (region && r !== region)) continue;
      cookMap.set(d, [...(cookMap.get(d) ?? []), p]);
    }
  }
  const cook = [...cookMap].map(([dish, via]) => ({ dish, via }));
  const cheese = CHEESE_SEASONS.filter((c) => c.months.includes(m) && !!opts.dishRegion(c.dish) && (!region || opts.dishRegion(c.dish) === region));

  // sagry: poza bieżącym miesiącem nic nie „trwa teraz”, więc `on` pokazujemy jako potwierdzoną datę
  const picks = n.sagre
    .map((x) => (current || x.status !== 'on' ? x : { ...x, status: 'dated' as const }))
    .filter((x) => !region || opts.regionOfName(x.s.region) === region);
  const sagre = picks.filter((x) => x.s.months.includes(n.sagreMonth));
  const coming = picks.filter((x) => !x.s.months.includes(n.sagreMonth));

  return { month: m, region, produce, elsewhere, cook, cheese, feasts: n.feasts, sagre, coming, sagreMonth: n.sagreMonth };
}
