// „Taste borders”: gdzie kończy się masło, a zaczyna oliwa, gdzie je się ryż zamiast makaronu, gdzie mówi się arancina.
// Strefy przypisane per prowincja i celowo rozmyte (granice smaku to strefy przejścia, nie linie). Paski = wspólny teren,
// kreskowanie = nie wiemy. Przycisk „Show as hard lines” pokazuje, dlaczego tak nie rysujemy. Dane i tagi pewności: data.ts.
// Prototyp: prototypes/taste-borders.html.
import './borders.css';
import { geoContains, geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { MountExplainer } from '../index';
import { dishes } from '../../data';
import { LENSES, S, TAGTXT, type Lens, type Tag } from './data';
import { spriteHref, spriteImg } from './sprites';
import { BORDER_OF } from './members';

const MAP_W = 520, MAP_H = 600;
type ProvProps = { prov_acr: string; prov_name: string; reg_istat_code: string; reg_name: string };
type RegProps = { reg_istat_code: string; reg_name: string };
interface Prov { a: string; n: string; r: string; rn: string; d: string; f: Feature<Geometry, ProvProps> }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const f1 = (n: number) => Math.round(n * 10) / 10;
const tag = (t: Tag) => `<span class="tb-tag tb-${t}">${TAGTXT[t]}</span>`;
const srcLink = (k?: keyof typeof S) => (k ? ` <a href="${S[k].url}" target="_blank" rel="noopener">${esc(S[k].label)}</a>` : '');

/** Trasa „road trip”: przystanki [nazwa, długość, szerokość]. */
const STOPS: [string, number, number][] = [['Aosta', 7.32, 45.74], ['Torino', 7.69, 45.07], ['Vercelli', 8.42, 45.32], ['Milano', 9.19, 45.46], ['Pavia', 9.16, 45.19],
  ['Piacenza', 9.69, 45.05], ['Parma', 10.33, 44.8], ['Modena', 10.93, 44.65], ['Bologna', 11.34, 44.49], ['Firenze', 11.25, 43.77], ['Perugia', 12.39, 43.11], ['Roma', 12.5, 41.9],
  ['Napoli', 14.25, 40.85], ['Salerno', 14.77, 40.68], ['Cosenza', 16.25, 39.3], ['Reggio Calabria', 15.65, 38.11], ['Messina', 15.55, 38.19], ['Catania', 15.09, 37.5],
  ['Enna', 14.28, 37.57], ['Palermo', 13.36, 38.12]];

const LAYOUT = `
<div class="tb">
  <header class="tb-head">
    <div><p class="tb-kicker">Taste borders</p><h1>Where the flavour changes</h1>
      <p class="tb-lead">Italy's food changes as you travel, but it rarely changes at a line. These maps show zones that fade into each other: blurred on purpose, striped where two traditions share the ground, hatched where we don't know. Every claim is labelled by how sure we are.</p></div>
    <button type="button" class="tb-close">✕<span> Back to the map</span></button>
  </header>
  <div class="tb-tabs" role="tablist" aria-label="Question"></div>
  <div class="tb-main">
    <div class="tb-mapbox">
      <svg class="tb-map" viewBox="0 0 ${MAP_W} ${MAP_H}" role="group" aria-label="Map of Italy"></svg>
      <div class="tb-tools">
        <button type="button" class="tb-chip tb-hard" aria-pressed="false" title="Draw sharp borders to see why we don't">Show as hard lines</button>
        <button type="button" class="tb-chip tb-pinsbtn" aria-pressed="true">Evidence pins</button>
      </div>
      <div class="tb-stamp" aria-hidden="true">FALSE PRECISION<small>Real taste borders are blurry. Nobody surveyed these lines.</small></div>
    </div>
    <aside class="tb-panel">
      <h2 class="tb-ltitle"></h2>
      <p class="tb-sub"></p>
      <p class="tb-intro"></p>
      <div class="tb-legend"></div>
      <div class="tb-card" aria-live="polite"></div>
      <details class="tb-evi" open><summary>What this map stands on</summary><ul></ul></details>
      <p class="tb-key">${tag('src')} checked page, linked ${tag('gen')} widely repeated, no single source here ${tag('simp')} our generalisation ${tag('unchk')} we could not open a source</p>
    </aside>
  </div>
  <section class="tb-trip">
    <h2>Road trip: Aosta to Palermo</h2>
    <p class="tb-sub">Drag the scooter down the peninsula and watch which tradition you are in. A flash means you just crossed into a different zone, somewhere inside a blur.</p>
    <div class="tb-triprow">
      <button type="button" class="tb-play" aria-label="Play">▶</button>
      <input type="range" class="tb-slider" min="0" max="1000" value="0" aria-label="Position on the route" />
      <div class="tb-where">Aosta</div>
    </div>
    <div class="tb-readouts"></div>
    <div class="tb-log"></div>
  </section>
  <p class="tb-foot">Zones are assigned per province and then blurred, so the colour you see is never more precise than a province, and usually less. Region and province borders: ISTAT, the same shapes as the main map. Dried pasta, butter and olive oil are now sold everywhere: these maps are about traditional, home cooking.</p>
</div>`;

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element>(s: string) => root.querySelector(s) as T;
  const home = ctx.dishId ? dishes.find((d) => d.id === ctx.dishId) : undefined;
  $<HTMLElement>('.tb-close span').textContent = home ? ' Back to the dish' : ' Back to the map';
  $<HTMLElement>('.tb-close').setAttribute('aria-label', home ? 'Back to the dish' : 'Back to the map');
  $<HTMLButtonElement>('.tb-close').onclick = close;
  if (home) $<HTMLElement>('.tb-kicker').textContent = `Taste borders · ${home.name.it}`;

  const svg = $<SVGSVGElement>('.tb-map');
  let lens: Lens = LENSES.find((l) => l.id === ctx.dishId) ?? LENSES.find((l) => l.id === BORDER_OF[ctx.dishId ?? '']) ?? LENSES[0];
  let hard = false, showPins = true, focusCat: string | null = null;
  let selected: { prov?: string; pin?: number } | null = null;
  let curVB = [0, 0, MAP_W, MAP_H];
  let alive = true, raf = 0, playing = 0;

  // geodane (ładowane po otwarciu)
  let PROV: Prov[] = [];
  let REG: { code: string; d: string; f: Feature<Geometry, RegProps> }[] = [];
  let proj: ReturnType<typeof geoMercator> | null = null;
  let routeXY: [number, number][] = [];
  const provBy = new Map<string, Prov>();

  const provValue = (L: Lens, p: Prov): string | null => L.prov[p.a] ?? L.byRegion[p.r] ?? null;
  const provNote = (L: Lens, p: Prov) => L.notes[p.a] ?? L.notes[p.r] ?? null;
  const pid = (a: string, b: string) => `tb-mix-${a}-${b}`;
  const lead = (L: Lens, v: string | null) => (!v || v === '?' ? null : L.cats[v.split('+')[0]].color);
  const overlay = (v: string | null) => { if (!v) return null; if (v === '?') return 'url(#tb-unknown)'; const [a, b] = v.split('+'); return b ? `url(#${pid(a, b)})` : null; };

  // ---------- zakładki ----------
  const tabs = $<HTMLElement>('.tb-tabs');
  tabs.innerHTML = LENSES.map((L) => `<button type="button" class="tb-tab" role="tab" data-id="${L.id}"><span class="tb-sprites">${L.sprites.map((n) => spriteImg(n, 24)).join('')}</span>${esc(L.tab)}</button>`).join('');
  tabs.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('.tb-tab'); if (b) setLens(b.dataset.id!); });

  // ---------- mapa ----------
  function bboxOf(codes: string[]): number[] {
    const path = geoPath(proj!);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    REG.filter((r) => codes.includes(r.code)).forEach((r) => { const [[a, b], [c, d]] = path.bounds(r.f); x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); });
    const pad = 18; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const w = x1 - x0, h = y1 - y0, ar = MAP_W / MAP_H;
    if (w / h > ar) { const nh = w / ar; return [x0, y0 - (nh - h) / 2, w, nh]; }
    const nw = h * ar; return [x0 - (nw - w) / 2, y0, nw, h];
  }
  function animateVB(to: number[]) {
    cancelAnimationFrame(raf);
    const from = curVB.slice(), t0 = performance.now(), dur = 600;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      curVB = from.map((v, i) => v + (to[i] - v) * e);
      svg.setAttribute('viewBox', curVB.map(f1).join(' '));
      if (k < 1 && alive) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function drawMap() {
    if (!proj) return;
    const L = lens, keys = Object.keys(L.cats), z = !!L.zoom;
    let defs = `<pattern id="tb-waves" width="26" height="12" patternUnits="userSpaceOnUse"><path d="M0,8 Q6.5,3 13,8 T26,8" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.1"/></pattern>`;
    defs += `<pattern id="tb-unknown" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#efe2c6"/><rect width="1.4" height="6" fill="#76604a" fill-opacity=".45"/></pattern>`;
    keys.forEach((a) => keys.forEach((b) => { if (a !== b) defs += `<pattern id="${pid(a, b)}" width="${z ? 6 : 8}" height="${z ? 6 : 8}" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect y="${z ? 3.4 : 4.6}" width="9" height="${z ? 2.6 : 3.4}" fill="${L.cats[b].color}"/></pattern>`; }));
    defs += `<filter id="tb-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${z ? 4 : 7}"/><feComponentTransfer><feFuncA type="linear" slope="2.2"/></feComponentTransfer></filter>`;
    defs += `<filter id="tb-soft2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${z ? 1.6 : 2.4}"/></filter>`;
    defs += `<clipPath id="tb-land">${REG.map((r) => `<path d="${r.d}"/>`).join('')}</clipPath>`;
    defs += `<filter id="tb-pinshadow"><feDropShadow dx="1.2" dy="1.2" stdDeviation="0" flood-color="#2a1c12"/></filter>`;

    let s = `<defs>${defs}</defs><rect x="-300" y="-300" width="1120" height="1200" class="tb-sea"/><rect x="-300" y="-300" width="1120" height="1200" fill="url(#tb-waves)"/>`;
    s += `<g transform="translate(3,4)" class="tb-landshadow">${REG.map((r) => `<path d="${r.d}"/>`).join('')}</g>`;
    s += REG.map((r, i) => `<path d="${r.d}" class="tb-land-${(i % 4) + 1}"/>`).join('');
    s += `<g clip-path="url(#tb-land)"><g class="tb-zones" ${hard ? '' : 'filter="url(#tb-soft)"'} opacity=".88">`;
    PROV.forEach((p) => { const c = lead(L, provValue(L, p)); if (c) s += `<path d="${p.d}" fill="${c}" data-a="${p.a}" class="tb-z"/>`; });
    s += `</g><g class="tb-overlay" ${hard ? '' : 'filter="url(#tb-soft2)"'}>`;
    PROV.forEach((p) => { const o = overlay(provValue(L, p)); if (o) s += `<path d="${p.d}" fill="${o}" data-a="${p.a}" class="tb-z"/>`; });
    s += `</g></g>`;
    s += `<g class="tb-provs${hard ? ' tb-provs-hard' : ''}">${PROV.map((p) => `<path class="tb-prov${selected?.prov === p.a ? ' tb-sel' : ''}" d="${p.d}" data-a="${p.a}"><title>${esc(p.n)}</title></path>`).join('')}</g>`;
    s += `<g class="tb-rgnline">${REG.map((r) => `<path d="${r.d}"/>`).join('')}</g>`;
    s += `<polyline class="tb-route" points="${routeXY.map((p) => p.map(f1).join(',')).join(' ')}"/>`;
    if (showPins) {
      s += `<g class="tb-pins">`;
      L.pins.forEach((pin, i) => {
        const [x, y] = proj!(pin.at)!, sz = z ? 9 : 13;
        s += `<g class="tb-pin${selected?.pin === i ? ' tb-sel' : ''}" data-i="${i}" transform="translate(${f1(x)},${f1(y)})" role="button" tabindex="0" aria-label="${esc(pin.name)}"><g class="tb-pinhead" filter="url(#tb-pinshadow)">
          <circle r="${sz * 0.72}" class="tb-pinbg"/>
          <image href="${spriteHref(L.cats[pin.cat].sprite)}" x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" style="image-rendering:pixelated"/>
          <circle r="${sz * 0.22}" cx="${sz * 0.55}" cy="${-sz * 0.55}" class="tb-dot tb-${pin.tag}"/></g><title>${esc(pin.name)}</title></g>`;
      });
      s += `</g>`;
    }
    s += `<image class="tb-scoot" href="${spriteHref('vespa')}" width="${z ? 12 : 20}" height="${z ? 10.5 : 17.5}" style="image-rendering:pixelated"/>`;
    svg.innerHTML = s;
    placeScooter();
    applyFocus();
  }

  svg.addEventListener('click', (e) => {
    const t = e.target as Element;
    const pin = t.closest<SVGGElement>('.tb-pin');
    if (pin) return select({ pin: +pin.dataset.i! });
    const pv = t.closest<SVGPathElement>('.tb-prov');
    if (pv) select({ prov: pv.dataset.a! });
  });
  svg.addEventListener('keydown', (e) => {
    const pin = (e.target as Element).closest<SVGGElement>('.tb-pin');
    if (pin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select({ pin: +pin.dataset.i! }); }
  });

  function applyFocus() {
    svg.querySelectorAll<SVGPathElement>('.tb-z').forEach((el) => {
      const v = provValue(lens, provBy.get(el.dataset.a!)!) ?? '';
      el.setAttribute('opacity', !focusCat || v.split('+').includes(focusCat) ? '1' : '.12');
    });
  }

  // ---------- panel ----------
  function verdict(L: Lens, v: string | null) {
    if (!v) return `<div class="tb-verdict">Not mapped for this question</div>`;
    if (v === '?') return `<div class="tb-verdict">${spriteImg('q')} Unknown: in between</div>`;
    const parts = v.split('+');
    return `<div class="tb-verdict">${parts.map((k) => `${spriteImg(L.cats[k].sprite)} ${esc(L.cats[k].label)}`).join(' + ')}${parts.length > 1 ? ' <span class="tb-muted">(shared)</span>' : ''}</div>`;
  }
  function drawPanel() {
    const L = lens;
    $<HTMLElement>('.tb-ltitle').textContent = L.title;
    $<HTMLElement>('.tb-sub').innerHTML = `${esc(L.sub)} · overall: ${tag(L.tagline)}`;
    $<HTMLElement>('.tb-intro').textContent = L.intro;
    const c: Record<string, number> = {}; let unk = 0, mix = false;
    Object.keys(L.cats).forEach((k) => (c[k] = 0));
    PROV.forEach((p) => { const v = provValue(L, p); if (!v) return; if (v === '?') { unk++; return; } if (v.includes('+')) mix = true; v.split('+').forEach((k) => c[k]++); });
    const ks = Object.keys(L.cats);
    let h = ks.map((k) => `<button type="button" class="tb-lg${focusCat === k ? ' tb-on' : ''}" data-k="${k}" aria-pressed="${focusCat === k}"><span class="tb-sw" style="background:${L.cats[k].color}"></span>${spriteImg(L.cats[k].sprite)}<b>${esc(L.cats[k].label)}</b>${PROV.length ? `<span class="tb-n">${c[k]} province${c[k] === 1 ? '' : 's'}</span>` : ''}</button>`).join('');
    if (mix) h += `<div class="tb-lg tb-static"><span class="tb-sw" style="background:repeating-linear-gradient(-35deg, ${L.cats[ks[0]].color} 0 5px, ${L.cats[ks[1]].color} 5px 9px)"></span><span>Stripes: shared ground, both traditions</span></div>`;
    if (unk) h += `<div class="tb-lg tb-static"><span class="tb-sw tb-sw-unk"></span><span>Hatched: we don’t know (${unk} provinces)</span></div>`;
    h += `<div class="tb-lg tb-static"><span class="tb-sw tb-sw-plain"></span><span>Plain: not mapped for this question</span></div>`;
    $<HTMLElement>('.tb-legend').innerHTML = h;
    $<HTMLElement>('.tb-evi ul').innerHTML = L.evidence.map((e) => `<li><span>${tag(e.tag)}</span><span>${e.text}${srcLink(e.s)}</span></li>`).join('');
    drawCard();
  }
  $<HTMLElement>('.tb-legend').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button.tb-lg');
    if (!b) return;
    focusCat = focusCat === b.dataset.k ? null : b.dataset.k!;
    drawPanel(); applyFocus();
  });

  function drawCard() {
    const card = $<HTMLElement>('.tb-card'), L = lens;
    if (!selected) { card.innerHTML = `<h3>Tap the map</h3><p class="tb-hint">Click a province to see what we put there and why, or a pin to see the evidence behind it. Click a legend row to isolate one zone.</p>`; return; }
    if (selected.pin !== undefined) {
      const pin = L.pins[selected.pin];
      card.innerHTML = `<h3>${esc(pin.name)}</h3>${verdict(L, pin.cat)}<p>${pin.text}</p><p>${tag(pin.tag)}${srcLink(pin.s)}</p>`;
      return;
    }
    const p = provBy.get(selected.prov!)!, v = provValue(L, p), note = provNote(L, p);
    // „Source” tylko gdy prowincję wskazuje sprawdzone źródło (pinezka z tagiem src w tej prowincji, ta sama kategoria)
    const named = !!v && v !== '?' && L.pins.some((pn) => pn.tag === 'src' && v.split('+')[0] === pn.cat && geoContains(p.f, pn.at));
    const t: Tag | null = v === '?' ? 'unchk' : named && L.prov[p.a] ? 'src' : v ? 'simp' : null;
    card.innerHTML = `<h3>${esc(p.n)}</h3><p class="tb-hint">${esc(p.rn)}</p>${verdict(L, v)}${note ? `<p>${note}</p>` : ''}${t ? `<p>${tag(t)} ${t === 'src' ? 'This province is named in a checked source (see the pin).' : t === 'simp' ? 'Assigned by us at province level from the general pattern.' : 'No source for this province.'}</p>` : ''}`;
  }

  function select(s: { prov?: string; pin?: number }) {
    selected = s;
    svg.querySelectorAll<SVGPathElement>('.tb-prov').forEach((el) => el.classList.toggle('tb-sel', s.prov === el.dataset.a));
    svg.querySelectorAll<SVGGElement>('.tb-pin').forEach((el) => el.classList.toggle('tb-sel', s.pin === +el.dataset.i!));
    drawCard();
  }

  function setLens(id: string) {
    lens = LENSES.find((l) => l.id === id) ?? LENSES[0];
    selected = null; focusCat = null;
    tabs.querySelectorAll<HTMLButtonElement>('.tb-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.id === lens.id)));
    tabs.querySelector<HTMLElement>(`[data-id="${lens.id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    drawMap(); drawPanel();
    if (proj) animateVB(lens.zoom ? bboxOf(lens.zoom) : [0, 0, MAP_W, MAP_H]);
    if (!home) history.replaceState(null, '', `#explainer/borders/${lens.id}`);
  }

  const hardBtn = $<HTMLButtonElement>('.tb-hard');
  hardBtn.onclick = () => {
    hard = !hard;
    hardBtn.setAttribute('aria-pressed', String(hard));
    hardBtn.textContent = hard ? 'Back to soft edges' : 'Show as hard lines';
    $<HTMLElement>('.tb-stamp').classList.toggle('tb-on', hard);
    drawMap();
  };
  const pinsBtn = $<HTMLButtonElement>('.tb-pinsbtn');
  pinsBtn.onclick = () => { showPins = !showPins; pinsBtn.setAttribute('aria-pressed', String(showPins)); drawMap(); };

  // ---------- road trip ----------
  const slider = $<HTMLInputElement>('.tb-slider'), logEl = $<HTMLElement>('.tb-log'), ro = $<HTMLElement>('.tb-readouts');
  ro.innerHTML = LENSES.map((L) => `<div class="tb-ro" data-id="${L.id}"><div class="tb-t">${esc(L.tab)}</div><div class="tb-v">–</div></div>`).join('');
  const segLen: number[] = []; let total = 0;
  function buildRoute() {
    routeXY = STOPS.map((s) => proj!([s[1], s[2]]) as [number, number]);
    for (let i = 1; i < routeXY.length; i++) { const d = Math.hypot(routeXY[i][0] - routeXY[i - 1][0], routeXY[i][1] - routeXY[i - 1][1]); segLen.push(d); total += d; }
  }
  function routeAt(t: number) {
    let d = t * total;
    for (let i = 0; i < segLen.length; i++) {
      if (d <= segLen[i] || i === segLen.length - 1) {
        const k = Math.min(1, d / segLen[i]), a = routeXY[i], b = routeXY[i + 1];
        return { xy: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] as [number, number], dir: b[0] - a[0] };
      }
      d -= segLen[i];
    }
    return { xy: routeXY[0], dir: 1 };
  }
  const provCache = new Map<number, Prov | null>();
  function provAtStep(v: number, xy: [number, number]) {
    if (provCache.has(v)) return provCache.get(v)!;
    const ll = proj!.invert!(xy) as [number, number];
    const p = PROV.find((q) => geoContains(q.f, ll)) ?? null;
    provCache.set(v, p);
    return p;
  }
  function placeScooter() {
    if (!routeXY.length) return null;
    const r = routeAt(+slider.value / 1000), el = svg.querySelector<SVGImageElement>('.tb-scoot');
    if (el) {
      const w = +el.getAttribute('width')!, h = +el.getAttribute('height')!;
      el.setAttribute('x', String(f1(r.xy[0] - w / 2))); el.setAttribute('y', String(f1(r.xy[1] - h + 2)));
      el.setAttribute('transform', r.dir < 0 ? `scale(-1,1) translate(${f1(-2 * r.xy[0])},0)` : '');
    }
    return r;
  }
  const short = (L: Lens, v: string | null) => {
    if (!v) return '<span class="tb-muted">not mapped</span>';
    if (v === '?') return `${spriteImg('q')} unknown`;
    return v.split('+').map((k) => `${spriteImg(L.cats[k].sprite)} ${esc(L.cats[k].label.split(' (')[0])}`).join(' <span class="tb-muted">+</span> ');
  };
  let lastVals: Record<string, string> = {};
  function updateTrip(fromUser: boolean) {
    const r = placeScooter();
    if (!r) return;
    const p = provAtStep(Math.round(+slider.value), r.xy);
    $<HTMLElement>('.tb-where').textContent = p ? p.n : 'At sea';
    LENSES.forEach((L) => {
      const v = p ? provValue(L, p) : null, box = ro.querySelector<HTMLElement>(`[data-id="${L.id}"]`)!;
      box.querySelector('.tb-v')!.innerHTML = p ? short(L, v) : '<span class="tb-muted">ferry</span>';
      if (fromUser && p && v && lastVals[L.id] && lastVals[L.id] !== v) {
        box.classList.remove('tb-flash'); void box.offsetWidth; box.classList.add('tb-flash');
        const lbl = v === '?' ? 'unknown' : v.split('+').map((k) => L.cats[k].label.split(' (')[0]).join(' + ');
        logEl.insertAdjacentHTML('beforeend', `<span>${esc(p.n)}: ${esc(lbl)}</span>`);
        while (logEl.children.length > 8) logEl.removeChild(logEl.firstChild!);
      }
      if (v) lastVals[L.id] = v;
    });
  }
  slider.addEventListener('input', () => { stop(); updateTrip(true); });
  const playBtn = $<HTMLButtonElement>('.tb-play');
  function stop() { if (playing) cancelAnimationFrame(playing); playing = 0; playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Play'); }
  playBtn.onclick = () => {
    if (playing) return stop();
    if (+slider.value >= 1000) { slider.value = '0'; lastVals = {}; logEl.innerHTML = ''; }
    playBtn.textContent = '❚❚'; playBtn.setAttribute('aria-label', 'Pause');
    let last = performance.now();
    const step = (t: number) => {
      const dt = t - last; last = t;
      slider.value = String(Math.min(1000, +slider.value + dt * 0.045));
      updateTrip(true);
      if (+slider.value < 1000 && alive) playing = requestAnimationFrame(step); else stop();
    };
    playing = requestAnimationFrame(step);
  };

  // ---------- start ----------
  tabs.querySelectorAll<HTMLButtonElement>('.tb-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.id === lens.id)));
  drawPanel();
  const base = import.meta.env.BASE_URL;
  Promise.all([fetch(`${base}data/regions.topo.json`).then((r) => r.json()), fetch(`${base}data/provinces.topo.json`).then((r) => r.json())])
    .then(([rt, pt]: [Topology<{ regions: GeometryCollection<RegProps> }>, Topology<{ provinces: GeometryCollection<ProvProps> }>]) => {
      if (!alive) return;
      const rfc = feature(rt, rt.objects.regions) as FeatureCollection<Geometry, RegProps>;
      const pfc = feature(pt, pt.objects.provinces) as FeatureCollection<Geometry, ProvProps>;
      proj = geoMercator().fitExtent([[10, 10], [MAP_W - 10, MAP_H - 10]], rfc);
      const path = geoPath(proj).digits(1);
      REG = rfc.features.map((f) => ({ code: f.properties.reg_istat_code, d: path(f) ?? '', f }));
      PROV = pfc.features.map((f) => ({ a: f.properties.prov_acr, n: f.properties.prov_name, r: f.properties.reg_istat_code, rn: f.properties.reg_name.split('/')[0], d: path(f) ?? '', f }));
      PROV.forEach((p) => provBy.set(p.a, p));
      buildRoute();
      drawMap(); drawPanel();
      curVB = lens.zoom ? bboxOf(lens.zoom) : [0, 0, MAP_W, MAP_H];
      svg.setAttribute('viewBox', curVB.map(f1).join(' '));
      updateTrip(false);
    })
    .catch((err) => { console.error(err); svg.outerHTML = `<p class="tb-hint">The map could not load.</p>`; });

  $<HTMLElement>('.tb-close').focus();
  return () => { alive = false; cancelAnimationFrame(raf); stop(); };
};
