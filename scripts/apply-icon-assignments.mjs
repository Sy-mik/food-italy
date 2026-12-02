// Wpisuje pole "icon" do dań według scripts/icon-assignments.json (id dania → nazwa ikony).
// Pomija dania, które już mają własną, istniejącą ikonę. Uruchom: node scripts/apply-icon-assignments.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const map = JSON.parse(readFileSync(join(root, 'scripts/icon-assignments.json'), 'utf8'));
const hasIcon = (name) => existsSync(join(root, 'src/icons', `${name}.svg`));
let changed = 0;

for (const file of readdirSync(join(root, 'data/regions')).filter((f) => f.endsWith('.json'))) {
  const path = join(root, 'data/regions', file);
  const region = JSON.parse(readFileSync(path, 'utf8'));
  let touched = false;
  region.dishes = region.dishes.map((d) => {
    const icon = map[d.id];
    if (!icon || (d.icon && hasIcon(d.icon)) || !hasIcon(icon)) return d;
    touched = true;
    changed++;
    // "icon" ląduje przed "tags"/"description", jak w przykładzie z README.
    const out = {};
    for (const [k, v] of Object.entries(d)) {
      if ((k === 'tags' || k === 'description') && !('icon' in out)) out.icon = icon;
      if (k !== 'icon') out[k] = v;
    }
    if (!('icon' in out)) out.icon = icon;
    return out;
  });
  if (touched) writeFileSync(path, JSON.stringify(region, null, 2) + '\n');
}
console.log(`Przypisano ikony do ${changed} dań.`);
