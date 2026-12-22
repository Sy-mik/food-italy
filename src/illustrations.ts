/** Ilustracje dań (styl A „Flat print”, wycięte z tła jak papierowe figurki; zasady i prompt: docs/STYL.md).
 *  Źródłowy obraz trafia do art/illustrations/<id-dania>.webp, a scripts/trace-illustrations.py robi z niego
 *  src/illustrations/<id-dania>.svg z białym brzegiem. Vite sam wykrywa nowe pliki. */
const files = import.meta.glob<string>('./illustrations/*.svg', { eager: true, query: '?url', import: 'default' });
const byId = new Map(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.svg$/, ''), url]));

export const illustrationFor = (dishId: string) => byId.get(dishId);
