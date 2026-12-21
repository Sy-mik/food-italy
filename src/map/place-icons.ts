// Próba ?icons: małe ikony miejsc zamiast dużych naklejek (src/map/seamless.ts, createStickers). Ikona ma stały rozmiar na
// ekranie i stoi nad prawdziwym punktem miejsca; gdy ikony na siebie wchodzą, rozsuwają się o tyle, ile trzeba, więc
// z przybliżaniem wracają na swoje miejsca. Podpisy i pieczątki dań (tylko w fokusie regionu) pokazują się tam, gdzie jest
// wolne miejsce; podpis bez miejsca widać po najechaniu.
import { sticker } from '../explainers/capitals/regions/flat/art';
import { unfilter } from '../explainers/capitals/regions/flat/unfilter';
import { catVars, dishes, iconFor } from '../data';

const NS = 'http://www.w3.org/2000/svg';
/** px ekranu: ikona, odstęp między ikonami, wysokość ikony nad punktem, promień i rozstaw pieczątek dań */
const W = 54, H = W * 0.8, GAP = 4, LIFT = 6, R = 10, STEP = 23, MAX_DISHES = 3;
type Box = [number, number, number, number];
export interface PlaceIcon { key: string; id: string; art: string; label: string; name: string; at: [number, number] }

export function createPlaceIcons(o: {
  before: Element; filter: string; defs: string; icons: PlaceIcon[];
  /** punkt miejsca (km mapy z papieru) → px mapy przy k = 1 */
  project: (at: [number, number]) => [number, number];
  open: (key: string, trigger: Element) => void; openDish: (id: string) => void;
}) {
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'seamless-stickers place-icons fm');
  g.style.display = 'none';
  g.innerHTML = `<defs>${o.defs}</defs>` + o.icons.map((p) => `<g class="seamless-sticker" data-key="${esc(p.key)}">
    <path class="pi-stem"/><circle class="seamless-pin" r="3"/>
    <g class="pi-icon" role="button" tabindex="-1" aria-label="${esc(p.label)}"><g class="pi-art">${sticker(p.art, `translate(${-W / 2} ${-H}) scale(${W / 100})`, o.filter)}</g>
      <rect class="seamless-hit" x="${-W / 2}" y="${-H}" width="${W}" height="${H}"/></g>
    <g class="seamless-label" aria-hidden="true"><rect rx="3"/><text text-anchor="middle" y="4">${esc(p.name)}</text></g>
    <g class="pi-dishes seamless-label"></g></g>`).join('');
  o.before.before(g);
  unfilter(g);
  const svg = (o.before as SVGElement).ownerSVGElement!;
  const q = <T extends Element>(el: Element, s: string) => el.querySelector<T>(s)!;
  const items = [...g.querySelectorAll<SVGGElement>('g.seamless-sticker')].map((el, i) => ({
    el, p: o.icons[i], x: 0, y: 0, lw: 0, n: 0, icon: q<SVGGElement>(el, '.pi-icon'), stem: q<SVGPathElement>(el, '.pi-stem'),
    label: q<SVGGElement>(el, '.seamless-label'), dishes: q<SVGGElement>(el, '.pi-dishes'),
  }));
  let k = 0, laidK = 0, active = false;

  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = `600 13px ${getComputedStyle(document.documentElement).getPropertyValue('--font-ui') || 'sans-serif'}`;
  for (const it of items) {
    it.lw = ctx.measureText(it.p.name).width + 14;
    const r = q<SVGRectElement>(it.label, 'rect');
    for (const [a, v] of Object.entries({ x: -it.lw / 2, y: -10, width: it.lw, height: 20 })) r.setAttribute(a, v.toFixed(1));
    const go = () => { if (active) o.open(it.p.key, it.icon); };
    it.icon.addEventListener('click', (e) => { e.stopPropagation(); go(); });
    it.icon.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  }

  const hits = (b: Box, taken: Box[]) => taken.some((t) => b[0] < t[2] && t[0] < b[2] && b[1] < t[3] && t[1] < b[3]);
  const around = (cx: number, cy: number, w: number, h: number): Box => [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
  function layout() {
    laidK = k;
    const pts = items.map((it) => [it.x * k, it.y * k]);
    // dół ikony: nad punktem, potem pary rozsuwane po osi, na której brakuje mniej
    const at = pts.map(([x, y]) => [x, y - LIFT]);
    for (let step = 0; step < 80; step++) {
      let moved = false;
      for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
        const dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], ox = W + GAP - Math.abs(dx), oy = H + GAP - Math.abs(dy);
        if (ox <= 0.1 || oy <= 0.1) continue;
        const a = ox <= oy ? 0 : 1, push = ((a ? oy : ox) / 2) * ((a ? dy : dx) < 0 ? -1 : 1);
        at[i][a] -= push; at[j][a] += push;
        moved = true;
      }
      if (!moved) break;
    }
    const taken: Box[] = [...at.map(([x, y]) => around(x, y - H / 2, W, H)), ...pts.map(([x, y]) => around(x, y, 7, 7))];
    /** pierwsze wolne miejsce przy ikonie: pod punktem, z boków, nad ikoną; null: brak */
    const spot = (i: number, w: number, h: number) => {
      const [x, y] = at[i], [px, py] = pts[i], side = W / 2 + w / 2 + 3;
      const c = [[px, Math.max(py, y) + 6 + h / 2], [x + side, y - H / 2], [x - side, y - H / 2], [x + side, y - h / 2], [x - side, y - h / 2], [x, y - H - 3 - h / 2]]
        .find(([cx, cy]) => !hits(around(cx, cy, w, h), taken));
      if (c) taken.push(around(c[0], c[1], w, h));
      return c;
    };
    const put = (el: SVGGElement, i: number, c: number[] | undefined, def: number[]) => {
      const [x, y] = c ?? def;
      el.setAttribute('transform', `translate(${(x - pts[i][0]).toFixed(1)} ${(y - pts[i][1]).toFixed(1)})`);
      el.classList.toggle('pi-crowded', !c);
    };
    items.forEach((it, i) => {
      const x = at[i][0] - pts[i][0], y = at[i][1] - pts[i][1];
      it.icon.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      it.stem.setAttribute('d', `M0 0L${x.toFixed(1)} ${(y - 4).toFixed(1)}`);
      put(it.label, i, spot(i, it.lw, 20), [at[i][0], at[i][1] + 14]);
    });
    // pieczątki po wszystkich podpisach: nazwa miejsca jest ważniejsza
    items.forEach((it, i) => { if (it.n) put(it.dishes, i, spot(i, it.n * STEP, STEP), pts[i]); });
  }
  const place = () => { for (const it of items) it.el.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${1 / k})`); };

  function sync() {
    const on = g.style.display !== 'none' && g.classList.contains('seamless-swap') && !svg.matches('.layer-this-month, .layer-passport, .layer-thread, .layer-areas');
    if (on === active) return;
    active = on;
    if (!on && g.contains(document.activeElement)) (document.activeElement as SVGElement).blur();
    g.querySelectorAll('[role="button"]').forEach((el) => el.setAttribute('tabindex', on ? '0' : '-1'));
  }
  new MutationObserver(sync).observe(svg, { attributes: true, attributeFilter: ['class'] });
  let movingT = 0;
  return {
    g, sync,
    hit(nk: number) {
      if (nk === k) return;
      k = nk;
      place();
      if (Math.abs(Math.log(k / (laidK || 1e-9))) > 0.03) layout();
    },
    moving() {
      g.classList.add('seamless-moving');
      clearTimeout(movingT);
      movingT = window.setTimeout(() => { g.classList.remove('seamless-moving'); if (laidK !== k) layout(); }, 200);
    },
    focus(on: boolean) { g.classList.toggle('seamless-focused', on); },
    reproject() {
      for (const it of items) [it.x, it.y] = o.project(it.p.at);
      if (k) { place(); layout(); }
    },
    /** dania miejsc (tagi stolicy, wczytywane w fokusie): id miejsca → id dań */
    setDishes(of: Map<string, string[]>) {
      for (const it of items) {
        const list = (of.get(it.p.id) ?? []).flatMap((id) => dishes.find((d) => d.id === id) ?? []).slice(0, MAX_DISHES);
        it.n = list.length;
        it.dishes.innerHTML = list.map((d, i) => `<g class="marker" role="button" tabindex="${active ? 0 : -1}" data-dish="${esc(d.id)}" style="${catVars(d.category)}" aria-label="${esc(d.name.it)}. Open the dish" transform="translate(${((i - (list.length - 1) / 2) * STEP).toFixed(1)} 0)"><title>${esc(d.name.it)}</title>
          <g class="marker-inner"><circle class="ring" r="${R}"/><circle class="stamp-inner" r="${R - 2.5}"/><use href="#ic-${iconFor(d)}" x="-6.5" y="-6.5" width="13" height="13"/></g></g>`).join('');
        it.dishes.querySelectorAll<SVGGElement>('.marker').forEach((m) => {
          const go = (e: Event) => { e.stopPropagation(); if (active) o.openDish(m.dataset.dish!); };
          m.addEventListener('click', go);
          m.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
        });
      }
      if (k) layout();
    },
  };
}
