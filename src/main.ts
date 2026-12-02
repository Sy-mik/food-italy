import './style.css';
import { geoConicConformal, geoPath, geoArea, geoContains } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import 'd3-transition';
import { feature, mesh } from 'topojson-client';
import polylabel from 'polylabel';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import { CATEGORIES, type Category } from './categories';
import { dishes, regionsMeta, CATEGORY_COLORS, ICONS, iconFor, type DishEntry } from './data';
import { renderPanel, type PanelState } from './panel';
import { openExplainer } from './explainers';

/** Powyżej tej skali pokazujemy prowincje i wszystkie dania w ich dokładnych miejscach. */
const PROVINCE_K = 2.2;
const MAX_K = 40;
const ICON_PX = 34;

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
defs.append('filter').attr('id', 'shadow').attr('x', '-30%').attr('y', '-30%').attr('width', '160%').attr('height', '160%')
  .html('<feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="#3b2a1e" flood-opacity="0.35"/>');

const viewport = svg.append('g').attr('class', 'viewport');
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
let COUNTRY_SCALE = 0.78;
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

function layout() {
  const visible = dishes.filter((d) => state.activeCats.has(d.category));
  // widok krajowy: wyróżnione dania wokół środka regionu (mniej ikon w małych regionach)
  countryMarkers = [];
  const total = path.area({ type: 'FeatureCollection', features: regions } as any);
  for (const code of regionsMeta.keys()) {
    const f = regions.find((r) => r.properties.reg_istat_code === code)!;
    const frac = path.area(f) / total;
    const max = frac < 0.02 ? 1 : frac < 0.035 ? 2 : 3;
    let list = visible.filter((d) => d.region === code && d.featured);
    if (!list.length) list = visible.filter((d) => d.region === code);
    list = list.slice(0, max);
    const [x, y] = regionAnchor(code);
    list.forEach((dish, i) => {
      const [ox, oy] = spread(list.length, i, ICON_PX * 0.9);
      countryMarkers.push({ key: 'c-' + dish.id, dish, x, y, ox, oy, s: COUNTRY_SCALE });
    });
    const label = gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text').filter((d) => d.properties.reg_istat_code === code);
    const r = list.length <= 1 ? 0 : (ICON_PX * 0.9) / (2 * Math.sin(Math.PI / list.length));
    label.attr('data-dy', (list.length ? r + ICON_PX * 0.5 + 10 : 0) * COUNTRY_SCALE + 2);
  }
  // widok szczegółowy: każde danie w swoim miejscu (pozycje bazowe; grupowanie zależy od zoomu)
  detailPoints = visible.map((dish) => ({ dish, p: dishPoint(dish) }));
  clusterDetail();
}

let detailPoints: { dish: DishEntry; p: [number, number] }[] = [];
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
  COUNTRY_SCALE = 0.78 * Math.max(0.6, Math.min(1, Math.min(width, height) / 650));
  projection.fitExtent([[pad, pad], [width - pad, height - pad]], { type: 'FeatureCollection', features: regions });
  zoom.extent([[0, 0], [width, height]]).translateExtent([[-width * 0.5, -height * 0.5], [width * 1.5, height * 1.5]]);

  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('path')
    .attr('class', 'region')
    .attr('data-region', (d) => d.properties.reg_istat_code)
    .attr('d', path)
    .on('mousemove', (e, d) => showTip(e, regionsMeta.get(d.properties.reg_istat_code)?.name.pl ?? d.properties.reg_name))
    .on('mouseleave', hideTip)
    .on('click', (e, d) => { e.stopPropagation(); selectRegion(d.properties.reg_istat_code, true); });

  gRegBorders.attr('d', path(mesh(regionsTopo, regionsTopo.objects.regions, (a: any, b: any) => a !== b)));
  drawProvinces();

  gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('text')
    .attr('class', 'region-label')
    .text((d) => regionsMeta.get(d.properties.reg_istat_code)?.name.pl ?? d.properties.reg_name)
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
  inner.append('circle').attr('class', 'ring').attr('r', ICON_PX / 2);
  inner.append('use').attr('x', -ICON_PX * 0.36).attr('y', -ICON_PX * 0.36).attr('width', ICON_PX * 0.72).attr('height', ICON_PX * 0.72);
  enter.append('title');
  const all = enter.merge(sel);
  all.attr('aria-label', (m) => m.dish.name.it)
    .classed('selected', (m) => state.panel.kind === 'dish' && state.panel.id === m.dish.id);
  all.select('title').text((m) => m.dish.name.it + ((m.dish.name.en ?? m.dish.name.pl) ? ` — ${m.dish.name.en ?? m.dish.name.pl}` : ''));
  all.select('circle').attr('stroke', (m) => CATEGORY_COLORS[m.dish.category]);
  all.select('use').attr('href', (m) => `#ic-${iconFor(m.dish)}`);
  all.on('click', (e, m) => { e.stopPropagation(); openDish(m.dish); })
    .on('keydown', (e: KeyboardEvent, m) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDish(m.dish); } });
}

/** Ikony i etykiety zachowują stały rozmiar na ekranie niezależnie od zoomu. */
function rescale() {
  const k = state.k;
  // po wyraźnej zmianie zoomu przelicz grupy ikon w widoku szczegółowym
  if (k >= PROVINCE_K && Math.abs(Math.log(k / clusteredAtK)) > 0.15) {
    clusterDetail();
    drawMarkers();
  }
  gMarkers.selectAll<SVGGElement, Marker>('g.marker')
    .attr('transform', (m) => `translate(${m.x},${m.y}) scale(${m.s / k}) translate(${m.ox},${m.oy})`);
  gLabels.selectAll<SVGTextElement, unknown>('text').attr('transform', function () {
    const t = this as SVGTextElement;
    return `translate(${t.dataset.x},${t.dataset.y}) scale(${1 / k}) translate(0,${t.dataset.dy})`;
  });
}

function updateLevel() {
  const detail = state.k >= PROVINCE_K;
  svg.classed('detail', detail);
  levelBadge.textContent = detail ? 'Widok: prowincje i lokalne specjały' : 'Widok: regiony';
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
  renderPanel(panelEl, p, { activeCats: state.activeCats, provinces, onDish: openDish, onRegion: (c) => selectRegion(c, true), onReset: resetView });
  highlight();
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

// ---------- skróty w nagłówku: anatomia past rzymskich i dania ze scenami 8-bit ----------
function renderQuicklinks() {
  const nav = document.getElementById('quicklinks')!;
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const scened = dishes.filter((d) => d.scene);
  nav.innerHTML = `<button type="button" class="ql ql-xp" data-ql-xp="roman-pasta">◎ Roman pastas: anatomy</button>
    ${scened.length ? `<span class="ql-label">8-bit:</span>${scened.map((d) => `<button type="button" class="ql ql-pixel" data-ql-dish="${esc(d.id)}">${esc(d.name.it)}</button>`).join('')}` : ''}`;
  nav.querySelector<HTMLButtonElement>('[data-ql-xp]')!.onclick = (e) => void openExplainer('roman-pasta', e.currentTarget as HTMLElement);
  nav.querySelectorAll<HTMLButtonElement>('[data-ql-dish]').forEach((b) => (b.onclick = () => openDish(dishes.find((d) => d.id === b.dataset.qlDish)!)));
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
    .style('--c', (c) => CATEGORY_COLORS[c])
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
  resizeTimer = window.setTimeout(() => { svg.call(zoom.transform, zoomIdentity); render(); }, 120);
}).observe(wrap);

render();
renderFilters();
setPanel({ kind: 'intro' });
provincesReady.then(() => { drawProvinces(); layout(); drawMarkers(); rescale(); });

