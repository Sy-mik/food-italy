// „Seasons and sagre”: kalendarz miesięcy. Mapa z produktami w sezonie, sagrami i świętami wybranego miesiąca,
// karta pozycji (pasek 12 miesięcy, dania z bazy, źródła) i wykres całego roku. Dane: data.ts.
// Prototyp: prototypes/seasons-and-sagre.html.
import './seasons.css';
import { geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import type { MountExplainer } from '../index';
import { dishes } from '../../data';
import { KINDS, PRODUCE, SAGRE, FEASTS, type KindKey, type Produce, type Sagra, type Feast } from './data';
import { GLYPH } from './glyphs';
import { SEASON_OF } from './members';
import { isoDate, today } from './now';

type Item = { t: 'produce'; o: Produce } | { t: 'sagra'; o: Sagra } | { t: 'feast'; o: Feast };
type LayerKey = 'produce' | 'sagre' | 'feasts';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MSHORT = MONTHS.map((m) => m.slice(0, 3));
const INK = '#2a1c12';
const SAGRA_RED = '#b8321f', FEAST_RED = '#6e2a22';
const MAP_W = 520, MAP_H = 600;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const f1 = (n: number) => Math.round(n * 10) / 10;
const byDish = new Map(dishes.map((d) => [d.id, d]));
const dishName = (id: string) => { const d = byDish.get(id); return d ? d.name.en ?? d.name.it : id; };
const inMonth = (o: { months: number[] }, m: number) => o.months.includes(m);
const nextM = (m: number) => (m % 12) + 1;
const prevM = (m: number) => (m === 1 ? 12 : m - 1);
const keyOf = (it: Item) => `${it.t}:${it.o.id}`;
const layerOf = (t: Item['t']): LayerKey => (t === 'produce' ? 'produce' : t === 'sagra' ? 'sagre' : 'feasts');
const colorOf = (it: Item) => (it.t === 'produce' ? KINDS[it.o.kind].hex : it.t === 'sagra' ? SAGRA_RED : FEAST_RED);
const glyphOf = (it: Item) => GLYPH[it.t === 'produce' ? it.o.glyph : it.t === 'sagra' ? 'flag' : 'star'];
const isoToday = () => isoDate(today());

function findItem(key: string): Item | null {
  const [t, id] = key.split(':');
  if (t === 'produce') { const o = PRODUCE.find((x) => x.id === id); return o ? { t, o } : null; }
  if (t === 'sagra') { const o = SAGRE.find((x) => x.id === id); return o ? { t, o } : null; }
  if (t === 'feast') { const o = FEASTS.find((x) => x.id === id); return o ? { t, o } : null; }
  return null;
}
/** Najlepszy miesiąc, żeby pokazać pozycję: szczyt sezonu, a gdy go brak, pierwszy miesiąc. */
const bestMonth = (it: Item) => (it.t === 'produce' ? it.o.months.find((m) => it.o.peak.includes(m)) : undefined) ?? it.o.months[0];

function sagraStatus(s: Sagra) {
  const today = isoToday();
  if (!s.confirmed) return { cls: 'usual', label: 'usual timing' };
  if (s.start && s.end && s.start <= today && s.end >= today) return { cls: 'now', label: 'on now' };
  if (s.end && s.end < today) return { cls: 'ok', label: `${s.end.slice(0, 4)} confirmed · over` };
  return { cls: 'ok', label: `${(s.end ?? '').slice(0, 4)} confirmed` };
}

const LAYOUT = `
<div class="ss">
  <header class="ss-head">
    <div><p class="ss-kicker"></p><h1>What's good in Italy this month</h1>
      <p class="ss-lead">Pick a month. The map shows what is in season and where, the food festivals (sagre) that usually fall in that month, and the feast days with their own dishes. Click any pin or row for details.</p></div>
    <button type="button" class="ss-close">✕<span> Back to the map</span></button>
  </header>
  <nav class="ss-months" aria-label="Month"></nav>
  <div class="ss-main">
    <section class="ss-frame ss-board">
      <div class="ss-boardhead"><h2 class="ss-maptitle"></h2><div class="ss-layers" role="group" aria-label="Layers"></div></div>
      <svg class="ss-map" viewBox="0 0 ${MAP_W} ${MAP_H}" role="group" aria-label="Map of Italy for the selected month"></svg>
      <div class="ss-legend"></div>
    </section>
    <aside class="ss-frame ss-panel" aria-live="polite"></aside>
  </div>
  <section class="ss-frame ss-ribbon">
    <h2>The year at a glance</h2>
    <p class="ss-intro">Each bar is a typical season; a light dot marks the peak months. Click a month heading to jump there, or a row to open the product.</p>
    <div class="ss-rgrid"></div>
    <p class="ss-rnote">Seasons are typical ranges and shift with the weather and the altitude. They are not legal harvest windows.</p>
  </section>
  <p class="ss-honesty"><b>How dates are marked.</b> <span class="ss-badge ok">confirmed</span> means a published programme gave the dates, linked in the card. <span class="ss-badge usual">usual timing</span> means we only know the customary pattern. Festival dates change every year and editions get cancelled, so check the link before you travel. Produce seasons are typical ranges, not yet checked item by item against a source.</p>
  <div class="ss-tip" role="tooltip"></div>
</div>`;

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const home = ctx.dishId ? byDish.get(ctx.dishId) : undefined;
  const go = (hash: string) => { close(); location.hash = hash; };

  const todayM = today().getMonth() + 1;
  const state: { m: number; sel: Item | null; layers: Record<LayerKey, boolean> } = { m: todayM, sel: null, layers: { produce: true, sagre: true, feasts: true } };
  const homeItem = home && SEASON_OF[home.id] ? findItem(SEASON_OF[home.id]) : null;
  if (homeItem) { state.m = bestMonth(homeItem); state.sel = homeItem; }

  $<HTMLElement>('.ss-kicker').textContent = home ? `In season · ${home.name.it}` : 'Seasons and sagre';
  $<HTMLElement>('.ss-close span').textContent = home ? ' Back to the dish' : ' Back to the map';
  $<HTMLElement>('.ss-close').setAttribute('aria-label', home ? 'Back to the dish' : 'Back to the map');
  $<HTMLButtonElement>('.ss-close').onclick = close;

  let playing: number | null = null;
  const shown = new Set<string>();
  let proj: GeoProjection | null = null;

  // ---------- pasek miesięcy ----------
  const monthsEl = $<HTMLElement>('.ss-months');
  let mh = `<button type="button" class="ss-step" data-step="-1" aria-label="Previous month">‹</button>`;
  for (let m = 1; m <= 12; m++) {
    const np = PRODUCE.filter((p) => inMonth(p, m)).length, ns = SAGRE.filter((s) => inMonth(s, m)).length, nf = FEASTS.filter((f) => inMonth(f, m)).length;
    const dots = `<i style="background:${KINDS.veg.hex};opacity:${Math.min(1, 0.25 + np / 10).toFixed(2)}"></i>` + (ns ? `<i style="background:${SAGRA_RED}"></i>` : '') + (nf ? `<i style="background:${FEAST_RED}"></i>` : '');
    mh += `<button type="button" class="ss-mbtn" data-m="${m}" aria-pressed="false" aria-label="${MONTHS[m - 1]}: ${np} in season, ${ns} festivals">${m === todayM ? '<span class="ss-today">now</span>' : ''}<b>${MSHORT[m - 1]}</b><span class="ss-dots">${dots}</span></button>`;
  }
  mh += `<button type="button" class="ss-step" data-step="1" aria-label="Next month">›</button>`;
  monthsEl.innerHTML = mh;
  monthsEl.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    stopPlay();
    if (b.dataset.m) setMonth(+b.dataset.m);
    else setMonth(b.dataset.step === '1' ? nextM(state.m) : prevM(state.m));
  });

  // ---------- warstwy i legenda ----------
  const layersEl = $<HTMLElement>('.ss-layers');
  function renderLayers() {
    const L: [LayerKey, string, string, string][] = [['produce', 'In season', KINDS.veg.hex, ''], ['sagre', 'Sagre', SAGRA_RED, 'sq'], ['feasts', 'Feast days', FEAST_RED, '']];
    layersEl.innerHTML = L.map(([k, l, c, f]) => `<button type="button" class="ss-chip" data-layer="${k}" aria-pressed="${state.layers[k]}"><span class="ss-sw ${f}" style="background:${c}"></span>${l}</button>`).join('')
      + `<button type="button" class="ss-chip ss-play" aria-pressed="${playing !== null}">${playing !== null ? '■ Stop' : '▶ Play the year'}</button>`;
  }
  layersEl.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.classList.contains('ss-play')) { if (playing !== null) stopPlay(); else startPlay(); return; }
    const k = b.dataset.layer as LayerKey;
    state.layers[k] = !state.layers[k];
    if (state.sel && !state.layers[layerOf(state.sel.t)]) state.sel = null;
    shown.clear();
    renderLayers();
    render();
  });
  $<HTMLElement>('.ss-legend').innerHTML = (Object.values(KINDS)).map((k) => `<span><i style="background:${k.hex}"></i>${esc(k.label)}</span>`).join('')
    + `<span><i class="sq" style="background:${SAGRA_RED}"></i>Sagra</span><span><i style="background:${FEAST_RED}"></i>Feast day</span>`;

  // ---------- mapa ----------
  const mapSvg = $<SVGSVGElement>('.ss-map');
  let alive = true;
  fetch(`${import.meta.env.BASE_URL}data/regions.topo.json`)
    .then((r) => r.json())
    .then((topo: Topology<{ regions: GeometryCollection<{ reg_istat_code: string }> }>) => {
      if (!alive) return;
      const fc = feature(topo, topo.objects.regions) as FeatureCollection<Geometry, { reg_istat_code: string }>;
      proj = geoMercator().fitExtent([[10, 10], [MAP_W - 10, MAP_H - 10]], fc);
      const path = geoPath(proj);
      let m = `<defs><pattern id="ss-waves" width="26" height="12" patternUnits="userSpaceOnUse"><path d="M0,8 Q6.5,3 13,8 T26,8" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.1"/></pattern></defs>`;
      m += `<rect width="${MAP_W}" height="${MAP_H}" class="ss-sea"/><rect width="${MAP_W}" height="${MAP_H}" fill="url(#ss-waves)"/>`;
      m += `<g transform="translate(4,5)" class="ss-landshadow">${fc.features.map((f) => `<path d="${path(f)}"/>`).join('')}</g>`;
      m += fc.features.map((f, i) => `<path class="ss-rgn ss-land-${(i % 4) + 1}" d="${path(f)}"/>`).join('');
      const label = (txt: string, lonlat: [number, number]) => { const [x, y] = proj!(lonlat)!; return `<text class="ss-sealbl" x="${f1(x)}" y="${f1(y)}">${txt}</text>`; };
      m += label('Mare Adriatico', [15.9, 42.9]) + label('Mar Tirreno', [11.8, 40.3]);
      m += `<g class="ss-pins"></g>`;
      mapSvg.innerHTML = m;
      renderPins();
    })
    .catch((err) => { console.error(err); mapSvg.outerHTML = `<p class="ss-rnote">The map could not load.</p>`; });

  function itemsFor(m: number): Item[] {
    const out: Item[] = [];
    if (state.layers.produce) PRODUCE.filter((o) => inMonth(o, m)).forEach((o) => out.push({ t: 'produce', o }));
    if (state.layers.sagre) SAGRE.filter((o) => inMonth(o, m)).forEach((o) => out.push({ t: 'sagra', o }));
    if (state.layers.feasts) FEASTS.filter((o) => inMonth(o, m)).forEach((o) => out.push({ t: 'feast', o }));
    return out;
  }

  /** Pinezki odpychają się, żeby się nie nakładały; przesunięta pinezka ma kreskę do swojego miejsca. */
  function layout(items: Item[]) {
    const R = 9.5, MIN = 2 * R + 2;
    const P = items.map((it) => { const [x, y] = proj!(it.o.at)!; return { it, ax: x, ay: y, x, y }; });
    const groups = new Map<string, typeof P>();
    P.forEach((p) => { const k = `${Math.round(p.ax / 4)},${Math.round(p.ay / 4)}`; groups.set(k, [...(groups.get(k) ?? []), p]); });
    groups.forEach((g) => { if (g.length > 1) g.forEach((p, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / g.length; p.x += Math.cos(a) * MIN * 0.62; p.y += Math.sin(a) * MIN * 0.62; }); });
    for (let iter = 0; iter < 80; iter++) {
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < MIN) { const push = (MIN - d) / 2; dx /= d; dy /= d; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; }
      }
      P.forEach((p) => { p.x += (p.ax - p.x) * 0.04; p.y += (p.ay - p.y) * 0.04; });
    }
    return P;
  }

  function renderPins() {
    const g = mapSvg.querySelector('.ss-pins');
    if (!g || !proj) return;
    const P = layout(itemsFor(state.m));
    const selKey = state.sel ? keyOf(state.sel) : null;
    const related = new Set<string>();
    if (state.sel) {
      related.add(selKey!);
      const s = state.sel;
      if (s.t === 'produce') SAGRE.filter((x) => x.product === s.o.id).forEach((x) => related.add(`sagra:${x.id}`));
      if (s.t === 'sagra' && s.o.product) related.add(`produce:${s.o.product}`);
    }
    P.sort((a, b) => Number(keyOf(a.it) === selKey) - Number(keyOf(b.it) === selKey));
    g.innerHTML = P.map((p) => {
      const k = keyOf(p.it), c = colorOf(p.it);
      const moved = Math.hypot(p.x - p.ax, p.y - p.ay) > 3;
      const cls = ['ss-pin', shown.has(k) ? '' : 'pop', k === selKey ? 'on' : '', state.sel && !related.has(k) ? 'fade' : ''].join(' ');
      const shape = p.it.t === 'sagra'
        ? `<rect class="ss-disc" x="-9" y="-9" width="18" height="18" rx="3" fill="${c}" transform="rotate(45) scale(.9)"/>`
        : `<circle class="ss-disc" r="9.5" fill="${c}"/>`;
      return `<g class="${cls}" data-k="${k}" transform="translate(${f1(p.x)},${f1(p.y)})" tabindex="0" role="button" aria-label="${esc(p.it.o.name)}">`
        + (moved ? `<line class="ss-lead" x1="0" y1="0" x2="${f1(p.ax - p.x)}" y2="${f1(p.ay - p.y)}"/><circle cx="${f1(p.ax - p.x)}" cy="${f1(p.ay - p.y)}" r="1.6" fill="${INK}"/>` : '')
        + `<g class="ss-body"><circle cx="1.6" cy="2.2" r="9.5" fill="${INK}" opacity=".22"/>${shape}<g class="ss-glyph">${glyphOf(p.it)}</g></g></g>`;
    }).join('');
    const keys = P.map((p) => keyOf(p.it));
    setTimeout(() => keys.forEach((k) => shown.add(k)), 400);
  }

  const pinOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<SVGGElement>('.ss-pin') : null);
  mapSvg.addEventListener('click', (e) => {
    const p = pinOf(e.target);
    if (p) { const it = findItem(p.dataset.k!); if (it) select(it); }
    else if (state.sel) { state.sel = null; render(); }
  });
  mapSvg.addEventListener('keydown', (e) => {
    const p = pinOf(e.target);
    if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const it = findItem(p.dataset.k!); if (it) select(it); }
  });

  // podpowiedź po najechaniu
  const tip = $<HTMLElement>('.ss-tip');
  mapSvg.addEventListener('pointerover', (e) => {
    const p = pinOf(e.target);
    if (!p) return;
    const it = findItem(p.dataset.k!)!;
    const sub = it.t === 'produce' ? it.o.place : it.t === 'sagra' ? `${it.o.town} · ${sagraStatus(it.o).label}` : it.o.when;
    tip.innerHTML = `<b>${esc(it.o.name)}</b>${esc(sub)}`;
    tip.classList.add('on');
  });
  mapSvg.addEventListener('pointerout', (e) => { if (pinOf(e.target) && !pinOf(e.relatedTarget)) tip.classList.remove('on'); });
  mapSvg.addEventListener('pointermove', (e) => {
    if (!tip.classList.contains('on')) return;
    tip.style.left = `${Math.min(e.clientX + 14, window.innerWidth - 280)}px`;
    tip.style.top = `${e.clientY + 12}px`;
  });

  // ---------- panel ----------
  const panel = $<HTMLElement>('.ss-panel');
  const iconSvg = (it: Item) => `<svg viewBox="-11 -11 22 22" width="24" height="24" aria-hidden="true">${it.t === 'sagra'
    ? `<rect x="-9" y="-9" width="18" height="18" rx="3" fill="${colorOf(it)}" stroke="${INK}" stroke-width="1.5" transform="rotate(45) scale(.85)"/>`
    : `<circle r="9.5" fill="${colorOf(it)}" stroke="${INK}" stroke-width="1.5"/>`}${glyphOf(it)}</svg>`;

  function li(it: Item) {
    let sub = '';
    if (it.t === 'produce') sub = (it.o.peak.includes(state.m) ? '<span class="ss-badge peak">peak</span>' : '') + esc(it.o.place);
    else if (it.t === 'sagra') { const st = sagraStatus(it.o); sub = `<span class="ss-badge ${st.cls}">${st.label}</span>${esc(it.o.town)} · ${esc(it.o.confirmed ? it.o.d2026! : it.o.usual)}`; }
    else sub = esc(it.o.when);
    return `<li><button type="button" class="ss-item" data-k="${keyOf(it)}">${iconSvg(it)}<span><span class="ss-nm">${esc(it.o.name)}</span><span class="ss-sub">${sub}</span></span></button></li>`;
  }

  function monthPanel() {
    const m = state.m, items = itemsFor(m);
    const P = items.filter((i): i is Extract<Item, { t: 'produce' }> => i.t === 'produce').sort((a, b) => Number(b.o.peak.includes(m)) - Number(a.o.peak.includes(m)));
    const S = items.filter((i) => i.t === 'sagra'), F = items.filter((i) => i.t === 'feast');
    const starts = P.filter((i) => !i.o.months.includes(prevM(m))).map((i) => i.o.name);
    const ends = P.filter((i) => i.o.months.length > 1 && !i.o.months.includes(nextM(m))).map((i) => i.o.name);
    const note = (starts.length ? `New this month: ${starts.join(', ')}. ` : '') + (ends.length ? `Last chance: ${ends.join(', ')}.` : '');
    const soon = SAGRE.filter((s) => !inMonth(s, m) && [nextM(m), nextM(nextM(m))].some((x) => inMonth(s, x))).slice(0, 4);
    let h = `<p class="ss-kicker">${m === todayM ? 'This month' : 'Month'}</p><p class="ss-bigmonth">${MONTHS[m - 1]}</p>${note ? `<p class="ss-monthnote">${esc(note)}</p>` : ''}`;
    const section = (title: string, list: Item[], empty: string, extra = '') => `<h3>${title} <small>${extra || list.length}</small></h3>` + (list.length ? `<ul class="ss-list">${list.map(li).join('')}</ul>` : `<p class="ss-empty">${empty}</p>`);
    if (state.layers.produce) h += section('In season', P, 'Nothing on the list for this month yet.');
    if (state.layers.sagre) h += section('Sagre', S, 'No festivals on our list for this month yet.');
    if (state.layers.feasts) h += section('Feast days', F, 'No feast days with their own dish on our list.');
    if (state.layers.sagre && soon.length) h += section('Coming up', soon.map((o) => ({ t: 'sagra', o }) as Item), '', 'next two months');
    return h;
  }

  const yearbar = (months: number[], peak: number[] | null, color: string) =>
    `<div class="ss-yearbar" style="--c:${color}">${MSHORT.map((n, i) => `<div class="${months.includes(i + 1) ? 'in' : ''} ${peak?.includes(i + 1) ? 'peak' : ''} ${i + 1 === state.m ? 'cur' : ''}">${n[0]}</div>`).join('')}</div>`;
  const dishChips = (ids: string[]) => {
    const on = [...new Set(ids)].filter((id) => byDish.has(id));
    return on.length ? `<h3>Dishes on the map</h3><div class="ss-dishes">${on.map((id) => id === home?.id
      ? `<button type="button" data-back>${esc(dishName(id))} <small>(back)</small></button>`
      : `<button type="button" data-dish="${esc(id)}">${esc(dishName(id))}</button>`).join('')}</div>` : '';
  };
  const srcList = (urls: string[]) => `<p class="ss-src">Source${urls.length > 1 ? 's' : ''}: ${urls.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a>`).join(', ')}</p>`;
  const span = (ms: number[]) => MSHORT[ms[0] - 1] + (ms.length > 1 ? `–${MSHORT[ms[ms.length - 1] - 1]}` : '');

  function detailPanel(it: Item) {
    let h = `<button type="button" class="ss-back">← ${MONTHS[state.m - 1]}</button>`;
    if (it.t === 'produce') {
      const o = it.o;
      h += `<h2>${esc(o.name)}</h2><p class="ss-where"><i>${esc(o.it)}</i> · ${esc(o.place)}</p>`;
      h += yearbar(o.months, o.peak, KINDS[o.kind].hex) + `<p class="ss-src">Coloured: typical season. Underlined: peak.</p>`;
      h += `<p class="ss-text">${esc(o.text)}</p>` + dishChips(o.dishes);
      const fests = SAGRE.filter((s) => s.product === o.id);
      if (fests.length) h += `<h3>Festivals for it</h3><div class="ss-linked">${fests.map((s) => `<button type="button" data-go="sagra:${s.id}">${esc(s.name)} · ${span(s.months)}</button>`).join('')}</div>`;
      h += `<p class="ss-src">Typical season, not yet checked against a source.</p>`;
    } else if (it.t === 'sagra') {
      const o = it.o, st = sagraStatus(o);
      h += `<h2>${esc(o.name)}</h2><p class="ss-where"><i>${esc(o.it)}</i> · ${esc(o.town)}, ${esc(o.region)}</p><dl class="ss-facts">`;
      if (o.confirmed) {
        h += `<dt>${o.next ? 'Next edition' : `${o.end!.slice(0, 4)} edition`}</dt><dd><span class="ss-badge ${st.cls}">${st.label}</span><br>${esc(o.d2026!)}${o.edition ? ` · ${esc(o.edition)}` : ''}</dd>`;
        if (o.end! < isoToday()) h += `<dt>Next edition</dt><dd>Dates not announced yet.</dd>`;
      } else h += `<dt>Dates</dt><dd><span class="ss-badge usual">not checked</span> We have no confirmed date for this year.</dd>`;
      h += `<dt>Usual timing</dt><dd>${esc(o.usual)}</dd>`;
      if (o.skipped) h += `<dt>Watch out</dt><dd><span class="ss-badge skip">skipped</span> ${esc(o.skipped)}</dd>`;
      if (o.note) h += `<dt>Note</dt><dd>${esc(o.note)}</dd>`;
      h += `</dl>` + yearbar(o.months, null, SAGRA_RED);
      const p = o.product ? PRODUCE.find((x) => x.id === o.product) : undefined;
      if (p) h += `<h3>What it celebrates</h3><div class="ss-linked"><button type="button" data-go="produce:${p.id}">${esc(p.name)} · in season ${p.months.map((x) => MSHORT[x - 1]).join(', ')}</button></div>`;
      h += dishChips([o.dish, ...(p ? p.dishes : [])].filter((x): x is string => !!x)) + srcList(o.src);
    } else {
      const o = it.o;
      h += `<h2>${esc(o.name)}</h2><p class="ss-where">${esc(o.when)}</p><p class="ss-text">${esc(o.text)}</p>` + dishChips(o.dishes);
      h += `<p class="ss-src">The pin marks where the custom is best known; most are kept across Italy.</p>`;
    }
    return h;
  }

  function renderPanel() {
    panel.innerHTML = state.sel ? detailPanel(state.sel) : monthPanel();
    panel.scrollTop = 0;
  }
  panel.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.classList.contains('ss-back')) { state.sel = null; render(); return; }
    if (b.dataset.back !== undefined) { close(); return; }
    if (b.dataset.dish) { go(`#dish/${encodeURIComponent(b.dataset.dish)}`); return; }
    const key = b.dataset.k ?? b.dataset.go;
    const it = key ? findItem(key) : null;
    if (!it) return;
    if (!inMonth(it.o, state.m)) state.m = bestMonth(it);
    select(it, true);
  });
  const hoverPin = (e: Event, on: boolean) => {
    const b = (e.target as Element).closest<HTMLElement>('.ss-item');
    if (b) mapSvg.querySelector(`.ss-pin[data-k="${b.dataset.k}"]`)?.classList.toggle('hl', on);
  };
  panel.addEventListener('pointerover', (e) => hoverPin(e, true));
  panel.addEventListener('pointerout', (e) => hoverPin(e, false));

  // ---------- wykres roku ----------
  const rgrid = $<HTMLElement>('.ss-rgrid');
  function renderRibbon() {
    let h = `<div></div>` + MSHORT.map((n, i) => `<button type="button" class="ss-mh ${i + 1 === state.m ? 'cur' : ''}" data-m="${i + 1}">${n}</button>`).join('');
    for (const k of Object.keys(KINDS) as KindKey[]) {
      h += `<div class="ss-grp"><i style="background:${KINDS[k].hex}"></i>${esc(KINDS[k].label)}</div>`;
      for (const p of PRODUCE.filter((x) => x.kind === k)) {
        const on = state.sel?.t === 'produce' && state.sel.o.id === p.id ? ' on' : '';
        h += `<button type="button" class="ss-rn${on}" data-k="produce:${p.id}">${esc(p.name)}</button>`;
        for (let m = 1; m <= 12; m++) {
          let bar = '';
          if (p.months.includes(m)) bar = `<span class="${p.months.includes(prevM(m)) ? '' : 's'} ${p.months.includes(nextM(m)) ? '' : 'e'} ${p.peak.includes(m) ? 'pk' : ''}" style="--c:${KINDS[k].hex}"></span>`;
          h += `<div class="ss-rc ${m === state.m ? 'cur' : ''}" data-k="produce:${p.id}" data-m="${m}" aria-hidden="true">${bar}</div>`;
        }
      }
    }
    rgrid.innerHTML = h;
  }
  rgrid.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('.ss-mh, .ss-rn, .ss-rc');
    if (!el) return;
    stopPlay();
    if (el.classList.contains('ss-mh')) { setMonth(+el.dataset.m!); return; }
    const it = findItem(el.dataset.k!)!;
    const m = el.dataset.m ? +el.dataset.m : 0;
    if (m && !inMonth(it.o, m)) { setMonth(m); return; }
    state.m = m || (inMonth(it.o, state.m) ? state.m : bestMonth(it));
    select(it, true);
    if (el.classList.contains('ss-rn')) $<HTMLElement>('.ss-main').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---------- akcje ----------
  function setMonth(m: number) {
    state.m = m;
    if (state.sel && !inMonth(state.sel.o, m)) state.sel = null;
    render();
  }
  function select(it: Item, force = false) {
    state.sel = !force && state.sel && keyOf(state.sel) === keyOf(it) ? null : it;
    const layer = layerOf(it.t);
    if (state.sel && !state.layers[layer]) { state.layers[layer] = true; renderLayers(); }
    render();
    if (state.sel && window.innerWidth <= 1020) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function startPlay() { state.sel = null; playing = window.setInterval(() => setMonth(nextM(state.m)), 1500); renderLayers(); }
  function stopPlay() { if (playing === null) return; clearInterval(playing); playing = null; renderLayers(); }

  function render() {
    monthsEl.querySelectorAll<HTMLButtonElement>('.ss-mbtn').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.m! === state.m)));
    $<HTMLElement>('.ss-maptitle').textContent = `${MONTHS[state.m - 1]} in Italy`;
    renderPins();
    renderPanel();
    renderRibbon();
  }

  // strzałki zmieniają miesiąc (Escape zamyka całe objaśnienie, obsługuje to explainers/index.ts)
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as Element | null)?.closest?.('input, textarea')) return;
    if (e.key === 'ArrowRight') { stopPlay(); setMonth(nextM(state.m)); }
    else if (e.key === 'ArrowLeft') { stopPlay(); setMonth(prevM(state.m)); }
  };
  window.addEventListener('keydown', onKey);

  renderLayers();
  render();

  return () => {
    alive = false;
    if (playing !== null) clearInterval(playing);
    window.removeEventListener('keydown', onKey);
  };
};
