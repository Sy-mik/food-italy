// Strony dla wyszukiwarek (B-081): po `vite build` dopisuje do dist/ statyczną stronę każdego dania (dish/<id>/) i regionu
// (region/<nazwa>/), spis (dishes/) i sitemap.xml. Aplikacja dalej używa adresów z „#”; strony prowadzą do niej linkiem
// „See it on the map”. Treść tylko z danych repozytorium: data/ i miejsca z plansz stolic (cities/). Opis: docs/STRONY.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegionFileSchema, PlacesFileSchema, CuisineFileSchema, type Dish } from '../src/schema';
import { CITIES } from '../src/explainers/capitals/cities';
import type { TagInfo } from '../src/explainers/capitals/engine';
import { dishPlaces } from '../src/dish-places';
import { CATEGORIES } from '../src/categories';
import { PROVINCE_NAMES } from '../src/province-names';
import { cityName, regionName, regionSlug } from '../src/strings';
import { ogImages, type OgImage } from './og-image';

/** Publiczny adres strony (canonical i sitemap). Po przejściu na własną domenę zmień tutaj i w <link rel="canonical"> stron HTML. */
const SITE = 'https://sy-mik.github.io/food-italy/';
const BASE = process.env.BASE_PATH ?? '/';
const root = join(import.meta.dirname, '..'), dist = join(root, 'dist');
/** Ikonka karty przeglądarki, ta sama co w aplikacji; bez niej przeglądarka szuka /favicon.ico i dostaje 404. */
const ICON = readFileSync(join(root, 'index.html'), 'utf8').match(/<link rel="icon"[^\n]*/)?.[0];
if (!ICON) throw new Error('build-pages: no icon link in index.html');
const read = (dir: string): unknown[] => readdirSync(join(root, 'data', dir)).filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(readFileSync(join(root, 'data', dir, f), 'utf8')));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const list = (xs: string[]) => (xs.length ? `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');

const regions = read('regions').map((r) => RegionFileSchema.parse(r));
const cuisine = new Map(read('cuisine').map((c) => CuisineFileSchema.parse(c)).map((c) => [c.region, c]));
const eat = read('places').flatMap((p) => PlacesFileSchema.parse(p).places).filter((p) => p.status === 'open');
type Drink = { id: string; name: { it: string }; pairs?: string[] };
const drinks = [...read('wines').flatMap((f) => (f as { wines: Drink[] }).wines), ...read('spirits').flatMap((f) => (f as { spirits: Drink[] }).spirits)];
const boards = Object.values(CITIES) as { id: string; name: string; tags: TagInfo[] }[];
const names = new Map(regions.flatMap((r) => r.dishes.map((d) => [d.id, d.name.it])));
const nameOf = (id: string) => names.get(id) ?? '';
const assets = readdirSync(join(dist, 'assets'));
/** ilustracja talerza, którą Vite już zapisał do assets/ z sumą w nazwie */
const plate = (id: string) => assets.find((f) => f.startsWith(`${id}-`) && f.endsWith('.svg') && f.length === id.length + 13);
/** ilustracja dania na obrazek podglądu linku (scripts/og-image.ts); [] gdy danie jej nie ma */
const drawing = (d: Dish) => [join(root, 'src/illustrations', `${d.id}.svg`)].filter(existsSync);
const dishLink = (d: Dish) => `<a href="${BASE}dish/${d.id}/">${esc(d.name.it)}</a>`;
const about = (d: Dish) => d.description.en ?? '';
const from = (d: Dish, code: string) => [...(d.place ? [d.place] : (d.provinces ?? []).map((p) => PROVINCE_NAMES[p] ?? p)).map(cityName), regionName(code)].filter(Boolean).join(', ');

const urls: string[] = [''], pictures: OgImage[] = [];
const heads = new Map<string, string>();
function page(path: string, title: string, desc: string, crumbs: [string, string][], body: string, og?: Omit<OgImage, 'file'>) {
  for (const h of [title, desc]) {
    if (heads.has(h)) throw new Error(`Strony ${heads.get(h)} i ${path} mają ten sam tytuł albo opis: ${h}`);
    heads.set(h, path);
  }
  const trail = [['', 'Flavours of Italy'], ...crumbs];
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([p, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) };
  mkdirSync(join(dist, path), { recursive: true });
  if (og) pictures.push({ ...og, file: join(dist, path, 'og.png') });
  writeFileSync(join(dist, path, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Flavours of Italy">
${og ? `<meta property="og:image" content="${SITE}${path}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(og.title)}">
<meta name="twitter:card" content="summary_large_image">
` : ''}${ICON}
<link rel="stylesheet" href="${BASE}pages.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header><a class="brand" href="${BASE}">Flavours of Italy</a><nav aria-label="Section"><a href="${BASE}dishes/">All dishes</a> <a href="${BASE}drinks/">Drinks</a> <a href="${BASE}seasons/">Seasons</a></nav></header>
<main>
<nav class="crumbs" aria-label="Breadcrumb">${trail.slice(0, -1).map(([p, name]) => `<a href="${BASE}${p}">${esc(name)}</a>`).join(' › ')}</nav>
${body}
</main>
</body>
</html>
`);
  urls.push(path);
}

for (const r of regions) {
  const code = r.region, name = regionName(code), up: [string, string] = [`region/${regionSlug(code)}/`, name];
  for (const d of r.dishes) {
    const img = plate(d.id), en = d.name.en && d.name.en !== d.name.it ? d.name.en : '';
    // teksty miejsc to podpisy rysunków planszy, więc stoją pod jej nazwą i z linkiem do niej
    const places = boards.map((c) => ({ id: c.id, name: c.name, tags: dishPlaces(d.id, c.tags, nameOf) })).filter((c) => c.tags.length);
    const served = eat.flatMap((p) => p.dishes.filter((x) => x.dish === d.id).map((x) => `<strong>${esc(p.name)}</strong>, ${esc(cityName(p.comune))}${x.note ? `. ${esc(x.note)}` : ''}`));
    const pour = drinks.filter((w) => w.pairs?.includes(d.id)).slice(0, 6);
    page(`dish/${d.id}/`, `${d.name.it}${en ? ` (${en})` : ''}: a dish from ${name}`, `${d.name.it}, from ${from(d, code)}. ${about(d)}`, [up, [`dish/${d.id}/`, d.name.it]], `<article>
<div class="head">${img ? `<img src="${BASE}assets/${img}" alt="${esc(d.name.it)}" width="160" height="160">` : ''}<div><h1>${esc(d.name.it)}</h1>${en ? `<p class="sub">${esc(en)}</p>` : ''}
<p class="meta">${[CATEGORIES[d.category], from(d, code), ...(d.tags ?? [])].map(esc).join(' · ')}</p></div></div>
<p class="lede">${esc(about(d))}</p>
<p><a class="cta" href="${BASE}#dish/${d.id}">See it on the map of Italy</a></p>
${d.guide ? `${d.guide.ingredients ? `<p><strong>Made with</strong> ${esc(d.guide.ingredients.join(', '))}</p>` : ''}
${([['How to order it', d.guide.order], ['How to spot a good one', d.guide.good], ['History', d.guide.history]] as const).map(([h, t]) => (t ? `<h2>${h}</h2><p>${esc(t)}</p>` : '')).join('')}` : ''}
${places.map((c) => `<h2>On the ${esc(cityName(c.name))} food board</h2><p>What the illustrated board shows for this dish. <a href="${BASE}#explainer/capitals/${c.id}">Open the board</a></p>${c.tags.map((t) => `<section><h3>${esc(t.name)}</h3><p>${esc(t.text)}</p>${t.facts.length ? `<dl>${t.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}</section>`).join('')}`).join('')}
${served.length ? `<h2>Where to eat it</h2>${list(served)}` : ''}
${pour.length ? `<h2>Drink with it</h2>${list(pour.map((w) => `<a href="${BASE}drinks/#drink/${w.id}">${esc(w.name.it)}</a>`))}` : ''}
<h2>More dishes from ${esc(name)}</h2>${list(r.dishes.filter((x) => x !== d).map(dishLink))}
<h2>Sources</h2>${list(d.sources.map((s) => `<a href="${esc(s)}" rel="noopener">${esc(decodeURI(s).replace(/^https?:\/\/(www\.)?/, ''))}</a>`))}
</article>`, { kicker: from(d, code), title: d.name.it, sub: en, pictures: drawing(d) });
  }
  const staples = cuisine.get(code)?.staples.map((s) => s.name.en) ?? [];
  page(up[0], `Food of ${name}: ${r.dishes.length} dishes to try`, `What to eat in ${name}, Italy: ${r.dishes.slice(0, 5).map((d) => d.name.it).join(', ')} and more, with where each dish comes from.`, [up], `<h1>Food of ${esc(name)}</h1>
${staples.length ? `<p class="lede">The cuisine of ${esc(name)} is built on: ${esc(staples.map((s) => s[0].toLowerCase() + s.slice(1)).join('; '))}.</p>` : ''}
<p><a class="cta" href="${BASE}#region/${code}">Open ${esc(name)} on the map</a></p>
<h2>Dishes</h2><dl>${r.dishes.map((d) => `<dt>${dishLink(d)}</dt><dd>${esc(about(d))}</dd>`).join('')}</dl>`,
    { kicker: 'What to eat in', title: name, sub: `${r.dishes.length} dishes to try`, pictures: r.dishes.flatMap(drawing).slice(0, 3) });
}
const total = regions.reduce((n, r) => n + r.dishes.length, 0);
page('dishes/', `All ${total} regional dishes of Italy`, `${total} Italian dishes, region by region, each with where it comes from and what to drink with it.`, [['dishes/', 'All dishes']],
  `<h1>Dishes of Italy, region by region</h1>${regions.map((r) => `<h2><a href="${BASE}region/${regionSlug(r.region)}/">${esc(regionName(r.region))}</a></h2>${list(r.dishes.map(dishLink))}`).join('')}`);
urls.push('drinks/', 'seasons/');
await ogImages(pictures);

const css = (f: string) => readFileSync(join(root, 'src', f), 'utf8');
writeFileSync(join(dist, 'pages.css'), css('tokens.css') + css('pages.css'));
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);

// sprawdzenie: każdy link i obraz stron prowadzi do pliku w dist/
for (const u of urls) for (const [, href] of readFileSync(join(dist, u, 'index.html'), 'utf8').matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (!href.startsWith(BASE)) continue;
  const f = join(dist, href.slice(BASE.length).split('#')[0]);
  if (!existsSync(f.endsWith('/') || !/\.\w+$/.test(f) ? join(f, 'index.html') : f)) throw new Error(`${u}: martwy link ${href}`);
}
console.log(`strony: ${urls.length} adresów w sitemap.xml`);
