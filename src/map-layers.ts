// Warstwy (soczewki) mapy kraju: Capitals (domyślna, mapa jak dotąd) · This month · Your passport (docs/PLAN-UX.md, krok 6)
// oraz Thread: numerki i linia jednej nitki, reszta przygaszona (PLAN-ROZWOJU.md §12). Thread nie ma przycisku w przełączniku,
// włącza ją link „Show on the map” w ramce nitki (#map/thread/<id>).
// Places (#map/areas, docs/PLAN-MIEJSCA.md): pinezki okolic i miejsc z postów kanału. Przycisk jest tylko wtedy, gdy jest co pokazać.
// Moduł rysuje tylko swoją grupę SVG i ustawia klasę `layer-…` na <svg>; resztę (kliknięcia regionów, adres) spina main.ts.
import type { Selection } from 'd3-selection';
import type { GeoPath } from 'd3-geo';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { catVars, dishes, dishesByRegion, type DishEntry } from './data';
import { REGION_CAPITALS } from './region-capitals';
import { THREADS } from './threads-data';
import { isVisited } from './visited';
import { regionName } from './strings';
import { KINDS } from './explainers/seasons/data';
import { GLYPH } from './explainers/seasons/glyphs';
import { seasonNow, today } from './explainers/seasons/now';
import { canon, triedIn } from './passport/rules';
import type { AreaEntry } from './areas';

export type Layer = 'capitals' | 'this-month' | 'passport' | 'thread' | 'areas';
export const LAYERS: { id: Layer; label: string }[] = [
  { id: 'capitals', label: 'Capitals' },
  { id: 'this-month', label: 'This month' },
  { id: 'passport', label: 'Your passport' },
  { id: 'thread', label: 'Thread' },
  { id: 'areas', label: 'Places' },
];
export const isThread = (v: unknown) => THREADS.some((t) => t.id === v);
export const threadTitle = (id: string) => THREADS.find((t) => t.id === id)?.title ?? '';
export const isLayer = (v: unknown): v is Layer => LAYERS.some((l) => l.id === v);

type RegionGeo = Feature<Polygon | MultiPolygon, { reg_istat_code: string }>;
type Pin = { key: string; x: number; y: number; glyph: string; hex: string; title: string };
type Chip = { code: string; x: number; y: number; tried: number; total: number };
type Step = { id: string; n: number; x: number; y: number; dx: number; dy: number; d: DishEntry };
/** Pinezka warstwy Places: jedno miejsce albo grupa miejsc jednej okolicy, które na ekranie by na siebie nachodziły. */
type SpotPin = {
  key: string; x: number; y: number; area: AreaEntry; ids: string[]; name: string; kind: string;
  /** Przesunięcie na ekranie (px) od prawdziwego miejsca: miejsca otwartej okolicy rozchodzą się w krąg z kreską do punktu. */
  dx: number; dy: number;
  /** Strona podpisu albo brak podpisu (zasłaniałby inny), ustalane na ekranie. */
  label: 'r' | 'l' | 'b' | '';
};

/** Odległość na ekranie (px), poniżej której miejsca łączą się w jedną pinezkę z liczbą. */
const SPOT_GAP = 30;
/** Przesunięcia poniżej piksela pomijamy (bez kreski do miejsca). */
const snap = (v: number) => (Math.abs(v) < 1 ? 0 : v);

const SAGRA_RED = '#b8321f', FEAST_RED = '#6e2a22';
const known = new Set(dishes.map((d) => d.id));
const byId = new Map(dishes.map((d) => [d.id, d]));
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
    /** Środek prowincji (skrót, np. BO) w układzie mapy; null, dopóki prowincje się nie wczytały. */
    provinceCentroid: (acr: string) => [number, number] | null;
    onDish: (id: string) => void;
    /** Okolice do narysowania (live, draft z flagą demo, plus otwarta z linku). */
    areas: () => AreaEntry[];
    /** Pinezka z kilkoma miejscami: karta okolicy i przybliżenie do tych miejsc. */
    onArea: (id: string, spotIds: string[]) => void;
    onSpot: (id: string) => void;
  },
) {
  let layer: Layer = 'capitals';
  let threadId = '';
  let k = 1;
  /** Otwarta karta miejsca albo okolicy: jej pinezka jest wyróżniona. */
  let focusId = '';
  /** Okolica otwartej karty (okolicy albo miejsca): jej miejsca nie łączą się w grupy. */
  let focusArea = '';
  let lastGroups = '';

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

  /** Miejsce dania: punkt coords, potem środek pierwszej prowincji, na końcu stolica regionu. */
  function placeOf(d: DishEntry): [number, number] | null {
    if (d.coords) return opts.projection(d.coords);
    const c = d.provinces?.length ? opts.provinceCentroid(d.provinces[0]) : null;
    return c ?? opts.projection(REGION_CAPITALS[d.region].coords);
  }
  function steps(): Step[] {
    const t = THREADS.find((x) => x.id === threadId);
    if (!t) return [];
    const used: string[] = [];
    return t.dishes.flatMap((id, i) => {
      const d = byId.get(id), p = d && placeOf(d);
      if (!d || !p) return [];
      // dwa dania w tym samym miejscu (np. dwa z Bolonii): drugie przesunięte na ekranie, żeby numerki się nie nakładały
      const key = `${Math.round(p[0])},${Math.round(p[1])}`;
      const dup = used.filter((u) => u === key).length;
      used.push(key);
      return [{ id, n: i + 1, x: p[0], y: p[1], dx: dup * 22, dy: dup * -6, d }];
    });
  }

  /** Miejsca w pinezki: łączymy zachłannie te, które przy bieżącym zoomie są bliżej niż SPOT_GAP px, tylko w obrębie okolicy.
   *  Otwarta okolica się nie łączy: jej miejsca stojące za blisko są rozpychane na ekranie (spread). */
  function spotPins(): SpotPin[] {
    const out: SpotPin[] = [];
    for (const area of opts.areas()) {
      const pts = area.spots.flatMap((s) => { const p = opts.projection(s.coords); return p ? [{ s, x: p[0], y: p[1] }] : []; });
      const groups: (typeof pts)[] = [];
      for (const pt of pts) {
        const g = groups.find((g) => g.some((q) => Math.hypot(q.x - pt.x, q.y - pt.y) * k < SPOT_GAP));
        if (g) g.push(pt); else groups.push([pt]);
      }
      if (focusArea === area.id) { out.push(...spread(area, pts)); continue; }
      for (const g of groups) {
        const cx = g.reduce((a, q) => a + q.x, 0) / g.length, cy = g.reduce((a, q) => a + q.y, 0) / g.length;
        out.push(g.length === 1
          ? { key: `s-${g[0].s.id}`, x: g[0].x, y: g[0].y, area, ids: [g[0].s.id], name: g[0].s.name.en, kind: g[0].s.kind, dx: 0, dy: 0, label: 'r' }
          : { key: `a-${area.id}-${g.map((q) => q.s.id).join('.')}`, x: cx, y: cy, area, ids: g.map((q) => q.s.id),
            name: g.length === area.spots.length ? area.name.en : g.map((q) => q.s.name.en).join(', '), kind: 'group', dx: 0, dy: 0, label: '' });
      }
    }
    placeLabels(out);
    return out;
  }

  /** Miejsca otwartej okolicy: pinezki bliżej niż SPOT_GAP px rozpychamy parami (kilkadziesiąt kroków), kreska wskazuje prawdziwe miejsce. */
  function spread(area: AreaEntry, pts: { s: AreaEntry['spots'][number]; x: number; y: number }[]): SpotPin[] {
    const at = pts.map((q) => ({ x: q.x * k, y: q.y * k }));
    for (let it = 0; it < 80; it++) {
      let moved = false;
      for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
        let ux = at[j].x - at[i].x, uy = at[j].y - at[i].y;
        const d = Math.hypot(ux, uy);
        if (d >= SPOT_GAP) continue;
        // ten sam punkt: rozchodzą się w poziomie
        if (d < 0.01) { ux = 1; uy = 0; } else { ux /= d; uy /= d; }
        const push = (SPOT_GAP - d) / 2 + 0.5;
        at[i].x -= ux * push; at[i].y -= uy * push; at[j].x += ux * push; at[j].y += uy * push;
        moved = true;
      }
      if (!moved) break;
    }
    return pts.map((q, i) => ({ key: `s-${q.s.id}`, x: q.x, y: q.y, area, ids: [q.s.id], name: q.s.name.en, kind: q.s.kind,
      dx: snap(at[i].x - q.x * k), dy: snap(at[i].y - q.y * k), label: 'r' as const }));
  }

  /** Podpisy miejsc: po prawej, a gdy zasłaniają już postawiony podpis albo pinezkę, po lewej; inaczej bez podpisu (zostaje dymek). */
  function placeLabels(pins: SpotPin[]) {
    type Box = [number, number, number, number];
    const hit = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const taken: Box[] = pins.map((p) => { const x = p.x * k + p.dx, y = p.y * k + p.dy; return [x - 10, y - 28, x + 10, y + 2]; });
    // podpis otwartego miejsca stawiamy pierwszy, żeby zawsze był widoczny
    for (const p of [...pins].sort((a, b) => Number(b.ids.includes(focusId)) - Number(a.ids.includes(focusId)))) {
      if (p.ids.length > 1) continue;
      const x = p.x * k + p.dx, y = p.y * k + p.dy, w = p.name.length * 6.6 + 6;
      const boxes: Record<'r' | 'l' | 'b', Box> = { r: [x + 11, y - 26, x + 11 + w, y - 9], l: [x - 11 - w, y - 26, x - 11, y - 9], b: [x - w / 2, y + 3, x + w / 2, y + 19] };
      const side = (['r', 'l', 'b'] as const).find((sd) => !taken.some((t) => hit(t, boxes[sd])));
      p.label = side ?? '';
      if (side) taken.push(boxes[side]);
    }
  }

  function drawAreas() {
    const pins = spotPins();
    lastGroups = pins.map((p) => `${p.key}:${p.label}:${Math.round(p.dx)},${Math.round(p.dy)}`).join('|');
    const g = group.selectAll<SVGGElement, SpotPin>('g.layer-spot').data(pins, (p) => p.key).join('g')
      .attr('class', (p) => `layer-spot kind-${p.kind}${p.ids.includes(focusId) || p.area.id === focusId ? ' on' : ''}`)
      .attr('tabindex', 0).attr('role', 'button')
      .attr('aria-label', (p) => p.ids.length > 1 ? `${p.name}: ${p.ids.length} places. Zoom in` : `${p.name}. Open the card`)
      .html((p) => p.ids.length > 1
        ? `<title>${esc(p.name)} · ${p.ids.length} places</title><circle class="count" r="13"/><text class="count" y="4.5">${p.ids.length}</text>`
        : `<title>${esc(p.name)}</title>${p.dx || p.dy ? `<line class="spot-leg" x2="${p.dx.toFixed(1)}" y2="${p.dy.toFixed(1)}"/><circle class="spot-true" r="2.5"/>` : ''}<g transform="translate(${p.dx.toFixed(1)},${p.dy.toFixed(1)})"><path d="M0,0 C-2,-6 -9,-10 -9,-17 a9,9 0 1 1 18,0 C9,-10 2,-6 0,0Z"/><circle cy="-17" r="3.5" class="hole"/>${p.label ? `<text x="${p.label === 'r' ? 12 : p.label === 'l' ? -12 : 0}" y="${p.label === 'b' ? 15 : -13}" class="spot-name${p.label === 'l' ? ' left' : p.label === 'b' ? ' below' : ''}">${esc(p.name)}</text>` : ''}</g>`);
    const open = (e: Event, p: SpotPin) => { e.stopPropagation(); if (p.ids.length > 1) opts.onArea(p.area.id, p.ids); else opts.onSpot(p.ids[0]); };
    g.on('click', open).on('keydown', (e: KeyboardEvent, p) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e, p); } });
  }

  function draw() {
    svg.classed('layer-areas', layer === 'areas');
    svg.classed('layer-this-month', layer === 'this-month').classed('layer-passport', layer === 'passport').classed('layer-thread', layer === 'thread');
    group.selectAll('*').remove();
    // nitka: regiony jej dań zostają w kolorze, reszta przygaszona (CSS: #map.layer-thread .region:not(.thread-on))
    const st = layer === 'thread' ? steps() : [];
    const onRegions = new Set(st.map((s) => s.d.region));
    svg.selectAll<SVGPathElement, RegionGeo>('path.region').classed('thread-on', (d) => onRegions.has(d.properties.reg_istat_code));
    // regiony z co najmniej jednym spróbowanym daniem (CSS: nad spodem kraju mniej kryjące niż przygaszone, B-209)
    svg.selectAll<SVGPathElement, RegionGeo>('path.region').classed('pp-on', (d) => layer === 'passport' && triedIn(d.properties.reg_istat_code).length > 0);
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
    } else if (layer === 'thread' && st.length) {
      group.append('path').attr('class', 'layer-thread-line').attr('d', `M${st.map((s) => `${s.x},${s.y}`).join('L')}`);
      const g = group.selectAll<SVGGElement, Step>('g.layer-step').data(st, (s) => s.id).join('g')
        .attr('class', (s) => `layer-step${isVisited(s.id) ? ' seen' : ''}`).attr('tabindex', 0).attr('role', 'button')
        .attr('style', (s) => catVars(s.d.category))
        .attr('aria-label', (s) => `${s.n}. ${s.d.name.it}${isVisited(s.id) ? ', opened' : ''}`)
        .html((s) => `<title>${s.n}. ${esc(s.d.name.it)}</title><g transform="translate(${s.dx},${s.dy})"><circle r="12"/><text y="4.5">${s.n}</text></g>`);
      const open = (e: Event, s: Step) => { e.stopPropagation(); opts.onDish(s.id); };
      g.on('click', open).on('keydown', (e: KeyboardEvent, s) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e, s); } });
    } else if (layer === 'areas') drawAreas();
    rescale(k);
  }

  function rescale(nk: number) {
    k = nk;
    // grupy miejsc zależą od zoomu: przerysowujemy tylko wtedy, gdy się zmieniły
    if (layer === 'areas' && spotPins().map((p) => `${p.key}:${p.label}:${Math.round(p.dx)},${Math.round(p.dy)}`).join('|') !== lastGroups) drawAreas();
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
    get thread() { return threadId; },
    set(l: Layer, thread = '') { layer = l; threadId = l === 'thread' ? thread : ''; draw(); },
    /** Wyróżniona pinezka (id miejsca albo okolicy, '' = żadna). */
    focus(id: string, area = '') { focusId = id; focusArea = area; if (layer === 'areas') { drawAreas(); rescale(k); } },
    draw,
    rescale,
  };
}
