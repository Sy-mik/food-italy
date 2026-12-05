// Nitki: krótkie kuratorowane ciągi dań do przejścia w aplikacji. Bez nagrody (docs/PLAN-UX.md, krok 0).
// Postęp nie ma własnego zapisu: wynika z odwiedzonych dań (src/visited.ts), osobno od „Tried it” w paszporcie.
import './threads.css';
import { catVars, dishes } from './data';
import { isVisited } from './visited';
import { THREADS, type Thread } from './threads-data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = new Map(dishes.map((d) => [d.id, d]));

export const threadsOf = (dishId: string) => THREADS.filter((t) => t.dishes.includes(dishId));
const seenCount = (t: Thread) => t.dishes.filter(isVisited).length;

/** Następne danie nitki po `dishId`: pierwsze dalej w kolejności, którego jeszcze nie otwarto (w kółko). */
function nextOn(t: Thread, dishId: string) {
  const i = t.dishes.indexOf(dishId);
  const order = [...t.dishes.slice(i + 1), ...t.dishes.slice(0, i)];
  return order.find((id) => !isVisited(id));
}

function boxHtml(t: Thread, dishId: string) {
  const got = seenCount(t);
  const dots = t.dishes.map((id) => {
    const d = byId.get(id)!, seen = isVisited(id);
    const state = seen ? 'opened' : 'not opened yet';
    return `<button type="button" class="thread-dot${seen ? ' seen' : ''}${id === dishId ? ' here' : ''}" data-id="${esc(id)}"
      style="${catVars(d.category)}" title="${esc(d.name.it)} · ${state}" aria-label="${esc(d.name.it)}, ${state}"></button>`;
  }).join('');
  const nextId = nextOn(t, dishId), next = nextId ? byId.get(nextId)! : undefined;
  return `<p class="thread-k">Thread <b>${got}/${t.dishes.length}</b></p>
    <h4>${esc(t.title)}</h4><p class="thread-sub">${esc(t.sub)}</p>
    <div class="thread-dots">${dots}</div>
    ${next ? `<button type="button" class="thread-next" data-id="${esc(next.id)}">Next on the thread: <b>${esc(next.name.it)}</b> →</button>`
      : `<p class="thread-done">You have followed the whole thread.</p>`}`;
}

/** Ramki nitek dla dania (zwykle jedna). Atrybuty data-* pozwalają je odświeżyć bez przerysowania karty. */
export function threadsHtml(dishId: string) {
  return threadsOf(dishId).map((t) => `<section class="thread" data-thread="${t.id}" data-thread-dish="${esc(dishId)}">${boxHtml(t, dishId)}</section>`).join('');
}

// ---------- lista wszystkich nitek: panel startowy ----------
/** Danie, od którego zacząć albo kontynuować: pierwsze w kolejności, którego jeszcze nie otwarto. */
const resumeOf = (t: Thread) => t.dishes.find((id) => !isVisited(id)) ?? t.dishes[0];

function listInner() {
  return THREADS.map((t) => {
    const got = seenCount(t), done = got === t.dishes.length;
    const go = byId.get(resumeOf(t))!;
    const action = done ? 'Done' : got ? 'Continue' : 'Start';
    const dots = t.dishes.map((id) => `<i class="${isVisited(id) ? 'seen' : ''}" style="${catVars(byId.get(id)!.category)}"></i>`).join('');
    const label = `${action}: ${t.title}, ${got} of ${t.dishes.length}. ${done ? 'All dishes opened.' : `Next: ${go.name.it}.`}`;
    return `<li><button type="button" class="tl-row${done ? ' done' : ''}" data-id="${esc(go.id)}" aria-label="${esc(label)}">
      <span class="tl-text"><b>${esc(t.title)}</b><small>${esc(t.sub)}</small></span>
      <span class="tl-dots" aria-hidden="true">${dots}</span><span class="tl-go">${action}${done ? '' : ' →'}</span></button></li>`;
  }).join('');
}
export const threadListHtml = () => `<ul class="thread-list" data-thread-list>${listInner()}</ul>`;

/** Mały znaczek pod sceną 8-bit: nitka i postęp, kliknięcie przewija do ramki w „Keep exploring”. */
function chipInner(dishId: string) {
  return threadsOf(dishId).map((t) => {
    const got = seenCount(t);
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
  document.querySelectorAll<HTMLElement>('[data-thread-list]').forEach((el) => { el.innerHTML = listInner(); wireThreadBox(el, onDish); });
  document.querySelectorAll<HTMLElement>('[data-thread-chips]').forEach((el) => { el.innerHTML = chipInner(el.dataset.threadChips!); wireChips(el); });
}

export function wireChips(root: HTMLElement) {
  root.querySelectorAll<HTMLButtonElement>('[data-goto-thread]').forEach((b) => (b.onclick = () =>
    document.querySelector(`[data-thread="${b.dataset.gotoThread}"]`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })));
}

function wireThreadBox(root: HTMLElement, onDish: (id: string) => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => onDish(b.dataset.id!)));
}
