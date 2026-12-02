import { CATEGORIES, type Category } from './categories';
import { dishes, dishesByRegion, regionsMeta, CATEGORY_COLORS, iconFor, type DishEntry } from './data';
import { openExplainer } from './explainers';
import { EXPLAINER_META, isExplainerId } from './explainers/ids';
import { tasteHtml } from './taste';
import { pixelStageHtml, mountPixelStage } from './pixel';

export type PanelState =
  | { kind: 'intro' }
  | { kind: 'region'; code: string }
  | { kind: 'province'; code: string; acr: string; name: string; contains: (c: [number, number]) => boolean }
  | { kind: 'dish'; id: string };

interface Ctx {
  activeCats: Set<Category>;
  provinces: unknown[];
  onDish: (d: DishEntry) => void;
  onRegion: (code: string) => void;
  onReset: () => void;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const icon = (d: DishEntry, size = 40) =>
  `<span class="dish-icon" style="--c:${CATEGORY_COLORS[d.category]};width:${size}px;height:${size}px"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-${iconFor(d)}"/></svg></span>`;
/** Druga nazwa pod włoską: angielska, a gdy jej brak, polska. */
const alt = (d: DishEntry) => d.name.en ?? d.name.pl;
const tags = (d: DishEntry) => (d.tags ?? []).map((t) => `<span class="tag">${t}</span>`).join('');
const where = (d: DishEntry) => d.place ?? (d.provinces?.length ? `prow. ${d.provinces.join(', ')}` : 'cały region');

function list(items: DishEntry[]) {
  if (!items.length) return `<p class="muted">Brak dań w wybranych kategoriach.</p>`;
  return `<ul class="dish-list">${items
    .map(
      (d) => `<li><button class="dish-row" data-id="${d.id}">${icon(d)}<span>
        <strong>${esc(d.name.it)}</strong>${alt(d) ? `<small>${esc(alt(d)!)}</small>` : ''}
        <em>${CATEGORIES[d.category].split(' (')[0]} · ${esc(where(d))}</em></span>${tags(d)}</button></li>`,
    )
    .join('')}</ul>`;
}

export function renderPanel(el: HTMLElement, p: PanelState, ctx: Ctx) {
  const vis = (d: DishEntry) => ctx.activeCats.has(d.category);
  let html = '';

  if (p.kind === 'intro') {
    const counts = [...regionsMeta.values()]
      .map((r) => ({ r, n: dishesByRegion(r.region).length }))
      .sort((a, b) => a.r.region.localeCompare(b.r.region));
    html = `<h2>Witaj we Włoszech!</h2>
      <p>Każdy region ma swoje dania — kliknij region na mapie, aby je poznać. Po przybliżeniu pojawią się granice prowincji i specjały przypisane do konkretnych miejsc.</p>
      <p class="muted">${dishes.length} dań w ${regionsMeta.size} regionach.</p>
      <ul class="region-list">${counts.map(({ r, n }) => `<li><button data-region="${r.region}">${esc(r.name.pl)}<span>${n}</span></button></li>`).join('')}</ul>`;
  } else if (p.kind === 'region') {
    const meta = regionsMeta.get(p.code)!;
    html = `<button class="back" data-reset>← Całe Włochy</button>
      <h2>${esc(meta.name.pl)}</h2>${meta.name.it !== meta.name.pl ? `<p class="subtitle">${esc(meta.name.it)}</p>` : ''}
      ${list(dishesByRegion(p.code).filter(vis))}`;
  } else if (p.kind === 'province') {
    const meta = regionsMeta.get(p.code)!;
    const all = dishesByRegion(p.code).filter(vis);
    const here = all.filter((d) => d.provinces?.includes(p.acr) || (d.coords && p.contains(d.coords)));
    const regional = all.filter((d) => !d.provinces && !d.coords);
    html = `<button class="back" data-region="${p.code}">← ${esc(meta.name.pl)}</button>
      <h2>${esc(p.name)} <span class="acr">${p.acr}</span></h2><p class="subtitle">prowincja · ${esc(meta.name.pl)}</p>
      <h3>Specjały tej prowincji</h3>${here.length ? list(here) : `<p class="muted">Jeszcze nic tu nie dodaliśmy — baza rośnie!</p>`}
      ${regional.length ? `<h3>Dania całego regionu</h3>${list(regional)}` : ''}`;
  } else {
    const d = dishes.find((x) => x.id === p.id)!;
    const meta = regionsMeta.get(d.region)!;
    html = `<button class="back" data-region="${d.region}">← ${esc(meta.name.pl)}</button>
      ${pixelStageHtml(d)}
      <div class="dish-head">${icon(d, 72)}<div><h2>${esc(d.name.it)}</h2>${alt(d) ? `<p class="subtitle">${esc(alt(d)!)}</p>` : ''}</div></div>
      <p class="meta"><span class="cat" style="--c:${CATEGORY_COLORS[d.category]}">${CATEGORIES[d.category]}</span>${tags(d)}</p>
      <p class="desc">${esc(d.description.en ?? d.description.pl ?? '')}</p>
      ${tasteHtml(d)}
      ${d.explainer ? `<button class="how-btn" data-explainer="${d.explainer}" data-dish="${d.id}"><span class="how-play" aria-hidden="true">${EXPLAINER_META[d.explainer].glyph}</span><span><strong>${esc(EXPLAINER_META[d.explainer].label)}</strong><small>${esc(EXPLAINER_META[d.explainer].sub)}</small></span></button>` : ''}
      <dl><dt>Region</dt><dd>${esc(meta.name.pl)}</dd><dt>Pochodzenie</dt><dd>${esc(where(d))}</dd></dl>
      <h3>Źródła</h3><ul class="sources">${d.sources.map((s) => `<li><a href="${esc(s)}" target="_blank" rel="noopener">${esc(decodeURIComponent(s.replace(/^https?:\/\//, '')))}</a></li>`).join('')}</ul>`;
  }

  el.innerHTML = html;
  el.scrollTop = 0;
  if (p.kind === 'dish') mountPixelStage(el, dishes.find((x) => x.id === p.id)!);
  el.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => ctx.onDish(dishes.find((d) => d.id === b.dataset.id)!)));
  el.querySelectorAll<HTMLButtonElement>('[data-region]').forEach((b) => (b.onclick = () => ctx.onRegion(b.dataset.region!)));
  el.querySelectorAll<HTMLButtonElement>('[data-reset]').forEach((b) => (b.onclick = ctx.onReset));
  el.querySelectorAll<HTMLButtonElement>('[data-explainer]').forEach((b) => {
    const id = b.dataset.explainer;
    if (isExplainerId(id)) b.onclick = () => void openExplainer(id, b, { dishId: b.dataset.dish });
  });
}
