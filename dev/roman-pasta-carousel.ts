// Karuzela modułu „What's in it: Roman pastas” (M11, src/explainers/roman-pasta) na post „One sauce, four pastas”:
// slajd z całą rodziną (cztery dania na talerzu), po jednym slajdzie na danie w kolejności modułu (ORDER: cacio e pepe →
// gricia → carbonara → amatriciana) z rozłożonym diagramem i listą części, a na końcu pytanie do odbiorców z tabelą
// porównawczą modułu. Teksty i rysunek z content.ts i diagram.ts; dopisane są tylko tytuł posta i pytanie (bez twierdzeń).
// Diagram ustawiamy tak jak index.ts modułu (warstwy, numery, części nieobecne w daniu), w kadrze telefonu (VIEW.mobile):
// bez podpisów na rysunku, z powiększonymi numerami i z listą części obok, jak w module na telefonie.
// Eksport: npm run export:carousel -- roman-pasta (scripts/export-carousel.mjs).
import '../src/tokens.css';
import '../src/explainers/roman-pasta/anatomy.css';
import './carousel.css';
import './module-carousel.css';
import { DISHES, ORDER, PARTS, ROWS, SOURCES, pick, type DishKey } from '../src/explainers/roman-pasta/content';
import { buildDiagram, VIEW } from '../src/explainers/roman-pasta/diagram';
import { esc, renderModuleCarousel, slot } from './module-carousel';

/** Kadr talerza w widoku złożonym (jednostki viewBox diagramu, 1000×800): miska i to, co na niej leży. */
const PLATED_VIEW = '246 272 468 158';

/** Diagram jednego dania: rozłożony (numery części) albo złożony na talerzu, tak jak render() w index.ts modułu. */
function diagram(dish: DishKey, plated: boolean) {
  const dg = buildDiagram();
  dg.showVariant(dish);
  let n = 1;
  for (const p of PARTS) {
    const has = p.in.includes(dish), hidden = p.id === 'wine' && !has;
    const [x, y, s] = dg.pos(p.id, plated);
    const g = dg.layers[p.id], c = dg.callouts[p.id];
    g.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    for (const el of [g, c.g]) { el.classList.toggle('rp-absent', !has); el.classList.toggle('rp-hidden', hidden); }
    c.num.textContent = has ? String(n++) : '×';
    c.name.textContent = pick(p.name, dish);
    c.sub.textContent = has ? pick(p.it, dish) : `not in ${DISHES[dish].name.toLowerCase()}`;
  }
  dg.svg.classList.toggle('rp-plated', plated);
  dg.svg.setAttribute('viewBox', plated ? PLATED_VIEW : VIEW.mobile);
  dg.svg.setAttribute('aria-label', `${DISHES[dish].it}${plated ? '' : ': exploded diagram'}`);
  return dg.svg;
}

/** Lista części dania z numerami jak na diagramie; części nieobecne skreślone (wino tylko w amatricianie). */
function parts(dish: DishKey) {
  let n = 1;
  return `<ol class="mc-rp-parts">${PARTS.filter((p) => p.id !== 'wine' || p.in.includes(dish)).map((p) => {
    const has = p.in.includes(dish);
    return `<li class="${has ? '' : 'mc-rp-off'}"><span class="mc-rp-n">${has ? n++ : '×'}</span><span><b>${esc(pick(p.name, dish))}</b>
      <small>${esc(has ? pick(p.it, dish) : `not in ${DISHES[dish].name.toLowerCase()}`)}</small></span></li>`;
  }).join('')}</ol>`;
}

const cover = `<p class="kicker">What's in it · Lazio</p>
  <h1>One sauce, <em>four pastas</em></h1>
  <ol class="mc-rp-family">${ORDER.map((d) => `<li>${slot(`plated-${d}`, 'mc-rp-mini')}<b>${esc(DISHES[d].name)}</b><small>${esc(DISHES[d].tab)} · ${esc(DISHES[d].formula)}</small></li>`).join('')}</ol>`;

const dishSlides = ORDER.map((d) => {
  const D = DISHES[d];
  return `<p class="kicker">${esc(D.tab)} · ${esc(D.formula)}</p>
    <h1 class="mc-rp-h">${esc(D.name)}<small>${esc(D.it)}</small></h1>
    <div class="mc-rp-row">${slot(`exploded-${d}`, 'mc-rp-dg')}${parts(d)}</div>
    <p class="m-lead">${esc(D.lead)}</p>
    <p class="mc-rp-never"><span>Never</span>${D.never.map((x) => `<span class="mc-rp-no">${esc(x)}</span>`).join('')}</p>`;
});

const table = `<table class="mc-rp-table"><thead><tr><th></th>${ORDER.map((d) => `<th>${esc(DISHES[d].name)}</th>`).join('')}</tr></thead>
  <tbody>${ROWS.map((r) => `<tr><th scope="row">${esc(r.label)}</th>${ORDER.map((d) => `<td>${r.text ? esc(r.text(d)) : r.in!.includes(d) ? '<span class="mc-rp-yes" aria-label="yes">●</span>' : '<span class="mc-rp-nope" aria-label="no">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const ask = `<p class="kicker">One family, four dishes</p>
  <h1>Which one is <em>yours?</em></h1>
  ${table}
  <p class="credit">Simplified, original drawing. Quantities are typical home amounts, not official rules.
    Sources: ${SOURCES.map((s) => (s.url.includes('wikipedia') ? `Wikipedia (${s.label})` : s.label)).join(', ')}.</p>`;

renderModuleCarousel(() => ({
  slides: [cover, ...dishSlides, ask],
  nodes: Object.fromEntries(ORDER.flatMap((d) => [[`plated-${d}`, diagram(d, true)], [`exploded-${d}`, diagram(d, false)]])),
}));
