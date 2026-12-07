// Most Food → Drinks (docs/PLAN-WINA.md krok 7, PLAN-NAPOJE.md): indeks odwrotny danie → napoje, które wskazują je w `pairs`.
// Strona dań wczytuje ten moduł dopiero przy otwarciu karty dania (import() w src/panel.ts), więc główny pakiet dań
// nie rośnie o dane napojów. Sekcja „Drink with it” z pieczątkami i linkami do strony napojów.
import type { WineFile, SpiritFile } from './schema';
import { lookName, wineStamp } from './stamp';
import type { DrinkLook } from './styles';

const wineFiles = import.meta.glob<WineFile>('../../data/wines/*.json', { eager: true, import: 'default' });
const spiritFiles = import.meta.glob<SpiritFile>('../../data/spirits/*.json', { eager: true, import: 'default' });

interface PairDrink { id: string; name: string; look: DrinkLook; icon?: string; badge: string }
const byDish = new Map<string, PairDrink[]>();
const add = (dish: string, p: PairDrink) => (byDish.get(dish) ?? byDish.set(dish, []).get(dish)!).push(p);
for (const f of Object.values(wineFiles)) for (const w of f.wines) for (const dish of w.pairs ?? []) add(dish, { id: w.id, name: w.name.it, look: w.style, icon: w.icon, badge: w.denomination });
for (const f of Object.values(spiritFiles)) for (const s of f.spirits) for (const dish of s.pairs ?? []) add(dish, { id: s.id, name: s.name.it, look: s.kind, icon: s.icon, badge: s.status === 'IG' ? 'IG' : 'Brand' });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const BASE = import.meta.env.BASE_URL;

export const drinksFor = (dishId: string) => byDish.get(dishId) ?? [];

/** Ile pozycji listy par widać od razu; reszta w zwiniętym „N more …” (docs/PLAN-WINA.md, T4). */
export const PAIRS_SHOWN = 5;
const BADGE_ORDER = ['DOCG', 'DOC', 'IGT', 'IG', 'Brand'];

/** Sekcja „Drink with it” albo pusty tekst, gdy danie nie ma par. Najpierw DOCG, potem DOC, IG i marki. */
export function drinkWithHtml(dishId: string) {
  const list = [...drinksFor(dishId)].sort((a, b) => BADGE_ORDER.indexOf(a.badge) - BADGE_ORDER.indexOf(b.badge));
  if (!list.length) return '';
  const row = (p: PairDrink) =>
    `<li><a class="dish-row" href="${BASE}drinks/#drink/${encodeURIComponent(p.id)}">${wineStamp(p.look, 40, p.icon)}<span class="dish-text"><strong>${esc(p.name)}</strong><em>${esc(lookName(p.look))} · ${p.badge} · on the drinks map</em></span></a></li>`;
  const top = list.length > PAIRS_SHOWN + 1 ? list.slice(0, PAIRS_SHOWN) : list, more = list.slice(top.length);
  return `<h3>Drink with it</h3><ul class="dish-list">${top.map(row).join('')}</ul>${more.length
    ? `<details class="list-more"><summary>${more.length} more drinks</summary><ul class="dish-list">${more.map(row).join('')}</ul></details>` : ''}`;
}
