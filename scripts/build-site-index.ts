// Indeks strony dla kanału (docs/PLAN-MIEJSCA.md, krok 6): public/data/site-index.json z listą dań, okolic i miejsc,
// które widać na stronie, z adresem karty. Czyta go sycylia-pipeline, żeby wiedzieć, co już jest na stronie.
// Uruchamia go npm run build (przed vite build, które kopiuje public/ do dist/), więc indeks leży pod <strona>/data/site-index.json.
// Plik jest generowany, nie trzymamy go w gicie (.gitignore). Bez daty w treści: ten sam stan danych daje ten sam plik.
// Reguła widoczności (jak na stronie bez flag demo): dania wszystkie, okolice tylko w stanie `live` (draft widać tylko
// z ?demo=areas, src/areas.ts) i miejsca tylko z takich okolic.
// Adres karty jest względny wobec strony głównej (#dish/<id>, #area/<id>, #spot/<id>), bo nie zależy od BASE_PATH.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegionFileSchema, AreasFileSchema } from '../src/schema';

const root = join(import.meta.dirname, '..');
const read = (dir: string) => readdirSync(join(root, 'data', dir)).filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(readFileSync(join(root, 'data', dir, f), 'utf8')));
const href = (kind: string, id: string) => `#${kind}/${encodeURIComponent(id)}`;

const dishes = read('regions').flatMap((raw) => {
  const r = RegionFileSchema.parse(raw);
  return r.dishes.map((d) => ({ id: d.id, name: d.name, region: r.region, href: href('dish', d.id) }));
});
const live = read('areas').flatMap((raw) => {
  const f = AreasFileSchema.parse(raw);
  return f.areas.filter((a) => a.status === 'live').map((a) => ({ ...a, region: f.region }));
});
const areas = live.map((a) => ({ id: a.id, name: a.name, region: a.region, href: href('area', a.id), spots: a.spots.map((s) => s.id) }));
const spots = live.flatMap((a) => a.spots.map((s) => ({ id: s.id, name: s.name, area: a.id, href: href('spot', s.id) })));

const out = join(root, 'public', 'data', 'site-index.json');
writeFileSync(out, JSON.stringify({ dishes, areas, spots }, null, 1) + '\n');
console.log(`site-index.json: ${dishes.length} dań, ${areas.length} okolic, ${spots.length} miejsc`);
