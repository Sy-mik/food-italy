// Sycylia jako płaska mapa pixel-art zamiast makiety 3D (rozmowa 11 grudnia 2026: Szymon wybrał makietę 2 z
// dev/region-2d.html w worktree food-italy-toy i poprosił, żeby zastąpiła widok Sycylii). Mapa udaje Board silnika
// (engine.ts), więc panel z miejscami, karty na telefonie, adresy miejsc i zbliżenia działają jak przy makiecie 3D.
// Kliknięte miejsce otwiera swoją działkę z dawnej planszy Palermo 3×3 (bez osadzania w terenie wyspy: old-plots.ts liczy
// do tego całą wyspę 3D), położoną nad mapą w miejscu miniatury. ?island3d przywraca makietę 3D (regions/index.ts).
// Z danych: rzeźba terenu i linia brzegu z sicilia.relief.json (Tilezen Terrain Tiles / EU-DEM), położenia miejsc
// z plot-geo.ts, miniatury z planszy Palermo, produkty i ich punkty z data/seasons/produce.json (tylko te z `at` w ramce),
// migdały z sagry w Agrigento (SAGRE), produkt każdego miejsca z opisu jego działki, miesiące sezonu z produce.json,
// przebieg autostrad A19, A29, A29dir, A20, A18 z OpenStreetMap (drogi highway=motorway, najkrótsza trasa po grafie bez
// kierunków, luki w danych do 3 km zszyte prostym odcinkiem, uproszczona do ~0,6 km; pobrane 11 grudnia 2026).
// Umowne: kolory pięter wysokości, zasięgi gajów, sadów, winnic i salin wokół punktu produktu, piktogramy, rozmieszczenie
// miniatur i podpisów, liczba i rodzaj aut i statków, trasy statków (promy Palermo–Neapol, Milazzo–Lipari, Cieśnina
// Mesyńska, Trapani–Favignana, Katania–Malta, kutry, łodzie tonnary, feluka na miecznika tylko w jego miesiącach), dym
// z Etny, wiatraki salin, chmury. Owoce na drzewach i kwiat migdałów tylko w miesiącach z danych (dziś: seasons/now.ts).
// Szyldów z daniami (Board.setSigns) mapa nie rysuje.
import relief from './data/sicilia.relief.json';
import { engineFor, SLOT, SAT, MO, N, type Board, type City, type TagInfo } from '../engine';
import { PALERMO } from '../cities/palermo';
import { PLOT_WHERE } from '../plot-geo';
import { PRODUCE, SAGRE } from '../../seasons/data';
import { today } from '../../seasons/now';
import type { Closeup } from './index';

/* ---------- siatka rzeźby i ramka mapy ---------- */
const S = relief.proj.side, SC = relief.proj.scale, LAT0 = relief.proj.center[0], LON0 = relief.proj.center[1], UNIT = relief.unit;
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((LAT0 * Math.PI) / 180);
const N0 = relief.proj.north, nl = Math.hypot(N0[0], N0[1]), nv = [N0[0] / nl, N0[1] / nl], ev = [-nv[1], nv[0]];
/** ramka mapy (stopnie) i jej rozmiar w km */
const BOX = { lon0: 11.95, lon1: 15.85, lat0: 36.45, lat1: 38.9 };
const WKM = (BOX.lon1 - BOX.lon0) * KM_LON, HKM = (BOX.lat1 - BOX.lat0) * KM_LAT;
/** mapa projektowana w 780 × 620 punktach; płótno U razy gęstsze (ostre podpisy przy przybliżeniu) */
const CW = 780, CH = 620, KCSS = CW / WKM, U = 2;
/** punkt mapy = PX punktów projektu */
const PX = 3, K = KCSS / PX;
const toCss = (lon: number, lat: number): [number, number] => [(lon - BOX.lon0) * KM_LON * KCSS, (BOX.lat1 - lat) * KM_LAT * KCSS];
const mp = (lon: number, lat: number): [number, number] => [(lon - BOX.lon0) * KM_LON * K, (BOX.lat1 - lat) * KM_LAT * K];

const hex = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const h3 = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

type Raster = { W: number; H: number; L: Uint8Array; Hm: Float32Array; dSea: Float32Array; dLand: Float32Array };
let rasterMemo: Raster | null = null;
/** raster ramki w punktach mapy: maska lądu, wysokość, odległości od brzegu (liczony raz) */
function raster(): Raster {
  if (rasterMemo) return rasterMemo;
  const MET = new Float32Array(S * S), LAND = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (relief.sea[y][x] === '.') { LAND[y * S + x] = 1; MET[y * S + x] = parseInt(relief.ele[y].slice(x * 2, x * 2 + 2), 36) * UNIT; }
  }
  const sample = (lon: number, lat: number): [number, number] => {
    const dE = (lon - LON0) * KM_LON, dN = (lat - LAT0) * KM_LAT;
    const fx = S / 2 + SC * (dE * ev[0] + dN * nv[0]) - 0.5, fy = S / 2 + SC * (dE * ev[1] + dN * nv[1]) - 0.5;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
    let l = 0, h = 0, hw = 0;
    for (const [dx, dy, wt] of [[0, 0, (1 - ax) * (1 - ay)], [1, 0, ax * (1 - ay)], [0, 1, (1 - ax) * ay], [1, 1, ax * ay]] as const) {
      const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= S || y >= S) continue;
      const i = y * S + x; if (LAND[i]) { l += wt; h += wt * MET[i]; hw += wt; }
    }
    return [l, hw ? h / hw : 0];
  };
  const W = Math.round(WKM * K), H = Math.round(HKM * K), L = new Uint8Array(W * H), Hm = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [l, h] = sample(BOX.lon0 + (x + 0.5) / K / KM_LON, BOX.lat1 - (y + 0.5) / K / KM_LAT);
    if (l > 0.5) { L[y * W + x] = 1; Hm[y * W + x] = h; }
  }
  // Ustica poza mapą (małe pole lądu daleko na północ od Palermo)
  { const sx = Math.round((13.18 - BOX.lon0) * KM_LON * K), sy = Math.round((BOX.lat1 - 38.71) * KM_LAT * K), r = Math.round(6 * K);
    for (let y = sy - r; y <= sy + r; y++) for (let x = sx - r; x <= sx + r; x++) if (x >= 0 && y >= 0 && x < W && y < H) L[y * W + x] = 0; }
  const dist = (inside: (i: number) => boolean) => {
    const D = new Float32Array(W * H).fill(1e9);
    for (let i = 0; i < W * H; i++) if (!inside(i)) D[i] = 0;
    const A = 1, B = Math.SQRT2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!D[i]) continue; let d = D[i];
      if (x > 0) d = Math.min(d, D[i - 1] + A); if (y > 0) { d = Math.min(d, D[i - W] + A); if (x > 0) d = Math.min(d, D[i - W - 1] + B); if (x < W - 1) d = Math.min(d, D[i - W + 1] + B); } D[i] = d; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!D[i]) continue; let d = D[i];
      if (x < W - 1) d = Math.min(d, D[i + 1] + A); if (y < H - 1) { d = Math.min(d, D[i + W] + A); if (x < W - 1) d = Math.min(d, D[i + W + 1] + B); if (x > 0) d = Math.min(d, D[i + W - 1] + B); } D[i] = d; }
    return D;
  };
  return (rasterMemo = { W, H, L, Hm, dSea: dist((i) => !L[i]), dLand: dist((i) => !!L[i]) });
}
const blur = (A: Float32Array, W: number, H: number, r: number) => {
  const T = new Float32Array(W * H), O = new Float32Array(W * H);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += A[y * W + Math.min(W - 1, Math.max(0, x))];
    for (let x = 0; x < W; x++) { T[y * W + x] = s / (2 * r + 1); s += A[y * W + Math.min(W - 1, x + r + 1)] - A[y * W + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += T[Math.min(H - 1, Math.max(0, y)) * W + x];
    for (let y = 0; y < H; y++) { O[y * W + x] = s / (2 * r + 1); s += T[Math.min(H - 1, y + r + 1) * W + x] - T[Math.max(0, y - r) * W + x]; } }
  return O;
};
/** cieniowanie: światło z północnego zachodu, wynik względem płaskiego terenu (0 = płasko) */
function shade(Hm: Float32Array, W: number, H: number, zf: number) {
  const lx = -1, ly = -1, lz = 1.4, ll = Math.hypot(lx, ly, lz), m = 1000 / K, flat = lz / ll, O = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, gx = ((Hm[i + 1] - Hm[i - 1]) / (2 * m)) * zf, gy = ((Hm[i + W] - Hm[i - W]) / (2 * m)) * zf;
    const n = Math.hypot(gx, gy, 1); O[i] = ((-gx * lx - gy * ly + lz) / n) / ll - flat;
  }
  return O;
}

/* ---------- dane: autostrady, miejsca, produkty ---------- */
/** autostrady z OSM (lon, lat), uproszczone */
const ROADS: Record<string, [number, number][]> = {"A19":[[13.451,38.083],[13.495,38.077],[13.682,37.975],[13.749,37.963],[13.798,37.972],[13.827,37.958],[13.849,37.934],[13.864,37.883],[13.967,37.823],[13.97,37.767],[13.984,37.744],[14.031,37.727],[14.053,37.679],[14.112,37.644],[14.132,37.605],[14.142,37.551],[14.175,37.545],[14.195,37.561],[14.261,37.58],[14.326,37.577],[14.378,37.561],[14.448,37.574],[14.551,37.542],[14.636,37.568],[14.668,37.565],[14.866,37.469],[15.006,37.462],[15.026,37.467]],"A29":[[13.282,38.191],[13.191,38.168],[13.138,38.179],[13.114,38.161],[13.087,38.113],[13.096,38.083],[13.075,38.057],[13.004,38.024],[12.937,38.01],[12.918,37.988],[12.943,37.911],[12.944,37.852],[12.921,37.832],[12.886,37.824],[12.862,37.805],[12.851,37.755],[12.821,37.708],[12.82,37.677],[12.798,37.657],[12.701,37.64],[12.644,37.638],[12.61,37.666]],"A29dir":[[12.922,37.971],[12.888,37.968],[12.848,37.949],[12.783,37.943],[12.735,37.925],[12.618,37.967],[12.57,38.009]],"A20":[[13.843,37.98],[13.883,37.984],[13.946,38.016],[13.994,38.026],[14.061,38.012],[14.252,37.998],[14.517,38.031],[14.647,38.064],[14.718,38.103],[14.738,38.136],[14.755,38.144],[14.888,38.149],[14.921,38.164],[14.995,38.143],[15.033,38.146],[15.08,38.114],[15.106,38.115],[15.265,38.188],[15.365,38.209],[15.449,38.242],[15.496,38.239],[15.527,38.221],[15.526,38.186]],"A18n":[[15.518,38.128],[15.474,38.055],[15.371,37.956],[15.293,37.859],[15.189,37.794],[15.128,37.591],[15.101,37.565]],"A18s":[[15.226,37.049],[15.196,36.983],[15.123,36.915],[15.102,36.866],[15.004,36.841],[14.898,36.758],[14.843,36.777]]};
const WHERE = PLOT_WHERE.palermo as Record<string, [number, number]>;
const CITY: [number, number] = [13.361, 38.116];
const ETNA: [number, number] = [14.995, 37.751];
/** miejsca w mieście: jeden znak Palermo na mapie */
const TOWN = ['ballaro', 'meusa', 'friggitoria', 'cala', 'pasticceria'];
/** Miejsca narysowane wprost na mapie, w punktach mapy, środkiem w prawdziwym punkcie miejsca (rysunek umowny, według
 *  opisu działki). Znaki z, k (skały, łodzie) stają tylko na morzu, reszta tylko na lądzie, więc rysunek sam dopasowuje
 *  się do brzegu. Miniatura z planszy pokazuje się dopiero przy wskazanym miejscu (prośba Szymona: mniej widoczne). */
const VPAL: Record<string, string> = {
  w: '#fbf4e4', r: '#c8392b', t: '#c9603a', T: '#9c4428', m: '#e8dcc0', j: '#cdb48a', h: '#ecd79a', d: '#d9a441', p: '#e9c9cf', q: '#b9e3e6',
  x: '#2f6a2a', G: '#8fbf55', f: '#76a843', v: '#4f6f24', L: '#2e2a2a', l: '#55504c', n: '#9bd36a', i: '#9a8a74', K: '#1b130c', k: '#1b130c', z: '#7d6e60', b: '#3d7fd0',
};
/** znaki stojące na morzu (skały, łodzie); reszta na lądzie */
const SEA_CH = 'zkb';
/** budynki i rzeczy stojące: od południa rzucają cień piksel niżej */
const TALL_CH = 'tTmjwrdlK';
const VIG: Record<string, string[]> = {
  // saliny: kopce soli pod dachówkami nad płytkimi basenami (wiatraki dorysowuje warstwa życia)
  trapani: ['   t     t   ', '  twt   twt  ', ' wwwww wwwww ', 'pqpqpqpqpqpqp', 'qpqpqpqpqpqpq', 'pqpqpqpqpqpqp', 'qpqpqpqpqpqpq'],
  // baglio: dziedziniec w murach wśród winnic
  marsala: ['v v TttttT v v', ' v  jmmmmj  v ', 'v v jmhhmj v v', ' v  jmhhmj  v ', 'v v jjmmjj v v', ' v v v v v v v'],
  // gaj oliwny z tłocznią
  belice: ['x G x G x G x', ' G x G x G x ', 'x G TttT G x ', ' G x mmmm x G', 'x G mmmm G x ', ' G x G x G x '],
  // tonnara nad zatoczką, skały w wodzie, czarne łodzie
  tonnara: ['zz      TttT  ', 'zzz    mmmmmm ', ' zz    mmmmmm ', '   k k   hhh  ', '  zz   k      ', ' zzz          '],
  // plaża w zatoce: piasek, parasole i budki z ośmiornicą, łodzie
  mondello: [' rwr  rwr  rwr ', 'hhhhhhhhhhhhhhh', 'hrhhwhhrhhwhhrh', 'hhhhhhhhhhhhhhh', ' b   k   b   k '],
  // pistacje na czarnej lawie
  bronte: [' LxLLxLLx ', 'xLLxLLxLLx', 'LLxLLxLLxL', 'LxLLxLLxLL', ' LLxLLxLL '],
  // tarasy z kaparami
  eolie: ['xfxfx', 'fffff', 'fxfxf', 'fffff', 'xfxfx'],
  // kiosk z granitą pod pasiastą markizą
  granita: [' rwrwrw ', ' rwrwrw ', '  mmdm  ', '  mmmm  '],
  // miasto z czarnego kamienia lawy, kopuła katedry, targ rybny przy brzegu
  catania: ['      d      ', '     ddd     ', '  ll ldl  ll ', ' lmll lll lml', 'lllmllmlllmll', 'lmlllmllmllll', 'llllllllllll ', 'rwrw   bb  k '],
  // barokowe miasto na zboczu, złoty kamień
  modica: ['      d      ', '     ddd     ', '    jdjdj    ', '   jjjtjjj   ', '  tjjjjjjjt  ', ' jjtjjtjjtjj ', 'tjjjjjjjjjjjt'],
  // płaskowyż: murki z kamienia, pastwiska, krowy
  ragusano: ['iiiiiiiiiiii', 'ifffwfiffffi', 'iffffKiffwfi', 'iiiiiiiiiiii', 'ifwfffiffffi', 'iffffKifffwi', 'iiiiiiiiiiii'],
};
const vigMemo = new Map<string, Rect>();
/** Prostokąt rysunku miejsca w punktach mapy [x0, y0, x1, y1] (x1, y1 wyłącznie). Rysunek dosuwa się do brzegu (do 9 punktów
 *  od prawdziwego miejsca): jego ląd ma leżeć na lądzie, a skały i łodzie na morzu (punkty miejsc często leżą na samym brzegu). */
function vigBox(id: string): Rect {
  const hit = vigMemo.get(id); if (hit) return hit;
  const { W, H, L } = raster(), rows = VIG[id], w = Math.max(...rows.map((r) => r.length)), h = rows.length, [cx, cy] = mp(...WHERE[id]);
  const bx = Math.round(cx - w / 2), by = Math.round(cy - h / 2);
  let best = 1e9, ox = bx, oy = by;
  for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) {
    let cost = Math.hypot(dx, dy) * 0.35;
    rows.forEach((row, v) => [...row].forEach((ch, u) => {
      if (ch === ' ') return;
      const x = bx + dx + u, y = by + dy + v, land = x >= 0 && y >= 0 && x < W && y < H && !!L[y * W + x];
      if (SEA_CH.includes(ch) ? land : !land) cost += 1;
      // nie na rysunku sąsiada (Katania i Acireale, Modica i Ragusa leżą blisko siebie)
      for (const q of vigMemo.values()) if (x >= q[0] - 1 && x < q[2] + 1 && y >= q[1] - 1 && y < q[3] + 1) cost += 2;
    }));
    if (cost < best) { best = cost; ox = bx + dx; oy = by + dy; }
  }
  const r: Rect = [ox, oy, ox + w, oy + h]; vigMemo.set(id, r); return r;
}
/** podpis miejsca: przesunięcie środka podpisu od środka rysunku (punkty projektu), na morze albo w puste miejsce */
const LAB: Record<string, [number, number]> = {
  mondello: [0, -34], tonnara: [-6, -34], trapani: [-58, -14], marsala: [-60, 2], belice: [4, 26], bronte: [-44, -26],
  eolie: [-54, 2], granita: [64, 0], catania: [56, 12], modica: [44, 22], ragusano: [-44, 22],
};
const SHORT: Record<string, string> = { mondello: 'Mondello', tonnara: 'Scopello', trapani: 'Trapani', marsala: 'Marsala', belice: 'Belice', bronte: 'Bronte', eolie: 'Salina', granita: 'Acireale', catania: 'Catania', modica: 'Modica', ragusano: 'Ragusa' };
const SEAS: [string, number, number][] = [['Mar Tirreno', 13.95, 38.62], ['Canale di Sicilia', 12.75, 36.95], ['Mar Ionio', 15.5, 36.85]];
/** produkt miejsca: z opisu jego działki na planszy Palermo */
const PLACE_ICON: Record<string, string> = {
  mondello: 'octopus', tonnara: 'tuna', trapani: 'salt', marsala: 'wine', belice: 'olive', bronte: 'pistachio', eolie: 'caper',
  granita: 'granita', catania: 'aubergine', modica: 'chocolate', ragusano: 'cheese',
};
const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mon = (id: string) => PRODUCE.find((p) => p.id === id)?.months ?? [];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const PAL: Record<string, string> = {
  k: '#1b130c', o: '#f39a2b', O: '#c4601a', g: '#3f7a2c', G: '#8fbf55', y: '#f5d83a', Y: '#c9a227', w: '#fbf4e4', W: '#cfc6b6',
  r: '#c8392b', R: '#8e2219', b: '#7a4a2a', e: '#e9d8a0', n: '#9bd36a', p: '#f4a9c6', P: '#c2457e', s: '#c3ced6', S: '#5d6b78',
  c: '#6b3a1e', C: '#9a5a32', v: '#6a1f3a', a: '#5a2d6e', A: '#8f56a6', u: '#5fb2d0', U: '#2d6f95',
};
/** piktogramy, 1 znak = 1 punkt mapy; spacja = przezroczyste; ciemny obrys dokładany automatycznie */
const ICON: Record<string, string[]> = {
  orange: ['   gg', '  gg', ' ooooo', 'ooooooO', 'oooooOO', 'ooooOOO', ' oOOOO'],
  mandarin: [' g g', '  g', ' oooo', 'ooooO', 'oooOO', ' OOO'],
  lemon: ['      gg', '  yyyyg', ' yyyyyyy', 'yyyyyyyY', ' yyyyyYY', '  YYYY'],
  pistachio: ['  ee', ' eene', 'eennne', 'ennnne', 'ennnee', ' enee', '  ee'],
  pear: [' r r r', ' GGGGG', 'GGgGGG', 'GGGGgG', 'GgGGGG', ' GGGG'],
  swordfish: ['       SS    S', 'ssssSSSSSSSsSS', '    sWWWWWsSS', '       s     S'],
  almond: ['  p', ' ppp', 'ppwpp', ' ppp', '  p'],
  octopus: [' ppp', 'ppppp', 'pkpkp', 'ppppp', 'p p p'],
  tuna: ['   U', ' UUUUU U', 'UkUUUUUU', ' uuuuu U'],
  salt: ['   r', '  rrr', ' rrrrr', ' wwwww', 'wwwwwww'],
  wine: [' b', ' v', 'vvv', 'vwv', 'vvv', 'vvv'],
  olive: ['   g', ' GGg', 'GGGG', 'GGGG', ' GG'],
  caper: [' g g', 'gGgGg', ' gGg', '  g'],
  granita: [' yyy', 'yyyyy', 'wwwww', ' www', '  w', ' www'],
  aubergine: ['   gg', '  aag', ' aaaa', 'aaAaa', 'aaaaa', ' aaa'],
  chocolate: ['ccccc', 'cCcCc', 'ccccc', 'cCcCc', 'ccccc'],
  cheese: ['  b', 'eeeeee', 'eeeeeY', 'eeeeYY', 'eYYYYY'],
};
const SPR = new Map<string, { cv: HTMLCanvasElement; w: number; h: number }>();
function sprite(name: string) {
  const hit = SPR.get(name); if (hit) return hit;
  const rows = ICON[name], w = Math.max(...rows.map((r) => r.length)) + 2, h = rows.length + 2;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!;
  const at = (x: number, y: number) => (rows[y - 1]?.[x - 1] ?? ' ') !== ' ';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (at(x, y)) { g.fillStyle = PAL[rows[y - 1][x - 1]]; g.fillRect(x, y, 1, 1); }
    else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { g.fillStyle = PAL.k; g.fillRect(x, y, 1, 1); }
  }
  const s = { cv, w, h }; SPR.set(name, s); return s;
}
/** produkty z danych sezonów, które nie są już miejscem na mapie; off = przesunięcie piktogramu (punkty mapy) */
interface Prod { id: string; name: string; icon: string; lon: number; lat: number; months: number[]; tip: string; off?: [number, number] }
const PRODS: Prod[] = (() => {
  const pick: Record<string, [string, [number, number]?]> = {
    'blood-orange': ['orange', [-5, 11]], 'siracusa-lemon': ['lemon'], 'ciaculli-mandarin': ['mandarin', [-1, 20]], 'prickly-pear': ['pear', [-4, 0]], swordfish: ['swordfish', [-6, -4]],
  };
  const inBox = (lo: number, la: number) => lo > BOX.lon0 && lo < BOX.lon1 && la > BOX.lat0 && la < BOX.lat1;
  const out: Prod[] = PRODUCE.filter((p) => pick[p.id] && inBox(p.at[0], p.at[1])).map((p) => ({
    id: p.id, name: p.name, icon: pick[p.id][0], lon: p.at[0], lat: p.at[1], months: p.months, off: pick[p.id][1],
    tip: `<b>${esc(p.name)}</b><i>${esc(p.it)} · ${esc(p.place)}</i>${esc(p.text)}<br><small>${p.months.map((m) => MON[m]).join(' ')}</small>`,
  }));
  const ag = SAGRE.find((s) => s.id === 'agrigento');
  if (ag) out.push({ id: 'almond', name: 'Almonds', icon: 'almond', lon: ag.at[0], lat: ag.at[1], months: ag.months, off: [0, -5],
    tip: `<b>Almonds · ${esc(ag.name)}</b><i>${esc(ag.it)} · ${esc(ag.town)}</i>${esc(ag.usual)}.` });
  return out;
})();
/** uprawy narysowane w terenie wokół punktów produktów (zasięg i wzór umowne) */
interface Field { lon: number; lat: number; rx: number; ry: number; h: [number, number]; coast?: number; months: number[]; paint: (x: number, y: number, ripe: boolean, rnd: number) => string | null }
const grove = (leaf: string, fruit: string, every = 2, share = 0.45) => (x: number, y: number, ripe: boolean, rnd: number) =>
  (x % every || (y + (x / every) % 2) % every) ? null : ripe && rnd < share ? fruit : leaf;
const FIELDS: Field[] = [
  { lon: 14.9, lat: 37.4, rx: 0.2, ry: 0.15, h: [0, 320], months: mon('blood-orange'), paint: grove('#2f6a2a', '#f39a2b') },
  { lon: 15.16, lat: 37.12, rx: 0.17, ry: 0.15, h: [0, 260], coast: 7, months: mon('siracusa-lemon'), paint: grove('#2f6a2a', '#f5d83a') },
  { lon: 13.4, lat: 38.075, rx: 0.06, ry: 0.035, h: [0, 260], months: mon('ciaculli-mandarin'), paint: grove('#2f6a2a', '#f39a2b') },
  { lon: 13.58, lat: 37.33, rx: 0.24, ry: 0.12, h: [40, 700], months: SAGRE.find((s) => s.id === 'agrigento')?.months ?? [], paint: grove('#8a8f5e', '#f4a9c6', 3, 0.9) },
  { lon: 14.83, lat: 37.79, rx: 0.07, ry: 0.06, h: [300, 1100], months: mon('pistachio'), paint: grove('#6f9a3a', '#c8392b', 2, 0.3) },
  { lon: 12.52, lat: 37.8, rx: 0.14, ry: 0.13, h: [0, 300], months: [], paint: (x, y) => (y % 2 ? null : x % 4 === 3 ? null : '#5f7d2c') },
  { lon: 12.82, lat: 37.66, rx: 0.12, ry: 0.07, h: [0, 400], months: [], paint: grove('#61762f', '#61762f') },
  { lon: 12.5, lat: 37.96, rx: 0.035, ry: 0.06, h: [0, 30], coast: 3, months: [], paint: (x, y) => ((x + y) % 2 ? '#f3e9e6' : '#d9b8c0') },
];

/* ---------- warstwy stałe: teren (punkty mapy) i podpisy (płótno) ---------- */
/** teren z uprawami i autostradami; komórki dróg do ruchu aut */
function terrain(month: number) {
  const r = raster(), { W, H, L, dSea, dLand } = r;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!, img = ctx.createImageData(W, H), px = img.data;
  const sh = shade(blur(r.Hm, W, H, 1), W, H, 3);
  // piętra jak na planszach: zielone wybrzeże, złote zboże, oliwki, las, lawa, śnieg
  const BANDS: [number, string[]][] = [[90, ['#8fbf55', '#76a843', '#5d8a35']], [520, ['#e6c35a', '#cfa843', '#a98634']], [1000, ['#9bb052', '#7f963f', '#61762f']], [1700, ['#5f8a3e', '#4a7232', '#365726']], [2900, ['#6b5d57', '#4f4440', '#3a312e']], [9999, ['#ffffff', '#e4e8ec', '#c3cad3']]];
  const SEA = ['#9fe0e6', '#3f9cbc', '#2f7fa3', '#24668a'].map(hex), CLIFF = ['#7a5232', '#5a3a22'].map(hex), SAND = hex('#ecd79a');
  const out = new Uint8ClampedArray(W * H * 3);
  const put = (i: number, c: number[]) => { out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (L[i]) {
      const h = r.Hm[i];
      let b = BANDS.findIndex(([top]) => h < top);
      // przejście między piętrami: szachownica na pasie przy granicy
      const top = BANDS[b][0], bot = b ? BANDS[b - 1][0] : 0;
      if (b < BANDS.length - 1 && h > top - (top - bot) * 0.12 && (x + y) & 1) b++;
      const s = sh[i], lv = s > 0.06 ? 0 : s < -0.08 ? 2 : 1;
      let c = hex(BANDS[b][1][lv]);
      if (dLand[i] < 1.5 && h < 60) c = SAND;
      else if (h3(x, y) < 0.08 && b < 4) c = c.map((v) => v * 0.82);
      put(i, c);
    } else {
      const d = dSea[i];
      let c = d < 1.5 ? SEA[0] : d < 4 ? SEA[1] : d < 12 ? SEA[2] : SEA[3];
      if (d > 3 && (h3(x, y) < 0.004 || h3(x - 1, y) < 0.004)) c = SEA[1];
      put(i, c);
    }
  }
  // grubość lądu: pod brzegiem od południa dwa piksele ziemi, jak boki działek na planszach
  for (let y = H - 1; y >= 1; y--) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (L[i]) continue;
    if (L[i - W]) put(i, CLIFF[0]); else if (y >= 2 && L[i - 2 * W] && !L[i - W]) put(i, CLIFF[1]);
  }
  const inEll = (x: number, y: number, f: Field) => {
    const [cx, cy] = mp(f.lon, f.lat), ex = f.rx * KM_LON * K, ey = f.ry * KM_LAT * K; return ((x - cx) / ex) ** 2 + ((y - cy) / ey) ** 2 <= 1;
  };
  for (const f of FIELDS) {
    const ripe = f.months.includes(month);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!L[i] || !inEll(x, y, f)) continue;
      const h = r.Hm[i]; if (h < f.h[0] || h > f.h[1] || (f.coast && dLand[i] > f.coast)) continue;
      const c = f.paint(x, y, ripe, h3(x * 7 + 3, y * 5 + 1)); if (c) put(i, hex(c));
    }
  }
  const roads = new Map<string, number[]>();
  for (const [name, pts] of Object.entries(ROADS)) {
    const P = pts.map(([lo, la]) => mp(lo, la)), cells: number[] = [];
    for (let s = 1; s < P.length; s++) {
      const [ax, ay] = P[s - 1], [bx, by] = P[s], n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2) || 1;
      for (let t = 0; t <= n; t++) {
        const x = Math.round(ax + ((bx - ax) * t) / n), y = Math.round(ay + ((by - ay) * t) / n), i = y * W + x;
        if (x < 0 || y < 0 || x >= W || y >= H || !L[i]) continue;
        if (cells[cells.length - 1] !== i) cells.push(i);
      }
    }
    roads.set(name, cells);
    for (const i of cells) put(i, hex('#6e6458'));
  }
  for (const id of Object.keys(VIG)) {
    const rows = VIG[id], [x0, y0] = vigBox(id);
    rows.forEach((row, v) => [...row].forEach((ch, u) => {
      const x = x0 + u, y = y0 + v, i = y * W + x;
      if (ch === ' ' || x < 0 || y < 0 || x >= W || y >= H) return;
      if (SEA_CH.includes(ch) ? L[i] : !L[i]) return;
      put(i, hex(VPAL[ch]));
      // cień od południa pod budynkiem, gdy niżej nie stoi już nic wysokiego
      const below = rows[v + 1]?.[u] ?? ' ';
      if (TALL_CH.includes(ch) && !TALL_CH.includes(below) && y + 1 < H && L[i + W]) put(i + W, [out[(i + W) * 3], out[(i + W) * 3 + 1], out[(i + W) * 3 + 2]].map((c) => c * 0.62));
    }));
  }
  for (let i = 0; i < W * H; i++) { px[i * 4] = out[i * 3]; px[i * 4 + 1] = out[i * 3 + 1]; px[i * 4 + 2] = out[i * 3 + 2]; px[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  return { cv, roads };
}
/** obrys sprite'a bez przezroczystych brzegów */
const trimmed = new WeakMap<HTMLCanvasElement, number[]>();
function trim(cv: HTMLCanvasElement) {
  const hit = trimmed.get(cv); if (hit) return hit;
  const d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
  let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const r = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; trimmed.set(cv, r); return r;
}
type Rect = [number, number, number, number];
/** miniatury, podpisy, nazwy mórz i ramka sezonu; prostokąty miejsc (punkty projektu) do wskazywania i zbliżeń */
function labels(month: number) {
  const cv = document.createElement('canvas'); cv.width = CW * U; cv.height = CH * U;
  const g = cv.getContext('2d')!; g.scale(U, U); g.imageSmoothingEnabled = false;
  const place: Record<string, Rect> = {}, anchor: Record<string, [number, number]> = {}, rects: { id: string; r: Rect }[] = [];
  const grow = (id: string, r: Rect) => { const q = place[id]; place[id] = q ? [Math.min(q[0], r[0]), Math.min(q[1], r[1]), Math.max(q[2], r[2]), Math.max(q[3], r[3])] : r; };
  g.font = '8px "Press Start 2P", ui-monospace, monospace'; g.textBaseline = 'top';
  for (const [name, lon, lat] of SEAS) { const [x, y] = toCss(lon, lat); g.fillStyle = '#d6f0f4'; g.textAlign = 'center'; g.fillText(name.toUpperCase(), Math.round(x), Math.round(y)); }
  const label = (s: string, x: number, y: number, icon?: string): Rect => {
    g.textAlign = 'left'; const ic = icon ? sprite(icon) : null, iw = ic ? ic.w * 2 + 4 : 0, ih = ic ? ic.h * 2 : 0;
    const w = Math.ceil(g.measureText(s).width) + 8 + iw, X = Math.round(x - w / 2), Y = Math.round(y);
    g.fillStyle = '#1b130c'; g.fillRect(X - 1, Y - 1, w + 2, 14); g.fillStyle = '#fbf4e4'; g.fillRect(X, Y, w, 12); g.fillStyle = '#1b130c'; g.fillText(s, X + 4 + iw, Y + 2);
    // piktogram produktu wystaje nad podpis po lewej
    if (ic) g.drawImage(ic.cv, X + 2, Y + 6 - (ih >> 1), ic.w * 2, ic.h * 2);
    const r: Rect = [X - 1, Math.min(Y - 1, Y + 6 - (ih >> 1)), X + w + 1, Y - 1 + Math.max(14, ih)];
    rects.push({ id: s, r }); return r;
  };
  for (const id of Object.keys(VIG)) {
    // rysunek miejsca jest w terenie (terrain()); tu podpis z piktogramem i, przy dalszym podpisie, kropkowana kreska do rysunku
    const b = vigBox(id), r: Rect = [b[0] * PX, b[1] * PX, b[2] * PX, b[3] * PX], cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
    const [ox, oy] = LAB[id], lx = Math.round(cx + ox), ly = Math.round(cy + oy) - 6;
    anchor[id] = [cx, cy];
    if (Math.hypot(ox, oy) > 30) {
      const n = Math.max(Math.abs(ox), Math.abs(oy)) / 3; g.fillStyle = '#1b130c';
      for (let t = 0; t <= n; t++) if (t % 2 === 0) {
        const x = cx + (ox * t) / n, y = cy + (oy * t) / n;
        if (x > r[0] - 2 && x < r[2] + 2 && y > r[1] - 2 && y < r[3] + 2) continue;
        g.fillRect(Math.round(x / 3) * 3, Math.round(y / 3) * 3, 3, 3);
      }
    }
    grow(id, [r[0] - 3, r[1] - 3, r[2] + 3, r[3] + 3]); rects.push({ id: id + ' sprite', r });
    grow(id, label(SHORT[id].toUpperCase(), lx, ly, PLACE_ICON[id]));
  }
  { const [x, y] = toCss(...CITY); const X = Math.round(x / 3) * 3, Y = Math.round(y / 3) * 3;
    // mini miasto z pikseli: dachy i kopuła
    const B = [[0, 0, '#c9603a'], [3, 0, '#e8dcc0'], [6, 0, '#c9603a'], [-3, 3, '#e8dcc0'], [0, 3, '#c9603a'], [3, 3, '#e8dcc0'], [6, 3, '#e8dcc0'], [9, 3, '#c9603a'], [3, -3, '#d9a441']] as const;
    for (const [dx, dy, c] of B) { g.fillStyle = c; g.fillRect(X + dx * 2, Y + dy * 2 - 6, 6, 6); }
    g.fillStyle = '#1b130c'; g.fillRect(X - 6, Y + 12, 30, 3);
    const r = label('PALERMO', X + 22, Y + 18);
    for (const id of TOWN) { place[id] = [Math.min(X - 8, r[0]), Y - 14, r[2], r[3]]; anchor[id] = [X + 8, Y + 4]; } }
  // podpis pod szczytem, z prawej: nad szczytem idzie dym
  label('ETNA', toCss(...ETNA)[0] + 30, toCss(...ETNA)[1] + 4);
  g.textAlign = 'left'; g.fillStyle = '#fbf4e4'; g.font = '16px "Press Start 2P", ui-monospace, monospace'; g.fillText('SICILIA', 22, CH - 46);
  // ramka „w sezonie”: produkty z mapy, których miesiąc jest teraz
  const now = PRODS.filter((p) => p.months.includes(month));
  if (now.length) {
    g.font = '8px "Press Start 2P", ui-monospace, monospace';
    // w prawym górnym rogu: lewy zajmuje mini-mapka regionu (demos.ts)
    const w = 184, X = CW - 10 - w, Y = 12, h = 22 + now.length * 18;
    g.fillStyle = '#1b130c'; g.fillRect(X - 2, Y - 2, w + 4, h + 4); g.fillStyle = '#fbf4e4'; g.fillRect(X, Y, w, h);
    g.fillStyle = '#b8321f'; g.fillRect(X, Y, w, 15); g.fillStyle = '#fbf4e4'; g.fillText(`${MONTHS[month].toUpperCase()} · IN SEASON`, X + 6, Y + 4);
    now.forEach((p, i) => {
      const s = sprite(p.icon), yy = Y + 20 + i * 18;
      g.drawImage(s.cv, X + 6, yy + 7 - s.h, s.w * 2, s.h * 2);
      g.fillStyle = '#1b130c'; g.fillText(p.name.toUpperCase(), X + 10 + s.w * 2, yy + 3);
    });
    rects.push({ id: 'season box', r: [X - 2, Y - 2, X + w + 2, Y + h + 2] });
  }
  return { cv, place, anchor, rects };
}

/* ---------- warstwa życia: auta, statki, dym, wiatraki, iskry, chmury, piktogramy produktów ---------- */
function along(P: [number, number][], cum: number[], d: number): [number, number] {
  let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
  const t = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
  return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t];
}
type Ship = { path: [number, number][]; v: number; kind: 'ferry' | 'hydro' | 'fish' | 'sail' | 'feluca' | 'tonnara'; loop?: boolean; o: number };
const SHIPS: Ship[] = [
  { kind: 'ferry', v: 4, o: 0, path: [[13.37, 38.14], [13.42, 38.3], [13.6, 38.6], [13.75, 38.95]] },
  { kind: 'ferry', v: 4, o: 0.55, path: [[13.37, 38.14], [13.42, 38.3], [13.6, 38.6], [13.75, 38.95]] },
  { kind: 'hydro', v: 9, o: 0.2, path: [[15.25, 38.22], [15.28, 38.29], [15.2, 38.34], [15.05, 38.44], [15.0, 38.465]] },
  { kind: 'ferry', v: 3, o: 0.1, path: [[15.57, 38.2], [15.7, 38.22], [15.88, 38.23]] },
  { kind: 'ferry', v: 3, o: 0.6, path: [[15.57, 38.2], [15.7, 38.22], [15.88, 38.23]] },
  { kind: 'hydro', v: 7, o: 0.4, path: [[12.49, 38.02], [12.42, 37.98], [12.36, 37.94]] },
  { kind: 'ferry', v: 4, o: 0.3, path: [[15.11, 37.49], [15.3, 37.35], [15.4, 37.1], [15.24, 36.8], [15.17, 36.55], [15.05, 36.4]] },
  { kind: 'fish', v: 1.6, o: 0.0, loop: true, path: [[12.57, 37.6], [12.45, 37.45], [12.7, 37.3], [12.85, 37.45], [12.58, 37.55]] },
  { kind: 'fish', v: 1.4, o: 0.5, loop: true, path: [[12.55, 37.6], [12.3, 37.5], [12.25, 37.3], [12.55, 37.25], [12.6, 37.55]] },
  { kind: 'fish', v: 1.2, o: 0.2, loop: true, path: [[13.55, 37.15], [13.5, 36.95], [13.85, 36.9], [13.85, 37.03]] },
  { kind: 'tonnara', v: 0.8, o: 0.3, loop: true, path: [[12.83, 38.1], [12.8, 38.14], [12.88, 38.15], [12.88, 38.11]] },
  { kind: 'feluca', v: 1.2, o: 0.6, loop: true, path: [[15.64, 38.3], [15.72, 38.33], [15.75, 38.18], [15.66, 38.12]] },
  { kind: 'sail', v: 2, o: 0.1, loop: true, path: [[13.22, 38.27], [13.4, 38.33], [13.55, 38.24], [13.42, 38.24]] },
  { kind: 'sail', v: 2.2, o: 0.7, loop: true, path: [[14.0, 38.2], [14.15, 38.35], [14.35, 38.3], [14.2, 38.15]] },
  { kind: 'sail', v: 1.8, o: 0.4, loop: true, path: [[15.35, 37.3], [15.5, 37.42], [15.6, 37.25], [15.45, 37.18]] },
];
function life(roads: Map<string, number[]>, month: number) {
  const { W, H, L, dSea } = raster();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  const sea = (x: number, y: number) => { const X = Math.round(x), Y = Math.round(y); return X < 0 || Y < 0 || X >= W || Y >= H || !L[Y * W + X]; };
  const rnd = (i: number) => h3(i * 31 + 7, i * 17 + 3);
  // nazwy mórz (punkty projektu): statki nie pływają pod napisem
  const underSeaName = (x: number, y: number) => SEAS.some(([nm, lo, la]) => { const [cx, cy] = toCss(lo, la), hw = nm.length * 4 + 8; return x > cx - hw && x < cx + hw && y > cy - 6 && y < cy + 14; });

  const cars: { cells: number[]; v: number; o: number; dir: 1 | -1; kind: number }[] = [];
  const CAR = ['#e8463a', '#fbf4e4', '#f2c53d', '#3d7fd0', '#e8463a', '#fbf4e4'];
  const traffic: Record<string, number> = { A19: 14, A29: 7, A29dir: 3, A20: 7, A18n: 5, A18s: 3 };
  let ci = 0;
  for (const [name, n] of Object.entries(traffic)) {
    const cells = roads.get(name) ?? [];
    for (let j = 0; j < n; j++, ci++) cars.push({ cells, v: 5 + rnd(ci) * 5, o: rnd(ci + 99) * cells.length, dir: j % 2 ? 1 : -1, kind: name === 'A19' && j % 3 === 0 ? 1 : 0 });
  }
  const ships = SHIPS.filter((s) => s.kind !== 'feluca' || mon('swordfish').includes(month)).map((s) => {
    const P = s.path.map(([lo, la]) => mp(lo, la)); if (s.loop) P.push(P[0]);
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const len = cum[cum.length - 1];
    if (import.meta.env.DEV) {
      // kontrola: trasa co pół punktu na wodzie i nie pod nazwą morza (port i wyjście z ramki mogą dotykać brzegu)
      let bad = 0; for (let d = 2; d < len - 2; d += 0.5) { const [x, y] = along(P, cum, d); if (!sea(x, y) || underSeaName(x * PX, y * PX)) bad++; }
      if (bad) console.warn('sicilia-2d: ship path over land or a sea name', s.kind, s.path[0], bad);
    }
    return { ...s, P, cum, len };
  });
  const mills = [mp(12.51, 37.955), mp(12.505, 37.925)];
  const etna = mp(...ETNA);
  const sparks: [number, number, number][] = [];
  for (let i = 0, n = 0; n < 70 && i < 5000; i++) { const x = Math.floor(rnd(i) * W), y = Math.floor(rnd(i + 5000) * H); if (!L[y * W + x] && dSea[y * W + x] > 4) { sparks.push([x, y, rnd(i + 9000)]); n++; } }
  const clouds = [{ x: 30, y: 40 }, { x: 150, y: 120 }, { x: 220, y: 30 }];
  const marks = PRODS.map((p) => {
    const [x, y] = mp(p.lon, p.lat), [ox, oy] = p.off ?? [0, 0], s = sprite(p.icon);
    const mx = Math.round(x + ox), my = Math.round(y + oy);
    return { p, s, x, y, mx, my, now: p.months.includes(month), r: [(mx - (s.w >> 1)) * PX, (my - s.h - 1) * PX, (mx + (s.w >> 1) + 1) * PX, (my + 1) * PX] as Rect };
  });

  const draw = (t: number, night: boolean) => {
    g.clearRect(0, 0, W, H);
    const px = (x: number, y: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (const [x, y, ph] of sparks) { const f = (t * 0.35 + ph * 7) % 3; if (f < 0.25) px(x, y, night ? '#5d7fa8' : '#d6f3f6'); else if (f < 0.4 && !night) px(x, y, '#8fd3e0'); }
    // auta: dwie komórki drogi; ciężarówki z pomarańczami na A19; nocą reflektory
    for (const c of cars) {
      if (!c.cells.length) continue;
      const n = c.cells.length, pos = (((c.o + c.dir * t * c.v) % n) + n) % n, i = c.cells[Math.floor(pos)], j = c.cells[(Math.floor(pos) - c.dir + n) % n];
      const col = night ? '#ffe9a0' : c.kind ? '#fbf4e4' : CAR[(c.o | 0) % CAR.length];
      px(i % W, (i / W) | 0, col); px(j % W, (j / W) | 0, night ? '#c8392b' : c.kind ? '#f39a2b' : col);
    }
    for (const s of ships) {
      let d: number, flip = false;
      if (s.loop) d = (s.o * s.len + t * s.v) % s.len;
      else { const cyc = s.len * 2 + 16, u = (s.o * cyc + t * s.v) % cyc; d = u < s.len ? u : u < s.len + 8 ? s.len : u < s.len * 2 + 8 ? s.len * 2 + 8 - u : 0; flip = u >= s.len + 8; }
      const [x, y] = along(s.P, s.cum, d), [x2] = along(s.P, s.cum, Math.min(s.len, d + 1));
      let dx = Math.sign(x2 - x) || 1; if (flip) dx = -dx;
      const X = Math.round(x), Y = Math.round(y), bob = Math.floor(t * 2 + s.o * 10) % 4 === 0 ? 1 : 0;
      if (X < -4 || X > W + 4) continue;
      // kilwater za rufą, wzdłuż trasy
      const back = flip ? 1 : -1;
      const wake = (n: number) => { for (let w = 1; w <= n; w++) if ((Math.floor(t * 6) + w) % 3) { const [wx, wy] = along(s.P, s.cum, Math.max(0, Math.min(s.len, d + back * (w + 1)))); px(wx, wy, night ? '#4f6f96' : w < 2 ? '#e6f7f8' : '#a9dde6'); } };
      const hull = night ? '#ffe9a0' : '#fbf4e4';
      if (s.kind === 'ferry') { wake(4); px(X, Y, hull); px(X - dx, Y, hull); px(X + dx, Y, hull); px(X, Y - 1, '#c8392b'); px(X - dx, Y - 1, hull); }
      else if (s.kind === 'hydro') { wake(5); px(X, Y, '#f2c53d'); px(X + dx, Y, hull); }
      else if (s.kind === 'fish') { if (Math.floor(t * 4) % 2) px(X - dx, Y, '#e6f7f8'); px(X, Y + bob, '#3d7fd0'); px(X + dx, Y + bob, hull); px(X, Y - 1 + bob, night ? '#ffe9a0' : '#7a4a2a'); }
      else if (s.kind === 'tonnara') { px(X, Y + bob, '#1b130c'); px(X + 1, Y + bob, '#1b130c'); }
      else if (s.kind === 'feluca') { px(X, Y + bob, '#7a4a2a'); px(X + 1, Y + bob, '#7a4a2a'); px(X - 1, Y + bob, '#7a4a2a'); for (let m = 1; m <= 4; m++) px(X, Y - m + bob, '#3a2a1e'); px(X + 1, Y - 4 + bob, '#1b130c'); }
      else { px(X, Y + bob, '#7a4a2a'); px(X + 1, Y + bob, '#7a4a2a'); px(X, Y - 1 + bob, hull); px(X, Y - 2 + bob, hull); px(X + dx, Y - 1 + bob, hull); }
    }
    // wiatraki salin: ciemne śmigła na zmianę + i x (białe znikały na jasnych salinach)
    for (const [mx, my] of mills) {
      const X = Math.round(mx), Y = Math.round(my) - 2, f = Math.floor(t * 3) % 2;
      px(X, Y + 1, '#e8dcc0'); px(X, Y + 2, '#e8dcc0'); px(X, Y, '#7a4a2a');
      for (const [a, b] of f ? [[1, 0], [-1, 0], [0, -1], [0, 1]] : [[1, 1], [-1, -1], [1, -1], [-1, 1]]) if (!(a === 0 && b === 1)) px(X + a, Y + b, '#3a2a1e');
    }
    // dym Etny: kłęby co 0,7 s, wiatr na wschód; nocą żar w kraterze
    if (night && Math.floor(t * 3) % 2) px(etna[0], etna[1] - 1, '#ff7a2a');
    for (let j = 0; j < 9; j++) {
      const age = (t + j * 0.7) % 6.3, sz = age < 1.5 ? 1 : age < 4 ? 2 : 3, a = 1 - age / 6.3;
      const x = etna[0] + age * 1.6 + Math.sin(age * 1.7 + j) * 0.6, y = etna[1] - 2 - age * 1.9;
      g.fillStyle = night ? `rgba(150,140,150,${(0.7 * a).toFixed(2)})` : `rgba(232,226,214,${(0.95 * a).toFixed(2)})`; g.fillRect(Math.round(x - sz / 2), Math.round(y - sz / 2), sz, sz);
    }
    if (!night) for (const c of clouds) {
      const x = ((c.x + t * 1.1) % (W + 40)) - 20, y = c.y, shp = [[1, -2, 3, 1], [5, -2, 2, 1], [0, -1, 8, 1], [-1, 0, 10, 1], [0, 1, 8, 1]];
      g.fillStyle = 'rgba(10,30,40,0.18)'; for (const [a, b, w, h] of shp) g.fillRect(Math.round(x + a + 3), y + b + 4, w, h);
      g.fillStyle = 'rgba(255,255,255,0.88)'; for (const [a, b, w, h] of shp) g.fillRect(Math.round(x + a), y + b, w, h);
    }
    // piktogramy produktów: w sezonie podskakują i błyszczą
    for (const m of marks) {
      if (m.p.off) { const n = Math.max(Math.abs(m.mx - m.x), Math.abs(m.my - m.y)); for (let q = 0; q <= n; q += 2) px(m.x + ((m.mx - m.x) * q) / n, m.y + ((m.my - m.y) * q) / n, '#1b130c'); }
      const up = m.now && Math.floor(t * 2.5) % 2 ? 1 : 0, X = m.mx - (m.s.w >> 1), Y = m.my - m.s.h - up;
      g.fillStyle = 'rgba(27,19,12,0.35)'; g.fillRect(X + 1, m.my, m.s.w - 2, 1);
      g.drawImage(m.s.cv, X, Y);
      if (m.now && Math.floor(t * 1.3 + m.mx) % 3 === 0) { px(X + m.s.w, Y, '#fff6c8'); px(X + m.s.w - 1, Y - 1, '#fff6c8'); }
    }
  };
  return { cv, draw, marks };
}

/* ---------- Board ---------- */
let spritesMemo: Record<string, HTMLCanvasElement> | null = null;
const plotSprites = () => (spritesMemo ??= engineFor(PALERMO).renderPlotSprites(PALERMO));
/** prostokąty miejsc (punkty projektu) z ostatnio zbudowanej mapy: zbliżenia biorą stąd punkt zaczepienia */
let placeMemo: { place: Record<string, Rect>; anchor: Record<string, [number, number]> } | null = null;

export function createBoard(cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}): Board {
  cv.width = CW * U; cv.height = CH * U;
  const ctx = cv.getContext('2d')!;
  const month = today().getMonth() + 1;
  const { W, H } = raster();
  const base = terrain(month), lf = life(base.roads, month), sprites = plotSprites();
  let top = labels(month);
  placeMemo = { place: top.place, anchor: top.anchor };
  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const known: Record<string, number> = {};
  TAGS.forEach((t, i) => { if (t) known[t.id] = i; });
  const T = new Proxy(known, { get: (o, k) => o[k as string] ?? 0 });
  if (import.meta.env.DEV) {
    // kontrola: piktogramy produktów nie nachodzą na miniatury i podpisy
    const all = [...top.rects, ...lf.marks.map((m) => ({ id: m.p.id, r: m.r }))];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i].r, b = all[j].r, same = all[i].id.replace(' sprite', '').toUpperCase() === all[j].id || all[j].id.replace(' sprite', '').toUpperCase() === all[i].id;
      if (!same && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) console.warn('sicilia-2d: overlap', all[i].id, '×', all[j].id);
    }
  }
  let hl = 0, night = !!opts.night, raf = 0, last = -1, dead = false, t = 4;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rectOf = (tag: number): Rect | null => { const t = TAGS[tag]; return t ? top.place[t.id] ?? null : null; };
  function frame() {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base.cv, 0, 0, W * PX * U, H * PX * U);
    if (night) { ctx.fillStyle = 'rgba(14,22,58,0.55)'; ctx.fillRect(0, 0, cv.width, cv.height); }
    lf.draw(t, night);
    ctx.drawImage(lf.cv, 0, 0, W * PX * U, H * PX * U);
    ctx.drawImage(top.cv, 0, 0);
    // wskazane miejsce: czerwona ramka w pikselach mapy
    const r = rectOf(hl);
    if (r) {
      const a = PX * U, x0 = Math.floor((r[0] - 4) / PX) * a, y0 = Math.floor((r[1] - 4) / PX) * a, x1 = Math.ceil((r[2] + 4) / PX) * a, y1 = Math.ceil((r[3] + 4) / PX) * a;
      ctx.fillStyle = '#fbf4e4'; ctx.fillRect(x0 - a / 2, y0 - a / 2, x1 - x0 + a, a / 2); ctx.fillRect(x0 - a / 2, y1, x1 - x0 + a, a / 2); ctx.fillRect(x0 - a / 2, y0, a / 2, y1 - y0); ctx.fillRect(x1, y0, a / 2, y1 - y0);
      ctx.fillStyle = '#b8321f'; ctx.fillRect(x0, y0, x1 - x0, a / 2); ctx.fillRect(x0, y1 - a / 2, x1 - x0, a / 2); ctx.fillRect(x0, y0, a / 2, y1 - y0); ctx.fillRect(x1 - a / 2, y0, a / 2, y1 - y0);
    }
    // miniatura działki z planszy nad wskazanym miejscem (na mapie miejsca są narysowane w terenie)
    const tg = TAGS[hl], sp = tg && sprites[tg.id];
    if (r && sp) {
      const [sx, sy, sw, shh] = trim(sp), f = Math.max(...[1, 0.5, 1 / 3].filter((q) => sw * q <= 84 && shh * q <= 70), 1 / 3);
      const dw = Math.round(sw * f), dh = Math.round(shh * f), pad = 4;
      let x = Math.round((r[0] + r[2]) / 2 - dw / 2 - pad), y = Math.round(r[1] - dh - 2 * pad - 8);
      if (y < 6) y = Math.round(r[3] + 8);
      x = Math.max(6, Math.min(CW - dw - 2 * pad - 6, x));
      ctx.fillStyle = '#1b130c'; ctx.fillRect((x - 1) * U, (y - 1) * U, (dw + 2 * pad + 2) * U, (dh + 2 * pad + 2) * U);
      ctx.fillStyle = '#fbf4e4'; ctx.fillRect(x * U, y * U, (dw + 2 * pad) * U, (dh + 2 * pad) * U);
      ctx.drawImage(sp, sx, sy, sw, shh, (x + pad) * U, (y + pad) * U, dw * U, dh * U);
    }
    // pomniejszona mapa wygładzana (ostrzejsze podpisy), przybliżona: piksele jak na planszach
    const ir = cv.clientWidth && cv.clientWidth < cv.width * 0.98 ? 'auto' : 'pixelated';
    if (cv.style.imageRendering !== ir) cv.style.imageRendering = ir;
  }
  const loop = (ms: number) => { if (dead) return; const f = Math.floor(ms / 83); if (f !== last) { last = f; t = f / 12; frame(); } raf = requestAnimationFrame(loop); };
  const redraw = () => { if (reduced) frame(); };
  frame();
  if (!reduced) raf = requestAnimationFrame(loop);
  // podpisy pikselowym fontem (Press Start 2P z Google Fonts, passport.css): gdy dojdzie później, rysujemy je jeszcze raz
  const onFonts = () => { if (dead) return; top = labels(month); placeMemo = { place: top.place, anchor: top.anchor }; frame(); };
  document.fonts?.addEventListener('loadingdone', onFonts);
  void document.fonts?.load('8px "Press Start 2P"').then((f) => { if (f.length) onFonts(); });

  // podpowiedź nad piktogramem produktu (miejsca opisuje panel obok)
  const tip = document.createElement('div');
  tip.className = 'cp-map2d-tip'; tip.hidden = true;
  tip.style.cssText = 'position:fixed;z-index:50;max-width:240px;padding:7px 9px 8px;background:#fbf4e4;border:2px solid #1b130c;box-shadow:3px 3px 0 #1b130c;font:12px/1.4 "Libre Franklin",system-ui,sans-serif;color:#2a1c12;pointer-events:none';
  document.body.append(tip);
  const toCanvas = (cx: number, cy: number) => { const b = cv.getBoundingClientRect(); return [((cx - b.left) * cv.width) / b.width / U, ((cy - b.top) * cv.height) / b.height / U]; };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const [x, y] = toCanvas(e.clientX, e.clientY), m = lf.marks.find((q) => x >= q.r[0] && x <= q.r[2] && y >= q.r[1] && y <= q.r[3]);
    if (!m) { tip.hidden = true; return; }
    tip.innerHTML = `${m.p.tip}${m.now ? '<br><b style="display:inline-block;margin-top:4px;padding:1px 5px;background:#b8321f;color:#fbf4e4;font-size:10px;letter-spacing:.06em">IN SEASON NOW</b>' : ''}`;
    tip.hidden = false;
    tip.style.left = `${Math.min(e.clientX + 14, innerWidth - 256)}px`; tip.style.top = `${Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 6)}px`;
  };
  const onLeave = () => { tip.hidden = true; };
  cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerleave', onLeave);

  return {
    size: [CW * U, CH * U], tags: TAGS, T,
    destroy() { dead = true; cancelAnimationFrame(raf); document.fonts?.removeEventListener('loadingdone', onFonts); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerleave', onLeave); tip.remove(); cv.style.imageRendering = ''; },
    rotate() {},
    setNight(v) { night = v; redraw(); },
    highlight(tag) { if (tag !== hl) { hl = tag; frame(); } },
    setQuiet() {},
    tagAt(clientX, clientY) {
      const [x, y] = toCanvas(clientX, clientY);
      // znak Palermo prowadzi do pierwszego miejsca w mieście (zbliżenie pokazuje cały kafel miasta)
      for (const [id, r] of Object.entries(top.place)) if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return T[TOWN.includes(id) ? TOWN[0] : id];
      return 0;
    },
    bounds: () => [0, 0, CW * U, CH * U],
    mainBounds: () => [0, 0, CW * U, CH * U],
    setSigns() {},
    plotSprites,
    signAt: () => null,
    tagBounds(tag) { const r = rectOf(tag); return r ? [r[0] * U, r[1] * U, r[2] * U, r[3] * U] : null; },
    rot: () => 0,
    // płótno mapy jest płaskie: punkt „świata” to punkt płótna (zbliżenia przypinają się tym do mapy)
    project: (x, y) => [x, y],
    hide() {},
  };
}

/* ---------- zbliżenia: działki z dawnej planszy Palermo 3×3, nad miniaturą miejsca ---------- */
/** działka [i, j] albo kafel główny miasta; `w`: szerokość zbliżenia na płótnie mapy (umowna) */
const PLOTS: Record<string, { slot?: [number, number]; tags: string[]; byTag?: boolean; w: number }> = {
  trapani: { slot: [0, 0], tags: ['trapani'], w: 420 },
  marsala: { slot: [0, 1], tags: ['marsala', 'belice'], w: 420 },
  modica: { slot: [0, 2], tags: ['modica', 'ragusano'], w: 420 },
  tonnara: { slot: [1, 0], tags: ['tonnara'], w: 420 },
  // Bronte stoi na działce Katanii (na makiecie 3D nie miał zbliżenia, bo na wyspie leży za Etną)
  catania: { slot: [1, 2], tags: ['catania', 'granita', 'bronte'], w: 420 },
  mondello: { slot: [2, 0], tags: ['mondello'], w: 420 },
  eolie: { slot: [2, 2], tags: ['eolie'], w: 420 },
  centro: { tags: TOWN, byTag: true, w: 680 },
};
const made2d = new Map<string, Closeup>();
export function closeup2d(tagId: string): Closeup | null {
  const id = Object.keys(PLOTS).find((k) => PLOTS[k].tags.includes(tagId));
  if (!id) return null;
  const hit = made2d.get(id); if (hit) return hit;
  const d = PLOTS[id], n = d.slot ? SAT : N, wx0 = d.slot ? SLOT[d.slot[0]] : MO, wy0 = d.slot ? SLOT[d.slot[1]] : MO;
  const scn: [number, number, number] = [wx0 + n / 2, wy0 + n / 2, 0];
  const eng = engineFor(PALERMO);
  /** po zbudowaniu: prostokąt działki na jej płótnie i środek działki na nim */
  let box: Rect | null = null, mid: [number, number] = [0, 0];
  const scale = () => (box ? d.w / (box[2] - box[0]) : 0.5);
  const c: Closeup = {
    key: `sic-2d-${id}`, city: PALERMO,
    make: { ...eng, // bez przyciemniania reszty działki przy wskazanym miejscu: zbliżenie stoi w pełnych kolorach nad pełną mapą
    createBoard: (cv, city, o) => { const b = eng.createBoard(cv, city, { ...o, noDim: true }); box = b.bounds(); mid = b.project(...scn); return b; } },
    only: (x, y) => { const u = x - wx0, v = y - wy0; return u >= 0 && v >= 0 && u < n && v < n; },
    get scale() { return scale(); },
    byTag: !!d.byTag, zoomMax: 4.5, hide: [],
    pin() {
      if (!box || !placeMemo) return null;
      // zaczep: miniatura miejsca; zbliżenie przesunięte tak, żeby całe leżało na mapie
      const s = scale(), a = placeMemo.anchor[d.tags[0]] ?? [CW / 2, CH / 2];
      let ax = a[0] * U, ay = a[1] * U;
      const l = (box[0] - mid[0]) * s, r = (box[2] - mid[0]) * s, t = (box[1] - mid[1]) * s, b = (box[3] - mid[1]) * s, m = 12 * U;
      ax = Math.max(m - l, Math.min(CW * U - m - r, ax)); ay = Math.max(m - t, Math.min(CH * U - m - b, ay));
      return { isl: [ax, ay, 0], scn };
    },
  };
  made2d.set(id, c);
  return c;
}

export const SICILIA_2D_LEDE = 'All of Sicily as a flat pixel map, north at the top. Each place has its food beside its name, and groves, orchards, vineyards and salt pans show what grows where; the fruit on the trees follows the months. Cars run on the motorways, ferries and fishing boats cross the sea and Etna smokes. Places are drawn much larger than they really are. Pick one to see its plot up close.';
export const SICILIA_2D_ALT = 'Pixel-art map of Sicily seen from above with north at the top: green coasts, golden wheat in the interior, forests in the northern mountains and dark Etna in the east with smoke drifting from the crater. Small models of the food places stand around the island on dotted leader lines, each with a label and a food pictogram; citrus groves near Catania and Siracusa, vineyards at Marsala and salt pans at Trapani. Tiny cars move along the grey motorways and ferries, hydrofoils and fishing boats cross the blue sea.';
export const OSM_CREDIT = 'Motorways: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL 1.0.';
