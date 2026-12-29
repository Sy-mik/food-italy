// Strony dla wyszukiwarek (B-081): po `vite build` dopisuje do dist/ statyczną stronę każdego dania (dish/<id>/), regionu
// (region/<nazwa>/) i miejsca z plansz stolic (place/<miasto>/<miejsce>/, B-264), spis (dishes/) i sitemap.xml. Aplikacja dalej używa adresów z „#”; strony prowadzą do niej linkiem
// „See it on the map”. Treść tylko z danych repozytorium: data/ i miejsca z plansz stolic (cities/). Opis: docs/STRONY.md.
import { registerHooks } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegionFileSchema, PlacesFileSchema, CuisineFileSchema, type Dish } from '../src/schema';
import { CITIES } from '../src/explainers/capitals/cities';
import type { TagInfo } from '../src/explainers/capitals/engine';
import type { FlatRegion } from '../src/explainers/capitals/regions/flat/region';
import { dishPlaces, noDrawing } from '../src/dish-places';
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

const text = (title: string, t?: string) => (t ? `<h2>${title}</h2><p>${esc(t)}</p>` : '');

const regions = read('regions').map((r) => RegionFileSchema.parse(r));
const cuisine = new Map(read('cuisine').map((c) => CuisineFileSchema.parse(c)).map((c) => [c.region, c]));
const eat = read('places').flatMap((p) => PlacesFileSchema.parse(p).places).filter((p) => p.status === 'open');
type Drink = { id: string; name: { it: string }; pairs?: string[] };
const drinks = [...read('wines').flatMap((f) => (f as { wines: Drink[] }).wines), ...read('spirits').flatMap((f) => (f as { spirits: Drink[] }).spirits)];
const boards = Object.values(CITIES) as { id: string; name: string; tags: TagInfo[] }[];
/** Mapy z papieru ze scenami miejsc (regions/flat/*-board.ts), po id stolicy. Importują też style, których Node nie wczyta. */
const FLAT = 'src/explainers/capitals/regions/flat';
registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) });
const maps = new Map<string, FlatRegion>();
for (const f of readdirSync(join(root, FLAT)).filter((x) => x.endsWith('-board.ts'))) {
  const r = Object.values(await import(join(root, FLAT, f)) as Record<string, FlatRegion>).find((x) => x?.spots)!;
  maps.set(r.city, r);
}
/** kolory części scen są w klasach arkusza karty; samodzielny plik SVG dostaje je w <style> */
const SCENE_CSS = [...readFileSync(join(root, FLAT, 'flat.css'), 'utf8').matchAll(/\.(c-[\w-]+) \{ fill: (#\w+); \}/g)].map(([, c, fill]) => `.${c}{fill:${fill}}`).join('')
  + '.l,.lw{fill:none;stroke:#2a1c12;stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}.lw{stroke:#fbf4e4}';
/** Miejsca ze stroną (B-264). Bez ukrytych (chip: false), które znajduje się dopiero na planszy. */
const places = boards.flatMap((c) => {
  const map = maps.get(c.id)!, region = regionName(map.code);
  return c.tags.filter((t) => t.chip !== false).map((t) => {
    const [name, ...more] = t.name.split(' · '), about = more.join(' · '), s = map.spots[t.id];
    const where = [s?.stamp ? cityName(c.name) : s?.sub, region].filter(Boolean).join(', ');
    return { t, name, about, where, code: map.code, path: `place/${c.id}/${t.id}/`, app: `#explainer/capitals/${c.id}/${t.id}`, scene: map.scenes?.[t.id]?.('s'), full: `${name}${about ? `: ${about}` : ''}` };
  });
});
const placeLink = (p: (typeof places)[number]) => `<a href="${BASE}${p.path}">${esc(p.full)}</a>`;
const names = new Map(regions.flatMap((r) => r.dishes.map((d) => [d.id, d.name.it])));
const nameOf = (id: string) => names.get(id) ?? '';
const assets = readdirSync(join(dist, 'assets'));
/** rysunek dania ten sam co w aplikacji (illustrationFor w src/illustrations.ts): w stylu okładek, a bez niego zwykła ilustracja; [] gdy danie nie ma żadnego */
const drawingOf = (id: string) => ['src/illustrations/cover', 'src/illustrations'].map((dir) => join(root, dir, `${id}.svg`)).filter(existsSync).slice(0, 1);
const drawing = (d: Dish) => drawingOf(d.id);
/** ten rysunek w assets/, gdzie Vite zapisał go z sumą w nazwie. Oba rysunki dania mają tam tę samą nazwę bez sumy, więc rozstrzyga treść pliku */
const plate = (id: string) => {
  const [file] = drawingOf(id);
  if (!file) return undefined;
  const src = readFileSync(file), hit = assets.find((f) => f.startsWith(`${id}-`) && f.endsWith('.svg') && f.length === id.length + 13 && src.equals(readFileSync(join(dist, 'assets', f))));
  if (!hit) throw new Error(`build-pages: brak rysunku ${id} w assets/`);
  return hit;
};
const dishLink = (d: Dish) => `<a href="${BASE}dish/${d.id}/">${esc(d.name.it)}</a>`;
const about = (d: Dish) => d.description.en ?? '';
/** skąd jest danie: miejsce albo prowincje i region; z nazw dwujęzycznych tylko włoska („Bolzano/Bozen”), a Dolina Aosty bez prowincji, bo to cały region */
const from = (d: Dish, code: string) => [...(d.place ? [d.place] : (d.provinces ?? []).filter((p) => p !== 'AO').map((p) => (PROVINCE_NAMES[p] ?? p).split('/')[0])).map(cityName), regionName(code)].filter(Boolean).join(', ');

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
<p class="ctas">${served.length ? `<a class="cta" href="${BASE}#plan//${d.id}">Plan a trip with this dish</a> <a href="${BASE}#dish/${d.id}">See it on the map of Italy</a>` : `<a class="cta" href="${BASE}#dish/${d.id}">See it on the map of Italy</a>`}</p>
${d.guide ? `${d.guide.ingredients ? `<p><strong>Made with</strong> ${esc(d.guide.ingredients.join(', '))}</p>` : ''}
${text('How to order it', d.guide.order)}` : ''}
${served.length ? `<h2>Where to eat it</h2>${list(served)}` : ''}
${text('How to spot a good one', d.guide?.good)}${text('History', d.guide?.history)}
${places.map((c) => `<h2>On the ${esc(cityName(c.name))} food board</h2><p>What the illustrated board shows for this dish. <a href="${BASE}#explainer/capitals/${c.id}">Open the board</a></p>${c.tags.map((t) => `<section><h3><a href="${BASE}place/${c.id}/${t.id}/">${esc(t.name)}</a></h3><p>${esc(t.text)}</p>${t.facts.length ? `<dl>${t.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}</section>`).join('')}`).join('')}
${pour.length ? `<h2>Drink with it</h2>${list(pour.map((w) => `<a href="${BASE}drinks/#drink/${w.id}">${esc(w.name.it)}</a>`))}` : ''}
<h2>More dishes from ${esc(name)}</h2>${list(r.dishes.filter((x) => x !== d).map(dishLink))}
<h2>Sources</h2>${list(d.sources.map((s) => `<a href="${esc(s)}" rel="noopener">${esc(decodeURI(s).replace(/^https?:\/\/(www\.)?/, ''))}</a>`))}
</article>`, { kicker: from(d, code), title: d.name.it, sub: en, pictures: drawing(d) });
  }
  const staples = cuisine.get(code)?.staples.map((s) => s.name.en) ?? [];
  page(up[0], `Food of ${name}: ${r.dishes.length} dishes to try`, `What to eat in ${name}, Italy: ${r.dishes.slice(0, 5).map((d) => d.name.it).join(', ')} and more, with where each dish comes from.`, [up], `<h1>Food of ${esc(name)}</h1>
${staples.length ? `<p class="lede">The cuisine of ${esc(name)} is built on: ${esc(staples.map((s) => s[0].toLowerCase() + s.slice(1)).join('; '))}.</p>` : ''}
<p><a class="cta" href="${BASE}#region/${code}">Open ${esc(name)} on the map</a></p>
<h2>Dishes</h2><dl>${r.dishes.map((d) => `<dt>${dishLink(d)}</dt><dd>${esc(about(d))}</dd>`).join('')}</dl>
<h2>Places on the food map</h2>${list(places.filter((p) => p.code === code).map(placeLink))}`,
    { kicker: 'What to eat in', title: name, sub: `${r.dishes.length} dishes to try`, pictures: r.dishes.flatMap(drawing).slice(0, 3) });
}
for (const p of places) {
  const { t } = p, region = regionName(p.code), up: [string, string] = [`region/${regionSlug(p.code)}/`, region];
  const dishes = regions.flatMap((r) => r.dishes).filter((d) => t.dishes?.includes(d.id));
  mkdirSync(join(dist, p.path), { recursive: true });
  const scene = p.scene && join(dist, p.path, 'scene.svg');
  if (scene) writeFileSync(scene, p.scene!.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('>', `><style>${SCENE_CSS}</style>`));
  page(p.path, `${p.full} (${p.where})`, `${p.name}, ${p.where}. ${t.text}`, [up, [p.path, p.name]], `<article>
${scene ? `<img class="scene" src="${BASE}${p.path}scene.svg" alt="" width="320" height="200">` : ''}
<h1>${esc(p.name)}</h1>${p.about ? `<p class="sub">${esc(p.about)}</p>` : ''}
<p class="meta">${esc(p.where)}</p>
<p class="lede">${esc(t.text)}</p>
<p><a class="cta" href="${BASE}${p.app}">See it on the food map</a></p>
${dishes.length ? `<h2>Dishes from here</h2><dl>${dishes.map((d) => `<dt>${dishLink(d)}</dt><dd>${esc(about(d))}</dd>`).join('')}</dl>` : ''}
${t.more?.length ? `<h2>Good to know</h2>${t.more.map(([k, v]) => `<h3>${esc(k)}</h3><p>${esc(noDrawing(v))}</p>`).join('')}` : ''}
<h2>More places in ${esc(region)}</h2>${list(places.filter((x) => x.code === p.code && x !== p).map(placeLink))}
${t.src?.length ? `<h2>Sources</h2>${list(t.src.map(([l, href]) => `<a href="${esc(href)}" rel="noopener">${esc(l)}</a>`))}` : ''}
</article>`, { kicker: p.where, title: p.name, sub: p.about, scene, pictures: dishes.flatMap(drawing).slice(0, 1) });
}
const total = regions.reduce((n, r) => n + r.dishes.length, 0);
page('dishes/', `All ${total} regional dishes of Italy`, `${total} Italian dishes, region by region, each with where it comes from and what to drink with it.`, [['dishes/', 'All dishes']],
  `<h1>Dishes of Italy, region by region</h1>${regions.map((r) => `<h2><a href="${BASE}region/${regionSlug(r.region)}/">${esc(regionName(r.region))}</a></h2>${list(r.dishes.map(dishLink))}`).join('')}`);
urls.push('drinks/', 'seasons/');
// podgląd linku strony głównej; znaczniki og: są w index.html
pictures.push({ file: join(dist, 'og.png'), kicker: `${total} dishes, ${regions.length} regions`, title: 'What Italy eats', sub: 'Regional dishes on the map', pictures: ['pizza-napoletana', 'tiramisu', 'carbonara'].flatMap(drawingOf) });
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
