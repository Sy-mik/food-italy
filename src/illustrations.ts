/** Ilustracje dań (styl A „Flat print”, zasady i prompt: docs/STYL.md). Plik src/illustrations/<id-dania>.webp
 *  wystarczy dodać do folderu: Vite sam go wykryje, a karta dania pokaże go nad nazwą. */
const files = import.meta.glob<string>('./illustrations/*.webp', { eager: true, query: '?url', import: 'default' });
const byId = new Map(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.webp$/, ''), url]));

export const illustrationFor = (dishId: string) => byId.get(dishId);
