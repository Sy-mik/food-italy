// Borgo Mondello „na wesoło”: mała plansza 120 × 120 pól z dużymi, przerysowanymi budowlami i postaciami, jak plansze stolic.
// OSM służy tu tylko za wzór: z danych zbliżenia (mondello-borgo) wzięty jest układ — zatoka z plażą biegnącą łukiem na
// południowy zachód, borgo z portem i placem z wieżą na północy, zakład kąpielowy na palach w wodzie przy plaży.
// Reszta jest umowna: kształt brzegu to gładka krzywa, domy stoją na regularnych działkach, promenada, ulica, mola,
// kabiny, parasole, budka ratownika, kiosk, stragan i wszystko, co się rusza, to scenografia, nie dane o miejscu.
// Widz na morzu jak na pozostałych planszach okolicy (północ = [1, -1]).
// Do obejrzenia: #explainer/areas/mondello-capo-gallo z ?board=mondello-play.
import { COATS, M, h3 } from '../../capitals/materials';
import type { CityActors, Mat, World } from '../../capitals/engine';
import type { AreaBoard } from './types';

const N = 120;
/** linia brzegu plaży: dla wiersza y pole x, od którego zaczyna się woda */
export const xsPlay = (y: number) => 70 - 36 * Math.pow(Math.max(0, Math.min(1, (y - 34) / 85)), 0.85);

/** Budowa planszy o szerokości N i długości NY pól wzdłuż plaży (y), z linią brzegu `xs`. Borgo, port i zakład kąpielowy
 *  stoją zawsze w tych samych polach; dłuższa plansza dostaje dalszy ciąg plaży, promenady i domów. */
export function makeBuild(NY: number, xs: (y: number) => number) {
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < NY;
const sea = (x: number, y: number) => y >= 34 && x > xs(y);
const sand = (x: number, y: number) => !sea(x, y) && y >= 31 && x >= xs(Math.max(y, 34)) - 7 && x <= 73;
/** mola portu: długie z ramieniem zamykającym basen i krótsze */
const pier = (x: number, y: number) => (x >= 86 && x <= 87 && y >= 34 && y <= 66) || (y >= 65 && y <= 66 && x >= 86 && x <= 100) || (x >= 100 && x <= 101 && y >= 34 && y <= 52);
const PZ = [88, 110, 5, 26], TX = 99, TY = 15;
const piazza = (x: number, y: number, m = 0) => x >= PZ[0] - m && x <= PZ[1] + m && y >= PZ[2] - m && y <= PZ[3] + m;
const WALLS = ['palT1', 'palP', 'palO', 'palT2', 'napP', 'napO', 'napR', 'siTurq', 'napW'], PITCH = 13;
const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], NB8 = [...NB4, [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** odległość (4 kierunki) od pól `seed` po polach `pass` */
function spread(seed: (x: number, y: number) => boolean, pass: (x: number, y: number) => boolean) {
  const d = new Int16Array(N * NY).fill(999), q: number[] = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (seed(x, y)) { d[y * N + x] = 0; q.push(y * N + x); }
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % N, y = (q[k] / N) | 0;
    for (const [dx, dy] of NB4) { const nx = x + dx, ny = y + dy, i = ny * N + nx; if (inside(nx, ny) && pass(nx, ny) && d[i] > d[q[k]] + 1) { d[i] = d[q[k]] + 1; q.push(i); } }
  }
  return (x: number, y: number) => (inside(x, y) ? d[y * N + x] : 999);
}

function build(w: World): CityActors {
  const { T, tag, set, get, B, strata, grass, person, palazzo, light, bulb } = w;
  const BEACH = T['mondello-beach'];
  const land = (x: number, y: number) => !sea(x, y) && !sand(x, y);
  const dL = spread((x, y) => !land(x, y), land);                 // ląd: jak daleko od piasku albo wody
  const dShore = spread((x, y) => !sea(x, y), sea);               // woda: jak daleko od brzegu
  const dSand = spread(sand, sea);                                // woda: jak daleko od plaży
  const lotOk = (x: number, y: number) => inside(x, y) && land(x, y) && dL(x, y) >= 9 && !piazza(x, y, 2);

  /* ---------- teren ---------- */
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) {
    const k = h3(x, y, 0);
    if (sea(x, y)) {
      tag(0);
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (dShore(x, y) <= 3 ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      if (pier(x, y)) { set(x, y, 0, k < 0.5 ? 'siRock' : 'siRock2'); set(x, y, 1, 'stoneL'); }
      continue;
    }
    const d = dL(x, y);
    let m: Mat;
    if (sand(x, y)) { tag(BEACH); m = k < 0.5 ? 'sand' : 'sand2'; }
    else {
      tag(0);
      if (piazza(x, y)) m = Math.round(Math.hypot(x - TX, y - TY)) % 4 === 3 || !piazza(x, y, -1) ? 'cobble' : 'paveL';
      else if (d <= 2) m = 'paveL';
      else if (d <= 6) m = 'side2';
      else if (d <= 8) m = 'side1';
      else if ((x - 2) % PITCH === 0 || (y - 2) % PITCH === 0) m = 'cobble';
      else m = k < 0.04 ? 'flowY' : k < 0.07 ? 'flowW' : grass(x, y);
    }
    set(x, y, 0, m);
    strata(x, y);
  }

  /* ---------- drzewa ---------- */
  const palm = (x: number, y: number, h = 5) => {
    for (let z = 1; z <= h; z++) set(x, y, z, 'palmT');
    set(x, y, h + 1, 'palmL');
    for (const [dx, dy] of NB4) { set(x + dx, y + dy, h + 1, 'palmL2'); set(x + dx * 2, y + dy * 2, h, 'palmL'); }
  };
  const pine = (x: number, y: number) => {
    for (let z = 1; z <= 3; z++) set(x, y, z, 'trunk');
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { set(x + dx, y + dy, 4, h3(x + dx, y + dy, 41) < 0.5 ? 'pine1' : 'pine2'); if (!dx || !dy) set(x + dx, y + dy, 5, 'pine2'); }
    set(x, y, 6, 'pine1');
  };

  /* ---------- domy na działkach: przy promenadzie ze sklepami i markizami ---------- */
  w.seed(11);
  for (let gy = 2; gy + 9 < NY; gy += PITCH) for (let gx = 2; gx + 10 < N; gx += PITCH) {
    if (h3(gx, gy, 3) < 0.16) continue;                           // pusta działka: ogród
    const ix = (h3(gx, gy, 1) * 3) | 0, iy = (h3(gx, gy, 2) * 3) | 0;
    const x0 = gx + 2 + (ix === 2 ? 1 : 0), x1 = gx + 10 - ix, y0 = gy + 2 + (iy === 2 ? 1 : 0), y1 = gy + 9 - iy;
    let ok = true, near = 999;
    for (let y = y0 - 1; y <= y1 + 1 && ok; y++) for (let x = x0 - 1; x <= x1 + 1; x++) { if (!lotOk(x, y)) { ok = false; break; } near = Math.min(near, dL(x, y)); }
    if (!ok) continue;
    const k = h3(gx, gy, 5), front = near < 14;
    palazzo({ x0, x1, y0, y1, h: front ? 11 : k < 0.45 ? 6 : k < 0.9 ? 11 : 16, wall: WALLS[(h3(gx, gy, 7) * WALLS.length) | 0], trim: 'trimW', per: 3, R: 3, chim: 1, shut: k < 0.5 ? 'shutG' : 'shutB', shops: front });
  }
  // ogrody: pinie i palmy tam, gdzie nie stanął dom
  for (let y = 2; y < NY - 2; y += 2) for (let x = 2; x < N - 2; x += 2) {
    if (!lotOk(x, y) || (x - 2) % PITCH < 2 || (y - 2) % PITCH < 2) continue;
    let free = true; for (let dy = -2; dy <= 2 && free; dy++) for (let dx = -2; dx <= 2; dx++) if (get(x + dx, y + dy, 1) || get(x + dx, y + dy, 4)) { free = false; break; }
    const k = h3(x, y, 43);
    if (free && k < 0.3) (k < 0.08 ? palm : pine)(x, y);
  }
  // palmy wzdłuż promenady
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (land(x, y) && dL(x, y) === 2 && !piazza(x, y) && (x * 3 + y * 5) % 23 === 0 && !get(x - 1, y, 6) && !get(x, y - 1, 6) && !get(x + 2, y, 5) && !get(x, y + 2, 5)) palm(x, y, 6);

  /* ---------- plac z wieżą (pole z OSM, przeskalowane) i stolikami ---------- */
  for (let z = 1; z <= 18; z++) {
    const r = z <= 4 ? 5.6 - z * 0.3 : z <= 15 ? 4 : 4.8;
    for (let y = TY - 6; y <= TY + 6; y++) for (let x = TX - 6; x <= TX + 6; x++) {
      const dd = Math.hypot(x - TX, y - TY); if (dd > r) continue;
      if (z === 18 && (dd < r - 1.3 || (Math.round(Math.atan2(y - TY, x - TX) * 5) & 1))) continue;
      const slit = (z === 9 || z === 10 || z === 13) && dd > r - 1 && (x === TX || y === TY);
      set(x, y, z, z <= 4 ? 'siRock2' : z >= 16 ? 'stoneL' : slit ? 'slit' : h3(x, y, z) < 0.2 ? 'siRock2' : 'siRock');
    }
  }
  light({ x: TX + 6, y: TY + 6, z: 4, r: 14, c: [1, 0.8, 0.45], p: 0.9 });
  const AWN = ['awnR', 'awnW', 'awnB', 'awnG'];
  const table = (x: number, y: number, i: number) => {
    set(x, y, 1, 'wood'); set(x, y, 2, 'wood'); set(x, y, 3, AWN[i % 4]);
    for (const [dx, dy] of NB8) set(x + dx, y + dy, 3, dx && dy ? 'awnW' : AWN[i % 4]);
    person(x + 1, y + 1, 1); if (i % 2) person(x - 1, y + 1, 1); if (i % 3 === 0) person(x + 1, y - 1, 1);
  };
  [[91, 9], [91, 15], [91, 21], [107, 9], [107, 21], [96, 23], [103, 23], [107, 15]].forEach(([x, y], i) => table(x, y, i));
  // stragan z rybami przy nabrzeżu
  B(78, 83, 33, 33, 1, 1, 'wood'); B(78, 83, 33, 33, 2, 2, (x) => (x % 2 ? 'fishS' : 'fishR'));
  for (const x of [77, 84]) B(x, x, 33, 33, 1, 4, 'wood2');
  B(77, 84, 32, 33, 5, 5, (x) => (x % 2 ? 'awnB' : 'awnW'));
  person(80, 32, 1, 'cWhite');

  /* ---------- port: latarnia na końcu mola, łodzie przy molach ---------- */
  tag(0);
  for (let z = 2; z <= 7; z++) B(99, 100, 65, 66, z, z, z % 2 ? 'awnW' : 'awnR');
  set(100, 66, 8, 'bulbY'); bulb(100, 66, 9); light({ x: 100, y: 66, z: 8, r: 10, c: [1, 0.9, 0.5], p: 0.9 });
  const HULLS = ['boatB', 'boatR', 'boatG', 'boatW'];
  const moor = (x0: number, y: number, i: number) => {
    const c = HULLS[i % HULLS.length];
    B(x0, x0 + 3, y, y + 1, 0, 0, (x) => (x === x0 || x === x0 + 3 ? 'boatW' : c));
    if (i % 2 === 0) B(x0 + 1, x0 + 2, y, y, 1, 1, 'cWhite'); else set(x0 + 2, y + 1, 1, 'wood');
  };
  for (let y = 38, i = 0; y <= 60; y += 4, i++) moor(88, y, i);
  for (let y = 37, i = 1; y <= 49; y += 4, i++) moor(96, y, i);
  for (let y = 38, i = 2; y <= 50; y += 4, i++) moor(102, y, i);
  // skrzynki i sieci na molu
  for (let y = 40; y <= 62; y += 7) { set(86, y, 2, 'wood'); if (y % 2) set(86, y + 1, 2, 'rope'); }
  person(87, 58, 2, 'cYel'); person(101, 46, 2, 'cBlue');

  /* ---------- plaża: kabiny, parasole, ręczniki, budka ratownika, kiosk ---------- */
  tag(BEACH);
  const sx = (y: number) => Math.floor(xs(Math.max(y, 34)));       // ostatnie pole piasku przed wodą
  const bridge = (y: number) => y >= 94 && y <= 101, guard = (y: number) => y >= 68 && y <= 74, kiosk = (y: number) => y >= 50 && y <= 55;
  const CAB = ['cBlue', 'cWhite', 'cYel', 'cWhite', 'cRed', 'cWhite', 'cTeal', 'cWhite'];
  for (let y = 38, i = 0; y <= NY - 6; y += 3, i++) {
    if (bridge(y) || bridge(y + 1) || kiosk(y) || kiosk(y + 1)) continue;
    const x = sx(y) - 6;
    B(x - 1, x, y, y + 1, 1, 3, (xx, yy, z) => (z === 3 || (xx + yy) % 2 ? CAB[i % CAB.length] : 'cWhite'));
    B(x - 1, x, y, y + 1, 4, 4, 'trimW'); set(x, y, 1, 'door');
  }
  for (let y = 37, i = 0; y <= NY - 5; y += 4, i++) {
    if (bridge(y) || guard(y)) continue;
    const x = sx(y) - 3, c = AWN[i % 3];
    set(x, y, 1, 'wood'); set(x, y, 2, 'wood'); set(x, y, 4, 'awnW');
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(x + dx, y + dy, 3, c === 'awnW' && (dx + dy) & 1 ? 'awnB' : c);
    // ręcznik z plażowiczem tuż przy wodzie
    if (i % 2 && !bridge(y + 2)) { const tx = sx(y + 2) - 1; set(tx, y + 2, 1, i % 4 === 1 ? 'cPink' : 'cTeal'); set(tx - 1, y + 2, 1, 'skin'); }
  }
  {
    const cx = sx(71) - 2, cy = 71;
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) B(cx + dx, cx + dx, cy + dy, cy + dy, 1, 3, 'wood2');
    B(cx - 1, cx + 1, cy - 1, cy + 1, 4, 4, 'wood');
    B(cx - 1, cx, cy - 1, cy + 1, 5, 6, 'cWhite'); set(cx, cy, 5, 'winD');
    B(cx - 1, cx + 1, cy - 1, cy + 1, 7, 7, 'awnR');
    B(cx, cx, cy, cy, 8, 11, 'wood2'); set(cx + 1, cy, 11, 'fR'); set(cx + 1, cy, 10, 'fR'); set(cx + 2, cy, 11, 'fR');
    person(cx + 1, cy, 5, 'cRed');
  }
  {
    const x = sx(52) - 6, y = 51;
    B(x - 2, x, y, y + 3, 1, 4, 'kioskG'); B(x, x, y + 1, y + 2, 2, 3, 'winL'); B(x + 1, x + 1, y, y + 3, 2, 2, 'kioskT');
    B(x - 3, x + 2, y - 1, y + 4, 5, 5, (xx, yy) => (yy % 2 ? 'awnR' : 'awnW'));
    person(x + 2, y + 1, 1); person(x + 3, y + 3, 1, 'cYel');
    light({ x: x + 2, y: y + 2, z: 3, r: 8, c: [1, 0.85, 0.5], p: 0.9 });
  }

  /* ---------- zakład kąpielowy na palach (miejsce z OSM, bryła umowna) ---------- */
  {
    const X0 = 47, X1 = 63, Y0 = 91, Y1 = 105;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const edge = x === X0 || x === X1 || y === Y0 || y === Y1;
      if ((x - X0) % 4 === 0 && (y - Y0) % 2 === 1) B(x, x, y, y, -1, 1, 'wood2');
      set(x, y, 2, edge ? 'trimW' : 'stoneL');
      if (edge && (x + y) % 2 === 0) set(x, y, 3, 'iron');
    }
    // pomost z plaży
    for (let x = sx(97) - 1; x < X0; x++) { B(x, x, 97, 98, 2, 2, x % 2 ? 'wood' : 'wood2'); if (x % 3 === 0 && sea(x, 97)) { B(x, x, 97, 97, -1, 1, 'wood2'); B(x, x, 98, 98, -1, 1, 'wood2'); } }
    set(sx(97) - 2, 97, 1, 'wood'); set(sx(97) - 2, 98, 1, 'wood');
    // sala z wysokimi oknami i dachem z dachówki
    const HX0 = 50, HX1 = 60, HY0 = 94, HY1 = 102;
    for (let y = HY0; y <= HY1; y++) for (let x = HX0; x <= HX1; x++) {
      const ex = x === HX0 || x === HX1, ey = y === HY0 || y === HY1, edge = ex || ey, along = ex ? y - HY0 : x - HX0;
      for (let z = 3; z <= 9; z++) set(x, y, z, z === 9 ? 'trimW' : edge && !(ex && ey) && along % 3 !== 0 && z >= 4 && z <= 7 ? (z === 7 && along % 3 === 2 ? 'siLib' : 'winL') : 'siLib');
      const d = Math.min(x - HX0, HX1 - x, y - HY0, HY1 - y);
      for (let k = 0; k <= Math.min(d, 3); k++) set(x, y, 10 + k, (x + y + k) & 1 ? 'terra' : 'terra2');
    }
    // wieżyczki od strony morza
    for (const ty of [HY0 - 1, HY1 - 1]) {
      B(HX1 - 1, HX1 + 1, ty, ty + 2, 3, 13, (x, y, z) => (z === 13 ? 'trimW' : (z === 11 || z === 6) && (x === HX1 || y === ty + 1) && !(x === HX1 && y === ty + 1) ? 'winD' : 'siLib'));
      B(HX1 - 1, HX1 + 1, ty, ty + 2, 14, 14, 'terra'); set(HX1, ty + 1, 15, 'terra2'); set(HX1, ty + 1, 16, 'terra'); set(HX1, ty + 1, 17, 'gold');
    }
    set(HX0, 97, 3, 'door'); set(HX0, 98, 3, 'door'); set(HX0, 97, 4, 'door'); set(HX0, 98, 4, 'door');
    person(X1 - 1, Y0 + 1, 3); person(X1 - 1, Y1 - 1, 3, 'cWhite'); person(X0 + 1, Y1 - 2, 3); person(X0 + 2, Y0 + 1, 3, 'cPink');
    light({ x: 55, y: 98, z: 6, r: 14, c: [1, 0.8, 0.45], p: 0.95 });
  }

  /* ---------- ruch: trasy i listy pól liczone raz ---------- */
  const m = (n: string) => { const v = M[n]; if (!v) throw new Error(`mondello-play: brak materiału ${n}`); return v; };
  const SKIN = [m('skin'), m('skin2')], COAT = COATS.map(m), LEGS = [m('jeans'), m('pInk')], HULL = [m('boatR'), m('boatB'), m('boatG')];
  const BW = m('boatW'), WHITE = m('cWhite'), BUS = m('busR'), GLASS = m('tramWin'), GREY = m('cGrey'), RED = m('cRed'), YEL = m('cYel'), PINK = m('cPink'), TEAL = m('cTeal'), WOOD = m('wood');
  const mask = (f: (x: number, y: number) => boolean) => { const a = new Uint8Array(N * NY); for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (f(x, y)) a[y * N + x] = 1; return a; };
  /** trasa po polach maski: najkrótsza droga (8 kierunków), wygładzona średnią ruchomą, bez powtórzeń */
  const route = (ok: Uint8Array, from: number, to: number) => {
    if (from < 0 || to < 0) return [];
    const prev = new Int32Array(N * NY).fill(-1), q = [from]; prev[from] = from;
    for (let k = 0; k < q.length && prev[to] < 0; k++) {
      const x = q[k] % N, y = (q[k] / N) | 0;
      for (const [dx, dy] of NB8) { const nx = x + dx, ny = y + dy, i = ny * N + nx; if (inside(nx, ny) && ok[i] && prev[i] < 0) { prev[i] = q[k]; q.push(i); } }
    }
    if (prev[to] < 0) return [];
    const raw: number[] = []; for (let i = to; ; i = prev[i]) { raw.push(i); if (i === from) break; } raw.reverse();
    const out: number[][] = [], R = 3;
    for (let k = 0; k < raw.length; k++) {
      let ax = 0, ay = 0, n = 0;
      for (let j = Math.max(0, k - R); j <= Math.min(raw.length - 1, k + R); j++) { ax += raw[j] % N; ay += (raw[j] / N) | 0; n++; }
      const x = Math.round(ax / n), y = Math.round(ay / n), l = out[out.length - 1];
      if (!l || l[0] !== x || l[1] !== y) out.push([x, y]);
    }
    return out;
  };
  const near = (ok: Uint8Array, x0: number, y0: number) => { let best = -1, bd = 1e9; for (let i = 0; i < N * NY; i++) if (ok[i]) { const d = Math.hypot((i % N) - x0, ((i / N) | 0) - y0); if (d < bd) { bd = d; best = i; } } return best; };
  const freeW = mask((x, y) => sea(x, y) && !get(x, y, 0) && !get(x, y, 1) && !get(x, y, 2));
  const lane = mask((x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!inside(x + dx, y + dy) || !freeW[(y + dy) * N + x + dx]) return false; return true; });
  const wide = mask((x, y) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (!inside(x + dx, y + dy) || !freeW[(y + dy) * N + x + dx]) return false; return true; });
  const swim: number[][] = [], foam: number[][] = [];
  for (let y = 1; y < NY - 1; y++) for (let x = 1; x < N - 1; x++) {
    if (!freeW[y * N + x]) continue;
    const d = dSand(x, y);
    if (d <= 2) foam.push([x, y, d]);
    if (d >= 2 && d <= 8 && h3(x, y, 71) < 0.11) swim.push([x, y, h3(x, y, 72) * 40]);
  }
  const shore: number[][] = []; for (let y = 36; y <= NY - 4; y++) if (!get(sx(y), y, 1)) shore.push([sx(y), y]);
  const prom = mask((x, y) => land(x, y) && dL(x, y) <= 3 && !get(x, y, 1));
  const road = mask((x, y) => land(x, y) && (dL(x, y) === 4 || dL(x, y) === 5));
  const edgeCell = (ok: Uint8Array, f: (i: number) => number) => { for (let i = 0; i < N; i++) if (ok[f(i)]) return f(i); return -1; };
  const walk = route(prom, edgeCell(prom, (i) => (NY - 1) * N + i), edgeCell(prom, (i) => i * N + N - 1));
  const drive = route(road, edgeCell(road, (i) => (NY - 1) * N + i), edgeCell(road, (i) => i * N + N - 1));
  const cutter = route(lane, near(lane, 93, 40), near(wide, 96, 106));
  const sail = route(wide, near(wide, 62, 112), near(wide, 112, 76));
  const surf = [route(wide, near(wide, 60, 70), near(wide, 108, 100)), route(wide, near(wide, 70, 50), near(wide, 58, 112))];
  const pedal = route(lane, near(lane, 62, 56), near(lane, 50, 84));

  const tri = (v: number, len: number) => { const s = ((v % (len * 2)) + len * 2) % (len * 2); return s < len ? s : len * 2 - s; };
  /** pole obok trasy, po prawej stronie kierunku jazdy */
  const beside = (r: number[][], i: number, s = 1) => { const a = r[Math.max(1, i)], q = r[Math.max(1, i) - 1]; return [r[i][0] - (a[1] - q[1]) * s, r[i][1] + (a[0] - q[0]) * s]; };
  const man = (o: number[], x: number, y: number, z: number, i: number) => { o.push(x, y, z, LEGS[i & 1], x, y, z + 1, COAT[(i * 3) % COAT.length], x, y, z + 2, SKIN[i % 4 === 3 ? 1 : 0]); };

  function actors(t: number) {
    const o: number[] = [];
    // piana przy brzegu
    for (let i = 0; i < foam.length; i++) { const f = foam[i]; if (Math.sin(t * 1.6 - f[2] * 1.5 + f[1] * 0.3 + f[0] * 0.2) > 0.7) o.push(f[0], f[1], -1, WHITE); }
    // pływacy: głowa nad wodą, co jakiś czas nurkują; co czwarty w kolorowym kole
    for (let i = 0; i < swim.length; i++) {
      const [ax, ay, ph] = swim[i]; if ((t * 0.11 + ph) % 1 < 0.12) continue;
      let x = ax + Math.round(Math.sin(t * 0.45 + ph) * 1.4), y = ay + Math.round(Math.cos(t * 0.37 + ph) * 1.4);
      if (!freeW[y * N + x] || dSand(x, y) < 2) { x = ax; y = ay; }
      o.push(x, y, 0, SKIN[i & 1]);
      if (i % 4 === 0) { const c = [PINK, YEL, RED, TEAL][(i >> 2) % 4]; for (const [dx, dy] of NB4) if (freeW[(y + dy) * N + x + dx]) o.push(x + dx, y + dy, 0, c); }
    }
    // spacerowicze: na promenadzie i przy wodzie
    if (walk.length > 20) for (let i = 0; i < 16; i++) { const p = walk[Math.round(tri(t * (1.6 + (i % 4) * 0.3) + i * walk.length / 7.3, walk.length - 1))]; if (!get(p[0], p[1], 1)) man(o, p[0], p[1], 1, i); }
    if (shore.length > 20) for (let i = 0; i < 7; i++) { const p = shore[Math.round(tri(t * (1.2 + (i % 3) * 0.3) + i * shore.length / 3.1, shore.length - 1))]; man(o, p[0], p[1], 1, i + 5); }
    // piłka plażowa
    if (shore.length > 60) for (let i = 0; i < 3; i++) {
      const j = Math.round(shore.length * (0.12 + i * 0.3)), a = shore[j], b = shore[j + 7], u = tri(t * 0.7 + i * 0.4, 1);
      man(o, a[0], a[1], 1, i); man(o, b[0], b[1], 1, i + 2);
      o.push(Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u), 4 + Math.round(Math.sin(u * Math.PI) * 5), i & 1 ? YEL : RED);
    }
    // autobus: dwa pola szerokości, pas okien, biały dach; wjeżdża jedną krawędzią planszy, wyjeżdża drugą
    const L = drive.length, LEN = 9;
    if (L > 30) {
      const head = Math.floor((t * 7) % (L + LEN + 40));
      for (let k = 0; k < LEN; k++) {
        const j = head - k; if (j < 1 || j >= L) continue;
        const end = k === 0 || k === LEN - 1, pil = end || k % 3 === 0;
        for (const [x, y] of [drive[j], beside(drive, j)]) { if (!inside(x, y) || get(x, y, 1)) continue; o.push(x, y, 1, BUS, x, y, 2, pil ? BUS : GLASS, x, y, 3, pil ? BUS : GLASS, x, y, 4, WHITE); }
      }
      // skutery jadą w przeciwną stronę drugim pasem
      for (let s = 0; s < 3; s++) {
        const j = L - 2 - Math.floor((t * 12 + s * L * 0.37) % (L - 3));
        const a = beside(drive, j, -1), b = beside(drive, j + 1, -1);
        if (!inside(a[0], a[1]) || !inside(b[0], b[1]) || get(a[0], a[1], 1) || get(b[0], b[1], 1)) continue;
        o.push(a[0], a[1], 1, [TEAL, RED, YEL][s], b[0], b[1], 1, [TEAL, RED, YEL][s], a[0], a[1], 2, COAT[s * 2], a[0], a[1], 3, SKIN[s & 1]);
      }
    }
    // kuter: szeroki kadłub z kabiną, wypływa z portu i wraca
    if (cutter.length > 12) {
      const h = 1 + Math.round(tri(t * 3.5, cutter.length - 8));
      for (let k = 0; k < 6; k++) for (const [x, y] of [cutter[h + k], beside(cutter, h + k)]) if (freeW[y * N + x]) { o.push(x, y, 0, k === 0 || k === 5 ? BW : HULL[0]); if (k === 2 || k === 3) o.push(x, y, 1, WHITE, x, y, 2, k === 2 ? WHITE : GLASS); }
      const c = cutter[h + 4]; o.push(c[0], c[1], 1, COAT[3], c[0], c[1], 2, SKIN[0]);
    }
    // żaglówka: grot i czerwony fok
    if (sail.length > 12) {
      const h = Math.round(tri(t * 2.2 + 30, sail.length - 7));
      for (let k = 0; k < 7; k++) { const [x, y] = sail[h + k]; o.push(x, y, 0, k === 0 || k === 6 ? BW : HULL[1]); }
      const p = (k: number) => sail[h + k];
      for (let z = 1; z <= 10; z++) o.push(p(3)[0], p(3)[1], z, z === 10 ? RED : WHITE);
      for (let z = 2; z <= 8; z++) o.push(p(4)[0], p(4)[1], z, WHITE); for (let z = 2; z <= 5; z++) o.push(p(5)[0], p(5)[1], z, WHITE);
      for (let z = 2; z <= 6; z++) o.push(p(2)[0], p(2)[1], z, RED); for (let z = 2; z <= 3; z++) o.push(p(1)[0], p(1)[1], z, RED);
      o.push(p(5)[0], p(5)[1], 1, SKIN[1]);
    }
    // windsurferzy
    surf.forEach((r, i) => {
      if (r.length < 10) return;
      const h = Math.round(tri(t * (3 + i) + i * 30, r.length - 3)), a = r[h], b = r[h + 1], c = r[h + 2], col = i ? YEL : PINK;
      o.push(a[0], a[1], 0, WHITE, b[0], b[1], 0, WHITE, c[0], c[1], 0, WHITE, a[0], a[1], 1, COAT[i + 4], a[0], a[1], 2, SKIN[i]);
      for (let z = 1; z <= 6; z++) o.push(b[0], b[1], z, col); for (let z = 2; z <= 4; z++) o.push(c[0], c[1], z, col);
    });
    // rower wodny
    if (pedal.length > 8) {
      const h = 1 + Math.round(tri(t * 0.9, pedal.length - 4));
      for (let k = 0; k < 3; k++) for (const [x, y] of [pedal[h + k], beside(pedal, h + k)]) if (freeW[y * N + x]) { o.push(x, y, 0, k === 1 ? WOOD : YEL); if (k === 1) o.push(x, y, 1, SKIN[(x + y) & 1]); }
    }
    // delfiny skaczą łukiem na otwartej wodzie
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.22 + i * 0.37) % 1; if (u > 0.4) continue;
      const v = u / 0.4, lap = Math.floor(t * 0.22 + i * 0.37), bx = 72 + Math.floor(h3(lap, i, 81) * 30), by = 78 + Math.floor(h3(lap, i, 82) * 36);
      for (let k = 0; k < 4; k++) {
        const q = v - k * 0.06, x = bx + Math.round(q * 12), z = Math.round(Math.sin(q * Math.PI) * 6);
        if (q > 0 && q < 1 && inside(x, by) && freeW[by * N + x]) { o.push(x, by, z, GREY); if (k === 1) o.push(x, by, z + 1, GREY); }
      }
      if (v < 0.18 || v > 0.82) { const x = bx + (v < 0.5 ? 0 : 12); if (inside(x + 1, by + 1) && freeW[by * N + x]) o.push(x, by, 0, WHITE, x + 1, by, 0, WHITE, x, by + 1, 0, WHITE, x - 1, by, 0, WHITE, x, by, 1, WHITE); }
    }
    // mewy nad portem i nad plażą
    for (let i = 0; i < 9; i++) {
      const a = t * (0.5 + (i % 3) * 0.12) + i * 1.9, cx = i < 5 ? 94 : 60, cy = i < 5 ? 52 : 78, r = 7 + (i % 4) * 3;
      const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.8), z = 20 + (i % 5) * 2, up = Math.sin(t * 7 + i) > 0 ? 1 : 0;
      if (inside(x - 1, y - 1) && inside(x + 1, y + 1)) o.push(x, y, z, WHITE, x + 1, y, z + up, WHITE, x - 1, y, z + up, WHITE);
    }
    // latawiec nad plażą
    {
      const x = sx(58) - 4 + Math.round(Math.sin(t * 0.6) * 2), y = 58 + Math.round(Math.cos(t * 0.45) * 2), z = 18 + Math.round(Math.sin(t * 0.9) * 2);
      o.push(x, y, z, RED, x, y, z + 1, YEL, x, y, z + 2, RED, x + 1, y, z + 1, RED, x - 1, y, z + 1, RED);
      for (let j = 1; j <= 4; j++) o.push(x - j, y, z - j + Math.round(Math.sin(t * 3 + j)), j & 1 ? YEL : RED);
    }
    return o;
  }
  return { actors };
}
return build;
}

const build = makeBuild(N, xsPlay);

export const mondelloPlay: AreaBoard = {
  id: 'mondello-play', credit: 'osm',
  area: 'mondello-capo-gallo',
  spots: ['mondello-beach'],
  alt: 'Playful isometric model of the fishing village of Mondello seen from the sea: a curved sandy beach with striped cabins, umbrellas and a lifeguard hut, a bathing house on piles reached by a footbridge, a small harbour with moored boats and a striped beacon, and a square with a round watchtower and café tables. People swim and stroll, a bus and scooters run along the seafront, boats, windsurfers and dolphins cross the bay, and gulls circle above.',
  north: [1, -1],
  world: { side: N, top: 70 },
  build,
};
