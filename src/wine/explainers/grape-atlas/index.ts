// Plansza „Grape atlas” (PLAN-WINA krok 10.2): szczep → regiony, w których wina z mapy go używają, i jego lokalne nazwy.
// Wyłącznie dane z repo: data/grapes.json (nazwy, kolor, synonimy, źródła z it.wikipedia) i data/wines (szczepy z udziałami
// z disciplinare). Szczep „główny” to każdy wpis bez dopisku „max.” (jak w trasach, src/wine/routes.ts).
import './grape-atlas.css';
import { geoPath } from 'd3-geo';
import type { MountBoard } from '../types';
import { createProjection, loadRegions, type Geo, type RegionProps } from '../../../map/geo';
import { regionName } from '../../../strings';
import { grapes, wines, type WineEntry } from '../../data';
import { stampOf } from '../../panel';
import { hasFamily } from '../grape-family/model';
import { anthocyaninsHtml } from '../../anthocyanins';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const isMain = (note?: string) => !note || !/^max/i.test(note.trim());

type Use = { w: WineEntry; note?: string; main: boolean };
const uses = new Map<string, Use[]>();
for (const w of wines) for (const g of w.grapes) {
  if (!uses.has(g.grape)) uses.set(g.grape, []);
  uses.get(g.grape)!.push({ w, note: g.note, main: isMain(g.note) });
}
/** Szczepy z co najmniej jednym winem na mapie, od najczęściej używanych. */
const LIST = [...grapes.values()].filter((g) => uses.has(g.id))
  .map((g) => ({ g, n: uses.get(g.id)!.length }))
  .sort((a, b) => b.n - a.n || a.g.name.localeCompare(b.g.name));

/** Regiony szczepu: region główny wina i jego `alsoIn`; liczymy wina, w których szczep jest główny. */
function regionsOf(id: string) {
  const m = new Map<string, number>();
  for (const u of uses.get(id) ?? []) if (u.main) for (const r of [u.w.region, ...(u.w.alsoIn ?? [])]) m.set(r, (m.get(r) ?? 0) + 1);
  return m;
}

export const mount: MountBoard = (root, close, ctx) => {
  const fromWine = ctx.drinkId ? wines.find((w) => w.id === ctx.drinkId) : undefined;
  let colour: 'all' | 'red' | 'white' = 'all';
  let query = '';
  let current = (ctx.grapeId && uses.has(ctx.grapeId) ? ctx.grapeId : undefined) ?? fromWine?.grapes.find((g) => isMain(g.note))?.grape ?? LIST[0].g.id;

  root.innerHTML = `<div class="ga">
    <header class="xp-bar ga-head"><div><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Grape atlas</h1>
      <p class="ga-lead">${LIST.length} grapes used by the wines on our map. Pick one to see where it grows into wine and what else it is called.${fromWine ? ` Showing a grape of <b>${esc(fromWine.name.it)}</b>.` : ''}</p></div>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="ga-main">
      <nav class="ga-list" aria-label="Grapes">
        <div class="ga-tools">
          <input type="search" class="ga-q" placeholder="Find a grape or local name" aria-label="Find a grape or local name">
          <div class="ga-col" role="group" aria-label="Colour">${(['all', 'red', 'white'] as const).map((c) => `<button type="button" data-col="${c}" aria-pressed="${c === colour}">${c === 'all' ? 'All' : c === 'red' ? 'Red' : 'White'}</button>`).join('')}</div>
        </div>
        <ul class="ga-items"></ul>
      </nav>
      <section class="ga-stage"><svg class="ga-map" role="img"></svg><p class="ga-legend"></p></section>
      <aside class="ga-card" aria-live="polite"></aside>
    </div></div>`;

  const itemsEl = root.querySelector<HTMLElement>('.ga-items')!;
  const card = root.querySelector<HTMLElement>('.ga-card')!;
  const svg = root.querySelector<SVGSVGElement>('.ga-map')!;
  const legend = root.querySelector<HTMLElement>('.ga-legend')!;
  let regions: Geo<RegionProps>[] = [];
  let path: ReturnType<typeof geoPath> | null = null;

  const matches = (g: (typeof LIST)[number]['g']) => {
    if (colour !== 'all' && g.colour !== colour) return false;
    if (!query) return true;
    return [g.name, ...(g.synonyms ?? [])].some((n) => norm(n).includes(query));
  };
  function renderList() {
    const rows = LIST.filter(({ g }) => matches(g));
    itemsEl.innerHTML = rows.length ? rows.map(({ g, n }) => {
      const alias = query && !norm(g.name).includes(query) ? (g.synonyms ?? []).find((s) => norm(s).includes(query)) : '';
      return `<li><button type="button" data-g="${g.id}" aria-pressed="${g.id === current}" class="ga-item ga-${g.colour}"><span class="ga-dot"></span><span class="ga-nm">${esc(g.name)}${alias ? `<small>also ${esc(alias)}</small>` : ''}</span><b>${n}</b></button></li>`;
    }).join('') : `<li class="ga-none">No grape by that name on our map yet.</li>`;
    itemsEl.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) => (b.onclick = () => { current = b.dataset.g!; renderAll(); }));
  }
  function renderMap() {
    if (!path) return;
    const reg = regionsOf(current), max = Math.max(1, ...reg.values());
    const g = grapes.get(current)!;
    svg.setAttribute('aria-label', `Regions with wines made mainly from ${g.name}: ${[...reg.keys()].map(regionName).join(', ') || 'none'}`);
    svg.innerHTML = regions.map((f) => {
      const code = f.properties.reg_istat_code, n = reg.get(code) ?? 0;
      return `<path d="${path!(f)}" class="ga-reg${n ? ' on' : ''}" style="${n ? `--a:${0.35 + 0.65 * (n / max)}` : ''}"><title>${esc(regionName(code))}${n ? `: ${n} wine${n > 1 ? 's' : ''}` : ''}</title></path>`;
    }).join('');
    svg.dataset.colour = g.colour;
    legend.textContent = reg.size ? `Shaded: regions where ${g.name} is a main grape of a wine on our map (darker = more wines).` : `${g.name} appears on our map only as a minor grape.`;
  }
  function renderCard() {
    const g = grapes.get(current)!;
    const us = (uses.get(current) ?? []).slice().sort((a, b) => Number(b.main) - Number(a.main) || a.w.name.it.localeCompare(b.w.name.it));
    card.innerHTML = `<p class="ga-kick">${g.colour === 'red' ? 'Red grape' : 'White grape'}</p>
      <h2 class="ga-title">${esc(g.name)}</h2>
      ${g.synonyms?.length ? `<p class="ga-syn"><b>Also called</b> ${g.synonyms.map(esc).join(', ')}</p>` : ''}
      ${ctx.openBoard && hasFamily(current) ? `<p><button type="button" class="ga-family" data-family>Its parents and relatives →</button></p>` : ''}
      <h3 class="ga-h3">Wines on our map: ${us.length}</h3>
      <ul class="ga-wines">${us.map(({ w, note, main }) => `<li><button type="button" class="ga-wine${main ? '' : ' minor'}${w.id === fromWine?.id ? ' is-focus' : ''}" data-drink="${esc(w.id)}">${stampOf({ ...w, type: 'wine' }, 32)}<span><strong>${esc(w.name.it)}</strong><small>${esc(regionName(w.region))} · ${w.denomination}${note ? ` · ${esc(note)}` : ''}</small></span></button></li>`).join('')}</ul>
      <p class="ga-note">Shares are from each wine’s production rules. “max.” marks a grape allowed only up to that share; those wines are not shaded on the map.</p>
      ${anthocyaninsHtml(current, 'ga-h3')}
      <h3 class="ga-h3">Sources</h3><ul class="ga-src">${g.sources.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(s.replace(/^https?:\/\/(www\.)?/, '').replace(/_/g, ' '))}</a></li>`).join('')}</ul>`;
    card.scrollTop = 0;
    card.querySelector<HTMLButtonElement>('[data-family]')?.addEventListener('click', () => ctx.openBoard?.('grape-family', current));
    card.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  }
  function renderAll() { renderList(); renderMap(); renderCard(); itemsEl.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }); }

  root.querySelector<HTMLInputElement>('.ga-q')!.addEventListener('input', (e) => { query = norm((e.target as HTMLInputElement).value.trim()); renderList(); });
  root.querySelectorAll<HTMLButtonElement>('[data-col]').forEach((b) => (b.onclick = () => {
    colour = b.dataset.col as typeof colour;
    root.querySelectorAll<HTMLButtonElement>('[data-col]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderList();
  }));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;

  let alive = true;
  void loadRegions().then((r) => {
    if (!alive) return;
    regions = r.regions as Geo<RegionProps>[];
    const W = 420, H = 480;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    path = geoPath(createProjection().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'FeatureCollection', features: regions }));
    renderMap();
  });
  renderAll();
  return () => { alive = false; };
};
