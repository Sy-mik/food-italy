// Rzeźba całego regionu dla makiety regionu (plansza „cały region w uproszczeniu” zamiast kafla miasta z działkami 3×3).
// Tylko kafle wysokości (Tilezen Terrain Tiles, kodowanie terrarium), bez OpenStreetMap: przy ok. 1 km na pole ląd i morze
// wynikają ze znaku wysokości, a wyspy obok (Korsyka) odcina granica `cut`.
// Siatka to kwadrat świata planszy (bok `side`), domyślnie północ w górę ekranu (wektor [-1, -1] w osiach świata), środek regionu w środku.
// Wynik: src/explainers/capitals/regions/data/<region>.relief.json; pliki .png kafli leżą w .geo-cache.
// Użycie: npm run region:relief [-- <region>] [--refresh]
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, '.geo-cache');
const outDir = join(root, 'src', 'explainers', 'capitals', 'regions', 'data');

/** center: [lat, lon] środka siatki; scale: pola na km; side: bok kwadratu w polach; cut: (lat, lon) → false poza regionem;
 *  unit: metry na jednostkę zapisu wysokości (domyślnie 2); north: północ w osiach świata (domyślnie [-1, -1], w górę ekranu);
 *  zoom: poziom kafli wysokości (domyślnie 9) */
const REGIONS = {
  sardegna: {
    center: [40.09, 9.03], scale: 1.2, side: 372,
    // Korsyka: wszystko na północ od Cieśniny Bonifacio (Punta Falcone 41.257, Lavezzi 41.33)
    cut: (lat) => lat < 41.31,
  },
  // Sycylia z Egadami, Ustiką i Wyspami Liparyjskimi; środek i bok dobrane tak, żeby obrócony kwadrat objął skrajne
  // przylądki i wyspy z zapasem na pas morza. Etna ma ponad 3300 m, więc wysokość zapisana co 3 m (`unit`).
  sicilia: {
    // widz od wschodu, od morza, jak na planszy Palermo (północ po prawej): Etna i Katania z przodu, Palermo po prawej
    center: [37.95, 14.37], scale: 1.2, side: 392, unit: 3, north: [1, -1],
    // Kalabria za Cieśniną Mesyńską: na południe od Punta Pezzo (38.231, 15.636) granica wzdłuż 15.60 (brzeg Mesyny
    // nie sięga dalej na wschód, Reggio leży na 15.64), dalej skośnie przez środek cieśniny obok Capo Peloro (38.268, 15.653),
    // a na północ od cieśniny 15.4 (Stromboli 15.21; wybrzeże Kalabrii przy Palmi już za nią). Pantelleria (11.95, 36.8)
    // i Malta (na południe od 36.3) odcięte.
    cut: (lat, lon) => lon < (lat < 38.23 ? 15.6 : lat < 38.29 ? 15.618 + (lat - 38.23) * 1.24 : 15.4) && (lat > 37.2 || lon > 12.3) && lat > 36.3,
  },
};
// Kalabria do mapy z papieru (prototypes/calabria-2d.html): bez cięcia, bo sąsiedzi (Basilicata, czubek Sycylii) mają
// zostać na mapie jako blade tło; granicę regionu rysuje dopiero generator mapy z granic ISTAT. Pollino ma 2267 m.
REGIONS.calabria = { center: [39.0, 16.3], scale: 1.2, side: 720, unit: 2, north: [0, -1], cut: () => true };
// Sycylia dwa razy gęściej (2,4 pola na km, pole ok. 415 m; docs/PLAN-SYCYLIA.md): ten sam środek, obrót i granica, bok
// dwa razy większy; kafle zoom 10 (piksel ok. 120 m), bo przy zoom 9 próbki pola tylko interpolowałyby te same piksele
REGIONS.sicilia2 = { ...REGIONS.sicilia, scale: 2.4, side: 784, zoom: 10 };

const args = process.argv.slice(2), refresh = args.includes('--refresh');
const id = args.find((a) => !a.startsWith('--')) ?? 'sardegna';
const R = REGIONS[id];
if (!R) throw new Error(`Nie ma regionu ${id}. Znane: ${Object.keys(REGIONS).join(', ')}`);

/* ---------- projekcja: (km na wschód, km na północ) → pole świata ---------- */
const NORTH = R.north ?? [-1, -1], nl = Math.hypot(...NORTH), nv = [NORTH[0] / nl, NORTH[1] / nl], ev = [-nv[1], nv[0]];
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((R.center[0] * Math.PI) / 180), C = R.side / 2;
const unproj = (x, y) => {
  const u = (x - C) / R.scale, v = (y - C) / R.scale;
  return [R.center[0] + (u * nv[0] + v * nv[1]) / KM_LAT, R.center[1] + (u * ev[0] + v * ev[1]) / KM_LON];
};

/* ---------- kafle wysokości (terrarium: m = R * 256 + G + B / 256 - 32768) ---------- */
function png(buf) {
  let o = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || (ct !== 2 && ct !== 6)) throw new Error('DEM: nieobsługiwany PNG'); }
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
  return { w, bpp, px };
}
// zoom 9: piksel ok. 230 m przy 40° szerokości, kilka próbek na pole (gęstsze siatki biorą zoom 10)
const Z = R.zoom ?? 9, tiles = new Map();
const mercX = (lon) => ((lon + 180) / 360) * 2 ** Z, mercY = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** Z;
const corners = [[0, 0], [R.side, 0], [0, R.side], [R.side, R.side]].map(([x, y]) => unproj(x, y));
const lat0 = Math.min(...corners.map((c) => c[0])), lat1 = Math.max(...corners.map((c) => c[0]));
const lon0 = Math.min(...corners.map((c) => c[1])), lon1 = Math.max(...corners.map((c) => c[1]));
mkdirSync(cache, { recursive: true });
for (let ty = Math.floor(mercY(lat1)); ty <= Math.floor(mercY(lat0)); ty++) for (let tx = Math.floor(mercX(lon0)); tx <= Math.floor(mercX(lon1)); tx++) {
  const f = join(cache, `terrarium-${Z}-${tx}-${ty}.png`);
  if (refresh || !existsSync(f)) {
    const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`);
    if (!res.ok) throw new Error(`DEM: HTTP ${res.status} dla kafla ${tx}/${ty}`);
    writeFileSync(f, Buffer.from(await res.arrayBuffer()));
  }
  tiles.set(`${tx}/${ty}`, png(readFileSync(f)));
}
const demPx = (gx, gy) => {
  const t = tiles.get(`${Math.floor(gx / 256)}/${Math.floor(gy / 256)}`); if (!t) return -100;
  const i = ((gy % 256) * t.w + (gx % 256)) * t.bpp;
  return t.px[i] * 256 + t.px[i + 1] + t.px[i + 2] / 256 - 32768;
};
const eleAt = (lat, lon) => {
  const fx = mercX(lon) * 256 - 0.5, fy = mercY(lat) * 256 - 0.5, x = Math.floor(fx), y = Math.floor(fy), a = fx - x, b = fy - y;
  return demPx(x, y) * (1 - a) * (1 - b) + demPx(x + 1, y) * a * (1 - b) + demPx(x, y + 1) * (1 - a) * b + demPx(x + 1, y + 1) * a * b;
};

/* ---------- siatka: średnia z 3 × 3 próbek na pole ---------- */
// ląd: wysokość w metrach (zapis co `unit` m, domyślnie 2, czyli do 2590 m); morze: głębokość w klasach 0..3 (do 20, 100, 500 m i głębiej)
const N = R.side, U = R.unit ?? 2, land = [], sea = [];
let peak = 0, peakAt = [0, 0], nLand = 0;
for (let y = 0; y < N; y++) {
  let rl = '', rs = '';
  for (let x = 0; x < N; x++) {
    let s = 0, inside = true;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const [la, lo] = unproj(x + (i + 0.5) / 3, y + (j + 0.5) / 3); s += eleAt(la, lo); }
    const m = s / 9, [la, lo] = unproj(x + 0.5, y + 0.5);
    inside = R.cut(la, lo);
    if (m > 0.5 && inside) {
      nLand++; if (m > peak) { peak = m; peakAt = [x, y]; }
      rl += Math.min(1295, Math.round(m / U)).toString(36).padStart(2, '0'); rs += '.';
    } else {
      rl += '00'; rs += !inside ? '3' : m > -20 ? '0' : m > -100 ? '1' : m > -500 ? '2' : '3';
    }
  }
  land.push(rl); sea.push(rs);
}

const out = {
  attribution: 'Elevation: Tilezen Terrain Tiles (EU-DEM from Copernicus data, SRTM courtesy of the U.S. Geological Survey, ETOPO1 from NOAA)',
  proj: { center: R.center, scale: R.scale, side: N, north: NORTH },
  ...(U !== 2 ? { unit: U } : {}),
  // wysokość lądu: dwa znaki w systemie 36 na pole, w jednostkach `unit` m (domyślnie 2; 00 = morze)
  ele: land,
  // '.' ląd, cyfra: klasa głębokości morza
  sea,
};
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, `${id}.relief.json`), JSON.stringify(out) + '\n');
console.log(`${id}: siatka ${N} × ${N}, pola lądu ${nLand}, najwyższe pole ${Math.round(peak)} m w (${peakAt.join(', ')}) = ${unproj(peakAt[0] + 0.5, peakAt[1] + 0.5).map((v) => v.toFixed(3)).join(', ')}.`);
