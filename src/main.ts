import './tokens.css';
import './style.css';
import { geoPath } from 'd3-geo';
import { pointers, select, type Selection } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import 'd3-transition';
import type { Feature } from 'geojson';
import { createInterior, createProjection, loadProvinces, loadRegions, mainland, type Geo, type ProvProps, type RegionProps } from './map/geo';
import { CATEGORIES, type Category } from './categories';
import { dishes, dishesByRegion, regionsMeta, ICONS, iconFor, catVars, type DishEntry } from './data';
import { regionName } from './strings';
import { REGION_CAPITALS } from './region-capitals';
import { placeGroupsHtml, placeRowsHtml, refreshMarks, refreshMarkDots, renderPanel, scrollBack, shortcutsHtml, STARTERS, wireLinks, type PanelState, type PlaceGroupRow } from './panel';
import { createSheet, isPhone, type SheetState } from './bottom-sheet';
import { initSearch } from './search';
import { renderList, type GroupBy } from './listview';
import { markOf, onProgressChange, wanted } from './progress';
import { closeExplainer, openExplainer } from './explainers';
import { watchMotion } from './motion-off';
import { initPassportToast } from './passport/toast';
import { onVisitedChange } from './visited';
import { refreshThreadBoxes } from './threads';
import { EXPLAINER_META, isExplainerId, type ExplainerId } from './explainers/ids';
import { CAPITAL_IDS, CAPITAL_OF, CAPITAL_OF_REGION, type CapitalId } from './explainers/capitals/members';
import { SEASON_OF } from './explainers/seasons/members';
import type { ExplainerContext } from './explainers';
import { shieldArt } from './explainers/capitals/shields';
import { createMapLayers, isLayer, isThread, threadTitle, type Layer } from './map-layers';
import { areaById, spotById, visibleAreas } from './areas';
import { regionPlant } from './region-plant';
import { dropFrame, pickFrame } from './explainers/capitals/regions/flat/frame';
import { DECOR, DIO_REGIONS, DIORAMA, demo, DISH_CARD, FUN, FUN_PAPER, HOME, mapDesign, PIXEL } from './demo-flags';
import { illustrationFor } from './illustrations';
import { cardDish } from './card-dish';
import type { Fun } from './map/fun';
import type { Seamless } from './map/seamless';
import type { FlatRegion } from './explainers/capitals/regions/flat/region';
import { placeDrinks, STAMP_GAP, type Spot } from './wine/place';

/** Powyżej tej skali pokazujemy prowincje i dania w ich miejscach. */
const PROVINCE_K = 2.2;
const MAX_K = 40;

const svg = select<SVGSVGElement, unknown>('#map');
const wrap = document.getElementById('map-wrap')!;
const tooltip = document.getElementById('tooltip')!;
const levelBadge = document.getElementById('level-badge')!;
const panelEl = document.getElementById('panel')!;
const sheetEl = document.getElementById('sheet')!, sheetHome = sheetEl.parentElement!;
const sheet = createSheet(sheetEl, document.getElementById('sheet-handle')!, panelEl, document.querySelector('.topbar')!);
/** Telefon: dolna karta z daniem nad planszą na całym ekranie. Reszta strony jest wtedy nieaktywna (explainers/index.ts),
 *  więc karta przechodzi na wierzch <body>, a stuknięcie planszy, zwinięcie karty i „wstecz” wracają do planszy. */
const scrim = document.createElement('div');
scrim.className = 'sheet-scrim';
scrim.onclick = () => backToCity();
function liftSheet(on: boolean) {
  const board = document.querySelector<HTMLElement>('.xp-overlay');
  if (board) board.inert = on;
  if (on) document.body.append(scrim, sheetEl); else { scrim.remove(); sheetHome.append(sheetEl); }
  sheetEl.classList.toggle('over-board', on);
  sheet.dismiss(on ? backToCity : null);
  if (!on) return;
  sheet.set('half');
  sheetEl.tabIndex = -1;
  sheetEl.focus({ preventScroll: true });
}
// telefon: na start mapa i sam tytuł panelu, żeby mapa była większa (B-240); ?home=off: połowa panelu, jak w docs/PLAN-UX.md, krok 3
if (isPhone()) sheet.set(HOME ? 'peek' : 'half');

const state = {
  k: 1,
  transform: zoomIdentity as ZoomTransform,
  activeCats: new Set<Category>(Object.keys(CATEGORIES) as Category[]),
  panel: { kind: 'intro' } as PanelState,
  selectedRegion: null as string | null,
};

// ---------- dane geograficzne (src/map/geo.ts) ----------
const { regions, borders: regionBorders, landTint } = await loadRegions();
let provinces: Geo<ProvProps>[] = [];
let provincesMesh: any = null;
// pilot ?seamless (niżej): regiony z mapą z papieru w kamerze mapy kraju. Kod ISTAT → leniwie wczytywana mapa z papieru
// (sama mapa, bez scen planszy) i dla regionu z sąsiadami maska (src/map/clip/, scripts/seamless-clip.mjs). Jedyne miejsce
// z listą regionów (B-095); kolejny region: docs/WIDOK-PLANSZY.md, „Kalabria i wzorzec dla kolejnych regionów”.
// Ich granice prowincji idą osobno od reszty, bo gasną razem z regionem pod spodem z papieru.
const SEAMLESS = demo('seamless');
/** Z ?dio=on regiony w stylu dioramy (Piemont, Lombardia, Wenecja Euganejska, Toskania, Lacjum, Kampania, Sycylia, Sardynia); region wypada, gdy jego bitmapa się nie narysuje (loadSeamless), wtedy spód rysują ścieżki SVG */
const dioramas = new Set(DIORAMA ? DIO_REGIONS : []);
/** regiony z ramą i rośliną (DECOR), po wczytaniu mapy: ich własne ramy (R.frames) */
const dioMaps = new Map<string, FlatRegion>();
const SEAMLESS_REGIONS: Record<string, () => Promise<{ R: FlatRegion; clip?: { rings: number[][] }; dio?: boolean }>> = {
  // Sardynia z ?dio=on w stylu dioramy (D-114), z winietami dioramy i ich wielkością jak na planszy
  '20': () => (dioramas.has('20')
    ? Promise.all([import('./explainers/capitals/regions/flat/sardegna'), import('./explainers/capitals/regions/flat/art-dio')])
      .then(([m, d]) => ({ R: { ...m.SARDEGNA_MAP, vig: { ...m.SARDEGNA_MAP.vig, ...d.VIG_DIO }, vigW: 29 }, dio: true }))
    : import('./explainers/capitals/regions/flat/sardegna').then((m) => ({ R: m.SARDEGNA_MAP }))),
  '18': () => Promise.all([import('./explainers/capitals/regions/flat/calabria'), import('./map/clip/calabria.json')])
    .then(([m, c]) => ({ R: m.CALABRIA_MAP, clip: c.default })),
  // paczka 1 B-096 (B-103): południe
  '17': () => Promise.all([import('./explainers/capitals/regions/flat/basilicata'), import('./map/clip/basilicata.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '16': () => Promise.all([import('./explainers/capitals/regions/flat/puglia'), import('./map/clip/puglia.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '15': () => Promise.all([import('./explainers/capitals/regions/flat/campania'), import('./map/clip/campania.json')])
    .then(([m, c]) => (dioramas.has('15') ? { R: { ...m.REGION, mask: c.default, vig: { ...m.REGION.vig, ...m.REGION.dio?.vig } }, clip: c.default, dio: true } : { R: m.REGION, clip: c.default })),
  '14': () => Promise.all([import('./explainers/capitals/regions/flat/molise'), import('./map/clip/molise.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  // paczka 2 B-096 (B-104): centrum
  '12': () => Promise.all([import('./explainers/capitals/regions/flat/lazio'), import('./map/clip/lazio.json')])
    .then(([m, c]) => (dioramas.has('12') ? { R: { ...m.REGION, mask: c.default, vig: { ...m.REGION.vig, ...m.REGION.dio?.vig } }, clip: c.default, dio: true } : { R: m.REGION, clip: c.default })),
  '13': () => Promise.all([import('./explainers/capitals/regions/flat/abruzzo'), import('./map/clip/abruzzo.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '10': () => Promise.all([import('./explainers/capitals/regions/flat/umbria'), import('./map/clip/umbria.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '09': () => Promise.all([import('./explainers/capitals/regions/flat/toscana'), import('./map/clip/toscana.json')])
    .then(([m, c]) => (dioramas.has('09') ? { R: { ...m.REGION, mask: c.default, vig: { ...m.REGION.vig, ...m.REGION.dio?.vig } }, clip: c.default, dio: true } : { R: m.REGION, clip: c.default })),
  // paczka 3 B-096 (B-105): północny zachód
  '07': () => Promise.all([import('./explainers/capitals/regions/flat/liguria'), import('./map/clip/liguria.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '01': () => Promise.all([import('./explainers/capitals/regions/flat/piemonte'), import('./map/clip/piemonte.json')])
    .then(([m, c]) => (dioramas.has('01') ? { R: { ...m.REGION, mask: c.default, vig: { ...m.REGION.vig, ...m.REGION.dio?.vig } }, clip: c.default, dio: true } : { R: m.REGION, clip: c.default })),
  '03': () => Promise.all([import('./explainers/capitals/regions/flat/lombardia'), import('./map/clip/lombardia.json')])
    .then(([m, c]) => ({ R: dioramas.has('03') ? { ...m.REGION, mask: c.default, vig: { ...m.REGION.vig, ...m.REGION.dio?.vig } } : m.REGION, clip: c.default, dio: dioramas.has('03') })),
  // paczka 4 B-096 (B-106): północny wschód
  '08': () => Promise.all([import('./explainers/capitals/regions/flat/emilia'), import('./map/clip/emilia.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '05': () => Promise.all([import('./explainers/capitals/regions/flat/veneto'), import('./map/clip/veneto.json')])
    .then(([m, c]) => (dioramas.has('05') ? { R: { ...m.REGION, mask: c.default, vig: { ...m.REGION.vig, ...m.REGION.dio?.vig } }, clip: c.default, dio: true } : { R: m.REGION, clip: c.default })),
  // paczka 5 B-096 (B-126): Alpy i północny wschód, stolice bez planszy 3×3 (BOARDLESS w capitals/members.ts)
  '02': () => Promise.all([import('./explainers/capitals/regions/flat/aosta'), import('./map/clip/aosta.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '04': () => Promise.all([import('./explainers/capitals/regions/flat/trentino'), import('./map/clip/trentino.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  '06': () => Promise.all([import('./explainers/capitals/regions/flat/friuli'), import('./map/clip/friuli.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  // paczka 6 (B-127): Marche, Ankona też bez planszy 3×3
  '11': () => Promise.all([import('./explainers/capitals/regions/flat/marche'), import('./map/clip/marche.json')])
    .then(([m, c]) => ({ R: m.REGION, clip: c.default })),
  // B-124: Sycylia (mapa z papieru zamiast pixel-artu, D-050)
  '19': () => Promise.all([import('./explainers/capitals/regions/flat/sicilia'), import('./map/clip/sicilia.json')])
    // diorama bez maski: warstwy morza sięgają 26 km od brzegu, a ląd Kalabrii wycina samo malowanie (dioCutout)
    .then(([m, c]) => (dioramas.has('19') ? { R: { ...m.REGION, vig: { ...m.REGION.vig, ...m.REGION.dio?.vig } }, dio: true } : { R: m.REGION, clip: c.default })),
};
if (PIXEL) delete SEAMLESS_REGIONS['19']; // ?pixel: Sycylia jak przed B-124
/** mapa regionu; region z oprawą dioramy (DECOR) dostaje jej winiety (dio-vigs.ts), a gdy się nie wczytają, zostaje przy zwykłych */
async function paperMap(code: string) {
  const m = await SEAMLESS_REGIONS[code](), decor = DECOR;
  if (!decor) return { ...m, decor };
  const vig = await import('./explainers/capitals/regions/flat/dio-vigs').then((d) => d.withDio(m.R)).then((R) => R.dio?.vig)
    .catch((e) => { console.warn('seamless: diorama pictures failed to load for region', code, e); return undefined; });
  // Sardynia: winiety dioramy w wielkości jak na planszy
  return { ...m, decor, R: { ...m.R, vig: { ...m.R.vig, ...vig }, ...(vig && code === '20' && { vigW: 29 }) } };
}
const SEAMLESS_CODES = SEAMLESS ? Object.keys(SEAMLESS_REGIONS) : [];
const seamlessProvMesh: Record<string, any> = {};
/** granice prowincji jednego regionu (fokus wektorowy, B-153), liczone przy pierwszym fokusie regionu */
let provMeshWhere: ((keep: (reg: string) => boolean) => any) | null = null;
const focusProvMesh = new Map<string, any>();
const provincesReady = loadProvinces().then((p) => {
  ({ provinces, provincesMesh } = p);
  provMeshWhere = p.meshWhere;
  if (!SEAMLESS) return;
  provincesMesh = p.meshWhere((c) => !SEAMLESS_CODES.includes(c));
  for (const code of SEAMLESS_CODES) seamlessProvMesh[code] = p.meshWhere((c) => c === code);
});
const projection = createProjection();
const interior = createInterior(projection);

// ---------- warstwy SVG ----------
const defs = svg.append('defs');
for (const [name, inner] of ICONS) defs.append('symbol').attr('id', `ic-${name}`).attr('viewBox', '0 0 64 64').html(inner);
// fale na morzu: deseń w jednostkach mapy, przeskalowany w rescale(), żeby miał stały rozmiar na ekranie
const waves = defs.append('pattern').attr('id', 'waves').attr('patternUnits', 'userSpaceOnUse').attr('width', 26).attr('height', 12);
waves.append('path').attr('d', 'M0 8q6.5-6 13 0t13 0').attr('fill', 'none').attr('stroke', 'var(--sea-wave)').attr('stroke-width', 1.2);

const viewport = svg.append('g').attr('class', 'viewport');
const gSea = viewport.append('rect').attr('class', 'sea').attr('fill', 'url(#waves)');
const gLandShadow = viewport.append('path').attr('class', 'land-shadow');
// pilot ?seamless: cień lądu i granice prowincji każdego regionu z mapą z papieru w osobnych grupach, które
// src/map/seamless.ts przygasza
const seamlessUnder: Record<string, SVGGElement[]> = {};
const underGroup = (code: string) => { const g = viewport.append('g'); (seamlessUnder[code] ??= []).push(g.node()!); return g; };
const gSeamlessShadow = SEAMLESS_CODES.map((code) => [code, underGroup(code).append('path').attr('class', 'land-shadow')] as const);
const gRegions = viewport.append('g').attr('class', 'regions');
// spód z papieru całych Włoch pod regionami (B-203, src/map/relief.ts), domyślnie od B-209; ?relief=off przywraca dawny wygląd
// dane spodu (~170 kB) to osobny chunk, ładowany dopiero, gdy widać mapę kraju (loadRelief niżej: start bez planera i objaśnienia,
// zamknięcie planera albo objaśnienia); pierwszy render() je wyprzedza, więc po załadowaniu jedno przerysowanie
let drawRelief: (() => void) | null = null;
/** próba ?fun: żywe morze pod mapą kraju (src/map/fun.ts), wczytywane razem ze spodem kraju */
let fun: Fun | null = null;
let reliefAsked = new URLSearchParams(location.search).get('relief') === 'off';
const gProvinces = viewport.append('g').attr('class', 'provinces');
const gProvBorders = viewport.append('path').attr('class', 'prov-borders');
// granice prowincji regionu z fokusem wektorowym (B-153): w fokusie pozostałe granice prowincji znikają (style.css)
const gFocusProvBorders = viewport.append('path').attr('class', 'prov-borders prov-focus');
const gSeamlessProvBorders = SEAMLESS_CODES.map((code) => [code, underGroup(code).append('path').attr('class', 'prov-borders')] as const);
const gRegBorders = viewport.append('path').attr('class', 'reg-borders');
// obrys wybranego regionu w kolorze akcentu, nad granicami (docs/PLAN-UX.md, krok 2)
const gSelected = viewport.append('path').attr('class', 'region-outline');
const gLabels = viewport.append('g').attr('class', 'labels');
const gCapitals = viewport.append('g').attr('class', 'capitals');

const path = geoPath(projection);
// styl mapy 'voxel' (?design=voxel, B-093): wioski (działki plansz stolic) w prawdziwych miejscach po przybliżeniu do
// regionu, plus dema szlaków (src/map-plots.ts). W domyślnym stylu modułu wiosek i workera obrazków nie ma w ogóle.
// Wczytany tu, przed znacznikami niżej, bo jego warstwa ma leżeć pod nimi (insert przed .capitals).
// Nieudane wczytanie (brak sieci, plik spod starej nazwy po wdrożeniu; B-100) nie zatrzymuje startu mapy: zostaje styl
// 'plain' (mapPlots = null). Przy błędzie wstępnego pobierania import może też zwrócić undefined zamiast wyjątku
// (vite:preloadError w src/explainers/index.ts przeładowuje wtedy raz stronę), więc wynik importu sprawdza ten sam try, a błąd wykonania createMapPlots ma osobny komunikat (B-143).
let mapPlots: ReturnType<typeof import('./map-plots').createMapPlots> | null = null;
if (mapDesign() === 'voxel') {
  try {
    const mod = await import('./map-plots');
    if (!mod) throw new Error('empty module'); // preloadError: import bez wyjątku
    try {
      mapPlots = mod.createMapPlots(viewport, projection, (key, trigger) => showExplainer('capitals', trigger, key),
        SEAMLESS ? (city) => SEAMLESS_CODES.find((code) => CAPITAL_OF_REGION[code] === city) : undefined);
    } catch (e) {
      console.warn('map plots: module loaded but failed to run, showing the plain map style', e);
    }
  } catch (e) {
    console.warn('map plots: module failed to load, showing the plain map style', e);
  }
}
// znacznik miejsca pochodzenia otwartego dania (pole coords), nad wioskami, pod stolicami
const gOrigin = viewport.insert('g', '.capitals').attr('class', 'origin-pin');
// warstwy mapy (docs/PLAN-UX.md, krok 6): znaczniki nad wioskami, pod stolicami
const layers = createMapLayers(svg, viewport.insert('g', '.capitals').attr('class', 'map-layer'), {
  projection: (p) => projection(p), path, regions: () => regions,
  onSeasons: (t) => showExplainer('seasons', t),
  onPassport: (code, t) => showExplainer('passport', t, code),
  provinceCentroid: (acr) => { const p = provinces.find((x) => x.properties.prov_acr === acr); return p ? (path.centroid(p) as [number, number]) : null; },
  onDish: (id) => { const d = dishes.find((x) => x.id === id); if (d) openDish(d); },
  // okolica otwarta z linku jest na mapie także wtedy, gdy jest draftem bez flagi demo
  areas: () => { const open = openAreaId(), list = visibleAreas(); const a = open ? areaById(open) : undefined; return a && !list.includes(a) ? [...list, a] : list; },
  onArea: (id, spotIds) => openArea(id, spotIds),
  onSpot: (id) => openSpot(id),
});
/** Okolica otwartej karty okolicy albo miejsca (warstwa Places). */
function openAreaId() {
  const p = state.panel;
  return p.kind === 'area' ? p.id : p.kind === 'spot' ? spotById(p.id)?.area.id : undefined;
}
// numerki nitki stoją w środkach prowincji, które dochodzą później niż mapa
provincesReady.then(() => { if (layers.layer === 'thread') layers.draw(); });
let width = 0;
let height = 0;

const zoom = d3zoom<SVGSVGElement, unknown>()
  .scaleExtent([1, MAX_K])
  .on('zoom', (e) => {
    state.transform = e.transform;
    viewport.attr('transform', e.transform.toString());
    const prevDetail = state.k >= PROVINCE_K, prevK = state.k;
    state.k = e.transform.k;
    if (prevDetail !== state.k >= PROVINCE_K) updateLevel();
    rescale();
    fun?.camera(state.transform, state.k >= PROVINCE_K);
    if (SEAMLESS) seamlessZoom(e.sourceEvent);
    // fokus regionu (B-131): oddalenie poniżej progu przenikania wychodzi z fokusu; programowy ruch kamery fokusu
    // (wejście z widoku kraju, zmiana okna) przechodzi przez małe k, więc wtedy nie. Tylko krok, który faktycznie oddala:
    // gest przerywający lot wejścia (przesunięcie, stuknięcie, przybliżenie) przy k < FOCUS_OUT_K fokusu nie zdejmuje
    if (focusCode && !focusFly && state.k < FOCUS_OUT_K && state.k < prevK) {
      // fokus ze scrolla znika tak, jak przyszedł: razem z panelem regionu (danie otwarte w fokusie zostaje)
      if (focusAuto && state.panel.kind === 'region') clearSelection(); else leaveFocus();
    }
    scrollAim = state.k > prevK ? gestureFocus(e.sourceEvent) : null;
  })
  // po obsłudze kliknięcia (mouseup kończy gest przed click) i po zmianach panelu z tego samego kroku
  .on('end.scrollfocus', () => { const aim = scrollAim; scrollAim = null; window.setTimeout(() => scrollFocus(aim)); })
  // w trakcie gestu i lotu kamery bez obrysów regionów nad spodem kraju (style.css, .zooming): to one, nie spód, zjadały klatki zoomu (B-209)
  .on('start.zooming', () => { svg.classed('zooming', true); fun?.rest(true); })
  .on('end.zooming', () => { svg.classed('zooming', false); fun?.rest(false); });
svg.call(zoom).on('dblclick.zoom', null);

// ---------- pilot płynnego przybliżania (B-079, domyślny od B-094): spód mapy z papieru regionu w kamerze mapy ----------
// Moduł (src/map/seamless.ts) i dane regionu wczytują się dopiero, gdy przybliżenie przekracza ok. ×1,8, a gest celuje
// w region (targetedRegions, regionAt); każdy region osobno (SEAMLESS_REGIONS), więc Kalabria nie pobiera Sardynii i odwrotnie.
// Z ?seamless=off (src/demo-flags.ts) nic z tego się nie wykonuje. ?seamless=img: bitmapa, jedna próba na region i stronę
// (B-085).
const SEAMLESS_MODE = new URLSearchParams(location.search).get('seamless') === 'img' ? 'img' : 'svg';
const seamless = new Map<string, Seamless>(), seamlessLoading = new Set<string>();
/** zapas (px ekranu) wokół regionu, w którym punkt gestu albo środek kadru nad morzem jeszcze celuje w region */
const FOCUS_PX = 24;
/** prostokąty regionów i ich granice po rzucie (px mapy przy k = 1), liczone raz na projekcję (render czyści) */
const regionBounds = new Map<string, [[number, number], [number, number]]>(), regionRings = new Map<string, Float64Array[]>();
/** Prostokąt regionu w px mapy przy k = 1. */
function regionBox(code: string) {
  let bb = regionBounds.get(code);
  if (!bb) {
    const f = regions.find((r) => r.properties.reg_istat_code === code);
    if (!f) return null;
    regionBounds.set(code, (bb = path.bounds(f)));
  }
  return bb;
}
/** Prostokąt regionu na ekranie, poszerzony o `pad` px mapy przy k = 1. */
function regionRect(code: string, pad = 0) {
  const bb = regionBox(code);
  if (!bb) return null;
  const [[x0, y0], [x1, y1]] = bb, t = state.transform;
  return [t.apply([x0 - pad, y0 - pad]), t.apply([x1 + pad, y1 + pad])];
}
/** Czy region (prostokąt poszerzony o `pad`) jest choć trochę w kadrze: wtedy wczytany spód i naklejki się rysują. */
function regionInView(code: string, pad = 0) {
  const r = regionRect(code, pad);
  if (!r) return false;
  const [a, b] = r;
  return !(b[0] < 0 || b[1] < 0 || a[0] > width || a[1] > height);
}
/** Pierścienie granicy regionu po rzucie, px mapy przy k = 1 (x0, y0, x1, y1, …). */
function regionRingsOf(f: Geo<RegionProps>) {
  const code = f.properties.reg_istat_code;
  let rs = regionRings.get(code);
  if (!rs) {
    const g = f.geometry;
    rs = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flat().map((ring) => {
      const a = new Float64Array(ring.length * 2);
      ring.forEach((ll, i) => { const q = projection(ll as [number, number])!; a[2 * i] = q[0]; a[2 * i + 1] = q[1]; });
      return a;
    });
    regionRings.set(code, rs);
  }
  return rs;
}
/** Czy punkt (px mapy przy k = 1) leży na lądzie regionu: parzystość przecięć po wszystkich pierścieniach (dziury też). */
function regionHas(f: Geo<RegionProps>, c: [number, number]) {
  let inside = false;
  for (const r of regionRingsOf(f)) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const yi = r[i + 1], yj = r[j + 1];
    if (yi > c[1] !== yj > c[1] && c[0] < ((r[j] - r[i]) * (c[1] - yi)) / (yj - yi) + r[i]) inside = !inside;
  }
  return inside;
}
/** Odległość punktu (px mapy przy k = 1) od brzegu regionu, w tych samych px: najbliższy odcinek granicy po rzucie. */
function regionDist(f: Geo<RegionProps>, c: [number, number]) {
  let best = Infinity;
  for (const r of regionRingsOf(f)) for (let i = 2; i < r.length; i += 2) {
    const ax = r[i - 2], ay = r[i - 1], dx = r[i] - ax, dy = r[i + 1] - ay, l = dx * dx + dy * dy;
    const u = l ? Math.max(0, Math.min(1, ((c[0] - ax) * dx + (c[1] - ay) * dy) / l)) : 0;
    const ex = ax + u * dx - c[0], ey = ay + u * dy - c[1], d = ex * ex + ey * ey;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
/** Region ISTAT pod punktem (px ekranu mapy): ten, na którego lądzie leży, a nad morzem najbliższy z tych, do których
 *  jest najwyżej FOCUS_PX (wybrzeże, wyspy) albo w których prostokącie leży (środek zatoki, jak dawniej); inaczej null.
 *  Liczy się przy każdym kroku zoomu powyżej ×1,8, póki któryś region jest niewczytany, więc najpierw odsiewa regiony po
 *  prostokącie z zapasem FOCUS_PX i kończy od razu (null), gdy wśród nich nie ma żadnego z `want` (wynik spoza `want`
 *  i tak niczego nie wczytuje). Ląd i odległość liczą się tylko dla tych kandydatów, na granicach po rzucie zapisanych
 *  przy k = 1 (bez trygonometrii na krok; ląd po rzucie różni się od lądu na sferze o ułamek piksela przy brzegu). */
function regionAt(p: [number, number], want: ReadonlySet<string>) {
  const t = state.transform, c = t.invert(p), pad = FOCUS_PX / t.k;
  const cand: { f: Geo<RegionProps>; inBox: boolean }[] = [];
  let wanted = false;
  for (const f of regions) {
    const code = f.properties.reg_istat_code, [[x0, y0], [x1, y1]] = regionBox(code)!;
    if (c[0] < x0 - pad || c[0] > x1 + pad || c[1] < y0 - pad || c[1] > y1 + pad) continue;
    cand.push({ f, inBox: c[0] >= x0 && c[0] <= x1 && c[1] >= y0 && c[1] <= y1 });
    wanted ||= want.has(code);
  }
  if (!wanted) return null;
  const on = cand.find((r) => r.inBox && regionHas(r.f, c));
  if (on) return on.f.properties.reg_istat_code;
  let best: string | null = null, bestD = Infinity;
  for (const { f, inBox } of cand) {
    const d = regionDist(f, c) * t.k;
    if ((inBox || d <= FOCUS_PX) && d < bestD) { bestD = d; best = f.properties.reg_istat_code; }
  }
  return best;
}
/** Czy gest celuje w region (B-095): punkt gestu (kursor przy kółku i przesuwaniu, środek palców) albo środek kadru leży
 *  w regionie. Dawniej wystarczał region gdziekolwiek w kadrze, więc na telefonie przybliżanie Lacjum ×2,5 pobierało
 *  Sardynię. Przyciski +/− i kadrowanie regionu nie mają punktu gestu: środek kadru, liczony jak w zoomToFeature
 *  w części mapy nad kartą panelu (na telefonie; na komputerze karta nie zasłania mapy), a przyciski +/− także środek
 *  całego SVG, wokół którego przybliżają (B-102).
 *  Do B-103 „w regionie” znaczyło „w prostokącie regionu z zapasem FOCUS_PX”, ale prostokąty regionów południa zachodzą
 *  na siebie (Basilicata leży prawie cała w prostokącie Apulii), więc przybliżanie jednego regionu pobierało dwa–trzy
 *  sąsiednie. Teraz punkt celuje w jeden region, ten spod regionAt. Przy przybliżaniu z punktem gestu (kółko,
 *  szczypanie) liczy się tylko on, bo środek kadru przy przybliżaniu kółkiem nad Bari przechodzi przez Molise
 *  i Kampanię; przy przesuwaniu (k bez zmiany) także środek kadru, bo kursor zostaje nad chwyconym miejscem, a w kadr
 *  wjeżdża inny region. */
function targetedRegions(ev: Event | null | undefined, zooming: boolean, want: ReadonlySet<string>) {
  const focus = gestureFocus(ev);
  const centre: [number, number] = seamlessAim ? state.transform.apply(seamlessAim) : [width / 2, Math.max(120, height - sheet.inset()) / 2];
  // bez punktu gestu (przyciski +/−, B-102) przybliżenie obraca się wokół środka całego SVG, który na telefonie leży wyżej niż
  // środek części nad kartą: region stojący pośrodku ekranu też ma się wczytać od razu
  const mid: [number, number] = [width / 2, height / 2];
  const aim = !focus && !seamlessAim && (mid[0] !== centre[0] || mid[1] !== centre[1]) ? [mid] : [];
  return [...(focus ? [focus] : []), ...(focus && zooming ? [] : [centre]), ...aim].map((p) => regionAt(p, want));
}
/** Punkt gestu w pikselach mapy: kursor albo środek palców; null bez zdarzenia (przejście kamery, przyciski). */
function gestureFocus(ev: Event | null | undefined): [number, number] | null {
  const ps = ev ? pointers(ev, svg.node()) : [];
  if (!ps.length) return null;
  return [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length];
}
/** skala z poprzedniego kroku: czy bieżący krok przybliża (kółko, szczypanie), czy tylko przesuwa */
let seamlessK = 1;
/** Środek kadru docelowego (px mapy przy k = 1) w czasie przejścia kamery z zoomToFeature: przejście z widoku kraju na
 *  Basilicatę na telefonie prowadzi środek kadru przez Apulię, więc dawniej pobierało też ją. null poza przejściem. */
let seamlessAim: [number, number] | null = null;
function seamlessZoom(ev?: Event | null) {
  const zooming = state.k !== seamlessK;
  seamlessK = state.k;
  const focus = focusCode ?? focusHold;
  for (const code of SEAMLESS_CODES) {
    const s = seamless.get(code);
    // spód i naklejki poza kadrem nie rysują się (display: none); zapas na naklejki wystające za wybrzeże (B-086);
    // przy fokusie innego regionu (B-131) region jest wyłączony: płaska sylwetka bez spodu i naklejek
    if (s) s.zoom(state.k, regionInView(code, 20), !!focus && code !== focus);
  }
  if (state.k < 1.8) return;
  // w fokusie (B-131) sąsiedzi i tak się nie rysują, więc się nie wczytują
  const want = new Set(SEAMLESS_CODES.filter((code) => !seamless.has(code) && !seamlessLoading.has(code) && (!focus || code === focus)));
  if (!want.size) return;
  for (const code of targetedRegions(ev, zooming, want)) if (code && want.has(code)) { want.delete(code); loadSeamless(code); }
}
/** Same pliki regionu w tle po najechaniu, bez rysowania: spód jest gotowy, zanim scroll dojdzie do przenikania.
 *  Chwila zwłoki, żeby kursor w drodze przez Włochy nie pobierał każdego regionu. */
let prefetchTimer = 0;
function prefetchSeamless(code: string) {
  clearTimeout(prefetchTimer);
  if (seamless.has(code) || seamlessLoading.has(code) || !SEAMLESS_CODES.includes(code)) return;
  prefetchTimer = window.setTimeout(() => void Promise.all([import('./map/seamless'), paperMap(code), import('./map/focus-places').then((m) => m.cityTags(CAPITAL_OF_REGION[code]!))]).catch(() => {}), 120);
}
function loadSeamless(code: string) {
  seamlessLoading.add(code);
  void Promise.all([import('./map/seamless'), paperMap(code), import('./map/focus-places').then((m) => m.cityTags(CAPITAL_OF_REGION[code]!))]).then(async ([m, { R, clip, dio, decor }, tags]) => {
    await m.loadExtras();
    const s = m.createSeamless({
      R, clip, dio, tags, after: gRegions.node()!, projection, mode: SEAMLESS_MODE,
      region: () => gRegions.select<SVGPathElement>(`path[data-region="${code}"]`).node(),
      under: seamlessUnder[code],
      home: () => frameK(focusFeature(regions.find((r) => r.properties.reg_istat_code === code)!), 9, FOCUS_K),
      // naklejki z winietami (B-086): nad prowincjami, pod nazwami regionów, wioskami, znacznikami warstw i stolicami
      stickersBefore: gLabels.node()!,
      // naklejka miejsca w fokusie tego regionu: sama duża karta (B-137); winieta stolicy i naklejki poza fokusem: plansza
      open: (key, trigger) => {
        const place = key.split('/')[1];
        const board = () => showExplainer('capitals', trigger as HTMLElement, key);
        // bez karty (albo kawałek karty się nie wczytał, np. sieć): plansza na tym miejscu, jak przed B-137
        if (place && focusCode === code) void openFocusPlace(place).then((ok) => { if (!ok) board(); }, board);
        // sama stolica w fokusie: jej książka z miejscami i daniami (B-237)
        else if (focusCode === code) void loadFc().then((m) => (focusCode === code ? m.openCapital(code) : true)).then((ok) => { if (!ok) board(); }, board);
        else board();
      },
      // komputer: danie w fokusie rozłożone na kartce swojego miejsca (B-257); telefon, mapa kraju i brak kartki: panel
      openDish: (id) => { const d = dishes.find((x) => x.id === id); if (d) openDish(d); },
    });
    await s.ready;
    seamless.set(code, s);
    if (decor) dioMaps.set(code, R);
    s.focus(code === focusCode);
    frameSync();
    if (code === focusCode) fillPlaces(code);
    s.zoom(state.k, regionInView(code, 20), !!focusCode && code !== focusCode);
    watchMotion();
  }).catch((e) => {
    // błąd sieci: następny krok zoomu spróbuje jeszcze raz; bitmapa (?seamless=img) tylko raz na region
    // (diorama to też bitmapa: następna próba idzie bez niej)
    if (dioramas.delete(code)) seamlessLoading.delete(code);
    else if (SEAMLESS_MODE === 'svg') seamlessLoading.delete(code);
    console.warn('seamless: paper base failed to load for region', code, e);
  });
}

// ---------- fokus regionu (B-131, D-052; B-153, D-058; docs/WIDOK-PLANSZY.md, „Fokus regionu”) ----------
// Kliknięcie regionu, także herbu jego stolicy, zamiast planszy wjeżdżającej z lewej przybliża kamerę mapy kraju do regionu
// (co najmniej FOCUS_K, przy mapie z papieru pełne krycie spodu), a pozostałe regiony gasną do płaskich, przyciemnionych
// sylwetek bez spodów z papieru, naklejek i granic prowincji (seamlessZoom, klasa .region-focus w style.css): w kadrze
// rysuje się najwyżej jeden spód. Region z mapą z papieru (SEAMLESS_REGIONS, paper) ma w fokusie ten spód z podpisami
// naklejek (src/map/seamless.ts, focus); inne regiony (fokus wektorowy, B-153) zostają przy mapie wektorowej (granice
// prowincji jako rysunek, herb stolicy, od B-157 miasta i pieczątki dań, znaczniki warstw), więc region dołączający do SEAMLESS_REGIONS dostaje fokus
// z papieru sam. Panel regionu (komputer) albo zwinięta karta (telefon) jak przy selectRegion. Adres fokusu regionu
// z mapą z papieru to adres planszy stolicy (#explainer/capitals/<miasto>), który od B-131 otwiera fokus (route); inne
// regiony mają adres regionu #region/<kod ISTAT>, a adres ich planszy dalej otwiera planszę. Wejście kliknięciem dodaje
// wpis w historii. Wyjście: morze, Esc, oddalenie poniżej FOCUS_OUT_K, inny region w panelu (zdejmują wpis, kamera
// zostaje) albo „wstecz” (wraca panel i kadr sprzed fokusu). Kliknięcie przygaszonego sąsiada przenosi fokus (bez nowego
// wpisu). Herb stolicy regionu z fokusem otwiera planszę (D-053). Z ?seamless=off fokusu nie ma.
/** = FADE_K1 i FADE_K0 w src/map/seamless.ts (moduł wczytuje się leniwie, więc liczby są tu przepisane) */
const FOCUS_K = 4, FOCUS_OUT_K = 2.2;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
/** region z fokusem albo null */
let focusCode: string | null = null;
/** znacznik programowego ruchu kamery fokusu (zoomToFocus, zmiana okna): w jego trakcie małe k nie wychodzi z fokusu */
let focusFly: object | null = null;
/** mapa sprzed fokusu (panel, zaznaczenie, kadr): „wstecz” z fokusu do niej wraca */
type MapUnder = { panel: PanelState; region: string | null; t: ZoomTransform };
let focusUnder: MapUnder | null = null;
/** `boardOwn`: wpis planszy ma pod sobą wpis aplikacji, więc ✕ może go zdjąć. `userClosing`: zamyka użytkownik (✕, Esc,
 *  „← Lazio”, „← All of Italy”), nie router. `regionPop`: wpis planszy właśnie znika, a pod nim jest region (fmRegion). */
let boardOwn = false, userClosing = false, regionPop = false;
/** wyjście bez „wstecz” zdejmuje wpis fokusu (history.back); `then` po popstate */
let focusPop: { then?: () => void; from: string } | null = null;
/** zdarzenie hashchange po tym zdjęciu nie idzie do routera (adres i panel ustawia już leaveFocus) */
let focusSkip: { h: string; t: number } | null = null;
/** Fokus ze scrolla (scrollFocus), jeszcze bez własnego wpisu w historii: „wstecz” go nie dotyczy, daje mu go ownFocus. */
let focusAuto = false;
/** Widok sprzed fokusu, z którego otwarto danie (fmFocusDish, B-229) albo planszę (fmRegion): gdy fokus skończy się na daniu (plansza, danie z innego
 *  regionu), „wstecz” na wpis fokusu dostaje go z powrotem (`code`: region wpisu) i następny „wstecz” wraca na całą mapę. */
let dishUnder: (MapUnder & { code: string }) | null = null;
/** region pod planszą, która z niego przeniknęła (boardMorph): mapa pod spodem wygląda jak w fokusie do jej zamknięcia */
let focusHold: string | null = null;
/** punkt ostatniego kroku przybliżania (kursor, palce); null: przesuwanie, oddalanie, przyciski */
let scrollAim: [number, number] | null = null;
/** regiony, z których użytkownik wyszedł (morze, Esc) bez oddalania: scroll nie włącza ich fokusu od nowa */
let scrollSkip: string[] = [];
/** „wstecz” z fokusu (exitFocusBack) przywraca panel bez zapisu adresu: adres wpisu, na który przeszła przeglądarka,
 *  zostaje dla routera (np. #dish/… z linku), zamiast zniknąć pod syncHash */
let focusRestoring = false;
/** Czy region dostaje fokus: każdy region mapy, póki działa płynne przybliżanie (bez ?seamless=off). */
const canFocus = (code: string) => SEAMLESS && regionsMeta.has(code);
/** Czy fokus regionu ma spód z mapy z papieru i duże karty miejsc (B-131, B-137); inaczej fokus wektorowy (B-153). */
const paper = (code: string) => SEAMLESS_CODES.includes(code) && !!CAPITAL_OF_REGION[code];
/** B-168/B-170 (D-070, D-071): na telefonie region ze stolicą z planszą otwiera od razu planszę, nie fokus regionu. */
const phoneBoard = (code: string) => isPhone() && canFocus(code) && !!CAPITAL_OF_REGION[code];
const focusHash = (code: string) => paper(code) ? `#explainer/capitals/${CAPITAL_OF_REGION[code]}` : `#region/${code}`;
/** Region z mapą z papieru, którego fokus otwiera adres planszy tego miasta (#explainer/capitals/<miasto>), albo undefined. */
const focusOfCity = (city: string) => Object.keys(CAPITAL_OF_REGION).find((code) => CAPITAL_OF_REGION[code] === city && canFocus(code) && paper(code));

/* Duża karta miejsca w fokusie (B-137, D-054; src/map/focus-card.ts, wczytywany leniwie): naklejka miejsca albo wiersz listy
   miejsc w panelu otwiera samą kartę z planszy stolicy nad mapą kraju; fokus i kamera zostają pod spodem. Karta ma własny
   wpis w historii z własnym adresem (#explainer/capitals/<miasto>/<miejsce>, znacznik fmFocusCard), więc „wstecz” zamyka
   kartę i zostawia fokus (hashchange: adres wraca do wpisu pod kartą, router go pomija). Zamknięcie przyciskiem, Esc,
   przesunięciem albo daniem z karty zdejmuje wpis (history.back) tylko, gdy jest na wierzchu, a zdarzenie hashchange po
   nim też nie idzie do routera (fcPop), więc nic nie otwiera fokusu ani planszy od nowa. Przeładowanie i „dalej” na wpis
   karty przejmują go (znacznik zostaje w stanie historii), jak duża karta na telefonie (B-080). */
type FocusCardMod = typeof import('./map/focus-card');
let fcMod: FocusCardMod | null = null;
const loadFc = () => import('./map/focus-card').then((m) => (fcMod = m));
/** token wpisu otwartej karty w historii */
let fcTok = '';
/** zdejmowanie wpisu karty po zamknięciu przyciskiem (history.back); `then`: np. danie z karty */
let fcPop: { then?: () => void } | null = null;
/** adres z miejscem czeka na kartę (dane w drodze): syncHash go nie nadpisuje */
let fcHold = false;
const placeHash = (code: string, id: string) => `${focusHash(code)}/${encodeURIComponent(id)}`;
const fcOpen = () => !!fcMod?.isOpen();
/** Karta miejsca `id` regionu z fokusem; false, gdy miejsce nie ma karty. */
async function openFocusPlace(id: string): Promise<boolean> {
  const code = focusCode;
  if (!code) return false;
  const m = await loadFc();
  if (focusCode !== code) return false;
  return m.openPlace(code, id, {
    opened(pid) {
      // przeładowanie albo „dalej” na wpis karty: ten wpis już jest
      if (history.state?.fmFocusCard) { fcTok = history.state.fmFocusCard; return; }
      fcTok = `${Date.now()}`;
      history.pushState({ fmFocusCard: fcTok }, '', placeHash(code, pid));
    },
    paged: (pid) => history.replaceState(history.state, '', placeHash(code, pid)),
    userClose(then) {
      if (fcTok && history.state?.fmFocusCard === fcTok) {
        const pop = { then };
        fcPop = pop; fcTok = '';
        history.back();
        // zapas, gdyby hashchange nie przyszedł
        window.setTimeout(() => { if (fcPop === pop) { fcPop = null; syncHash(); then?.(); } }, 800);
        return true;
      }
      fcTok = '';
      return false;
    },
    hasEntry: () => !!fcTok,
    openDish: (did) => { const d = dishes.find((x) => x.id === did); if (d) openDish(d); },
    phone: isPhone,
  });
}
/** Danie z regionu w fokusie jako kartka na środku (B-261, src/map/dish-card.ts); inaczej stoi w panelu. */
const dishOnCard = (p: PanelState) => p.kind === 'dish' && DISH_CARD && !!fcMod && !!focusCode && !isPhone() && !explainerOpen && !planOpen && viewPrefs.view !== 'list'
  && dishes.find((x) => x.id === p.id)?.region === focusCode;
/** skąd otwarto kartkę dania: przewinięcie panelu i wiersz (panel rysuje się od nowa) albo ikona na mapie */
let cardFrom: { top: number; el: Element | null } | null = null;
/** mapka regionu na kartce dania: obrys z mapy kraju i punkty miejsc */
function miniMap(code: string, points: [number, number][]) {
  const f = regions.find((r) => r.properties.reg_istat_code === code)!, [[x0, y0], [x1, y1]] = path.bounds(f), m = Math.max(x1 - x0, y1 - y0) * 0.09;
  return `<svg class="dc-map" viewBox="${x0 - m} ${y0 - m} ${x1 - x0 + 2 * m} ${y1 - y0 + 2 * m}" aria-hidden="true"><path d="${path(f)}"/>${points.map((p) => { const [x, y] = projection(p)!; return `<circle cx="${x}" cy="${y}" r="${m * 0.75}"/>`; }).join('')}</svg>`;
}
function showDishOnCard(id: string, render: (el: HTMLElement) => void) {
  const code = focusCode!, d = dishes.find((x) => x.id === id)!, m = fcMod!;
  if (!m.dishBody()) cardFrom = { top: panelEl.scrollTop, el: document.activeElement };
  m.showDishCard({
    title: d.name.it, region: regionName(code), render, places: m.dishPlaces(code, id), map: (pts) => miniMap(code, pts),
    // region: kartka znika, a mapa pokazuje cały region, także po przybliżeniu do jednego miejsca
    openRegion: () => { pickRegion(code); zoomToFocus(code); },
    openPlace: (place, b) => {
      const board = () => showExplainer('capitals', b, `${CAPITAL_OF_REGION[code]}/${place}`);
      void openFocusPlace(place).then((ok) => { if (!ok) board(); }, board);
    },
    close: () => pickRegion(code),
    covered: () => explainerOpen || planOpen || fcOpen(),
  });
}
/** wiersze listy miejsc regionu, raz wczytane (panel przerysowuje się np. po oznaczeniu dania) */
const placeRowsOf = new Map<string, PlaceGroupRow[]>();
/** Lista miejsc w panelu fokusu (sekcja data-places z panel.ts). Mapa z papieru: naklejki regionu z danymi kart, gdy obie
 *  rzeczy są wczytane; wiersz otwiera dużą kartę miejsca. Fokus wektorowy (B-153): miejsca z planszy stolicy
 *  (src/map/focus-places.ts, leniwie: poza kawałkiem startowym); wiersz otwiera planszę na tym miejscu, która zdejmuje fokus (D-053). Region bez planszy
 *  stolicy listy nie ma. */
function fillPlaces(code: string) {
  const sec = panelEl.querySelector<HTMLElement>('[data-places]'), city = CAPITAL_OF_REGION[code];
  const s = seamless.get(code), onPaper = paper(code);
  if (!sec || !sec.hidden || !city || (onPaper && !s)) return;
  const show = (rows: PlaceGroupRow[]) => {
    if (!sec.isConnected || focusCode !== code || !rows.length) return;
    const groups = onPaper && DISH_CARD;
    sec.innerHTML = groups ? placeGroupsHtml(rows) : placeRowsHtml(rows, onPaper ? 'Places on the map' : 'Places on the board');
    sec.hidden = false;
    // „Dishes” tylko z daniami, których nie ma przy żadnym miejscu (B-225); ukryte, nie usunięte: wracają po wyjściu z fokusu
    const shown = new Set(rows.flatMap((r) => r.dishes)), rest = panelEl.querySelector<HTMLElement>('[data-region-dishes]')!;
    const lis = [...rest.querySelectorAll<HTMLElement>('li')];
    for (const li of lis) li.hidden = shown.has(li.querySelector<HTMLElement>('[data-id]')!.dataset.id!);
    rest.hidden = lis.length > 0 && lis.every((li) => li.hidden);
    sec.querySelectorAll<HTMLButtonElement>('[data-place]').forEach((b) => (b.onclick = () => {
      const d = dishes.find((x) => x.id === b.dataset.id);
      if (d) return openDish(d);
      // nagłówek stolicy: jej plansza, jak ikona na mapie
      if (!b.dataset.place) return showExplainer('capitals', b, city);
      const key = `${city}/${b.dataset.place!}`;
      if (!onPaper) return showExplainer('capitals', b, key);
      void openFocusPlace(b.dataset.place!).then((ok) => { if (!ok) showExplainer('capitals', b, key); }, () => showExplainer('capitals', b, key));
    }));
  };
  const known = placeRowsOf.get(code);
  if (known) return show(known);
  // kawałek karty albo miasta się nie wczytał: listy nie ma, panel jak poza fokusem
  const rows: Promise<PlaceGroupRow[]> = onPaper ? loadFc().then((m) => m.placeRows(code, s!.places.map((p) => p.id))) : import('./map/focus-places').then((m) => m.boardPlaces(city));
  void rows.then((r) => { placeRowsOf.set(code, r); show(r); }, () => {});
}

const allRegions = new Set(regions.map((r) => r.properties.reg_istat_code));
const midMap = (): [number, number] => [width / 2, height / 2];
/** Fokus ze scrolla: po geście, który kończy się przy co najmniej FOCUS_K, region pod kursorem (przybliżanie) albo w środku
 *  kadru dostaje ten sam fokus co po kliknięciu, bez lotu kamery i bez wpisu w historii. Tylko z panelu startowego
 *  i panelu regionu, żeby scroll nie zamykał otwartego dania; na telefonie nie (D-070: tam region otwiera planszę). */
function scrollFocus(aim: [number, number] | null) {
  if (state.k < FOCUS_OUT_K) scrollSkip = [];
  if (state.k < FOCUS_K || isPhone() || focusFly || explainerOpen || planOpen || fcOpen() || layers.layer !== 'capitals'
    || viewPrefs.view === 'list' || (state.panel.kind !== 'intro' && state.panel.kind !== 'region')) return;
  const p = aim ?? midMap(), code = regionAt(p, allRegions);
  if (!code || code === focusCode || !canFocus(code) || scrollSkip.includes(code)) return;
  // region z fokusem trzyma go, póki jego ląd jest blisko: środek kadru np. Ligurii leży przy sąsiedzie albo w morzu
  const cur = focusCode && regions.find((r) => r.properties.reg_istat_code === focusCode);
  if (cur && regionDist(cur, state.transform.invert(p)) * state.k < Math.min(width, height) / 4) return;
  scrollSkip = [];
  const auto = !focusCode || focusAuto;
  enterFocus(code, 'replace', false);
  focusAuto = auto;
}
/** Świadome kliknięcie w fokusie ze scrolla (region, plansza) daje mu wpis w historii, jak fokusowi z kliknięcia: „wstecz”
 *  wraca do tego kadru, a nie poza stronę. */
function ownFocus() {
  if (!focusCode || !focusAuto || history.state?.fmFocusDish) return;
  const hash = location.hash;
  focusAuto = false;
  focusUnder = { panel: state.panel, region: state.selectedRegion, t: state.transform };
  setHash('');
  keepMapUnder();
  history.pushState({ fmFocus: 1 }, '', hash);
}

/** Plansza stolicy otwierana z fokusu jej regionu: kamera leci do kadru planszy, a plansza przenika nad tą samą mapą.
 *  Zwraca koniec lotu; undefined: wjazd z lewej (region bez spodu, inne miasto, dawna plansza 3×3, ograniczony ruch). */
function boardMorph(city: CapitalId | undefined): Promise<void> | undefined {
  const code = focusCode, s = code ? seamless.get(code) : undefined;
  if (!code || !s || isPhone() || reduceMotion.matches || CAPITAL_OF_REGION[code] !== city || new URLSearchParams(location.search).has('board3x3')) return;
  focusHold = code;
  const v = s.boardView(width, height);
  return new Promise((done) => {
    svg.transition().duration(500).call(zoom.transform, zoomIdentity.translate(v.x, v.y).scale(v.k)).on('end.morph interrupt.morph cancel.morph', () => done());
  });
}

/** Wejście w fokus albo przeniesienie go na inny region. `push`: nowy wpis w historii (kliknięcie); `replace`: adres
 *  bez wpisu (wejście z linku, powrót do wpisu fokusu, przeniesienie na sąsiada); `keep`: bez zmiany adresu (adres z miejscem,
 *  B-137). `frame`: kamera leci do regionu. `typed`: wpis dodała przeglądarka (wpisany adres, `<a href="#…">`, `location.hash`; B-186). */
function enterFocus(code: string, how: 'push' | 'replace' | 'keep', frame = true, typed = false) {
  // region z wyszukiwarki przy jego planszy: pod nią już jest wpis tego regionu, więc wracamy na niego
  if (how === 'push' && !focusCode && history.state?.fmRegion && location.hash === focusHash(code)) { regionPop = true; history.back(); return; }
  // B-229: z dania z powrotem do jego regionu („← Lazio”, kliknięcie regionu): wpis dania znika, zamiast powtórzyć adres fokusu
  if (how === 'push' && code === focusCode && history.state?.fmFocusDish) { history.back(); return; }
  const hash = focusHash(code);
  if (how === 'push' && code !== focusCode) dropFrame(); // losuje tylko nowe wejście: plansza i „wstecz” z niej mają tę samą ramę
  if (how === 'push') ownFocus();
  if (!focusCode) {
    focusUnder = (how === 'replace' && history.state?.fmFocus && dishUnder?.code === code && dishUnder) || { panel: state.panel, region: state.selectedRegion, t: state.transform };
    if (dishUnder?.code === code) dishUnder = null; // widok innego regionu czeka na jego wpis
    // znacznik fmFocus: ten wpis zdejmuje wyjście z fokusu (leaveFocus); setHash go zachowuje
    if (how === 'push' && location.hash !== hash) { keepMapUnder(); history.pushState({ fmFocus: 1 }, '', hash); }
    else if (how !== 'keep') setHash(hash);
    // B-186: nowy wpis z adresu (nie „wstecz”, „dalej” ani start) ma pod sobą wpis tej strony, więc jest wpisem fokusu jak po kliknięciu
    if (typed && how === 'replace' && !history.state) history.replaceState({ fmFocus: 1 }, '');
  } else if (how !== 'keep') setHash(hash);
  // B-167: fokus na wpisie planszy tego samego adresu (region z wyszukiwarki przy jego planszy) zdejmuje fmBoard,
  // inaczej „wstecz” i „dalej” otwierałyby planszę zamiast fokusu
  if (how !== 'keep' && history.state?.fmBoard && location.hash === hash) history.replaceState(null, '', hash);
  // `keep` (B-137): adres i wpis ustawia już router (adres z miejscem: fokus i jego duża karta)
  // dane dużej karty miejsca (B-137) w tle, zanim ktoś kliknie naklejkę albo listę miejsc; fokus wektorowy (B-153) ich
  // nie potrzebuje (miejsca otwierają planszę), a listę miejsc wczytuje fillPlaces
  if (paper(code)) void loadFc().then((m) => m.prefetch(code), () => {});
  focusCode = code;
  state.selectedRegion = code;
  // telefon: karta zwinięta do tytułu regionu, więcej mapy nad nią; przed kadrem, bo kadr liczy się nad kartą
  if (isPhone()) sheet.set('peek');
  if (paper(code) && !seamless.has(code) && !seamlessLoading.has(code)) loadSeamless(code);
  focusSync();
  if (frame) zoomToFocus(code);
  setPanel({ kind: 'region', code });
}
/** Rama dioramy wokół mapy: tylko w fokusie regionu z oprawą (DECOR), gdy jego spód jest już wczytany. */
function frameSync() {
  const code = focusCode ?? focusHold, R = code ? dioMaps.get(code) : undefined, frame = document.querySelector<HTMLElement>('.map-frame')!;
  document.getElementById('map-wrap')!.classList.toggle('dio-frame', !!R);
  if (R) frame.className = `fm-frame map-frame ${pickFrame(R, true)}`;
  // roślina regionu; bez rysowania od nowa przy każdej zmianie, żeby otwarta karteczka została otwarta
  if (frame.dataset.code !== (R?.code ?? '')) { frame.dataset.code = R?.code ?? ''; frame.innerHTML = regionPlant(R?.code); }
}
/** Klasa mapy, podpisy naklejek i wyłączeni sąsiedzi po zmianie fokusu. */
function focusSync() {
  const focus = focusCode ?? focusHold;
  svg.classed('region-focus', !!focus);
  frameSync();
  for (const [code, s] of seamless) s.focus(code === focus);
  drawFocusProv();
  drawFocusMarks();
  // herb stolicy regionu z fokusem otwiera planszę (napis dla czytnika ekranu)
  drawCapitals();
  seamlessZoom();
}
/** Granice prowincji regionu z fokusem wektorowym (B-153); na mapie z papieru przy pełnym kryciu spodu ich nie widać. */
function drawFocusProv() {
  const code = focusCode && !paper(focusCode) && provMeshWhere ? focusCode : null;
  if (code && !focusProvMesh.has(code)) focusProvMesh.set(code, provMeshWhere!((c) => c === code));
  gFocusProvBorders.attr('d', code ? path(focusProvMesh.get(code)) : null);
}

/* Miasta i pieczątki dań w fokusie wektorowym (B-157, D-061). Miasta: kropki i nazwy miast z scripts/flat-map/osm-places.json
   (OpenStreetMap, ten sam plik, z którego biorą miasta mapy z papieru), leżące w regionie, bez jego stolicy; plik wczytuje
   się leniwie przy pierwszym fokusie wektorowym. Dania: pieczątki dań regionu z włączonych kategorii, postawione jak
   pieczątki win na mapie napojów (placeDrinks: coords, środek prowincji, punkt regionu; kilka w jednym miejscu w siatce);
   pieczątka otwiera danie jak wiersz panelu. Nazwa miasta, która wchodzi na pieczątkę, herb, nazwę stolicy albo inną
   nazwę, z prawej i z lewej kropki, się chowa (kropka zostaje). Tylko w warstwie Dishes (capitals), pod pinezką dania i herbami. */
const gFocusMarks = viewport.insert('g', '.origin-pin').attr('class', 'focus-marks');
const gFocusTowns = gFocusMarks.append('g'), gFocusDishes = gFocusMarks.append('g');
const FM_R = 13, FM_ICON = 16;
/** Rysunek pieczątki dania (bez ikony: href ustawia rysujący); także dania flagowe przy stolicach (drawCapitals). */
function appendStamp<D>(m: Selection<SVGGElement, D, SVGGElement, unknown>) {
  const inner = m.append('g').attr('class', 'marker-inner');
  inner.append('circle').attr('class', 'stamp-shadow').attr('r', FM_R).attr('cx', 1.5).attr('cy', 2);
  inner.append('circle').attr('class', 'ring').attr('r', FM_R);
  inner.append('circle').attr('class', 'stamp-inner').attr('r', FM_R - 3.5);
  inner.append('use').attr('x', -FM_ICON / 2).attr('y', -FM_ICON / 2).attr('width', FM_ICON).attr('height', FM_ICON);
}
let osmTowns: Record<string, [number, number]> | null = null, osmLoading = false;
type FocusTown = { name: string; x: number; y: number };
let focusTowns: FocusTown[] = [], focusSpots: Spot<DishEntry>[] = [];
/** region, filtry i wczytanie miast, dla których liczono miejsca; render (nowy rzut) czyści */
let marksKey = '';
/** zoom, przy którym liczono nazwy miast; 0: do przeliczenia (placeCapitals przestawia nazwy stolic) */
let marksAtK = 0;
const dishPlaceCtx = {
  project: (ll: [number, number]) => projection(ll) ?? null,
  provinceCentroid: (acr: string) => { const p = provinces.find((x) => x.properties.prov_acr === acr); return p ? interior('p' + acr, p) : null; },
  provinceRegion: (acr: string) => provinces.find((x) => x.properties.prov_acr === acr)?.properties.reg_istat_code,
  regionPoint: regionAnchor,
};
function drawFocusMarks() {
  // pieczątki w środkach prowincji: czekają na granice prowincji (drawProvinces woła to jeszcze raz)
  const code = focusCode && !paper(focusCode) && layers.layer === 'capitals' && provinces.length ? focusCode : null;
  if (code && !osmTowns && !osmLoading) {
    osmLoading = true;
    void import('../scripts/flat-map/osm-places.json').then((m) => { osmTowns = m.towns as unknown as Record<string, [number, number]>; drawFocusMarks(); }, () => { osmLoading = false; });
  }
  // miejsca liczone raz na region, filtry i rzut: wybór dania (na telefonie karta od dołu zmienia kadr) ich nie przestawia
  const key = code ? `${code}|${[...state.activeCats].join()}|${!!osmTowns}` : '';
  if (key !== marksKey) {
    marksKey = key;
    const f = code ? regions.find((r) => r.properties.reg_istat_code === code) : undefined;
    focusTowns = f && osmTowns ? Object.entries(osmTowns).flatMap(([name, ll]) => {
      const p = projection(ll);
      return p && name !== REGION_CAPITALS[code!]?.name && regionHas(f, p) ? [{ name, x: p[0], y: p[1] }] : [];
    }) : [];
    // w siatkę łączą się pieczątki bliżej niż dwie komórki siatki na ekranie w kadrze fokusu (zoomToFocus)
    const kf = f ? frameK(focusFeature(f), 9, FOCUS_K) : 1;
    focusSpots = f ? placeDrinks(dishesByRegion(code!).filter((d) => state.activeCats.has(d.category)), dishPlaceCtx, (2 * STAMP_GAP) / kf) : [];
    if (code) { clearCapital(focusSpots, code, kf); spreadSpots(focusSpots, code, kf); }
  }
  const tg = gFocusTowns.selectAll<SVGGElement, FocusTown>('g.focus-town').data(focusTowns, (t) => t.name).join((e) => {
    const g = e.append('g').attr('class', 'focus-town').attr('aria-hidden', 'true');
    g.append('circle').attr('r', 2.5);
    g.append('text').attr('y', 4);
    return g;
  });
  tg.select('text').text((t) => t.name);
  const open = (e: Event, s: Spot<DishEntry>) => { e.stopPropagation(); hideTip(); openDish(s.d); };
  const sel = state.panel.kind === 'dish' ? state.panel.id : null;
  const mg = gFocusDishes.selectAll<SVGGElement, Spot<DishEntry>>('g.marker').data(focusSpots, (s) => s.d.id).join((e) => {
    // pieczątka jak na mapie napojów (src/wine/main.ts, drawStamps), z polem dotyku na całą komórkę siatki
    const m = e.append('g').attr('class', 'marker').attr('tabindex', 0).attr('role', 'button');
    m.append('rect').attr('class', 'hit').attr('x', -STAMP_GAP / 2).attr('y', -STAMP_GAP / 2).attr('width', STAMP_GAP).attr('height', STAMP_GAP);
    appendStamp(m);
    return m;
  });
  mg.attr('style', (s) => catVars(s.d.category)).classed('selected', (s) => s.d.id === sel)
    .attr('aria-label', (s) => `${s.d.name.it}${s.d.name.en ? ` (${s.d.name.en})` : ''}. Open the dish`)
    .on('mousemove', (e, s) => showTip(e, s.d.name.en ? `${s.d.name.it} · ${s.d.name.en}` : s.d.name.it))
    .on('mouseleave', hideTip)
    .on('click', open)
    .on('keydown', (e: KeyboardEvent, s) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e, s); } });
  mg.select('use').attr('href', (s) => `#ic-${iconFor(s.d)}`);
  // wybrana pieczątka (×1,35) na wierzchu; przeniesienie w drzewie zdejmuje fokus klawiatury, więc wraca na nią
  const active = document.activeElement;
  mg.filter('.selected').raise();
  if (active instanceof SVGElement && active !== document.activeElement && active.isConnected) active.focus({ preventScroll: true });
  marksAtK = 0;
  rescaleFocusMarks();
}
/** Grupa pieczątek, która w kadrze fokusu (przybliżenie k) wchodzi na herb albo kropkę stolicy regionu, wisi pod nim
 *  (np. sześć dań z prowincji MI pod herbem Milano), żeby herb, który otwiera planszę, nie zasłaniał pieczątek. */
function clearCapital(spots: Spot<DishEntry>[], code: string, k: number) {
  const [cx, cy] = projection(REGION_CAPITALS[code].coords)!, r = (CAPITAL_OF_REGION[code] ? CAP_BUILT_R + 4 : CAP_R + 2);
  const groups = new Map<string, Spot<DishEntry>[]>();
  for (const s of spots) groups.set(`${s.x},${s.y}`, [...(groups.get(`${s.x},${s.y}`) ?? []), s]);
  for (const g of groups.values()) {
    const ox = (g[0].x - cx) * k, oy = (g[0].y - cy) * k;
    if (!g.some((s) => Math.abs(ox + s.dx) < r + FM_R && Math.abs(oy + s.dy) < r + FM_R)) continue;
    const top = Math.min(...g.map((s) => s.dy));
    for (const s of g) { s.x = cx; s.y = cy; s.dy += r + FM_R + 2 - top; }
  }
}
/** Pieczątki, które w kadrze fokusu (przybliżenie k) stoją bliżej niż komórka siatki od siebie (siatki sąsiednich grup,
 *  grupa pod herbem) albo od herbu stolicy, rozsuwamy parami (kilkadziesiąt kroków, jak miejsca otwartej okolicy w warstwie
 *  Places); przesunięcie w px ekranu, jak siatka. */
function spreadSpots(spots: Spot<DishEntry>[], code: string, k: number) {
  const [cx, cy] = projection(REGION_CAPITALS[code].coords)!.map((v) => v * k), min = (CAPITAL_OF_REGION[code] ? CAP_BUILT_R + 4 : CAP_R + 2) + FM_R;
  const at = spots.map((s) => ({ x: s.x * k + s.dx, y: s.y * k + s.dy }));
  for (let it = 0; it < 80; it++) {
    let moved = false;
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        let ux = at[j].x - at[i].x, uy = at[j].y - at[i].y;
        const d = Math.hypot(ux, uy);
        if (d >= STAMP_GAP) continue;
        if (d < 0.01) { ux = 1; uy = 0; } else { ux /= d; uy /= d; }
        const push = (STAMP_GAP - d) / 2 + 0.5;
        at[i].x -= ux * push; at[i].y -= uy * push; at[j].x += ux * push; at[j].y += uy * push;
        moved = true;
      }
      // herb stoi w miejscu: odsuwa się tylko pieczątka (prosto w dół, gdy leży dokładnie na nim)
      const ux = at[i].x - cx, uy = at[i].y - cy, d = Math.hypot(ux, uy);
      if (d < min) { at[i].x += d < 0.01 ? 0 : (ux / d) * (min - d + 0.5); at[i].y += d < 0.01 ? min : (uy / d) * (min - d + 0.5); moved = true; }
    }
    if (!moved) break;
  }
  spots.forEach((s, i) => { s.dx = at[i].x - s.x * k; s.dy = at[i].y - s.y * k; });
}
/** Stały rozmiar kropek i pieczątek na ekranie; nazwy miast przeliczane, gdy zoom zmieni się o ponad 3% (jak placeCapitals). */
function rescaleFocusMarks() {
  const k = state.k;
  gFocusTowns.selectAll<SVGGElement, FocusTown>('g.focus-town').attr('transform', (t) => `translate(${t.x},${t.y}) scale(${1 / k})`);
  gFocusDishes.selectAll<SVGGElement, Spot<DishEntry>>('g.marker').attr('transform', (s) => `translate(${s.x},${s.y}) scale(${1 / k}) translate(${s.dx},${s.dy})`);
  if (!focusTowns.length || Math.abs(Math.log(k / marksAtK)) <= 0.03) return;
  marksAtK = k;
  type Box = [number, number, number, number];
  const taken: Box[] = [
    ...focusSpots.map((s): Box => { const x = s.x * k + s.dx, y = s.y * k + s.dy; return [x - FM_R, y - FM_R, x + FM_R, y + FM_R]; }),
    ...focusTowns.map((t): Box => [t.x * k - 3, t.y * k - 3, t.x * k + 3, t.y * k + 3]),
    ...capitals.map((c): Box => {
      const r = c.built ? CAP_BUILT_R : CAP_R, x = c.x * k, y = c.y * k, w = r + 4 + capitalTextWidth(c);
      return c.side === 'r' ? [x - r, y - r, x + w, y + r] : [x - w, y - r, x + r, y + r];
    }),
  ];
  const hit = (b: Box) => taken.some((q) => b[0] < q[2] && q[0] < b[2] && b[1] < q[3] && q[1] < b[3]);
  // nazwa z prawej kropki, a gdy tam coś jest, z lewej; większe miasta pierwsze (kolejność w pliku)
  gFocusTowns.selectAll<SVGTextElement, FocusTown>('text').each(function (t) {
    const x = t.x * k, y = t.y * k, w = capitalTextWidth(t);
    const r: Box = [x + 4, y - 7, x + 6 + w, y + 7], l: Box = [x - 6 - w, y - 7, x - 4, y + 7];
    const side = !hit(r) ? r : !hit(l) ? l : null;
    if (side) taken.push(side);
    select(this).attr('x', side === l ? -5 : 5).attr('text-anchor', side === l ? 'end' : 'start').classed('label-hidden', !side);
  });
}
/** Kamera na region z fokusem: kadr jak zoomToFeature, ale co najmniej FOCUS_K; przy ograniczonym ruchu bez animacji. */
/** Własny kadr regionu w fokusie [lon, lat]. Sycylia: z lupą nad Palermo, bez pustego morza do Lampedusy. */
const FOCUS_FRAME: Record<string, [number, number][]> = { '19': [[11.95, 39.68], [15.66, 36.58]] };
const focusFeature = (f: Geo<RegionProps>): Feature => {
  const c = FOCUS_FRAME[f.properties.reg_istat_code];
  return c ? { type: 'Feature', properties: {}, geometry: { type: 'MultiPoint', coordinates: c } } : f;
};
function zoomToFocus(code: string) {
  const fly = {};
  focusFly = fly;
  const tr = zoomToFeature(focusFeature(regions.find((r) => r.properties.reg_istat_code === code)!), 9, FOCUS_K, reduceMotion.matches);
  if (tr) tr.on('end.focus interrupt.focus cancel.focus', () => { if (focusFly === fly) focusFly = null; });
  else if (focusFly === fly) focusFly = null;
}
/** Kadr regionu: z fokusem przez zoomToFocus (nie spada poniżej FOCUS_K), inaczej zoomToFeature. */
function frameRegion(f: Geo<RegionProps>) {
  if (f.properties.reg_istat_code === focusCode) zoomToFocus(focusCode);
  else zoomToFeature(f);
}
function dropFocus() {
  focusCode = null; focusFly = null; focusUnder = null; focusAuto = false;
  // duża karta miejsca i lista miejsc w panelu należą do fokusu (B-137); region zostaje wybrany bez nich
  if (fcOpen()) fcMod!.closePlace();
  fcTok = '';
  panelEl.querySelector('[data-places]')?.remove();
  panelEl.querySelectorAll<HTMLElement>('[data-region-dishes], [data-region-dishes] li').forEach((el) => (el.hidden = false));
  focusSync();
}
/** Wyjście z fokusu bez „wstecz” (morze, Esc, oddalenie, inny region w panelu, sąsiad bez spodu z papieru): sąsiedzi
 *  wracają, kamera zostaje, a wpis fokusu w historii znika (history.back, jak duża karta miejsca w B-077), więc
 *  następny „wstecz” nie stoi w miejscu. `then`: po zdjęciu wpisu (np. plansza sąsiada dodaje własny). */
function leaveFocus(then?: () => void) {
  if (!focusCode) { then?.(); return; }
  dropFocus();
  if (history.state?.fmFocus && !focusPop) {
    const pop = { then, from: location.hash };
    focusPop = pop;
    history.back();
    // zapas, gdyby popstate nie przyszedł
    window.setTimeout(() => { if (focusPop === pop) { focusPop = null; syncHash(); then?.(); } }, 800);
    return;
  }
  syncHash();
  then?.();
}
window.addEventListener('popstate', () => {
  if (!focusPop) {
    // region i plansza jego stolicy mają ten sam adres, więc przejście między ich wpisami nie wywołuje hashchange
    const city = location.hash.split('/')[2], onBoard = !!history.state?.fmBoard;
    const toRegion = regionPop || (explainerOpen && !!openCity && !onBoard), toBoard = !explainerOpen && !!focusCode && focusOfCity(city) === focusCode && onBoard;
    regionPop = false;
    if ((toRegion || toBoard) && !isPhone() && city && focusOfCity(city) && location.hash === `#explainer/capitals/${city}`) route(location.hash);
    return;
  }
  const pop = focusPop;
  focusPop = null;
  // wpis pod fokusem pokazuje teraz to, co widać (np. „#dish/…” sprzed fokusu po kliknięciu w morze: mapa bez dania);
  // hashchange przychodzi tylko przy innym adresie wpisu pod spodem
  focusSkip = location.hash !== pop.from ? { h: location.hash, t: Date.now() } : null;
  syncHash();
  pop.then?.();
});
/** ✕ albo Esc na planszy ze swoim wpisem (B-138): wpis znika (history.back, jak przy wyjściu z fokusu), więc nie zostaje
 *  martwy krok „wstecz”, a „dalej” otwiera planszę znowu; danie z planszy w panelu zostaje (B-143). */
function popBoard() {
  const pop = { from: location.hash };
  focusPop = pop;
  history.back();
  window.setTimeout(() => { if (focusPop === pop) { focusPop = null; syncHash(); } }, 800);
}
/** „Wstecz” z fokusu: panel, zaznaczenie i kadr sprzed fokusu (bez nich, np. po wejściu z linku, mapa bez zaznaczenia). */
function exitFocusBack() {
  const u = focusUnder;
  dropFocus();
  if (u) {
    if (reduceMotion.matches) svg.call(zoom.transform, u.t);
    else svg.transition().duration(750).call(zoom.transform, u.t);
  }
  state.selectedRegion = u?.region ?? null;
  const p = u?.panel ?? { kind: 'intro' };
  if (p.kind === 'intro') sheet.set('peek');
  focusRestoring = true;
  try { setPanel(p); } finally { focusRestoring = false; }
}
/** Zdjęcie zaznaczenia (morze, Esc): panel startowy, kamera zostaje; z fokusem wychodzi przez drawFocus. */
function clearSelection() {
  if (state.k >= FOCUS_OUT_K) scrollSkip = [focusCode, regionAt(midMap(), allRegions)].filter((c) => c !== null);
  state.selectedRegion = null;
  sheet.set('peek');
  setPanel({ kind: 'intro' });
}

// ---------- stolice regionów ----------
// Mapa nie ma ikon dań (poza fokusem wektorowym regionu, B-157: drawFocusMarks). Każdy region pokazuje swoją stolicę (src/region-capitals.ts); dania są na planszy miasta i w panelu.
// Stolica z planszą „Food capitals” (capitals/members.ts) ma pikselowy herb; kliknięcie jej albo jej regionu otwiera planszę
// w miejscu mapy, a dania regionu są w panelu obok. W stylu 'voxel' (?design=voxel) po przybliżeniu do regionu wokół
// stolicy stoją jej wioski (działki planszy, src/map-plots.ts). Wszystko ma stały rozmiar na ekranie; które nazwy się
// mieszczą, liczy się dla bieżącego zoomu.
const CAP_R = 4, CAP_BUILT_R = 10;
/** połowa rysunku dania na mapie startowej (?home) */
const FIG_R = HOME === 'c' ? 18 : 22;

function regionAnchor(code: string): [number, number] {
  const meta = regionsMeta.get(code);
  if (meta?.anchor) return projection(meta.anchor)!;
  return interior('r' + code, regions.find((r) => r.properties.reg_istat_code === code)!);
}

/** góra i dół regionu w jednostkach mapy; render() (nowy rzut) czyści */
const spanY = new Map<string, [number, number]>();
function regionSpanY(d: Geo<RegionProps>) {
  const code = d.properties.reg_istat_code;
  if (!spanY.has(code)) { const [[, y0], [, y1]] = path.bounds(mainland(d)); spanY.set(code, [y0, y1]); }
  return spanY.get(code)!;
}

interface Capital {
  code: string; name: string; x: number; y: number; built: boolean;
  /** nazwa miasta z prawej albo z lewej znaku */
  side: 'r' | 'l';
  /** danie flagowe regionu (pierwsze `featured` w danych, B-230) i przesunięcie jego pieczątki od znaku w px ekranu */
  dish?: { d: DishEntry; dx: number; dy: number };
  /** telefon, cały kraj, włączony filtr: sama pieczątka w miejscu stolicy, bez herbu i nazwy (nie mieszczą się obok siebie) */
  solo?: boolean;
  /** telefon, cały kraj, ?home: w miejscu herbu rysunek dania zamiast pieczątki */
  fig?: boolean;
  /** telefon, cały kraj: sam herb bez nazwy, odsunięty od sąsiadów o tyle px ekranu */
  bare?: [number, number];
}
let capitals: Capital[] = [];

let placedAtK = 0;
function layout() { placeCapitals(Math.max(1, state.k)); }

/** Rozmieszcza znaki, nazwy miast i nazwy regionów dla zoomu k (w pikselach ekranu), zachłannie:
 *  stolice z planszą pierwsze. Co się nie mieści, znika (nazwa regionu jest w dymku i w panelu). */
function placeCapitals(k: number) {
  placedAtK = k;
  // nazwy miast fokusu wektorowego (B-157) omijają nazwy stolic
  marksAtK = 0;
  type Box = [number, number, number, number];
  const hit = (r: Box, list: Box[]) => list.some((q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3]);
  capitals = Object.entries(REGION_CAPITALS).filter(([code]) => regionsMeta.has(code)).map(([code, c]) => {
    const [x, y] = projection(c.coords)!;
    return { code, name: c.name, x, y, built: !!CAPITAL_OF_REGION[code], side: 'r' as const };
  });
  const order = [...capitals].sort((a, b) => +b.built - +a.built || a.code.localeCompare(b.code));
  const rad = (c: Capital) => (c.built ? CAP_BUILT_R : CAP_R);
  const dots = new Map<Capital, Box>(capitals.map((c) => { const r = rad(c); return [c, [c.x * k - r, c.y * k - r, c.x * k + r, c.y * k + r]]; }));
  const taken: Box[] = [];
  const others = (c: Capital) => [...dots].filter(([o]) => o !== c).map(([, b]) => b);
  // nazwa miasta: z prawej, a gdy tam coś zasłania, z lewej
  const placeName = (c: Capital) => {
    const sx = c.x * k, sy = c.y * k, w = capitalTextWidth(c), gap = rad(c) + 4;
    const right: Box = [sx + gap, sy - 7, sx + gap + w, sy + 7], left: Box = [sx - gap - w, sy - 7, sx - gap, sy + 7];
    const block = [...others(c), ...taken];
    c.side = !hit(right, block) || hit(left, block) ? 'r' : 'l';
    taken.push(c.side === 'r' ? right : left);
  };
  // dania stoją na mapie kraju tylko z włączonym filtrem kategorii; bez niego same herby
  const filtered = state.activeCats.size < Object.keys(CATEGORIES).length;
  const flagship = (c: Capital) => {
    if (!filtered) return undefined;
    // z filtrem kategorii, gdy żadne `featured` nie pasuje: pierwsze pasujące danie regionu
    const ds = mapDesign() === 'voxel' ? [] : dishesByRegion(c.code).filter((x) => state.activeCats.has(x.category));
    return ds.find((x) => x.featured) ?? ds[0];
  };
  const box = (c: Capital, [dx, dy]: number[], r = FM_R): Box => [c.x * k + dx - r, c.y * k + dy - r, c.x * k + dx + r, c.y * k + dy + r];
  // nazwy miast mieszczą się dopiero po przybliżeniu: z daleka sam herb albo (z filtrem) sama pieczątka dania
  const famous = (c: Capital) => {
    if (!HOME || filtered) return undefined;
    const ds = dishesByRegion(c.code);
    return HOME === 'c' ? ds.find((x) => x.featured) : STARTERS.map((id) => ds.find((x) => x.id === id)).find(Boolean);
  };
  if (isPhone() && k < 1.8 && layers.layer === 'capitals') for (const c of order.sort((a, b) => +!!famous(b) - +!!famous(a))) {
    const f = famous(c), d = f ?? flagship(c), r = f ? FIG_R : d ? FM_R : CAP_BUILT_R;
    c.fig = !!f;
    const spot = [0, 6, 12, 18, 24, ...(HOME ? [30, 36] : [])].flatMap((r) => Array.from({ length: r ? 12 : 1 }, (_, i): [number, number] => [r * Math.cos(i * Math.PI / 6), r * Math.sin(i * Math.PI / 6)])).find((p) => !hit(box(c, p, r), taken)) ?? [0, 0];
    if (d) { c.dish = { d, dx: spot[0], dy: spot[1] }; c.solo = true; } else c.bare = spot;
    dots.delete(c);
    taken.push(box(c, spot, r));
  }
  // miasta z planszą pierwsze, żeby nazwy sąsiadów ich nie wypychały
  for (const c of order) if (c.built && !c.solo && !c.bare) placeName(c);
  for (const c of order) if (!c.built && !c.solo && !c.bare) placeName(c);
  // pieczątka dania flagowego: najbliższe wolne miejsce wokół znaku, najpierw po stronie bez nazwy (B-230)
  for (const c of order) {
    const d = flagship(c);
    if (!d || c.solo || c.bare) continue;
    const away = c.side === 'r' ? -1 : 1, block = [...dots.values(), ...taken];
    const spot = [26, 34, 44].flatMap((r) => [[away * r, 0], [away * r * 0.7, -r * 0.7], [away * r * 0.7, r * 0.7], [0, -r], [0, r], [-away * r * 0.7, -r * 0.8], [-away * r * 0.7, r * 0.8]]).find((p) => !hit(box(c, p), block));
    if (!spot) continue;
    c.dish = { d, dx: spot[0], dy: spot[1] };
    taken.push(box(c, spot));
  }
  const obstacles = [...dots.values(), ...taken];
  // nazwy regionów: w środku regionu albo trochę niżej/wyżej
  gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text').each(function (d) {
    const [ax, ay] = regionAnchor(d.properties.reg_istat_code).map((v) => v * k);
    const hw = labelWidth(this) / 2 + 2;
    // środek nazwy zostaje na wysokości regionu albo tuż pod nim na morzu: na małej mapie 30 px to pół kraju (Apulia stała przy Marche)
    const [y0, y1] = regionSpanY(d).map((v) => v * k);
    const spot = [0, 16, -16, 30, -30].map((dy) => [ax, ay + dy] as const).find(([cx, cy]) => cy >= y0 && (cy <= y1 || (cy <= y1 + 14 && !regions.some((r) => regionHas(r, [cx / k, cy / k])))) && !hit([cx - hw, cy - 7, cx + hw, cy + 7], obstacles));
    if (spot) obstacles.push([spot[0] - hw, spot[1] - 7, spot[0] + hw, spot[1] + 7]);
    select(this).attr('data-dx', 0).attr('data-dy', spot ? spot[1] - ay + 4 : 0).classed('label-hidden', !spot);
  });
}
// szerokości nazw są stałe na ekranie, więc mierzone raz: układ liczy się przy każdym kroku zoomu, a pomiar wymusza układ strony
const labelW = new Map<string, number>();
function labelWidth(el: SVGTextElement) {
  const t = el.textContent ?? '';
  let w = labelW.get(t);
  if (w === undefined) {
    w = el.getComputedTextLength?.() || 0;
    if (w > 0) labelW.set(t, w); else w = t.length * 5.6;
  }
  return w;
}
const measureCtx = document.createElement('canvas').getContext('2d')!;
const capitalW = new Map<string, number>();
function capitalTextWidth(c: { name: string; built?: boolean }) {
  const key = `${c.built ? 1 : 0}${c.name}`;
  let w = capitalW.get(key);
  if (w === undefined) {
    measureCtx.font = `${c.built ? 700 : 600} ${c.built ? 13 : 11}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-ui') || 'sans-serif'}`;
    w = measureCtx.measureText(c.name).width;
    capitalW.set(key, w);
  }
  return w;
}

function drawCapitals() {
  const sel = gCapitals.selectAll<SVGGElement, Capital>('g.capital').data(capitals, (c) => c.code);
  sel.exit().remove();
  const enter = sel.enter().append('g').attr('class', 'capital');
  const btn = enter.append('g').attr('class', 'capital-btn').attr('tabindex', 0).attr('role', 'button');
  btn.append('g').attr('class', 'capital-mark');
  btn.append('text').attr('class', 'capital-name');
  drawFlagships(enter.merge(sel));
  const all = enter.merge(sel);
  all.classed('built', (c) => c.built).classed('selected', (c) => c.code === state.selectedRegion).classed('solo', (c) => !!c.solo).classed('bare', (c) => !!c.bare);
  // herb stolicy przybliża region (fokus, B-131, B-153) zamiast otwierać planszę; w fokusie jego regionu otwiera planszę
  const opensCity = (c: Capital) => c.built && (!canFocus(c.code) || c.code === focusCode);
  all.select('g.capital-btn')
    .attr('transform', (c) => (c.bare ? `translate(${c.bare})` : null))
    .attr('aria-label', (c) => opensCity(c) ? `${c.name}: open the city` : canFocus(c.code) ? `${c.name}: zoom to ${regionName(c.code)}` : `${c.name}, capital of ${regionName(c.code)}: open the region`);
  // herb się nie zmienia, więc rysowany raz, przy wejściu; drawCapitals biegnie przy zoomie
  // pilot ?seamless (B-086): herb stolicy gaśnie pod mapą z papieru regionu (.seamless-under, src/map/seamless.ts); nazwa zostaje
  if (SEAMLESS) enter.select('g.capital-mark').classed('seamless-under', (c) => SEAMLESS_CODES.includes(c.code))
    .attr('data-seamless', (c) => (SEAMLESS_CODES.includes(c.code) ? c.code : null));
  enter.select<SVGGElement>('g.capital-mark').each(function (c) {
    // herb miasta (capitals/shields.ts): tarcza 12×14 przeskalowana do ok. 18×21 px, środkiem w mieście
    const sc = (CAP_BUILT_R * 1.8) / 12;
    select(this).append('g').attr('class', 'capital-shield')
      .attr('transform', `translate(${-6 * sc},${-7 * sc}) scale(${sc})`).html(shieldArt(CAPITAL_OF_REGION[c.code]));
  });
  all.select('text.capital-name').text((c) => c.name)
    .attr('x', (c) => (c.side === 'r' ? 1 : -1) * ((c.built ? CAP_BUILT_R : CAP_R) + 4))
    .attr('y', 4)
    .attr('text-anchor', (c) => (c.side === 'r' ? 'start' : 'end'));
  all.select<SVGGElement>('g.capital-btn')
    .on('click', function (e, c) { e.stopPropagation(); hideTip(); pickCapital(c, this as unknown as HTMLElement); })
    .on('keydown', function (e: KeyboardEvent, c) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickCapital(c, this as unknown as HTMLElement); } })
    .on('mousemove', (e, c) => showTip(e, opensCity(c) ? `${c.name} · open the city` : canFocus(c.code) ? `${c.name} · zoom to ${regionName(c.code)}` : `${c.name} · capital of ${regionName(c.code)}`))
    .on('mouseenter.demo', (_, c) => mapPlots?.hover(c.code, true))
    .on('mouseleave', () => { hideTip(); mapPlots?.hover(null); });
}

/** Danie flagowe przy stolicy (B-230): otwiera kartę dania; gaśnie razem z herbem pod mapą z papieru regionu. */
function drawFlagships(all: Selection<SVGGElement, Capital, SVGGElement, unknown>) {
  const open = (e: Event, c: Capital) => { e.stopPropagation(); hideTip(); openDish(c.dish!.d); };
  const m = all.selectAll<SVGGElement, Capital>('g.capital-dish').data((c) => (c.dish ? [c] : []), (c) => c.dish!.d.id + (c.fig ? '-fig' : '')).join((e) => {
    const g = e.append('g').attr('class', 'capital-dish marker').attr('tabindex', 0).attr('role', 'button');
    g.append('circle').attr('class', 'hit').attr('r', FM_R + 3);
    const figs = g.filter((c) => !!c.fig), stamps = g.filter((c) => !c.fig);
    figs.append('image').attr('class', 'capital-fig').attr('href', (c) => illustrationFor(c.dish!.d.id) ?? null)
      .attr('x', -FIG_R).attr('y', -FIG_R).attr('width', FIG_R * 2).attr('height', FIG_R * 2);
    appendStamp(stamps);
    stamps.select('use').attr('href', (c) => `#ic-${iconFor(c.dish!.d)}`);
    if (SEAMLESS) g.classed('seamless-under', (c) => SEAMLESS_CODES.includes(c.code)).attr('data-seamless', (c) => (SEAMLESS_CODES.includes(c.code) ? c.code : null));
    return g;
  });
  const label = (d: DishEntry) => (d.name.en ? `${d.name.it} · ${d.name.en}` : d.name.it);
  m.attr('style', (c) => catVars(c.dish!.d.category)).attr('transform', (c) => `translate(${c.dish!.dx},${c.dish!.dy})`)
    .attr('aria-label', (c) => `${c.dish!.d.name.it}, ${regionName(c.code)}. Open the dish`)
    .on('mousemove', (e, c) => showTip(e, label(c.dish!.d)))
    .on('mouseleave', hideTip)
    .on('click', open)
    .on('keydown', (e: KeyboardEvent, c) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e, c); } });
}

/** Herb (winieta) stolicy regionu z fokusem otwiera planszę miasta, która zdejmuje fokus (D-053, B-153); poza nim jak
 *  kliknięcie regionu. W fokusie z mapą z papieru herb leży pod spodem, a planszę otwiera naklejka miasta (seamless.ts). */
function pickCapital(c: Capital, trigger: HTMLElement) {
  if (c.built && c.code === focusCode) showExplainer('capitals', trigger, CAPITAL_OF_REGION[c.code]);
  else goRegion(c.code, trigger);
}

/** Czy kliknięcie lądu regionu otwiera planszę: region ma już fokus i kadr (przerwany lot kamery kończy się od nowa). */
const opensBoard = (code: string) => code === focusCode && state.k >= FOCUS_K && !!CAPITAL_OF_REGION[code] && state.panel.kind === 'region';

/** Stolica z planszą otwiera miasto; inaczej panel regionu. Kliknięcie regionu robi to samo co kliknięcie jego stolicy,
 *  także na telefonie (B-147).
 *  Z płynnym przybliżaniem (bez ?seamless=off) region i herb jego stolicy robią fokus regionu (B-131, od B-153 każdy
 *  region), na komputerze i telefonie; w fokusie kliknięcie innego regionu przenosi fokus. Wyjątek (B-168, D-070): na
 *  telefonie region ze stolicą z planszą albo mapą z papieru otwiera od razu planszę (jak „Food capitals” w karcie), bez
 *  fokusu; od B-127 każdy region ma stolicę w CAPITAL_OF_REGION. */
function goRegion(code: string, trigger?: HTMLElement | null, again = false) {
  const city = CAPITAL_OF_REGION[code];
  // B-168 (D-070): telefon, region ze stolicą z planszą: od razu plansza, jak przycisk „Food capitals” w karcie (bez fokusu)
  if (phoneBoard(code)) { showExplainer('capitals', trigger, city); return; }
  // drugie kliknięcie regionu: z fokusu w planszę; `again` (podwójne kliknięcie) zostaje przy fokusie
  if (!again && opensBoard(code)) { showExplainer('capitals', trigger, city); return; }
  if (canFocus(code)) { enterFocus(code, 'push'); return; }
  const go = () => {
    if (city) showExplainer('capitals', trigger, city);
    else selectRegion(code, true);
  };
  if (focusCode) leaveFocus(go); else go();
}

// ---------- rysowanie ----------
function render() {
  marksKey = '';
  width = wrap.clientWidth;
  height = wrap.clientHeight;
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  const pad = Math.min(width, height) * 0.05;
  interior.clear();
  // na telefonie dół mapy zasłania karta panelu (na start do połowy), więc Włochy mieszczą się nad nią
  // na górze mapy stoi pasek przycisków (Map/List, warstwy, filtry), więc Włochy zaczynają się pod nim
  const phone = matchMedia('(max-width: 800px)').matches;
  const top = Math.max(pad, 72);
  // na telefonie Włochy wypełniają szerokość, a nazwy stolic na brzegach (Torino) wystają poza ląd: szerszy margines z boków
  const padX = phone ? Math.max(pad, HOME ? 24 : 44) : pad;
  // w fokusie (karta zwinięta do tytułu) Włochy liczone tak samo jak na starcie: inaczej wejście z linku albo
  // zmiana okna w fokusie daje inną skalę mapy, a z nią inne przybliżenie fokusu niż po kliknięciu regionu (B-151)
  projection.fitExtent([[padX, top], [width - padX, height - pad - sheet.inset(HOME ? 'peek' : sheet.state === 'full' || focusCode ? 'half' : sheet.state)]], { type: 'FeatureCollection', features: regions });
  mapPlots?.reproject();
  drawRelief?.();
  fun?.draw(width, height);
  regionBounds.clear(); regionRings.clear(); spanY.clear();
  for (const s of seamless.values()) s.reproject();
  zoom.extent([[0, 0], [width, height]]).translateExtent([[-width * 0.5, -height * 0.5], [width * 1.5, height * 1.5]]);

  gSea.attr('x', -width * 2).attr('y', -height * 2).attr('width', width * 5).attr('height', height * 5);
  gLandShadow.attr('d', path({ type: 'FeatureCollection', features: SEAMLESS ? regions.filter((r) => !SEAMLESS_CODES.includes(r.properties.reg_istat_code)) : regions } as any));
  for (const [code, p] of gSeamlessShadow) p.attr('d', path({ type: 'FeatureCollection', features: regions.filter((r) => r.properties.reg_istat_code === code) } as any));
  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('path')
    .attr('class', 'region')
    // przerysowanie (start, zmiana okna) nie gubi wyboru: bez tego wybrany region (i nakładka mapy z papieru, B-149)
    // po starcie z adresem albo zmianie okna był przygaszony jak pozostałe
    .classed('selected', (d) => d.properties.reg_istat_code === state.selectedRegion)
    .attr('data-region', (d) => d.properties.reg_istat_code)
    .attr('fill', (_, i) => `var(--land-${landTint[i]})`)
    .attr('d', path)
    .on('mousemove', (e, d) => {
      const code = d.properties.reg_istat_code, tip = layers.tip(code);
      showTip(e, layers.layer !== 'passport' && opensBoard(code) ? `${tip} · open the city` : tip);
    })
    .on('mouseenter.demo', (_, d) => mapPlots?.hover(d.properties.reg_istat_code))
    .on('mouseenter.prefetch', (_, d) => prefetchSeamless(d.properties.reg_istat_code))
    .on('mouseleave', () => { clearTimeout(prefetchTimer); hideTip(); mapPlots?.hover(null); })
    .on('click', (e, d) => {
      e.stopPropagation();
      // warstwa paszportu: region otwiera swoją stronę w paszporcie zamiast karty regionu
      if (layers.layer === 'passport') showExplainer('passport', null, d.properties.reg_istat_code);
      else goRegion(d.properties.reg_istat_code, null, e.detail > 1);
    });

  gRegBorders.attr('d', path(regionBorders));
  drawProvinces();
  drawFocus();
  layers.draw();

  gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('text')
    .attr('class', 'region-label')
    .text((d) => regionName(d.properties.reg_istat_code))
    .each(function (d) {
      const [x, y] = regionAnchor(d.properties.reg_istat_code);
      select(this).attr('data-x', x).attr('data-y', y);
    });

  layout();
  drawCapitals();
  updateLevel();
  rescale();
}

function drawProvinces() {
  if (!provinces.length) return;
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path')
    .data(provinces, (d) => d.properties.prov_acr)
    .join('path')
    .attr('class', 'province')
    .attr('d', path);
  gProvBorders.attr('d', path(provincesMesh));
  for (const [code, p] of gSeamlessProvBorders) p.attr('d', path(seamlessProvMesh[code]));
  drawFocusProv();
  drawFocusMarks();
}

/** Znaki, nazwy i etykiety zachowują stały rozmiar na ekranie niezależnie od zoomu. */
function rescale() {
  const k = state.k;
  // po zmianie zoomu sprawdź, które nazwy się mieszczą (miejsca stolic się nie zmieniają)
  if (Math.abs(Math.log(k / placedAtK)) > 0.03) { placeCapitals(k); drawCapitals(); }
  mapPlots?.rescale(k, k >= PROVINCE_K);
  layers.rescale(k);
  waves.attr('patternTransform', `scale(${1 / k})`);
  gLandShadow.attr('transform', `translate(${3 / k},${4 / k})`);
  for (const [, p] of gSeamlessShadow) p.attr('transform', `translate(${3 / k},${4 / k})`);
  gCapitals.selectAll<SVGGElement, Capital>('g.capital').attr('transform', (c) => `translate(${c.x},${c.y}) scale(${1 / k})`);
  gOrigin.selectAll<SVGGElement, [number, number]>('g').attr('transform', (p) => `translate(${p[0]},${p[1]}) scale(${1 / k})`);
  gLabels.selectAll<SVGTextElement, unknown>('text').attr('transform', function () {
    const t = this as SVGTextElement;
    return `translate(${t.dataset.x},${t.dataset.y}) scale(${1 / k}) translate(${t.dataset.dx ?? 0},${t.dataset.dy})`;
  });
  rescaleFocusMarks();
}

function updateLevel() {
  const detail = state.k >= PROVINCE_K;
  svg.classed('detail', detail);
  // „This month” pokazuje tylko swoje piny, więc podpis mówi o nich, a nie o miastach; po przybliżeniu podpis się nie
  // zmienia, bo prowincji się nie klika (B-147)
  levelBadge.textContent = layers.layer === 'this-month' ? 'This month · pick a pin for the seasons calendar'
    : 'Tap a region';
  if (detail && !provinces.length) provincesReady.then(() => { drawProvinces(); drawFocus(); rescale(); });
  rescale();
}

// ---------- interakcje ----------
function showTip(e: MouseEvent, text: string) {
  const r = wrap.getBoundingClientRect();
  tooltip.hidden = false;
  tooltip.textContent = text;
  tooltip.style.left = `${e.clientX - r.left + 12}px`;
  tooltip.style.top = `${e.clientY - r.top + 12}px`;
}
function hideTip() { tooltip.hidden = true; }

/** `minK`: najmniejsze przybliżenie (fokus regionu, B-131: FOCUS_K); `instant`: bez animacji (zwraca wtedy null). */
function zoomToFeature(f: Feature, maxK = 9, minK = PROVINCE_K, instant = false) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  // kadrujemy w części mapy, której nie zasłania karta panelu (telefon)
  const h = Math.max(120, height - sheet.inset());
  const t = zoomIdentity.translate(width / 2, h / 2).scale(frameK(f, maxK, minK)).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  // płynne przybliżanie: w czasie przejścia gest celuje w środek kadru docelowego, nie bieżącego (seamlessAim)
  // drugie przejście w trakcie pierwszego przerywa je (interrupt), a przejście przerwane przed startem dostaje cancel:
  // cel zeruje tylko przejście, które go ustawiło
  const aim: [number, number] = [(x0 + x1) / 2, (y0 + y1) / 2];
  seamlessAim = aim;
  if (instant) { svg.call(zoom.transform, t); seamlessAim = null; return null; }
  return svg.transition().duration(750).call(zoom.transform, t).on('end interrupt cancel', () => { if (seamlessAim === aim) seamlessAim = null; });
}

/** Przybliżenie kadru obszaru w zoomToFeature (bez karty panelu na telefonie), między minK a maxK. */
function frameK(f: Feature, maxK = 9, minK = PROVINCE_K) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  return Math.max(minK, Math.min(maxK, 0.85 / Math.max((x1 - x0) / width, (y1 - y0) / Math.max(120, height - sheet.inset()))));
}

/** Czy środek obszaru jest w widocznej części mapy (bez części zasłoniętej kartą panelu na telefonie).
 *  Mapa przybliżona na innym regionie nie pokazuje dania otwartego z linku albo z wyszukiwarki, więc wtedy przesuwamy. */
function inView(f: Feature) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  const [cx, cy] = state.transform.apply([(x0 + x1) / 2, (y0 + y1) / 2]);
  return cx >= 0 && cx <= width && cy >= 0 && cy <= Math.max(120, height - sheet.inset());
}

function highlight() {
  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path').classed('selected', (d) => d.properties.reg_istat_code === state.selectedRegion);
  drawCapitals();
  mapPlots?.region(state.selectedRegion);
  drawFocus();
}

/** Wybrany region: obrys w kolorze akcentu i przygaszone pozostałe. Otwarte danie: znacznik w miejscu `coords` albo
 *  zaznaczone prowincje (`provinces`); danie „Across the region” ma tylko wyróżniony region. Linie do wiosek
 *  tylko dla otwartego dania (src/map-plots.ts, styl 'voxel'). */
const OUTLINE_MIN = 0.003; // część powierzchni regionu
function drawFocus() {
  // fokus regionu (B-131) trwa, póki ten region jest wybrany: inny wybór (wyszukiwarka, danie, okolica, cała mapa) go zdejmuje
  if (focusCode && state.selectedRegion !== focusCode) leaveFocus();
  const sel = regions.find((r) => r.properties.reg_istat_code === state.selectedRegion);
  // w warstwie nitki przygaszenie robi sama nitka (regiony jej dań zostają w kolorze); obrys regionu zostaje
  svg.classed('focus', !!sel && layers.layer !== 'thread');
  // wysepki (do ok. 30 km²) bez obrysu: grubsza od nich linia robiła z nich czerwone plamy (Ponza, Ustica)
  const g = sel?.geometry;
  gSelected.attr('d', g?.type === 'MultiPolygon' ? path({ ...g, coordinates: g.coordinates.filter((c) => path.area({ type: 'Polygon', coordinates: c }) > OUTLINE_MIN * path.area(g)) }) : sel ? path(sel) : null);
  const d = state.panel.kind === 'dish' ? dishes.find((x) => x.id === (state.panel as { id: string }).id) : undefined;
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path').classed('origin', (p) => !!d && !d.coords && !!d.provinces?.includes(p.properties.prov_acr));
  const pins = gOrigin.selectAll<SVGGElement, [number, number]>('g').data(d?.coords ? [projection(d.coords)!] : []);
  pins.exit().remove();
  const e = pins.enter().append('g').attr('aria-hidden', 'true');
  e.append('path').attr('d', 'M0,0 C-2,-6 -9,-10 -9,-17 a9,9 0 1 1 18,0 C9,-10 2,-6 0,0Z');
  e.append('circle').attr('cy', -17).attr('r', 3.5);
  e.merge(pins).attr('transform', (p) => `translate(${p[0]},${p[1]}) scale(${1 / state.k})`);
  mapPlots?.focusDish(d?.id ?? null);
  layers.focus(state.panel.kind === 'area' || state.panel.kind === 'spot' ? state.panel.id : '', openAreaId());
  // otwarte danie liczy się jako odwiedzone: kropka nitki na mapie się wypełnia
  if (layers.layer === 'thread') layers.draw();
  // pieczątki fokusu wektorowego: wybrane danie, filtry kategorii, warstwa (B-157)
  drawFocusMarks();
}

function setPanel(p: PanelState) {
  // stolica w miejscu mapy: inny wybór w panelu obok (region, danie, cała mapa) wraca do mapy
  // (karta dania otwarta z planszy nie zamyka miasta: ma „← Milano”)
  if (insetOpen && p.kind !== 'dish') closeExplainer();
  state.panel = p;
  layout();
  drawCapitals();
  rescale();
  // danie w kartce zostawia panel regionu pod spodem
  const onCard = dishOnCard(p), from = onCard ? null : cardFrom;
  if (!onCard) { fcMod?.dropDishCard(); cardFrom = null; }
  const paint = (el: HTMLElement, p: PanelState) => renderPanel(el, p, { activeCats: state.activeCats, onDish: openDish, onRegion: pickRegion, placesSlot: p.kind === 'region' && p.code === focusCode, onReset: resetView, onArea: (id) => openArea(id), onSpot: openSpot, onExplainer: showExplainer, onRoute: (h) => route(h), onCompare: () => syncHash(),
    backToList: listPage() ? closeDishPage : undefined, backTo: insetOpen && cityBack && p.kind === 'dish' ? { label: cityBack.label, go: backToCity } : undefined });
  const under: PanelState = onCard ? { kind: 'region', code: focusCode! } : p;
  if (!onCard || panelEl.dataset.kind !== 'region') {
    paint(panelEl, under);
    if (under.kind === 'region' && under.code === focusCode) fillPlaces(under.code);
  }
  if (onCard && p.kind === 'dish') showDishOnCard(p.id, (el) => paint(el, p));
  if (from && p.kind === 'region') {
    panelEl.scrollTop = from.top;
    const { id, place } = (from.el as HTMLElement | null)?.dataset ?? {};
    const el = from.el?.isConnected ? from.el : id && panelEl.querySelector(`[data-id="${id}"]${place ? `[data-place="${place}"]` : ''}`);
    if (el) (el as HTMLElement).focus({ preventScroll: true });
  }
  highlight();
  syncHash();
  renderListView();
  syncPage();
}

/** Wybór regionu z wyszukiwarki, z listy regionów w panelu startowym (B-137) i przyciskiem „← region” w karcie dania
 *  (B-152): każdy region robi fokus jak kliknięcie na mapie (lot kamery, sąsiedzi, wpis w historii, więc „wstecz”
 *  wraca do dania; od B-153 też fokus wektorowy). Z ?seamless=off tylko zaznaczenie i kadr, jak dotąd (bez planszy
 *  stolicy, którą wtedy otwiera kliknięcie regionu na mapie, goRegion, na komputerze i telefonie). Wyjątek (B-170, D-071):
 *  na telefonie region ze stolicą z planszą otwiera od razu planszę, jak stuknięcie na mapie (B-168, `phoneBoard`). */
function pickRegion(code: string) {
  if (!canFocus(code)) return selectRegion(code, true);
  // fokus żyje na mapie: z widoku listy (wyszukiwarka) najpierw mapa, jak okolica i miejsce z adresu
  if (viewPrefs.view === 'list') setView('map', false);
  if (phoneBoard(code)) return showExplainer('capitals', document.activeElement as HTMLElement | null, CAPITAL_OF_REGION[code]);
  enterFocus(code, 'push');
}

function selectRegion(code: string, zoomIn: boolean) {
  state.selectedRegion = code;
  sheet.raise('half');
  if (zoomIn) frameRegion(regions.find((r) => r.properties.reg_istat_code === code)!);
  setPanel({ kind: 'region', code });
}

function openDish(d: DishEntry, vs?: string) {
  state.selectedRegion = d.region;
  sheet.raise('half');
  // plansza miasta zamiast mapy: mapa się nie rusza, a plansza podświetla działkę dania
  const reg = regions.find((r) => r.properties.reg_istat_code === d.region)!;
  if (insetOpen) insetCtx?.focus?.(d.id);
  else if (state.k < PROVINCE_K || !inView(reg)) frameRegion(reg);
  // B-229: danie z fokusu swojego regionu dostaje własny wpis (fmFocusDish), więc „wstecz” wraca do regionu w tym samym kadrze
  const h = `#dish/${encodeURIComponent(d.id)}`;
  if (focusCode === d.region && state.panel.kind === 'region' && !explainerOpen && location.hash.split('/vs/')[0] !== h) {
    // fokus ze scrolla (focusAuto) nie ma wpisu, ale bieżący wpis ma już jego adres, więc bez ownFocus (byłby pusty krok)
    dishUnder = focusAuto || !focusUnder ? null : { ...focusUnder, code: d.region };
    history.pushState({ fmFocusDish: 1 }, '', h);
  } else if (state.panel.kind === 'intro' && !location.hash && !explainerOpen && !planOpen && viewPrefs.view !== 'list') {
    // B-230: danie z mapy startowej też, więc „wstecz” wraca do niej, zamiast wychodzić ze strony
    keepMapUnder();
    history.pushState({ fmHomeDish: 1 }, '', h);
  }
  setPanel({ kind: 'dish', id: d.id, vs: vs && vs !== d.id && dishes.some((x) => x.id === vs) ? vs : null });
  // kolejne danie nad planszą (podobne danie, danie z planszy) podmienia wpis pierwszego
  if (boardPanel && location.hash.split('/vs/')[0] !== h) history.replaceState(history.state, '', h);
}

/** Widok sprzed dania otwartego przy planszy stolicy (z planszy albo z wyszukiwarki, B-167). Danie ma własny wpis w historii
 *  (fmBoardDish), więc „wstecz” wraca do planszy w tym samym kadrze; kolejne danie podmienia ten wpis (openDish). */
let boardPanel: { panel: PanelState; region: string | null; side: ChildNode[]; top: number; sheet: SheetState; from: Element | null } | null = null;
function openBoardDish(d: DishEntry) {
  if (!boardPanel) {
    boardPanel = { panel: state.panel, region: state.selectedRegion, side: [...panelEl.childNodes], top: panelEl.scrollTop, sheet: sheet.state, from: document.activeElement };
    const h = `#dish/${encodeURIComponent(d.id)}`;
    // „dalej” na wpis dania: ten wpis już jest
    if (location.hash !== h) history.pushState({ fmBoardDish: 1 }, '', h);
    if (!insetCtx?.host) liftSheet(true);
  }
  openDish(d);
}
/** Danie znika, a plansza i panel są takie jak przed nim. Historii nie rusza. */
function closeBoardDish() {
  const b = boardPanel;
  if (!b) return;
  boardPanel = null;
  cityBack?.restore();
  cityBack = cityPanel = null;
  state.panel = b.panel; state.selectedRegion = b.region;
  panelEl.replaceChildren(...b.side);
  refreshMarkDots(panelEl);
  if (sheetEl.classList.contains('over-board')) { liftSheet(false); syncPage(); sheet.set(b.sheet); }
  panelEl.scrollTop = b.top;
  highlight();
  if (b.from instanceof HTMLElement) b.from.focus({ preventScroll: true });
}
/** Danie z wyszukiwarki: przy otwartej planszy na komputerze staje w panelu obok niej (B-167). */
function openDishBeside(d: DishEntry) {
  if (explainerOpen && insetOpen && !cityBack) openBoardDish(d); else openDish(d);
}
// Esc przy daniu nad planszą cofa tylko danie, jak „wstecz”. Nasłuch przed objaśnieniem, które Escape'em zamyka całą planszę;
// otwarta nad planszą duża karta miejsca zamyka się pierwsza
window.addEventListener('keydown', (e) => {
  const card = document.querySelector('[data-own-escape]');
  if (e.key !== 'Escape' || !boardPanel || (card && !card.closest('[inert]'))) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  if (!e.repeat) history.back();
}, true);

/** Przybliżenie do miejsc okolicy (wszystkich albo podanych): kadr obejmuje je wszystkie, aż do największego zoomu. */
function zoomToSpots(coords: [number, number][]) {
  zoomToFeature({ type: 'Feature', properties: {}, geometry: { type: 'MultiPoint', coordinates: coords } }, MAX_K);
}

/** Karta okolicy warstwy Places (#area/<id>); `spotIds`: pinezka z kilkoma miejscami, do których przybliżamy. */
function openArea(id: string, spotIds?: string[]) {
  const a = areaById(id);
  if (!a) return;
  state.selectedRegion = a.region;
  sheet.raise('half');
  state.panel = { kind: 'area', id };
  if (layers.layer !== 'areas') setLayer('areas', false);
  zoomToSpots(a.spots.filter((s) => !spotIds || spotIds.includes(s.id)).map((s) => s.coords));
  setPanel({ kind: 'area', id });
}

/** Karta miejsca (#spot/<id>): mapa pokazuje całą okolicę z wyróżnioną pinezką miejsca. */
function openSpot(id: string) {
  const hit = spotById(id);
  if (!hit) return;
  state.selectedRegion = hit.area.region;
  sheet.raise('half');
  state.panel = { kind: 'spot', id };
  if (layers.layer !== 'areas') setLayer('areas', false);
  zoomToSpots(hit.area.spots.map((s) => s.coords));
  setPanel({ kind: 'spot', id });
}

function resetView() {
  // „← All of Italy” z dania otwartego z mapy startowej: jak „wstecz”, bez martwego kroku w historii (B-230)
  if (state.panel.kind === 'dish' && history.state?.fmHomeDish) { history.back(); return; }
  state.selectedRegion = null;
  sheet.set('peek');
  svg.transition().duration(750).call(zoom.transform, zoomIdentity);
  setPanel({ kind: 'intro' });
}

// kliknięcie w morze czyści zaznaczenie, ale nie oddala mapy
svg.on('click', () => {
  if (state.panel.kind === 'intro') return;
  clearSelection();
});
document.getElementById('zoom-in')!.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.8);
document.getElementById('zoom-out')!.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.8);
document.getElementById('zoom-reset')!.onclick = resetView;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (filtersWrap.classList.contains('open')) setFiltersOpen(false);
  // w fokusie regionu (B-131) Esc tylko z niego wychodzi, kamera zostaje
  else if (focusCode) clearSelection();
  else resetView();
});

// ---------- adresy do udostępniania ----------
// #dish/<id> otwiera kartę dania, #explainer/<id>[/<dishId>] objaśnienie na pełnym ekranie.
// Adres zmieniamy przez replaceState, więc nie powstają wpisy w historii przeglądarki.
let explainerOpen = false;
/** Planer wyjazdu (#plan) na cały ekran i jego moduł po pierwszym wczytaniu (niżej, showPlanner). */
let planOpen = false;
let planner: typeof import('./planner') | null = null;
/** postęp zmienił się, gdy stolica w miejscu mapy zajmowała panel obok: po jej zamknięciu panel trzeba przerysować */
let panelStale = false;
/** Plansza stolicy: karta dania działa przy niej (panel obok, a na telefonie dolna karta nad planszą). */
let insetOpen = false;
/** Otwarte miasto i kontekst objaśnienia w miejscu mapy (przez ctx.focus panel podświetla działkę dania). */
let openCity: CapitalId | undefined;
let insetCtx: ExplainerContext | null = null;
/** Karta dania otwarta z planszy stolicy: jak wrócić do tekstu miasta i jaki panel był pod nim (region). */
let cityBack: { label: string; restore: () => void } | null = null;
let cityPanel: PanelState | null = null;
/** Objaśnienie do otwarcia, gdy miasto skończy się zamykać. */
let pendingExplainer: (() => void) | null = null;
/** Adres otwartego objaśnienia (ten sam adres drugi raz niczego nie zmienia). */
let openHash = '';
/** Panel mapy na wpisie bez adresu, nad którym objaśnienie albo planer dodało własny wpis: „wstecz” na ten wpis wraca do
 *  niego (B-089). keepMapUnder() tuż przed pushState. */
let mapUnder: { panel: PanelState; region: string | null } | null = null;
const keepMapUnder = () => { if (!location.hash) mapUnder = { panel: state.panel, region: state.selectedRegion }; };
/** Adres otwartej planszy: ten, z którym ją otwarto (openHash), albo adres jej miasta (#explainer/capitals/<miasto>[/<miejsce>]),
 *  bo plansza sama podmienia swój adres przez replaceState (miejsce, zakładka, danie obok; B-173, B-175). */
function sameBoard(hash: string) {
  const P = '#explainer/capitals/';
  return hash === openHash || (!!openCity && hash.startsWith(P) && cityOf(hash.slice(P.length)) === openCity);
}
function backToCity() {
  if (!cityBack || !cityPanel) return;
  // B-186: wpis dania znika, więc „wstecz” z planszy nie prowadzi do dania, którego już nie widać
  if (boardPanel) { closeBoardDish(); popBoard(); return; }
  // danie z adresu planszy (#explainer/capitals/<danie>) nie ma własnego wpisu
  const back = cityBack;
  state.panel = cityPanel;
  cityBack = cityPanel = null;
  highlight();
  back.restore();
}
// znacznik wpisu fokusu regionu (fmFocus, B-131) zostaje, gdy adres w nim się zmienia (danie z panelu, przeniesienie fokusu)
// tak samo znacznik dania z fokusu (fmFocusDish, B-229), póki wpis pokazuje danie (np. podobne danie)
const setHash = (h: string) => { if (location.hash !== h) history.replaceState(history.state?.fmFocus ? { fmFocus: 1 } : history.state?.fmFocusDish && h.startsWith('#dish/') ? { fmFocusDish: 1 } : null, '', h || location.pathname + location.search); };
/** Adres odpowiada temu, co widać: otwarta karta dania, okolicy, miejsca albo nic. */
function panelHash() {
  const p = state.panel;
  return p.kind === 'dish' ? `#dish/${encodeURIComponent(p.id)}${p.vs ? `/vs/${encodeURIComponent(p.vs)}` : ''}`
    : p.kind === 'area' ? `#area/${encodeURIComponent(p.id)}` : p.kind === 'spot' ? `#spot/${encodeURIComponent(p.id)}` : focusCode ? focusHash(focusCode) : '';
}
function syncHash() {
  // otwarta duża karta miejsca w fokusie (B-137) ma adres i wpis dla siebie (np. oznaczenie dania w karcie przerysowuje panel)
  if (explainerOpen || planOpen || focusRestoring || fcHold || fcOpen()) return;
  setHash(panelHash());
}

/** Danie do otwarcia przy planszy, do której wracamy z objaśnienia. */
let boardDish: string | null = null;
/** Panel mapy spod planszy, z której danie otworzyło objaśnienie: wraca pod nią razem z planszą. */
let boardUnder: { panel: PanelState; region: string | null; sheet: SheetState; dishTop: number; dishSheet: SheetState } | null = null;
// kartka miejsca i książka stolicy (B-238): nad mapą kraju zostają otwarte pod objaśnieniem, a plansza się zamyka i router
// otwiera ją znowu z ich wpisu; fmFromCard (też danie na środku): ✕ i Esc cofają o wpis, fmTop: przewinięcie dania
cardDish.explain = (h) => {
  const [kind, id, ...key] = h.replace(/^#/, '').split('/').map(decodeURIComponent), trigger = document.activeElement as HTMLElement | null;
  if (kind !== 'explainer' || !isExplainerId(id) || id === 'capitals') return false;
  const open = () => { showExplainer(id, trigger, key.join('/') || undefined); if (id !== 'seasons') markFromCard(); };
  if (!explainerOpen || id === 'seasons') { open(); return true; }
  const st = { ...history.state, fmTop: document.querySelector('.fm-unfold > .panel')?.scrollTop }, at = location.hash;
  // zamknięcie planszy wpisuje w jej wpis adres panelu (onClose, syncHash)
  pendingExplainer = () => { history.replaceState(st, '', at); open(); };
  closeExplainer();
  return true;
};
const markFromCard = () => history.replaceState({ ...history.state, fmFromCard: 1 }, '');
const markFromBoard = () => history.replaceState({ ...history.state, fmFromBoard: 1 }, '');

function showExplainer(id: ExplainerId, trigger?: HTMLElement | null, dishId?: string, free = false) {
  // kalendarz sezonów mieszka na stronie Seasons (krok S7): z karty dania karta produktu albo kalendarz z tą pozycją
  if (id === 'seasons') { location.assign(seasonsHref(dishId)); return; }
  // karta dania obok otwartego miasta: przycisk tego miasta wraca do niego, inne objaśnienie zamyka miasto i otwiera się po nim
  if (explainerOpen && insetOpen && cityBack) {
    if (id === 'capitals' && cityOf(dishId) === openCity) { backToCity(); if (dishId) insetCtx?.focus?.(dishId); return; }
    // danie z wpisem nad planszą: po objaśnieniu wraca plansza z tym daniem (fmFromBoard: w hashchange i onClose)
    const back = !!boardPanel && id !== 'capitals';
    if (back) { boardUnder = { ...boardPanel!, dishTop: panelEl.scrollTop, dishSheet: sheet.state }; history.replaceState({ fmBoardDish: 1, fmFromBoard: 1 }, ''); }
    pendingExplainer = () => { showExplainer(id, trigger, dishId, free); if (back) markFromBoard(); };
    return closeExplainer();
  }
  // areas: „<okolica>/<miejsce>”, więc ukośnik zostaje (id dań go nie mają)
  const hash = `#explainer/${id}${dishId ? `/${dishId.split('/').map(encodeURIComponent).join('/')}` : ''}`;
  if (explainerOpen) {
    // inne objaśnienie z adresu (link, „wstecz”/„dalej”) przy otwartym: zamykamy bieżące, nowe otwiera się po nim.
    // Gdy adres już jest bieżącym wpisem historii, nowe go tylko podmienia (free).
    // pomijamy tylko ten sam adres albo adres samego miasta planszy (bez miejsca); inne miejsce tego miasta przechodzi przez zamknięcie i otwarcie
    if (hash === openHash || (sameBoard(hash) && !hash.slice('#explainer/capitals/'.length).includes('/'))) return;
    const replace = free || location.hash === hash;
    // „wstecz” na danie na kartce miejsca albo w książce i „dalej” na jego objaśnienie (B-238): onClose (syncHash) nadpisałby ten wpis
    const st = (history.state?.fmDish || history.state?.fmBook || history.state?.fmFromCard) && history.state, at = location.hash;
    pendingExplainer = () => { if (st) history.replaceState(st, '', at); showExplainer(id, trigger, dishId, replace); };
    return closeExplainer();
  }
  explainerOpen = true;
  openHash = hash;
  if (id === 'capitals' && boardDish) {
    state.selectedRegion = boardUnder?.region ?? null;
    sheet.set(boardUnder?.sheet ?? 'peek');
    setPanel(boardUnder?.panel ?? { kind: 'intro' });
  }
  // Objaśnienie dostaje własny wpis w historii, więc „wstecz” (gest na telefonie) zamyka je, zamiast wychodzić
  // ze strony. Przy wejściu z linku albo zmianie adresu (free) wpisu nie dodajemy: ten adres już jest bieżącym wpisem.
  // Plansza stolicy otwarta z fokusu (przycisk „Food capitals” w panelu, naklejka miasta; B-131) dostaje własny wpis nad
  // wpisem regionu (znacznik fmRegion): „wstecz”, ✕ i Esc wracają do regionu, następny „wstecz” do widoku sprzed niego
  // Wpis planszy stolicy ma znacznik fmBoard (B-137): pasek kart na telefonie wpisuje do niego bieżące miejsce
  // (…/<miasto>/<miejsce>), więc po przeładowaniu i „dalej” router wie, że to plansza, a nie link do karty w fokusie.
  // Wpis innego objaśnienia ma znacznik fmXp (B-142): przejście z objaśnienia do dania zostawia ten wpis (closeTo
  // w explainers/close-to.ts), a „wstecz” na niego otwiera objaśnienie znowu na tym samym wpisie (route).
  // B-138: wpis planszy, pod którym jest wpis aplikacji (nowy wpis, wpis planszy z fmOwn), zdejmuje ✕ i Esc;
  // plansza z linku albo przeładowania, pierwszy wpis, zostaje (history.back wyszłoby ze strony)
  if (id === 'capitals' && focusAuto && focusCode) {
    ownFocus();
    // region ze scrolla: pod nim są całe Włochy (jego własny kadr od razu włączyłby go znowu, więc „wstecz” stałoby w miejscu)
    if (!focusAuto) focusUnder = { panel: { kind: 'intro' }, region: null, t: zoomIdentity };
  }
  // plansza z dania otwartego w fokusie (B-229) dostaje własny wpis nad daniem: wpis fokusu jest już pod nim
  // „dalej” na wpis planszy: jest już bieżącym wpisem, więc nie dodajemy drugiego
  const inFocus = id === 'capitals' && !!focusCode, fromFocus = inFocus && !history.state?.fmFocusDish && !history.state?.fmBoard;
  const here = !fromFocus && (free || location.hash === hash), own = here ? !!history.state?.fmOwn : true;
  const fromRegion = fromFocus ? focusCode! : here ? history.state?.fmRegion as string | undefined : undefined;
  const mark = id === 'capitals' ? { fmBoard: 1, ...(own && { fmOwn: 1 }), ...(fromRegion && { fmRegion: fromRegion }) } : { fmXp: 1, ...(fcMod?.dishBody() && { fmFromCard: 1 }) };
  boardOwn = id === 'capitals' && own;
  if (focusCode && inFocus && focusUnder) dishUnder = { ...focusUnder, code: focusCode };
  // plansza zajmuje panel, a jej zamknięcie narysuje w nim danie z kartki
  if (inFocus && fcMod?.dishBody()) { fcMod.dropDishCard(); cardFrom = null; panelStale = true; }
  const morph = inFocus ? boardMorph(cityOf(dishId)) : undefined;
  if (inFocus) dropFocus();
  // wpis dania na kartce miejsca (fmDish) ma dłuższy adres niż plansza, a jego stan jest potrzebny do otwarcia kartki
  if (here) { const st = history.state?.fmDish && history.state; setHash(hash); history.replaceState({ ...(st || history.state), ...mark }, ''); }
  else {
    keepMapUnder();
    history.pushState(mark, '', hash);
  }
  const host = EXPLAINER_META[id].slide && !isPhone() ? wrap : undefined;
  insetOpen = !!EXPLAINER_META[id].slide;
  openCity = id === 'capitals' ? cityOf(dishId) : undefined;
  // mapa pod planszą się nie rusza: po zamknięciu wracasz do tego samego widoku
  const ctx: ExplainerContext = { dishId, host, morph, from: fromRegion && regionName(fromRegion), side: host ? panelEl : undefined, onClose: () => {
      const pop = userClosing && boardOwn && !pendingExplainer && !!history.state?.fmBoard && location.hash.startsWith('#explainer/capitals/');
      boardOwn = userClosing = false;
      if (focusHold) { focusHold = null; focusSync(); }
      explainerOpen = false; insetOpen = false; insetCtx = null; openCity = undefined; openHash = ''; boardPanel = null;
      if (sheetEl.classList.contains('over-board')) liftSheet(false);
      // ✕ albo Esc w objaśnieniu otwartym z dania przy planszy: dwa wpisy wstecz jest plansza. Dopiero po bieżącym zdarzeniu,
      // bo przejście z objaśnienia do dania (closeTo) i router też tu trafiają, ale od razu zmieniają adres
      // tak samo z dania na kartce (B-261, B-238): wpis wstecz jest to danie
      const xp = history.state?.fmFromBoard && state.panel.kind === 'dish' ? state.panel.id : null, at = location.hash;
      if (xp && at.startsWith('#explainer/') && !pendingExplainer && !planOpen) {
        panelStale = false;
        window.setTimeout(() => { if (!explainerOpen && location.hash === at) { boardDish = xp; history.go(-2); } });
        return;
      }
      if (history.state?.fmFromCard && at.startsWith('#explainer/') && !pendingExplainer && !planOpen) {
        if (panelStale) { focusRestoring = true; try { setPanel(state.panel); } finally { focusRestoring = false; panelStale = false; } }
        window.setTimeout(() => { if (!explainerOpen && location.hash === at) history.back(); });
        return;
      }
      // karta dania otwarta z miasta zostaje, ale jej „← Milano” prowadzi już donikąd: zwykła karta z „← region”
      const fromCity = !!cityBack;
      cityBack = cityPanel = null;
      if (pop && history.state?.fmRegion) { regionPop = true; history.back(); }
      else if (pop) {
        popBoard();
        // postęp zmieniony przy otwartej planszy; adres ustawia popBoard
        if (panelStale) { focusRestoring = true; try { setPanel(state.panel); } finally { focusRestoring = false; } }
      }
      else if ((fromCity && state.panel.kind === 'dish') || panelStale) setPanel(state.panel); else syncHash();
      panelStale = false;
      const next = pendingExplainer;
      pendingExplainer = null;
      next?.();
      loadRelief();
    },
    showDish: (dishId, back, home) => {
      const d = dishes.find((x) => x.id === dishId);
      if (!d) return;
      if (!cityBack) cityPanel = state.panel;
      cityBack = back;
      if (home) openDish(d); else openBoardDish(d);
    },
    onUserClose: () => { userClosing = true; },
    onCity: (c) => { openCity = c as CapitalId; },
  };
  if (insetOpen) insetCtx = ctx;
  const dish = id === 'capitals' ? boardDish : null, opened = openExplainer(id, trigger, ctx);
  if (dish) void opened.then(() => { if (insetCtx !== ctx) return; ctx.openDish?.(dish); if (boardUnder) { sheet.set(boardUnder.dishSheet); scrollBack(panelEl, boardUnder.dishTop); } });
}

/** Adres na stronie Seasons: danie z produktem sezonowym → karta produktu, inne (sagra, święto) → kalendarz z tą pozycją. */
function seasonsHref(dishId?: string) {
  const base = `${import.meta.env.BASE_URL}seasons/`;
  const key = dishId ? SEASON_OF[dishId] : undefined;
  if (!dishId || !key) return `${base}#calendar`;
  if (key.startsWith('cheese:')) return `${base}#cheese/${encodeURIComponent(key.slice(7))}`;
  return key.startsWith('produce:') ? `${base}#product/${encodeURIComponent(key.slice(8))}/${encodeURIComponent(dishId)}` : `${base}#calendar/${encodeURIComponent(dishId)}`;
}
/** Miasto z planszą dla klucza z adresu: id miasta, danie miasta (capitals/members.ts) albo danie z regionu miasta. */
function cityOf(key?: string): CapitalId | undefined {
  key = key?.split('/')[0]; // capitals: „<miasto>/<miejsce>”
  if (CAPITAL_IDS.includes(key as CapitalId)) return key as CapitalId;
  const d = dishes.find((x) => x.id === key);
  return CAPITAL_OF[key ?? ''] ?? (d ? CAPITAL_OF_REGION[d.region] : undefined);
}

// ---------- planer wyjazdu (#plan, B-083, docs/PLAN-PLANER.md) ----------
// Widok na cały ekran z osobnego modułu: import() dopiero przy wejściu na #plan, więc w paczce startowej jest tylko ta obsługa adresu.
// Wejście z linku dostaje własny wpis w historii („wstecz” zamyka planer), zmiany trasy tylko podmieniają adres.
function showPlanner(hash: string, boot: boolean) {
  if (location.hash !== hash) { if (boot) setHashRaw(hash); else { keepMapUnder(); history.pushState(null, '', hash); } }
  if (!planOpen && explainerOpen) { planOpen = true; closeExplainer(); }
  planOpen = true;
  syncTripTab();
  void import('./planner').then((m) => {
    planner = m;
    if (!planOpen) return;
    m.openPlanner(location.hash.startsWith('#plan') ? location.hash : hash, {
      onClose: () => { syncTripTab(); if (!planOpen) return; planOpen = false; syncTripTab(); syncHash(); loadRelief(); },
      onChange: (h) => setHashRaw(h),
    });
  }, (err) => { console.error(err); planOpen = false; syncTripTab(); syncHash(); loadRelief(); });
}
/** Adres bez wpisu w historii, także gdy planer jest otwarty (setHash pomija się przy otwartym planerze). */
const setHashRaw = (h: string) => { if (location.hash !== h) history.replaceState(null, '', h); };
/** Spód kraju (wyżej, drawRelief) raz, gdy mapa kraju jest widoczna: pod planerem i objaśnieniem na pełnym ekranie (także
 *  stolica w miejscu mapy) dane czekają do ich zamknięcia; ?relief=off nie ładuje nic. */
function loadRelief() {
  if (reliefAsked || planOpen || explainerOpen) return;
  reliefAsked = true;
  void import('./map/relief').then((m) => {
    svg.classed('relief', true);
    drawRelief = m.createRelief(viewport.node()!, gRegions.node(), projection);
    drawRelief();
  }).catch((e) => console.warn('relief: failed to load', e)); // mapa działa dalej, z dawnym wyglądem lądu
  if (FUN) void import('./map/fun').then((m) => {
    fun = m.createFun(svg.node()!, projection, FUN_PAPER);
    fun.draw(width, height);
    fun.camera(state.transform, state.k >= PROVINCE_K);
    wrap.classList.add('fun-on');
    watchMotion();
  }).catch((e) => console.warn('fun: failed to load', e)); // zostaje zwykłe morze
}

/** `boot`: adres, z którym otwarto stronę (objaśnienie nie dodaje wtedy własnego wpisu w historii). `typed`: enterFocus. */
function route(hash = location.hash, boot = false, from?: string, typed = false) {
  // ucięty albo zepsuty link („%” bez kodu) otwiera zwykłą mapę zamiast zatrzymać start strony
  try { decodeURIComponent(hash); } catch { hash = ''; }
  const [kind, id, extra, vs, onCard] = hash.replace(/^#/, '').split('/').map(decodeURIComponent);
  // danie rozłożone na kartce miejsca (B-255) otworzy sama karta
  cardDish.want = id === 'capitals' && onCard ? `${extra}/${vs}/${onCard}` : '';
  if (kind === 'plan') {
    // #plan albo #plan/liguria:2,lazio:3: trasę czyta planer (src/planner/plan.ts)
    showPlanner(hash.startsWith('#') ? hash : `#${hash}`, boot);
  } else if (kind === 'map') {
    // #map/this-month, #map/passport: warstwa w adresie, żeby dało się nią dzielić; mapa zamiast listy
    if (id === 'thread') { if (isThread(extra)) setLayer('thread', false, extra); }
    else setLayer(isLayer(id) ? id : 'capitals', false);
    if (viewPrefs.view === 'list') setView('map', false);
  } else if (kind === 'region') {
    // #region/<kod ISTAT> (B-153): adres fokusu regionu bez mapy z papieru (fokus wektorowy); na telefonie region ze
    // stolicą z planszą otwiera planszę (B-170, D-071). Region z mapą z papieru
    // dostaje swój adres fokusu (plansza stolicy, enterFocus), a bez fokusu (?seamless=off) region jest tylko wybrany
    const how = boot || location.hash === hash ? 'replace' : 'push';
    const go = () => {
      // B-170 (D-071): plansza przejmuje wpis #region/<kod> (start, wpisany adres), a link z aplikacji (adres jeszcze stary) dodaje wpis
      if (phoneBoard(id)) showExplainer('capitals', null, CAPITAL_OF_REGION[id], how === 'replace');
      else if (canFocus(id)) enterFocus(id, how, focusCode !== id, typed);
      else if (regionsMeta.has(id)) selectRegion(id, true);
      else syncHash();
    };
    if (explainerOpen) { pendingExplainer = go; closeExplainer(); } else go();
  } else if (kind === 'dish') {
    const d = dishes.find((x) => x.id === id);
    // #dish/<id>/vs/<drugie danie>: porównanie profili smaku
    if (d) openDish(d, extra === 'vs' ? vs : undefined);
    else {
      syncHash();
      panelEl.querySelector('.panel-note')?.remove();
      panelEl.insertAdjacentHTML('afterbegin', '<p class="hint panel-note" role="status">This link leads to a dish we do not have. Search for it, or pick one below.</p>');
    }
  } else if (kind === 'area' || kind === 'spot') {
    // warstwa Places (docs/PLAN-MIEJSCA.md): link z posta otwiera kartę także dla okolicy w stanie draft
    if (viewPrefs.view === 'list') setView('map', false);
    if (kind === 'area') openArea(id); else openSpot(id);
  } else if (kind === 'explainer' && id === 'seasons') {
    // stary adres kalendarza (#explainer/seasons[/<danie>]) przenosi na stronę Seasons bez wpisu w historii
    location.replace(seasonsHref(extra));
  } else if (kind === 'explainer' && id === 'capitals' && extra && vs === undefined && focusOfCity(extra)
    && !isPhone() && !(history.state?.fmBoard && location.hash === hash)) {
    // B-131: plansza stolicy regionu z mapą z papieru w kamerze mapy kraju to fokus tego regionu (na telefonie nie: B-170,
    // D-071, tam adres planszy otwiera planszę, jak #region/<kod> regionu ze stolicą z planszą); z miejscem
    // (#explainer/capitals/<miasto>/<miejsce>) dalej plansza, bo duża karta miejsca żyje tylko na niej.
    // Wpis planszy (fmBoard, np. plansza otwarta z fokusu przejęła wpis fokusu) zostaje planszą przy „wstecz” i „dalej”
    // (B-158): otwiera go ostatnia gałąź, jak wpis planszy z miejscem (B-137)
    const code = focusOfCity(extra)!, how = boot || location.hash === focusHash(code) ? 'replace' : 'push';
    // powrót do wpisu fokusu z planszy (np. naklejka otworzyła miejsce) zamyka planszę, a kadr zostaje
    const go = () => {
      enterFocus(code, how, focusCode !== code, typed);
      // „dalej” na objaśnienie z książki zdjęło ją, a powrót stoi na jej wpisie (B-238)
      if (history.state?.fmBook) void loadFc().then((m) => { if (history.state?.fmBook && focusCode === code) void m.openCapital(code); });
    };
    if (explainerOpen) { pendingExplainer = go; closeExplainer(); } else go();
  } else if (kind === 'explainer' && id === 'capitals' && extra && vs !== undefined && focusOfCity(extra) && !isPhone() && !(explainerOpen && openCity === extra)
    && !history.state?.fmCard && !history.state?.fmBoard && !(boot && (bootCard || bootBoard))) {
    // B-137: adres z miejscem regionu z fokusem to fokus i duża karta miejsca nad mapą kraju (bez planszy; na telefonie
    // nie: B-170, D-071, tam plansza na tym miejscu, ostatnia gałąź). Wpis karty:
    // przejęty (przeładowanie, „dalej”: znacznik fmFocusCard w stanie), ten sam wpis (adres zmieniony w trakcie fokusu)
    // albo nowy nad wpisem fokusu, który przejmuje adres fokusu (link, wejście z adresu). Plansza tego miasta, otwarta,
    // sama pisze adresy swoich miejsc, więc wtedy nic nie przejmujemy. Miejsce bez karty (np. danie miasta) otwiera planszę.
    // Wpis dużej karty planszy (fmCard: przeładowanie albo „dalej” na niego, B-080) zostaje przy planszy z kartą, jak dotąd,
    // a wpis planszy (fmBoard, z miejscem z paska kart) przy planszy na tym miejscu.
    const code = focusOfCity(extra)!, key = `${extra}/${vs}`, trigger = document.activeElement as HTMLElement | null;
    // route(h) z linku w aplikacji (wireLinks): adres jeszcze stary, więc wpisy fokusu i karty dopiero powstaną
    const direct = !boot && hash !== location.hash;
    // nie ma karty (miejsce bez niej, kawałek karty się nie wczytał): plansza na tym miejscu, jak dotąd
    const board = () => { fcHold = false; showExplainer('capitals', trigger, key, boot); };
    // fcHold dopiero w go: gdy inne objaśnienie podmieni pendingExplainer, go nie ruszy i nic by go nie zdjęło
    const go = () => { fcHold = true; void loadFc().then((m) => m.hasPlace(code, vs)).then((ok) => {
      if (!ok) return board();
      // przy starcie stan wpisu czyści setPanel (jak fmCard, bootCard niżej), więc znacznik z chwili startu
      const tok = direct ? undefined : (history.state?.fmFocusCard as string | undefined) ?? (boot ? bootFocusCard : undefined);
      let how: 'keep' | 'push' = 'keep';
      if (tok) history.replaceState({ fmFocusCard: tok, fmDish: history.state?.fmDish ?? (boot ? bootDish : undefined) }, '', placeHash(code, vs));
      // adres zmieniony w fokusie tego regionu (wpisany, link): nowy wpis jest wpisem karty
      // (adres miejsca, nie location.hash: objaśnienie zamknięte przed go, np. paszport, wpisało już adres fokusu, syncHash)
      else if (focusCode === code && !direct) history.replaceState({ fmFocusCard: `${Date.now()}` }, '', placeHash(code, vs));
      // link w aplikacji w fokusie tego regionu: karta doda swój wpis; poza fokusem najpierw wpis fokusu (jak kliknięcie)
      else if (direct) how = focusCode === code ? 'keep' : 'push';
      else history.replaceState(null, '', focusHash(code));
      enterFocus(code, how, focusCode !== code);
      void openFocusPlace(vs).then((opened) => { fcHold = false; if (!opened) board(); }, board);
    }, board); };
    if (explainerOpen) { pendingExplainer = go; closeExplainer(); } else go();
  } else if (kind === 'explainer' && id === 'capitals' && extra && !cityOf(extra)) {
    // B-130: klucz bez planszy (od B-127 każda stolica regionu jest w CAPITAL_IDS; zostają dania bez planszy i
    // nieznane id) nie otwiera cudzej planszy (w capitals/index.ts dałby CAPITAL_IDS[0], czyli Mediolan): danie
    // otwiera swoją kartę, reszta zostaje na mapie Włoch, a adres pokazuje to, co widać (syncHash). Sam
    // #explainer/capitals (bez klucza) dalej otwiera domyślną planszę
    const d = dishes.find((x) => x.id === extra);
    // B-145: adres wpisany ręcznie (from: adres wpisu pod spodem), który nic nie zmienia, bo wpis pod spodem pokazuje to samo:
    // cofamy się z nowego wpisu przeglądarki, żeby „wstecz” nie stało w miejscu (hashchange po powrocie pomija focusSkip)
    if (!d && from === panelHash() && !explainerOpen && !focusCode) { focusSkip = { h: from, t: Date.now() }; history.back(); return; }
    const go = () => { if (d) openDish(d); else syncHash(); };
    if (explainerOpen) { pendingExplainer = go; closeExplainer(); } else go();
  } else if (kind === 'explainer' && isExplainerId(id)) {
    const d = dishes.find((x) => x.id === extra);
    // „wstecz” albo „dalej” na wpis objaśnienia (znacznik fmXp, B-142): objaśnienie przejmuje ten wpis jak przy starcie.
    // Bez tego karta dania niżej wpisałaby w niego swój adres, a objaśnienie dodało nowy wpis i skasowało „dalej”.
    // Adres wpisany ręcznie (wpis bez znacznika) działa jak dotąd: karta dania czeka pod objaśnieniem we własnym wpisie
    const own = boot || (!!(history.state?.fmXp || history.state?.fmDish) && location.hash === hash), fromBoard = own && !!history.state?.fmFromBoard, fromCard = own && !!history.state?.fmFromCard;
    if (d) openDish(d); // karta dania czeka pod objaśnieniem
    // paszport przyjmuje też kod regionu (#explainer/passport/12), granice smaku id zakładki (#explainer/borders/fat),
    // strange-pizzas: id pizzy (#explainer/strange-pizzas/diavola), capitals: id miasta (#explainer/capitals/milano),
    // areas: okolica i opcjonalnie miejsce (#explainer/areas/mondello-capo-gallo/capo-gallo), capitals tak samo: miasto
    // i miejsce na jego planszy (#explainer/capitals/palermo/eolie, adres z paska kart na telefonie)
    const key = (id === 'areas' || id === 'capitals') && extra ? (vs ? `${extra}/${vs}` : extra) : undefined;
    showExplainer(id, document.activeElement as HTMLElement | null, key ?? d?.id ?? ((id === 'passport' || id === 'borders' || id === 'strange-pizzas' || id === 'capitals') && extra ? extra : undefined), own);
    if (fromBoard) markFromBoard();
    if (fromCard) markFromCard();
  }
}
// B-186: ostatnia nawigacja to nowy wpis z adresu (wpisany, link, location.hash), nie pushState aplikacji ani „wstecz”/„dalej”,
// nad wpisem bez znacznika aplikacji (history.state to tu jeszcze stan wpisu pod spodem, np. fmXp objaśnienia z closeTo);
// bez Navigation API (starsze przeglądarki) zostaje false, jak przed B-186
let navTyped = false;
(window as { navigation?: EventTarget }).navigation?.addEventListener('navigate', (e) => {
  const n = e as Event & { navigationType: string; hashChange: boolean };
  navTyped = n.navigationType === 'push' && n.hashChange && !history.state;
});
window.addEventListener('hashchange', (e) => {
  // tylko nad samą mapą z panelem: wyjście z fokusu wraca do niej (focusUnder) i wpisuje jej adres we wpis pod spodem, a objaśnienie,
  // plansza, planer albo inny fokus by w nim przepadły; odczyt przed replaceState niżej (każdy to też nawigacja)
  const typed = navTyped && !explainerOpen && !planOpen && !focusCode;
  navTyped = false;
  // danie rozłożone na kartce miejsca albo złożone („wstecz”, „dalej”, B-255): ta sama kartka, resztę robi card.ts
  const was = new URL(e.oldURL).hash.split('/'), now = location.hash.split('/');
  if ((was[4] || now[4]) && was.slice(0, 3).join() === now.slice(0, 3).join() && (was[3] === now[3] || !now[3]) && document.querySelector('.fm-card')) return;
  // „wstecz” z dania przy planszy (B-167): plansza zostaje, panel wraca do tego sprzed dania
  // plansza sama podmienia swój adres (miejsce), więc oprócz openHash (np. #explainer/capitals bez miasta) pasuje adres
  // tego samego miasta (jak openCity, cityOf; B-173); adres innego miasta (wpisany, „dalej”) idzie do routera
  if (boardPanel && explainerOpen && insetOpen && sameBoard(location.hash)) {
    closeBoardDish();
    return;
  }
  // „dalej” na wpis takiego dania: otwiera się znowu przy planszy
  if (explainerOpen && insetOpen && !boardPanel && history.state?.fmBoardDish && location.hash.startsWith('#dish/') && insetCtx?.openDish) {
    insetCtx.openDish(decodeURIComponent(location.hash.split('/')[1]));
    return;
  }
  // „wstecz” z objaśnienia na danie, które stało przy planszy: jeszcze wpis wstecz jest plansza, a danie otworzy się przy niej
  if (history.state?.fmFromBoard && !boardPanel && location.hash.startsWith('#dish/')) {
    const st = history.state, h = location.hash;
    if (explainerOpen) { closeExplainer(); history.replaceState(st, '', h); }
    boardDish = decodeURIComponent(h.split('/')[1]);
    history.back();
    return;
  }
  // „wstecz” z dużej karty miejsca na telefonie (capitals/regions/flat, B-077): karta się zamknęła, mapa regionu zostaje,
  // a adres już pokazuje jej bieżące miejsce, więc nie otwieramy regionu od nowa. Pomijamy tylko zdarzenie z tym adresem
  // (fmView.h) w ciągu sekundy; każda inna zmiana adresu (link, wpisany adres) idzie do routera jak zwykle
  const fmView = history.state?.fmView as { t: number; h: string } | undefined;
  if (fmView) {
    const { fmView: _, ...rest } = history.state; history.replaceState(rest, '');
    if (location.hash === fmView.h && Date.now() - fmView.t < 1000) return;
  }
  // duża karta miejsca w fokusie (B-137): wpis karty zdjęty po zamknięciu przyciskiem, Esc albo daniem z karty; adres
  // i panel pod kartą są już takie, jak przed jej otwarciem
  if (fcPop) { const pop = fcPop; fcPop = null; syncHash(); pop.then?.(); return; }
  // „wstecz” (albo „dalej”) z wpisu karty: karta znika, fokus zostaje; adres wpisu pod kartą pokazuje to, co pod nią widać
  if (fcTok && history.state?.fmFocusCard !== fcTok) {
    fcTok = ''; fcMod?.closePlace();
    if (location.hash === panelHash()) return;
  }
  // zdjęcie wpisu fokusu regionu przy wyjściu bez „wstecz” (B-131, leaveFocus): adres i panel są już ustawione
  if (focusSkip) {
    const skip = focusSkip;
    focusSkip = null;
    if (Date.now() - skip.t < 1000 && new URL(e.newURL).hash === skip.h) return;
  }
  // powrót z objaśnienia, pod którym czekała kartka miejsca, książka stolicy albo danie na środku (B-238): zostają, jak były
  if (/^#explainer\/(?!capitals)/.test(was.join('/')) && !planOpen && (fcOpen() ? history.state?.fmFocusCard === fcTok
    : history.state?.fmBook ? document.querySelector('.cb') : history.state?.fmFocusDish && fcMod?.dishBody() && location.hash === panelHash())) {
    if (explainerOpen) closeExplainer();
    return;
  }
  // „wstecz” z fokusu regionu (B-131): adres wyszedł z wpisu fokusu, więc wraca mapa sprzed niego; adres miejsca tego
  // fokusu („dalej” na wpis karty, wpisany adres, B-137) fokusu nie zdejmuje, kartę otwiera router
  // (wpis planszy i jej dużej karty, fmBoard i fmCard, idzie jak dotąd: wyjście z fokusu, potem plansza, B-080)
  const toCard = !!focusCode && !history.state?.fmCard && !history.state?.fmBoard && location.hash.startsWith(`${focusHash(focusCode)}/`);
  // wpis dania z fokusu (B-229: „dalej”, powrót z objaśnienia) zostawia fokus pod daniem
  if (focusCode && !toCard && !history.state?.fmFocusDish && location.hash !== focusHash(focusCode)) exitFocusBack();
  // „wstecz” albo link z planera (#dish/…): adres wyszedł z #plan, więc planer się zamyka, a adres zostaje dla routera
  if (planOpen && !location.hash.startsWith('#plan')) { planOpen = false; planner?.closePlanner(); }
  // „wstecz” na wpis mapy bez adresu, a w panelu karta dania, okolicy albo miejsca (B-089): na komputerze po wyjściu
  // z regionu z daniem w panelu obok adres był pusty, a na telefonie (danie z karty regionu, potem dwa razy „wstecz”)
  // zamknięcie regionu wpisywało danie w ten wpis (syncHash). Panel wraca do stanu z chwili, gdy objaśnienie dodało swój
  // wpis (planer tak samo: danie z planera, „wstecz” na planer i jeszcze raz na mapę). Danie otwarte w panelu obok
  // otwartego regionu (cityBack) zostaje jak dotąd i samo wpisuje się w adres (B-080).
  const kind = state.panel.kind;
  if (!location.hash && (kind === 'dish' || kind === 'area' || kind === 'spot') && !cityBack) {
    const m = mapUnder ?? { panel: { kind: 'intro' }, region: null };
    state.selectedRegion = m.region;
    if (m.panel.kind === 'intro') { sheet.set('peek'); if (kind === 'dish') svg.transition().duration(reduceMotion.matches ? 0 : 750).call(zoom.transform, zoomIdentity); }
    setPanel(m.panel);
  }
  // „wstecz” z otwartego objaśnienia: adres wrócił do mapy, więc je zamykamy
  // Bez animacji (ograniczony ruch) onClose przychodzi od razu i jego syncHash wpisałby adres panelu spod objaśnienia
  // (np. regionu po planszy z fokusu, B-131) w miejsce adresu, na który przeszła przeglądarka: ten adres wraca dla routera
  if (explainerOpen && !location.hash.startsWith('#explainer/')) {
    const h = location.hash, dishBeside = !!cityBack && state.panel.kind === 'dish';
    closeExplainer();
    // danie obok planszy zostaje w panelu, więc przy pustym adresie celu zostaje jego adres (onClose → setPanel, B-143);
    // niepusty cel (#region/…, #dish/… sprzed planszy) wraca jak dotąd, inaczej router otworzyłby danie zamiast niego
    if (!(dishBeside && !explainerOpen && !h) && location.hash !== h) history.replaceState(history.state, '', h || location.pathname + location.search);
  }
  route(location.hash, false, new URL(e.oldURL).hash, typed);
  boardDish = null;
  loadRelief();
});
initPassportToast((href) => route(href));
// nitki: danie otwarte w innej karcie przeglądarki przesuwa postęp bez przerysowania karty (scena 8-bit gra dalej)
onVisitedChange(() => {
  refreshThreadBoxes((id) => { const d = dishes.find((x) => x.id === id); if (d) openDish(d); });
  if (layers.layer === 'thread') layers.draw();
});

// ---------- postęp: przerysowanie stolic i panelu po zmianie (także z innej karty przeglądarki) ----------
onProgressChange(() => {
  drawCapitals();
  if (layers.layer === 'passport') layers.draw();
  if (state.panel.kind === 'dish') { if (boardPanel) panelStale = true; const body = fcMod?.dishBody(); refreshMarks(body ?? panelEl); if (body) refreshMarkDots(panelEl); renderListView(); }
  // stolica w miejscu mapy ma panel obok dla siebie: setPanel zamknąłby ją razem z dużą kartą miejsca, w której właśnie
  // oznaczono danie (mapa Sardynii, capitals/regions/flat; 12 grudnia 2026). Odświeżamy tylko znaczki przy daniach,
  // a panel sprzed otwarcia stolicy (odłożony na bok) przerysuje się po jej zamknięciu (panelStale, onClose)
  else if (insetOpen) { panelStale = true; refreshMarkDots(panelEl); renderListView(); }
  else { const top = panelEl.scrollTop; setPanel(state.panel); panelEl.scrollTop = top; }
});

// ---------- widok: lista (domyślnie) albo mapa; wybór i grupowanie zapamiętane, gdy użytkownik sam je zmieni ----------
type View = 'map' | 'list';
// v3 (5 grudnia 2026): domyślny widok to znów mapa (docs/PLAN-UX.md, krok 3); nowy klucz, żeby wszyscy raz zaczęli od mapy
const VIEW_KEY = 'flavours-of-italy:view:v3';
const listEl = document.getElementById('list-view')!;
const viewBar = document.getElementById('view-bar')!;
const filtersWrap = document.getElementById('filters-wrap')!;
const viewPrefs = (() => {
  try { const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}'); return { view: v.view === 'list' ? 'list' : 'map', groupBy: ['region', 'category', 'mine'].includes(v.groupBy) ? v.groupBy : 'region' } as { view: View; groupBy: GroupBy }; }
  catch { return { view: 'map' as View, groupBy: 'region' as GroupBy }; }
})();
const saveViewPrefs = () => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(viewPrefs)); } catch { /* bez zapisu */ } };
function renderListView() {
  if (viewPrefs.view !== 'list') return;
  renderList(listEl, {
    activeCats: state.activeCats,
    selectedId: state.panel.kind === 'dish' ? state.panel.id : null,
    groupBy: viewPrefs.groupBy,
    onGroupBy: (g) => { viewPrefs.groupBy = g; saveViewPrefs(); listEl.scrollTop = 0; renderListView(); },
    onDish: openDish,
  });
  // filtry stoją w nagłówku listy (przerysowywanym), więc po każdym rysowaniu wracają do niego
  listEl.querySelector('.lv-controls')?.append(filtersWrap);
}
function setView(v: View, save = true) {
  viewPrefs.view = v;
  if (save) saveViewPrefs();
  wrap.classList.toggle('listing', v === 'list');
  listEl.hidden = v !== 'list';
  if (v === 'map') viewBar.append(filtersWrap);
  document.querySelectorAll<HTMLButtonElement>('#view-toggle [data-view], #tabbar [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  renderListView();
  // panel ma inny przycisk „wstecz” na stronie dania w widoku listy
  if (state.panel.kind === 'dish') setPanel(state.panel); else syncPage();
}
// ---------- przełącznik warstw mapy ----------
const layerToggle = document.getElementById('layer-toggle')!;
const threadChip = document.getElementById('layer-thread-chip') as HTMLButtonElement;
function setLayer(l: Layer, writeHash = true, thread = '') {
  layers.set(l, thread);
  // na telefonie warstwa zmienia, co stoi przy stolicach (sama pieczątka albo herb i nazwa)
  if (isPhone() && regions.length) { layout(); drawCapitals(); rescale(); }
  // „This month”: na mapie tylko piny miesiąca. Miasta (stolice, kropki, w stylu 'voxel' wioski) znikają całkiem,
  // także z kolejności tabulatora; inne warstwy zostawiają je przygaszone (style.css)
  const pinsOnly = l === 'this-month';
  gCapitals.style('display', () => (pinsOnly ? 'none' : null));
  viewport.selectAll<SVGGElement, unknown>('.map-plots, .map-blocks').style('display', () => (pinsOnly ? 'none' : null));
  updateLevel();
  drawFocus();
  // nitka biegnie przez cały kraj: z przybliżenia wracamy do widoku całych Włoch (panel zostaje, jak był)
  if (l === 'thread' && state.k > 1.01) svg.transition().duration(600).call(zoom.transform, zoomIdentity);
  layerToggle.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layer === l)));
  // nitka nie ma przycisku w przełączniku: zamiast niego etykieta z nazwą i ✕
  threadChip.hidden = l !== 'thread';
  threadChip.querySelector('span')!.textContent = l === 'thread' ? `Thread: ${threadTitle(thread)}` : '';
  // adres zmieniamy tylko, gdy nie wskazuje dania ani planszy (wtedy link do nich jest ważniejszy)
  if (writeHash && (!location.hash || location.hash.startsWith('#map')))
    history.replaceState(null, '', l === 'capitals' ? location.pathname + location.search : l === 'thread' ? `#map/thread/${thread}` : `#map/${l}`);
}
threadChip.onclick = () => setLayer('capitals');
// Places: przycisk tylko wtedy, gdy jest co pokazać (okolica live albo draft z ?demo=areas); bez niego mapa jak dotąd
layerToggle.querySelector<HTMLButtonElement>('[data-layer="areas"]')!.hidden = !visibleAreas().length;
layerToggle.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-layer]');
  if (b && isLayer(b.dataset.layer)) setLayer(b.dataset.layer);
});

// przełącznik jest i nad mapą, i w nagłówku listy (przerysowywanym), więc nasłuch na całym dokumencie
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-view]');
  if (b) setView(b.dataset.view as View);
});

/** Telefon w widoku listy: otwarte danie to osobna strona na cały ekran zamiast karty od dołu (nad planszą dalej karta). */
function listPage() { return viewPrefs.view === 'list' && isPhone() && !boardPanel; }
function syncPage() {
  const page = listPage() && state.panel.kind === 'dish';
  document.body.classList.toggle('view-list', viewPrefs.view === 'list');
  document.body.classList.toggle('dish-page', page);
  sheet.lock(page);
}
function closeDishPage() {
  state.selectedRegion = null;
  setPanel({ kind: 'intro' });
}
matchMedia('(max-width: 800px)').addEventListener('change', () => { if (state.panel.kind === 'dish') setPanel(state.panel); else syncPage(); });
setView(viewPrefs.view, false);

// ---------- wyszukiwarka w nagłówku ----------
initSearch(document.getElementById('search')!, { onDish: openDishBeside, onRegion: pickRegion, onArea: (id) => openArea(id), onSpot: openSpot });

// ---------- skróty w nagłówku (na telefonie są w panelu startowym) ----------
const quicklinks = document.getElementById('quicklinks')!;
quicklinks.innerHTML = shortcutsHtml();
wireLinks(quicklinks, (h) => route(h));
// dolny pasek na telefonie: Map i List obsługuje wspólny nasłuch [data-view], Explore otwiera to samo menu co w nagłówku
const tabbar = document.getElementById('tabbar')!;
wireLinks(tabbar, (h) => route(h));
/** „My trip”: ile dań czeka na liście „Want to try” i czy to jest otwarta karta paska */
const tripTab = tabbar.querySelector<HTMLAnchorElement>('[href="#plan"]')!;
const syncTripTab = () => {
  tripTab.querySelector('b')!.textContent = String(wanted(dishes).length || '');
  if (planOpen) tripTab.setAttribute('aria-current', 'page'); else tripTab.removeAttribute('aria-current');
};
syncTripTab();
onProgressChange(syncTripTab);
// inna karta paska najpierw zamyka podróż, która na telefonie leży nad mapą; druga „My trip” wraca na jej górę
tabbar.addEventListener('click', (e) => {
  if (!planOpen) return;
  if (!tripTab.contains(e.target as Node)) return planner?.closePlanner();
  e.preventDefault(); e.stopPropagation();
  document.querySelector('.plan-root')?.scrollTo({ top: 0 });
}, true);
const exploreMenu = quicklinks.querySelector<HTMLDetailsElement>('details.xm-menu')!;
const exploreTab = tabbar.querySelector<HTMLButtonElement>('[data-tab-explore]')!;
exploreTab.onclick = () => { exploreMenu.open = !exploreMenu.open; };
exploreMenu.addEventListener('toggle', () => exploreTab.setAttribute('aria-expanded', String(exploreMenu.open)));

// ---------- filtry: przycisk „Filters” na pasku nad mapą albo w nagłówku listy (filtrują to, co tam widać) ----------
const filtersToggle = document.getElementById('filters-toggle')!;
const setFiltersOpen = (open: boolean) => {
  filtersWrap.classList.toggle('open', open);
  document.body.classList.toggle('filters-open', open);
  // telefon: szuflada od paska w dół do końca ekranu, żeby spod niej nie prześwitywała mapa ani lista
  if (open) {
    const top = Math.round(filtersToggle.getBoundingClientRect().bottom + 8);
    filtersWrap.style.setProperty('--drawer-top', `${top}px`);
    // do dolnego paska (telefon, krok 7), a bez niego do końca ekranu
    filtersWrap.style.setProperty('--drawer-h', `${Math.max(200, innerHeight - top - (document.getElementById('tabbar')?.offsetHeight ?? 0))}px`);
  }
  filtersToggle.setAttribute('aria-expanded', String(open));
};
filtersToggle.onclick = (e) => { e.stopPropagation(); setFiltersOpen(!filtersWrap.classList.contains('open')); };
document.addEventListener('click', (e) => {
  if (filtersWrap.classList.contains('open') && !(e.target as Element).closest('.filters-panel, .filters-toggle')) setFiltersOpen(false);
});

// ---------- filtr kategorii ----------
function renderFilters() {
  const total = Object.keys(CATEGORIES).length;
  document.getElementById('filters-count')!.textContent = state.activeCats.size === total ? '' : `${state.activeCats.size}/${total}`;
  const reset = document.getElementById('filters-reset')!;
  reset.hidden = state.activeCats.size === total;
  reset.onclick = () => applyCats(new Set(Object.keys(CATEGORIES) as Category[]));
  const box = select('#filters');
  box.selectAll<HTMLButtonElement, Category>('button')
    .data(Object.keys(CATEGORIES) as Category[])
    .join('button')
    .attr('class', 'chip')
    .attr('aria-pressed', (c) => String(state.activeCats.has(c)))
    .attr('style', (c) => catVars(c))
    .html((c) => `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-${c}"/></svg>${CATEGORIES[c].split(' (')[0]}`)
    .on('click', (_, c) => {
      const all = state.activeCats.size === Object.keys(CATEGORIES).length;
      // pierwsze kliknięcie pokazuje tylko wybraną kategorię, kolejne przełączają
      if (all) state.activeCats = new Set([c]);
      else if (state.activeCats.has(c)) state.activeCats.delete(c);
      else state.activeCats.add(c);
      if (!state.activeCats.size) state.activeCats = new Set(Object.keys(CATEGORIES) as Category[]);
      applyCats(state.activeCats);
    });
}
// małe ikony miejsc (src/map/place-icons.ts) na mapie i na planszy: miejsca i dania spoza filtra gasną, a układ zostaje
const catStyle = document.head.appendChild(document.createElement('style'));
function applyCats(cats: Set<Category>) {
  state.activeCats = cats;
  catStyle.textContent = cats.size === Object.keys(CATEGORIES).length ? ''
    : `.place-icons [data-cats]:not(${[...cats].map((c) => `[data-cats~="${c}"]`).join()}, :hover, :focus-visible, .on) { opacity: 0.25; }`;
  renderFilters();
  layout();
  drawCapitals();
  rescale();
  setPanel(state.panel);
}

let resizeTimer = 0;
new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    // wydruk planera (#plan, src/planner/planner.css) ukrywa mapę: przy zerowym rozmiarze nie przeliczamy (NaN w kadrze)
    if (!wrap.clientWidth || !wrap.clientHeight) return;
    // obserwator odzywa się też zaraz po podpięciu: ten sam rozmiar, więc mapa jest już narysowana
    if (wrap.clientWidth === width && wrap.clientHeight === height) return;
    // fokus regionu (B-131): kadr wraca niżej (frameRegion), a chwilowe k = 1 nie wychodzi z fokusu
    const hold = focusCode ? (focusFly = {}) : null;
    svg.call(zoom.transform, zoomIdentity);
    render();
    // Wybrany region zostaje w kadrze (także gdy strona otworzyła się z linku #dish/…),
    // a otwarta okolica albo miejsce warstwy Places: kadr na miejsca okolicy.
    const area = openAreaId();
    const sel = state.selectedRegion && regions.find((r) => r.properties.reg_istat_code === state.selectedRegion);
    if (area) zoomToSpots(areaById(area)!.spots.map((s) => s.coords));
    else if (sel) frameRegion(sel);
    // bez kadru fokusu (zoomToFocus ustawia własny znacznik) znacznik nie może zostać
    if (hold && focusFly === hold) focusFly = null;
  }, 120);
}).observe(wrap);

render();
svg.call(zoom.transform, zoomIdentity); // stan początkowy kamery (atrybut transform, warstwy zależne od przybliżenia)
renderFilters();
mapPlots?.prewarm();
const initialHash = location.hash;
// przeładowanie z otwartą dużą kartą miejsca na telefonie (capitals/regions/flat, B-080): adres przy starcie czyści stan
// wpisu (setHash), a znacznik fmCard mówi planszy, że to wpis karty, więc karta otwiera się znowu zamiast pustego wpisu
const bootCard = history.state?.fmCard as string | undefined;
// tak samo duża karta miejsca w fokusie regionu (B-137): wpis karty zostaje wpisem karty
const bootFocusCard = history.state?.fmFocusCard as string | undefined;
// …i dania rozłożonego na niej (B-255)
const bootDish = history.state?.fmDish as 1 | undefined;
// i wpis planszy stolicy (fmBoard): adres z miejscem z paska kart dalej otwiera planszę
const bootBoard = !!history.state?.fmBoard;
// przeładowana plansza regionu otwiera się jako region, a jego wpis jest już pod spodem: bez tego „wstecz” stałoby w miejscu
if (history.state?.fmRegion) history.back();
// przeładowanie z otwartą książką stolicy (src/map/city-book.ts): wracamy do wpisu pod nią
if (history.state?.fmBook) history.go(-history.state.fmBook.depth);
setPanel({ kind: 'intro' });
route(initialHash, true);
loadRelief();
if (bootCard && location.hash.startsWith('#explainer/capitals/')) history.replaceState({ ...(history.state ?? {}), fmCard: bootCard, fmDish: bootDish }, '');
provincesReady.then(() => { drawProvinces(); rescale(); });

