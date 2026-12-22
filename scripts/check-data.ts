// Waliduje pliki data/regions/*.json: schemat, unikalność id,
// zgodność kodów regionów i sigli prowincji z granicami w public/data.
// Użycie: npm run check  (z --links sprawdza też, czy linki źródeł działają)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { RegionFileSchema, PlacesFileSchema, AreasFileSchema, CuisineFileSchema } from '../src/schema';
import { BOARDS } from '../src/explainers/areas/boards';
import { FAMILIES } from '../src/explainers/families/data';
import { FAMILY_OF } from '../src/explainers/families/members';
import { SHAPES } from '../src/explainers/pasta-atlas/shapes';
import { SHAPE_OF } from '../src/explainers/pasta-atlas/members';
import { PRODUCE, SAGRE, FEASTS } from '../src/explainers/seasons/data';
import { GLYPH } from '../src/explainers/seasons/glyphs';
import { ProduceFileSchema, NutritionFileSchema, CheeseFileSchema } from '../src/seasons/schema';
import { badges, healthClaims, HEALTH_CLAIM, FAT_KEYS } from '../src/seasons/claims';
import { energySplit, fatSplit, shownBadges } from '../src/seasons/nutrition-html';
import { SEASON_OF } from '../src/explainers/seasons/members';
import { seasonNow, type SeasonNow } from '../src/explainers/seasons/now';
import { monthView } from '../src/seasons/month';
import { drinkThisMonth, drinkCount, PRODUCT_GROUP, type WineLite } from '../src/seasons/drink-month';
import { AGING_OF } from '../src/explainers/aging/members';
import { PRODUCTS as AGING } from '../src/explainers/aging/data';
import { BORDER_OF } from '../src/explainers/borders/members';
import { LENSES } from '../src/explainers/borders/data';
import { CAPITAL_IDS, CAPITAL_OF, CAPITAL_OF_REGION } from '../src/explainers/capitals/members';
import { CITIES } from '../src/explainers/capitals/cities';
import { dishPlaces } from '../src/dish-places';
import { THREADS } from '../src/threads-data';
import { PROVINCE_NAMES } from '../src/province-names';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'data', 'regions');
const icons = new Set(readdirSync(join(root, 'src', 'icons')).map((f) => f.replace(/\.svg$/, '')));
const topo = JSON.parse(readFileSync(join(root, 'public/data/provinces.topo.json'), 'utf8'));
const provs = new Map<string, string>(); // sigla -> kod regionu
for (const g of topo.objects.provinces.geometries) provs.set(g.properties.prov_acr, g.properties.reg_istat_code);

const errors: string[] = [];
// stała nazw prowincji w kodzie (src/province-names.ts) musi się zgadzać z granicami
for (const g of topo.objects.provinces.geometries)
  if (PROVINCE_NAMES[g.properties.prov_acr] !== g.properties.prov_name) errors.push(`src/province-names.ts: ${g.properties.prov_acr} powinno być "${g.properties.prov_name}"`);
if (Object.keys(PROVINCE_NAMES).length !== provs.size) errors.push(`src/province-names.ts: ${Object.keys(PROVINCE_NAMES).length} prowincji, w TopoJSON ${provs.size}`);
const ids = new Set<string>();
const names = new Map<string, string>();
const dishRegion = new Map<string, string>(); // id dania -> kod regionu
const dishCategory = new Map<string, string>(); // id dania -> kategoria
const dishTaste = new Map<string, Record<string, number>>(); // id dania -> profil smaku
const regionNames = new Map<string, string>(); // włoska nazwa regionu -> kod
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
  regionNames.set(r.name.it, r.region);
  const canon = r.dishes.filter((d) => d.canon);
  if (canon.length !== CANON_PER_REGION)
    errors.push(`${file}: kanon ma ${canon.length} dań, a powinien mieć ${CANON_PER_REGION}`);
  for (const d of canon) if (!d.description.en) errors.push(`${file}/${d.id}: danie z kanonu nie ma opisu po angielsku (description.en)`);
  for (const d of canon) if (!d.taste) errors.push(`${file}/${d.id}: danie z kanonu nie ma profilu smaku (taste); szkic w data/taste-drafts, potem npm run taste:apply`);
  canonCount += canon.length;
  for (const d of r.dishes) {
    count++;
    if (d.taste) tasteCount++;
    if (ids.has(d.id)) errors.push(`${file}: zduplikowane id "${d.id}"`);
    ids.add(d.id);
    names.set(d.id, d.name.it);
    dishRegion.set(d.id, r.region);
    dishCategory.set(d.id, d.category);
    if (d.taste) dishTaste.set(d.id, d.taste as Record<string, number>);
    for (const p of d.provinces ?? []) {
      if (!provs.has(p)) errors.push(`${file}/${d.id}: nieznana prowincja "${p}"`);
      else if (provs.get(p) !== r.region) errors.push(`${file}/${d.id}: prowincja ${p} nie leży w regionie ${r.region}`);
    }
    if (d.icon && !icons.has(d.icon)) errors.push(`${file}/${d.id}: brak ikony src/icons/${d.icon}.svg`);
    if (!icons.has(d.category)) errors.push(`${file}/${d.id}: brak ikony kategorii src/icons/${d.category}.svg`);
    urls.push(...d.sources);
  }
}
// Rodziny dań: węzły „dish” muszą istnieć w bazie i zgadzać się z lekkim indeksem members.ts.
for (const [key, fam] of Object.entries(FAMILIES)) {
  const nodeIds = new Set(fam.nodes.map((n) => n.id));
  for (const e of fam.edges) for (const id of [e.from, e.to]) if (!nodeIds.has(id)) errors.push(`rodzina ${key}: krawędź do nieznanego węzła "${id}"`);
  for (const n of fam.nodes) {
    if (n.kind === 'dish' && !ids.has(n.id)) errors.push(`rodzina ${key}: danie "${n.id}" nie istnieje w bazie`);
    if (n.kind !== 'dish' && ids.has(n.id)) errors.push(`rodzina ${key}: "${n.id}" jest w bazie, oznacz węzeł jako dish`);
    if (n.kind === 'dish' && FAMILY_OF[n.id] !== key) errors.push(`rodzina ${key}: dopisz "${n.id}": '${key}' w src/explainers/families/members.ts`);
  }
}
for (const [id, key] of Object.entries(FAMILY_OF))
  if (!FAMILIES[key].nodes.some((n) => n.kind === 'dish' && n.id === id)) errors.push(`members.ts: "${id}" nie ma węzła w rodzinie ${key}`);
// Atlas kształtów makaronu: dania z list `canon` muszą być w bazie, a indeks members.ts zgadzać się z tymi listami.
for (const s of SHAPES) for (const id of s.canon) if (!ids.has(id)) errors.push(`pasta-atlas ${s.id}: danie "${id}" nie istnieje w bazie`);
for (const [id, shape] of Object.entries(SHAPE_OF)) {
  if (!ids.has(id)) errors.push(`pasta-atlas members.ts: danie "${id}" nie istnieje w bazie`);
  if (!SHAPES.find((s) => s.id === shape)?.canon.includes(id)) errors.push(`pasta-atlas members.ts: dopisz "${id}" do canon kształtu ${shape} w shapes.ts`);
}

// kalendarz sezonów: dania istnieją, pozycje z members.ts istnieją, sagra „confirmed” ma daty i źródło
const seasonKeys = new Set([...PRODUCE.map((p) => 'produce:' + p.id), ...SAGRE.map((s) => 'sagra:' + s.id), ...FEASTS.map((f) => 'feast:' + f.id),
  ...(JSON.parse(readFileSync(join(root, 'data/seasons/cheese.json'), 'utf8')) as { dish: string }[]).map((c) => 'cheese:' + c.dish)]);
for (const p of PRODUCE) for (const id of p.dishes) if (!ids.has(id)) errors.push(`seasons ${p.id}: danie "${id}" nie istnieje w bazie`);
{
  // produkty: schemat (src/seasons/schema.ts), regiony z data/regions, piktogram z glyphs.ts, szczyt w sezonie
  const parsed = ProduceFileSchema.safeParse(JSON.parse(readFileSync(join(root, 'data/seasons/produce.json'), 'utf8')));
  if (!parsed.success) for (const i of parsed.error.issues) errors.push(`seasons/produce.json: ${i.path.join('.')} — ${i.message}`);
  const seen = new Set<string>();
  for (const p of PRODUCE) {
    if (seen.has(p.id)) errors.push(`seasons ${p.id}: id się powtarza`);
    seen.add(p.id);
    if (!GLYPH[p.glyph]) errors.push(`seasons ${p.id}: brak piktogramu "${p.glyph}" w glyphs.ts`);
    for (const r of p.regions ?? []) if (!regions.has(r)) errors.push(`seasons ${p.id}: region ${r} nie istnieje w data/regions`);
    for (const m of p.peak) if (!p.months.includes(m)) errors.push(`seasons ${p.id}: szczyt ${m} poza miesiącami sezonu`);
    if (p.variant && !p.taste) errors.push(`seasons ${p.id}: wariant sezonowy bez profilu odniesienia (taste)`);
    if (p.variant) urls.push(...p.variant.sources);
    urls.push(...(p.sources ?? []));
  }
}
// szkic profili produktów (krok S3): każdy produkt jest w szkicu, wartości 0–5, `sameAs` zgodne z rekordem dania
{
  const f = join(root, 'data/taste-drafts/produce.json');
  if (existsSync(f)) {
    const d = JSON.parse(readFileSync(f, 'utf8')) as { order: string[]; produce: Record<string, { v?: number[]; aroma?: string; skip?: boolean; sameAs?: string; why: string }> };
    for (const p of PRODUCE) if (!d.produce[p.id]) errors.push(`taste-drafts/produce.json: brak produktu "${p.id}"`);
    for (const [id, x] of Object.entries(d.produce)) {
      if (!PRODUCE.some((p) => p.id === id)) errors.push(`taste-drafts/produce.json: nieznany produkt "${id}"`);
      if (!x.skip && !x.v && !x.aroma) errors.push(`taste-drafts/produce.json ${id}: ani profilu (v), ani aromatu`);
      if (x.v && (x.v.length !== d.order.length || x.v.some((n) => !Number.isInteger(n) || n < 0 || n > 5))) errors.push(`taste-drafts/produce.json ${id}: v to ${d.order.length} liczb 0–5`);
      if (x.sameAs) {
        const t = dishTaste.get(x.sameAs);
        if (!t) errors.push(`taste-drafts/produce.json ${id}: sameAs "${x.sameAs}" nie ma profilu w bazie`);
        else if (x.v && d.order.some((k, i) => t[k] !== x.v![i])) errors.push(`taste-drafts/produce.json ${id}: wartości różnią się od profilu dania ${x.sameAs}`);
      }
    }
  }
}
for (const f of FEASTS) for (const id of f.dishes) if (!ids.has(id)) errors.push(`seasons ${f.id}: danie "${id}" nie istnieje w bazie`);
for (const s of SAGRE) {
  if (s.dish && !ids.has(s.dish)) errors.push(`seasons ${s.id}: danie "${s.dish}" nie istnieje w bazie`);
  if (s.product && !PRODUCE.some((p) => p.id === s.product)) errors.push(`seasons ${s.id}: brak produktu "${s.product}"`);
  if (s.confirmed && !(s.dates && s.end)) errors.push(`seasons ${s.id}: confirmed wymaga dates i end`);
  if (!s.src.length) errors.push(`seasons ${s.id}: sagra bez źródła`);
}
// sagry do odświeżenia: ostatnia edycja skończyła się ponad 30 dni temu, a jej miesiąc wraca w ciągu 2 miesięcy
{
  const now = new Date(), pad = (n: number) => String(n).padStart(2, '0');
  const ago = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
  const agoIso = `${ago.getFullYear()}-${pad(ago.getMonth() + 1)}-${pad(ago.getDate())}`;
  const soon = [0, 1, 2].map((k) => ((now.getMonth() + k) % 12) + 1);
  const due = SAGRE.filter((s) => s.end && s.end < agoIso && s.months.some((m) => soon.includes(m)));
  if (due.length) console.warn(`Uwaga: sagry z datą minionej edycji, a sezon wraca w ciągu 2 miesięcy — sprawdź daty następnej: ${due.map((s) => `${s.id} (${s.end})`).join(', ')}`);
}
// „This month in Italy” (seasons/now.ts): reguły dla kilku dat i granica ostatniego dnia sagry
{
  const at = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return seasonNow(new Date(y, m - 1, d), { knownDish: (id) => ids.has(id) }); };
  const status = (n: SeasonNow, id: string) => n.sagre.find((p) => p.s.id === id)?.status;
  for (const iso of ['2026-12-05', '2026-12-06', '2026-12-07', '2027-04-10', '2026-07-15', '2026-09-10']) {
    const n = at(iso);
    if (!n.produce.length) errors.push(`seasonNow ${iso}: brak produktów w sezonie`);
    for (const p of n.produce) if (!p.months.includes(n.month)) errors.push(`seasonNow ${iso}: ${p.id} poza sezonem`);
    for (const { s, status: st } of n.sagre) {
      if (st === 'on' && !(s.start! <= iso && iso <= s.end!)) errors.push(`seasonNow ${iso}: ${s.id} „on now” poza datami`);
      if (st === 'dated' && !(s.confirmed && s.end! >= iso)) errors.push(`seasonNow ${iso}: ${s.id} z datą minionej albo niepotwierdzonej edycji`);
    }
  }
  if (status(at('2026-12-05'), 'alba') !== 'on' || status(at('2026-12-06'), 'alba') !== 'on') errors.push('seasonNow: Alba powinna trwać do 6 grudnia włącznie');
  if (status(at('2026-12-07'), 'alba') === 'on') errors.push('seasonNow: Alba po 6 grudnia nie może być „on now”');
  if (!at('2026-12-05').feasts.some((f) => f.id === 'santa-lucia')) errors.push('seasonNow: brak Santa Lucia w grudniu');
  if (at('2027-04-10').sagre.some((p) => p.status !== 'usual')) errors.push('seasonNow 2027-04-10: po edycjach 2026 tylko zwyczajowe terminy');
}
// widok miesiąca strony Seasons (src/seasons/month.ts): właściwy miesiąc, filtr regionu, dania z regionu
{
  for (const sg of SAGRE) if (!regionNames.has(sg.region)) errors.push(`seasons ${sg.id}: region "${sg.region}" nie pasuje do nazwy z data/regions`);
  const opts = { dishRegion: (id: string) => dishRegion.get(id), regionOfName: (n: string) => regionNames.get(n) };
  const dec = monthView(12, undefined, new Date(2026, 11, 6), opts);
  if (!dec.produce.some((r) => r.p.id === 'blood-orange')) errors.push('monthView 12: brak pomarańczy z Sycylii');
  if (dec.produce.some((r) => !r.p.months.includes(12))) errors.push('monthView 12: produkt poza sezonem');
  const aug = monthView(8, undefined, new Date(2026, 11, 6), opts);
  if (aug.sagre.some((x) => x.status === 'on')) errors.push('monthView 8 (z grudnia): sagra „on now” w innym miesiącu');
  if (aug.produce.some((r) => !r.p.months.includes(8)) || !aug.produce.length) errors.push('monthView 8: zły wybór produktów');
  const sic = monthView(12, '19', new Date(2026, 11, 6), opts);
  if (sic.produce.some((r) => !r.p.regions.includes('19'))) errors.push('monthView 12/19: produkt spoza Sycylii');
  if (sic.produce.length + sic.elsewhere.length !== dec.produce.length) errors.push('monthView 12/19: region + reszta ≠ całe Włochy');
  if (sic.cook.some((c) => dishRegion.get(c.dish) !== '19')) errors.push('monthView 12/19: danie spoza Sycylii');
  if (dec.cook.some((c) => c.via.some((p) => !p.months.includes(12)))) errors.push('monthView 12: danie z produktu poza sezonem');
}
{
  // sery (data/seasons/cheese.json): schemat, ser istnieje i jest formaggio, unikalne id, widok miesiąca je pokazuje
  const parsed = CheeseFileSchema.safeParse(JSON.parse(readFileSync(join(root, 'data/seasons/cheese.json'), 'utf8')));
  if (!parsed.success) for (const i of parsed.error.issues) errors.push(`seasons/cheese.json: ${i.path.join('.')} — ${i.message}`);
  else {
    const seen = new Set<string>();
    for (const c of parsed.data) {
      if (seen.has(c.id)) errors.push(`seasons/cheese.json: id "${c.id}" się powtarza`);
      seen.add(c.id);
      if (!ids.has(c.dish)) errors.push(`seasons/cheese.json ${c.id}: ser "${c.dish}" nie istnieje w bazie`);
      else if (dishCategory.get(c.dish) !== 'formaggio') errors.push(`seasons/cheese.json ${c.id}: "${c.dish}" nie jest serem (formaggio)`);
      if (new Set(c.months).size !== c.months.length) errors.push(`seasons/cheese.json ${c.id}: miesiące się powtarzają`);
      urls.push(...c.sources);
    }
    const opts = { dishRegion: (id: string) => dishRegion.get(id), regionOfName: (n: string) => regionNames.get(n) };
    const nov = monthView(11, undefined, new Date(2026, 11, 6), opts);
    if (!nov.cheese.some((c) => c.id === 'fossa-opened')) errors.push('monthView 11: brak otwarcia dołów formaggio di fossa');
    if (nov.cheese.some((c) => !c.months.includes(11))) errors.push('monthView 11: ser spoza miesiąca');
    if (monthView(7, '02', new Date(2026, 11, 6), opts).cheese.some((c) => dishRegion.get(c.dish) !== '02')) errors.push('monthView 7/02: ser spoza Valle d\'Aosta');
    // „Drink this month” (S6): w każdym miesiącu co najmniej 3 wina z uzasadnieniem (para albo grupa ze źródła wina)
    const wineLite: WineLite[] = readdirSync(join(root, 'data/wines')).filter((f) => f.endsWith('.json')).flatMap((f) => {
      const j = JSON.parse(readFileSync(join(root, 'data/wines', f), 'utf8'));
      return j.wines.map((w: any) => ({ id: w.id, name: w.name.it, regions: [j.region, ...(w.alsoIn ?? [])], pairs: w.pairs ?? [], goesWith: w.goesWith ?? [], key: !!(w.featured || w.canon) }));
    });
    for (const p of Object.keys(PRODUCT_GROUP)) if (!PRODUCE.some((x) => x.id === p)) errors.push(`drink-month: produkt "${p}" nie istnieje`);
    for (let mm = 1; mm <= 12; mm++) {
      const d = drinkThisMonth(monthView(mm, undefined, new Date(2026, 11, 6), opts), wineLite);
      if (drinkCount(d) < 3) errors.push(`drink-month ${mm}: tylko ${drinkCount(d)} win`);
    }
    const dec = drinkThisMonth(monthView(12, undefined, new Date(2026, 11, 6), opts), wineLite);
    if (!dec.paired.some((p) => p.wine.id === 'barolo' && p.dishes.includes('tartufo-bianco-alba'))) errors.push('drink-month 12: brak Barolo przy tartufo bianco');
    if (dec.groups.some((g) => g.wines.some((x) => x.wine.id === 'barolo'))) errors.push('drink-month 12: Barolo w parach i w grupie naraz');
    for (let mm = 1; mm <= 12; mm++) {
      const d = drinkThisMonth(monthView(mm, undefined, new Date(2026, 11, 6), opts), wineLite);
      const all = [...d.paired.map((p) => p.wine.id), ...d.groups.flatMap((g) => g.wines.map((x) => x.wine.id))];
      if (new Set(all).size !== all.length) errors.push(`drink-month ${mm}: wino powtórzone w sekcji`);
    }
    const pie = drinkThisMonth(monthView(11, '01', new Date(2026, 11, 6), opts), wineLite);
    if ([...pie.paired.map((p) => p.wine), ...pie.groups.flatMap((g) => g.wines.map((x) => x.wine))].some((w) => !w.regions.includes('01'))) errors.push('drink-month 11/01: wino spoza Piemontu');
  }
}
{
  // wartości odżywcze (krok S5): schemat, klucze wskazują istniejące produkty, energia zgodna z makro, odznaki jak w ręcznym przeliczeniu
  const parsed = NutritionFileSchema.safeParse(JSON.parse(readFileSync(join(root, 'data/nutrition.json'), 'utf8')));
  if (!parsed.success) for (const i of parsed.error.issues) errors.push(`nutrition.json: ${i.path.join('.')} — ${i.message}`);
  else {
    const items = parsed.data.items;
    urls.push(...parsed.data.urls);
    for (const [key, n] of Object.entries(items)) {
      if (key.startsWith('dish:')) {
        const cat = dishCategory.get(key.slice(5));
        if (cat !== 'formaggio' && cat !== 'salume') errors.push(`nutrition.json: "${key}" nie wskazuje sera ani wędliny z data/regions`);
      } else if (!PRODUCE.some((p) => 'produce:' + p.id === key)) errors.push(`nutrition.json: "${key}" nie wskazuje produktu z produce.json`);
      urls.push(n.source.url);
      if (n.seasonalNote) urls.push(...n.seasonalNote.sources);
      // CREA liczy energię współczynnikami Southgate: węglowodany jako monosacharydy 3,75 kcal/g, błonnik 2 kcal/g
      const calc = 4 * n.protein_g + 9 * n.fat_g + 3.75 * n.carbs_g + 2 * (n.fibre_g ?? 0);
      if (Math.abs(calc - n.kcal) > Math.max(5, 0.15 * n.kcal)) console.warn(`Uwaga: ${key}: ${n.kcal} kcal, a z makro wychodzi ${calc.toFixed(0)}`);
    }
    // ręczne przeliczenie z wartości CREA (progi 1924/2006, NRV 1169/2011), wpisane na sztywno 2026-12-06
    const expect: Record<string, string[]> = {
      'blood-orange': ['High in vitamin C', 'Source of vitamin A'],                 // C 53/80 = 66%, A 210/800 = 26%
      'new-oil': ['High monounsaturated fat', 'High unsaturated fat', 'High in vitamin E'], // E 22,4/12 = 187%; mono 99,9×0,8×0,7727×9/899 = 62% energii
      // błonnik 15,3 g; białko 24,3×4/595 = 16%; mono 48,9×0,8×0,6897×9/595 = 41% energii, nienasycone 84,4%; K 48%, Fe 32%, Mg 32%
      pistachio: ['High fibre', 'Source of protein', 'High monounsaturated fat', 'High unsaturated fat', 'High in potassium', 'High in iron', 'High in magnesium'],
      cherries: [],                                                                // C 14%, K 11%, błonnik 1,3 g
      chestnuts: ['Source of fibre', 'Source of potassium'],                       // błonnik 4,7 g, K 395/2000 = 20%
      'cime-di-rapa': ['High protein', 'High in vitamin C', 'Source of vitamin A', 'High in folate', 'Source of potassium'], // białko 41% energii, błonnik 2,9 g < 3
    };
    for (const [id, want] of Object.entries(expect)) {
      const n = items['produce:' + id];
      const got = n ? badges(n).map((b) => b.label) : ['(brak wartości)'];
      if (got.join('|') !== want.join('|')) errors.push(`claims ${id}: odznaki ${JSON.stringify(got)}, oczekiwane ${JSON.stringify(want)}`);
    }
    // zdania o zdrowiu (432/2012): tylko przy odznace składnika; cherries bez odznak, więc bez zdań
    if (healthClaims(items['produce:blood-orange']).join('|') !== 'Vitamin C contributes to the normal function of the immune system|Vitamin A contributes to the maintenance of normal vision')
      errors.push('claims blood-orange: złe zdania o zdrowiu');
    if (healthClaims(items['produce:cherries']).length) errors.push('claims cherries: zdanie o zdrowiu bez odznaki');
    // tłuszcz: mortadela 46% jednonienasyconych i 25×0,8×0,46×9/288 = 29% energii, więc odznaka jest policzona,
    // ale karta wędliny jej nie pokazuje; San Daniele 44% < 45%; nienasycone mortadeli 58,7% < 70%, więc bez zdania
    const mort = items['dish:mortadella-bologna'];
    if (!badges(mort).some((b) => b.key === 'mufa') || badges(mort).some((b) => b.key === 'ufa')) errors.push('claims mortadella: złe odznaki tłuszczu');
    if (shownBadges(mort, true).some((b) => FAT_KEYS.has(b.key))) errors.push('claims mortadella: odznaka tłuszczu widoczna na karcie wędliny');
    if (badges(items['dish:prosciutto-san-daniele']).some((b) => FAT_KEYS.has(b.key))) errors.push('claims san daniele: odznaka tłuszczu przy 44%');
    if (!healthClaims(items['produce:new-oil']).some((c) => c.startsWith('Replacing saturated fats'))) errors.push('claims new-oil: brak zdania o tłuszczach');
    // pasek „skąd pochodzą kalorie”: trzy liczby dają 100, a udział białka po obu stronach progu odznaki (12% / 20%) się zgadza
    for (const [key, n] of Object.entries(items)) {
      const sp = energySplit(n);
      if (!sp) { errors.push(`energy ${key}: brak podziału kalorii`); continue; }
      if (sp.protein + sp.fat + sp.carbs !== 100) errors.push(`energy ${key}: udziały dają ${sp.protein + sp.fat + sp.carbs}, nie 100`);
      const lvl = badges(n).find((b) => b.key === 'protein')?.level;
      const barLvl = sp.protein >= 20 ? 'high' : sp.protein >= 12 ? 'source' : undefined;
      if (lvl !== barLvl && Math.abs(sp.protein - (barLvl === 'high' || lvl === 'high' ? 20 : 12)) > 1) errors.push(`energy ${key}: białko ${sp.protein}% w pasku, a odznaka ${lvl ?? 'brak'}`);
    }
    const bre = energySplit(items['dish:bresaola-valtellina'])!; // 4×33,1 + 9×2 + 3,75×0,4 = 151,9; białko 132,4/151,9 = 87,2%, tłuszcz 11,8%, węglowodany 1%
    if (bre.protein !== 87 || bre.fat !== 12 || bre.carbs !== 1) errors.push(`energy bresaola: ${JSON.stringify(bre)}, oczekiwane 87/12/1`);
    // pasek „z czego jest tłuszcz”: suma 100, tylko od 3 g tłuszczu; oliwa i Parmigiano przeliczone ręcznie z CREA
    for (const [key, n] of Object.entries(items)) {
      const f = fatSplit(n);
      if (f && f.sat + f.mono + f.poly + f.other !== 100) errors.push(`fat ${key}: udziały dają ${f.sat + f.mono + f.poly + f.other}`);
      if (f && n.fat_g < 3) errors.push(`fat ${key}: pasek przy ${n.fat_g} g tłuszczu`);
    }
    const fatWant: Record<string, string | undefined> = {
      'produce:new-oil': '15/77/8/0',            // 15,32 / 77,27 / 7,97 (suma 100,56, skalowane)
      'dish:parmigiano-reggiano': '66/31/3/0',   // 65,98 / 31,35 / 2,81 (suma 100,14, skalowane)
      'dish:prosciutto-di-parma': '32/45/13/10', // 31,9 / 45,3 / 13; reszta 9,8 niezidentyfikowana
      'dish:bresaola-valtellina': undefined,     // 2 g tłuszczu < 3 g
    };
    for (const [key, want] of Object.entries(fatWant)) {
      const f = fatSplit(items[key]);
      const got = f && `${f.sat}/${f.mono}/${f.poly}/${f.other}`;
      if (got !== want) errors.push(`fat ${key}: ${got}, oczekiwane ${want}`);
    }
    for (const [key, n] of Object.entries(items)) {
      const keys = new Set(badges(n).map((b) => b.key));
      for (const c of healthClaims(n)) if (![...keys].some((k) => HEALTH_CLAIM[k as keyof typeof HEALTH_CLAIM] === c)) errors.push(`claims ${key}: zdanie „${c}” bez odznaki`);
    }
  }
}
for (const [id, pid] of Object.entries(AGING_OF)) {
  if (!ids.has(id)) errors.push(`aging members.ts: danie "${id}" nie istnieje w bazie`);
  if (!AGING.some((p) => p.id === pid)) errors.push(`aging members.ts: brak produktu "${pid}" w aging/data.ts`);
}
for (const p of AGING) if (!ids.has(p.dish)) errors.push(`aging ${p.id}: danie "${p.dish}" nie istnieje w bazie`);
for (const [id, lens] of Object.entries(BORDER_OF)) {
  if (!ids.has(id)) errors.push(`borders members.ts: danie "${id}" nie istnieje w bazie`);
  if (!LENSES.some((l) => l.id === lens)) errors.push(`borders members.ts: brak soczewki "${lens}" w borders/data.ts`);
}
// stolice jedzenia: dania z members.ts i z tagów miast istnieją, każde miasto z listy jest zbudowane
for (const [id, city] of Object.entries(CAPITAL_OF)) {
  if (!ids.has(id)) errors.push(`capitals members.ts: danie "${id}" nie istnieje w bazie`);
  if (!CAPITAL_IDS.includes(city)) errors.push(`capitals members.ts: brak miasta "${city}"`);
}
for (const city of Object.values(CAPITAL_OF_REGION)) if (!CAPITAL_IDS.includes(city)) errors.push(`capitals members.ts: brak miasta "${city}" (region)`);
for (const cid of CAPITAL_IDS) {
  const city = CITIES[cid];
  if (!city) { errors.push(`capitals: miasto "${cid}" nie ma pliku w cities/`); continue; }
  for (const id of [...city.dishes, ...city.tags.flatMap((t) => t.dishes ?? [])]) if (!ids.has(id)) errors.push(`capitals ${cid}: danie "${id}" nie istnieje w bazie`);
  if (new Set(city.tags.map((t) => t.id)).size !== city.tags.length) errors.push(`capitals ${cid}: powtórzone id tagu`);
}
for (const l of LENSES) for (const v of [...Object.values(l.prov), ...Object.values(l.byRegion)])
  if (v !== '?' && v.split('+').some((k) => !l.cats[k])) errors.push(`borders ${l.id}: nieznana kategoria w "${v}"`);
for (const [id, key] of Object.entries(SEASON_OF)) {
  if (!ids.has(id)) errors.push(`seasons members.ts: danie "${id}" nie istnieje w bazie`);
  if (!seasonKeys.has(key)) errors.push(`seasons members.ts: brak pozycji "${key}" w seasons/data.ts`);
}

const known = new Set([...provs.values()]);
for (const code of known) if (!regions.has(code)) console.warn(`Uwaga: brak pliku dla regionu ${code}`);

// Nitki (src/threads-data.ts): 4–6 istniejących dań, bez powtórek, unikalne id.
const threadIds = new Set<string>();
for (const t of THREADS) {
  if (threadIds.has(t.id)) errors.push(`nitka "${t.id}": powtórzone id`);
  threadIds.add(t.id);
  if (t.dishes.length < 4 || t.dishes.length > 6) errors.push(`nitka "${t.id}": ma ${t.dishes.length} dań, powinna 4–6`);
  if (new Set(t.dishes).size !== t.dishes.length) errors.push(`nitka "${t.id}": danie się powtarza`);
  for (const id of t.dishes) if (!ids.has(id)) errors.push(`nitka "${t.id}": danie "${id}" nie istnieje w bazie`);
}

// Miejsca „gdzie zjeść” (data/places/*.json): schemat, unikalne id, dania z bazy, prowincja w regionie, świeżość wpisu.
const placesDir = join(root, 'data', 'places');
const placeIds = new Set<string>();
let placeCount = 0;
const staleBefore = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
const stale: string[] = [];
if (existsSync(placesDir)) for (const file of readdirSync(placesDir).filter((f) => f.endsWith('.json')).sort()) {
  const parsed = PlacesFileSchema.safeParse(JSON.parse(readFileSync(join(placesDir, file), 'utf8')));
  if (!parsed.success) {
    for (const i of parsed.error.issues) errors.push(`places/${file}: ${i.path.join('.')} — ${i.message}`);
    continue;
  }
  const r = parsed.data;
  if (!file.startsWith(r.region + '-')) errors.push(`places/${file}: nazwa pliku powinna zaczynać się od "${r.region}-"`);
  for (const p of r.places) {
    placeCount++;
    if (placeIds.has(p.id)) errors.push(`places/${file}: zduplikowane id "${p.id}"`);
    placeIds.add(p.id);
    if (!provs.has(p.province)) errors.push(`places/${file}/${p.id}: nieznana prowincja "${p.province}"`);
    else if (provs.get(p.province) !== r.region) errors.push(`places/${file}/${p.id}: prowincja ${p.province} nie leży w regionie ${r.region}`);
    for (const x of p.dishes) if (!ids.has(x.dish)) errors.push(`places/${file}/${p.id}: danie "${x.dish}" nie istnieje w bazie`);
    if (new Set(p.dishes.map((x) => x.dish)).size !== p.dishes.length) errors.push(`places/${file}/${p.id}: danie się powtarza`);
    if (p.verifiedAt < staleBefore) stale.push(`${p.id} (${p.verifiedAt})`);
    urls.push(...p.sources, ...(p.website ? [p.website] : []));
  }
}
if (stale.length) console.warn(`Uwaga: miejsca sprawdzone ponad rok temu, do ponownej weryfikacji: ${stale.join(', ')}`);

// Warstwa Places (data/areas/*.json, docs/PLAN-MIEJSCA.md): unikalne id okolic i miejsc, prowincja w regionie,
// dania i lokale istnieją, live ma posty, świeżość verifiedAt, puste teksty pl.
const areasDir = join(root, 'data', 'areas');
const areaIds = new Set<string>();
let areaCount = 0, spotCount = 0;
const staleAreas: string[] = [];
const noPl: string[] = [];
if (existsSync(areasDir)) for (const file of readdirSync(areasDir).filter((f) => f.endsWith('.json')).sort()) {
  const parsed = AreasFileSchema.safeParse(JSON.parse(readFileSync(join(areasDir, file), 'utf8')));
  if (!parsed.success) {
    for (const i of parsed.error.issues) errors.push(`areas/${file}: ${i.path.join('.')} — ${i.message}`);
    continue;
  }
  const r = parsed.data;
  if (!file.startsWith(r.region + '-')) errors.push(`areas/${file}: nazwa pliku powinna zaczynać się od "${r.region}-"`);
  for (const a of r.areas) {
    areaCount++;
    const at = `areas/${file}/${a.id}`;
    // okolice i miejsca dzielą adresy (#area/, #spot/), więc id musi być unikalne w obu zbiorach naraz
    if (areaIds.has(a.id)) errors.push(`areas/${file}: zduplikowane id "${a.id}"`);
    areaIds.add(a.id);
    if (!provs.has(a.province)) errors.push(`${at}: nieznana prowincja "${a.province}"`);
    else if (provs.get(a.province) !== r.region) errors.push(`${at}: prowincja ${a.province} nie leży w regionie ${r.region}`);
    if (a.status === 'live' && !a.posts.length) errors.push(`${at}: status live wymaga co najmniej jednego posta w "posts"`);
    if (a.verifiedAt < staleBefore) staleAreas.push(`${a.id} (${a.verifiedAt})`);
    // plansza okolicy (src/explainers/areas/boards): istnieje, pokazuje tę okolicę, jej tagi to miejsca z tej okolicy
    if (a.board) {
      const b = BOARDS[a.board];
      if (!b) errors.push(`${at}: plansza "${a.board}" nie istnieje w src/explainers/areas/boards`);
      else {
        if (b.area !== a.id) errors.push(`${at}: plansza "${a.board}" jest dla okolicy "${b.area}"`);
        for (const id of b.spots) if (!a.spots.some((s) => s.id === id)) errors.push(`${at}: plansza "${a.board}" ma miejsce "${id}", którego nie ma w okolicy`);
        const off = a.spots.filter((s) => !b.spots.includes(s.id)).map((s) => s.id);
        if (off.length) console.warn(`Uwaga: ${at}: miejsca bez tagu na planszy "${a.board}": ${off.join(', ')}`);
      }
    }
    for (const u of a.posts) urls.push(u.url);
    const pl = (what: string, t: { pl: string } | undefined) => { if (t && !t.pl.trim()) noPl.push(`${a.id}: ${what}`); };
    pl('name', a.name);
    pl('lede', a.lede);
    for (const s of a.spots) {
      spotCount++;
      if (areaIds.has(s.id)) errors.push(`${at}: zduplikowane id miejsca "${s.id}"`);
      areaIds.add(s.id);
      for (const id of s.dishes) if (!ids.has(id)) errors.push(`${at}/${s.id}: danie "${id}" nie istnieje w bazie`);
      for (const id of s.eat) if (!placeIds.has(id)) errors.push(`${at}/${s.id}: lokal "${id}" nie istnieje w data/places`);
      pl(`${s.id}.name`, s.name);
      pl(`${s.id}.text`, s.text);
      pl(`${s.id}.tip`, s.tip);
      s.facts.forEach((f, i) => { pl(`${s.id}.facts[${i}].label`, f.label); pl(`${s.id}.facts[${i}].value`, f.value); });
      urls.push(...s.sources);
    }
  }
}
if (staleAreas.length) console.warn(`Uwaga: okolice sprawdzone ponad rok temu, do ponownej weryfikacji: ${staleAreas.join(', ')}`);

// Profil kuchni (data/cuisine/*.json, docs/PLAN-PROFIL.md): jeden plik na region, linki do istniejących dań i produktów.
// Od zakończenia kroku 3 (B-012) każdy region musi mieć swój plik: brak to błąd.
const cuisineDir = join(root, 'data', 'cuisine');
const cuisineRegions = new Set<string>();
const produceIds = new Set(PRODUCE.map((p) => p.id));
if (existsSync(cuisineDir)) for (const file of readdirSync(cuisineDir).filter((f) => f.endsWith('.json')).sort()) {
  const parsed = CuisineFileSchema.safeParse(JSON.parse(readFileSync(join(cuisineDir, file), 'utf8')));
  if (!parsed.success) {
    for (const i of parsed.error.issues) errors.push(`cuisine/${file}: ${i.path.join('.')} — ${i.message}`);
    continue;
  }
  const c = parsed.data;
  if (!file.startsWith(c.region + '-')) errors.push(`cuisine/${file}: nazwa pliku powinna zaczynać się od "${c.region}-"`);
  if (cuisineRegions.has(c.region)) errors.push(`cuisine/${file}: drugi plik dla regionu ${c.region}`);
  cuisineRegions.add(c.region);
  for (const s of c.staples) {
    const [kind, id] = (s.link ?? ':').split(':');
    if (kind === 'dish' && !ids.has(id)) errors.push(`cuisine/${file}: danie "${id}" nie istnieje w bazie`);
    if (kind === 'produce' && !produceIds.has(id)) errors.push(`cuisine/${file}: produkt "${id}" nie istnieje w data/seasons/produce.json`);
    if (!s.name.pl.trim()) noPl.push(`cuisine ${c.region}: ${s.name.en}`);
    if (s.source) urls.push(s.source);
  }
  for (const t of c.summary) {
    if (!t.pl.trim()) noPl.push(`cuisine ${c.region}: summary`);
    if (t.source) urls.push(t.source);
  }
}
const noCuisine = [...new Set([...provs.values()])].filter((r) => !cuisineRegions.has(r)).sort();
if (noPl.length) console.warn(`Uwaga: brak tekstu po polsku (pl): ${noPl.join(', ')}`);
if (noCuisine.length) errors.push(`Regiony bez profilu kuchni (data/cuisine): ${noCuisine.join(', ')}`);

if (process.argv.includes('--links')) {
  for (const u of urls) {
    let res = await fetch(u, { method: 'HEAD', redirect: 'follow' }).catch(() => null);
    // część serwerów nie obsługuje HEAD (405): wtedy jeszcze raz GET-em
    if (res?.status === 405) res = await fetch(u, { redirect: 'follow' }).catch(() => null);
    if (!res || !res.ok) errors.push(`Niedziałający link (${res?.status ?? 'błąd'}): ${u}`);
  }
}

// „Place and story” (src/dish-places.ts): fakt o innym daniu z tego samego miejsca nie trafia do karty
const nameOf = (id: string) => names.get(id) ?? '';
const story = (id: string, city: keyof typeof CITIES) => dishPlaces(id, CITIES[city].tags, nameOf);
const keys = (id: string, city: keyof typeof CITIES) => story(id, city)[0]?.facts.map((f) => f[0]).join('|');
for (const [got, want] of [
  [keys('cjarsons', 'trieste'), 'Cjarsons'], // bez „A PGI since 2010” o szynce z Sauris
  [keys('carbonara', 'roma'), ''], // bez faktu o amatricianie
  [keys('risi-e-bisi', 'venezia'), 'Risi e bisi'],
  [keys('palomba-alla-ghiotta', 'perugia'), 'The bridge'], // bez „They are served with truffle” o strangozzi
  [keys('panettone', 'milano')?.split('|')[0], 'What it is'],
]) if (got !== want) errors.push(`src/dish-places.ts: jest „${got}”, powinno być „${want}”`);

if (errors.length) {
  console.error(errors.map((e) => '✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ ${regions.size} regionów, ${count} dań (kanon: ${canonCount}, profil smaku: ${tasteCount}), ${placeCount} miejsc, ${areaCount} okolic Places (${spotCount} miejsc) — dane poprawne.`);
if (!existsSync(join(root, 'public/data/regions.topo.json'))) console.warn('Brak granic — uruchom npm run geo');
