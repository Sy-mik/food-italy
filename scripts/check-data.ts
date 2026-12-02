// Waliduje pliki data/regions/*.json: schemat, unikalność id,
// zgodność kodów regionów i sigli prowincji z granicami w public/data.
// Użycie: npm run check  (z --links sprawdza też, czy linki źródeł działają)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { RegionFileSchema } from '../src/schema';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'data', 'regions');
const icons = new Set(readdirSync(join(root, 'src', 'icons')).map((f) => f.replace(/\.svg$/, '')));
const topo = JSON.parse(readFileSync(join(root, 'public/data/provinces.topo.json'), 'utf8'));
const provs = new Map<string, string>(); // sigla -> kod regionu
for (const g of topo.objects.provinces.geometries) provs.set(g.properties.prov_acr, g.properties.reg_istat_code);

const errors: string[] = [];
const ids = new Set<string>();
const regions = new Set<string>();
const urls: string[] = [];
let count = 0;
let canonCount = 0;
let tasteCount = 0;
const CANON_PER_REGION = 10;

for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const parsed = RegionFileSchema.safeParse(JSON.parse(readFileSync(join(dir, file), 'utf8')));
  if (!parsed.success) {
    for (const i of parsed.error.issues) errors.push(`${file}: ${i.path.join('.')} — ${i.message}`);
    continue;
  }
  const r = parsed.data;
  if (!file.startsWith(r.region + '-')) errors.push(`${file}: nazwa pliku powinna zaczynać się od "${r.region}-"`);
  if (regions.has(r.region)) errors.push(`${file}: region ${r.region} zdefiniowany ponownie`);
  regions.add(r.region);
  const canon = r.dishes.filter((d) => d.canon);
  if (canon.length !== CANON_PER_REGION)
    errors.push(`${file}: kanon ma ${canon.length} dań, a powinien mieć ${CANON_PER_REGION}`);
  for (const d of canon) if (!d.description.en) errors.push(`${file}/${d.id}: danie z kanonu nie ma opisu po angielsku (description.en)`);
  canonCount += canon.length;
  for (const d of r.dishes) {
    count++;
    if (d.taste) tasteCount++;
    if (ids.has(d.id)) errors.push(`${file}: zduplikowane id "${d.id}"`);
    ids.add(d.id);
    for (const p of d.provinces ?? []) {
      if (!provs.has(p)) errors.push(`${file}/${d.id}: nieznana prowincja "${p}"`);
      else if (provs.get(p) !== r.region) errors.push(`${file}/${d.id}: prowincja ${p} nie leży w regionie ${r.region}`);
    }
    if (d.icon && !icons.has(d.icon)) errors.push(`${file}/${d.id}: brak ikony src/icons/${d.icon}.svg`);
    if (!icons.has(d.category)) errors.push(`${file}/${d.id}: brak ikony kategorii src/icons/${d.category}.svg`);
    urls.push(...d.sources);
  }
}
const known = new Set([...provs.values()]);
for (const code of known) if (!regions.has(code)) console.warn(`Uwaga: brak pliku dla regionu ${code}`);

if (process.argv.includes('--links')) {
  for (const u of urls) {
    const res = await fetch(u, { method: 'HEAD', redirect: 'follow' }).catch(() => null);
    if (!res || !res.ok) errors.push(`Niedziałający link (${res?.status ?? 'błąd'}): ${u}`);
  }
}

// Profil smaku: na razie ostrzeżenie. Gdy cały kanon będzie miał `taste`, zamienić na błąd.
if (tasteCount < canonCount) console.warn(`Uwaga: profil smaku (taste) ma ${tasteCount} z ${canonCount} dań kanonu`);

if (errors.length) {
  console.error(errors.map((e) => '✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ ${regions.size} regionów, ${count} dań (kanon: ${canonCount}, profil smaku: ${tasteCount}) — dane poprawne.`);
if (!existsSync(join(root, 'public/data/regions.topo.json'))) console.warn('Brak granic — uruchom npm run geo');
