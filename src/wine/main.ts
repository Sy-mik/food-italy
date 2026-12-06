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
import { drinks, drinkKind, drinkLook, drinksByRegion, type DrinkEntry } from './data';
import { DRINK_KINDS, type DrinkKind } from './styles';
import { ICONS, iconName, lookName, wineVars } from './stamp';
import { placeDrinks, type Spot } from './place';
import { renderPanel, type PanelState } from './panel';

/** Powyżej tej skali widać prowincje i pieczątki napojów (jak PROVINCE_K na stronie dań). */
const PROVINCE_K = 2.2;
const MAX_K = 40;
const STAMP_R = 13;

const svg = select<SVGSVGElement, unknown>('#map');
const wrap = document.getElementById('map-wrap')!;
const tooltip = document.getElementById('tooltip')!;
const panelEl = document.getElementById('panel')!;
const sheet = createSheet(document.getElementById('sheet')!, document.getElementById('sheet-handle')!, panelEl, document.querySelector('.topbar')!);
if (isPhone()) sheet.set('half');

const state = {
  k: 1,
  transform: zoomIdentity as ZoomTransform,
  activeKinds: new Set<DrinkKind>(Object.keys(DRINK_KINDS) as DrinkKind[]),
  panel: { kind: 'intro' } as PanelState,
  selectedRegion: null as string | null,
  selectedProvince: null as string | null,
};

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

// filtr rodzajów nad mapą
const filterBar = document.createElement('div');
filterBar.className = 'drink-filters';
filterBar.setAttribute('role', 'group');
filterBar.setAttribute('aria-label', 'Show kinds of drink');
wrap.append(filterBar);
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
    .on('mousemove', (e, d) => { const c = d.properties.reg_istat_code; showTip(e, `${regionName(c)} · ${countIn(c)} drinks`); })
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

const countIn = (code: string) => drinksByRegion(code).filter((d) => state.activeKinds.has(drinkKind(d))).length;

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
function drawStamps() {
  const list = drinks.filter((d) => state.activeKinds.has(drinkKind(d)));
  spots = placeDrinks(list, {
    project: (p) => projection(p) as [number, number] | null,
    provinceCentroid: (acr) => { const p = provinces.find((x) => x.properties.prov_acr === acr); return p ? (path.centroid(p) as [number, number]) : null; },
    provinceRegion: (acr) => provinces.find((x) => x.properties.prov_acr === acr)?.properties.reg_istat_code,
    regionPoint,
  });
  const g = gStamps.selectAll<SVGGElement, Spot>('g.marker')
    .data(spots, (s) => `${s.d.id}@${s.region}`)
    .join((enter) => {
      const m = enter.append('g').attr('class', 'marker').attr('tabindex', 0).attr('role', 'button');
      const inner = m.append('g').attr('class', 'marker-inner');
      inner.append('circle').attr('class', 'stamp-shadow').attr('r', STAMP_R).attr('cx', 1.5).attr('cy', 2);
      inner.append('circle').attr('class', 'ring').attr('r', STAMP_R);
      inner.append('circle').attr('class', 'stamp-inner').attr('r', STAMP_R - 3.5);
      inner.append('use').attr('x', -8.5).attr('y', -8.5).attr('width', 17).attr('height', 17);
      return m;
    });
  g.attr('style', (s) => wineVars(drinkLook(s.d)))
    .attr('aria-label', (s) => `${s.d.name.it}, ${lookName(drinkLook(s.d))}`)
    .on('mousemove', (e, s) => showTip(e, `${s.d.name.it} · ${lookName(drinkLook(s.d))}`))
    .on('mouseleave', hideTip)
    .on('click', (e, s) => { e.stopPropagation(); openDrink(s.d); })
    .on('keydown', (e: KeyboardEvent, s) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrink(s.d); } });
  g.select('use').attr('href', (s) => `#wi-${iconName(drinkLook(s.d), s.d.icon)}`);
  rescale();
}

/** Stały rozmiar pieczątek, etykiet i fal na ekranie niezależnie od zoomu. */
function rescale() {
  const k = state.k;
  waves.attr('patternTransform', `scale(${1 / k})`);
  gLandShadow.attr('transform', `translate(${3 / k},${4 / k})`);
  gLabels.selectAll<SVGTextElement, unknown>('text').attr('transform', function () {
    const t = this as SVGTextElement;
    return `translate(${t.dataset.x},${t.dataset.y}) scale(${1 / k})`;
  });
  gStamps.selectAll<SVGGElement, Spot>('g.marker').attr('transform', (s) => `translate(${s.x},${s.y}) scale(${1 / k}) translate(${s.dx},${s.dy})`);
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
  const d = state.panel.kind === 'drink' ? drinks.find((x) => x.id === (state.panel as { id: string }).id) : undefined;
  const lit = new Set(d ? [d.region, ...(d.alsoIn ?? [])] : state.selectedRegion ? [state.selectedRegion] : []);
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
  renderPanel(panelEl, p, { activeKinds: state.activeKinds, onDrink: openDrink, onRegion: (c) => selectRegion(c, true), onReset: resetView });
  highlight();
  syncHash();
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

function resetView() {
  state.selectedRegion = null;
  state.selectedProvince = null;
  if (isPhone()) sheet.set('half');
  svg.transition().duration(750).call(zoom.transform, zoomIdentity);
  setPanel({ kind: 'intro' });
}

// ---------- filtr rodzajów ----------
function renderFilters() {
  const all = Object.keys(DRINK_KINDS) as DrinkKind[];
  filterBar.innerHTML = all.map((k) => `<button type="button" class="kind-chip" data-kind="${k}" aria-pressed="${state.activeKinds.has(k)}" style="${k === 'wine' ? wineVars('red') : wineVars(k)}">${DRINK_KINDS[k]}</button>`).join('');
  filterBar.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.kind as DrinkKind;
    // pierwsze kliknięcie przy wszystkich włączonych pokazuje tylko ten rodzaj; potem przełącza
    if (state.activeKinds.size === all.length) state.activeKinds = new Set([k]);
    else if (state.activeKinds.has(k)) { state.activeKinds.delete(k); if (!state.activeKinds.size) state.activeKinds = new Set(all); }
    else state.activeKinds.add(k);
    renderFilters();
    drawStamps();
    highlight();
    setPanel(state.panel);
  }));
}

// ---------- adresy: #drink/<id> (i stary #wine/<id>), #region/<kod> ----------
const setHash = (h: string) => { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); };
function syncHash() {
  const p = state.panel;
  setHash(p.kind === 'drink' ? `#drink/${p.id}` : p.kind === 'region' || p.kind === 'province' ? `#region/${p.code}` : '');
}
function route(hash = location.hash) {
  const [kind, arg] = decodeURIComponent(hash.replace(/^#/, '')).split('/');
  const d = (kind === 'drink' || kind === 'wine') && drinks.find((x) => x.id === arg);
  if (d) return openDrink(d);
  if (kind === 'region' && regions.some((r) => r.properties.reg_istat_code === arg)) return selectRegion(arg, true);
  setPanel({ kind: 'intro' });
}

homeBtn.onclick = resetView;
svg.on('click', () => { if (state.panel.kind !== 'intro') resetView(); });
window.addEventListener('hashchange', () => route());
let resizeTimer = 0;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(render, 150); });

renderFilters();
render();
route();
// pieczątki stoją w środkach prowincji, a granice prowincji dochodzą później niż mapa: po wczytaniu rysujemy je jeszcze raz
provincesReady.then(() => { drawProvinces(); drawStamps(); highlight(); });
