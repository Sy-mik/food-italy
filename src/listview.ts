// Widok listy zamiast mapy: wszystkie dania (z filtrem kategorii), pogrupowane po regionie, kategorii albo postępie.
import { CATEGORIES, type Category } from './categories';
import { dishes, regionsMeta, type DishEntry } from './data';
import { dishRowsHtml } from './panel';
import { markOf, tally } from './progress';
import { regionName } from './strings';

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

export function renderList(el: HTMLElement, o: ListOpts) {
  const items = dishes.filter((d) => o.activeCats.has(d.category));
  const gs = groups(items, o.groupBy).filter((g) => g.items.length);
  const top = el.scrollTop;
  el.innerHTML = `<div class="lv-head">
      <p class="lv-count"><b>${items.length}</b> ${items.length === 1 ? 'dish' : 'dishes'}${items.length < dishes.length ? ` <span class="muted">(filtered)</span>` : ''}</p>
      <div class="lv-group" role="group" aria-label="Group by"><span>Group by</span>${(Object.keys(GROUP_LABEL) as GroupBy[])
        .map((g) => `<button type="button" data-group="${g}" aria-pressed="${g === o.groupBy}">${GROUP_LABEL[g]}</button>`).join('')}</div>
    </div>
    ${gs.length ? gs.map((g) => `<section class="lv-section" aria-labelledby="lv-${esc(g.key)}">
      <h2 id="lv-${esc(g.key)}">${esc(g.title)} <small>${g.items.length}${g.progress ? ` · ${esc(g.progress)}` : ''}</small></h2>
      ${dishRowsHtml(g.items)}
    </section>`).join('') : `<p class="muted lv-empty">No dishes in the selected categories.</p>`}`;
  el.scrollTop = top;
  if (o.selectedId) el.querySelector(`[data-id="${CSS.escape(o.selectedId)}"]`)?.classList.add('is-selected');
  el.querySelectorAll<HTMLButtonElement>('[data-group]').forEach((b) => (b.onclick = () => o.onGroupBy(b.dataset.group as GroupBy)));
  el.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => {
    const d = dishes.find((x) => x.id === b.dataset.id);
    if (d) o.onDish(d);
  }));
}
