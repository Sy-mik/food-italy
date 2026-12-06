// Wina, szczepy i inne napoje: data/wines/NN-region.json, data/grapes.json i data/spirits/NN-region.json,
// wczytywane automatycznie (docs/PLAN-WINA.md krok 2, docs/PLAN-NAPOJE.md krok N2).
import type { Grape, Spirit, SpiritFile, Wine, WineFile } from './schema';
import type { DrinkKind, DrinkLook } from './styles';
import grapesFile from '../../data/grapes.json';

const files = import.meta.glob<WineFile>('../../data/wines/*.json', { eager: true, import: 'default' });
const spiritFiles = import.meta.glob<SpiritFile>('../../data/spirits/*.json', { eager: true, import: 'default' });

export interface WineEntry extends Wine {
  /** Kod ISTAT regionu głównego (z pliku). */
  region: string;
}

export const wines: WineEntry[] = Object.values(files).flatMap((f) => f.wines.map((w) => ({ ...w, region: f.region })));
export const grapes = new Map<string, Grape>((grapesFile.grapes as Grape[]).map((g) => [g.id, g]));

/** Wina regionu, także te, które mają go w `alsoIn`. */
export const winesByRegion = (code: string) => wines.filter((w) => w.region === code || w.alsoIn?.includes(code));

export interface SpiritEntry extends Spirit {
  region: string;
}
export const spirits: SpiritEntry[] = Object.values(spiritFiles).flatMap((f) => f.spirits.map((x) => ({ ...x, region: f.region })));

/** Wspólny wpis dla mapy, listy i wyszukiwarki: wino albo inny napój. */
export type DrinkEntry = (WineEntry & { type: 'wine' }) | (SpiritEntry & { type: 'spirit' });
export const drinks: DrinkEntry[] = [
  ...wines.map((w) => ({ ...w, type: 'wine' as const })),
  ...spirits.map((x) => ({ ...x, type: 'spirit' as const })),
];
export const drinkKind = (d: DrinkEntry): DrinkKind => (d.type === 'wine' ? 'wine' : d.kind);
/** Wygląd pieczątki: styl wina albo rodzaj napoju. */
export const drinkLook = (d: DrinkEntry): DrinkLook => (d.type === 'wine' ? d.style : d.kind);
/** Napój „na pierwszym planie”: inne napoje, DOCG, kanon i wyróżnione. Pozostałe DOC/IGT na mapie chowają się
 *  za plakietką „+N DOC” prowincji, a na liście regionu w zwiniętej sekcji (docs/PLAN-WINA.md, uzupełnianie DOC). */
export const isKeyDrink = (d: DrinkEntry) => d.type === 'spirit' || d.denomination === 'DOCG' || !!d.canon || !!d.featured;
export const drinksByRegion = (code: string) => drinks.filter((d) => d.region === code || d.alsoIn?.includes(code));
