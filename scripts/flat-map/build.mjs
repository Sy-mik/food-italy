// Geometria mapy z papieru (regions/flat) dla dowolnego regionu: wybrzeże, arkusze wysokości, granica regionu (maska),
// punkty miast i szczytów, nazwy krain. Uogólnienie prototypes/calabria-2d-src/gen.mjs + flat.mjs (noc 12/13 grudnia 2026:
// mapy z papieru dla pozostałych regionów jako alternatywa ?region).
//
// Źródła: kafle wysokości Tilezen Terrain Tiles (terrarium; zoom 9 przy regionie, zoom 7 na dalekim marginesie), granice
// ISTAT (openpolis/geojson-italy, CC-BY, .geo-cache/limits_IT_regions.geojson), jeziora Natural Earth 10m (domena publiczna,
// .geo-cache/ne_10m_lakes*.geojson), miasta i szczyty z OpenStreetMap (osm-places.json, ODbL).
//
// Woda: ziemie osuszone w delcie Padu leżą poniżej 0 m tak samo jak laguny, więc sam znak wysokości ich nie rozróżnia.
// Ląd = wysokość > 0 albo (wnętrze granic ISTAT i wysokość > -6 m), potem woda wycięta z powrotem: jeziora z Natural Earth,
// płaskie tafle z kafli (jezioro ma w danych jedną wysokość na wielu pikselach: Garda, Trasimeno, Maggiore) i strefy lagun
// (LAGOONS: w ich obrysie wszystko ≤ 0,3 m to woda, np. Laguna Veneta).
//
// Użycie (d3-contour w devDependencies): node scripts/flat-map/build.mjs <region>
// Wynik: src/explainers/capitals/regions/data/<region>.flat.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { contours } from 'd3-contour';

const ROOT = new URL('../../', import.meta.url).pathname, CACHE = `${ROOT}.geo-cache`;
const OSM = JSON.parse(readFileSync(new URL('./osm-places.json', import.meta.url), 'utf8'));
const { REGIONS } = await import('./regions.mjs');

const id = process.argv[2];
const C = REGIONS[id];
if (!C) throw new Error(`Nie ma regionu ${id}. Znane: ${Object.keys(REGIONS).join(', ')}`);

/* ---------- kafle wysokości ---------- */
function png(buf) {
  let o = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), st = w * bpp, px = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let i = 0; i < st; i++) {
      const v = raw[y * (st + 1) + 1 + i], a = i >= bpp ? px[y * st + i - bpp] : 0, b = y ? px[(y - 1) * st + i] : 0, c = y && i >= bpp ? px[(y - 1) * st + i - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      px[y * st + i] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
  }
  const m = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = px[i * bpp] * 256 + px[i * bpp + 1] + px[i * bpp + 2] / 256 - 32768;
  return m;
}
function dem(Z) {
  const tiles = new Map();
  const mx = (lon) => ((lon + 180) / 360) * 2 ** Z, my = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** Z;
  async function load(lat0, lon0, lat1, lon1) {
    for (let ty = Math.floor(my(lat1)); ty <= Math.floor(my(lat0)); ty++) for (let tx = Math.floor(mx(lon0)); tx <= Math.floor(mx(lon1)); tx++) {
      const k = `${tx}/${ty}`;
      if (tiles.has(k)) continue;
      const f = `${CACHE}/terrarium-${Z}-${tx}-${ty}.png`;
      if (!existsSync(f)) {
        const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`);
        if (!res.ok) throw new Error(`DEM: HTTP ${res.status} ${Z}/${tx}/${ty}`);
        writeFileSync(f, Buffer.from(await res.arrayBuffer()));
      }
      tiles.set(k, png(readFileSync(f)));
    }
  }
  const px = (gx, gy) => { const t = tiles.get(`${Math.floor(gx / 256)}/${Math.floor(gy / 256)}`); return t ? t[(gy & 255) * 256 + (gx & 255)] : -100; };
  const ele = (lat, lon) => {
    const fx = mx(lon) * 256 - 0.5, fy = my(lat) * 256 - 0.5, x = Math.floor(fx), y = Math.floor(fy), a = fx - x, b = fy - y;
    return px(x, y) * (1 - a) * (1 - b) + px(x + 1, y) * a * (1 - b) + px(x, y + 1) * (1 - a) * b + px(x + 1, y + 1) * a * b;
  };
  /** tafla: piksel pod punktem i jego 8 sąsiadów mają dokładnie tę samą wysokość (jezioro w danych SRTM) */
  const flat = (lat, lon) => {
    const x = Math.floor(mx(lon) * 256), y = Math.floor(my(lat) * 256), v = px(x, y);
    if (v < 1) return false;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (px(x + i, y + j) !== v) return false;
    return true;
  };
  return { load, ele, flat };
}

/* ---------- granice ISTAT i projekcja ---------- */
const GJ = JSON.parse(readFileSync(`${CACHE}/limits_IT_regions.geojson`, 'utf8'));
const polysOf = (g) => (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates]);
const feat = GJ.features.find((f) => f.properties.reg_name === C.istat);
if (!feat) throw new Error(`ISTAT: brak regionu ${C.istat}`);
const inKeep = (ring) => !C.keep || ring.some(([lon, lat]) => lon >= C.keep[0] && lon <= C.keep[2] && lat >= C.keep[1] && lat <= C.keep[3]);
let lo0 = 1e9, lo1 = -1e9, la0 = 1e9, la1 = -1e9;
for (const poly of polysOf(feat.geometry).filter((p) => inKeep(p[0]))) for (const [lon, lat] of poly[0]) { lo0 = Math.min(lo0, lon); lo1 = Math.max(lo1, lon); la0 = Math.min(la0, lat); la1 = Math.max(la1, lat); }
const center = C.center ?? [Math.round(((la0 + la1) / 2) * 100) / 100, Math.round(((lo0 + lo1) / 2) * 100) / 100];
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((center[0] * Math.PI) / 180);
const geo = (lon, lat) => [(lon - center[1]) * KM_LON, -(lat - center[0]) * KM_LAT];
const ungeo = (x, y) => [center[0] - y / KM_LAT, center[1] + x / KM_LON]; // → [lat, lon]
const regionRings = polysOf(feat.geometry).filter((poly) => inKeep(poly[0])).map((poly) => poly[0].map(([lon, lat]) => geo(lon, lat)));
let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
for (const r of regionRings) for (const [x, y] of r) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }

// kadr: granice regionu z zapasem [lewo, góra, prawo, dół] km (miejsce na naklejki i podpisy)
const [pl, pt, pr, pb] = C.pad ?? [40, 14, 40, 20];
const VB = [Math.floor(bx0 - pl), Math.floor(by0 - pt)];
VB.push(Math.ceil(bx1 + pr) - VB[0], Math.ceil(by1 + pb) - VB[1]);
const RES = 0.5, MARGIN = C.margin ?? 260, NEAR = 40;
const X0 = VB[0] - MARGIN, X1 = VB[0] + VB[2] + MARGIN, Y0 = VB[1] - MARGIN, Y1 = VB[1] + VB[3] + MARGIN;
const W = Math.round((X1 - X0) / RES), H = Math.round((Y1 - Y0) / RES);
const NB = [VB[0] - NEAR, VB[1] - NEAR, VB[0] + VB[2] + NEAR, VB[1] + VB[3] + NEAR];
const llBox = (b) => { const a = ungeo(b[0], b[3]), c = ungeo(b[2], b[1]); return [a[0], a[1], c[0], c[1]]; }; // lat0 lon0 lat1 lon1
const far = dem(7), near = dem(9);
await far.load(...llBox([X0, Y0, X1, Y1]));
await near.load(...llBox(NB));
console.log(id, 'center', center, 'viewBox', VB, 'grid', W, H);

/* ---------- siatka wysokości ---------- */
const grid = new Float64Array(W * H);
const nI0 = Math.floor((NB[0] - X0) / RES), nI1 = Math.ceil((NB[2] - X0) / RES), nJ0 = Math.floor((NB[1] - Y0) / RES), nJ1 = Math.ceil((NB[3] - Y0) / RES);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = X0 + (i + 0.5) * RES, y = Y0 + (j + 0.5) * RES;
  if (i >= nI0 && i < nI1 && j >= nJ0 && j < nJ1) {
    // przy regionie: średnia z 2 × 2 próbek kafli zoom 9
    let s = 0;
    for (const [a, b] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) { const [la, lo] = ungeo(x + a * RES, y + b * RES); s += near.ele(la, lo); }
    grid[j * W + i] = s / 4;
  } else { const [la, lo] = ungeo(x, y); grid[j * W + i] = far.ele(la, lo); }
}

/** wypełnienie wielokątów na siatce, maska 0/1: `polys` to lista wielokątów, każdy to lista pierścieni (zewnętrzny i dziury,
 *  w km), wypełnianych parzysto-nieparzyście osobno, żeby nieparzysta liczba przecięć w jednym nie rozlała się na inne */
function raster(polys, m = new Uint8Array(W * H)) {
  for (const rings of polys) {
    const rows = new Map();
    for (const r of rings) for (let k = 0, n = r.length; k < n; k++) {
      const [ax, ay] = r[k], [bx, by] = r[(k + 1) % n];
      if (ay === by) continue;
      const fa = (ay - Y0) / RES - 0.5, fb = (by - Y0) / RES - 0.5;
      const j0 = Math.max(0, Math.ceil(Math.min(fa, fb))), j1 = Math.min(H - 1, Math.ceil(Math.max(fa, fb)) - 1);
      for (let j = j0; j <= j1; j++) { const t = (j - fa) / (fb - fa); let a = rows.get(j); if (!a) rows.set(j, (a = [])); a.push((ax + t * (bx - ax) - X0) / RES - 0.5); }
    }
    for (const [j, xs] of rows) {
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(xs[k])); i <= Math.min(W - 1, Math.floor(xs[k + 1])); i++) m[j * W + i] = 1;
    }
  }
  return m;
}
const toPolys = (geom) => polysOf(geom).map((poly) => poly.map((ring) => ring.map(([lon, lat]) => geo(lon, lat))));
// ląd z granic ISTAT (wszystkie regiony): osuszone ziemie poniżej 0 m zostają lądem
const istat = raster(GJ.features.flatMap((f) => toPolys(f.geometry)));
// woda: jeziora Natural Earth w zasięgu siatki, strefy lagun, płaskie tafle przy regionie
const inGrid = (r) => r.some(([x, y]) => x > X0 && x < X1 && y > Y0 && y < Y1);
const lakes = [];
for (const f of ['ne_10m_lakes_europe', 'ne_10m_lakes']) {
  const fp = `${CACHE}/${f}.geojson`;
  if (!existsSync(fp)) continue;
  for (const ft of JSON.parse(readFileSync(fp, 'utf8')).features) lakes.push(...toPolys(ft.geometry).filter((p) => inGrid(p[0])));
}
const neLake = raster(lakes);
const LAGOONS = {
  // Laguna Veneta od Chioggii po Jesolo (wewnątrz wszystko ≤ 0,3 m to woda; wyspy i lido są wyżej)
  venezia: [[12.17, 45.19], [12.32, 45.17], [12.40, 45.26], [12.47, 45.36], [12.62, 45.48], [12.62, 45.55], [12.50, 45.56], [12.38, 45.53], [12.27, 45.50], [12.2, 45.42], [12.15, 45.3]],
  // laguna Orbetello między tombolami Giannella i Feniglia
  orbetello: [[11.12, 42.40], [11.27, 42.40], [11.27, 42.47], [11.12, 42.47]],
  // Valli di Comacchio (Natural Earth ma tylko część)
  comacchio: [[12.05, 44.55], [12.25, 44.55], [12.25, 44.70], [12.05, 44.70]],
  // laguna di Marano i Grado za wyspami Lignano i Grado (B-126)
  marano: [[13.10, 45.715], [13.40, 45.705], [13.43, 45.735], [13.36, 45.79], [13.14, 45.80], [13.08, 45.76]],
};
const lagoon = raster(Object.values(LAGOONS).map((r) => [r.map(([lon, lat]) => geo(lon, lat))]));
let nFlat = 0;
const flatM = new Uint8Array(W * H);
for (let j = nJ0; j < nJ1; j++) for (let i = nI0; i < nI1; i++) {
  if (j < 0 || i < 0 || j >= H || i >= W) continue;
  const [la, lo] = ungeo(X0 + (i + 0.5) * RES, Y0 + (j + 0.5) * RES);
  if (near.flat(la, lo)) { flatM[j * W + i] = 1; nFlat++; }
}
// tafle: tylko spójne płaty ≥ 3 km² (12 pól), pojedyncze płaskie piksele to szum
const seen = new Uint8Array(W * H), water = new Uint8Array(W * H);
for (let s = 0; s < W * H; s++) {
  if (!flatM[s] || seen[s]) continue;
  const comp = [s]; seen[s] = 1;
  for (let k = 0; k < comp.length; k++) {
    const c = comp[k], ci = c % W, cj = (c - ci) / W;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = ci + di, nj = cj + dj, n = nj * W + ni;
      if (ni >= 0 && nj >= 0 && ni < W && nj < H && flatM[n] && !seen[n]) { seen[n] = 1; comp.push(n); }
    }
  }
  if (comp.length >= 12) for (const c of comp) water[c] = 1;
}
if (process.env.DEBUG_PTS) for (const [lat, lon] of JSON.parse(process.env.DEBUG_PTS)) {
  const [x, y] = geo(lon, lat), i = Math.round((x - X0) / RES - 0.5), j = Math.round((y - Y0) / RES - 0.5), s = j * W + i;
  console.log('dbg', lat, lon, 'grid', grid[s].toFixed(1), 'istat', istat[s], 'ne', neLake[s], 'lagoon', lagoon[s], 'flat', water[s], 'near', i >= nI0 && i < nI1 && j >= nJ0 && j < nJ1);
}
for (let s = 0; s < W * H; s++) {
  const v = grid[s];
  if (water[s] || neLake[s] || (lagoon[s] && v <= 0.3)) grid[s] = Math.min(v, -3);
  else if (istat[s] && v <= 0.5 && v > -6) grid[s] = 1;
}

/* ---------- kontury ---------- */
const ringArea = (r) => { let a = 0; for (let k = 0, m = r.length - 1; k < r.length; m = k++) a += (r[m][0] + r[k][0]) * (r[m][1] - r[k][1]); return a / 2; };
const chaikin = (r) => { const o = []; for (let k = 0; k < r.length - 1; k++) { const [a, b] = [r[k], r[k + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(o[0]); return o; };
const simplify = (r, tol) => { const o = [r[0]]; for (let k = 1; k < r.length - 1; k++) { const p = o[o.length - 1]; if (Math.hypot(r[k][0] - p[0], r[k][1] - p[1]) >= tol) o.push(r[k]); } o.push(r[r.length - 1]); return o; };
const toKm = (r) => r.map(([i, j]) => [X0 + i * RES, Y0 + j * RES]);
const rel = (r) => {
  let px = Math.round(r[0][0] * 10), py = Math.round(r[0][1] * 10), s = 'M' + px / 10 + ' ' + py / 10 + 'l', n = 0;
  for (let k = 1; k < r.length; k++) { const qx = Math.round(r[k][0] * 10), qy = Math.round(r[k][1] * 10); if (qx === px && qy === py) continue; s += (qx - px) / 10 + ' ' + (qy - py) / 10 + ' '; px = qx; py = qy; n++; }
  if (!n) return '';
  return s.trim().replace(/ -/g, '-').replace(/(^|[ l-])0\./g, '$1.');
};
const ringD = (r) => { const d = rel(r); return d ? d + 'z' : ''; };
const meets = (r, b) => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 >= b[0] && x0 <= b[2] && y1 >= b[1] && y0 <= b[3]; };
const VBOX = [VB[0], VB[1], VB[0] + VB[2], VB[1] + VB[3]], RBOX = [bx0 - 5, by0 - 5, bx1 + 5, by1 + 5];
/** `only`: tylko pierścienie zachodzące na ten prostokąt; pierścienie poza kadrem upraszczane `farK` razy mocniej */
function level(th, minArea, tol, only = null, farK = 6, g = grid) {
  const [mp] = contours().size([W, H]).thresholds([th])(g);
  let d = '';
  for (const poly of mp.coordinates) {
    const outer = toKm(poly[0]);
    const inV = meets(outer, VBOX);
    if (Math.abs(ringArea(outer)) < (inV ? minArea : minArea * 60) || (only && !meets(outer, only))) continue;
    for (const ring of poly) {
      let r = toKm(ring);
      const v = meets(r, VBOX);
      if (Math.abs(ringArea(r)) < (v ? minArea : minArea * 60) || (only && !meets(r, only))) continue;
      r = simplify(r, v ? tol : tol * farK); if (v) r = chaikin(r);
      d += ringD(r);
    }
  }
  return d;
}

// arkusze wysokości z wygładzonej siatki (rozmycie pudełkowe 2 × po 5 pól, ok. 1 km): papier cięty nożyczkami, nie poziomice
const blur = (src, r) => {
  const a = new Float64Array(W * H), b = new Float64Array(W * H), n = 2 * r + 1;
  for (let j = 0; j < H; j++) { let s = 0; for (let i = -r; i <= r; i++) s += src[j * W + Math.min(W - 1, Math.max(0, i))];
    for (let i = 0; i < W; i++) { a[j * W + i] = s / n; s += src[j * W + Math.min(W - 1, i + r + 1)] - src[j * W + Math.max(0, i - r)]; } }
  for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j <= r; j++) s += a[Math.min(H - 1, Math.max(0, j)) * W + i];
    for (let j = 0; j < H; j++) { b[j * W + i] = s / n; s += a[Math.min(H - 1, j + r + 1) * W + i] - a[Math.max(0, j - r) * W + i]; } }
  return b;
};
const smooth = blur(blur(grid, C.blur ?? 2), C.blur ?? 2);
// arkusze tylko w regionie (z zapasem 3 km pod maskę): sąsiedzi i tak są bladym arkuszem
{ const reg = raster(regionRings.map((r) => [r])), D = 6, keep = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (reg[j * W + i]) for (let dj = -D; dj <= D; dj += 2) for (let di = -D; di <= D; di += 2) {
    const ni = i + di, nj = j + dj; if (ni >= 0 && nj >= 0 && ni < W && nj < H) keep[nj * W + ni] = 1; }
  for (let s = 0; s < W * H; s++) if (!keep[s]) smooth[s] = -100; }
// woda (morze, jeziora, laguny) wycina arkusze: rozmycie zalewało wąskie jeziora między górami (Como, Iseo)
for (let s = 0; s < W * H; s++) if (grid[s] < 0.5) smooth[s] = -100;
// próg wybrzeża 0,5 m: kafle zoom 9 mają nad otwartym morzem dokładnie 0 (bez batymetrii), a kontur liczy próg jako ląd
const out = { viewBox: VB, center, coast: level(0.5, 0.6, 0.45), bands: {} };
for (const th of C.bands) out.bands[th] = level(th, 4, C.bandTol ?? 0.9, RBOX, 6, smooth);
out.region = regionRings.filter((r) => Math.abs(ringArea(r)) > 0.5).map((r) => ringD(simplify(r, 0.4))).join('');

/* ---------- miasta, szczyty, krainy ---------- */
const f1 = (v) => Math.round(v * 10) / 10;
const P = ([lon, lat]) => geo(lon, lat).map(f1);
const G = (x, y) => { const i = Math.round((x - X0) / RES - 0.5), j = Math.round((y - Y0) / RES - 0.5); return grid[j * W + i]; };
out.marks = {};
for (const [k, v] of Object.entries(C.marks ?? {})) {
  const ll = Array.isArray(v) ? v : OSM.towns[v] ?? OSM.peaks[v];
  if (!ll) throw new Error(`brak punktu ${k} (${v}) w osm-places.json`);
  out.marks[k] = P(ll);
}
out.areas = Object.fromEntries(Object.entries(C.areas ?? {}).map(([k, v]) => [k, P(v)]));
const file = `${ROOT}src/explainers/capitals/regions/data/${id}.flat.json`;
writeFileSync(file, JSON.stringify(out));
const kb = (s) => (s.length / 1024).toFixed(0);
console.log('coast kB', kb(out.coast), 'bands kB', Object.entries(out.bands).map(([k, v]) => k + ':' + kb(v)).join(' '), 'region kB', kb(out.region), 'total kB', kb(JSON.stringify(out)),
  'flat px', nFlat, 'lake cells', water.reduce((a, b) => a + b, 0));
console.log('elev at marks', Object.fromEntries(Object.entries(out.marks).map(([k, [x, y]]) => [k, Math.round(G(x, y))])));
