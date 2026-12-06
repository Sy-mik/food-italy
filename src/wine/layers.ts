// Warstwy mapy napojów (docs/PLAN-WINA.md krok 9), według wzoru src/map-layers.ts, ale osobno, bo tamten moduł importuje dania.
// Areas (domyślna): mapa z kroku 5. Cellar: wypełnienie regionu według postępu w kanonie, etykiety „x/5” w regionach
// z czymś spróbowanym. Route: numerki i linia jednej trasy (src/wine/routes.ts), reszta regionów przygaszona.
// Harvest (kalendarz winobrania) czeka na źródła dat. Klasy CSS wspólne z warstwami strony dań (style.css).
import type { Selection } from 'd3-selection';
import type { GeoPath } from 'd3-geo';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { regionName } from '../strings';
import { drinks } from './data';
import { ROUTES } from './routes';
import { canonOf, markOf, tally } from './progress';
import { wineVars } from './stamp';
import { drinkLook } from './data';

export type Layer = 'areas' | 'cellar' | 'route';
export const LAYERS: { id: Layer; label: string }[] = [
  { id: 'areas', label: 'Areas' },
  { id: 'cellar', label: 'Cellar' },
  { id: 'route', label: 'Routes' },
];
export const isLayer = (v: unknown): v is Layer => LAYERS.some((l) => l.id === v);
export const isRoute = (v: unknown) => ROUTES.some((r) => r.id === v);

type RegionGeo = Feature<Polygon | MultiPolygon, { reg_istat_code: string }>;
type Chip = { code: string; x: number; y: number; tried: number; total: number };
type Step = { id: string; n: number; x: number; y: number; dx: number; dy: number; style: string; name: string };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function createDrinkLayers(
  svg: Selection<SVGSVGElement, unknown, HTMLElement, unknown>,
  group: Selection<SVGGElement, unknown, HTMLElement, unknown>,
  opts: {
    path: GeoPath;
    regions: () => RegionGeo[];
    /** Punkt napoju w jego regionie głównym (ten sam, co pieczątka), w układzie mapy. */
    pointOf: (id: string) => [number, number] | null;
    onCellar: (code: string) => void;
    onDrink: (id: string) => void;
  },
) {
  let layer: Layer = 'areas';
  let routeId = '';
  let k = 1;

  const total = (code: string) => canonOf(code).length;
  const tried = (code: string) => tally(canonOf(code)).tried;

  function chips(): Chip[] {
    return opts.regions().filter((r) => tried(r.properties.reg_istat_code) > 0).map((r) => {
      const code = r.properties.reg_istat_code;
      const [x, y] = opts.path.centroid(r);
      return { code, x, y, tried: tried(code), total: total(code) };
    });
  }

  function steps(): Step[] {
    const r = ROUTES.find((x) => x.id === routeId);
    if (!r) return [];
    // dwa wina w tym samym punkcie (np. Barolo i Barbaresco w prowincji Cuneo): drugi numerek obok, jak w nitkach dań
    const used: string[] = [];
    return r.wines.flatMap((id, i) => {
      const d = drinks.find((x) => x.id === id), p = opts.pointOf(id);
      if (!d || !p) return [];
      const key = `${Math.round(p[0])},${Math.round(p[1])}`, dup = used.filter((u) => u === key).length;
      used.push(key);
      return [{ id, n: i + 1, x: p[0], y: p[1], dx: dup * 24, dy: dup * -6, style: wineVars(drinkLook(d)), name: d.name.it }];
    });
  }

  function draw() {
    svg.classed('layer-passport', layer === 'cellar').classed('layer-thread', layer === 'route');
    group.selectAll('*').remove();
    const route = ROUTES.find((x) => x.id === routeId);
    const on = new Set(layer === 'route' && route ? route.wines.map((id) => drinks.find((d) => d.id === id)?.region) : []);
    svg.selectAll<SVGPathElement, RegionGeo>('path.region')
      .classed('thread-on', (d) => on.has(d.properties.reg_istat_code))
      .style('--pp', (d) => (layer === 'cellar' ? String(total(d.properties.reg_istat_code) ? tried(d.properties.reg_istat_code) / total(d.properties.reg_istat_code) : 0) : null));
    if (layer === 'cellar') {
      const g = group.selectAll<SVGGElement, Chip>('g.layer-chip').data(chips(), (c) => c.code).join('g')
        .attr('class', 'layer-chip stamped').attr('tabindex', 0).attr('role', 'button')
        .attr('aria-label', (c) => `${regionName(c.code)}: ${c.tried} of ${c.total} tried. Open in your cellar book`)
        .html((c) => `<title>${esc(regionName(c.code))} · ${c.tried} of ${c.total} tried</title><rect x="-21" y="-10" width="42" height="20" rx="3"/><text y="4.5">✦ ${c.tried}/${c.total}</text>`);
      g.on('click', (e: Event, c) => { e.stopPropagation(); opts.onCellar(c.code); })
        .on('keydown', (e: KeyboardEvent, c) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opts.onCellar(c.code); } });
    } else if (layer === 'route') {
      const st = steps();
      if (st.length) group.append('path').attr('class', 'layer-thread-line').attr('d', `M${st.map((s) => `${s.x},${s.y}`).join('L')}`);
      const g = group.selectAll<SVGGElement, Step>('g.layer-step').data(st, (s) => s.id).join('g')
        .attr('class', (s) => `layer-step${markOf(s.id) === 'tried' ? ' seen' : ''}`).attr('tabindex', 0).attr('role', 'button')
        .attr('style', (s) => s.style)
        .attr('aria-label', (s) => `${s.n}. ${s.name}${markOf(s.id) === 'tried' ? ', tried' : ''}`)
        .html((s) => `<title>${s.n}. ${esc(s.name)}</title><g transform="translate(${s.dx},${s.dy})"><circle r="12"/><text y="4.5">${s.n}</text></g>`);
      g.on('click', (e: Event, s) => { e.stopPropagation(); opts.onDrink(s.id); })
        .on('keydown', (e: KeyboardEvent, s) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opts.onDrink(s.id); } });
    }
    rescale(k);
  }

  function rescale(nk: number) {
    k = nk;
    group.selectAll<SVGGElement, { x: number; y: number }>(':scope > g').attr('transform', (p) => `translate(${p.x},${p.y}) scale(${1 / k})`);
  }

  return {
    get layer() { return layer; },
    get route() { return routeId; },
    /** Tekst dymka regionu w bieżącej warstwie. */
    tip(code: string, fallback: string) {
      return layer === 'cellar' ? `${regionName(code)} · ${tried(code)} of ${total(code)} in the cellar book` : fallback;
    },
    set(l: Layer, route = '') { layer = l; routeId = l === 'route' ? route : ''; draw(); },
    draw,
    rescale,
  };
}
