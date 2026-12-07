// „Drink this month” w widoku miesiąca (krok S6, wariant wybrany przez Szymona 7 grudnia 2026). Czysty moduł bez DOM
// i bez import.meta.glob, żeby npm run check mógł go sprawdzać; listę win dostaje z wine-index.ts albo ze skryptu.
//  1. Pary: wino, którego `pairs` (para ze źródłem) wskazuje danie z „Cook this month” albo ser z tego miesiąca.
//  2. Wąskie grupy: wino, którego `goesWith` (grupa potraw ze źródłem wina) pasuje do produktu w sezonie. Mapowanie
//     produkt → grupa jest nasze i celowo wąskie: trufle i porcini, miecznik, moeche. Bez ogólnej grupy „vegetables”:
//     „goes with vegetables” to nie „with radicchio”.
import type { MonthView } from './month';

export interface WineLite {
  id: string;
  name: string;
  /** Kod regionu z pliku i regiony z `alsoIn`. */
  regions: string[];
  pairs: string[];
  /** Grupy z `goesWith` i notka ze źródła (np. „dishes with truffle”). */
  goesWith: { group: string; note?: string }[];
  /** featured/canon: najpierw na liście grupy. */
  key: boolean;
}

/** Produkt sezonowy → grupa FOOD_GROUPS z src/wine/styles.ts. */
export const PRODUCT_GROUP: Record<string, string> = {
  'white-truffle': 'truffles-mushrooms',
  'black-truffle': 'truffles-mushrooms',
  porcini: 'truffles-mushrooms',
  swordfish: 'fish',
  moeche: 'shellfish',
};

export interface PairedWine { wine: WineLite; dishes: string[] }
export interface GroupWines { group: string; products: string[]; wines: { wine: WineLite; note?: string }[] }
export interface DrinkMonth { paired: PairedWine[]; groups: GroupWines[] }

export function drinkThisMonth(v: MonthView, wines: WineLite[]): DrinkMonth {
  const inRegion = (w: WineLite) => !v.region || w.regions.includes(v.region);
  // dania i sery z widoku (przy filtrze regionu już tylko z regionu), w kolejności widoku
  const dishes = [...new Set([...v.cook.map((c) => c.dish), ...v.cheese.map((c) => c.dish)])];
  const paired: PairedWine[] = [];
  for (const w of wines) {
    const ds = dishes.filter((d) => w.pairs.includes(d));
    if (ds.length && inRegion(w)) paired.push({ wine: w, dishes: ds });
  }
  paired.sort((a, b) => dishes.indexOf(a.dishes[0]) - dishes.indexOf(b.dishes[0]) || a.wine.name.localeCompare(b.wine.name));
  const taken = new Set(paired.map((p) => p.wine.id));

  // produkty w sezonie w widoku (przy filtrze regionu: z regionu), najpierw szczyt, jak w liście „In season”
  const byGroup = new Map<string, string[]>();
  for (const r of v.produce) {
    const g = PRODUCT_GROUP[r.p.id];
    if (g) byGroup.set(g, [...(byGroup.get(g) ?? []), r.p.id]);
  }
  const groups: GroupWines[] = [];
  for (const [group, products] of byGroup) {
    const ws = wines
      .filter((w) => !taken.has(w.id) && inRegion(w))  // każde wino raz: w parach albo w pierwszej pasującej grupie
      .flatMap((w) => w.goesWith.filter((x) => x.group === group).slice(0, 1).map((x) => ({ wine: w, note: x.note })))
      .sort((a, b) => Number(b.wine.key) - Number(a.wine.key) || a.wine.name.localeCompare(b.wine.name));
    for (const x of ws) taken.add(x.wine.id);
    if (ws.length) groups.push({ group, products, wines: ws });
  }
  return { paired, groups };
}

/** Liczba różnych win w sekcji (do warunku „co najmniej 3 wina w każdym miesiącu”). */
export const drinkCount = (d: DrinkMonth) => new Set([...d.paired.map((p) => p.wine.id), ...d.groups.flatMap((g) => g.wines.map((x) => x.wine.id))]).size;
