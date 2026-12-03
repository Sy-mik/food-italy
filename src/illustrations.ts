/** Ilustracje dań (styl A „Flat print”, zasady i prompt: docs/STYL.md) jako SVG w stylu plakatu.
 *  Źródłowy obraz trafia do art/illustrations/<id-dania>.webp, a scripts/trace-illustrations.py robi z niego
 *  src/illustrations/<id-dania>.svg. Vite sam wykrywa nowe pliki, a karta dania pokazuje je w pieczątce. */
const files = import.meta.glob<string>('./illustrations/*.svg', { eager: true, query: '?url', import: 'default' });
const byId = new Map(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.svg$/, ''), url]));

export const illustrationFor = (dishId: string) => byId.get(dishId);
