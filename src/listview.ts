// Widok listy zamiast mapy: wszystkie dania (z filtrem kategorii), pogrupowane po regionie, kategorii albo postępie.
import { CATEGORIES, type Category } from './categories';
import { dishes, regionsMeta, type DishEntry } from './data';
import { dishRowsHtml } from './panel';
import { markOf, tally } from './progress';
import { regionName } from './strings';
import { nowHtml } from './now-ui';

export type GroupBy = 'region' | 'category' | 'mine';
const GROUP_LABEL: Record<GroupBy, string> = { region: 'Region', category: 'Category', mine: 'Your list' };

interface Group { key: string; title: string; items: DishEntry[]; progress?: string }

function groups(items: DishEntry[], by: GroupBy): Group[] {
  if (by === 'region') {
    return [...regionsMeta.keys()].sort().map((code) => {
      const all = dishes.filter((d) => d.region === code), t = tally(all);
      return { key: code, title: regionName(code), items: items.filter((d) => d.region === code), progress: `${t.tried}/${t.total} tried` };
    });
  }
  if (by === 'category') {
    return (Object.keys(CATEGORIES) as Category[]).map((c) => ({ key: c, title: CATEGORIES[c], items: items.filter((d) => d.category === c) }));
  }
  return [
    { key: 'want', title: 'Want to try', items: items.filter((d) => markOf(d.id) === 'want') },
    { key: 'tried', title: 'Tried', items: items.filter((d) => markOf(d.id) === 'tried') },
    { key: 'none', title: 'Not tried yet', items: items.filter((d) => !markOf(d.id)) },
  ];
}

export interface ListOpts {
  activeCats: Set<Category>;
  selectedId: string | null;
  groupBy: GroupBy;
  onGroupBy: (g: GroupBy) => void;
  onDish: (d: DishEntry) => void;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

let headObserver: ResizeObserver | null = null;

let nowOpen = false;
export function renderList(el: HTMLElement, o: ListOpts) {
  const items = dishes.filter((d) => o.activeCats.has(d.category));
  const gs = groups(items, o.groupBy).filter((g) => g.items.length);
  const t = tally(dishes);
  const top = el.scrollTop;
  // przyklejony wiersz: widok, grupowanie, skok do sekcji; pod nim liczba dań i postęp
  el.innerHTML = `<div class="lv-head">
      <div class="lv-controls">
        <div class="view-toggle view-toggle-inline" role="group" aria-label="View">
          <button type="button" data-view="map" aria-pressed="false">Map</button><button type="button" data-view="list" aria-pressed="true">List</button>
        </div>
        <label class="lv-select"><span>Group</span><select data-groupby aria-label="Group by">${(Object.keys(GROUP_LABEL) as GroupBy[])
          .map((g) => `<option value="${g}"${g === o.groupBy ? ' selected' : ''}>${GROUP_LABEL[g]}</option>`).join('')}</select></label>
        ${gs.length > 1 ? `<label class="lv-select lv-jump"><select data-jump aria-label="Jump to section"><option value="">Jump to…</option>${gs
          .map((g) => `<option value="${esc(g.key)}">${esc(g.title)} (${g.items.length})</option>`).join('')}</select></label>` : ''}
      </div>
      <p class="lv-count"><b>${items.length}</b> ${items.length === 1 ? 'dish' : 'dishes'}${items.length < dishes.length ? ' (filtered)' : ''} · ${t.tried} of ${t.total} tried${t.want ? ` · ${t.want} on your list` : ''}</p>
    </div>
    ${nowHtml('list', nowOpen)}
    ${gs.length ? gs.map((g) => `<section class="lv-section" id="lv-${esc(g.key)}" aria-labelledby="lvh-${esc(g.key)}">
      <h2 id="lvh-${esc(g.key)}">${esc(g.title)} <small>${g.items.length}${g.progress ? ` · ${esc(g.progress)}` : ''}</small></h2>
      ${dishRowsHtml(g.items)}
    </section>`).join('') : `<p class="muted lv-empty">No dishes in the selected categories.</p>`}`;
  el.scrollTop = top;
  // wysokość przyklejonego wiersza: pod nim przyklejają się nagłówki sekcji
  const head = el.querySelector<HTMLElement>('.lv-head')!;
  const setH = () => el.style.setProperty('--lv-head-h', `${head.offsetHeight}px`);
  setH();
  headObserver?.disconnect();
  headObserver = new ResizeObserver(setH);
  headObserver.observe(head);
  const sel = o.selectedId ? el.querySelector<HTMLElement>(`[data-id="${CSS.escape(o.selectedId)}"]`) : null;
  if (sel) {
    sel.classList.add('is-selected');
    // danie otwarte spoza listy (link, wyszukiwarka, mapa): przewijamy do niego, jeśli go nie widać (pod przyklejonym nagłówkiem)
    const r = sel.getBoundingClientRect(), box = el.getBoundingClientRect();
    if (box.height && (r.top < box.top + head.offsetHeight + 40 || r.bottom > box.bottom)) sel.scrollIntoView({ block: 'center' });
  }
  el.querySelector<HTMLSelectElement>('[data-groupby]')!.onchange = (e) => o.onGroupBy((e.target as HTMLSelectElement).value as GroupBy);
  const jump = el.querySelector<HTMLSelectElement>('[data-jump]');
  if (jump) jump.onchange = () => {
    el.querySelector(`#lv-${CSS.escape(jump.value)}`)?.scrollIntoView({ block: 'start' });
    jump.value = '';
  };
  // „This month in Italy” (tylko telefon): stan rozwinięcia przetrwa przerysowanie listy
  const now = el.querySelector<HTMLDetailsElement>('.lv-now');
  if (now) now.ontoggle = () => (nowOpen = now.open);
  now?.querySelectorAll<HTMLAnchorElement>('a[href^="#dish/"]').forEach((a) => (a.onclick = (e) => {
    const d = dishes.find((x) => x.id === decodeURIComponent(a.getAttribute('href')!.slice(6)));
    if (!d || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    o.onDish(d);
  }));
  el.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => {
    const d = dishes.find((x) => x.id === b.dataset.id);
    if (d) o.onDish(d);
  }));
}
