// Pełnoekranowe objaśnienia („How it's made”, „What's in it”). Ten plik jest lekki: właściwy moduł
// (np. z three.js) ładuje się dopiero po kliknięciu, więc mapa nie płaci za niego przy starcie.
import './explainer.css';
import { EXPLAINER_META, type ExplainerId } from './ids';

/** Skąd otwarto objaśnienie. Jedno objaśnienie może obsługiwać kilka dań (np. pasty rzymskie). */
/** `host`: objaśnienie zajmuje tylko ten element (np. obszar mapy) zamiast całej strony; reszta strony działa dalej. */
/** `side`: przy `host` panel obok, w którym objaśnienie może na czas otwarcia pokazać swój tekst (stolice). */
/** `showDish`: karta dania bez zamykania objaśnienia (w panelu obok, a na telefonie w dolnej karcie nad planszą);
 *  `back.restore` wraca do widoku sprzed dania. `home`: danie z adresu planszy, bez własnego wpisu w historii. */
export interface ExplainerContext {
  dishId?: string; onClose?: () => void; host?: HTMLElement; side?: HTMLElement;
  showDish?: (id: string, back: { label: string; restore: () => void }, home?: boolean) => void;
  /** Wypełnia samo objaśnienie: otwarcie dania jak kliknięciem na planszy („dalej” na wpis dania). */
  openDish?: (id: string) => void;
  /** Wypełnia samo objaśnienie: panel obok otworzył danie, więc pokaż jego miejsce (stolice: podświetlona działka). */
  focus?: (dishId: string) => void;
  /** Zamknięcie przez użytkownika (✕, Esc, „← All of Italy”), nie przez router: plansza zdejmuje wtedy swój wpis historii (B-138). */
  onUserClose?: () => void;
  /** Region, z którego otwarto planszę stolicy: do niego wraca „← Lazio” (bez niego „← All of Italy”). */
  from?: string;
  /** Plansza przenika nad mapą zamiast wjeżdżać z lewej: obietnica końca lotu kamery do jej kadru (main.ts). Budowa czeka
   *  na nią, a plansza pokazuje się po `onReady`. */
  morph?: Promise<void>;
  onReady?: () => void;
  /** Plansza stolic przeszła na inne miasto (zakładka): adres i otwarte miasto w main.ts (B-175). */
  onCity?: (city: string) => void;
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
  areas: () => import('./areas'),
};

// Komunikaty przeglądarek, gdy dynamiczny import nie znajdzie pliku (Chrome, Safari, Firefox).
const STALE = /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to fetch/i;
const RELOAD_KEY = 'flavours-of-italy:xp-reload';
/** Przeładowuje stronę najwyżej raz na minutę (bez pętli, gdy plik naprawdę jest zepsuty; po kolejnym wdrożeniu znów może).
 *  Udany mount() nie zeruje znacznika: plansza stolic wczytuje plik regionu dopiero później (B-221). */
function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < 60_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch { return false; }
  location.reload();
  return true;
}
// Vite zgłasza to samo przy wstępnym pobieraniu zależności modułu
window.addEventListener('vite:preloadError', (e) => { if (reloadOnce()) e.preventDefault(); });

let active: { close: () => void } | null = null;
/** Zamyka otwarte objaśnienie (np. gdy w panelu obok wybrano inny region). */
export const closeExplainer = () => active?.close();

export async function openExplainer(id: ExplainerId, trigger?: HTMLElement | null, ctx: ExplainerContext = {}) {
  if (active) return;
  const root = document.createElement('div');
  root.className = 'xp-overlay';
  // wjazd z lewej (tylko przy ruchu dozwolonym w systemie; bez niego nakładka pokazuje się od razu)
  const slide = !!EXPLAINER_META[id].slide && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const morph = slide && !!ctx.morph;
  if (slide) root.classList.add(morph ? 'xp-morph' : 'xp-slide');
  const reveal = () => root.classList.add('xp-shown');
  if (morph) {
    ctx.onReady = reveal;
    // wolna sieć albo błąd planszy: jej komunikat ma być widoczny
    setTimeout(reveal, 2500);
  }
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', EXPLAINER_META[id].label);
  root.innerHTML = `<div class="xp-loading" role="status">${EXPLAINER_META[id].loading}</div>`;

  // Na całym ekranie reszta strony jest nieaktywna, dopóki objaśnienie jest otwarte. W `host` (zamiast mapy)
  // panel i górny pasek działają dalej.
  const host = ctx.host;
  const siblings = host ? [] : [...document.body.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.inert);
  siblings.forEach((c) => (c.inert = true));
  if (host) { root.classList.add('xp-inset'); root.setAttribute('aria-modal', 'false'); host.appendChild(root); host.classList.add('xp-host'); }
  else { document.body.appendChild(root); document.documentElement.classList.add('xp-open'); }

  let dispose: (() => void) | null = null;
  let closed = false;
  // Faza przechwytywania na window: Escape zamyka objaśnienie i nie dociera do mapy (tam resetuje widok).
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    // okno otwarte nad objaśnieniem (duża karta miejsca na mapie Sardynii, capitals/regions/flat; na komputerze
    // wisi w body, nad całą stroną) samo zamyka się Escape'em; nieaktywne czeka pod objaśnieniem (B-238)
    if (document.querySelector('[data-own-escape]:not([inert])')) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    ctx.onUserClose?.();
    close();
  };
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    let finish = () => {
      root.remove();
      host?.classList.remove('xp-host');
      siblings.forEach((c) => (c.inert = false));
      document.documentElement.classList.remove('xp-open');
      active = null;
      trigger?.focus();
      ctx.onClose?.();
    };
    // przenikanie: plansza ma być widoczna do końca, więc sprzątanie dopiero po nim
    if (morph) { const f = finish; finish = () => { try { dispose?.(); } finally { f(); } }; }
    try { if (!morph) dispose?.(); } finally {
      if (!slide || (morph && !root.classList.contains('xp-shown'))) finish();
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
      reveal();
      // Strona otwarta przed wdrożeniem szuka pliku planszy pod starą nazwą (hash w nazwie), którego już nie ma.
      // Wtedy raz przeładowujemy: adres (#explainer/…) zostaje, więc plansza otworzy się z nowej wersji.
      if (STALE.test(String(err)) && reloadOnce()) return;
      const msg = String((err as Error)?.message ?? err).slice(0, 160);
      root.innerHTML = `<div class="xp-loading" role="alert"><p>This explainer could not load.</p><small class="xp-err"></small>
        <p><button type="button" class="xp-close" data-reload>Reload</button> <button type="button" class="xp-close" data-close>Close</button></p></div>`;
      root.querySelector('.xp-err')!.textContent = msg;
      root.querySelector('[data-reload]')!.addEventListener('click', () => location.reload());
      root.querySelector('[data-close]')!.addEventListener('click', close);
    }
  };

  await load();
}
