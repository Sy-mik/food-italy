// Geometria Kalabrii 2D (mapa z papieru, styl C) z siatki wysokości calabria.relief.json, północ w górę, jednostka SVG = 1 km.
// Kopia prototypes/sardegna-2d-src/gen.mjs bez kreskowania i szczytów (styl A i B). Wybrzeże zawsze z siatki (poziomica 0 m);
// granica ISTAT regionu służy tylko jako maska kolorowych warstw, więc sąsiedzi (Basilicata, Cilento, czubek Sycylii) zostają
// jednym bladym arkuszem.
// Wejście: regions/data/calabria.relief.json (npm run region:relief -- calabria) i .geo-cache/limits_IT_regions.geojson
// (npm run geo). Wynik: data.json obok; potem flat.mjs (do aplikacji) albo build.mjs <plik.html> (makieta).
// Uruchomienie z katalogu repo: node prototypes/calabria-2d-src/gen.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/' : import.meta.url);
const { contours } = require('d3-contour');
const ROOT = new URL('../../', import.meta.url).pathname;
const R = JSON.parse(readFileSync(`${ROOT}src/explainers/capitals/regions/data/calabria.relief.json`, 'utf8'));
const { center, scale, side: N, north } = R.proj;
const U = R.unit ?? 2;
const nl = Math.hypot(...north), nv = [north[0] / nl, north[1] / nl], ev = [-nv[1], nv[0]];
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((center[0] * Math.PI) / 180), C = N / 2;

const SEA = [-6, -60, -300, -800];
const src = new Float32Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const v = parseInt(R.ele[y].substr(x * 2, 2), 36);
  src[y * N + x] = v > 0 ? v * U : SEA[+R.sea[y][x]] ?? -800;
}
const cellOf = (e, n) => {
  const det = nv[0] * ev[1] - nv[1] * ev[0];
  const u = (n * ev[1] - e * nv[1]) / det, v = (e * nv[0] - n * ev[0]) / det;
  return [C + u * scale - 0.5, C + v * scale - 0.5];
};
const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? -800 : src[y * N + x]);
const elev = (e, n) => {
  const [fx, fy] = cellOf(e, n), x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  return at(x0, y0) * (1 - tx) * (1 - ty) + at(x0 + 1, y0) * tx * (1 - ty) + at(x0, y0 + 1) * (1 - tx) * ty + at(x0 + 1, y0 + 1) * tx * ty;
};
const geo = (lon, lat) => [(lon - center[1]) * KM_LON, -(lat - center[0]) * KM_LAT]; // → [x, y] SVG (y w dół)
const f1 = (v) => (Math.round(v * 10) / 10).toString();

/* ---------- granica regionu (ISTAT, openpolis/geojson-italy, CC-BY) ---------- */
const GJ = JSON.parse(readFileSync(`${ROOT}.geo-cache/limits_IT_regions.geojson`, 'utf8'));
const cal = GJ.features.find((f) => f.properties.reg_name === 'Calabria').geometry;
const polys = cal.type === 'MultiPolygon' ? cal.coordinates : [cal.coordinates];
let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
const regionRings = polys.map((poly) => poly[0].map(([lon, lat]) => geo(lon, lat)));
for (const r of regionRings) for (const [x, y] of r) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }

// kadr: granice regionu z zapasem (z boków miejsce na naklejki w morzu)
const RES = 0.5, PAD_X = 48, PAD_Y = 12;
const VB = [Math.floor(bx0 - PAD_X), Math.floor(by0 - PAD_Y), Math.ceil(bx1 + PAD_X) - Math.floor(bx0 - PAD_X), Math.ceil(by1 + PAD_Y + 12) - Math.floor(by0 - PAD_Y)] // u dołu miejsce na etykietę Reggio;
// siatka konturów szersza od kadru o MARGIN km: mapa bywa szersza lub wyższa od kadru (meet), a kontur zamyka się na brzegu siatki
const MARGIN = 300, X0 = VB[0] - MARGIN, X1 = VB[0] + VB[2] + MARGIN, Y0 = VB[1] - MARGIN, Y1 = VB[1] + VB[3] + MARGIN;
const W = Math.round((X1 - X0) / RES), H = Math.round((Y1 - Y0) / RES);
const grid = new Float64Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) grid[j * W + i] = elev(X0 + (i + 0.5) * RES, -(Y0 + (j + 0.5) * RES));
const G = (x, y) => {
  const fx = (x - X0) / RES - 0.5, fy = (y - Y0) / RES - 0.5, i = Math.max(0, Math.min(W - 2, Math.floor(fx))), j = Math.max(0, Math.min(H - 2, Math.floor(fy)));
  const tx = fx - i, ty = fy - j;
  return grid[j * W + i] * (1 - tx) * (1 - ty) + grid[j * W + i + 1] * tx * (1 - ty) + grid[(j + 1) * W + i] * (1 - tx) * ty + grid[(j + 1) * W + i + 1] * tx * ty;
};

const ringArea = (r) => { let a = 0; for (let k = 0, m = r.length - 1; k < r.length; m = k++) a += (r[m][0] + r[k][0]) * (r[m][1] - r[k][1]); return a / 2; };
const chaikin = (r) => { const o = []; for (let k = 0; k < r.length - 1; k++) { const [a, b] = [r[k], r[k + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(o[0]); return o; };
const simplify = (r, tol) => {
  const o = [r[0]]; for (let k = 1; k < r.length - 1; k++) { const p = o[o.length - 1]; if (Math.hypot(r[k][0] - p[0], r[k][1] - p[1]) >= tol) o.push(r[k]); } o.push(r[r.length - 1]); return o;
};
const toKm = (r) => r.map(([i, j]) => [X0 + i * RES, Y0 + j * RES]);
const rel = (r) => {
  let px = Math.round(r[0][0] * 10), py = Math.round(r[0][1] * 10), s = 'M' + px / 10 + ' ' + py / 10 + 'l', n = 0;
  for (let k = 1; k < r.length; k++) { const qx = Math.round(r[k][0] * 10), qy = Math.round(r[k][1] * 10); if (qx === px && qy === py) continue; s += (qx - px) / 10 + ' ' + (qy - py) / 10 + ' '; px = qx; py = qy; n++; }
  if (!n) return '';
  return s.trim().replace(/ -/g, '-').replace(/(^|[ l-])0\./g, '$1.');
};
const ringD = (r) => { const d = rel(r); return d ? d + 'z' : ''; };

// prostokąt pierścienia i czy zachodzi na prostokąt [x0, y0, x1, y1]
const meets = (r, b) => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 >= b[0] && x0 <= b[2] && y1 >= b[1] && y0 <= b[3]; };
const VBOX = [VB[0], VB[1], VB[0] + VB[2], VB[1] + VB[3]], RBOX = [bx0 - 5, by0 - 5, bx1 + 5, by1 + 5];
/** `only`: tylko pierścienie zachodzące na ten prostokąt (arkusze wysokości: poza regionem i tak chowa je maska);
 *  pierścienie całe poza kadrem (daleki ląd sąsiadów, widoczny tylko w szerokim oknie) upraszczane trzy razy mocniej */
function level(th, minArea, tol = 0.35, smooth = 1, only = null) {
  const [mp] = contours().size([W, H]).thresholds([th])(grid);
  let d = '';
  for (const poly of mp.coordinates) {
    const outer = toKm(poly[0]);
    if (Math.abs(ringArea(outer)) < minArea || (only && !meets(outer, only))) continue;
    for (const ring of poly) {
      let r = toKm(ring);
      if (Math.abs(ringArea(r)) < minArea || (only && !meets(r, only))) continue;
      r = simplify(r, meets(r, VBOX) ? tol : tol * 3); for (let s = 0; s < smooth; s++) r = chaikin(r);
      d += ringD(r);
    }
  }
  return d;
}

const out = { viewBox: VB, coast: level(0, 0.6, 0.45, 1), bands: {}, attribution: R.attribution };
const BANDS = [200, 500, 900, 1300, 1700];
for (const th of BANDS) out.bands[th] = level(th, 3, 0.7, 1, RBOX);
// maska: granica ISTAT (wybrzeże ISTAT w morzu nie przeszkadza, bo maskuje tylko warstwy lądu z siatki)
out.region = regionRings.filter((r) => Math.abs(ringArea(r)) > 0.5).map((r) => ringD(simplify(r, 0.4))).join('');

/* ---------- miejsca, miasta, krainy ---------- */
const P = (lon, lat) => geo(lon, lat).map((v) => +f1(v));
out.places = {
  catanzaro: P(16.594, 38.906), sila: P(16.45, 39.33), rossano: P(16.63, 39.57), pizzo: P(16.16, 38.73),
  tropea: P(15.9, 38.68), spilinga: P(15.91, 38.63), reggio: P(15.65, 38.11),
};
out.marks = {
  cosenza: P(16.25, 39.3), crotone: P(17.127, 39.081), vibo: P(16.1, 38.676), lamezia: P(16.31, 38.965), locri: P(16.26, 38.24),
  castrovillari: P(16.2, 39.81), messina: P(15.55, 38.19), dolcedorme: P(16.217, 39.894), botte: P(16.62, 39.28), montalto: P(15.916, 38.16),
};
out.areas = {
  Pollino: P(16.12, 39.93), Sila: P(16.6, 39.22), Serre: P(16.38, 38.6), Aspromonte: P(15.96, 38.2), 'Piana di Sibari': P(16.42, 39.73),
  Marchesato: P(16.98, 39.2), Locride: P(16.15, 38.33), 'Costa Viola': P(15.79, 38.32), 'Valle del Crati': P(16.24, 39.48), 'Poro': P(15.98, 38.6),
  Basilicata: P(16.05, 40.17), Sicilia: P(15.35, 38.03), 'Mar Tirreno': P(15.55, 39.25), 'Mar Ionio': P(17.0, 38.55),
};
const chk = Object.fromEntries(Object.entries({ ...out.places, ...out.marks }).map(([k, [x, y]]) => [k, Math.round(G(x, y))]));
writeFileSync(new URL('./data.json', import.meta.url), JSON.stringify(out));
console.log('viewBox', out.viewBox, 'grid', W, H, 'coast kB', (out.coast.length / 1024).toFixed(0),
  'bands kB', (Object.values(out.bands).join('').length / 1024).toFixed(0), 'region kB', (out.region.length / 1024).toFixed(0));
console.log('elev at places', chk);
