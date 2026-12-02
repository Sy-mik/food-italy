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

/** Kolory kategorii (obwódka ikon, chipy filtra). */
export const CATEGORY_COLORS: Record<Category, string> = {
  antipasto: '#7a9e3d',
  primo: '#e0a526',
  secondo: '#a8452c',
  pizza: '#d9472b',
  street: '#e07b25',
  dolce: '#c7578f',
  formaggio: '#d4b106',
  salume: '#b8434f',
  pane: '#a8723a',
  prodotto: '#3f7d8c',
};

/** Ikony: src/icons/<nazwa>.svg. Danie może wskazać własną ikonę polem "icon". */
const iconFiles = import.meta.glob<string>('./icons/*.svg', { eager: true, query: '?raw', import: 'default' });
export const ICONS = new Map<string, string>();
for (const [path, raw] of Object.entries(iconFiles)) {
  const name = path.split('/').pop()!.replace('.svg', '');
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  ICONS.set(name, inner);
}
export const iconFor = (d: Dish) => (d.icon && ICONS.has(d.icon) ? d.icon : d.category);
