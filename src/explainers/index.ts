// Pełnoekranowe objaśnienia („How it's made”, „What's in it”). Ten plik jest lekki: właściwy moduł
// (np. z three.js) ładuje się dopiero po kliknięciu, więc mapa nie płaci za niego przy starcie.
import './explainer.css';
import { EXPLAINER_META, type ExplainerId } from './ids';

/** Skąd otwarto objaśnienie. Jedno objaśnienie może obsługiwać kilka dań (np. pasty rzymskie). */
export interface ExplainerContext { dishId?: string; onClose?: () => void }
/** Montuje objaśnienie w `root` i zwraca funkcję sprzątającą. */
export type MountExplainer = (root: HTMLElement, close: () => void, ctx: ExplainerContext) => () => void;

const LOADERS: Record<ExplainerId, () => Promise<{ mount: MountExplainer }>> = {
  passport: () => import('../passport'),
  'parmigiano-reggiano': () => import('./parmigiano'),
  'roman-pasta': () => import('./roman-pasta'),
  families: () => import('./families'),
  'pasta-shapes': () => import('./pasta-atlas'),
  seasons: () => import('./seasons'),
  aging: () => import('./aging'),
  borders: () => import('./borders'),
};

let active: { close: () => void } | null = null;

export async function openExplainer(id: ExplainerId, trigger?: HTMLElement | null, ctx: ExplainerContext = {}) {
  if (active) return;
  const root = document.createElement('div');
  root.className = 'xp-overlay';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', EXPLAINER_META[id].label);
  root.innerHTML = `<div class="xp-loading" role="status">${EXPLAINER_META[id].loading}</div>`;

  // Reszta strony jest nieaktywna, dopóki objaśnienie jest otwarte.
  const siblings = [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.inert);
  siblings.forEach((c) => (c.inert = true));
  document.body.appendChild(root);
  document.documentElement.classList.add('xp-open');

  let dispose: (() => void) | null = null;
  let closed = false;
  // Faza przechwytywania na window: Escape zamyka objaśnienie i nie dociera do mapy (tam resetuje widok).
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    close();
  };
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    try { dispose?.(); } finally {
      root.remove();
      siblings.forEach((c) => (c.inert = false));
      document.documentElement.classList.remove('xp-open');
      active = null;
      trigger?.focus();
      ctx.onClose?.();
    }
  };
  window.addEventListener('keydown', onKey, true);
  active = { close };

  try {
    const mod = await LOADERS[id]();
    if (closed) return;
    root.replaceChildren();
    dispose = mod.mount(root, close, ctx);
  } catch (err) {
    console.error(err);
    if (closed) return;
    root.innerHTML = `<div class="xp-loading" role="alert">This explainer could not load. <button type="button" class="xp-close">Back to the map</button></div>`;
    root.querySelector('button')!.addEventListener('click', close);
  }
}
