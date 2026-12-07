// Widok listy strony napojów (docs/PLAN-WINA.md krok 6, PLAN-NAPOJE.md): wszystkie napoje z filtrem rodzajów,
// pogrupowane po regionie, rodzaju (wina według stylu), szczepie albo postępie („Your list”, krok 8).
import { regionName } from '../strings';
import { drinks, drinkLook, grapes, isKeyDrink, type DrinkEntry } from './data';
import { SPIRIT_KINDS, WINE_STYLES, type DrinkLook } from './styles';
import { lookName } from './stamp';
import { drinkRowsHtml, moreDocHtml } from './panel';
import { canonAll, markOf, tally } from './progress';

export type GroupBy = 'region' | 'level' | 'kind' | 'grape' | 'mine';
const GROUP_LABEL: Record<GroupBy, string> = { region: 'Region', level: 'Level', kind: 'Kind', grape: 'Grape', mine: 'Your list' };
export const isGroupBy = (v: unknown): v is GroupBy => typeof v === 'string' && v in GROUP_LABEL;

interface Group { key: string; title: string; items: DrinkEntry[]; note?: string }
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function groups(items: DrinkEntry[], by: GroupBy): Group[] {
  if (by === 'region') {
    // napój z alsoIn stoi w każdym swoim regionie, jak na mapie
    const codes = [...new Set(drinks.flatMap((d) => [d.region, ...(d.alsoIn ?? [])]))].sort();
    return codes.map((c) => ({ key: c, title: regionName(c), items: items.filter((d) => d.region === c || d.alsoIn?.includes(c)) }));
  }
  if (by === 'level') {
    // poziom ochrony: wina według oznaczenia, inne napoje według statusu; przy winach także liczba oznaczeń,
    // bo jedno oznaczenie może mieć kilka wpisów (Roero i Roero Arneis to jedno DOCG „Roero”, pole `dop`)
    const designations = (ws: DrinkEntry[]) => { const n = new Set(ws.map((d) => (d.type === 'wine' ? d.dop ?? d.name.it : d.id))).size; return n < ws.length ? `${ws.length} wines · ${n} designations` : undefined; };
    return [
      { key: 'docg', title: 'DOCG', items: items.filter((d) => d.type === 'wine' && d.denomination === 'DOCG') },
      { key: 'doc', title: 'DOC', items: items.filter((d) => d.type === 'wine' && d.denomination === 'DOC') },
      { key: 'igt', title: 'IGT', items: items.filter((d) => d.type === 'wine' && d.denomination === 'IGT') },
    ].map((g): Group => ({ ...g, note: designations(g.items) })).concat([
      { key: 'ig', title: 'Spirit drinks with a geographical indication', items: items.filter((d) => d.type === 'spirit' && d.status === 'IG') },
      { key: 'brand', title: 'Brands', items: items.filter((d) => d.type === 'spirit' && d.status !== 'IG') },
    ]);
  }
  if (by === 'mine') {
    return [
      { key: 'want', title: 'Want to try', items: items.filter((d) => markOf(d.id) === 'want') },
      { key: 'tried', title: 'Tried', items: items.filter((d) => markOf(d.id) === 'tried') },
      { key: 'none', title: 'Not tried yet', items: items.filter((d) => !markOf(d.id)) },
    ];
  }
  if (by === 'kind') {
    // kolejność jak w legendzie: style win, potem pozostałe rodzaje
    const looks: DrinkLook[] = [...(Object.keys(WINE_STYLES) as DrinkLook[]), ...(Object.keys(SPIRIT_KINDS) as DrinkLook[])];
    return looks.map((l) => ({ key: l, title: lookName(l), items: items.filter((d) => drinkLook(d) === l) }));
  }
  // po szczepie: wino w każdym swoim szczepie; inne napoje na końcu
  const gs = [...grapes.values()].sort((a, b) => a.name.localeCompare(b.name)).map((g) => ({
    key: g.id, title: g.name, items: items.filter((d) => d.type === 'wine' && d.grapes.some((x) => x.grape === g.id)),
  }));
  return [...gs, { key: 'not-grapes', title: 'Not made from grapes', items: items.filter((d) => d.type === 'spirit') }];
}

export interface ListOpts {
  /** filtr stylów i rodzajów (okienko „Filters”) */
  visible: (d: DrinkEntry) => boolean;
  filtered: boolean;
  selectedId: string | null;
  groupBy: GroupBy;
  onGroupBy: (g: GroupBy) => void;
  onDrink: (d: DrinkEntry) => void;
}

let headObserver: ResizeObserver | null = null;

export function renderList(el: HTMLElement, o: ListOpts) {
  const items = drinks.filter(o.visible);
  const gs = groups(items, o.groupBy).filter((g) => g.items.length);
  const top = el.scrollTop;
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
      <p class="lv-count"><b>${items.length}</b> ${items.length === 1 ? 'drink' : 'drinks'}${o.filtered ? ' (filtered)' : ''} · ${(() => { const t = tally(canonAll()); return `${t.tried} of ${t.total} in the cellar book${t.want ? ` · ${t.want} on your list` : ''}`; })()}</p>
    </div>
    ${gs.length ? gs.map((g) => `<section class="lv-section" id="lv-${esc(g.key)}" aria-labelledby="lvh-${esc(g.key)}">
      <h2 id="lvh-${esc(g.key)}">${esc(g.title)} <small>${g.note ? esc(g.note) : g.items.length}</small></h2>
      ${o.groupBy === 'region' ? drinkRowsHtml(g.items.filter(isKeyDrink)) + moreDocHtml(g.items.filter((d) => !isKeyDrink(d))) : drinkRowsHtml(g.items)}
    </section>`).join('') : `<p class="muted lv-empty">No drinks match the filters.</p>`}`;
  el.scrollTop = top;
  const head = el.querySelector<HTMLElement>('.lv-head')!;
  const setH = () => el.style.setProperty('--lv-head-h', `${head.offsetHeight}px`);
  setH();
  headObserver?.disconnect();
  headObserver = new ResizeObserver(setH);
  headObserver.observe(head);
  const sel = o.selectedId ? el.querySelector<HTMLElement>(`[data-drink="${CSS.escape(o.selectedId)}"]`) : null;
  if (sel) {
    sel.classList.add('is-selected');
    const r = sel.getBoundingClientRect(), box = el.getBoundingClientRect();
    if (box.height && (r.top < box.top + head.offsetHeight + 40 || r.bottom > box.bottom)) sel.scrollIntoView({ block: 'center' });
  }
  el.querySelector<HTMLSelectElement>('[data-groupby]')!.onchange = (e) => o.onGroupBy((e.target as HTMLSelectElement).value as GroupBy);
  const jump = el.querySelector<HTMLSelectElement>('[data-jump]');
  if (jump) jump.onchange = () => { el.querySelector(`#lv-${CSS.escape(jump.value)}`)?.scrollIntoView({ block: 'start' }); jump.value = ''; };
  el.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => (b.onclick = () => o.onDrink(drinks.find((d) => d.id === b.dataset.drink)!)));
}
