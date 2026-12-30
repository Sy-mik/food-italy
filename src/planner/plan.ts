// Planer wyjazdu (B-083, docs/PLAN-PLANER.md): adres planu i podział lokali na dni. Bez DOM, żeby regułę dało się
// sprawdzić osobno. Tylko dane z repo: lokale z data/places, dania z data/regions; nic nie dopisujemy.
import { placeRegions } from '../places';
import { dishes, dishesByRegion, regionsMeta, type DishEntry } from '../data';
import { cityName } from '../strings';
import { REGION_CAPITALS } from '../region-capitals';
import type { Place } from '../schema';

export const MIN_DAYS = 1, MAX_DAYS = 7, DEFAULT_DAYS = 2;

/** Jeden region na trasie: kod ISTAT, krótka nazwa z adresu, liczba dni i miejsca wybrane na mapie regionu (id z `Town`). */
export interface Leg { code: string; slug: string; days: number; stops: string[] }

const slugOf = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '-');
/** Wszystkie regiony: nazwa do adresu po włosku (`emilia-romagna`), jak pliki data/places, i otwarte lokale, jeśli są. */
export const planRegions = [...regionsMeta.values()]
  .map((m) => ({ code: m.region, slug: slugOf(m.name.it), places: placeRegions.find((r) => r.code === m.region)?.places ?? [] }))
  .sort((a, b) => a.code.localeCompare(b.code));
export const newLeg = (code: string, days = DEFAULT_DAYS): Leg => ({ code, slug: planRegions.find((r) => r.code === code)!.slug, days, stops: [] });

export const clampDays = (n: number) => Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(n)));

/** Część adresu planu po kolei: trasa i dania (`#plan/lazio:3+ariccia/carbonara,suppli`). */
const specOf = (hash: string) => decodeURIComponent(hash.replace(/^#?plan\/?/, '')).split('/');

/** `#plan/liguria:2,emilia-romagna:3` → trasa. Nieznane regiony i powtórzenia odpadają, dni są przycinane do 1–7,
 *  a brak liczby (`#plan/lazio`) to 2 dni. Po `+` miejsca z mapy regionu; nieznane pomija dopiero buildPlan. */
export function parsePlan(hash: string): Leg[] {
  const [spec] = specOf(hash);
  const out: Leg[] = [];
  for (const part of spec.split(',')) {
    const [head, ...stops] = part.trim().toLowerCase().split('+');
    const [slug, n] = head.split(':');
    const r = planRegions.find((x) => x.slug === slug);
    if (!r || out.some((l) => l.code === r.code)) continue;
    const days = Number.parseInt(n ?? '', 10);
    out.push({ code: r.code, slug: r.slug, days: Number.isFinite(days) ? clampDays(days) : DEFAULT_DAYS, stops: [...new Set(stops)].filter(Boolean) });
  }
  return out;
}

/** `#plan/+12`: dopisz region do własnej podróży (wejście z karty regionu). */
export const addedRegion = (hash: string) => planRegions.find((r) => specOf(hash)[0] === `+${r.code}`)?.code;

/** Dania zapisane w adresie: plan z linku układa się wokół nich, a nie wokół listy osoby, która go otwiera. */
export const planDishes = (hash: string): string[] => [...new Set((specOf(hash)[1] ?? '').split(','))].filter((id) => dishById.has(id));

export const planHash = (legs: Leg[], dishIds: string[] = []) => {
  const route = legs.map((l) => [`${l.slug}:${l.days}`, ...l.stops].join('+')).join(',');
  return `#plan${route || dishIds.length ? `/${route}` : ''}${dishIds.length ? `/${dishIds.join(',')}` : ''}`;
};

/** Trasa z samych dań: regiony, w których mamy dla nich lokal, a bez lokalu region dania. Najwyżej trzy z największą liczbą
 *  dań, żeby długa lista nie dała od razu trasy przez całe Włochy; reszta dań ma w planie podpowiedź, jaki region dodać. */
export function legsFor(dishIds: string[]): Leg[] {
  const n = new Map<string, number>();
  for (const id of dishIds) {
    const at = placeRegions.filter((r) => r.places.some((p) => servedOf(p, [id]))).map((r) => r.code);
    for (const code of at.length ? at : [dishById.get(id)!.region]) n.set(code, (n.get(code) ?? 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([code]) => code).sort().map((code) => newLeg(code));
}

/** Miejsce z planszy regionu poza stolicą (board.ts). */
export interface Spot { id: string; name: string; dishes: string[] }
/** To, czego plan potrzebuje z planszy: miejsca i dania miejsc w samej stolicy. */
export interface BoardPlaces { cityDishes: string[]; spots: Spot[];
  /** punkt miejscowości w km mapy regionu, do kolejności dni */
  point: (t: Town) => readonly number[] | null | undefined }
/** Miejscowość, w której można spędzić dzień: z lokalami, z planszy albo i to, i to. `dishes`: dania z planszy. */
export interface Town { id: string; town: string; province: string; places: Place[]; dishes: string[]; spot?: Spot; capital: boolean }

/** Jeden dzień: numer w całej trasie, miasto (gmina lokali) i lokale na ten dzień. */
export interface Day { n: number; town: string; at: Town; province: string; places: Place[]; dishes: DishEntry[];
  /** Wybrane dania przypisane do tego dnia; każde stoi w planie raz. */
  picks: DishEntry[] }
export interface RegionPlan {
  leg: Leg;
  days: Day[];
  /** Miejscowości, których nie ma w planie: naklejki na mapie i „Add a day”. */
  other: Town[];
  /** Dania z kanonu regionu, których nie ma w żadnym dniu: „Also worth trying”. */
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

/** Miejscowości regionu: gminy z lokalami i miejsca z planszy (o tej samej nazwie to jedno). Kolejność: najwięcej wybranych
 *  dań (`want`), potem stolica regionu, miasta z największą liczbą lokali, a przy remisie kolejność z pliku i z planszy.
 *  W mieście lokale zostają w kolejności z pliku, a z wybranymi daniami pierwsze są te, które serwują ich najwięcej. */
export function townsOf(code: string, want: string[] = [], board?: BoardPlaces): { t: Town; hits: number }[] {
  const reg = planRegions.find((r) => r.code === code);
  if (!reg) return [];
  const capital = REGION_CAPITALS[code]?.name, towns: Town[] = [];
  const add = (town: string, more: Partial<Town>) => {
    const t: Town = { id: slugOf(town), town, province: '', places: [], dishes: [], capital: town === capital, ...more };
    towns.push(t); return t;
  };
  for (const p of reg.places) (towns.find((x) => x.town === p.comune) ?? add(p.comune, { province: p.province })).places.push(p);
  if (board) {
    (towns.find((t) => t.capital) ?? add(capital, {})).dishes = board.cityDishes;
    for (const spot of board.spots) {
      const own = { id: spot.id, spot, dishes: spot.dishes }, t = towns.find((x) => !x.capital && [x.town, cityName(x.town)].includes(spot.name));
      if (t) Object.assign(t, own); else add(spot.name, own);
    }
  }
  // danie z planszy liczy się tylko wtedy, gdy w regionie nie ma dla niego lokalu
  const open = (id: string) => !reg.places.some((p) => servedOf(p, [id]));
  const order = new Map(towns.map((t, i) => [t, i]));
  for (const t of towns) t.places.sort((a, b) => servedOf(b, want) - servedOf(a, want));
  return towns
    .map((t) => ({ t, hits: want.filter((id) => t.places.some((p) => servedOf(p, [id])) || (open(id) && t.dishes.includes(id))).length }))
    .sort((a, b) => b.hits - a.hits || Number(b.t.capital) - Number(a.t.capital) || b.t.places.length - a.t.places.length || order.get(a.t)! - order.get(b.t)!);
}

/** Dni bez zygzaków: od pierwszej miejscowości zawsze do najbliższej z pozostałych, w linii prostej. Bez punktu (plansza się
 *  nie wczytała) zostaje kolejność `townsOf`. */
function nearby(list: Town[], board?: BoardPlaces): Town[] {
  const [first, ...rest] = list, out = [first];
  if (!board || !rest.length) return list;
  const far = (a: Town, b: Town) => { const p = board.point(a), q = board.point(b); return p && q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : Infinity; };
  while (rest.length) {
    const here = out[out.length - 1];
    out.push(rest.splice(rest.indexOf(rest.reduce((a, b) => (far(here, b) < far(here, a) ? b : a))), 1)[0]);
  }
  return out;
}

/** Reguła dni (docs/PLAN-PLANER.md):
 *  0. Miejsca wybrane na mapie (`leg.stops`) mają dzień zawsze. Same dochodzą miasta z lokalami i miejsca z wybranym daniem,
 *     a w regionie bez lokali wszystkie miejsca z planszy.
 *  1. Dni mniej niż miast: po jednym dniu w pierwszych miastach z kolejności `townsOf`, reszta miast trafia do `other`.
 *  2. Dni więcej niż miast: każde miasto dostaje dzień, a każdy kolejny dzień idzie do miasta, w którym na jeden dzień
 *     przypada najwięcej lokali (przy remisie wcześniejsze miasto). Miasto nie dostaje więcej dni niż ma lokali;
 *     gdy wszystkie są pełne, zostały dni bez nowych lokali (`places` puste).
 *  3. W mieście z kilkoma dniami lokale idą na zmianę: pierwszy na dzień 1, drugi na dzień 2 itd. (kolejność z pliku),
 *     więc każdy dzień ma różne dania zamiast jednego dania na dzień.
 *  4. Wybrane danie trafia do jednego dnia: tego, który je serwuje i ma ich dotąd najmniej; najpierw dania z najmniejszym wyborem dni.
 *  Dni jednego miasta stoją obok siebie, a miasta od pierwszego z `townsOf` zawsze do najbliższego (`nearby`). */
export function buildPlan(legs: Leg[], want: string[] = [], boards: Map<string, BoardPlaces | undefined> = new Map()): RegionPlan[] {
  let n = 0;
  return legs.map((leg) => {
    const towns = townsOf(leg.code, want, boards.get(leg.code)), venues = towns.some(({ t }) => t.places.length);
    const chosen = towns.filter(({ t }) => leg.stops.includes(t.id));
    const auto = towns.filter((x) => !chosen.includes(x) && (!venues || x.t.places.length || x.hits));
    const on = new Set([...chosen, ...auto].slice(0, leg.days).map((x) => x.t));
    const used = nearby(towns.map((x) => x.t).filter((t) => on.has(t)), boards.get(leg.code)), other = towns.map((x) => x.t).filter((t) => !on.has(t));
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
        const list = t.places.filter((_, j) => j % count[i] === k), served = servedBy(list);
        // dania z planszy bez lokalu w tym mieście: raz, pierwszego dnia
        const ask = k ? [] : t.dishes.filter((id) => !t.places.some((p) => servedOf(p, [id]))).map((id) => dishById.get(id)!).filter(Boolean);
        days.push({ n: ++n, town: t.town, at: t, province: t.province, places: list, dishes: [...served, ...ask], picks: [] });
      }
    });
    // dni, na które nie starczyło lokali: zostają w ostatnim mieście, bez listy
    const last = used[used.length - 1];
    for (; spare > 0 && last; spare--) days.push({ n: ++n, town: last.town, at: last, province: last.province, places: [], dishes: [], picks: [] });
    const options = want.map((id) => ({ id, on: days.filter((d) => d.dishes.some((x) => x.id === id)) })).filter((o) => o.on.length);
    for (const { id, on } of options.sort((a, b) => a.on.length - b.on.length)) {
      on.reduce((a, b) => (b.picks.length < a.picks.length ? b : a)).picks.push(dishById.get(id)!);
    }
    const served = new Set(days.flatMap((d) => d.dishes.map((x) => x.id)));
    const more = dishesByRegion(leg.code).filter((d) => d.canon && !served.has(d.id));
    return { leg, days, other, more };
  });
}
