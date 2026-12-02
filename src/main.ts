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
import { renderPanel, type PanelState } from './panel';
import { openExplainer } from './explainers';
import { isExplainerId, type ExplainerId } from './explainers/ids';

/** Powyżej tej skali pokazujemy prowincje i wszystkie dania w ich dokładnych miejscach. */
const PROVINCE_K = 2.2;
const MAX_K = 40;
const ICON_PX = 34;
/** Na widoku kraju każdy region pokazuje tyle dań (duże ikony). */
const COUNTRY_MAX = 3;
/** Po przybliżeniu: ile dań na prowincję przy danym zoomie. Im bliżej, tym więcej; reszta zawsze jest w panelu. */
const capFor = (k: number) => (k < 3.5 ? 2 : k < 6 ? 4 : k < 10 ? 6 : Infinity);

type RegionProps = { reg_istat_code: string; reg_name: string };
type ProvProps = RegionProps & { prov_istat_code: string; prov_acr: string; prov_name: string };
type Geo<P> = Feature<Polygon | MultiPolygon, P>;

const svg = select<SVGSVGElement, unknown>('#map');
const wrap = document.getElementById('map-wrap')!;
const tooltip = document.getElementById('tooltip')!;
const levelBadge = document.getElementById('level-badge')!;
const panelEl = document.getElementById('panel')!;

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
interface Marker { key: string; dish: DishEntry; x: number; y: number; ox: number; oy: number; s: number }
/** Na widoku krajowym ikony są mniejsze, żeby nie zachodziły na siebie. */
let COUNTRY_SCALE = 1;
let countryMarkers: Marker[] = [];
let detailMarkers: Marker[] = [];

/** Rozkłada n ikon wokół punktu (w pikselach ekranu, niezależnie od zoomu). */
function spread(n: number, i: number, gap = ICON_PX * 0.95): [number, number] {
  if (n === 1) return [0, 0];
  if (n <= 6) {
    const r = gap / (2 * Math.sin(Math.PI / n));
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [r * Math.cos(a), r * Math.sin(a)];
  }
  // spirala Fermata dla większych grup
  const a = i * 2.399963;
  const r = gap * 0.62 * Math.sqrt(i + 0.5);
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
  return (d.id === openId ? 8 : 0) + (d.featured ? 4 : 0) + (d.coords ? 2 : 0) + (d.provinces?.length ? 1 : 0);
}

function layout() {
  const visible = dishes.filter((d) => state.activeCats.has(d.category));
  // widok krajowy: zawsze COUNTRY_MAX dań wokół środka regionu
  countryMarkers = [];
  const stacks = new Map<string, { x: number; y: number; r: number }>();
  for (const code of regionsMeta.keys()) {
    const list = visible.filter((d) => d.region === code).sort((a, b) => score(b) - score(a)).slice(0, COUNTRY_MAX);
    const [x, y] = regionAnchor(code);
    list.forEach((dish, i) => {
      const [ox, oy] = spread(list.length, i, ICON_PX * 0.98);
      countryMarkers.push({ key: 'c-' + dish.id, dish, x, y, ox, oy, s: COUNTRY_SCALE });
    });
    const r = list.length <= 1 ? 0 : (ICON_PX * 0.98) / (2 * Math.sin(Math.PI / list.length));
    stacks.set(code, { x, y, r: list.length ? (r + ICON_PX / 2) * COUNTRY_SCALE : 0 });
  }
  relaxCountry();
  placeLabels(stacks);
  // widok szczegółowy: pozycje bazowe; liczba dań i grupowanie zależą od zoomu
  allDetail = visible;
  refreshDetail();
}

/** Rozsuwa ikony widoku kraju, żeby ikony sąsiednich regionów na siebie nie nachodziły (kilka iteracji odpychania
 *  z lekkim powrotem do miejsca startowego). Pozycje w pikselach przy k = 1. */
function relaxCountry() {
  const D = ICON_PX * COUNTRY_SCALE * 1.02;
  const pts = countryMarkers.map((m) => ({ m, x0: m.x + m.ox * m.s, y0: m.y + m.oy * m.s, x: m.x + m.ox * m.s, y: m.y + m.oy * m.s }));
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

/** Etykieta regionu pod ikonami, a gdy tam zasłania ikony sąsiada, nad nimi. Jeśli i tam się nie mieści, znika
 *  (nazwa jest w dymku i w panelu). Liczone dla widoku kraju (k = 1). */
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
    // środek etykiety (cx, cy) w pikselach; kolizja z ikoną dowolnego regionu poza „własnym” miejscem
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
    // tekst ma linię bazową ~4 px pod środkiem
    select(this)
      .attr('data-dx', spot ? spot[0] - anchor.x : 0)
      .attr('data-dy', spot ? spot[1] - anchor.y + 4 : 0)
      .classed('label-hidden', !spot);
  });
}

let allDetail: DishEntry[] = [];
let detailCap = 0;
/** Wybiera dania na mapę dla bieżącego zoomu i grupuje je. */
function refreshDetail() {
  detailCap = capFor(Math.max(state.k, PROVINCE_K));
  detailPoints = mapHighlights(allDetail, detailCap).map((dish) => ({ dish, p: dishPoint(dish) }));
  clusterDetail();
}

let detailPoints: { dish: DishEntry; p: [number, number] }[] = [];

/** Prowincja dania: pierwsza z listy albo ta, w której leżą współrzędne. Brak = danie całego regionu. */
const provCache = new Map<string, string | null>();
function provinceOf(d: DishEntry): string | null {
  if (d.provinces?.length) return d.provinces[0];
  if (!d.coords || !provinces.length) return null;
  if (!provCache.has(d.id)) provCache.set(d.id, provinces.find((p) => geoContains(p, d.coords!))?.properties.prov_acr ?? null);
  return provCache.get(d.id)!;
}

/** Po przybliżeniu mapa pokazuje najwyżej `cap` dań na prowincję (wg score), a dania całego regionu dopiero przy
 *  dużym zoomie albo gdy są wyróżnione. Otwarte danie jest zawsze widoczne. Pełne listy są w panelu. */
function mapHighlights(visible: DishEntry[], cap: number): DishEntry[] {
  const openId = state.panel.kind === 'dish' ? state.panel.id : null;
  const groups = new Map<string, DishEntry[]>();
  for (const d of visible) {
    const prov = provinceOf(d);
    if (!prov && cap < 6 && !d.featured && d.id !== openId) continue;
    const key = prov ?? 'r' + d.region;
    groups.set(key, [...(groups.get(key) ?? []), d]);
  }
  return [...groups.values()].flatMap((g) => g.sort((a, b) => score(b) - score(a)).slice(0, cap));
}
let clusteredAtK = 0;

/** Zachłanne grupowanie punktów bliższych niż średnica ikony na ekranie — ikony nigdy się nie nakładają. */
function clusterDetail() {
  const k = Math.max(state.k, PROVINCE_K);
  clusteredAtK = k;
  const radius = (ICON_PX * 1.6) / k;
  const groups: { x: number; y: number; items: DishEntry[]; pts: [number, number][] }[] = [];
  for (const { dish, p } of detailPoints) {
    const g = groups.find((g) => Math.hypot(g.x - p[0], g.y - p[1]) < radius * Math.sqrt(g.items.length));
    if (g) {
      g.items.push(dish);
      g.pts.push(p);
      g.x = g.pts.reduce((s, q) => s + q[0], 0) / g.pts.length;
      g.y = g.pts.reduce((s, q) => s + q[1], 0) / g.pts.length;
    } else groups.push({ x: p[0], y: p[1], items: [dish], pts: [p] });
  }
  detailMarkers = [];
  for (const g of groups)
    g.items.forEach((dish, i) => {
      const [ox, oy] = spread(g.items.length, i);
      detailMarkers.push({ key: 'd-' + dish.id, dish, x: g.x, y: g.y, ox, oy, s: 1 });
    });
}

// ---------- rysowanie ----------
function render() {
  width = wrap.clientWidth;
  height = wrap.clientHeight;
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  const pad = Math.min(width, height) * 0.05;
  interiorCache.clear();
  // na małych ekranach ikony widoku krajowego są proporcjonalnie mniejsze
  COUNTRY_SCALE = Math.max(0.6, Math.min(1, Math.min(width, height) / 700));
  projection.fitExtent([[pad, pad], [width - pad, height - pad]], { type: 'FeatureCollection', features: regions });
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
  enter.append('title');
  const all = enter.merge(sel);
  all.attr('aria-label', (m) => m.dish.name.it)
    .classed('selected', (m) => state.panel.kind === 'dish' && state.panel.id === m.dish.id);
  all.select('title').text((m) => m.dish.name.it + ((m.dish.name.en ?? m.dish.name.pl) ? ` — ${m.dish.name.en ?? m.dish.name.pl}` : ''));
  all.attr('style', (m) => catVars(m.dish.category));
  all.select('use').attr('href', (m) => `#ic-${iconFor(m.dish)}`);
  all.on('click', (e, m) => { e.stopPropagation(); openDish(m.dish); })
    .on('keydown', (e: KeyboardEvent, m) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDish(m.dish); } });
}

/** Ikony i etykiety zachowują stały rozmiar na ekranie niezależnie od zoomu. */
function rescale() {
  const k = state.k;
  // po wyraźnej zmianie zoomu przelicz grupy ikon w widoku szczegółowym
  if (k >= PROVINCE_K && capFor(k) !== detailCap) {
    refreshDetail();
    drawMarkers();
  } else if (k >= PROVINCE_K && Math.abs(Math.log(k / clusteredAtK)) > 0.15) {
    clusterDetail();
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
  const k = Math.min(maxK, 0.85 / Math.max((x1 - x0) / width, (y1 - y0) / height));
  const t = zoomIdentity.translate(width / 2, height / 2).scale(Math.max(k, PROVINCE_K)).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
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
  renderPanel(panelEl, p, { activeCats: state.activeCats, provinces, onDish: openDish, onRegion: (c) => selectRegion(c, true), onReset: resetView, onExplainer: showExplainer });
  highlight();
  syncHash();
}

function selectRegion(code: string, zoomIn: boolean) {
  state.selectedRegion = code;
  state.selectedProvince = null;
  if (zoomIn) zoomToFeature(regions.find((r) => r.properties.reg_istat_code === code)!);
  setPanel({ kind: 'region', code });
}

function selectProvince(p: Geo<ProvProps>) {
  state.selectedRegion = p.properties.reg_istat_code;
  state.selectedProvince = p.properties.prov_acr;
  setPanel({ kind: 'province', code: p.properties.reg_istat_code, acr: p.properties.prov_acr, name: p.properties.prov_name, contains: (c) => geoContains(p, c) });
}

function openDish(d: DishEntry) {
  state.selectedRegion = d.region;
  if (state.k < PROVINCE_K) zoomToFeature(regions.find((r) => r.properties.reg_istat_code === d.region)!);
  setPanel({ kind: 'dish', id: d.id });
}

function resetView() {
  state.selectedRegion = null;
  state.selectedProvince = null;
  svg.transition().duration(750).call(zoom.transform, zoomIdentity);
  setPanel({ kind: 'intro' });
}

// kliknięcie w morze czyści zaznaczenie, ale nie oddala mapy
svg.on('click', () => {
  if (state.panel.kind === 'intro') return;
  state.selectedRegion = null;
  state.selectedProvince = null;
  setPanel({ kind: 'intro' });
});
document.getElementById('zoom-in')!.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.8);
document.getElementById('zoom-out')!.onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.8);
document.getElementById('zoom-reset')!.onclick = resetView;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') resetView(); });

// ---------- adresy do udostępniania ----------
// #dish/<id> otwiera kartę dania, #explainer/<id>[/<dishId>] objaśnienie na pełnym ekranie.
// Adres zmieniamy przez replaceState, więc nie powstają wpisy w historii przeglądarki.
let explainerOpen = false;
const setHash = (h: string) => { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
/** Adres odpowiada temu, co widać: otwarta karta dania albo nic. */
function syncHash() {
  if (explainerOpen) return;
  setHash(state.panel.kind === 'dish' ? `#dish/${encodeURIComponent(state.panel.id)}` : '');
}

function showExplainer(id: ExplainerId, trigger?: HTMLElement | null, dishId?: string) {
  if (explainerOpen) return;
  explainerOpen = true;
  setHash(`#explainer/${id}${dishId ? `/${encodeURIComponent(dishId)}` : ''}`);
  void openExplainer(id, trigger, { dishId, onClose: () => { explainerOpen = false; syncHash(); } });
}

function route(hash = location.hash) {
  const [kind, id, extra] = hash.replace(/^#/, '').split('/').map(decodeURIComponent);
  if (kind === 'dish') {
    const d = dishes.find((x) => x.id === id);
    if (d) openDish(d);
  } else if (kind === 'explainer' && isExplainerId(id)) {
    const d = dishes.find((x) => x.id === extra);
    if (d) openDish(d); // karta dania czeka pod objaśnieniem
    showExplainer(id, document.activeElement as HTMLElement | null, d?.id);
  }
}
window.addEventListener('hashchange', () => route());

// ---------- skróty w nagłówku: anatomia past rzymskich i dania ze scenami 8-bit ----------
// To prawdziwe linki (można je skopiować i wysłać); kliknięcie obsługujemy bez przeładowania.
function renderQuicklinks() {
  const nav = document.getElementById('quicklinks')!;
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const scened = dishes.filter((d) => d.scene);
  nav.innerHTML = `<a class="ql ql-xp" href="#explainer/roman-pasta">◎ Roman pastas: anatomy</a>
    ${scened.length ? `<span class="ql-label">8-bit:</span>${scened.map((d) => `<a class="ql ql-pixel" href="#dish/${encodeURIComponent(d.id)}">${esc(d.name.it)}</a>`).join('')}` : ''}`;
  nav.querySelectorAll<HTMLAnchorElement>('a.ql').forEach((a) => (a.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // nowa karta działa normalnie
    e.preventDefault();
    route(a.getAttribute('href')!);
  }));
}
renderQuicklinks();

// ---------- filtr kategorii ----------
function renderFilters() {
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
      renderFilters();
      layout();
      drawMarkers();
      rescale();
      setPanel(state.panel);
    });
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
route(initialHash);
provincesReady.then(() => { drawProvinces(); layout(); drawMarkers(); rescale(); });

