// Plansza „Volcanic wines” (PLAN-WINA krok 10, pomysł 4): mapa Włoch ze znacznikami obszarów wulkanicznych i karta obszaru
// z winami z mapy. Treść wyłącznie z data.ts (urzędowe specyfikacje win). Znacznik to punkt, nie zasięg gleb.
import './volcanic.css';
import { geoPath } from 'd3-geo';
import type { MountBoard } from '../types';
import { createProjection, loadRegions, type Geo, type RegionProps } from '../../../map/geo';
import { regionName } from '../../../strings';
import { wines, type WineEntry } from '../../data';
import { stampOf } from '../../panel';
import { DISTRICTS, SHARE_LABEL, type District, type VWine } from './data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = new Map(wines.map((w) => [w.id, w]));
type Row = VWine & { w: WineEntry };
type Live = Omit<District, 'wines'> & { wines: Row[] };
/** Tylko wina, które są dziś w data/wines (wpis mógł zniknąć albo zmienić id). */
const LIVE: Live[] = DISTRICTS.map((d) => ({ ...d, wines: d.wines.filter((v) => byId.has(v.id)).map((v) => ({ ...v, w: byId.get(v.id)! })) }));
const TOTAL = LIVE.reduce((n, d) => n + d.wines.length, 0);

const srcLabel = (u: string) => (u.includes('catalogoviti') ? 'Production rules (disciplinare), MASAF vine catalogue' : `it.wikipedia: ${decodeURIComponent(u.split('/wiki/')[1] ?? u).replace(/_/g, ' ')}`);
const link = (u: string, text = srcLabel(u)) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(text)}</a>`;

/** Znacznik: stożek ze ściętym wierzchołkiem; dym tylko przy czynnych wulkanach, przerywany kontur, gdy win nie ma jeszcze na mapie. */
function markerSvg(d: Live) {
  const smoke = d.active ? '<circle class="vo-smoke" cx="1.2" cy="-7.2" r="1.8"/><circle class="vo-smoke" cx="3.8" cy="-10.2" r="2.4"/><path class="vo-lava" d="M-1.9 -4.4h3.8l-0.9 2.4h-2z"/>' : '';
  return `<circle class="vo-hit" r="11"/><path class="vo-cone" d="M-6.2 4.4L-1.9 -4.4h3.8L6.2 4.4z"/>${smoke}`;
}

export const mount: MountBoard = (root, close, ctx) => {
  // wino spoza planszy (np. adres wpisany ręcznie) nie trafia do nagłówka
  const home = ctx.drinkId ? LIVE.find((d) => d.wines.some((r) => r.id === ctx.drinkId)) : undefined;
  const from = home ? byId.get(ctx.drinkId!) : undefined;
  let current = home?.id ?? 'etna';

  root.innerHTML = `<div class="vo">
    <header class="xp-bar vo-head"><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Volcanic wines</h1>
      <p class="vo-lead">The production rules of ${TOTAL} wines on our map describe ground that volcanoes made in their zones: lava, basalt, ash and tuff. Pick an area to see its wines.${from ? ` Showing the ground under <b>${esc(from.name.it)}</b>.` : ''}</p>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="vo-main">
      <section class="vo-fig" aria-label="Map of volcanic wine areas">
        <svg class="vo-map" role="img"></svg>
        <ul class="vo-key">
          <li><svg viewBox="-8 -13.5 16 19" aria-hidden="true"><g class="vo-mk is-active">${markerSvg({ active: true } as Live)}</g></svg>Active volcano</li>
          <li><svg viewBox="-8 -13.5 16 19" aria-hidden="true"><g class="vo-mk">${markerSvg({} as Live)}</g></svg>Volcanic ground</li>
          <li><svg viewBox="-8 -13.5 16 19" aria-hidden="true"><g class="vo-mk is-empty">${markerSvg({} as Live)}</g></svg>Wines not on our map yet</li>
        </ul>
      </section>
      <div class="vo-side">
        <nav class="vo-tabs" aria-label="Volcanic areas, north to south">${LIVE.map((d) => `<button type="button" data-d="${d.id}">${esc(d.name)}<b>${d.wines.length || '–'}</b></button>`).join('')}</nav>
        <article class="vo-card" aria-live="polite"></article>
      </div>
    </div>
    <footer class="vo-foot"><h2>How a wine gets on this board</h2>
      <p>Its official production rules (the <i>disciplinare</i>, in the article on the link with the land) must describe volcanic soil or rock in its zone. “Mostly” and “partly” follow the wording of those rules. A marker stands at the volcano or town it is named after; it does not draw how far the volcanic ground reaches. One exception: for Colli Euganei the source is the wine’s it.wikipedia article.</p></footer>
  </div>`;

  const svg = root.querySelector<SVGSVGElement>('.vo-map')!;
  const card = root.querySelector<HTMLElement>('.vo-card')!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.vo-tabs button')];

  function renderCard() {
    const d = LIVE.find((x) => x.id === current)!;
    const srcs = [...new Set([...d.factsSrc, d.at.src])];
    card.innerHTML = `<p class="vo-kind">${esc(d.kind)}</p>
      <h2 class="vo-title">${esc(d.title)}</h2>
      <p class="vo-where">${esc(regionName(d.region))} · marker at ${esc(d.at.of)}</p>
      <ul class="vo-facts">${d.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <h3 class="vo-h3">${d.wines.length ? `Wines on our map: ${d.wines.length}` : 'Wines on our map'}</h3>
      ${d.wines.length ? `<ul class="vo-wines">${d.wines.map((r) => `<li class="${r.id === from?.id ? 'is-focus' : ''}">
        <button type="button" class="vo-wine" data-drink="${esc(r.id)}">${stampOf({ ...r.w, type: 'wine' }, 36)}<span><strong>${esc(r.w.name.it)}</strong><small>${r.w.denomination} · ${esc(regionName(r.w.region))}</small></span><em class="vo-share vo-${r.share}">${SHARE_LABEL[r.share]}</em></button>
        <p class="vo-note">${esc(r.note)} ${link(r.src, 'Source')}</p></li>`).join('')}</ul>` : ''}
      ${d.notYet?.length ? `<p class="vo-notyet"><b>Not on our map yet:</b> ${d.notYet.map(esc).join(', ')}.</p>` : ''}
      <h3 class="vo-h3">Sources</h3><ul class="vo-src">${srcs.map((s) => `<li>${link(s)}</li>`).join('')}</ul>`;
    card.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  }
  function mark() {
    tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.d === current)));
    svg.querySelectorAll<SVGGElement>('.vo-mk').forEach((g) => g.classList.toggle('is-on', g.dataset.d === current));
    // wybrany znacznik na wierzch
    const on = svg.querySelector<SVGGElement>('.vo-mk.is-on');
    on?.parentNode?.appendChild(on);
  }
  function select(id: string, scrollTab = true) {
    current = id;
    mark();
    renderCard();
    card.scrollTop = 0;
    // pasek przycisków przewijamy tylko w poziomie (scrollIntoView ruszałoby też całą planszę)
    const tab = tabs.find((b) => b.dataset.d === id), strip = tab?.parentElement;
    if (scrollTab && tab && strip && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = tab.offsetLeft - strip.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
  }
  tabs.forEach((b) => (b.onclick = () => select(b.dataset.d!, false)));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;

  let alive = true;
  void loadRegions().then((r) => {
    if (!alive) return;
    const regions = r.regions as Geo<RegionProps>[];
    const W = 400, H = 480;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('aria-label', `Italy with ${LIVE.length} volcanic wine areas: ${LIVE.map((d) => d.name).join(', ')}`);
    const projection = createProjection().fitExtent([[6, 14], [W - 6, H - 6]], { type: 'FeatureCollection', features: regions });
    const path = geoPath(projection);
    svg.innerHTML = `<g class="vo-land">${regions.map((f) => `<path d="${path(f)}"/>`).join('')}</g>
      <g class="vo-marks">${LIVE.map((d) => {
        const [x, y] = projection(d.at.lonlat)!;
        return `<g class="vo-mk${d.active ? ' is-active' : ''}${d.wines.length ? '' : ' is-empty'}" data-d="${d.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${markerSvg(d)}
          <text class="vo-lb" x="${d.label.dx}" y="${d.label.dy}" text-anchor="${d.label.anchor}">${esc(d.name)}</text></g>`;
      }).join('')}</g>`;
    svg.querySelectorAll<SVGGElement>('.vo-mk').forEach((g) => g.addEventListener('click', () => select(g.dataset.d!)));
    mark();
  });
  select(current);
  return () => { alive = false; };
};
