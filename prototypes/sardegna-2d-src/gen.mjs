// Geometria Sardynii 2D z siatki wysokości makiety (sardegna.relief.json), północ w górę, jednostka SVG = 1 km.
// Wynik: data.json dla prototypu prototypes/sardegna-2d.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contours } from 'd3-contour';

// katalog repozytorium liczony od tego pliku (jak w prototypes/calabria-2d-src/gen.mjs), więc generator uruchomiony
// z worktree czyta siatkę z tego worktree, a nie z głównego katalogu
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const R = JSON.parse(readFileSync(`${ROOT}src/explainers/capitals/regions/data/sardegna.relief.json`, 'utf8'));
const { center, scale, side: N, north } = R.proj;
const U = R.unit ?? 2;
const nl = Math.hypot(...north), nv = [north[0] / nl, north[1] / nl], ev = [-nv[1], nv[0]];
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((center[0] * Math.PI) / 180), C = N / 2;

// siatka źródłowa: ląd w metrach, morze ujemne wg klasy głębokości
const SEA = [-6, -60, -300, -800];
const src = new Float32Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const v = parseInt(R.ele[y].substr(x * 2, 2), 36);
  src[y * N + x] = v > 0 ? v * U : SEA[+R.sea[y][x]] ?? -800;
}
// (km na wschód, km na północ) → indeks pola (ułamkowy); odwrotność unproj z build-region-relief.mjs
const cellOf = (e, n) => {
  // unproj: north_km = u*nv0 + v*nv1, east_km = u*ev0 + v*ev1 → rozwiązanie układu 2×2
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

// granice lądu w km
let emin = 1e9, emax = -1e9, nmin = 1e9, nmax = -1e9;
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (src[y * N + x] > 0) {
  const u = (x + 0.5 - C) / scale, v = (y + 0.5 - C) / scale;
  const n = u * nv[0] + v * nv[1], e = u * ev[0] + v * ev[1];
  emin = Math.min(emin, e); emax = Math.max(emax, e); nmin = Math.min(nmin, n); nmax = Math.max(nmax, n);
}
const RES = 0.5, PAD_X = 46, PAD_Y = 14;
const X0 = Math.floor(emin - PAD_X), X1 = Math.ceil(emax + PAD_X), Y0 = Math.floor(-nmax - PAD_Y), Y1 = Math.ceil(-nmin + PAD_Y);
const W = Math.round((X1 - X0) / RES), H = Math.round((Y1 - Y0) / RES);
const grid = new Float64Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) grid[j * W + i] = elev(X0 + (i + 0.5) * RES, -(Y0 + (j + 0.5) * RES));
const G = (x, y) => { // wartość siatki w km SVG (bilinear)
  const fx = (x - X0) / RES - 0.5, fy = (y - Y0) / RES - 0.5, i = Math.max(0, Math.min(W - 2, Math.floor(fx))), j = Math.max(0, Math.min(H - 2, Math.floor(fy)));
  const tx = fx - i, ty = fy - j;
  return grid[j * W + i] * (1 - tx) * (1 - ty) + grid[j * W + i + 1] * tx * (1 - ty) + grid[(j + 1) * W + i] * (1 - tx) * ty + grid[(j + 1) * W + i + 1] * tx * ty;
};

const ringArea = (r) => { let a = 0; for (let k = 0, m = r.length - 1; k < r.length; m = k++) a += (r[m][0] + r[k][0]) * (r[m][1] - r[k][1]); return a / 2; };
const chaikin = (r) => { const o = []; for (let k = 0; k < r.length - 1; k++) { const [a, b] = [r[k], r[k + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(o[0]); return o; };
const simplify = (r, tol) => { // odrzuca punkty bliżej niż tol od poprzedniego
  const o = [r[0]]; for (let k = 1; k < r.length - 1; k++) { const p = o[o.length - 1]; if (Math.hypot(r[k][0] - p[0], r[k][1] - p[1]) >= tol) o.push(r[k]); } o.push(r[r.length - 1]); return o;
};
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const toKm = (r) => r.map(([i, j]) => [X0 + i * RES, Y0 + j * RES]);
const rel = (r) => { // ścieżka ze współrzędnymi względnymi, krok 0,1 km
  let px = Math.round(r[0][0] * 10), py = Math.round(r[0][1] * 10), s = 'M' + px / 10 + ' ' + py / 10 + 'l', n = 0;
  for (let k = 1; k < r.length; k++) { const qx = Math.round(r[k][0] * 10), qy = Math.round(r[k][1] * 10); if (qx === px && qy === py) continue; s += (qx - px) / 10 + ' ' + (qy - py) / 10 + ' '; px = qx; py = qy; n++; }
  if (!n) return '';
  return s.trim().replace(/ -/g, '-').replace(/(^|[ l-])0\./g, '$1.');
};
const ringD = (r) => { const d = rel(r); return d ? d + 'z' : ''; };

/** Obrys (MultiPolygon) na danej wysokości → ścieżka SVG; minArea w km². */
function level(th, minArea, tol = 0.35, smooth = 1) {
  const [mp] = contours().size([W, H]).thresholds([th])(grid);
  let d = '', rings = [];
  for (const poly of mp.coordinates) {
    if (Math.abs(ringArea(toKm(poly[0]))) < minArea) continue;
    for (const ring of poly) {
      let r = toKm(ring);
      if (Math.abs(ringArea(r)) < minArea) continue;
      r = simplify(r, tol); for (let s = 0; s < smooth; s++) r = chaikin(r);
      d += ringD(r); rings.push(r);
    }
  }
  return { d, rings };
}

const coast = level(0, 0.6, 0.45, 1);
const out = { viewBox: [X0, Y0, X1 - X0, Y1 - Y0], coast: coast.d, bands: {}, attribution: R.attribution };
for (const th of [200, 450, 750, 1100]) out.bands[th] = level(th, 4, 0.8, 1).d;

/* ---------- szczyty do symboli gór (styl A) ---------- */
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const peaks = [];
for (let y = Y0; y < Y1; y += 4.2) for (let x = X0; x < X1; x += 4.8) {
  const px = x + (rnd() - 0.5) * 3.6 + ((Math.round((y - Y0) / 4.2) % 2) * 2.4), py = y + (rnd() - 0.5) * 3;
  // najwyższy punkt w okolicy 2 km
  let best = -1e9, bx = px, by = py;
  for (let a = -2; a <= 2; a += 0.5) for (let b = -2; b <= 2; b += 0.5) { const h = G(px + a, py + b); if (h > best) { best = h; bx = px + a; by = py + b; } }
  if (best > 420) peaks.push([+f1(bx), +f1(by), Math.round(best)]);
}
out.peaks = peaks;

/* ---------- kreskowanie (styl B): kreski z poziomic w dół stoku ---------- */
const grad = (x, y) => [(G(x + 0.3, y) - G(x - 0.3, y)) / 0.6, (G(x, y + 0.3) - G(x, y - 0.3)) / 0.6]; // m na km
const light = [], heavy = [];
let nStroke = 0;
for (let th = 120; th < 1900; th += 150) {
  const lv = level(th, 1.5, 0.2, 0);
  for (const r of lv.rings) {
    let acc = 0;
    for (let k = 1; k < r.length; k++) {
      const [ax, ay] = r[k - 1], [bx, by] = r[k], seg = Math.hypot(bx - ax, by - ay);
      acc += seg;
      while (acc >= 0.8) {
        acc -= 0.8;
        const t = 1 - acc / seg, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        const g0 = grad(x, y), s0 = Math.hypot(...g0);
        if (s0 < 30) continue;
        // w dół stoku, aż spadnie o 130 m albo 2,4 km
        const pts = [[x, y]]; let cx = x, cy = y, len = 0;
        while (len < 2.4) {
          const g = grad(cx, cy), s = Math.hypot(...g); if (s < 8) break;
          cx -= (g[0] / s) * 0.25; cy -= (g[1] / s) * 0.25; len += 0.25;
          if (G(cx, cy) < th - 150 || G(cx, cy) < 30) break;
          if (pts.length % 2 === 0) pts.push([cx, cy]);
        }
        pts.push([cx, cy]);
        if (len < 0.35) continue;
        // strona w cieniu: stok opadający na SE (światło z NW)
        const shade = (g0[0] / s0) * -0.7 + (g0[1] / s0) * -0.7; // >0: stok zwrócony na SE
        const d = rel(pts);
        (shade > 0.15 || s0 > 260 ? heavy : light).push(d);
        nStroke++;
      }
    }
  }
}
out.hachLight = light.join(''); out.hachHeavy = heavy.join('');

/* ---------- miejsca i nazwy krain ---------- */
const P = (lon, lat) => geo(lon, lat).map((v) => +f1(v));
out.places = {
  cagliari: P(9.11, 39.222), cabras: P(8.53, 39.93), barbagia: P(9.33, 40.32), gavoi: P(9.19, 40.16),
  ogliastra: P(9.54, 39.88), gallura: P(9.1, 40.9),
};
out.marks = { barumini: P(8.99, 39.705), molentargius: P(9.15, 39.23), gennargentu: P(9.32, 40.03), limbara: P(9.17, 40.85), sassari: P(8.56, 40.727), olbia: P(9.5, 40.92), oristano: P(8.59, 39.903), alghero: P(8.32, 40.56), iglesias: P(8.54, 39.31), nuoro: P(9.33, 40.32) };
out.areas = {
  Gallura: P(9.32, 40.98), Anglona: P(8.82, 40.86), Nurra: P(8.3, 40.74), Logudoro: P(8.82, 40.56), Baronia: P(9.66, 40.48), Barbagia: P(9.12, 40.05),
  Ogliastra: P(9.62, 39.78), Sinis: P(8.44, 40.0), Marmilla: P(8.93, 39.62), Campidano: P(8.86, 39.45), Sulcis: P(8.62, 39.07), Sarrabus: P(9.47, 39.33), Iglesiente: P(8.5, 39.39), Planargia: P(8.62, 40.27), Trexenta: P(9.1, 39.53),
};
// kontrola: wysokość w punktach miejsc (Cabras na lądzie przy lagunie, Lanusei w górach na wschodzie)
const chk = Object.fromEntries(Object.entries({ ...out.places, ...out.marks }).map(([k, [x, y]]) => [k, Math.round(G(x, y))]));
writeFileSync(new URL('./data.json', import.meta.url), JSON.stringify(out));
console.log('viewBox', out.viewBox, 'grid', W, H, 'peaks', peaks.length, 'strokes', nStroke, 'hach kB', ((out.hachLight.length + out.hachHeavy.length) / 1024).toFixed(0),
  'coast kB', (out.coast.length / 1024).toFixed(0), 'bands kB', (Object.values(out.bands).join('').length / 1024).toFixed(0));
console.log('elev at places', chk);
