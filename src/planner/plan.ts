// Planer wyjazdu (B-083, docs/PLAN-PLANER.md): adres planu i podział lokali na dni. Bez DOM, żeby regułę dało się
// sprawdzić osobno. Tylko dane z repo: lokale z data/places, dania z data/regions; nic nie dopisujemy.
import { placeRegions } from '../places';
import { dishes, dishesByRegion, type DishEntry } from '../data';
import { REGION_CAPITALS } from '../region-capitals';
import type { Place } from '../schema';

export const MIN_DAYS = 1, MAX_DAYS = 7, DEFAULT_DAYS = 2;

/** Jeden region na trasie: kod ISTAT, krótka nazwa z adresu i liczba dni. */
export interface Leg { code: string; slug: string; days: number }

export const clampDays = (n: number) => Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(n)));

/** Część adresu planu po kolei: trasa i dania (`#plan/lazio:2/carbonara,suppli`). */
const specOf = (hash: string) => decodeURIComponent(hash.replace(/^#?plan\/?/, '')).split('/');

/** `#plan/liguria:2,emilia-romagna:3` → trasa. Nieznane regiony i powtórzenia odpadają, dni są przycinane do 1–7,
 *  a brak liczby (`#plan/lazio`) to 2 dni. */
export function parsePlan(hash: string): Leg[] {
  const [spec] = specOf(hash);
  const out: Leg[] = [];
  for (const part of spec.split(',')) {
    const [slug, n] = part.trim().toLowerCase().split(':');
    const r = placeRegions.find((x) => x.slug === slug);
    if (!r || out.some((l) => l.code === r.code)) continue;
    const days = Number.parseInt(n ?? '', 10);
    out.push({ code: r.code, slug: r.slug, days: Number.isFinite(days) ? clampDays(days) : DEFAULT_DAYS });
  }
  return out;
}

/** Dania zapisane w adresie: plan z linku układa się wokół nich, a nie wokół listy osoby, która go otwiera. */
export const planDishes = (hash: string): string[] => [...new Set((specOf(hash)[1] ?? '').split(','))].filter((id) => dishById.has(id));

export const planHash = (legs: Leg[], dishIds: string[] = []) => {
  const route = legs.map((l) => `${l.slug}:${l.days}`).join(',');
  return `#plan${route || dishIds.length ? `/${route}` : ''}${dishIds.length ? `/${dishIds.join(',')}` : ''}`;
};

/** Trasa z samych dań: regiony, w których mamy dla nich lokal. */
export const legsFor = (dishIds: string[]): Leg[] => placeRegions
  .filter((r) => r.places.some((p) => servedOf(p, dishIds)))
  .map((r) => ({ code: r.code, slug: r.slug, days: DEFAULT_DAYS }));

/** Jeden dzień: numer w całej trasie, miasto (gmina lokali) i lokale na ten dzień. */
export interface Day { n: number; town: string; province: string; places: Place[]; dishes: DishEntry[];
  /** Wybrane dania przypisane do tego dnia; każde stoi w planie raz. */
  picks: DishEntry[] }
export interface RegionPlan {
  leg: Leg;
  days: Day[];
  /** Miasta z lokalami, na które zabrakło dni (dni mniej niż miast). */
  skipped: string[];
  /** Dania z kanonu regionu, których nie serwuje żaden lokal z planu: „Also worth trying”. */
  more: DishEntry[];
}

const dishById = new Map(dishes.map((d) => [d.id, d]));
/** Ile z podanych dań serwuje lokal. */
const servedOf = (p: Place, ids: string[]) => p.dishes.filter((x) => ids.includes(x.dish)).length;

/** Dania serwowane w lokalach, bez powtórzeń, w kolejności lokali. */
function servedBy(list: Place[]): DishEntry[] {
  const ids = [...new Set(list.flatMap((p) => p.dishes.map((x) => x.dish)))];
  return ids.map((id) => dishById.get(id)).filter((d): d is DishEntry => !!d);
}

/** Lokale regionu pogrupowane po gminie. Kolejność miast: stolica regionu, potem miasta z największą liczbą lokali,
 *  przy remisie kolejność z pliku. W mieście lokale zostają w kolejności z pliku. Z wybranymi daniami (`want`) pierwsze są
 *  miasta, a w mieście lokale, które serwują ich najwięcej. */
export function townsOf(code: string, want: string[] = []): { town: string; province: string; places: Place[] }[] {
  const reg = placeRegions.find((r) => r.code === code);
  if (!reg) return [];
  const towns: { town: string; province: string; places: Place[] }[] = [];
  for (const p of reg.places) {
    const t = towns.find((x) => x.town === p.comune);
    if (t) t.places.push(p); else towns.push({ town: p.comune, province: p.province, places: [p] });
  }
  const capital = REGION_CAPITALS[code]?.name;
  const order = new Map(towns.map((t, i) => [t.town, i]));
  const hits = new Map(towns.map((t) => [t.town, want.filter((id) => t.places.some((p) => servedOf(p, [id]))).length]));
  for (const t of towns) t.places.sort((a, b) => servedOf(b, want) - servedOf(a, want));
  return towns.sort((a, b) => hits.get(b.town)! - hits.get(a.town)! || Number(b.town === capital) - Number(a.town === capital) || b.places.length - a.places.length || order.get(a.town)! - order.get(b.town)!);
}

/** Reguła dni (docs/PLAN-PLANER.md):
 *  1. Dni mniej niż miast: po jednym dniu w pierwszych miastach z kolejności `townsOf`, reszta miast trafia do `skipped`.
 *  2. Dni więcej niż miast: każde miasto dostaje dzień, a każdy kolejny dzień idzie do miasta, w którym na jeden dzień
 *     przypada najwięcej lokali (przy remisie wcześniejsze miasto). Miasto nie dostaje więcej dni niż ma lokali;
 *     gdy wszystkie są pełne, zostały dni bez nowych lokali (`places` puste).
 *  3. W mieście z kilkoma dniami lokale idą na zmianę: pierwszy na dzień 1, drugi na dzień 2 itd. (kolejność z pliku),
 *     więc każdy dzień ma różne dania zamiast jednego dania na dzień.
 *  4. Wybrane danie trafia do jednego dnia: tego, który je serwuje i ma ich dotąd najmniej; najpierw dania z najmniejszym wyborem dni.
 *  Dni jednego miasta stoją obok siebie, miasta w kolejności `townsOf`. */
export function buildPlan(legs: Leg[], want: string[] = []): RegionPlan[] {
  let n = 0;
  return legs.map((leg) => {
    const towns = townsOf(leg.code, want);
    const used = towns.slice(0, leg.days);
    const skipped = towns.slice(leg.days).map((t) => t.town);
    const count = used.map(() => 1);
    let spare = leg.days - used.length;
    while (spare > 0) {
      let best = -1;
      used.forEach((t, i) => { if (count[i] < t.places.length && (best < 0 || t.places.length / count[i] > used[best].places.length / count[best])) best = i; });
      if (best < 0) break;
      count[best]++; spare--;
    }
    const days: Day[] = [];
    used.forEach((t, i) => {
      for (let k = 0; k < count[i]; k++) {
        const list = t.places.filter((_, j) => j % count[i] === k);
        days.push({ n: ++n, town: t.town, province: t.province, places: list, dishes: servedBy(list), picks: [] });
      }
    });
    // dni, na które nie starczyło lokali: zostają w ostatnim mieście, bez listy
    const last = used[used.length - 1];
    for (; spare > 0 && last; spare--) days.push({ n: ++n, town: last.town, province: last.province, places: [], dishes: [], picks: [] });
    const options = want.map((id) => ({ id, on: days.filter((d) => d.dishes.some((x) => x.id === id)) })).filter((o) => o.on.length);
    for (const { id, on } of options.sort((a, b) => a.on.length - b.on.length)) {
      on.reduce((a, b) => (b.picks.length < a.picks.length ? b : a)).picks.push(dishById.get(id)!);
    }
    const served = new Set(days.flatMap((d) => d.dishes.map((x) => x.id)));
    const more = dishesByRegion(leg.code).filter((d) => d.canon && !served.has(d.id));
    return { leg, days, skipped, more };
  });
}
