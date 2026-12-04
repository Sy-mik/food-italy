import './tokens.css';
import './style.css';
import { geoConicConformal, geoPath, geoArea, geoContains } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import 'd3-transition';
import { feature, mesh, neighbors } from 'topojson-client';
import polylabel from 'polylabel';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { CATEGORIES, type Category } from './categories';
import { dishes, regionsMeta, ICONS, iconFor, catVars, type DishEntry } from './data';
import { regionName } from './strings';
import { refreshMarks, renderPanel, shortcutsHtml, wireLinks, type PanelState } from './panel';
import { createSheet, isPhone } from './bottom-sheet';
import { initSearch } from './search';
import { renderList, type GroupBy } from './listview';
import { markOf, onProgressChange } from './progress';
import { diagrams } from './explainers/menu';
import { openExplainer } from './explainers';
import { initPassportToast } from './passport/toast';
import { initCoinsUi } from './coins-ui';
import { onCoinsChange } from './coins';
import { refreshThreadBoxes } from './threads';
import { isExplainerId, type ExplainerId } from './explainers/ids';

/** Powyżej tej skali pokazujemy prowincje i dania w ich miejscach. */
const PROVINCE_K = 2.2;
const MAX_K = 40;
const ICON_PX = 34;
/** Odstęp między ikonami na ekranie (px). */
const ICON_GAP = 3;
/** Od tego zoomu pod ikonami pojawiają się nazwy dań (gdy jest miejsce). */
const LABEL_K = 4.5;

type RegionProps = { reg_istat_code: string; reg_name: string };
type ProvProps = RegionProps & { prov_istat_code: string; prov_acr: string; prov_name: string };
type Geo<P> = Feature<Polygon | MultiPolygon, P>;

const svg = select<SVGSVGElement, unknown>('#map');
const wrap = document.getElementById('map-wrap')!;
const tooltip = document.getElementById('tooltip')!;
const levelBadge = document.getElementById('level-badge')!;
const panelEl = document.getElementById('panel')!;
const sheet = createSheet(document.getElementById('sheet')!, document.getElementById('sheet-handle')!, panelEl, document.querySelector('.topbar')!);

const state = {
  k: 1,
  transform: zoomIdentity as ZoomTransform,
  activeCats: new Set<Category>(Object.keys(CATEGORIES) as Category[]),
  panel: { kind: 'intro' } as PanelState,
  selectedRegion: null as string | null,
  selectedProvince: null as string | null,
};

// ---------- dane geograficzne ----------
const loadTopo = (name: string) => fetch(`${import.meta.env.BASE_URL}data/${name}.topo.json`).then((r) => r.json());
const regionsTopo = await loadTopo('regions');
const regions = (feature(regionsTopo, regionsTopo.objects.regions) as unknown as FeatureCollection<Polygon | MultiPolygon, RegionProps>).features;
/** Cztery odcienie lądu (--land-1…4), dobrane tak, żeby sąsiednie regiony się różniły. */
const landTint: number[] = [];
neighbors(regionsTopo.objects.regions.geometries).forEach((ns: number[], i: number) => {
  const used = new Set(ns.filter((j) => j < i).map((j) => landTint[j]));
  landTint[i] = [1, 2, 3, 4].find((c) => !used.has(c)) ?? 1;
});
let provinces: Geo<ProvProps>[] = [];
let provincesMesh: any = null;
const provincesReady = loadTopo('provinces').then((t) => {
  provinces = (feature(t, t.objects.provinces) as unknown as FeatureCollection<Polygon | MultiPolygon, ProvProps>).features;
  provincesMesh = mesh(t, t.objects.provinces, (a: any, b: any) => a !== b && a.properties.reg_istat_code === b.properties.reg_istat_code);
});

/** Największy wielokąt danego obszaru — by centroid nie „uciekał” w stronę wysp. */
function mainland<P>(f: Geo<P>): Feature<Polygon, P> {
  if (f.geometry.type === 'Polygon') return f as Feature<Polygon, P>;
  let best = f.geometry.coordinates[0];
  let bestA = -1;
  for (const c of f.geometry.coordinates) {
    const a = geoArea({ type: 'Polygon', coordinates: c });
    if (a > bestA) { bestA = a; best = c; }
  }
  return { ...f, geometry: { type: 'Polygon', coordinates: best } };
}

/** Punkt najgłębiej wewnątrz obszaru (w pikselach) — centroid regionów w kształcie łuku (np. Liguria) wypada w morzu. */
const interiorCache = new Map<string, [number, number]>();
function interior<P>(key: string, f: Geo<P>): [number, number] {
  if (!interiorCache.has(key)) {
    const rings = mainland(f).geometry.coordinates.map((ring) => ring.map((c) => projection(c as [number, number])!));
    const p = polylabel(rings, 0.5);
    interiorCache.set(key, [p[0], p[1]]);
  }
  return interiorCache.get(key)!;
}

// ---------- warstwy SVG ----------
const defs = svg.append('defs');
for (const [name, inner] of ICONS) defs.append('symbol').attr('id', `ic-${name}`).attr('viewBox', '0 0 64 64').html(inner);
// fale na morzu: deseń w jednostkach mapy, przeskalowany w rescale(), żeby miał stały rozmiar na ekranie
const waves = defs.append('pattern').attr('id', 'waves').attr('patternUnits', 'userSpaceOnUse').attr('width', 26).attr('height', 12);
waves.append('path').attr('d', 'M0 8q6.5-6 13 0t13 0').attr('fill', 'none').attr('stroke', 'var(--sea-wave)').attr('stroke-width', 1.2);

const viewport = svg.append('g').attr('class', 'viewport');
const gSea = viewport.append('rect').attr('class', 'sea').attr('fill', 'url(#waves)');
const gLandShadow = viewport.append('path').attr('class', 'land-shadow');
const gRegions = viewport.append('g').attr('class', 'regions');
const gProvinces = viewport.append('g').attr('class', 'provinces');
const gProvBorders = viewport.append('path').attr('class', 'prov-borders');
const gRegBorders = viewport.append('path').attr('class', 'reg-borders');
const gLabels = viewport.append('g').attr('class', 'labels');
const gMarkers = viewport.append('g').attr('class', 'markers');

const projection = geoConicConformal().parallels([38, 44]).rotate([-12.5, 0]);
const path = geoPath(projection);
let width = 0;
let height = 0;

const zoom = d3zoom<SVGSVGElement, unknown>()
  .scaleExtent([1, MAX_K])
  .on('zoom', (e) => {
    state.transform = e.transform;
    viewport.attr('transform', e.transform.toString());
    const prevDetail = state.k >= PROVINCE_K;
    state.k = e.transform.k;
    if (prevDetail !== state.k >= PROVINCE_K) updateLevel();
    rescale();
  });
svg.call(zoom).on('dblclick.zoom', null);

// ---------- układ znaczników ----------
// Zasada: ikona stoi tam, skąd danie pochodzi, i nigdy się nie przesuwa. Zoom zmienia tylko to, ILE ikon widać.
// Widok kraju: jedna pieczątka na region z liczbą dań. Po przybliżeniu: dania w swoich miejscach; gdy ikony by na
// siebie nachodziły, ważniejsza zostaje, a pozostałe chowają się pod nią jako licznik „+N” (kliknięcie przybliża).
interface Marker {
  key: string; dish: DishEntry; x: number; y: number; ox: number; oy: number; s: number;
  /** Liczba na plakietce: w widoku kraju liczba dań regionu, po przybliżeniu ukryte dania obok („+N”). */
  badge: string;
  /** Gdzie stoi podpis dania: pod ikoną, z prawej, z lewej albo brak. */
  label: '' | 'b' | 'r' | 'l';
  region?: string;
  /** Pieczątka regionu: liczba widocznych dań regionu. */
  count?: number;
}
/** Na widoku krajowym ikony są mniejsze, żeby nie zachodziły na siebie. */
let COUNTRY_SCALE = 1;
let countryMarkers: Marker[] = [];
let detailMarkers: Marker[] = [];

/** Rozkłada n ikon ciasno wokół punktu (w pikselach ekranu, niezależnie od zoomu). */
function spread(n: number, i: number, gap = ICON_PX + ICON_GAP): [number, number] {
  if (n === 1) return [0, 0];
  if (n <= 6) {
    const r = gap / (2 * Math.sin(Math.PI / n));
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [r * Math.cos(a), r * Math.sin(a)];
  }
  // pierścień 6 ikon + środek, dalej spirala Fermata
  if (n === 7) return i === 0 ? [0, 0] : spread(6, i - 1, gap);
  const a = i * 2.399963;
  const r = gap * 0.6 * Math.sqrt(i + 0.5);
  return [r * Math.cos(a), r * Math.sin(a)];
}

function regionAnchor(code: string): [number, number] {
  const meta = regionsMeta.get(code);
  if (meta?.anchor) return projection(meta.anchor)!;
  return interior('r' + code, regions.find((r) => r.properties.reg_istat_code === code)!);
}

function dishPoint(d: DishEntry): [number, number] {
  if (d.coords) return projection(d.coords)!;
  if (d.provinces?.length && provinces.length) {
    const pts = d.provinces
      .map((acr) => provinces.find((p) => p.properties.prov_acr === acr))
      .filter(Boolean)
      .map((p) => interior('p' + p!.properties.prov_acr, p!));
    if (pts.length) return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  }
  return regionAnchor(d.region);
}

/** Kolejność dań na mapie: otwarte, wyróżnione, z dokładnym miejscem, z prowincją. */
function score(d: DishEntry) {
  const openId = state.panel.kind === 'dish' ? state.panel.id : null;
  return (d.id === openId ? 100 : 0) + (d.featured ? 4 : 0) + (d.coords ? 2 : 0) + (d.provinces?.length ? 1 : 0);
}

/** Miejsce na mapie: dania o tym samym punkcie (np. ta sama prowincja) tworzą jedno miejsce. */
interface Site { x: number; y: number; dishes: DishEntry[]; best: number }
let sites: Site[] = [];

function layout() {
  const visible = dishes.filter((d) => state.activeCats.has(d.category));
  // widok krajowy: jedna pieczątka na region (otwarte albo najważniejsze danie) z liczbą dań
  countryMarkers = [];
  const stacks = new Map<string, { x: number; y: number; r: number }>();
  // liczba dań na pieczątce tylko przy włączonym filtrze (bez filtra każdy region ma 10 dań kanonu)
  const filtered = state.activeCats.size < Object.keys(CATEGORIES).length;
  for (const code of regionsMeta.keys()) {
    const list = visible.filter((d) => d.region === code).sort((a, b) => score(b) - score(a));
    const [x, y] = regionAnchor(code);
    if (list.length)
      countryMarkers.push({ key: 'c-' + code, dish: list[0], x, y, ox: 0, oy: 0, s: COUNTRY_SCALE, badge: filtered ? String(list.length) : '', label: '', region: code, count: list.length });
    stacks.set(code, { x, y, r: list.length ? (ICON_PX / 2) * COUNTRY_SCALE : 0 });
  }
  relaxCountry();
  placeLabels(stacks);
  // widok szczegółowy: stałe miejsca dań; co widać przy danym zoomie liczy placeDetail()
  const bySite = new Map<string, Site>();
  for (const d of visible) {
    const [x, y] = dishPoint(d);
    const key = `${Math.round(x * 4)},${Math.round(y * 4)}`;
    const s = bySite.get(key) ?? { x, y, dishes: [], best: 0 };
    s.dishes.push(d);
    bySite.set(key, s);
  }
  sites = [...bySite.values()];
  for (const s of sites) {
    s.dishes.sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
    s.best = score(s.dishes[0]) * 100 + s.dishes.length;
  }
  // ważniejsze miejsca pierwsze; remisy rozstrzyga stała kolejność, żeby układ nie migał
  sites.sort((a, b) => b.best - a.best || a.y - b.y || a.x - b.x);
  placeDetail(Math.max(state.k, PROVINCE_K));
}

/** Rozsuwa pieczątki widoku kraju tylko tam, gdzie regiony są bardzo małe (Liguria, Valle d'Aosta, Molise).
 *  Pozycje w pikselach przy k = 1, więc nie zależą od zoomu. */
function relaxCountry() {
  const D = (ICON_PX + ICON_GAP) * COUNTRY_SCALE;
  const pts = countryMarkers.map((m) => ({ m, x0: m.x, y0: m.y, x: m.x, y: m.y }));
  for (let it = 0; it < 60; it++) {
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= D) continue;
        if (d < 0.01) { dx = 1; dy = 0; }
        const push = (D - d) / 2 / (d || 1);
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
      }
    for (const p of pts) { p.x += (p.x0 - p.x) * 0.04; p.y += (p.y0 - p.y) * 0.04; }
  }
  for (const p of pts) { p.m.ox = (p.x - p.m.x) / p.m.s; p.m.oy = (p.y - p.m.y) / p.m.s; }
}

/** Etykieta regionu pod pieczątką, a gdy tam zasłania sąsiada, nad nią albo z boku. Jeśli nigdzie się nie mieści,
 *  znika (nazwa jest w dymku i w panelu). Liczone dla widoku kraju (k = 1). */
function placeLabels(stacks: Map<string, { x: number; y: number; r: number }>) {
  const R = (ICON_PX / 2) * COUNTRY_SCALE;
  const pts = countryMarkers.map((m) => ({ code: m.dish.region, x: m.x + m.ox * m.s, y: m.y + m.oy * m.s }));
  const placed: { cx: number; cy: number; hw: number }[] = [];
  gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text').each(function (d) {
    const code = d.properties.reg_istat_code;
    const anchor = stacks.get(code) ?? { x: 0, y: 0, r: 0 };
    const own = pts.filter((p) => p.code === code);
    const xs = own.map((p) => p.x), ys = own.map((p) => p.y);
    const [x0, x1, y0, y1] = own.length ? [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] : [anchor.x, anchor.x, anchor.y, anchor.y];
    const hw = (this.getComputedTextLength?.() || this.textContent!.length * 5.6) / 2 + 2;
    const free = (cx: number, cy: number) =>
      pts.every((p) => Math.abs(p.x - cx) >= hw + R || Math.abs(p.y - cy) >= 6 + R) &&
      placed.every((l) => Math.abs(l.cx - cx) >= hw + l.hw + 4 || Math.abs(l.cy - cy) >= 13);
    const midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
    const own_ = own.length ? R : 0;
    const spots: [number, number][] = [
      [midX, y1 + own_ + 8],
      [midX, y0 - own_ - 8],
      [x1 + own_ + hw + 3, midY],
      [x0 - own_ - hw - 3, midY],
    ];
    const spot = spots.find(([cx, cy]) => free(cx, cy));
    if (spot) placed.push({ cx: spot[0], cy: spot[1], hw });
    select(this)
      .attr('data-dx', spot ? spot[0] - anchor.x : 0)
      .attr('data-dy', spot ? spot[1] - anchor.y + 4 : 0)
      .classed('label-hidden', !spot);
  });
}

/** Szerokość podpisu dania w pikselach (ta sama czcionka co .dish-label). */
const measureCtx = document.createElement('canvas').getContext('2d')!;
const labelWidth = new Map<string, number>();
function textWidth(t: string) {
  if (!labelWidth.has(t)) {
    measureCtx.font = `600 11px ${getComputedStyle(document.documentElement).getPropertyValue('--font-ui') || 'sans-serif'}`;
    labelWidth.set(t, measureCtx.measureText(t).width);
  }
  return labelWidth.get(t)!;
}

let placedAtK = 0;
/** Rozmieszcza dania dla zoomu k (w pikselach ekranu, niezależnie od przesunięcia mapy). Zachłannie, od
 *  najważniejszych miejsc: miejsce pokazuje tyle swoich dań, ile zmieści się wokół punktu bez nachodzenia na już
 *  postawione ikony; resztę dolicza do plakietki „+N”. Gdy nie zmieści się ani jedna ikona, dania trafiają do
 *  plakietki najbliższej ikony, która je zasłania. */
function placeDetail(k: number) {
  placedAtK = k;
  const R = ICON_PX / 2;
  const minD = ICON_PX + ICON_GAP;
  const circles: { x: number; y: number; m: Marker }[] = [];
  const hidden = new Map<Marker, number>();
  const blocker = (x: number, y: number) => {
    let best: Marker | null = null;
    let bd = minD;
    for (const c of circles) {
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bd) { bd = d; best = c.m; }
    }
    return best;
  };
  detailMarkers = [];
  for (const site of sites) {
    const sx = site.x * k, sy = site.y * k;
    const n = site.dishes.length;
    let shown = 0;
    for (let m = Math.min(n, 12); m >= 1; m--) {
      const offs = Array.from({ length: m }, (_, i) => spread(m, i));
      if (offs.every(([ox, oy]) => !blocker(sx + ox, sy + oy))) { shown = m; break; }
    }
    if (!shown) {
      const b = blocker(sx, sy)!;
      hidden.set(b, (hidden.get(b) ?? 0) + n);
      continue;
    }
    for (let i = 0; i < shown; i++) {
      const [ox, oy] = spread(shown, i);
      const mk: Marker = { key: 'd-' + site.dishes[i].id, dish: site.dishes[i], x: site.x, y: site.y, ox, oy, s: 1, badge: '', label: '' };
      detailMarkers.push(mk);
      circles.push({ x: sx + ox, y: sy + oy, m: mk });
    }
    // ukryte dania tego miejsca liczymy na jego ostatniej ikonie
    if (shown < n) { const last = circles[circles.length - 1].m; hidden.set(last, (hidden.get(last) ?? 0) + n - shown); }
  }
  for (const [m, h] of hidden) m.badge = '+' + h;
  // podpisy: tylko przy większym zoomie, pod ikoną, jeśli nie zasłaniają żadnej ikony ani innego podpisu
  if (k >= LABEL_K) {
    const rects: [number, number, number, number][] = [];
    const ordered = [...detailMarkers].sort((a, b) => score(b.dish) - score(a.dish));
    for (const m of ordered) {
      const w = textWidth(m.dish.name.it) + 6;
      const cx = m.x * k + m.ox, cy = m.y * k + m.oy;
      const spots: ['b' | 'r' | 'l', [number, number, number, number]][] = [
        ['b', [cx - w / 2, cy + R + 2, cx + w / 2, cy + R + 16]],
        ['r', [cx + R + 2, cy - 7, cx + R + 2 + w, cy + 7]],
        ['l', [cx - R - 2 - w, cy - 7, cx - R - 2, cy + 7]],
      ];
      for (const [pos, r] of spots) {
        const hitsIcon = circles.some((c) => c.m !== m &&
          Math.max(r[0] - c.x, 0, c.x - r[2]) ** 2 + Math.max(r[1] - c.y, 0, c.y - r[3]) ** 2 < (R + 1) ** 2);
        const hitsLabel = rects.some((q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3]);
        if (!hitsIcon && !hitsLabel) { rects.push(r); m.label = pos; break; }
      }
    }
  }
}

// ---------- rysowanie ----------
function render() {
  width = wrap.clientWidth;
  height = wrap.clientHeight;
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  const pad = Math.min(width, height) * 0.05;
  interiorCache.clear();
  // na małych ekranach ikony widoku krajowego są proporcjonalnie mniejsze
  COUNTRY_SCALE = Math.max(0.8, Math.min(1, Math.min(width, height) / 700));
  // na telefonie dół mapy zasłania karta panelu (zwinięta), więc Włochy mieszczą się nad nią
  // na telefonie na górze mapy stoją przełącznik Map/List i zoom, więc Włochy zaczynają się pod nimi
  const top = matchMedia('(max-width: 800px)').matches ? 58 : pad;
  projection.fitExtent([[pad, top], [width - pad, height - pad - sheet.inset('peek')]], { type: 'FeatureCollection', features: regions });
  zoom.extent([[0, 0], [width, height]]).translateExtent([[-width * 0.5, -height * 0.5], [width * 1.5, height * 1.5]]);

  gSea.attr('x', -width * 2).attr('y', -height * 2).attr('width', width * 5).attr('height', height * 5);
  gLandShadow.attr('d', path({ type: 'FeatureCollection', features: regions } as any));
  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('path')
    .attr('class', 'region')
    .attr('data-region', (d) => d.properties.reg_istat_code)
    .attr('fill', (_, i) => `var(--land-${landTint[i]})`)
    .attr('d', path)
    .on('mousemove', (e, d) => showTip(e, regionName(d.properties.reg_istat_code)))
    .on('mouseleave', hideTip)
    .on('click', (e, d) => { e.stopPropagation(); selectRegion(d.properties.reg_istat_code, true); });

  gRegBorders.attr('d', path(mesh(regionsTopo, regionsTopo.objects.regions, (a: any, b: any) => a !== b)));
  drawProvinces();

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
  drawMarkers();
  updateLevel();
  rescale();
}

function drawProvinces() {
  if (!provinces.length) return;
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path')
    .data(provinces, (d) => d.properties.prov_acr)
    .join('path')
    .attr('class', 'province')
    .attr('data-acr', (d) => d.properties.prov_acr)
    .attr('d', path)
    .on('mousemove', (e, d) => showTip(e, `${d.properties.prov_name} (${d.properties.prov_acr})`))
    .on('mouseleave', hideTip)
    .on('click', (e, d) => { e.stopPropagation(); selectProvince(d); });
  gProvBorders.attr('d', path(provincesMesh));
}

function drawMarkers() {
  const detail = state.k >= PROVINCE_K;
  const data = detail ? detailMarkers : countryMarkers;
  const sel = gMarkers.selectAll<SVGGElement, Marker>('g.marker').data(data, (m) => m.key);
  sel.exit().remove();
  const enter = sel.enter().append('g').attr('class', 'marker').attr('tabindex', 0).attr('role', 'button');
  const inner = enter.append('g').attr('class', 'marker-inner');
  // pieczątka: cień, krążek w kolorze kategorii, jasny środek, ikona (docs/STYL.md)
  const r = ICON_PX / 2;
  inner.append('ellipse').attr('class', 'stamp-shadow').attr('cx', 2).attr('cy', r * 0.95).attr('rx', r * 0.9).attr('ry', r * 0.35);
  inner.append('circle').attr('class', 'ring').attr('r', r);
  inner.append('circle').attr('class', 'stamp-inner').attr('r', r - 4.6);
  const iz = ICON_PX * 0.62;
  inner.append('use').attr('x', -iz / 2).attr('y', -iz / 2).attr('width', iz).attr('height', iz);
  enter.append('text').attr('class', 'dish-label');
  const badge = enter.append('g').attr('class', 'badge').attr('transform', `translate(${r * 0.78},${-r * 0.78})`);
  badge.append('rect').attr('y', -8).attr('height', 16).attr('rx', 8);
  badge.append('text').attr('y', 3.8);
  // znacznik postępu na pinezce: ✓ spróbowane, ☆ chcę spróbować
  const mk = enter.append('g').attr('class', 'mark-badge').attr('transform', `translate(${-r * 0.74},${r * 0.62})`);
  mk.append('circle').attr('r', 7);
  mk.append('text').attr('y', 3.6);
  enter.append('title');
  const all = enter.merge(sel);
  all.attr('aria-label', (m) => (m.region ? `${regionName(m.region)}: ${m.count} dishes` : m.dish.name.it))
    .classed('selected', (m) => !m.region && state.panel.kind === 'dish' && state.panel.id === m.dish.id)
    .classed('region-stamp', (m) => !!m.region);
  all.select('g.mark-badge').each(function (m) {
    const mark = m.region ? undefined : markOf(m.dish.id);
    select(this).attr('display', mark ? null : 'none').attr('class', `mark-badge${mark ? ` mark-${mark}` : ''}`)
      .select('text').text(mark === 'tried' ? '✓' : mark === 'want' ? '☆' : '');
  });
  all.select('title').text((m) => m.region
    ? `${regionName(m.region)} · ${m.count} dishes`
    : m.dish.name.it + ((m.dish.name.en ?? m.dish.name.pl) ? ` — ${m.dish.name.en ?? m.dish.name.pl}` : '') + (m.badge ? ` (${m.badge.slice(1)} more nearby, zoom in)` : ''));
  all.attr('style', (m) => catVars(m.dish.category));
  all.filter('.selected').raise();
  all.select('use').attr('href', (m) => `#ic-${iconFor(m.dish)}`);
  all.select('text.dish-label')
    .text((m) => (m.label ? m.dish.name.it : ''))
    .attr('x', (m) => (m.label === 'r' ? r + 5 : m.label === 'l' ? -r - 5 : 0))
    .attr('y', (m) => (m.label === 'b' ? r + 13 : 4))
    .attr('text-anchor', (m) => (m.label === 'r' ? 'start' : m.label === 'l' ? 'end' : 'middle'));
  all.select('g.badge').attr('display', (m) => (m.badge ? null : 'none')).each(function (m) {
    const w = Math.max(16, m.badge.length * 6.4 + 7);
    select(this).select('rect').attr('x', -w / 2).attr('width', w);
    select(this).select('text').text(m.badge);
  });
  all.on('click', (e, m) => { e.stopPropagation(); activate(m); })
    .on('keydown', (e: KeyboardEvent, m) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(m); } });
  all.select<SVGGElement>('g.badge').on('click', (e, m) => {
    e.stopPropagation();
    if (m.region) return selectRegion(m.region, true);
    // „+N”: przybliż do tego miejsca, żeby ukryte dania się rozsunęły
    const [x, y] = [m.x + m.ox / state.k, m.y + m.oy / state.k];
    svg.transition().duration(450).call(zoom.scaleTo, Math.min(MAX_K, state.k * 2), [x * state.k + state.transform.x, y * state.k + state.transform.y]);
  });
}

/** Pieczątka regionu otwiera region, ikona dania jego kartę. */
function activate(m: Marker) {
  if (m.region) selectRegion(m.region, true);
  else openDish(m.dish);
}

/** Ikony i etykiety zachowują stały rozmiar na ekranie niezależnie od zoomu. */
function rescale() {
  const k = state.k;
  // po zmianie zoomu sprawdź, ile dań się mieści (pozycje ikon się nie zmieniają, tylko ich liczba)
  if (k >= PROVINCE_K && Math.abs(Math.log(k / placedAtK)) > 0.03) {
    placeDetail(k);
    drawMarkers();
  }
  waves.attr('patternTransform', `scale(${1 / k})`);
  gLandShadow.attr('transform', `translate(${3 / k},${4 / k})`);
  gMarkers.selectAll<SVGGElement, Marker>('g.marker')
    .attr('transform', (m) => `translate(${m.x},${m.y}) scale(${m.s / k}) translate(${m.ox},${m.oy})`);
  gLabels.selectAll<SVGTextElement, unknown>('text').attr('transform', function () {
    const t = this as SVGTextElement;
    return `translate(${t.dataset.x},${t.dataset.y}) scale(${1 / k}) translate(${t.dataset.dx ?? 0},${t.dataset.dy})`;
  });
}

function updateLevel() {
  const detail = state.k >= PROVINCE_K;
  svg.classed('detail', detail);
  levelBadge.textContent = detail ? 'Provinces · zoom in for more dishes' : 'Regions · click one to explore';
  if (detail && !provinces.length) provincesReady.then(() => { drawProvinces(); layout(); drawMarkers(); rescale(); });
  drawMarkers();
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

function zoomToFeature(f: Feature, maxK = 9) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  // kadrujemy w części mapy, której nie zasłania karta panelu (telefon)
  const h = Math.max(120, height - sheet.inset());
  const k = Math.min(maxK, 0.85 / Math.max((x1 - x0) / width, (y1 - y0) / h));
  const t = zoomIdentity.translate(width / 2, h / 2).scale(Math.max(k, PROVINCE_K)).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  svg.transition().duration(750).call(zoom.transform, t);
}

function highlight() {
  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path').classed('selected', (d) => d.properties.reg_istat_code === state.selectedRegion);
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path').classed('selected', (d) => d.properties.prov_acr === state.selectedProvince);
  drawMarkers();
}

function setPanel(p: PanelState) {
  state.panel = p;
  layout();
  drawMarkers();
  rescale();
  renderPanel(panelEl, p, { activeCats: state.activeCats, provinces, onDish: openDish, onRegion: (c) => selectRegion(c, true), onReset: resetView, onExplainer: showExplainer, onRoute: (h) => route(h), onCompare: () => syncHash(),
    backToList: listPage() ? closeDishPage : undefined });
  highlight();
  syncHash();
  renderListView();
  syncPage();
}

function selectRegion(code: string, zoomIn: boolean) {
  state.selectedRegion = code;
  state.selectedProvince = null;
  sheet.raise('half');
  if (zoomIn) zoomToFeature(regions.find((r) => r.properties.reg_istat_code === code)!);
  setPanel({ kind: 'region', code });
}

function selectProvince(p: Geo<ProvProps>) {
  state.selectedRegion = p.properties.reg_istat_code;
  state.selectedProvince = p.properties.prov_acr;
  sheet.raise('half');
  setPanel({ kind: 'province', code: p.properties.reg_istat_code, acr: p.properties.prov_acr, name: p.properties.prov_name, contains: (c) => geoContains(p, c) });
}

function openDish(d: DishEntry, vs?: string) {
  state.selectedRegion = d.region;
  sheet.raise('half');
  if (state.k < PROVINCE_K) zoomToFeature(regions.find((r) => r.properties.reg_istat_code === d.region)!);
  setPanel({ kind: 'dish', id: d.id, vs: vs && vs !== d.id && dishes.some((x) => x.id === vs) ? vs : null });
}

function resetView() {
  state.selectedRegion = null;
  state.selectedProvince = null;
  sheet.set('peek');
  svg.transition().duration(750).call(zoom.transform, zoomIdentity);
  setPanel({ kind: 'intro' });
}

// kliknięcie w morze czyści zaznaczenie, ale nie oddala mapy
svg.on('click', () => {
  if (state.panel.kind === 'intro') return;
  state.selectedRegion = null;
  state.selectedProvince = null;
  sheet.set('peek');
  setPanel({ kind: 'intro' });
});
document.getElementById('zoom-in')!.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.8);
document.getElementById('zoom-out')!.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.8);
document.getElementById('zoom-reset')!.onclick = resetView;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (topbar.classList.contains('filters-open')) setFiltersOpen(false);
  else resetView();
});

// ---------- adresy do udostępniania ----------
// #dish/<id> otwiera kartę dania, #explainer/<id>[/<dishId>] objaśnienie na pełnym ekranie.
// Adres zmieniamy przez replaceState, więc nie powstają wpisy w historii przeglądarki.
let explainerOpen = false;
const setHash = (h: string) => { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
/** Adres odpowiada temu, co widać: otwarta karta dania albo nic. */
function syncHash() {
  if (explainerOpen) return;
  const p = state.panel;
  setHash(p.kind === 'dish' ? `#dish/${encodeURIComponent(p.id)}${p.vs ? `/vs/${encodeURIComponent(p.vs)}` : ''}` : '');
}

function showExplainer(id: ExplainerId, trigger?: HTMLElement | null, dishId?: string, free = false) {
  if (explainerOpen) return;
  explainerOpen = true;
  setHash(`#explainer/${id}${dishId ? `/${encodeURIComponent(dishId)}` : ''}`);
  void openExplainer(id, trigger, { dishId, free, onClose: () => { explainerOpen = false; syncHash(); },
    onDish: (dishId) => { const d = dishes.find((x) => x.id === dishId); if (d) openDish(d); } });
}

/** `boot`: adres, z którym otwarto stronę. Post za pieniążki otwiera się wtedy bez kłódki (link zawsze działa). */
function route(hash = location.hash, boot = false) {
  const [kind, id, extra, vs] = hash.replace(/^#/, '').split('/').map(decodeURIComponent);
  if (kind === 'dish') {
    const d = dishes.find((x) => x.id === id);
    // #dish/<id>/vs/<drugie danie>: porównanie profili smaku
    if (d) openDish(d, extra === 'vs' ? vs : undefined);
  } else if (kind === 'explainer' && isExplainerId(id)) {
    const d = dishes.find((x) => x.id === extra);
    if (d) openDish(d); // karta dania czeka pod objaśnieniem
    // paszport przyjmuje też kod regionu (#explainer/passport/12), granice smaku id zakładki (#explainer/borders/fat),
    // strange-pizzas: id pizzy (#explainer/strange-pizzas/diavola)
    showExplainer(id, document.activeElement as HTMLElement | null, d?.id ?? ((id === 'passport' || id === 'borders' || id === 'strange-pizzas') && extra ? extra : undefined), boot);
  }
}
window.addEventListener('hashchange', () => route());
initPassportToast((href) => route(href));
initCoinsUi();
// nitki w otwartej karcie: nowy pieniążek przesuwa postęp bez przerysowania całej karty (scena 8-bit gra dalej)
onCoinsChange(() => refreshThreadBoxes((id) => { const d = dishes.find((x) => x.id === id); if (d) openDish(d); }));

// ---------- postęp: przerysowanie pinezek i panelu po zmianie (także z innej karty przeglądarki) ----------
onProgressChange(() => {
  drawMarkers();
  if (state.panel.kind === 'dish') { refreshMarks(panelEl); renderListView(); }
  else { const top = panelEl.scrollTop; setPanel(state.panel); panelEl.scrollTop = top; }
});

// ---------- widok: lista (domyślnie) albo mapa; wybór i grupowanie zapamiętane, gdy użytkownik sam je zmieni ----------
type View = 'map' | 'list';
// v2: v1 zapisywało widok przy każdym wejściu, więc stare „map” przykryłoby nowy domyślny widok listy
const VIEW_KEY = 'flavours-of-italy:view:v2';
const listEl = document.getElementById('list-view')!;
const viewPrefs = (() => {
  try { const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}'); return { view: v.view === 'map' ? 'map' : 'list', groupBy: ['region', 'category', 'mine'].includes(v.groupBy) ? v.groupBy : 'region' } as { view: View; groupBy: GroupBy }; }
  catch { return { view: 'list' as View, groupBy: 'region' as GroupBy }; }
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
}
function setView(v: View, save = true) {
  viewPrefs.view = v;
  if (save) saveViewPrefs();
  wrap.classList.toggle('listing', v === 'list');
  listEl.hidden = v !== 'list';
  document.querySelectorAll<HTMLButtonElement>('#view-toggle [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  renderListView();
  // panel ma inny przycisk „wstecz” na stronie dania w widoku listy
  if (state.panel.kind === 'dish') setPanel(state.panel); else syncPage();
}
// przełącznik jest i nad mapą, i w nagłówku listy (przerysowywanym), więc nasłuch na całym dokumencie
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-view]');
  if (b) setView(b.dataset.view as View);
});

/** Telefon w widoku listy: otwarte danie to osobna strona na cały ekran zamiast karty od dołu. */
function listPage() { return viewPrefs.view === 'list' && isPhone(); }
function syncPage() {
  const page = listPage() && state.panel.kind === 'dish';
  document.body.classList.toggle('view-list', viewPrefs.view === 'list');
  document.body.classList.toggle('dish-page', page);
  sheet.lock(page);
}
function closeDishPage() {
  state.selectedRegion = null;
  state.selectedProvince = null;
  setPanel({ kind: 'intro' });
}
matchMedia('(max-width: 800px)').addEventListener('change', () => { if (state.panel.kind === 'dish') setPanel(state.panel); else syncPage(); });
setView(viewPrefs.view, false);

// ---------- wyszukiwarka w nagłówku ----------
initSearch(document.getElementById('search')!, { onDish: openDish, onRegion: (code) => selectRegion(code, true) });

// ---------- skróty w nagłówku (na telefonie są w panelu startowym) ----------
const quicklinks = document.getElementById('quicklinks')!;
quicklinks.innerHTML = shortcutsHtml(true);
wireLinks(quicklinks, (h) => route(h));

// ---------- filtry: na telefonie rozwijane spod przycisku „Filters” ----------
const topbar = document.querySelector<HTMLElement>('.topbar')!;
const filtersToggle = document.getElementById('filters-toggle')!;
const setFiltersOpen = (open: boolean) => {
  topbar.classList.toggle('filters-open', open);
  filtersToggle.setAttribute('aria-expanded', String(open));
};
// pod kategoriami: lista interaktywnych diagramów (explainers/menu.ts)
const diagramsNav = document.getElementById('diagrams')!;
const escHtml = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
diagramsNav.innerHTML = `<p class="drawer-title">Interactive diagrams</p>${diagrams()
  .map((m) => `<a class="diagram-row" href="${escHtml(m.href)}"><span class="how-play" aria-hidden="true">${m.glyph}</span><span><strong>${escHtml(m.title)}</strong><small>${escHtml(m.sub)}</small></span></a>`)
  .join('')}`;
diagramsNav.querySelectorAll<HTMLAnchorElement>('a').forEach((a) => (a.onclick = (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  setFiltersOpen(false);
  route(a.getAttribute('href')!);
}));
filtersToggle.onclick = (e) => { e.stopPropagation(); setFiltersOpen(!topbar.classList.contains('filters-open')); };
document.addEventListener('click', (e) => {
  if (topbar.classList.contains('filters-open') && !(e.target as Element).closest('.filters-panel, .filters-toggle')) setFiltersOpen(false);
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
function applyCats(cats: Set<Category>) {
  state.activeCats = cats;
  renderFilters();
  layout();
  drawMarkers();
  rescale();
  setPanel(state.panel);
}

let resizeTimer = 0;
new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    svg.call(zoom.transform, zoomIdentity);
    render();
    // Wybrany region zostaje w kadrze (także gdy strona otworzyła się z linku #dish/…).
    const sel = state.selectedRegion && regions.find((r) => r.properties.reg_istat_code === state.selectedRegion);
    if (sel) zoomToFeature(sel);
  }, 120);
}).observe(wrap);

render();
renderFilters();
const initialHash = location.hash;
setPanel({ kind: 'intro' });
route(initialHash, true);
provincesReady.then(() => { drawProvinces(); layout(); drawMarkers(); rescale(); });

