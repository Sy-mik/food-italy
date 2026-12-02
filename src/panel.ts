import { CATEGORIES, type Category } from './categories';
import { dishes, dishesByRegion, regionsMeta, iconFor, catVars, type DishEntry } from './data';
import { EXPLAINER_META, isExplainerId, type ExplainerId } from './explainers/ids';
import { diagrams } from './explainers/menu';
import { FAMILY_OF } from './explainers/families/members';
import { SHAPE_OF } from './explainers/pasta-atlas/members';
import { SEASON_OF } from './explainers/seasons/members';
import { tasteHtml } from './taste';
import { pixelStageHtml, mountPixelStage } from './pixel';
import { SCENE_IDS, SCENE_SHOWCASE } from './pixel/ids';
import { regionName } from './strings';

export type PanelState =
  | { kind: 'intro' }
  | { kind: 'region'; code: string }
  | { kind: 'province'; code: string; acr: string; name: string; contains: (c: [number, number]) => boolean }
  | { kind: 'dish'; id: string };

interface Ctx {
  activeCats: Set<Category>;
  provinces: unknown[];
  onDish: (d: DishEntry) => void;
  onExplainer: (id: ExplainerId, trigger: HTMLElement, dishId?: string) => void;
  onRegion: (code: string) => void;
  onReset: () => void;
  /** Link w panelu w rodzaju #dish/… albo #explainer/… */
  onRoute: (href: string) => void;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const catShort = (c: Category) => CATEGORIES[c].split(' (')[0];

/** Pieczątka dania jak na mapie: krążek w kolorze kategorii, jasny środek, ikona. */
const stamp = (d: DishEntry, size = 40) =>
  `<span class="dish-icon" style="${catVars(d.category)};width:${size}px;height:${size}px"><span><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-${iconFor(d)}"/></svg></span></span>`;
/** Druga nazwa pod włoską: angielska, a gdy jej brak, polska. */
const alt = (d: DishEntry) => d.name.en ?? d.name.pl;
const tags = (d: DishEntry) => (d.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');

/** Nazwy prowincji z geodanych (sigla → nazwa), uzupełniane po wczytaniu prowincji. */
const provNames = new Map<string, string>();
function where(d: DishEntry) {
  if (d.place) return d.place;
  if (d.provinces?.length) return d.provinces.map((a) => provNames.get(a) ?? a).join(', ');
  return 'Across the region';
}

/** Źródło jako krótki podpis: „Wikipedia (IT) · Pesto alla genovese”. */
function sourceLabel(url: string) {
  try {
    const u = new URL(url);
    const wiki = u.hostname.match(/^(\w+)\.wikipedia\.org$/);
    const page = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '').replace(/_/g, ' ');
    const site = wiki ? `Wikipedia (${wiki[1].toUpperCase()})` : u.hostname.replace(/^www\./, '');
    return page ? `${site} · ${page}` : site;
  } catch {
    return url;
  }
}

function list(items: DishEntry[]) {
  if (!items.length) return `<p class="muted">No dishes in the selected categories.</p>`;
  return `<ul class="dish-list">${items
    .map(
      (d) => `<li><button class="dish-row" data-id="${esc(d.id)}">${stamp(d)}<span class="dish-text">
        <strong>${esc(d.name.it)}</strong>${alt(d) ? `<small>${esc(alt(d)!)}</small>` : ''}
        <em>${esc(catShort(d.category))} · ${esc(where(d))}</em></span>${tags(d)}</button></li>`,
    )
    .join('')}</ul>`;
}

/** Skróty: interaktywne diagramy (explainers/menu.ts) i dania ze scenami 8-bit. Prawdziwe linki (można je
 *  skopiować i wysłać). Na desktopie stoją w nagłówku, na telefonie w panelu startowym. */
export function shortcutsHtml() {
  // jedno rozwijane menu na scenę: wizytówka na górze, potem pozostałe dania tej sceny
  const menus = SCENE_IDS.map((id) => {
    const all = dishes.filter((d) => d.scene === id);
    const first = all.find((d) => d.id === SCENE_SHOWCASE[id]);
    return { id, list: first ? [first, ...all.filter((d) => d !== first)] : all };
  }).filter((m) => m.list.length);
  const xs = diagrams();
  return `${xs.length ? `<span class="ql-label ql-label-plain">Diagrams:</span>${xs.map((m) => `<a class="ql ql-xp" href="${esc(m.href)}" title="${esc(m.sub)}">${m.glyph} ${esc(m.title)}</a>`).join('')}` : ''}
    ${menus.length ? `<span class="ql-label">8-bit:</span>${menus.map((m) => `<details class="ql-menu">
      <summary class="ql ql-scene">${m.id.toUpperCase()} <small>${m.list.length}</small></summary>
      <div class="ql-pop">${m.list.map((d) => `<a class="ql-item" href="#dish/${encodeURIComponent(d.id)}">${esc(d.name.it)}<small>${esc(regionName(d.region))}</small></a>`).join('')}</div>
    </details>`).join('')}` : ''}`;
}

const credits = `<p class="panel-credits">Borders © <a href="https://www.istat.it/" target="_blank" rel="noopener">ISTAT</a>, CC-BY, via
  <a href="https://github.com/openpolis/geojson-italy" target="_blank" rel="noopener">openpolis/geojson-italy</a>.
  Dish notes are our own summaries of the sources listed on each card.</p>`;

export function renderPanel(el: HTMLElement, p: PanelState, ctx: Ctx) {
  for (const f of ctx.provinces as { properties: { prov_acr: string; prov_name: string } }[])
    provNames.set(f.properties.prov_acr, f.properties.prov_name);
  const vis = (d: DishEntry) => ctx.activeCats.has(d.category);
  let html = '';

  if (p.kind === 'intro') {
    const counts = [...regionsMeta.values()]
      .map((r) => ({ code: r.region, n: dishesByRegion(r.region).length }))
      .sort((a, b) => a.code.localeCompare(b.code));
    html = `<h2>Benvenuti</h2>
      <p class="lede">A map of what Italy eats, region by region. Pick a region on the map or below; zoom in to see where each dish comes from.</p>
      <p class="muted">${dishes.length} dishes across ${regionsMeta.size} regions.</p>
      <nav class="intro-shortcuts" aria-label="Shortcuts"><h3>Try these</h3>${shortcutsHtml()}</nav>
      <ul class="region-list">${counts.map(({ code, n }) => `<li><button data-region="${code}"><span>${esc(regionName(code))}</span><b>${n}</b></button></li>`).join('')}</ul>
      ${credits}`;
  } else if (p.kind === 'region') {
    const meta = regionsMeta.get(p.code)!;
    const items = dishesByRegion(p.code).filter(vis);
    html = `<button class="back" data-reset>← All of Italy</button>
      <h2>${esc(regionName(p.code))}</h2><p class="subtitle">${meta.name.it !== regionName(p.code) ? `${esc(meta.name.it)} · ` : ''}${items.length} dishes</p>
      <p class="hint">The map shows a few dishes per province and more as you zoom in. Every dish is listed here.</p>
      ${list(items)}`;
  } else if (p.kind === 'province') {
    const all = dishesByRegion(p.code).filter(vis);
    const here = all.filter((d) => d.provinces?.includes(p.acr) || (d.coords && p.contains(d.coords)));
    const regional = all.filter((d) => !d.provinces && !d.coords);
    html = `<button class="back" data-region="${p.code}">← ${esc(regionName(p.code))}</button>
      <h2>${esc(p.name)} <span class="acr">${esc(p.acr)}</span></h2><p class="subtitle">Province · ${esc(regionName(p.code))}</p>
      <h3>From this province</h3>${here.length ? list(here) : `<p class="muted">Nothing here yet. The map keeps growing.</p>`}
      ${regional.length ? `<h3>Found across the region</h3>${list(regional)}` : ''}`;
  } else {
    const d = dishes.find((x) => x.id === p.id)!;
    const xp = d.explainer ? EXPLAINER_META[d.explainer] : null;
    const fam = FAMILY_OF[d.id] && d.explainer !== 'families' ? EXPLAINER_META.families : null;
    const shape = SHAPE_OF[d.id] ? EXPLAINER_META['pasta-shapes'] : null;
    const season = SEASON_OF[d.id] ? EXPLAINER_META.seasons : null;
    html = `<button class="back" data-region="${d.region}">← ${esc(regionName(d.region))}</button>
      ${pixelStageHtml(d)}
      <div class="dish-head">${stamp(d, 56)}<div><h2 class="dish-name">${esc(d.name.it)}</h2>${alt(d) ? `<p class="subtitle">${esc(alt(d)!)}</p>` : ''}</div></div>
      <p class="meta"><span class="cat" style="${catVars(d.category)}">${esc(CATEGORIES[d.category])}</span>${tags(d)}</p>
      <p class="desc">${esc(d.description.en ?? d.description.pl ?? '')}</p>
      ${xp ? `<button class="how-btn" data-explainer="${d.explainer}" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${xp.glyph}</span><span><strong>${esc(xp.label)}</strong><small>${esc(xp.sub)}</small></span></button>` : ''}
      ${fam ? `<button class="how-btn how-family" data-explainer="families" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${fam.glyph}</span><span><strong>${esc(fam.label)}</strong><small>${esc(fam.sub)}</small></span></button>` : ''}
      ${shape ? `<button class="how-btn how-family" data-explainer="pasta-shapes" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${shape.glyph}</span><span><strong>${esc(shape.label)}</strong><small>${esc(shape.sub)}</small></span></button>` : ''}
      ${season ? `<button class="how-btn how-family" data-explainer="seasons" data-dish="${esc(d.id)}"><span class="how-play" aria-hidden="true">${season.glyph}</span><span><strong>${esc(season.label)}</strong><small>${esc(season.sub)}</small></span></button>` : ''}
      ${tasteHtml(d)}
      <dl class="facts"><dt>Region</dt><dd>${esc(regionName(d.region))}</dd><dt>From</dt><dd>${esc(where(d))}</dd></dl>
      <h3>Sources</h3><ul class="sources">${d.sources.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(sourceLabel(s))}</a></li>`).join('')}</ul>`;
  }

  el.innerHTML = html;
  el.dataset.kind = p.kind;
  el.scrollTop = 0;
  if (p.kind === 'dish') mountPixelStage(el, dishes.find((x) => x.id === p.id)!);
  el.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => ctx.onDish(dishes.find((d) => d.id === b.dataset.id)!)));
  el.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((b) => (b.onclick = () => ctx.onRegion(b.dataset.region!)));
  el.querySelectorAll<HTMLButtonElement>('[data-reset]').forEach((b) => (b.onclick = ctx.onReset));
  wireLinks(el, ctx.onRoute);
  el.querySelectorAll<HTMLButtonElement>('[data-explainer]').forEach((b) => {
    const id = b.dataset.explainer;
    if (isExplainerId(id)) b.onclick = () => ctx.onExplainer(id, b, b.dataset.dish);
  });
}

/** Linki #… obsługujemy bez przeładowania; z klawiszem (nowa karta) działają normalnie. */
export function wireLinks(root: HTMLElement, onRoute: (href: string) => void) {
  root.querySelectorAll<HTMLAnchorElement>('a.ql, a.ql-item').forEach((a) => (a.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    a.closest('details')?.removeAttribute('open');
    onRoute(a.getAttribute('href')!);
  }));
  // otwarte jest najwyżej jedno menu scen
  root.querySelectorAll<HTMLDetailsElement>('details.ql-menu').forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) root.querySelectorAll<HTMLDetailsElement>('details.ql-menu[open]').forEach((o) => o !== d && (o.open = false));
  }));
  if (!menusOutsideClick) {
    menusOutsideClick = true;
    document.addEventListener('click', (e) => {
      document.querySelectorAll<HTMLDetailsElement>('details.ql-menu[open]').forEach((d) => { if (!d.contains(e.target as Node)) d.open = false; });
    });
  }
}
let menusOutsideClick = false;
