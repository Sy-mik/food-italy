// Slajdy karuzeli na kanał (docs/PLAN-MIEJSCA.md, krok 5): domyślnie 4:5 (1080×1350), na żądanie 3:4 (1080×1440),
// teksty domyślnie z pól `en` (na żądanie `pl`). Ustawienia z adresu strony: ?ratio=4:5|3:4&lang=en|pl, a stopka marki
// z ?brand=…&handle=…&tagline=… (dev/brand-footer.ts); adres składa scripts/export-carousel.mjs z flag.
// Slajd 1: cała plansza okolicy z numerami miejsc i legendą. Dalej po jednym zbliżeniu na każde miejsce z planszy:
// przybliżony fragment, nazwa i jeden konkret (`tip`, a bez niego pierwszy fakt z `facts`). Eksport: npm run export:carousel <okolica>
// (scripts/export-carousel.mjs), który przerywa się, gdy treść wychodzi poza strefę bezpieczną (.frame).
// Plansza powstaje raz, w jednym obrocie, w którym widać wszystkie jej miejsca; piksele kopiujemy na płótna slajdów
// i planszę niszczymy. Skala tylko całkowita: zbliżenie k razy (image-rendering: pixelated), a cała plansza, większa niż
// slajd, zmniejszona dokładnie k razy (każdy piksel slajdu to jeden piksel planszy z bloku k × k, bez interpolacji).
import { createBoard, engine, type Board, type City } from '../src/explainers/capitals/engine';
import { areaById } from '../src/areas';
import { BOARDS, areaCity } from '../src/explainers/areas/boards';
import type { Spot } from '../src/schema';
import { brandFooter } from './brand-footer';

type Lang = 'en' | 'pl';
/** proporcje slajdu: wysokość przy szerokości 1080 */
export const RATIOS = { '4:5': 1350, '3:4': 1440 } as const;
type Ratio = keyof typeof RATIOS;

/** wymiary obszaru na planszę w strefie bezpiecznej przy 3:4 (px slajdu; zbliżenie ma jeszcze ramkę 3 px);
 *  niższy slajd (4:5) odejmuje różnicę wysokości od wysokości planszy i zbliżenia */
export const MAP_W = 936, MAP_H = 560, ZOOM_W = 924, ZOOM_H = 620;
/** najwyżej tyle pikseli slajdu na piksel planszy w zbliżeniu (jak największe przybliżenie widoku planszy, docs/WIDOK-PLANSZY.md) */
const ZOOM_MAX = 4;
/** margines wokół miejsca w zbliżeniu, w pikselach planszy */
const PAD = 24;
/** najmniejsza odległość środków numerów na planszy (px slajdu); bliższe są rozsuwane, a kreska wskazuje prawdziwe miejsce */
const MARK_GAP = 64;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const frames = (n: number) => new Promise<void>((ok) => { const f = () => (n-- <= 0 ? ok() : requestAnimationFrame(f)); f(); });

/** Stałe napisy slajdów w obu językach. */
const T = {
  en: { tip: 'From the author', map: 'Map to save', of: 'of', north: 'North' },
  pl: { tip: 'Od autora', map: 'Mapa do zapisania', of: 'z', north: 'Północ' },
} as const;

/** Jeden konkret na slajd zbliżenia: uwaga autora, a bez niej pierwszy fakt. Brak obu przerywa eksport (nic nie dopisujemy). */
export function spotLine(s: Spot, lang: Lang = 'en'): { label: string; text: string } {
  if (s.tip?.[lang].trim()) return { label: T[lang].tip, text: s.tip[lang] };
  const f = s.facts.find((x) => x.value[lang].trim());
  if (!f) throw new Error(`Miejsce ${s.id} nie ma ani "tip", ani faktu z tekstem ${lang}: nie ma czego dać na slajd`);
  return { label: f.label[lang], text: f.value[lang] };
}

/** Punkt miejsca na płótnie planszy: środek jego prostokąta, a gdy tam stoi coś innego, najbliższy piksel tego miejsca. */
export function anchor(b: Board, cv: HTMLCanvasElement, tag: number): [number, number] {
  const [x0, y0, x1, y1] = b.tagBounds(tag)!, r = cv.getBoundingClientRect(), k = r.width / cv.width;
  const at = (x: number, y: number) => b.tagAt(r.left + (x + 0.5) * k, r.top + (y + 0.5) * k) === tag;
  const cx = Math.round((x0 + x1) / 2), cy = Math.round((y0 + y1) / 2);
  for (let d = 0; d <= Math.max(x1 - x0, y1 - y0); d += 2)
    for (let dy = -d; dy <= d; dy += 2) for (let dx = -d; dx <= d; dx += 2)
      if ((Math.abs(dx) === d || Math.abs(dy) === d) && at(cx + dx, cy + dy)) return [cx + dx, cy + dy];
  return [cx, cy];
}

/** Fragment płótna [x, y, w, h] jako nowe płótno (poza płótnem przezroczyste, czyli papier slajdu). */
export function crop(src: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(src, -x, -y);
  return c;
}

/** Zmniejszenie dokładnie k razy: piksel ze środka każdego bloku k × k (najbliższy sąsiad, bez mieszania kolorów). */
export function shrink(src: HTMLCanvasElement, k: number) {
  const w = Math.floor(src.width / k), h = Math.floor(src.height / k), o = (k - 1) >> 1;
  const a = new Uint32Array(src.getContext('2d')!.getImageData(0, 0, src.width, src.height).data.buffer);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!, im = g.createImageData(w, h), b = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b[y * w + x] = a[(y * k + o) * src.width + x * k + o];
  g.putImageData(im, 0, 0);
  return c;
}

/** Numery na planszy: krążki rozsunięte, gdy stoją za blisko; kreska od krążka do prawdziwego miejsca. */
export function marks(pts: { n: number; x: number; y: number; lift?: number }[], w: number, h: number) {
  // lift: krążek nad miejscem zamiast na nim (zbliżenie: nie zasłania budowli), z kreską w dół
  // przy górnej krawędzi kadru krążek idzie pod miejsce
  const m = pts.map((p) => ({ ...p, mx: p.x, my: p.lift && p.y - p.lift < 30 ? p.y + p.lift : p.y - (p.lift ?? 0) }));
  for (let it = 0; it < 60; it++) for (let i = 0; i < m.length; i++) for (let j = 0; j < i; j++) {
    const a = m[i], b = m[j], dx = a.mx - b.mx, dy = a.my - b.my, d = Math.hypot(dx, dy) || 1;
    if (d >= MARK_GAP) continue;
    const s = (MARK_GAP - d) / 2, ux = d > 1 ? dx / d : 0, uy = d > 1 ? dy / d : 1;
    a.mx += ux * s; a.my += uy * s; b.mx -= ux * s; b.my -= uy * s;
  }
  const R = 30;
  for (const p of m) { p.mx = Math.max(R, Math.min(w - R, p.mx)); p.my = Math.max(R, Math.min(h - R, p.my)); }
  const lines = m.filter((p) => Math.hypot(p.mx - p.x, p.my - p.y) > 6)
    .map((p) => `<line x1="${p.x}" y1="${p.y}" x2="${p.mx}" y2="${p.my}"/><circle cx="${p.x}" cy="${p.y}" r="5"/>`).join('');
  return `<svg class="leaders" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${lines}</svg>`
    + m.map((p) => `<span class="mark" style="left:${p.mx}px;top:${p.my}px">${p.n}</span>`).join('');
}

/** Igła kompasu: północ planszy (City.north) w danym obrocie, tym samym rzutem co kompas silnika. */
export function compass(north: [number, number], rot: number, label: string) {
  let [vx, vy] = north;
  for (let k = 0; k < (rot & 3); k++) [vx, vy] = [-vy, vx];
  const deg = (Math.atan2((vx - vy) * 2, -(vx + vy)) * 180) / Math.PI;
  return `<span class="compass" aria-label="${label}"><svg viewBox="-20 -20 40 40" style="transform:rotate(${deg.toFixed(1)}deg)"><path d="M0-17 6 2H-6Z" class="n"/><path d="M0 17 6 2H-6Z"/></svg><b>N</b></span>`;
}

type MakeBoard = (cv: HTMLCanvasElement, city: City, opts: { rotation?: number; noLabel?: boolean; clear?: boolean }) => Board;
/** Plansza zbudowana raz, w pierwszym obrocie (od `want`, bez niego od 0 do 3), w którym widać wszystkie miejsca `need`
 *  (numery tagów): piksele całego płótna, punkty i prostokąty wszystkich tagów miasta (null, gdy tagu nie widać) i prostokąt
 *  samej planszy. Płótno robocze stoi w naturalnej wielkości poza kadrem (tagAt liczy piksele z jego prostokąta na stronie),
 *  a planszę po skopiowaniu pikseli niszczymy. `name`: nazwa planszy w komunikacie błędu. */
export async function snapBoard(make: MakeBoard, city: City, need: number[], want: number | undefined, name: string) {
  const work = document.createElement('div');
  work.className = 'work';
  const cv = document.createElement('canvas');
  work.append(cv); document.body.append(work);
  // pierwszy obrót, w którym widać wszystkie miejsca planszy (Mondello: 1, bo w startowym zachód stoi za Monte Gallo)
  let board: Board | null = null, rot = want ?? 0;
  for (; rot < (want ?? 3) + 1; rot++) {
    board = make(cv, city, { rotation: rot, noLabel: true, clear: true });
    if (need.every((t) => board!.tagBounds(t))) break;
    board.destroy(); board = null;
  }
  if (!board) { work.remove(); throw new Error(want === undefined ? `Na planszy ${name} żaden obrót nie pokazuje wszystkich miejsc naraz` : `Na planszy ${name} w obrocie ${want} nie widać wszystkich miejsc`); }
  board.setQuiet(true);
  cv.style.width = `${cv.width}px`;
  await frames(3);
  const b = board;
  const boxes = city.tags.map((_, i) => b.tagBounds(i + 1));
  const pts = city.tags.map((_, i) => (boxes[i] ? anchor(b, cv, i + 1) : ([0, 0] as [number, number])));
  const bounds = b.bounds();
  const snap = crop(cv, 0, 0, cv.width, cv.height);
  b.destroy(); work.remove();
  return { rot, pts, boxes, bounds, snap };
}

/** Cała plansza (prostokąt `bounds` płótna `snap`) zmniejszona o najmniejszą całkowitą krotność, przy której mieści się
 *  w w × h pikseli slajdu; `at` przelicza punkt planszy na piksel tego obrazu. */
export function wholeBoard(snap: HTMLCanvasElement, [bx0, by0, bx1, by1]: number[], w: number, h: number) {
  const bw = bx1 - bx0, bh = by1 - by0, k = Math.max(1, Math.ceil(bw / w), Math.ceil(bh / h));
  const small = shrink(crop(snap, bx0, by0, bw, bh), k);
  return { small, k, at: ([x, y]: number[]) => ({ x: Math.round((x - bx0) / k), y: Math.round((y - by0) / k) }) };
}

/** Zbliżenie na prostokąt miejsca `box` z marginesem PAD: największe całkowite przybliżenie z (do ZOOM_MAX), przy którym
 *  mieści się w ZOOM_W × zoomH pikseli slajdu, kadr cw × ch pikseli planszy z rogiem (cx, cy). */
export function zoomOn(snap: HTMLCanvasElement, [x0, y0, x1, y1]: number[], [bx0, by0, bx1, by1]: number[], zoomH: number) {
  const w = x1 - x0 + 2 * PAD, h = y1 - y0 + 2 * PAD;
  let z = ZOOM_MAX;
  while (z > 1 && (w * z > ZOOM_W || h * z > zoomH)) z--;
  const cw = Math.floor(ZOOM_W / z), ch = Math.floor(zoomH / z);
  // kadr na środku miejsca, ale przesunięty do wnętrza planszy, gdy wychodziłby za nią (mniej pustego papieru)
  const fit = (c: number, len: number, lo: number, hi: number) => (hi - lo <= len ? Math.round((lo + hi - len) / 2) : Math.max(lo, Math.min(hi - len, c)));
  const cx = fit(Math.round((x0 + x1) / 2 - cw / 2), cw, bx0, bx1), cy = fit(Math.round((y0 + y1) / 2 - ch / 2), ch, by0, by1);
  return { z, cw, ch, cx, cy, cv: crop(snap, cx, cy, cw, ch) };
}

const CREDIT = {
  en: {
    osm: 'Map data © OpenStreetMap contributors, ODbL 1.0.',
    'osm+terrain': 'Map data © OpenStreetMap contributors, ODbL 1.0. Elevation: Terrain Tiles (SRTM, U.S. Geological Survey; ETOPO1, NOAA; EU-DEM, Copernicus, European Union).',
  },
  pl: {
    osm: 'Dane mapy © współtwórcy OpenStreetMap, ODbL 1.0.',
    'osm+terrain': 'Dane mapy © współtwórcy OpenStreetMap, ODbL 1.0. Wysokości: Terrain Tiles (SRTM, U.S. Geological Survey; ETOPO1, NOAA; EU-DEM, Copernicus, Unia Europejska).',
  },
} as const;

/** Proporcje i język z adresu strony (?ratio=4:5|3:4&lang=en|pl); bez nich 4:5 i angielski. */
function pageOptions(search = location.search): { ratio: Ratio; lang: Lang } {
  const q = new URLSearchParams(search), ratio = q.get('ratio') ?? '4:5', lang = q.get('lang') ?? 'en';
  if (!(ratio in RATIOS)) throw new Error(`Nieznane proporcje ${ratio}: dostępne ${Object.keys(RATIOS).join(', ')}`);
  if (lang !== 'en' && lang !== 'pl') throw new Error(`Nieznany język ${lang}: dostępne en, pl`);
  return { ratio: ratio as Ratio, lang };
}

/** Buduje slajdy karuzeli okolicy `areaId` w #slides i ustawia body[data-ready] (albo body[data-error] z opisem błędu).
 *  `rotation`: obrót planszy 0–3 (liczba obrotów przyciskiem ROTATE); domyślnie pierwszy, w którym widać wszystkie miejsca. */
export async function renderCarousel(areaId: string, opts: { rotation?: number } = {}) {
  try {
    await build(areaId, opts.rotation, pageOptions());
    document.body.dataset.ready = '1';
  } catch (e) {
    document.body.dataset.error = e instanceof Error ? e.message : String(e);
    throw e;
  }
}

async function build(areaId: string, want: number | undefined, { ratio, lang }: { ratio: Ratio; lang: Lang }) {
  document.documentElement.lang = lang;
  document.body.dataset.ratio = ratio.replace(':', 'x');
  const cut = RATIOS['3:4'] - RATIOS[ratio], mapH = MAP_H - cut, zoomH = ZOOM_H - cut;
  const area = areaById(areaId);
  if (!area) throw new Error(`Nie ma okolicy ${areaId} w data/areas`);
  const def = area.board ? BOARDS[area.board] : undefined;
  if (!def) throw new Error(`Okolica ${areaId} nie ma planszy (pole "board")`);
  const spots = def.spots.map((id) => area.spots.find((s) => s.id === id)!).filter(Boolean);
  const lines = spots.map((s) => spotLine(s, lang));
  const city = areaCity(area, def);
  // plansza z własnym światem dostaje własną instancję silnika, jak w src/explainers/areas/index.ts
  const wd = def.world, og = wd?.origin ?? 0;
  const make = wd ? engine({ side: wd.side, sideY: wd.sideY, origin: typeof og === 'number' ? og : 0, pad: typeof og === 'number' ? undefined : og, plots: false, top: wd.top, zmax: wd.zmax }).createBoard : createBoard;

  const { rot, pts, boxes, bounds, snap } = await snapBoard(make, city, city.tags.map((_, i) => i + 1), want, def.id);

  const head = (kicker: string) => `<p class="kicker">${esc(kicker)}</p>`;
  const credit = def.credit ? `<p class="credit">${CREDIT[lang][def.credit]}</p>` : '';

  // ---------- slajd 1: cała plansza ----------
  const { small, at } = wholeBoard(snap, bounds, MAP_W, mapH);
  const mapPts = pts.map((p, i) => ({ n: i + 1, ...at(p) }));
  const map = `${head(T[lang].map)}
    <h1>${esc(area.name[lang])}</h1>
    <figure class="board board-map" style="width:${small.width}px;height:${small.height}px">
      <span class="canvas" data-canvas="map"></span>${marks(mapPts, small.width, small.height)}${def.north ? compass(def.north, rot, T[lang].north) : ''}
    </figure>
    <ol class="legend">${spots.map((s, i) => `<li><span class="num">${i + 1}</span>${esc(s.name[lang])}</li>`).join('')}</ol>
    ${credit}`;

  // ---------- slajdy 2…: zbliżenie na każde miejsce ----------
  const zooms = spots.map((s, i) => {
    const { z, cv, cw, ch, cx, cy } = zoomOn(snap, boxes[i]!, bounds, zoomH);
    const [px, py] = pts[i];
    return {
      z, cv,
      html: `${head(`${area.name[lang]} · ${i + 1} ${T[lang].of} ${spots.length}`)}
        <h1 class="h-spot"><span class="num">${i + 1}</span>${esc(s.name[lang])}</h1>
        <figure class="board board-zoom" style="width:${cw * z}px;height:${ch * z}px">
          <span class="canvas" data-canvas="zoom"></span>${marks([{ n: i + 1, x: (px - cx) * z, y: (py - cy) * z, lift: 64 }], cw * z, ch * z)}
        </figure>
        <div class="fact"><p class="fact-k">${esc(lines[i].label)}</p><p class="fact-v">${esc(lines[i].text)}</p></div>
        ${credit}`,
    };
  });

  const slides = [map, ...zooms.map((x) => x.html)];
  const root = document.getElementById('slides')!;
  const foot = brandFooter();
  root.innerHTML = slides.map((s, i) => `<section class="slide" data-n="${i + 1}"><div class="frame">${s}</div>${foot}</section>`).join('');
  const sec = root.querySelectorAll<HTMLElement>('.slide');
  const put = (el: HTMLElement, c: HTMLCanvasElement, z: number) => {
    c.style.width = `${c.width * z}px`; c.style.height = `${c.height * z}px`;
    el.querySelector('[data-canvas]')!.replaceWith(c);
  };
  put(sec[0], small, 1);
  zooms.forEach((x, i) => put(sec[i + 1], x.cv, x.z));
}
