// Spód z papieru całych Włoch (B-203, krok 1 z 3 podziału B-201): wybrzeże i arkusze wysokości w skali kraju, w długości
// i szerokości geograficznej (projekcję robi mapa kraju). Ta sama metoda co regiony (build.mjs): kafle Tilezen terrarium
// (zoom 7), rozmycie siatki, d3-contour; wybrzeże z granic ISTAT (wszystkie regiony, z Sycylią i Sardynią) minus jeziora
// Natural Earth, arkusze tylko nad lądem Włoch. Bez lagun i tafli (w skali kraju za drobne).
//
// Źródła: kafle wysokości Tilezen Terrain Tiles (terrarium, zoom 7; atrybucja według warunków Tilezen/Mapzen dla danych
// wysokości), granice ISTAT (openpolis/geojson-italy, CC-BY, .geo-cache/limits_IT_regions.geojson), jeziora Natural Earth
// 10m (domena publiczna, .geo-cache/ne_10m_lakes*.geojson).
//
// Użycie: node scripts/flat-map/country.mjs   (kafle i granice z .geo-cache/; brakujące kafle pobiera z S3 elevation-tiles-prod)
// Z argumentem `abroad`: sam ląd sąsiednich państw (Francja z Korsyką, Szwajcaria, Austria, Słowenia, Bałkany, Tunezja, San Marino)
// z tych samych kafli, jako jedna warstwa pod regionami → src/map/data/abroad.json (lista wielokątów w tym samym zapisie).
// Wynik: src/map/data/country-relief.json: { coast, bands: { <próg m>: ... }, peaks }, każda warstwa to lista wielokątów, wielokąt to
// lista pierścieni, pierścień to [x0, y0, dx1, dy1, …] w setnych stopnia (x: długość, y: szerokość), dalsze punkty jako różnice.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { contours } from 'd3-contour';
import { png } from './png.mjs';

const ROOT = new URL('../../', import.meta.url).pathname, CACHE = `${ROOT}.geo-cache`;
const ABROAD = process.argv[2] === 'abroad';
const Z = 7, STEP = 0.01, BANDS = [150, 400, 800, 1300, 2000], TOL = ABROAD ? 3 : 1.4 /* setnych stopnia */, BLUR = 2;
const [LON0, LON1, LAT0, LAT1] = ABROAD ? [2.85, 22.5, 34.4, 48.9] : [6.5, 18.7, 35.4, 47.2];
const W = Math.round((LON1 - LON0) / STEP), H = Math.round((LAT1 - LAT0) / STEP);

/* ---------- kafle ---------- */
const mx = (lon) => ((lon + 180) / 360) * 2 ** Z, my = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** Z;
const tiles = new Map();
for (let ty = Math.floor(my(LAT1)); ty <= Math.floor(my(LAT0)); ty++) for (let tx = Math.floor(mx(LON0)); tx <= Math.floor(mx(LON1)); tx++) {
  const f = `${CACHE}/terrarium-${Z}-${tx}-${ty}.png`;
  if (ABROAD && !existsSync(f)) continue; // obrzeże poza kadrem fokusu regionu
  if (!existsSync(f)) {
    const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`);
    if (!res.ok) throw new Error(`DEM: HTTP ${res.status} ${Z}/${tx}/${ty}`);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(f, Buffer.from(await res.arrayBuffer()));
  }
  tiles.set(`${tx}/${ty}`, png(readFileSync(f)));
}
const px = (gx, gy) => { const t = tiles.get(`${Math.floor(gx / 256)}/${Math.floor(gy / 256)}`); return t ? t[(gy & 255) * 256 + (gx & 255)] : -100; };
const ele = (lat, lon) => {
  const fx = mx(lon) * 256 - 0.5, fy = my(lat) * 256 - 0.5, x = Math.floor(fx), y = Math.floor(fy), a = fx - x, b = fy - y;
  return px(x, y) * (1 - a) * (1 - b) + px(x + 1, y) * a * (1 - b) + px(x, y + 1) * (1 - a) * b + px(x + 1, y + 1) * a * b;
};

/* ---------- maska lądu: ISTAT minus jeziora ---------- */
// siatka: kolumna i ↔ długość LON0 + (i + 0,5)·STEP, wiersz j ↔ szerokość LAT1 − (j + 0,5)·STEP (północ u góry)
const polysOf = (g) => (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]);
function raster(polys) {
  const m = new Uint8Array(W * H);
  for (const rings of polys) {
    const rows = new Map();
    for (const r of rings) for (let k = 0, n = r.length; k < n; k++) {
      const [ax, ay] = r[k], [bx, by] = r[(k + 1) % n];
      if (ay === by) continue;
      const fa = (LAT1 - ay) / STEP - 0.5, fb = (LAT1 - by) / STEP - 0.5;
      const j0 = Math.max(0, Math.ceil(Math.min(fa, fb))), j1 = Math.min(H - 1, Math.ceil(Math.max(fa, fb)) - 1);
      for (let j = j0; j <= j1; j++) { const t = (j - fa) / (fb - fa); let a = rows.get(j); if (!a) rows.set(j, (a = [])); a.push((ax + t * (bx - ax) - LON0) / STEP - 0.5); }
    }
    for (const [j, xs] of rows) {
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(xs[k])); i <= Math.min(W - 1, Math.floor(xs[k + 1])); i++) m[j * W + i] = 1;
    }
  }
  return m;
}
const GJ = JSON.parse(readFileSync(`${CACHE}/limits_IT_regions.geojson`, 'utf8'));
const land = raster(GJ.features.flatMap((f) => polysOf(f.geometry)));
const inBox = (r) => r.some(([x, y]) => x > LON0 && x < LON1 && y > LAT0 && y < LAT1);
const lakes = [];
for (const f of ['ne_10m_lakes_europe', 'ne_10m_lakes']) {
  const fp = `${CACHE}/${f}.geojson`;
  if (existsSync(fp)) for (const ft of JSON.parse(readFileSync(fp, 'utf8')).features) lakes.push(...polysOf(ft.geometry).filter((p) => inBox(p[0])));
}
const lake = raster(lakes);
for (let s = 0; s < W * H; s++) if (lake[s]) land[s] = 0;

/* ---------- arkusze wysokości ---------- */
const grid = new Float64Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) grid[j * W + i] = land[j * W + i] ? Math.max(ele(LAT1 - (j + 0.5) * STEP, LON0 + (i + 0.5) * STEP), 1) : -100;
function blur(src, r) {
  const a = new Float64Array(W * H), b = new Float64Array(W * H), n = 2 * r + 1;
  for (let j = 0; j < H; j++) { let s = 0; for (let i = -r; i <= r; i++) s += src[j * W + Math.min(W - 1, Math.max(0, i))];
    for (let i = 0; i < W; i++) { a[j * W + i] = s / n; s += src[j * W + Math.min(W - 1, i + r + 1)] - src[j * W + Math.max(0, i - r)]; } }
  for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j <= r; j++) s += a[Math.min(H - 1, Math.max(0, j)) * W + i];
    for (let j = 0; j < H; j++) { b[j * W + i] = s / n; s += a[Math.min(H - 1, j + r + 1) * W + i] - a[Math.max(0, j - r) * W + i]; } }
  return b;
}
// rozmycie liczone na wysokościach lądu (morze jako 0, żeby nie zaniżać brzegu), potem morze znów wycina arkusze
const flatSea = grid.map((v) => Math.max(v, 0));
const smooth = blur(blur(flatSea, BLUR), BLUR);
for (let s = 0; s < W * H; s++) if (!land[s]) smooth[s] = -100;

/* ---------- kontury → ścieżki ---------- */
const ringArea = (r) => { let a = 0; for (let k = 0, m = r.length - 1; k < r.length; m = k++) a += (r[m][0] + r[k][0]) * (r[m][1] - r[k][1]); return a / 2; };
const chaikin = (r) => { const o = []; for (let k = 0; k < r.length - 1; k++) { const [a, b] = [r[k], r[k + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(o[0]); return o; };
const simplify = (r, tol) => { const o = [r[0]]; for (let k = 1; k < r.length - 1; k++) { const p = o[o.length - 1]; if (Math.hypot(r[k][0] - p[0], r[k][1] - p[1]) >= tol) o.push(r[k]); } o.push(r[r.length - 1]); return o; };
/** Douglas–Peucker (jak w country-rivers.mjs): bez punktów bliżej niż `tol` od linii; pierścień zaczyna się i kończy w tym samym punkcie */
const thin = (r, tol) => {
  const [ax, ay] = r[0], ux = r.at(-1)[0] - ax, uy = r.at(-1)[1] - ay, uu = ux * ux + uy * uy || 1;
  let far = 0, at = 0;
  for (let k = 1; k < r.length - 1; k++) {
    const x = r[k][0] - ax, y = r[k][1] - ay, t = Math.max(0, Math.min(1, (x * ux + y * uy) / uu)), d = Math.hypot(x - t * ux, y - t * uy);
    if (d > far) { far = d; at = k; }
  }
  return far > tol ? [...thin(r.slice(0, at + 1), tol).slice(0, -1), ...thin(r.slice(at), tol)] : [r[0], r.at(-1)];
};
/** punkt siatki (i, j) → setne stopnia: x = (i·STEP + LON0)/STEP, y = (LAT1 − j·STEP)/STEP */
const toH = (r) => r.map(([i, j]) => [i + LON0 / STEP, LAT1 / STEP - j]);
function level(th, minArea, g, tol = 0) {
  const [mp] = contours().size([W, H]).thresholds([th])(g);
  const polys = [];
  for (const poly of mp.coordinates) {
    const rings = [];
    for (const ring of poly) {
      let r = toH(ring);
      if (Math.abs(ringArea(r)) < minArea) continue;
      r = chaikin(simplify(r, TOL));
      r = simplify(r, TOL * 0.7);
      if (tol) r = thin(r, tol);
      const q = r.map(([x, y]) => [Math.round(x), Math.round(y)]);
      const flat = [q[0][0], q[0][1]];
      let n = 0;
      for (let k = 1; k < q.length; k++) { const dx = q[k][0] - q[k - 1][0], dy = q[k][1] - q[k - 1][1]; if (dx || dy) { flat.push(dx, dy); n++; } }
      if (n >= 3) rings.push(flat);
    }
    if (rings.length && poly[0] && Math.abs(ringArea(toH(poly[0]))) >= minArea) polys.push(rings);
  }
  return polys;
}
if (ABROAD) {
  // ląd z kafli poza granicą ISTAT; drobne kawałki to różnice brzegu Włoch między źródłami, nie obcy ląd (San Marino to ok. 70 oczek)
  const out = new Float64Array(W * H).fill(-100), seen = new Uint8Array(W * H), MIN = 40, UNDER = 3;
  const foreign = (s) => !land[s] && ele(LAT1 - (Math.floor(s / W) + 0.5) * STEP, LON0 + ((s % W) + 0.5) * STEP) > 0;
  const near = (s) => [s % W ? s - 1 : -1, s % W < W - 1 ? s + 1 : -1, s - W, s + W].filter((n) => n >= 0 && n < W * H);
  let edge = [];
  for (let s = 0; s < W * H; s++) {
    if (seen[s] || !foreign(s)) continue;
    const part = [s]; seen[s] = 1;
    for (let k = 0; k < part.length; k++) for (const n of near(part[k])) if (!seen[n] && foreign(n)) { seen[n] = 1; part.push(n); }
    if (part.length >= MIN) for (const c of part) { out[c] = 1; edge.push(c); }
  }
  // zakładka pod regiony, żeby na granicy nie prześwitywało morze
  for (let k = 0; k < UNDER; k++) edge = edge.flatMap(near).filter((n) => land[n] && out[n] < 0 && (out[n] = 1));
  const json = JSON.stringify(level(0.5, 20, out));
  writeFileSync(`${ROOT}src/map/data/abroad.json`, json);
  console.log('kB abroad', (json.length / 1024).toFixed(0));
  process.exit();
}
// arkusze i szczyty bez punktów zbędnych (B-212): każdy wierzchołek kosztuje przy przesuwaniu mapy, a THIN to tyle, co zaokrąglenie
// zapisu; wybrzeże zostaje gęste, bo musi pasować do granic regionów, a biorą je też rzeki i linia piany (src/map/fun.ts)
const THIN = 0.5;
// próg 4 (pól siatki po ok. 1 km²): z 8 wypadała Linosa (5,4 km²; B-213)
const out = { coast: level(0.5, 4, grid), bands: {} };
// białe szczyty tylko w Alpach: Apeniny i Etna leżą na południe od PEAKS_LAT
const PEAKS = 2200, PEAKS_LAT = 44;
out.peaks = level(PEAKS, 12, smooth.map((v, s) => (LAT1 - (Math.floor(s / W) + 0.5) * STEP > PEAKS_LAT ? v : -100)), THIN);
for (const th of BANDS) out.bands[th] = level(th, 25, smooth, THIN);
const json = JSON.stringify(out);
writeFileSync(`${ROOT}src/map/data/country-relief.json`, json);
console.log('kB total', (json.length / 1024).toFixed(0), 'coast', (JSON.stringify(out.coast).length / 1024).toFixed(0), 'peaks', out.peaks.length, (JSON.stringify(out.peaks).length / 1024).toFixed(1), Object.entries(out.bands).map(([k, v]) => `${k}:${(JSON.stringify(v).length / 1024).toFixed(0)}`).join(' '));
