// Wina dla „Drink this month” (krok S6). Strona Seasons wczytuje ten moduł przez import() dopiero po narysowaniu
// widoku miesiąca, więc jej główny pakiet nie rośnie o dane win (~520 KB JSON). Tylko odczyt data/wines.
import type { WineFile, Wine } from '../wine/schema';
import { FOOD_GROUPS, type FoodGroup } from '../wine/styles';
import { lookName, wineStamp } from '../wine/stamp';
import type { DrinkMonth, WineLite } from './drink-month';

const files = import.meta.glob<WineFile>('../../data/wines/*.json', { eager: true, import: 'default' });
const full = new Map<string, Wine>();
export const WINES: WineLite[] = Object.values(files).flatMap((f) => f.wines.map((w) => {
  full.set(w.id, w);
  return { id: w.id, name: w.name.it, regions: [f.region, ...(w.alsoIn ?? [])], pairs: w.pairs ?? [], goesWith: w.goesWith ?? [], key: !!(w.featured || w.canon) };
}));

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const BASE = import.meta.env.BASE_URL;
const GROUP_SHOWN = 6;

export interface DrinkHtmlOpts { dishName: (id: string) => string; productName: (id: string) => string; productHref: (id: string) => string; dishHref: (id: string) => string }

function row(id: string, why: string) {
  const w = full.get(id)!;
  return `<li class="sp-drink"><a href="${BASE}drinks/#drink/${encodeURIComponent(id)}">${wineStamp(w.style, 30, w.icon)}</a>
    <span><a class="sp-dname" href="${BASE}drinks/#drink/${encodeURIComponent(id)}">${esc(w.name.it)}</a>
    <small>${esc(lookName(w.style))} · ${esc(w.denomination)} · ${why}</small></span></li>`;
}

export function drinkHtml(d: DrinkMonth, o: DrinkHtmlOpts) {
  const paired = d.paired.length ? `<h4>Paired with this month's food</h4><ul class="sp-drinks">${d.paired.map((p) =>
    row(p.wine.id, `with ${p.dishes.map((x) => `<a class="sp-plink" href="${o.dishHref(x)}">${esc(o.dishName(x))}</a>`).join(', ')}`)).join('')}</ul>` : '';
  const groups = d.groups.map((g) => {
    const label = FOOD_GROUPS[g.group as FoodGroup]?.label ?? g.group;
    // notka ze źródła; „the dry version” bez grupy brzmi urwanie, więc wtedy z nazwą grupy z przodu
    const why = (note?: string) => (!note ? label.toLowerCase() : /^the /i.test(note) ? `${label.toLowerCase()}, ${note}` : note);
    const items = g.wines.map((x) => row(x.wine.id, esc(why(x.note))));
    const more = items.length > GROUP_SHOWN ? `<details class="sp-more"><summary>${items.length - GROUP_SHOWN} more</summary><ul class="sp-drinks">${items.slice(GROUP_SHOWN).join('')}</ul></details>` : '';
    return `<h4>Goes with ${esc(label.toLowerCase())} <small>${g.products.map((p) => `<a class="sp-plink" href="${o.productHref(p)}">${esc(o.productName(p))}</a>`).join(', ')} in season</small></h4>
      <ul class="sp-drinks">${items.slice(0, GROUP_SHOWN).join('')}</ul>${more}`;
  }).join('');
  return paired + groups;
}
