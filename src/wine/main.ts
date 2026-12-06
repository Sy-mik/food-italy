// Strona napojów (docs/PLAN-WINA.md, krok 1; docs/PLAN-NAPOJE.md, krok N1): szkielet. Rysuje mapę regionów ze wspólnych modułów (src/map/geo.ts)
// i panel startowy. Mapa win, karta wina, lista i wyszukiwarka dochodzą w krokach 5–6.
// Ta strona nie importuje niczego, co wczytuje dania (src/data.ts).
import '../tokens.css';
import '../style.css';
import './wine.css';
import { geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { createInterior, createProjection, loadRegions, type Geo, type RegionProps } from '../map/geo';
import { createSheet, isPhone } from '../bottom-sheet';
import { regionName } from '../strings';
import { SPIRIT_KINDS, WINE_STYLES, type SpiritKind, type WineStyle } from './styles';
import { lookName, styleName, wineStamp, wineVars } from './stamp';

const svg = select<SVGSVGElement, unknown>('#map');
const wrap = document.getElementById('map-wrap')!;
const tooltip = document.getElementById('tooltip')!;
const panelEl = document.getElementById('panel')!;
const sheet = createSheet(document.getElementById('sheet')!, document.getElementById('sheet-handle')!, panelEl, document.querySelector('.topbar')!);
if (isPhone()) sheet.set('half');

panelEl.innerHTML = `<h2>Drinks are coming</h2>
  <p class="lede">This tab will map Italian wines and other drinks (grappa, vermouth, liqueurs and classic aperitivi) the way the Food tab maps dishes: region by region, with what they are made from and the dishes each one goes with.</p>
  <p><a class="wine-link" href="${import.meta.env.BASE_URL}">Back to the food map</a></p>
  <section class="wine-styles"><h3>Wine styles</h3>
    <ul>${(Object.keys(WINE_STYLES) as WineStyle[]).map((st) => `<li>${wineStamp(st, 44)}<span class="ws-chip" style="${wineVars(st)}">${styleName(st)}</span></li>`).join('')}</ul>
  </section>
  <section class="wine-styles"><h3>Other drinks</h3>
    <ul>${(Object.keys(SPIRIT_KINDS) as SpiritKind[]).map((k) => `<li>${wineStamp(k, 44)}<span class="ws-chip" style="${wineVars(k)}">${lookName(k)}</span></li>`).join('')}</ul>
  </section>`;

const { regions, borders, landTint } = await loadRegions();
const projection = createProjection();
const interior = createInterior(projection);
const path = geoPath(projection);

// ---------- warstwy SVG (te same klasy co na stronie dań, więc ten sam wygląd) ----------
const defs = svg.append('defs');
const waves = defs.append('pattern').attr('id', 'waves').attr('patternUnits', 'userSpaceOnUse').attr('width', 26).attr('height', 12);
waves.append('path').attr('d', 'M0 8q6.5-6 13 0t13 0').attr('fill', 'none').attr('stroke', 'var(--sea-wave)').attr('stroke-width', 1.2);
const viewport = svg.append('g').attr('class', 'viewport');
const gSea = viewport.append('rect').attr('class', 'sea').attr('fill', 'url(#waves)');
const gLandShadow = viewport.append('path').attr('class', 'land-shadow').attr('transform', 'translate(3,4)');
const gRegions = viewport.append('g').attr('class', 'regions');
const gRegBorders = viewport.append('path').attr('class', 'reg-borders');
const gLabels = viewport.append('g').attr('class', 'labels');

function showTip(e: MouseEvent, text: string) {
  const r = wrap.getBoundingClientRect();
  tooltip.textContent = text;
  tooltip.hidden = false;
  tooltip.style.left = `${e.clientX - r.left + 12}px`;
  tooltip.style.top = `${e.clientY - r.top + 12}px`;
}

function render() {
  const width = wrap.clientWidth;
  const height = wrap.clientHeight;
  svg.attr('viewBox', `0 0 ${width} ${height}`);
  const pad = Math.min(width, height) * 0.05;
  const phone = isPhone();
  const padX = phone ? Math.max(pad, 44) : pad;
  // na telefonie dół mapy zasłania karta panelu, więc Włochy mieszczą się nad nią
  projection.fitExtent([[padX, pad], [width - padX, height - pad - sheet.inset(sheet.state === 'full' ? 'half' : sheet.state)]], { type: 'FeatureCollection', features: regions });
  interior.clear();

  gSea.attr('x', -width * 2).attr('y', -height * 2).attr('width', width * 5).attr('height', height * 5);
  gLandShadow.attr('d', path({ type: 'FeatureCollection', features: regions } as any));
  gRegions.selectAll<SVGPathElement, Geo<RegionProps>>('path')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('path')
    .attr('class', 'region')
    .attr('fill', (_, i) => `var(--land-${landTint[i]})`)
    .attr('d', path)
    .on('mousemove', (e, d) => showTip(e, regionName(d.properties.reg_istat_code)))
    .on('mouseleave', () => { tooltip.hidden = true; });
  gRegBorders.attr('d', path(borders));
  gLabels.selectAll<SVGTextElement, Geo<RegionProps>>('text')
    .data(regions, (d) => d.properties.reg_istat_code)
    .join('text')
    .attr('class', 'region-label')
    .text((d) => regionName(d.properties.reg_istat_code))
    .attr('transform', (d) => { const [x, y] = interior('r' + d.properties.reg_istat_code, d); return `translate(${x},${y + 4})`; });
}

render();
let resizeTimer = 0;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(render, 120); });
