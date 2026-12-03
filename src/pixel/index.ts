import './pixel.css';
import { ICONS, catVars, iconFor } from '../data';
import { CATEGORIES } from '../categories';
import { HITS_TO_MINE, isMined, mine } from '../coins';
import type { Dish } from '../schema';
import { H, PIXEL_FONT, W, backdropFor } from './engine';
import { SCENES, reveal, type Act, type Scene, type SceneEnv } from './scenes';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const sceneFor = (d: Dish): Scene => (d.scene ? SCENES[d.scene] : reveal);

/** Znacznik sceny do wstawienia w kartę dania. Każde danie ma scenę: własną (pole "scene") albo zapasową REVEAL. */
export function pixelStageHtml(d: Dish): string {
  const sc = sceneFor(d);
  return `<figure class="pixel-stage" data-pixel-dish="${esc(d.id)}">
    <canvas width="${W}" height="${H}" role="img" aria-label="${esc(sc.alt)}. Click to play: ${esc(sc.act.hint.toLowerCase())}." title="${esc(sc.act.hint)}"></canvas>
    <div class="pixel-buttons">
      <button type="button" class="pixel-act" aria-label="${esc(sc.act.hint)}">▶ ${esc(sc.act.verb)}</button>
      <button type="button" class="pixel-replay" aria-label="Replay animation from the start">↻ REPLAY</button>
      ${coinHtml(d)}
    </div>
  </figure>`;
}

// ---------- pieniążek dania (src/coins.ts) ----------
/** Akcje wykonane w scenie danego dania w tej sesji (licznik do wykopania pieniążka). */
const hits = new Map<string, number>();
const coinName = (d: Dish) => CATEGORIES[d.category].split(' (')[0].replace(/ & .*/, '');

/** Mała moneta obok przycisków: kontur, który wypełnia się z każdą akcją, a po wykopaniu jest pełna. */
function coinHtml(d: Dish): string {
  const done = isMined(d.id);
  const p = done ? 1 : Math.min(hits.get(d.id) ?? 0, HITS_TO_MINE) / HITS_TO_MINE;
  const title = done ? `${coinName(d)} coin found here` : `Play ${HITS_TO_MINE} times to dig up this dish’s coin`;
  return `<span class="pixel-coin${done ? ' mined' : ''}" style="${catVars(d.category)};--p:${p}" title="${esc(title)}" aria-label="${esc(title)}" role="img"></span>`;
}

/** Liczy akcję; przy HITS_TO_MINE wykopuje pieniążek i pokazuje „+1” nad sceną. */
function countHit(fig: HTMLElement, d: Dish) {
  if (isMined(d.id)) return;
  const n = (hits.get(d.id) ?? 0) + 1;
  hits.set(d.id, n);
  const fresh = n >= HITS_TO_MINE && mine(d.id);
  fig.querySelector('.pixel-coin')?.replaceWith(document.createRange().createContextualFragment(coinHtml(d)));
  if (!fresh) return;
  const pop = document.createElement('span');
  pop.className = 'pixel-coin-pop';
  pop.setAttribute('role', 'status');
  pop.style.cssText = catVars(d.category);
  pop.innerHTML = `<i aria-hidden="true"></i><b>+1</b><span>${esc(coinName(d))} coin</span>`;
  fig.append(pop);
  setTimeout(() => pop.remove(), 2600);
}

/** Ikona dania jako obrazek, żeby scena zapasowa mogła ją narysować w pikselach. */
function loadIcon(d: Dish): HTMLImageElement {
  const img = new Image();
  const inner = ICONS.get(iconFor(d)) ?? '';
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${inner}</svg>`);
  return img;
}

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fontReady = document.fonts
  ? Promise.race([document.fonts.load(PIXEL_FONT).catch(() => undefined), new Promise((r) => setTimeout(r, 800))])
  : Promise.resolve();

let stopActive: (() => void) | null = null;

/** Uruchamia scenę w karcie (po wstawieniu HTML z pixelStageHtml). Poprzednia scena jest zatrzymywana. */
export function mountPixelStage(root: HTMLElement, d: Dish & { region?: string }) {
  stopActive?.();
  stopActive = null;
  const fig = root.querySelector<HTMLElement>('.pixel-stage');
  const canvas = fig?.querySelector('canvas');
  const ctx = canvas?.getContext('2d');
  if (!fig || !canvas || !ctx) return;
  ctx.imageSmoothingEnabled = false;
  const scene = sceneFor(d);
  const env: SceneEnv = { icon: d.scene ? undefined : loadIcon(d), bg: backdropFor(d.region), dish: d.id, region: d.region };
  const still = reduceMotion();
  // start: początek intra; actStart: początek ostatniej akcji; n: ile akcji było; queued: kliknięcie czekające na koniec akcji
  let start = performance.now(), actStart = 0, n = 0, queued = false, last = '', raf = 0, stopped = false;
  const q = (sec: number) => Math.floor(sec * 12) / 12;

  const frame = (now: number) => {
    if (stopped || !canvas.isConnected) return;
    const t = still ? scene.dur + 0.5 : q((now - start) / 1000);
    let act: Act | null = null;
    if (n > 0) {
      let a = still ? scene.act.dur : (now - actStart) / 1000;
      if (queued && a >= scene.act.dur) { queued = false; n++; actStart = now; a = 0; }
      act = { a: q(a), n };
    }
    const key = `${t}|${act?.a}|${n}`;
    if (key !== last) {
      last = key;
      ctx.clearRect(0, 0, W, H);
      scene.draw(ctx, t, t > scene.dur, env, act);
    }
    if (!still) raf = requestAnimationFrame(frame);
  };
  const redraw = () => { last = ''; if (still) frame(performance.now()); };
  const restart = () => { start = performance.now(); n = 0; queued = false; redraw(); };
  /** Akcja nie restartuje sceny: intro przeskakuje do końca, a w trakcie akcji następne kliknięcie czeka w kolejce. */
  const doAction = () => {
    const now = performance.now();
    if ((now - start) / 1000 < scene.dur) start = now - scene.dur * 1000;
    if (n > 0 && !still && (now - actStart) / 1000 < scene.act.dur) { queued = true; return; }
    n++; actStart = now; redraw();
  };
  const onAct = () => { doAction(); countHit(fig, d); };
  canvas.addEventListener('click', onAct);
  fig.querySelector('.pixel-act')?.addEventListener('click', onAct);
  fig.querySelector('.pixel-replay')?.addEventListener('click', restart);
  stopActive = () => { stopped = true; cancelAnimationFrame(raf); };
  // Rysujemy od razu (zanim font się wczyta), a scenę zaczynamy od zera, gdy font jest gotowy.
  frame(start);
  void fontReady.then(() => { if (!stopped && n === 0) { start = performance.now(); redraw(); } });
  if (env.icon instanceof HTMLImageElement) env.icon.onload = redraw;
}
