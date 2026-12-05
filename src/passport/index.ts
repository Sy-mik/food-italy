// „Food passport”: pełnoekranowy paszport z pieczątkami. Ładowany dopiero po otwarciu (przez src/explainers).
// Nie ma własnego zapisu: wszystko wynika ze znaczników „tried” / „want” z src/progress.ts.
// Strony: okładka, strona posiadacza (mapa 8-bit), odznaki, potem 20 stron regionów (wizy).
import './passport.css';
import { geoConicConformal, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { MountExplainer } from '../explainers';
import { dishes, dishesByRegion, regionsMeta, type DishEntry } from '../data';
import { regionName } from '../strings';
import { markOf, onProgressChange, toggleMark, triedAt, type Mark } from '../progress';
import { BADGES, MACRO, RANKS, canon, completeRegions, rankFor, regionCodes, stampedRegions, triedCount, triedIn, unlocked } from './rules';
import { avatar, badgeSprite, dishStamp, goldSeal, inkFor, regionStamp, stampDate, tiltFor } from './pixelart';
import { PIXEL_FONT } from '../pixel/engine';
import { TRAILS, doneTrails, trailDishes, trailDone, trailTried, type Trail } from './trails';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAB: Record<string, string> = {
  '01': 'PIE', '02': 'VdA', '03': 'LOM', '04': 'TAA', '05': 'VEN', '06': 'FVG', '07': 'LIG', '08': 'EMR', '09': 'TOS', '10': 'UMB',
  '11': 'MAR', '12': 'LAZ', '13': 'ABR', '14': 'MOL', '15': 'CAM', '16': 'PUG', '17': 'BAS', '18': 'CAL', '19': 'SIC', '20': 'SAR',
};
const MACRO_EN = { north: 'North', centre: 'Centre', south: 'South', islands: 'Islands' } as const;

type Page = { kind: 'holder' } | { kind: 'badges' } | { kind: 'trails' } | { kind: 'trail'; id: string } | { kind: 'region'; code: string };

const LAYOUT = `<div class="pp">
  <header class="pp-top">
    <div class="pp-title"><p>Flavours of Italy</p><h1>Food passport</h1></div>
    <p class="pp-hint">Try a dish to get the region's stamp. ← → turn the pages.</p>
    <button type="button" class="pp-close">← <span>Back to the map</span></button>
  </header>
  <div class="pp-stage">
    <button type="button" class="pp-nav pp-prev" aria-label="Previous page">◀</button>
    <div class="pp-wrap"><div class="pp-book">
      <div class="pp-pages"></div>
      <button type="button" class="pp-cover" aria-label="Open the passport">
        <span class="pp-cover-frame">
          <small class="pp-cover-top">Repubblica del Gusto</small>
          <canvas class="pp-emblem" width="80" height="90" aria-hidden="true"></canvas>
          <strong>Passaporto<br>del Gusto</strong>
          <span class="pp-cover-en">FOOD PASSPORT</span>
          <span class="pp-cover-open">▶ OPEN</span>
        </span>
      </button>
    </div></div>
    <button type="button" class="pp-nav pp-next" aria-label="Next page">▶</button>
  </div>
  <nav class="pp-tabs" aria-label="Passport pages"></nav>
  <div class="pp-pop" role="dialog" aria-modal="false" hidden></div>
  <p class="pp-live" aria-live="polite"></p>
</div>`;

/* ---------- mapa 8-bit na stronie posiadacza: siatka komórek, każda należy do jednego regionu ---------- */
const MW = 84, MH = 96;
type RegionFC = FeatureCollection<Polygon | MultiPolygon, { reg_istat_code: string }>;
interface Grid { cells: (string | null)[]; ready: boolean; fc?: RegionFC }
const grid: Grid = { cells: [], ready: false };
let gridPromise: Promise<void> | null = null;
function loadGrid() {
  gridPromise ??= fetch(`${import.meta.env.BASE_URL}data/regions.topo.json`).then((r) => r.json()).then((topo) => {
    const fc = feature(topo, topo.objects.regions) as unknown as RegionFC;
    grid.fc = fc;
    const proj = geoConicConformal().parallels([38, 46]).rotate([-12.5, 0]).fitExtent([[1, 1], [MW - 1, MH - 1]], fc);
    const c = document.createElement('canvas');
    c.width = MW; c.height = MH;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const path = geoPath(proj, g);
    grid.cells = new Array(MW * MH).fill(null);
    for (const f of fc.features) {
      g.clearRect(0, 0, MW, MH);
      g.beginPath(); path(f); g.fillStyle = '#000'; g.fill();
      const a = g.getImageData(0, 0, MW, MH).data;
      for (let i = 0; i < MW * MH; i++) if (a[i * 4 + 3] >= 110) grid.cells[i] = f.properties.reg_istat_code;
    }
    grid.ready = true;
  }).catch((e) => { console.error(e); });
  return gridPromise;
}

const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Rysuje mapę: region z pieczątką w kolorze swojego tuszu (gęstszy przy większym postępie), z listą „want” w kreskę. */
function drawMap(cv: HTMLCanvasElement, hover: string | null, mode: 'map' | 'emblem' = 'map') {
  if (!grid.ready) return;
  cv.width = MW; cv.height = MH;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(MW, MH);
  const done = new Map(regionCodes().map((c) => [c, triedIn(c).length / Math.max(1, canon(dishesByRegion(c)).length)]));
  const wants = new Set(dishes.filter((d) => markOf(d.id) === 'want').map((d) => d.region));
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= MW || y >= MH ? null : grid.cells[y * MW + x]);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const code = at(x, y);
    if (!code) continue;
    const edge = at(x + 1, y) !== code || at(x, y + 1) !== code || at(x - 1, y) !== code || at(x, y - 1) !== code;
    let rgb: number[];
    if (mode === 'emblem') {
      const shade = (x + y) % 2 === 0 && !edge;
      rgb = edge ? [232, 182, 74] : shade ? [201, 141, 43] : [92, 30, 34];
    } else {
      const f = done.get(code) ?? 0;
      const ink = hex(inkFor(code));
      const paper = [221, 200, 156];
      const dens = f >= 1 ? 1 : f > 0 ? 0.45 + f * 0.5 : 0;
      const on = dens > 0 && BAYER[(y % 4) * 4 + (x % 4)] / 16 < dens;
      rgb = f >= 1 ? hex('#e8b64a') : on ? ink : paper;
      if (f >= 1 && (x + y) % 3 === 0) rgb = hex('#c98d2b');
      if (!dens && wants.has(code) && (x + y) % 4 === 0) rgb = [184, 160, 120];
      if (edge) rgb = rgb.map((v) => Math.round(v * 0.72));
      if (hover === code && edge) rgb = [42, 28, 18];
      else if (hover === code) rgb = rgb.map((v) => Math.min(255, v + 18));
    }
    const k = (y * MW + x) * 4;
    img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

/* ---------- strony ---------- */
const head = (l: string, r: string) => `<div class="pp-pg-head"><span>${l}</span><span>${r}</span></div>`;

function holderHtml() {
  const n = triedCount(), total = canon().length, rank = rankFor(n);
  const next = RANKS.find((r) => r.min > n);
  const stamps = stampedRegions().length, regions = regionCodes().length;
  const badges = BADGES.filter(unlocked).length;
  const wants = canon().filter((d) => markOf(d.id) === 'want').length;
  const first = Math.min(...canon().map((d) => triedAt(d.id) ?? Infinity));
  const mrz1 = 'P<ITAFLAVOURS<OF<ITALY<<FOOD<PASSPORT<<<<<<<<<<<'.slice(0, 44);
  const mrz2 = `${String(n).padStart(3, '0')}<${String(total).padStart(3, '0')}<${String(stamps).padStart(2, '0')}<${regions}<<${String(badges).padStart(2, '0')}<${BADGES.length}<<GUSTO<<<<<<<<<<<<<<<<<<<<`.slice(0, 44);
  return `${head('Repubblica del Gusto', 'Passaporto · Passport')}
    <div class="pp-holder">
      <figure class="pp-photo" title="Your 8-bit self. The hat grows with your rank."><span data-avatar="${rank.hat}"></span></figure>
      <dl class="pp-fields">
        <dt>Holder · Titolare</dt><dd>Food traveller</dd>
        <dt>Rank · Grado</dt><dd><b>${esc(rank.it)}</b> <small>${esc(rank.en)}</small></dd>
        <dt>Issued · Rilascio</dt><dd>${Number.isFinite(first) ? esc(stampDate(first)!) : 'At your first dish'}</dd>
        <dt>Next rank</dt><dd>${next ? `${next.min - n} more ${next.min - n === 1 ? 'dish' : 'dishes'} to <b>${esc(next.it)}</b>` : 'You have tried them all'}</dd>
      </dl>
    </div>
    <ul class="pp-stats">
      <li><b>${n}</b><span>of ${total}<br>dishes tried</span></li>
      <li><b>${stamps}</b><span>of ${regions}<br>stamps</span></li>
      <li><b>${badges}</b><span>of ${BADGES.length}<br>badges</span></li>
      <li><b>${doneTrails().length}</b><span>of ${TRAILS.length}<br>trails</span></li>
      <li><b>${wants}</b><span>on your<br>list</span></li>
    </ul>
    <figure class="pp-map">
      <canvas width="${MW}" height="${MH}" role="img" aria-label="Map of the regions you have stamped. Click a region to open its page."></canvas>
      <figcaption><span class="pp-map-tip">Click a region to open its page</span>
        <span class="pp-legend"><i class="lg-none"></i>Not yet <i class="lg-some"></i>Stamped <i class="lg-full"></i>All 10</span></figcaption>
    </figure>
    <div class="pp-mrz" aria-hidden="true">${esc(mrz1)}<br>${esc(mrz2)}</div>`;
}

function badgesHtml(sel: string) {
  const b = BADGES.find((x) => x.id === sel) ?? BADGES[0];
  const p = b.progress();
  return `${head('Distinzioni', 'Badges')}
    <h2 class="pp-h2">Badges <small>${BADGES.filter(unlocked).length} of ${BADGES.length}</small></h2>
    <ul class="pp-badges">${BADGES.map((x) => {
      const q = x.progress(), on = unlocked(x);
      return `<li><button type="button" class="pp-badge${on ? ' on' : ''}" data-badge="${x.id}" aria-pressed="${x.id === b.id}" aria-label="${esc(x.en)}${on ? ', unlocked' : `, ${q.have} of ${q.need}`}">
        <span data-sprite="${x.id}"></span><b>${esc(x.it)}</b><small>${on ? 'GOT IT' : `${q.have}/${q.need}`}</small></button></li>`;
    }).join('')}</ul>
    <div class="pp-badge-detail">
      <span data-sprite="${b.id}" class="big"></span>
      <div><h3>${esc(b.it)} <small>${esc(b.en)}</small></h3><p>${esc(b.how)}</p>
        <div class="pp-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${p.need}" aria-valuenow="${p.have}">${Array.from({ length: Math.min(p.need, 20) }, (_, i) => `<i class="${i < Math.round((p.have / Math.max(1, p.need)) * Math.min(p.need, 20)) ? 'on' : ''}"></i>`).join('')}</div>
        <p class="pp-small">${unlocked(b) ? 'Unlocked.' : `${p.have} of ${p.need}`}</p></div>
    </div>`;
}

/** Miejsce na pieczątkę dania (strony regionów i szlaków). `note`: podpis, gdy danie nie ma jeszcze daty. */
function slotHtml(d: DishEntry, i: number, seed: number, focus?: string, mark: string = String(i + 1), note?: string) {
  const m = markOf(d.id);
  const date = m === 'tried' ? stampDate(triedAt(d.id)) : null;
  const sub = date ? date.slice(0, 6) : note;
  return `<li><button type="button" class="pp-slot ${m ?? 'none'}${d.id === focus ? ' focus' : ''}" data-dish="${esc(d.id)}" aria-label="${esc(d.name.it)}: ${m === 'tried' ? 'tried' : m === 'want' ? 'on your list' : 'not tried yet'}">
    <span class="pp-slot-mark" style="--tilt:${tiltFor(i * 7 + seed, 12)}deg">${m === 'want' ? '☆' : m === 'tried' ? '' : `<i>${esc(mark)}</i>`}</span>
    <span class="pp-slot-name">${esc(d.name.it)}</span>${sub ? `<span class="pp-slot-date">${esc(sub)}</span>` : ''}</button></li>`;
}

/* ---------- szlaki ---------- */
function trailsHtml() {
  return `${head('Itinerari', 'Trails')}
    <h2 class="pp-h2">Trails <small>${doneTrails().length} of ${TRAILS.length} completed</small></h2>
    <p class="pp-small pp-trails-lede">Ready-made routes to tick off. Each one is a few days of eating, town by town.</p>
    <ul class="pp-trails">${TRAILS.map((t) => {
      const all = trailDishes(t), n = trailTried(t);
      return `<li><button type="button" class="pp-trail-row${trailDone(t) ? ' done' : ''}" data-trail="${t.id}">
        <span class="pp-trail-time">${esc(t.time)}</span>
        <span class="pp-trail-name"><b>${esc(t.it)}</b><small>${esc(t.en)}</small></span>
        <span class="pp-trail-count">${trailDone(t) ? 'DONE' : `${n}/${all.length}`}</span>
        <span class="pp-pips" aria-hidden="true">${all.map((d) => `<i class="${markOf(d.id) ?? ''}"></i>`).join('')}</span>
      </button></li>`;
    }).join('')}</ul>`;
}

function trailHtml(t: Trail, focus?: string) {
  const all = trailDishes(t), n = trailTried(t);
  const k = TRAILS.indexOf(t);
  let i = 0;
  const slots = t.stops.flatMap((s, si) => s.dishes.map((id) => slotHtml(dishes.find((d) => d.id === id)!, i++, k * 13 + 5, focus, String(si + 1), s.town.toUpperCase().slice(0, 10))));
  return `${head('Itinerari · Trails', `${String(k + 1).padStart(2, '0')} / ${TRAILS.length}`)}
    <h2 class="pp-h2">${esc(t.it)} <small>${esc(t.en)} · ${esc(t.time.toLowerCase())}</small></h2>
    <div class="pp-trail-map" data-trail-map="${t.id}"><canvas width="${TW}" height="${TH}" role="img" aria-label="Route: ${esc(t.stops.map((s) => s.town).join(', '))}"></canvas>
      ${trailDone(t) ? `<span class="pp-seal pp-trail-seal" data-seal="OK" title="Trail completed"></span>` : ''}</div>
    <p class="pp-trail-stops">${t.stops.map((st, si) => `<span><b>${si + 1}</b> ${esc(st.town)}</span>`).join('<i aria-hidden="true">→</i>')}</p>
    <p class="pp-small pp-trail-blurb">${esc(t.blurb)}</p>
    <ol class="pp-dishes pp-trail-dishes">${slots.join('')}</ol>
    <div class="pp-pg-foot">
      <span class="pp-pips" aria-hidden="true">${all.map((d) => `<i class="${markOf(d.id) ?? ''}"></i>`).join('')}</span>
      <span><b>${n}</b> of ${all.length} tried${trailDone(t) ? ' · trail completed' : ''}</span>
    </div>`;
}

/* mapka trasy: wycinek Włoch wokół przystanków, w pikselach, z przerywaną linią trasy */
const TW = 118, TH = 52;
function drawTrail(cv: HTMLCanvasElement, t: Trail) {
  const fc = grid.fc;
  if (!fc) return;
  const lons = t.stops.map((s) => s.at[0]), lats = t.stops.map((s) => s.at[1]);
  let [x0, x1, y0, y1] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const padX = Math.max(0.35, (x1 - x0) * 0.25), padY = Math.max(0.2, (y1 - y0) * 0.25);
  x0 -= padX; x1 += padX; y0 -= padY; y1 += padY;
  const box = { type: 'MultiPoint' as const, coordinates: [[x0, y0], [x1, y1], [x0, y1], [x1, y0]] };
  const proj = geoConicConformal().parallels([38, 46]).rotate([-12.5, 0]).fitExtent([[4, 4], [TW - 4, TH - 4]], box);
  const off = document.createElement('canvas');
  off.width = TW; off.height = TH;
  const g = off.getContext('2d', { willReadFrequently: true })!;
  const path = geoPath(proj, g);
  const cells: (string | null)[] = new Array(TW * TH).fill(null);
  for (const f of fc.features) {
    g.clearRect(0, 0, TW, TH);
    g.beginPath(); path(f); g.fillStyle = '#000'; g.fill();
    const a = g.getImageData(0, 0, TW, TH).data;
    for (let i = 0; i < TW * TH; i++) if (a[i * 4 + 3] >= 110) cells[i] = f.properties.reg_istat_code;
  }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= TW || y >= TH ? null : cells[y * TW + x]);
  const c = cv.getContext('2d')!;
  const img = c.createImageData(TW, TH);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const code = at(x, y);
    let rgb: number[];
    if (!code) rgb = (x + y * 3) % 7 === 0 && y % 3 === 0 ? [176, 204, 200] : [205, 223, 219];
    else {
      const edge = at(x + 1, y) !== code || at(x, y + 1) !== code;
      rgb = edge ? [190, 165, 118] : (x * 3 + y * 5) % 11 === 0 ? [214, 193, 146] : [227, 208, 165];
    }
    const k = (y * TW + x) * 4;
    img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const pts = t.stops.map((s) => proj(s.at)!.map(Math.round) as [number, number]);
  // przerywana linia trasy (Bresenham), co trzeci piksel przerwy
  c.fillStyle = '#b8321f';
  let step = 0;
  for (let i = 1; i < pts.length; i++) {
    let [x, y] = pts[i - 1];
    const [xe, ye] = pts[i];
    const dx = Math.abs(xe - x), dy = -Math.abs(ye - y), sx = x < xe ? 1 : -1, sy = y < ye ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (step++ % 3 !== 2) c.fillRect(x, y, 1, 1);
      if (x === xe && y === ye) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }
  t.stops.forEach((s, i) => {
    const [x, y] = pts[i];
    const done = s.dishes.length > 0 && s.dishes.every((id) => markOf(id) === 'tried');
    c.fillStyle = '#2a1c12'; c.fillRect(x - 2, y - 2, 5, 5);
    c.fillStyle = done ? '#e8b64a' : '#fbf4e4'; c.fillRect(x - 1, y - 1, 3, 3);
  });
  // podpisy przystanków jako HTML (ostry tekst); bliskie przystanki dzielą jeden podpis
  const wrap = cv.parentElement!;
  wrap.querySelectorAll('.pp-trail-label').forEach((n) => n.remove());
  const groups: { x: number; y: number; nums: number[]; towns: string[] }[] = [];
  pts.forEach(([x, y], i) => {
    const gr = groups.find((q) => Math.hypot(q.x - x, q.y - y) < 4.5);
    if (gr) { gr.nums.push(i + 1); gr.towns.push(t.stops[i].town); } else groups.push({ x, y, nums: [i + 1], towns: [t.stops[i].town] });
  });
  for (const q of groups) {
    const el = document.createElement('span');
    el.className = 'pp-trail-label';
    el.style.left = `${((q.x + 0.5) / TW) * 100}%`;
    el.style.top = `${((q.y + 0.5) / TH) * 100}%`;
    el.classList.toggle('below', q.y < TH * 0.35);
    el.textContent = q.nums.length > 2 ? `${q.nums[0]}–${q.nums[q.nums.length - 1]}` : q.nums.join('·');
    el.title = q.towns.join(', ');
    wrap.append(el);
  }
}

function regionHtml(code: string, focus?: string) {
  const list = canon(dishesByRegion(code));
  const tried = list.filter((d) => markOf(d.id) === 'tried');
  const want = list.filter((d) => markOf(d.id) === 'want').length;
  const meta = regionsMeta.get(code);
  const idx = regionCodes().indexOf(code) + 1;
  const complete = tried.length === list.length && list.length > 0;
  const slot = (d: DishEntry, i: number) => slotHtml(d, i, Number(code), focus);
  return `${head('Visti · Visas', `${String(idx).padStart(2, '0')} / ${regionCodes().length}`)}
    <h2 class="pp-h2 pp-rname">${esc(regionName(code))} <small>${meta && meta.name.it !== regionName(code) ? `${esc(meta.name.it)} · ` : ''}${MACRO_EN[MACRO[code] ?? 'north']}</small></h2>
    <div class="pp-visa${tried.length ? ' stamped' : ''}" data-code="${code}">
      ${tried.length ? `<span class="pp-stamp" style="--tilt:${tiltFor(Number(code) * 3)}deg" data-stamp="${code}"></span>` : `<p>No stamp yet.<br><small>Try any dish below to get the ${esc(regionName(code))} stamp.</small></p>`}
      ${complete ? `<span class="pp-seal" title="All 10 dishes tried"></span>` : ''}
    </div>
    <ol class="pp-dishes">${list.map(slot).join('')}</ol>
    <div class="pp-pg-foot">
      <span class="pp-pips" aria-hidden="true">${list.map((d) => `<i class="${markOf(d.id) ?? ''}"></i>`).join('')}</span>
      <span><b>${tried.length}</b> of ${list.length} tried${want ? ` · ${want} on your list` : ''}</span>
    </div>`;
}

export const mount: MountExplainer = (root, close, ctx) => {
  root.innerHTML = LAYOUT;
  root.classList.add('pp-overlay');
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const book = $<HTMLElement>('.pp-book'), pagesEl = $<HTMLElement>('.pp-pages'), pop = $<HTMLElement>('.pp-pop');
  const fromDish = ctx.dishId ? dishes.find((d) => d.id === ctx.dishId) : undefined;
  const startRegion = fromDish?.region ?? (ctx.dishId && regionsMeta.has(ctx.dishId) ? ctx.dishId : undefined);
  $<HTMLElement>('.pp-close span').textContent = fromDish ? 'Back to the dish' : 'Back to the map';
  $<HTMLButtonElement>('.pp-close').onclick = close;

  const pages: Page[] = [{ kind: 'holder' }, { kind: 'badges' }, { kind: 'trails' }, ...TRAILS.map((t) => ({ kind: 'trail' as const, id: t.id })),
    ...regionCodes().map((code) => ({ kind: 'region' as const, code }))];
  const startTrail = ctx.dishId?.startsWith('trail-') ? ctx.dishId.slice(6) : undefined;
  let idx = startRegion ? pages.findIndex((p) => p.kind === 'region' && p.code === startRegion)
    : startTrail ? Math.max(0, pages.findIndex((p) => p.kind === 'trail' && p.id === startTrail)) : 0;
  let opened = !!startRegion || !!startTrail;
  let badgeSel = BADGES.find((b) => !unlocked(b))?.id ?? BADGES[0].id;
  let focusDish = fromDish?.id;
  let hover: string | null = null;
  /** Danie, którego pieczątka ma „uderzyć” przy najbliższym rysowaniu (po oznaczeniu w paszporcie). */
  let slam: { dish?: string; region?: string } = {};
  const spread = () => root.clientWidth >= 940;
  const visible = () => (spread() ? [idx - (idx % 2), idx - (idx % 2) + 1].filter((i) => i < pages.length) : [idx]);

  function pageHtml(p: Page) {
    if (p.kind === 'holder') return holderHtml();
    if (p.kind === 'badges') return badgesHtml(badgeSel);
    if (p.kind === 'trails') return trailsHtml();
    if (p.kind === 'trail') return trailHtml(TRAILS.find((t) => t.id === p.id)!, focusDish);
    return regionHtml(p.code, focusDish);
  }

  async function paintCanvases(el: HTMLElement) {
    el.querySelectorAll<HTMLElement>('[data-avatar]').forEach((s) => s.replaceChildren(avatar(s.dataset.avatar as never)));
    el.querySelectorAll<HTMLElement>('[data-sprite]').forEach((s) => {
      const b = BADGES.find((x) => x.id === s.dataset.sprite)!;
      s.replaceChildren(badgeSprite(b, unlocked(b)));
    });
    el.querySelectorAll<HTMLElement>('.pp-seal').forEach((s) => s.replaceChildren(goldSeal(s.dataset.seal)));
    el.querySelectorAll<HTMLElement>('[data-stamp]').forEach((s) => {
      const code = s.dataset.stamp!;
      const first = Math.min(...triedIn(code).map((d) => triedAt(d.id) ?? Infinity));
      s.replaceChildren(regionStamp(code, Number.isFinite(first) ? stampDate(first) : null));
      if (slam.region === code) s.classList.add('slam');
    });
    const map = el.querySelector<HTMLCanvasElement>('.pp-map canvas');
    if (map) { await loadGrid(); drawMap(map, hover); wireMap(map); }
    for (const tm of el.querySelectorAll<HTMLElement>('[data-trail-map]')) {
      await loadGrid();
      drawTrail(tm.querySelector('canvas')!, TRAILS.find((t) => t.id === tm.dataset.trailMap)!);
    }
    await Promise.all([...el.querySelectorAll<HTMLElement>('.pp-slot.tried')].map(async (b) => {
      const d = dishes.find((x) => x.id === b.dataset.dish)!;
      const mark = b.querySelector<HTMLElement>('.pp-slot-mark')!;
      mark.replaceChildren(await dishStamp(d));
      if (slam.dish === d.id) mark.classList.add('slam');
    }));
  }

  function wireMap(cv: HTMLCanvasElement) {
    const tip = cv.parentElement!.querySelector<HTMLElement>('.pp-map-tip')!;
    const cellAt = (e: PointerEvent | MouseEvent) => {
      const r = cv.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * MW), y = Math.floor(((e.clientY - r.top) / r.height) * MH);
      // najbliższa komórka lądu w promieniu 2 (małe regiony łatwiej trafić)
      for (let rad = 0; rad <= 2; rad++) for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        const c = grid.cells[(y + dy) * MW + (x + dx)];
        if (x + dx >= 0 && x + dx < MW && y + dy >= 0 && y + dy < MH && c) return c;
      }
      return null;
    };
    cv.onpointermove = (e) => {
      const c = cellAt(e);
      if (c === hover) return;
      hover = c;
      drawMap(cv, hover);
      cv.style.cursor = c ? 'pointer' : 'default';
      tip.textContent = c ? `${regionName(c)} · ${triedIn(c).length} of ${canon(dishesByRegion(c)).length} tried` : 'Click a region to open its page';
    };
    cv.onpointerleave = () => { hover = null; drawMap(cv, null); tip.textContent = 'Click a region to open its page'; };
    cv.onclick = (e) => { const c = cellAt(e); if (c) go(pages.findIndex((p) => p.kind === 'region' && p.code === c)); };
  }

  /** Strona ma stały rozmiar 400×560, a całość skalujemy do okna. */
  function fit() {
    const st = $<HTMLElement>('.pp-stage'), wrap = $<HTMLElement>('.pp-wrap');
    const w = spread() ? (opened ? 840 : 440) : 400, h = 560;
    // telefon: zapas na ramkę i cień okładki, żeby książeczka nie wychodziła poza ekran
    const s = Math.max(0.5, Math.min((st.clientWidth - (spread() ? 120 : 28)) / w, (st.clientHeight - 8) / h, 1.4));
    book.style.setProperty('--s', String(s));
    wrap.style.width = `${w * s}px`; wrap.style.height = `${h * s}px`;
  }

  function render(dir: 0 | 1 | -1 = 0) {
    hidePop();
    book.classList.toggle('spread', spread());
    const tabs = $<HTMLElement>('.pp-tabs');
    if (spread() && tabs.parentElement !== book) book.append(tabs);
    else if (!spread() && tabs.parentElement !== root.firstElementChild) $<HTMLElement>('.pp-stage').after(tabs);
    fit();
    book.classList.toggle('closed', !opened);
    const vis = visible();
    pagesEl.innerHTML = vis.map((i, n) => `<section class="pp-page ${vis.length === 2 ? (n ? 'right' : 'left') : 'single'}${dir && !reduceMotion() ? ` turn-${dir > 0 ? 'next' : 'prev'}` : ''}" aria-label="Page ${i + 1}">${pageHtml(pages[i])}
      <span class="pp-folio">${i + 1}</span></section>`).join('');
    void paintCanvases(pagesEl).then(() => { slam = {}; });
    wirePages();
    renderTabs();
    $<HTMLButtonElement>('.pp-prev').disabled = !opened || vis[0] === 0;
    $<HTMLButtonElement>('.pp-next').disabled = !opened || vis[vis.length - 1] >= pages.length - 1;
  }

  function renderTabs() {
    const stamped = new Set(stampedRegions()), full = new Set(completeRegions());
    const vis = new Set(visible());
    const onTrail = [...vis].some((i) => pages[i]?.kind === 'trail');
    $<HTMLElement>('.pp-tabs').innerHTML = pages.map((p, i) => {
      if (p.kind === 'trail') return ''; // szlaki mają jedną zakładkę (spis)
      const lab = p.kind === 'holder' ? 'ID' : p.kind === 'badges' ? 'BDG' : p.kind === 'trails' ? 'TRL' : TAB[p.code] ?? p.code;
      const title = p.kind === 'holder' ? 'Holder page' : p.kind === 'badges' ? 'Badges' : p.kind === 'trails' ? 'Trails' : regionName(p.code);
      const st = p.kind === 'region' ? (full.has(p.code) ? ' full' : stamped.has(p.code) ? ' stamped' : '') : p.kind === 'trails' && doneTrails().length ? ' full' : '';
      const cur = opened && (vis.has(i) || (p.kind === 'trails' && onTrail));
      return `<button type="button" class="pp-tab${st}" data-page="${i}" title="${esc(title)}" aria-label="${esc(title)}" ${cur ? 'aria-current="page"' : ''}
        ${p.kind === 'region' ? `style="--ink:${inkFor(p.code)}"` : ''}>${esc(lab)}</button>`;
    }).join('');
    $<HTMLElement>('.pp-tabs').querySelectorAll<HTMLButtonElement>('[data-page]').forEach((b) => (b.onclick = () => go(Number(b.dataset.page))));
    if (!spread()) $<HTMLElement>('.pp-tabs').querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function wirePages() {
    pagesEl.querySelectorAll<HTMLButtonElement>('[data-badge]').forEach((b) => (b.onclick = () => { badgeSel = b.dataset.badge!; render(); }));
    pagesEl.querySelectorAll<HTMLButtonElement>('.pp-slot').forEach((b) => (b.onclick = () => showPop(b)));
    pagesEl.querySelectorAll<HTMLButtonElement>('[data-trail]').forEach((b) => (b.onclick = () => go(pages.findIndex((p) => p.kind === 'trail' && p.id === b.dataset.trail))));
  }

  function go(i: number) {
    if (i < 0 || i >= pages.length) return;
    if (!opened) { openCover(i); return; }
    const before = visible()[0];
    idx = i;
    focusDish = undefined;
    const after = visible()[0];
    if (after !== before) render(after > before ? 1 : -1);
    else renderTabs();
  }
  const step = (d: 1 | -1) => go(spread() ? visible()[0] + d * 2 : idx + d);

  function openCover(i = idx) {
    idx = i;
    opened = true;
    if (reduceMotion()) { render(); return; }
    render();
    book.classList.add('opening');
    setTimeout(() => book.classList.remove('opening'), 1000);
  }

  /* ---------- okienko dania: oznaczanie wprost z paszportu ---------- */
  let popFor: HTMLElement | null = null;
  function hidePop() { pop.hidden = true; popFor = null; }
  function showPop(btn: HTMLElement) {
    const d = dishes.find((x) => x.id === btn.dataset.dish)!;
    if (popFor === btn && !pop.hidden) { hidePop(); return; }
    popFor = btn;
    const m = markOf(d.id);
    pop.innerHTML = `<p class="pp-pop-region">${esc(regionName(d.region))}</p><h3>${esc(d.name.it)}</h3>${d.name.en ? `<p class="pp-pop-en">${esc(d.name.en)}</p>` : ''}
      <div class="pp-pop-btns">
        <button type="button" data-mark="tried" aria-pressed="${m === 'tried'}">${m === 'tried' ? '✓ Tried' : '✓ Stamp it: I tried it'}</button>
        <button type="button" data-mark="want" aria-pressed="${m === 'want'}">☆ ${m === 'want' ? 'On your list' : 'Want to try'}</button>
      </div>
      <a class="pp-pop-card" href="#dish/${encodeURIComponent(d.id)}">Open the dish card →</a>`;
    pop.hidden = false;
    const r = btn.getBoundingClientRect(), rr = root.getBoundingClientRect();
    const w = Math.min(260, rr.width - 24);
    pop.style.width = `${w}px`;
    pop.style.left = `${Math.max(12, Math.min(rr.width - w - 12, r.left - rr.left + r.width / 2 - w / 2))}px`;
    const below = r.bottom - rr.top + 8, ph = pop.offsetHeight;
    pop.style.top = `${below + ph > rr.height - 8 ? r.top - rr.top - ph - 8 : below}px`;
    pop.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) => (b.onclick = () => {
      const mark = b.dataset.mark as Mark;
      const wasStamped = triedIn(d.region).length > 0;
      const willTry = mark === 'tried' && markOf(d.id) !== 'tried';
      if (willTry) slam = { dish: d.id, region: wasStamped ? undefined : d.region };
      focusDish = d.id;
      toggleMark(d.id, mark); // przerysowanie przez onProgressChange
      announce(willTry ? `${d.name.it} stamped${wasStamped ? '' : `. New stamp: ${regionName(d.region)}`}.` : 'Updated.');
      const again = pagesEl.querySelector<HTMLElement>(`.pp-slot[data-dish="${CSS.escape(d.id)}"]`);
      again?.focus();
    }));
    pop.querySelector<HTMLAnchorElement>('.pp-pop-card')!.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      close();
      location.hash = `#dish/${encodeURIComponent(d.id)}`;
    };
    pop.querySelector<HTMLButtonElement>('[data-mark]')!.focus();
  }
  const announce = (t: string) => { $<HTMLElement>('.pp-live').textContent = t; };

  /* ---------- zdarzenia ---------- */
  $<HTMLButtonElement>('.pp-prev').onclick = () => step(-1);
  $<HTMLButtonElement>('.pp-next').onclick = () => step(1);
  $<HTMLButtonElement>('.pp-cover').onclick = () => openCover(0);
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as Element)?.closest?.('input, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); if (!opened) openCover(0); else step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };
  root.addEventListener('keydown', onKey);
  const onDocClick = (e: MouseEvent) => { if (!(e.target as Node).isConnected) return; if (!pop.hidden && !pop.contains(e.target as Node) && !(e.target as Element).closest('.pp-slot')) hidePop(); };
  root.addEventListener('click', onDocClick);
  // przesunięcie palcem przewraca strony
  let sx = 0, sy = 0;
  book.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  book.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (opened && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });

  const off = onProgressChange(() => {
    const keep = popFor?.dataset.dish;
    render();
    if (keep) { const b = pagesEl.querySelector<HTMLElement>(`.pp-slot[data-dish="${CSS.escape(keep)}"]`); if (b) showPop(b); }
  });
  let lastSpread = spread();
  const ro = new ResizeObserver(() => { if (spread() !== lastSpread) { lastSpread = spread(); render(); } else fit(); });
  ro.observe(root);

  // okładka: złote godło z tej samej mapy 8-bit
  const emblem = $<HTMLCanvasElement>('.pp-emblem');
  void loadGrid().then(() => drawMap(emblem, null, 'emblem'));
  void document.fonts?.load(PIXEL_FONT).catch(() => undefined).then(() => render());
  render();
  (opened ? $<HTMLButtonElement>('.pp-close') : $<HTMLButtonElement>('.pp-cover')).focus();

  return () => { off(); ro.disconnect(); root.removeEventListener('keydown', onKey); root.removeEventListener('click', onDocClick); };
};

