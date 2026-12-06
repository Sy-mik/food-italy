// Warstwy (soczewki) mapy kraju: Capitals (domyślna, mapa jak dotąd) · This month · Your passport (docs/PLAN-UX.md, krok 6).
// Moduł rysuje tylko swoją grupę SVG i ustawia klasę `layer-…` na <svg>; resztę (kliknięcia regionów, adres) spina main.ts.
import type { Selection } from 'd3-selection';
import type { GeoPath } from 'd3-geo';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { dishes, dishesByRegion } from './data';
import { regionName } from './strings';
import { KINDS } from './explainers/seasons/data';
import { GLYPH } from './explainers/seasons/glyphs';
import { seasonNow, today } from './explainers/seasons/now';
import { canon, triedIn } from './passport/rules';

export type Layer = 'capitals' | 'this-month' | 'passport';
export const LAYERS: { id: Layer; label: string }[] = [
  { id: 'capitals', label: 'Capitals' },
  { id: 'this-month', label: 'This month' },
  { id: 'passport', label: 'Your passport' },
];
export const isLayer = (v: unknown): v is Layer => LAYERS.some((l) => l.id === v);

type RegionGeo = Feature<Polygon | MultiPolygon, { reg_istat_code: string }>;
type Pin = { key: string; x: number; y: number; glyph: string; hex: string; title: string };
type Chip = { code: string; x: number; y: number; tried: number; total: number };

const SAGRA_RED = '#b8321f', FEAST_RED = '#6e2a22';
const known = new Set(dishes.map((d) => d.id));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function createMapLayers(
  svg: Selection<SVGSVGElement, unknown, HTMLElement, unknown>,
  group: Selection<SVGGElement, unknown, HTMLElement, unknown>,
  opts: {
    projection: (p: [number, number]) => [number, number] | null;
    path: GeoPath;
    regions: () => RegionGeo[];
    onSeasons: (trigger: HTMLElement) => void;
    onPassport: (code: string, trigger: HTMLElement) => void;
  },
) {
  let layer: Layer = 'capitals';
  let k = 1;

  /** Wszystko, co teraz jest w sezonie, z dzisiejszego wyboru seasonNow (bez limitów panelu). */
  function pins(): Pin[] {
    const n = seasonNow(today(), { produce: 99, sagre: 99, knownDish: (id) => known.has(id) });
    const out: Pin[] = [];
    const at = (key: string, lonlat: [number, number], glyph: string, hex: string, title: string) => {
      const p = opts.projection(lonlat);
      if (p) out.push({ key, x: p[0], y: p[1], glyph, hex, title });
    };
    n.produce.forEach((p) => at(`p-${p.id}`, p.at, p.glyph, KINDS[p.kind].hex, `${p.name} · ${p.place}`));
    n.feasts.forEach((f) => at(`f-${f.id}`, f.at, 'star', FEAST_RED, `${f.name} · ${f.when}`));
    n.sagre.forEach(({ s }) => at(`s-${s.id}`, s.at, 'flag', SAGRA_RED, `${s.name} · ${s.town}`));
    return out;
  }

  /** Etykieta tylko w regionach z pieczątką: 20 etykiet „0/10” zasłania małą mapę (telefon). Resztę mówi wypełnienie i dymek. */
  function chips(): Chip[] {
    return opts.regions().filter((r) => triedIn(r.properties.reg_istat_code).length > 0).map((r) => {
      const code = r.properties.reg_istat_code;
      const [x, y] = opts.path.centroid(r);
      return { code, x, y, tried: triedIn(code).length, total: canon(dishesByRegion(code)).length };
    });
  }

  function draw() {
    svg.classed('layer-this-month', layer === 'this-month').classed('layer-passport', layer === 'passport');
    group.selectAll('*').remove();
    // wypełnienie regionów wg postępu (CSS: #map.layer-passport .region); poza warstwą zmienna nie działa
    svg.selectAll<SVGPathElement, RegionGeo>('path.region').style('--pp', (d) => {
      if (layer !== 'passport') return null;
      const total = canon(dishesByRegion(d.properties.reg_istat_code)).length;
      return String(total ? triedIn(d.properties.reg_istat_code).length / total : 0);
    });
    if (layer === 'this-month') {
      const g = group.selectAll<SVGGElement, Pin>('g.layer-pin').data(pins(), (p) => p.key).join('g')
        .attr('class', 'layer-pin').attr('tabindex', 0).attr('role', 'button')
        .attr('aria-label', (p) => `${p.title}. Open the seasons calendar`)
        .html((p) => `<title>${esc(p.title)}</title><circle r="11" fill="${p.hex}" stroke="var(--ink)" stroke-width="1.5"/><g transform="scale(1.1)">${GLYPH[p.glyph] ?? ''}</g>`);
      const open = function (this: SVGGElement, e: Event) { e.stopPropagation(); opts.onSeasons(this as unknown as HTMLElement); };
      g.on('click', open).on('keydown', function (e: KeyboardEvent) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open.call(this, e); } });
    } else if (layer === 'passport') {
      const g = group.selectAll<SVGGElement, Chip>('g.layer-chip').data(chips(), (c) => c.code).join('g')
        .attr('class', (c) => `layer-chip${c.tried ? ' stamped' : ''}`).attr('tabindex', 0).attr('role', 'button')
        .attr('aria-label', (c) => `${regionName(c.code)}: ${c.tried} of ${c.total} tried. Open in your passport`)
        .html((c) => `<title>${esc(regionName(c.code))} · ${c.tried} of ${c.total} tried</title><rect x="-21" y="-10" width="42" height="20" rx="3"/><text y="4.5">${c.tried ? '✦ ' : ''}${c.tried}/${c.total}</text>`);
      const open = function (this: SVGGElement, e: Event, c: Chip) { e.stopPropagation(); opts.onPassport(c.code, this as unknown as HTMLElement); };
      g.on('click', function (e, c) { open.call(this, e, c); })
        .on('keydown', function (e: KeyboardEvent, c) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open.call(this, e, c); } });
    }
    rescale(k);
  }

  function rescale(nk: number) {
    k = nk;
    // tylko znaczniki (bezpośrednie dzieci), nie grupy z glifem w środku
    group.selectAll<SVGGElement, { x: number; y: number }>(':scope > g').attr('transform', (p) => `translate(${p.x},${p.y}) scale(${1 / k})`);
  }

  return {
    get layer() { return layer; },
    /** Tekst dymka regionu w bieżącej warstwie. */
    tip(code: string) {
      if (layer !== 'passport') return regionName(code);
      return `${regionName(code)} · ${triedIn(code).length} of ${canon(dishesByRegion(code)).length} tried`;
    },
    set(l: Layer) { layer = l; draw(); },
    draw,
    rescale,
  };
}
