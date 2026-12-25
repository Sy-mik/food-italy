// Wenecja od strony Bacino di San Marco. Osie jak w innych miastach: x rośnie na południe, y na zachód; widz stoi
// na południowym zachodzie. Nic nie jest odbite: basen leży naprawdę na południu (z przodu po prawej), fasada bazyliki
// patrzy na zachód (na plac i na widza), a Pałac Dożów na południe, na Molo.
// Woda ma lustro na z = -1, bruk leży na z = G (1), więc nabrzeża mają dwa voxele wysokości. Canal Grande (CG) to łamana
// z szerokością: wpływa od północy, pod mostem Rialto biegnie prosto, potem skręca na południowy zachód (wzdłuż osi
// widzenia, więc widać go w całości), zawraca przy „volcie” i uchodzi do basenu między San Marco a Punta della Dogana.
// Brzeg „de citra” (wschód): San Marco z placem, bazyliką, dzwonnicą i Pałacem Dożów. Brzeg „de ultra” (zachód):
// targ Rialto (Pescheria i stragany Erberii), bàcaro, a z przodu Dorsoduro z Salute, Doganą i trattorią na Zattere.
// Na wyspie z przodu po prawej San Giorgio Maggiore. Domy stawia wypełniacz (fill) wszędzie tam, gdzie zostało wolne pole.
// Na przekroju krawędzi planszy widać, na czym stoi miasto: kamień z Istrii, pomost z drewna i pale wbite w muł.
// Opisy mają tylko miejsca związane z jedzeniem. Działka (0, 1): Treviso z radicchio tardivo i osterią z tiramisù (buildTreviso). Działka (1, 2): Werona z Areną i piekarnią pandoro (buildVerona). Działka (0, 2): malga na płaskowyżu Asiago (buildAsiago). Działka (2, 2): Vicenza z Bazyliką Palladiana, sztokfiszem i trattorią z baccalà (buildVicenza).
// Działka (0, 0): wyspy laguny, Burano i Sant’Erasmo (buildLaguna).
import { COATS, M, h3 } from '../materials';
import { N, SAT, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

/** poziom bruku */
const G = 1;
/** Canal Grande: [x, y, połowa szerokości] */
const CG = [[-6, 56, 5.5], [38, 56, 6], [52, 72, 6.5], [64, 88, 6.5], [78, 95, 6.5], [90, 83, 6.5], [103, 66, 7.5]];
/** odległość od brzegu Canal Grande: ujemna = woda */
function canalD(x: number, y: number) {
  let best = 99;
  for (let i = 0; i < CG.length - 1; i++) {
    const a = CG[i], b = CG[i + 1], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) - (a[2] + (b[2] - a[2]) * t));
  }
  return best;
}
const inR = (x: number, y: number, r: number[]) => x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3];
// małe kanały (rii): [x0, x1, y0, y1]
const RII = [[44, 96, 7, 9], [52, 54, 7, 68], [0, 52, 28, 30], [14, 16, 30, 52], [0, 68, 94, 96], [46, 48, 68, 94], [68, 105, 108, 110], [68, 70, 94, 110]];
// mostki nad rii: [x0, x1, y0, y1] (pole mostka razem z przyczółkami), kierunek marszu wynika z kształtu
const BRIDGES = [[93, 96, 6, 10], [60, 62, 6, 10], [51, 55, 18, 20], [51, 55, 44, 46], [24, 26, 27, 31], [13, 17, 40, 42], [30, 32, 93, 97], [56, 58, 93, 97], [45, 49, 80, 82], [100, 102, 107, 111], [84, 86, 107, 111], [67, 71, 100, 102]];
/** ostatnie pole lądu od strony basenu */
const shore = (y: number) => (y < 70 ? 96 : Math.min(104, 97 + Math.round((y - 70) * 0.14)));
const ISLE = [106, 117, 8, 38];
const isle = (x: number, y: number) => inR(x, y, ISLE) && !((x === 106 || x === 117) && (y === 8 || y === 38));
const land = (x: number, y: number) => isle(x, y) || (x <= shore(y) && canalD(x, y) > 0 && !RII.some((r) => inR(x, y, r)));
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N;
const water = (x: number, y: number) => inside(x, y) && !land(x, y);
// tynki Wenecji: czerwień, ochra, róż, żółć, krem
const WALLS: Mat[] = ['genR', 'genO', 'genP', 'genY', 'genC', 'stP', 'bolO', 'napP', 'bolR', 'stC', 'genR', 'genO'];

function build(w: World): CityActors {
  const { T, tag, set, get, light, chimney, seed, rnd, grass } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];
  /** voxel liczony od bruku: z = 1 to pierwszy voxel nad ziemią */
  const put = (x: number, y: number, z: number, m: Mat | 0) => set(x, y, z + G, m);
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, z, typeof m === 'function' ? m(x, y, z) : m);
  };
  const person = (x: number, y: number, coat?: string) => w.person(x, y, G + 1, coat);
  const disc = (cx: number, cy: number, r: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x - cx, y - cy) <= r) for (let z = z0; z <= z1; z++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) put(x, y, z, k); }
  };
  /** kopuła kryta ołowiem: bęben, czasza, latarnia ze złotym krzyżem */
  const dome = (cx: number, cy: number, r: number, z0: number, drum: number, wall: Mat = 'genWh') => {
    disc(cx, cy, r, z0, z0 + drum - 1, (x, y, z) => (z > z0 && (x + y) % 2 === 0 && Math.hypot(x - cx, y - cy) > r - 1 ? 'winD' : wall));
    const hh = Math.ceil(r * 1.15);
    for (let k = 0; k <= hh; k++) disc(cx, cy, Math.max(0.5, r * Math.sqrt(1 - (k / (hh + 0.6)) ** 2)), z0 + drum + k, z0 + drum + k, (x, y) => ((x + y + k) % 3 ? 'domeL' : 'domeL2'));
    const cz = Math.round(cx), cyy = Math.round(cy), top = z0 + drum + hh;
    put(cz, cyy, top + 1, wall); put(cz, cyy, top + 2, 'gold');
  };
  const tree = (x: number, y: number, big = false) => {
    put(x, y, 1, 'trunk'); if (big) put(x, y, 2, 'trunk');
    const c = big ? 3 : 2;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, c, h3(x + dx, y + dy, c) < 0.5 ? 'tree1' : 'tree3');
    put(x, y, c + 1, 'tree2');
  };
  const lamp = (x: number, y: number) => { box(x, x, y, y, 1, 3, 'iron'); put(x, y, 4, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: G + 4, r: 13, c: WARM, p: 0.9 }); };

  /* ---------- pola zajęte: woda, place, zabytki; reszta pójdzie pod domy ---------- */
  const occ = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!land(x, y)) occ[y * N + x] = 1;
  const block = (x0: number, x1: number, y0: number, y1: number) => { for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) occ[y * N + x] = 1; };
  const freeRect = (x0: number, x1: number, y0: number, y1: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!inside(x, y) || occ[y * N + x]) return false; return true; };

  /** kamienica: piętra co 3, okna co 3 pola, biała obwódka pod dachem, dach z dachówki. `noble`: pałac nad Canal Grande
   *  z białą loggią na piano nobile. */
  function casa(x0: number, x1: number, y0: number, y1: number, h: number, wall: Mat, o: { shops?: boolean; noble?: boolean; shut?: Mat | null; chim?: number; roof?: Mat[] } = {}) {
    const roof = o.roof ?? ['terra', 'terra2'], shut = o.shut === undefined ? 'shutG' : o.shut;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ex = x === x0 || x === x1, ey = y === y0 || y === y1, edge = ex || ey, corner = ex && ey;
      const al = ex ? y - y0 : x - x0, a = al % 3, id = Math.floor(al / 3);
      for (let z = 1; z <= h; z++) {
        let m: Mat = wall;
        if (z === h) m = 'trimW';
        else if (edge && !corner) {
          const fl = Math.floor((z - 1) / 3), zz = (z - 1) % 3;
          if (fl === 0) m = a === 1 && zz <= 1 ? (o.shops ? 'shop' : h3(id, x, y) < 0.45 ? 'door' : wall) : zz === 2 && o.noble ? 'trimW' : wall;
          else if (a === 1 && zz >= 1) m = h3(id, fl, x + y) < 0.5 ? 'winL' : 'winD';
          else if (a === 1 && zz === 0) m = 'trimW';
          else if (o.noble && fl === 1) m = 'trimW';
          else if (zz >= 1 && shut && h3(id + a, fl, x * 3 + y) < 0.35) m = shut;
        }
        put(x, y, z, m);
      }
      const d = Math.min(x - x0, x1 - x, y - y0, y1 - y) + 1;
      for (let k = 1; k <= Math.min(d - 1, 2); k++) put(x, y, h + k, roof[(x + y + k) & 1]);
    }
    // weneckie kominy: trzon i szeroki kielich
    for (let i = 0; i < (o.chim ?? 1); i++) {
      const x = x0 + 1 + ((rnd() * (x1 - x0 - 1)) | 0), y = y0 + 1 + ((rnd() * (y1 - y0 - 1)) | 0);
      const z = w.topZ(x, y); set(x, y, z + 1, 'chim'); set(x, y, z + 2, 'chim'); set(x, y, z + 3, 'trimW'); chimney(x, y, z + 4);
    }
    block(x0, x1, y0, y1);
  }
  /** wypełnia wolne pola prostokąta domami; między domami zostają wąskie calli */
  function fill(x0: number, x1: number, y0: number, y1: number, hs: number[]) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      if (occ[y * N + x]) continue;
      let wx = 5 + ((rnd() * 4) | 0), wy = 5 + ((rnd() * 5) | 0);
      wx = Math.min(wx, x1 - x + 1); wy = Math.min(wy, y1 - y + 1);
      while (wx >= 4 && wy >= 4 && !freeRect(x, x + wx - 1, y, y + wy - 1)) { if (wx >= wy) wx--; else wy--; }
      if (wx < 4 || wy < 4) continue;
      const noble = canalD(x + wx / 2, y + wy / 2) < 7;
      // przy moście Rialto domy są niższe, żeby go nie zasłaniały
      const h = Math.hypot(x - 46, y - 62) < 14 ? 7 : noble ? 10 : hs[(rnd() * hs.length) | 0];
      casa(x, x + wx - 1, y, y + wy - 1, h, WALLS[(rnd() * WALLS.length) | 0], { noble, shops: !noble && rnd() < 0.35, shut: rnd() < 0.7 ? 'shutG' : 'shutB', chim: rnd() < 0.3 ? 1 : 0 });
      block(x, x + wx, y, y + wy);
    }
  }

  /* ---------- laguna, nabrzeża, bruk; pod lądem pale w mule ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!land(x, y)) {
        const near = land(x + 1, y) || land(x - 1, y) || land(x, y + 1) || land(x, y - 1);
        for (let z = -1; z >= ZMIN; z--) {
          const k = h3(x, y, z);
          set(x, y, z, z === -1 ? (near ? 'lagS' : k < 0.22 ? 'lag3' : k < 0.62 ? 'lag1' : 'lag2') : z >= -4 ? 'lag2' : z >= -8 ? (k < 0.5 ? 'mud' : 'mud2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
        }
        continue;
      }
      const quay = water(x + 1, y) || water(x - 1, y) || water(x, y + 1) || water(x, y - 1), n = h3(x, y, 7);
      set(x, y, G, quay ? 'stoneL' : n < 0.5 ? 'side1' : 'side2');
      set(x, y, 0, quay || x === N - 1 || y === N - 1 ? 'stoneL' : 'bolB');
      for (let z = -1; z >= ZMIN; z--) {
        const k = h3(x, y, z);
        set(x, y, z, z === -1 ? 'wood' : z >= -7 ? ((x + y) % 2 ? 'wood2' : k < 0.5 ? 'mud' : 'mud2') : z >= -9 ? (k < 0.5 ? 'mud' : 'mud2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
      }
    }
    // Piazza San Marco i Piazzetta: ciemny trachit z białymi pasami
    for (let y = 31; y <= 75; y++) for (let x = 62; x <= 78; x++) set(x, y, G, x === 65 || x === 75 || (y - 31) % 8 === 0 ? 'kerb' : (x + y) & 1 ? 'gran1' : 'gran2');
    for (let y = 33; y <= 46; y++) for (let x = 79; x <= 95; x++) set(x, y, G, y === 36 || y === 43 ? 'kerb' : (x + y) & 1 ? 'gran1' : 'gran2');
    block(62, 78, 31, 75); block(79, 96, 33, 46);
    // Molo i Riva degli Schiavoni, Zattere, nabrzeża przy Rialto
    block(93, 96, 0, 60);
    for (let y = 70; y < N; y++) block(shore(y) - 3, shore(y), y, y);
    // mostki nad rii: łuk o jeden stopień wyższy w środku
    for (const [x0, x1, y0, y1] of BRIDGES) {
      const alongY = y1 - y0 > x1 - x0, len = alongY ? y1 - y0 : x1 - x0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = alongY ? y - y0 : x - x0, end = u === 0 || u === len, side = alongY ? x === x0 || x === x1 : y === y0 || y === y1;
        if (end) { if (land(x, y)) put(x, y, 1, 'stoneL'); continue; }
        put(x, y, 2, side ? 'bolB' : 'stoneL'); if (side) put(x, y, 3, 'trimW');
      }
      block(x0 - 1, x1 + 1, y0 - 1, y1 + 1);
    }
  }

  /* ---------- most Rialto: jeden łuk, dwa rzędy sklepów pod ołowianym dachem, portyk na szczycie ---------- */
  function buildRialto() {
    const X0 = 29, X1 = 35, Y0 = 46, Y1 = 67, mid = 56.5;
    const deck = (y: number) => 1 + Math.round(7 * (1 - Math.abs(y - mid) / 10.5));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const d = deck(y), wet = !land(x, y), arch = wet ? Math.round(5.4 * Math.sqrt(Math.max(0, 1 - ((y - 56) / 6) ** 2))) : 0;
      for (let z = 1; z <= d; z++) if (z > arch) put(x, y, z, z === d ? ((x + y) & 1 ? 'stoneL' : 'kerb') : (x === X0 || x === X1) && z === arch + 1 && wet ? 'stoneG' : 'trimW');
      if (x === X0 || x === X1) put(x, y, d + 1, 'trimW');
      else if (x === X0 + 1 || x === X1 - 1) {
        if (y < Y0 + 2 || y > Y1 - 2) continue;
        const portico = y >= 55 && y <= 58, hh = portico ? 5 : 3;
        for (let z = 1; z <= hh; z++) put(x, y, d + z, portico ? (y === 55 || y === 58 ? 'trimW' : z <= 3 ? 0 : 'trimW') : z === 3 || y % 2 === 0 ? 'trimW' : 'arcade');
        put(x, y, d + hh + 1, (y & 1) ? 'domeL' : 'domeL2');
      }
    }
    block(X0 - 1, X1 + 1, Y0 - 2, Y1 + 2);
    light({ x: 36, y: 56, z: G + 6, r: 16, c: WARM, p: 0.7 });
    light({ x: 32, y: 56, z: G + 11, r: 10, c: WARM, p: 0.8 });
  }

  /* ---------- bazylika św. Marka: pięć portali ze złotymi mozaikami, pięć kopuł ---------- */
  function buildBasilica() {
    const X0 = 62, X1 = 78, Y0 = 11, YF = 30, H = 9;
    // fasada od placu: filary (P) i pięć portali (D), środkowy szerszy
    const FAC = 'PDDPDDPDDDPDDPDDP';
    for (let y = Y0; y <= YF; y++) for (let x = X0; x <= X1; x++) {
      const ex = x === X0 || x === X1;
      for (let z = 1; z <= H; z++) {
        let m: Mat = 'genWh';
        if (y === YF) {
          const P = FAC[x - X0] === 'P', mid = x >= X0 + 7 && x <= X0 + 9;
          if (z <= 3) m = P ? (z % 2 ? 'marP' : 'marG') : 'door';
          else if (z === 4) m = P ? 'trimW' : 'gold';
          else if (z === 5) m = 'trimW';
          else if (z <= 7) m = P ? 'genWh' : mid ? 'sg1' : 'gold';
          else if (z === 8) m = P ? 'genWh' : mid ? 'gold' : 'trimW';
          else m = 'trimW';
        } else if (ex) {
          const b = (y - Y0) % 4;
          m = z <= 3 ? (b === 0 ? 'trimW' : b === 2 ? 'marG' : 'marP') : z === 4 ? 'trimW' : b === 2 && z >= 6 && z <= 7 ? 'sg1' : z === H ? 'trimW' : 'genWh';
        } else if (z === H) m = 'trimW';
        put(x, y, z, m);
      }
    }
    // szczyty nad portalami, sterczyny nad filarami, konie nad środkowym portalem
    [...FAC].forEach((c, i) => {
      const x = X0 + i;
      if (c === 'P') { put(x, YF, H + 1, 'trimW'); put(x, YF, H + 2, 'gold'); }
      else if (i >= 7 && i <= 9) { put(x, YF, H + 1, 'gold'); if (i === 8) { put(x, YF, H + 2, 'trimW'); put(x, YF, H + 3, 'gold'); } }
      else if (FAC[i + 1] === 'D') put(x, YF, H + 1, 'trimW');
    });
    for (const x of [X0 + 7, X0 + 9]) put(x, YF, 5, 'bronzeR');
    dome(70, 26, 3.2, H + 1, 2); dome(70, 20, 4, H + 1, 3); dome(70, 14, 3.2, H + 1, 2); dome(65, 20, 2.8, H + 1, 2); dome(75, 20, 2.8, H + 1, 2);
    block(X0, X1, Y0 - 1, YF);
    // trzy maszty przed fasadą
    for (const x of [65, 70, 75]) { put(x, 35, 1, 'bronzeR'); box(x, x, 35, 35, 2, 7, 'stake'); put(x, 36, 7, 'cRed'); put(x, 36, 6, 'gold'); }
    for (const x of [65, 70, 75]) light({ x, y: 33, z: G + 5, r: 16, c: [1, 0.86, 0.5], p: 0.7 });
  }

  /* ---------- dzwonnica: ceglany trzon, biała loggia dzwonów, zielony hełm, złoty anioł ---------- */
  function buildCampanile() {
    const X0 = 79, Y0 = 59;
    for (let y = Y0; y <= Y0 + 4; y++) for (let x = X0; x <= X0 + 4; x++) {
      const e = x === X0 || x === X0 + 4 || y === Y0 || y === Y0 + 4, c = (x === X0 || x === X0 + 4) && (y === Y0 || y === Y0 + 4), midc = x === X0 + 2 || y === Y0 + 2;
      for (let z = 1; z <= 34; z++) put(x, y, z, e && midc && z % 7 === 4 ? 'slit' : (x + y) % 2 ? 'bolB' : 'bolB2');
      for (let z = 35; z <= 39; z++) put(x, y, z, z === 35 || z === 39 || c ? 'genWh' : e ? (midc ? 'genWh' : 'arcade') : 'bronze');
      for (let z = 40; z <= 44; z++) put(x, y, z, z === 44 ? 'genWh' : e && midc && z === 42 ? 'gold' : 'bolB');
    }
    for (let k = 0; k < 9; k++) { const r = k < 2 ? 2 : k < 6 ? 1 : 0; box(X0 + 2 - r, X0 + 2 + r, Y0 + 2 - r, Y0 + 2 + r, 45 + k, 45 + k, 'majG'); }
    put(X0 + 2, Y0 + 2, 54, 'gold'); put(X0 + 2, Y0 + 2, 55, 'gold');
    block(X0 - 1, X0 + 5, Y0 - 1, Y0 + 5);
    light({ x: X0 + 2, y: Y0 + 2, z: G + 37, r: 9, c: WARM, p: 1 });
    light({ x: X0 + 6, y: Y0 + 6, z: G + 3, r: 14, c: WHITE, p: 0.5 });
  }

  /* ---------- Pałac Dożów, kolumny na Piazzetcie, Most Westchnień, Libreria ---------- */
  function buildDucale() {
    const X0 = 80, X1 = 92, Y0 = 11, Y1 = 32, H = 13, court = [84, 88, 15, 28];
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      if (inR(x, y, court)) { set(x, y, G, (x + y) & 1 ? 'gran1' : 'kerb'); continue; }
      const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1, edge = ex || ey, al = ex ? y - Y0 : x - X0;
      for (let z = 1; z <= H; z++) {
        let m: Mat = 'genC';
        if (edge) {
          if (z <= 3) m = al % 2 ? 'arcade' : 'trimW';
          else if (z === 4 || z === 7) m = 'trimW';
          else if (z <= 6) m = al % 2 ? 'trimW' : 'arcade';
          else if (z === H) m = 'trimW';
          else m = al % 5 === 2 && z >= 9 && z <= 11 ? 'winD' : (al + z) % 2 ? 'marP' : 'genWh';
        } else if (z === H) m = 'cup2';
        put(x, y, z, m);
      }
      if (edge && al % 2 === 0) put(x, y, H + 1, 'trimW');
    }
    block(X0, X1, Y0, Y1);
    for (const y of [16, 22, 28]) light({ x: 94, y, z: G + 3, r: 12, c: WARM, p: 0.7 });
    light({ x: 87, y: 34, z: G + 3, r: 12, c: WARM, p: 0.7 });
    // kolumny św. Marka (lew) i św. Teodora
    for (const [y, topM] of [[35, 'bronzeR'], [44, 'statW']] as [number, Mat][]) { box(94, 94, y, y, 1, 7, 'granR'); put(94, y, 8, 'trimW'); put(94, y, 9, topM); }
    // więzienia za rio i Most Westchnień
    casa(80, 91, 0, 5, 10, 'genWh', { shut: null, chim: 0, roof: ['domeL', 'domeL2'] });
    box(85, 86, 6, 10, 5, 7, (_x, y, z) => (z === 7 ? 'trimW' : y === 8 && z === 6 ? 'winD' : 'genWh'));
    // Libreria Marciana: dwa piętra białych arkad, posągi na balustradzie
    for (let y = 47; y <= 52; y++) for (let x = 84; x <= 92; x++) {
      const ex = x === 84 || x === 92, ey = y === 47 || y === 52, al = ex ? y : x;
      for (let z = 1; z <= 8; z++) put(x, y, z, !(ex || ey) ? 'genWh' : z === 4 || z === 8 ? 'trimW' : al % 2 ? (z <= 3 ? 'arcade' : 'winD') : 'trimW');
      if ((ex || ey) && al % 2 === 0) put(x, y, 9, 'statW');
    }
    block(84, 92, 47, 52);
  }

  /* ---------- Prokuracje, wieża zegarowa, skrzydło napoleońskie, ogrody, kawiarnia na placu ---------- */
  function buildPiazza() {
    const proc = (x0: number, x1: number, y0: number, y1: number, h: number, wall: Mat) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const ex = x === x0 || x === x1, ey = y === y0 || y === y1, al = ex ? y : x;
        for (let z = 1; z <= h; z++) {
          const zz = (z - 1) % 3;
          put(x, y, z, !(ex || ey) ? wall : z === h || zz === 2 ? 'trimW' : al % 2 ? (z <= 3 ? 'arcade' : 'winL') : z <= 3 ? 'trimW' : wall);
        }
        if (!(ex || ey)) put(x, y, h + 1, (x + y) & 1 ? 'terra' : 'terra2');
      }
      block(x0, x1, y0, y1);
    };
    proc(57, 61, 36, 75, 10, 'genWh');
    // tylko Prokuracje północne: południowe zasłaniałyby plac, więc plac otwiera się na ogrody
    proc(57, 78, 76, 79, 7, 'genWh');
    // Torre dell’Orologio: przejście, błękitna tarcza zegara, lew na błękitnym polu, dzwon z Maurami
    box(57, 61, 31, 35, 1, 15, (x, y, z) => {
      if (x !== 61) return y === 35 && z % 3 === 2 ? 'winD' : 'genWh';
      if (z <= 4) return y >= 32 && y <= 34 ? (z === 4 ? 'trimW' : 'arcade') : 'genWh';
      if (z >= 6 && z <= 8) return y >= 32 && y <= 34 ? (y === 33 && z === 7 ? 'gold' : 'sg1') : 'genWh';
      if (z === 10) return y === 33 ? 'gold' : 'genWh';
      if (z >= 12 && z <= 14) return y >= 32 && y <= 34 ? (y === 33 && z === 13 ? 'gold' : 'sg1') : 'genWh';
      return 'trimW';
    });
    put(59, 33, 16, 'bronze'); put(59, 33, 17, 'bronze'); put(59, 32, 16, 'bronzeR'); put(59, 34, 16, 'bronzeR');
    block(57, 61, 31, 35);
    light({ x: 63, y: 33, z: G + 7, r: 9, c: [0.7, 0.8, 1], p: 0.7 });
    // Giardini Reali
    for (let y = 55; y <= 80; y++) for (let x = 79; x <= 92; x++) if (land(x, y) && !occ[y * N + x] && canalD(x, y) > 1.5) set(x, y, G, grass(x, y));
    seed(1807);
    for (let i = 0; i < 26; i++) { const x = 81 + ((rnd() * 11) | 0), y = 56 + ((rnd() * 22) | 0); if (land(x, y) && !occ[y * N + x] && canalD(x, y) > 2.5 && !get(x, y, G + 1)) tree(x, y, rnd() < 0.5); }
    block(78, 92, 53, 82);
    // stoliki kawiarni pod arkadami i gołębie
    for (let y = 40; y <= 70; y += 5) { put(63, y, 1, 'cWhite'); person(63, y + 1); if (y % 2) person(63, y - 1); }
    for (let i = 0; i < 26; i++) { const x = 64 + ((rnd() * 12) | 0), y = 36 + ((rnd() * 38) | 0); if (!get(x, y, G + 1) && !onWalk(x, y)) put(x, y, 1, i % 4 ? 'pig1' : 'pig2'); }
    for (const [x, y] of [[62, 44], [62, 60], [78, 50], [78, 72], [80, 36], [80, 45], [95, 20], [95, 52], [95, 6]]) lamp(x, y);
  }

  /* ---------- Santa Maria della Salute i Punta della Dogana ---------- */
  function buildSalute() {
    const cx = 92, cy = 100;
    disc(cx, cy, 5.6, 1, 8, (x, y, z) => {
      const r = Math.hypot(x - cx, y - cy);
      if (r < 4.6) return 'genWh';
      if (z === 8 || z === 4) return 'trimW';
      return (x === cx || y === cy) && z <= 3 ? 'door' : (x + y) % 3 === 0 && z >= 5 ? 'winD' : 'genWh';
    });
    // woluty wokół bębna
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + Math.PI / 8, x = Math.round(cx + Math.cos(a) * 5), y = Math.round(cy + Math.sin(a) * 5); put(x, y, 9, 'trimW'); put(x, y, 10, 'statW'); }
    dome(cx, cy, 4.2, 9, 3);
    dome(cx, cy + 5.8, 2, 7, 1);
    box(cx - 1, cx + 1, cy + 5, cy + 7, 1, 6, 'genWh');
    for (const x of [cx - 3, cx + 3]) { box(x, x, cy + 7, cy + 7, 1, 11, 'genWh'); put(x, cy + 7, 12, 'domeL'); }
    // schody ku kanałowi
    for (let k = 0; k < 2; k++) for (let y = cy - 3; y <= cy + 3; y++) if (land(cx - 7 - k, y)) put(cx - 7 - k, y, 1, k ? 0 : 'trimW');
    block(cx - 8, cx + 6, cy - 6, cy + 7);
    light({ x: cx - 7, y: cy, z: G + 4, r: 16, c: WHITE, p: 0.6 });
    // Dogana da Mar: niski magazyn i wieżyczka ze złotą kulą na cyplu
    for (let y = 84; y <= 93; y++) for (let x = 86; x <= 97; x++) {
      if (!land(x, y) || !land(x + 1, y) || !land(x - 1, y) || !land(x, y - 1) || !land(x, y + 1) || occ[y * N + x]) continue;
      for (let z = 1; z <= 3; z++) put(x, y, z, z === 3 ? 'trimW' : (x + y) % 2 ? 'arcade' : 'genWh');
      put(x, y, 4, (x + y) & 1 ? 'terra' : 'terra2');
    }
    let tx = 0, ty = 99;
    for (let y = 84; y <= 93; y++) for (let x = 86; x <= 97; x++) if (get(x, y, G + 4) && y - x < ty - tx) { tx = x; ty = y; }
    if (tx) { box(tx, tx, ty, ty, 4, 6, 'genWh'); put(tx, ty, 7, 'gold'); put(tx, ty, 8, 'bronze'); }
    block(84, 99, 82, 94);
  }

  /* ---------- San Giorgio Maggiore: biała fasada od zachodu, kopuła, ceglana dzwonnica ---------- */
  function buildSanGiorgio() {
    for (let y = 8; y <= 38; y++) for (let x = 106; x <= 117; x++) if (isle(x, y) && y >= 32) set(x, y, G, (x + y) & 1 ? 'kerb' : 'side1');
    for (let y = 14; y <= 30; y++) for (let x = 108; x <= 115; x++) {
      const nave = x >= 110 && x <= 113, top = nave ? 9 : 6;
      for (let z = 1; z <= top; z++) {
        let m: Mat = 'genP';
        if (y === 30) m = z <= 3 && (x === 111 || x === 112) ? 'door' : (x - 108) % 2 === 0 && z < top ? 'colS' : z === top ? 'trimW' : 'genWh';
        else if ((x === 115 || x === 108) && z >= 3 && z <= 4 && (y - 14) % 4 === 2) m = 'winD';
        put(x, y, z, m);
      }
      put(x, y, top + 1, y === 30 ? 'trimW' : (x + y) & 1 ? 'terra' : 'terra2');
    }
    put(111, 30, 11, 'trimW'); put(112, 30, 11, 'trimW'); put(111, 30, 12, 'statW');
    dome(111.5, 20, 2.8, 11, 1);
    // klasztor i dzwonnica
    box(108, 115, 9, 13, 1, 5, (x, y, z) => (z === 5 ? 'terra' : (x === 115 || y === 13) && z >= 2 && z <= 3 && (x + y) % 3 === 0 ? 'winD' : 'genR'));
    box(108, 110, 10, 12, 1, 22, (x, y, z) => (z >= 19 ? (z === 19 || z === 22 || (x + y) % 2 === 0 ? 'genWh' : 'arcade') : (x + y) % 2 ? 'bolB' : 'bolB2'));
    for (let k = 0; k < 4; k++) { const r = k < 2 ? 1 : 0; box(109 - r, 109 + r, 11 - r, 11 + r, 23 + k, 23 + k, 'majG'); }
    put(109, 11, 27, 'gold');
    tree(116, 34); tree(107, 36); tree(116, 11);
    light({ x: 112, y: 33, z: G + 4, r: 14, c: WHITE, p: 0.6 });
  }

  /* ---------- jedzenie: targ Rialto, bàcaro, trattoria na Zattere ---------- */
  function buildFood() {
    // Campo targu: stragany Erberii
    tag(T.rialto);
    for (let y = 62; y <= 93; y++) for (let x = 16; x <= 45; x++) if (land(x, y) && !occ[y * N + x]) set(x, y, G, water(x + 1, y) || water(x, y - 1) || water(x, y + 1) ? 'stoneL' : (x + y) % 5 === 0 ? 'kerb' : h3(x, y, 2) < 0.5 ? 'gran1' : 'gran2');
    const VEG: Mat[] = ['tomR', 'basil2', 'lemY', 'carc', 'cOrange', 'verza1', 'tomR', 'carcV'];
    let k = 0;
    for (const sx of [22, 26, 30]) for (let sy = 70; sy <= 85; sy += 5) {
      for (let y = sy; y <= sy + 2; y++) for (let x = sx; x <= sx + 1; x++) { put(x, y, 1, 'wood'); put(x, y, 2, VEG[(k + x + y) % VEG.length]); put(x, y, 4, (y + k) % 2 ? 'awnG' : 'awnW'); }
      put(sx, sy, 3, 'stake'); put(sx, sy + 2, 3, 'stake');
      seed(40 + k); person(sx + 2, sy + 1, k % 2 ? 'cWhite' : undefined); k++;
    }
    // Pescheria: otwarta loggia z ostrymi łukami, czerwone zasłony, lady z lodem i rybami; piętro z cegły
    const P = [5, 15, 62, 75];
    for (let y = P[2]; y <= P[3]; y++) for (let x = P[0]; x <= P[1]; x++) {
      if (!land(x, y)) continue;
      const ex = x === P[0] || x === P[1], ey = y === P[2] || y === P[3], edge = ex || ey, al = ex ? y - P[2] : x - P[0];
      set(x, y, G, (x + y) & 1 ? 'kerb' : 'side1');
      for (let z = 1; z <= 9; z++) {
        let m: Mat | 0 = 0;
        if (z <= 4) { if (edge) m = al % 3 === 0 || (ex && ey) ? 'trimW' : z === 4 ? (al % 3 === 1 ? 'awnR' : 'trimW') : 0; }
        else if (z === 5 || z === 9) m = 'trimW';
        else m = edge && al % 3 === 1 && z >= 6 && z <= 7 ? 'winD' : edge ? ((x + y + z) % 2 ? 'bolB' : 'bolB2') : 'bolB';
        if (m) put(x, y, z, m);
      }
      const d = Math.min(x - P[0], P[1] - x, y - P[2], P[3] - y);
      if (d >= 1) put(x, y, 10, (x + y) & 1 ? 'terra' : 'terra2');
      if (d >= 2) put(x, y, 11, (x + y) & 1 ? 'terra2' : 'terra');
    }
    const FISH: Mat[] = ['pig2', 'cOrange', 'pig2', 'carcF', 'pig1', 'napR'];
    for (const x of [8, 12]) for (let y = 64; y <= 73; y++) { if (y === 68 || y === 69) continue; put(x, y, 1, 'brine'); put(x, y, 2, FISH[(x + y) % FISH.length]); }
    // lada wystawiona przed loggię i skrzynki
    for (let y = 64; y <= 72; y++) { if (y === 68) continue; put(17, y, 1, 'brine'); put(17, y, 2, FISH[y % FISH.length]); }
    seed(7); person(16, 66, 'cWhite'); person(16, 71, 'cWhite'); person(19, 65); person(19, 70, 'cBlue'); person(20, 73);
    light({ x: 12, y: 69, z: G + 3, r: 12, c: WARM, p: 0.95 }); light({ x: 17, y: 68, z: G + 3, r: 10, c: WARM, p: 0.9 }); light({ x: 21, y: 84, z: G + 4, r: 14, c: WARM, p: 0.8 });
    // barka z dostawą przy nabrzeżu
    for (let x = 18; x <= 23; x++) for (const y of [60, 61]) if (!land(x, y)) { set(x, y, -1, 'wood2'); set(x, y, 0, x === 18 || x === 23 ? 'wood2' : (x + y) % 2 ? 'tomR' : 'basil2'); }
    // studnia na campo
    put(38, 80, 1, 'trimW'); put(38, 80, 2, 'iron'); lamp(40, 70); lamp(40, 90);
    block(4, 45, 61, 93);

    // bàcaro: długa lada z cicchetti w witrynie, beczki zamiast stolików, ludzie jedzą na stojąco
    tag(T.bacaro);
    seed(1462);
    const B0 = 79, B1 = 92;
    for (let y = B0; y <= B1; y++) for (let x = 5; x <= 15; x++) occ[y * N + x] = 0;
    casa(5, 15, B0, B1, 10, 'genO', { shut: 'shutB', chim: 2 });
    for (let y = B0 + 1; y <= B1 - 1; y++) for (let z = 1; z <= 3; z++) put(15, y, z, z === 3 ? 'wineR' : y === 85 ? 'door' : 'shop');
    for (let y = B0; y <= B1; y++) put(16, y, 4, y % 2 ? 'wineR' : 'awnW');
    const CIC: Mat[] = ['recc', 'pig2', 'sfog', 'mozz', 'wineR', 'recc', 'carcF'];
    for (let y = B0 + 1; y <= B1 - 1; y++) { if (y === 85) continue; put(16, y, 1, 'wood2'); put(16, y, 2, CIC[y % CIC.length]); }
    for (const y of [81, 86, 90]) { put(19, y, 1, 'barr1'); put(19, y, 2, 'barr2'); put(19, y, 3, y === 86 ? 'wineR' : 'recc'); person(20, y); person(19, y + 1, y === 86 ? 'cRed' : undefined); }
    person(17, 83, 'cWhite');
    light({ x: 17, y: 85, z: G + 3, r: 11, c: WARM, p: 1 });
    block(4, 16, 76, 93);

    // trattoria na Zattere: stoliki nad wodą pod pasiastą markizą
    tag(T.trattoria);
    seed(2025);
    for (let y = 111; y <= 119; y++) for (let x = 90; x <= 99; x++) occ[y * N + x] = 0;
    casa(90, 99, 111, 118, 7, 'genY', { shut: 'shutG', chim: 2 });
    for (let y = 112; y <= 117; y++) for (let z = 1; z <= 3; z++) put(99, y, z, z === 3 ? 'wineR' : y === 115 ? 'door' : 'hutIn');
    for (let y = 111; y <= 118; y++) for (const x of [100, 101]) put(x, y, 4, y % 2 ? 'awnR' : 'awnW');
    const PLATES: Mat[] = ['sfog', 'basil2', 'bolB2'];
    [112, 114, 117].forEach((y, i) => { put(101, y, 1, 'wood'); put(101, y, 2, PLATES[i]); person(102, y); if (i !== 1) person(100, y, i ? 'cTeal' : 'cPink'); });
    person(100, 115, 'cWhite');
    light({ x: 101, y: 115, z: G + 3, r: 12, c: WARM, p: 1 });
    block(89, 104, 110, 119);
    tag(0);
  }

  /* ---------- domy: sestieri po obu stronach kanału, kościół z dzwonnicą w San Polo ---------- */
  function buildHouses() {
    // Frari: ceglany gotycki kościół i wysoka dzwonnica
    for (let y = 100; y <= 116; y++) for (let x = 8; x <= 20; x++) {
      const nave = x >= 11 && x <= 17, top = nave ? 13 : 8;
      for (let z = 1; z <= top; z++) put(x, y, z, y === 116 && nave && x === 14 && z <= 3 ? 'door' : y === 116 && x === 14 && z >= 8 && z <= 10 ? 'sg3' : (x === 20 || x === 8) && (y - 100) % 4 === 2 && z >= 3 && z <= 6 ? 'sg1' : z === top ? 'trimW' : (x + y + z) % 2 ? 'bolB' : 'bolB2');
      const kk = nave ? Math.min(x - 11, 17 - x) : 0;
      for (let z = 1; z <= 1 + kk; z++) put(x, y, top + z, (x + y) & 1 ? 'terra' : 'terra2');
    }
    box(3, 6, 111, 114, 1, 26, (x, y, z) => (z >= 22 ? (z === 22 || z === 26 || (x + y) % 2 === 0 ? 'genWh' : 'arcade') : (x + y + z) % 2 ? 'bolB' : 'bolB2'));
    for (let k = 0; k < 3; k++) box(3 + (k > 0 ? 1 : 0), 6 - (k > 0 ? 1 : 0), 111 + (k > 0 ? 1 : 0), 114 - (k > 0 ? 1 : 0), 27 + k, 27 + k, 'terra');
    // dzwonnica stoi z tyłu, a domy przed bàcaro są niskie, żeby nie zasłaniały jego lady
    block(2, 21, 98, 119);
    // campi ze studniami
    for (const [x0, x1, y0, y1] of [[34, 42, 104, 112], [20, 28, 8, 16], [40, 48, 36, 44]]) {
      block(x0, x1, y0, y1);
      const cx = (x0 + x1) >> 1, cy = (y0 + y1) >> 1;
      put(cx, cy, 1, 'trimW'); put(cx, cy, 2, 'iron'); tree(x0 + 1, y0 + 1, true); lamp(x1, y0);
    }
    seed(421);
    fill(0, 51, 0, 27, [7, 10, 10, 13]);     // Cannaregio i Castello
    fill(0, 51, 31, 50, [10, 10, 13]);       // przy Rialto, brzeg wschodni
    fill(55, 96, 0, 6, [7, 10]);             // Riva degli Schiavoni
    fill(55, 61, 10, 30, [10]);
    fill(40, 61, 57, 93, [7, 10, 10]);       // San Marco między kanałem a placem
    fill(62, 83, 80, 92, [7, 10]);
    fill(0, 45, 62, 93, [7, 10]);            // San Polo za targiem
    fill(0, 67, 97, 119, [7, 10]);            // San Polo i Santa Croce
    fill(49, 67, 74, 93, [7, 10]);
    fill(71, 104, 94, 107, [7, 7, 10]);      // Dorsoduro
    fill(71, 104, 111, 119, [7]);
  }

  /* ---------- pale cumownicze, gondole przy Molo, ludzie ---------- */
  const WALK = [
    [67, 36, 67, 74, 2.6], [71, 72, 71, 34, 3], [76, 40, 76, 70, 2.2], [95, 4, 95, 58, 3.2], [94, 56, 94, 10, 2.8], [86, 38, 86, 45, 1.6],
    [34, 68, 34, 90, 2.4], [36, 88, 36, 72, 2.8], [32, 47, 32, 66, 2],
  ];
  const onWalk = (x: number, y: number) => WALK.some((p) => x >= Math.min(p[0], p[2]) - 1 && x <= Math.max(p[0], p[2]) + 1 && y >= Math.min(p[1], p[3]) - 1 && y <= Math.max(p[1], p[3]) + 1);
  function buildProps() {
    // gondole przy Molo: czarne kadłuby między palami
    for (const y of [36, 39, 42, 48, 51]) {
      for (let x = 97; x <= 100; x++) set(x, y, 0, x === 100 ? 'pig2' : 'pInk');
      set(100, y, 1, 'pig2'); set(101, y + 1, 0, 'wood2'); set(101, y + 1, 1, 'wood2'); set(101, y + 1, 2, 'wood2');
    }
    // pale w pasy przed pałacami nad Canal Grande
    seed(88);
    for (let i = 0; i < 40; i++) {
      const x = 40 + ((rnd() * 55) | 0), y = 55 + ((rnd() * 45) | 0), d = canalD(x, y);
      if (d > -1.2 || d < -2.6 || !water(x, y)) continue;
      const c: Mat = i % 3 ? 'boatR' : 'boatB'; set(x, y, 0, c); set(x, y, 1, 'boatW'); set(x, y, 2, c); set(x, y, 3, 'gold');
    }
    // briccole w basenie
    for (const [x, y] of [[101, 60], [103, 78], [108, 96], [110, 112], [103, 2], [101, 20]]) if (water(x, y) && water(x + 1, y)) { set(x, y, 0, 'wood2'); set(x, y, 1, 'wood2'); set(x + 1, y, 0, 'wood2'); set(x + 1, y, 1, 'wood'); set(x, y, 2, 'wood'); }
    seed(1797);
    const spots: [number, number, number, number][] = [[62, 76, 32, 75], [77, 95, 33, 46], [93, 96, 0, 58], [16, 44, 62, 92], [100, 104, 96, 110], [107, 116, 32, 37]];
    for (const [x0, x1, y0, y1] of spots) for (let i = 0; i < ((x1 - x0) * (y1 - y0)) / 26; i++) {
      const x = x0 + ((rnd() * (x1 - x0 + 1)) | 0), y = y0 + ((rnd() * (y1 - y0 + 1)) | 0), z = G + 1;
      if (!land(x, y) || onWalk(x, y) || get(x, y, G) === 0) continue;
      if (!get(x, y, z) && !get(x, y, z + 1) && !get(x, y, z + 3) && !get(x + 1, y, z) && !get(x, y + 1, z) && !get(x - 1, y, z) && !get(x, y - 1, z)) w.person(x, y, z);
    }
  }

  /* ---------- ruch (współrzędne kafla głównego) ---------- */
  const LEN: number[] = []; let TOTAL = 0;
  for (let i = 0; i < CG.length - 1; i++) { LEN.push(Math.hypot(CG[i + 1][0] - CG[i][0], CG[i + 1][1] - CG[i][1])); TOTAL += LEN[i]; }
  /** punkt na osi Canal Grande w odległości s od początku i kierunek odcinka */
  function along(s: number): [number, number, number, number] {
    let i = 0; while (i < LEN.length - 1 && s > LEN[i]) { s -= LEN[i]; i++; }
    const a = CG[i], b = CG[i + 1], t = Math.min(1, s / LEN[i]), dx = (b[0] - a[0]) / LEN[i], dy = (b[1] - a[1]) / LEN[i];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, dx, dy];
  }
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u);
      // przechodzień na moście Rialto idzie po stopniach
      const z = G + 1 + (i === 8 ? 1 + Math.round(7 * (1 - Math.abs(y - 56.5) / 10.5)) : 0);
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // gondole na Canal Grande: tam i z powrotem, każda swoją stroną kanału
    for (let i = 0; i < 5; i++) {
      const s = (t * (1.5 + (i % 3) * 0.3) + i * 47) % (TOTAL * 2), back = s > TOTAL, [cx, cy, dx, dy] = along(back ? TOTAL * 2 - s : s);
      const sg = back ? -1 : 1, px = cx - dy * 2.4 * sg, py = cy + dx * 2.4 * sg, ax = Math.abs(dx) >= Math.abs(dy);
      const fx = ax ? Math.sign(dx) * sg : 0, fy = ax ? 0 : Math.sign(dy) * sg;
      for (let k = -2; k <= 2; k++) {
        const x = Math.round(px) + fx * k, y = Math.round(py) + fy * k;
        if (!water(x, y)) continue;
        o.push(x, y, 0, k === 0 ? M.wineR : M.pInk);
        if (k === 2) o.push(x, y, 1, M.pig2);
        if (k === -2) o.push(x, y, 1, M.pInk, x, y, 2, i % 2 ? M.boatW : M.cRed, x, y, 3, M.skin, x, y, 4, M.stake);
        if (k === 0 && i % 2 === 0) o.push(x, y, 1, M[COATS[i + 2]]);
      }
    }
    // vaporetto przez basen
    const vu = (t * 3) % 170, vy = Math.round(vu) - 25;
    for (let j = 0; j < 9; j++) for (const x of [102, 103]) {
      const y = vy + j; if (!water(x, y)) continue;
      o.push(x, y, 0, M.boatW, x, y, 1, j === 0 || j === 8 ? M.boatW : M.tramWin);
      if (j >= 1 && j <= 7) o.push(x, y, 2, j === 6 ? M.cYel : M.boatW);
    }
    // gołębie nad placem, mewy nad basenem
    for (let i = 0; i < 10; i++) {
      const a = t * (0.5 + i * 0.07) + i * 1.9, rr = 4 + (i % 4) * 3, cx = i < 6 ? 69 : 104, cy = i < 6 ? 52 : 50 + i * 6;
      const x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr * (i < 6 ? 2 : 1));
      if (inside(x, y)) o.push(x, y, (i < 6 ? 5 : 10) + (i % 3) * 3 + Math.round(Math.sin(t * 1.6 + i) * 2), i < 6 ? M.pig1 : M.boatW);
    }
    return o;
  }

  /* ---------- Treviso: radicchio tardivo i tiramisù (działka (0, 1), na północ) ----------
     Lokalnie: x na południe (ku kaflowi głównemu), y na zachód. Pas od x ≈ 26 zasłania w podstawowym widoku zabudowa
     Cannaregio, więc to, co ważne, stoi z tyłu (małe x). Od wschodu (małe y): pole radicchio po przymrozkach, rów
     z wodą i droga. Na zachodzie szopa do bielenia, otwarta od zachodu (y = 37): w betonowych wannach stoją pęki
     radicchio z korzeniami w wodzie. Przed nią stół, przy którym obiera się pędy. W tylnym rogu dom z malowaną fasadą
     i portykiem, jak w mieście: osteria z tacą tiramisù. */
  function buildTreviso() {
    const { plot, B } = w;
    const field = (x: number, y: number) => x >= 2 && x <= 36 && y >= 2 && y <= 13;
    const ditch = (y: number) => y === 15 || y === 16;
    const road = (y: number) => y >= 17 && y <= 19;
    plot(0, 1, T.radicchio, (x, y) => {
      if (ditch(y)) return h3(x, y, 2) < 0.6 ? 'water' : 'water2';
      if (road(y)) return (x + y) % 3 ? 'aia' : 'levee';
      if (field(x, y)) return h3(x, y, 8) < 0.3 ? 'snow2' : y % 2 ? 'soil2' : 'soil';
      if (y >= 20 && x <= 38) return (x + y) % 2 ? 'aia' : 'paveL';
      return h3(x, y, 5) < 0.3 ? 'snow2' : grass(x, y);
    }, () => {
      // pole: rozety tardivo w rzędach, część już wyrwana
      for (let y = 3; y <= 13; y += 2) for (let x = 3; x <= 35; x += 2) {
        if (h3(x, y, 1) < (x < 14 ? 0.55 : 0.12)) continue;
        const n = h3(x, y, 4);
        set(x, y, 1, n < 0.5 ? 'radG' : 'radG2');
        if (n > 0.3) set(x, y, 2, n < 0.7 ? 'radG2' : 'radR');
      }
      // skrzynka z wyrwanymi główkami i zbieracz
      B(12, 13, 4, 4, 1, 1, 'wood2'); set(12, 4, 2, 'radG2'); set(13, 4, 2, 'radG');
      seed(905); w.person(11, 6, 1, 'cGreen');
      // ogłowione wierzby nad rowem, kładka
      for (const x of [4, 14, 24, 34]) { B(x, x, 14, 14, 1, 3, 'trunk'); B(x - 1, x + 1, 13, 14, 4, 4, (a, b) => (h3(a, b, 4) < 0.5 ? 'olive1' : 'olive2')); set(x, 14, 5, 'olive2'); }
      B(8, 9, 15, 16, 1, 1, 'wood');

      // szopa do bielenia: ceglane ściany od wschodu i północy, dach na słupach, otwarta od zachodu
      const S = [15, 26, 22, 37];
      for (let y = S[2]; y <= S[3]; y++) for (let x = S[0]; x <= S[1]; x++) {
        if (x === S[0] || y === S[2]) B(x, x, y, y, 1, 5, (a, b, z) => (z === 3 && (a + b) % 4 === 0 ? 'winD' : (a + b + z) % 2 ? 'bolB' : 'bolB2'));
        else if ((x === S[1] || y === S[3]) && (x - S[0]) % 5 === 0 && (y - S[2]) % 5 === 0) B(x, x, y, y, 1, 5, 'wood2');
        set(x, y, 6, (x + y) % 2 ? 'terra' : 'terra2');
        if (x > S[0] + 2 && x < S[1] - 2) set(x, y, 7, (x + y) % 2 ? 'terra2' : 'terra');
      }
      for (const x of [S[1]]) for (const y of [S[2], S[3]]) B(x, x, y, y, 1, 5, 'wood2');
      B(S[0], S[0], S[3], S[3], 1, 5, 'wood2');
      // wanny: betonowy brzeg, woda, w wodzie pęki z korzeniami; po wyjęciu czerwone pędy z białym nerwem
      for (const [y0, y1] of [[24, 27], [29, 32], [33, 36]]) {
        for (let y = y0; y <= y1; y++) for (let x = 17; x <= 24; x++) {
          const rim = x === 17 || x === 24 || y === y0 || y === y1;
          if (rim) { set(x, y, 1, 'stoneS'); continue; }
          set(x, y, 0, 'water2');
          if ((x + y) % 2 === 0 || h3(x, y, 6) < 0.3) { set(x, y, 1, 'radW'); set(x, y, 2, h3(x, y, 7) < 0.5 ? 'radR' : 'radR2'); if (h3(x, y, 8) < 0.4) set(x, y, 3, 'radR'); }
          else set(x, y, 1, 'water');
        }
      }
      light({ x: 21, y: 34, z: 5, r: 10, c: WARM, p: 0.8 });
      // na podwórzu przed szopą: stół do obierania (ludzie stoją za nim, twarzą do widza), kupka obranych liści,
      // palety ze skrzynkami gotowych pędów i trójkołowiec, który je zawiezie na targ
      B(30, 35, 30, 30, 1, 1, 'wood');
      for (let x = 30; x <= 35; x++) set(x, 30, 2, x % 3 === 0 ? 'radG2' : x % 2 ? 'radR' : 'radW');
      seed(907); w.person(31, 29, 1, 'cWhite'); w.person(34, 29, 1, 'cBlue');
      for (const [x, y] of [[37, 29], [37, 30], [38, 30], [37, 31]]) { set(x, y, 1, 'radG2'); if (x === 37 && y === 30) set(x, y, 2, 'radG'); }
      for (let x = 29; x <= 31; x++) for (let y = 34; y <= 37; y++) { set(x, y, 1, 'wood2'); set(x, y, 2, (x + y) % 2 ? 'radR' : 'radR2'); if (x === 29 && y < 36) { set(x, y, 3, 'wood2'); set(x, y, 4, 'radR'); } }
      B(34, 36, 35, 37, 1, 1, 'iron'); B(34, 36, 35, 37, 2, 2, (x, y) => (y === 36 && x !== 35 ? 'radR' : 'wood2'));
      B(37, 37, 35, 37, 1, 3, (_x, y, z) => (z === 2 && y !== 36 ? 'tramWin' : 'cBlue')); set(37, 36, 4, 'cBlue');

      // osteria: malowana fasada i portyk od zachodu; piętro wisi nad portykiem
      tag(T.tiramisu);
      const O = [2, 12, 25, 37], H = 10;
      for (let y = O[2]; y <= O[3]; y++) for (let x = O[0]; x <= O[1]; x++) {
        const ex = x === O[0] || x === O[1], ey = y === O[2] || y === O[3], edge = ex || ey;
        for (let z = 1; z <= H; z++) {
          let m: Mat | 0 = 'genC';
          if (y >= 34 && z <= 3) {
            if (y === O[3]) m = (x - O[0]) % 3 === 0 ? 'stoneS' : 0;
            else if (y === 34) m = x === 7 ? 'door' : (x - O[0]) % 3 === 1 && z <= 2 ? 'shop' : 'fresco';
            else m = ex ? 'stoneS' : 0;
          } else if (z === 4 || z === H) m = edge ? 'trimW' : 'genC';
          else if (edge) {
            const a = ey ? x - O[0] : y - O[2];
            if (z === 5) m = a % 2 ? 'marP' : 'fresco';
            else if (a % 3 === 1 && z >= 6 && z <= 8) m = h3(a, z, x + y) < 0.5 ? 'winL' : 'winD';
            else m = (a + z) % 5 === 0 ? 'fresco' : (a + z) % 7 === 0 ? 'marG' : 'genO';
          }
          set(x, y, z, m);
        }
        const d = Math.min(x - O[0], O[1] - x, y - O[2], O[3] - y) + 1;
        for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, H + k, (x + y + k) & 1 ? 'terra' : 'terra2');
      }
      set(4, 28, H + 1, 'chim'); set(4, 28, H + 2, 'chim'); set(4, 28, H + 3, 'trimW'); chimney(4, 28, H + 4);
      // pod portykiem: stolik z tacą tiramisù (biszkopty, krem, kakao), goście; szyld nad łukami
      B(9, 10, 36, 36, 1, 1, 'wood'); set(9, 36, 2, 'sav'); set(10, 36, 2, 'mozz'); set(9, 36, 3, 'cacao'); set(10, 36, 3, 'cacao');
      B(4, 4, 36, 36, 1, 1, 'wood'); set(4, 36, 2, 'cacao');
      seed(1972); w.person(5, 35, 1, 'cRed'); w.person(8, 35, 1, 'cPurple'); w.person(11, 35, 1, 'cWhite');
      // stoliki przed portykiem
      for (const x of [4, 9]) { set(x, 39, 1, 'iron'); set(x, 39, 2, 'cWhite'); }
      set(5, 39, 1, 'jeans'); set(5, 39, 2, 'cTeal'); set(5, 39, 3, 'skin');
      for (let x = O[0]; x <= O[1]; x++) set(x, 38, 4, x % 2 ? 'gold' : 'wineR');
      light({ x: 8, y: 36, z: 3, r: 11, c: WARM, p: 1 });
      tag(T.radicchio);
    });
  }

  /* ---------- Werona: pandoro przy Arenie (działka (1, 2), na zachód) ----------
     Lokalnie: x na południe, y na zachód. Działka stoi przed ścianą +y kafla głównego, więc przy małym y wszystko musi
     zostać niskie (z ≤ y + 6), żeby nie zasłaniać przekroju z palami: tam jest tylko bruk Piazza Bra i fontanna.
     Arena (scenografia) stoi w środku, z „Alą”, czyli resztką zewnętrznego pierścienia, od północy (małe x). Piekarnia
     z pandoro jest od południa, otwarta od strony x = 37 (w podstawowym widoku ściana z prawej): piec, regały z formami
     w kształcie gwiazdy i ciasto, które w nich rośnie. Od zachodu (y = 37) sklep z ladą pandori pod markizą. */
  function buildVerona() {
    const { plot, B } = w;
    const AX = 13, AY = 22, RA = 11, RB = 9;
    const er = (x: number, y: number) => Math.hypot((x - AX) / RA, (y - AY) / RB);
    const shopB = [27, 37, 18, 36];
    plot(1, 2, T.pandoro, (x, y) => {
      if (er(x, y) < 0.42) return h3(x, y, 3) < 0.5 ? 'arenaF' : 'sand';
      return (x + y) % 5 === 0 ? 'kerb' : h3(x, y, 4) < 0.5 ? 'gran1' : 'gran2';
    }, () => {
      // Arena: zewnętrzny mur z dwoma rzędami arkad, w środku schodkowa widownia opadająca ku piaskowi
      tag(0);
      for (let y = 0; y < SAT; y++) for (let x = 0; x < SAT; x++) {
        const r = er(x, y); if (r > 1 || r < 0.42) continue;
        if (r > 0.86) {
          const a = Math.round(Math.atan2((y - AY) / RB, (x - AX) / RA) * 14) & 1;
          for (let z = 1; z <= 7; z++) set(x, y, z, (z === 3 || z === 7) ? 'arenaS' : a && (z <= 2 || (z >= 4 && z <= 6)) ? 'arcade' : z % 2 ? 'arenaS' : 'arenaS2');
        } else {
          const h = Math.max(1, Math.round(((r - 0.42) / 0.44) * 6));
          for (let z = 1; z <= h; z++) set(x, y, z, z === h ? ((x + y + z) % 2 ? 'arenaS' : 'kerb') : 'arenaS2');
        }
      }
      // Ala: cztery łuki zewnętrznego pierścienia, które przetrwały, od północy
      for (let y = AY - 3; y <= AY + 3; y++) for (let x = 1; x <= 2; x++) for (let z = 8; z <= 12; z++) {
        const pier = (y - AY + 3) % 2 === 0;
        set(x, y, z, pier || z === 9 || z === 12 ? 'arenaS' : 'arcade');
      }
      // Piazza Bra przy kaflu głównym: tylko niska fontanna i ławki
      B(4, 6, 3, 5, 1, 1, 'kerb'); set(5, 4, 1, 'water'); set(5, 4, 2, 'trimW');
      for (const x of [12, 18, 24]) B(x, x + 1, 2, 2, 1, 1, 'wood2');
      seed(1894);
      for (const [x, y] of [[9, 5], [15, 8], [21, 4], [27, 9], [30, 3]]) w.person(x, y, 1);
      // stoliki na Liston, przed Areną od zachodu
      for (const x of [4, 9, 14, 19, 24]) { set(x, 36, 1, 'iron'); set(x, 36, 2, 'cWhite'); B(x - 1, x + 1, 35, 37, 4, 4, (a, b) => ((a + b) % 2 ? 'awnW' : 'awnR')); set(x, 36, 3, 'iron'); }
      seed(1895); for (const x of [5, 10, 20]) w.person(x, 37, 1);

      // piekarnia z pandoro
      tag(T.pandoro);
      const [X0, X1, Y0, Y1] = shopB, Hh = 8;
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1;
        for (let z = 1; z <= Hh; z++) {
          let m: Mat | 0 = 'stY';
          if (x === X1 && z <= 5 && y > Y0 && y < Y1) m = 0;                                         // otwarta ściana pracowni
          else if (!ex && !ey) m = z === 6 ? 'trimW' : z < 6 ? 0 : 'stY';
          else if (z === 6 || z === Hh) m = 'trimW';
          else if (y === Y1 && z <= 3) m = x === 32 ? 'door' : (x - X0) % 3 === 1 ? 'shop' : 'stY';
          else if (z === 7 && (ex ? y - Y0 : x - X0) % 3 === 1) m = h3(x, y, z) < 0.5 ? 'winL' : 'winD';
          set(x, y, z, m);
        }
        set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2');
        const d = Math.min(x - X0, X1 - x, y - Y0, Y1 - y) + 1;
        for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, Hh + k, (x + y + k) & 1 ? 'terra' : 'terra2');
      }
      // piec przy tylnej ścianie, ustami ku widzowi
      B(28, 30, 20, 24, 1, 5, (x, y, z) => (x === 30 && y >= 21 && y <= 23 && z <= 2 ? 'fire' : h3(x, y, z) < 0.5 ? 'bolB' : 'bolB2'));
      set(29, 22, 9, 'chim'); set(29, 22, 10, 'chim'); set(29, 22, 11, 'chimT'); chimney(29, 22, 12, true);
      light({ x: 32, y: 22, z: 3, r: 11, c: [1, 0.6, 0.3], p: 1 });
      // regały z formami (srebrne gwiazdy) i rosnącym ciastem
      for (const y of [27, 30, 33]) {
        B(28, 33, y, y + 1, 2, 2, 'wood2'); B(28, 33, y, y + 1, 4, 4, 'wood2');
        for (const x of [28, 30, 32]) for (const z of [3, 5]) { set(x, y, z, 'silo'); set(x + 1, y + 1, z, 'pdoroI'); set(x + 1, y, z, 'silo'); set(x, y + 1, z, 'silo'); }
        for (const x of [28, 33]) B(x, x, y, y, 1, 5, 'wood');
      }
      // stół z ciastem i piekarze
      B(34, 35, 20, 25, 1, 1, 'wood'); for (let y = 20; y <= 25; y++) set(34 + (y % 2), y, 2, y % 3 ? 'pdoroI' : 'recc');
      seed(1896); w.person(36, 22, 1, 'cWhite'); w.person(33, 26, 1, 'cWhite');
      light({ x: 34, y: 30, z: 4, r: 10, c: WARM, p: 0.9 });
      // pandoro: gwiazda z ośmioma ramionami na trzech piętrach, czubek oprószony cukrem jak ośnieżony szczyt
      const pandoro = (x: number, y: number, z: number) => {
        B(x, x + 2, y, y + 2, z, z, (a, b) => ((a - x + b - y) % 2 ? 'pdoro' : 'pdoro'));
        for (const [dx, dy] of [[1, 0], [0, 1], [2, 1], [1, 2]]) set(x + dx, y + dy, z + 1, 'mozz');
        set(x + 1, y + 1, z + 1, 'pdoro'); set(x + 1, y + 1, z + 2, 'mozz');
      };
      // przed sklepem lada pod markizą, na niej pandori i jeden przekrojony (żółty miąższ)
      B(28, 36, 38, 38, 1, 1, 'wood2');
      pandoro(28, 37, 2); pandoro(32, 37, 2);
      B(35, 36, 38, 38, 2, 2, 'pdoroI'); set(35, 38, 3, 'mozz');
      for (let x = X0; x <= X1; x++) set(x, 37, 5, x % 2 ? 'awnB' : 'awnW');
      for (let x = X0; x <= X1; x++) set(x, 36, 7, x % 4 === 1 ? 'gold' : 'stY');
      seed(1897); w.person(31, 39, 1, 'cRed'); w.person(37, 39, 1, 'cTeal');
      light({ x: 32, y: 38, z: 3, r: 11, c: WARM, p: 1 });
      tag(0);
    });
  }

  /* ---------- Asiago: malga na płaskowyżu (działka (0, 2), na północny zachód) ----------
     Lokalnie: x na południe, y na zachód. Działka jest lewym rogiem planszy: widać ściany od +x i +y. Z tyłu (małe x
     i małe y) wzgórze ze świerkami, przed nim kamienny murek, hala z krowami i pozza, czyli staw, z którego piją.
     Z przodu po prawej długa stajnia, z przodu po lewej casara, otwarta od zachodu (y = 37): kocioł z miedzi nad ogniem,
     serowar, prasa z obciążonymi kręgami (asiago pressato) i regały, na których dojrzewają kręgi (asiago d’allevo). */
  function buildAsiago() {
    const { plot, B } = w;
    const hill = (x: number, y: number) => Math.max(0, Math.round(5 * (1 - Math.hypot(x - 1, y - 1) / 15)));
    const pond = (x: number, y: number) => Math.hypot(x - 11, (y - 27) * 1.2) <= 3.6;
    plot(0, 2, T.asiago, (x, y) => (pond(x, y) ? (h3(x, y, 2) < 0.6 ? 'water' : 'water2') : x >= 20 && y >= 14 && y <= 22 ? ((x + y) % 3 ? 'aia' : 'pebl') : grass(x, y)), () => {
      // wzgórze ze świerkami
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const h = hill(x, y); if (!h) continue;
        for (let z = 1; z <= h; z++) set(x, y, z, z === h ? grass(x, y) : h3(x, y, z) < 0.5 ? 'soil2' : 'rock');
      }
      const spruce = (x: number, y: number, s: number) => {
        const g = hill(x, y); set(x, y, g + 1, 'trunk');
        for (let k = 0; k < s; k++) { const r = Math.max(0, Math.floor((s - k) / 2)); B(x - r, x + r, y - r, y + r, g + 2 + k, g + 2 + k, (a, b) => (Math.abs(a - x) + Math.abs(b - y) > r + (r > 1 ? 1 : 0) ? 0 : (a + b + k) % 3 ? 'spr1' : 'spr2')); }
        set(x, y, g + 2 + s, 'spr2');
      };
      for (const [x, y, s] of [[2, 3, 7], [6, 1, 6], [3, 9, 6], [9, 5, 5], [1, 14, 5], [12, 1, 5], [7, 10, 4], [14, 8, 4]]) spruce(x, y, s);
      // murek z kamieni na skraju hali
      for (let x = 0; x <= 19; x++) if (h3(x, 15, 1) < 0.9) { set(x, 16, 1, 'pebl'); if (x % 3) set(x, 16, 2, 'pebl2'); }
      for (let y = 16; y <= 39; y++) if (y < 30 || y > 32) { set(19, y, 1, 'pebl'); if (y % 2) set(19, y, 2, 'pebl2'); }
      // krowa: 4 × 2, łaciata albo brązowa; dir 0 = głowa w stronę +x, 1 = w stronę +y
      const cow = (x: number, y: number, dir: number, coat: Mat, graze: boolean) => {
        const p = (i: number, j: number): [number, number] => (dir ? [x + j, y + i] : [x + i, y + j]);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          const [cx, cy] = p(i, j), spot = coat === 'cowW' && h3(cx, cy, 5) < 0.4;
          if (i === 0 || i === 3) set(cx, cy, 1, 'cowK');
          set(cx, cy, 2, spot ? 'cowK' : coat); set(cx, cy, 3, spot && h3(cx, cy, 6) < 0.5 ? 'cowK' : coat);
        }
        const hz = graze ? 1 : 3, [hx, hy] = p(4, 0), [sx, sy] = p(4, 1);
        set(hx, hy, hz, coat); set(sx, sy, hz, coat); set(hx, hy, hz + 1, 'cowW');
        if (!graze) set(hx, hy, 2, 'cowK');
      };
      cow(4, 20, 0, 'cowB', true); cow(12, 33, 1, 'cowW', false); cow(3, 30, 0, 'cowW', true); cow(14, 19, 1, 'cowB', true); cow(7, 36, 0, 'cowB', false);
      cow(15, 24, 0, 'cowW', true);
      seed(611); w.person(10, 22, 1, 'cGreen'); set(10, 23, 1, 'wood'); set(10, 23, 2, 'wood'); set(10, 23, 3, 'wood');
      // stajnia: długi kamienny budynek pod gontem
      B(22, 37, 3, 11, 1, 4, (x, y, z) => ((y === 11 && (x - 22) % 5 === 2 && z <= 3) ? 'door' : (x === 37 && z === 3 && y % 3 === 1) ? 'winD' : h3(x, y, z) < 0.5 ? 'stoneG' : 'pebl'));
      for (let k = 0; k <= 4; k++) B(22, 37, 3 + k, 11 - k, 5 + k, 5 + k, (x, y) => (y === 3 + k || y === 11 - k ? ((x + k) % 2 ? 'shing' : 'shing2') : 0));
      B(22, 37, 7, 7, 9, 9, 'shing2');
      // casara z otwartą ścianą od zachodu
      tag(T.asiago);
      const C = [22, 35, 25, 37];
      for (let y = C[2]; y <= C[3]; y++) for (let x = C[0]; x <= C[1]; x++) {
        const ex = x === C[0] || x === C[1], ey = y === C[2] || y === C[3];
        if (ex || ey) for (let z = 1; z <= 6; z++) {
          if (y === C[3] && !ex && z <= 5) continue;
          set(x, y, z, x === C[1] && z === 4 && (y - C[2]) % 4 === 2 ? 'winD' : x === C[1] && y === 29 && z <= 3 ? 'door' : z === 6 ? 'wood2' : h3(x, y, z) < 0.5 ? 'stoneG' : 'pebl');
        }
        set(x, y, 0, (x + y) & 1 ? 'stoneS' : 'pebl');
        const k = Math.min(x - C[0], C[1] - x);
        for (let r = 0; r <= Math.min(k, 4); r++) if (r === Math.min(k, 4) || r === k) set(x, y, 7 + r, (x + y + r) % 2 ? 'shing' : 'shing2');
      }
      for (let x = C[0]; x <= C[1]; x++) for (let r = 0; r < Math.min(x - C[0], C[1] - x, 4); r++) for (const y of [C[2], C[3]]) set(x, y, 7 + r, 'stoneG');
      // ogień i miedziany kocioł
      B(24, 26, 33, 35, 1, 1, (x, y) => (x === 25 && y === 35 ? 'fire' : 'stoneG'));
      B(24, 26, 33, 35, 2, 3, (x, y, z) => (z === 3 && x === 25 && y === 34 ? 'whey' : 'copper'));
      set(23, 34, 7, 'chim'); chimney(23, 34, 12, true); for (let z = 8; z <= 11; z++) set(23, 34, z, 'stoneG');
      light({ x: 25, y: 36, z: 2, r: 10, c: [1, 0.6, 0.3], p: 1 });
      w.person(27, 34, 1, 'cWhite'); set(27, 35, 3, 'asI');
      // prasa: kręgi pod deską i kamieniem
      B(29, 31, 34, 36, 1, 1, 'wood'); B(29, 30, 35, 36, 2, 2, 'asI'); B(29, 30, 35, 36, 3, 3, 'wood'); set(29, 36, 4, 'stoneG'); set(30, 35, 4, 'pebl2');
      // regały z dojrzewającymi kręgami
      for (const z of [2, 4]) B(33, 34, 26, 33, z, z, 'wood2');
      for (const y of [26, 28, 30, 32]) for (const z of [1, 3, 5]) { set(33, y, z, 'asR'); set(34, y + 1, z, 'asR'); }
      // przed casarą stół z kręgami na sprzedaż
      B(25, 30, 38, 38, 1, 1, 'wood'); set(25, 38, 2, 'asR'); set(26, 38, 2, 'asR'); set(28, 38, 2, 'asI'); set(29, 38, 2, 'asR');
      seed(613); w.person(31, 39, 1, 'cRed'); w.person(23, 39, 1, 'cBlue');
      tag(0);
    });
  }

  /* ---------- Vicenza: baccalà alla vicentina (działka (2, 2), przedni róg) ----------
     Vicenza leży na zachód od Wenecji, ale miejsca od zachodu zajęły Werona i Asiago; kierunki są orientacyjne.
     Lokalnie: x na południe, y na zachód. Przedni róg planszy: widać ściany od +x i +y. Tylny róg działki (małe x + y)
     dotyka przedniego rogu kafla głównego, więc tam zostaje tylko niski bruk Piazza dei Signori. Na placu Bazylika
     Palladiana z dwiema kondygnacjami arkad i zielonym miedzianym dachem jak odwrócony kadłub, za nią Torre Bissara
     (scenografia). Z prawej (+x) sklep ze sztokfiszem; przed nim stojaki z rybami i kamień, na którym sprzedawca je
     tłucze. Z lewej (+y) trattoria: kuchnia otwarta od y = 37 (gliniane tegami na ogniu, deska z polentą), a z przodu
     taras pod pergolą ze stolikami. Wnętrza w tym rzucie są ciemne, więc to, co ważne, stoi na zewnątrz. */
  function buildVicenza() {
    const { plot, B } = w;
    plot(2, 2, T.baccala, (x, y) => ((x + y) % 6 === 0 ? 'kerb' : h3(x, y, 4) < 0.5 ? 'paveL' : 'side1'), () => {
      tag(0);
      // Bazylika Palladiana: serliany na dwóch kondygnacjach, balustrada z posągami, dach z zielonej miedzi
      const X0 = 6, X1 = 19, Y0 = 20, Y1 = 33;
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1, edge = ex || ey, al = ex ? y - Y0 : x - X0;
        for (let z = 1; z <= 10; z++) {
          let m: Mat = 'genC';
          if (edge) {
            const pier = al % 3 === 0 || (ex && ey);
            if (z === 5 || z === 10) m = 'trimW';
            else if (pier) m = 'genWh';
            else m = z === 4 || z === 9 ? 'genWh' : 'arcade';
          }
          set(x, y, z, m);
        }
        if (edge && al % 3 === 0) set(x, y, 11, 'statW');
        if (!edge) { const top = 10 + Math.round(5 * Math.sin((Math.PI * (y - Y0)) / (Y1 - Y0))); for (let z = 11; z <= top; z++) set(x, y, z, x % 2 ? 'verdR' : 'verdR2'); }
      }
      light({ x: X1 + 2, y: 27, z: 3, r: 14, c: WARM, p: 0.7 });
      // Torre Bissara: smukła ceglana wieża z dzwonnicą
      B(2, 4, 34, 36, 1, 24, (x, y, z) => (z >= 20 && z <= 22 ? (x === 3 || y === 35 ? 'arcade' : 'trimW') : z === 23 || z === 19 ? 'trimW' : (x + y + z) % 2 ? 'bolB' : 'bolB2'));
      B(2, 4, 34, 36, 25, 25, 'verdR'); set(3, 35, 26, 'verdR2'); set(3, 35, 27, 'gold');
      // plac: kolumny z lwem i Odkupicielem przy tylnym rogu, ludzie
      for (const [x, y, top] of [[4, 6, 'bronzeR'], [8, 3, 'statW']] as [number, number, Mat][]) { B(x, x, y, y, 1, 5, 'genWh'); set(x, y, 6, top); }
      seed(1432);
      for (const [x, y] of [[3, 12], [10, 9], [14, 4], [12, 15], [21, 16], [22, 26], [17, 36], [6, 38]]) w.person(x, y, 1);

      tag(T.baccala);
      // sklep ze sztokfiszem, przed nim drewniane stojaki z rybami twardymi jak drewno i kamień, na którym się je tłucze
      const shop = (x0: number, x1: number, y0: number, y1: number, wall: Mat, doorY: number) => {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const ex = x === x0 || x === x1, ey = y === y0 || y === y1, edge = ex || ey;
          for (let z = 1; z <= 7; z++) {
            let m: Mat = wall;
            if (z === 7 || (edge && z === 4)) m = 'trimW';
            else if (x === x1 && !ey && z <= 3 && (y - y0) % 3 === 1) m = y === doorY ? 'door' : 'shop';
            else if (edge && z >= 5 && (ex ? y - y0 : x - x0) % 3 === 1) m = h3(x, y, z) < 0.5 ? 'winL' : 'winD';
            set(x, y, z, m);
          }
          const d = Math.min(x - x0, x1 - x, y - y0, y1 - y) + 1;
          for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, 7 + k, (x + y + k) & 1 ? 'terra' : 'terra2');
        }
      };
      shop(23, 30, 3, 13, 'stO', 7);
      for (let y = 3; y <= 13; y++) set(31, y, 4, y % 2 ? 'awnG' : 'awnW');
      for (const x of [33, 36]) {
        for (const y of [3, 13]) B(x, x, y, y, 1, 5, 'wood2');
        B(x, x, 3, 13, 5, 5, 'wood');
        for (let y = 4; y <= 12; y++) if (y !== 8) B(x, x, y, y, 2, 4, (_a, b, z) => (z === 4 ? 'stock2' : (b + z) % 2 ? 'stock' : 'stock2'));
      }
      set(35, 16, 1, 'stoneG'); set(35, 16, 2, 'stock'); set(34, 16, 2, 'stock2');
      seed(1433); w.person(35, 17, 1, 'cGrey'); set(36, 16, 3, 'wood'); set(36, 16, 4, 'wood2');
      w.person(38, 9, 1, 'cRed');
      light({ x: 35, y: 9, z: 4, r: 11, c: WARM, p: 0.9 });

      // trattoria: kuchnia pod dachem, otwarta od y = 37 (gliniane tegami na ogniu), z przodu taras pod pergolą ze stolikami
      for (let y = 21; y <= 37; y++) for (let x = 23; x <= 30; x++) {
        const ex = x === 23 || x === 30, ey = y === 21 || y === 37, edge = ex || ey;
        for (let z = 1; z <= 7; z++) {
          let m: Mat | 0 = 'stY';
          if (y === 37 && !ex && z <= 4) m = 0;
          else if (!edge) m = z === 5 ? 'trimW' : z < 5 ? 0 : 'stY';
          else if (z === 7 || z === 5) m = 'trimW';
          else if (x === 30 && z <= 3 && (y - 21) % 3 === 1) m = y === 28 ? 'door' : 'shop';
          else if (z === 6 && (ex ? y - 21 : x - 23) % 3 === 1) m = h3(x, y, z) < 0.5 ? 'winL' : 'winD';
          set(x, y, z, m);
        }
        set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2');
        const d = Math.min(x - 23, 30 - x, y - 21, 37 - y) + 1;
        for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, 7 + k, (x + y + k) & 1 ? 'terra' : 'terra2');
      }
      // palenisko tuż przy otwartej ścianie i trzy tegami na wolnym ogniu
      B(24, 26, 32, 36, 1, 1, (x, y) => (x === 26 && y % 2 ? 'fire' : 'stoneG'));
      for (const y of [32, 34]) { B(24, 25, y, y + 1, 2, 2, 'cocc'); set(25, y + 1, 2, 'bacc'); }
      set(26, 36, 2, 'cocc'); set(24, 34, 9, 'chim'); set(24, 34, 10, 'chimT'); chimney(24, 34, 11, true);
      light({ x: 27, y: 36, z: 2, r: 9, c: [1, 0.6, 0.3], p: 1 });
      seed(1434); w.person(28, 35, 1, 'cWhite');
      B(28, 29, 32, 33, 1, 1, 'wood'); B(28, 29, 32, 33, 2, 2, (x, y) => ((x + y) % 2 ? 'polY' : 'wood2'));
      // taras: słupy, rzadkie belki pergoli z winoroślą (gęstsze zasłaniałyby stoliki), stoliki z baccalà i polentą
      for (const x of [32, 38]) for (const y of [21, 27, 33, 38]) B(x, x, y, y, 1, 4, 'wood2');
      for (let y = 21; y <= 38; y++) for (let x = 32; x <= 38; x++) if (y % 6 === 3 || y === 21 || y === 38) set(x, y, 5, h3(x, y, 5) < 0.6 ? 'tree3' : 'wood');
      for (const [x, y] of [[34, 23], [34, 29], [34, 35]]) {
        B(x, x + 1, y, y + 1, 1, 1, 'wood'); set(x, y, 2, 'bacc'); set(x + 1, y + 1, 2, 'polY'); set(x + 1, y, 2, 'cWhite'); set(x, y + 1, 2, 'wineR');
        w.person(x + 2, y, 1); w.person(x - 1, y + 1, 1);
      }
      light({ x: 35, y: 30, z: 4, r: 12, c: WARM, p: 0.9 });
      tag(0);
    });
  }

  /* ---------- Laguna: Burano i Sant’Erasmo (działka (0, 0), na północny wschód) ----------
     Lokalnie: x na południe, y na zachód. Działka jest górnym rogiem planszy: górna krawędź płótna obcina voxele powyżej
     z ≈ 21 + (x + y) / 2, a przedni róg (duże x + y) zasłania zabudowa Cannaregio, więc tam jest tylko woda.
     Woda ma lustro na z = 0, ląd stoi na z = 1. Z lewej (duże y) Burano: kolorowe domy po obu stronach kanału biegnącego
     wzdłuż y, krzywa dzwonnica San Martino, a na przednim nabrzeżu lada z bussolai i łódź rybaka z koszami krabów. Z prawej (małe y) Sant’Erasmo:
     pola fioletowych karczochów, dom, skrzynki castraure i niska okrągła wieża (Torre Massimiliana, scenografia). */
  function buildLaguna() {
    const { plot, B } = w;
    const burano = (x: number, y: number) => x >= 4 && x <= 27 && y >= 22 && y <= 38;
    const canal = (x: number, y: number) => x >= 15 && x <= 16 && y >= 22 && y <= 38;
    const erasmo = (x: number, y: number) => Math.hypot((x - 15) / 13, (y - 9) / 7.5) <= 1;
    const land = (x: number, y: number) => (burano(x, y) && !canal(x, y)) || erasmo(x, y);
    plot(0, 0, T.laguna, (x, y) => (land(x, y) ? 'stoneL' : h3(x, y, 2) < 0.25 ? 'lag3' : h3(x, y, 3) < 0.6 ? 'lag1' : 'lag2'), () => {
      for (let y = 0; y < SAT; y++) for (let x = 0; x < SAT; x++) {
        if (!land(x, y)) { set(x, y, -1, 'lag2'); set(x, y, -2, h3(x, y, 1) < 0.5 ? 'mud' : 'mud2'); continue; }
        const shore = !land(x + 1, y) || !land(x - 1, y) || !land(x, y + 1) || !land(x, y - 1);
        set(x, y, 1, shore ? 'stoneL' : erasmo(x, y) ? (x % 2 ? 'soil' : 'soil2') : (x + y) % 2 ? 'side1' : 'side2');
      }
      // Sant’Erasmo: rzędy karczochów (srebrne liście, fioletowe główki), dom i skrzynki pierwszych pąków
      for (let y = 4; y <= 14; y += 2) for (let x = 5; x <= 22; x++) {
        if (!erasmo(x, y) || !erasmo(x, y + 1) || (x >= 16 && y >= 10)) continue;
        const n = h3(x, y, 4);
        set(x, y, 2, n < 0.5 ? 'carcL' : 'carcL2'); if (n < 0.45) set(x, y, 3, 'carcV');
      }
      B(17, 22, 11, 15, 2, 5, (x, y, z) => (y === 15 && x === 20 && z <= 4 ? 'door' : z === 4 && (x === 22 || y === 15) && (x + y) % 3 === 0 ? 'winD' : 'stC'));
      for (let k = 0; k < 2; k++) B(17 + k, 22 - k, 11, 15, 6 + k, 6 + k, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      for (const [x, y] of [[15, 13], [15, 14], [14, 14]]) { set(x, y, 2, 'wood2'); set(x, y, 3, 'carcV'); }
      seed(1517); w.person(12, 10, 2, 'cBlue');
      // Torre Massimiliana: niski okrągły fort na skraju wyspy
      for (let y = 1; y <= 8; y++) for (let x = 22; x <= 29; x++) { const r = Math.hypot(x - 25.5, y - 4.5); if (r <= 3.6 && erasmo(x, y)) for (let z = 2; z <= 5; z++) set(x, y, z, r > 2.6 ? (z === 5 && (x + y) % 2 ? 0 : 'cBrick') : z === 5 ? 'grass2' : 'cBrick2'); }

      // Burano: domy w jaskrawych kolorach po obu stronach kanału (kanał biegnie wzdłuż y, otwarty ku widzowi),
      // z przodu nabrzeże (x = 25–27) z ladą bussolai, a przy nim łódź rybaka z koszami krabów
      const COL: Mat[] = ['burB', 'burG', 'burV', 'burO', 'genR', 'genY', 'napP', 'burB', 'genY', 'burG', 'burV', 'burO'];
      let ci = 0;
      for (const [x0, x1] of [[5, 13], [18, 24]]) for (let y0 = 23; y0 <= 35; y0 += 4) {
        if (x0 === 5 && y0 >= 31) continue;                                                   // tu stoi kościół
        const y1 = Math.min(y0 + 3, 38), h = 4 + (ci % 3 === 0 ? 3 : 0), m = COL[ci++ % COL.length];
        B(x0, x1, y0, y1, 2, h + 1, (x, y, z) => (z === h + 1 ? 'trimW' : (x === x1 || y === y1) && (z - 2) % 3 === 1 && (x + y) % 2 ? 'winD' : z === 2 && (x === x1 || y === y1) && (x + y) % 3 === 0 ? 'door' : m));
        B(x0, x1, y0, y1, h + 2, h + 2, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      }
      // San Martino i krzywa dzwonnica: pochyla się ku zachodowi (do widza), bo fundamenty na palach osiadły
      B(5, 12, 31, 37, 2, 8, (x, y, z) => (x === 12 && y === 34 && z <= 4 ? 'door' : z === 6 && (x === 12 || y === 37) && (x + y) % 2 ? 'winD' : 'stC'));
      B(5, 12, 31, 37, 9, 9, 'terra');
      for (let z = 2; z <= 22; z++) { const o = Math.floor((z - 2) / 6); B(5, 6, 26 + o, 27 + o, z, z, z >= 18 && z <= 19 ? 'arcade' : (z + o) % 2 ? 'bolB' : 'bolB2'); }
      B(5, 6, 29, 30, 23, 23, 'trimW'); set(5, 29, 24, 'trimW'); set(5, 29, 25, 'gold');
      // łodzie w kanale
      for (const y of [24, 33]) { B(15, 15, y, y + 3, 0, 0, y === 24 ? 'boatG' : 'boatR'); set(15, y + 1, 1, 'boatW'); }
      tag(T.laguna);
      // lada z bussolai pod markizą na przednim nabrzeżu
      for (let y = 27; y <= 33; y++) { set(26, y, 2, 'wood'); set(26, y, 3, y % 2 ? 'buss' : 'sfog'); set(26, y, 6, y % 2 ? 'awnW' : 'awnB'); if (y % 3 === 0) B(26, 26, y, y, 4, 5, 'wood2'); }
      seed(1518); w.person(25, 30, 2, 'cWhite'); w.person(27, 35, 2); w.person(27, 25, 2, 'cPink');
      light({ x: 27, y: 30, z: 4, r: 11, c: WARM, p: 0.9 });
      // łódź rybaka z koszami zielonych krabów, kosze w wodzie
      B(29, 30, 26, 31, 0, 0, (_x, y) => (y === 26 || y === 31 ? 'boatW' : 'boatB'));
      for (const y of [27, 29]) { set(29, y, 1, 'wood2'); set(29, y, 2, 'crab'); set(30, y + 1, 1, 'wood2'); }
      seed(1519); w.person(30, 30, 1, 'cYel');
      for (const [x, y] of [[33, 25], [32, 33], [35, 29], [34, 36]]) { set(x, y, 0, 'wood2'); set(x, y, 1, 'wood'); }
      // pale cumownicze między wyspami
      for (const [x, y] of [[10, 19], [14, 19], [24, 18], [30, 14]]) { set(x, y, 0, 'wood2'); set(x, y, 1, 'wood2'); set(x, y, 2, 'wood'); }
      tag(0);
    });
  }

  // ruch na działkach (współrzędne świata): rowerzysta na drodze w Treviso, łódka w lagunie
  function plotActors(t: number, o: number[]) {
    const bx = SLOT[0], by = SLOT[1], u = (t * 2) % 72, fwd = u < 36, x = Math.round(fwd ? 2 + u : 74 - u);
    o.push(bx + x, by + 18, 1, M.iron, bx + x + 1, by + 18, 1, M.iron, bx + x, by + 18, 2, M.jeans, bx + x, by + 18, 3, M.cYel, bx + x, by + 18, 4, M.skin);
    // laguna: łódka płynie między Sant’Erasmo a Burano
    const lx = SLOT[0], ly = SLOT[0], lu = (t * 1.6) % 76, lf = lu < 38, px = Math.round(lf ? lu : 76 - lu);
    for (let i = 0; i < 4; i++) { const xx = px + i; if (xx > 39) continue; o.push(lx + xx, ly + 19, 0, i === 0 || i === 3 ? M.boatW : M.boatB); }
    if (px + 1 <= 39) o.push(lx + px + 1, ly + 19, 1, M.cRed, lx + px + 1, ly + 19, 2, M.skin);
  }

  buildGround(); buildRialto(); buildBasilica(); buildCampanile(); buildDucale(); buildPiazza(); buildSalute(); buildSanGiorgio();
  buildFood(); buildHouses(); buildProps();
  buildTreviso(); buildVerona(); buildAsiago(); buildVicenza(); buildLaguna();
  return { actors, plotActors };
}

export const VENEZIA: City = {
  id: 'venezia', name: 'Venezia', label: 'VENEZIA',
  lede: 'Venice stands in its lagoon, and the Grand Canal winds through the middle. By the Rialto Bridge is the market, with the fish hall of the Pescheria and the vegetable stalls, and next to it a bàcaro with cicchetti on the counter. On the basin is Piazza San Marco with the basilica, the bell tower and the Doge’s Palace. Across the water stands San Giorgio Maggiore. At the mouth of the canal are the domes of the Salute, and a trattoria with tables on the quay. Five plots are built: Treviso to the north, with its radicchio and tiramisù; Verona to the west, with the Roman Arena and a pandoro bakery; a summer dairy on the Asiago plateau; Vicenza, with Palladio’s Basilica, a stockfish shop and a trattoria serving baccalà; and two islands of the lagoon, Burano and Sant’Erasmo.',
  alt: 'Isometric pixel-art model of Venice in jade-green water. A wide canal winds between rows of red, ochre and pink houses with white window frames, crossed by a white stone bridge with one arch and a row of small arcades on top; black gondolas and striped mooring poles on the water. By the bridge, a brick market hall with open arches and red curtains, stalls of fish and vegetables, and a wine bar with barrels outside. In front, a large paved square with a white basilica with gold mosaics and five grey domes, a tall brick bell tower with a green spire and a gold angel, and a pink and white palace with two rows of arcades on the waterfront, where gondolas are moored. A white church with a big dome stands at the mouth of the canal, a trattoria has tables under a striped awning on the quay, and on a small island there is a white church with a brick bell tower. The cut edge of the board shows wooden piles in the mud under the city. Next to it, a plot with a frosty field of radicchio rosettes, pollarded willows over a ditch, a brick shed open on one side with concrete tanks of water full of red and white radicchio bunches, a yard with a table where two people trim them, pallets of crates and a small blue three-wheeled truck, and a house with a painted facade and a portico, where people sit at a table with a tray of tiramisù. On another plot, a pink stone Roman amphitheatre with tiers of seats around a sandy floor and four tall arches left of its outer ring, café tables under red and white awnings, and a yellow bakery open on one side, with a glowing oven, racks of silver star-shaped moulds with rising dough, bakers in white, and a counter of golden star-shaped cakes dusted with white sugar, one of them cut to show its yellow crumb. On a third plot, a mountain pasture with dark spruces on a hill, a dry-stone wall, brown and spotted cows around a small pond, a long stone barn with a shingle roof, and a stone dairy open on one side, with a copper cauldron over a fire, a cheesemaker, a press with wheels under a stone, and shelves of ageing cheese wheels. On a fourth plot, a white building with two storeys of arches, statues along its balustrade and a green copper roof shaped like an upturned hull, a slim brick tower, a shop with wooden racks of dried fish outside and a man beating one on a stone, and a yellow trattoria with an open kitchen, clay pans on a fire and a board of sliced polenta, and people eating at tables on a terrace under a pergola. On a fifth plot, two islands in green water: one with rows of silvery artichokes with violet heads, a farmhouse and a low round brick fort; the other with houses painted blue, green, violet and orange along a canal with boats, a church with a leaning brick bell tower, a counter of yellow ring biscuits under an awning, and a fisherman in a boat with baskets of green crabs.',
  dishes: ['sarde-in-saor', 'moeche', 'bigoli-in-salsa', 'risi-e-bisi', 'fegato-alla-veneziana', 'radicchio-di-treviso', 'tiramisu', 'pandoro', 'asiago', 'baccala-alla-vicentina'],
  sparkle: [81, 61, G + 55],
  // Tylko miejsca związane z jedzeniem. San Marco, Pałac Dożów, most Rialto, Salute i San Giorgio są scenografią bez tagów.
  tags: [
    { id: 'rialto', name: 'Rialto market · Pescheria', text: 'The market by the Rialto Bridge, on the Grand Canal: the fish market under the arches of the Pescheria, and the fruit and vegetable stalls of the Erberia.', dishes: ['moeche', 'sarde-in-saor'], more: [
      ['Since 1097', 'Venice’s market moved to the Rialto in 1097, and the district became the commercial heart of the city. The Erberia and the fish market still work here every day.'],
      ['Moeche', 'Green crabs of the lagoon, caught while they moult, in April and May and again in October and November. For a few hours they are soft, and they are fried whole.']],
      src: [['Wikipedia: Rialto', 'https://en.wikipedia.org/wiki/Rialto'], ['Wikipedia (it): Moeche e masanete', 'https://it.wikipedia.org/wiki/Moeche_e_masanete']] },
    { id: 'bacaro', name: 'Bàcaro · cicchetti', text: 'A bàcaro: a small Venetian wine bar with few seats and a long glass counter. People eat cicchetti, small snacks, standing up, with a glass of wine.', dishes: ['sarde-in-saor'], more: [
      ['Ombra', 'A small glass of wine is called an ombra, a shadow. The story goes that wine sellers at the foot of the bell tower of San Marco moved with its shadow to keep the wine out of the sun.'],
      ['Sarde in saor', 'Fried sardines layered with onions cooked in vinegar and oil. It began as a way for fishermen to keep fish on board; raisins and pine nuts came later. It is best eaten at least a day after it is made.']],
      src: [['Wikipedia (it): Bacaro', 'https://it.wikipedia.org/wiki/Bacaro'], ['Wikipedia: Cicchetti', 'https://en.wikipedia.org/wiki/Cicchetti'], ['Wikipedia (it): Sarde in saor', 'https://it.wikipedia.org/wiki/Sarde_in_saor']] },
    { id: 'trattoria', name: 'Trattoria · Zattere', text: 'A trattoria on the Zattere, the long quay of Dorsoduro, with tables by the water. On the plates: bigoli in salsa, risi e bisi and fegato alla veneziana.', dishes: ['bigoli-in-salsa', 'risi-e-bisi', 'fegato-alla-veneziana'], more: [
      ['Bigoli in salsa', 'Bigoli are a long, thick, rough pasta. “In salsa” means dressed with onion and salted sardines.'],
      ['Risi e bisi', 'Rice and peas, halfway between a risotto and a soup. The pods are boiled to make the broth. It was offered to the Doge in the Doge’s Palace on 25 April, the feast of Saint Mark.'],
      ['Fegato alla veneziana', 'Calf’s liver cooked with onions, usually served with white or yellow polenta.']],
      src: [['Wikipedia (it): Bigoli', 'https://it.wikipedia.org/wiki/Bigoli'], ['Wikipedia (it): Risi e bisi', 'https://it.wikipedia.org/wiki/Risi_e_bisi'], ['Wikipedia (it): Fegato alla veneziana', 'https://it.wikipedia.org/wiki/Fegato_alla_veneziana']] },
    { id: 'radicchio', name: 'Treviso · radicchio tardivo', text: 'North of Venice, around Treviso, the late radicchio is pulled up with its root after the frosts. In a shed the bunches stand in tanks of water, out of the light, until the new leaves grow red-violet with a white rib. Then the outer leaves are stripped off and the root is trimmed.', dishes: ['radicchio-di-treviso'], more: [
      ['Two frosts', 'Radicchio Rosso di Treviso has been a PGI since 1996. By tradition the tardivo is harvested only after two frosts; the PGI rules allow it from 10 October. Tied in bunches, it stands with its root in tanks of spring water at 11 to 20 °C, usually for 15 to 20 days.'],
      ['Why in the dark', 'Without light the new leaves make no chlorophyll. That gives the red colour and takes away some of the bitterness.'],
      ['Precoce and tardivo', 'The precoce, the early type, has broader leaves. The rules call it slightly bitter, other accounts more bitter than the tardivo. The tardivo, with long, narrow leaves, is the prized one. The PGI area covers 24 municipalities in the provinces of Treviso, Venice and Padua.']],
      src: [['PGI specification', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F4%252F3%252FD.9de3177ec14e5e17ba57/P/BLOB%3AID%3D3343/E/pdf?mode=download'], ['Wikipedia (it): Radicchio rosso di Treviso', 'https://it.wikipedia.org/wiki/Radicchio_rosso_di_Treviso'], ['Wikipedia: Radicchio', 'https://en.wikipedia.org/wiki/Radicchio']] },
    { id: 'tiramisu', name: 'Treviso · tiramisù', text: 'An osteria under the porticoes of Treviso, with a tray of tiramisù on the table: savoiardi soaked in coffee, a cream of mascarpone, egg yolks and sugar, and cocoa on top.', dishes: ['tiramisu'], more: [
      ['Le Beccherie', 'Treviso’s best-known claim: the dessert was made at the restaurant Le Beccherie by the pastry cook Roberto Linguanotto with Alba Campeol, and it was on the menu by 1972.'],
      ['Friuli disagrees', 'Pieris and Tolmezzo in Friuli tell older stories of a similar dessert. In 2017 tiramisù was put on Friuli-Venezia Giulia’s list of traditional food products, but the list does not settle where it was invented.']],
      src: [['Wikipedia: Tiramisu', 'https://en.wikipedia.org/wiki/Tiramisu'], ['Wikipedia (it): Tiramisù', 'https://it.wikipedia.org/wiki/Tiramis%C3%B9']] },
    { id: 'pandoro', name: 'Verona · pandoro', text: 'Verona, west of Venice, by its Roman Arena. In the bakery the sweet dough rises in tall star-shaped moulds before it goes into the oven. At the counter the pandori wait for their snow of icing sugar.', dishes: ['pandoro'], more: [
      ['The patent', 'On 14 October 1894 the Verona pastry maker Domenico Melegatti applied for a patent for “Pandoro (dolce speciale)”. He also designed a metal mould: a truncated pyramid on an eight-pointed star. The painter Angelo Dall’Oca Bianca is credited with drawing the star.'],
      ['36 hours', 'The dough starts from sourdough. Flour, sugar, eggs and butter go in over six or seven additions, with more than ten hours of rising: about 36 hours of work in all.'],
      ['A snowy peak', 'Icing sugar is shaken over it when it is served, to look like a mountain top under snow.'],
      ['Older breads', 'Verona’s older Christmas breads are named as its forerunners: the nadalin, said to date from the 1200s, and the levà that country women made on Christmas Eve.']],
      src: [['Wikipedia (it): Pandoro', 'https://it.wikipedia.org/wiki/Pandoro'], ['Wikipedia: Pandoro', 'https://en.wikipedia.org/wiki/Pandoro']] },
    { id: 'asiago', name: 'Asiago · malga', text: 'A malga on the Asiago plateau, north-west of Venice. In summer the cows graze up here, and the cheese is made on the spot: the milk is heated in a copper cauldron, the curd is pressed into wheels, and some wheels are left on the shelves to age.', dishes: ['asiago'], more: [
      ['Two cheeses', 'Asiago pressato is made from whole milk and is ready in 20 to 40 days. Asiago d’allevo is made from partly skimmed milk and is aged for months, as mezzano, vecchio or stravecchio.'],
      ['The malghe', 'There are more than 100 malghe on the plateau of the Sette Comuni. They make cheese only in summer, while the wild grass grows, and most of them are owned in common.'],
      ['Mountain cheese', 'Asiago made and aged in dairies above 600 metres, from milk of farms that are also above 600 metres, may carry the extra label “Product of the Mountains”. The PDO area covers the provinces of Vicenza and Trento and parts of Padua and Treviso.'],
      ['From sheep to cows', 'For centuries the plateau mostly kept sheep, and its cheese was made from sheep’s milk. Cows gradually took their place.']],
      src: [['Wikipedia (it): Asiago (formaggio)', 'https://it.wikipedia.org/wiki/Asiago_(formaggio)'], ['Wikipedia: Asiago cheese', 'https://en.wikipedia.org/wiki/Asiago_cheese']] },
    { id: 'baccala', name: 'Vicenza · baccalà', text: 'Vicenza, under the green copper roof of Palladio’s Basilica. In the shop the stockfish hangs dry and hard as wood. In the trattoria it cooks for hours over a very low fire, in clay pans with oil and milk, and comes to the table with polenta.', dishes: ['baccala-alla-vicentina'], more: [
      ['Bacalà means stockfish', 'In the Veneto, bacalà is the name for stockfish: cod dried without salt. In the rest of Italy, baccalà means salted cod.'],
      ['The recipe', 'The fish is beaten and soaked for three days in water that is changed again and again, then boned and floured. It goes into a clay pan with olive oil, onion stewed with a few salted sardines, parsley and garlic, is covered with oil and whole milk, and cooks for a few hours. It is served with white or yellow polenta, in slices.'],
      ['Pietro Querini', 'In 1432 the Venetian merchant Pietro Querini, shipwrecked in the far north, was rescued by fishermen of Røst in the Lofoten islands. He brought stockfish home to Venice and told the Senate that it dries in the wind and sun without salt.'],
      ['The brotherhood', 'Since 1987 the Confraternita del Bacalà, founded in Sandrigo near Vicenza, has looked after the recipe and holds a festival every year that lasts two weeks.']],
      src: [['Wikipedia (it): Baccalà alla vicentina', 'https://it.wikipedia.org/wiki/Baccal%C3%A0_alla_vicentina'], ['Wikipedia (it): Pietro Querini', 'https://it.wikipedia.org/wiki/Pietro_Querini']] },
    { id: 'laguna', name: 'Lagoon · Burano and Sant’Erasmo', text: 'Two islands in the northern lagoon. On Burano, with its brightly painted houses, the fishermen catch the green crabs that become moeche, and the bakeries sell bussolai. Sant’Erasmo is called the vegetable garden of Venice: its violet artichokes give the first small buds of spring, the castraure.', dishes: ['moeche'], more: [
      ['Moeche', 'Green crabs of the lagoon, taken while they moult, in April and May and in October and November, when their shell is soft. They are cooked alive, often fried whole. The 43 fishermen of the Cooperativa San Marco of Burano are named as their producers.'],
      ['Bussolai', 'Burano biscuits made of a rich shortcrust of egg yolks, butter, sugar and flour: rings with a hole in the middle (buso, in Venetian) or an S shape for dipping in sweet wine. Sailors’ and fishermen’s wives baked them before long voyages; they are eaten especially at Easter.'],
      ['Castraure', 'The violetto di Sant’Erasmo is a long, spiny artichoke with violet bracts. The castraure are its first small buds, picked early. The island holds an artichoke festival on the second Sunday of May.'],
      ['The colours', 'Why Burano’s houses are painted so brightly is not certain. One story says each family had its colour; another, perhaps better founded, that fishermen could find their homes in the thick fog. The bell tower of San Martino leans because its foundations on piles have partly sunk.']],
      src: [['Wikipedia (it): Moeche e masanete', 'https://it.wikipedia.org/wiki/Moeche_e_masanete'], ['Wikipedia (it): Bussolai di Burano', 'https://it.wikipedia.org/wiki/Bussol%C3%A0'], ['Wikipedia (it): Sant’Erasmo', 'https://it.wikipedia.org/wiki/Sant%27Erasmo_(Venezia)'], ['Wikipedia (it): Burano', 'https://it.wikipedia.org/wiki/Burano']] },
  ],
  build,
};
