// Przenosi zatwierdzone szkice profilu smaku z data/taste-drafts/*.json do data/regions/*.json.
// Pole `taste` trafia przed `description`; istniejące wartości są nadpisywane. Uruchom: npm run taste:apply [plik…]
// Szkic produktów sezonowych (plik z kluczem `produce`) trafia do data/seasons/produce.json, ale TYLKO wtedy, gdy
// podasz go wprost (npm run taste:apply data/taste-drafts/produce.json): bez argumentów jest pomijany, żeby
// niezatwierdzone profile produktów nie weszły razem z daniami.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const draftDir = path.join(root, 'data/taste-drafts');
const picked = process.argv.slice(2);
const all = (picked.length ? picked : fs.readdirSync(draftDir).filter((f) => f.endsWith('.json')).map((f) => path.join(draftDir, f)))
  .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const drafts = all.filter((d) => d.dishes);
const produceDrafts = picked.length ? all.filter((d) => d.produce) : [];
const check = (id, v, order) => {
  if (v.length !== order.length || v.some((n) => !Number.isInteger(n) || n < 0 || n > 5)) throw new Error(`${id}: values must be ${order.length} integers 0-5`);
};

const values = new Map();
for (const d of drafts)
  for (const [id, x] of Object.entries(d.dishes)) {
    check(id, x.v, d.order);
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

// produkty sezonowe: taste (z `v`) i aroma; `skip` pomija pozycję
if (produceDrafts.length) {
  const p = path.join(root, 'data/seasons/produce.json');
  const list = JSON.parse(fs.readFileSync(p, 'utf8'));
  let m = 0;
  for (const d of produceDrafts)
    for (const [id, x] of Object.entries(d.produce)) {
      const item = list.find((o) => o.id === id);
      if (!item) { console.warn(`Unknown produce id in draft: ${id}`); continue; }
      if (x.skip) continue;
      if (x.v) { check(id, x.v, d.order); item.taste = Object.fromEntries(d.order.map((k, i) => [k, x.v[i]])); } else delete item.taste;
      if (x.aroma) item.aroma = x.aroma; else delete item.aroma;
      m++;
    }
  // ten sam układ co w pliku: jeden produkt w linii
  fs.writeFileSync(p, '[\n' + list.map((o) => '  ' + JSON.stringify(o)).join(',\n') + '\n]\n');
  console.log(`taste: ${m} seasonal products updated`);
}
