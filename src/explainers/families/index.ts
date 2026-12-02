// „Family”: rodzina dania jako graf rodowodu na osi czasu (nie drzewo: dania mają po kilku rodziców).
// Linie mówią, co się zmienia między krewnymi i jak pewne jest pokrewieństwo. Treść: data.ts.
import './families.css';
import type { MountExplainer } from '../index';
import { dishes } from '../../data';
import { regionName } from '../../strings';
import { FAMILIES, type Evidence, type Family, type FamilyKey, type FamilyNode } from './data';
import { FAMILY_OF } from './members';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const KIND_LABEL: Record<Evidence, string> = { doc: 'Documented', told: 'Told, not proven', kin: 'Kin' };
const byDish = new Map(dishes.map((d) => [d.id, d]));

// ---------- geometria: oś czasu ściśnięta przed 1700 ----------
const W = 1120, NW = 160, NH = 46, LANE = 76, TOP = 46;
const x = (y: number) => (y < 1700 ? 82 + ((y - 1400) / 300) * 120 : 202 + ((y - 1700) / 325) * (W - 202 - 82));
const yOf = (n: FamilyNode) => TOP + n.lane * LANE + 30;
const SVG = 'http://www.w3.org/2000/svg';
function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element) {
  const e = document.createElementNS(SVG, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent?.appendChild(e);
  return e;
}

/** Krzywa od a do b i punkt na niej (parametr t) na podpis. */
function curve(a: FamilyNode, b: FamilyNode, t = 0.5) {
  const ax = x(a.at), ay = yOf(a), bx = x(b.at), by = yOf(b);
  const pt = (p0: number, p1: number, p2: number, p3: number) => { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; };
  if (bx - ax > NW + 24) {
    const sx = ax + NW / 2, ex = bx - NW / 2, mx = (sx + ex) / 2;
    return { d: `M${sx},${ay} C${mx},${ay} ${mx},${by} ${ex},${by}`, lx: pt(sx, mx, mx, ex), ly: pt(ay, ay, by, by) };
  }
  const down = by > ay;
  const sy = ay + (down ? NH / 2 : -NH / 2), ey = by + (down ? -NH / 2 : NH / 2), my = (sy + ey) / 2;
  return { d: `M${ax},${sy} C${ax},${my} ${bx},${my} ${bx},${ey}`, lx: pt(ax, ax, bx, bx), ly: pt(sy, my, my, ey) };
}

const subOf = (n: FamilyNode) => n.sub ?? (n.kind === 'dish' ? regionName(byDish.get(n.id)?.region ?? '') : '');

const LAYOUT = `
<div class="fm">
  <header class="fm-head">
    <div><p class="fm-kicker"></p><h1>Who begat whom</h1></div>
    <button type="button" class="fm-close" data-close>✕<span> Back</span></button>
    <div class="fm-tabs" role="tablist" aria-label="Dish families"></div>
  </header>
  <div class="fm-main">
    <section class="fm-board">
      <div class="fm-boardhead">
        <h2></h2>
        <span class="fm-tally"></span>
        <button type="button" class="fm-toggle" aria-pressed="false">Documented links only</button>
      </div>
      <p class="fm-intro"></p>
      <div class="fm-scroll"><svg class="fm-graph" role="group"></svg></div>
      <div class="fm-legend">
        <span><svg width="30" height="8" aria-hidden="true"><path d="M0 4H30" class="fm-l-doc"/></svg>Documented: a dated recipe, register or law</span>
        <span><svg width="30" height="8" aria-hidden="true"><path d="M0 4H30" class="fm-l-told"/></svg>Told, not proven</span>
        <span><svg width="30" height="8" aria-hidden="true"><path d="M1 4H30" class="fm-l-kin"/></svg>Kin by ingredients, no known descent</span>
        <span><svg width="30" height="10" aria-hidden="true"><rect x="0" y="2" width="30" height="6" rx="3" class="fm-l-range"/></svg>When it may have appeared</span>
        <span><svg width="30" height="12" aria-hidden="true"><rect x="1" y="1" width="28" height="10" class="fm-l-ghost"/></svg>Not on the map yet</span>
      </div>
      <p class="fm-note">Dates are the earliest record we could point to, not the day a dish was invented. A missing solid line means “no paper trail”, not “not related”.</p>
    </section>
    <aside class="fm-panel" aria-live="polite"></aside>
  </div>
</div>`;

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const graph = $<SVGSVGElement>('.fm-graph');
  const panel = $<HTMLElement>('.fm-panel');
  const toggle = $<HTMLButtonElement>('.fm-toggle');
  const home = ctx.dishId ? byDish.get(ctx.dishId) : undefined;

  $<HTMLElement>('.fm-kicker').textContent = home ? `Family · ${home.name.it}` : 'Dish families';
  $<HTMLElement>('.fm-close span').textContent = home ? ' Back to the dish' : ' Back to the map';
  $<HTMLElement>('.fm-close').setAttribute('aria-label', home ? 'Back to the dish' : 'Back to the map');
  $<HTMLElement>('.fm-close').addEventListener('click', close);

  let current: FamilyKey = (ctx.dishId && FAMILY_OF[ctx.dishId]) || 'ragu';
  let selected: string | null = ctx.dishId && FAMILY_OF[ctx.dishId] ? ctx.dishId : null;

  /** Zamknij nakładkę i przejdź pod adres w aplikacji (karta dania, inne objaśnienie). */
  const go = (hash: string) => { close(); location.hash = hash; };

  function renderTabs() {
    const tabs = $<HTMLElement>('.fm-tabs');
    tabs.innerHTML = (Object.keys(FAMILIES) as FamilyKey[]).map((k) =>
      `<button type="button" role="tab" class="fm-tab" data-fam="${k}" aria-selected="${k === current}"><b>${esc(FAMILIES[k].tab)}</b><small>${esc(FAMILIES[k].sub)}</small></button>`).join('');
    tabs.querySelectorAll<HTMLButtonElement>('[data-fam]').forEach((b) => (b.onclick = () => show(b.dataset.fam as FamilyKey)));
  }

  function renderGraph(f: Family) {
    const H = TOP + f.lanes * LANE + 30;
    graph.setAttribute('viewBox', `0 0 ${W} ${H}`);
    graph.setAttribute('aria-label', f.title);
    graph.replaceChildren();
    graph.classList.toggle('fm-doconly', toggle.getAttribute('aria-pressed') === 'true');

    const defs = el('defs', {}, graph);
    for (const t of ['doc', 'told']) {
      const m = el('marker', { id: `fm-arr-${t}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 z', class: `fm-arr-${t}` }, m);
    }

    const axis = el('g', { class: 'fm-axis', 'aria-hidden': 'true' }, graph);
    for (const [lab, yr] of [['earlier', 1550], ['1700', 1700], ['1750', 1750], ['1800', 1800], ['1850', 1850], ['1900', 1900], ['1950', 1950], ['2000', 2000]] as const) {
      el('line', { x1: x(yr), x2: x(yr), y1: 22, y2: H - 6, class: yr === 1550 ? 'fm-break' : '' }, axis);
      el('text', { x: x(yr), y: 14, 'text-anchor': 'middle' }, axis).textContent = lab;
    }

    const byId = new Map(f.nodes.map((n) => [n.id, n]));
    const eg = el('g', {}, graph), ng = el('g', {}, graph);
    for (const e of f.edges) {
      const p = curve(byId.get(e.from)!, byId.get(e.to)!, e.lt);
      const g = el('g', { class: `fm-edge fm-${e.t}`, 'data-from': e.from, 'data-to': e.to, 'aria-hidden': 'true' }, eg);
      const path = el('path', { d: p.d }, g);
      if (e.t !== 'kin') path.setAttribute('marker-end', `url(#fm-arr-${e.t})`);
      el('text', { x: p.lx, y: p.ly + 4, 'text-anchor': 'middle' }, g).textContent = e.label;
    }

    for (const n of f.nodes) {
      const cx = x(n.at), cy = yOf(n);
      const dish = n.kind === 'dish' ? byDish.get(n.id) : undefined;
      const g = el('g', { class: `fm-node fm-${n.kind}${n.id === ctx.dishId ? ' fm-home' : ''}`, tabindex: 0, role: 'button', 'data-id': n.id, 'aria-label': n.kind === 'jump' ? n.name : `${n.name}, ${subOf(n)}` }, ng);
      if (n.range) el('rect', { class: 'fm-range', x: x(n.range[0]), y: cy - 4, width: Math.max(2, x(n.range[1]) - x(n.range[0])), height: 8, rx: 4 }, g);
      el('rect', { class: 'fm-shadow', x: cx - NW / 2 + 3, y: cy - NH / 2 + 3, width: NW, height: NH, rx: 3 }, g);
      el('rect', { class: 'fm-card', x: cx - NW / 2, y: cy - NH / 2, width: NW, height: NH, rx: n.kind === 'idea' ? 23 : 3 }, g);
      if (dish) el('rect', { x: cx - NW / 2 + 1, y: cy - NH / 2 + 1, width: 5, height: NH - 2, style: `fill:var(--cat-${dish.category})` }, g);
      const off = dish ? 3 : 0;
      el('text', { class: 'fm-n', x: cx + off, y: n.kind === 'jump' ? cy + 5 : cy - 2, 'text-anchor': 'middle' }, g).textContent = n.name;
      if (n.kind !== 'jump') el('text', { class: 'fm-s', x: cx + off, y: cy + 14, 'text-anchor': 'middle' }, g).textContent = subOf(n);
      const act = () => (n.jump ? show(n.jump) : select(n.id));
      g.addEventListener('click', act);
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(); } });
      g.addEventListener('mouseenter', () => highlight(n.id));
      g.addEventListener('mouseleave', () => highlight(selected));
      g.addEventListener('focus', () => highlight(n.id));
      g.addEventListener('blur', () => highlight(selected));
    }

    const c = { doc: 0, told: 0, kin: 0 };
    f.edges.forEach((e) => c[e.t]++);
    $<HTMLElement>('.fm-tally').innerHTML = `<b>${c.doc}</b> documented · <b>${c.told}</b> told · <b>${c.kin}</b> kin`;
    $<HTMLElement>('.fm-boardhead h2').textContent = f.title;
    $<HTMLElement>('.fm-intro').textContent = f.intro;
  }

  function highlight(id: string | null) {
    graph.classList.toggle('fm-dim', !!id);
    graph.querySelectorAll('.fm-on, .fm-sel').forEach((e) => e.classList.remove('fm-on', 'fm-sel'));
    if (!id) return;
    const node = graph.querySelector(`.fm-node[data-id="${id}"]`);
    node?.classList.add('fm-on');
    if (id === selected) node?.classList.add('fm-sel');
    graph.querySelectorAll<SVGGElement>(`.fm-edge[data-from="${id}"], .fm-edge[data-to="${id}"]`).forEach((e) => {
      e.classList.add('fm-on');
      for (const k of [e.dataset.from, e.dataset.to]) graph.querySelector(`.fm-node[data-id="${k}"]`)?.classList.add('fm-on');
    });
  }

  function renderPanel() {
    const f = FAMILIES[current];
    const n = selected ? f.nodes.find((x) => x.id === selected) : undefined;
    if (!n) {
      const onMap = f.nodes.filter((x) => x.kind === 'dish').length;
      panel.innerHTML = `<p class="fm-k">${esc(f.tab)}</p><h3>${esc(f.title)}</h3><p class="fm-it">${onMap} dishes on the map</p>
        <p>${esc(f.intro)}</p><p class="fm-muted">Pick a dish to see what it took from its relatives, and how sure we are.</p>
        ${f.anatomy ? `<button type="button" class="fm-cta" data-anatomy>What’s in it: the anatomy →</button>` : ''}
        ${(f.also ?? []).map((a) => `<button type="button" class="fm-cta" data-fam="${a.fam}">${esc(a.label)}</button>`).join('')}`;
    } else {
      const byId = new Map(f.nodes.map((x) => [x.id, x]));
      const dish = n.kind === 'dish' ? byDish.get(n.id) : undefined;
      const status = dish ? `<span class="fm-status">On the map · ${esc(regionName(dish.region))}${dish.canon ? ' · Canon 200' : ''}</span>`
        : n.kind === 'ghost' ? `<span class="fm-status fm-out">Not on the map yet</span>`
        : `<span class="fm-status fm-out">Technique or idea, not a dish</span>`;
      const yr = (y: number) => (y < 1700 ? 'before 1700' : String(y));
      const when = n.kind === 'idea' && !n.range ? ''
        : n.undated && n.range ? `No dated first record found. Placed by estimate, somewhere between ${yr(n.range[0])} and ${n.range[1]}.`
        : n.range ? `First dated record: ${n.at}. Probably older, possibly from ${yr(n.range[0])}.`
        : `First dated record: ${n.at}.`;
      const rels = f.edges.filter((e) => e.from === n.id || e.to === n.id).map((e) => {
        const other = byId.get(e.from === n.id ? e.to : e.from)!;
        const dir = e.t === 'kin' ? 'Kin of' : e.to === n.id ? 'From' : 'Gave rise to';
        return `<li><span class="fm-badge fm-${e.t}">${KIND_LABEL[e.t]}</span><span class="fm-who">${dir} ${esc(other.name)}</span>: ${esc(e.label)}<span class="fm-why">${esc(e.why)}</span></li>`;
      }).join('');
      const facts = (n.facts ?? []).map((ft) => `<li><span class="fm-badge fm-${ft.t}">${KIND_LABEL[ft.t]}</span>${esc(ft.text)}${ft.src ? ` <a href="${esc(ft.src)}" target="_blank" rel="noopener">source</a>` : ''}</li>`).join('');
      const isHome = n.id === ctx.dishId;
      panel.innerHTML = `<p class="fm-k"><button type="button" class="fm-back">← ${esc(f.title)}</button></p>
        <h3>${esc(n.name)}</h3><p class="fm-it">${esc(n.it ?? (dish ? dish.name.it : n.sub ?? ''))}</p>${status}
        <p>${esc(n.note)}</p>${when ? `<p class="fm-muted fm-when">${when}</p>` : ''}
        ${rels ? `<h4>Relatives</h4><ul class="fm-rel">${rels}</ul>` : ''}
        ${facts ? `<h4>On the record</h4><ul class="fm-rel">${facts}</ul>` : ''}
        <div class="fm-actions">
          ${dish && !isHome ? `<button type="button" class="fm-cta" data-dish="${esc(n.id)}">Open dish card</button>` : ''}
          ${isHome ? `<button type="button" class="fm-cta" data-close>Back to the dish</button>` : ''}
          ${f.anatomy && n.kind !== 'idea' ? `<button type="button" class="fm-cta" data-anatomy="${dish ? esc(n.id) : ''}">What’s in it →</button>` : ''}
        </div>`;
      panel.querySelector('.fm-back')!.addEventListener('click', () => select(null));
    }
    panel.querySelectorAll<HTMLButtonElement>('[data-fam]').forEach((b) => (b.onclick = () => show(b.dataset.fam as FamilyKey)));
    panel.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => go(`#dish/${encodeURIComponent(b.dataset.dish!)}`)));
    panel.querySelectorAll<HTMLButtonElement>('[data-close]').forEach((b) => (b.onclick = close));
    panel.querySelectorAll<HTMLButtonElement>('[data-anatomy]').forEach((b) => (b.onclick = () => {
      const d = b.dataset.anatomy || ctx.dishId;
      go(`#explainer/roman-pasta${d && FAMILY_OF[d] === 'roman' ? `/${encodeURIComponent(d)}` : ''}`);
    }));
  }

  function select(id: string | null) {
    selected = id;
    highlight(id);
    renderPanel();
  }

  function show(key: FamilyKey) {
    current = key;
    selected = null;
    renderTabs();
    renderGraph(FAMILIES[key]);
    renderPanel();
  }

  toggle.addEventListener('click', () => {
    const on = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(on));
    graph.classList.toggle('fm-doconly', on);
  });

  renderTabs();
  renderGraph(FAMILIES[current]);
  highlight(selected);
  renderPanel();
  // Na wąskim ekranie przewiń graf do wybranego dania.
  const sel = selected && graph.querySelector<SVGGElement>(`.fm-node[data-id="${selected}"]`);
  if (sel) requestAnimationFrame(() => sel.scrollIntoView?.({ block: 'nearest', inline: 'center' }));
  $<HTMLElement>('.fm-close').focus();

  return () => root.replaceChildren();
};
