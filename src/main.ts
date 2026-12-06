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
import { REGION_CAPITALS } from './region-capitals';
import { refreshMarks, renderPanel, shortcutsHtml, wireLinks, type PanelState } from './panel';
import { createSheet, isPhone } from './bottom-sheet';
import { initSearch } from './search';
import { renderList, type GroupBy } from './listview';
import { markOf, onProgressChange } from './progress';
import { closeExplainer, openExplainer } from './explainers';
import { initPassportToast, stampCount } from './passport/toast';
import { onVisitedChange } from './visited';
import { refreshThreadBoxes } from './threads';
import { EXPLAINER_META, isExplainerId, type ExplainerId } from './explainers/ids';
import { CAPITAL_IDS, CAPITAL_OF, CAPITAL_OF_REGION, type CapitalId } from './explainers/capitals/members';
import type { ExplainerContext } from './explainers';
import { shieldRects } from './explainers/capitals/shields';
import { createMapPlots } from './map-plots';
import { createMapLayers, isLayer, isThread, threadTitle, type Layer } from './map-layers';

/** Powyżej tej skali pokazujemy prowincje i dania w ich miejscach. */
const PROVINCE_K = 2.2;
const MAX_K = 40;
type RegionProps = { reg_istat_code: string; reg_name: string };
type ProvProps = RegionProps & { prov_istat_code: string; prov_acr: string; prov_name: string };
type Geo<P> = Feature<Polygon | MultiPolygon, P>;

const svg = select<SVGSVGElement, unknown>('#map');
const wrap = document.getElementById('map-wrap')!;
const tooltip = document.getElementById('tooltip')!;
const levelBadge = document.getElementById('level-badge')!;
const panelEl = document.getElementById('panel')!;
const sheet = createSheet(document.getElementById('sheet')!, document.getElementById('sheet-handle')!, panelEl, document.querySelector('.topbar')!);
// telefon: na start mapa i połowa panelu startowego (z „This month in Italy”), docs/PLAN-UX.md, krok 3
if (isPhone()) sheet.set('half');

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
// obrys wybranego regionu w kolorze akcentu, nad granicami (docs/PLAN-UX.md, krok 2)
const gSelected = viewport.append('path').attr('class', 'region-outline');
const gLabels = viewport.append('g').attr('class', 'labels');
const gCapitals = viewport.append('g').attr('class', 'capitals');

const projection = geoConicConformal().parallels([38, 44]).rotate([-12.5, 0]);
const path = geoPath(projection);
// wioski (działki plansz stolic) w prawdziwych miejscach po przybliżeniu do regionu, plus dema szlaków (src/map-plots.ts)
const mapPlots = createMapPlots(viewport, projection, (key, trigger) => showExplainer('capitals', trigger, key));
// znacznik miejsca pochodzenia otwartego dania (pole coords), nad wioskami, pod stolicami
const gOrigin = viewport.insert('g', '.capitals').attr('class', 'origin-pin');
// warstwy mapy (docs/PLAN-UX.md, krok 6): znaczniki nad wioskami, pod stolicami
const layers = createMapLayers(svg, viewport.insert('g', '.capitals').attr('class', 'map-layer'), {
  projection: (p) => projection(p), path, regions: () => regions,
  onSeasons: (t) => showExplainer('seasons', t),
  onPassport: (code, t) => showExplainer('passport', t, code),
  provinceCentroid: (acr) => { const p = provinces.find((x) => x.properties.prov_acr === acr); return p ? (path.centroid(p) as [number, number]) : null; },
  onDish: (id) => { const d = dishes.find((x) => x.id === id); if (d) openDish(d); },
});
// numerki nitki stoją w środkach prowincji, które dochodzą później niż mapa
provincesReady.then(() => { if (layers.layer === 'thread') layers.draw(); });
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

// ---------- stolice regionów ----------
// Mapa nie ma ikon dań. Każdy region pokazuje swoją stolicę (src/region-capitals.ts); dania są na planszy miasta i w panelu.
// Stolica z planszą „Food capitals” (capitals/members.ts) ma pikselowy herb; kliknięcie jej albo jej regionu otwiera planszę
// w miejscu mapy, a dania regionu są w panelu obok. Po przybliżeniu do regionu wokół stolicy stoją jej wioski (działki
// planszy, src/map-plots.ts). Wszystko ma stały rozmiar na ekranie; które nazwy się mieszczą, liczy się dla bieżącego zoomu.
const CAP_R = 4, CAP_BUILT_R = 10;

function regionAnchor(code: string): [number, number] {
  const meta = regionsMeta.get(code);
  if (meta?.anchor) return projection(meta.anchor)!;
  return interior('r' + code, regions.find((r) => r.properties.reg_istat_code === code)!);
}

interface Capital {
  code: string; name: string; x: number; y: number; built: boolean;
  /** nazwa miasta z prawej albo z lewej znaku */
  side: 'r' | 'l';
}
let capitals: Capital[] = [];

let placedAtK = 0;
function layout() { placeCapitals(Math.max(1, state.k)); }

/** Rozmieszcza znaki, nazwy miast i nazwy regionów dla zoomu k (w pikselach ekranu), zachłannie:
 *  stolice z planszą pierwsze. Co się nie mieści, znika (nazwa regionu jest w dymku i w panelu). */
function placeCapitals(k: number) {
  placedAtK = k;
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
  // miasta z planszą pierwsze, żeby nazwy sąsiadów ich nie wypychały
  for (const c of order) if (c.built) placeName(c);
  for (const c of order) if (!c.built) placeName(c);
  const obstacles = [...dots.values(), ...taken];
  // nazwy regionów: w środku regionu albo trochę niżej/wyżej
  gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text').each(function (d) {
    const [ax, ay] = regionAnchor(d.properties.reg_istat_code).map((v) => v * k);
    const hw = (this.getComputedTextLength?.() || this.textContent!.length * 5.6) / 2 + 2;
    const spot = [0, 16, -16, 30, -30].map((dy) => [ax, ay + dy] as const).find(([cx, cy]) => !hit([cx - hw, cy - 7, cx + hw, cy + 7], obstacles));
    if (spot) obstacles.push([spot[0] - hw, spot[1] - 7, spot[0] + hw, spot[1] + 7]);
    select(this).attr('data-dx', 0).attr('data-dy', spot ? spot[1] - ay + 4 : 0).classed('label-hidden', !spot);
  });
}
const measureCtx = document.createElement('canvas').getContext('2d')!;
function capitalTextWidth(c: { name: string; built?: boolean }) {
  measureCtx.font = `${c.built ? 700 : 600} ${c.built ? 13 : 11}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-ui') || 'sans-serif'}`;
  return measureCtx.measureText(c.name).width;
}

function drawCapitals() {
  const sel = gCapitals.selectAll<SVGGElement, Capital>('g.capital').data(capitals, (c) => c.code);
  sel.exit().remove();
  const enter = sel.enter().append('g').attr('class', 'capital');
  const btn = enter.append('g').attr('class', 'capital-btn').attr('tabindex', 0).attr('role', 'button');
  btn.append('g').attr('class', 'capital-mark');
  btn.append('text').attr('class', 'capital-name');
  const all = enter.merge(sel);
  all.classed('built', (c) => c.built).classed('selected', (c) => c.code === state.selectedRegion);
  all.select('g.capital-btn')
    .attr('aria-label', (c) => c.built ? `${c.name}: open the city` : `${c.name}, capital of ${regionName(c.code)}: open the region`);
  all.select<SVGGElement>('g.capital-mark').each(function (c) {
    const g = select(this);
    g.selectAll('*').remove();
    if (c.built) {
      // pikselowy herb miasta (capitals/shields.ts): tarcza 12×14 przeskalowana do ok. 18×21 px, środkiem w mieście
      const city = CAPITAL_OF_REGION[c.code], sc = (CAP_BUILT_R * 1.8) / 12;
      g.append('g').attr('class', 'capital-shield').attr('shape-rendering', 'crispEdges')
        .attr('transform', `translate(${-6 * sc},${-7 * sc}) scale(${sc})`).html(shieldRects(city));
    } else g.append('circle').attr('class', 'capital-dot').attr('r', CAP_R);
  });
  all.select('text.capital-name').text((c) => c.name)
    .attr('x', (c) => (c.side === 'r' ? 1 : -1) * ((c.built ? CAP_BUILT_R : CAP_R) + 4))
    .attr('y', 4)
    .attr('text-anchor', (c) => (c.side === 'r' ? 'start' : 'end'));
  all.select<SVGGElement>('g.capital-btn')
    .on('click', function (e, c) { e.stopPropagation(); hideTip(); goRegion(c.code, true, this as unknown as HTMLElement); })
    .on('keydown', function (e: KeyboardEvent, c) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goRegion(c.code, true, this as unknown as HTMLElement); } })
    .on('mousemove', (e, c) => showTip(e, c.built ? `${c.name} · open the city` : `${c.name} · capital of ${regionName(c.code)}`))
    .on('mouseenter.demo', (_, c) => mapPlots.hover(c.code, true))
    .on('mouseleave', () => { hideTip(); mapPlots.hover(null); });
}

/** Stolica z planszą otwiera miasto (na szerokim ekranie także kliknięcie samego regionu); inaczej panel regionu.
 *  Na telefonie region otwiera panel w karcie od dołu, a dopiero stolica pełnoekranową planszę. */
function goRegion(code: string, viaCity: boolean, trigger?: HTMLElement | null) {
  const city = CAPITAL_OF_REGION[code];
  if (city && (viaCity || !isPhone())) showExplainer('capitals', trigger, city);
  else selectRegion(code, true);
}

// ---------- rysowanie ----------
function render() {
  width = wrap.clientWidth;
  height = wrap.clientHeight;
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  const pad = Math.min(width, height) * 0.05;
  interiorCache.clear();
  // na telefonie dół mapy zasłania karta panelu (na start do połowy), więc Włochy mieszczą się nad nią
  // na telefonie na górze mapy stoją przełącznik Map/List i zoom, więc Włochy zaczynają się pod nimi
  const phone = matchMedia('(max-width: 800px)').matches;
  const top = phone ? 58 : pad;
  // na telefonie Włochy wypełniają szerokość, a nazwy stolic na brzegach (Torino) wystają poza ląd: szerszy margines z boków
  const padX = phone ? Math.max(pad, 44) : pad;
  projection.fitExtent([[padX, top], [width - padX, height - pad - sheet.inset(sheet.state === 'full' ? 'half' : sheet.state)]], { type: 'FeatureCollection', features: regions });
  mapPlots.reproject();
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
    .on('mousemove', (e, d) => showTip(e, layers.tip(d.properties.reg_istat_code)))
    .on('mouseenter.demo', (_, d) => mapPlots.hover(d.properties.reg_istat_code))
    .on('mouseleave', () => { hideTip(); mapPlots.hover(null); })
    .on('click', (e, d) => {
      e.stopPropagation();
      // warstwa paszportu: region otwiera swoją stronę w paszporcie zamiast karty regionu
      if (layers.layer === 'passport') showExplainer('passport', null, d.properties.reg_istat_code);
      else goRegion(d.properties.reg_istat_code, false);
    });

  gRegBorders.attr('d', path(mesh(regionsTopo, regionsTopo.objects.regions, (a: any, b: any) => a !== b)));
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
    .attr('data-acr', (d) => d.properties.prov_acr)
    .attr('d', path)
    .on('mousemove', (e, d) => showTip(e, `${d.properties.prov_name} (${d.properties.prov_acr})`))
    .on('mouseleave', hideTip)
    .on('click', (e, d) => { e.stopPropagation(); selectProvince(d); });
  gProvBorders.attr('d', path(provincesMesh));
}

/** Znaki, nazwy i etykiety zachowują stały rozmiar na ekranie niezależnie od zoomu. */
function rescale() {
  const k = state.k;
  // po zmianie zoomu sprawdź, które nazwy się mieszczą (miejsca stolic się nie zmieniają)
  if (Math.abs(Math.log(k / placedAtK)) > 0.03) { placeCapitals(k); drawCapitals(); }
  mapPlots.rescale(k, k >= PROVINCE_K);
  layers.rescale(k);
  waves.attr('patternTransform', `scale(${1 / k})`);
  gLandShadow.attr('transform', `translate(${3 / k},${4 / k})`);
  gCapitals.selectAll<SVGGElement, Capital>('g.capital').attr('transform', (c) => `translate(${c.x},${c.y}) scale(${1 / k})`);
  gOrigin.selectAll<SVGGElement, [number, number]>('g').attr('transform', (p) => `translate(${p[0]},${p[1]}) scale(${1 / k})`);
  gLabels.selectAll<SVGTextElement, unknown>('text').attr('transform', function () {
    const t = this as SVGTextElement;
    return `translate(${t.dataset.x},${t.dataset.y}) scale(${1 / k}) translate(${t.dataset.dx ?? 0},${t.dataset.dy})`;
  });
}

function updateLevel() {
  const detail = state.k >= PROVINCE_K;
  svg.classed('detail', detail);
  levelBadge.textContent = detail ? 'Provinces · click one for its dishes' : 'Regional capitals · click a city or a region';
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

function zoomToFeature(f: Feature, maxK = 9) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  // kadrujemy w części mapy, której nie zasłania karta panelu (telefon)
  const h = Math.max(120, height - sheet.inset());
  const k = Math.min(maxK, 0.85 / Math.max((x1 - x0) / width, (y1 - y0) / h));
  const t = zoomIdentity.translate(width / 2, h / 2).scale(Math.max(k, PROVINCE_K)).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  svg.transition().duration(750).call(zoom.transform, t);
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
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path').classed('selected', (d) => d.properties.prov_acr === state.selectedProvince);
  drawCapitals();
  mapPlots.region(state.selectedRegion);
  drawFocus();
}

/** Wybrany region: obrys w kolorze akcentu i przygaszone pozostałe. Otwarte danie: znacznik w miejscu `coords` albo
 *  zaznaczone prowincje (`provinces`); danie „Across the region” ma tylko wyróżniony region. Linie do wiosek
 *  tylko dla otwartego dania (src/map-plots.ts). */
function drawFocus() {
  const sel = regions.find((r) => r.properties.reg_istat_code === state.selectedRegion);
  // w warstwie nitki przygaszenie robi sama nitka (regiony jej dań zostają w kolorze); obrys regionu zostaje
  svg.classed('focus', !!sel && layers.layer !== 'thread');
  gSelected.attr('d', sel ? path(sel) : null);
  const d = state.panel.kind === 'dish' ? dishes.find((x) => x.id === (state.panel as { id: string }).id) : undefined;
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path').classed('origin', (p) => !!d && !d.coords && !!d.provinces?.includes(p.properties.prov_acr));
  const pins = gOrigin.selectAll<SVGGElement, [number, number]>('g').data(d?.coords ? [projection(d.coords)!] : []);
  pins.exit().remove();
  const e = pins.enter().append('g').attr('aria-hidden', 'true');
  e.append('path').attr('d', 'M0,0 C-2,-6 -9,-10 -9,-17 a9,9 0 1 1 18,0 C9,-10 2,-6 0,0Z');
  e.append('circle').attr('cy', -17).attr('r', 3.5);
  e.merge(pins).attr('transform', (p) => `translate(${p[0]},${p[1]}) scale(${1 / state.k})`);
  mapPlots.focusDish(d?.id ?? null);
  // otwarte danie liczy się jako odwiedzone: kropka nitki na mapie się wypełnia
  if (layers.layer === 'thread') layers.draw();
}

function setPanel(p: PanelState) {
  // stolica w miejscu mapy: inny wybór w panelu obok (region, danie, cała mapa) wraca do mapy
  // (karta dania otwarta z planszy nie zamyka miasta: ma „← Milano”)
  if (insetOpen && p.kind !== 'dish') closeExplainer();
  state.panel = p;
  layout();
  drawCapitals();
  rescale();
  renderPanel(panelEl, p, { activeCats: state.activeCats, onDish: openDish, onRegion: (c) => selectRegion(c, true), onReset: resetView, onExplainer: showExplainer, onRoute: (h) => route(h), onCompare: () => syncHash(),
    backToList: listPage() ? closeDishPage : undefined, backTo: insetOpen && cityBack && p.kind === 'dish' ? { label: cityBack.label, go: backToCity } : undefined });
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
  // plansza miasta zamiast mapy: mapa się nie rusza, a plansza podświetla działkę dania
  const reg = regions.find((r) => r.properties.reg_istat_code === d.region)!;
  if (insetOpen) insetCtx?.focus?.(d.id);
  else if (state.k < PROVINCE_K || !inView(reg)) zoomToFeature(reg);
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
  if (filtersWrap.classList.contains('open')) setFiltersOpen(false);
  else resetView();
});

// ---------- adresy do udostępniania ----------
// #dish/<id> otwiera kartę dania, #explainer/<id>[/<dishId>] objaśnienie na pełnym ekranie.
// Adres zmieniamy przez replaceState, więc nie powstają wpisy w historii przeglądarki.
let explainerOpen = false;
/** Objaśnienie zajmuje obszar mapy (stolice na szerokim ekranie), a panel obok dalej działa. */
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
function backToCity() {
  if (!cityBack || !cityPanel) return;
  const back = cityBack;
  state.panel = cityPanel;
  cityBack = cityPanel = null;
  highlight();
  back.restore();
}
const setHash = (h: string) => { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
/** Adres odpowiada temu, co widać: otwarta karta dania albo nic. */
function syncHash() {
  if (explainerOpen) return;
  const p = state.panel;
  setHash(p.kind === 'dish' ? `#dish/${encodeURIComponent(p.id)}${p.vs ? `/vs/${encodeURIComponent(p.vs)}` : ''}` : '');
}

function showExplainer(id: ExplainerId, trigger?: HTMLElement | null, dishId?: string, free = false) {
  // karta dania obok otwartego miasta: przycisk tego miasta wraca do niego, inne objaśnienie zamyka miasto i otwiera się po nim
  if (explainerOpen && insetOpen && cityBack) {
    if (id === 'capitals' && cityOf(dishId) === openCity) { backToCity(); if (dishId) insetCtx?.focus?.(dishId); return; }
    pendingExplainer = () => showExplainer(id, trigger, dishId, free);
    return closeExplainer();
  }
  const hash = `#explainer/${id}${dishId ? `/${encodeURIComponent(dishId)}` : ''}`;
  if (explainerOpen) {
    // inne objaśnienie z adresu (link, „wstecz”/„dalej”) przy otwartym: zamykamy bieżące, nowe otwiera się po nim.
    // Gdy adres już jest bieżącym wpisem historii, nowe go tylko podmienia (free).
    if (hash === openHash) return;
    const replace = free || location.hash === hash;
    pendingExplainer = () => showExplainer(id, trigger, dishId, replace);
    return closeExplainer();
  }
  explainerOpen = true;
  openHash = hash;
  // Objaśnienie dostaje własny wpis w historii, więc „wstecz” (gest na telefonie) zamyka je, zamiast wychodzić
  // ze strony. Przy wejściu z linku albo zmianie adresu (free) wpisu nie dodajemy: ten adres już jest bieżącym wpisem.
  if (free || location.hash === hash) setHash(hash); else history.pushState(null, '', hash);
  const host = EXPLAINER_META[id].slide && !isPhone() ? wrap : undefined;
  insetOpen = !!host;
  openCity = id === 'capitals' ? cityOf(dishId) : undefined;
  // mapa pod planszą się nie rusza: po zamknięciu wracasz do tego samego widoku
  const ctx: ExplainerContext = { dishId, host, side: host ? panelEl : undefined, onClose: () => {
      explainerOpen = false; insetOpen = false; insetCtx = null; openCity = undefined; openHash = '';
      // karta dania otwarta z miasta zostaje, ale jej „← Milano” prowadzi już donikąd: zwykła karta z „← region”
      const fromCity = !!cityBack;
      cityBack = cityPanel = null;
      if (fromCity && state.panel.kind === 'dish') setPanel(state.panel); else syncHash();
      const next = pendingExplainer;
      pendingExplainer = null;
      next?.();
    },
    showDish: (dishId, back) => {
      const d = dishes.find((x) => x.id === dishId);
      if (!d) return;
      if (!cityBack) cityPanel = state.panel;
      cityBack = back;
      openDish(d);
    },
  };
  if (host) insetCtx = ctx;
  void openExplainer(id, trigger, ctx);
}

/** Miasto z planszą dla klucza z adresu: id miasta, danie miasta (capitals/members.ts) albo danie z regionu miasta. */
function cityOf(key?: string): CapitalId | undefined {
  if (CAPITAL_IDS.includes(key as CapitalId)) return key as CapitalId;
  const d = dishes.find((x) => x.id === key);
  return CAPITAL_OF[key ?? ''] ?? (d ? CAPITAL_OF_REGION[d.region] : undefined);
}

/** `boot`: adres, z którym otwarto stronę (objaśnienie nie dodaje wtedy własnego wpisu w historii). */
function route(hash = location.hash, boot = false) {
  const [kind, id, extra, vs] = hash.replace(/^#/, '').split('/').map(decodeURIComponent);
  if (kind === 'map') {
    // #map/this-month, #map/passport: warstwa w adresie, żeby dało się nią dzielić; mapa zamiast listy
    if (id === 'thread') { if (isThread(extra)) setLayer('thread', false, extra); }
    else setLayer(isLayer(id) ? id : 'capitals', false);
    if (viewPrefs.view === 'list') setView('map', false);
  } else if (kind === 'dish') {
    const d = dishes.find((x) => x.id === id);
    // #dish/<id>/vs/<drugie danie>: porównanie profili smaku
    if (d) openDish(d, extra === 'vs' ? vs : undefined);
  } else if (kind === 'explainer' && isExplainerId(id)) {
    const d = dishes.find((x) => x.id === extra);
    if (d) openDish(d); // karta dania czeka pod objaśnieniem
    // paszport przyjmuje też kod regionu (#explainer/passport/12), granice smaku id zakładki (#explainer/borders/fat),
    // strange-pizzas: id pizzy (#explainer/strange-pizzas/diavola), capitals: id miasta (#explainer/capitals/milano)
    showExplainer(id, document.activeElement as HTMLElement | null, d?.id ?? ((id === 'passport' || id === 'borders' || id === 'strange-pizzas' || id === 'capitals') && extra ? extra : undefined), boot);
  }
}
window.addEventListener('hashchange', () => {
  // „wstecz” z otwartego objaśnienia: adres wrócił do mapy, więc je zamykamy
  if (explainerOpen && !location.hash.startsWith('#explainer/')) closeExplainer();
  route();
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
  if (state.panel.kind === 'dish') { refreshMarks(panelEl); renderListView(); }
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
layerToggle.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-layer]');
  if (b && isLayer(b.dataset.layer)) setLayer(b.dataset.layer);
});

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
quicklinks.innerHTML = shortcutsHtml();
wireLinks(quicklinks, (h) => route(h));
// dolny pasek na telefonie: Map i List obsługuje wspólny nasłuch [data-view], Explore otwiera to samo menu co w nagłówku
const tabbar = document.getElementById('tabbar')!;
wireLinks(tabbar, (h) => route(h));
tabbar.querySelector<HTMLElement>('[data-pp-count]')!.textContent = stampCount();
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
function applyCats(cats: Set<Category>) {
  state.activeCats = cats;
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
provincesReady.then(() => { drawProvinces(); rescale(); });

