// Ekran kłódki przed postem za pieniążki (src/posts-data.ts). Lekki: ładuje się z mapą, sam post dopiero po zakupie.
// Pokazuje cenę, co masz, czym zapłacisz (joker pokrywa braki) i dania, z których da się wykopać brakujące pieniążki.
import { CATEGORIES, type Category } from '../categories';
import { catVars, dishes } from '../data';
import { HITS_TO_MINE, isMined } from '../coins';
import { quote, spendable, spendableJokers, unlock } from '../posts';
import type { Post } from '../posts-data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const short = (c: Category) => CATEGORIES[c].split(' (')[0];

/** Pokazuje kłódkę w `root`. `onOpen` po zakupie, `onDish` po kliknięciu podpowiedzianego dania. */
export function mountLock(root: HTMLElement, post: Post, meta: { label: string; sub: string }, close: () => void, onOpen: () => void, onDish: (id: string) => void) {
  const render = () => {
    const q = quote(post);
    const rows = (Object.entries(post.cost) as [Category, number][]).map(([c, need]) => {
      const have = spendable(c), ok = have >= need;
      // podpowiedź: dania tej kategorii z pieniążkiem jeszcze w ziemi
      const hints = ok ? [] : dishes.filter((d) => d.category === c && !isMined(d.id)).slice(0, 3);
      return `<li class="lk-row${ok ? ' ok' : ''}" style="${catVars(c)}"><i aria-hidden="true"></i><span>${need}× ${short(c)}</span><b>${Math.min(have, need)}/${need}</b>
        ${hints.length ? `<p class="lk-hint">Dig one up: ${hints.map((d) => `<button type="button" data-dish="${esc(d.id)}">${esc(d.name.it)}</button>`).join(', ')}</p>` : ''}</li>`;
    }).join('');
    const j = spendableJokers();
    root.innerHTML = `<div class="lk">
      <button type="button" class="lk-close" data-close>✕<span> Back to the map</span></button>
      <div class="lk-card">
        <p class="lk-kicker">BONUS BOARD · LOCKED</p>
        <h1>${esc(meta.label)}</h1><p class="lk-sub">${esc(meta.sub)}</p>
        <p class="lk-price">Price</p>
        <ul class="lk-rows">${rows}</ul>
        ${j ? `<p class="lk-joker"><i aria-hidden="true"></i>${j} golden coin${j > 1 ? 's' : ''}: ${q.paid.joker ? `covers ${q.paid.joker} missing` : 'not needed here'}</p>` : ''}
        <button type="button" class="lk-buy" data-buy ${q.ok ? '' : 'disabled'}>${q.ok ? 'Unlock with coins' : 'Not enough coins yet'}</button>
        <p class="lk-note">Every dish hides one coin: play its 8-bit scene ${HITS_TO_MINE} times. Unlocked boards stay open for good.</p>
      </div></div>`;
    root.querySelector<HTMLButtonElement>('[data-close]')!.onclick = close;
    root.querySelectorAll<HTMLButtonElement>('[data-dish]').forEach((b) => (b.onclick = () => onDish(b.dataset.dish!)));
    root.querySelector<HTMLButtonElement>('[data-buy]')!.onclick = () => { if (unlock(post)) onOpen(); else render(); };
    root.querySelector<HTMLButtonElement>(q.ok ? '[data-buy]' : '[data-close]')!.focus();
  };
  render();
}
