// Waliduje data/wines/*.json i data/grapes.json (docs/PLAN-WINA.md, krok 2): schemat, unikalność id (także względem dań),
// prowincje w regionie głównym albo w `alsoIn`, istniejące szczepy i dania w `pairs`, kanon do 5 win na region,
// poziom i regiony zgodne z oficjalną listą DOP MASAF (data/wine-dop-masaf.json) i źródło urzędowe przy każdym winie.
// Użycie: npm run check:wines  (z --links sprawdza też, czy linki źródeł działają)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { GrapesFileSchema, WineFileSchema } from '../src/wine/schema';
import { OFFICIAL_SOURCE_HOSTS } from '../src/wine/styles';

const root = join(import.meta.dirname, '..');
const CANON_PER_REGION = 5;
const errors: string[] = [];
const warnings: string[] = [];
const urls: string[] = [];

const topo = JSON.parse(readFileSync(join(root, 'public/data/provinces.topo.json'), 'utf8'));
const provs = new Map<string, string>(); // sigla -> kod regionu
for (const g of topo.objects.provinces.geometries) provs.set(g.properties.prov_acr, g.properties.reg_istat_code);
const regionCodes = new Set(provs.values());

// dania: tylko id, do sprawdzenia `pairs` i kolizji id
const dishIds = new Set<string>();
for (const f of readdirSync(join(root, 'data/regions')).filter((f) => f.endsWith('.json')))
  for (const d of JSON.parse(readFileSync(join(root, 'data/regions', f), 'utf8')).dishes) dishIds.add(d.id);

// szczepy
const grapeIds = new Set<string>();
const grapesParsed = GrapesFileSchema.safeParse(JSON.parse(readFileSync(join(root, 'data/grapes.json'), 'utf8')));
if (!grapesParsed.success) for (const i of grapesParsed.error.issues) errors.push(`grapes.json: ${i.path.join('.')} — ${i.message}`);
else for (const g of grapesParsed.data.grapes) {
  if (grapeIds.has(g.id)) errors.push(`grapes.json: zduplikowane id "${g.id}"`);
  grapeIds.add(g.id);
  urls.push(...g.sources);
}

// oficjalna lista wina DOP (MASAF), przepisana z PDF do data/wine-dop-masaf.json
interface Dop { n: number; names: string[]; level: 'DOCG' | 'DOC'; dossier: string; regions: string[] }
const masaf = JSON.parse(readFileSync(join(root, 'data/wine-dop-masaf.json'), 'utf8')) as { source: string; dop: Dop[] };
const key = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, "'").trim();
const dopByName = new Map<string, Dop>();
for (const d of masaf.dop) for (const n of d.names) dopByName.set(key(n), d);

// wina
const iconDir = join(root, 'src/wine/icons');
const icons = new Set(existsSync(iconDir) ? readdirSync(iconDir).map((f) => f.replace(/\.svg$/, '')) : []);
const wineIds = new Set<string>();
const usedGrapes = new Set<string>();
const fileRegions = new Set<string>();
const noOfficial: string[] = [];
let count = 0;
const dir = join(root, 'data/wines');
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const parsed = WineFileSchema.safeParse(JSON.parse(readFileSync(join(dir, file), 'utf8')));
  if (!parsed.success) {
    for (const i of parsed.error.issues) errors.push(`wines/${file}: ${i.path.join('.')} — ${i.message}`);
    continue;
  }
  const r = parsed.data;
  if (!file.startsWith(r.region + '-')) errors.push(`wines/${file}: nazwa pliku powinna zaczynać się od "${r.region}-"`);
  if (!regionCodes.has(r.region)) errors.push(`wines/${file}: nieznany region ${r.region}`);
  if (fileRegions.has(r.region)) errors.push(`wines/${file}: region ${r.region} zdefiniowany ponownie`);
  fileRegions.add(r.region);
  const canon = r.wines.filter((w) => w.canon).length;
  if (canon > CANON_PER_REGION) errors.push(`wines/${file}: kanon ma ${canon} win, najwyżej ${CANON_PER_REGION}`);

  for (const w of r.wines) {
    count++;
    const at = `wines/${file}/${w.id}`;
    if (wineIds.has(w.id)) errors.push(`${at}: zduplikowane id`);
    if (dishIds.has(w.id)) errors.push(`${at}: id zajęte przez danie w data/regions`);
    wineIds.add(w.id);
    const regs = new Set([r.region, ...(w.alsoIn ?? [])]);
    for (const a of w.alsoIn ?? []) {
      if (a === r.region) errors.push(`${at}: alsoIn powtarza region główny ${a}`);
      else if (!regionCodes.has(a)) errors.push(`${at}: alsoIn — nieznany region ${a}`);
    }
    for (const p of w.provinces ?? []) {
      if (!provs.has(p)) errors.push(`${at}: nieznana prowincja "${p}"`);
      else if (!regs.has(provs.get(p)!)) errors.push(`${at}: prowincja ${p} leży w regionie ${provs.get(p)}, którego nie ma w pliku ani w alsoIn`);
    }
    for (const a of w.alsoIn ?? [])
      if (w.provinces && !w.provinces.some((p) => provs.get(p) === a)) errors.push(`${at}: alsoIn ${a}, ale żadna z prowincji nie leży w tym regionie`);
    for (const g of w.grapes) {
      if (!grapeIds.has(g.grape)) errors.push(`${at}: nieznany szczep "${g.grape}" (dopisz do data/grapes.json)`);
      usedGrapes.add(g.grape);
    }
    for (const d of w.pairs ?? []) if (!dishIds.has(d)) errors.push(`${at}: pairs — danie "${d}" nie istnieje w data/regions`);
    if (w.pairs && new Set(w.pairs).size !== w.pairs.length) errors.push(`${at}: pairs — danie się powtarza`);
    if (w.icon && !icons.has(w.icon)) errors.push(`${at}: brak ikony src/wine/icons/${w.icon}.svg`);
    if (!w.sources.some((u) => OFFICIAL_SOURCE_HOSTS.includes(new URL(u).hostname))) noOfficial.push(w.id);
    // zgodność z listą MASAF: poziom, region główny i regiony z alsoIn (IGT nie ma na liście DOP)
    if (w.denomination !== 'IGT') {
      const dop = dopByName.get(key(w.dop ?? w.name.it));
      if (!dop) errors.push(`${at}: "${w.dop ?? w.name.it}" nie ma na liście DOP MASAF (sprawdź nazwę albo podaj pole dop)`);
      else {
        if (dop.level !== w.denomination) errors.push(`${at}: lista MASAF podaje ${dop.level}, a w pliku jest ${w.denomination}`);
        for (const c of regs) if (!dop.regions.includes(c)) errors.push(`${at}: lista MASAF nie podaje regionu ${c} (podaje ${dop.regions.join(', ')})`);
        for (const c of dop.regions) if (!regs.has(c)) errors.push(`${at}: lista MASAF podaje też region ${c}: dopisz go do alsoIn`);
      }
    } else warnings.push(`${at}: IGT — brak listy IGP w repo, poziom niesprawdzony`);
    urls.push(...w.sources);
  }
}
for (const g of grapeIds) if (!usedGrapes.has(g)) warnings.push(`szczep "${g}" nie jest używany przez żadne wino`);
// Każde wino potrzebuje źródła urzędowego dla oznaczenia: lista MASAF (masaf.source) albo eAmbrosia.
if (noOfficial.length) errors.push(`wina bez źródła urzędowego (lista MASAF: ${masaf.source}): ${noOfficial.join(', ')}`);

if (process.argv.includes('--links')) {
  for (const u of urls) {
    const res = await fetch(u, { method: 'HEAD', redirect: 'follow' }).catch(() => null);
    if (!res || !res.ok) errors.push(`Niedziałający link (${res?.status ?? 'błąd'}): ${u}`);
  }
}

for (const w of warnings) console.warn('Uwaga: ' + w);
if (errors.length) {
  console.error(errors.map((e) => '✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ Wina: ${count} w ${fileRegions.size} plikach regionów, ${grapeIds.size} szczepów — dane poprawne.`);
