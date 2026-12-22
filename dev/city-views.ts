// Prototyp: cztery sposoby pokazania stolicy z działkami jedzenia, na prawdziwych danych plansz (src/explainers/capitals).
// A: mała izometria z równych kwadratowych klocków, B: róża wiatrów, C: pocztówka nad listą kart, D: kafelki na mapie regionu.
// Parametry adresu: ?city=venezia&v=a&frame=phone. Tylko `npm run dev`: strona nie wchodzi do builda.
import { geoConicConformal, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { dishes, ICONS, iconFor, catVars } from '../src/data';
import { CITIES } from '../src/explainers/capitals/cities';
import { BOARDLESS, CAPITAL_IDS, CAPITAL_NAMES, CAPITAL_OF_REGION, type CapitalId } from '../src/explainers/capitals/members';
import { PLOT_WHERE } from '../src/explainers/capitals/plot-geo';
import { createBoard, renderPlotSprites, type TagInfo } from '../src/explainers/capitals/engine';
import { shieldSvg, shieldRects } from '../src/explainers/capitals/shields';
import { REGION_CAPITALS } from '../src/region-capitals';
// tylko stolice z planszą 3×3 (Aosta, Trento, Triest i Ankona mają samą mapę z papieru)
const BOARD_IDS = CAPITAL_IDS.filter((c) => !BOARDLESS.includes(c));

type Variant = 'a' | 'b' | 'c' | 'd';
const VARIANTS: [Variant, string][] = [['a', 'A · Iso blocks'], ['b', 'B · Compass rose'], ['c', 'C · Postcard + cards'], ['d', 'D · Tiles on the map']];
const q = new URLSearchParams(location.search);
let city: CapitalId = BOARD_IDS.includes(q.get('city') as CapitalId) ? (q.get('city') as CapitalId) : 'venezia';
let variant: Variant = (['a', 'b', 'c', 'd'] as const).find((v) => v === q.get('v')) ?? 'a';
let phone = q.get('frame') === 'phone';
let selected: string | null = null;

const $ = (id: string) => document.getElementById(id)!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const short = (t: TagInfo) => t.name.split(' · ')[0];

/* ---------- dane wspólne ---------- */
interface Spot { t: TagInfo; at: [number, number] | null; km: number; deg: number }
const REGION_OF = Object.fromEntries(Object.entries(CAPITAL_OF_REGION).map(([r, c]) => [c, r])) as Record<CapitalId, string>;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const octant = (deg: number) => Math.round(deg / 45) % 8;

function spotsOf(id: CapitalId) {
  const c = REGION_CAPITALS[REGION_OF[id]].coords, where = PLOT_WHERE[id] ?? {};
  const all: Spot[] = CITIES[id].tags.filter((t) => t.chip !== false).map((t) => {
    const at = where[t.id] ?? null;
    if (!at) return { t, at, km: 0, deg: 0 };
    // przybliżenie płaskie: wystarczy na kierunek i odległość w obrębie regionu
    const dx = (at[0] - c[0]) * 111.32 * Math.cos((c[1] * Math.PI) / 180), dy = (at[1] - c[1]) * 110.57;
    return { t, at, km: Math.hypot(dx, dy), deg: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360 };
  });
  return { out: all.filter((s) => s.at), town: all.filter((s) => !s.at) };
}
const dirHtml = (s: Spot) => s.at
  ? `<svg class="arrow" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="7"/><path d="M0,-5.5 L3.2,3 L0,1.4 L-3.2,3Z" transform="rotate(${s.deg.toFixed(0)})"/></svg>${COMPASS[octant(s.deg)]} · ${Math.round(s.km)} km from ${CAPITAL_NAMES[city]}`
  : `In ${CAPITAL_NAMES[city]} itself`;
const dish = (id: string) => dishes.find((d) => d.id === id);
const dishName = (id: string) => { const d = dish(id); return d ? d.name.en ?? d.name.it : id; };
function dishChip(id: string) {
  const d = dish(id);
  if (!d) return '';
  return `<span class="dish" style="${catVars(d.category)}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(iconFor(d)) ?? ''}</svg>${esc(dishName(id))}</span>`;
}
const iconOf = (t: TagInfo) => { const d = t.dishes?.[0] && dish(t.dishes[0]); return d ? { svg: ICONS.get(iconFor(d)) ?? '', cat: d.category } : null; };

/* ---------- obrazki działek z silnika (raz na miasto) ---------- */
const spriteCache = new Map<CapitalId, Record<string, string>>();
/** obrazki bez gruntu działki (sam obiekt, np. stożek Wezuwiusza): stawiamy je na środku klocka */
const bare = new Set<string>();
function sprites(id: CapitalId) {
  if (!spriteCache.has(id)) {
    const raw = renderPlotSprites(CITIES[id]), out: Record<string, string> = {};
    for (const [k, cv] of Object.entries(raw)) {
      // miejsca w samym mieście to rozsypane kawałki, nie zwarty klocek: bez obrazka (jak w demos.ts)
      const a = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
      let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i]) n++;
      // działka za miastem (ma współrzędne) zawsze dostaje obrazek, nawet wysoka i smukła jak Wezuwiusz
      const full = n / (cv.width * cv.height) > 0.3;
      if (full) out[k] = cv.toDataURL();
      else if (PLOT_WHERE[id]?.[k]) out[k] = tight(cv, a);
      if (!full && out[k]) bare.add(out[k]);
    }
    spriteCache.set(id, out);
  }
  return spriteCache.get(id)!;
}
/** Obrazek przycięty do nieprzezroczystych pikseli (luźne obrazki mają puste pasy po bokach). */
function tight(cv: HTMLCanvasElement, a: Uint8ClampedArray) {
  let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (a[(y * cv.width + x) * 4 + 3] > 0) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(cv, -x0, -y0);
  return out.toDataURL();
}
const sizes = new Map<string, [number, number]>();
function spriteSize(src: string) {
  if (!sizes.has(src)) { const im = new Image(); im.src = src; sizes.set(src, [im.naturalWidth || 160, im.naturalHeight || 120]); }
  return sizes.get(src)!;
}

/* ---------- panel obok ---------- */
function renderInfo() {
  const info = $('info'), { out, town } = spotsOf(city);
  info.hidden = variant === 'c';
  const s = [...out, ...town].find((x) => x.t.id === selected);
  if (s) {
    const img = sprites(city)[s.t.id];
    info.innerHTML = `${img ? `<img class="thumb" src="${img}" alt="">` : ''}<h2>${esc(s.t.name)}</h2><p class="dir">${dirHtml(s)}</p>
      <p>${esc(s.t.text)}</p>${s.t.dishes?.length ? `<h3>Dishes</h3>${s.t.dishes.map(dishChip).join('')}` : ''}`;
    return;
  }
  const tagged = new Set([...out, ...town].flatMap((x) => x.t.dishes ?? []));
  const rest = CITIES[city].dishes.filter((d) => !tagged.has(d));
  info.innerHTML = `<h2>${CAPITAL_NAMES[city]}</h2><p class="cv-hint">Pick a place to see where a dish comes from.</p>
    ${[...out, ...town].filter((x) => x.t.dishes?.length).map((x) => `<div class="group"><b>${esc(short(x.t))}</b><br>${x.t.dishes!.map(dishChip).join('')}</div>`).join('')}
    ${rest.length ? `<div class="group"><b>Also from ${CAPITAL_NAMES[city]}</b><br>${rest.map(dishChip).join('')}</div>` : ''}`;
}
function pick(id: string) { selected = selected === id ? null : id; renderInfo(); markOn(); }
function markOn() { document.querySelectorAll<HTMLElement | SVGElement>('[data-id]').forEach((el) => el.classList.toggle('on', el.dataset.id === selected)); }
function wireClicks(root: Element) {
  root.querySelectorAll<HTMLElement | SVGElement>('[data-id]').forEach((el) => {
    el.addEventListener('click', () => pick(el.dataset.id!));
    el.addEventListener('keydown', (e) => { const k = (e as KeyboardEvent).key; if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(el.dataset.id!); } });
  });
}

/** Miejsca w samym mieście (bez współrzędnych): rząd przycisków pod widokiem A, B i D. */
const townRow = (town: Spot[]) => town.length
  ? `<div class="town-row"><span>In ${CAPITAL_NAMES[city]}:</span>${town.map((s) => `<button type="button" data-id="${s.t.id}">${esc(short(s.t))}</button>`).join('')}</div>` : '';

/* ---------- A: izometria z równych klocków ---------- */
// Siatka izometryczna obrócona tak, że północ jest u góry ekranu: osiem sąsiednich pól to osiem kierunków.
// Kolizja kierunków: bliższe miejsce zostaje przy mieście, dalsze idzie pole dalej w tym samym kierunku.
const OCT_CELL: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
function viewIso() {
  const { out, town } = spotsOf(city), img = sprites(city), a = 64, d = 16;
  const taken = new Map<string, Spot | 'city'>([['0,0', 'city']]);
  const place = (s: Spot) => {
    const o = octant(s.deg), tries: [number, number][] = [];
    tries.push(OCT_CELL[o], [OCT_CELL[o][0] * 2, OCT_CELL[o][1] * 2]);
    for (const k of [1, -1, 2, -2, 3, -3, 4]) tries.push(OCT_CELL[(o + k + 8) % 8]);
    for (const k of [1, -1, 2, -2, 3, -3, 4]) { const c = OCT_CELL[(o + k + 8) % 8]; tries.push([c[0] * 2, c[1] * 2]); }
    const cell = tries.find(([x, y]) => !taken.has(`${x},${y}`))!;
    taken.set(`${cell[0]},${cell[1]}`, s);
  };
  [...out].sort((p, r) => p.km - r.km).forEach(place);
  // zawsze pełna siatka 3×3 (puste pola to łąka), dalsze pola tylko gdy są zajęte
  for (const [x, y] of [[0, 0], ...OCT_CELL]) if (!taken.has(`${x},${y}`)) taken.set(`${x},${y}`, null as unknown as Spot);
  const cells = [...taken.entries()].map(([k, v]) => { const [gx, gy] = k.split(',').map(Number); return { gx, gy, v }; })
    .sort((p, r) => p.gx + p.gy - (r.gx + r.gy) || p.gx - r.gx);
  const X = (gx: number, gy: number) => (gx - gy) * a, Y = (gx: number, gy: number) => ((gx + gy) * a) / 2;
  const xs = cells.map((c) => X(c.gx, c.gy)), ys = cells.map((c) => Y(c.gx, c.gy));
  const x0 = Math.min(...xs) - a - 16, x1 = Math.max(...xs) + a + 16, y0 = Math.min(...ys) - a / 2 - 96, y1 = Math.max(...ys) + a / 2 + d + 34;
  let svg = '', labels = '';
  for (const c of cells) {
    const x = X(c.gx, c.gy), y = Y(c.gx, c.gy), s = c.v === 'city' ? null : c.v;
    const isCity = c.v === 'city', h = isCity ? d + 10 : d, yt = isCity ? y - 10 : y;
    const top = `${x},${yt - a / 2} ${x + a},${yt} ${x},${yt + a / 2} ${x - a},${yt}`;
    const [ct, cl, cr] = isCity ? ['#d9c7a3', '#a8916b', '#8c7553'] : s ? ['#a9bd72', '#7d8f4c', '#66763c'] : ['#c9cf98', '#a3a978', '#8c9163'];
    let g = `<polygon points="${x - a},${yt} ${x},${yt + a / 2} ${x},${yt + a / 2 + h} ${x - a},${yt + h}" fill="${cl}"/>`
      + `<polygon points="${x + a},${yt} ${x},${yt + a / 2} ${x},${yt + a / 2 + h} ${x + a},${yt + h}" fill="${cr}"/>`
      + `<polygon class="top" points="${top}" fill="${ct}" stroke="#2a1c12" stroke-width="1"/>`;
    if (isCity) {
      g += `<g transform="translate(${x - 15},${yt - 40}) scale(2.5)">${shieldRects(city)}</g>`;
      labels += `<text class="iso-lbl" x="${x}" y="${yt + 22}" text-anchor="middle" style="font-size:13px">${CAPITAL_NAMES[city]}</text>`;
      svg += g;
      continue;
    }
    if (!s) { svg += `<polygon points="${top}" fill="#e9e2c4" stroke="#2a1c12" stroke-opacity=".25"/>`; continue; }
    const src = img[s.t.id];
    // pola z tyłu (bliżej północy) mają podpis nad obrazkiem, żeby nie wchodził na kafel miasta
    let ly = yt + a / 2 + h + 13;
    if (src) {
      // obrazek działki ma szerokość rombu 40×40, więc wpasowujemy go w szerokość klocka
      // pełna działka ma ok. 160 px szerokości; węższy obrazek (sam stożek Wezuwiusza) stawiamy na środku klocka
      const [w, hh] = spriteSize(src), k = (2 * a * 0.86) / Math.max(w, 150), iw = w * k, ih = hh * k;
      const yb = w >= 150 && !bare.has(src) ? yt + (a / 2) * 0.86 + 6 : yt + 14;
      if (c.gx + c.gy < 0) ly = yb - ih - 18;
      g += `<image href="${src}" x="${x - iw / 2}" y="${yb - ih}" width="${iw}" height="${ih}" style="image-rendering:pixelated"/>`;
    }
    labels += `<g class="iso-tile" data-id="${s.t.id}"><text class="iso-lbl lbl" x="${x}" y="${ly}" text-anchor="middle">${esc(short(s.t))}</text>`
      + `<text class="iso-km" x="${x}" y="${ly + 12}" text-anchor="middle">${COMPASS[octant(s.deg)]} · ${Math.round(s.km)} km</text></g>`;
    svg += `<g class="iso-tile" data-id="${s.t.id}" tabindex="0" role="button" aria-label="${esc(s.t.name)}">${g}</g>`;
  }
  svg += labels;
  // strzałka północy
  svg += `<g transform="translate(${x0 + 26},${y0 + 30})"><path d="M0,-16 L7,6 L0,1 L-7,6Z" fill="#b8321f"/><text class="rose-cmp" y="20">N</text></g>`;
  return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" role="group" aria-label="${CAPITAL_NAMES[city]} and its food places">${svg}</svg>${townRow(town)}`;
}

/* ---------- B: róża wiatrów ---------- */
function viewRose() {
  const { out, town } = spotsOf(city), R = 190, r0 = 46;
  const maxKm = Math.max(50, ...out.map((s) => s.km));
  const rad = (km: number) => r0 + 18 + (R - r0 - 52) * Math.sqrt(km / maxKm);
  const pts = out.map((s) => { const a = (s.deg * Math.PI) / 180, r = rad(s.km); return { s, x: Math.sin(a) * r, y: -Math.cos(a) * r }; });
  // rozsuwanie żetonów, które na siebie nachodzą (wzdłuż okręgu, żeby nie psuć odległości)
  for (let it = 0; it < 80; it++) for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const p = pts[i], o = pts[j], dx = o.x - p.x, dy = o.y - p.y, dist = Math.hypot(dx, dy) || 1;
    if (dist < 54) { const k = (54 - dist) / 2 / dist; p.x -= dx * k; p.y -= dy * k; o.x += dx * k; o.y += dy * k; }
  }
  let svg = `<circle r="${R}" fill="#f3dfb1" stroke="#2a1c12" stroke-width="1.5"/>`;
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; svg += `<line class="rose-ray" x1="${Math.sin(a) * r0}" y1="${-Math.cos(a) * r0}" x2="${Math.sin(a) * R}" y2="${-Math.cos(a) * R}"/>`; }
  for (const km of [10, 25, 50, 100, 200]) if (km <= maxKm * 1.05) {
    svg += `<circle class="rose-ring" r="${rad(km)}"/><text class="rose-km" x="${rad(km) * 0.72 + 3}" y="${rad(km) * 0.72 - 2}">${km} km</text>`;
  }
  for (const [i, l] of ['N', 'E', 'S', 'W'].entries()) { const a = (i * Math.PI) / 2; svg += `<text class="rose-cmp" x="${Math.sin(a) * (R + 14)}" y="${-Math.cos(a) * (R + 14) + 4}">${l}</text>`; }
  svg += `<circle r="${r0}" fill="#fbf4e4" stroke="#2a1c12" stroke-width="1.5"/><g transform="translate(-12,-30) scale(2)">${shieldRects(city)}</g>`
    + `<text class="stamp-lbl" y="16" style="font-size:12px">${CAPITAL_NAMES[city]}</text>`;
  for (const p of pts) {
    const ic = iconOf(p.s.t);
    svg += `<g class="stamp" data-id="${p.s.t.id}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(p.s.t.name)}">`
      + `<circle class="disc" r="20" style="${ic ? `fill:var(--cat-${ic.cat})` : ''}"/>`
      + (ic ? `<svg x="-14" y="-14" width="28" height="28" viewBox="0 0 64 64" style="color:var(--cat-${ic.cat}-on)">${ic.svg}</svg>` : '')
      + `<text class="stamp-lbl" y="33">${esc(short(p.s.t))}</text></g>`;
  }
  return `<svg viewBox="${-R - 30} ${-R - 30} ${2 * R + 60} ${2 * R + 60}" role="group" aria-label="${CAPITAL_NAMES[city]}: food places by direction">${svg}</svg>${townRow(town)}`;
}

/* ---------- C: pocztówka nad listą kart ---------- */
function viewPostcard() {
  const { out, town } = spotsOf(city), img = sprites(city);
  const tagged = new Set([...out, ...town].flatMap((x) => x.t.dishes ?? []));
  const rest = CITIES[city].dishes.filter((d) => !tagged.has(d));
  const card = (s: Spot) => `<button type="button" class="pc-card" data-id="${s.t.id}">
      <span class="ph">${img[s.t.id] ? `<img src="${img[s.t.id]}" alt="">` : '<span class="town">⌂</span>'}</span>
      <b>${esc(short(s.t))}</b><span class="dir">${dirHtml(s)}</span>
      <span class="txt">${esc(s.t.text)}</span><span class="dishes">${(s.t.dishes ?? []).map(dishChip).join('')}</span></button>`;
  return `<div class="pc-banner"><canvas width="912" height="512"></canvas><div class="pc-name">${shieldSvg(city, 22)}<h2>${CAPITAL_NAMES[city]}</h2></div></div>
    <div class="pc-list">${[...town, ...[...out].sort((p, r) => p.km - r.km)].map(card).join('')}
    ${rest.length ? `<div class="pc-card" style="display:block"><b>Also from ${CAPITAL_NAMES[city]}</b><div class="dishes" style="margin-top:6px">${rest.map(dishChip).join('')}</div></div>` : ''}</div>`;
}
// pasek pocztówki: prawdziwa plansza zbudowana w tle, skopiowana raz i wycięta do samego miasta
let bannerJob = 0;
function paintBanner() {
  const target = document.querySelector<HTMLCanvasElement>('.pc-banner canvas');
  if (!target) return;
  const job = ++bannerJob, cv = document.createElement('canvas');
  cv.width = 912; cv.height = 512;
  const board = createBoard(cv, CITIES[city], { t: 60 });
  board.setQuiet(true);
  setTimeout(() => {
    if (job === bannerJob) {
      const [x0, y0, x1, y1] = board.bounds();
      target.width = x1 - x0; target.height = y1 - y0;
      target.getContext('2d')!.drawImage(cv, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
    }
    board.destroy();
  }, 500);
}

/* ---------- D: kafelki na mapie regionu ---------- */
let topo: Promise<Feature<Geometry, { reg_istat_code: string }>[]> | null = null;
const loadRegions = () => (topo ??= fetch('/data/regions.topo.json').then((r) => r.json())
  .then((t) => (feature(t, t.objects.regions) as unknown as FeatureCollection<Geometry, { reg_istat_code: string }>).features));
function viewMap() {
  const id = city;
  void loadRegions().then((all) => {
    const host = document.querySelector('.rm-host');
    if (!host || id !== city) return;
    const code = REGION_OF[id], reg = all.find((f) => f.properties.reg_istat_code === code)!;
    const { out, town } = spotsOf(id), img = sprites(id), cap = REGION_CAPITALS[code].coords, Wd = 520, Hd = 440, T = 50;
    const proj = geoConicConformal().parallels([38, 44]).rotate([-12.5, 0]).fitExtent([[44, 40], [Wd - 44, Hd - 56]],
      { type: 'FeatureCollection', features: [reg, ...out.map((s) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: s.at! } }))] });
    const path = geoPath(proj), [cx, cy] = proj(cap)!;
    const pts = out.map((s) => { const [x, y] = proj(s.at!)!; return { s, x, y, ox: x, oy: y }; });
    // kafelki nie mogą się nakrywać ani zasłaniać herbu: rozsuwamy je
    for (let it = 0; it < 100; it++) {
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const o = pts[j], dx = o.x - p.x, dy = o.y - p.y;
          if (Math.abs(dx) < T + 8 && Math.abs(dy) < T + 22) { const k = 0.5, ux = dx || 1, uy = dy || 1, l = Math.hypot(ux, uy); p.x -= (ux / l) * k * 4; p.y -= (uy / l) * k * 4; o.x += (ux / l) * k * 4; o.y += (uy / l) * k * 4; }
        }
        const dx = p.x - cx, dy = p.y - cy;
        if (Math.abs(dx) < T / 2 + 36 && Math.abs(dy) < T / 2 + 30) { const l = Math.hypot(dx, dy) || 1; p.x += (dx / l) * 3; p.y += (dy / l) * 3; }
      }
    }
    let svg = `<rect class="rm-sea" width="${Wd}" height="${Hd}"/>`;
    for (const f of all) if (f !== reg) svg += `<path class="rm-other" d="${path(f)}"/>`;
    svg += `<path class="rm-land" d="${path(reg)}"/>`;
    for (const p of pts) svg += `<path class="rm-line" d="M${cx},${cy}L${p.ox},${p.oy}L${p.x},${p.y}"/><circle cx="${p.ox}" cy="${p.oy}" r="2.5" fill="#b8321f"/>`;
    svg += `<g transform="translate(${cx - 15},${cy - 18}) scale(2.5)">${shieldRects(id)}</g><text class="rm-lbl" x="${cx}" y="${cy + 30}" style="font-size:13px">${CAPITAL_NAMES[id]}</text>`;
    for (const p of pts) {
      const src = img[p.s.t.id], x = p.x - T / 2, y = p.y - T / 2;
      svg += `<g class="rm-tile" data-id="${p.s.t.id}" tabindex="0" role="button" aria-label="${esc(p.s.t.name)}">`
        + `<rect class="sh" x="${x + 3}" y="${y + 3}" width="${T}" height="${T}"/><rect class="bg" x="${x}" y="${y}" width="${T}" height="${T}"/>`
        + (src ? `<image href="${src}" x="${x + 2}" y="${y + 2}" width="${T - 4}" height="${T - 4}" preserveAspectRatio="xMidYMid meet" style="image-rendering:pixelated"/>` : '')
        + `<text class="rm-lbl" x="${p.x}" y="${y + T + 13}">${esc(short(p.s.t))}</text></g>`;
    }
    host.innerHTML = `<svg viewBox="0 0 ${Wd} ${Hd}" role="group" aria-label="${CAPITAL_NAMES[id]}: food places on the map">${svg}</svg>${townRow(town)}`;
    wireClicks(host); markOn(); measure();
  });
  return `<div class="rm-host" style="min-height:300px"></div>`;
}

/* ---------- rama, przełączniki, pomiar ---------- */
function measure() {
  const v = $('view').getBoundingClientRect(), f = $('frame').getBoundingClientRect();
  const today = phone ? 'on a phone the board is 390 px wide and 219 px tall, plus legend and panel below' : 'board 912 × 512 px + legend ≈ 912 × 560 px, panel beside it';
  $('size').innerHTML = `This view: <b>${Math.round(v.width)} × ${Math.round(v.height)} px</b> (whole frame with the panel: ${Math.round(f.width)} × ${Math.round(f.height)} px). Today: ${today}.`;
}
function buttons(host: string, items: [string, string][], on: string, set: (k: string) => void) {
  $(host).innerHTML = items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === on}">${l}</button>`).join('');
  $(host).querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => { set(b.dataset.k!); render(); }));
}
function render() {
  history.replaceState(null, '', `?city=${city}&v=${variant}${phone ? '&frame=phone' : ''}`);
  buttons('cities', BOARD_IDS.map((c) => [c, CAPITAL_NAMES[c]]), city, (k) => { city = k as CapitalId; selected = null; });
  buttons('variants', VARIANTS, variant, (k) => { variant = k as Variant; });
  buttons('frames', [['desk', 'Desktop'], ['phone', 'Phone 390 px']], phone ? 'phone' : 'desk', (k) => { phone = k === 'phone'; });
  const frame = $('frame'), view = $('view');
  frame.classList.toggle('phone', phone);
  frame.classList.toggle('wide-view', variant === 'c');
  // szerokość widoku na desktopie: tyle, ile potrzebuje wariant, żeby porównanie powierzchni było uczciwe
  view.style.width = phone ? '' : variant === 'c' ? '' : variant === 'a' ? '560px' : variant === 'b' ? '480px' : '520px';
  view.innerHTML = variant === 'a' ? viewIso() : variant === 'b' ? viewRose() : variant === 'c' ? viewPostcard() : viewMap();
  if (variant === 'c') paintBanner();
  wireClicks(view); renderInfo(); markOn();
  requestAnimationFrame(measure);
}
// obrazki działek muszą mieć znane wymiary przed rysowaniem A: dekodujemy je przed pierwszym rysowaniem
async function warm(id: CapitalId) { await Promise.all(Object.values(sprites(id)).map((s) => { const im = new Image(); im.src = s; return im.decode().then(() => sizes.set(s, [im.naturalWidth, im.naturalHeight])).catch(() => undefined); })); }
await warm(city);
render();
// pozostałe miasta w tle, żeby przełączanie było natychmiastowe
for (const c of BOARD_IDS) await warm(c);
window.addEventListener('resize', measure);
