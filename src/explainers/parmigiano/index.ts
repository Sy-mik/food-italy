// „How it's made: Parmigiano Reggiano”: makieta 3D + panel z krokami i animacją 2D każdego kroku.
import type { MountExplainer } from '../index';
import { buildModel, type AreaName, type Model3D } from './model3d';
import { mountScene2D } from './scene2d';
import { STEPS, SOURCES } from './steps';

const TOUR_MS = 9000;

const LAYOUT = `
<div class="xp">
  <div class="xp-view">
    <div class="xp-3d" role="img" aria-label="3D model of a Parmigiano Reggiano farm and dairy. Use the numbered markers or the step list to explore."></div>
    <div class="xp-labels"></div>
    <div class="xp-title xp-bar"><p class="xp-kicker">How it's made · interactive model</p><h1 class="xp-h1">Parmigiano Reggiano</h1></div>
    <button type="button" class="xp-close xp-x" data-close aria-label="Close">✕<span> Close</span></button>
    <div class="xp-hint">Drag to rotate · scroll or pinch to zoom · click anything</div>
    <div class="xp-toolbar">
      <button type="button" data-tour aria-pressed="false">▶ Take the tour</button>
      <button type="button" data-roofs aria-pressed="true">Roofs</button>
      <button type="button" data-home>Whole farm</button>
      <span class="xp-sep"></span>
      <button type="button" data-area="farm">Farm</button>
      <button type="button" data-area="dairy">Dairy</button>
      <button type="button" data-area="salt">Salting &amp; ageing</button>
    </div>
    <div class="xp-tip" hidden></div>
  </div>
  <aside class="xp-panel" aria-live="polite">
    <div class="xp-intro">
      <div class="xp-step-no">${STEPS.length} stops, from cow to wheel</div>
      <h2>Explore the dairy</h2>
      <p>Click a cow, a copper vat, the brine pool or the ageing shelves to see what happens there. Or take the tour and follow the milk from start to finish.</p>
      <ol class="xp-intro-list"></ol>
    </div>
    <div class="xp-detail" hidden>
      <div class="xp-step-no"></div>
      <h2></h2>
      <div class="xp-mini"></div>
      <p class="xp-text"></p>
      <ul class="xp-facts"></ul>
    </div>
    <div class="xp-pnav">
      <button type="button" class="xp-btn" data-prev aria-label="Previous step">←</button>
      <div class="xp-dots"></div>
      <button type="button" class="xp-btn primary" data-next>Start →</button>
    </div>
    <p class="xp-src">Simplified, original model. Facts from <a href="${SOURCES[0]}" target="_blank" rel="noopener">Wikipedia (it)</a> and
      <a href="${SOURCES[1]}" target="_blank" rel="noopener">Wikipedia (en)</a>, still to be checked against the official production rules.</p>
  </aside>
</div>`;

export const mount: MountExplainer = (root, close) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const view = $('.xp-view');
  const intro = $('.xp-intro');
  const detail = $('.xp-detail');
  const stepNo = $('.xp-detail .xp-step-no');
  const title = $('.xp-detail h2');
  const text = $('.xp-text');
  const facts = $('.xp-facts');
  const dotsEl = $('.xp-dots');
  const prevBtn = $<HTMLButtonElement>('[data-prev]');
  const nextBtn = $<HTMLButtonElement>('[data-next]');
  const tourBtn = $<HTMLButtonElement>('[data-tour]');
  const roofsBtn = $<HTMLButtonElement>('[data-roofs]');
  const scene2d = mountScene2D($('.xp-mini'));

  let current = -1;
  const seen = new Set<number>();
  let model: Model3D | null = null;

  // ---------- lista kroków i kropki
  const dots = STEPS.map((s, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.title = s.title;
    d.setAttribute('aria-label', `Step ${i + 1}: ${s.title}`);
    d.addEventListener('click', () => { stopTour(); select(i); });
    dotsEl.appendChild(d);
    const li = document.createElement('li');
    const lb = document.createElement('button');
    lb.type = 'button';
    lb.textContent = s.title;
    lb.addEventListener('click', () => { stopTour(); select(i); });
    li.appendChild(lb);
    $('.xp-intro-list').appendChild(li);
    return d;
  });

  function showPanel(i: number) {
    intro.hidden = i >= 0;
    detail.hidden = i < 0;
    prevBtn.disabled = i < 0;
    dots.forEach((d, k) => { d.removeAttribute('aria-current'); d.classList.toggle('seen', seen.has(k)); });
    if (i < 0) { nextBtn.textContent = 'Start →'; return; }
    const s = STEPS[i];
    stepNo.textContent = `Step ${i + 1} of ${STEPS.length} · ${s.place}`;
    title.textContent = s.title;
    text.textContent = s.text;
    facts.replaceChildren(...s.facts.map((f) => Object.assign(document.createElement('li'), { textContent: f })));
    scene2d.show(i);
    dots[i].setAttribute('aria-current', 'step');
    nextBtn.textContent = i === STEPS.length - 1 ? 'Start again ↺' : 'Next →';
  }

  function select(i: number) {
    if (current >= 0) seen.add(current);
    current = i;
    showPanel(i);
    model?.focus(i, seen);
  }

  prevBtn.addEventListener('click', () => {
    stopTour();
    if (current <= 0) { select(-1); model?.home(); } else select(current - 1);
  });
  nextBtn.addEventListener('click', () => { stopTour(); select(current >= STEPS.length - 1 ? 0 : current + 1); });

  // ---------- wycieczka
  let tour = 0;
  function stopTour() {
    if (!tour) return;
    clearInterval(tour);
    tour = 0;
    tourBtn.textContent = '▶ Take the tour';
    tourBtn.setAttribute('aria-pressed', 'false');
  }
  function startTour() {
    select(current < 0 || current === STEPS.length - 1 ? 0 : current + 1);
    tour = window.setInterval(() => (current >= STEPS.length - 1 ? stopTour() : select(current + 1)), TOUR_MS);
    tourBtn.textContent = '❚❚ Pause tour';
    tourBtn.setAttribute('aria-pressed', 'true');
  }
  tourBtn.addEventListener('click', () => (tour ? stopTour() : startTour()));

  // ---------- strzałki przełączają kroki (Escape obsługuje nakładka)
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as Element | null)?.closest?.('input, textarea, select')) return;
    if (e.key === 'ArrowRight') { stopTour(); select(Math.min(STEPS.length - 1, current + 1)); }
    else if (e.key === 'ArrowLeft') { stopTour(); if (current > 0) select(current - 1); }
  };
  window.addEventListener('keydown', onKey);

  // ---------- makieta 3D
  try {
    model = buildModel({
      host: $('.xp-3d'),
      overlay: $('.xp-labels'),
      tip: $('.xp-tip'),
      onSelect: (i) => { stopTour(); select(i); },
      onUserMove: stopTour,
    });
    roofsBtn.addEventListener('click', () => roofsBtn.setAttribute('aria-pressed', String(model!.toggleRoofs())));
    $('[data-home]').addEventListener('click', () => { stopTour(); select(-1); model!.home(); });
    root.querySelectorAll<HTMLButtonElement>('[data-area]').forEach((b) =>
      b.addEventListener('click', () => { stopTour(); model!.goArea(b.dataset.area as AreaName); }),
    );
  } catch (err) {
    console.error(err);
    const f = document.createElement('div');
    f.className = 'xp-fallback';
    f.textContent = 'The 3D model could not load in this browser. You can still go through every step in the panel.';
    view.appendChild(f);
    root.querySelectorAll<HTMLButtonElement>('.xp-toolbar button:not([data-tour])').forEach((b) => (b.disabled = true));
  }

  $('[data-close]').addEventListener('click', close);
  showPanel(-1);
  $<HTMLButtonElement>('[data-close]').focus();

  return () => {
    stopTour();
    window.removeEventListener('keydown', onKey);
    model?.dispose();
    scene2d.dispose();
  };
};
