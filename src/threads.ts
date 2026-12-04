// Nitki w karcie dania: ramka z postępem (monety dań nitki) i przyciskiem do następnego dania.
// Postęp nie ma własnego zapisu: wynika z wykopanych pieniążków (src/coins.ts), jokery też.
import { catVars, dishes } from './data';
import { isMined } from './coins';
import { THREADS, type Thread } from './threads-data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = new Map(dishes.map((d) => [d.id, d]));

export const threadsOf = (dishId: string) => THREADS.filter((t) => t.dishes.includes(dishId));
export const isThreadDone = (t: Thread) => t.dishes.every(isMined);
export const doneThreads = () => THREADS.filter(isThreadDone);
/** Złote pieniążki-jokery: po jednym za każdą ukończoną nitkę. */
export const jokers = () => doneThreads().length;

/** Następne danie nitki po `dishId`: pierwsze dalej w kolejności z niewykopanym pieniążkiem (w kółko). */
function nextOn(t: Thread, dishId: string) {
  const i = t.dishes.indexOf(dishId);
  const order = [...t.dishes.slice(i + 1), ...t.dishes.slice(0, i)];
  return order.find((id) => !isMined(id)) ?? order[0];
}

function boxHtml(t: Thread, dishId: string) {
  const got = t.dishes.filter(isMined).length, done = got === t.dishes.length;
  const dots = t.dishes.map((id) => {
    const d = byId.get(id)!;
    const state = isMined(id) ? 'coin found' : 'coin still to dig up';
    return `<button type="button" class="thread-dot${isMined(id) ? ' mined' : ''}${id === dishId ? ' here' : ''}" data-id="${esc(id)}"
      style="${catVars(d.category)}" title="${esc(d.name.it)} · ${state}" aria-label="${esc(d.name.it)}, ${state}"></button>`;
  }).join('');
  const next = byId.get(nextOn(t, dishId))!;
  // ostatni brakujący pieniążek nitki jest w tym daniu: zamiast linku podpowiedź, jak go wykopać
  const lastHere = !done && got === t.dishes.length - 1 && !isMined(dishId);
  return `<p class="thread-k">Thread <b>${got}/${t.dishes.length}</b></p>
    <h4>${esc(t.title)}</h4><p class="thread-sub">${esc(t.sub)}</p>
    <div class="thread-dots">${dots}</div>
    ${done ? `<p class="thread-done"><i aria-hidden="true"></i>Thread complete: golden coin earned</p>`
      : lastHere ? `<p class="thread-last">The last coin of this thread is here. Play the 8-bit scene above to dig it up.</p>`
      : `<button type="button" class="thread-next" data-id="${esc(next.id)}">Next on the thread: <b>${esc(next.name.it)}</b> →</button>`}`;
}

/** Ramki nitek dla dania (zwykle jedna). Atrybuty data-* pozwalają je odświeżyć po wykopaniu pieniążka. */
export function threadsHtml(dishId: string) {
  return threadsOf(dishId).map((t) => `<section class="thread" data-thread="${t.id}" data-thread-dish="${esc(dishId)}">${boxHtml(t, dishId)}</section>`).join('');
}

// ---------- lista wszystkich nitek: panel startowy i sakiewka w nagłówku ----------
/** Danie, od którego zacząć albo kontynuować: pierwsze w kolejności z niewykopanym pieniążkiem. */
const resumeOf = (t: Thread) => t.dishes.find((id) => !isMined(id)) ?? t.dishes[0];

function listInner(compact: boolean) {
  return THREADS.map((t) => {
    const got = t.dishes.filter(isMined).length, done = got === t.dishes.length;
    const go = byId.get(resumeOf(t))!;
    const action = done ? 'Done' : got ? 'Continue' : 'Start';
    const dots = t.dishes.map((id) => `<i class="${isMined(id) ? 'mined' : ''}" style="${catVars(byId.get(id)!.category)}"></i>`).join('');
    const label = `${action}: ${t.title}, ${got} of ${t.dishes.length}. ${done ? 'Golden coin earned.' : `Next: ${go.name.it}.`}`;
    // w sakiewce zwykły link #dish/… (router mapy go obsłuży), w panelu przycisk data-id
    const open = compact ? `<a class="tl-row${done ? ' done' : ''}" href="#dish/${encodeURIComponent(go.id)}" aria-label="${esc(label)}">`
      : `<button type="button" class="tl-row${done ? ' done' : ''}" data-id="${esc(go.id)}" aria-label="${esc(label)}">`;
    return `<li>${open}<span class="tl-text"><b>${esc(t.title)}</b>${compact ? '' : `<small>${esc(t.sub)}</small>`}</span>
      <span class="tl-dots" aria-hidden="true">${dots}</span><span class="tl-go">${action}${done ? '' : ' →'}</span>${compact ? '</a>' : '</button>'}</li>`;
  }).join('');
}
export const threadListHtml = (compact = false) =>
  `<ul class="thread-list${compact ? ' compact' : ''}" data-thread-list="${compact ? 'compact' : 'full'}">${listInner(compact)}</ul>`;

/** Mały znaczek pod sceną 8-bit: nitka i postęp, kliknięcie przewija do ramki w „Keep exploring”. */
function chipInner(dishId: string) {
  return threadsOf(dishId).map((t) => {
    const got = t.dishes.filter(isMined).length;
    return `<button type="button" class="thread-chip${got === t.dishes.length ? ' done' : ''}" data-goto-thread="${t.id}">
      <span class="thread-chip-k">Thread</span> ${esc(t.title)} <b>${got}/${t.dishes.length}</b></button>`;
  }).join('');
}
export const threadChipsHtml = (dishId: string) =>
  threadsOf(dishId).length ? `<div class="thread-chips" data-thread-chips="${esc(dishId)}">${chipInner(dishId)}</div>` : '';

/** Przerysowuje ramki na stronie (bez ruszania reszty karty, żeby scena 8-bit grała dalej). */
export function refreshThreadBoxes(onDish: (id: string) => void) {
  document.querySelectorAll<HTMLElement>('[data-thread]').forEach((el) => {
    const t = THREADS.find((x) => x.id === el.dataset.thread);
    if (!t) return;
    el.innerHTML = boxHtml(t, el.dataset.threadDish!);
    wireThreadBox(el, onDish);
  });
  document.querySelectorAll<HTMLElement>('[data-thread-list]').forEach((el) => {
    const compact = el.dataset.threadList === 'compact';
    el.innerHTML = listInner(compact);
    if (!compact) wireThreadBox(el, onDish);
  });
  document.querySelectorAll<HTMLElement>('[data-thread-chips]').forEach((el) => { el.innerHTML = chipInner(el.dataset.threadChips!); wireChips(el); });
}

export function wireChips(root: HTMLElement) {
  root.querySelectorAll<HTMLButtonElement>('[data-goto-thread]').forEach((b) => (b.onclick = () =>
    document.querySelector(`[data-thread="${b.dataset.gotoThread}"]`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })));
}

function wireThreadBox(root: HTMLElement, onDish: (id: string) => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => onDish(b.dataset.id!)));
}
