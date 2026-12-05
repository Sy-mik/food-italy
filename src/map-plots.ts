// Działki plansz stolic na mapie, w prawdziwych miejscach („wioski” wokół stolicy):
// - po przybliżeniu do poziomu regionu (PROVINCE_K w main.ts) wioski wszystkich miast z planszą stoją na mapie na stałe,
//   z przerywanymi szlakami od stolicy; to działa zawsze, niezależnie od flag demo.
// Dema (src/demo-flags.ts):
// - routes: po najechaniu na stolicę (na telefonie po wybraniu jej regionu) od miasta rozchodzą się przerywane
//   „szlaki dostaw” do prawdziwych miejsc działek, na końcu mały klocek działki z nazwą;
// - blocks: klocki działek stoją na mapie na stałe od poziomu prowincji (pierwsze demo, odłożone).
// Kliknięcie klocka otwiera planszę miasta z tą działką. Obrazki działek liczy silnik plansz (renderPlotSprites), raz na miasto.
import './map-plots.css';
import { select, type Selection } from 'd3-selection';
import type { GeoProjection } from 'd3-geo';
import { demo } from './demo-flags';
import { PLOT_WHERE } from './explainers/capitals/plot-geo';
import { REGION_CAPITALS } from './region-capitals';
import { CAPITAL_OF_REGION } from './explainers/capitals/members';


interface Plot { city: string; id: string; name: string; short: string; dish?: string; x: number; y: number; img: HTMLCanvasElement }
type Layer = Selection<SVGGElement, unknown, HTMLElement, unknown>;

/** Szerokość klocka na ekranie (px): stały klocek (blocks) i znacznik na końcu szlaku (routes). */
const BLOCK_W = 58, ROUTE_W = 34;

export function createMapPlots(viewport: Layer, projection: GeoProjection, open: (dishOrCity: string, trigger: HTMLElement) => void) {
  // pod stolicami: herby, nazwy i specjały zostają na wierzchu
  const layer = viewport.insert('g', '.capitals').attr('class', 'map-plots');
  const sprites = new Map<string, Promise<Plot[]>>();
  let k = 1, detail = false, routeCity: string | null = null, regionCity: string | null = null, hideTimer = 0;

  const cityOfRegion = (code: string | null) => (code ? (CAPITAL_OF_REGION[code] as string | undefined) ?? null : null);
  const regionOfCity = (city: string) => Object.keys(CAPITAL_OF_REGION).find((c) => CAPITAL_OF_REGION[c] === city);

  /** Działki miasta z obrazkami (liczone przy pierwszym użyciu). */
  function plotsOf(cityId: string) {
    if (!sprites.has(cityId)) sprites.set(cityId, (async () => {
      const [{ renderPlotSprites }, { CITIES }] = await Promise.all([import('./explainers/capitals/engine'), import('./explainers/capitals/cities')]);
      const city = CITIES[cityId as keyof typeof CITIES], where = PLOT_WHERE[cityId];
      if (!city || !where) return [];
      const imgs = renderPlotSprites(city);
      return city.tags.flatMap((t) => {
        const ll = where[t.id], img = imgs[t.id];
        if (!ll || !img) return [];
        const [x, y] = projection(ll)!;
        return [{ city: cityId, id: t.id, name: t.name, short: t.name.split(' · ')[0], dish: t.dishes?.[0], x, y, img }];
      });
    })());
    return sprites.get(cityId)!;
  }

  /** Klocek działki: obrazek stoi przednim rogiem w miejscu na mapie, pod nim cień. */
  function blocks(g: Layer, list: Plot[], w: number, cls: string) {
    const sel = g.selectAll<SVGGElement, Plot>(`g.${cls}`).data([...list].sort((a, b) => a.y - b.y), (p) => p.city + p.id);
    sel.exit().remove();
    const e = sel.enter().append('g').attr('class', `map-plot ${cls}`).attr('role', 'button').attr('tabindex', 0);
    e.append('ellipse').attr('class', 'map-plot-shadow');
    e.append('image').attr('preserveAspectRatio', 'none');
    e.append('title');
    const all = e.merge(sel).order();
    all.attr('aria-label', (p) => `${p.name}: open the ${p.city} board`);
    all.select('title').text((p) => p.name);
    all.select('image').each(function (p) {
      const h = (w * p.img.height) / p.img.width;
      select(this).attr('href', p.img.toDataURL()).attr('x', -w / 2).attr('y', -h + 3).attr('width', w).attr('height', h);
    });
    all.select('ellipse').attr('cx', 1).attr('cy', 2).attr('rx', w * 0.42).attr('ry', w * 0.12);
    all.on('click', function (ev: MouseEvent, p) { ev.stopPropagation(); open(p.dish ?? p.city, this as unknown as HTMLElement); })
      .on('keydown', function (ev: KeyboardEvent, p) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(p.dish ?? p.city, this as unknown as HTMLElement); } });
    return all;
  }

  /* ---------- blocks: klocki na stałe od poziomu prowincji ---------- */
  const gBlocks = layer.append('g').attr('class', 'map-blocks');
  let blocksLoaded = false;
  function drawBlocks() {
    if (!demo('blocks')) return;
    gBlocks.attr('display', detail ? null : 'none');
    if (detail && !blocksLoaded) {
      blocksLoaded = true;
      void Promise.all(Object.keys(PLOT_WHERE).map(plotsOf)).then((all) => { blocks(gBlocks, all.flat(), BLOCK_W, 'map-block'); place(); });
    }
  }

  /* ---------- routes: szlaki od stolicy do miejsc działek ---------- */
  const gRoutes = layer.append('g').attr('class', 'map-routes');
  gRoutes.on('mouseenter', () => clearTimeout(hideTimer)).on('mouseleave', () => hover(null));
  let shown: string | null = null;
  /** Miasta, których wioski są na mapie: przy przybliżeniu do regionu wszystkie, wyżej tylko najechane albo wybrane (demo routes). */
  function routeCities() {
    if (detail) return Object.keys(PLOT_WHERE);
    const city = demo('routes') ? routeCity ?? regionCity : null;
    return city && PLOT_WHERE[city] ? [city] : [];
  }
  async function drawRoutes() {
    const cities = routeCities(), key = (detail ? 'all:' : '') + cities.join(',');
    if (key === shown) return;
    shown = key;
    if (!cities.length) { gRoutes.selectAll('*').remove(); return; }
    const lists = await Promise.all(cities.map(plotsOf));
    if (shown !== key) return;
    gRoutes.selectAll('*').remove();
    gRoutes.classed('villages', detail);
    const list = lists.flat();
    const capOf = (city: string) => { const code = regionOfCity(city), cap = code ? REGION_CAPITALS[code] : undefined; return cap ? projection(cap.coords)! : null; };
    // linie: lekki łuk od miasta do miejsca; grubość i kreski stałe na ekranie (vector-effect w CSS)
    gRoutes.append('g').attr('class', 'map-route-lines').selectAll('path').data(list.filter((p) => capOf(p.city))).enter().append('path')
      .attr('class', 'map-route')
      .attr('d', (p) => { const [cx, cy] = capOf(p.city)!, mx = (cx + p.x) / 2, my = (cy + p.y) / 2, dx = p.x - cx, dy = p.y - cy; return `M${cx},${cy}Q${mx - dy * 0.18},${my + dx * 0.18} ${p.x},${p.y}`; });
    const marks = blocks(gRoutes, list, ROUTE_W, 'map-route-mark');
    marks.append('text').attr('class', 'map-route-name').attr('y', 14).attr('text-anchor', 'middle').text((p) => p.short);
    marks.style('animation-delay', (_, i) => `${0.1 + i * 0.05}s`);
    place();
  }
  /** Najechanie na stolicę regionu (kod ISTAT) albo zjechanie (null); chowanie z opóźnieniem, żeby dało się przejść na szlak. */
  function hover(code: string | null) {
    if (!demo('routes')) return;
    clearTimeout(hideTimer);
    const city = cityOfRegion(code);
    if (city) { routeCity = city; void drawRoutes(); return; }
    hideTimer = window.setTimeout(() => { routeCity = null; void drawRoutes(); }, 400);
  }
  /** Wybrany region (na telefonie stuknięcie regionu): jego szlaki zostają widoczne. */
  function region(code: string | null) {
    if (!demo('routes')) return;
    regionCity = cityOfRegion(code);
    void drawRoutes();
  }

  /** Znaczniki szlaków mają stały rozmiar na ekranie; klocki (blocks) rosną z przybliżeniem. */
  function place() {
    const grow = Math.min(2.5, Math.max(1, (k / 2.2) ** 0.75));
    gBlocks.selectAll<SVGGElement, Plot>('g.map-block').attr('transform', (p) => `translate(${p.x},${p.y}) scale(${grow / k})`);
    gRoutes.selectAll<SVGGElement, Plot>('g.map-route-mark').attr('transform', (p) => `translate(${p.x},${p.y}) scale(${1 / k})`);
  }
  function rescale(nk: number, nDetail: boolean) {
    k = nk;
    if (detail !== nDetail) { detail = nDetail; void drawRoutes(); }
    drawBlocks(); place();
  }
  /** Po zmianie rozmiaru mapy (nowa projekcja): obrazki zostają, pozycje liczone od nowa. */
  function reproject() {
    void Promise.all([...sprites.values()]).then((all) => {
      for (const pl of all.flat()) [pl.x, pl.y] = projection(PLOT_WHERE[pl.city][pl.id])!;
      shown = null; void drawRoutes();
    });
  }
  return { rescale, reproject, hover, region };
}
