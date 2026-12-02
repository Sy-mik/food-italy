// Pełnoekranowe objaśnienia „How it's made”. Ten plik jest lekki: właściwy moduł (z three.js)
// ładuje się dopiero po kliknięciu, więc mapa nie płaci za niego przy starcie.
import './explainer.css';
import type { ExplainerId } from './ids';

/** Montuje objaśnienie w `root` i zwraca funkcję sprzątającą. */
export type MountExplainer = (root: HTMLElement, close: () => void) => () => void;

const LOADERS: Record<ExplainerId, () => Promise<{ mount: MountExplainer }>> = {
  'parmigiano-reggiano': () => import('./parmigiano'),
};

let active: { close: () => void } | null = null;

export async function openExplainer(id: ExplainerId, trigger?: HTMLElement | null) {
  if (active) return;
  const root = document.createElement('div');
  root.className = 'xp-overlay';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', "How it's made");
  root.innerHTML = `<div class="xp-loading" role="status">Loading the 3D model…</div>`;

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
    }
  };
  window.addEventListener('keydown', onKey, true);
  active = { close };

  try {
    const mod = await LOADERS[id]();
    if (closed) return;
    root.replaceChildren();
    dispose = mod.mount(root, close);
  } catch (err) {
    console.error(err);
    if (closed) return;
    root.innerHTML = `<div class="xp-loading" role="alert">This explainer could not load. <button type="button" class="xp-close">Back to the map</button></div>`;
    root.querySelector('button')!.addEventListener('click', close);
  }
}
