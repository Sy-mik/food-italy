// Plansza „Drying the grapes” (PLAN-WINA krok 10.4): grono, które kurczy się na suwaku czasu, obok jedna jagoda w powiększeniu
// (wody ubywa, cukier zostaje), oś minimalnych czasów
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
const TICKS = [0, 30, 60, 90, 120, 150];
/** Promień kciuka suwaka (px): skala pinezek i podziałki jest o tyle wcięta, żeby trafiała w środek kciuka. */
const THUMB_R = 11;
type Colour = 'red' | 'white';

/** Kolor grona: wino z mapy → kolor jego pierwszego szczepu. */
const colourOf = (w?: WineEntry): Colour => ((w && grapes.get(w.grapes[0]?.grape)?.colour) || 'red') as Colour;

// ---------- rysunek: grono (lewa część) i jedna jagoda w powiększeniu (prawa część) ----------
// Ten sam „losowy” kształt przy każdym otwarciu.
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const f = (n: number) => n.toFixed(1);
const N = 9; // punktów obrysu jagody
const noise = (r: () => number) => Array.from({ length: N }, () => r() * 2 - 1);
/** Zamknięty, wygładzony obrys: koło o promieniu r, pofalowane o `amp` (0 = gładkie) i lekko spłaszczone. */
function blob(cx: number, cy: number, r: number, amp: number, ns: number[], squash = 1) {
  const pts = ns.map((n, i) => { const a = (i / N) * Math.PI * 2, rr = r * (1 + amp * n); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * squash]; });
  const mid = (i: number) => { const p = pts[i], q = pts[(i + 1) % N]; return `${f((p[0] + q[0]) / 2)},${f((p[1] + q[1]) / 2)}`; };
  return `M${mid(N - 1)}${pts.map((p, i) => `Q${f(p[0])},${f(p[1])} ${mid(i)}`).join('')}Z`;
}

// Grono: jagody w trójkącie (rzędy 5,5,4,4,3,2,1), każda na szypułce odchodzącej od łodygi.
const R0 = 18, CX = 150;
const seed = rng(7);
const BERRIES = [5, 5, 4, 4, 3, 2, 1].flatMap((n, row) => Array.from({ length: n }, (_, i) => ({
  x: CX + (i - (n - 1) / 2) * 34 + (row % 2 ? 4 : -4), y: 96 + row * 30, ay: 86 + row * 30, ns: noise(seed), rot: Math.round(seed() * 360),
})));
// Jagoda w powiększeniu: te same drobiny cukru (kwadraciki jak na planszy bąbelków) w coraz mniejszej jagodzie.
const LX = 400, LY = 162, LR = 80, PICK = 9; // PICK: jagoda z grona, od której idą linie do powiększenia
const lensNoise = noise(seed);
const SUGAR = Array.from({ length: 18 }, (_, i) => { const a = i * 2.39996, d = 0.2 + 0.52 * Math.sqrt((i + 0.5) / 18); return [Math.cos(a) * d, Math.sin(a) * d, Math.round(seed() * 90)]; });
const DROPS = [[-66, -58], [-24, -84], [28, -82], [70, -54], [92, -6], [-90, -10]];

const FIGURE = `<path class="ap-stem" d="M${CX},26 V266 M${CX},44 C170,40 186,30 196,18"/>
  <path class="ap-leaf" d="M${CX},48 C120,30 96,38 88,22 C112,20 132,26 ${CX},48 Z"/>
  <g class="ap-stalks">${BERRIES.map(() => '<path/>').join('')}</g>
  <path class="ap-zoom"/>
  <g class="ap-berries">${BERRIES.map(() => '<g><path class="ap-berry"/><path class="ap-shine"/><path class="ap-wrinkle"/></g>').join('')}</g>
  <circle class="ap-pick"/>
  <g class="ap-drops">${DROPS.map(([x, y], i) => `<path d="M0,-6 C4,-1 5,2 5,4 A5,5 0 0 1 -5,4 C-5,2 -4,-1 0,-6Z" style="--x:${LX + x}px;--y:${LY + y}px;--dx:${Math.round(x * 0.22)}px;--dy:${Math.round(y * 0.22 - 8)}px;--d:${(-i * 0.45).toFixed(2)}s"/>`).join('')}</g>
  <path class="ap-skin"/><path class="ap-flesh"/>
  <g class="ap-sugars">${SUGAR.map(() => '<rect class="ap-sugar" width="8" height="8"/>').join('')}</g>`;

/** Ustawia rysunek na stopień wysuszenia t (0 świeże, 1 koniec osi): jagody mniejsze, ciemniejsze, pomarszczone; łodyżki odsłonięte. */
function draw(svg: SVGSVGElement, t: number, colour: Colour) {
  const k = 1 - 0.38 * t, r = R0 * k, amp = 0.2 * t;
  const skin = colour === 'red' ? `color-mix(in srgb, #2a0d1e ${Math.round(30 + 60 * t)}%, #7a2f66)` : `color-mix(in srgb, #8a5a12 ${Math.round(8 + 77 * t)}%, #d9d36a)`;
  const flesh = colour === 'red' ? `color-mix(in srgb, #b9668c ${Math.round(85 * t)}%, #f6e3ea)` : `color-mix(in srgb, #dba84a ${Math.round(85 * t)}%, #f6f3cf)`;
  svg.dataset.colour = colour;
  svg.classList.toggle('drying', t > 0);
  const stalks = svg.querySelectorAll<SVGPathElement>('.ap-stalks path');
  svg.querySelector<SVGGElement>('.ap-stalks')!.style.opacity = String(Math.min(1, t * 3)); // świeże jagody zasłaniają szypułki
  const wrinkle = Math.max(0, Math.min(1, (t - 0.12) * 2.2));
  svg.querySelectorAll<SVGGElement>('.ap-berries g').forEach((g, i) => {
    const b = BERRIES[i];
    // podsuszona jagoda wisi trochę niżej i bliżej łodygi
    const x = b.x + (CX - b.x) * 0.08 * t, y = b.y + 5 * t;
    stalks[i].setAttribute('d', `M${CX},${b.ay} Q${f((CX + x) / 2)},${f(b.ay - 6)} ${f(x)},${f(y - r * 0.5)}`);
    const [berry, shine, wr] = g.children as unknown as SVGPathElement[];
    berry.setAttribute('d', blob(x, y, r, amp, b.ns, 1 - 0.1 * t));
    berry.style.fill = skin;
    shine.setAttribute('d', `M${f(x - r * 0.55)},${f(y - r * 0.2)} q${f(r * 0.1)},${f(-r * 0.4)} ${f(r * 0.45)},${f(-r * 0.45)}`);
    shine.style.opacity = String(Math.max(0, 1 - t * 2.5));
    wr.setAttribute('d', `M${f(x - r * 0.55)},${f(y - r * 0.1)} q${f(r * 0.3)},${f(r * 0.32)} ${f(r * 0.62)},${f(r * 0.04)} M${f(x - r * 0.05)},${f(y + r * 0.42)} q${f(r * 0.25)},${f(-r * 0.24)} ${f(r * 0.5)},${f(-r * 0.02)} M${f(x - r * 0.1)},${f(y - r * 0.5)} q${f(r * 0.2)},${f(r * 0.18)} ${f(r * 0.42)},${f(-r * 0.04)}`);
    wr.setAttribute('transform', `rotate(${b.rot} ${f(x)} ${f(y)})`);
    wr.style.opacity = String(wrinkle);
  });
  // powiększenie: ta sama liczba drobin cukru w kurczącej się jagodzie
  const p = BERRIES[PICK], px = p.x + (CX - p.x) * 0.08 * t, py = p.y + 5 * t, R = LR * k;
  const pick = svg.querySelector<SVGCircleElement>('.ap-pick')!;
  pick.setAttribute('cx', f(px)); pick.setAttribute('cy', f(py)); pick.setAttribute('r', f(r + 4));
  svg.querySelector('.ap-zoom')!.setAttribute('d', `M${f(px + 2)},${f(py - r - 4)} L${f(LX - R * 0.35)},${f(LY - R * 0.92)} M${f(px + 2)},${f(py + r + 4)} L${f(LX - R * 0.35)},${f(LY + R * 0.92)}`);
  const skinEl = svg.querySelector<SVGPathElement>('.ap-skin')!, fleshEl = svg.querySelector<SVGPathElement>('.ap-flesh')!;
  skinEl.setAttribute('d', blob(LX, LY, R, amp * 0.6, lensNoise)); skinEl.style.fill = skin;
  fleshEl.setAttribute('d', blob(LX, LY, R - 9, amp * 0.6, lensNoise)); fleshEl.style.fill = flesh;
  svg.querySelectorAll<SVGRectElement>('.ap-sugar').forEach((el, i) => {
    const [sx, sy, rot] = SUGAR[i], x = LX + sx * (R - 9), y = LY + sy * (R - 9);
    el.setAttribute('x', f(x - 4)); el.setAttribute('y', f(y - 4)); el.setAttribute('transform', `rotate(${rot} ${f(x)} ${f(y)})`);
  });
}

/** Dni przy etykiecie tak, jak w źródle: minimum („at least”) albo przybliżenie („about”). */
const daysOf = (d: { days: number; label: string }) => (/^about/.test(d.label) ? `about ${d.days} d` : /^at least/.test(d.label) ? `${d.days}+ d` : `${d.days} d`);

function wineRow(w: WineEntry, note?: string) {
  return `<li><button type="button" class="ap-wine" data-drink="${esc(w.id)}">${stampOf({ ...w, type: 'wine' }, 32)}<span><strong>${esc(w.name.it)}</strong><small>${esc(regionName(w.region))}${note ? ` · ${esc(note)}` : ''}</small></span></button></li>`;
}

export const mount: MountBoard = (root, close, ctx) => {
  const from = ctx.drinkId ? byId(ctx.drinkId) : undefined;
  const pinned = DRYING_DAYS.filter((d) => byId(d.id));
  // Etykiety pinezek stoją nad suwakiem w dwóch rzędach. Etykieta jest zakotwiczona proporcjonalnie (z lewej strony osi wystaje w prawo,
  // z prawej w lewo), więc w lewej połowie wyżej idzie wcześniejsza z sąsiadów, a w prawej późniejsza: kreski nie przecinają etykiet.
  const leftN = pinned.filter((d) => d.days < MAX_DAYS / 2).length;
  const upper = (i: number) => (i < leftN ? i % 2 === 0 : (pinned.length - 1 - i) % 2 === 0);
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
        <figure class="ap-fig">
          <svg class="ap-bunch" viewBox="0 0 520 320" role="img" aria-label="A bunch of grapes drying, and one berry magnified: it shrinks while the sugar inside stays">${FIGURE}</svg>
          <figcaption class="ap-caps">
            <span><b>The bunch</b> shrinks, darkens and wrinkles.</span>
            <span><b>One berry, magnified.</b> The water <i class="ap-k ap-k-water"></i> leaves, the sugar <i class="ap-k ap-k-sugar"></i> stays: the same sugar in less juice.</span>
          </figcaption>
        </figure>
        <div class="ap-time" style="--thumb:${THUMB_R}px">
          <label class="ap-tl" for="ap-days">Days of drying: <b class="ap-d"></b></label>
          <div class="ap-scale">
            <ol class="ap-pins">${pinned.map((d, i) => `<li style="--f:${(d.days / MAX_DAYS).toFixed(4)}" class="${upper(i) ? 'up' : ''}"><button type="button" data-days="${d.days}" data-pin="${d.id}">${esc(d.short)}<span class="ap-pd"> · ${daysOf(d)}</span></button></li>`).join('')}</ol>
            <input id="ap-days" type="range" min="0" max="${MAX_DAYS}" step="1" value="${days}">
            <ol class="ap-axis" aria-hidden="true">${TICKS.map((d) => `<li style="--f:${(d / MAX_DAYS).toFixed(4)}">${d}</li>`).join('')}${pinned.map((d) => `<li class="ap-mark" style="--f:${(d.days / MAX_DAYS).toFixed(4)}"></li>`).join('')}</ol>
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
  let colour = colourOf(from && DRYING_DAYS.some((d) => d.id === from.id) ? from : undefined);
  let pinId: string | undefined = pinned.find((d) => d.id === from?.id)?.id;
  let raf = 0;
  const render = () => {
    const shown = Math.round(days);
    const hit = pinned.find((d) => d.id === pinId) ?? pinned.find((d) => d.days === shown);
    if (hit) colour = colourOf(byId(hit.id));
    draw(svg, Math.pow(days / MAX_DAYS, 0.75), colour);
    dOut.textContent = shown ? String(shown) : 'just picked';
    range.style.setProperty('--p', `${(days / MAX_DAYS) * 100}%`);
    range.setAttribute('aria-valuetext', shown ? `${shown} days` : 'just picked');
    root.querySelectorAll<HTMLButtonElement>('[data-pin]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pin === hit?.id)));
    if (pinNote.dataset.for === (hit?.id ?? '')) return;
    pinNote.dataset.for = hit?.id ?? '';
    pinNote.innerHTML = hit ? `<b>${esc(byId(hit.id)!.name.it)}</b>: ${esc(hit.label)}. <button type="button" class="ap-link" data-drink="${hit.id}">Open the wine</button>`
      : '<span class="ap-hint">Drag the slider, or pick a wine to jump to its drying time.</span>';
    pinNote.querySelector<HTMLButtonElement>('[data-drink]')?.addEventListener('click', () => ctx.openDrink?.(hit!.id));
  };
  range.addEventListener('input', () => { cancelAnimationFrame(raf); days = +range.value; pinId = undefined; render(); });
  /** Dojazd do pinezki: grono schnie na oczach, zamiast przeskoczyć (bez animacji przy prefers-reduced-motion). */
  const goTo = (target: number) => {
    cancelAnimationFrame(raf);
    const start = days, t0 = performance.now(), ms = Math.min(900, 250 + Math.abs(target - start) * 6);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || start === target) { days = target; range.value = String(days); return render(); }
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / ms), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
      days = u === 1 ? target : start + (target - start) * e;
      range.value = String(Math.round(days));
      render();
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  root.querySelectorAll<HTMLButtonElement>('[data-pin]').forEach((b) => (b.onclick = () => {
    pinId = b.dataset.pin; colour = colourOf(byId(pinId!)); goTo(+b.dataset.days!);
  }));
  root.querySelectorAll<HTMLButtonElement>('.ap-card [data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;
  render();
  return () => cancelAnimationFrame(raf);
};
