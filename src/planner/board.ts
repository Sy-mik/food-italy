// Plansze regionów w planerze: miejsca, rysunki i sceny z map z papieru (regions/flat/*-board.ts) i tagi stolic (cities/).
// Każdy region to osobny kawałek, wczytywany dopiero, gdy stoi na trasie. Mapę rysuje paper.ts.
import '../explainers/capitals/regions/flat/flat.css';
import { layoutOf, metrics } from '../explainers/capitals/regions/flat/marks';
import type { FlatRegion } from '../explainers/capitals/regions/flat/region';
import type { TagInfo } from '../explainers/capitals/engine';
import { CAPITAL_OF_REGION, type CapitalId } from '../explainers/capitals/members';
import { cityTags } from '../map/focus-places';
import { cityCoords } from './map';
import type { BoardPlaces, Spot } from './plan';

const files = import.meta.glob<Record<string, unknown>>('../explainers/capitals/regions/flat/*-board.ts');
const FILE: Record<string, string> = {
  '01': 'piemonte', '02': 'aosta', '03': 'lombardia', '04': 'trentino', '05': 'veneto', '06': 'friuli', '07': 'liguria', '08': 'emilia', '09': 'toscana', '10': 'umbria',
  '11': 'marche', '12': 'lazio', '13': 'abruzzo', '14': 'molise', '15': 'campania', '16': 'puglia', '17': 'basilicata', '18': 'calabria', '19': 'sicilia', '20': 'sardegna',
};

type Point = [number, number];
/** Miejsce poza stolicą: `pt` prawdziwy punkt, `at` środek naklejki, w km mapy. */
export interface BoardSpot extends Spot { about?: string; text: string; vig: string; pt: Point; at: Point }
export interface Board extends BoardPlaces {
  R: FlatRegion; city: CapitalId; spots: BoardSpot[];
  /** miejsca w samej stolicy: scena dnia dobierana do jego dań */
  inCity: { id: string; dishes: string[] }[];
  capital: { vig: string; pt: Point; at: Point };
  geo: (lonlat: readonly number[]) => Point;
  /** km mapy → [długość, szerokość] (mapa trasy) */
  lonlat: (p: Point) => Point;
}

const cache = new Map<string, Promise<Board | undefined>>();
/** Plansza regionu; undefined, gdy się nie wczytała (np. sieć): plan działa wtedy dalej, tylko z samych lokali. */
export function loadBoard(code: string): Promise<Board | undefined> {
  let p = cache.get(code);
  if (!p) {
    p = build(code).catch((e) => { console.warn('planner: board failed to load', code, e); cache.delete(code); return undefined; });
    cache.set(code, p);
  }
  return p;
}

async function build(code: string): Promise<Board> {
  const city = CAPITAL_OF_REGION[code]!;
  const [mod, tags] = await Promise.all([files[`../explainers/capitals/regions/flat/${FILE[code]}-board.ts`](), cityTags(city)]);
  const R = Object.values(mod).find((x): x is FlatRegion => !!(x as FlatRegion | undefined)?.spots)!;
  const byId = new Map(tags.map((t) => [t.id, t]));
  const all: (TagInfo | null)[] = [null, ...tags];
  const L = layoutOf(R, all, Object.fromEntries(tags.map((t, i) => [t.id, i + 1])));
  // projekcja planszy jest liniowa: km na stopień z trzech punktów
  const { geo } = metrics(R), [la, lo] = R.geo.center, o = geo([lo, la]), e = geo([lo + 1, la]), n = geo([lo, la + 1]);
  // naklejka z punktem samej stolicy (Osteria, Salumeria i Forno w Catanzaro) to miejsce w mieście, nie osobny dzień
  const home = (p: Point | null) => !!p && Math.hypot(p[0] - L.city.pt[0], p[1] - L.city.pt[1]) < 1;
  const inCity = [...L.stamps, ...L.spots.filter((s) => home(s.pt))].map((s) => ({ id: s.id, dishes: byId.get(s.id)!.dishes ?? [] }));
  // naklejka bez własnego punktu (tiramisù obok Treviso) nie jest miejscowością: jej dania ma miejsce, przy którym stoi
  const beside = (id: string) => L.spots.filter((s) => !s.pt && R.spots[s.id].near === id).flatMap((s) => s.dishes);
  const spots = L.spots.filter((s) => s.pt && !home(s.pt)).map((s) => {
    const t = byId.get(s.id)!;
    return { id: s.id, name: s.name, about: t.name.split(' · ').slice(1).join(' · ') || s.sub, text: t.text, dishes: [...new Set([...s.dishes, ...beside(s.id)])], vig: s.vig, pt: s.pt!, at: s.at };
  });
  return {
    R, city, inCity, cityDishes: [...new Set(inCity.flatMap((s) => s.dishes))], geo, capital: L.city,
    lonlat: ([x, y]) => [R.geo.center[1] + (x / (e[0] - o[0])), R.geo.center[0] + (y / (n[1] - o[1]))],
    spots,
    point: (t) => {
      const s = t.capital ? L.city : spots.find((x) => x.id === t.id), c = s ? null : cityCoords(t.town, t.province);
      return s ? s.pt : c && geo(c);
    },
  };
}
