import './pixel.css';
import { ICONS, iconFor } from '../data';
import type { Dish } from '../schema';
import { H, PIXEL_FONT, W } from './engine';
import { SCENES, reveal, type Scene, type SceneEnv } from './scenes';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const sceneFor = (d: Dish): Scene => (d.scene ? SCENES[d.scene] : reveal);

/** Znacznik sceny do wstawienia w kartę dania. Każde danie ma scenę: własną (pole "scene") albo zapasową REVEAL. */
export function pixelStageHtml(d: Dish): string {
  return `<figure class="pixel-stage" data-pixel-dish="${esc(d.id)}">
    <canvas width="${W}" height="${H}" role="img" aria-label="${esc(sceneFor(d).alt)}"></canvas>
    <button type="button" class="pixel-replay" aria-label="Replay animation">↻ REPLAY</button>
  </figure>`;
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
export function mountPixelStage(root: HTMLElement, d: Dish) {
  stopActive?.();
  stopActive = null;
  const fig = root.querySelector<HTMLElement>('.pixel-stage');
  const canvas = fig?.querySelector('canvas');
  const ctx = canvas?.getContext('2d');
  if (!fig || !canvas || !ctx) return;
  ctx.imageSmoothingEnabled = false;
  const scene = sceneFor(d);
  const env: SceneEnv = { icon: d.scene ? undefined : loadIcon(d) };
  const still = reduceMotion();
  let start = performance.now(), last = -1, raf = 0, stopped = false;

  const frame = (now: number) => {
    if (stopped || !canvas.isConnected) return;
    const tq = still ? scene.dur + 0.5 : Math.floor(((now - start) / 1000) * 12) / 12;
    if (tq !== last) {
      last = tq;
      ctx.clearRect(0, 0, W, H);
      scene.draw(ctx, tq, tq > scene.dur, env);
    }
    if (!still) raf = requestAnimationFrame(frame);
  };
  const restart = () => { start = performance.now(); last = -1; if (still) frame(start); };
  canvas.addEventListener('click', restart);
  fig.querySelector('.pixel-replay')?.addEventListener('click', restart);
  stopActive = () => { stopped = true; cancelAnimationFrame(raf); };
  // Rysujemy od razu (zanim font się wczyta), a scenę zaczynamy od zera, gdy font jest gotowy.
  frame(start);
  void fontReady.then(() => { if (!stopped) { start = performance.now(); last = -1; if (still) frame(start); } });
  if (env.icon instanceof HTMLImageElement) env.icon.onload = () => { last = -1; if (still) frame(performance.now()); };
}
