// Strona napojów (docs/PLAN-WINA.md krok 5, docs/PLAN-NAPOJE.md): mapa z przybliżaniem, prowincje, pieczątki napojów
// po przybliżeniu, panel start → region → prowincja → karta. Logika mapy wzorowana na src/main.ts, ale osobna, bo tamten
// moduł importuje dania. Ta strona nie importuje src/data.ts (dania wczytuje dopiero karta z parami, src/wine/panel.ts).
import '../tokens.css';
import '../style.css';
import './wine.css';
import { geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import 'd3-transition';
import type { Feature } from 'geojson';
import { createInterior, createProjection, loadProvinces, loadRegions, type Geo, type ProvProps, type RegionProps } from '../map/geo';
import { createSheet, isPhone } from '../bottom-sheet';
import { regionName } from '../strings';
import { drinks, drinkLook, drinksByRegion, isKeyDrink, type DrinkEntry } from './data';
import { SPIRIT_KINDS, WINE_STYLES, type DrinkLook } from './styles';
import { ICONS, iconName, lookName, wineVars } from './stamp';
import { placeDrinks, STAMP_GAP, type Spot } from './place';
import { refreshMarks, renderPanel, type PanelState } from './panel';
import { cellarCount, onProgressChange } from './progress';
import { cellarOpen, closeCellar, openCellar, refreshCellar } from './cellar';
import { boardOpen, closeBoard, openBoard } from './explainers';
import { boards } from './explainers/menu';
import { isGroupBy, renderList, type GroupBy } from './listview';
import { initSearch } from './search';
import { createDrinkLayers, isLayer, isRoute, LAYERS, type Layer } from './layers';

/** Powyżej tej skali widać prowincje i pieczątki napojów (jak PROVINCE_K na stronie dań). */
const PROVINCE_K = 2.2;
const MAX_K = 40;
const STAMP_R = 13;
const ICON = 17;
const BADGE_H = 18;
/** Pole dotyku plakietki (docs/PLAN-WINA.md U6): pełny krok między plakietkami pod jedną siatką, więc się nie nakładają. */
const BADGE_HIT = 22;
const WINE_LOOKS = Object.keys(WINE_STYLES) as DrinkLook[];
const SPIRIT_LOOKS = Object.keys(SPIRIT_KINDS) as DrinkLook[];
const ALL_LOOKS = [...WINE_LOOKS, ...SPIRIT_LOOKS];

const svg = select<SVGSVGElement, unknown>('#map');
const wrap = document.getElementById('map-wrap')!;
const tooltip = document.getElementById('tooltip')!;
const panelEl = document.getElementById('panel')!;
const sheet = createSheet(document.getElementById('sheet')!, document.getElementById('sheet-handle')!, panelEl, document.querySelector('.topbar')!);
if (isPhone()) sheet.set('half');

const state = {
  k: 1,
  transform: zoomIdentity as ZoomTransform,
  /** filtr: widoczne style win i rodzaje innych napojów (okienko „Filters”, PLAN-WINA U3) */
  activeLooks: new Set<DrinkLook>(),
  panel: { kind: 'intro' } as PanelState,
  selectedRegion: null as string | null,
  selectedProvince: null as string | null,
};
state.activeLooks = new Set(ALL_LOOKS);
const visible = (d: DrinkEntry) => state.activeLooks.has(drinkLook(d));

const { regions, borders, landTint } = await loadRegions();
let provinces: Geo<ProvProps>[] = [];
let provincesMesh: any = null;
const provincesReady = loadProvinces().then((p) => ({ provinces, provincesMesh } = p));
const projection = createProjection();
const interior = createInterior(projection);
const path = geoPath(projection);

// ---------- warstwy SVG (te same klasy co na stronie dań) ----------
const defs = svg.append('defs');
for (const [name, inner] of ICONS) defs.append('symbol').attr('id', `wi-${name}`).attr('viewBox', '0 0 64 64').html(inner);
const waves = defs.append('pattern').attr('id', 'waves').attr('patternUnits', 'userSpaceOnUse').attr('width', 26).attr('height', 12);
waves.append('path').attr('d', 'M0 8q6.5-6 13 0t13 0').attr('fill', 'none').attr('stroke', 'var(--sea-wave)').attr('stroke-width', 1.2);
const viewport = svg.append('g').attr('class', 'viewport');
const gSea = viewport.append('rect').attr('class', 'sea').attr('fill', 'url(#waves)');
const gLandShadow = viewport.append('path').attr('class', 'land-shadow');
const gRegions = viewport.append('g').attr('class', 'regions');
const gProvinces = viewport.append('g').attr('class', 'provinces');
const gProvBorders = viewport.append('path').attr('class', 'prov-borders');
const gRegBorders = viewport.append('path').attr('class', 'reg-borders');
const gSelected = viewport.append('path').attr('class', 'region-outline');
const gLabels = viewport.append('g').attr('class', 'labels');
const gStamps = viewport.append('g').attr('class', 'drink-stamps');
const gDocs = viewport.append('g').attr('class', 'drink-stamps doc-badges');
const gLayer = viewport.append('g').attr('class', 'map-layer');

// pasek nad mapą: Map | List i filtr rodzajów (w widoku listy filtr przenosi się do jej nagłówka)
const viewBar = document.createElement('div');
viewBar.className = 'drink-bar';
viewBar.innerHTML = `<div class="view-toggle" role="group" aria-label="View"><button type="button" data-view="map" aria-pressed="true">Map</button><button type="button" data-view="list" aria-pressed="false">List</button></div>
  <div class="view-toggle layer-toggle" role="group" aria-label="Map layer">${LAYERS.map((l) => `<button type="button" data-layer="${l.id}" aria-pressed="${l.id === 'areas'}">${l.label}</button>`).join('')}</div>`;
wrap.append(viewBar);
// filtr: przycisk „Filters” z okienkiem (telefon: szuflada), jak na stronie dań; style win i rodzaje innych napojów
const filterBar = document.createElement('div');
filterBar.className = 'filters-wrap drink-filters';
viewBar.append(filterBar);
// powrót do całych Włoch
const controls = document.createElement('div');
controls.className = 'controls';
controls.innerHTML = `<button type="button" title="All of Italy" aria-label="Show all of Italy">⌂</button>`;
wrap.append(controls);
const homeBtn = controls.querySelector('button')!;

let width = 0;
let height = 0;
let spots: Spot[] = [];

const zoom = d3zoom<SVGSVGElement, unknown>()
  .scaleExtent([1, MAX_K])
  .on('zoom', (e) => {
    state.transform = e.transform;
    viewport.attr('transform', e.transform.toString());
    const prev = state.k >= PROVINCE_K;
    state.k = e.transform.k;
    if (prev !== state.k >= PROVINCE_K) updateLevel();
    rescale();
  });
svg.call(zoom).on('dblclick.zoom', null);

const regionOf = (code: string) => regions.find((r) => r.properties.reg_istat_code === code)!;
const regionPoint = (code: string) => interior('r' + code, regionOf(code));

function showTip(e: MouseEvent, text: string) {
  const r = wrap.getBoundingClientRect();
  tooltip.textContent = text;
  tooltip.hidden = false;
  tooltip.style.left = `${e.clientX - r.left + 12}px`;
  tooltip.style.top = `${e.clientY - r.top + 12}px`;
}
const hideTip = () => { tooltip.hidden = true; };

// ---------- rysowanie ----------
function render() {
  width = wrap.clientWidth;
  height = wrap.clientHeight;
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  const pad = Math.min(width, height) * 0.05;
  const phone = isPhone();
  const top = phone ? 58 : pad + 40;
  const padX = phone ? Math.max(pad, 44) : pad;
  projection.fitExtent([[padX, top], [width - padX, height - pad - sheet.inset(sheet.state === 'full' ? 'half' : sheet.state)]], { type: 'FeatureCollection', features: regions });
  interior.clear();
  zoom.extent([[0, 0], [width, height]]).translateExtent([[-width * 0.5, -height * 0.5], [width * 1.5, height * 1.5]]);

  gSea.attr('x', -width * 2).attr('y', -height * 2).attr('width', width * 5).attr('height', height * 5);
  gLandShadow.attr('d', path({ type: 'FeatureCollection', features: regions } as any));
  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('path')
    .attr('class', 'region')
    .attr('fill', (_, i) => `var(--land-${landTint[i]})`)
    .attr('d', path)
    .on('mousemove', (e, d) => { const c = d.properties.reg_istat_code; showTip(e, layers.tip(c, `${regionName(c)} · ${countIn(c)} drinks`)); })
    .on('mouseleave', hideTip)
    .on('click', (e, d) => { e.stopPropagation(); selectRegion(d.properties.reg_istat_code, true); });
  gRegBorders.attr('d', path(borders));
  gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('text')
    .attr('class', 'region-label')
    .text((d) => regionName(d.properties.reg_istat_code))
    .each(function (d) { const [x, y] = regionPoint(d.properties.reg_istat_code); select(this).attr('data-x', x).attr('data-y', y + 4); });
  drawProvinces();
  drawStamps();
  highlight();
  updateLevel();
}

const countIn = (code: string) => drinksByRegion(code).filter(visible).length;

function drawProvinces() {
  if (!provinces.length) return;
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path')
    .data(provinces, (d) => d.properties.prov_acr)
    .join('path')
    .attr('class', 'province')
    .attr('d', path)
    .on('mousemove', (e, d) => showTip(e, `${d.properties.prov_name} (${d.properties.prov_acr})`))
    .on('mouseleave', hideTip)
    .on('click', (e, d) => { e.stopPropagation(); selectProvince(d); });
  gProvBorders.attr('d', path(provincesMesh));
}

/** Pieczątki napojów: tylko po przybliżeniu (widok kraju bez pinezek, zasada „Capitals, not pins”). */
const placeCtx = {
  project: (p: [number, number]) => projection(p) as [number, number] | null,
  provinceCentroid: (acr: string) => { const p = provinces.find((x) => x.properties.prov_acr === acr); return p ? (path.centroid(p) as [number, number]) : null; },
  provinceRegion: (acr: string) => provinces.find((x) => x.properties.prov_acr === acr)?.properties.reg_istat_code,
  regionPoint,
};
/** Punkty wszystkich napojów bez filtra rodzajów (dla tras: trasa nie znika, gdy wino jest odfiltrowane). */
let allSpots: Spot[] = [];
/** Plakietka „+N DOC”: schowane wina w prowincji (albo w całym regionie, gdy wino nie ma prowincji).
 *  Pełna lista jest w panelu prowincji albo regionu (PLAN-WINA U1); pieczątkę dostaje tylko otwarte wino. */
interface DocBadge { key: string; n: number; x: number; y: number; dy: number; prov?: Geo<ProvProps>; region: string }
let docBadges: DocBadge[] = [];
/** Otwarta karta wina spoza pierwszego planu: jego pieczątka stoi na mapie, póki karta jest otwarta. */
let openExtra: string | null = null;
const onMap = (d: DrinkEntry) => isKeyDrink(d) || d.id === openExtra;
/** Napis plakietki: liczba i skrót prowincji (PLAN-WINA U2); jedna funkcja dla napisu, ramki i kolizji. */
const badgeLabel = (b: DocBadge) => (b.prov ? `+${b.n} DOC · ${b.prov.properties.prov_acr}` : `+${b.n} regional DOC`);
const badgeW = (b: DocBadge) => 16 + 7 * badgeLabel(b).length;
function drawStamps() {
  const list = drinks.filter((d) => visible(d) && onMap(d));
  spots = placeDrinks(list, placeCtx);
  drawDocBadges();
  allSpots = placeDrinks(drinks, placeCtx);
  const g = gStamps.selectAll<SVGGElement, Spot>('g.marker')
    .data(spots, (s) => `${s.d.id}@${s.region}`)
    .join((enter) => {
      const m = enter.append('g').attr('class', 'marker').attr('tabindex', 0).attr('role', 'button');
      // niewidoczne pole dotyku na całą komórkę siatki, większe niż koło pieczątki (U6); sąsiednie pola się nie nakładają
      m.append('rect').attr('class', 'hit').attr('x', -STAMP_GAP / 2).attr('y', -STAMP_GAP / 2).attr('width', STAMP_GAP).attr('height', STAMP_GAP);
      const inner = m.append('g').attr('class', 'marker-inner');
      inner.append('circle').attr('class', 'stamp-shadow').attr('r', STAMP_R).attr('cx', 1.5).attr('cy', 2);
      inner.append('circle').attr('class', 'ring').attr('r', STAMP_R);
      inner.append('circle').attr('class', 'stamp-inner').attr('r', STAMP_R - 3.5);
      inner.append('use').attr('x', -ICON / 2).attr('y', -ICON / 2).attr('width', ICON).attr('height', ICON);
      return m;
    });
  g.attr('style', (s) => wineVars(drinkLook(s.d)))
    .attr('aria-label', (s) => `${s.d.name.it}, ${lookName(drinkLook(s.d))}`)
    .on('mousemove', (e, s) => showTip(e, `${s.d.name.it} · ${lookName(drinkLook(s.d))}`))
    .on('mouseleave', hideTip)
    .on('click', (e, s) => { e.stopPropagation(); openDrink(s.d); })
    .on('keydown', (e: KeyboardEvent, s) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrink(s.d); } });
  g.select('use').attr('href', (s) => `#wi-${iconName(drinkLook(s.d), s.d.icon)}`);
  layers.draw();
  rescale();
}

function drawDocBadges() {
  const hidden = drinks.filter((d) => visible(d) && !onMap(d));
  const by = new Map<string, DocBadge>();
  const add = (key: string, region: string, pt: [number, number], prov?: Geo<ProvProps>) => {
    const b = by.get(key);
    if (b) b.n++; else by.set(key, { key, n: 1, x: pt[0], y: pt[1], dy: 0, prov, region });
  };
  for (const d of hidden) {
    for (const region of [d.region, ...(d.alsoIn ?? [])]) {
      const ps = (d.provinces ?? []).map((a) => provinces.find((x) => x.properties.prov_acr === a)).filter((p): p is Geo<ProvProps> => !!p && p.properties.reg_istat_code === region);
      if (ps.length) for (const p of ps) add(p.properties.prov_acr, region, path.centroid(p) as [number, number], p);
      else add('r' + region, region, regionPoint(region));
    }
  }
  docBadges = [...by.values()];
  // plakietka pod najbliższą siatką pieczątek (siatka stoi w średnim punkcie grupy, nie w środku prowincji);
  // kilka plakietek pod jedną siatką układa się jedna pod drugą
  const grids = new Map<string, { x: number; y: number; bottom: number }>();
  for (const s of spots) {
    const k = `${s.x.toFixed(2)},${s.y.toFixed(2)}`;
    const g = grids.get(k);
    if (g) g.bottom = Math.max(g.bottom, s.dy); else grids.set(k, { x: s.x, y: s.y, bottom: s.dy });
  }
  for (const b of docBadges) {
    let best: { x: number; y: number; bottom: number } | null = null, bd = 30;
    for (const g of grids.values()) { const dd = Math.hypot(g.x - b.x, g.y - b.y); if (dd < bd) { bd = dd; best = g; } }
    if (best) { b.x = best.x; b.y = best.y; best.bottom += STAMP_GAP * 0.85; b.dy = best.bottom; best.bottom -= STAMP_GAP * 0.85 - 22; }
  }
  const g = gDocs.selectAll<SVGGElement, DocBadge>('g.doc-badge')
    .data(docBadges, (b) => b.key)
    .join((enter) => {
      const m = enter.append('g').attr('class', 'doc-badge').attr('tabindex', 0).attr('role', 'button');
      m.append('rect').attr('class', 'hit').attr('height', BADGE_HIT).attr('y', -BADGE_HIT / 2);
      m.append('rect').attr('class', 'pill').attr('rx', BADGE_H / 2).attr('height', BADGE_H).attr('y', -BADGE_H / 2);
      m.append('text').attr('dy', '0.35em');
      return m;
    });
  g.select('text').text(badgeLabel);
  g.selectAll<SVGRectElement, DocBadge>('rect').attr('width', badgeW).attr('x', (b) => -badgeW(b) / 2);
  const open = (b: DocBadge) => {
    if (b.prov) return selectProvince(b.prov);
    // wina z całego regionu: panel regionu z rozwiniętą listą DOC
    selectRegion(b.region, false);
    const more = panelEl.querySelector<HTMLDetailsElement>('details.more-doc');
    if (more) { more.open = true; more.scrollIntoView({ block: 'start' }); }
  };
  g.attr('aria-label', (b) => `${b.n} more DOC ${b.n === 1 ? 'wine' : 'wines'} ${b.prov ? `in ${b.prov.properties.prov_name}` : `across ${regionName(b.region)}`}`)
    .on('mousemove', (e, b) => showTip(e, `${b.n} more DOC ${b.n === 1 ? 'wine' : 'wines'} · ${b.prov ? b.prov.properties.prov_name : regionName(b.region)}`))
    .on('mouseleave', hideTip)
    .on('click', (e, b) => { e.stopPropagation(); open(b); })
    .on('keydown', (e: KeyboardEvent, b) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(b); } });
}

/** Przy małym przybliżeniu siatki sąsiednich prowincji się stykają: plakietka, która zasłoniłaby pieczątkę
 *  albo inną plakietkę, chowa się (największe liczby mają pierwszeństwo) i wraca po przybliżeniu. */
function hideCollidingBadges(k: number) {
  const stamps = spots.map((s) => ({ x: s.x * k + s.dx, y: s.y * k + s.dy }));
  const shown: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const hidden = new Set<string>();
  for (const b of [...docBadges].sort((a, c) => c.n - a.n)) {
    const cx = b.x * k, cy = b.y * k + b.dy, w = badgeW(b) / 2;
    const box = { x0: cx - w, x1: cx + w, y0: cy - BADGE_H / 2, y1: cy + BADGE_H / 2 };
    const hitsStamp = stamps.some((s) => s.x > box.x0 - STAMP_R && s.x < box.x1 + STAMP_R && s.y > box.y0 - STAMP_R && s.y < box.y1 + STAMP_R);
    const hitsBadge = shown.some((o) => o.x0 < box.x1 + 2 && o.x1 > box.x0 - 2 && o.y0 < box.y1 + 2 && o.y1 > box.y0 - 2);
    if (hitsStamp || hitsBadge) hidden.add(b.key); else shown.push(box);
  }
  gDocs.selectAll<SVGGElement, DocBadge>('g.doc-badge').classed('doc-hidden', (b) => hidden.has(b.key));
}

/** Stały rozmiar pieczątek, etykiet i fal na ekranie niezależnie od zoomu. */
function rescale() {
  const k = state.k;
  layers.rescale(k);
  waves.attr('patternTransform', `scale(${1 / k})`);
  gLandShadow.attr('transform', `translate(${3 / k},${4 / k})`);
  gLabels.selectAll<SVGTextElement, unknown>('text').attr('transform', function () {
    const t = this as SVGTextElement;
    return `translate(${t.dataset.x},${t.dataset.y}) scale(${1 / k})`;
  });
  gStamps.selectAll<SVGGElement, Spot>('g.marker').attr('transform', (s) => `translate(${s.x},${s.y}) scale(${1 / k}) translate(${s.dx},${s.dy})`);
  gDocs.selectAll<SVGGElement, DocBadge>('g.doc-badge').attr('transform', (b) => `translate(${b.x},${b.y}) scale(${1 / k}) translate(0,${b.dy})`);
  hideCollidingBadges(k);
}

function updateLevel() {
  const detail = state.k >= PROVINCE_K;
  svg.classed('detail', detail);
}

function zoomToFeature(f: Feature, maxK = 9) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  const h = Math.max(120, height - sheet.inset());
  const k = Math.min(maxK, 0.85 / Math.max((x1 - x0) / width, (y1 - y0) / h));
  const t = zoomIdentity.translate(width / 2, h / 2).scale(Math.max(k, PROVINCE_K)).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  svg.transition().duration(750).call(zoom.transform, t);
}

function inView(f: Feature) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  const [cx, cy] = state.transform.apply([(x0 + x1) / 2, (y0 + y1) / 2]);
  return cx >= 0 && cx <= width && cy >= 0 && cy <= Math.max(120, height - sheet.inset());
}

/** Wybrany region (i regiony z alsoIn otwartego napoju) w kolorze, reszta przygaszona; prowincje otwartego napoju zaznaczone. */
function highlight() {
  const p = state.panel;
  const d = p.kind === 'drink' ? drinks.find((x) => x.id === p.id) : undefined;
  // strona szczepu: w kolorze regiony jego win
  const grapeRegs = p.kind === 'grape' ? drinks.filter((x) => x.type === 'wine' && x.grapes.some((g) => g.grape === p.id)).flatMap((x) => [x.region, ...(x.alsoIn ?? [])]) : [];
  const lit = new Set(d ? [d.region, ...(d.alsoIn ?? [])] : grapeRegs.length ? grapeRegs : state.selectedRegion ? [state.selectedRegion] : []);
  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path').classed('selected', (r) => lit.has(r.properties.reg_istat_code));
  svg.classed('focus', lit.size > 0);
  gSelected.attr('d', lit.size ? path({ type: 'FeatureCollection', features: regions.filter((r) => lit.has(r.properties.reg_istat_code)) } as any) : null);
  gProvinces.selectAll<SVGPathElement, Geo<ProvProps>>('path')
    .classed('selected', (p) => p.properties.prov_acr === state.selectedProvince)
    .classed('origin', (p) => !!d?.provinces?.includes(p.properties.prov_acr));
  gStamps.selectAll<SVGGElement, Spot>('g.marker').classed('selected', (s) => s.d.id === d?.id);
}

function setPanel(p: PanelState) {
  state.panel = p;
  const extra = p.kind === 'drink' && !isKeyDrink(drinks.find((x) => x.id === p.id)!) ? p.id : null;
  if (extra !== openExtra) { openExtra = extra; drawStamps(); }
  renderPanel(panelEl, p, { visible, onDrink: openDrink, onRegion: (c) => selectRegion(c, true), onReset: resetView, onGrape: openGrape, onCellar: showCellar, onRoute: (id) => setLayer('route', id), listPage: listPage() });
  highlight();
  syncHash();
  syncPage();
  renderListView();
}

function selectRegion(code: string, zoomIn: boolean) {
  state.selectedRegion = code;
  state.selectedProvince = null;
  sheet.raise('half');
  if (zoomIn) zoomToFeature(regionOf(code));
  setPanel({ kind: 'region', code });
}

function selectProvince(p: Geo<ProvProps>) {
  state.selectedRegion = p.properties.reg_istat_code;
  state.selectedProvince = p.properties.prov_acr;
  sheet.raise('half');
  setPanel({ kind: 'province', code: p.properties.reg_istat_code, acr: p.properties.prov_acr, name: p.properties.prov_name });
}

function openDrink(d: DrinkEntry) {
  state.selectedRegion = d.region;
  state.selectedProvince = null;
  sheet.raise('half');
  const reg = regionOf(d.region);
  if (state.k < PROVINCE_K || !inView(reg)) zoomToFeature(reg);
  setPanel({ kind: 'drink', id: d.id });
}

function openGrape(id: string) {
  state.selectedRegion = null;
  state.selectedProvince = null;
  sheet.raise('half');
  if (state.k > 1.01) svg.transition().duration(750).call(zoom.transform, zoomIdentity);
  setPanel({ kind: 'grape', id });
}

function showCellar(code?: string) {
  openCellar(code, { onDrink: openDrink, onRegion: (c) => { if (viewPrefs.view === 'list') setView('map', false); selectRegion(c, true); }, onClose: () => syncHash() });
}

function showBoard(id: string, extra?: string, asGrape = false) {
  // trzeci człon adresu to napój („Go deeper”) albo szczep (#explainer/grape-family/<szczep>); plansza sama sprawdza, czy zna szczep
  const d = extra && !asGrape ? drinks.find((x) => x.id === extra) : undefined;
  const grapeId = !d && extra ? extra : undefined;
  if (cellarOpen()) closeCellar();
  if (d && !(state.panel.kind === 'drink' && state.panel.id === d.id)) openDrink(d);
  else if (!panelEl.innerHTML.trim()) setPanel({ kind: 'intro' }); // wejście prosto pod adres planszy
  void openBoard(id, {
    drinkId: d?.id,
    grapeId,
    openBoard: (bid, gid) => showBoard(bid, gid, true),
    openDrink: (x) => { const e = drinks.find((y) => y.id === x); if (e) openDrink(e); },
    onClose: () => syncHash(),
  }).then((ok) => {
    if (!ok) { setPanel({ kind: 'intro' }); return; }
    setHash(`#explainer/${id}${d ? `/${encodeURIComponent(d.id)}` : grapeId ? `/${encodeURIComponent(grapeId)}` : ''}`);
  });
}

// ---------- warstwy mapy (krok 9): Areas · Cellar · Routes ----------
const layers = createDrinkLayers(svg, gLayer, {
  path,
  regions: () => regions,
  pointOf: (id) => { const s = allSpots.find((x) => x.d.id === id && x.region === x.d.region); return s ? [s.x, s.y] : null; },
  onCellar: (code) => showCellar(code),
  onDrink: (id) => openDrink(drinks.find((d) => d.id === id)!),
});
function setLayer(l: Layer, routeId = '') {
  layers.set(l, routeId);
  viewBar.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layer === l)));
  // trasa i postęp biegną przez cały kraj: wracamy do widoku Włoch
  if (l !== 'areas' && state.k > 1.01) svg.transition().duration(600).call(zoom.transform, zoomIdentity);
  if (l === 'route') { state.selectedRegion = null; state.selectedProvince = null; sheet.raise('half'); setPanel(routeId ? { kind: 'route', id: routeId } : { kind: 'routes' }); }
  else if (state.panel.kind === 'routes' || state.panel.kind === 'route') setPanel({ kind: 'intro' });
  else syncHash();
}
viewBar.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-layer]');
  if (b && isLayer(b.dataset.layer)) setLayer(b.dataset.layer);
});

function resetView() {
  if (layers.layer === 'route') { layers.set('areas'); viewBar.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layer === 'areas'))); }
  state.selectedRegion = null;
  state.selectedProvince = null;
  if (isPhone()) sheet.set('half');
  svg.transition().duration(750).call(zoom.transform, zoomIdentity);
  setPanel({ kind: 'intro' });
}

// ---------- filtr: style win i rodzaje innych napojów (PLAN-WINA U3–U4) ----------
const nLook = (l: DrinkLook) => drinks.filter((d) => drinkLook(d) === l).length;
const chip = (l: DrinkLook) => `<button type="button" class="chip" data-look="${l}" style="${wineVars(l)}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#wi-${l}"/></svg>${lookName(l).split(' (')[0]} <small>${nLook(l)}</small></button>`;
filterBar.innerHTML = `<button type="button" class="filters-toggle" aria-expanded="false" aria-controls="drink-filters-panel" aria-label="Filters"><span class="ft-label">Filters</span><span id="filters-count"></span></button>
  <div class="filters-panel" id="drink-filters-panel">
    <p class="drawer-title">Wine <button type="button" class="filters-reset" data-only="wine">Only wine</button></p>
    <div class="filters" role="group" aria-label="Wine styles">${WINE_LOOKS.map(chip).join('')}</div>
    <p class="drawer-title">Other drinks <button type="button" class="filters-reset" data-only="spirit">Only these</button></p>
    <div class="filters" role="group" aria-label="Other drinks">${SPIRIT_LOOKS.map(chip).join('')}</div>
    <p class="filters-foot"><button type="button" class="filters-reset" data-show-all hidden>Show all</button></p>
  </div>`;
const filtersToggle = filterBar.querySelector<HTMLButtonElement>('.filters-toggle')!;
function setFiltersOpen(open: boolean) {
  filterBar.classList.toggle('open', open);
  document.body.classList.toggle('filters-open', open);
  // telefon: szuflada od przycisku w dół do dolnego paska (jak w src/main.ts)
  if (open) {
    const top = Math.round(filtersToggle.getBoundingClientRect().bottom + 8);
    filterBar.style.setProperty('--drawer-top', `${top}px`);
    filterBar.style.setProperty('--drawer-h', `${Math.max(200, innerHeight - top - (document.getElementById('tabbar')?.offsetHeight ?? 0))}px`);
  }
  filtersToggle.setAttribute('aria-expanded', String(open));
}
filtersToggle.onclick = (e) => { e.stopPropagation(); setFiltersOpen(!filterBar.classList.contains('open')); };
document.addEventListener('click', (e) => {
  if (filterBar.classList.contains('open') && !(e.target as Element).closest('.drink-filters')) setFiltersOpen(false);
});
// kliknięcia w okienku nie docierają do mapy (kliknięcie w mapę wraca do widoku Włoch)
filterBar.addEventListener('click', (e) => e.stopPropagation());
/** Stan przycisków bez przerysowania okienka (przerysowanie zamknęłoby je pod palcem). */
function syncFilters() {
  const all = state.activeLooks.size === ALL_LOOKS.length;
  filterBar.querySelectorAll<HTMLButtonElement>('[data-look]').forEach((b) => b.setAttribute('aria-pressed', String(state.activeLooks.has(b.dataset.look as DrinkLook))));
  filterBar.querySelector('#filters-count')!.textContent = all ? '' : `${drinks.filter(visible).length}/${drinks.length}`;
  filterBar.querySelector<HTMLElement>('[data-show-all]')!.hidden = all;
}
function applyFilters(looks: Set<DrinkLook>) {
  state.activeLooks = looks.size ? looks : new Set(ALL_LOOKS);
  syncFilters();
  drawStamps();
  setPanel(state.panel);
}
filterBar.querySelectorAll<HTMLButtonElement>('[data-look]').forEach((b) => (b.onclick = () => {
  const l = b.dataset.look as DrinkLook, next = new Set(state.activeLooks);
  // pierwsze kliknięcie przy wszystkich włączonych pokazuje tylko ten styl; potem przełącza
  if (next.size === ALL_LOOKS.length) applyFilters(new Set([l]));
  else { if (next.has(l)) next.delete(l); else next.add(l); applyFilters(next); }
}));
filterBar.querySelectorAll<HTMLButtonElement>('[data-only]').forEach((b) => (b.onclick = () => applyFilters(new Set(b.dataset.only === 'wine' ? WINE_LOOKS : SPIRIT_LOOKS))));
filterBar.querySelector<HTMLButtonElement>('[data-show-all]')!.onclick = () => applyFilters(new Set(ALL_LOOKS));

// ---------- adresy: #drink/<id> (i stary #wine/<id>), #region/<kod> ----------
const setHash = (h: string) => { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
function syncHash() {
  if (boardOpen()) return; // otwarta plansza trzyma swój adres #explainer/…; po zamknięciu wracamy do adresu panelu
  const p = state.panel;
  setHash(p.kind === 'drink' ? `#drink/${p.id}` : p.kind === 'grape' ? `#grape/${p.id}` : p.kind === 'region' || p.kind === 'province' ? `#region/${p.code}`
    : p.kind === 'route' ? `#route/${p.id}` : p.kind === 'routes' ? '#routes' : layers.layer === 'cellar' ? '#map/cellar' : '');
}
function route(hash = location.hash) {
  const [kind, arg, extra] = decodeURIComponent(hash.replace(/^#/, '')).split('/');
  // plansze (krok 10): #explainer/<id> albo #explainer/<id>/<napój> („Go deeper”: karta napoju zostaje pod planszą)
  if (kind === 'explainer') return showBoard(arg, extra);
  if (boardOpen()) closeBoard(false);
  if (kind === 'cellar') { if (state.panel.kind === 'intro' && !cellarOpen()) setPanel({ kind: 'intro' }); return showCellar(arg); }
  if (cellarOpen()) closeCellar();
  const d = (kind === 'drink' || kind === 'wine') && drinks.find((x) => x.id === arg);
  if (d) return openDrink(d);
  if (kind === 'grape' && drinks.some((x) => x.type === 'wine' && x.grapes.some((g) => g.grape === arg))) return openGrape(arg);
  if (kind === 'routes') return setLayer('route');
  if (kind === 'route' && isRoute(arg)) return setLayer('route', arg);
  if (kind === 'map' && isLayer(arg) && arg !== 'route') { setPanel({ kind: 'intro' }); return setLayer(arg); }
  if (kind === 'region' && regions.some((r) => r.properties.reg_istat_code === arg)) return selectRegion(arg, true);
  setPanel({ kind: 'intro' });
}

// ---------- widok listy (osobne ustawienia od strony dań) ----------
const VIEW_KEY = 'flavours-of-italy:drinks-view:v1';
const listEl = document.getElementById('list-view')!;
const viewPrefs = (() => {
  try { const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}'); return { view: v.view === 'list' ? 'list' : 'map', groupBy: isGroupBy(v.groupBy) ? v.groupBy : 'region' } as { view: 'map' | 'list'; groupBy: GroupBy }; }
  catch { return { view: 'map' as const, groupBy: 'region' as GroupBy }; }
})();
const saveViewPrefs = () => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(viewPrefs)); } catch { /* bez zapisu */ } };
function renderListView() {
  if (viewPrefs.view !== 'list') return;
  renderList(listEl, {
    visible,
    filtered: state.activeLooks.size < ALL_LOOKS.length,
    selectedId: state.panel.kind === 'drink' ? state.panel.id : null,
    groupBy: viewPrefs.groupBy,
    onGroupBy: (g) => { viewPrefs.groupBy = g; saveViewPrefs(); listEl.scrollTop = 0; renderListView(); },
    onDrink: openDrink,
  });
  listEl.querySelector('.lv-controls')?.append(filterBar);
}
function setView(v: 'map' | 'list', save = true) {
  viewPrefs.view = v;
  if (save) saveViewPrefs();
  wrap.classList.toggle('listing', v === 'list');
  listEl.hidden = v !== 'list';
  if (v === 'map') viewBar.append(filterBar);
  // telefon: strona szczepu otwarta z mapy zasłoniłaby listę, więc przy przejściu do listy wracamy do startu
  if (v === 'list' && isPhone() && state.panel.kind === 'grape') state.panel = { kind: 'intro' };
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  setPanel(state.panel);
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-view]');
  if (b) setView(b.dataset.view as 'map' | 'list');
});
/** Telefon w widoku listy: otwarta karta to osobna strona na cały ekran (jak u dań). */
function listPage() { return viewPrefs.view === 'list' && isPhone(); }
function syncPage() {
  const page = listPage() && (state.panel.kind === 'drink' || state.panel.kind === 'grape');
  document.body.classList.toggle('view-list', viewPrefs.view === 'list');
  document.body.classList.toggle('dish-page', page);
  sheet.lock(page);
}
matchMedia('(max-width: 800px)').addEventListener('change', () => setPanel(state.panel));

// region z wyszukiwarki pokazujemy na mapie, także gdy otwarta jest lista
initSearch({ onDrink: openDrink, onGrape: openGrape, onRegion: (c) => { if (viewPrefs.view === 'list') setView('map', false); selectRegion(c, true); } });

// licznik Cellar book w nagłówku i dolnym pasku; zmiana znaczników odświeża kartę, listę i otwartą książkę
const syncCount = () => document.querySelectorAll('[data-cellar-count]').forEach((b) => (b.textContent = cellarCount()));
onProgressChange(() => { syncCount(); refreshMarks(panelEl); renderListView(); refreshCellar(); layers.draw(); if (state.panel.kind === 'route') setPanel(state.panel); });
syncCount();

// ---------- Explore w nagłówku i w dolnym pasku (krok 10): lista plansz z src/wine/explainers/menu.ts ----------
const exploreMenu = document.getElementById('explore-menu') as HTMLDetailsElement;
const exploreTab = document.querySelector<HTMLButtonElement>('[data-tab-explore]')!;
document.getElementById('explore-pop')!.innerHTML = `<p class="xm-head">Boards and diagrams</p>${boards().map((b) =>
  `<a class="ql-item xm-item" href="#explainer/${b.id}"><span class="xm-glyph" aria-hidden="true">${b.glyph}</span><span class="xm-text">${b.title}<small>${b.sub}</small></span></a>`).join('')}`;
exploreTab.onclick = () => { exploreMenu.open = !exploreMenu.open; };
exploreMenu.addEventListener('toggle', () => exploreTab.setAttribute('aria-expanded', String(exploreMenu.open)));
// wybór planszy albo kliknięcie obok zamyka menu
document.addEventListener('click', (e) => {
  const t = e.target as Element;
  if (!exploreMenu.open || t.closest('[data-tab-explore]')) return;
  if (!exploreMenu.contains(t) || t.closest('.xm-item')) exploreMenu.open = false;
});

homeBtn.onclick = resetView;
svg.on('click', () => { if (state.panel.kind !== 'intro') resetView(); });
window.addEventListener('hashchange', () => route());
let resizeTimer = 0;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(render, 150); });

syncFilters();
render();
wrap.classList.toggle('listing', viewPrefs.view === 'list');
listEl.hidden = viewPrefs.view !== 'list';
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === viewPrefs.view)));
route();
// pieczątki stoją w środkach prowincji, a granice prowincji dochodzą później niż mapa: po wczytaniu rysujemy je jeszcze raz
provincesReady.then(() => { drawProvinces(); drawStamps(); highlight(); });
