// „Aging timeline”: suwak czasu dla serów, szynki i balsamico. Rysunek, klasa wieku i profil smaku zmieniają się z wiekiem.
// Odznaki: Spec (disciplinare DOP), Official sheet (konsorcjum/region), Estimate (nasz szacunek). Dane: data.ts.
// Prototyp: prototypes/aging-timeline.html.
import './aging.css';
import type { MountExplainer } from '../index';
import { PRODUCTS, type Product, type Src, type Taste } from './data';
import { DRAW, NS, clamp, interp, pickBy, stamp } from './draw';
import { AGING_OF } from './members';

const AXES = ['sweet', 'sour', 'bitter', 'salty', 'umami', 'rich'] as const;
const LABEL: Record<(typeof AXES)[number], string> = { sweet: 'Sweet', sour: 'Sour', bitter: 'Bitter', salty: 'Salty', umami: 'Umami', rich: 'Richness' };
const SRC: Record<Src, string> = {
  spec: '<span class="ag-badge ag-spec">Spec</span>',
  cons: '<span class="ag-badge ag-cons">Official sheet</span>',
  est: '<span class="ag-badge ag-est">Estimate</span>',
};
const short = (p: Product) => p.name.replace('Aceto Balsamico Tradizionale di Modena', 'Balsamico Tradizionale');

/** Sześciokąt smaku: te same osie i proporcje co src/taste.ts. ghost = profil w minimalnym wieku. */
function hexSvg(t: Taste, ghost: Taste | null, muted: boolean) {
  const size = 300, c = size / 2, R = 92, ex = 46;
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 6; return [c + (Math.cos(a) * R * v) / 5, c + (Math.sin(a) * R * v) / 5]; };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
  const label = muted ? 'No taste profile before the minimum age' : 'Estimated taste profile: ' + AXES.map((a) => `${LABEL[a]} ${Math.round(t[a])} of 5`).join(', ');
  let s = `<svg class="ag-hex${muted ? ' ag-muted' : ''}" viewBox="${-ex} 0 ${size + 2 * ex} ${size}" role="img" aria-label="${label}">`;
  for (let k = 5; k >= 1; k--) s += `<polygon points="${poly(AXES.map(() => k))}" class="ag-grid${k === 5 ? ' ag-outer' : ''}"/>`;
  AXES.forEach((_, i) => { const [x, y] = pt(i, 5); s += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="ag-grid"/>`; });
  if (ghost) s += `<polygon class="ag-ghost" points="${poly(AXES.map((a) => Math.max(ghost[a], 0.25)))}"/>`;
  s += `<polygon class="ag-val" points="${poly(AXES.map((a) => Math.max(t[a], 0.25)))}"/>`;
  if (!muted) AXES.forEach((a, i) => { const [x, y] = pt(i, Math.max(t[a], 0.25)); s += `<circle cx="${x}" cy="${y}" r="3.5" class="ag-dot"/>`; });
  AXES.forEach((a, i) => {
    const [x, y] = pt(i, 6.2); const anchor = Math.abs(x - c) < 2 ? 'middle' : x > c ? 'start' : 'end';
    s += `<text x="${x}" y="${y + 5}" text-anchor="${anchor}">${LABEL[a]}<tspan class="ag-num"> ${muted ? '–' : Math.round(t[a])}</tspan></text>`;
  });
  return s + '</svg>';
}

function fmtAge(p: Product, m: number) {
  m = Math.round(m / p.step) * p.step;
  if (p.unit === 'yr') return m === 0 ? 'Year 0' : `${+m.toFixed(1)} ${m === 1 ? 'year' : 'years'}`;
  if (m === 0) return 'Day 0';
  if (m < 1 || (m < 4 && p.id === 'montasio')) return `${Math.round(m * 30)} days`;
  return `${+m.toFixed(1)} ${m === 1 ? 'month' : 'months'}`;
}
const classAt = (p: Product, m: number) => p.classes.find((k) => m >= k.from && (m < k.to || k.to === p.max));
const notTastedAt = (p: Product, m: number) => m < p.min && p.draw !== 'balsamic';

const LAYOUT = `
<div class="ag">
  <header class="ag-head">
    <div><p class="ag-kicker">Aging timeline</p><h1>Time in the cellar</h1>
      <p class="ag-lead">Drag the pin along the timeline to age the product. The drawing, the class name and the taste profile change with it. Green stamps are rules from the official DOP specification. Orange notes are our own estimates.</p></div>
    <button type="button" class="ag-close">✕<span> Back to the map</span></button>
  </header>
  <div class="ag-bar">
    <div class="ag-products" role="group" aria-label="Product"></div>
    <div class="ag-views" role="group" aria-label="View">
      <button type="button" class="ag-vslider" aria-pressed="true">Timeline</button>
      <button type="button" class="ag-vcompare" aria-pressed="false">Side by side</button>
    </div>
  </div>
  <div class="ag-main">
    <section class="ag-frame">
      <div class="ag-stagehead"><h2 class="ag-pname"></h2><div class="ag-where"></div></div>
      <div class="ag-single">
        <svg class="ag-art" viewBox="0 0 640 380" role="img"></svg>
        <div class="ag-timeline">
          <div class="ag-pins"></div>
          <div class="ag-track"><div class="ag-fill"></div></div>
          <div class="ag-ticks"></div>
          <input type="range" class="ag-slider" min="0" max="48" step="1" value="12" aria-label="Age" />
        </div>
        <div class="ag-playrow">
          <button type="button" class="ag-btn ag-play">▶ Age it</button>
          <span>Arrow keys move one step. Click a stamp to jump to it.</span>
        </div>
      </div>
      <div class="ag-compare"></div>
    </section>
    <aside class="ag-frame ag-card" aria-live="polite">
      <p class="ag-age"></p>
      <div class="ag-cls"></div>
      <div class="ag-sect"><h3>What it looks like ${SRC.est}</h3><p class="ag-look"></p></div>
      <div class="ag-sect"><h3>How it tastes <span class="ag-tbadge"></span></h3><div class="ag-ttext"></div><div class="ag-hexwrap"></div><div class="ag-legend"></div></div>
      <div class="ag-sect"><h3>Official steps <span class="ag-sbadge"></span></h3><ul class="ag-steps"></ul></div>
    </aside>
  </div>
  <section class="ag-frame ag-sources">
    <h2>What is checked and what is not</h2>
    <div class="ag-cols">
      <div>
        <h3>${SRC.spec} From the official specifications</h3>
        <ul>
          <li>Parmigiano Reggiano: at least 12 months; “Export” mark from 18 months, “Premium” from 24; age descriptors delicato 12–19, armonico ~20–26, aromatico ~27–34, intenso ~35–45 months. <a href="https://backend.parmigianoreggiano.com/uploads/Disciplinare_Parmigiano_Reggiano_1a92c5e19a.pdf" target="_blank" rel="noopener">Disciplinare (art. 3, 9, 15)</a></li>
          <li>Montasio: fresco ≥ 60 days, mezzano ≥ 120 days, stagionato ≥ 10 months, stravecchio ≥ 18 months; “tending to sharp” when long-aged. <a href="https://unionalimentari.com/wp-content/uploads/2024/09/Mipaaf-provv-6.9.2017-disciplinare-Montasio.pdf" target="_blank" rel="noopener">Disciplinare 2017 (art. 2, 5)</a></li>
          <li>Prosciutto di Parma: at least 14 months (raised from 12); salting 4–7 + 10–21 days; cold phase ≥ 90 days; lard seal from month 5; ducal crown brand after 14 months and an inspection. <a href="https://www.prosciuttodiparma.com/wp-content/uploads/2025/05/Disciplinare_Prosciutto_di_Parma_17_5_2025.pdf" target="_blank" rel="noopener">Disciplinare 17.5.2025 (art. 2, 5.4)</a></li>
        </ul>
      </div>
      <div>
        <h3>${SRC.cons} Consortium and regional pages</h3>
        <ul>
          <li>Pecorino Romano: ≥ 5 months for the table, ≥ 8 months for grating; taste “aromatic and lightly sharp” vs “sharp, intense”. <a href="https://www.arsial.it/wp-content/uploads/2025/06/PecorinoRomanoDOP.pdf" target="_blank" rel="noopener">ARSIAL product sheet</a> (not the legal text)</li>
          <li>Aceto Balsamico Tradizionale di Modena: Affinato ≥ 12 years, Extravecchio ≥ 25 years, the tasting notes quoted in the card, the Giugiaro bottle. <a href="https://www.balsamicotradizionale.it/en/ageing-and-use/" target="_blank" rel="noopener">Consortium: ageing and use</a>, <a href="https://www.balsamicotradizionale.it/en/the-product/" target="_blank" rel="noopener">the product</a></li>
          <li>Gold cap for Extravecchio: <a href="https://www.unioneareanord.mo.it/territori/i-prodotti-tipici-modenesi/laceto-balsamico-tradizionale-di-modena" target="_blank" rel="noopener">Unione Area Nord (municipal tourism page)</a>, one secondary source.</li>
          <li>Tyrosine crystals as a sign of aging: <a href="https://backend.parmigianoreggiano.com/uploads/Guidelines_ITA_Pd_V_2025_02a_0d135798fa.pdf" target="_blank" rel="noopener">Parmigiano Reggiano consortium guidelines</a></li>
        </ul>
      </div>
      <div>
        <h3>${SRC.est} Our own judgement, no source</h3>
        <ul>
          <li>All colours, crystal counts, crack patterns, eye sizes and the thickness of the balsamic stream in the drawings.</li>
          <li>All “What it looks like” texts and every taste value (0–5), except Parmigiano at 24 months and balsamic at 12 years, which match the dish cards.</li>
          <li>Taste texts outside quotation marks.</li>
          <li>The number and size of barrels in the balsamic battery, and the cream cap for Affinato.</li>
        </ul>
        <h3>Not checked</h3>
        <ul>
          <li>The date the 14-month Parma ham rule took effect.</li>
          <li>Parmigiano’s coloured age seals (red, silver, gold): not in the specification or guidelines we read, so left out.</li>
          <li>Culatello di Zibello: the 2025 specification change gives no clear new minimum, so it is not here yet.</li>
        </ul>
      </div>
    </div>
  </section>
</div>`;

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const fromDish = ctx.dishId ? PRODUCTS.find((p) => p.id === AGING_OF[ctx.dishId!]) : undefined;
  let P = fromDish ?? PRODUCTS[0];
  let M = P.start;
  let playing: number | null = null;
  const slider = $<HTMLInputElement>('.ag-slider');
  const ag = $<HTMLElement>('.ag');

  $<HTMLElement>('.ag-close span').textContent = fromDish ? ' Back to the dish' : ' Back to the map';
  $<HTMLElement>('.ag-close').setAttribute('aria-label', fromDish ? 'Back to the dish' : 'Back to the map');
  $<HTMLButtonElement>('.ag-close').onclick = close;

  const stop = () => {
    if (playing === null) return;
    cancelAnimationFrame(playing); playing = null;
    $<HTMLElement>('.ag-play').textContent = '▶ Age it';
  };
  const setAge = (m: number) => { M = clamp(m, 0, P.max); slider.value = String(M); update(); };

  function renderProducts() {
    const box = $<HTMLElement>('.ag-products');
    box.innerHTML = PRODUCTS.map((p) => `<button type="button" class="ag-prod" data-p="${p.id}" style="--c: var(--cat-${p.cat}, #2f7ca3)" aria-pressed="${p === P}">
      <i></i><b>${short(p)}</b><small>${p.unit === 'yr' ? `0–${p.max} yr` : `0–${p.max} mo`}</small></button>`).join('');
    box.querySelectorAll<HTMLButtonElement>('.ag-prod').forEach((b) => (b.onclick = () => {
      stop(); P = PRODUCTS.find((p) => p.id === b.dataset.p)!; M = P.start; setup();
    }));
  }

  function setup() {
    ag.style.setProperty('--ag-cat', `var(--cat-${P.cat}, #2f7ca3)`);
    renderProducts();
    $<HTMLElement>('.ag-pname').innerHTML = `${P.name}<em>${P.tag}</em>`;
    $<HTMLElement>('.ag-where').textContent = P.region;
    slider.min = '0'; slider.max = String(P.max); slider.step = String(P.step); slider.value = String(M);
    const pct = (x: number) => (x / P.max) * 100 + '%';
    const track = $<HTMLElement>('.ag-track');
    track.querySelectorAll('.ag-band').forEach((n) => n.remove());
    for (const c of P.classes) {
      const d = document.createElement('div'); d.className = 'ag-band';
      d.style.left = pct(c.from); d.style.width = pct(c.to - c.from);
      d.textContent = c.name; d.title = `${c.name}: ${c.note}`;
      track.insertBefore(d, $('.ag-fill'));
    }
    const ticks = $<HTMLElement>('.ag-ticks'); ticks.innerHTML = '';
    const major = P.unit === 'yr' ? 5 : P.max > 30 ? 6 : P.max > 16 ? 2 : 1;
    const minorStep = major / (P.max > 16 && P.unit !== 'yr' ? 2 : 1);
    for (let x = 0; x <= P.max + 1e-9; x += minorStep) {
      const s = document.createElement('span'); s.style.left = pct(x);
      const isMajor = Math.abs(x / major - Math.round(x / major)) < 1e-6;
      if (!isMajor) s.className = 'ag-minor';
      s.textContent = isMajor ? `${x}${x === P.max ? (P.unit === 'yr' ? ' yr' : ' mo') : ''}` : '';
      ticks.appendChild(s);
    }
    const pins = $<HTMLElement>('.ag-pins'); pins.innerHTML = '';
    for (const pin of P.pins) {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'ag-pin' + (pin.up ? ' ag-up' : '');
      b.style.left = pct(pin.at); b.textContent = pin.label; b.title = pin.step;
      b.onclick = () => { stop(); setAge(pin.at); };
      pins.appendChild(b);
    }
    renderCompare();
    update();
  }

  function update() {
    const v = interp(P.kf, M); v.age = M;
    const svg = $<SVGSVGElement>('.ag-art'); svg.innerHTML = '';
    DRAW[P.draw](svg, P, v);
    stamp(svg, P, M, P.draw === 'balsamic' ? 596 : P.draw === 'ham' ? 586 : 590, 46);
    svg.setAttribute('aria-label', `${P.name} at ${fmtAge(P, M)}`);
    $<HTMLElement>('.ag-fill').style.width = (M / P.max) * 100 + '%';
    root.querySelectorAll('.ag-pin').forEach((b, i) => b.classList.toggle('ag-passed', M >= P.pins[i].at));
    const sold = M >= P.min;
    $<HTMLElement>('.ag-age').innerHTML = `${fmtAge(P, M)}<small>${sold ? `Old enough to be sold as ${P.name} ${P.tag}` : P.minNote}</small>`;
    const c = classAt(P, M);
    $<HTMLElement>('.ag-cls').innerHTML = c
      ? `<strong>${c.name}</strong>${SRC[c.src]}<span>${c.note}</span>`
      : `<strong>Too young</strong><span>no class yet</span>`;
    $<HTMLElement>('.ag-look').textContent = pickBy(P.looks, M).text;
    const ts = pickBy(P.tastes, M);
    $<HTMLElement>('.ag-tbadge').innerHTML = SRC[ts.src];
    $<HTMLElement>('.ag-ttext').innerHTML = `<p>${ts.text}</p>`;
    const muted = notTastedAt(P, M);
    const showGhost = M > P.min + 0.01 && !muted;
    $<HTMLElement>('.ag-hexwrap').innerHTML = hexSvg(v.taste, showGhost ? interp(P.kf, P.min).taste : null, muted);
    $<HTMLElement>('.ag-legend').innerHTML = muted ? 'No profile before the minimum age'
      : `Profile ${SRC.est}${showGhost ? ` · <i></i>at ${fmtAge(P, P.min)}` : ''}`;
    $<HTMLElement>('.ag-sbadge').innerHTML = SRC[P.stepsSrc ?? 'spec'];
    const steps = $<HTMLElement>('.ag-steps'); steps.innerHTML = '';
    for (const pin of P.pins) {
      const li = document.createElement('li'); if (M >= pin.at) li.className = 'ag-done';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = pin.step;
      b.onclick = () => { stop(); setView('slider'); setAge(pin.at); };
      li.appendChild(b); steps.appendChild(li);
    }
  }

  function renderCompare() {
    const box = $<HTMLElement>('.ag-compare'); box.innerHTML = '';
    P.compare.forEach((m, i) => {
      const v = interp(P.kf, m); v.age = m;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ag-snap';
      const c = classAt(P, m);
      b.innerHTML = `<h4>${fmtAge(P, m)}<small>${c ? c.name : ''}</small></h4>`;
      const svg = document.createElementNS(NS, 'svg') as SVGSVGElement; svg.setAttribute('viewBox', '0 0 640 380');
      svg.setAttribute('aria-hidden', 'true');
      DRAW[P.draw](svg, P, v, { uid: 'c' + i });
      stamp(svg, P, m, 590, 46, 1.1);
      b.appendChild(svg);
      const hx = document.createElement('div'); hx.className = 'ag-snaphex';
      hx.innerHTML = hexSvg(v.taste, null, notTastedAt(P, m));
      b.appendChild(hx);
      const pp = document.createElement('p'); pp.textContent = pickBy(P.looks, m).text; b.appendChild(pp);
      b.onclick = () => { setView('slider'); setAge(m); };
      box.appendChild(b);
    });
  }

  function setView(view: 'slider' | 'compare') {
    $<HTMLElement>('.ag-vslider').setAttribute('aria-pressed', String(view === 'slider'));
    $<HTMLElement>('.ag-vcompare').setAttribute('aria-pressed', String(view === 'compare'));
    $<HTMLElement>('.ag-single').classList.toggle('ag-off', view !== 'slider');
    $<HTMLElement>('.ag-compare').classList.toggle('ag-on', view === 'compare');
  }
  $<HTMLButtonElement>('.ag-vslider').onclick = () => setView('slider');
  $<HTMLButtonElement>('.ag-vcompare').onclick = () => { stop(); setView('compare'); };
  slider.addEventListener('input', () => { stop(); M = +slider.value; update(); });

  $<HTMLButtonElement>('.ag-play').onclick = () => {
    if (playing !== null) return stop();
    if (M >= P.max) setAge(0);
    $<HTMLElement>('.ag-play').textContent = '❚❚ Pause';
    let last = performance.now();
    const dur = 9000; // cały zakres w 9 s
    const tick = (now: number) => {
      M = Math.min(P.max, M + ((now - last) / dur) * P.max); last = now;
      slider.value = String(M); update();
      if (M >= P.max) { stop(); return; }
      playing = requestAnimationFrame(tick);
    };
    playing = requestAnimationFrame(tick);
  };

  setup();
  $<HTMLElement>('.ag-close').focus();
  return () => stop();
};
