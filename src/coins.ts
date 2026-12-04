// Pieniążki za odkrywanie (plan: docs/PLAN-ROZWOJU.md, sekcja 11). Każde danie daje raz jeden pieniążek
// swojej kategorii, „wykopany” akcjami w scenie 8-bit. Zapis tylko w przeglądarce, osobno od postępu
// („Tried it” nie daje pieniążków). Typ pieniążka wynika z kategorii dania, więc go nie zapisujemy.
import { CATEGORIES, type Category } from './categories';
import { dishes } from './data';

const KEY = 'flavours-of-italy:coins:v1';
/** Tyle akcji w scenie jednego dania wykopuje jego pieniążek. */
export const HITS_TO_MINE = 3;

/** Typ pieniążka do zapłaty: kategoria albo złoty joker (za ukończoną nitkę, src/threads.ts). */
export type CoinType = Category | 'joker';
export type Paid = Partial<Record<CoinType, number>>;
/** `unlocked`: posty kupione za pieniążki i dokładnie to, co za nie zapłacono (saldo = wykopane − zapłacone). */
interface Stored { v: 1; mined: string[]; unlocked: Record<string, Paid> }

const categoryOf = new Map(dishes.map((d) => [d.id, d.category]));

function load(): { mined: Set<string>; unlocked: Record<string, Paid> } {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? (JSON.parse(raw) as Stored) : null;
    if (data?.v === 1 && Array.isArray(data.mined)) {
      // dania usunięte z bazy nie liczą się do salda
      const unlocked = data.unlocked && typeof data.unlocked === 'object' && !Array.isArray(data.unlocked) ? data.unlocked : {};
      return { mined: new Set(data.mined.filter((id) => categoryOf.has(id))), unlocked };
    }
  } catch { /* prywatny tryb albo uszkodzony zapis: zaczynamy od zera */ }
  return { mined: new Set(), unlocked: {} };
}

let { mined, unlocked } = load();
const listeners = new Set<(fresh?: string) => void>();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, mined: [...mined], unlocked } satisfies Stored)); } catch { /* brak zapisu: pieniążki zostają do końca sesji */ }
}

export const isMined = (dishId: string) => mined.has(dishId);

/** Wykopuje pieniążek dania. Zwraca false, gdy był już wykopany (albo danie nie istnieje). */
export function mine(dishId: string): boolean {
  if (mined.has(dishId) || !categoryOf.has(dishId)) return false;
  mined.add(dishId);
  save();
  listeners.forEach((f) => f(dishId));
  return true;
}

/** Wykopane pieniążki na kategorię (niezależnie od wydatków: z tego liczą się nitki i monety w kartach). */
export function found(): Record<Category, number> {
  const w = Object.fromEntries(Object.keys(CATEGORIES).map((c) => [c, 0])) as Record<Category, number>;
  for (const id of mined) w[categoryOf.get(id)!]++;
  return w;
}

/** Suma zapłaconych pieniążków danego typu za wszystkie odblokowane posty. */
export function spent(t: CoinType): number {
  return Object.values(unlocked).reduce((k, p) => k + (p[t] ?? 0), 0);
}

export const isUnlocked = (postId: string) => postId in unlocked;

/** Zapisuje zakup posta (wyliczenie, czy stać i czym zapłacić: src/posts.ts). */
export function recordUnlock(postId: string, paid: Paid) {
  if (isUnlocked(postId)) return;
  unlocked[postId] = paid;
  save();
  listeners.forEach((f) => f());
}

/** Słuchacz dostaje id dania, gdy pieniążek właśnie wykopano w tej karcie (nie przy synchronizacji z innej). */
export function onCoinsChange(f: (fresh?: string) => void) { listeners.add(f); return () => { listeners.delete(f); }; }

window.addEventListener('storage', (e) => { if (e.key === KEY) { ({ mined, unlocked } = load()); listeners.forEach((f) => f()); } });
