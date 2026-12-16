// Karuzela stolicy z planszy voxel (B-113, M1 w Q-003): jedna strona dla każdego miasta z CITIES
// (src/explainers/capitals/cities), wybór z adresu ?of=<miasto>, który składa scripts/export-carousel.mjs z nazwy
// city-<miasto>: npm run export:carousel -- city-milano.
//  - slajd 1: cała plansza z numerami pól z daniami, legenda i kompas;
//  - po slajdzie na każde pole z daniem (tag z `dishes`, bez ukrytych `chip: false`, w kolejności z danych miasta):
//    zbliżenie na pole, jego nazwa i jedno danie z pola z nazwą i opisem z bazy (pierwsze danie pola, którego nie było
//    na wcześniejszym polu; gdy wszystkie już były, pierwsze), źródło opisu;
//  - ostatni slajd: pytanie do odbiorców i dania z karuzeli.
// Kilka miast przez „-” (?of=milano-napoli-firenze, npm run export:carousel -- city-milano-napoli-firenze) to seria
// „Eat like a local” (szablon S2): po jednym slajdzie na miasto w tym samym układzie (region, tytuł z nazwą miasta z danych,
// cała plansza, pierwsze 4 dania z listy miasta `dishes`) i pytanie na końcu.
// Plansza z tego samego silnika co w aplikacji (engineFor: miasta z własnym światem, np. Neapol, mają własną instancję),
// w obrocie 0, a gdy w nim nie widać któregoś pola z daniem, w pierwszym, w którym widać wszystkie. Skala tylko całkowita:
// cała plansza zmniejszona dokładnie k razy, zbliżenie powiększone k razy (dev/carousel-kit.ts). Silnik rysuje na Canvas 2D
// (bez WebGL), więc w Chrome bez okna plansza wygląda jak w przeglądarce. Dopisane są tylko tytuły slajdów i pytania.
import '../src/tokens.css';
import './carousel.css';
import './module-carousel.css';
import { CITIES } from '../src/explainers/capitals/cities';
import { engineFor, type City } from '../src/explainers/capitals/engine';
import { CAPITAL_OF_REGION } from '../src/explainers/capitals/members';
import { regionName } from '../src/strings';
import { MAP_W, RATIOS, ZOOM_H, compass, marks, snapBoard, wholeBoard, zoomOn } from './carousel-kit';
import { esc, renderModuleCarousel, slot } from './module-carousel';
import { dishBlock, dishGrid, dishOf, sourceLine, type DishEn } from './dish-slide';

/** id stolicy → nazwa regionu po angielsku (src/strings.ts) */
const REGION_OF: Record<string, string> = Object.fromEntries(Object.entries(CAPITAL_OF_REGION).map(([code, c]) => [c, regionName(code)]));
const shortName = (name: string) => name.split(' · ')[0];
/** płótno w skali całkowitej z (image-rendering: pixelated w dev/carousel.css) */
const sized = (c: HTMLCanvasElement, z: number) => { c.style.width = `${c.width * z}px`; c.style.height = `${c.height * z}px`; return c; };
/** wysokość całej planszy przy 3:4 (px slajdu; 4:5 odejmuje różnicę wysokości): na slajdzie 1 nad legendą (do 5 rzędów),
 *  w serii nad czterema daniami; standardowa plansza (ok. 900 × 520 px) mieści się wtedy w skali 1 */
const COVER_MAP_H = 680, SERIES_MAP_H = 630;
/** zbliżenie o tyle niższe niż w karuzelach okolic: pod nim stoi danie z dwuwierszową nazwą i opisem (Bologna, acetaia) */
const ZOOM_LESS = 50;
/** miniatura planszy na pytaniu na końcu serii (px slajdu) */
const THUMB_W = 330, THUMB_H = 200;

/** Róg obrazu planszy, w którym kompas (ok. 60 × 84 px) zasłania najmniej pikseli planszy: domyślnie lewy dolny, jak
 *  w karuzelach okolic, ale w niektórych miastach stoi tam działka (np. Neapol). */
function emptyCorner(c: HTMLCanvasElement): 'bl' | 'tl' | 'br' | 'tr' {
  const g = c.getContext('2d')!, w = Math.min(64, c.width), h = Math.min(88, c.height);
  const count = (x: number, y: number) => { const a = g.getImageData(x, y, w, h).data; let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i]) n++; return n; };
  const all = { bl: count(0, c.height - h), tl: count(0, 0), br: count(c.width - w, c.height - h), tr: count(c.width - w, 0) };
  return (Object.keys(all) as (keyof typeof all)[]).reduce((a, b) => (all[b] < all[a] ? b : a));
}

/** Karuzela jednego miasta (M1). `cut`: o ile slajd jest niższy niż 3:4 (4:5: 90 px). */
async function cityCarousel(city: City, cut: number) {
  const region = REGION_OF[city.id];
  const fields = city.tags.flatMap((t, i) => (t.dishes?.length && t.chip !== false ? [{ t, tag: i + 1 }] : []));
  if (!fields.length) throw new Error(`Plansza ${city.id} nie ma pól z daniami`);
  const used = new Set<string>();
  const picks: DishEn[] = fields.map(({ t }) => {
    const id = t.dishes!.find((d) => !used.has(d)) ?? t.dishes![0];
    used.add(id);
    return dishOf(id);
  });
  const { rot, pts, boxes, bounds, snap } = await snapBoard(engineFor(city).createBoard, city, fields.map((f) => f.tag), undefined, city.id);
  const n = fields.length, nodes: Record<string, Node> = {};

  const { small, at } = wholeBoard(snap, bounds, MAP_W, COVER_MAP_H - cut);
  nodes.map = sized(small, 1);
  const cover = `<p class="kicker">Food capital · ${esc(region)}</p>
    <h1>${esc(city.name)}</h1>
    <figure class="board board-map cmp-${emptyCorner(small)}" style="width:${small.width}px;height:${small.height}px">
      ${slot('map')}${marks(fields.map((f, i) => ({ n: i + 1, ...at(pts[f.tag - 1]) })), small.width, small.height)}${compass(city.north ?? [-1, 0], rot, 'North')}
    </figure>
    <ol class="legend">${fields.map((f, i) => `<li><span class="num">${i + 1}</span>${esc(shortName(f.t.name))}</li>`).join('')}</ol>`;

  const zooms = fields.map((f, i) => {
    const { z, cv, cw, ch, cx, cy } = zoomOn(snap, boxes[f.tag - 1]!, bounds, ZOOM_H - ZOOM_LESS - cut);
    const [px, py] = pts[f.tag - 1];
    nodes[`zoom-${i}`] = sized(cv, z);
    return `<p class="kicker">${esc(city.name)} · ${i + 1} of ${n}</p>
      <h1 class="h-spot"><span class="num">${i + 1}</span>${esc(shortName(f.t.name))}</h1>
      <figure class="board board-zoom" style="width:${cw * z}px;height:${ch * z}px">
        ${slot(`zoom-${i}`)}${marks([{ n: i + 1, x: (px - cx) * z, y: (py - cy) * z, lift: 64 }], cw * z, ch * z)}
      </figure>
      ${dishBlock(picks[i])}
      ${sourceLine([picks[i]])}`;
  });

  const all = [...new Map(picks.map((d) => [d.id, d])).values()];
  const ask = `<p class="kicker">${esc(city.name)} · ${all.length} dishes</p>
    <h1>Which one would you <em>try first?</em></h1>
    ${dishGrid(all)}`;
  return { slides: [cover, ...zooms, ask], nodes };
}

/** Seria „Eat like a local” (S2): po slajdzie na miasto i pytanie na końcu. */
async function series(cities: City[], cut: number) {
  const nodes: Record<string, Node> = {};
  const slides: string[] = [];
  for (const [i, city] of cities.entries()) {
    const ds = city.dishes.slice(0, 4).map(dishOf);
    if (ds.length < 4) throw new Error(`Miasto ${city.id} ma mniej niż 4 dania na liście (dishes)`);
    const { rot, bounds, snap } = await snapBoard(engineFor(city).createBoard, city, [], undefined, city.id);
    const { small } = wholeBoard(snap, bounds, MAP_W, SERIES_MAP_H - cut);
    nodes[`map-${i}`] = sized(small, 1);
    nodes[`thumb-${i}`] = sized(wholeBoard(snap, bounds, THUMB_W, THUMB_H).small, 1);
    // plansza w polu stałej wysokości: tytuł i dania stoją na każdym slajdzie serii w tym samym miejscu
    slides.push(`<p class="kicker">${esc(REGION_OF[city.id])} · ${i + 1} of ${cities.length}</p>
      <h1 class="series-h">Eat like a local: <em>${esc(city.name)}</em></h1>
      <div class="series-map" style="height:${SERIES_MAP_H - cut}px"><figure class="board board-map cmp-${emptyCorner(small)}" style="width:${small.width}px;height:${small.height}px">${slot(`map-${i}`)}${compass(city.north ?? [-1, 0], rot, 'North')}</figure></div>
      ${dishGrid(ds)}
      ${sourceLine(ds)}`);
  }
  slides.push(`<p class="kicker">Eat like a local · ${cities.length} cities</p>
    <h1>Which city would you <em>eat in first?</em></h1>
    <ol class="series-ask">${cities.map((c, i) => `<li>${slot(`thumb-${i}`, 'series-thumb')}<span class="num">${i + 1}</span><span>${esc(c.name)}<small>${esc(REGION_OF[c.id])}</small></span></li>`).join('')}</ol>`);
  return { slides, nodes };
}

renderModuleCarousel(async () => {
  const ids = (new URLSearchParams(location.search).get('of') ?? '').split('-').filter(Boolean);
  const known = Object.keys(CITIES);
  if (!ids.length) throw new Error(`Podaj miasto: npm run export:carousel -- city-<miasto>, np. city-milano (dostępne: ${known.join(', ')})`);
  const bad = ids.filter((id) => !known.includes(id));
  if (bad.length) throw new Error(`Nie ma miasta ${bad.join(', ')} w CITIES (dostępne: ${known.join(', ')})`);
  const cities = ids.map((id) => (CITIES as Record<string, City>)[id]);
  const cut = RATIOS['3:4'] - (document.body.dataset.ratio === '3x4' ? RATIOS['3:4'] : RATIOS['4:5']);
  return cities.length === 1 ? cityCarousel(cities[0], cut) : series(cities, cut);
});
