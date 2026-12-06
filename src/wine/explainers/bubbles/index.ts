// Plansza „How bubbles are made” (PLAN-WINA krok 10.3): metoda klasyczna (butelka) obok metody Martinotti (autoklaw),
// sześć wspólnych kroków przełączanych jednym sterowaniem. Tekst i liczby: data.ts, rysunki: draw.ts.
// Wszystko pod .bb, w ramie plansz (.xp-bar, .xp-x). Rejestr i adres planszy: src/wine/explainers/menu.ts.
import './bubbles.css';
import type { MountBoard } from '../types';
import { drinks } from '../../data';
import { regionName } from '../../../strings';
import { PRESSURE, SOURCES, STEPS, SWEETNESS, WINE_NOTES, type Side } from './data';
import { bottleSvg, tankSvg } from './draw';
import { CLASSICO, TANK } from './members';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function wineList(ids: string[]) {
  const rows = ids.map((id) => drinks.find((d) => d.id === id)).filter((d) => !!d);
  return `<ul class="bb-wines">${rows.map((d) => `<li><button type="button" data-drink="${esc(d.id)}"><strong>${esc(d.name.it)}</strong><em>${esc(regionName(d.region))}</em></button>
    ${WINE_NOTES[d.id] ? `<p>${esc(WINE_NOTES[d.id])}</p>` : ''}</li>`).join('')}</ul>`;
}

// skala ciśnienia: 0–7 bar na szerokość paska
const pct = (bar: number) => `${((bar / 7) * 100).toFixed(1)}%`;

const LAYOUT = `
<div class="bb">
  <header class="bb-head xp-bar">
    <div><p class="xp-kicker">Drinks</p>
      <h1 class="xp-h1">How bubbles are made</h1>
      <p class="bb-lede">Every sparkling wine starts as a still one. The bubbles come from a second fermentation in a closed vessel, where the gas has nowhere to go. Italy does it two ways: in the bottle you buy, or in a pressure tank. Follow both, step by step.</p></div>
    <button type="button" class="xp-x" data-close aria-label="Close">✕<span> Close</span></button>
  </header>

  <nav class="bb-steps" aria-label="Steps"><ol>${STEPS.map((s, i) => `<li><button type="button" data-step="${i}"><b>${i + 1}</b><span>${esc(s.title)}</span></button></li>`).join('')}</ol></nav>

  <div class="bb-cols">
    <section class="bb-col bb-bottle" aria-label="Metodo classico">
      <h2><small>In the bottle</small>Metodo classico</h2>
      <figure class="bb-fig">${bottleSvg()}</figure>
      <div class="bb-text" aria-live="polite"><p class="bb-side">In the bottle</p><p class="bb-p"></p><ul class="bb-facts"></ul></div>
    </section>
    <section class="bb-col bb-tank" aria-label="Metodo Martinotti">
      <h2><small>In a tank</small>Metodo Martinotti</h2>
      <figure class="bb-fig">${tankSvg()}</figure>
      <div class="bb-text" aria-live="polite"><p class="bb-side">In a tank</p><p class="bb-p"></p><ul class="bb-facts"></ul></div>
    </section>
  </div>

  <div class="bb-nav">
    <button type="button" class="bb-btn" data-prev>← Back</button>
    <p class="bb-count" aria-live="polite"></p>
    <button type="button" class="bb-btn bb-primary" data-next>Next →</button>
  </div>

  <section class="bb-more">
    <div class="bb-two">
      <div class="bb-card">
        <h3>Bottle-fermented wines on the map</h3>
        <p class="bb-note">Also called metodo tradizionale. Every bottle is its own small fermentation vessel, and the wine never leaves it.</p>
        ${wineList(CLASSICO)}
      </div>
      <div class="bb-card">
        <h3>Tank-fermented wines on the map</h3>
        <p class="bb-note">Federico Martinotti patented the tank method in Asti in 1895. Around 1910 the Frenchman Eugène Charmat built and patented the equipment, which is why it is also called the Charmat method. Asti and Prosecco, Italy’s two best-selling sparkling wines, are made this way, and so is nearly all Lambrusco.</p>
        ${wineList(TANK)}
      </div>
    </div>

    <div class="bb-two">
      <div class="bb-card">
        <h3>How much fizz: frizzante or spumante</h3>
        <p class="bb-note">The name on the label follows the pressure inside the bottle at 20 °C.</p>
        <div class="bb-bar" role="img" aria-label="Pressure scale from 0 to 7 bar: frizzante 1 to 2.5 bar, spumante at least 3 bar">
          ${PRESSURE.map((p, i) => `<span class="bb-band bb-band${i}" style="left:${pct(p.from)};width:calc(${pct(p.to)} - ${pct(p.from)})">${esc(p.it)}</span>`).join('')}
        </div>
        <div class="bb-ticks" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map((n) => `<span style="left:${pct(n)}">${n}</span>`).join('')}<i>bar</i></div>
        <ul class="bb-plain">${PRESSURE.map((p) => `<li><strong>${esc(p.label)}</strong> (${esc(p.it)}): ${esc(p.range)}</li>`).join('')}
          <li>Quality sparkling wine needs at least 3.5 bar. A metodo classico bottle holds between 3 and 6.5 bar.</li></ul>
      </div>
      <div class="bb-card">
        <h3>How sweet: from brut nature to dolce</h3>
        <p class="bb-note">The dosage in the last step sets the word on the label. Grams of sugar per litre:</p>
        <ol class="bb-sweet">${SWEETNESS.map((s, i) => `<li style="--k:${i}"><strong>${esc(s.label)}</strong><span>${esc(s.range)}</span></li>`).join('')}</ol>
        <p class="bb-note">“Extra dry” is sweeter than “brut”, and “dry” is sweeter still.</p>
      </div>
    </div>

    <div class="bb-src">
      <h3>Sources</h3>
      <p>Steps, times and figures are our own summary of these articles, read on 6 December 2026. The pressure limits and the sugar scale are quoted there from EU wine regulations. The articles give no pressure figure for the tank, so the tank gauge in the drawing shows only “rising”, not a number.</p>
      <ul>${SOURCES.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a></li>`).join('')}</ul>
      <p class="bb-resp">Enjoy responsibly. This page describes drinks; it does not sell or recommend alcohol.</p>
    </div>
  </section>
</div>`;

export const mount: MountBoard = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const bb = $('.bb');
  const svgs = [...root.querySelectorAll<SVGSVGElement>('.bb-svg')];
  // elementy rysunku z listą kroków, w których są widoczne
  const staged = [...root.querySelectorAll<SVGElement>('[data-on]')].map((el) => ({ el, on: new Set(el.dataset.on!.split(',').map(Number)) }));
  const stepBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-step]')];
  let step = -1;

  const fill = (col: string, side: Side) => {
    $(`${col} .bb-p`).textContent = side.text;
    $(`${col} .bb-facts`).innerHTML = side.facts.map((x) => `<li>${esc(x)}</li>`).join('');
  };
  function show(i: number) {
    i = Math.max(0, Math.min(STEPS.length - 1, i));
    if (i === step) return;
    step = i;
    svgs.forEach((s) => s.setAttribute('data-step', String(i)));
    staged.forEach(({ el, on }) => el.classList.toggle('off', !on.has(i)));
    stepBtns.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('seen', k < i); });
    fill('.bb-bottle', STEPS[i].bottle);
    fill('.bb-tank', STEPS[i].tank);
    $('.bb-count').textContent = `Step ${i + 1} of ${STEPS.length} · ${STEPS[i].title}`;
    $<HTMLButtonElement>('[data-prev]').disabled = i === 0;
    $<HTMLButtonElement>('[data-next]').disabled = i === STEPS.length - 1;
    stepBtns[i].scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  $('[data-close]').addEventListener('click', close);
  $('[data-prev]').addEventListener('click', () => show(step - 1));
  $('[data-next]').addEventListener('click', () => show(step + 1));
  stepBtns.forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.step))));
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    show(step + (e.key === 'ArrowRight' ? 1 : -1));
  };
  bb.addEventListener('keydown', onKey);
  root.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => {
    if (!ctx.openDrink) { b.disabled = true; return; }
    b.addEventListener('click', () => ctx.openDrink!(b.dataset.drink!));
  });
  // wejście z karty wina: jego wiersz na liście jest wyróżniony
  if (ctx.drinkId) root.querySelector(`[data-drink="${CSS.escape(ctx.drinkId)}"]`)?.closest('li')?.classList.add('bb-from');

  show(0);
  $<HTMLButtonElement>('[data-next]').focus({ preventScroll: true });
  return () => bb.removeEventListener('keydown', onKey);
};
