// Przenosi zatwierdzone szkice profilu smaku z data/taste-drafts/*.json do data/regions/*.json.
// Pole `taste` trafia przed `description`; istniejące wartości są nadpisywane. Uruchom: npm run taste:apply [plik…]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const draftDir = path.join(root, 'data/taste-drafts');
const picked = process.argv.slice(2);
const drafts = (picked.length ? picked : fs.readdirSync(draftDir).filter((f) => f.endsWith('.json')).map((f) => path.join(draftDir, f)))
  .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));

const values = new Map();
for (const d of drafts)
  for (const [id, x] of Object.entries(d.dishes)) {
    if (x.v.length !== d.order.length || x.v.some((n) => !Number.isInteger(n) || n < 0 || n > 5)) throw new Error(`${id}: values must be ${d.order.length} integers 0-5`);
    values.set(id, Object.fromEntries(d.order.map((k, i) => [k, x.v[i]])));
  }

let n = 0;
for (const f of fs.readdirSync(path.join(root, 'data/regions')).filter((f) => f.endsWith('.json'))) {
  const p = path.join(root, 'data/regions', f);
  const file = JSON.parse(fs.readFileSync(p, 'utf8'));
  let changed = false;
  file.dishes = file.dishes.map((dish) => {
    const t = values.get(dish.id);
    if (!t) return dish;
    values.delete(dish.id);
    changed = true; n++;
    const out = {};
    for (const [k, v] of Object.entries(dish)) {
      if (k === 'taste') continue;
      if (k === 'description') out.taste = t;
      out[k] = v;
    }
    if (!out.taste) out.taste = t;
    return out;
  });
  if (changed) fs.writeFileSync(p, JSON.stringify(file, null, 2) + '\n');
}
if (values.size) console.warn(`Unknown dish ids in drafts: ${[...values.keys()].join(', ')}`);
console.log(`taste: ${n} dishes updated`);
