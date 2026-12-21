// Działki plansz stolic na mapie, w prawdziwych miejscach („wioski” wokół stolicy). Tylko w stylu mapy 'voxel'
// (?design=voxel, mapDesign() w src/demo-flags.ts, B-093): main.ts wczytuje ten moduł tylko wtedy, a w domyślnym stylu
// nie ma ani wiosek, ani szlaków, ani klocków, ani workera obrazków.
// - po przybliżeniu do poziomu regionu (PROVINCE_K w main.ts) wioski wszystkich miast z planszą stoją na mapie na stałe,
//   zawsze, niezależnie od flag demo. Przerywane szlaki od stolicy widać tylko do wiosek otwartego dania albo wszystkie
//   od stolicy pod kursorem (docs/PLAN-UX.md, krok 2), żeby linie nie przecinały sąsiednich regionów.
// Dema (src/demo-flags.ts):
// - routes: po najechaniu na stolicę (na telefonie po wybraniu jej regionu) od miasta rozchodzą się przerywane
//   „szlaki dostaw” do prawdziwych miejsc działek, na końcu mały klocek działki z nazwą;
// - blocks: klocki działek stoją na mapie na stałe od poziomu prowincji (pierwsze demo, odłożone).
// Kliknięcie klocka otwiera planszę miasta z tą działką. Obrazki działek liczy silnik plansz raz na miasto, w Web Workerze
// (explainers/capitals/sprites.worker.ts); bez workera, jak dawniej, na głównym wątku (renderPlotSprites).
import './map-plots.css';
import { select, type Selection } from 'd3-selection';
import type { GeoProjection } from 'd3-geo';
import { demo } from './demo-flags';
import { PLOT_WHERE } from './explainers/capitals/plot-geo';
import { REGION_CAPITALS } from './region-capitals';
import { BOARDLESS, CAPITAL_OF_REGION, type CapitalId } from './explainers/capitals/members';
import { catVars, dishes, iconFor } from './data';
import type { SpriteMsg, SpritePlot, SpriteReply } from './explainers/capitals/sprites.worker';


interface Plot { city: string; id: string; name: string; short: string; dish?: string; dishes: string[]; x: number; y: number; w: number; h: number; href: string }
/** Obrazek działki gotowy do mapy: z workera albo z głównego wątku. */
interface Sprite { id: string; name: string; dishes: string[]; w: number; h: number; href: string }
type Layer = Selection<SVGGElement, unknown, HTMLElement, unknown>;

/** Szerokość klocka na ekranie (px): stały klocek (blocks) i znacznik na końcu szlaku (routes). */
const BLOCK_W = 58, ROUTE_W = 34;
/** Pieczątka głównego produktu pod wioską (tylko przy przybliżeniu do regionu): średnica i środek pod przednim rogiem klocka;
 *  nazwa wioski stoi wtedy niżej, pod pieczątką. */
const STAMP_PX = 22, STAMP_Y = 14, NAME_Y = 14, NAME_Y_STAMP = 37;

/** `fadeRegion`: pilot ?seamless (B-086): wioski, klocki i szlaki miasta, dla którego zwraca kod regionu z mapą z papieru
 *  w kamerze, dostają klasę .seamless-under i data-seamless="<kod>" i gasną pod tą mapą (src/map/seamless.ts, underCss);
 *  bez flagi nie ma tej klasy. */
export function createMapPlots(viewport: Layer, projection: GeoProjection, open: (dishOrCity: string, trigger: HTMLElement) => void, fadeRegion?: (city: string) => string | undefined) {
  // pod stolicami: herby, nazwy i specjały zostają na wierzchu
  const layer = viewport.insert('g', '.capitals').attr('class', 'map-plots');
  const sprites = new Map<string, Promise<Plot[]>>();
  let k = 1, detail = false, routeCity: string | null = null, regionCity: string | null = null, hideTimer = 0;
  /** Linie w widoku regionu: stolica pod kursorem i otwarte danie. */
  let lineCity: string | null = null, lineDish: string | null = null, lineTimer = 0;

  const cityOfRegion = (code: string | null) => (code ? (CAPITAL_OF_REGION[code] as string | undefined) ?? null : null);
  const regionOfCity = (city: string) => Object.keys(CAPITAL_OF_REGION).find((c) => CAPITAL_OF_REGION[c] === city);

  /* ---------- obrazki działek: Web Worker, a bez niego główny wątek ---------- */
  /** undefined: jeszcze nie uruchomiony; null: brak (nie działa albo skończył pracę), liczy główny wątek. */
  let worker: Worker | null | undefined;
  /** miasta wysłane do workera, które czekają na odpowiedź; null w odpowiedzi znaczy „policz na głównym wątku” */
  const pending = new Map<string, (list: SpritePlot[] | null) => void>();
  function spriteWorker() {
    if (worker !== undefined) return worker;
    try {
      const w = new Worker(new URL('./explainers/capitals/sprites.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<SpriteReply>) => {
        const r = e.data, done = pending.get(r.city);
        pending.delete(r.city);
        if ('error' in r) console.warn('map plots: worker failed for', r.city, r.error);
        done?.('error' in r ? null : r.plots);
        // wszystkie miasta gotowe: worker zwalnia pamięć (silnik i miasta), wyniki zostają w `sprites`
        if (!pending.size && Object.keys(PLOT_WHERE).every((c) => sprites.has(c))) { w.terminate(); worker = null; }
      };
      // worker się nie wczytał albo padł: to, na co czekamy, liczy główny wątek
      w.onerror = (e) => { e.preventDefault(); console.warn('map plots: worker unavailable', e.message || 'failed to load'); w.terminate(); worker = null; for (const done of pending.values()) done(null); pending.clear(); };
      worker = w;
    } catch { worker = null; }
    return worker;
  }
  /** Dawna ścieżka, na głównym wątku: zamraża stronę na czas budowy miasta. */
  async function onMainThread(cityId: string): Promise<Sprite[]> {
    const [{ engineFor }, { CITIES }] = await Promise.all([import('./explainers/capitals/engine'), import('./explainers/capitals/cities')]);
    const city = CITIES[cityId as keyof typeof CITIES];
    if (!city || BOARDLESS.includes(cityId as CapitalId)) return []; // stolice bez planszy 3×3 nie mają działek
    const imgs = engineFor(city).renderPlotSprites(city);
    return city.tags.flatMap((t) => { const img = imgs[t.id]; return img ? [{ id: t.id, name: t.name, dishes: t.dishes ?? [], w: img.width, h: img.height, href: img.toDataURL() }] : []; });
  }
  function fromWorker(s: SpritePlot): Sprite {
    let href = '';
    if (s.png) href = URL.createObjectURL(s.png);
    else if (s.px) {
      const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h;
      const g = cv.getContext('2d')!, im = g.createImageData(s.w, s.h);
      new Uint32Array(im.data.buffer).set(s.px); g.putImageData(im, 0, 0); href = cv.toDataURL();
    }
    return { id: s.id, name: s.name, dishes: s.dishes, w: s.w, h: s.h, href };
  }
  /** Działki miasta z obrazkami (liczone przy pierwszym użyciu). `urgent`: mapa potrzebuje ich teraz, więc w workerze
   *  wskakują przed miasta liczone na zapas. */
  function plotsOf(cityId: string, urgent = true) {
    let p = sprites.get(cityId);
    if (!p) {
      const w = spriteWorker();
      p = (w ? new Promise<SpritePlot[] | null>((res) => pending.set(cityId, res)) : Promise.resolve(null))
        .then(async (list): Promise<Plot[]> => {
          const where = PLOT_WHERE[cityId];
          if (!where) return [];
          return (list ? list.map(fromWorker) : await onMainThread(cityId)).flatMap((s) => {
            const ll = where[s.id];
            if (!ll || !s.href) return [];
            const [x, y] = projection(ll)!;
            return [{ city: cityId, id: s.id, name: s.name, short: s.name.split(' · ')[0], dish: s.dishes[0], dishes: s.dishes, x, y, w: s.w, h: s.h, href: s.href }];
          });
        });
      sprites.set(cityId, p);
      w?.postMessage({ city: cityId, urgent } satisfies SpriteMsg);
    } else if (urgent && pending.has(cityId)) worker?.postMessage({ city: cityId, urgent: true } satisfies SpriteMsg);
    return p;
  }

  /** Obrazki wiosek liczą się w tle zaraz po starcie mapy, żeby pierwsze przybliżenie do regionu ich nie czekało. W workerze
   *  wszystkie miasta naraz, w jego kolejce; bez workera po jednym mieście w wolnej chwili przeglądarki, bo silnik liczy
   *  całe miasto naraz i zamraża stronę. */
  function prewarm() {
    const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 200));
    idle(() => {
      const queue = Object.keys(PLOT_WHERE);
      if (spriteWorker()) { for (const c of queue) void plotsOf(c, false); return; }
      const next = () => { const c = queue.shift(); if (c) void plotsOf(c).then(() => idle(next)); };
      next();
    });
  }

  /** Szerokość nazwy wioski w px ekranu; stała dla danego tekstu, więc mierzona raz (pomiar wymusza układ strony). */
  const nameW = new Map<string, number>();
  function nameWidth(el: SVGTextElement) {
    const t = el.textContent ?? '';
    let w = nameW.get(t);
    if (w === undefined) {
      w = el.getComputedTextLength?.() || 0;
      if (w > 0) nameW.set(t, w); else w = t.length * 5.5;
    }
    return w;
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
    if (fadeRegion) all.classed('seamless-under', (p) => !!fadeRegion(p.city)).attr('data-seamless', (p) => fadeRegion(p.city) ?? null);
    all.attr('aria-label', (p) => `${p.name}: open the ${p.city} board`);
    all.select('title').text((p) => p.name);
    all.select('image').each(function (p) {
      const h = (w * p.h) / p.w;
      select(this).attr('href', p.href).attr('x', -w / 2).attr('y', -h + 3).attr('width', w).attr('height', h);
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
      void Promise.all(Object.keys(PLOT_WHERE).map((c) => plotsOf(c))).then((all) => { blocks(gBlocks, all.flat(), BLOCK_W, 'map-block'); place(); });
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
    const lists = await Promise.all(cities.map((c) => plotsOf(c)));
    if (shown !== key) return;
    gRoutes.selectAll('*').remove();
    gRoutes.classed('villages', detail);
    const list = lists.flat();
    const capOf = (city: string) => { const code = regionOfCity(city), cap = code ? REGION_CAPITALS[code] : undefined; return cap ? projection(cap.coords)! : null; };
    // linie: lekki łuk od miasta do miejsca; grubość i kreski stałe na ekranie (vector-effect w CSS)
    gRoutes.append('g').attr('class', 'map-route-lines').selectAll('path').data(list.filter((p) => capOf(p.city))).enter().append('path')
      .attr('class', 'map-route')
      .attr('d', (p) => { const [cx, cy] = capOf(p.city)!, mx = (cx + p.x) / 2, my = (cy + p.y) / 2, dx = p.x - cx, dy = p.y - cy; return `M${cx},${cy}Q${mx - dy * 0.18},${my + dx * 0.18} ${p.x},${p.y}`; });
    if (fadeRegion) gRoutes.selectAll<SVGPathElement, Plot>('path.map-route').classed('seamless-under', (p) => !!fadeRegion(p.city)).attr('data-seamless', (p) => fadeRegion(p.city) ?? null);
    const marks = blocks(gRoutes, list, ROUTE_W, 'map-route-mark');
    // pieczątka dania jak dawniej pod stolicami: krążek w kolorze kategorii z ikoną; pełna nazwa dania w dymku
    if (detail) marks.each(function (p) {
      const d = p.dish ? dishes.find((x) => x.id === p.dish) : undefined;
      if (!d) return;
      const r = STAMP_PX / 2, iz = STAMP_PX * 0.66;
      const g = select(this).append('g').attr('class', 'map-stamp').attr('transform', `translate(0,${STAMP_Y})`).attr('style', catVars(d.category));
      g.append('circle').attr('class', 'ring').attr('r', r);
      g.append('circle').attr('class', 'stamp-inner').attr('r', r - 2.5);
      g.append('use').attr('href', `#ic-${iconFor(d)}`).attr('x', -iz / 2).attr('y', -iz / 2).attr('width', iz).attr('height', iz);
      select(this).select('title').text(`${p.name}: ${d.name.it}`);
    });
    marks.append('text').attr('class', 'map-route-name').attr('y', (p) => (detail && p.dish ? NAME_Y_STAMP : NAME_Y)).attr('text-anchor', 'middle').text((p) => p.short);
    marks.style('animation-delay', (_, i) => `${0.1 + i * 0.05}s`);
    lines();
    place();
  }
  /** Widok regionu: linia tylko do wiosek otwartego dania i od stolicy pod kursorem. Poza nim (demo routes) wszystkie. */
  function lines() {
    gRoutes.selectAll<SVGPathElement, Plot>('path.map-route')
      .classed('on', (p) => !detail || p.city === lineCity || (!!lineDish && p.dishes.includes(lineDish)));
  }
  function focusDish(id: string | null) { lineDish = id; lines(); }
  /** Najechanie na stolicę regionu (kod ISTAT) albo zjechanie (null); chowanie z opóźnieniem, żeby dało się przejść na szlak. */
  function hover(code: string | null, capital = false) {
    // linie w widoku regionu (zawsze, bez demo) tylko od stolicy pod kursorem, nie od całego regionu;
    // chowanie z opóźnieniem, jak szlaki demo
    const lc = cityOfRegion(code);
    if (lc && capital) { clearTimeout(lineTimer); lineCity = lc; lines(); }
    else if (!code) { clearTimeout(lineTimer); lineTimer = window.setTimeout(() => { lineCity = null; lines(); }, 400); }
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
    // nazwy wiosek, które zachodzą na wcześniejsze (bliskie miejsca, np. Modena i acetaia), chowamy; nazwa jest w dymku
    // (zasłania je też obrazek sąsiedniej wioski)
    type Box = [number, number, number, number];
    const over = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const imgs = gRoutes.selectAll<SVGGElement, Plot>('g.map-route-mark').data().map((p): [Plot, Box] => {
      const h = (ROUTE_W * p.h) / p.w, sx = p.x * k, sy = p.y * k;
      // z pieczątką przeszkoda sięga do jej dołu
      const bottom = detail && p.dish ? STAMP_Y + STAMP_PX / 2 : 3;
      return [p, [sx - ROUTE_W / 2, sy - h + 3, sx + ROUTE_W / 2, sy + bottom]];
    });
    const boxes: Box[] = [];
    gRoutes.selectAll<SVGTextElement, Plot>('text.map-route-name').each(function (p) {
      const hw = nameWidth(this) / 2 + 2, sx = p.x * k, sy = p.y * k + +(this.getAttribute('y') ?? NAME_Y);
      const b: Box = [sx - hw, sy - 9, sx + hw, sy + 3];
      const hit = boxes.some((q) => over(b, q)) || imgs.some(([o, q]) => o !== p && over(b, q));
      select(this).attr('display', hit ? 'none' : null);
      if (!hit) boxes.push(b);
    });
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
  return { rescale, reproject, hover, region, focusDish, prewarm };
}
