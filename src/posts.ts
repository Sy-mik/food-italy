// Wydawanie pieniążków na posty. Saldo: wykopane (src/coins.ts) i jokery z nitek (src/threads.ts)
// minus to, co już zapłacono. Płacimy najpierw pieniążkami danej kategorii, brakujące pokrywa joker.
import type { Category } from './categories';
import { found, recordUnlock, spent, isUnlocked, type Paid } from './coins';
import { jokers } from './threads';
import type { Post } from './posts-data';

/** Pieniążki do wydania w kategorii (wykopane − zapłacone, nie mniej niż 0). */
export const spendable = (c: Category) => Math.max(0, found()[c] - spent(c));
export const spendableJokers = () => Math.max(0, jokers() - spent('joker'));

export interface Quote { ok: boolean; paid: Paid; missing: Partial<Record<Category, number>> }

/** Czy stać na post i czym za niego zapłacić. */
export function quote(post: Post): Quote {
  const paid: Paid = {}, missing: Partial<Record<Category, number>> = {};
  let jokersLeft = spendableJokers();
  for (const [c, need] of Object.entries(post.cost) as [Category, number][]) {
    const own = Math.min(spendable(c), need);
    if (own) paid[c] = own;
    let short = need - own;
    const j = Math.min(jokersLeft, short);
    if (j) { paid.joker = (paid.joker ?? 0) + j; jokersLeft -= j; short -= j; }
    if (short) missing[c] = short;
  }
  return { ok: !Object.keys(missing).length, paid, missing };
}

/** Kupuje post. Zwraca false, gdy nie stać albo już kupiony. */
export function unlock(post: Post): boolean {
  if (isUnlocked(post.id)) return false;
  const q = quote(post);
  if (!q.ok) return false;
  recordUnlock(post.id, q.paid);
  return true;
}
