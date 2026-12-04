// Licznik pieniążków przy linku do paszportu: rozwijane menu z saldem w każdej kategorii.
// Mały i cichy z założenia (gamifikacja nieinwazyjna, docs/PLAN-ROZWOJU.md, sekcja 11).
import './coins.css';
import { CATEGORIES, type Category } from './categories';
import { catVars, dishes } from './data';
import { HITS_TO_MINE, found, onCoinsChange } from './coins';
import { doneThreads, jokers, threadListHtml } from './threads';
import { spendable, spendableJokers } from './posts';
import { THREADS } from './threads-data';

const short = (c: Category) => CATEGORIES[c].split(' (')[0];
const perCategory = new Map<Category, number>();
for (const d of dishes) perCategory.set(d.category, (perCategory.get(d.category) ?? 0) + 1);

/** Pieniążki do wydania (z jokerami). Licznik w nagłówku pokazuje właśnie to, nie wszystkie wykopane. */
const coinTotal = () => (Object.keys(CATEGORIES) as Category[]).reduce((k, c) => k + spendable(c), 0) + spendableJokers();

/** Wiersz: ile można wydać (pogrubione) i ile znaleziono z ilu dań („found 2/49”). */
function walletHtml() {
  const f = found(), j = spendableJokers();
  return `<li class="joker${j ? '' : ' none'}"><i aria-hidden="true"></i><span>Golden coin <small>(any type)</small></span><b>${j}<small> · earned ${jokers()}/${THREADS.length}</small></b></li>`
    + (Object.keys(CATEGORIES) as Category[]).map((c) => {
      const n = spendable(c);
      return `<li class="${n ? '' : 'none'}" style="${catVars(c)}"><i aria-hidden="true"></i><span>${short(c)}</span><b>${n}<small> · found ${f[c]}/${perCategory.get(c) ?? 0}</small></b></li>`;
    }).join('');
}

/** Krótkie powiadomienie o ukończonej nitce (wygląd jak powiadomienia paszportu). */
function threadToast(title: string) {
  document.querySelector('.thread-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'pp-toast thread-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="pp-toast-ink" aria-hidden="true">★</span><div><p><b>THREAD DONE</b><span>${title} · +1 golden coin</span></p></div>
    <button type="button" class="pp-toast-x" aria-label="Dismiss">×</button>`;
  document.body.append(el);
  const hide = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  el.querySelector<HTMLButtonElement>('.pp-toast-x')!.onclick = hide;
  setTimeout(hide, 6500);
}

let snapDone = new Set(doneThreads().map((t) => t.id));

export function coinMenuHtml() {
  return `<details class="ql-menu coin-menu"><summary class="ql coin-link" aria-label="Coins: ${coinTotal()}"><i aria-hidden="true"></i><b data-coin-total>${coinTotal()}</b></summary>
    <div class="ql-pop coin-pop">
      <p class="coin-head">Your coins</p>
      <ul data-coin-wallet>${walletHtml()}</ul>
      <p class="coin-head coin-head-2">Threads</p>
      <div class="coin-threads">${threadListHtml(true)}</div>
      <p class="coin-note">Every dish hides one coin. Play its 8-bit scene ${HITS_TO_MINE} times to dig it up. Finish a thread (see “Keep exploring” in a dish card) for a golden coin. Spend coins on bonus boards, like Strange pizzas in Diagrams.</p>
    </div></details>`;
}

/** Odświeża liczniki po wykopaniu (także z innej karty) i krótko „podbija” licznik. */
export function initCoinsUi() {
  // link do nitki w sakiewce: router mapy otwiera danie, a menu się zamyka
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('.coin-threads a');
    if (a) a.closest('details')?.removeAttribute('open');
  });
  onCoinsChange((fresh) => {
    document.querySelectorAll<HTMLElement>('[data-coin-total]').forEach((n) => {
      n.textContent = String(coinTotal());
      n.closest('summary')?.setAttribute('aria-label', `Coins: ${coinTotal()}`);
      if (fresh) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }
    });
    document.querySelectorAll<HTMLElement>('[data-coin-wallet]').forEach((n) => (n.innerHTML = walletHtml()));
    const done = doneThreads(), newlyDone = done.filter((t) => !snapDone.has(t.id));
    snapDone = new Set(done.map((t) => t.id));
    if (fresh) newlyDone.forEach((t) => threadToast(t.title));
  });
}
