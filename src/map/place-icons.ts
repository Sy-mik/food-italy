// Małe ikony miejsc (dawne naklejki: ?icons=off), te same na mapie kraju (src/map/seamless.ts, createStickers) i na
// planszy stolicy (regions/flat/index.ts, svgLayer). Ikona ma stały rozmiar na ekranie i stoi nad prawdziwym punktem
// miejsca, a pod nią zawsze leży karteczka z nazwą i krążkami dań (przy stolicy: miejsc w niej, zamiast szlaku). Gdy ikony
// z karteczkami na siebie wchodzą, rozsuwają się o tyle, ile trzeba, więc z przybliżaniem wracają na swoje miejsca. Układ
// zależy tylko od przybliżenia, więc przy przejściu z mapy do planszy ikony stoją w miejscu. Region z lupą miasta (`inset`,
// Rzym) ma miejsca stolicy w lupie: ona leży na mapie i rośnie razem z nią, a ikony z karteczkami ją omijają.
import { sticker, tapeSvg } from '../explainers/capitals/regions/flat/art';
import { esc, glyphSvg, insetSvg, stampSvg, trailStamp } from '../explainers/capitals/regions/flat/marks';
import type { FlatLayout, FlatRegion } from '../explainers/capitals/regions/flat/region';
import { unfilter } from '../explainers/capitals/regions/flat/unfilter';
import { isPhone } from '../bottom-sheet';
import { dishes } from '../data';

/** kategorie dań dla filtra: styl z main.ts (applyCats) przygasza elementy, których `data-cats` nie zawiera wybranej kategorii */
const cats = (pucks: Puck[]) => `data-cats="${pucks.map((q) => dishes.find((d) => d.id === q.dish)?.category ?? '').join(' ')}"`;

const NS = 'http://www.w3.org/2000/svg';
/** px ekranu: ikona (na telefonie mniejsza, region ma tam ok. 230 px), odstęp między ikonami, wysokość ikony nad punktem */
const PHONE = isPhone(), W = PHONE ? 40 : 54, H = W * 0.8, GAP = 4, LIFT = 6;
/** promień i rozstaw krążków, wysokość karteczki, wielkość pisma, zapas pola dotyku dookoła (karteczka 28 px + 2 × 8 = 44 px) */
const [R, STEP, LH, FS, SLACK] = PHONE ? [12, 26, 28, 14, 8] : [10, 22, 24, 16, 0];
type Box = [number, number, number, number];
/** krążek na podpisie: danie miejsca albo miejsce w stolicy (`key`) z daniem lub rysunkiem */
interface Puck { dish?: string; glyph?: string; key?: string; label: string }
export interface PlaceIcon { key: string; art: string; label: string; name: string; at: [number, number]; pucks: Puck[] }
export interface PlaceHit { key: string; dish?: string }

/** Ikony regionu z układu mapy z papieru: miejsca na swoich punktach (bez przesunięcia `off`) i stolica z miejscami w niej. */
export function iconsOf(M: FlatRegion, L: FlatLayout, vigs: Record<string, string> = M.vig): PlaceIcon[] {
  const it = (id: string) => dishes.find((d) => d.id === id)?.name.it ?? id;
  return [
    // stolica pierwsza: jej podpis wybiera miejsce przed innymi
    { key: M.city, art: vigs[L.city.vig], name: L.city.name, label: L.city.name, at: L.city.pt,
      pucks: M.inset ? [] : L.stamps.map((s) => ({ key: `${M.city}/${s.id}`, dish: s.dish, glyph: s.glyph, label: `${s.short}: open the place` })) },
    ...L.spots.map((s): PlaceIcon => {
      const [ox, oy] = M.spots[s.id].off ?? [0, 0];
      return { key: `${M.city}/${s.id}`, art: vigs[s.vig], name: s.name, label: s.pt ? s.name : `${s.name}, ${s.sub}`, at: [s.at[0] - ox, s.at[1] - oy],
        pucks: s.dishes.map((d) => ({ dish: d, label: `${it(d)}. Open the dish` })) };
    }),
  ];
}

export function createPlaceIcons(o: {
  /** grupa ikon staje przed tym elementem, w układzie kamery (skala k) */
  before: Element;
  /** przedrostek identyfikatorów (mapa i plansza są w dokumencie naraz) */
  uid: string;
  R: FlatRegion; L: FlatLayout;
  icons: PlaceIcon[];
  /** punkt miejsca (km mapy z papieru) → px mapy przy k = 1 */
  project: (at: [number, number]) => [number, number];
  /** widoczny zakres x (px od początku mapy): ikony z kadru i ich karteczki nie wychodzą za jego krawędź */
  view?: () => [number, number];
  /** bez nich (plansza) ikony tylko się rysują, a kliknięcia rozpoznaje pick() */
  open?: (key: string, trigger: Element) => void; openDish?: (id: string) => void;
}) {
  const vig = `${o.uid}-piV`, dot = `${o.uid}-piC`, lensF = `${o.uid}-piL`;
  const stick = (id: string, r: number, dy: number) => `<filter id="${id}"><feMorphology in="SourceAlpha" operator="dilate" radius="${r}"/><feFlood flood-color="#fbf4e4"/><feDropShadow dx="${dy / 2}" dy="${dy}" flood-color="#1d1208" flood-opacity=".5"/></filter>`;
  // rożen kręci na planszy pętla w regions/flat/index.ts; mała ikona stoi w położeniu startowym
  const still = (art: string) => art.replace(/data-spit="(\S+) (\S+) (\S+)[^"]*"/g, 'transform="translate($1 $2) rotate($3)"');
  // lupa miasta: plan i pieczątki w km mapy z papieru (`b`: pole trafienia), widać ją w fokusie i na planszy
  const { R: M, L } = o, ins = M.inset, ui = M.ui ?? 1, [cx, cy] = L.city.pt;
  const stamps = ins ? L.stamps.map((s) => {
    const { svg, rect: [x0, y0, x1, y1] } = trailStamp(M, s, L.city.pt, ui, { filter: lensF, uid: `${o.uid}-${s.id}` });
    return { key: `${M.city}/${s.id}`, s, svg, b: [x0, Math.min(y0, s.at[1] - 5 * ui), x1, y1] as Box };
  }) : [];
  const lens = ins ? `<g class="pi-lens seamless-label"><g class="seamless-inset">${insetSvg(M, L.city.pt, ui, lensF, `${o.uid}-ins`)}</g>${stamps.map(({ key, s, svg, b }) =>
    `<g class="seamless-sticker fm-pl" data-key="${esc(key)}" ${cats([{ dish: s.dish, label: s.short }])} role="button" tabindex="-1" aria-label="${esc(`${s.short}: open the place`)}"><title>${esc(s.short)}</title>${svg}<rect class="seamless-hit" x="${b[0]}" y="${b[1]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}"/></g>`).join('')}</g>` : '';
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'seamless-stickers place-icons fm');
  g.style.setProperty('--fm-k', String(ui));
  g.style.setProperty('--pi-fs', `${FS}px`);
  g.style.display = 'none';
  g.innerHTML = `<defs>${stick(vig, 3.6, 2)}${stick(dot, 0.6, 0.8)}${stick(lensF, 0.9, 0.5)}</defs>${lens}` + o.icons.map(() => '<g class="pi-lead"><path class="pi-stem"/><circle class="pi-pin" r="3"/></g>').join('') + o.icons.map((p, i) => `<g class="pi-place">
    <g class="seamless-sticker" data-key="${esc(p.key)}" ${cats(p.pucks)} role="button" tabindex="-1" aria-label="${esc(`${p.label}: open the place`)}">
      <g class="pi-icon"><g class="pi-art">${sticker(still(p.art), `translate(${-W / 2} ${-H}) scale(${W / 100})`, vig)}</g><rect class="seamless-hit" x="${-W / 2}" y="${-H}" width="${W}" height="${H}"/></g>
      <g class="pi-label"><rect class="pi-shade" x="1" y="${-LH / 2 + 2}" height="${LH}" rx="2"/><rect class="pi-box seamless-hit" y="${-LH / 2}" height="${LH}" rx="2"/><text x="7" y="5">${esc(p.name)}</text><g class="pi-tape"/></g></g>
    <g class="pi-pucks">${p.pucks.map((q, j) => `<g class="seamless-puck" data-puck="${j}" ${cats([q])} role="button" tabindex="-1" aria-label="${esc(q.label)}"><title>${esc(q.label)}</title>${q.glyph ? glyphSvg(q.glyph, 0, 0, R, dot) : q.dish ? stampSvg(q.dish, 0, 0, R, `${o.uid}-${i}-${j}`, dot) : ''}<rect class="seamless-hit" x="${-STEP / 2}" y="${-LH / 2}" width="${STEP}" height="${LH}"/></g>`).join('')}</g></g>`).join('');
  o.before.before(g);
  unfilter(g);
  const svg = (o.before as SVGElement).ownerSVGElement!;
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = `italic 600 ${FS}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'serif'}`;
  // kreski i punkty leżą pod wszystkimi ikonami: kreska jednego miejsca nie przecina karteczki innego
  const leads = [...g.querySelectorAll<SVGGElement>('g.pi-lead')];
  const items = [...g.querySelectorAll<SVGGElement>('g.pi-place')].map((el, i) => ({
    el, lead: leads[i], p: o.icons[i], x: 0, y: 0, w: 0, lw: ctx.measureText(o.icons[i].name).width + 14,
    icon: el.querySelector<SVGGElement>('.pi-icon')!, stem: leads[i].querySelector<SVGPathElement>('.pi-stem')!, label: el.querySelector<SVGGElement>('.pi-label')!,
    box: el.querySelector<SVGRectElement>('.pi-box')!, shade: el.querySelector('.pi-shade')!, tape: el.querySelector('.pi-tape')!,
    pucks: [...el.querySelectorAll<SVGGElement>('.seamless-puck')],
  }));
  /** pola trafienia z ostatniego układu (px od początku mapy), krążki przed ikonami */
  let zones: { b: Box; hit: PlaceHit }[] = [];
  let k = 0, laidK = 0, active = false, focused = false;

  const wire = (el: Element, go: () => void) => {
    const run = (e: Event) => { e.stopPropagation(); if (active) go(); };
    el.addEventListener('click', run);
    el.addEventListener('keydown', (e) => { const key = (e as KeyboardEvent).key; if (key === 'Enter' || key === ' ') { e.preventDefault(); run(e); } });
  };
  for (const it of items) {
    const main = it.el.querySelector<SVGGElement>('.seamless-sticker')!;
    wire(main, () => o.open?.(it.p.key, main));
    it.pucks.forEach((el, j) => wire(el, () => { const q = it.p.pucks[j]; if (q.key) o.open?.(q.key, el); else o.openDish?.(q.dish!); }));
  }

  const lensEl = g.querySelector<SVGGElement>('.pi-lens'), stampEls = [...g.querySelectorAll<SVGGElement>('.pi-lens > .seamless-sticker')];
  stampEls.forEach((el, i) => wire(el, () => o.open?.(stamps[i].key, el)));

  /** prostokąt w km mapy z papieru → px od początku mapy */
  const toPx = ([x0, y0, x1, y1]: Box) => [o.project([x0, y0]), o.project([x1, y1])].flat().map((v) => v * k) as Box;
  function layout() {
    laidK = k;
    const pts = items.map((it) => [it.x * k, it.y * k]);
    // blok: ikona i karteczka pod nią; `at` to środek jego dolnej krawędzi. Miejsce na krążki jest liczone też bez fokusu,
    // kiedy ich nie widać, żeby wejście w fokus nie przestawiało ikon
    const bw = items.map((it) => Math.max(W, it.lw + it.pucks.length * STEP)), BH = H + LH;
    const at = pts.map(([x, y]) => [x, y - LIFT]);
    const lx = cx + (ins?.off[0] ?? 0), ly = cy + (ins?.off[1] ?? 0), lr = (ins?.r ?? 0) + 1.6 * ui;
    const lensBox = ins && focused ? toPx([lx - lr, ly - lr - 5 * ui, lx + lr, ly + lr]) : null;
    const [v0, v1] = o.view?.() ?? [-Infinity, Infinity];
    // pary rozsuwane po osi, na której brakuje mniej, zawsze w stronę, po której leżą ich punkty (nie chwilowe położenie
    // bloków), żeby przy przybliżaniu sąsiednie miejsca nie zamieniały się miejscami
    for (let step = 0; step < 80; step++) {
      let moved = false;
      for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
        const dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], w = (bw[i] + bw[j]) / 2;
        if (w + GAP - Math.abs(dx) <= 0.1 || BH + GAP - Math.abs(dy) <= 0.1) continue;
        const sx = pts[j][0] < pts[i][0] ? -1 : 1, sy = pts[j][1] < pts[i][1] ? -1 : 1, ox = w + GAP - sx * dx, oy = BH + GAP - sy * dy;
        const a = ox <= oy ? 0 : 1, push = a ? (oy / 2) * sy : (ox / 2) * sx;
        at[i][a] -= push; at[j][a] += push;
        moved = true;
      }
      at.forEach((p, i) => {
        const hw = bw[i] / 2;
        if (lensBox) {
          // lupa stoi w miejscu: blok wychodzi z niej najkrótszą drogą
          const [a, d] = [[0, lensBox[0] - GAP - (p[0] + hw)], [0, lensBox[2] + GAP - (p[0] - hw)], [1, lensBox[1] - GAP - p[1]], [1, lensBox[3] + GAP - (p[1] - BH)]]
            .reduce((m, c) => (Math.abs(c[1]) < Math.abs(m[1]) ? c : m));
          if (p[0] + hw > lensBox[0] && p[0] - hw < lensBox[2] && p[1] > lensBox[1] && p[1] - BH < lensBox[3]) { p[a] += d; moved = true; }
        }
        if (pts[i][0] < v0 || pts[i][0] > v1) return;
        const x = Math.max(v0 + hw, Math.min(v1 - hw, p[0]));
        if (Math.abs(x - p[0]) > 0.1) { p[0] = x; moved = true; }
      });
      if (!moved) break;
    }
    zones = lensBox ? stamps.map((s) => ({ b: toPx(s.b), hit: { key: s.key } })) : [];
    items.forEach((it, i) => {
      const [px, py] = pts[i], x = at[i][0] - px, y = at[i][1] - py, w = it.lw + (focused ? it.pucks.length * STEP : 0), left = x - w / 2, mid = y - LH / 2;
      // karteczka lekko przekrzywiona wokół swojego środka, krążki idą za nią
      const tilt = (it.p.name.length % 3) - 1.2, slope = Math.tan((tilt * Math.PI) / 180);
      it.icon.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - LH).toFixed(1)})`);
      it.stem.setAttribute('d', `M0 0L${x.toFixed(1)} ${(y - 4).toFixed(1)}`);
      it.label.setAttribute('transform', `translate(${left.toFixed(1)} ${mid.toFixed(1)}) rotate(${tilt.toFixed(1)} ${(w / 2).toFixed(1)} 0)`);
      if (it.w !== w) {
        it.w = w;
        for (const el of [it.box, it.shade]) el.setAttribute('width', w.toFixed(1));
        it.tape.innerHTML = tapeSvg(0, -LH / 2, w, 2.4);
      }
      it.pucks.forEach((el, j) => {
        const qx = left + it.lw + STEP * (j + 0.5) - 3, q = it.p.pucks[j];
        el.setAttribute('transform', `translate(${qx.toFixed(1)} ${(mid + (qx - x) * slope).toFixed(1)})`);
        // w górę pole sięga o zapas na własną ikonę, inaczej krążek tuż pod nią miałby na telefonie mniej niż 44 px
        if (focused) zones.unshift({ b: [px + qx - STEP / 2, py + mid - LH / 2 - SLACK, px + qx + STEP / 2, py + mid + LH / 2], hit: q.key ? { key: q.key } : { key: it.p.key, dish: q.dish } });
      });
      zones.push({ b: [px + x - W / 2, py + y - BH, px + x + W / 2, py + y - LH], hit: { key: it.p.key } }, { b: [px + left, py + y - LH, px + left + w, py + y], hit: { key: it.p.key } });
    });
  }
  // szerokość liczona przed wczytaniem kroju pisma byłaby z kroju zastępczego
  void document.fonts.load(ctx.font).then(() => { for (const it of items) it.lw = ctx.measureText(it.p.name).width + 14; if (k) layout(); });
  const place = () => { for (const it of items) for (const el of [it.lead, it.el]) el.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${1 / k})`); };

  function sync() {
    const on = !!o.open && g.style.display !== 'none' && g.classList.contains('seamless-swap') && !svg.matches('.layer-this-month, .layer-passport, .layer-thread, .layer-areas');
    if (on === active) return;
    active = on;
    if (!on && g.contains(document.activeElement)) (document.activeElement as SVGElement).blur();
    g.querySelectorAll('[role="button"]').forEach((el) => el.setAttribute('tabindex', on ? '0' : '-1'));
  }
  if (o.open) new MutationObserver(sync).observe(svg, { attributes: true, attributeFilter: ['class'] });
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
    focus(on: boolean) { g.classList.toggle('seamless-focused', on); if (on !== focused) { focused = on; if (k) layout(); } },
    reproject() {
      for (const it of items) [it.x, it.y] = o.project(it.p.at);
      if (lensEl) {
        // km → px mapy: macierz liczona w punkcie miasta, jak spód regionu
        const p = o.project([cx, cy]), [a, b] = o.project([cx + 1, cy]).map((v, i) => v - p[i]), [c, d] = o.project([cx, cy + 1]).map((v, i) => v - p[i]);
        lensEl.setAttribute('transform', `matrix(${[a, b, c, d, p[0] - a * cx - c * cy, p[1] - b * cx - d * cy].map((v) => v.toFixed(5)).join(' ')})`);
      }
      if (k) { place(); layout(); }
    },
    /** miejsce albo danie w punkcie (px od początku mapy przy bieżącym przybliżeniu) */
    pick(x: number, y: number): PlaceHit | null {
      // układ liczy się od nowa dopiero po zmianie przybliżenia o 3% (hit), więc pola są w px z chwili układu
      x *= laidK / k; y *= laidK / k;
      // najbliższe pole w zasięgu palca; trafione wprost ma odległość 0, a z równych wygrywa pierwsze (krążki przed ikonami)
      let best: PlaceHit | null = null, min = Infinity;
      for (const { b, hit } of zones) {
        const d = Math.max(b[0] - x, x - b[2], b[1] - y, y - b[3], 0);
        if (d <= SLACK && d < min) { min = d; best = hit; }
      }
      return best;
    },
    /** podświetlenie miejsca wskazanego poza mapą (panel planszy) */
    highlight(key: string) {
      stampEls.forEach((el, i) => el.classList.toggle('on', stamps[i].key === key));
      for (const it of items) {
        it.el.querySelector('.seamless-sticker')!.classList.toggle('on', it.p.key === key);
        it.pucks.forEach((el, j) => el.classList.toggle('on', !!key && it.p.pucks[j].key === key));
      }
    },
  };
}
