// Plansza „A year in the vineyard”: krzew na suwaku 36 dekad roku, pod nim pasy faz (tylko z miesiącami ze źródeł),
// obok karta „teraz” z fazami i pracami przypiętymi do faz, pasek pór zbioru szczepów i wina z mapy z wybranym szczepem.
import './vineyard-year.css';
import type { MountBoard } from '../types';
import { regionName } from '../../../strings';
import { grapes, wines, type WineEntry } from '../../data';
import { stampOf } from '../../panel';
import { ABRUZZO_SRC, DECADES, EPOCHS, GRAPE_TIMES, PHASES, PRUNING_SRC, REST, SEASONS_PRODUCT, VV_SRC, dec, isMain, type GrapeTime, type Job } from './data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const BASE = import.meta.env.BASE_URL;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const THIRD = ['Early', 'Mid', 'Late'];
const decLabel = (d: number) => `${THIRD[d % 3]} ${MONTHS[Math.floor(d / 3)]}`;
const grapeName = (id: string) => grapes.get(id)?.name ?? id;
const colourOf = (id?: string) => (id && grapes.get(id)?.colour === 'white' ? 'white' : 'red');
/** Oś paska zbioru: od 1. dekady sierpnia do 3. dekady października. */
const H0 = dec(8, 1), H1 = dec(10, 3);
const HARVEST_FROM = Math.min(...GRAPE_TIMES.map((g) => g.soft?.from ?? g.from)), HARVEST_TO = Math.max(...GRAPE_TIMES.map((g) => g.to));
const HARVEST_CORE = Math.min(...GRAPE_TIMES.map((g) => g.from));
const winesOf = (grape: string) => wines.filter((w) => w.grapes.some((g) => g.grape === grape && isMain(g.note))).sort((a, b) => a.name.it.localeCompare(b.name.it));
const srcLabel = (u: string) => (u === ABRUZZO_SRC ? 'Regione Abruzzo: La potatura verde del vigneto' : `it.wikipedia: ${decodeURIComponent(u.split('/').pop()!).replace(/_/g, ' ')}`);
const srcLink = (u: string) => `<a href="${u}" target="_blank" rel="noopener">${esc(srcLabel(u))}</a>`;

// ---------- rysunek krzewu ----------
const f = (n: number) => n.toFixed(1);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (d: number, a: number, b: number) => clamp((d - a) / (b - a));
const mix = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${Math.round(t * 100)}%, ${a})`;
const GROUND = 300, WIRE = 172;
/** Pień stoi w TRUNK_X, łuk (guyot) biegnie po drucie do CANE_END, czop wychodzi w drugą stronę. */
const TRUNK_X = 236, CANE_END = 462, SPUR_X = 206;
/** Węzły pędów: jeden na czopie i pięć na łucie. */
const NODES = [{ x: SPUR_X + 2, lean: -0.5 }, { x: 270, lean: -0.15 }, { x: 317, lean: 0.05 }, { x: 364, lean: 0.15 }, { x: 411, lean: 0.25 }, { x: 456, lean: 0.4 }];
/** Liść winorośli: ogonek w (0,0), pięć klap, wierzchołek w górę. */
const LEAF = 'M0,0 C-3,-4 -9,-1 -12,-5 C-10,-8 -14,-11 -11,-15 C-8,-14 -7,-18 -6,-21 C-3,-19 -1,-22 0,-25 C1,-22 3,-19 6,-21 C7,-18 8,-14 11,-15 C14,-11 10,-8 12,-5 C9,-1 3,-4 0,0Z';
const BUNCH = [3, 3, 2, 2, 1].flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ dx: (i - (n - 1) / 2) * 1.9, dy: row * 1.7 })));
const caneY = (x: number) => WIRE - Math.sin(((x - TRUNK_X) / (CANE_END - TRUNK_X)) * Math.PI) * 6; // lekko wygięty łuk na drucie
/** Kreska w kolorze na szerszej kresce tuszu: kontur jak w rysunkach „Inside a cantina”. Zwraca [spód, wierzch]. */
const INK_W = 2.6;
const cased = (cls: string, d: string, w: number, colour = ''): [string, string] => [
  `<path class="vy-case" stroke-width="${f(w + 2 * INK_W)}" d="${d}"/>`,
  `<path class="${cls}" style="${colour ? `stroke:${colour};` : ''}stroke-width:${f(w)}" d="${d}"/>`,
];

function vine(d: number, grape: GrapeTime | undefined) {
  const pickFrom = grape?.from ?? HARVEST_CORE, pickTo = grape?.to ?? HARVEST_TO;
  const winterCanes = d < dec(2, 1); // zeszłoroczne pędy, jeszcze nieprzycięte
  const g = winterCanes ? 1 : ramp(d, dec(3, 1), dec(6, 2)); // długość pędów
  const wood = winterCanes ? 1 : ramp(d, dec(7, 3), dec(8, 3)); // drewnienie
  const autumn = ramp(d, dec(10, 2), dec(11, 1));
  const fall = ramp(d, dec(11, 1), dec(11, 3));
  const leafSize = winterCanes ? 0 : ramp(d, dec(3, 2), dec(6, 1)) * (1 - fall);
  const final = colourOf(grape?.grape) === 'white' ? '#d9c45a' : '#4a1d3c';
  // warstwy od spodu: kontury drewna i pędów, drewno, pędy, grona, liście i pąki
  const under: string[] = [], woodParts: string[] = [], shoots: string[] = [], fruit: string[] = [], top: string[] = [];
  // pień, łuk na drucie i czop
  const trunk = cased('vy-trunk', `M${TRUNK_X + 2},${GROUND} C${TRUNK_X - 5},262 ${TRUNK_X + 8},222 ${TRUNK_X},${WIRE + 4}`, 12);
  const cane = cased('vy-cane', `M${TRUNK_X},${WIRE + 3} Q${(TRUNK_X + CANE_END) / 2},${WIRE - 14} ${CANE_END},${f(caneY(CANE_END))} M${TRUNK_X},${WIRE + 4} Q${TRUNK_X - 18},${WIRE} ${SPUR_X},${WIRE - 6}`, 5.5);
  under.push(trunk[0], cane[0]);
  woodParts.push(trunk[1], cane[1]);
  // płacz: krople z przycięć tuż przed pąkowaniem
  if (d >= dec(2, 2) && d < dec(3, 1)) top.push(`<g class="vy-drops">${[SPUR_X, CANE_END].map((x, i) => `<path style="--d:${-i * 0.8}s" d="M${x},${f(caneY(x) + 4)} c3,5 4,7 4,9 a4,4 0 0 1 -8,0 c0,-2 1,-4 4,-9z"/>`).join('')}</g>`);
  for (const [i, n] of NODES.entries()) {
    const y0 = i === 0 ? WIRE - 6 : caneY(n.x) - 2;
    const len = 128 * g, tx = n.x + n.lean * 34 * g, ty = y0 - len;
    // pąk przed pąkowaniem i tuż po nim
    if (!winterCanes && d >= dec(2, 3) && d <= dec(4, 1)) {
      const open = ramp(d, dec(3, 1), dec(4, 1));
      top.push(`<circle class="vy-bud" cx="${n.x}" cy="${f(y0 - 3)}" r="${f(3.4 + open * 2)}" style="fill:${mix('#8a6a3a', '#9cc35a', open)}"/>`);
    }
    if (g > 0.02) {
      const shoot = cased('vy-shoot', `M${n.x},${f(y0)} Q${f(n.x + n.lean * 10)},${f(y0 - len * 0.55)} ${f(tx)},${f(ty)}`, 1.5 + 2 * Math.max(g, wood), mix('#6f9a3a', '#7a5530', wood));
      under.push(shoot[0]);
      shoots.push(shoot[1]);
      // liście w czterech miejscach pędu, naprzemiennie
      if (leafSize > 0.02) [0.28, 0.5, 0.72, 0.95].forEach((t, k) => {
        const x = n.x + (tx - n.x) * t * t + n.lean * 10 * 2 * t * (1 - t), y = y0 - len * t, side = k % 2 ? 1 : -1;
        const s = leafSize * (0.75 + 0.25 * (1 - t)) * 1.3;
        const fill = mix(mix('#5f8a3a', '#7fae4a', 1 - t), i % 2 ? '#c2412b' : '#d8a227', autumn);
        top.push(`<g class="vy-leaf" style="fill:${fill};opacity:${f(1 - fall * (0.6 + 0.4 * ((i + k) % 3) / 2))}" transform="translate(${f(x)},${f(y)}) rotate(${side * 52 + n.lean * 20}) scale(${f(s)})"><path d="${LEAF}"/><path class="vy-vein" d="M0,-3 V-19"/></g>`);
      });
    }
    // grono: zawiązki kwiatostanu, kwitnienie, jagody, zbiór
    if (i > 0 && d >= dec(4, 1) && d <= pickTo) {
      const bx = n.x + 6, by = y0 + 16;
      const berry = ramp(d, dec(6, 2), dec(8, 2)), ver = ramp(d, dec(8, 2), dec(9, 1));
      const r = d < dec(6, 2) ? 1.4 + ramp(d, dec(4, 1), dec(5, 1)) * 0.6 : 2 + berry * 3.2;
      const fill = mix('#a9c86a', final, ver);
      const k = r / 2;
      fruit.push(`<path class="vy-stalk" d="M${n.x},${f(y0)} Q${bx - 2},${f(y0 + 6)} ${bx},${f(by - r)}"/>`);
      fruit.push(`<g class="vy-bunch">${BUNCH.map((b) => `<circle cx="${f(bx + b.dx * 2 * k)}" cy="${f(by + b.dy * 2 * k)}" r="${f(r)}" style="fill:${fill}"/>`).join('')}</g>`);
      if (d >= dec(5, 1) && d <= dec(6, 3)) fruit.push(`<g class="vy-bloom">${BUNCH.filter((_, j) => j % 2 === 0).map((b) => `<circle cx="${f(bx + b.dx * 2 * k)}" cy="${f(by + b.dy * 2 * k - r)}" r="1.3"/>`).join('')}</g>`);
    }
  }
  // skrzynka z gronami w czasie zbioru wybranego szczepu
  if (d >= pickFrom && d <= pickTo + 1) {
    const full = d > pickTo ? 1 : ramp(d, pickFrom - 1, pickTo);
    top.push(`<g class="vy-crate">${Array.from({ length: Math.round(3 + 6 * full) }, (_, j) => `<circle cx="${86 + (j % 5) * 11}" cy="${GROUND - 34 - Math.floor(j / 5) * 7}" r="5.5" style="fill:${final}"/>`).join('')}<path d="M72,${GROUND - 1} h76 l-7,-31 h-62 z"/><path class="vy-slat" d="M77,${GROUND - 21} h66 M74.5,${GROUND - 11} h71"/></g>`);
  }
  return [...under, ...woodParts, ...shoots, ...fruit, ...top].join('');
}

/** Odstęp krzewów w rzędzie i słupki między nimi. Sąsiednie krzewy to kopie środkowego (<use>), w tym samym stanie. */
const ROW_STEP = 340, POST_X = 160;
const POSTS = [-2, -1, 0, 1, 2].map((k) => `M${POST_X + k * ROW_STEP - 5},${GROUND + 8} V42 q0,-4 5,-4 q5,0 5,4 V${GROUND + 8}`).join(' ');
/** Tło: wzgórza, ziemia, słupki i druty. Rząd ciągnie się poza kadr, bo SVG wypełnia ramkę przy każdej proporcji. */
const FRAME = `<path class="vy-hill vy-hill-far" d="M-700,214 C-560,172 -420,198 -300,188 S-60,152 60,178 S300,202 420,170 S680,152 800,184 S1080,202 1260,172 V${GROUND} H-700Z"/>
  <path class="vy-hill vy-hill-near" d="M-700,252 C-520,224 -360,250 -200,238 S120,216 260,242 S520,258 660,228 S980,234 1260,248 V${GROUND} H-700Z"/>
  <path class="vy-ground" d="M-700,${GROUND} H1260 V420 H-700Z"/>
  <path class="vy-soil" d="M-700,${GROUND + 14} H1260 M-690,${GROUND + 27} H1260"/>
  <path class="vy-ink" d="M-700,${GROUND} H1260"/>
  <path class="vy-post" d="${POSTS}"/>
  <path class="vy-wire" d="M-700,${WIRE} H1260 M-700,112 H1260 M-700,62 H1260"/>
  <g class="vy-plant" id="vy-plant"></g>
  <use href="#vy-plant" x="${-ROW_STEP}"/><use href="#vy-plant" x="${ROW_STEP}"/>`;

// ---------- pasy faz pod rysunkiem ----------
const pct = (d: number) => `${((d / DECADES) * 100).toFixed(3)}%`;
const band = (from: number, to: number, cls = '', label = '') => `<span class="vy-band ${cls}" style="left:${pct(from)};width:${pct(to - from + 1)}">${label ? `<i>${esc(label)}</i>` : ''}</span>`;
const ROWS = [
  ...PHASES.map((p) => ({ id: p.id, title: p.title, short: p.short, start: p.bands[0].from, spans: p.bands.map((b) => [b.from, b.to]), html: p.bands.map((b) => band(b.from, b.to, b.label ? 'vy-split' : '', b.label)).join('') })),
  { id: 'harvest', title: 'Harvest', short: 'Harvest', start: HARVEST_CORE, spans: [[HARVEST_FROM, HARVEST_TO]], html: band(HARVEST_FROM, HARVEST_CORE - 1, 'vy-soft') + band(HARVEST_CORE, HARVEST_TO, 'vy-harvest') },
];

function jobHtml(j: Job) {
  return `<li><b>${esc(j.title)}.</b> ${esc(j.text)}</li>`;
}

export const mount: MountBoard = (root, close, ctx) => {
  const from: WineEntry | undefined = ctx.drinkId ? wines.find((w) => w.id === ctx.drinkId) : undefined;
  // pierwszy główny szczep wina (w kolejności z danych), który ma porę zbioru
  const fromTime = from?.grapes.filter((g) => isMain(g.note)).map((g) => GRAPE_TIMES.find((t) => t.grape === g.grape)).find((t) => !!t);
  let grape: GrapeTime | undefined = fromTime;
  const today = new Date();
  let d = fromTime ? fromTime.from : today.getMonth() * 3 + Math.min(2, Math.floor((today.getDate() - 1) / 10));
  const nowDec = today.getMonth() * 3 + Math.min(2, Math.floor((today.getDate() - 1) / 10));

  const scale = Array.from({ length: 12 }, (_, m) => `<li style="left:${pct(m * 3)};width:${pct(3)}">${MONTHS[m][0]}<span>${MONTHS[m].slice(1, 3)}</span></li>`).join('');
  const hpct = (x: number) => `${(((x - H0) / (H1 - H0 + 1)) * 100).toFixed(3)}%`;
  const hw = (a: number, b: number) => `${(((b - a + 1) / (H1 - H0 + 1)) * 100).toFixed(3)}%`;
  const grapeRows = GRAPE_TIMES.map((t) => `<li><button type="button" class="vy-grow" data-grape="${t.grape}" aria-pressed="false">
      <span class="vy-gname">${esc(grapeName(t.grape))}</span>
      <span class="vy-gbar">${t.soft ? `<i class="vy-gsoft" style="left:${hpct(t.soft.from)};width:${hw(t.soft.from, t.soft.to)}"></i>` : ''}<i class="vy-gfill vy-${colourOf(t.grape)}${t.broad ? ' vy-gbroad' : ''}" style="left:${hpct(t.from)};width:${hw(t.from, t.to)}"></i>${t.veraison && t.veraison.at >= H0 ? `<i class="vy-gver" style="left:${hpct(t.veraison.at)}" title="veraison"></i>` : ''}</span></button></li>`).join('');

  root.innerHTML = `<div class="vy">
    <header class="xp-bar vy-head${from && fromTime ? ' vy-has-from' : ''}"><div><p class="xp-kicker">Drinks</p><h1 class="xp-h1">A year in the vineyard</h1>
      <p class="vy-lead">From the bare winter vine to the harvest. Drag through the year: the vine changes, and the card tells what is happening and what growers do.</p>
      ${from && fromTime ? `<p class="vy-from"><b>${esc(from.name.it)}</b> is made mainly from ${esc(grapeName(fromTime.grape))}. Its harvest, as the grape’s article gives it: ${esc(fromTime.says)}.</p>` : ''}</div>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="vy-main">
      <figure class="vy-fig"><svg class="vy-svg" viewBox="50 0 560 340" preserveAspectRatio="xMidYMax meet" role="img" aria-label="A vine trained on wires, drawn at the chosen time of year">${FRAME}</svg>
        <figcaption class="vy-tag" aria-hidden="true"><b class="vy-when"></b><span class="vy-today"></span></figcaption></figure>
      <div class="vy-time">
        <div class="vy-tl"><label for="vy-d"><b class="vy-when"></b><span class="vy-today"></span></label>
          <span class="vy-steps"><button type="button" class="vy-step" data-step="-1" aria-label="Earlier in the year">←</button><button type="button" class="vy-step" data-step="1" aria-label="Later in the year">→</button></span></div>
        <div class="vy-chart">
          <ol class="vy-rows">${ROWS.map((r) => `<li data-spans="${r.spans.map((x) => x.join('-')).join(' ')}"><button type="button" class="vy-rlabel" data-start="${r.start}"><span class="vy-long">${esc(r.title)}</span><span class="vy-short">${esc(r.short)}</span></button><span class="vy-track">${r.html}</span></li>`).join('')}</ol>
          <div class="vy-cursor" aria-hidden="true"></div>
        </div>
        <div class="vy-slider"><span></span><div><input id="vy-d" type="range" min="0" max="${DECADES - 1}" step="1" value="${d}"><ol class="vy-months" aria-hidden="true">${scale}</ol></div></div>
        <p class="vy-small">Bands show only the months a source gives; budbreak and flowering are earlier in the south and with early grapes. The drawing shows the idea, not one real vineyard.</p>
      </div>
      <aside class="vy-card">
        <div class="vy-now" aria-live="polite"></div>
        <section class="vy-box">
          <h2 class="vy-h2">When each grape is picked</h2>
          <p class="vy-small">As each grape’s article gives it. Pick a grape to see the vine at its harvest and its wines on our map.</p>
          <ul class="vy-legend">
            <li><i class="vy-k vy-red"></i>red grape</li><li><i class="vy-k vy-white"></i>white grape</li>
            <li><i class="vy-k vy-k-soft"></i>an earlier pick the same article mentions</li>
            <li><i class="vy-k vy-white vy-k-broad"></i>a broad “September to October”</li>
            <li><i class="vy-k-ver"></i>veraison, where it is given</li>
          </ul>
          <div class="vy-gaxis"><span></span><ol><li>Aug</li><li>Sep</li><li>Oct</li></ol></div>
          <ul class="vy-grapes">${grapeRows}</ul>
        </section>
        <section class="vy-sec">
          <h2 class="vy-h2">Early and late grapes</h2>
          <p>${esc(EPOCHS.text)} The references for white wine grapes include ${esc(EPOCHS.refWhite)}; for red, ${esc(EPOCHS.refRed)}.</p>
        </section>
        <section class="vy-sec">
          <h2 class="vy-h2">Keep going</h2>
          <ul class="vy-more">
            <li><a href="${BASE}seasons/#product/${SEASONS_PRODUCT}">The grape harvest in the Seasons calendar</a>, with the grape festival in Marino</li>
            ${ctx.openBoard ? '<li><button type="button" class="vy-link" data-board="cantina">After the harvest: inside a cantina</button></li>' : ''}
          </ul>
        </section>
        <section class="vy-sec">
          <h3 class="vy-h3">Sources</h3>
          <ul class="vy-src"><li>${srcLink(VV_SRC)} (phases and months)</li><li>${srcLink(ABRUZZO_SRC)} (summer work)</li><li>${srcLink(PRUNING_SRC)} (winter pruning, from the general article on pruning)</li><li>Each grape’s article, linked when you pick it</li></ul>
        </section>
      </aside>
    </div></div>`;

  const svg = root.querySelector<SVGSVGElement>('.vy-svg')!;
  const plant = svg.querySelector<SVGGElement>('.vy-plant')!;
  const range = root.querySelector<HTMLInputElement>('#vy-d')!;
  const whens = root.querySelectorAll<HTMLElement>('.vy-when');
  const todays = root.querySelectorAll<HTMLElement>('.vy-today');
  const rowEls = [...root.querySelectorAll<HTMLElement>('.vy-rows li')].map((li) => ({ li, spans: li.dataset.spans!.split(' ').map((x) => x.split('-').map(Number)) }));
  const cursor = root.querySelector<HTMLElement>('.vy-cursor')!;
  const now = root.querySelector<HTMLElement>('.vy-now')!;
  // opis wybranego szczepu rozwija się pod jego wierszem na pasku zbioru
  const sel = document.createElement('li');
  sel.className = 'vy-gsel';
  sel.setAttribute('aria-live', 'polite');

  const picking = (x: number) => GRAPE_TIMES.filter((t) => !t.broad && x >= t.from && x <= t.to);
  const grapeBtn = (id: string) => `<button type="button" class="vy-link" data-grape="${id}">${esc(grapeName(id))}</button>`;

  const renderNow = () => {
    const active = PHASES.filter((p) => p.bands.some((b) => d >= b.from && d <= b.to));
    const picked = picking(d);
    const blocks: string[] = active.map((p) => `<section class="vy-phase"><h2 class="vy-h2">${esc(p.title)} <small>${esc(p.it)}</small></h2><p>${esc(p.text)}</p>
      ${p.jobs?.length ? `<p class="vy-jobs-h">In the vineyard</p><ul class="vy-jobs">${p.jobs.map(jobHtml).join('')}</ul>` : ''}</section>`);
    if (picked.length) blocks.push(`<section class="vy-phase vy-pick"><h2 class="vy-h2">Harvest <small>vendemmia</small></h2><p>Each grape has its own time. Usually picked now: ${picked.map((t) => grapeBtn(t.grape)).join(', ')}.</p></section>`);
    else if (!active.length && d >= dec(8, 3) && d <= HARVEST_TO) blocks.push(`<section class="vy-phase vy-pick"><h2 class="vy-h2">Harvest <small>vendemmia</small></h2><p>None of the grapes on this board has its usual picking time just now.</p></section>`);
    if (!blocks.length) blocks.push(`<section class="vy-phase"><h2 class="vy-h2">${esc(REST.title)} <small>${esc(REST.it)}</small></h2><p>${esc(REST.text)}</p>
      ${d >= dec(2, 2) && d < dec(3, 1) ? `<p>${esc(REST.weep)}</p>` : ''}<p class="vy-jobs-h">In the vineyard</p><ul class="vy-jobs">${jobHtml(REST.job)}</ul></section>`);
    now.innerHTML = `<p class="vy-kicker">${esc(decLabel(d))}${d === nowDec ? ' · now' : ''}</p>${blocks.join('')}`;
    now.querySelectorAll<HTMLButtonElement>('[data-grape]').forEach((b) => (b.onclick = () => pickGrape(b.dataset.grape!, false)));
  };

  const renderSel = () => {
    root.querySelectorAll<HTMLButtonElement>('.vy-grow').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grape === grape?.grape)));
    if (!grape) { sel.remove(); return; }
    root.querySelector<HTMLElement>(`.vy-grow[data-grape="${grape.grape}"]`)?.parentElement?.after(sel);
    const list = winesOf(grape.grape);
    sel.innerHTML = `<p><b>${esc(grapeName(grape.grape))}</b>: ${esc(grape.says)}${grape.soft ? `; ${esc(grape.soft.note)}` : ''}${grape.veraison ? `; ${esc(grape.veraison.says)}` : ''}. <span class="vy-small">${srcLink(grape.src)}</span></p>
      <p class="vy-jobs-h">Wines on our map made mainly from it: ${list.length}</p>
      <ul class="vy-wines">${list.map((w) => `<li><button type="button" class="vy-wine" data-drink="${esc(w.id)}">${stampOf({ ...w, type: 'wine' }, 28)}<span><strong>${esc(w.name.it)}</strong><small>${esc(regionName(w.region))} · ${esc(w.denomination)}</small></span></button></li>`).join('')}</ul>`;
    sel.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  };

  const render = () => {
    plant.innerHTML = vine(d, grape);
    svg.dataset.season = d >= dec(11, 1) || d < dec(3, 1) ? 'winter' : 'grow';
    whens.forEach((el) => (el.textContent = decLabel(d)));
    todays.forEach((el) => (el.textContent = d === nowDec ? ' · now' : ''));
    rowEls.forEach(({ li, spans }) => li.classList.toggle('is-on', spans.some(([a, b]) => d >= a && d <= b)));
    range.value = String(d);
    range.style.setProperty('--p', `${(d / (DECADES - 1)) * 100}%`);
    range.setAttribute('aria-valuetext', decLabel(d));
    cursor.style.setProperty('--xf', String((d + 0.5) / DECADES));
    renderNow();
  };

  function pickGrape(id: string, toggle = true) {
    const t = GRAPE_TIMES.find((x) => x.grape === id);
    grape = toggle && grape?.grape === id ? undefined : t;
    if (grape) d = grape.from;
    renderSel();
    render();
    if (grape) sel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  range.addEventListener('input', () => { d = +range.value; render(); });
  root.querySelectorAll<HTMLButtonElement>('.vy-step').forEach((b) => (b.onclick = () => { d = (d + +b.dataset.step! + DECADES) % DECADES; render(); }));
  root.querySelectorAll<HTMLButtonElement>('.vy-rlabel').forEach((b) => (b.onclick = () => { d = +b.dataset.start!; render(); }));
  root.querySelectorAll<HTMLButtonElement>('.vy-grow').forEach((b) => (b.onclick = () => pickGrape(b.dataset.grape!)));
  root.querySelector<HTMLButtonElement>('[data-board]')?.addEventListener('click', () => ctx.openBoard?.('cantina'));
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;
  renderSel();
  render();
  return () => {};
};
