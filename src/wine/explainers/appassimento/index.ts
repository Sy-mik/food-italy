// Plansza „Drying the grapes” (PLAN-WINA krok 10.4): grono, które kurczy się na suwaku czasu, oś minimalnych czasów
// suszenia (tylko ze źródeł), sposoby suszenia, Amarone i Recioto jako „to samo grono, dwa wina” i lista win z mapy.
import './appassimento.css';
import type { MountBoard } from '../types';
import { regionName } from '../../../strings';
import { grapes, wines, type WineEntry } from '../../data';
import { stampOf } from '../../panel';
import { ALSO, DRIED, DRYING_DAYS, PARTLY, PASSITO_SRC, WAYS } from './data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = (id: string) => wines.find((w) => w.id === id);
const MAX_DAYS = 160;

/** Kolor grona: wino z mapy → kolor jego pierwszego szczepu. */
const colourOf = (w?: WineEntry) => (w && grapes.get(w.grapes[0]?.grape)?.colour) || 'red';

// Grono: jagody w trójkącie (rzędy 5,5,4,4,3,2,1). t = 0 świeże, 1 mocno podsuszone: jagody mniejsze, ciemniejsze, ze zmarszczkami.
const BERRIES: [number, number][] = [];
[5, 5, 4, 4, 3, 2, 1].forEach((n, row) => { for (let i = 0; i < n; i++) BERRIES.push([150 + (i - (n - 1) / 2) * 34 + (row % 2 ? 4 : -4), 92 + row * 30]); });
function bunchSvg(t: number, colour: 'red' | 'white') {
  const r = 18 * (1 - 0.32 * t);
  const fill = colour === 'red'
    ? `color-mix(in srgb, #2a0d1e ${Math.round(40 + 50 * t)}%, #6d2a5a)`
    : `color-mix(in srgb, #8a5a12 ${Math.round(10 + 75 * t)}%, #d9d36a)`;
  // zmarszczki: dwa krótkie łuki na jagodzie, coraz wyraźniejsze
  const wr = t > 0.25 ? BERRIES.map(([x, y], i) => { const yy = y + t * 6, a = (i * 47) % 360;
    return `<g transform="rotate(${a} ${x} ${yy})" class="ap-wrinkle" style="opacity:${Math.min(1, (t - 0.25) * 1.6)}"><path d="M${x - r * 0.6},${yy - r * 0.15} q${r * 0.3},${r * 0.3} ${r * 0.6},${r * 0.05}"/><path d="M${x + r * 0.05},${yy + r * 0.35} q${r * 0.25},${-r * 0.2} ${r * 0.5},0"/></g>`; }).join('') : '';
  return `<path d="M150,30 C150,55 150,62 150,72 M150,46 C170,40 186,30 196,18" class="ap-stem"/>
    <path d="M150,48 C120,30 96,38 88,22 C112,20 132,26 150,48 Z" class="ap-leaf"/>
    ${BERRIES.map(([x, y]) => `<circle cx="${x}" cy="${y + t * 6}" r="${r.toFixed(1)}" style="fill:${fill}" class="ap-berry"/>`).join('')}${wr}`;
}

function wineRow(w: WineEntry, note?: string) {
  return `<li><button type="button" class="ap-wine" data-drink="${esc(w.id)}">${stampOf({ ...w, type: 'wine' }, 32)}<span><strong>${esc(w.name.it)}</strong><small>${esc(regionName(w.region))}${note ? ` · ${esc(note)}` : ''}</small></span></button></li>`;
}

export const mount: MountBoard = (root, close, ctx) => {
  const from = ctx.drinkId ? byId(ctx.drinkId) : undefined;
  const pinned = DRYING_DAYS.filter((d) => byId(d.id));
  let days = DRYING_DAYS.find((d) => d.id === from?.id)?.days ?? 0;
  const dried = DRIED.map(byId).filter((w): w is WineEntry => !!w);
  const partly = PARTLY.map((p) => ({ w: byId(p.id), note: p.note })).filter((p): p is { w: WineEntry; note: string } => !!p.w);
  const also = ALSO.map(byId).filter((w): w is WineEntry => !!w);
  const amarone = byId('amarone-della-valpolicella'), recioto = byId('recioto-della-valpolicella');

  root.innerHTML = `<div class="ap">
    <header class="xp-bar ap-head"><div><p class="xp-kicker">Drinks</p><h1 class="xp-h1">Drying the grapes</h1>
      <p class="ap-lead">For a <i>passito</i> the grapes lose water before they are pressed. Sugar, acids, minerals and aromas stay behind and concentrate, so the wine is usually strong and often sweet.${from ? ` <b>${esc(from.name.it)}</b> is one of these wines.` : ''}</p></div>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="ap-main">
      <section class="ap-stage">
        <svg class="ap-bunch" viewBox="0 0 300 320" role="img" aria-label="A bunch of grapes drying"></svg>
        <div class="ap-time">
          <label class="ap-tl" for="ap-days">Days of drying: <b class="ap-d"></b></label>
          <div class="ap-scale">
            <input id="ap-days" type="range" min="0" max="${MAX_DAYS}" step="1" value="${days}">
            <ol class="ap-pins">${pinned.map((d, i) => `<li style="--x:${(d.days / MAX_DAYS) * 100}%" class="${i % 2 ? 'low' : ''}"><button type="button" data-days="${d.days}" data-pin="${d.id}">${esc(d.short)}</button></li>`).join('')}</ol>
          </div>
          <p class="ap-pinnote" aria-live="polite"></p>
          <p class="ap-small">The drawing shows the idea, not a measurement. Pins mark minimum drying times where a source gives one.</p>
        </div>
      </section>
      <aside class="ap-card">
        <h2 class="ap-h2">Three ways to dry</h2>
        <div class="ap-ways">${WAYS.map((w) => `<section class="ap-way"><p class="ap-when">${esc(w.where)}</p><h3>${esc(w.title)}</h3><ul>${w.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
          ${w.wines.filter(byId).length ? `<p class="ap-ex">On our map: ${w.wines.filter(byId).map((id) => `<button type="button" class="ap-link" data-drink="${id}">${esc(byId(id)!.name.it)}</button>`).join(', ')}</p>` : ''}</section>`).join('')}</div>
        <p class="ap-small">Then the grapes are pressed and made into wine, usually like a white (without the skins), and the wine may age for several years.</p>
        ${amarone && recioto ? `<h2 class="ap-h2">Same grapes, two wines</h2>
        <div class="ap-twin">
          <button type="button" class="ap-glass" data-drink="${amarone.id}">${stampOf({ ...amarone, type: 'wine' }, 44)}<strong>Amarone</strong><small>dry · about 4–6 g/l of sugar left</small></button>
          <button type="button" class="ap-glass" data-drink="${recioto.id}">${stampOf({ ...recioto, type: 'wine' }, 44)}<strong>Recioto</strong><small>sweet · more than 50 g/l of sugar left</small></button>
        </div>
        <p class="ap-small">Both come from the same dried Corvina and Rondinella grapes of Valpolicella. Recioto’s fermentation is shorter, so more sugar stays in the wine. A passito is not always sweet: Amarone and Sforzato are dry.</p>` : ''}
        <h2 class="ap-h2">On our map</h2>
        <h3 class="ap-h3">Made from dried grapes: ${dried.length}</h3><ul class="ap-wines">${dried.map((w) => wineRow(w)).join('')}</ul>
        ${partly.length ? `<h3 class="ap-h3">Partly dried grapes</h3><ul class="ap-wines">${partly.map((p) => wineRow(p.w, p.note)).join('')}</ul>` : ''}
        ${also.length ? `<h3 class="ap-h3">Also made as a passito</h3><ul class="ap-wines ap-also">${also.map((w) => wineRow(w)).join('')}</ul>` : ''}
        <h3 class="ap-h3">Sources</h3><ul class="ap-src"><li><a href="${PASSITO_SRC}" target="_blank" rel="noopener">it.wikipedia: Vino passito</a></li><li>Each wine’s own sources, on its card</li></ul>
      </aside>
    </div></div>`;

  const svg = root.querySelector<SVGSVGElement>('.ap-bunch')!;
  const range = root.querySelector<HTMLInputElement>('#ap-days')!;
  const dOut = root.querySelector<HTMLElement>('.ap-d')!;
  const pinNote = root.querySelector<HTMLElement>('.ap-pinnote')!;
  let colour = colourOf(from && DRYING_DAYS.some((d) => d.id === from.id) ? from : undefined) as 'red' | 'white';
  const render = (pin?: string) => {
    svg.innerHTML = bunchSvg(Math.min(1, days / 120), colour);
    dOut.textContent = days ? String(days) : 'just picked';
    const hit = pin ? pinned.find((d) => d.id === pin) : pinned.find((d) => d.days === days);
    root.querySelectorAll<HTMLButtonElement>('[data-pin]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pin === hit?.id)));
    pinNote.innerHTML = hit ? `<b>${esc(byId(hit.id)!.name.it)}</b>: ${esc(hit.label)}. <button type="button" class="ap-link" data-drink="${hit.id}">Open the wine</button>` : '';
    pinNote.querySelector<HTMLButtonElement>('[data-drink]')?.addEventListener('click', () => ctx.openDrink?.(hit!.id));
  };
  range.addEventListener('input', () => { days = +range.value; render(); });
  root.querySelectorAll<HTMLButtonElement>('[data-pin]').forEach((b) => (b.onclick = () => {
    days = +b.dataset.days!; range.value = String(days); colour = colourOf(byId(b.dataset.pin!)) as 'red' | 'white'; render(b.dataset.pin);
  }));
  root.querySelectorAll<HTMLButtonElement>('.ap-card [data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;
  render(from?.id);
  return () => {};
};
