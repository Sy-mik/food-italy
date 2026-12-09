// Makieta regionu (pilot, ?region na planszy Cagliari): cała Sardynia w uproszczeniu zamiast kafla miasta z działkami 3×3.
// Północ w górę ekranu (wektor [-1, -1] w osiach świata), widz stoi na południu, więc Cagliari i Zatoka Aniołów są z przodu.
// Z danych: obrys wyspy i rzeźba z modelu wysokości (data/sardegna.relief.json, npm run region:relief, 1,2 pola na km,
// czyli pole to ok. 830 m), wyspy przybrzeżne, głębokość morza w czterech klasach; miejsca winietek z plot-geo.ts (PLOT_WHERE)
// i Cagliari ze współrzędnych Castello.
// Umowne: wygładzenie rzeźby (dwa przejścia średniej 3 × 3), przewyższenie (ok. 15 razy, krzywa z wykładnikiem 0,8, Gennargentu ma 30 voxeli), pokrycie terenu (pola na niskich
// równinach, makia na wzgórzach, granit i dęby korkowe w Gallurze, wapień na stromiznach Supramonte), drzewa i stada owiec.
// Winietki są w dużo większej skali niż teren, jak pionki na planszy: teren pod nimi jest wyrównany, budynki mają po kilka
// voxeli, polany wiejskich winietek otacza murek z kamienia. Ognisko pasterzy (porceddu) nie ma miejsca w źródle, więc stoi umownie w winietce Gavoi, obok chaty pasterza.
// Nuraghe Su Nuraxi w Barumini, flamingi i saliny Molentargius, łodzie i Castello to scenografia bez tagów.
// Wysokości: Tilezen Terrain Tiles (SRTM z USGS, EU-DEM z danych Copernicus, ETOPO1 z NOAA).
import { M, h3 } from '../materials';
import type { City, CityActors, Mat, World } from '../engine';
import { CAGLIARI } from '../cities/cagliari';
import { PLOT_WHERE } from '../plot-geo';
import relief from './data/sardegna.relief.json';

/* ---------- projekcja jak w scripts/build-region-relief.mjs ---------- */
const S = relief.proj.side, SC = relief.proj.scale, LAT0 = relief.proj.center[0], LON0 = relief.proj.center[1];
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((LAT0 * Math.PI) / 180), R2 = Math.SQRT1_2;
/** (długość, szerokość) → pole świata */
const proj = (lon: number, lat: number): [number, number] => {
  const dE = (lon - LON0) * KM_LON, dN = (lat - LAT0) * KM_LAT;
  return [Math.round(S / 2 + SC * R2 * (dE - dN)), Math.round(S / 2 - SC * R2 * (dE + dN))];
};
/** pole świata → (długość, szerokość) */
const unproj = (x: number, y: number): [number, number] => {
  const u = (x + 0.5 - S / 2) / SC, v = (y + 0.5 - S / 2) / SC;
  return [LON0 + ((u - v) * R2) / KM_LON, LAT0 - ((u + v) * R2) / KM_LAT];
};

/* ---------- dane: metry na lądzie, klasa głębokości morza ---------- */
const MET = new Float32Array(S * S), DEEP = new Uint8Array(S * S);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const c = relief.sea[y][x];
  if (c === '.') { MET[y * S + x] = parseInt(relief.ele[y].slice(x * 2, x * 2 + 2), 36) * 2; DEEP[y * S + x] = 255; }
  else DEEP[y * S + x] = +c;
}
const isLand = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && DEEP[y * S + x] === 255;
/** odległość od lądu (pola, metryka 8-sąsiedztwa): morze makiety to pas SEA_W pól wokół brzegu, dalej świat jest pusty */
const SEA_W = 16, DIST = new Uint8Array(S * S).fill(255);
{
  let q: number[] = [];
  for (let i = 0; i < S * S; i++) if (DEEP[i] === 255) { DIST[i] = 0; q.push(i); }
  for (let d = 1; d <= SEA_W && q.length; d++) {
    const nq: number[] = [];
    for (const i of q) { const x = i % S, y = (i / S) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue; const j = ny * S + nx; if (DIST[j] === 255) { DIST[j] = d; nq.push(j); } } }
    q = nq;
  }
}
/** pole morza makiety (w pasie przy brzegu); h3 rozmywa zewnętrzną krawędź pasa */
const isSea = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && DIST[y * S + x] > 0 && DIST[y * S + x] <= SEA_W - (h3(x, y, 31) < 0.5 ? 1 : 0);
/* ---------- wygładzona rzeźba: dwa przejścia średniej 3 × 3 po polach lądu (pole ma 830 m, pojedyncze piki szumią) ---------- */
const SM = Float32Array.from(MET);
for (let pass = 0; pass < 2; pass++) {
  const src = Float32Array.from(SM);
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    if (!isLand(x, y)) continue;
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isLand(x + dx, y + dy)) { s += src[(y + dy) * S + x + dx]; n++; }
    SM[y * S + x] = s / n;
  }
}
/** metry → voxele: najwyższe pole po wygładzeniu (Gennargentu) daje ok. 30 */
const PEAK = SM.reduce((a, b) => Math.max(a, b), 0);
const vox = (m: number) => Math.max(1, Math.round(30 * Math.pow(m / PEAK, 0.8)));

/* ---------- winietki: środek, promień wyrównanego terenu, wysokość (0 = z terenu) ---------- */
const W_ = PLOT_WHERE.cagliari;
interface Vig { id: string; c: [number, number]; r: number; g: number }
const CASTELLO = proj(9.115, 39.222);
const VIG: Vig[] = [
  // miasto leży na brzegu, więc środek winietki jest odsunięty w głąb lądu (na północ), Castello stoi przy jej przednim brzegu
  { id: 'city', c: [CASTELLO[0] - 5, CASTELLO[1] - 5], r: 13, g: 1 },
  { id: 'cabras', c: proj(W_.cabras[0], W_.cabras[1]), r: 10, g: 1 },
  { id: 'barbagia', c: proj(W_.barbagia[0], W_.barbagia[1]), r: 10, g: 0 },
  { id: 'gavoi', c: proj(W_.gavoi[0], W_.gavoi[1]), r: 11, g: 0 },
  { id: 'ogliastra', c: proj(W_.ogliastra[0], W_.ogliastra[1]), r: 10, g: 0 },
  { id: 'gallura', c: proj(W_.gallura[0], W_.gallura[1]), r: 11, g: 0 },
];
const NURAGHE = proj(8.99, 39.705), MOLENTARGIUS = proj(9.16, 39.232);

/* ---------- wysokość pól: model terenu, plaże na poziomie 0, wyrównane winietki ---------- */
const H = new Int16Array(S * S);
const seaNear = (x: number, y: number) => !isLand(x + 1, y) || !isLand(x - 1, y) || !isLand(x, y + 1) || !isLand(x, y - 1);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const i = y * S + x;
  H[i] = !isLand(x, y) ? -1 : MET[i] < 12 && seaNear(x, y) ? 0 : vox(SM[i]);
}
for (const v of VIG) {
  const [cx, cy] = v.c;
  if (!v.g) v.g = Math.max(1, H[cy * S + cx]);
  for (let y = cy - v.r - 4; y <= cy + v.r + 4; y++) for (let x = cx - v.r - 4; x <= cx + v.r + 4; x++) {
    if (!isLand(x, y)) continue;
    const d = Math.hypot(x - cx, y - cy), i = y * S + x;
    if (d <= v.r) H[i] = v.g;
    else if (d <= v.r + 4) { const k = (d - v.r) / 4; H[i] = Math.round(v.g * (1 - k) + H[i] * k); }
  }
}
const hAt = (x: number, y: number) => (x >= 0 && y >= 0 && x < S && y < S ? H[y * S + x] : -1);
const inVig = (x: number, y: number, m = 1) => VIG.some((v) => Math.hypot(x - v.c[0], y - v.c[1]) <= v.r + m);

type Put = (x: number, y: number, z: number, m: Mat) => void;
/** dom: ściany z oknami od frontu (+x, +y), dach z dachówki ze szczytem albo płaski taras; `g`: poziom terenu */
function house(put: Put, x0: number, y0: number, wx: number, wy: number, h: number, g: number, wall: Mat, roof: 'tile' | 'flat' | 'reed' = 'tile') {
  for (let y = y0; y < y0 + wy; y++) for (let x = x0; x < x0 + wx; x++) {
    const front = x === x0 + wx - 1 || y === y0 + wy - 1, side = front || x === x0 || y === y0;
    for (let z = 1; z <= h; z++) set3(put, x, y, g + z, side && z >= 2 && (z - 2) % 3 === 0 && (x + y) % 2 === 0 ? (h3(x, y, z) < 0.5 ? 'winL' : 'winD') : front && z === 1 && h3(x, y, 4) < 0.3 ? 'door' : wall);
    const top: Mat = roof === 'flat' ? (h3(x, y, 9) < 0.5 ? 'terrF' : 'terrF2') : roof === 'reed' ? 'caReed' : (x + y) & 1 ? 'terra' : 'terra2';
    put(x, y, g + h + 1, top);
    if (roof !== 'flat' && Math.min(wx, wy) >= 3 && (wx >= wy ? y > y0 && y < y0 + wy - 1 : x > x0 && x < x0 + wx - 1)) put(x, y, g + h + 2, top);
  }
}
const set3 = (put: Put, x: number, y: number, z: number, m: Mat) => put(x, y, z, m);
const disc = (put: Put, cx: number, cy: number, r: number, z: number, m: Mat | ((x: number, y: number) => Mat)) => {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, y - cy) <= r) put(x, y, z, typeof m === 'function' ? m(x, y) : m);
};

function build(w: World): CityActors {
  const { T, tag, set, field, chimney, person, seed, rnd } = w;
  seed(41);

  /* ---------- morze: pas przy brzegu ---------- */
  const SEA: Mat[] = ['seaS', 'sea1', 'sea3', 'sea2'];
  const open = (x: number, y: number) => !isSea(x, y) && !isLand(x, y);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!isSea(x, y)) continue;
    const d = DEEP[y * S + x];
    set(x, y, -1, d === 0 && h3(x, y, 2) < 0.5 ? 'seaS' : d === 1 && h3(x, y, 3) < 0.3 ? 'seaS' : SEA[d]);
    if (open(x + 1, y) || open(x - 1, y) || open(x, y + 1) || open(x, y - 1)) for (let z = -2; z >= -8; z--) set(x, y, z, z >= -4 ? 'sea2' : z === -8 ? 'rock' : 'sand2');
  }

  /* ---------- ląd ---------- */
  const rockOf = (x: number, y: number, z: number, gran: boolean, lime: boolean): Mat =>
    gran ? (h3(x, y, z) < 0.5 ? 'caGran' : 'caGran2') : lime ? (h3(x, y, z) < 0.6 ? 'caLime' : 'caLime2') : h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2';
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!isLand(x, y)) continue;
    const h = H[y * S + x], m = SM[y * S + x], [lon, lat] = unproj(x, y);
    const gran = lat > 40.72 && lon > 8.95, lime = lat > 40.05 && lat < 40.38 && lon > 9.4, plain = m < 140 && lat < 39.9 && lat > 39.25;
    const low = Math.min(h, hAt(x + 1, y), hAt(x - 1, y), hAt(x, y + 1), hAt(x, y - 1));
    const steep = Math.max(h - hAt(x + 1, y), h - hAt(x - 1, y), h - hAt(x, y + 1), h - hAt(x, y - 1));
    // plamy w skali kilku pól (spokojniejsze niż szum pojedynczych pól) i drobny szum w środku plamy
    const k = h3(x, y, 5), p = h3(x >> 2, y >> 2, 6) * 0.7 + k * 0.3;
    let top: Mat;
    if (h === 0) top = h3(x, y, 1) < 0.5 ? 'sand' : 'sand2';
    else if (steep >= 4) top = rockOf(x, y, h, gran, lime);
    else if (m > 1250) top = k < 0.45 ? 'siRock' : k < 0.85 ? 'mtScrub' : 'siRock2';
    else if (gran && p < 0.22) top = k < 0.6 ? 'caGran' : 'caGran2';
    else if (lime && p < 0.3) top = k < 0.6 ? 'caLime' : 'caLime2';
    else if (plain) { const f = h3(Math.floor(x / 4), Math.floor(y / 3), 7); top = f < 0.4 ? (k < 0.5 ? 'baWheat' : 'baWheat2') : f < 0.55 ? 'soil2' : f < 0.75 ? (k < 0.5 ? 'olive1' : 'grass2') : 'grass1'; }
    else if (m < 380) top = p < 0.45 ? (k < 0.5 ? 'grass2' : 'grass3') : p < 0.8 ? (k < 0.6 ? 'scrub1' : 'grass2') : k < 0.7 ? 'scrub2' : 'broom';
    else top = p < 0.45 ? (k < 0.6 ? 'scrub1' : 'mtScrub') : p < 0.85 ? (k < 0.6 ? 'mtScrub' : 'scrub2') : k < 0.6 ? 'grass3' : 'broom';
    set(x, y, h, top);
    // zbocza: warstwa tuż pod wierzchem ma kolor powierzchni (stopnie terenu nie robią brązowych pasów), niżej skała
    for (let z = Math.max(-1, low); z < h; z++) set(x, y, z, z <= 0 ? 'sand2' : z === h - 1 && steep <= 2 ? top : z < h - 2 || steep >= 4 ? rockOf(x, y, z, gran, lime) : 'soil');
    // drzewa: dęby korkowe w Gallurze, dęby ostrolistne na zboczach, gaje oliwne na równinach
    const t = h3(x, y, 9);
    if (h >= 1 && steep < 2 && m < 1250 && !inVig(x, y, 2)) {
      let tr: Mat | 0 = 0, cr: Mat = 'mtOak';
      if (gran && t < 0.09) { tr = 'caCork'; cr = 'caCorkL'; }
      else if (!plain && m > 380 && t < 0.06 + 0.06 * p) { tr = 'trunk'; cr = t < 0.05 ? 'mtOak' : 'mtOak2'; }
      else if (plain && top === 'olive1' && t < 0.3) { tr = 'trunk'; cr = 'olive2'; }
      if (tr) { set(x, y, h + 1, tr); set(x, y, h + 2, cr); }
    }
  }
  // stada owiec na pastwiskach środka wyspy
  for (let k = 0; k < 30; k++) {
    const [fx, fy] = proj(8.7 + rnd() * 0.9, 39.9 + rnd() * 0.75);
    if (!isLand(fx, fy) || inVig(fx, fy, 3) || SM[fy * S + fx] > 1100) continue;
    for (let j = 0; j < 6; j++) { const sx = fx + ((rnd() * 5) | 0) - 2, sy = fy + ((rnd() * 5) | 0) - 2; if (isLand(sx, sy) && !inVig(sx, sy, 2)) set(sx, sy, hAt(sx, sy) + 1, 'mtSheep'); }
  }
  // nuraghe Su Nuraxi w Barumini: ścięta kamienna wieża z niższymi basztami (scenografia)
  {
    const [nx, ny] = NURAGHE, g = hAt(nx, ny);
    const tower = (cx: number, cy: number, r: number, hh: number) => { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y); if (d > r) continue; for (let z = 1; z <= hh - (d > r - 0.8 ? 0 : 0); z++) set(cx + x, cy + y, g + z, h3(cx + x, cy + y, z) < 0.5 ? 'cbCa' : 'cbCa2'); } };
    tower(nx, ny, 2.2, 7);
    for (const [dx, dy] of [[2, 2], [-2, 2], [2, -2]]) tower(nx + dx, ny + dy, 1.2, 4);
  }

  /* ---------- winietki ---------- */
  interface VPut extends Put { man(x: number, y: number, z: number, coat?: string): void; smoke(x: number, y: number, z: number): void }
  /** winietka jako pole silnika (podpis nad nią), budowana we współrzędnych świata */
  function vignette(id: string, tagId: number, fn: (v: Vig, put: VPut) => void) {
    const v = VIG.find((q) => q.id === id)!, x0 = v.c[0] - v.r, y0 = v.c[1] - v.r, n = v.r * 2 + 1;
    // w polu silnik liczy współrzędne od jego rogu, a winietki piszemy we współrzędnych świata
    const put = ((x: number, y: number, z: number, m: Mat) => set(x - x0, y - y0, z, m)) as VPut;
    put.man = (x, y, z, coat) => person(x - x0, y - y0, z, coat);
    put.smoke = (x, y, z) => chimney(x - x0, y - y0, z, true);
    field(x0, y0, n, n, tagId, () => 0, () => fn(v, put));
  }
  /** polana winietki z murkiem z kamienia na obwodzie (tanca), z przerwą od strony widza */
  function clearing(v: Vig, put: Put, ground: (x: number, y: number) => Mat, wall: Mat[] = ['cbCa', 'cbCa2']) {
    const [cx, cy] = v.c;
    for (let y = cy - v.r; y <= cy + v.r; y++) for (let x = cx - v.r; x <= cx + v.r; x++) {
      if (!isLand(x, y)) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d <= v.r - 1.5) put(x, y, v.g, ground(x, y));
      else if (d <= v.r - 0.5 && !(x - cx > 3 && y - cy > 3 && Math.abs(x - cx - (y - cy)) <= 2)) put(x, y, v.g + 1, wall[(h3(x, y, 3) * wall.length) | 0]);
    }
  }
  const meadow = (x: number, y: number): Mat => { const k = h3(x, y, 17); return k < 0.45 ? 'grass1' : k < 0.85 ? 'grass2' : k < 0.95 ? 'grass3' : 'flowW'; };
  const yard = (x: number, y: number): Mat => (h3(x, y, 18) < 0.5 ? 'aia' : 'dust');

  /* Cagliari: Castello na wzgórzu, Marina i Villanova, port z promem, saliny Molentargius z flamingami */
  {
    const v = VIG[0], g = v.g, [kx, ky] = CASTELLO;
    tag(0);
    // miasto ma trzy miejsca, więc żadne nie daje mu nazwy: podpis „Cagliari” stawiamy osobno (nad wzgórzem Castello)
    w.caption(kx - 8, ky - 8, 17, 17, 'Cagliari');
    const along = (x: number, y: number) => (x - kx + (y - ky)) * R2, across = (x: number, y: number) => (x - kx - (y - ky)) * R2;
    const inCas = (x: number, y: number) => Math.hypot(along(x, y) / 6.5, across(x, y) / 3.6) <= 1;
    const CZ = g + 5;
    for (let y = ky - 8; y <= ky + 8; y++) for (let x = kx - 8; x <= kx + 8; x++) if (inCas(x, y) && isLand(x, y)) {
      for (let z = g + 1; z <= CZ; z++) set(x, y, z, z === CZ - 1 && (x + y) % 2 === 0 ? 'caLime3' : h3(x, y, z) < 0.5 ? 'caLime' : 'caLime2');
      set(x, y, CZ + 1, Math.hypot(along(x, y) / 6.5, across(x, y) / 3.6) > 0.8 ? 'caLime3' : (h3(x, y, 4) < 0.5 ? 'cobble' : 'paveL'));
    }
    // na płaskowyżu: kamienice, katedra z kopułą i dzwonnicą, dwie białe wieże pizańskie
    for (const [hx, hy, hw, hd, hh] of [[kx - 4, ky - 3, 2, 3, 3], [kx - 2, ky - 5, 3, 2, 2], [kx + 1, ky - 1, 2, 2, 3], [kx - 1, ky + 2, 2, 2, 2]]) house(set, hx, hy, hw, hd, hh, CZ + 1, h3(hx, hy, 1) < 0.5 ? 'palO' : 'napW', 'tile');
    house(set, kx - 1, ky - 1, 2, 3, 4, CZ + 1, 'caLime3', 'flat');
    disc(set, kx + 0.5, ky + 0.5, 1.2, CZ + 6, 'domeL'); set(kx, ky, CZ + 7, 'domeL');
    for (let z = CZ + 2; z <= CZ + 9; z++) set(kx - 1, ky - 1, z, 'caLime3');
    set(kx - 1, ky - 1, CZ + 10, 'terra');
    for (const [tx, ty] of [[kx + 4, ky + 3], [kx - 5, ky - 4]]) { for (let z = CZ + 1; z <= CZ + 7; z++) { set(tx, ty, z, z % 3 === 0 ? 'caLime2' : 'caLime3'); set(tx + 1, ty, z, 'caLime3'); } set(tx, ty, CZ + 8, 'caLime2'); }
    // Marina, Stampace, Villanova: kamienice w kolorach pastelowych dookoła wzgórza
    const WALLS: Mat[] = ['palP', 'palO', 'palT1', 'napW', 'siTurq', 'caLime3', 'palT2'];
    const [cx, cy] = v.c;
    const busy = new Set<number>();
    const free = (x0: number, y0: number, wx: number, wy: number) => { for (let y = y0; y < y0 + wy; y++) for (let x = x0; x < x0 + wx; x++) if (busy.has(y * S + x) || inCas(x, y) || !isLand(x, y) || hAt(x, y) !== g) return false; return true; };
    const take = (x0: number, y0: number, wx: number, wy: number) => { for (let y = y0; y < y0 + wy; y++) for (let x = x0; x < x0 + wx; x++) busy.add(y * S + x); };
    // trzy miejsca z jedzeniem: hala targowa San Benedetto na północny wschód od Castello, w Villanovie (na wschód) trattoria i pasticceria
    tag(T.mercato);
    { const mx = kx + 1, my = ky - 9; take(mx - 1, my - 1, 7, 6);
      house(set, mx, my, 5, 3, 3, g, 'stoneL', 'flat');
      for (let x = mx; x < mx + 5; x++) { set(x, my + 3, g + 1, (x & 1) ? 'fishS' : 'caArs'); set(x, my + 3, g + 2, (x & 1) ? 'awnB' : 'awnW'); }
      set(mx + 5, my + 1, g + 1, 'wood'); set(mx + 5, my + 1, g + 2, 'caFreg'); set(mx + 5, my + 2, g + 1, 'fishS'); }
    tag(T.trattoria);
    { const tx = kx + 5, ty = ky - 5; take(tx - 1, ty - 1, 5, 6);
      house(set, tx, ty, 3, 3, 3, g, 'palO');
      for (let y = ty; y < ty + 3; y++) set(tx + 3, y, g + 3, 'awnR');
      set(tx + 3, ty + 1, g + 1, 'wood'); set(tx + 3, ty + 1, g + 2, 'caMal'); set(tx + 3, ty + 3, g + 1, 'wood'); set(tx + 3, ty + 3, g + 2, 'caMal'); }
    tag(T.pasticceria);
    { const px = kx + 6, py = ky - 1; take(px - 1, py - 1, 5, 5);
      house(set, px, py, 2, 3, 4, g, 'palP');
      for (let y = py; y < py + 3; y++) { set(px + 2, y, g + 1, y & 1 ? 'caPard' : 'caPard2'); set(px + 2, y, g + 3, 'awnG'); } }
    tag(0);
    // kwartały 2 × 2 co 3 pola (uliczki szerokości jednego pola), wyższe bliżej Castello
    for (let y = cy - v.r; y <= cy + v.r; y += 3) for (let x = cx - v.r; x <= cx + v.r; x += 3) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > v.r - 0.5 || h3(x, y, 8) < 0.08 || !free(x, y, 2, 2)) continue;
      take(x, y, 2, 2);
      const near = Math.max(0, 1 - Math.hypot(x - kx, y - ky) / 12);
      house(set, x, y, 2, 2, 2 + Math.round(h3(x, y, 6) * 2 + near * 3), g, WALLS[(h3(x, y, 7) * WALLS.length) | 0], h3(x, y, 9) < 0.55 ? 'flat' : 'tile');
    }
    // port: dwa mola z nabrzeża Mariny w morze i prom
    for (const [ox, oy] of [[kx + 1, ky + 3], [kx + 5, ky + 1]]) {
      let x = ox, y = oy;
      while (isLand(x, y) && y < ky + 12) { x++; y++; }
      for (let k = 0; k < 5; k++, x++, y++) { set(x, y, 0, 'stoneL'); set(x + 1, y, 0, 'stoneL'); }
    }
    { let fx = kx + 2, fy = ky + 7; while (isLand(fx, fy) && fx < kx + 20) { fx++; fy++; } fx += 2; for (let k = 0; k < 5; k++) { set(fx + k, fy, 0, 'boatW'); set(fx + k, fy + 1, 0, 'boatW'); set(fx + k, fy, 1, k === 2 ? 'boatB' : 'boatW'); } set(fx + 2, fy, 2, 'boatW'); set(fx + 3, fy, 2, 'boatR'); }
    // saliny Molentargius na wschód od miasta, z flamingami
    const [sx, sy] = MOLENTARGIUS;
    for (let y = sy - 3; y <= sy + 3; y++) for (let x = sx - 4; x <= sx + 4; x++) {
      if (!isLand(x, y) || hAt(x, y) > 2) continue;
      set(x, y, hAt(x, y), (x % 3 === 0 || y % 3 === 0) ? 'saltW' : 'saltP');
      if (h3(x, y, 12) < 0.12) { set(x, y, hAt(x, y) + 1, 'caFlam2'); set(x, y, hAt(x, y) + 2, 'caFlam'); }
    }
  }

  /* Cabras: brzeg prawdziwej laguny (pola wody z modelu), trzcina, chata rybaków, łodzie z trzciny, suszarnie bottargi */
  vignette('cabras', T.cabras, (v, put) => {
    const [cx, cy] = v.c, g = v.g;
    for (let y = cy - v.r; y <= cy + v.r; y++) for (let x = cx - v.r; x <= cx + v.r; x++) {
      if (Math.hypot(x - cx, y - cy) > v.r) continue;
      if (isLand(x, y)) { put(x, y, g, seaNear(x, y) ? 'sand' : meadow(x, y)); if (seaNear(x, y) && h3(x, y, 2) < 0.55) { put(x, y, g + 1, 'caReed'); if (h3(x, y, 3) < 0.4) put(x, y, g + 2, 'caReed'); } }
      else if (h3(x, y, 4) < 0.04) { put(x, y, 0, 'caReed'); put(x + 1, y, 0, 'caReed'); put(x + 2, y, 0, 'caReed'); }
    }
    // chata (su barracu): ściany z trzciny na kamiennej podmurówce, dach z trzciny
    const hx = cx + 1, hy = cy - 4;
    for (let y = hy; y < hy + 4; y++) for (let x = hx; x < hx + 4; x++) {
      for (let z = 1; z <= 3; z++) put(x, y, g + z, z === 1 ? 'cbCa' : x === hx + 3 && y === hy + 1 && z === 2 ? 'door' : 'caReed');
      put(x, y, g + 4, 'caReed'); if (x > hx && x < hx + 3) put(x, y, g + 5, 'caReed');
    }
    // suszarnie: słupy, poprzeczki i bursztynowe płaty bottargi
    for (const [rx, ry] of [[cx + 5, cy - 1], [cx + 2, cy + 3]]) {
      for (const y of [ry, ry + 4]) for (let z = 1; z <= 4; z++) put(rx, y, g + z, 'wood');
      for (let y = ry; y <= ry + 4; y++) { put(rx, y, g + 5, 'wood2'); if (y > ry && y < ry + 4) { put(rx, y, g + 4, y & 1 ? 'caBott' : 'caBott2'); put(rx, y, g + 3, 'caBott2'); } }
    }
    put(cx + 6, cy + 2, g + 1, 'fishS'); put(cx + 7, cy + 2, g + 1, 'fishS');
    put.man(cx + 4, cy + 1, g + 1, 'cBlue'); put.man(cx + 7, cy + 4, g + 1, 'cGrey');
  });

  /* Barbagia (Nuoro): piekarnia z piecem chlebowym i stosy pane carasau na koszach z asfodelu */
  vignette('barbagia', T.barbagia, (v, put) => {
    const [cx, cy] = v.c, g = v.g;
    clearing(v, put, (x, y) => (Math.hypot(x - cx - 2, y - cy - 2) < 4.5 ? yard(x, y) : meadow(x, y)));
    house(put, cx - 5, cy - 5, 5, 4, 4, g, 'cbSt', 'tile');
    put(cx - 4, cy - 5, g + 6, 'chim'); put(cx - 4, cy - 5, g + 7, 'chimT'); put.smoke(cx - 4, cy - 5, g + 8);
    // piec chlebowy: kopuła z kamienia z ogniem w otworze
    disc(put, cx - 4, cy + 1, 1.6, g + 1, 'cbCa'); disc(put, cx - 4, cy + 1, 1.6, g + 2, 'cbCa'); disc(put, cx - 4, cy + 1, 1, g + 3, 'cbCa2');
    put(cx - 3, cy + 2, g + 1, 'fire'); put.smoke(cx - 4, cy + 1, g + 4);
    // stosy krążków carasau i stół z ciastem
    for (const [sx, sy, n] of [[cx + 2, cy - 1, 5], [cx + 4, cy + 1, 4], [cx + 1, cy + 3, 6], [cx + 4, cy + 4, 3], [cx - 1, cy + 5, 4]]) {
      put(sx, sy, g + 1, 'caReed');
      for (let z = 2; z <= n; z++) put(sx, sy, g + z, z & 1 ? 'caCar' : 'caCar2');
    }
    for (let y = cy - 1; y <= cy; y++) { put(cx - 1, y, g + 1, 'wood'); put(cx - 1, y, g + 2, 'mtDough'); }
    put.man(cx, cy + 1, g + 1, 'cWhite'); put.man(cx + 3, cy + 3, g + 1, 'cRed');
  });

  /* Gavoi: pinnetta pasterzy, półki z fiore sardo, stado owiec; obok ognisko z porceddu (tag pastori, miejsce umowne) */
  vignette('gavoi', T.gavoi, (v, put) => {
    const [cx, cy] = v.c, g = v.g;
    clearing(v, put, meadow);
    const px = cx - 4, py = cy - 4;
    for (let y = py - 3; y <= py + 3; y++) for (let x = px - 3; x <= px + 3; x++) {
      const d = Math.hypot(x - px, y - py);
      if (d > 3) continue;
      for (let z = 1; z <= 3; z++) put(x, y, g + z, d > 2.2 ? (x === px + 3 && y === py && z <= 2 ? 'door' : h3(x, y, z) < 0.5 ? 'cbCa' : 'cbCa2') : 'hutIn');
      // dach stożkowy z drewna i trzciny
      for (let k = 0; k <= 3; k++) if (d <= 3 - k * 0.9) put(x, y, g + 4 + k, k & 1 ? 'wood' : 'caReed');
    }
    // półki z kołami sera pod daszkiem
    for (let y = cy - 1; y <= cy + 2; y++) { put(cx, y, g + 1, 'wood'); put(cx, y, g + 2, y & 1 ? 'caFiore' : 'caFiore2'); put(cx, y, g + 3, 'wood'); put(cx, y, g + 4, y & 1 ? 'caFiore2' : 'caFiore'); put(cx, y, g + 5, 'wood2'); }
    // stado owiec rasy sardyńskiej
    for (let k = 0; k < 22; k++) { const a = rnd() * Math.PI * 2, r = 2 + rnd() * 5, x = Math.round(cx - 3 + Math.cos(a) * r), y = Math.round(cy + 4 + Math.sin(a) * r * 0.7); if (isLand(x, y) && Math.hypot(x - cx, y - cy) < v.r - 2) put(x, y, g + 1, h3(x, y, 1) < 0.1 ? 'mtGoat' : 'mtSheep'); }
    put.man(cx + 1, cy - 3, g + 1, 'cGrey');
    // ognisko pasterzy: dwa prosięta na rożnach, krzaki mirtu
    w.tag(T.pastori);
    const fx = cx + 5, fy = cy + 3;
    put(fx, fy, g + 1, 'fire'); put(fx + 1, fy, g + 1, 'fire'); put(fx, fy + 1, g + 1, 'fire'); put.smoke(fx, fy, g + 3);
    for (const y of [fy - 1, fy + 2]) { put(fx, y, g + 1, 'wood'); put(fx, y, g + 2, 'wood'); put(fx, y, g + 3, 'wood'); }
    for (let y = fy - 1; y <= fy + 2; y++) put(fx, y, g + 4, 'wood2');
    put(fx, fy, g + 3, 'pig1'); put(fx, fy + 1, g + 3, 'pig2');
    for (const [x, y] of [[fx + 3, fy - 2], [fx + 3, fy + 2], [fx - 2, fy + 3]]) { put(x, y, g + 1, 'caMyrt'); put(x, y, g + 2, 'caMyrt'); put(x + 1, y, g + 1, 'caMyrt'); }
    put.man(fx + 2, fy, g + 1, 'cGrey');
    w.tag(T.gavoi);
  });

  /* Ogliastra (Lanusei): dom, pergola z winoroślą, stół z culurgiones, patelnia seadas z miodem, grządka mięty */
  vignette('ogliastra', T.ogliastra, (v, put) => {
    const [cx, cy] = v.c, g = v.g;
    clearing(v, put, (x, y) => (x > cx + 3 && y < cy - 1 ? (y % 2 ? 'caMint' : 'soil') : Math.hypot(x - cx - 1, y - cy - 1) < 4 ? yard(x, y) : meadow(x, y)));
    house(put, cx - 6, cy - 5, 5, 4, 4, g, 'cbSt3', 'tile');
    put(cx - 5, cy - 4, g + 7, 'chim'); put(cx - 5, cy - 4, g + 8, 'chimT');
    for (const [x, y] of [[cx - 1, cy - 1], [cx + 3, cy - 1], [cx - 1, cy + 3], [cx + 3, cy + 3]]) for (let z = 1; z <= 4; z++) put(x, y, g + z, 'wood');
    for (let y = cy - 1; y <= cy + 3; y++) for (let x = cx - 1; x <= cx + 3; x++) if (h3(x, y, 3) < 0.75) put(x, y, g + 5, h3(x, y, 4) < 0.5 ? 'vine1' : 'vine2');
    for (let y = cy; y <= cy + 2; y++) for (let x = cx; x <= cx + 2; x++) { put(x, y, g + 1, 'wood2'); put(x, y, g + 2, x === cx + 2 && y === cy + 2 ? 'iron' : 'caCul'); }
    put(cx + 2, cy + 2, g + 3, 'caSea'); put(cx + 5, cy + 1, g + 1, 'wood'); put(cx + 5, cy + 1, g + 2, 'caHoney');
    put.man(cx + 1, cy + 4, g + 1, 'cRed'); put.man(cx + 4, cy + 2, g + 1, 'cBlue'); put.man(cx - 2, cy + 1, g + 1, 'cWhite');
  });

  /* Gallura (Tempio): stazzo z granitu, dęby korkowe z ogołoconymi pniami, głazy, stół weselny z zuppa gallurese */
  vignette('gallura', T.gallura, (v, put) => {
    const [cx, cy] = v.c, g = v.g;
    clearing(v, put, meadow, ['caGran', 'caGran2']);
    house(put, cx - 6, cy - 5, 6, 4, 3, g, 'caGran', 'tile');
    put(cx - 2, cy - 4, g + 6, 'chim'); put(cx - 2, cy - 4, g + 7, 'chimT'); put.smoke(cx - 2, cy - 4, g + 8);
    for (const [bx, by, r] of [[cx + 4, cy - 6, 2], [cx - 7, cy + 3, 1.6], [cx + 7, cy + 3, 1.3]]) for (let y = Math.floor(by - r); y <= by + r; y++) for (let x = Math.floor(bx - r); x <= bx + r; x++) {
      const d = Math.hypot(x - bx, y - by); if (d > r) continue;
      for (let z = 1; z <= Math.round(1 + (r - d) * 1.8); z++) put(x, y, g + z, h3(x, y, z) < 0.5 ? 'caGran' : 'caGran2');
    }
    for (const [tx, ty] of [[cx + 2, cy - 4], [cx - 4, cy + 5], [cx + 6, cy - 1], [cx - 8, cy - 1]]) {
      for (let z = 1; z <= 3; z++) put(tx, ty, g + z, z === 1 ? 'caCork' : z === 2 ? 'caCork' : 'trunk');
      for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) { const d = Math.hypot(x - tx, y - ty); if (d <= 2.2) put(x, y, g + 4, 'caCorkL'); if (d <= 1.3) put(x, y, g + 5, 'caCorkL'); }
    }
    // stół weselny: długi, z blachami zuppa gallurese, goście po obu stronach
    for (let y = cy; y <= cy + 6; y++) { put(cx + 1, y, g + 1, 'wood2'); put(cx + 1, y, g + 2, y % 2 ? 'caZup' : 'caZup2'); }
    for (let y = cy; y <= cy + 6; y += 2) { put.man(cx + 2, y, g + 1); if (y < cy + 6) put.man(cx, y + 1, g + 1); }
  });

  /* ---------- noc: ciepłe światło w każdej winietce i nad Castello ---------- */
  for (const v of VIG) w.light({ x: v.c[0], y: v.c[1], z: v.g + 4, r: v.id === 'city' ? 16 : 9, c: [1, 0.8, 0.45], p: 0.9 });
  w.light({ x: CASTELLO[0], y: CASTELLO[1], z: 14, r: 10, c: [1, 0.85, 0.55], p: 0.7 });

  /* ---------- ruch: łodzie na Zatoce Aniołów ---------- */
  const [bx, by] = CASTELLO;
  const route = (t: number, k: number) => { const p = (t * 0.02 + k * 0.37) % 1; return [bx + 10 + Math.round(8 * Math.sin(p * 6.28)), by + 12 + Math.round(6 * Math.cos(p * 6.28)) + k * 4]; };
  return {
    actors(t) {
      const a: number[] = [];
      for (let k = 0; k < 3; k++) { const [x, y] = route(t, k); if (!isSea(x, y) || !isSea(x + 1, y)) continue; a.push(x, y, 0, M.boatW, x + 1, y, 0, M.boatW, x, y, 1, M.boatR); }
      return a;
    },
  };
}

export const SARDEGNA: City = {
  ...CAGLIARI,
  label: 'SARDEGNA',
  lede: 'All of Sardinia in one model, simplified: the relief comes from an elevation model, and the places on it are drawn much larger than they really are. Cagliari is at the front, on the southern coast. The places in the countryside stand where they really are; the shepherds’ fire and the three places inside Cagliari are placed by eye.',
  alt: 'Isometric pixel-art model of the whole island of Sardinia seen from the south, with the sea around it. Mountains rise in the centre and east, granite and cork oaks in the north. Oversized scenes stand on the island: Cagliari with its walled hill, towers and port at the front, a lagoon shore with a reed hut and drying racks on the west coast, a bakery with stacks of flat bread and a round stone shepherd’s hut with sheep and a fire with suckling pigs in the mountains, a table under a pergola in the east and a granite farmhouse with a wedding table in the north.',
  north: [-1, -1],
  world: undefined,
  build,
};
/** geometria świata makiety: kwadrat bez działek, początek budowania w rogu świata */
export const SARDEGNA_GEO = { side: S, origin: 0, plots: false, top: 76, zmax: 50 };
