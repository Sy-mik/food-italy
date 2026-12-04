// Pełnoekranowe objaśnienia („How it's made”, „What's in it”). Ten plik jest lekki: właściwy moduł
// (np. z three.js) ładuje się dopiero po kliknięciu, więc mapa nie płaci za niego przy starcie.
import './explainer.css';
import { EXPLAINER_META, type ExplainerId } from './ids';
import { isUnlocked } from '../coins';
import { postById } from '../posts-data';
import { mountLock } from './lock';

/** Skąd otwarto objaśnienie. Jedno objaśnienie może obsługiwać kilka dań (np. pasty rzymskie). */
/** `free`: wejście z linku przy starcie strony. Post za pieniążki otwiera się wtedy bez kłódki i bez płacenia
 *  (ktoś z Instagrama nie powinien trafić na ścianę). `onDish`: kłódka podpowiada dania do wykopania pieniążków. */
/** `host`: objaśnienie zajmuje tylko ten element (np. obszar mapy) zamiast całej strony; reszta strony działa dalej. */
/** `side`: przy `host` panel obok, w którym objaśnienie może na czas otwarcia pokazać swój tekst (stolice). */
/** `showDish`: przy `side` karta dania w panelu obok, bez zamykania objaśnienia; `back.restore` wraca do jego tekstu. */
export interface ExplainerContext {
  dishId?: string; onClose?: () => void; free?: boolean; onDish?: (id: string) => void; host?: HTMLElement; side?: HTMLElement;
  showDish?: (id: string, back: { label: string; restore: () => void }) => void;
  /** Wypełnia samo objaśnienie: panel obok otworzył danie, więc pokaż jego miejsce (stolice: podświetlona działka). */
  focus?: (dishId: string) => void;
}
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
  'strange-pizzas': () => import('./strange-pizzas'),
  capitals: () => import('./capitals'),
};

let active: { close: () => void } | null = null;
/** Zamyka otwarte objaśnienie (np. gdy w panelu obok wybrano inny region). */
export const closeExplainer = () => active?.close();

export async function openExplainer(id: ExplainerId, trigger?: HTMLElement | null, ctx: ExplainerContext = {}) {
  if (active) return;
  const root = document.createElement('div');
  root.className = 'xp-overlay';
  // wjazd z lewej (tylko przy ruchu dozwolonym w systemie; bez niego nakładka pokazuje się od razu)
  const slide = !!EXPLAINER_META[id].slide && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (slide) root.classList.add('xp-slide');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', EXPLAINER_META[id].label);
  root.innerHTML = `<div class="xp-loading" role="status">${EXPLAINER_META[id].loading}</div>`;

  // Na całym ekranie reszta strony jest nieaktywna, dopóki objaśnienie jest otwarte. W `host` (zamiast mapy)
  // panel i górny pasek działają dalej.
  const host = ctx.host;
  const siblings = host ? [] : [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.inert);
  siblings.forEach((c) => (c.inert = true));
  if (host) { root.classList.add('xp-inset'); root.setAttribute('aria-modal', 'false'); host.appendChild(root); }
  else { document.body.appendChild(root); document.documentElement.classList.add('xp-open'); }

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
    const finish = () => {
      root.remove();
      siblings.forEach((c) => (c.inert = false));
      document.documentElement.classList.remove('xp-open');
      active = null;
      trigger?.focus();
      ctx.onClose?.();
    };
    try { dispose?.(); } finally {
      if (!slide) finish();
      else {
        // wyjazd w lewo; zapas czasowy, gdyby animationend nie przyszedł (np. karta w tle)
        root.classList.add('xp-leaving');
        let done = false;
        const end = () => { if (!done) { done = true; finish(); } };
        root.addEventListener('animationend', (e) => { if (e.target === root) end(); });
        setTimeout(end, 600);
      }
    }
  };
  window.addEventListener('keydown', onKey, true);
  active = { close };

  const load = async () => {
    root.innerHTML = `<div class="xp-loading" role="status">${EXPLAINER_META[id].loading}</div>`;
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
  };

  const post = postById(id);
  if (post && !isUnlocked(post.id) && !ctx.free) {
    mountLock(root, post, EXPLAINER_META[id], close, () => void load(), (dishId) => { close(); ctx.onDish?.(dishId); });
    return;
  }
  await load();
}
