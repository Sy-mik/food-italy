// Gdzie stoi pieczątka napoju na mapie (docs/PLAN-WINA.md krok 5, docs/PLAN-NAPOJE.md). Bez wymyślonych współrzędnych:
// 1) `coords`, jeśli są (na razie żaden wpis ich nie ma), 2) środek prowincji z `provinces` leżących w danym regionie
//    (średnia środków, gdy jest ich kilka), 3) punkt wewnątrz regionu (createInterior, ten sam co dla etykiet).
// Napój z `alsoIn` ma pieczątkę w każdym swoim regionie. Pieczątki w tym samym punkcie rozkładamy w siatkę
// (przesunięcia w pikselach ekranu, więc siatka ma stały rozmiar przy każdym zoomie). Tak samo stoją pieczątki dań
// w fokusie wektorowym regionu na mapie dań (B-157, src/main.ts).
import type { DrinkEntry } from './data';

/** Co trzeba wiedzieć o wpisie, żeby postawić jego pieczątkę: napój albo danie. */
type Placeable = { region: string; coords?: [number, number]; provinces?: string[]; alsoIn?: string[] };

export interface Spot<T extends Placeable = DrinkEntry> {
  d: T;
  /** region, w którym stoi ta pieczątka (główny albo z alsoIn) */
  region: string;
  x: number;
  y: number;
  /** przesunięcie w siatce, w pikselach ekranu */
  dx: number;
  dy: number;
}

export interface PlaceCtx {
  project: (lonlat: [number, number]) => [number, number] | null;
  provinceCentroid: (acr: string) => [number, number] | null;
  provinceRegion: (acr: string) => string | undefined;
  regionPoint: (code: string) => [number, number];
}

export const STAMP_GAP = 30;
/** Próg łączenia punktów w grupę, w jednostkach mapy przy zoomie 1 (≈ piksele widoku całych Włoch). */
const MERGE = 14;

/** `merge`: próg łączenia w tych samych jednostkach (fokus regionu na mapie dań liczy go z przybliżenia fokusu). */
export function placeDrinks<T extends Placeable>(list: T[], ctx: PlaceCtx, merge = MERGE): Spot<T>[] {
  const spots: Spot<T>[] = [];
  for (const d of list) {
    for (const region of [d.region, ...(d.alsoIn ?? [])]) {
      let pt: [number, number] | null = null;
      if (d.coords && region === d.region) pt = ctx.project(d.coords);
      if (!pt && d.provinces?.length) {
        const cs = d.provinces.filter((a) => ctx.provinceRegion(a) === region).map(ctx.provinceCentroid).filter((c): c is [number, number] => !!c);
        if (cs.length) pt = [cs.reduce((s, c) => s + c[0], 0) / cs.length, cs.reduce((s, c) => s + c[1], 0) / cs.length];
      }
      if (!pt) pt = ctx.regionPoint(region);
      spots.push({ d, region, x: pt[0], y: pt[1], dx: 0, dy: 0 });
    }
  }
  // punkty bliżej niż MERGE jednostek mapy łączymy w jedną grupę (np. środek prowincji i punkt regionu w Valle d'Aosta),
  // grupa stoi w średnim punkcie, a pieczątki układają się w siatkę
  const groups: Spot<T>[][] = [];
  for (const s of spots) {
    const g = groups.find((g) => Math.hypot(g[0].x - s.x, g[0].y - s.y) < merge);
    if (g) g.push(s); else groups.push([s]);
  }
  for (const g of groups) {
    if (g.length < 2) continue;
    const mx = g.reduce((t, s) => t + s.x, 0) / g.length, my = g.reduce((t, s) => t + s.y, 0) / g.length;
    for (const s of g) { s.x = mx; s.y = my; }
    const cols = Math.ceil(Math.sqrt(g.length)), rows = Math.ceil(g.length / cols);
    g.forEach((s, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const inRow = r === rows - 1 ? g.length - r * cols : cols;
      s.dx = (c - (inRow - 1) / 2) * STAMP_GAP;
      s.dy = (r - (rows - 1) / 2) * STAMP_GAP;
    });
  }
  return spots;
}
