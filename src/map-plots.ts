// DEMO (włączane adresem z ?plots): działki z plansz stolic jako małe voxelowe klocki na mapie, w prawdziwych miejscach.
// Widać je dopiero po przybliżeniu (poziom prowincji); kliknięcie otwiera planszę miasta z tą działką.
// Obrazki działek liczy silnik plansz (renderPlotSprites w capitals/engine.ts), raz, przy pierwszym przybliżeniu.
import './map-plots.css';
import { select, type Selection } from 'd3-selection';
import type { GeoProjection } from 'd3-geo';

export const plotsDemo = new URLSearchParams(location.search).has('plots');

/** Gdzie naprawdę leży miejsce z działki: [długość, szerokość geograficzna]. Działki w samym mieście (jarmark) pomijamy. */
const WHERE: Record<string, Record<string, [number, number]>> = {
  milano: {
    risaia: [8.74, 45.25], // Lomellina, Mortara
    valtellina: [9.87, 46.17], // Sondrio
    marcite: [9.1, 45.3], // Bassa, Parco Agricolo Sud
    brianza: [9.3, 45.72],
    novara: [8.62, 45.45],
    mantova: [10.79, 45.16],
    bergamo: [9.67, 45.7],
  },
};

interface Plot { city: string; id: string; name: string; dish?: string; x: number; y: number; img: HTMLCanvasElement }

/** Szerokość klocka na ekranie (px); obrazek działki ma ok. 160 px szerokości, więc jest zmniejszany. */
const PLOT_W = 58;

export function createMapPlots(
  viewport: Selection<SVGGElement, unknown, HTMLElement, unknown>,
  projection: GeoProjection,
  open: (dishOrCity: string, trigger: HTMLElement) => void,
) {
  // pod stolicami: herby, nazwy i specjały zostają na wierzchu
  const layer = viewport.insert('g', '.capitals').attr('class', 'map-plots').attr('display', 'none');
  let plots: Plot[] = [], loading: Promise<void> | null = null, k = 1, visible = false;

  function load() {
    loading ??= (async () => {
      const [{ renderPlotSprites }, { CITIES }] = await Promise.all([import('./explainers/capitals/engine'), import('./explainers/capitals/cities')]);
      for (const [cityId, where] of Object.entries(WHERE)) {
        const city = CITIES[cityId as keyof typeof CITIES];
        if (!city) continue;
        const imgs = renderPlotSprites(city);
        for (const t of city.tags) {
          const ll = where[t.id], img = imgs[t.id];
          if (!ll || !img) continue;
          const [x, y] = projection(ll)!;
          plots.push({ city: cityId, id: t.id, name: t.name, dish: t.dishes?.[0], x, y, img });
        }
      }
      draw();
    })();
  }

  function draw() {
    // z tyłu (wyżej na mapie) rysowane najpierw, żeby niższe klocki na nie nachodziły jak na planszy
    const sorted = [...plots].sort((a, b) => a.y - b.y);
    const sel = layer.selectAll<SVGGElement, Plot>('g.map-plot').data(sorted, (p) => p.city + p.id);
    const e = sel.enter().append('g').attr('class', 'map-plot').attr('role', 'button').attr('tabindex', 0);
    e.append('ellipse').attr('class', 'map-plot-shadow');
    e.append('image').attr('preserveAspectRatio', 'none');
    e.append('title');
    const all = e.merge(sel).order();
    all.attr('aria-label', (p) => `${p.name}: open the ${p.city} board`);
    all.select('title').text((p) => p.name);
    all.select('image').each(function (p) {
      const h = (PLOT_W * p.img.height) / p.img.width;
      // dół klocka (przedni róg) stoi w miejscu na mapie
      select(this).attr('href', p.img.toDataURL()).attr('x', -PLOT_W / 2).attr('y', -h + 4).attr('width', PLOT_W).attr('height', h);
    });
    all.select('ellipse').attr('cx', 2).attr('cy', 3).attr('rx', PLOT_W * 0.42).attr('ry', PLOT_W * 0.12);
    all.on('click', function (ev: MouseEvent, p) { ev.stopPropagation(); open(p.dish ?? p.city, this as unknown as HTMLElement); })
      .on('keydown', function (ev: KeyboardEvent, p) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(p.dish ?? p.city, this as unknown as HTMLElement); } });
    rescale(k);
  }

  /** Widoczne od poziomu prowincji; rozmiar na ekranie rośnie z przybliżeniem. */
  function rescale(nk: number, detail = visible) {
    k = nk; visible = detail;
    layer.attr('display', visible ? null : 'none');
    if (visible && !loading) load();
    // przy progu prowincji klocek ma PLOT_W px, potem rośnie razem z mapą (wolniej niż ona), najwyżej ok. 2,5×
    const grow = Math.min(2.5, Math.max(1, (k / 2.2) ** 0.75));
    layer.selectAll<SVGGElement, Plot>('g.map-plot').attr('transform', (p) => `translate(${p.x},${p.y}) scale(${grow / k})`);
  }
  /** Po zmianie rozmiaru mapy (nowa projekcja) przelicz pozycje. */
  function reproject() {
    for (const p of plots) {
      const ll = WHERE[p.city]?.[p.id];
      if (ll) [p.x, p.y] = projection(ll)!;
    }
    rescale(k);
  }
  return { rescale, reproject };
}
