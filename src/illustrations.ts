import { DISHES_COVER } from './demo-flags';

/** Ilustracje dań (styl A „Flat print”, wycięte z tła jak papierowe figurki; zasady i prompt: docs/STYL.md).
 *  Źródłowy obraz trafia do art/illustrations/<id-dania>.webp, a scripts/trace-illustrations.py robi z niego
 *  src/illustrations/<id-dania>.svg z białym brzegiem. Vite sam wykrywa nowe pliki. */
const files = import.meta.glob<string>('./illustrations/*.svg', { eager: true, query: '?url', import: 'default' });
const byId = new Map(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.svg$/, ''), url]));

/** Rysunki w stylu okładek (docs/STYL.md, „Styl okładek”); no-inline, żeby małe SVG nie trafiały do głównego kodu strony. */
const coverFiles = import.meta.glob<string>('./illustrations/cover/*.svg', { eager: true, query: '?url&no-inline', import: 'default' });

/** Rysunek dania na mapie, listach i w kartach; pod ?dishes=cover w stylu okładek, jeśli danie go ma. */
export const illustrationFor = (dishId: string) => (DISHES_COVER ? coverFiles[`./illustrations/cover/${dishId}.svg`] : undefined) ?? byId.get(dishId);
