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

/** Sekcja „Drink with it” albo pusty tekst, gdy danie nie ma par. */
export function drinkWithHtml(dishId: string) {
  const list = drinksFor(dishId);
  if (!list.length) return '';
  return `<h3>Drink with it</h3><ul class="dish-list">${list.map((p) =>
    `<li><a class="dish-row" href="${BASE}drinks/#drink/${encodeURIComponent(p.id)}">${wineStamp(p.look, 40, p.icon)}<span class="dish-text"><strong>${esc(p.name)}</strong><em>${esc(lookName(p.look))} · ${p.badge} · on the drinks map</em></span></a></li>`).join('')}</ul>`;
}
