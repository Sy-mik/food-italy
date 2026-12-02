import type { Dish, RegionFile } from './schema';
import type { Category } from './categories';

/** Wszystkie pliki z data/regions są wczytywane automatycznie — wystarczy dodać/edytować JSON. */
const files = import.meta.glob<RegionFile>('../data/regions/*.json', { eager: true, import: 'default' });

export interface DishEntry extends Dish {
  region: string; // kod ISTAT regionu
}

export const regionsMeta = new Map<string, Omit<RegionFile, 'dishes'>>();
export const dishes: DishEntry[] = [];

for (const file of Object.values(files)) {
  const { dishes: list, ...meta } = file;
  regionsMeta.set(meta.region, meta);
  for (const d of list) dishes.push({ ...d, region: meta.region });
}

export const dishesByRegion = (code: string) => dishes.filter((d) => d.region === code);

/** Kolory kategorii (wartości z src/tokens.css, --cat-*). Tekst na pełnym tle kategorii: --cat-*-on. */
export const CATEGORY_COLORS: Record<Category, string> = {
  antipasto: '#5b7a1e',
  primo: '#d99a14',
  secondo: '#6e2a22',
  pizza: '#cf3b22',
  street: '#e0782a',
  dolce: '#b3437a',
  formaggio: '#2f7ca3',
  salume: '#9c2f55',
  pane: '#8f5d28',
  prodotto: '#2f6b58',
};
/** Kolor kategorii i tekstu na nim jako zmienne CSS (--c, --on) do atrybutu style. */
export const catVars = (c: Category) => `--c:var(--cat-${c});--on:var(--cat-${c}-on)`;

/** Ikony: src/icons/<nazwa>.svg. Danie może wskazać własną ikonę polem "icon". */
const iconFiles = import.meta.glob<string>('./icons/*.svg', { eager: true, query: '?raw', import: 'default' });
export const ICONS = new Map<string, string>();
for (const [path, raw] of Object.entries(iconFiles)) {
  const name = path.split('/').pop()!.replace('.svg', '');
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  ICONS.set(name, inner);
}
export const iconFor = (d: Dish) => (d.icon && ICONS.has(d.icon) ? d.icon : d.category);
