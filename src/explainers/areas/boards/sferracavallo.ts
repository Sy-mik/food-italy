// Sferracavallo i Barcarello w skali borgo: kafel zachodu planszy mondello-monti (krok 6 planu, docs/PLAN-MODEL-OSM.md,
// sekcja „Duża plansza Mondello–Sferracavallo”). Wzór z OSM w pliku data/sferracavallo.osm.json (npm run area:osm --
// sferracavallo): 80 voxeli na km w polach kafla, a na planszy każde pole kafla to 2 × 2 pola, jak w borgo Mondello, więc
// domy i postacie mają tę samą wielkość co tam. Z danych: linia brzegu zatoki, mola portu, ulice (łamane z OSM), miejsca
// zabudowy (gęstość obrysów budynków), plaże, parki, położenie i obrys kościoła Santi Cosma e Damiano, cypel Punta di
// Barcarello z zatoczką i plażą po wschodniej stronie, a z modelu wysokości podnóże Monte Gallo.
// Umowne: domy (bryły, kolory, rozmieszczenie na działkach między ulicami), bryła kościoła, łodzie, latarenka na molu,
// pomost w zatoczce Barcarello, stoliki, roślinność i wszystkie postacie. Zbocze przy klocku Monte Gallo dorasta do jego
// wysokości (pas SEAM pól), bo góra jest w innej skali niż kafel.
// Kąpiący się stoją tylko na samym cyplu: strefa B obszaru morskiego przy Capo Gallo zaczyna się w OSM na wschód od cypla
// (relacja 13953889, od długości 13,2847), a strefa A, w której kąpiel jest zakazana, leży wewnątrz strefy B
// (it.wikipedia, „Area naturale marina protetta Capo Gallo - Isola delle Femmine”).
// Dane © OpenStreetMap contributors, ODbL 1.0; wysokości: Tilezen Terrain Tiles (EU-DEM, SRTM).
import { h3 } from '../../capitals/materials';
import type { Mat, World } from '../../capitals/engine';
import d from './data/sferracavallo.osm.json';
import { casaKit, type CasaKind, type Side } from './case';

/** domy w wersji kreskówkowej (na próbę, do oceny Szymona): ?cartoon w adresie */
const TOON = typeof location !== 'undefined' && new URLSearchParams(location.search).has('cartoon');

export interface SferraCtx {
  /** pole (0, 0) kafla w polach budowania w skali 2 (pola planszy podzielone przez 2) */
  sx0: number; sy0: number;
  /** pierwsza rysowana kolumna kafla (zachodni skraj kafla jest ucięty) */
  tx0: number;
  /** pole planszy należy do klocka Monte Gallo: kafel go nie rysuje */
  inGallo: (x: number, y: number) => boolean;
  /** wysokość Monte Gallo w polu planszy (0 poza klockiem) */
  gallo: (x: number, y: number) => number;
  /** zachodnia krawędź klocka Monte Gallo (pole planszy) */
  gx0: number;
  /** metry → voxele planszy, z mnożnikiem wysokości Monte Gallo */
  hm: (m: number) => number;
  /** słup skały z wierzchem i sosna (z pliku planszy, żeby zbocze wyglądało jak reszta Monte Gallo) */
  column: (x: number, y: number, h: number, hf: (x: number, y: number) => number) => number;
  pine: (x: number, y: number, g: number) => void;
  walls: string[];
}

const ss = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
export const SFX = { nx: d.proj.nx, ny: d.proj.ny };
const NX = d.proj.nx, NY = d.proj.ny;
const cl = (v: number, n: number) => (v < 0 ? 0 : v >= n ? n - 1 : v);
const COV = d.cover as string[];
const cov = (tx: number, ty: number) => COV[cl(ty, NY)][cl(tx, NX)];
const ELE = new Float32Array(NX * NY), BLD = new Uint16Array(NX * NY);
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
  ELE[y * NX + x] = parseInt(d.ele[y].slice(x * 2, x * 2 + 2), 36);
  BLD[y * NX + x] = parseInt(d.bld[y].slice(x * 2, x * 2 + 2), 36);
}
/** wysokość w metrach w punkcie kafla (fx, fy), interpolacja między środkami pól */
function eleAt(fx: number, fy: number) {
  const ax = fx - 0.5, ay = fy - 0.5, i = Math.floor(ax), j = Math.floor(ay), a = ax - i, b = ay - j;
  const e = (x: number, y: number) => ELE[cl(y, NY) * NX + cl(x, NX)];
  return e(i, j) * (1 - a) * (1 - b) + e(i + 1, j) * a * (1 - b) + e(i, j + 1) * (1 - a) * b + e(i + 1, j + 1) * a * b;
}
const isSea = (tx: number, ty: number) => cov(tx, ty) === '~';
const isMole = (tx: number, ty: number) => cov(tx, ty) === 'm';
/** odległość (w polach kafla, 4-sąsiedztwo) od pól spełniających warunek */
function dist(from: (x: number, y: number) => boolean) {
  const D = new Uint16Array(NX * NY).fill(999), q: number[] = [];
  for (let i = 0; i < NX * NY; i++) if (from(i % NX, (i / NX) | 0)) { D[i] = 0; q.push(i); }
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % NX, y = (i / NX) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= NX || ny >= NY) continue; const j = ny * NX + nx; if (D[j] > D[i] + 1) { D[j] = D[i] + 1; q.push(j); } }
  }
  return D;
}
const D_SEA = dist(isSea), D_LAND = dist((x, y) => !isSea(x, y));
/** gęstość zabudowy: liczba pól z obrysem budynku w kwadracie 7 × 7 wokół pola */
const DENS = new Uint16Array(NX * NY);
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
  let n = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const xx = x + i, yy = y + j; if (xx >= 0 && yy >= 0 && xx < NX && yy < NY && BLD[yy * NX + xx]) n++; }
  DENS[y * NX + x] = n;
}
/** ulice z łamanych OSM: 3 główna (pas 2 pola), 2 zwykła, 1 ścieżka (tylko na terenie bez zabudowy i na Barcarello).
 *  Zwykłe ulice tylko dłuższe niż 14 pól: w tej skali gęsta sieć zaułków nie zostawia miejsca na domy */
const STR = new Uint8Array(NX * NY);
for (const s of d.streets as number[][]) {
  const c = s[0]; let len = 0;
  for (let i = 3; i < s.length; i += 2) len += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
  if (c === 2 && len < 14) continue;
  const rad = c === 3 ? 0.95 : 0.55;
  for (let i = 3; i < s.length; i += 2) {
    const ax = s[i - 2], ay = s[i - 1], bx = s[i], by = s[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
    for (let k = 0; k <= n; k++) {
      const px = ax + ((bx - ax) * k) / n, py = ay + ((by - ay) * k) / n;
      for (let y = Math.floor(py - rad); y <= Math.floor(py + rad); y++) for (let x = Math.floor(px - rad); x <= Math.floor(px + rad); x++) {
        if (x < 0 || y < 0 || x >= NX || y >= NY || Math.hypot(x + 0.5 - px, y + 0.5 - py) > rad) continue;
        const cv = cov(x, y); if (cv === '~' || cv === 'm') continue;
        if (c === 1 && !(cv === 'c' || cv === 's' || cv === 'r' || x >= 86)) continue;
        if (STR[y * NX + x] < c) STR[y * NX + x] = c;
      }
    }
  }
}
/** Barcarello: cypel, zatoczka z plażą i brzeg na północny wschód od wioski */
const isBar = (tx: number, ty: number) => tx >= 86 && ty <= 44;
const CHURCH = (d.named as Record<string, number>)['Chiesa dei Santi Cosma e Damiano'] ?? -1;
const P = d.points as Record<string, number[]>;

export function sferraBuild(w: World, c: SferraCtx) {
  const { T, tag, set, get, B, strata, grass, person, palazzo, light, bulb } = w;
  const SFE = T.sferracavallo, BAR = T.barcarello, GALLO = T['capo-gallo'];
  const tagOf = (tx: number, ty: number) => (isBar(tx, ty) ? BAR : SFE);
  const SEAM = 36;
  const BX0 = 2 * (c.sx0 + c.tx0), BX1 = 2 * (c.sx0 + NX), BY0 = 2 * c.sy0, BY1 = 2 * (c.sy0 + NY), BW = BX1 - BX0;
  const tileOf = (bx: number, by: number) => [Math.floor(bx / 2) - c.sx0, Math.floor(by / 2) - c.sy0];
  /* zbocze: wysokość z modelu w skali kafla, w pasie SEAM przy klocku Monte Gallo przechodzi w wysokość góry na jej krawędzi */
  function rawMount(bx: number, by: number) {
    const [tx, ty] = tileOf(bx, by);
    if (tx < c.tx0 || ty < 0 || tx >= NX || ty >= NY || c.inGallo(bx, by) || isSea(tx, ty) || isMole(tx, ty)) return 0;
    // wioska stoi na 10–40 m n.p.m.: do ok. 30 m (gdzie OSM ma zabudowę, do ok. 60 m) teren zostaje płaski, wyżej rośnie zbocze
    const fx = (bx + 0.5) / 2 - c.sx0, fy = (by + 0.5) / 2 - c.sy0;
    let h = c.hm(Math.max(0, eleAt(fx, fy) - (DENS[ty * NX + tx] >= 4 ? 60 : 30)));
    const u = (bx + 0.5 - (c.gx0 - SEAM)) / SEAM;
    if (u > 0) h += (c.gallo(c.gx0, by) - h) * ss(u);
    return h >= 3 ? Math.round(h) : 0;
  }
  const MH = new Int16Array(BW * (BY1 - BY0));
  for (let by = BY0; by < BY1; by++) for (let bx = BX0; bx < BX1; bx++) MH[(by - BY0) * BW + bx - BX0] = rawMount(bx, by);
  const hf = (bx: number, by: number) => (c.inGallo(bx, by) ? c.gallo(bx, by) : bx >= BX0 && bx < BX1 && by >= BY0 && by < BY1 ? MH[(by - BY0) * BW + bx - BX0] : 0);
  /** pole kafla płaskie (żadne z jego 4 pól planszy nie jest zboczem ani górą) i lądowe */
  const flat = (tx: number, ty: number) => {
    if (tx < c.tx0 || ty < 0 || tx >= NX || ty >= NY || isSea(tx, ty) || isMole(tx, ty)) return false;
    const bx = 2 * (c.sx0 + tx), by = 2 * (c.sy0 + ty);
    return !hf(bx, by) && !hf(bx + 1, by) && !hf(bx, by + 1) && !hf(bx + 1, by + 1) && !c.inGallo(bx, by) && !c.inGallo(bx + 1, by + 1);
  };

  /* ---------- grunt, morze i zbocze: pole po polu planszy, materiał z pola kafla ---------- */
  function ground(tx: number, ty: number): Mat {
    const cv = cov(tx, ty), i = ty * NX + tx, s = STR[i], k = h3(tx, ty, 0);
    if (cv === 's') return isBar(tx, ty) ? (k < 0.5 ? 'gran1' : 'gran2') : k < 0.5 ? 'sand' : 'sand2';
    if (s >= 2) return 'cobble';
    if (s === 1) return 'kerb';
    if (cv === 'c' || cv === 'r' || cv === 'w') {
      if (isBar(tx, ty) || D_SEA[i] <= 2) return k < 0.62 ? (k < 0.31 ? 'siRock' : 'siRock2') : k < 0.85 ? 'scrub1' : 'scrub2';
      return k < 0.35 ? 'scrub1' : k < 0.6 ? 'scrub2' : k < 0.66 ? 'broom' : (grass(tx, ty) as Mat);
    }
    if (cv === 'p') return grass(tx, ty) as Mat;
    if (D_SEA[i] <= 1) return 'paveL';
    // podwórka i ogródki między domami; przy ulicy chodnik
    if (DENS[i] > 0) return STR[cl(ty, NY) * NX + cl(tx + 1, NX)] || STR[cl(ty, NY) * NX + cl(tx - 1, NX)] || STR[cl(ty + 1, NY) * NX + tx] || STR[cl(ty - 1, NY) * NX + tx] ? 'side1' : k < 0.3 ? 'side2' : (grass(tx, ty) as Mat);
    return k < 0.04 ? 'flowY' : (grass(tx, ty) as Mat);
  }
  for (let by = BY0; by < BY1; by++) for (let bx = BX0; bx < BX1; bx++) {
    if (c.inGallo(bx, by)) continue;
    const [tx, ty] = tileOf(bx, by), i = ty * NX + tx, k = h3(tx, ty, 1);
    if (isSea(tx, ty) || isMole(tx, ty)) {
      tag(isBar(tx, ty) && D_LAND[i] <= 4 ? BAR : 0);
      for (let z = -1; z >= -6; z--) set(bx, by, z, z === -1 ? (D_LAND[i] <= 1 ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      if (isMole(tx, ty)) { tag(SFE); set(bx, by, 0, h3(bx, by, 2) < 0.5 ? 'siRock' : 'siRock2'); set(bx, by, 1, 'stoneL'); set(bx, by, 2, 'stoneL'); }
      continue;
    }
    const h = MH[(by - BY0) * BW + bx - BX0];
    tag(h > 6 ? GALLO : tagOf(tx, ty));
    set(bx, by, 0, h ? 'siRock' : ground(tx, ty)); strata(bx, by);
    if (h) {
      const steep = c.column(bx, by, h, hf);
      if (h <= 30 && steep < 2 && h3(bx, by, 13) < 0.08) c.pine(bx, by, h);
    }
  }

  /* ---------- budowle i ruch w skali 2: współrzędne pól kafla ---------- */
  w.scale(2);
  const S = (tx: number, ty: number, z: number, m: Mat | 0) => set(c.sx0 + tx, c.sy0 + ty, z, m);
  const G = (tx: number, ty: number, z: number) => get(c.sx0 + tx, c.sy0 + ty, z);
  const used = new Uint8Array(NX * NY);
  const mark = (x0: number, x1: number, y0: number, y1: number, v: number) => { for (let y = Math.max(0, y0); y <= Math.min(NY - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(NX - 1, x1); x++) if (used[y * NX + x] < v) used[y * NX + x] = v; };

  // kościół Santi Cosma e Damiano: prostokąt obrysu z OSM, jasna fasada, dach z dachówki, mała dzwonnica (bryła umowna)
  let cx0 = NX, cx1 = -1, cy0 = NY, cy1 = -1;
  if (CHURCH > 0) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (BLD[y * NX + x] === CHURCH) { cx0 = Math.min(cx0, x); cx1 = Math.max(cx1, x); cy0 = Math.min(cy0, y); cy1 = Math.max(cy1, y); }
  if (cx1 >= 0) {
    if (cx1 - cx0 < 5) { const m = (cx0 + cx1) >> 1; cx0 = m - 2; cx1 = m + 3; }
    if (cy1 - cy0 < 7) { const m = (cy0 + cy1) >> 1; cy0 = m - 3; cy1 = m + 4; }
    let ok = true; for (let y = cy0; y <= cy1 && ok; y++) for (let x = cx0; x <= cx1; x++) if (!flat(x, y)) { ok = false; break; }
    if (ok) {
      tag(SFE);
      palazzo({ x0: c.sx0 + cx0, x1: c.sx0 + cx1, y0: c.sy0 + cy0, y1: c.sy0 + cy1, h: 10, wall: 'napW', trim: 'trimW', per: 3, R: 3, chim: 0, roof: ['terra', 'terra2'],
        face: (a, z, id) => (z >= 10 ? 'trimW' : z <= 3 && id === 1 && a === 1 ? 'door' : (z === 6 || z === 7) && a === 1 ? 'winD' : 'napW') });
      const bx = cx1 - 1, by = cy0;
      for (let z = 1; z <= 17; z++) for (let y = by; y <= by + 2; y++) for (let x = bx; x <= bx + 2; x++) {
        const edge = x !== bx + 1 || y !== by + 1;
        if (edge || z === 17) S(x, y, z, z === 17 ? 'trimW' : z >= 13 && z <= 15 && edge && (x === bx + 1 || y === by + 1) ? 'slit' : 'napW');
      }
      S(bx + 1, by + 1, 18, 'terra'); S(bx + 1, by + 1, 19, 'terra2');
      mark(cx0 - 1, cx1 + 1, cy0 - 1, cy1 + 1, 2); mark(cx0, cx1, cy0, cy1, 1);
    }
  }

  // domy: na płaskich polach z zabudową w OSM, poza ulicami, z odstępem jednego pola; przy głównej ulicy i nabrzeżu ze sklepami.
  // Bryły z zestawu case.ts (rodzaj, piętra, kolory z h3 pola działki; umowne). Strona od ulicy: ta, przy której jest najwięcej
  // pól ulic, a bez ulic ta bliżej morza
  w.seed(41);
  const { casa, lines } = casaKit(w, TOON);
  const WALLS: string[] = TOON
    ? ['caFlam2', 'siTurq', 'lemY', 'burO', 'murSky', 'granL', 'czCip2', 'stP', 'napW', 'siLib', 'burG', 'burV']
    : ['napW', 'arW', 'siLib', 'palT1', 'gsP', 'napP', 'siTurq', 'stO', 'palO', 'stY', 'palP', 'napO'];
  const SHUT: string[] = ['shutG', 'shutG', 'shutG', 'shutB', 'awnB'];
  const freeB = (bx: number, by: number) => {
    const tx = bx - c.sx0, ty = by - c.sy0;
    if (tx < c.tx0 || ty < 0 || tx >= NX || ty >= NY || !flat(tx, ty) || STR[ty * NX + tx] || used[ty * NX + tx]) return false;
    for (let z = 1; z <= 6; z++) if (G(tx, ty, z)) return false;
    return true;
  };
  const claimB = (bx: number, by: number) => mark(bx - c.sx0, bx - c.sx0, by - c.sy0, by - c.sy0, 2);
  /** nad ziemią (okap, wykusz, balkon w wersji kreskówkowej) wystarczy płaskie pole kafla, którego nic jeszcze nie zajęło, także ulica */
  const freeUpB = (bx: number, by: number) => {
    const tx = bx - c.sx0, ty = by - c.sy0;
    return flat(tx, ty) && !used[ty * NX + tx];
  };
  const sideOf = (tx: number, ty: number, W: number, D: number): Side => {
    const sides: [Side, number[][]][] = [
      [0, Array.from({ length: D }, (_, i) => [tx + W, ty + i])], [1, Array.from({ length: D }, (_, i) => [tx - 1, ty + i])],
      [2, Array.from({ length: W }, (_, i) => [tx + i, ty + D])], [3, Array.from({ length: W }, (_, i) => [tx + i, ty - 1])],
    ];
    let best: Side = 0, bs = -1e9;
    for (const [sd, cells] of sides) {
      let sc = 0;
      for (const [x, y] of cells) { const i = cl(y, NY) * NX + cl(x, NX); if (STR[i]) sc += 10; sc -= D_SEA[i] * 0.05; }
      if (sc > bs) { bs = sc; best = sd; }
    }
    return best;
  };
  const lotOk = (x: number, y: number) => flat(x, y) && !STR[y * NX + x] && !used[y * NX + x] && D_SEA[y * NX + x] >= 3 && cov(x, y) !== 's' && cov(x, y) !== 'p' && cov(x, y) !== 'c';
  for (let ty = 1; ty < NY - 6; ty++) for (let tx = c.tx0 + 1; tx < NX - 6; tx++) {
    if (h3(tx, ty, 70) < 0.1) continue;
    const W = 4 + ((h3(tx, ty, 71) * 4) | 0), D = 4 + ((h3(tx, ty, 72) * 3) | 0);
    let ok = true, bld = 0, front = false;
    for (let y = ty; y < ty + D && ok; y++) for (let x = tx; x < tx + W; x++) { if (!lotOk(x, y)) { ok = false; break; } if (BLD[y * NX + x]) bld++; }
    if (!ok || bld < 2) continue;
    for (let y = ty - 1; y <= ty + D && ok; y++) for (let x = tx - 1; x <= tx + W; x++) {
      if (used[cl(y, NY) * NX + cl(x, NX)] === 1) { ok = false; break; }
      if (STR[cl(y, NY) * NX + cl(x, NX)] === 3 || D_SEA[cl(y, NY) * NX + cl(x, NX)] <= 2) front = true;
    }
    if (!ok) continue;
    const k = h3(tx, ty, 73), q = h3(tx, ty, 75), big = W >= 5 && D >= 5;
    const floors = front ? (k < 0.6 ? 2 : 3) : k < 0.3 ? 1 : k < 0.85 ? 2 : 3;
    const kind: CasaKind = floors === 1 ? (q < 0.6 ? 'casetta' : 'terrazza')
      : floors === 3 ? (q < 0.75 ? 'palazzina' : 'gradoni')
      : front ? (q < 0.55 ? 'terrazza' : q < 0.8 ? 'gradoni' : 'tetto')
      : q < 0.4 ? 'terrazza' : q < 0.62 ? 'gradoni' : q < 0.8 && big ? 'torretta' : q < 0.9 ? 'tetto' : 'terrazza';
    const wall = WALLS[(h3(tx, ty, 74) * WALLS.length) | 0];
    mark(tx, tx + W - 1, ty, ty + D - 1, 1);
    casa({ x0: c.sx0 + tx, x1: c.sx0 + tx + W - 1, y0: c.sy0 + ty, y1: c.sy0 + ty + D - 1, kind, floors, wall,
      trim: !TOON && wall === 'napW' && h3(tx, ty, 85) < 0.2 ? 'brickR' : 'trimW', shut: SHUT[(h3(tx, ty, 86) * SHUT.length) | 0], shops: front,
      front: sideOf(tx, ty, W, D), tag: tagOf(tx, ty), salt: ty * NX + tx, free: freeB, claim: claimB,
      ...(TOON ? { freeUp: freeUpB, wall2: WALLS[(h3(tx, ty, 87) * WALLS.length) | 0] } : {}) });
  }
  if (TOON) lines();

  // drzewa: z OSM (natural=tree) tam, gdzie jest miejsce, i w parkach; palmy wzdłuż nabrzeża
  const palm = (x: number, y: number, h = 5) => {
    for (let z = 1; z <= h; z++) S(x, y, z, 'palmT');
    S(x, y, h + 1, 'palmL');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { S(x + dx, y + dy, h + 1, 'palmL2'); S(x + dx * 2, y + dy * 2, h, 'palmL'); }
  };
  const pineS = (x: number, y: number) => {
    for (let z = 1; z <= 3; z++) S(x, y, z, 'trunk');
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { S(x + dx, y + dy, 4, h3(x + dx, y + dy, 41) < 0.5 ? 'pine1' : 'pine2'); if (!dx || !dy) S(x + dx, y + dy, 5, 'pine2'); }
    S(x, y, 6, 'pine1');
  };
  const roomy = (x: number, y: number, r: number) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (!flat(x + dx, y + dy) || used[cl(y + dy, NY) * NX + cl(x + dx, NX)]) return false; for (let z = 1; z <= 6; z++) if (G(x + dx, y + dy, z)) return false; } return true; };
  tag(SFE);
  for (const [px, py] of d.trees as number[][]) if (roomy(px, py, 2) && !STR[py * NX + px]) { (h3(px, py, 76) < 0.5 ? palm : pineS)(px, py); mark(px - 1, px + 1, py - 1, py + 1, 2); }
  for (let y = 2; y < NY - 2; y += 3) for (let x = c.tx0 + 2; x < NX - 2; x += 3) {
    if (cov(x, y) !== 'p' || h3(x, y, 77) > 0.45 || !roomy(x, y, 1)) continue;
    (h3(x, y, 78) < 0.4 ? palm : pineS)(x, y); mark(x - 1, x + 1, y - 1, y + 1, 2);
  }
  for (let y = 1; y < NY - 1; y++) for (let x = c.tx0 + 1; x < NX - 1; x++) {
    const i = y * NX + x;
    if (D_SEA[i] !== 1 || STR[i] || !flat(x, y) || (x * 5 + y * 3) % 19 !== 0 || !roomy(x, y, 1)) continue;
    tag(tagOf(x, y)); palm(x, y, 6); mark(x - 1, x + 1, y - 1, y + 1, 2);
  }

  // port: łodzie przy molach, latarenka na końcu mola, skrzynki i sieci, rybacy
  const HULLS = ['boatB', 'boatR', 'boatG', 'boatW'];
  const boatOk = (x0: number, y: number) => { for (let x = x0 - 1; x <= x0 + 4; x++) for (const yy of [y - 1, y, y + 1, y + 2]) { if (x < c.tx0 || !isSea(x, yy) || used[cl(yy, NY) * NX + cl(x, NX)] === 3) return false; } return true; };
  const boat = (x0: number, y: number, i: number, z = 0) => {
    const col = HULLS[i % HULLS.length];
    for (let x = x0; x <= x0 + 3; x++) for (const yy of [y, y + 1]) S(x, yy, z, x === x0 || x === x0 + 3 ? 'boatW' : (col as Mat));
    if (i % 2 === 0) { S(x0 + 1, y, z + 1, 'cWhite'); S(x0 + 2, y, z + 1, 'cWhite'); } else S(x0 + 2, y + 1, z + 1, 'wood');
    mark(x0 - 1, x0 + 4, y - 1, y + 2, 3);
  };
  let moleTip: number[] | null = null, nb = 0;
  const PX = P.porto?.[0] ?? 16, PY = P.porto?.[1] ?? 41;
  for (let y = 0; y < NY; y++) for (let x = c.tx0; x < NX; x++) if (isMole(x, y) && Math.abs(x - PX) < 14 && Math.abs(y - PY) < 14 && (!moleTip || y < moleTip[1])) moleTip = [x, y];
  tag(SFE);
  for (let r = 1; r <= 3 && nb < 9; r++) for (let y = PY - 12; y <= PY + 12 && nb < 9; y++) for (let x = PX - 12; x <= PX + 14 && nb < 9; x++) {
    if (!boatOk(x, y)) continue;
    let near = false; for (let yy = y - r; yy <= y + 1 + r && !near; yy++) for (let xx = x - r; xx <= x + 3 + r; xx++) if (isMole(xx, yy) || (!isSea(xx, yy) && D_SEA[cl(yy, NY) * NX + cl(xx, NX)] <= 1)) { near = true; break; }
    if (near) boat(x, y, nb++);
  }
  if (moleTip) {
    const [mx, my] = moleTip;
    for (let z = 2; z <= 6; z++) S(mx, my, z, z % 2 ? 'awnW' : 'awnR');
    S(mx, my, 7, 'bulbY'); bulb(c.sx0 + mx, c.sy0 + my, 8); light({ x: c.sx0 + mx, y: c.sy0 + my, z: 7, r: 10, c: [1, 0.9, 0.5], p: 0.9 });
  }
  let nm = 0;
  for (let y = 0; y < NY && nm < 6; y++) for (let x = c.tx0; x < NX && nm < 6; x++) {
    if (!isMole(x, y) || (moleTip && x === moleTip[0] && y === moleTip[1]) || h3(x, y, 79) > 0.18 || G(x, y, 2)) continue;
    S(x, y, 2, nm % 3 === 2 ? 'rope' : 'wood'); if (nm % 2 === 0) person(c.sx0 + x, c.sy0 + y + 1, 2, nm % 4 ? 'cYel' : 'cBlue');
    nm++;
  }

  // nabrzeże: stoliki pod parasolami i spacerowicze (scenografia)
  const AWN = ['awnR', 'awnW', 'awnB', 'awnG'] as const;
  let nt = 0, np = 0;
  for (let y = 2; y < NY - 2; y++) for (let x = c.tx0 + 2; x < NX - 2; x++) {
    const i = y * NX + x;
    if (D_SEA[i] !== 2 || isBar(x, y) || STR[i] || !roomy(x, y, 1)) continue;
    if (nt < 6 && h3(x, y, 80) < 0.1) {
      S(x, y, 1, 'wood'); S(x, y, 2, 'wood'); S(x, y, 3, AWN[nt % 4]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) S(x + dx, y + dy, 3, dx && dy ? 'awnW' : AWN[nt % 4]);
      person(c.sx0 + x + 1, c.sy0 + y + 1, 1); if (nt % 2) person(c.sx0 + x - 1, c.sy0 + y + 1, 1);
      mark(x - 2, x + 2, y - 2, y + 2, 2); nt++;
    } else if (np < 8 && h3(x, y, 81) < 0.05) { person(c.sx0 + x, c.sy0 + y, 1); mark(x, x, y, y, 2); np++; }
  }
  for (const [x, y] of [[PX + 8, PY + 6], [PX + 30, PY + 2], [PX + 52, PY + 1]]) if (flat(x, y)) { bulb(c.sx0 + x, c.sy0 + y, 3); light({ x: c.sx0 + x, y: c.sy0 + y, z: 2, r: 9, c: [1, 0.85, 0.5], p: 0.7 }); }

  /* ---------- Barcarello: skały cypla, płaskie skały przy wodzie (zjeżdżalnie), kąpiący się, pomost i łodzie w zatoczce ---------- */
  tag(BAR);
  for (let y = 0; y < 45; y++) for (let x = 86; x < NX; x++) {
    if (!isBar(x, y)) continue;
    const i = y * NX + x;
    if (isSea(x, y)) { if (D_LAND[i] === 1 && cov(cl(x, NX), y) === '~' && h3(x, y, 82) < 0.3 && x <= 118) S(x, y, 0, 'siRock2'); continue; }
    if (!flat(x, y) || (cov(x, y) !== 'c' && cov(x, y) !== 'r') || STR[i]) continue;
    const k = h3(x, y, 83);
    if (k < 0.3) S(x, y, 1, k < 0.15 ? 'siRock' : 'siRock2');
    if (k < 0.07 && D_SEA[i] >= 2) S(x, y, 2, 'siRock2');
  }
  // kąpiący się na skałach cypla (zachodnia strona zatoczki, poza strefami B i A)
  const SWIM = ['cRed', 'cBlue', 'cTeal', 'cYel', 'cPink'];
  let nbz = 0;
  for (let y = 4; y <= 28 && nbz < 6; y += 1) for (let x = 104; x <= 116 && nbz < 6; x++) {
    const i = y * NX + x;
    if (!flat(x, y) || D_SEA[i] !== 1 || h3(x, y, 84) > 0.22 || cov(x, y) === 's') continue;
    const z = Math.max(0, ...[1, 2].filter((zz) => G(x, y, zz))) + 1;
    person(c.sx0 + x, c.sy0 + y, z, SWIM[nbz % SWIM.length]); nbz++;
    // ktoś w wodzie obok
    if (nbz % 2 === 0) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (isSea(x + dx * 2, y + dy * 2) && !G(x + dx * 2, y + dy * 2, 0)) { S(x + dx * 2, y + dy * 2, 0, 'skin'); break; }
  }
  // pomost w zatoczce i łodzie przy nim: od plaży w stronę otwartej wody, po zachodniej stronie zatoczki
  let jetty: number[] | null = null;
  for (let y = 36; y >= 18 && !jetty; y--) for (let x = 106; x <= 118 && !jetty; x++) {
    if (cov(x, y) !== 's' || !isSea(x, y - 1)) continue;
    let run = 0; while (run < 6 && isSea(x, y - 1 - run) && isSea(x + 1, y - 1 - run) && isSea(x + 3, y - 1 - run)) run++;
    if (run >= 5) jetty = [x, y - 1];
  }
  if (jetty) {
    const [jx, jy] = jetty;
    for (let y = jy; y > jy - 5; y--) { S(jx, y, 0, 'siRock'); S(jx, y, 1, 'stoneL'); mark(jx, jx, y, y, 3); }
    boat(jx + 1, jy - 4, 1); boat(jx + 1, jy - 1, 2);
    if (flat(jx + 2, jy + 2)) boat(jx + 1, jy + 2, 3, 1);
    person(c.sx0 + jx, c.sy0 + jy - 3, 2, 'cWhite');
  }
  tag(0);
  w.scale(1);
  return { bx0: BX0, bx1: BX1, by0: BY0, by1: BY1, hf };
}

/** tag wody w polu planszy (bx, by), taki jak przy budowie kafla: Barcarello przy brzegu cypla, poza tym 0. Plansza
 *  mondello-monti przemalowuje całe morze na końcu budowy (jedno morze) i musi zachować tagi */
export const sfSeaTag = (T: Record<string, number>, sx0: number, sy0: number, bx: number, by: number) => {
  const tx = Math.floor(bx / 2) - sx0, ty = Math.floor(by / 2) - sy0;
  return tx >= 0 && ty >= 0 && tx < NX && ty < NY && isBar(tx, ty) && D_LAND[ty * NX + tx] <= 4 ? T.barcarello : 0;
};

/** pierwszy wiersz lądu (lub mola) w kolumnie kafla tx: od niego zachodni brzeg kafla jest lądem */
export const sfFirstLand = (tx: number) => { for (let ty = 0; ty < NY; ty++) if (!isSea(tx, ty)) return ty; return NY; };
