// Makieta regionu (?region na planszy Palermo): cała Sycylia w uproszczeniu zamiast kafla miasta z działkami 3×3, jak
// pilot Sardynii (sardegna.ts). Widz stoi na wschodzie, na Morzu Jońskim, jak na planszy Palermo (północ to wektor [1, -1]
// w osiach świata, w prawo ekranu): Etna, Katania i Acireale z przodu, Modica i Ragusa po lewej, Palermo, Mondello
// i Wyspy Liparyjskie po prawej, Trapani i Marsala w głębi. Od południa Palermo chowało się za górami, a od północy
// Etna stała z tyłu.
// Z danych: obrys wyspy i rzeźba z modelu wysokości (data/sicilia.relief.json, npm run region:relief -- sicilia, 1,2 pola
// na km, czyli pole to ok. 830 m, wysokość zapisana co 3 m), Egady, Ustica i Wyspy Liparyjskie, głębokość morza w czterech
// klasach; miejsca winietek z plot-geo.ts (PLOT_WHERE.palermo), Palermo ze współrzędnych starego miasta.
// Umowne: wygładzenie rzeźby (jedno przejście średniej 3 × 3, żeby stożek Etny został ostry), przewyższenie (Etna ma 58
// voxeli, krzywa z wykładnikiem 0,9), pokrycie terenu (lawa i śnieg na Etnie, gaje cytrusowe na Równinie Katańskiej i w
// Conca d'Oro, złote pola pszenicy w głębi wyspy, winnice na zachodzie, murki z kamienia na płaskowyżu Iblei, lasy na
// Nebrodi i Madonie, szklarnie koło Vittorii). Winietki są w dużo większej skali niż teren, jak pionki: teren pod nimi jest
// wyrównany (poza Bronte, gdzie pistacje rosną na samym zboczu Etny), budynki mają po kilka voxeli. Winietki nadmorskie
// mają środek odsunięty w głąb lądu, a Salina jest powiększona (wyspa jest mniejsza niż jedna winietka).
// Wysokości: Tilezen Terrain Tiles (SRTM z USGS, EU-DEM z danych Copernicus, ETOPO1 z NOAA).
// Cała praca dzieje się dopiero w sicilia() (wołanej z regions/index.ts), żeby sam import modułu nic nie liczył.
import { M, h3 } from '../materials';
import type { City, CityActors, Mat, World } from '../engine';
import { PALERMO } from '../cities/palermo';
import { PLOT_WHERE } from '../plot-geo';
import relief1 from './data/sicilia.relief.json';

/** dane rzeźby z build-region-relief.mjs (sicilia: 1,2 pola na km; sicilia2: 2,4 pola na km, ładowane osobno) */
export type Relief = typeof relief1;

type Put = (x: number, y: number, z: number, m: Mat) => void;
/** winietka: środek, promień, poziom terenu (0 = z terenu), flat: wyrównać teren w promieniu `lev` (domyślnie r) */
interface Vig { id: string; c: [number, number]; r: number; g: number; flat: boolean; lev?: number }

/** dane wyspy dla szczegółowych scen (scenes-sicilia): ląd i morze, wysokość pól makiety, środki winietek, kierunki */
export interface IslandInfo {
  isLand(x: number, y: number): boolean; isSea(x: number, y: number): boolean; hAt(x: number, y: number): number;
  vig(id: string): { c: [number, number]; r: number; g: number };
  proj(lon: number, lat: number): [number, number];
  /** północ i wschód jako wektory jednostkowe w osiach świata */
  nv: number[]; ev: number[];
  /** pola makiety na pole makiety podstawowej (1 albo 2, ?hd) */
  k: number;
}
type Model = { city: City; geo: { side: number; origin: number; plots: false; top: number; zmax: number; ui?: number }; info: IslandInfo };
const made = new Map<number, Model>();
let active: { k: number; relief: Relief } = { k: 1, relief: relief1 };

/** Gęstsza makieta (?hd, docs/PLAN-SYCYLIA.md): K = 2, czyli 2,4 pola na km z danych sicilia2. Od tej chwili sicilia()
 *  zwraca ją także zbliżeniom (old-plots.ts). */
export function useSiciliaHd(relief: Relief) { active = { k: 2, relief }; }

/** model Sycylii w bieżącej gęstości (liczony raz na gęstość) */
export function sicilia() {
  const { k, relief } = active;
  if (!made.has(k)) made.set(k, make(k, relief));
  return made.get(k)!;
}

/** K: pola tej makiety na pole makiety podstawowej (1,2 pola na km). Teren liczy się na gęstej siatce, a stałe w polach
 *  (promienie, pas morza, zasięgi szukania, trasy łodzi, światła) są mnożone przez K. Winietki, świątynia w Agrigento
 *  i łodzie są budowane w skali K (World.scale), czyli klocek winietki to K × K × K voxeli i winietki mają tę samą
 *  wielkość co przy K = 1; ich kod widzi wyspę w polach makiety podstawowej (widok zgrubny, coarse()). Wzory pokrycia
 *  terenu (łaty pól, rzędy winnic) też idą po polach podstawowych, więc mają tę samą wielkość w km. Przy K = 1 wynik
 *  jest voxel w voxel ten sam co przed wprowadzeniem K. */
function make(K: number, relief: Relief) {
  /** przewyższenie: Etna w voxelach (D2 w planie: 90 przy K = 2, czyli trochę płasko względem winietek) i mnożnik progów
   *  stromizny względem K = 1 */
  const ETNA_H = K === 1 ? 58 : 90, VZ = ETNA_H / 58;
  /* ---------- projekcja jak w scripts/build-region-relief.mjs ---------- */
  const S = relief.proj.side, SC = relief.proj.scale, LAT0 = relief.proj.center[0], LON0 = relief.proj.center[1];
  const UNIT = (relief as { unit?: number }).unit ?? 2;
  const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((LAT0 * Math.PI) / 180), R2 = Math.SQRT1_2;
  // północ i wschód jako wektory jednostkowe w osiach świata (wschód to północ obrócona o 90°)
  const NORTH = relief.proj.north as [number, number], nl = Math.hypot(NORTH[0], NORTH[1]);
  const nv = [NORTH[0] / nl, NORTH[1] / nl], ev = [-nv[1], nv[0]];
  /** (długość, szerokość) → pole świata */
  const proj = (lon: number, lat: number): [number, number] => {
    const dE = (lon - LON0) * KM_LON, dN = (lat - LAT0) * KM_LAT;
    return [Math.round(S / 2 + SC * (dE * ev[0] + dN * nv[0])), Math.round(S / 2 + SC * (dE * ev[1] + dN * nv[1]))];
  };
  /** pole świata → (długość, szerokość) */
  const unproj = (x: number, y: number): [number, number] => {
    const u = (x + 0.5 - S / 2) / SC, v = (y + 0.5 - S / 2) / SC;
    return [LON0 + (u * ev[0] + v * ev[1]) / KM_LON, LAT0 + (u * nv[0] + v * nv[1]) / KM_LAT];
  };

  /* ---------- dane: metry na lądzie, klasa głębokości morza ---------- */
  const MET = new Float32Array(S * S), DEEP = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const c = relief.sea[y][x];
    if (c === '.') { MET[y * S + x] = parseInt(relief.ele[y].slice(x * 2, x * 2 + 2), 36) * UNIT; DEEP[y * S + x] = 255; }
    else DEEP[y * S + x] = +c;
  }
  const inGrid = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S;

  /* ---------- Salina powiększona do rozmiaru winietki: dwa garby (Monte Fossa delle Felci i Monte dei Porri) ---------- */
  const W_ = PLOT_WHERE.palermo;
  const SALINA = proj(W_.eolie[0], W_.eolie[1]), SAL_R = 7 * K;
  for (let y = SALINA[1] - SAL_R - K; y <= SALINA[1] + SAL_R + K; y++) for (let x = SALINA[0] - SAL_R - K; x <= SALINA[0] + SAL_R + K; x++) {
    const d = Math.hypot(x - SALINA[0], y - SALINA[1]) + (h3(x, y, 21) < 0.5 ? 0.4 * K : 0);
    if (!inGrid(x, y) || d > SAL_R) continue;
    DEEP[y * S + x] = 255;
    MET[y * S + x] = Math.max(MET[y * S + x], 30);
  }
  const isLand = (x: number, y: number) => inGrid(x, y) && DEEP[y * S + x] === 255;

  /** odległość od lądu w polach (chamfer 3-4, prawie euklidesowa, więc pas morza wokół małych wysp jest okrągły, nie kwadratowy):
   *  morze makiety to pas SEA_W pól wokół brzegu, dalej świat jest pusty */
  const SEA_W = 16 * K, DIST = new Uint8Array(S * S);
  {
    const D = new Uint16Array(S * S).fill(60000);
    for (let i = 0; i < S * S; i++) if (DEEP[i] === 255) D[i] = 0;
    const relax = (i: number, x: number, y: number, dx: number, dy: number, c: number) => { const nx = x + dx, ny = y + dy; if (inGrid(nx, ny) && D[ny * S + nx] + c < D[i]) D[i] = D[ny * S + nx] + c; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; relax(i, x, y, -1, 0, 3); relax(i, x, y, 0, -1, 3); relax(i, x, y, -1, -1, 4); relax(i, x, y, 1, -1, 4); }
    for (let y = S - 1; y >= 0; y--) for (let x = S - 1; x >= 0; x--) { const i = y * S + x; relax(i, x, y, 1, 0, 3); relax(i, x, y, 0, 1, 3); relax(i, x, y, 1, 1, 4); relax(i, x, y, -1, 1, 4); }
    for (let i = 0; i < S * S; i++) DIST[i] = Math.min(255, Math.ceil(D[i] / 3));
  }
  const isSea = (x: number, y: number) => inGrid(x, y) && DIST[y * S + x] > 0 && DIST[y * S + x] <= SEA_W - (h3(x, y, 31) < 0.5 ? 1 : 0);

  /* ---------- wygładzona rzeźba: jedno przejście średniej 3 × 3 (dwa ścięłyby stożek Etny) ---------- */
  const SM = Float32Array.from(MET);
  {
    const src = Float32Array.from(SM);
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      if (!isLand(x, y)) continue;
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isLand(x + dx, y + dy)) { s += src[(y + dy) * S + x + dx]; n++; }
      SM[y * S + x] = s / n;
    }
  }
  /** metry → voxele: najwyższe pole po wygładzeniu (Etna) daje ETNA_H (58 przy K = 1), Madonie (1979 m) ok. 2/3 tego;
   *  wykładnik 0,9 trzyma pagórki w głębi wyspy nisko, żeby Etna nad nimi górowała */
  const PEAK = SM.reduce((a, b) => Math.max(a, b), 0);
  const vox = (m: number) => Math.max(1, Math.round(ETNA_H * Math.pow(m / PEAK, 0.9)));
  // Salina: dwa garby w skali winietki (prawdziwe szczyty mają po ok. 900 m, ale wyspa jest tu kilka razy większa)
  const salinaH = (x: number, y: number) => {
    const b = (cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
    return Math.round(Math.max(b(SALINA[0] - 2 * K, SALINA[1] - 2 * K, 5.5 * K, 11 * K), b(SALINA[0] + 3 * K, SALINA[1] - K, 4.5 * K, 9 * K)));
  };

  /** najbliższe pole lądu (gdy punkt z PLOT_WHERE wypadł w morzu) i przesunięcie w głąb lądu o `k` pól */
  const inland = (p: [number, number], k: number): [number, number] => {
    let [x, y] = p;
    if (!isLand(x, y)) {
      let best: [number, number] = p, bd = 1e9;
      for (let dy = -8 * K; dy <= 8 * K; dy++) for (let dx = -8 * K; dx <= 8 * K; dx++) if (isLand(x + dx, y + dy) && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = [x + dx, y + dy]; }
      [x, y] = best;
    }
    // kierunek od morza: średnia z wektorów do pól morza w promieniu 6 (pól podstawowych)
    let vx = 0, vy = 0;
    for (let dy = -6 * K; dy <= 6 * K; dy++) for (let dx = -6 * K; dx <= 6 * K; dx++) if (!isLand(x + dx, y + dy)) { const d = Math.hypot(dx, dy) || 1; vx -= dx / d; vy -= dy / d; }
    const l = Math.hypot(vx, vy);
    return l ? [Math.round(x + (vx / l) * k * K), Math.round(y + (vy / l) * k * K)] : [x, y];
  };

  /* ---------- winietki: środek, promień wyrównanego terenu, wysokość (0 = z terenu), flat = wyrównać teren ----------
     Środek `c` jest w polach tej makiety, a promienie `r`, `lev` i poziom `g` w polach i voxelach makiety podstawowej
     (winietki są w skali K). */
  const at = (id: keyof typeof W_) => proj(W_[id][0], W_[id][1]);
  const OLD_TOWN = proj(13.361, 38.116); // Quattro Canti
  const VIG: Vig[] = [
    // Palermo: środek 2 pola od Quattro Canti w głąb lądu, więc Cala leży na brzegu winietki
    // wyrównanie tylko w promieniu 3: Conca d'Oro i tak jest płaska, a szerzej ścięłoby Monte Pellegrino (6,6 km od Quattro Canti)
    { id: 'city', c: inland(OLD_TOWN, 2), r: 9, g: 0, flat: true, lev: 3 },
    // Mondello: na samej plaży i bez wyrównania terenu, bo zatoka leży między Monte Pellegrino a Monte Gallo
    { id: 'mondello', c: inland(at('mondello'), 0), r: 4, g: 0, flat: false },
    { id: 'tonnara', c: inland(at('tonnara'), 2), r: 5, g: 0, flat: true },
    { id: 'trapani', c: inland(at('trapani'), 2), r: 7, g: 1, flat: true },
    { id: 'marsala', c: inland(at('marsala'), 3), r: 7, g: 0, flat: true },
    { id: 'belice', c: at('belice'), r: 6, g: 0, flat: true },
    { id: 'catania', c: inland(at('catania'), 3), r: 8, g: 0, flat: true },
    { id: 'granita', c: inland(at('granita'), 2), r: 5, g: 0, flat: true },
    { id: 'bronte', c: at('bronte'), r: 7, g: 0, flat: false },
    { id: 'eolie', c: SALINA, r: SAL_R, g: 0, flat: false },
    { id: 'modica', c: at('modica'), r: 7, g: 0, flat: true },
    { id: 'ragusano', c: at('ragusano'), r: 6, g: 0, flat: true },
  ];
  const vig = (id: string) => VIG.find((v) => v.id === id)!;
  const ETNA = (() => { let b = 0, bi = 0; for (let i = 0; i < S * S; i++) if (SM[i] > b) { b = SM[i]; bi = i; } return [bi % S, (bi / S) | 0] as [number, number]; })();
  const STROMBOLI = (() => { const [sx, sy] = proj(15.213, 38.79); let b = -1, p: [number, number] = [sx, sy]; for (let dy = -4 * K; dy <= 4 * K; dy++) for (let dx = -4 * K; dx <= 4 * K; dx++) if (isLand(sx + dx, sy + dy) && MET[(sy + dy) * S + sx + dx] > b) { b = MET[(sy + dy) * S + sx + dx]; p = [sx + dx, sy + dy]; } return p; })();
  const dEtna = (x: number, y: number) => Math.hypot(x - ETNA[0], y - ETNA[1]);

  /* ---------- wysokość pól: model terenu, plaże na poziomie 0, wyrównane winietki ---------- */
  const H = new Int16Array(S * S);
  const seaNear = (x: number, y: number) => !isLand(x + 1, y) || !isLand(x - 1, y) || !isLand(x, y + 1) || !isLand(x, y - 1);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    H[i] = !isLand(x, y) ? -1 : Math.hypot(x - SALINA[0], y - SALINA[1]) <= SAL_R + 0.5 * K ? (seaNear(x, y) ? 0 : K + salinaH(x, y)) : MET[i] < 12 && seaNear(x, y) ? 0 : vox(SM[i]);
  }
  /** środek winietki w polach tej makiety: środek jej pola zgrubnego (przy K = 1 to samo pole) */
  const fc = (v: Vig): [number, number] => [Math.floor(v.c[0] / K) * K + (K - 1) / 2, Math.floor(v.c[1] / K) * K + (K - 1) / 2];
  for (const v of VIG) {
    const [cx, cy] = fc(v);
    if (!v.flat) continue;
    if (!v.g) v.g = Math.max(1, Math.round(H[v.c[1] * S + v.c[0]] / K));
    const R = (v.lev ?? v.r) * K, G = v.g * K, RR = 4 * K;
    for (let y = Math.floor(cy - R - RR); y <= cy + R + RR; y++) for (let x = Math.floor(cx - R - RR); x <= cx + R + RR; x++) {
      if (!isLand(x, y)) continue;
      const d = Math.hypot(x - cx, y - cy), i = y * S + x;
      if (d <= R) H[i] = G;
      else if (d <= R + RR) { const k = (d - R) / RR; H[i] = Math.round(G * (1 - k) + H[i] * k); }
    }
  }
  // K > 1: teren w obrębie winietek ma schodki pól zgrubnych (wysokość pola zgrubnego = K × średnia / K), żeby klocki
  // winietek, budowane w skali K, leżały równo na terenie, a nie między jego drobnymi stopniami
  if (K > 1) for (const v of VIG) {
    const ccx = Math.floor(v.c[0] / K), ccy = Math.floor(v.c[1] / K);
    for (let y = ccy - v.r - 1; y <= ccy + v.r + 1; y++) for (let x = ccx - v.r - 1; x <= ccx + v.r + 1; x++) {
      if (Math.hypot(x - ccx, y - ccy) > v.r + 1) continue;
      let s = 0, n = 0;
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) if (isLand(x * K + i, y * K + j)) { s += H[(y * K + j) * S + x * K + i]; n++; }
      if (!n) continue;
      const q = Math.round(s / n / K) * K;
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) if (isLand(x * K + i, y * K + j)) H[(y * K + j) * S + x * K + i] = q;
    }
  }
  const hAt = (x: number, y: number) => (inGrid(x, y) ? H[y * S + x] : -1);
  /** gładki szum wartości 0–1 (siatka co `s` pól, interpolacja dwuliniowa z wygładzeniem) */
  const vn = (x: number, y: number, s: number, seed: number) => {
    const gx = x / s, gy = y / s, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = h3(x0, y0, seed), b = h3(x0 + 1, y0, seed), c = h3(x0, y0 + 1, seed), d = h3(x0 + 1, y0 + 1, seed);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const inVig = (x: number, y: number, m = 1) => VIG.some((v) => { const [cx, cy] = fc(v); return Math.hypot(x - cx, y - cy) <= (v.r + m) * K; });

  /** Wyspa widziana w polach makiety podstawowej (dla kodu winietek budowanych w skali K): pole zgrubne to K × K pól.
   *  Ląd, gdy co najmniej połowa pól jest lądem; poziom to średnia wysokość lądu przez K; morze, gdy nie ląd i choć jedno
   *  pole morza. Przy K = 1 to te same funkcje co dla terenu. */
  const C = K === 1 ? { isLand, isSea, hAt, seaNear, dist: (x: number, y: number) => DIST[y * S + x] } : (() => {
    const CS = Math.ceil(S / K), L = new Uint8Array(CS * CS), SE = new Uint8Array(CS * CS), HC = new Int16Array(CS * CS).fill(-1), DC = new Uint8Array(CS * CS);
    for (let y = 0; y < CS; y++) for (let x = 0; x < CS; x++) {
      let land = 0, sea = 0, hs = 0, dm = 255;
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
        const fx = x * K + i, fy = y * K + j;
        if (isLand(fx, fy)) { land++; hs += H[fy * S + fx]; } else if (isSea(fx, fy)) sea++;
        if (inGrid(fx, fy)) dm = Math.min(dm, DIST[fy * S + fx]);
      }
      const c = y * CS + x;
      if (land * 2 >= K * K) { L[c] = 1; HC[c] = Math.round(hs / land / K); } else if (sea) SE[c] = 1;
      DC[c] = Math.floor(dm / K);
    }
    const ok = (x: number, y: number) => x >= 0 && y >= 0 && x < CS && y < CS;
    const isLandC = (x: number, y: number) => ok(x, y) && L[y * CS + x] === 1;
    return {
      isLand: isLandC, isSea: (x: number, y: number) => ok(x, y) && SE[y * CS + x] === 1, hAt: (x: number, y: number) => (ok(x, y) ? HC[y * CS + x] : -1),
      seaNear: (x: number, y: number) => !isLandC(x + 1, y) || !isLandC(x - 1, y) || !isLandC(x, y + 1) || !isLandC(x, y - 1),
      dist: (x: number, y: number) => (ok(x, y) ? DC[y * CS + x] : 0),
    };
  })();
  /** winietka w polach zgrubnych (dla jej kodu) */
  const vigC = (id: string): Vig => { const v = vig(id); return K === 1 ? v : { ...v, c: [Math.floor(v.c[0] / K), Math.floor(v.c[1] / K)] }; };

  /** dom: ściany z oknami od frontu (+x, +y), dach z dachówki ze szczytem albo płaski taras; `g`: poziom terenu */
  function house(put: Put, x0: number, y0: number, wx: number, wy: number, h: number, g: number, wall: Mat, roof: 'tile' | 'flat' = 'tile') {
    for (let y = y0; y < y0 + wy; y++) for (let x = x0; x < x0 + wx; x++) {
      const front = x === x0 + wx - 1 || y === y0 + wy - 1, side = front || x === x0 || y === y0;
      for (let z = 1; z <= h; z++) put(x, y, g + z, side && z >= 2 && (z - 2) % 3 === 0 && (x + y) % 2 === 0 ? (h3(x, y, z) < 0.5 ? 'winL' : 'winD') : front && z === 1 && h3(x, y, 4) < 0.3 ? 'door' : wall);
      const top: Mat = roof === 'flat' ? (h3(x, y, 9) < 0.5 ? 'terrF' : 'terrF2') : (x + y) & 1 ? 'terra' : 'terra2';
      put(x, y, g + h + 1, top);
      if (roof !== 'flat' && Math.min(wx, wy) >= 3 && (wx >= wy ? y > y0 && y < y0 + wy - 1 : x > x0 && x < x0 + wx - 1)) put(x, y, g + h + 2, top);
    }
  }
  const box = (put: Put, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) put(x, y, z, k); }
  };
  const disc = (put: Put, cx: number, cy: number, r: number, z: number, m: Mat | ((x: number, y: number) => Mat)) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, y - cy) <= r) put(x, y, z, typeof m === 'function' ? m(x, y) : m);
  };

  function build(w: World): CityActors {
    const { T, tag, set, field, chimney, person, seed, rnd, light } = w;
    seed(37);
    const WARM = [1, 0.8, 0.45];

    /* ---------- morze: pas przy brzegu ---------- */
    const SEA: Mat[] = ['seaS', 'sea1', 'sea3', 'sea2'];
    const open = (x: number, y: number) => !isSea(x, y) && !isLand(x, y);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (!isSea(x, y)) continue;
      const d = DEEP[y * S + x];
      set(x, y, -1, d === 0 && h3(x, y, 2) < 0.5 ? 'seaS' : d === 1 && h3(x, y, 3) < 0.3 ? 'seaS' : SEA[d]);
      if (open(x + 1, y) || open(x - 1, y) || open(x, y + 1) || open(x, y - 1)) for (let z = -2; z >= -8; z--) set(x, y, z, z >= -4 ? 'sea2' : z === -8 ? 'rock' : 'sand2');
    }

    /* ---------- ląd: pokrycie terenu według miejsca na wyspie i wysokości ---------- */
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (!isLand(x, y)) continue;
      const h = H[y * S + x], m = SM[y * S + x], [lon, lat] = unproj(x, y), de = dEtna(x, y);
      const low = Math.min(h, hAt(x + 1, y), hAt(x - 1, y), hAt(x, y + 1), hAt(x, y - 1));
      // stromizna w voxelach na pole; progi (4: skała, 2: drzewa i wierzch zbocza) są z K = 1, więc przeliczone na tę makietę
      const steep = (Math.max(h - hAt(x + 1, y), h - hAt(x - 1, y), h - hAt(x, y + 1), h - hAt(x, y - 1)) * K) / VZ;
      // px, py: pole makiety podstawowej, po nim idą wzory pokrycia (łaty, rzędy), żeby miały tę samą wielkość w km
      const px = Math.floor(x / K), py = Math.floor(y / K);
      const k = h3(x, y, 5), p = h3(px >> 2, py >> 2, 6) * 0.7 + k * 0.3;
      // strefy: Etna, wyspy wulkaniczne (Liparyjskie, Ustica), Równina Katańska i Conca d'Oro (cytrusy), zachód (winnice),
      // płaskowyż Iblei (murki), góry północy (lasy), szklarnie koło Vittorii, reszta to pszenica i pastwiska w głębi wyspy
      const etna = de < 26 * K && m > 180 && lon > 14.7;
      const volc = lat > 38.35;
      // K > 1: granice stref (gaje, winnice, murki, lasy, szklarnie) falują o kilka km, zamiast iść prosto po równoleżniku
      // i południku, co z bliska było widać jako prostą linię między polami
      const nlon = K > 1 ? lon + (vn(x, y, 10 * K, 43) - 0.5) * 0.1 : lon, nlat = K > 1 ? lat + (vn(x, y, 10 * K, 44) - 0.5) * 0.07 : lat;
      const citrus = m < 140 && ((nlat > 37.3 && nlat < 37.5 && nlon > 14.72 && nlon < 15.08) || (nlat > 38.0 && nlat < 38.16 && nlon > 13.22 && nlon < 13.48) || (etna && m < 500 && lon > 15.05));
      const west = nlon < 12.95 && m < 350;
      const iblei = nlat < 37.15 && nlon > 14.45 && m > 120;
      const north = nlat > 37.78 && m > 650 && nlon > 13.75 && !etna;
      const green = m < 110 && nlat < 37.03 && nlon > 14.33 && nlon < 14.58;
      // K > 1: Monti di Palermo (wapienne góry wokół Conca d'Oro, od Monte Gallo po Monte Cuccio i Grifone) mają makię,
      // trawy, sosny z zalesień i wychodnie wapienia zamiast pól pszenicy
      const hills = K > 1 && nlat > 37.93 && nlon > 12.95 && nlon < 13.75 && m >= 140 && !citrus;
      const rockM = (z: number): Mat => (etna || volc ? (h3(x, y, z) < 0.5 ? 'lava2' : 'lava3') : lon < 13.6 ? (h3(x, y, z) < 0.6 ? 'caLime' : 'caLime2') : h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2');
      let top: Mat;
      if (h === 0) top = volc ? (k < 0.5 ? 'pebl' : 'lava3') : h3(x, y, 1) < 0.5 ? 'sand' : 'sand2';
      else if (etna && m > 2750) top = k < 0.55 ? 'snow' : k < 0.85 ? 'snow2' : 'lava1';
      else if (etna && m > 1600) top = k < 0.45 ? 'lava1' : k < 0.85 ? 'lava2' : 'lava3';
      else if (etna && m > 900) top = p < 0.35 ? (k < 0.6 ? 'lava2' : 'lava3') : p < 0.55 ? 'broom' : k < 0.6 ? 'pine1' : 'scrub1';
      else if (etna && !citrus) top = p < 0.25 ? 'lava3' : p < 0.6 ? (k < 0.5 ? 'vine1' : 'vine2') : k < 0.5 ? 'scrub1' : 'olive1';
      else if (volc) top = p < 0.4 ? 'lava3' : k < 0.6 ? 'scrub1' : 'scrub2';
      else if (steep >= 4) top = rockM(h);
      else if (citrus) top = k < 0.6 ? 'grass2' : 'soil';
      else if (green) top = h3(px >> 1, py >> 1, 8) < 0.6 ? 'serra' : 'soil2';
      else if (west) { const f = h3(Math.floor(px / 3), Math.floor(py / 3), 7); top = f < 0.55 ? ((px + py) & 1 ? 'vine1' : 'vine2') : f < 0.7 ? 'baWheat2' : f < 0.85 ? 'olive1' : 'grass2'; }
      // murki: cienkie linie co 7 i 6 pól podstawowych
      else if (iblei) top = (x % (7 * K) === 0 || y % (6 * K) === 0) && k < 0.8 ? 'stoneG' : p < 0.25 ? (k < 0.5 ? 'baWheat2' : 'stubble') : k < 0.6 ? 'grass2' : 'grass3';
      else if (north) top = p < 0.55 ? (k < 0.5 ? 'mtOak' : 'cbBeech') : p < 0.8 ? 'grass3' : 'mtScrub';
      else if (hills) top = p < 0.3 ? (k < 0.5 ? 'mtScrub' : 'mtScrub2') : p < 0.55 ? (k < 0.5 ? 'scrub1' : 'scrub2') : p < 0.68 ? 'grass3' : p < 0.85 ? 'pine1' : k < 0.5 ? 'caLime' : 'caLime2';
      else if (m > 1300) top = k < 0.4 ? 'mtScrub' : k < 0.7 ? 'grass3' : 'siRock';
      else { const f = h3(Math.floor(px / 4), Math.floor(py / 3), 9); top = f < 0.5 ? (k < 0.5 ? 'baWheat' : 'baWheat2') : f < 0.65 ? 'stubble' : f < 0.75 ? 'soil2' : f < 0.88 ? (k < 0.5 ? 'olive1' : 'grass2') : 'broom'; }
      set(x, y, h, top);
      // zbocza: warstwa tuż pod wierzchem ma kolor powierzchni, niżej skała (na Etnie lawa)
      for (let z = Math.max(-1, low); z < h; z++) set(x, y, z, z <= 0 ? 'sand2' : z === h - 1 && steep <= 2 ? top : z < h - 2 || steep >= 4 ? rockM(z) : 'soil');
      // drzewa: cytrusy (zielone korony z pomarańczami), oliwki w gajach, dęby i buki w górach północy, sosny na Etnie
      const t = h3(x, y, 13);
      if (h >= 1 && steep < 2 && !inVig(x, y, 2) && top !== 'serra') {
        let tr: Mat | 0 = 0, cr: Mat = 'olive2';
        if (citrus && t < 0.5) { tr = 'trunk'; cr = t < 0.08 ? 'cOrange' : t < 0.3 ? 'lemL' : 'lemL2'; }
        else if (top === 'olive1' && t < 0.5) tr = 'trunk';
        else if (north && top !== 'grass3' && t < 0.35) { tr = 'trunk'; cr = top === 'cbBeech' ? 'cbBeech2' : t < 0.2 ? 'mtOak' : 'mtOak2'; }
        else if ((etna || hills) && top === 'pine1' && t < 0.5) { tr = 'trunk'; cr = 'pine2'; }
        else if (iblei && t < 0.025) { tr = 'trunk'; cr = 'tree1'; }
        if (tr) { set(x, y, h + 1, tr); set(x, y, h + 2, cr); }
      }
      // murki z kamienia na płaskowyżu Iblei stoją ponad trawą
      if (iblei && top === 'stoneG' && !inVig(x, y, 1)) set(x, y, h + 1, k < 0.5 ? 'stoneG' : 'stoneS');
    }
    // Etna: żar w kraterze i dym; Stromboli: żar i dym nad szczytem
    for (const [cx, cy, r] of [[ETNA[0], ETNA[1], 1], [STROMBOLI[0], STROMBOLI[1], 0]] as const) {
      const g = hAt(cx, cy);
      set(cx, cy, g, 'fire');
      if (r) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) set(cx + dx, cy + dy, g + 1, 'lava1');
      chimney(cx, cy, g + 1, true);
      light({ x: cx, y: cy, z: g + 1, r: (r ? 12 : 7) * K, c: [1, 0.45, 0.15], p: 0.9 });
    }
    // stada owiec na pastwiskach w głębi wyspy
    for (let i = 0; i < 26; i++) {
      const [fx, fy] = proj(13.3 + rnd() * 1.3, 37.35 + rnd() * 0.5);
      if (!isLand(fx, fy) || inVig(fx, fy, 3) || SM[fy * S + fx] > 1100) continue;
      for (let j = 0; j < 5; j++) { const sx = fx + ((rnd() * 5 * K) | 0) - 2 * K, sy = fy + ((rnd() * 5 * K) | 0) - 2 * K; if (isLand(sx, sy) && !inVig(sx, sy, 2)) set(sx, sy, hAt(sx, sy) + 1, 'mtSheep'); }
    }
    // Dolina Świątyń w Agrigento: kolumny świątyni Zgody na grzbiecie nad morzem (scenografia)
    // (w skali winietek, jak one)
    w.scale(K);
    {
      const [fx, fy] = proj(13.592, 37.29), ax = Math.floor(fx / K), ay = Math.floor(fy / K), g = C.hAt(ax, ay);
      for (let y = ay - 1; y <= ay + 1; y++) for (let x = ax - 2; x <= ax + 2; x++) set(x, y, g + 1, 'palT2');
      for (let x = ax - 2; x <= ax + 2; x += 2) for (const y of [ay - 1, ay + 1]) { set(x, y, g + 2, 'palT1'); set(x, y, g + 3, 'palT1'); }
      for (let y = ay - 1; y <= ay + 1; y++) for (let x = ax - 2; x <= ax + 2; x++) set(x, y, g + 4, 'palT2');
      set(ax, ay, g + 5, 'palT2');
    }

    /* ---------- winietki ----------
       Budowane w skali K (w.scale już ustawione) i w polach makiety podstawowej: nazwy niżej przesłaniają funkcje terenu
       ich widokiem zgrubnym (C), więc kod winietek jest ten sam dla każdego K.
       World.remember: silnik zapamiętuje, co stało pod każdą winietką, bo zbliżenie z dawnej planszy (old-plots.ts) chowa
       swoje winietki (Board.hide); przy K = 2 są w skali 2 i wystawałyby spod niego jako grubsze duble. */
    w.remember(true);
    {
    const { isLand, isSea, hAt, seaNear } = C, vig = vigC;
    interface VPut extends Put { man(x: number, y: number, z: number, coat?: string): void; smoke(x: number, y: number, z: number): void; light(l: Parameters<World['light']>[0]): void }
    /** winietka jako pole silnika (podpis nad nią), budowana we współrzędnych świata */
    function vignette(id: string, tagId: number, fn: (v: Vig, put: VPut) => void) {
      const v = vig(id), x0 = v.c[0] - v.r - 2, y0 = v.c[1] - v.r - 2, n = v.r * 2 + 5;
      const put = ((x: number, y: number, z: number, m: Mat) => set(x - x0, y - y0, z, m)) as VPut;
      put.man = (x, y, z, coat) => person(x - x0, y - y0, z, coat);
      put.smoke = (x, y, z) => chimney(x - x0, y - y0, z, true);
      // światło we współrzędnych świata jak reszta winietki (w.light w polu dodaje początek pola, więc trzeba je odjąć)
      put.light = (l) => light({ ...l, x: l.x - x0, y: l.y - y0 });
      field(x0 * K, y0 * K, n * K, n * K, tagId, () => 0, () => fn(v, put));
    }
    /** polana winietki: wyrównany teren, na obwodzie murek z kamienia z przerwą od strony widza */
    function clearing(v: Vig, put: Put, ground: (x: number, y: number) => Mat, wall: Mat[] | null = ['stoneG', 'stoneS']) {
      const [cx, cy] = v.c;
      for (let y = cy - v.r; y <= cy + v.r; y++) for (let x = cx - v.r; x <= cx + v.r; x++) {
        if (!isLand(x, y)) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d > v.r) continue;
        put(x, y, v.g, seaNear(x, y) && v.g <= 1 ? 'sand' : ground(x, y));
        if (wall && d > v.r - 1 && !seaNear(x, y) && !(x - cx > 2 && y - cy > 2 && Math.abs(x - cx - (y - cy)) <= 2)) put(x, y, v.g + 1, wall[(h3(x, y, 3) * wall.length) | 0]);
      }
    }
    const meadow = (x: number, y: number): Mat => { const k = h3(x, y, 17); return k < 0.45 ? 'grass1' : k < 0.85 ? 'grass2' : k < 0.95 ? 'grass3' : 'flowY'; };
    const yard = (x: number, y: number): Mat => (h3(x, y, 18) < 0.5 ? 'aia' : 'dust');
    const pave = (x: number, y: number): Mat => ((x + y) % 3 ? 'paveL' : 'cobble');
    /** pola morza w promieniu r od punktu (łodzie przy brzegu winietek nadmorskich) */
    const seaAround = (cx: number, cy: number, r: number) => { const o: [number, number][] = []; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (isSea(x, y) && Math.hypot(x - cx, y - cy) <= r) o.push([x, y]); return o; };
    const boat = (put: Put, x: number, y: number, hull: Mat = 'boatB') => { if (!isSea(x, y) || !isSea(x + 1, y) || !isSea(x + 2, y)) return; put(x, y, 0, 'boatW'); put(x + 1, y, 0, hull); put(x + 2, y, 0, 'boatW'); };

    /* Palermo: Cassaro (z południowego zachodu do morza na północnym wschodzie) przecina Via Maqueda przy Quattro Canti.
       Układ we współrzędnych (a, b): a wzdłuż Cassaro ku morzu (NE), b wzdłuż Maquedy ku północnemu zachodowi;
       katedra z czterema wieżami i kopułą, kopuły San Cataldo, kamienice z tufu; pięć miejsc z planszy miasta:
       Ballarò na południe od Cassaro, budka z pani câ meusa i friggitoria przy Cali, trattoria na nabrzeżu, cukiernia
       Santa Caterina przy Fontana Pretoria. Cala to najbliższy brzeg morza. */
    {
      const v = vig('city'), [cx, cy] = v.c, g = v.g, r = v.r;
      const put: Put = (x, y, z, m) => set(x, y, z, m);
      tag(0);
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (isLand(x, y) && Math.hypot(x - cx, y - cy) <= r) put(x, y, g, seaNear(x, y) ? 'stoneL' : pave(x, y));
      const busy = new Set<number>();
      const free = (x0: number, y0: number, wx: number, wy: number) => { for (let y = y0; y < y0 + wy; y++) for (let x = x0; x < x0 + wx; x++) if (busy.has(y * S + x) || !isLand(x, y) || seaNear(x, y) || hAt(x, y) !== g || Math.hypot(x - cx, y - cy) > r - 0.5) return false; return true; };
      const take = (x0: number, y0: number, wx: number, wy: number) => { for (let y = y0; y < y0 + wy; y++) for (let x = x0; x < x0 + wx; x++) busy.add(y * S + x); };
      // kierunki: NE (wzdłuż Cassaro ku morzu) i NW (wzdłuż Maquedy) jako wektory pól świata
      const NE = [Math.round((nv[0] + ev[0]) * R2), Math.round((nv[1] + ev[1]) * R2)], NW = [Math.round((nv[0] - ev[0]) * R2), Math.round((nv[1] - ev[1]) * R2)];
      const L = (a: number, b: number): [number, number] => [cx + a * NE[0] + b * NW[0], cy + a * NE[1] + b * NW[1]];
      /** prostokąt świata [x0, y0, wx, wy] rozpięty na (a0, b0)–(a1, b1) */
      const rect = (a0: number, b0: number, a1: number, b1: number) => { const [x0, y0] = L(a0, b0), [x1, y1] = L(a1, b1); return [Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1]; };
      // ulice: Cassaro (b = 0) i Maqueda (a = 0) zostają wolne
      for (let k = -r; k <= r; k++) { for (const [x, y] of [L(k, 0), L(0, k)]) busy.add(y * S + x); }
      // Quattro Canti: cztery narożne fasady z tufu
      for (const [da, db] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [x, y] = L(da, db); take(x, y, 1, 1); box(put, x, x, y, y, g + 1, g + 5, (_x, _y, z) => (z === g + 5 ? 'trimW' : z % 2 ? 'palT1' : 'statW')); }
      // katedra przy Cassaro w stronę Porta Nuova, po jego północnej stronie: nawa, cztery wieżyczki, kopuła
      { const [kx, ky, kw, kd] = rect(-7, 2, -4, 4); take(kx - 1, ky - 1, kw + 2, kd + 2);
        box(put, kx, kx + kw - 1, ky, ky + kd - 1, g + 1, g + 4, (x, y, z) => ((x + y + z) % 4 === 0 && z === g + 3 ? 'winD' : 'palT2'));
        box(put, kx, kx + kw - 1, ky, ky + kd - 1, g + 5, g + 5, 'palT1');
        for (const tx of [kx, kx + kw - 1]) for (const ty of [ky, ky + kd - 1]) { box(put, tx, tx, ty, ty, g + 6, g + 7, 'palT2'); put(tx, ty, g + 8, 'domeR2'); }
        disc(put, kx + (kw - 1) / 2, ky + (kd - 1) / 2, 1.2, g + 6, 'domeL'); put(kx + (kw >> 1), ky + (kd >> 1), g + 7, 'domeL'); }
      // San Cataldo: kostka z trzema czerwonymi kopułkami, przy Maquedzie na południowy wschód
      { const [sx, sy, sw, sd] = rect(-3, -5, -2, -3); take(sx, sy, sw, sd); box(put, sx, sx + sw - 1, sy, sy + sd - 1, g + 1, g + 3, 'palT1'); for (let k = -5; k <= -3; k++) { const [x, y] = L(-3, k); put(x, y, g + 4, 'domeR'); } }
      // Ballarò: stragany pod kolorowymi płachtami na południe od Cassaro, w stronę Porta Nuova
      tag(T.ballaro);
      { const [bx, by, bw, bd] = rect(-8, -6, -5, -3); take(bx, by, bw, bd);
        for (let y = by; y < by + bd; y++) for (let x = bx; x < bx + bw; x++) { if ((x + y) % 2) continue; put(x, y, g + 1, 'wood2'); put(x, y, g + 2, ['melan', 'tomR', 'lemY', 'fishS'][(x + 2 * y) % 4] as Mat); }
        for (let y = by; y < by + bd; y++) for (let x = bx; x < bx + bw; x++) put(x, y, g + 4, (x + y) % 3 === 0 ? 'awnR' : (x + y) % 3 === 1 ? 'awnW' : 'awnB');
        w.light({ x: bx + 2, y: by + 2, z: g + 3, r: 6, c: WARM, p: 0.9 }); }
      // cukiernia Santa Caterina przy Fontana Pretoria (tuż na południe od Quattro Canti): fontanna z białego marmuru, stół z cannoli i cassatą
      tag(T.pasticceria);
      { const [px, py, pw, pd] = rect(-3, -2, -2, -1); take(px, py, pw, pd);
        house(put, px, py, pw, pd, 3, g, 'palT1', 'flat');
        const [fx, fy] = L(1, -3); take(fx - 1, fy - 1, 3, 3); disc(put, fx, fy, 1.3, g + 1, 'statW'); put(fx, fy, g + 2, 'statW'); put(fx, fy, g + 3, 'water');
        for (const [ta, tb, m] of [[-1, -3, 'cann'], [-1, -4, 'cassG']] as [number, number, Mat][]) { const [x, y] = L(ta, tb); take(x, y, 1, 1); put(x, y, g + 1, 'wood'); put(x, y, g + 2, m); } }
      // przy Cali (od strony morza): budka z garnkiem pani câ meusa, friggitoria, trattoria na nabrzeżu
      const quay = (() => { let best: [number, number] = [cx, cy - r], bd = 1e9; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (isLand(x, y) && seaNear(x, y) && Math.hypot(x - cx, y - cy) <= r) { const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = [x, y]; } } return best; })();
      const [qx, qy] = quay, qg = hAt(qx, qy);
      /** najbliższy wolny prostokąt wx × wy od punktu (x, y) albo null */
      const spot = (x: number, y: number, wx: number, wy: number): [number, number] | null => {
        let best: [number, number] | null = null, bd = 1e9;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = dx * dx + dy * dy; if (d < bd && free(x + dx, y + dy, wx, wy)) { bd = d; best = [x + dx, y + dy]; } }
        return best;
      };
      // trattoria: stoliki na samym nabrzeżu (pola lądu przy wodzie najbliżej Cali), z pastą z sardynkami i rybą
      tag(T.cala);
      { const edge: [number, number][] = [];
        for (let y = qy - 3; y <= qy + 3; y++) for (let x = qx - 3; x <= qx + 3; x++) if (isLand(x, y) && seaNear(x, y) && !busy.has(y * S + x) && Math.hypot(x - cx, y - cy) <= r) edge.push([x, y]);
        edge.sort((a, b) => Math.hypot(a[0] - qx, a[1] - qy) - Math.hypot(b[0] - qx, b[1] - qy));
        edge.slice(0, 3).forEach(([x, y], i) => { take(x, y, 1, 1); put(x, y, g + 1, 'wood'); put(x, y, g + 2, i % 2 ? 'fishS' : 'pastaY'); if (i === 0) put(x, y, g + 4, 'awnW'); }); }
      w.light({ x: qx, y: qy, z: qg + 3, r: 7, c: WARM, p: 0.9 });
      // budka z pani câ meusa: lada, wielki miedziany garnek, bułki ze śledzioną, daszek w paski
      tag(T.meusa);
      { const p = spot(qx, qy, 2, 1); if (p) { const [mx, my] = p; take(mx, my, 2, 1); put(mx, my, g + 1, 'wood2'); put(mx, my, g + 2, 'copper'); put(mx + 1, my, g + 1, 'wood2'); put(mx + 1, my, g + 2, 'meusa'); put(mx, my, g + 4, 'awnW'); put(mx + 1, my, g + 4, 'awnR'); } }
      // friggitoria: mały dom z ladą arancine i panelle od ulicy
      tag(T.friggitoria);
      { const p = spot(qx, qy, 2, 3); if (p) { const [fx, fy] = p; take(fx, fy, 2, 3); house(put, fx, fy, 2, 2, 3, g, 'palO', 'flat'); put(fx, fy + 2, g + 1, 'wood'); put(fx + 1, fy + 2, g + 1, 'wood'); put(fx, fy + 2, g + 2, 'aranc'); put(fx + 1, fy + 2, g + 2, 'aranc'); } }
      tag(T.cala);
      for (const [bx, by] of seaAround(qx, qy, 6).filter((_, i) => i % 9 === 0).slice(0, 5)) boat(put, bx, by, h3(bx, by, 1) < 0.5 ? 'boatB' : 'boatR');
      tag(0);
      // kwartały kamienic z tufu, wyższe bliżej Quattro Canti; między nimi palmy
      const WALLS: Mat[] = ['palT1', 'palT2', 'palO', 'palP', 'napW'];
      for (let y = cy - r; y <= cy + r; y += 3) for (let x = cx - r; x <= cx + r; x += 3) {
        if (h3(x, y, 8) < 0.1 || !free(x, y, 2, 2)) continue;
        take(x, y, 2, 2);
        const near = Math.max(0, 1 - Math.hypot(x - cx, y - cy) / r);
        house(put, x, y, 2, 2, 2 + Math.round(h3(x, y, 6) * 2 + near * 2), g, WALLS[(h3(x, y, 7) * WALLS.length) | 0], h3(x, y, 9) < 0.6 ? 'flat' : 'tile');
      }
      for (let k = 0; k < 6; k++) { const x = cx - r + ((rnd() * r * 2) | 0), y = cy - r + ((rnd() * r * 2) | 0); if (!free(x, y, 1, 1)) continue; take(x, y, 1, 1); put(x, y, g + 1, 'palmT'); put(x, y, g + 2, 'palmT'); put(x, y, g + 3, 'palmL'); }
      w.light({ x: cx, y: cy, z: g + 5, r: 14, c: WARM, p: 0.9 });
      // miasto ma pięć miejsc, więc żadne nie daje mu nazwy: podpis „Palermo” stawiamy osobno
      w.caption((cx - r) * K, (cy - r) * K, (r * 2 + 1) * K, (r * 2 + 1) * K, 'Palermo');
    }

    /* Mondello: plaża w zatoce pod Monte Gallo i Pellegrino, kabiny w paski, pawilon kąpielowy na palach, budka z ośmiornicą */
    vignette('mondello', T.mondello, (v, put) => {
      const [cx, cy] = v.c;
      // plaża na niskich polach przy wodzie, promenada za nią; zbocza gór dookoła zostają
      for (let y = cy - v.r; y <= cy + v.r; y++) for (let x = cx - v.r; x <= cx + v.r; x++) {
        if (!isLand(x, y) || Math.hypot(x - cx, y - cy) > v.r || hAt(x, y) > 3) continue;
        const h = hAt(x, y);
        put(x, y, h, seaNear(x, y) ? 'sand' : h <= 1 ? 'sand2' : pave(x, y));
        if (seaNear(x, y) && h3(x, y, 4) < 0.4) { put(x, y, h + 1, 'iron'); put(x, y, h + 2, (x + y) & 1 ? 'awnB' : 'cOrange'); }
      }
      const g = Math.max(1, hAt(cx, cy));
      // pawilon na palach w zatoce
      const s = seaAround(cx, cy, v.r + 3);
      if (s.length) { const [px, py] = s[(s.length / 2) | 0]; box(put, px, px + 1, py, py + 1, 0, 0, 'wood2'); box(put, px, px + 1, py, py + 1, 1, 2, 'siLib'); box(put, px, px + 1, py, py + 1, 3, 3, 'terra'); put(px, py, 4, 'domeR'); }
      box(put, cx, cx + 1, cy, cy, g + 1, g + 3, (x, y, z) => (z === g + 3 ? 'awnR' : z === g + 1 ? 'wood2' : x === cx ? 'siPolp' : 'lemY'));
      for (let k = 0; k < 5; k++) { const x = cx - 3 + ((rnd() * 7) | 0), y = cy - 3 + ((rnd() * 7) | 0); if (isLand(x, y)) put.man(x, y, g + 1, k ? undefined : 'cWhite'); }
    });

    /* Scopello: tonnara z łukami nad zatoczką, czarne łodzie, kotwice, faraglioni w wodzie, wieża strażnicza */
    vignette('tonnara', T.tonnara, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      clearing(v, put, (x, y) => (seaNear(x, y) ? 'pebl' : (x + y) % 3 ? 'paveL' : 'terrF'), null);
      house(put, cx - 2, cy - 2, 4, 2, 3, g, 'palP');
      for (let x = cx - 2; x <= cx + 1; x += 2) put(x, cy - 1, g + 1, 'hutIn');
      box(put, cx - 4, cx - 3, cy + 1, cy + 2, g + 1, g + 5, (x, y, z) => (z === g + 5 && (x + y) & 1 ? 0 : 'siRock2'));
      for (let x = cx; x <= cx + 2; x++) { put(x, cy + 2, g + 1, 'iron'); }
      const s = seaAround(cx, cy, v.r + 3);
      s.filter((_, i) => i % 11 === 0).slice(0, 3).forEach(([x, y]) => boat(put, x, y, 'pInk'));
      // faraglioni: dwie skały w wodzie
      const far = s.filter(([x, y]) => C.dist(x, y) >= 2).slice(0, 40);
      for (const [fx, fy, h] of [[...(far[3] ?? [cx, cy]), 6], [...(far[25] ?? [cx, cy]), 4]] as [number, number, number][]) if (isSea(fx, fy)) for (let z = 0; z <= h; z++) { put(fx, fy, z, z === h ? 'scrub2' : 'siRock'); if (z < h - 2) put(fx + 1, fy, z, 'siRock2'); }
      put.man(cx + 1, cy + 1, g + 1, 'cWhite'); put.man(cx - 1, cy + 3, g + 1);
    });

    /* Trapani: saliny w kratę (od niebieskich przez różowe do białej skorupy soli), pryzmy pod dachówką, wiatrak, stół z cuscus */
    vignette('trapani', T.trapani, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      clearing(v, put, (x, y) => {
        if (x % 4 === 0 || y % 4 === 0) return h3(x, y, 2) < 0.5 ? 'levee' : 'stoneG';
        const k = h3(x >> 2, y >> 2, 5);
        return k < 0.3 ? 'saltB' : k < 0.55 ? 'saltP' : k < 0.75 ? 'saltP2' : 'saltW';
      }, null);
      // wiatrak: biała wieża, czerwony stożek, skrzydła
      const mx = cx - 2, my = cy - 2;
      for (let z = 1; z <= 6; z++) for (let y = my - 1; y <= my + 1; y++) for (let x = mx - 1; x <= mx + 1; x++) if (Math.hypot(x - mx, y - my) <= (z <= 3 ? 1.5 : 1)) put(x, y, g + z, 'millW');
      put(mx, my, g + 7, 'millS'); put(mx, my, g + 8, 'millS');
      for (const [dx, dz] of [[1, 1], [-1, -1], [1, -1], [-1, 1], [2, 2], [-2, -2], [2, -2], [-2, 2]]) put(mx + dx, my + 2, g + 5 + dz, 'wood2');
      // pryzmy soli pod dachówką
      for (const [hx, hy] of [[cx + 1, cy - 3], [cx + 1, cy + 1]]) for (let x = hx; x < hx + 4; x++) { put(x, hy, g + 1, 'saltW'); put(x, hy + 1, g + 1, 'saltW'); put(x, hy, g + 2, x > hx ? 'terra' : 'saltW'); }
      // dom ze stołem: cuscus i zupa rybna
      house(put, cx - 5, cy + 1, 3, 2, 2, g, 'millW', 'flat');
      for (let x = cx - 5; x <= cx - 2; x++) { put(x, cy + 4, g + 1, 'wood'); put(x, cy + 4, g + 2, x % 2 ? 'cusc' : 'fishR'); }
      put.man(cx - 3, cy + 5, g + 1, 'cWhite'); put.man(cx + 3, cy - 1, g + 1, 'cBlue');
      for (const [x, y] of [[cx + 4, cy + 3], [cx - 1, cy - 5]]) if (isLand(x, y)) { put(x, y, g + 1, 'heron'); put(x, y, g + 2, 'heron'); }
    });

    /* Marsala: baglio z dziedzińcem, piwnica z beczkami, winnica w rzędach */
    vignette('marsala', T.marsala, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      clearing(v, put, (x, y) => (y > cy + 1 && x < cx + 2 ? (x % 2 ? 'soil' : 'stubble') : Math.hypot(x - cx - 1, y - cy + 1) < 3.5 ? yard(x, y) : meadow(x, y)), ['palT2', 'palT1']);
      // baglio: niski mur z bramą wokół dziedzińca, dom z dachówką z tyłu
      for (let y = cy - 4; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 4; x++) if ((x === cx - 2 || x === cx + 4 || y === cy - 4 || y === cy + 1) && !(y === cy + 1 && x === cx + 1)) { put(x, y, g + 1, 'palT1'); put(x, y, g + 2, 'palT1'); }
      house(put, cx - 2, cy - 4, 7, 2, 3, g, 'palT1');
      put(cx + 1, cy - 1, g + 1, 'palmT'); put(cx + 1, cy - 1, g + 2, 'palmT'); put(cx + 1, cy - 1, g + 3, 'palmL');
      // beczki przed piwnicą
      for (let x = cx - 1; x <= cx + 3; x += 2) { put(x, cy + 3, g + 1, 'barr1'); put(x, cy + 3, g + 2, 'barr2'); }
      put(cx + 4, cy + 3, g + 1, 'wood'); put(cx + 4, cy + 3, g + 2, 'wineR');
      // winnica
      for (let y = cy + 2; y <= cy + v.r; y++) for (let x = cx - v.r; x < cx; x += 2) if (isLand(x, y) && Math.hypot(x - cx, y - cy) < v.r - 1) put(x, y, g + 1, y % 2 ? 'vine1' : 'vine2');
      put.man(cx + 2, cy + 4, g + 1, 'cWhite'); put.man(cx - 4, cy + 4, g + 1, 'cBlue');
    });

    /* Dolina Belice (Castelvetrano): gaj oliwny Nocellara, skrzynki zielonych oliwek */
    vignette('belice', T.belice, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      clearing(v, put, (x, y) => (h3(x, y, 19) < 0.5 ? 'soil' : 'grass2'));
      for (let y = cy - 4; y <= cy + 4; y += 3) for (let x = cx - 4; x <= cx + 4; x += 3) {
        if (Math.hypot(x - cx, y - cy) > v.r - 1.5 || (x === cx + 2 && y === cy + 2)) continue;
        put(x, y, g + 1, 'trunk'); put(x, y, g + 2, 'trunk');
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, g + 3, (x + y + dx) & 1 ? 'olive1' : 'olive2');
        put(x, y, g + 4, 'olive2');
      }
      for (const [x, y] of [[cx + 1, cy + 3], [cx + 3, cy + 1]]) { put(x, y, g + 1, 'wood2'); put(x, y, g + 2, 'siOliv'); }
      put.man(cx + 2, cy + 2, g + 1, 'cGreen');
    });

    /* Katania: miasto z czarnej lawy, słoń z obeliskiem, targ rybny pod czerwonymi parasolami, stoliki z pasta alla Norma, pole bakłażanów */
    vignette('catania', T.catania, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      clearing(v, put, (x, y) => (x < cx - 3 && y > cy ? (x % 2 ? 'melan2' : 'tomG2') : (x + y) & 1 ? 'bas1' : 'bas2'), null);
      // kamienice z lawy z białymi obramieniami
      for (const [hx, hy, hh] of [[cx - 5, cy - 5, 4], [cx - 1, cy - 6, 3], [cx + 3, cy - 4, 4], [cx - 6, cy - 1, 3], [cx + 4, cy, 3]]) house(put, hx, hy, 3, 2, hh, g, 'bas1', 'flat');
      // katedra Sant'Agata: biała fasada, kopuła
      box(put, cx - 1, cx + 1, cy - 3, cy - 2, g + 1, g + 4, (x, y, z) => (z === g + 4 ? 'trimW' : 'statW'));
      disc(put, cx, cy - 2.5, 1, g + 5, 'domeL'); put(cx, cy - 3, g + 6, 'domeL');
      // słoń z lawy z obeliskiem na placu
      box(put, cx, cx + 1, cy, cy, g + 1, g + 1, 'lava1'); put(cx, cy, g + 2, 'colS'); put(cx, cy, g + 3, 'colS'); put(cx, cy, g + 4, 'gold');
      // targ rybny
      for (const x of [cx + 2, cx + 4]) { put(x, cy + 3, g + 1, 'wood2'); put(x, cy + 3, g + 2, x % 2 ? 'fishS' : 'fishR'); put(x, cy + 3, g + 4, 'awnR'); }
      // trattoria: pasta alla Norma (sos, bakłażan, ricotta salata)
      for (const [x, y] of [[cx - 1, cy + 3], [cx - 1, cy + 5]]) { put(x, y, g + 1, 'wood'); put(x, y, g + 2, (x + y) % 2 ? 'tomR' : 'ricot'); put(x + 1, y, g + 2, 'melan'); put(x + 1, y, g + 1, 'wood'); }
      // pole bakłażanów z rzędami krzaków
      for (let y = cy + 1; y <= cy + 6; y++) for (let x = cx - 7; x <= cx - 4; x += 2) if (isLand(x, y) && Math.hypot(x - cx, y - cy) < v.r - 0.5) put(x, y, g + 1, y % 2 ? 'melan' : 'tomG');
      put.man(cx + 3, cy + 4, g + 1, 'cWhite'); put.man(cx, cy + 6, g + 1); put.man(cx - 5, cy + 3, g + 1, 'cWhite');
      put.light({ x: v.c[0], y: v.c[1], z: g + 4, r: 10, c: WARM, p: 0.9 });
    });

    /* Acireale: kiosk z granitą i brioszkami pod zielono-białą markizą, nad morzem pod Etną */
    vignette('granita', T.granita, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      clearing(v, put, (x, y) => (Math.hypot(x - cx, y - cy) < 3 ? pave(x, y) : (x + y) & 1 ? 'lemL' : 'grass2'), ['lava1', 'lava2']);
      box(put, cx - 1, cx + 1, cy - 1, cy + 1, g + 1, g + 3, (x, y, z) => ((x === cx + 1 || y === cy + 1) && z === g + 2 ? 0 : z === g + 3 ? 'trimW' : (x + y) % 2 ? 'awnG' : 'awnW'));
      put(cx + 1, cy + 1, g + 2, 'granL'); put(cx, cy + 1, g + 2, 'granI'); put(cx + 1, cy, g + 2, 'brio');
      box(put, cx - 2, cx + 2, cy - 2, cy + 2, g + 4, g + 4, (x, y) => ((x + y) % 2 ? 'awnG' : 'awnW'));
      // limony z cytrynami dookoła
      for (const [x, y] of [[cx - 3, cy - 2], [cx + 3, cy - 3], [cx - 3, cy + 2]]) { put(x, y, g + 1, 'trunk'); put(x, y, g + 2, 'lemL'); put(x, y, g + 3, 'lemY'); }
      put.man(cx + 2, cy + 2, g + 1); put.man(cx + 1, cy + 3, g + 1, 'cWhite'); put.man(cx + 3, cy + 1, g + 1);
      put.light({ x: cx, y: cy, z: g + 3, r: 7, c: WARM, p: 0.95 });
    });

    /* Bronte: pistacje na czarnej lawie zachodniego zbocza Etny, bez wyrównania; murki z lawy, zbieracze */
    vignette('bronte', T.bronte, (v, put) => {
      const [cx, cy] = v.c;
      for (let y = cy - v.r; y <= cy + v.r; y++) for (let x = cx - v.r; x <= cx + v.r; x++) {
        if (!isLand(x, y) || Math.hypot(x - cx, y - cy) > v.r) continue;
        const h = hAt(x, y);
        put(x, y, h, h3(x, y, 7) < 0.45 ? 'lava3' : h3(x, y, 7) < 0.8 ? 'lava2' : 'scrub1');
        if ((x - cx) % 3 === 0 && (y - cy) % 3 === 0) { put(x, y, h + 1, 'trunk'); put(x, y, h + 2, h3(x, y, 8) < 0.3 ? 'siPistR' : 'siPist'); }
        else if ((y - cy) % 3 === 2 && h3(x, y, 9) < 0.5) put(x, y, h + 1, 'lava1');
      }
      for (const [dx, dy, c] of [[1, 1, 'cWhite'], [-2, 2, undefined], [2, -2, 'cBlue']] as [number, number, string | undefined][]) put.man(cx + dx, cy + dy, hAt(cx + dx, cy + dy) + 1, c);
      put(cx + 2, cy + 1, hAt(cx + 2, cy + 1) + 1, 'wood2'); put(cx + 2, cy + 1, hAt(cx + 2, cy + 1) + 2, 'siPist');
    });

    /* Wyspy Liparyjskie: Salina (powiększona) z tarasami kaparów, białymi domami i stołem z kaparami w soli */
    vignette('eolie', T.eolie, (v, put) => {
      const [cx, cy] = v.c;
      for (let y = cy - v.r; y <= cy + v.r; y++) for (let x = cx - v.r; x <= cx + v.r; x++) {
        if (!isLand(x, y)) continue;
        const h = hAt(x, y), k = h3(x, y, 22);
        put(x, y, h, h === 0 ? 'pebl' : h <= 5 ? ((x + y) % 2 ? (k < 0.4 ? 'siCapF' : 'siCap') : 'stoneG') : k < 0.5 ? 'scrub1' : k < 0.8 ? 'scrub2' : 'tree1');
      }
      for (const [dx, dy] of [[3, 3], [-1, 4], [4, -1], [0, 2]]) { const x = cx + dx, y = cy + dy; if (!isLand(x, y) || seaNear(x, y)) continue; const h = hAt(x, y); box(put, x, x + 1, y, y, h + 1, h + 2, (a, _b, z) => (a === x + 1 && z === h + 1 ? 'boatB' : 'cWhite')); }
      { const x = cx + 2, y = cy + 4; if (isLand(x, y)) { const h = hAt(x, y); put(x, y, h + 1, 'wood'); put(x + 1, y, h + 1, 'wood'); put(x, y, h + 2, 'siCap'); put(x + 1, y, h + 2, 'saltW'); put.man(x, y + 1, hAt(x, y + 1) + 1, 'cWhite'); } }
    });

    /* Modica: miasto tarasami na zboczu, kościół na szczycie schodów; z przodu pracownia czekolady z ladą */
    vignette('modica', T.modica, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      // tarasy: wyżej w głębi (małe x + y)
      const lev = (x: number, y: number) => Math.max(0, Math.min(4, Math.floor((cx + cy - x - y + 6) / 3)));
      for (let y = cy - v.r; y <= cy + v.r; y++) for (let x = cx - v.r; x <= cx + v.r; x++) {
        if (!isLand(x, y) || Math.hypot(x - cx, y - cy) > v.r) continue;
        const l = lev(x, y);
        for (let z = g + 1; z <= g + l; z++) put(x, y, z, z === g + l ? (Math.abs(x - y - (cx - cy)) <= 0 ? 'stoneL' : (x + y) & 1 ? 'terrF' : 'terrF2') : 'palT2');
        if (!l) put(x, y, g, pave(x, y));
      }
      const WALLS: Mat[] = ['palT1', 'palP', 'palO', 'palT2'];
      for (let y = cy - 6; y <= cy + 2; y += 3) for (let x = cx - 6; x <= cx + 2; x += 3) {
        if (Math.abs(x - y - (cx - cy)) <= 1 || Math.hypot(x - cx, y - cy) > v.r - 1.5) continue;
        const l = lev(x + 1, y + 1);
        house(put, x, y, 2, 2, 2 + (h3(x, y, 3) < 0.5 ? 1 : 0), g + l, WALLS[(h3(x, y, 4) * 4) | 0], h3(x, y, 5) < 0.5 ? 'flat' : 'tile');
      }
      // kościół San Giorgio na szczycie schodów: fasada-wieża i kopuła
      const kx = cx - 4, ky = cy - 4, kz = g + lev(kx, ky);
      box(put, kx, kx + 1, ky, ky + 1, kz + 1, kz + 6, (x, y, z) => (z >= kz + 5 && (x + y) % 2 ? 'slit' : 'palT1'));
      put(kx, ky, kz + 7, 'domeL'); put(kx + 1, ky + 1, kz + 7, 'palT1');
      // pracownia czekolady z ladą na ulicy
      house(put, cx + 2, cy + 2, 3, 2, 2, g, 'palT1', 'flat');
      for (let x = cx + 2; x <= cx + 4; x++) { put(x, cy + 4, g + 1, 'wood'); put(x, cy + 4, g + 2, x % 3 === 0 ? 'cacao' : x % 3 === 1 ? 'choc' : 'choc2'); put(x, cy + 3, g + 3, x % 2 ? 'choc2' : 'awnW'); }
      put.man(cx + 3, cy + 5, g + 1, 'cWhite'); put.man(cx + 5, cy + 4, g + 1);
      put.light({ x: cx + 3, y: cy + 4, z: g + 3, r: 8, c: WARM, p: 0.95 });
    });

    /* Ragusa: murki z kamienia, krowy rasy modicana, chleb świętojański, sery ragusano powieszone parami na belce */
    vignette('ragusano', T.ragusano, (v, put) => {
      const [cx, cy] = v.c, g = v.g;
      clearing(v, put, meadow);
      for (let x = cx - v.r + 1; x <= cx + v.r - 1; x++) if (Math.hypot(x - cx, 0) < v.r - 1) put(x, cy, g + 1, h3(x, cy, 1) < 0.5 ? 'stoneG' : 'stoneS');
      const cow = (x: number, y: number) => { for (let k = 0; k < 3; k++) { put(x + k, y, g + 1, k === 1 ? 'cowW' : 'cowB'); put(x + k, y, g + 2, h3(x + k, y, 2) < 0.4 ? 'cowW' : 'cowB'); } put(x + 3, y, g + 2, 'cowB'); };
      cow(cx - 4, cy - 3); cow(cx + 1, cy - 4); cow(cx - 3, cy + 3);
      put(cx + 3, cy - 1, g + 1, 'trunk'); put(cx + 3, cy - 1, g + 2, 'trunk'); disc(put, cx + 3, cy - 1, 1.5, g + 3, 'tree1'); put(cx + 3, cy - 1, g + 4, 'tree2');
      // belka z serami
      for (const x of [cx + 1, cx + 4]) for (let z = 1; z <= 3; z++) put(x, cy + 3, g + z, 'wood2');
      for (let x = cx + 1; x <= cx + 4; x++) { put(x, cy + 3, g + 4, 'wood'); if (x > cx + 1 && x < cx + 4) { put(x, cy + 3, g + 3, 'rope'); put(x, cy + 3, g + 2, 'siRag'); } }
      put.man(cx + 3, cy + 5, g + 1, 'cWhite');
    });

    }
    w.scale(1);

    /* ---------- noc: ciepłe światło w winietkach ---------- */
    // pod tagiem winietki, żeby jej światło znikało razem z nią (Board.hide)
    for (const v of VIG) if (v.id !== 'city' && v.id !== 'catania' && v.id !== 'granita' && v.id !== 'modica') { tag(T[v.id]); w.light({ x: v.c[0], y: v.c[1], z: hAt(v.c[0], v.c[1]) + 4 * K, r: 8 * K, c: WARM, p: 0.9 }); }
    tag(0); w.remember(false);

    /* ---------- ruch: prom w Cieśninie Mesyńskiej, wodolot między Wyspami Liparyjskimi, kuter pod Katanią ---------- */
    const CAT = vig('catania').c;
    const routes: ((t: number) => [number, number])[] = [
      (t) => { const p = (Math.sin(t * 0.25) + 1) / 2; return proj(15.62 + p * 0.02, 38.02 + p * 0.2); },
      (t) => { const a = t * 0.12; return [SALINA[0] + Math.round(14 * K * Math.cos(a)), SALINA[1] + Math.round(9 * K * Math.sin(a))]; },
      (t) => { const a = t * 0.08 + 1; return [CAT[0] + 14 * K + Math.round(5 * K * Math.cos(a)), CAT[1] + 4 * K + Math.round(8 * K * Math.sin(a))]; },
    ];
    return {
      actors(t) {
        const a: number[] = [];
        routes.forEach((r, k) => {
          const [x, y] = r(t);
          // cały kadłub na morzu (3K × K pól)
          for (let j = 0; j < K; j++) for (let i = 0; i < 3 * K; i++) if (!isSea(x + i, y + j)) return;
          const hull = k === 0 ? M.boatB : M.boatR;
          if (K === 1) { a.push(x, y, 0, M.boatW, x + 1, y, 0, M.boatW, x + 2, y, 0, M.boatW, x + 1, y, 1, hull); return; }
          // łódź w skali winietek: kadłub 3K × K na wodzie, nadbudówka K × K × K
          for (let j = 0; j < K; j++) for (let i = 0; i < 3 * K; i++) a.push(x + i, y + j, 0, M.boatW);
          for (let z = 1; z <= K; z++) for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) a.push(x + K + i, y + j, z, hull);
        });
        return a;
      },
    };
  }

  const city: City = {
    ...PALERMO,
    label: 'SICILIA',
    lede: 'All of Sicily in one model, simplified: the relief comes from an elevation model, with Etna smoking in the east and the Aeolian Islands off the north coast, and the places on it are drawn much larger than they really are. You look from the east, from the sea, as on the Palermo board: Etna and Catania are at the front, Palermo is on the right, on the northern coast, and Trapani and Marsala are at the back. The places in the countryside stand where they really are; Salina is drawn bigger than the real island, and the five places inside Palermo are placed by eye.',
    alt: 'Isometric pixel-art model of the whole island of Sicily seen from the east, from the sea. Etna rises at the front with black lava and snow on top and smoke from the crater; golden wheat fields cover the interior, forests the northern mountains, vineyards the west and stone walls the south-eastern plateau. Oversized scenes stand on the island: Palermo with its cathedral, market stalls and harbour on the right, the beach of Mondello and the tuna fishery of Scopello on the north coast, salt pans with a windmill at Trapani, wine cellars at Marsala and an olive grove in the Belice valley in the west, Catania of black lava stone, a granita kiosk and pistachio trees on the slopes of Etna in the east, Modica climbing its hill and cows with hanging cheeses near Ragusa in the south, and the caper terraces of Salina among the Aeolian Islands.',
    north: NORTH,
    world: undefined,
    sparkle: undefined,
    build,
  };
  /** geometria świata makiety: kwadrat bez działek, początek budowania w rogu świata; Etna potrzebuje wyższego sufitu */
  // vig dla zbliżeń: środek, promień i poziom w polach i voxelach tej makiety
  const info: IslandInfo = { isLand, isSea, hAt, vig: (id) => { const v = vig(id); return { ...v, r: v.r * K, g: v.g * K }; }, proj, nv, ev, k: K };
  // sufit: Etna i 18 voxeli winietek nad nią (dym, budynki na zboczach); przy K > 1 płótno jest K razy większe, a na ekranie
  // pomniejszone, więc podpisy i kompas też są K razy większe (Geo.ui)
  return { city, geo: { side: S, origin: 0, plots: false as const, top: 130 * K, zmax: ETNA_H + 18 * K, ...(K > 1 ? { ui: K } : {}) }, info };
}
