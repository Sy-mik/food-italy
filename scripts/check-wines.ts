// Waliduje data/wines/*.json, data/grapes.json (docs/PLAN-WINA.md, krok 2) i data/spirits/*.json (docs/PLAN-NAPOJE.md, krok N2):
// schemat, unikalność id (także względem dań),
// prowincje w regionie głównym albo w `alsoIn`, istniejące szczepy i dania w `pairs`, kanon do 5 win na region,
// poziom i regiony zgodne z oficjalną listą DOP MASAF (data/wine-dop-masaf.json) i źródło urzędowe przy każdym winie.
// Użycie: npm run check:wines  (z --links sprawdza też, czy linki źródeł działają)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { GrapeAnthocyaninsSchema, GrapeFamilySchema, GrapesFileSchema, SpiritFileSchema, WineFileSchema } from '../src/wine/schema';
import { OFFICIAL_SOURCE_HOSTS } from '../src/wine/styles';
import { ROUTES } from '../src/wine/routes';
import { consortiumOf } from '../src/wine/consortia';
import { DECADES, GRAPE_TIMES, PHASES } from '../src/wine/explainers/vineyard-year/data';

const root = join(import.meta.dirname, '..');
const CANON_PER_REGION = 5;
const errors: string[] = [];
const warnings: string[] = [];
const urls: string[] = [];

const topo = JSON.parse(readFileSync(join(root, 'public/data/provinces.topo.json'), 'utf8'));
const provs = new Map<string, string>(); // sigla -> kod regionu
for (const g of topo.objects.provinces.geometries) provs.set(g.properties.prov_acr, g.properties.reg_istat_code);
const regionCodes = new Set(provs.values());

// dania: id i źródła, do sprawdzenia `pairs`, `pairsSources` i kolizji id
const dishIds = new Set<string>();
const dishSources = new Map<string, string[]>();
for (const f of readdirSync(join(root, 'data/regions')).filter((f) => f.endsWith('.json')))
  for (const d of JSON.parse(readFileSync(join(root, 'data/regions', f), 'utf8')).dishes) { dishIds.add(d.id); dishSources.set(d.id, d.sources ?? []); }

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

const iconDir = join(root, 'src/wine/icons');
const icons = new Set(existsSync(iconDir) ? readdirSync(iconDir).map((f) => f.replace(/\.svg$/, '')) : []);
// wspólne dla win i innych napojów: unikalne id, regiony z alsoIn, prowincje, pary z daniami, ikona
const allIds = new Set<string>();
interface Placed { id: string; alsoIn?: string[]; provinces?: string[]; pairs?: string[]; pairsSources?: Record<string, string>; icon?: string; sources: string[]; goesWith?: { group: string }[]; goesWithSource?: string }
function checkCommon(at: string, region: string, w: Placed) {
  if (allIds.has(w.id)) errors.push(`${at}: zduplikowane id`);
  if (dishIds.has(w.id)) errors.push(`${at}: id zajęte przez danie w data/regions`);
  allIds.add(w.id);
  // „Goes well with” (krok 11): tabela tylko ze źródłem, które jest jednym ze źródeł wpisu; grupy bez powtórzeń
  if (w.goesWith && !w.goesWithSource) errors.push(`${at}: goesWith bez goesWithSource`);
  if (w.goesWithSource && !w.sources.includes(w.goesWithSource)) errors.push(`${at}: goesWithSource nie jest na liście sources`);
  if (w.goesWithSource && !w.goesWith) errors.push(`${at}: goesWithSource bez goesWith`);
  if (w.goesWith && new Set(w.goesWith.map((g) => g.group)).size !== w.goesWith.length) errors.push(`${at}: goesWith powtarza grupę`);
  const regs = new Set([region, ...(w.alsoIn ?? [])]);
  for (const a of w.alsoIn ?? []) {
    if (a === region) errors.push(`${at}: alsoIn powtarza region główny ${a}`);
    else if (!regionCodes.has(a)) errors.push(`${at}: alsoIn — nieznany region ${a}`);
  }
  for (const p of w.provinces ?? []) {
    if (!provs.has(p)) errors.push(`${at}: nieznana prowincja "${p}"`);
    else if (!regs.has(provs.get(p)!)) errors.push(`${at}: prowincja ${p} leży w regionie ${provs.get(p)}, którego nie ma w pliku ani w alsoIn`);
  }
  for (const a of w.alsoIn ?? [])
    if (w.provinces && !w.provinces.some((p) => provs.get(p) === a)) errors.push(`${at}: alsoIn ${a}, ale żadna z prowincji nie leży w tym regionie`);
  for (const d of w.pairs ?? []) if (!dishIds.has(d)) errors.push(`${at}: pairs — danie "${d}" nie istnieje w data/regions`);
  if (w.pairs && new Set(w.pairs).size !== w.pairs.length) errors.push(`${at}: pairs — danie się powtarza`);
  // źródło pary spoza źródeł wina: tylko dla dania z `pairs`, adres ze źródeł wina, tego dania albo strona konsorcjum
  for (const [d, url] of Object.entries(w.pairsSources ?? {})) {
    if (!w.pairs?.includes(d)) errors.push(`${at}: pairsSources — danie "${d}" nie jest w pairs`);
    else if (!w.sources.includes(url) && !(dishSources.get(d) ?? []).includes(url) && !consortiumOf(url)) errors.push(`${at}: pairsSources — źródło pary z "${d}" nie jest w sources wina ani dania, ani na liście konsorcjów (src/wine/consortia.ts)`);
  }
  if (w.icon && !icons.has(w.icon)) errors.push(`${at}: brak ikony src/wine/icons/${w.icon}.svg`);
  return regs;
}

// wina
const usedGrapes = new Set<string>();
const fileRegions = new Set<string>();
const canonByRegion = new Map<string, number>(); // kanon liczony łącznie z win i innych napojów (PLAN-NAPOJE, decyzja 5)
const drinksByRegion = new Map<string, number>(); // wszystkie napoje regionu (region główny, jak kanon)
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
  // krok 11: każde wino z kanonu ma profil smaku (sześciokąt na karcie)
  for (const w of r.wines) if (w.canon && !w.taste) errors.push(`wines/${file}/${w.id}: wino z kanonu bez taste`);
  canonByRegion.set(r.region, (canonByRegion.get(r.region) ?? 0) + r.wines.filter((w) => w.canon).length);
  drinksByRegion.set(r.region, (drinksByRegion.get(r.region) ?? 0) + r.wines.length);

  for (const w of r.wines) {
    count++;
    const at = `wines/${file}/${w.id}`;
    const regs = checkCommon(at, r.region, w);
    for (const g of w.grapes) {
      if (!grapeIds.has(g.grape)) errors.push(`${at}: nieznany szczep "${g.grape}" (dopisz do data/grapes.json)`);
      usedGrapes.add(g.grape);
    }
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

// oficjalna lista IG napojów spirytusowych (eAmbrosia, docs/PLAN-NAPOJE.md, krok N3)
interface Ig { id: string; url: string; names: string[]; regions: string[] | null }
const igList = JSON.parse(readFileSync(join(root, 'data/spirit-ig-eambrosia.json'), 'utf8')) as { ig: Ig[] };
const igByName = new Map<string, Ig>();
for (const g of igList.ig) for (const n of g.names) igByName.set(key(n), g);

// inne napoje (docs/PLAN-NAPOJE.md, krok N2): IG sprawdzane z listą urzędową (krok N3), marka musi mieć producenta, rok i miejsce
const spiritDir = join(root, 'data/spirits');
const spiritRegions = new Set<string>();
let spiritCount = 0;
for (const file of existsSync(spiritDir) ? readdirSync(spiritDir).filter((f) => f.endsWith('.json')).sort() : []) {
  const parsed = SpiritFileSchema.safeParse(JSON.parse(readFileSync(join(spiritDir, file), 'utf8')));
  if (!parsed.success) {
    for (const i of parsed.error.issues) errors.push(`spirits/${file}: ${i.path.join('.')} — ${i.message}`);
    continue;
  }
  const r = parsed.data;
  if (!file.startsWith(r.region + '-')) errors.push(`spirits/${file}: nazwa pliku powinna zaczynać się od "${r.region}-"`);
  if (!regionCodes.has(r.region)) errors.push(`spirits/${file}: nieznany region ${r.region}`);
  if (spiritRegions.has(r.region)) errors.push(`spirits/${file}: region ${r.region} zdefiniowany ponownie`);
  spiritRegions.add(r.region);
  canonByRegion.set(r.region, (canonByRegion.get(r.region) ?? 0) + r.spirits.filter((x) => x.canon).length);
  drinksByRegion.set(r.region, (drinksByRegion.get(r.region) ?? 0) + r.spirits.length);
  for (const x of r.spirits) {
    spiritCount++;
    const at = `spirits/${file}/${x.id}`;
    checkCommon(at, r.region, x);
    if (x.status === 'brand') {
      if (!x.producer || !x.founded || !x.place) errors.push(`${at}: marka musi mieć producer, founded i place (ze źródła)`);
      if (x.ig) errors.push(`${at}: marka nie ma oznaczenia IG, usuń pole ig`);
    } else {
      // IG: nazwa na liście z eAmbrosii, źródło urzędowe, regiony zgodne z regionem z nazwy (gdy lista go podaje)
      const ig = igByName.get(key(x.ig ?? x.name.it));
      if (!ig) errors.push(`${at}: "${x.ig ?? x.name.it}" nie ma na liście IG napojów spirytusowych (data/spirit-ig-eambrosia.json); sprawdź nazwę albo podaj pole ig`);
      else if (ig.regions) {
        const regs = new Set([r.region, ...(x.alsoIn ?? [])]);
        for (const c of regs) if (!ig.regions.includes(c)) errors.push(`${at}: oznaczenie „${ig.names[0]}” wskazuje region ${ig.regions.join(', ')}, a nie ${c}`);
        for (const c of ig.regions) if (!regs.has(c)) errors.push(`${at}: oznaczenie „${ig.names[0]}” wskazuje też region ${c}: dopisz go do alsoIn`);
      }
      if (!x.sources.some((u) => OFFICIAL_SOURCE_HOSTS.includes(new URL(u).hostname))) errors.push(`${at}: IG bez źródła urzędowego (adres z pola url w data/spirit-ig-eambrosia.json)`);
    }
    urls.push(...x.sources);
  }
}
// Cellar book (krok 8): każdy region ma pełny kanon, czyli 5 pozycji albo wszystkie, gdy napojów jest mniej (żadnej strony 0/0)
for (const [reg, n] of drinksByRegion) {
  const want = Math.min(CANON_PER_REGION, n), got = canonByRegion.get(reg) ?? 0;
  if (got < want) errors.push(`region ${reg}: kanon ma ${got} pozycji, a powinien ${want} (5 albo wszystkie napoje regionu)`);
}
for (const [reg, n] of canonByRegion) if (n > CANON_PER_REGION) errors.push(`region ${reg}: kanon ma ${n} pozycji (wina i inne napoje razem), najwyżej ${CANON_PER_REGION}`);

// trasy (krok 9): każde wino istnieje i ma szczep trasy wśród swoich szczepów (nie jako domieszkę „max.”)
{
  const wineById = new Map<string, { grapes: { grape: string; note?: string }[] }>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const parsed = WineFileSchema.safeParse(JSON.parse(readFileSync(join(dir, file), 'utf8')));
    if (parsed.success) for (const w of parsed.data.wines) wineById.set(w.id, w);
  }
  for (const r of ROUTES) {
    if (!grapeIds.has(r.grape)) errors.push(`trasa ${r.id}: nieznany szczep ${r.grape}`);
    if (r.wines.length < 3 || new Set(r.wines).size !== r.wines.length) errors.push(`trasa ${r.id}: potrzeba co najmniej 3 różnych win`);
    for (const id of r.wines) {
      const g = wineById.get(id)?.grapes.find((x) => x.grape === r.grape);
      if (!wineById.has(id)) errors.push(`trasa ${r.id}: nieznane wino ${id}`);
      else if (!g || /^max\./.test(g.note ?? '')) errors.push(`trasa ${r.id}: wino ${id} nie jest głównie z ${r.grape}`);
    }
  }
}
// rodowody szczepów (krok 10.5): znane węzły, brak pętli i duplikatów, para nie może być jednocześnie skierowana i nieskierowana
{
  const fam = GrapeFamilySchema.safeParse(JSON.parse(readFileSync(join(root, 'data/grape-family.json'), 'utf8')));
  if (!fam.success) for (const i of fam.error.issues) errors.push(`grape-family.json: ${i.path.join('.')} — ${i.message}`);
  else {
    const f = fam.data, outside = new Set<string>(), usedOutside = new Set<string>();
    for (const o of f.outside) {
      if (grapeIds.has(o.id)) errors.push(`grape-family.json: "${o.id}" jest w grapes.json, nie może być w outside`);
      if (outside.has(o.id)) errors.push(`grape-family.json: zduplikowany węzeł outside "${o.id}"`);
      outside.add(o.id);
    }
    const node = (id: string, at: string) => { if (outside.has(id)) usedOutside.add(id); else if (!grapeIds.has(id)) errors.push(`grape-family.json: ${at}: nieznany szczep "${id}"`); };
    const ours = (id: string, at: string) => { if (!grapeIds.has(id)) errors.push(`grape-family.json: ${at}: "${id}" musi być w grapes.json`); };
    const pair = (a: string, b: string) => [a, b].sort().join(' ~ ');
    const pairs = new Set<string>(), parentsOf = new Map<string, string[]>();
    const addPair = (a: string, b: string, at: string) => {
      if (a === b) errors.push(`grape-family.json: ${at}: szczep "${a}" powiązany sam ze sobą`);
      if (pairs.has(pair(a, b))) errors.push(`grape-family.json: ${at}: para ${pair(a, b)} występuje więcej niż raz`);
      pairs.add(pair(a, b));
    };
    for (const p of f.pedigrees) {
      const at = `pedigrees ${p.child}`;
      node(p.child, at);
      if (parentsOf.has(p.child)) errors.push(`grape-family.json: dwa rodowody dla "${p.child}"`);
      if (p.parents.length === 2 && p.unknownParent) errors.push(`grape-family.json: ${at}: dwoje rodziców i unknownParent naraz`);
      if (p.parents.length === 1 && !p.unknownParent) errors.push(`grape-family.json: ${at}: jeden rodzic wymaga unknownParent`);
      parentsOf.set(p.child, p.parents);
      for (const x of p.parents) { node(x, at); addPair(p.child, x, at); }
    }
    for (const m of f.mutations) { ours(m.grape, 'mutations'); ours(m.of, 'mutations'); addPair(m.grape, m.of, `mutations ${m.grape}`); }
    for (const k of f.kin) { ours(k.a, 'kin'); ours(k.b, 'kin'); addPair(k.a, k.b, `kin ${k.a}`); }
    for (const s of f.same) { ours(s.a, 'same'); ours(s.b, 'same'); addPair(s.a, s.b, `same ${s.a}`); }
    for (const d of f.disputed) { ours(d.grape, 'disputed'); if (parentsOf.has(d.grape)) errors.push(`grape-family.json: "${d.grape}" ma rodowód i wpis disputed`); }
    for (const start of parentsOf.keys()) { // pętle: przodek nie może być własnym potomkiem
      const seen = new Set<string>(), stack = [...parentsOf.get(start)!];
      while (stack.length) {
        const x = stack.pop()!;
        if (x === start) { errors.push(`grape-family.json: pętla w rodowodzie "${start}"`); break; }
        if (!seen.has(x)) { seen.add(x); stack.push(...(parentsOf.get(x) ?? [])); }
      }
    }
    for (const o of outside) if (!usedOutside.has(o)) errors.push(`grape-family.json: węzeł outside "${o}" nie jest użyty`);
  }
}
// antocyjany w skórce (Mattivi i in. 1990): znane szczepy, tylko czerwone, raz każdy, znane grupy; udziały sumują się do ~100%
{
  const an = GrapeAnthocyaninsSchema.safeParse(JSON.parse(readFileSync(join(root, 'data/grape-anthocyanins.json'), 'utf8')));
  if (!an.success) for (const i of an.error.issues) errors.push(`grape-anthocyanins.json: ${i.path.join('.')} — ${i.message}`);
  else {
    const groupIds = new Set(an.data.groups.map((g) => g.id)), seen = new Set<string>();
    for (const g of an.data.groups) {
      const sum = g.dp + g.cy + g.pt + g.pn + g.mv + g.acetyl + g.coumaroyl;
      if (sum < 97 || sum > 103) errors.push(`grape-anthocyanins.json: grupa ${g.id}: udziały sumują się do ${sum.toFixed(2)}%`);
    }
    for (const m of an.data.members) {
      const at = `grape-anthocyanins.json: ${m.grape}`;
      if (!grapeIds.has(m.grape)) errors.push(`${at}: nieznany szczep`);
      else if (grapesParsed.success && grapesParsed.data.grapes.find((g) => g.id === m.grape)!.colour !== 'red') errors.push(`${at}: profil antocyjanów tylko dla szczepów czerwonych`);
      if (seen.has(m.grape)) errors.push(`${at}: szczep występuje dwa razy`);
      if (!groupIds.has(m.group)) errors.push(`${at}: nieznana grupa ${m.group}`);
      seen.add(m.grape);
    }
  }
}
// plansza „A year in the vineyard”: znane szczepy (raz każdy), dekady w roku i w kolejności, źródło przy każdej porze zbioru
{
  const okDec = (x: number) => Number.isInteger(x) && x >= 0 && x < DECADES;
  const seen = new Set<string>();
  for (const t of GRAPE_TIMES) {
    const at = `vineyard-year: ${t.grape}`;
    if (!grapeIds.has(t.grape)) errors.push(`${at}: nieznany szczep`);
    if (seen.has(t.grape)) errors.push(`${at}: szczep występuje dwa razy`);
    seen.add(t.grape);
    if (!okDec(t.from) || !okDec(t.to) || t.from > t.to) errors.push(`${at}: zły zakres dekad ${t.from}–${t.to}`);
    if (t.soft && (!okDec(t.soft.from) || !okDec(t.soft.to) || t.soft.from > t.soft.to)) errors.push(`${at}: zły zakres soft`);
    if (t.veraison && (!okDec(t.veraison.at) || t.veraison.at >= t.from)) errors.push(`${at}: dojrzewanie barwne musi być przed zbiorem`);
    if (!/^https:\/\/it\.wikipedia\.org\/wiki\//.test(t.src)) errors.push(`${at}: źródło musi być artykułem it.wikipedia`);
    urls.push(t.src);
  }
  for (const p of PHASES) for (const b of p.bands) if (!okDec(b.from) || !okDec(b.to) || b.from > b.to) errors.push(`vineyard-year: faza ${p.id}: zły zakres dekad`);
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
console.log(`✓ Napoje: ${count} win w ${fileRegions.size} plikach regionów, ${grapeIds.size} szczepów, ${spiritCount} innych napojów w ${spiritRegions.size} plikach — dane poprawne.`);
