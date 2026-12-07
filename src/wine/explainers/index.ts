// Otwieranie plansz strony napojów (docs/PLAN-WINA.md krok 10). Ta sama rama co plansze dań
// (.xp-overlay, .xp-bar, .xp-x z src/explainers/explainer.css), uproszczona kopia openExplainer z src/explainers/index.ts:
// tylko pełny ekran, bez wjazdu z boku. Moduł planszy ładuje się dopiero po kliknięciu.
import '../../explainers/explainer.css';
import { boardMeta, loaderOf } from './menu';
import type { BoardCtx } from './types';

export type { BoardCtx, MountBoard } from './types';

// Komunikaty przeglądarek, gdy dynamiczny import nie znajdzie pliku (Chrome, Safari, Firefox).
const STALE = /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to fetch/i;
const RELOAD_KEY = 'flavours-of-italy:drinks-xp-reload';
/** Przeładowuje stronę najwyżej raz na sesję karty (bez pętli, gdy plik naprawdę jest zepsuty). */
function reloadOnce() {
  try {
    if (sessionStorage.getItem(RELOAD_KEY)) return false;
    sessionStorage.setItem(RELOAD_KEY, '1');
  } catch { return false; }
  location.reload();
  return true;
}
window.addEventListener('vite:preloadError', (e) => { if (reloadOnce()) e.preventDefault(); });

let active: { id: string; close: (notify?: boolean) => void } | null = null;
export const boardOpen = () => active?.id ?? null;
/** `notify`: false, gdy zamykamy, bo otwieramy coś innego, co samo ustawi adres. */
export const closeBoard = (notify = true) => active?.close(notify);

/** Otwiera planszę `id`; `onClose` dostaje informację, czy zamknięcie ma przywrócić adres strony. */
export async function openBoard(id: string, ctx: BoardCtx & { onClose?: () => void } = {}) {
  // ta sama plansza z innym szczepem (np. powrót z rodzin do atlasu) otwiera się od nowa
  if (active?.id === id && ctx.grapeId) active.close(false);
  const meta = boardMeta(id), loader = loaderOf(id);
  if (!meta || !loader) return false;
  if (active) { if (active.id === id) return true; active.close(false); }
  const trigger = document.activeElement as HTMLElement | null;
  const root = document.createElement('div');
  root.className = `xp-overlay drinks-board board-${id}`;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', meta.title);
  const siblings = [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.inert);
  siblings.forEach((c) => (c.inert = true));
  document.body.appendChild(root);
  document.documentElement.classList.add('xp-open');

  let dispose: (() => void) | null = null;
  let closed = false;
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    close();
  };
  function close(notify = true) {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    try { dispose?.(); } finally {
      root.remove();
      siblings.forEach((c) => (c.inert = false));
      document.documentElement.classList.remove('xp-open');
      if (active?.close === close) active = null;
      if (notify) { trigger?.focus?.(); ctx.onClose?.(); }
    }
  }
  window.addEventListener('keydown', onKey, true);
  active = { id, close };

  const boardCtx: BoardCtx = {
    drinkId: ctx.drinkId,
    grapeId: ctx.grapeId,
    openBoard: ctx.openBoard,
    openDrink: ctx.openDrink && ((drinkId) => { close(false); ctx.openDrink!(drinkId); }),
  };
  root.innerHTML = `<div class="xp-loading" role="status">${meta.loading}</div>`;
  try {
    const mod = await loader();
    if (closed) return true;
    root.replaceChildren();
    dispose = mod.mount(root, () => close(), boardCtx);
    try { sessionStorage.removeItem(RELOAD_KEY); } catch { /* bez sessionStorage */ }
  } catch (err) {
    console.error(err);
    if (closed) return true;
    if (STALE.test(String(err)) && reloadOnce()) return true;
    root.innerHTML = `<div class="xp-loading" role="alert"><p>This board could not load.</p><small class="xp-err"></small>
      <p><button type="button" class="xp-close" data-reload>Reload</button> <button type="button" class="xp-close" data-close>Close</button></p></div>`;
    root.querySelector('.xp-err')!.textContent = String((err as Error)?.message ?? err).slice(0, 160);
    root.querySelector('[data-reload]')!.addEventListener('click', () => location.reload());
    root.querySelector('[data-close]')!.addEventListener('click', () => close());
  }
  return true;
}
