// Tabela wartości odżywczych na 100 g (moduł Seasons, krok S5), wspólna dla karty produktu na /seasons/
// i karty sera lub wędliny na mapie dań. Bez DOM i bez zod (schemat tylko jako typ), żeby mapa dań mogła
// wczytać ją osobnym kawałkiem przez import() i nie ciągnęła walidatora.
import nutritionFile from '../../data/nutrition.json';
import { badges, pctNrv, NRV, MICRO_LABEL, MICRO_UNIT, healthClaims, HEALTH_CLAIM_SOURCE, FAT_KEYS } from './claims';
import type { MicroKey, Nutrition } from './schema';

const NUTRITION = nutritionFile.items as Record<string, Nutrition>;
export const nutritionOf = (key: string): Nutrition | undefined => NUTRITION[key];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const fmt = (v: number) => (v >= 100 ? Math.round(v).toString() : v >= 10 ? (Math.round(v * 10) / 10).toString() : (Math.round(v * 100) / 100).toString());
const MICRO_KEYS = Object.keys(NRV) as MicroKey[];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Odznaki „protein” liczy claims.ts zgodnie z 1924/2006 (12% / 20% energii). Przy produktach sezonowych ich nie
 *  pokazujemy: przy 16 kcal radicchio czy pomidor przechodzą próg, a „High protein” przy warzywie wprowadza w błąd
 *  (pominąć dozwoloną odznakę wolno zawsze). Przy serach i wędlinach tak (decyzja Szymona, 7 grudnia 2026).
 *  Odznaki tłuszczu odwrotnie: przy produktach sezonowych tak (oliwa, pistacja), przy serach i wędlinach nie.
 *  Mortadela i prosciutto di Parma przechodzą „High monounsaturated fat”, San Daniele (44%) nie, a przy wędlinie
 *  taka odznaka czyta się jak zachęta; skład tłuszczu i tak pokazuje pasek (decyzja Szymona, 7 grudnia 2026).
 *  `dish`: karta sera lub wędliny na mapie dań. */
export const shownBadges = (n: Nutrition, dish = false) => badges(n).filter((b) => (b.key === 'protein' ? dish : FAT_KEYS.has(b.key) ? !dish : true));
export const badgeRow = (n: Nutrition, dish = false) => {
  const bs = shownBadges(n, dish);
  return bs.length ? `<span class="nut-badges">${bs.map((b) => `<span class="nut-badge${b.level === 'high' ? ' hi' : ''}">${esc(b.label)}</span>`).join('')}</span>` : '';
};

/** Sól = sód × 2,5 (rozporządzenie 1169/2011, załącznik I); wartość referencyjna 6 g (załącznik XIII, część B). */
export const saltG = (n: Nutrition) => (n.sodium_mg === undefined ? undefined : (n.sodium_mg * 2.5) / 1000);
const SALT_RI = 6;

export const CREA_CITE = `Source: CREA, <i>Tabelle di composizione degli alimenti</i>, 2019 update (<a href="https://www.crea.gov.it/alimenti-e-nutrizione" target="_blank" rel="noopener">crea.gov.it</a>, <a href="https://www.alimentinutrizione.it" target="_blank" rel="noopener">alimentinutrizione.it</a>).`;
export const MACROS: [keyof Nutrition, string, string][] = [['kcal', 'Energy', 'kcal'], ['protein_g', 'Protein', 'g'], ['fat_g', 'Fat', 'g'], ['carbs_g', 'Carbohydrates', 'g'], ['fibre_g', 'Fibre', 'g']];

/** Skąd pochodzą kalorie: białko, tłuszcz i węglowodany w % energii. Współczynniki te same, z których CREA liczy
 *  energię (białko 4, tłuszcz 9, węglowodany przyswajalne 3,75 jako monosacharydy, błonnik 2 kcal/g; suma zgadza się
 *  z kcal w tabeli), błonnik doliczony do węglowodanów. Udział białka to ten sam podział, z którego liczy się odznaka
 *  „protein” (1924/2006). Zaokrąglenie metodą największej reszty, żeby trzy liczby dawały razem 100. */
export const ENERGY_PARTS = [['protein', 'Protein'], ['fat', 'Fat'], ['carbs', 'Carbohydrates']] as const;
export function energySplit(n: Nutrition): Record<(typeof ENERGY_PARTS)[number][0], number> | undefined {
  const kcal = { protein: 4 * n.protein_g, fat: 9 * n.fat_g, carbs: 3.75 * n.carbs_g + 2 * (n.fibre_g ?? 0) };
  const sum = kcal.protein + kcal.fat + kcal.carbs;
  if (sum <= 0) return undefined;
  return roundTo100(ENERGY_PARTS.map(([k]) => [k, (kcal[k] / sum) * 100]));
}
/** Pasek z podpisami; `label` zastępuje nagłówek (np. nazwa produktu w porównaniu). */
export function energyBar(n: Nutrition, label = 'Where the calories come from') {
  const sp = energySplit(n);
  if (!sp) return '';
  const aria = ENERGY_PARTS.map(([k, l]) => `${l.toLowerCase()} ${sp[k]}%`).join(', ');
  return `<figure class="nut-energy"><figcaption>${esc(label)}</figcaption>
    <div class="nut-ebar" role="img" aria-label="Energy from ${aria}">${ENERGY_PARTS.filter(([k]) => sp[k] > 0).map(([k]) => `<span class="e-${k}" style="flex-grow:${sp[k]}">${sp[k] >= 12 ? `${sp[k]}%` : ''}</span>`).join('')}</div>
    <p class="nut-elegend" aria-hidden="true">${ENERGY_PARTS.map(([k, l]) => `<span><i class="e-${k}"></i>${l} ${sp[k]}%</span>`).join('')}</p></figure>`;
}
/** Z czego jest tłuszcz: nasycone, jednonienasycone, wielonienasycone, w % wszystkich kwasów tłuszczowych, tak jak podaje CREA
 *  (nie gramy: tabela nie daje współczynnika przeliczenia). Suma poniżej 100 to kwasy niezidentyfikowane („Other”); powyżej 100
 *  (Fontina 100,8) skalujemy do 100. Tylko gdy 100 g ma co najmniej 3 g tłuszczu (próg „low fat” z 1924/2006): przy mniejszej
 *  ilości podział nic nie mówi o jedzeniu. Odznaki tłuszczu liczy claims.ts, pokazuje je shownBadges. */
export const FAT_PARTS = [['sat', 'Saturated'], ['mono', 'Monounsaturated'], ['poly', 'Polyunsaturated'], ['other', 'Other']] as const;
type FatKey = (typeof FAT_PARTS)[number][0];
export function fatSplit(n: Nutrition): Record<FatKey, number> | undefined {
  const fa = n.fattyAcids;
  if (!fa || n.fat_g < 3) return undefined;
  const known = fa.sat_pct + fa.mono_pct + fa.poly_pct;
  const raw: [FatKey, number][] = known >= 100
    ? [['sat', (fa.sat_pct / known) * 100], ['mono', (fa.mono_pct / known) * 100], ['poly', (fa.poly_pct / known) * 100], ['other', 0]]
    : [['sat', fa.sat_pct], ['mono', fa.mono_pct], ['poly', fa.poly_pct], ['other', 100 - known]];
  return roundTo100(raw);
}
function roundTo100<K extends string>(raw: [K, number][]): Record<K, number> {
  const out = Object.fromEntries(raw.map(([k, v]) => [k, Math.floor(v)])) as Record<K, number>;
  let left = 100 - Object.values<number>(out).reduce((a, b) => a + b, 0);
  for (const [k] of [...raw].sort((a, b) => (b[1] % 1) - (a[1] % 1))) if (left-- > 0) out[k]++;
  return out;
}
export function fatBar(n: Nutrition, label = 'What the fat is made of') {
  const sp = fatSplit(n);
  if (!sp) return '';
  const parts = FAT_PARTS.filter(([k]) => k !== 'other' || sp.other > 0);
  return `<figure class="nut-energy nut-fat"><figcaption>${esc(label)} <small>share of fatty acids</small></figcaption>
    <div class="nut-ebar" role="img" aria-label="Fatty acids: ${parts.map(([k, l]) => `${l.toLowerCase()} ${sp[k]}%`).join(', ')}">${parts.filter(([k]) => sp[k] > 0).map(([k]) => `<span class="f-${k}" style="flex-grow:${sp[k]}">${sp[k] >= 12 ? `${sp[k]}%` : ''}</span>`).join('')}</div>
    <p class="nut-elegend" aria-hidden="true">${parts.map(([k, l]) => `<span><i class="f-${k}"></i>${l} ${sp[k]}%</span>`).join('')}</p></figure>`;
}
export const FAT_NOTE = 'Fatty acids are given by CREA as a share of all fatty acids, not in grams; "Other" is the part the analysis did not identify. Shown where 100 g has at least 3 g of fat.';

export const ENERGY_NOTE = 'Calorie shares use the factors behind the CREA energy values (protein 4, fat 9, carbohydrates 3.75, fibre 2 kcal per gram; fibre counted with carbohydrates).';

/** „Values for: …” z nazwą pozycji CREA; `itName` do zdania o dopasowaniu ogólnym. */
const valuesFor = (n: Nutrition, itName: string) => `Values for: <a href="${esc(n.source.url)}" target="_blank" rel="noopener">${esc(n.source.name)}</a> (${n.source.latin ? `<i>${esc(n.source.latin)}</i>, ` : ''}CREA ${esc(n.source.code)})`
  + (n.match === 'generic' ? `. The tables have no separate entry for ${esc(itName)}, so these are the values for the plain food.` : '.');

/** Zdania o zdrowiu z rejestru UE, dosłownie, tylko przy odznace (warunek użycia z 432/2012). */
const claimsHtml = (n: Nutrition, dish: boolean) => {
  const cs = healthClaims(n, shownBadges(n, dish));
  return cs.length ? `<div class="nut-claims"><p class="nut-claims-h">EU-authorised health claims</p><ul>${cs.map((c) => `<li>${esc(c)}.</li>`).join('')}</ul>
    <p class="nut-src">Wording as authorised in <a href="${HEALTH_CLAIM_SOURCE}" target="_blank" rel="noopener">Regulation (EU) 432/2012</a>; shown only next to the matching badge. They describe the nutrient, not the food as a whole.</p></div>` : '';
};

/** Odznaki, tabela i podpis źródła (bez nagłówka sekcji: ten daje strona, która tabelę osadza). */
export function nutritionHtml(n: Nutrition, itName: string, dish = false) {
  const salt = saltG(n);
  const rows = MACROS.filter(([k]) => n[k] !== undefined).map(([k, label, u]) => `<tr><th>${label}</th><td>${fmt(n[k] as number)} ${u}</td><td></td></tr>`).join('')
    + (salt !== undefined ? `<tr><th>Salt</th><td>${fmt(salt)} g</td><td>${Math.round((salt / SALT_RI) * 100)}%</td></tr>` : '')
    + MICRO_KEYS.filter((k) => n.micro?.[k] !== undefined).map((k) => `<tr><th>${cap(MICRO_LABEL[k])}</th><td>${fmt(n.micro![k]!)} ${MICRO_UNIT[k]}</td><td>${pctNrv(k, n.micro![k]!)}%</td></tr>`).join('');
  return `${badgeRow(n, dish)}
    ${energyBar(n)}
    ${fatBar(n)}
    <table class="nut-table"><thead><tr><th></th><th>100 g</th><th><abbr title="Share of the EU reference intake (Regulation 1169/2011) in 100 g">% RI</abbr></th></tr></thead><tbody>${rows}</tbody></table>
    ${claimsHtml(n, dish)}
    ${n.seasonalNote ? `<div class="nut-season"><p class="nut-claims-h">Through the season</p><p>${esc(n.seasonalNote.text)}</p><p class="nut-src">Study: ${n.seasonalNote.sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(dx\.)?doi\.org\//, 'doi:'))}</a>`).join(', ')}</p></div>` : ''}
    <p class="nut-src">${valuesFor(n, itName)} Nutrients the tables do not list are left out.${salt !== undefined ? ' Salt is sodium × 2.5.' : ''} ${ENERGY_NOTE}${fatSplit(n) ? ' ' + FAT_NOTE : ''} ${CREA_CITE} Badges use the EU thresholds per 100 g (Regulation 1924/2006)${shownBadges(n, dish).some((b) => FAT_KEYS.has(b.key)) ? ', with fatty acids taken as 80% of total fat to stay on the safe side' : ''}; typical values, which vary with variety, season and storage.</p>`;
}

/** Sekcja do karty sera lub wędliny na mapie dań; pusty napis, gdy CREA nie ma tej denominacji. */
export function dishNutritionHtml(id: string, itName: string) {
  const n = nutritionOf('dish:' + id);
  return n ? `<h3>Nutrition <small>per 100 g</small></h3>${nutritionHtml(n, itName, true)}` : '';
}
