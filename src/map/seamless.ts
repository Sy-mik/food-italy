// Pilot płynnego przybliżania (B-079, krok 1 kierunku B-078; badanie R-001): spód mapy z papieru regionu, czyli
// płycizna, wybrzeże i arkusze wysokości z regions/data/<region>.flat.json, narysowany w kamerze mapy Włoch (g.viewport,
// d3-zoom) i przenikany samym kryciem, gdy mapa przybliża się do regionu. Najpierw Sardynia, od B-095 Kalabria, od B-103 Basilicata, Apulia, Kampania i Molise, od B-104 Lacjum, Abruzja, Umbria i Toskania, od B-105 Liguria, Piemont i Lombardia, od B-106 Emilia-Romania i Wenecja Euganejska, od B-126 Dolina Aosty, Trydent-Górna Adyga i Friuli-Wenecja Julijska, od B-127 Marche:
// jeden egzemplarz na region (createSeamless), regiony i ich dane wymienia SEAMLESS_REGIONS w main.ts. Bez winiet, podpisów, ramy, tytułu i szpilek:
// znaki, nazwy i wioski mapy kraju zostają nad nim, a kliknięcia przechodzą do regionu i prowincji pod spodem.
// Domyślnie włączony od B-094 (D-033), wyłącza go ?seamless=off (demo('seamless') w src/demo-flags.ts); main.ts wczytuje
// ten moduł i dane regionu leniwie (import()), dopiero gdy region jest w środku gestu albo kadru i przybliżenie przekroczy
// ×1,8 (seamlessZoom); każdy region osobno.
// Wyniki pomiarów: docs/WIDOK-PLANSZY.md.
//
// Dopasowanie: mapa z papieru ma georeferencję (regions/flat/index.ts, metrics): punkt (długość, szerokość) → km wokół
// `center` = [szerokość, długość], KM_LON = 111,32·cos(szerokość środka), KM_LAT = 110,99, y w dół. Tu odwrotnie: każdy
// wierzchołek z km do (długość, szerokość), potem projekcją mapy kraju. Planszę trzeba obrócić (zbieżność południków
// stożkowej konforemnej: Sardynia ok. 2,3°, Kalabria ok. 2,6° w drugą stronę), a jej układ km nie jest konforemny, więc
// wierzchołki liczymy dokładnie, zamiast jednej macierzy (różnica do najlepszej macierzy do 0,9 km).
//
// Region z sąsiadami (B-095, Kalabria; mapa z papieru ma pole `region`): mapa z papieru pokazuje też ląd sąsiadów
// (Basilicata, Sycylia), więc cały spód jest przycięty maską z src/map/clip/<region>.json (scripts/seamless-clip.mjs):
// ląd regionu z granic ISTAT mapy kraju i jego morze przybrzeżne. Granica lądowa to ten sam łuk, który rysuje mapa kraju.
//
// Dwa sposoby rysowania, do porównania pomiarem:
//  - 'svg' (domyślnie): przeliczone ścieżki w SVG mapy; cienie arkuszy to przesunięte ciemne kopie (bez feDropShadow,
//    który w WebKit liczy się programowo);
//  - 'img' (?seamless=img): ten sam spód z miękkimi cieniami narysowany raz na Canvas 2D (Path2D, shadowBlur), zapisany
//    jako PNG i wstawiony jako <image> z najlepszą macierzą (przesunięcie, skala, obrót).
// Kolory arkuszy, płycizny i cienia przepisane z regions/flat/flat.css (.fm .p0–.p4, .shallow) i filtra fm-paper (index.ts).
//
// Po pilocie (B-085): razem z regionem ISTAT gasną jego granice prowincji i cień lądu mapy kraju (main.ts rysuje je
// osobno dla Sardynii, w grupach `under`), a kolor warstwy, który region pokazuje wypełnieniem (paszport, nitka,
// przygaszenie przy wybranym innym regionie), kładzie się półprzezroczyście nad spodem (path.seamless-tint, style.css).
//
// Krok 2 (B-086, D-021): voxelowe ikony mapy kraju w regionie (herb stolicy, wioski z pieczątkami i nazwami, klocki
// ?demo=blocks, szlaki do wiosek) gasną tą samą krzywą co region (klasa .seamless-under z data-seamless="<kod regionu>",
// reguły z underCss niżej), a na ich miejscu
// w tej samej kamerze stoją papierowe naklejki z winietami mapy z papieru (sticker() z art.ts, te same rysunki co na
// planszy), w jej położeniu (miejsca z PLOT_WHERE przesunięte o `off` km jak w regions/flat/index.ts, layoutOf) i jej
// wielkości (winieta szeroka na 26 km), więc rosną z przybliżeniem. Poza fokusem bez podpisów, dań i pieczątek stolicy.
// Kliknięcie otwiera planszę stolicy na tym miejscu (np. #explainer/capitals/cagliari/<miejsce>), winieta miasta samą
// planszę, jak stolica. Kliknięcia przechodzą z ikon na naklejki przy kryciu spodu SWAP (wtedy jedne i drugie są
// równie widoczne), a przy pełnym kryciu ikon nie ma (visibility: hidden).
//
// Fokus regionu (B-131, D-052; main.ts, enterFocus): kliknięty region dostaje kamerę z przybliżeniem co najmniej FADE_K1,
// a pozostałe regiony z mapą z papieru są wyłączone (zoom(k, inView, off): bez spodu i naklejek, region ISTAT, jego granice
// prowincji, cień i herb jak bez pilota), więc w kadrze rysuje się jeden spód. Naklejki regionu z fokusem dostają podpisy
// z nazwami miejsc jak na mapie z papieru (focus(), klasa .seamless-focused), a od B-223 także krążki dań na karteczkach
// (osobny przycisk: karta dania) i miejsca w stolicy (szlak pieczątek albo lupa miasta; układ i rysunek z flat/marks.ts).
import type { GeoProjection } from 'd3-geo';
import '../explainers/capitals/regions/flat/flat.css';
import { sticker } from '../explainers/capitals/regions/flat/art';
import { esc, insetSvg, label, layoutOf, metrics, stampSvg, trailStamp } from '../explainers/capitals/regions/flat/marks';
import type { TagInfo } from '../explainers/capitals/engine';
import type { FlatRegion } from '../explainers/capitals/regions/flat/region';
import { unfilter } from '../explainers/capitals/regions/flat/unfilter';
import type { CutoutMsg } from '../explainers/capitals/regions/flat/dio.worker';
import { dishes } from '../data';
import { regionName } from '../strings';
import { HQ, SMALL_ICONS } from '../demo-flags';
import { createPlaceIcons, iconsOf, settleNames } from './place-icons';
import type { createRaster as CreateRaster } from './raster';

/** krycie spodu: 0 przy FADE_K0 (próg prowincji mapy kraju), 1 przy FADE_K1 (region mniej więcej wypełnia ekran), liniowo po log k */
export const FADE_K0 = 2.2, FADE_K1 = 4;
const NS = 'http://www.w3.org/2000/svg';
const COLOR = { shallow: '#6aa6b6', sheets: ['#f0e1b6', '#dcd59c', '#bcbf7f', '#9ca566', '#7f8e52', '#66753f'], shadow: '#1d1208' };
/** cień arkusza (filtr fm-paper w regions/flat/index.ts): przesunięcie w km; bez rozmycia, więc słabszy */
const SHADOW = { dx: 0.35, dy: 0.55, opacity: 0.32 };
/** płycizna: obwódka wybrzeża szeroka na 7 km (index.ts, path.shallow) */
const SHALLOW_KM = 7;
/** rzadsze wierzchołki (km) płycizny i cieni w wariancie 'svg' */
const SHALLOW_TOL = 1, SHADOW_TOL = 0.8;
/** bitmapa ('img'): pikseli na km, w granicach płótna Safari na iOS (bok 4096, 16,7 Mpx) */
const IMG_PPK = 10;
/** diorama: zapas wokół mapy na warstwy morza (26 km od brzegu i cień) i najwięcej pikseli bitmapy na km */
const DIO_PAD = 32, DIO_PPK = Math.min(12, 6 * (window.devicePixelRatio || 1));
/** ?hq: region, który przy pełnym kryciu spodu dostaje nazwy, dania i ozdoby planszy bez fokusu */
const HQ_RICH = '15';
/** ?hq: obraz spodu się nie udał, więc następne wczytanie regionu rysuje ścieżki SVG */
let rasterOff = false;
let createRaster: typeof CreateRaster;
/** kod ?hq (raster.ts) tylko z flagą; przed createSeamless */
export async function loadExtras() { if (HQ) ({ createRaster } = await import('./raster')); }
/** krycie spodu, od którego kliknięcia idą do naklejek, a nie do gasnących ikon (spód p, ikony 1 − p²: równo przy ok. 0,62) */
const SWAP = 0.6;
/** najmniejszy obszar trafienia naklejki na ekranie (px), gdy sama winieta jest mniejsza (telefon przy małym przybliżeniu) */
const HIT_PX = 44;
/** to samo dla krążka dania na karteczce */
const PUCK_PX = 32;
/** po tylu ms bez kroku zoomu (albo przesunięcia) winiety naklejek znów się ruszają (B-087, .seamless-moving w style.css) */
const MOVING_MS = 200;
/** naklejka dalej od swojego miejsca niż tyle szerokości winiety dostaje linię do miejsca (Kalabria: Pizzo 40 km,
 *  Tropea 35, Spilinga 31 przy winiecie 24 km; Rossano 28 i Reggio 26 bez) */
const LEAD_VIG = 1.2;
/** podpis naklejki w fokusie (B-131): znika, gdy jego czcionka (5 km, jak .lbl na mapie z papieru) ma na ekranie mniej
 *  niż tyle px (telefon przy małym przybliżeniu); podpisy mają wielkość w km jak na planszy, więc nie wchodzą na siebie */
const LABEL_MIN_PX = 7;
/** filtr podpisu (fm-stickC w regions/flat/index.ts), też zamieniany przez unfilter() na rysunek */
const LABEL_FILTER = (id: string) => `<filter id="${id}"><feMorphology in="SourceAlpha" operator="dilate" radius=".9" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
  <feDropShadow in="edge" dx=".3" dy=".5" stdDeviation=".35" flood-color="#1d1208" flood-opacity=".45" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
/** filtr naklejki winiety z mapy z papieru (fm-stickV w regions/flat/index.ts), zamieniany przez unfilter() na rysunek */
const STICK_FILTER = (id: string) => `<filter id="${id}"><feMorphology in="SourceAlpha" operator="dilate" radius="3.6" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
  <feDropShadow in="edge" dx="1.2" dy="2" stdDeviation="1.4" flood-color="#1d1208" flood-opacity=".5" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

export type SeamlessMode = 'svg' | 'img';
export interface Seamless {
  /** po zmianie projekcji (render po zmianie okna) */
  reproject(): void;
  /** po każdym kroku zoomu; `inView`: region w kadrze (inaczej spód i naklejki mają display: none); `off`: fokus innego
   *  regionu (B-131): region jak bez spodu z papieru, przy każdym k */
  zoom(k: number, inView?: boolean, off?: boolean): void;
  /** fokus tego regionu (B-131): podpisy naklejek */
  focus(on: boolean): void;
  /** kamera, w której region leży tam, gdzie na planszy stolicy w oknie w × h (cały viewBox mapy z papieru, na środku) */
  boardView(w: number, h: number): { k: number; x: number; y: number };
  /** gotowe do pokazania (bitmapa narysowana) */
  ready: Promise<void>;
  /** miejsca z naklejkami i w stolicy (bez jej winiety), w kolejności planszy: lista miejsc w panelu fokusu (B-137);
   *  `key` jak w open() naklejki (`<miasto>/<miejsce>`), `name` i `sub` jak podpis naklejki */
  places: { id: string; key: string; name: string; sub?: string }[];
}

/** Spód dioramy (PNG) z dio.worker.ts; null, gdy worker nie działa: wtedy maluje główny wątek. */
async function cutoutInWorker(msg: CutoutMsg) {
  let w: Worker | undefined;
  try {
    return await new Promise<Blob>((res, rej) => {
      w = new Worker(new URL('../explainers/capitals/regions/flat/dio.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }: MessageEvent<Blob | string>) => (typeof data === 'string' ? rej(data) : res(data));
      w.onerror = (e) => { e.preventDefault(); rej(e.message || 'failed to load'); };
      w.postMessage(msg);
    });
  } catch (e) {
    console.warn('seamless: diorama painted on the main thread', e);
    return null;
  } finally { w?.terminate(); }
}

/** Pierścienie ścieżki z generatora (tylko M, l, z) jako [długość, szerokość] na przemian. `tol` km: pomija wierzchołki
 *  bliższe niż tyle od poprzedniego (jak `simplify` w generatorze), dla płycizny i cieni, gdzie szczegół nie jest widoczny.
 *  `box` [zachód, południe, wschód, północ]: pierścienie przycięte do prostokąta (regiony z sąsiadami, clipBox niżej). */
function rings(d: string, c: number[], tol = 0, box?: number[], mask?: Float64Array[]): Float64Array[] {
  const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((c[0] * Math.PI) / 180);
  const out: Float64Array[] = [];
  for (const sub of d.split('M').slice(1)) {
    const nums = sub.match(/-?(?:\d+\.?\d*|\.\d+)/g)!.map(Number);
    const r: number[] = [];
    let x = 0, y = 0, kx = Infinity, ky = Infinity;
    for (let i = 0; i < nums.length; i += 2) {
      // pierwsza para bezwzględna (M), dalej względne (l)
      x = i ? x + nums[i] : nums[i]; y = i ? y + nums[i + 1] : nums[i + 1];
      if (tol && i && i < nums.length - 2 && Math.hypot(x - kx, y - ky) < tol) continue;
      kx = x; ky = y;
      r.push(c[1] + x / KM_LON, c[0] - y / KM_LAT);
    }
    const rc = box ? clipBox(r, box) : r;
    if (rc.length >= 6 && !(mask?.length && outsideMask(rc, mask))) out.push(Float64Array.from(rc));
  }
  return out;
}

/** Punkt w wielokącie maski (reguła parzystości, jak clip-rule evenodd). */
function inRings(x: number, y: number, rs: ArrayLike<number>[]): boolean {
  let ins = false;
  for (const r of rs) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if ((r[i + 1] > y) !== (r[j + 1] > y) && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) ins = !ins;
  }
  return ins;
}

/** Pierścień bez części wspólnej z maską (B-102): żaden jego wierzchołek nie leży w masce i maska nie leży w nim (ląd
 *  sąsiadów w prostokącie maski, np. wnętrze Basilicaty): maska i tak by go ucięła, a każdy wierzchołek kosztuje przy
 *  przeliczeniu projekcji. Pierścień przecinający maskę samymi bokami, bez wierzchołka w środku, odpadłby błędnie, ale
 *  wierzchołki co ok. 1 km i morze 6,5 km w masce tego nie dopuszczają. */
function outsideMask(r: number[], mask: Float64Array[]): boolean {
  for (let i = 0; i < r.length; i += 2) if (inRings(r[i], r[i + 1], mask)) return false;
  return !mask.some((m) => inRings(m[0], m[1], [r]));
}

/** Pierścień przycięty do prostokąta (Sutherland–Hodgman, prostokąt jest wypukły, więc wynik jest dokładny dla wypełnienia;
 *  odcinki wzdłuż boków prostokąta leżą poza maską regionu, więc ich nie widać). Mapa z papieru Kalabrii ma ok. 37 tys.
 *  wierzchołków, z czego w prostokącie maski leży ok. 12,5 tys.: reszta to ląd i góry sąsiadów, których i tak nie widać. */
function clipBox(r: number[], [x0, y0, x1, y1]: number[]): number[] {
  let pts = r;
  const edges: [number, number, boolean][] = [[0, x0, true], [0, x1, false], [1, y0, true], [1, y1, false]];
  for (const [axis, v, min] of edges) {
    const n = pts.length / 2, next: number[] = [];
    if (!n) break;
    const inside = (i: number) => (min ? pts[2 * i + axis] >= v : pts[2 * i + axis] <= v);
    for (let i = 0; i < n; i++) {
      const j = (i + n - 1) % n, a = inside(j), b = inside(i);
      if (a !== b) {
        const t = (v - pts[2 * j + axis]) / (pts[2 * i + axis] - pts[2 * j + axis]);
        next.push(pts[2 * j] + t * (pts[2 * i] - pts[2 * j]), pts[2 * j + 1] + t * (pts[2 * i + 1] - pts[2 * j + 1]));
      }
      if (b) next.push(pts[2 * i], pts[2 * i + 1]);
    }
    pts = next;
  }
  return pts;
}

/** Reguły gasnących ikon jednego regionu (B-086; od B-095 osobno dla każdego regionu, bo dwa regiony mogą być naraz
 *  w różnym stopniu przenikania): ikona ma klasę .seamless-under i data-seamless="<kod>" (main.ts, map-plots.ts), a krycie
 *  i stan czyta ze zmiennej i klas grupy kamery, które ustawia zoom() niżej. Dopisywane raz na region. */
const underCss = (c: string) => {
  const u = `.seamless-under[data-seamless="${c}"]`;
  return `${u} { opacity: var(--seamless-fade-${c}, 1); }
.seamless-swap-${c} ${u} { pointer-events: none; }
.seamless-full-${c} ${u} { visibility: hidden; }
.map-routes .map-route${u} { opacity: calc(0.75 * var(--seamless-fade-${c}, 1)); }
.map-routes.villages .map-route${u} { opacity: calc(0.6 * var(--seamless-fade-${c}, 1)); }${SMALL_ICONS ? `
/* małe ikony: nazwę stolicy niesie podpis jej ikony */
.seamless-swap-${c} .capital:has(.capital-mark[data-seamless="${c}"]) .capital-name { visibility: hidden; }` : ''}${HQ && c === HQ_RICH ? `
/* ?hq: podpisy widać bez fokusu, więc nazwę stolicy niesie podpis jej winiety */
.seamless-stickers.seamless-focused:not(.seamless-lbl-small) ~ .capitals .capital:has(.capital-mark[data-seamless="${c}"]) .capital-name { visibility: hidden; }` : ''}`;
};

export function createSeamless(o: {
  /** mapa z papieru regionu (SARDEGNA_MAP, CALABRIA_MAP): geometria, miejsca, winiety */
  R: FlatRegion;
  /** maska regionu z sąsiadami (src/map/clip/<region>.json): pierścienie [długość, szerokość, …]; wyspa jej nie ma */
  clip?: { rings: number[][] };
  /** tagi planszy stolicy (cities/<miasto>.ts): nazwy miejsc i ich dania */
  tags: TagInfo[];
  after: Element; projection: GeoProjection; mode: SeamlessMode;
  /** spód w stylu dioramy (dio-paint.ts, zawsze bitmapa), nazwy krain i miast, taśma na podpisach; regiony: splitCoast */
  dio?: boolean;
  region: () => SVGElement | null;
  /** elementy regionu na mapie kraju, które gasną razem z nim (cień lądu, granice prowincji) */
  under: SVGElement[];
  /** naklejki wstawiane przed tym elementem (nad prowincjami, pod nazwami regionów, wioskami i stolicami) */
  stickersBefore: Element;
  /** otwarcie planszy: '<stolica>/<miejsce>' albo '<stolica>' (winieta miasta), np. 'cagliari/pastori' */
  open: (key: string, trigger: Element) => void;
  /** krążek dania na karteczce naklejki */
  openDish: (id: string) => void;
  /** przybliżenie kadru całego regionu */
  home: () => number;
}): Seamless {
  const { projection, R } = o, dio = !!o.dio, hq = HQ && !!o.clip && !rasterOff, mode = dio ? 'img' : hq ? 'hq' : o.mode;
  const rich = hq && R.code === HQ_RICH;
  const GEO = R.geo, code = R.code, bandKeys = R.bands;
  // region z sąsiadami: wierzchołki daleko poza maską (ląd sąsiadów) odpadają od razu; zapas ok. 7 km na płyciznę i cień
  let box: number[] | undefined;
  if (o.clip) {
    box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const r of o.clip.rings) for (let i = 0; i < r.length; i += 2) {
      box = [Math.min(box[0], r[i]), Math.min(box[1], r[i + 1]), Math.max(box[2], r[i]), Math.max(box[3], r[i + 1])];
    }
    box = [box[0] - 0.09, box[1] - 0.065, box[2] + 0.09, box[3] + 0.065];
  }
  const clipRings = o.clip?.rings.map((r) => Float64Array.from(r)) ?? [];
  const ringsOf = (d: string, tol = 0) => rings(d, GEO.center, tol, box, clipRings);
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'seamless');
  g.dataset.seamless = code;
  if (dio) g.classList.add('seamless-dio');
  g.setAttribute('pointer-events', 'none');
  g.setAttribute('aria-hidden', 'true');
  g.style.display = 'none';
  o.after.after(g);
  // gasnące ikony regionu (.seamless-under[data-seamless]) czytają krycie i stan z grupy kamery (underCss)
  const vp = o.after.parentElement!;
  const css = document.createElement('style');
  css.textContent = underCss(code);
  document.head.append(css);
  let op = -1, pxPerKm = 1, shown = false;

  /** piksele mapy przy k = 1 na km w środku planszy */
  const scaleAt = () => {
    const c = GEO.center, a = projection([c[1], c[0]])!, b = projection([c[1], c[0] + 1 / 110.99])!;
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };

  /** pierścienie w ścieżkę SVG w projekcji mapy kraju */
  const d = (rs: Float64Array[]) => {
    let s = '';
    for (const r of rs) {
      for (let i = 0; i < r.length; i += 2) {
        const p = projection([r[i], r[i + 1]])!;
        s += `${i ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
      }
      s += 'Z';
    }
    return s;
  };
  const coast = ringsOf(GEO.coast);
  const stickers = createStickers({ ...o, laid: (hit) => settleNames(g, hit) }, projection);
  // region z sąsiadami: cały spód (z nakładką koloru i bitmapą) w masce lądu regionu i jego morza (B-095)
  let clipPath: SVGPathElement | null = null, raster: ReturnType<typeof CreateRaster> | null = null;
  if (o.clip) {
    const cp = document.createElementNS(NS, 'clipPath');
    cp.id = `seamless-clip-${code}`;
    cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
    clipPath = document.createElementNS(NS, 'path');
    clipPath.setAttribute('clip-rule', 'evenodd');
    cp.append(clipPath);
    g.append(cp);
    // ?hq: maska jest już w obrazie, została tylko dla nakładki koloru
    if (!hq) g.setAttribute('clip-path', `url(#${cp.id})`);
  }

  let reproject = () => {};
  let ready = Promise.resolve();
  // kolor warstwy nad spodem: nakładka w kształcie lądu mapy z papieru (laguny zostają wodą), nad arkuszami (dopisana
  // na końcu, niżej), przenika razem ze spodem; klasy (thread-on, selected) i --pp kopiowane z regionu, bo ustawiają je
  // map-layers.ts i main.ts bez zoomu
  const tint = document.createElementNS(NS, 'path');
  tint.setAttribute('class', 'seamless-tint');
  const syncTint = () => {
    const r = o.region();
    if (!r) return;
    for (const c of ['thread-on', 'selected']) tint.classList.toggle(c, r.classList.contains(c));
    tint.style.setProperty('--pp', r.style.getPropertyValue('--pp'));
  };
  const watch = new MutationObserver(syncTint);
  const r0 = o.region();
  if (r0) watch.observe(r0, { attributes: true, attributeFilter: ['class', 'style'] });
  syncTint();
  // B-147: najechanie na region podświetla też nakładkę, bo region pod spodem gaśnie (.region:hover go nie widać);
  // zdarzenia pointer, żeby po dotyku podświetlenie nie zostawało (style.css, .seamless-tint.hover)
  r0?.addEventListener('pointerenter', () => tint.classList.add('hover'));
  r0?.addEventListener('pointerleave', () => tint.classList.remove('hover'));
  if (mode === 'hq') {
    tint.setAttribute('clip-path', `url(#seamless-clip-${code})`);
    const c = clipRings.flatMap((r) => Array.from({ length: r.length / 2 }, (_, i) => projection([r[2 * i], r[2 * i + 1]])!));
    const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys);
    raster = createRaster(g, {
      clip: d(clipRings), coast: d(coast), bands: bandKeys.map((key) => d(ringsOf(GEO.bands[key]))),
      box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y], km: scaleAt(),
      colors: { shallow: COLOR.shallow, sheets: COLOR.sheets, shallowKm: SHALLOW_KM },
    }, projection);
    ready = raster.ready.catch((e) => { rasterOff = true; watch.disconnect(); g.remove(); stickers.g.remove(); css.remove(); throw e; });
    reproject = raster.reproject;
  } else if (mode === 'svg') {
    const bands = bandKeys.map((key) => ringsOf(GEO.bands[key]));
    // płycizna (kreska 7 km) i cienie z rzadszych wierzchołków: gruba kreska z zaokrąglonymi łączeniami była najdroższą
    // częścią warstwy (pomiar w docs/WIDOK-PLANSZY.md)
    const coastThin = ringsOf(GEO.coast, SHALLOW_TOL), bandsThin = bandKeys.map((key) => ringsOf(GEO.bands[key], SHADOW_TOL));
    const el = (attrs: Record<string, string | number>) => {
      const p = document.createElementNS(NS, 'path');
      for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, String(v));
      g.append(p);
      return p;
    };
    const shallow = el({ fill: 'none', stroke: COLOR.shallow, 'stroke-linejoin': 'round' });
    // arkusz i jego cień: najpierw ciemna kopia przesunięta w prawo i w dół, potem arkusz
    const shadowRings = [ringsOf(GEO.coast, SHADOW_TOL), ...bandsThin];
    const sheets = [coast, ...bands].map((rs, i) => ({
      rs, thin: shadowRings[i],
      shadow: el({ fill: COLOR.shadow, 'fill-opacity': SHADOW.opacity }),
      sheet: el({ fill: COLOR.sheets[i] ?? COLOR.sheets.at(-1)! }),
    }));
    reproject = () => {
      pxPerKm = scaleAt();
      shallow.setAttribute('d', d(coastThin));
      shallow.setAttribute('stroke-width', (SHALLOW_KM * pxPerKm).toFixed(3));
      for (const [i, s] of sheets.entries()) {
        s.sheet.setAttribute('d', d(s.rs));
        s.shadow.setAttribute('d', d(s.thin));
        s.shadow.setAttribute('transform', `translate(${(SHADOW.dx * pxPerKm).toFixed(3)} ${(SHADOW.dy * pxPerKm).toFixed(3)})`);
      }
    };
  } else {
    const img = document.createElementNS(NS, 'image');
    const [VX, VY, VW, VH] = imgBox();
    img.setAttribute('x', String(VX)); img.setAttribute('y', String(VY));
    img.setAttribute('width', String(VW)); img.setAttribute('height', String(VH));
    img.setAttribute('preserveAspectRatio', 'none');
    g.append(img);
    const names = dio ? document.createElementNS(NS, 'g') : null;
    if (names) { names.setAttribute('class', 'fm fm-dio seamless-names'); names.innerHTML = namesSvg(R); g.append(names); }
    // nieudane rysowanie bitmapy: bez pustej, ukrytej grupy w mapie (main.ts nie próbuje drugi raz w tym trybie)
    ready = bake().then((url) => { img.setAttribute('href', url); }, (e) => { watch.disconnect(); g.remove(); stickers.g.remove(); css.remove(); throw e; });
    reproject = () => {
      pxPerKm = scaleAt();
      const m = `matrix(${fit().map((v) => v.toFixed(5)).join(' ')})`;
      img.setAttribute('transform', m); names?.setAttribute('transform', m);
    };
  }

  /** Spód w km mapy z papieru (płycizna, ląd, arkusze) narysowany na Canvas 2D z miękkimi cieniami (shadowBlur jak filtr
   *  fm-paper) i zapisany jako PNG. Nie przez obraz SVG z feDropShadow: WebKit rysował go 2,3–2,9 s bez klatek. */
  async function bake() {
    const [VX, VY, VW, VH] = imgBox();
    // płótno Safari na iOS: bok 4096 i 16,7 Mpx
    const ppk = dio ? Math.min(DIO_PPK, 4096 / Math.max(VW, VH), Math.sqrt(12e6 / (VW * VH))) : IMG_PPK;
    const w = Math.round(VW * ppk), h = Math.round(VH * ppk);
    const cv = document.createElement('canvas');
    if (dio) {
      const { cutouts, dioCutout } = await import('../explainers/capitals/regions/flat/dio-paint');
      const box = [VX, VY, VW, VH], png = await cutoutInWorker({ R: { geo: R.geo, bands: R.bands, mask: R.mask, lakes: R.lakes }, w, h, box, k: ppk });
      if (!png) { cv.width = w; cv.height = h; await dioCutout(R, cv, box, ppk); }
      const url = png ? URL.createObjectURL(png) : await toUrl(cv);
      if (!R.mask) cutouts.set(code, { url, box, k: ppk });
      return url;
    }
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d')!;
    c.setTransform(IMG_PPK, 0, 0, IMG_PPK, -VX * IMG_PPK, -VY * IMG_PPK);
    c.shadowColor = 'rgba(29, 18, 8, 0.45)';
    c.shadowOffsetX = 0.35 * IMG_PPK; c.shadowOffsetY = 0.55 * IMG_PPK; c.shadowBlur = 0.9 * IMG_PPK;
    const coast = new Path2D(GEO.coast);
    c.strokeStyle = COLOR.shallow; c.lineWidth = SHALLOW_KM; c.lineJoin = 'round';
    c.stroke(coast);
    c.fillStyle = COLOR.sheets[0]; c.fill(coast);
    bandKeys.forEach((key, i) => { c.fillStyle = COLOR.sheets[i + 1] ?? COLOR.sheets.at(-1)!; c.fill(new Path2D(GEO.bands[key])); });
    return toUrl(cv);
  }
  /** kadr bitmapy w km mapy z papieru */
  function imgBox() {
    const [x, y, w, h] = GEO.viewBox, m = dio ? DIO_PAD : 0;
    return [x - m, y - m, w + 2 * m, h + 2 * m];
  }
  async function toUrl(cv: HTMLCanvasElement) {
    const blob = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'));
    cv.width = cv.height = 0;
    return URL.createObjectURL(blob);
  }

  /** Najlepsza macierz km mapy z papieru → piksele mapy kraju (najmniejsze kwadraty na siatce kadru planszy). */
  function fit(): number[] {
    const [VX, VY, VW, VH] = GEO.viewBox, c = GEO.center, KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((c[0] * Math.PI) / 180);
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0];
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 15; j++) {
      const x = VX + (VW * i) / 12, y = VY + (VH * j) / 15, t = projection([c[1] + x / KM_LON, c[0] - y / KM_LAT])!, v = [x, y, 1];
      for (let a = 0; a < 3; a++) { for (let b = 0; b < 3; b++) A[a][b] += v[a] * v[b]; bx[a] += v[a] * t[0]; by[a] += v[a] * t[1]; }
    }
    const solve = (b: number[]) => {
      const m = A.map((r, i) => [...r, b[i]]);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j < 4; j++) m[k][j] -= f * m[i][j]; }
      return m.map((r, i) => r[3] / r[i]);
    };
    const [a, cc, e] = solve(bx), [b, d, f] = solve(by);
    return [a, b, cc, d, e, f];
  }

  g.append(tint);
  // ?hq: nazwy krain i miast oraz ozdoby planszy (szczyt, łodzie, kompas, podziałka) nad spodem, widoczne razem z podpisami;
  // .seamless-moving: łodzie stoją, bo ich ruch odświeżałby całą mapę
  const extras = rich ? document.createElementNS(NS, 'g') : null;
  if (extras) {
    const id = `seamless-extras-${code}`;
    extras.setAttribute('class', 'fm seamless-extras seamless-moving');
    extras.innerHTML = `<defs>${LABEL_FILTER(id)}</defs>${namesSvg(R)}${R.decor.replaceAll('url(#fm-stickC)', `url(#${id})`)}`;
    g.append(extras);
    unfilter(extras);
    extras.style.display = 'none';
  }
  let focused = false, full = false;
  const labels = () => { const on = focused || (rich && full); if (extras) extras.style.display = on ? '' : 'none'; stickers.focus(on); };
  const reprojectAll = () => { reproject(); extras?.setAttribute('transform', `matrix(${fit().map((v) => v.toFixed(5)).join(' ')})`); tint.setAttribute('d', d(coast)); clipPath?.setAttribute('d', d(clipRings)); stickers.reproject(); };
  reprojectAll();
  return {
    reproject: reprojectAll,
    ready,
    focus(on) { focused = on; labels(); },
    places: stickers.list,
    boardView(w, h) {
      const [VX, VY, VW, VH] = GEO.viewBox, [a, b, cc, dd, e, f] = fit(), mx = VX + VW / 2, my = VY + VH / 2;
      // skala z macierzy najlepszego dopasowania; obrót (do ok. 3°) zostaje, kamera mapy go nie ma
      const k = Math.min(w / VW, h / VH) / Math.sqrt(a * dd - b * cc);
      return { k, x: w / 2 - k * (a * mx + cc * my + e), y: h / 2 - k * (b * mx + dd * my + f) };
    },
    zoom(k: number, inView = true, off = false) {
      // wyłączony (fokus innego regionu): krycie 0, więc spód i naklejki znikają, a region, jego granice prowincji, cień
      // lądu i herb wracają do mapy kraju (inaczej w miejscu sąsiada byłaby dziura z morzem)
      const t = off ? 0 : Math.max(0, Math.min(1, Math.log(k / FADE_K0) / Math.log(FADE_K1 / FADE_K0)));
      const next = Math.round(t * 50) / 50;
      if (next) stickers.hit(k);
      const show = !!next && inView;
      if (show !== shown) { shown = show; g.style.display = stickers.g.style.display = show ? '' : 'none'; stickers.sync(); }
      if (shown) stickers.moving();
      raster?.moved(shown && next === 1);
      if (next === op) return;
      op = next;
      if (rich && full !== (op === 1)) { full = op === 1; labels(); }
      // małe ikony są w pełni widoczne już na początku pasma: półprzezroczyste karteczki nad herbami były nieczytelne
      const icons = SMALL_ICONS ? Math.min(1, op * 5) : op;
      g.style.opacity = String(op); stickers.g.style.opacity = String(icons);
      vp.style.setProperty(`--seamless-fade-${code}`, op ? String(1 - icons * icons) : '');
      vp.classList.toggle(`seamless-swap-${code}`, icons >= SWAP);
      vp.classList.toggle(`seamless-full-${code}`, op === 1);
      // naklejki tego regionu przejmują kliknięcia (.seamless-swap .seamless-hit w style.css)
      stickers.g.classList.toggle('seamless-swap', icons >= SWAP);
      stickers.sync();
      // region ISTAT pod spodem gaśnie w drugiej połowie pasma: przy pełnym kryciu nie ma podwójnego wybrzeża,
      // a kliknięcia dalej trafiają w region (krycie nie zmienia trafiania); tą samą krzywą jego granice prowincji
      // (prowincje to tylko rysunek, B-147; ich grupa nie gaśnie) i cień lądu, który inaczej przyciemniałby laguny spodu
      const fade = op ? String(1 - op * op) : '';
      const r = o.region();
      if (r) r.style.opacity = fade;
      for (const el of o.under) el.style.opacity = fade;
    },
  };
}

/** Nazwy krain i miasta ze szpilkami (km mapy z papieru), jak na planszy (buildMap w regions/flat/index.ts). */
function namesSvg(R: FlatRegion) {
  const k = R.ui ?? 1, { areas, marks } = R.geo;
  return R.areas.map((a) => (areas[a] ? `<text class="area" x="${areas[a][0]}" y="${areas[a][1]}" text-anchor="middle">${a}</text>` : '')).join('')
    + Object.entries(R.towns).map(([id, n]) => {
      const p = marks[id], left = R.townsLeft?.includes(id);
      return p ? `<g class="fm-town"><circle cx="${p[0]}" cy="${p[1]}" r="${1.15 * k}" fill="#b8372a"/><circle cx="${p[0] - 0.35 * k}" cy="${p[1] - 0.4 * k}" r="${0.38 * k}" fill="#ffe6dc" opacity=".8"/>
        <text class="town" data-dot="${p[0]} ${p[1]}" x="${p[0] + (left ? -2 : 2) * k}" y="${p[1] + 1.1 * k}" text-anchor="${left ? 'end' : 'start'}">${n}</text></g>` : '';
    }).join('');
}

/** Naklejki z winietami mapy z papieru regionu w kamerze mapy kraju (B-086). Każda w swojej grupie z macierzą km mapy
 *  z papieru → piksele mapy kraju liczoną w jej środku (to samo przeliczenie co spód, z tym samym obrotem). */
function createStickers(o: { R: FlatRegion; dio?: boolean; tags: TagInfo[]; stickersBefore: Element; open: (key: string, trigger: Element) => void; openDish: (id: string) => void; home: () => number; laid: (hit: (x: number, y: number) => boolean) => void }, projection: GeoProjection) {
  const { R } = o, c = R.geo.center, KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((c[0] * Math.PI) / 180);
  const lonLat = (x: number, y: number): [number, number] => [c[1] + x / KM_LON, c[0] - y / KM_LAT];
  const { VIG_W, VS, VH2 } = metrics(R), ui = R.ui ?? 1;
  // układ i nazwy jak na planszy (layoutOf), więc fokus pokazuje te same karteczki z daniami i ten sam szlak miasta
  const TAGS = [null, ...o.tags], L = layoutOf(R, TAGS, Object.fromEntries(o.tags.map((t, i) => [t.id, i + 1])));
  type Place = { key: string; vig: string; at: [number, number]; pt: [number, number] | null; label: string; name: string; sub?: string; dishes: string[] };
  const places: Place[] = L.spots.map((s) => ({ ...s, key: `${R.city}/${s.id}`, label: s.pt ? s.name : `${s.name}, ${s.sub}` }));
  // lista miejsc w panelu fokusu (B-137), w kolejności planszy, razem z miejscami w stolicy
  const byTag = [...L.spots, ...L.stamps].sort((a, b) => a.tag - b.tag);
  const list = byTag.map((p) => ({ id: p.id, key: `${R.city}/${p.id}`, name: 'name' in p ? p.name : p.short, sub: 'sub' in p ? p.sub : undefined }));
  places.push({ ...L.city, key: R.city, label: L.city.name, dishes: [] });
  // niższe na wierzchu (jak wioski i klocki)
  places.sort((a, b) => a.at[1] - b.at[1]);

  if (SMALL_ICONS) return {
    ...createPlaceIcons({
      before: o.stickersBefore, uid: `seamless-${R.code}`, R, L, icons: iconsOf(R, L), open: o.open, openDish: o.openDish, home: o.home, laid: o.laid,
      project: ([x, y]) => projection(lonLat(x, y))!,
    }), list,
  };
  const g = document.createElementNS(NS, 'g');
  // .fm: kolory i ruch winiet z flat.css; ta klasa wyłącza też trafianie (pointer-events: none), więc trafia tylko .seamless-hit
  g.setAttribute('class', 'seamless-stickers fm');
  g.style.display = 'none';
  // skala podpisów regionu (flat.css), jak na planszy
  g.style.setProperty('--fm-k', String(ui));
  // rożen (data-spit) obraca na planszy pętla w regions/flat/index.ts; tu stoi nieruchomo w położeniu startowym
  const still = (vig: string) => vig.replace(/data-spit="(\S+) (\S+) (\S+)[^"]*"/g, 'transform="translate($1 $2) rotate($3)"');
  const filter = `seamless-stickV-${R.code}`, lblFilter = `seamless-stickC-${R.code}`, mapName = regionName(R.code);
  const rect = ([x0, y0, x1, y1]: number[]) => `<rect class="seamless-hit" x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${(x1 - x0).toFixed(2)}" height="${(y1 - y0).toFixed(2)}"/>`;
  const button = (key: string, name: string) => `class="seamless-sticker" data-key="${esc(key)}" role="button" tabindex="-1" aria-label="${esc(`${name}: open the place on the ${mapName} map`)}"`;
  const dishName = (id: string) => dishes.find((d) => d.id === id)?.name.it ?? id;
  // podpis pod winietą i krążki dań na nim widać tylko w fokusie (B-131, style.css). Krążek to osobny przycisk (danie), więc
  // stoi obok naklejki (miejsce), nie w niej
  const pucks: { at: [number, number]; n: number }[] = [];
  const stickersHtml = places.map((p, i) => {
    const [ax, ay] = p.at;
    // naklejka odsunięta od swojego miejsca (w morzu): linia i kropka jak na mapie z papieru (.lead, buildMap w index.ts)
    const lead = p.pt && Math.hypot(p.pt[0] - ax, p.pt[1] - ay) > LEAD_VIG * VIG_W
      ? `<path class="lead" d="M${p.pt[0].toFixed(1)} ${p.pt[1].toFixed(1)}L${ax.toFixed(1)} ${(ay + VH2).toFixed(1)}"/><circle class="seamless-pin" cx="${p.pt[0].toFixed(1)}" cy="${p.pt[1].toFixed(1)}" r="1.15"/>` : '';
    const lb = label(ax, ay + VH2 + 5.6 * ui, p.name, p.sub, ui, p.dishes.length, !!o.dio, lblFilter);
    const stamps = p.dishes.map((d, j) => stampSvg(d, lb.cx(j), lb.cy, 4.3 * ui, lblFilter)).join('');
    const hits = p.dishes.map((d, j) => {
      pucks.push({ at: [lb.cx(j), lb.cy], n: p.dishes.length });
      return `<g class="seamless-puck" data-dish="${esc(d)}" role="button" tabindex="-1" aria-label="${esc(`${dishName(d)}. Open the dish`)}"><title>${esc(dishName(d))}</title><rect class="seamless-hit"/></g>`;
    }).join('');
    return `<g class="seamless-place"><g ${button(p.key, p.label)}><title>${esc(p.label)}</title>${lead}
      ${sticker(still(R.vig[p.vig]), `translate(${(ax - VIG_W / 2).toFixed(2)} ${(ay - VH2).toFixed(2)}) scale(${VS})`, filter)}
      <g class="seamless-label">${lb.svg}${stamps}${rect([lb.left, ay + VH2, lb.left + lb.w, lb.bottom])}</g><rect class="seamless-hit"/></g>
      ${hits && `<g class="seamless-label">${hits}</g>`}</g>`;
  }).join('');
  // miejsca w samej stolicy (szlak pieczątek albo lupa miasta): jedna grupa z jedną macierzą, żeby punkty nie rozjechały się z planem
  const trail = L.stamps.length ? `<g class="seamless-trail seamless-label">${R.inset ? `<g class="seamless-inset">${insetSvg(R, L.city.pt, ui, lblFilter, `seamless-ins-${R.code}`)}</g>` : ''}${L.stamps.map((s) => {
    const { svg, rect: [x0, y0, x1, y1] } = trailStamp(R, s, L.city.pt, ui, { dio: !!o.dio, filter: lblFilter });
    return `<g ${button(`${R.city}/${s.id}`, s.short)}><title>${esc(s.short)}</title>${svg}${rect([x0, Math.min(y0, s.at[1] - 5 * ui), x1, y1])}</g>`;
  }).join('')}</g>` : '';
  g.innerHTML = `<defs>${STICK_FILTER(filter)}${LABEL_FILTER(lblFilter)}</defs>${trail}${stickersHtml}`;
  o.stickersBefore.before(g);
  // obwódka i cień naklejki jako zwykły rysunek (jak na planszy): filtr liczyłby się od nowa w każdej klatce zoomu
  unfilter(g);
  const items = [...g.querySelectorAll<SVGGElement>('g.seamless-place')].map((el, i) => ({ el, at: places[i].at, hit: el.querySelector<SVGRectElement>('.seamless-sticker > rect.seamless-hit')!, s: 1 }));
  const puckHits = [...g.querySelectorAll<SVGRectElement>('.seamless-puck > rect')];
  const trailEl = g.querySelector<SVGGElement>('.seamless-trail'), buttons = [...g.querySelectorAll<SVGGElement>('.seamless-sticker, .seamless-puck')];
  // klikalne i w kolejności tabulatora tylko po przejęciu kliknięć od ikon (.seamless-swap na grupie naklejek) i poza
  // warstwami, które przygaszają stolice (This month, paszport, nitka, Places; klasy layer-… na <svg>, map-layers.ts)
  const svg = (o.stickersBefore as SVGElement).ownerSVGElement!;
  let active = false;
  function sync() {
    const on = g.style.display !== 'none' && g.classList.contains('seamless-swap') && !svg.matches('.layer-this-month, .layer-passport, .layer-thread, .layer-areas');
    if (on === active) return;
    active = on;
    // naklejka z fokusem wypada z kolejności tabulatora: fokus z niej schodzi, zamiast zostać na nieklikalnym elemencie
    if (!on && g.contains(document.activeElement)) (document.activeElement as SVGElement).blur();
    for (const b of buttons) b.setAttribute('tabindex', on ? '0' : '-1');
  }
  new MutationObserver(sync).observe(svg, { attributes: true, attributeFilter: ['class'] });
  for (const b of buttons) {
    const go = () => { if (!active) return; if (b.dataset.dish) o.openDish(b.dataset.dish); else o.open(b.dataset.key!, b); };
    b.addEventListener('click', (e) => { e.stopPropagation(); go(); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  }
  // Powiększony obszar trafienia nie wchodzi na sąsiada (B-087; na telefonie przy ×3,2–×4 kwadraty 44 px zachodziły na
  // siebie o 10–25 px): z każdym sąsiadem rozdziela je ta oś, na której winiety stoją dalej od siebie (względem ich
  // wielkości), a obszar sięga na niej najwyżej do połowy odstępu środków (km). Mniejszy niż sama winieta nie bywa.
  const HW = VIG_W + 2, HH = VH2 * 2 + 2;
  const caps = items.map((a) => {
    let cw = Infinity, ch = Infinity;
    for (const b of items) {
      if (b === a) continue;
      const dx = Math.abs(a.at[0] - b.at[0]), dy = Math.abs(a.at[1] - b.at[1]);
      if (dx / HW >= dy / HH) cw = Math.min(cw, dx); else ch = Math.min(ch, dy);
    }
    return [cw, ch];
  });
  let hitK = 0;
  const box = (r: SVGRectElement, [x, y]: number[], w: number, h: number) => {
    r.setAttribute('x', (x - w / 2).toFixed(2)); r.setAttribute('y', (y - h / 2).toFixed(2)); r.setAttribute('width', w.toFixed(2)); r.setAttribute('height', h.toFixed(2));
  };
  /** Obszar trafienia: winieta z zapasem 1 km, a gdy na ekranie wychodzi mniejsza niż HIT_PX, kwadrat HIT_PX wokół jej
   *  środka (przycięty do odstępu od sąsiadów, `caps`). */
  function hit(k: number) {
    if (Math.abs(k / hitK - 1) < 0.02) return;
    hitK = k;
    // podpisy w fokusie: za małe na ekranie (telefon przy małym przybliżeniu) się chowają
    g.classList.toggle('seamless-lbl-small', 5 * ui * k * (items[0]?.s ?? 1) < LABEL_MIN_PX);
    for (const [i, it] of items.entries()) {
      const min = HIT_PX / (k * it.s), w = Math.max(HW, Math.min(min, caps[i][0])), h = Math.max(HH, Math.min(min, caps[i][1]));
      box(it.hit, it.at, w, h);
    }
    // krążek dania: co najmniej PUCK_PX, w szerz najwyżej do połowy odstępu od sąsiedniego krążka
    const min = PUCK_PX / (k * (items[0]?.s ?? 1)), d = 8.6 * ui;
    for (const [i, p] of pucks.entries()) box(puckHits[i], p.at, Math.max(d, p.n > 1 ? Math.min(min, 9.4 * ui) : min), Math.max(d, min));
  }
  // Ruch winiet (ogień, dym, łódź, flaga, owce) stoi w trakcie gestu (B-087): w Chrome na komputerze winiety z ruchem
  // kosztowały ok. 12% klatek przybliżania (29,0 → 32,6 klatki/s bez ruchu, 10 przebiegów na przemian), a sama pauza
  // (animation-play-state) nic nie dawała, więc animacje są na ten czas zdjęte (animation: none, jak przy ograniczonym ruchu)
  let movingT = 0;
  function moving() {
    g.classList.add('seamless-moving');
    clearTimeout(movingT);
    movingT = window.setTimeout(() => g.classList.remove('seamless-moving'), MOVING_MS);
  }
  return {
    g, hit, sync, moving, list,
    /** fokus regionu (B-131): podpisy naklejek widoczne (style.css, .seamless-focused) */
    focus(on: boolean) { g.classList.toggle('seamless-focused', on); },
    /** macierz km → piksele mapy kraju w środku każdej naklejki (po zmianie projekcji) */
    reproject() {
      const place = (el: Element, [x, y]: readonly number[]) => {
        const p = projection(lonLat(x, y))!, px = projection(lonLat(x + 1, y))!, py = projection(lonLat(x, y + 1))!;
        const a = px[0] - p[0], b = px[1] - p[1], cc = py[0] - p[0], dd = py[1] - p[1];
        el.setAttribute('transform', `matrix(${[a, b, cc, dd, p[0] - a * x - cc * y, p[1] - b * x - dd * y].map((v) => v.toFixed(5)).join(' ')})`);
        return Math.sqrt(Math.abs(a * dd - b * cc));
      };
      for (const it of items) it.s = place(it.el, it.at);
      if (trailEl) place(trailEl, L.city.pt);
      if (hitK) { const k = hitK; hitK = 0; hit(k); }
    },
  };
}
