// Cagliari, jedna plansza na całą Sardynię. Osie jak w Bari: +x to północ, +y to wschód (`north: [1, 0]`), więc widz stoi
// na północnym wschodzie, w głębi wyspy, a morze (Golfo degli Angeli) jest z tyłu, za miastem. Cała reszta Sardynii leży
// na północ od Cagliari, więc działki z jedzeniem trafiają na trzy przednie sloty.
// Kafel główny:
// - pośrodku Castello na wapiennym płaskowyżu (z = 14) z murami, katedrą i dwiema pizańskimi wieżami (scenografia);
// - za nim Marina i port z dwoma molami i promem, na zachodzie (małe y) laguna Santa Gilla, na wschodzie (duże y) Monte Urpinu,
//   saliny Molentargius z flamingami, plaża Poetto i Sella del Diavolo; na północnym brzegu kafla pola pszenicy Campidano;
// - po zachodniej stronie od północy rzymski amfiteatr wykuty w skale (scenografia).
// Jedzenie stoi na zewnątrz i twarzą do widza: w Villanovie, pod wschodnim murem Castello, pasticceria z pardulas i trattoria
// z malloreddus; na północnym wschodzie hala targowa San Benedetto ze straganami ryb, arselle i misą fregoli.
// Działki: (2, 0) Cabras na północnym zachodzie (bottarga), (2, 1) Barbagia na północy (pane carasau, fiore sardo z Gavoi,
// ognisko pasterzy z porceddu), (2, 2) Ogliastra i Gallura na północnym wschodzie (culurgiones i seadas, zuppa gallurese).
// Wolne: (1, 0) na zachodzie, (1, 2) na wschodzie; rząd i = 0 to otwarte morze.
// Ograniczenia widoczności: przed straganami i stołami (od strony +x i +y) stoją tylko niskie rzeczy; plac w Villanovie
// zamykają domy o wysokości 3; działka Barbagii trzyma się nisko przy tylnej krawędzi (stoi przed północnym brzegiem kafla).
import { COATS, M, h3 } from '../materials';
import { N, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
const inRect = (x: number, y: number, r: number[], m = 0) => x >= r[0] - m && x <= r[1] + m && y >= r[2] - m && y <= r[3] + m;
/** Castello: płaskowyż [x0, x1, y0, y1] ze ściętymi rogami, wysokość CZ */
const CAS = [48, 86, 46, 62], CZ = 14;
const inCas = (x: number, y: number) => inRect(x, y, CAS) && Math.min(x - CAS[0], CAS[1] - x) + Math.min(y - CAS[2], CAS[3] - y) >= 3;
const dCas = (x: number, y: number) => Math.hypot(Math.max(CAS[0] - x, 0, x - CAS[1]), Math.max(CAS[2] - y, 0, y - CAS[3]));
/** plac w Villanovie (płasko, z = 2), hala targowa, amfiteatr, bastion Saint Remy */
const PIAZZA = [44, 88, 63, 83], MERC = [90, 104, 74, 94], AMPH = [94, 35, 7, 9], BAST = [43, 47, 50, 64];
/** Sella del Diavolo: dwa garby z siodłem między nimi; Monte Urpinu */
const diav = (x: number, y: number) => Math.round(Math.max(bump(x, y, 8, 88, 10, 13), bump(x, y, 13, 99, 8, 10)));
const urpinu = (x: number, y: number) => Math.round(bump(x, y, 52, 93, 10, 8));
const lagE = (x: number) => 13 + Math.round(2 * Math.sin(x / 7));
const isLag = (x: number, y: number) => x >= 24 && x <= 98 && y <= lagE(x);
const MOLI = [[6, 19, 30, 32], [8, 19, 68, 70]];
function isSea(x: number, y: number) {
  if (x >= 24 || diav(x, y) > 0) return false;
  if (x >= 20 && y >= 28 && y <= 72) return false;                      // nabrzeże portu
  if (MOLI.some((m) => inRect(x, y, m))) return false;
  if (x >= 21 && y <= 9) return false;                                   // La Playa: mierzeja przed laguną
  if (x >= 18 && y >= 84 && y <= 104) return false;                      // nasada cypla
  if (x >= 22 && y > 104) return false;                                  // Poetto
  return true;
}
const isWater = (x: number, y: number) => isSea(x, y) || isLag(x, y);
/** saliny: baseny 10×10 za plażą; staw Bellarosa */
const PANS = [30, 60, 100, 119];
const inPond = (x: number, y: number) => Math.hypot((x - 70) / 7, (y - 111) / 8) <= 1;
const amph = (x: number, y: number) => Math.hypot((x - AMPH[0]) / AMPH[2], (y - AMPH[1]) / AMPH[3]);
const wheat = (x: number, y: number) => x >= 110 && y >= 18;

/** wysokość terenu kafla głównego (woda: -1) */
function lev(x: number, y: number) {
  if (isWater(x, y)) return -1;
  if (inCas(x, y)) return CZ;
  if (inRect(x, y, PIAZZA)) return 2;
  const d = dCas(x, y);
  let z = d <= 4 ? 4 : d <= 14 ? 2 : 0;
  if (x < 27) z = 0;
  return Math.max(z, urpinu(x, y), diav(x, y));
}

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, seed, rnd, person, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];
  const lime = (x: number, y: number, z: number): Mat => { const k = h3(x, y, z); return k < 0.5 ? 'caLime' : k < 0.86 ? 'caLime2' : 'caLime3'; };

  /** dom: okna co 3 pola, piętra co 3; `R` > 0 daje dachówkę, inaczej taras; pod `z0` ściana schodzi do terenu `g` */
  function casa(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall: Mat; z0?: number; shops?: boolean; shut?: Mat | null; R?: number; trim?: Mat; chim?: number; g?: (x: number, y: number) => number }) {
    const lo = o.z0 ?? 0, top = lo + o.h, R = o.R ?? 0, trim = o.trim ?? 'trimW', shut = o.shut === undefined ? 'shutG' : o.shut, g = o.g ?? lev;
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
      const ex = x === o.x0 || x === o.x1, ey = y === o.y0 || y === o.y1, edge = ex || ey, corner = ex && ey;
      const al = ex ? y - o.y0 : x - o.x0, a = al % 3, id = Math.floor(al / 3);
      for (let z = g(x, y) + 1; z <= lo; z++) set(x, y, z, o.wall);
      for (let zw = lo + 1; zw <= top; zw++) {
        const z = zw - lo;
        let m: Mat = o.wall;
        if (edge && !corner) {
          const fl = Math.floor((z - 1) / 3), zz = (z - 1) % 3;
          if (zw === top) m = trim;
          else if (fl === 0) m = o.shops && a === 1 ? (zz <= 1 ? (h3(id, x, y) < 0.3 ? 'door' : 'shop') : trim) : a === 1 && zz <= 1 && h3(id, x, y) < 0.35 ? 'door' : o.wall;
          else if (a === 1 && zz >= 1) m = h3(id, fl, x + y) < 0.5 ? 'winL' : 'winD';
          else if (a !== 1 && zz >= 1 && shut && h3(id + a, fl, x * 3 + y) < 0.4) m = shut;
        } else if (zw === top) m = R ? trim : h3(x, y, 9) < 0.5 ? 'terrF' : 'terrF2';
        set(x, y, zw, m);
      }
      const d = Math.min(x - o.x0, o.x1 - x, y - o.y0, o.y1 - y) + 1;
      for (let k = 1; k <= Math.min(d - 1, R); k++) set(x, y, top + k, (x + y + k) & 1 ? 'terra' : 'terra2');
    }
    for (let i = 0; i < (o.chim ?? 0); i++) {
      const x = o.x0 + 1 + ((rnd() * (o.x1 - o.x0 - 1)) | 0), y = o.y0 + 1 + ((rnd() * (o.y1 - o.y0 - 1)) | 0);
      const z = w.topZ(x, y); set(x, y, z + 1, 'chim'); set(x, y, z + 2, 'chimT'); chimney(x, y, z + 3);
    }
  }
  /** kwartał: domy różnej szerokości i wysokości z uliczkami, tylko tam, gdzie `ok` */
  function quarter(x0: number, x1: number, y0: number, y1: number, ok: (x: number, y: number) => boolean, hmin: number, hmax: number, walls: Mat[], o: { R?: number; shops?: boolean; z?: number; flat?: number } = {}) {
    for (let x = x0; x <= x1 - 3;) {
      const bw = 4 + ((rnd() * 4) | 0);
      for (let y = y0 + ((rnd() * 2) | 0); y <= y1 - 3;) {
        const d = 3 + ((rnd() * 5) | 0), xe = Math.min(x1, x + bw), ye = Math.min(y1, y + d);
        const pts = [[x, y], [xe, y], [x, ye], [xe, ye], [(x + xe) >> 1, (y + ye) >> 1]];
        if (xe - x >= 3 && ye - y >= 3 && pts.every(([a, b]) => ok(a, b))) {
          const z0 = o.z ?? Math.max(...pts.map(([a, b]) => lev(a, b)));
          casa({ x0: x, x1: xe, y0: y, y1: ye, h: hmin + ((rnd() * (hmax - hmin + 1)) | 0), wall: walls[(rnd() * walls.length) | 0], z0, R: rnd() < (o.flat ?? 0.3) ? 0 : o.R ?? 2, shops: o.shops, shut: rnd() < 0.5 ? 'shutG' : 'shutB', chim: rnd() < 0.35 ? 1 : 0 });
        }
        y = ye + (rnd() < 0.3 ? 3 : 2);
      }
      x += bw + 2;
    }
  }
  const disc = (cx: number, cy: number, r: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x - cx, y - cy) <= r) for (let z = z0; z <= z1; z++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) set(x, y, z, k); }
  };
  const tree = (x: number, y: number, z: number, big = false, leaf: [Mat, Mat, Mat] = ['tree1', 'tree3', 'tree2'], trunk: Mat = 'trunk') => {
    set(x, y, z + 1, trunk); if (big) set(x, y, z + 2, trunk);
    const c = z + (big ? 3 : 2);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, c, h3(x + dx, y + dy, c) < 0.5 ? leaf[0] : leaf[1]);
    set(x, y, c + 1, leaf[2]);
  };
  const olive = (x: number, y: number, z = 0) => tree(x, y, z, false, ['olive1', 'olive2', 'olive1']);
  const pine = (x: number, y: number, z: number) => tree(x, y, z, true, ['pine1', 'pine2', 'pine1']);
  const oak = (x: number, y: number, z: number) => tree(x, y, z, true, ['mtOak', 'mtOak2', 'mtOak']);
  /** dąb korkowy: pień po zdjęciu kory jest czerwonobrązowy */
  const cork = (x: number, y: number, z: number) => tree(x, y, z, true, ['caCorkL', 'mtOak', 'caCorkL'], 'caCork');
  const palm = (x: number, y: number, z: number, h = 5) => {
    for (let k = 1; k <= h; k++) set(x, y, z + k, 'palmT');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + dx, y + dy, z + h + 1, 'palmL'); set(x + dx * 2, y + dy * 2, z + h, 'palmL2'); }
    set(x, y, z + h + 1, 'palmL2');
  };
  const lamp = (x: number, y: number, z: number) => { B(x, x, y, y, z + 1, z + 3, 'iron'); set(x, y, z + 4, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: z + 4, r: 13, c: WARM, p: 0.9 }); };
  /** łódź wzdłuż x, stoi na wodzie o poziomie z − 1 */
  const boat = (x: number, y: number, c: Mat, z = 0) => { for (let i = 0; i < 4; i++) set(x + i, y, z, i === 0 || i === 3 ? 'boatW' : c); set(x + 1, y, z + 1, 'boatW'); };
  /** flaming: nogi, tułów, szyja */
  const flamingo = (x: number, y: number, z: number) => { set(x, y, z + 1, 'caFlam2'); set(x, y, z + 2, 'caFlam'); set(x + 1, y, z + 3, 'caFlam'); };
  const sheep = (x: number, y: number, z: number, m: Mat = 'mtSheep') => { set(x, y, z + 1, m); set(x + 1, y, z + 1, m); set(x + 1, y, z + 2, m); };
  /** stragan: lada z towarem, daszek na słupkach */
  const stall = (x0: number, x1: number, y: number, z: number, goods: Mat[], awn: Mat) => {
    B(x0, x1, y, y, z + 1, z + 1, 'wood2');
    for (let x = x0; x <= x1; x++) set(x, y, z + 2, goods[(x - x0) % goods.length]);
    for (const x of [x0, x1]) B(x, x, y - 2, y - 2, z + 1, z + 4, 'wood');
    B(x0, x1, y - 2, y, z + 5, z + 5, (x) => ((x - x0) % 2 ? awn : 'awnW'));
  };
  /** teren działki ponad z = 0 (na krawędzi działki przekrój ziemi) */
  const raise = (H: (x: number, y: number) => number, top: (x: number, y: number, h: number) => Mat) => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const h = H(x, y); if (h <= 0) continue;
      const cut = x === 0 || y === 0 || x === 39 || y === 39;
      for (let z = 0; z < h; z++) { const k = h3(x, y, z); set(x, y, z, cut ? (z >= h - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.55 ? 'caGran' : 'caGran2'); }
      set(x, y, h, top(x, y, h));
    }
  };
  /** kamienny dom na działce: drzwi na ścianie +x, dachówka */
  const hut = (x0: number, x1: number, y0: number, y1: number, z0: number, h: number, wall: (x: number, y: number, z: number) => Mat, g?: (x: number, y: number) => number) => {
    const dy = (y0 + y1) >> 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      for (let z = (g ? g(x, y) : z0) + 1; z <= z0; z++) set(x, y, z, wall(x, y, z));
      for (let z = 1; z <= h; z++) set(x, y, z0 + z, x === x1 && y === dy && z <= 2 ? 'door' : (x === x1 || y === y1) && z === h - 1 && (x + y) % 3 === 0 ? 'winL' : wall(x, y, z));
      const k = Math.min(y - y0, y1 - y);
      for (let z = 0; z <= Math.min(k, 2); z++) set(x, y, z0 + h + 1 + z, (x + z) & 1 ? 'terra' : 'terra2');
    }
  };
  /** piec chlebowy: kopuła z cegły z wylotem na ścianie +x */
  const oven = (x: number, y: number, z: number) => {
    B(x, x + 2, y, y + 2, z + 1, z + 2, (a, b, c) => (a === x + 2 && b === y + 1 ? (c === z + 1 ? 'fire' : 'ovenG') : (a + b + c) % 2 ? 'cBrick' : 'cBrick2'));
    set(x + 1, y + 1, z + 3, 'cBrick'); set(x, y + 1, z + 3, 'chim'); set(x, y + 1, z + 4, 'chimT'); chimney(x, y + 1, z + 5, true);
  };

  /* ---------- teren: morze, laguna, Castello, wzgórza, saliny, pola ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const n = h3(x, y, 7);
      if (isWater(x, y)) {
        const lag = isLag(x, y);
        const shore = !isWater(x - 1, y) || !isWater(x + 1, y) || (y > 0 && !isWater(x, y - 1)) || (y < N - 1 && !isWater(x, y + 1));
        for (let z = -1; z >= ZMIN; z--) {
          const k = h3(x, y, z);
          set(x, y, z, z === -1 ? (lag ? (shore ? 'lagS' : k < 0.3 ? 'lag3' : k < 0.65 ? 'lag1' : 'lag2') : shore ? (k < 0.6 ? 'seaS' : 'sea3') : k < 0.25 ? 'sea3' : k < 0.62 ? 'sea1' : 'sea2')
            : z >= (lag ? -3 : -5) ? (lag ? 'lag2' : 'sea2') : z >= -8 ? (k < 0.5 ? 'sand' : 'sand2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
        }
        continue;
      }
      const L = lev(x, y), dv = diav(x, y), up = urpinu(x, y), cas = inCas(x, y);
      let top: Mat;
      if (cas) top = (x + y) % 5 === 0 ? 'paveL' : n < 0.5 ? 'side1' : 'side2';
      else if (dv > 0) top = dv >= 3 ? (n < 0.4 ? 'scrub1' : n < 0.7 ? 'scrub2' : 'czCliff') : n < 0.6 ? 'czCliff' : 'czCliff2';
      else if (up > 0 && !inRect(x, y, PIAZZA)) top = grass(x, y);
      else if (x < 24) top = MOLI.some((m) => inRect(x, y, m)) || (y >= 28 && y <= 72) ? ((x + y) % 4 === 0 ? 'kerb' : 'stoneL') : n < 0.5 ? 'sand' : 'sand2';
      else if (inRect(x, y, PANS)) {
        const ix = Math.floor((x - 30) / 10), iy = Math.floor((y - 100) / 10);
        top = (x - 30) % 10 === 0 || (y - 100) % 10 === 0 ? 'sand2' : ix === 0 && iy === 0 ? 'saltW' : ((['saltP', 'saltB', 'saltP2', 'saltB', 'saltP'] as Mat[])[(ix * 2 + iy) % 5]);
        if (top === 'saltP' && n < 0.25) top = 'saltP2';
      }
      else if (inPond(x, y)) top = n < 0.5 ? 'tev1' : 'tev2';
      else if (y >= 100 && x >= 22 && x <= 27) top = n < 0.5 ? 'sand' : 'sand2';
      else if (wheat(x, y)) top = y % 24 === 0 ? 'dust' : (x + (y >> 3)) % 2 ? 'baWheat' : 'baWheat2';
      else if (x >= 99 && y <= 17) top = n < 0.3 ? 'caReed' : grass(x, y);
      else if (inRect(x, y, [88, 109, 95, 107]) || (x >= 105 && x <= 109 && y >= 72)) top = (x + y) % 5 === 0 ? 'kerb' : n < 0.5 ? 'paveL' : 'gran1';
      else if (y >= 97 || x >= 106 || y <= lagE(x) + 3) top = y >= 97 && x >= 28 && x <= 29 ? 'dust' : grass(x, y);
      else if (inRect(x, y, PIAZZA)) top = (x + y) % 6 === 0 ? 'kerb' : n < 0.5 ? 'paveL' : 'gran1';
      else if (amph(x, y) <= 1.25) top = 'caLime2';
      else top = x <= 26 ? ((x + y) % 4 === 0 ? 'kerb' : 'paveL') : n < 0.5 ? 'side1' : 'side2';
      const cut = x === 0 || y === 0 || x === N - 1 || y === N - 1;
      for (let z = 0; z < L; z++) {
        const k = h3(x, y, z);
        set(x, y, z, cas ? (z === 9 ? 'caLime3' : lime(x, y, z)) : dv > 0 ? (k < 0.55 ? 'czCliff' : 'czCliff2') : cut ? (z >= L - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : 'rock2') : up > 0 ? (k < 0.5 ? 'soil' : 'stoneS') : lime(x, y, z));
      }
      set(x, y, L, top);
      w.strata(x, y);
      // attyka murów Castello
      if (cas && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inCas(x + dx, y + dy))) set(x, y, CZ + 1, (x + y) % 4 === 0 ? 'caLime2' : 'caLime3');
      if (wheat(x, y) && y % 24 !== 0 && n < 0.45) set(x, y, 1, n < 0.2 ? 'baWheat2' : 'baWheat');
    }
  }

  /* ---------- Castello: domy na płaskowyżu, katedra, pałac, wieże pizańskie, bastion (scenografia) ---------- */
  function buildCastello() {
    seed(1217);
    const keep = [[59, 73, 50, 61], [79, 86, 48, 55], [73, 85, 55, 61], [52, 59, 46, 51]];
    quarter(50, 84, 48, 60, (x, y) => inCas(x - 1, y - 1) && inCas(x + 1, y + 1) && inCas(x - 1, y + 1) && inCas(x + 1, y - 1) && !keep.some((r) => inRect(x, y, r)), 5, 8,
      ['caLime3', 'genC', 'stC', 'napW', 'genY', 'stP'], { z: CZ, R: 2, flat: 0.2 });
    // katedra: nawa wzdłuż x, kopuła nad skrzyżowaniem, dzwonnica
    const Z = CZ, [X0, X1, Y0, Y1] = [61, 71, 52, 58];
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const e = x === X0 || x === X1 || y === Y0 || y === Y1;
      for (let z = 1; z <= 9; z++) set(x, y, Z + z, e && z === 9 ? 'caLime2' : y === Y1 && (x - X0) % 3 === 1 && z >= 4 && z <= 6 ? 'sg1' : x === X1 && Math.abs(y - 55) <= 1 && z >= 5 && z <= 7 && Math.hypot(y - 55, z - 6) <= 1.5 ? 'sg3' : 'caLime3');
      const k = Math.min(y - Y0, Y1 - y);
      for (let z = 0; z <= k; z++) set(x, y, Z + 10 + z, (x + z) & 1 ? 'terra' : 'terra2');
    }
    disc(68, 55, 2.3, Z + 10, Z + 14, 'caLime3'); disc(68, 55, 2.3, Z + 15, Z + 15, 'domeL'); disc(68, 55, 1.5, Z + 16, Z + 16, 'domeL2'); set(68, 55, Z + 17, 'domeL'); set(68, 55, Z + 18, 'gold');
    B(61, 63, 59, 61, Z + 1, Z + 17, (x, y, z) => (z >= Z + 13 && z <= Z + 15 && (x === 62 || y === 60) && !(x === 62 && y === 60) ? 0 : z === Z + 12 || z === Z + 17 ? 'caLime2' : 'caLime3'));
    B(62, 62, 60, 60, Z + 18, Z + 19, 'terra2');
    // Palazzo Regio przy wschodnim murze
    casa({ x0: 75, x1: 83, y0: 56, y1: 61, h: 7, wall: 'caLime3', z0: CZ, R: 1, shut: null });
    // wieże: San Pancrazio przy północnej bramie, dell'Elefante od zachodu
    const torre = (x0: number, y0: number, h: number) => {
      B(x0, x0 + 3, y0, y0 + 3, CZ + 1, CZ + h, (x, y, z) => ((z - CZ) % 6 === 4 && (x === x0 + 3 || y === y0 + 3) && (x + y) % 3 === 1 ? 'slit' : (z - CZ) % 6 === 0 ? 'caLime2' : 'caLime3'));
      B(x0, x0 + 3, y0, y0 + 3, CZ + h + 1, CZ + h + 1, (x, y) => ((x === x0 || x === x0 + 3 || y === y0 || y === y0 + 3) && (x + y) % 2 === 0 ? 'caLime3' : 0));
    };
    torre(81, 50, 20); torre(54, 47, 17);
    // bastion Saint Remy na południowo-wschodnim rogu: taras z arkadami od wschodu i palmami
    for (let y = BAST[2]; y <= BAST[3]; y++) for (let x = BAST[0]; x <= BAST[1]; x++) {
      for (let z = lev(x, y) + 1; z <= 9; z++) set(x, y, z, y === BAST[3] && x >= 44 && x <= 46 && z >= 3 && z <= 6 && !(z === 6 && x !== 45) ? 'mtCave' : z === 9 ? 'caLime3' : lime(x, y, z));
      if ((x === BAST[0] || y === BAST[3]) && (x + y) % 2 === 0) set(x, y, 10, 'caLime3');
    }
    palm(45, 54, 9, 4); palm(45, 60, 9, 4);
    for (const [x, y] of [[66, 49], [77, 52]]) lamp(x, y, CZ);
    light({ x: 72.5, y: 63, z: CZ + 4, r: 16, c: WHITE, p: 0.45 }); light({ x: 87, y: 52, z: CZ + 8, r: 16, c: WHITE, p: 0.45 });
  }

  /* ---------- miasto: Marina, Stampace, południe Villanovy, północne przedmieścia, port (scenografia) ---------- */
  function buildCity() {
    const pastel: Mat[] = ['stY', 'stP', 'genY', 'genO', 'napO', 'genC', 'stC', 'genP', 'napP', 'czWh'];
    const free = (x: number, y: number) => !isWater(x, y) && !inCas(x, y) && dCas(x, y) >= 2 && !inRect(x, y, BAST, 1) && !inRect(x, y, PIAZZA) && urpinu(x, y) === 0 && diav(x, y) === 0;
    seed(1326); quarter(27, 41, 45, 70, free, 6, 9, pastel, { shops: true });                                   // Marina
    seed(1305); quarter(28, 90, 19, 43, (x, y) => free(x, y) && y > lagE(x) + 3 && amph(x, y) > 1.6, 5, 8, pastel);     // Stampace
    seed(1720); quarter(27, 42, 72, 98, (x, y) => free(x, y) && x + y < 136, 5, 7, pastel);                              // Bonaria
    seed(1861); quarter(90, 105, 47, 71, free, 3, 5, pastel, { flat: 0.5 });                                    // północ
    seed(1943); quarter(102, 107, 19, 44, (x, y) => free(x, y) && amph(x, y) > 1.6, 3, 4, pastel, { flat: 0.5 });
    // niskie domy zamykające plac od wschodu (przed nimi stoły i lady: wysokość 3)
    seed(1535); quarter(62, 88, 85, 95, free, 3, 3, pastel, { flat: 0.6, R: 1 });
    // Via Roma: palmy nad portem; ogrody pod północnym murem
    for (let y = 30; y <= 70; y += 5) palm(25, y, 0, 4);
    for (const [x, y] of [[88, 48], [88, 56], [88, 62], [89, 44]]) tree(x, y, lev(x, y), true);
    // port: prom przy nabrzeżu, łodzie
    B(11, 18, 48, 51, -1, 0, (x, y, z) => (z === -1 ? 'boatB' : 'boatW')); B(12, 17, 48, 51, 1, 1, 'boatW'); B(13, 16, 49, 50, 2, 2, (x) => (x % 2 ? 'winL' : 'boatW')); set(14, 49, 3, 'boatR'); set(14, 50, 3, 'boatR');
    for (const [x, y, c] of [[14, 36, 'boatR'], [15, 40, 'boatG'], [13, 60, 'boatB'], [15, 64, 'boatR'], [4, 20, 'boatG'], [9, 76, 'boatB']] as [number, number, Mat][]) boat(x, y, c);
    for (const m of MOLI) { set(m[0], m[2] + 1, 1, 'stoneL'); set(m[0], m[2] + 1, 2, m === MOLI[0] ? 'awnR' : 'awnG'); }
    // laguna Santa Gilla: trzciny przy brzegu, łodzie, pomost, flamingi
    for (let x = 26; x <= 98; x++) { const y = lagE(x) + 1; if (h3(x, y, 2) < 0.55) { set(x, y, 1, 'caReed'); if (h3(x, y, 3) < 0.4) set(x, y, 2, 'caReed'); } }
    B(60, 60, 9, lagE(60), 0, 0, 'wood2');
    for (const [x, y, c] of [[40, 6, 'boatB'], [62, 7, 'boatR'], [78, 4, 'boatG']] as [number, number, Mat][]) boat(x, y, c);
    for (const [x, y] of [[50, 9], [53, 6], [86, 8], [89, 5], [70, 10]]) flamingo(x, y, -1);
    for (let y = 2; y <= 16; y += 2) for (let x = 100; x <= 118; x += 3) if (h3(x, y, 5) < 0.5) set(x + (y % 3), y, 1, 'caReed');
  }

  /* ---------- amfiteatr rzymski wykuty w skale (scenografia) ---------- */
  function buildAmph() {
    for (let y = AMPH[1] - 12; y <= AMPH[1] + 12; y++) for (let x = AMPH[0] - 10; x <= AMPH[0] + 10; x++) {
      const r = amph(x, y); if (r > 1.25) continue;
      const base = lev(x, y), h = r < 0.42 ? 0 : r > 1 ? 5 : 1 + Math.floor(((r - 0.42) / 0.58) * 4);
      // otwarty od północy: tam trybuny schodzą do zera
      const hh = x > AMPH[0] + 4 ? Math.min(h, Math.max(0, AMPH[0] + AMPH[2] + 1 - x)) : h;
      for (let z = 1; z <= hh; z++) set(x, y, base + z, z === hh && r <= 1 ? (hh % 2 ? 'caLime3' : 'caLime') : 'caLime2');
      if (h === 0) set(x, y, base, h3(x, y, 1) < 0.5 ? 'arenaS' : 'arenaS2');
    }
  }

  /* ---------- wschód: Monte Urpinu, saliny Molentargius, Bellarosa, Poetto, Sella del Diavolo (scenografia) ---------- */
  function buildEast() {
    seed(1999);
    for (let i = 0; i < 90; i++) {
      const x = 42 + ((rnd() * 22) | 0), y = 83 + ((rnd() * 20) | 0), u = urpinu(x, y);
      if (u < 2 || inRect(x, y, PIAZZA, 1) || get(x, y, lev(x, y) + 1) || get(x + 1, y, lev(x + 1, y) + 3) || get(x, y + 1, lev(x, y + 1) + 3) || get(x - 1, y, lev(x - 1, y) + 3) || get(x, y - 1, lev(x, y - 1) + 3)) continue;
      pine(x, y, lev(x, y));
    }
    // saliny: hałdy soli na placu, flamingi w basenach
    for (const [cx, cy] of [[35, 104], [35, 109]]) for (let k = 0; k < 3; k++) disc(cx, cy, 2.4 - k * 0.9, 1 + k, 1 + k, 'saltW');
    for (const [x, y] of [[44, 104], [47, 107], [53, 103], [56, 106], [43, 114], [46, 116], [54, 113], [57, 117], [36, 115], [51, 115], [45, 105]]) flamingo(x, y, 0);
    seed(1985); person(37, 106, 1, 'cWhite'); set(38, 106, 1, 'wood2'); set(38, 106, 2, 'saltW');
    // Bellarosa: trzciny dookoła, flamingi
    for (let y = 100; y <= 119; y++) for (let x = 61; x <= 79; x++) { const r = Math.hypot((x - 70) / 7, (y - 111) / 8); if (r > 1 && r < 1.22 && h3(x, y, 4) < 0.7) { set(x, y, 1, 'caReed'); if (h3(x, y, 6) < 0.5) set(x, y, 2, 'caReed'); } }
    flamingo(68, 108, 0); flamingo(71, 113, 0); flamingo(67, 115, 0);
    for (const [x, y] of [[82, 102], [85, 108], [81, 114], [86, 116], [93, 110], [100, 112], [96, 117], [105, 108], [107, 115]]) olive(x, y);
    // Poetto: parasole i kiosk
    const brolly = (x: number, y: number, c: Mat) => { set(x, y, 1, 'trimW'); set(x, y, 2, 'trimW'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 3, (dx + dy) % 2 ? 'awnW' : c); };
    brolly(24, 107, 'awnR'); brolly(25, 112, 'awnB'); brolly(24, 117, 'awnG'); brolly(27, 109, 'awnB'); brolly(27, 115, 'awnR');
    B(26, 27, 103, 105, 1, 3, (x, y, z) => (z === 3 ? 'awnB' : y === 105 && z === 2 ? 'shop' : 'boatW'));
    seed(77); for (const [x, y] of [[23, 110], [25, 115], [26, 118], [23, 105]]) person(x, y, 1);
    boat(18, 110, 'boatR'); boat(16, 116, 'boatB');
    // Sella del Diavolo: krzaki na grzbiecie
    seed(1554);
    for (let i = 0; i < 60; i++) { const x = (rnd() * 22) | 0, y = 78 + ((rnd() * 30) | 0), d = diav(x, y); if (d >= 4 && !get(x, y, d + 1)) set(x, y, d + 1, rnd() < 0.5 ? 'scrub1' : 'tree1'); }
    // snopy na ściernisku Campidano i droga polna
    for (const [x, y] of [[113, 30], [116, 52], [112, 70], [115, 92], [113, 110]]) { set(x, y, 1, 'pagl'); set(x + 1, y, 1, 'pagl'); set(x, y, 2, 'pagl'); }
    for (const y of [22, 46, 70, 94, 116]) olive(108, y);
  }

  /* ---------- jedzenie w Villanovie: pasticceria z pardulas, trattoria z malloreddus ---------- */
  function buildVillanova() {
    const Z = 2, Y = 71;
    // zwykłe domy w rzędzie pod murem
    seed(1420);
    casa({ x0: 44, x1: 48, y0: 66, y1: Y, h: 6, wall: 'stY', z0: Z, R: 2 }); casa({ x0: 61, x1: 64, y0: 65, y1: Y, h: 8, wall: 'genC', z0: Z, R: 2, chim: 1 }); casa({ x0: 80, x1: 87, y0: 65, y1: Y, h: 6, wall: 'stP', z0: Z, R: 2, chim: 1 });

    // pasticceria: witryna, biała markiza, długa lada z tacami pardulas
    tag(T.pasticceria);
    casa({ x0: 50, x1: 59, y0: 65, y1: Y, h: 6, wall: 'genP', z0: Z, R: 2, shut: null });
    for (let x = 51; x <= 58; x++) for (let z = 1; z <= 3; z++) set(x, Y, Z + z, x === 54 || x === 55 ? (z <= 3 ? 'door' : 'genP') : z >= 2 || x % 3 ? 'shop' : 'genP');
    B(51, 58, Y + 1, Y + 1, Z + 4, Z + 4, 'awnW'); set(55, Y, Z + 5, 'gold');
    // lada schodkowa: tylny rząd tac stoi wyżej
    B(50, 59, 75, 77, Z + 1, Z + 1, 'wood'); B(50, 59, 75, 75, Z + 2, Z + 2, 'wood');
    for (let x = 50; x <= 59; x++) for (const y of [75, 76, 77]) set(x, y, y === 75 ? Z + 3 : Z + 2, x % 5 === 4 ? 'cassW' : (x + y) % 2 ? 'caPard' : 'caPard2');
    seed(31); person(54, 73, Z + 1, 'cWhite'); person(52, 79, Z + 1); person(57, 79, Z + 1, 'cBlue'); person(58, 80, Z + 1);
    light({ x: 55, y: Y + 1.5, z: Z + 3, r: 10, c: WARM, p: 0.95 }); light({ x: 55, y: 76, z: Z + 4, r: 8, c: WARM, p: 0.8 });

    // trattoria: stoły z talerzami malloreddus, kobieta odciska kluski na koszu
    tag(T.trattoria);
    casa({ x0: 66, x1: 78, y0: 65, y1: Y, h: 7, wall: 'napO', z0: Z, R: 2, shut: 'shutG', chim: 1 });
    for (let x = 67; x <= 77; x++) for (let z = 1; z <= 3; z++) set(x, Y, Z + z, x === 72 ? 'door' : x % 3 === 0 ? 'napO' : z >= 2 ? 'shop' : 'napO');
    B(67, 77, Y + 1, Y + 1, Z + 4, Z + 4, (x) => (x % 2 ? 'awnR' : 'awnW')); set(72, Y, Z + 5, 'gold');
    for (const [x, y] of [[67, 75], [71, 75], [75, 75], [69, 79], [73, 79], [77, 79]]) {
      set(x, y, Z + 1, 'wood'); set(x + 1, y, Z + 1, 'wood');
      set(x, y, Z + 2, 'caMal'); set(x + 1, y, Z + 2, (x + y) % 3 ? 'tomR' : 'wineR');
      person(x - 1, y, Z + 1); if (h3(x, y, 2) < 0.75) person(x + 2, y, Z + 1);
    }
    B(81, 84, 76, 77, Z + 1, Z + 1, 'wood');
    for (let x = 81; x <= 84; x++) { set(x, 76, Z + 2, x === 81 ? 'pagl' : x === 82 ? 'semola' : 'caMal'); set(x, 77, Z + 2, x % 2 ? 'caMal' : 'semola'); }
    person(83, 79, Z + 1, 'cWhite'); person(72, 73, Z + 1, 'cWhite');
    light({ x: 72, y: Y + 1.5, z: Z + 3, r: 11, c: WARM, p: 0.95 }); light({ x: 73, y: 77, z: Z + 4, r: 10, c: WARM, p: 0.8 });
    tag(0);
    palm(47, 78, Z, 4); palm(63, 81, Z, 4); palm(86, 80, Z, 4); lamp(60, 74, Z); lamp(79, 74, Z); lamp(65, 82, Z);
  }

  /* ---------- hala targowa San Benedetto: stragany ryb i arselle, misa fregoli ---------- */
  function buildMarket() {
    tag(T.mercato);
    const [X0, X1, Y0, Y1] = MERC, H = 8;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1, e = ex || ey, al = ex ? y - Y0 : x - X0;
      for (let z = 1; z <= H; z++) {
        let m: Mat = 'czWh';
        if (e && !(ex && ey)) {
          if (y === Y1 && x >= 96 && x <= 98 && z <= 3) m = 'shop';
          else if ((z === 2 || z === 3 || z === 5 || z === 6) && al % 4 !== 0) m = z >= 5 ? 'winL' : 'winD';
          else if (z === 4 || z === H) m = 'trimW';
        } else if (z === H) m = h3(x, y, 9) < 0.5 ? 'terrF' : 'terrF2';
        set(x, y, z, m);
      }
    }
    B(X0 + 3, X1 - 3, Y0 + 4, Y1 - 4, H + 1, H + 1, (x, y) => ((x + y) % 4 === 0 ? 'rib' : 'glassR'));
    B(94, 100, Y1 + 1, Y1 + 1, 5, 5, 'awnB'); set(97, Y1, 7, 'gold');
    // stragany od wschodu: ryby, arselle, bottarga; od północy warzywa
    stall(91, 94, 99, 0, ['fishS', 'fishR', 'fishS', 'fishS'], 'awnB');
    stall(96, 99, 99, 0, ['caArs', 'caArs', 'cozza', 'caArs'], 'awnR');
    stall(101, 104, 99, 0, ['caBott', 'fishS', 'caBott2', 'fishR'], 'awnG');
    for (const y of [78, 84, 90]) { B(107, 107, y, y + 2, 1, 1, 'wood2'); for (let k = 0; k <= 2; k++) set(107, y + k, 2, (['tomR', 'carc', 'lemY', 'basil', 'aranc'] as Mat[])[(y + k) % 5]); }
    // misa z terakoty, w której toczy się fregolę; stół z miskami fregoli z arselle
    disc(93.5, 103.5, 1.6, 1, 1, 'cocci1'); B(93, 94, 103, 104, 2, 2, 'caFreg');
    B(97, 101, 103, 104, 1, 1, 'wood');
    for (let x = 97; x <= 101; x++) { set(x, 103, 2, x % 2 ? 'caFreg' : 'caArs'); set(x, 104, 2, x % 2 ? 'cocci1' : 'caFreg'); }
    seed(1957);
    person(92, 106, 1, 'cWhite'); person(99, 106, 1, 'cRed'); person(93, 97, 1, 'cWhite'); person(98, 97, 1, 'cWhite'); person(103, 97, 1, 'cWhite');
    for (const [x, y] of [[95, 101], [100, 101], [104, 102], [109, 82], [109, 88], [96, 96], [106, 97]]) person(x, y, 1);
    light({ x: 97.5, y: Y1 + 2, z: 4, r: 12, c: WARM, p: 0.95 }); light({ x: 93, y: 100, z: 4, r: 9, c: WARM, p: 0.85 }); light({ x: 102, y: 100, z: 4, r: 9, c: WARM, p: 0.85 }); light({ x: 97, y: 104, z: 3, r: 8, c: WARM, p: 0.8 });
    tag(0);
    lamp(89, 98, 0); lamp(106, 74, 0);
  }

  const WALK = [[46, 73, 86, 73, 2.2], [62, 82, 86, 82, 1.8], [22, 30, 22, 70, 2.4], [108, 76, 108, 96, 2], [88, 96, 88, 72, 2.2]];
  function buildPeople() {
    seed(1848);
    for (let i = 0; i < 70; i++) {
      const x = (rnd() * N) | 0, y = (rnd() * N) | 0, z = lev(x, y) + 1;
      const ok = (inRect(x, y, PIAZZA) && y >= 80) || (x >= 20 && x <= 26 && y >= 28 && y <= 72) || (inCas(x, y) && inRect(x, y, [58, 76, 48, 51])) || (x >= 105 && x <= 109 && y >= 60);
      if (!ok || get(x, y, z) || get(x, y, z + 1) || get(x + 1, y, z) || get(x, y + 1, z) || get(x - 1, y, z) || get(x, y - 1, z)) continue;
      person(x, y, z);
    }
  }

  /* ---------- Cabras: laguna, łodzie, bottarga na stojakach (działka (2, 0), na północny zachód) ---------- */
  function buildCabras() {
    const sh = (x: number) => 15 + Math.round(2 * Math.sin(x / 5));
    plot(2, 0, T.cabras, (x, y) => (y < sh(x) ? (h3(x, y, 1) < 0.3 ? 'lag3' : h3(x, y, 1) < 0.65 ? 'lag1' : 'lag2') : y < sh(x) + 2 ? 'sand' : x >= 20 && y >= 20 ? 'aia' : grass(x, y)), () => {
      for (let x = 1; x <= 38; x++) if (h3(x, 3, 3) < 0.5 && !(x >= 18 && x <= 30)) { set(x, sh(x), 1, 'caReed'); if (h3(x, 5, 3) < 0.5) set(x, sh(x), 2, 'caReed'); }
      boat(6, 6, 'boatB', 1); boat(20, 10, 'boatR', 1); boat(30, 4, 'boatG', 1); boat(24, 13, 'boatB', 1);
      // sieci na palikach przy brzegu
      for (const x of [19, 23, 27]) B(x, x, 17, 17, 1, 3, 'wood2');
      for (let x = 19; x <= 27; x++) { set(x, 17, 3, 'rope'); if (x % 2) set(x, 17, 2, 'rope'); }
      // wieś rybaków
      seed(1509);
      hut(2, 8, 22, 28, 0, 4, () => 'czWh'); hut(2, 7, 31, 37, 0, 4, () => 'genC'); hut(10, 16, 24, 30, 0, 5, () => 'napO');
      // stojaki: bottarga suszy się parami na żerdziach
      for (const y of [23, 28]) {
        for (const x of [21, 36]) B(x, x, y, y, 1, 5, 'wood2');
        B(21, 36, y, y, 5, 5, 'wood2');
        for (let x = 22; x <= 35; x++) if (x % 3) for (let z = 2; z <= 4; z++) set(x, y + 1, z, (x + z) % 2 ? 'caBott' : 'caBott2');
      }
      // stół solenia i skrzynki z cefalami
      B(23, 32, 33, 34, 1, 1, 'wood');
      for (let x = 23; x <= 32; x++) { set(x, 33, 2, x % 3 === 0 ? 'saltW' : 'caBott'); set(x, 34, 2, x % 2 ? 'caBott2' : 'saltW'); }
      B(34, 37, 33, 34, 1, 1, 'wood2'); B(34, 37, 33, 34, 2, 2, (x, y) => ((x + y) % 3 ? 'fishS' : 'pig2'));
      person(27, 36, 1, 'cWhite'); person(31, 31, 1, 'cBlue'); person(36, 36, 1, 'cYel'); person(18, 19, 1, 'cRed');
      light({ x: 28, y: 31, z: 4, r: 11, c: WARM, p: 0.9 }); light({ x: 9, y: 29, z: 3, r: 8, c: WARM, p: 0.7 });
    });
  }

  /* ---------- Barbagia: piekarnia pane carasau, szałas pasterza z fiore sardo, ognisko z porceddu (działka (2, 1), na północ) ---------- */
  // Stoi przed północnym brzegiem kafla głównego: przy tylnej krawędzi (małe x) nic wyższego niż 12.
  function buildBarbagia() {
    const H = (x: number, y: number) => 1 + Math.round(bump(x, y, 5, 7, 17, 5) + bump(x, y, 6, 33, 15, 5));
    plot(2, 1, T.barbagia, () => 'soil', () => {
      raise(H, (x, y) => (h3(x, y, 8) < 0.07 ? 'caGran' : grass(x, y)));
      const gran = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.5 ? 'caGran' : h3(x, y, z) < 0.8 ? 'caGran2' : 'stoneG');
      // piekarnia: dom z granitu, piec, stół z krążkami ciasta, stosy carasau
      let Z = H(6, 7);
      hut(2, 8, 3, 11, Z, 4, gran, H); oven(10, 2, H(11, 3));
      Z = H(13, 8);
      B(12, 13, 7, 12, Z + 1, Z + 1, 'wood'); for (let y = 7; y <= 12; y++) { set(12, y, Z + 2, y % 2 ? 'mtDough' : 'semola'); set(13, y, Z + 2, y % 3 ? 'mtDough' : 'wood'); }
      for (const [x, y, n] of [[16, 5, 5], [16, 8, 4], [18, 11, 3]]) { const z = H(x, y); B(x, x + 1, y, y + 1, z + 1, z + 1, 'pagl'); for (let k = 2; k <= n + 1; k++) B(x, x + 1, y, y + 1, z + k, z + k, k % 2 ? 'caCar' : 'caCar2'); }
      seed(1907);
      person(11, 9, H(11, 9) + 1, 'cWhite'); person(14, 6, H(14, 6) + 1, 'cRed'); person(14, 13, H(14, 13) + 1, 'cBlue');
      light({ x: 13, y: 3.5, z: H(12, 3) + 2, r: 9, c: [1, 0.7, 0.35], p: 1 }); light({ x: 14, y: 9, z: Z + 3, r: 8, c: WARM, p: 0.8 });

      // Gavoi: okrągły szałas z kamienia pod stożkiem z gałęzi, półki z fiore sardo, owce
      tag(T.gavoi);
      Z = H(6, 33);
      disc(6, 33, 3.3, Z - 2, Z + 3, (x, y, z) => (z > H(x, y) ? (x === 9 && y === 33 && z <= Z + 2 ? 'door' : gran(x, y, z)) : 0));
      for (let k = 0; k <= 3; k++) disc(6, 33, 3.6 - k * 1.1, Z + 4 + k, Z + 4 + k, k % 2 ? 'wood2' : 'pagl');
      for (const y of [27, 38]) B(12, 12, y, y, H(12, y) + 1, Z + 5, 'wood2');
      for (const z of [Z + 1, Z + 3, Z + 5]) B(12, 12, 27, 38, z, z, 'wood2');
      for (let y = 28; y <= 37; y++) for (const z of [Z + 2, Z + 4]) if ((y + z) % 3) set(12, y, z, (y + z) % 2 ? 'caFiore' : 'caFiore2');
      person(14, 34, H(14, 34) + 1, 'cGreen');
      seed(1996);
      for (let i = 0; i < 16; i++) { const x = 16 + ((rnd() * 20) | 0), y = 20 + ((rnd() * 18) | 0), z = H(x, y); if (!get(x, y, z + 1) && !get(x + 1, y, z + 1) && H(x + 1, y) === z) sheep(x, y, z); }
      light({ x: 12.5, y: 33, z: Z + 3, r: 9, c: WARM, p: 0.85 });

      // ognisko pasterzy: prosięta na rożnach przy ogniu, krzaki mirtu
      tag(T.pastori);
      Z = H(30, 9);
      B(27, 33, 9, 10, Z + 1, Z + 1, (x, y) => ((x + y) % 2 ? 'fire' : 'ovenG'));
      for (const y of [7, 12]) { for (const x of [26, 34]) B(x, x, y, y, Z + 1, Z + 3, 'wood2'); B(26, 34, y, y, Z + 3, Z + 3, (x) => (x >= 28 && x <= 32 ? 'porch' : 'wood2')); set(30, y, Z + 4, 'porch'); set(29, y, Z + 2, 'porch'); set(31, y, Z + 2, 'porch'); }
      for (const [x, y] of [[23, 4], [36, 5], [37, 13], [24, 15], [30, 3], [21, 10]]) { const z = H(x, y); set(x, y, z + 1, 'caMyrt'); set(x + 1, y, z + 1, 'caMyrt'); if (h3(x, y, 1) < 0.6) set(x, y, z + 2, 'caMyrt'); }
      person(30, 14, Z + 1, 'cWhite'); person(35, 9, Z + 1, 'cGrey'); person(25, 12, Z + 1, 'cRed');
      light({ x: 30, y: 9.5, z: Z + 2, r: 12, c: [1, 0.65, 0.3], p: 1.1 });
      tag(T.barbagia);
      seed(1871);
      for (let i = 0; i < 40; i++) {
        const x = 1 + ((rnd() * 38) | 0), y = 1 + ((rnd() * 38) | 0), z = H(x, y);
        if (!((y >= 16 && y <= 19) || (x <= 14 && y >= 15 && y <= 25) || x >= 37)) continue;
        if (get(x, y, z + 1) || get(x + 1, y, z + 1) || get(x - 1, y, z + 1) || get(x, y + 1, z + 1) || get(x, y - 1, z + 1) || get(x, y, z + 3)) continue;
        if (x < 8 && z > 4) continue;
        oak(x, y, z);
      }
    });
  }

  /* ---------- Ogliastra i Gallura: culurgiones i seadas; stazzo z zuppą gallurese (działka (2, 2), na północny wschód) ---------- */
  function buildOgliastra() {
    plot(2, 2, T.ogliastra, (x, y) => (x <= 13 && y >= 12 && y <= 24 ? (y % 3 === 0 ? 'soil2' : 'soil') : x >= 22 && y >= 21 && y <= 30 ? 'aia' : x <= 19 && y >= 26 ? 'aia' : grass(x, y)), () => {
      // grządki ziemniaków i mięty do farszu
      for (let y = 13; y <= 23; y++) for (let x = 1; x <= 12; x++) if (y % 3 && h3(x, y, 2) < 0.7) set(x, y, 1, x <= 3 ? 'caMint' : (x + y) % 2 ? 'mtBeanL' : 'mtBeanL2');
      seed(2015);
      hut(2, 9, 29, 36, 0, 5, () => 'czWh'); hut(11, 16, 33, 38, 0, 4, () => 'genY');
      // stół: culurgiones zamykane w kłos
      B(11, 17, 27, 29, 1, 1, 'wood');
      for (let x = 11; x <= 17; x++) for (let y = 27; y <= 29; y++) if ((x + y) % 2 === 0) set(x, y, 2, x >= 15 ? 'semola' : 'caCul');
      person(14, 31, 1, 'cRed'); person(10, 28, 1, 'cWhite'); person(18, 31, 1, 'cBlue');
      // patelnia z seadas nad ogniem i garnek miodu
      B(4, 6, 26, 27, 1, 1, (x, y) => ((x + y) % 2 ? 'fire' : 'iron')); B(3, 7, 25, 28, 2, 2, 'iron'); B(4, 6, 26, 27, 2, 2, (x, y) => ((x + y) % 2 ? 'caSea' : 'caHoney'));
      set(8, 25, 1, 'cocci1'); set(8, 25, 2, 'caHoney'); person(2, 26, 1, 'cYel');
      light({ x: 14, y: 30, z: 3, r: 10, c: WARM, p: 0.9 }); light({ x: 5, y: 27, z: 2, r: 8, c: [1, 0.7, 0.35], p: 0.9 });

      // Gallura: granitowe głazy, dęby korkowe, stazzo z piecem, weselny stół z zuppą gallurese
      tag(T.gallura);
      for (const [cx, cy, r] of [[25, 3, 2.6], [31, 5, 2], [36, 2, 2.4], [21, 7, 1.6]]) for (let k = 0; k < 3; k++) disc(cx, cy, r - k * 0.8, 1 + k, 1 + k, (x, y, z) => (h3(x, y, z) < 0.6 ? 'caGran' : 'caGran2'));
      for (const [x, y] of [[28, 9], [35, 8], [22, 11], [38, 12], [23, 36], [37, 35], [31, 37]]) cork(x, y, 0);
      for (let y = 13; y <= 18; y++) for (let x = 24; x <= 35; x++) {
        const e = x === 24 || x === 35 || y === 13 || y === 18;
        for (let z = 1; z <= 3; z++) set(x, y, z, e ? (y === 18 && (x === 28 || x === 32) && z <= 2 ? 'door' : y === 18 && x % 4 === 2 && z === 2 ? 'winL' : h3(x, y, z) < 0.5 ? 'caGran' : 'caGran2') : z === 3 ? 'wood2' : 0);
        const k = Math.min(y - 13, 18 - y);
        for (let z = 0; z <= Math.min(k, 2); z++) set(x, y, 4 + z, (x + z) & 1 ? 'terra' : 'terra2');
      }
      oven(36, 15, 0);
      // blacha zuppy prosto z pieca
      B(37, 38, 20, 21, 1, 1, 'wood2'); B(37, 38, 20, 21, 2, 2, (x, y) => ((x + y) % 2 ? 'caZup' : 'caZup2'));
      B(23, 36, 24, 25, 1, 1, 'wood');
      for (let x = 23; x <= 36; x++) { set(x, 24, 2, x >= 28 && x <= 31 ? ((x % 2) ? 'caZup' : 'caZup2') : x % 3 === 0 ? 'wineR' : 'cassW'); set(x, 25, 2, x >= 28 && x <= 31 ? ((x % 2) ? 'caZup2' : 'caZup') : x % 3 === 1 ? 'mtPane2' : 'cassW'); }
      for (let x = 23; x <= 36; x += 2) { person(x, 23, 1); person(x + (x % 4 ? 0 : 1), 27, 1); }
      person(38, 24, 1, 'cWhite'); person(38, 25, 1, 'pInk'); person(36, 22, 1, 'cWhite');
      light({ x: 30, y: 24.5, z: 4, r: 12, c: WARM, p: 0.95 }); light({ x: 39, y: 16.5, z: 2, r: 8, c: [1, 0.7, 0.35], p: 0.9 });
    });
  }

  /* ---------- ruch ---------- */
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u), z = lev(x, y) + 1;
      if (get(x, y, z)) return;
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // flamingi lecą kluczem nad salinami
    for (let i = 0; i < 7; i++) {
      const a = t * 0.35 + i * 0.22, x = Math.round(46 + Math.cos(a) * 14 - (i % 2) * 2), y = Math.round(104 + Math.sin(a) * 11 + i);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 12 + (i % 3) + Math.round(Math.sin(t * 1.2 + i) * 1.5), M.caFlam);
    }
    // łódź rybacka w zatoce
    const v = (t * 1.1) % 80, by = Math.round(v < 40 ? 36 + v : 116 - v);
    for (let k = 0; k < 4; k++) o.push(3 + k, by, 0, k === 0 || k === 3 ? M.boatW : M.boatR);
    o.push(4, by, 1, M.boatW);
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // Cabras: łódź na lagunie
    const px = SLOT[2], py = SLOT[0], v = (t * 1.2) % 44, x = Math.round(v < 22 ? 8 + v : 52 - v);
    for (let k = 0; k < 4; k++) o.push(px + x + k, py + 8, 1, k === 0 || k === 3 ? M.boatW : M.boatG);
    o.push(px + x + 1, py + 8, 2, M.cWhite, px + x + 1, py + 8, 3, M.skin);
  }

  buildGround(); buildCastello(); buildCity(); buildAmph(); buildEast(); buildVillanova(); buildMarket(); buildPeople();
  buildCabras(); buildBarbagia(); buildOgliastra();
  return { actors, plotActors };
}

const WIKI = 'https://it.wikipedia.org/wiki/';
export const CAGLIARI: City = {
  id: 'cagliari', name: 'Cagliari', label: 'CAGLIARI',
  lede: 'Cagliari stands at the southern end of Sardinia, so this board looks at it from the north, with the sea behind the city. In the middle is Castello on its limestone hill; behind it the port, on one side the Santa Gilla lagoon, on the other the salt pans of Molentargius with their flamingos, the Poetto beach and the Sella del Diavolo. Under the walls are a pastry shop with pardulas and a trattoria with malloreddus, and at the San Benedetto market the clams for fregola. The rest of the island lies in front: the mullet roe of Cabras to the north-west, the bread, cheese and roast suckling pig of the shepherds of Barbagia to the north, and the culurgiones of Ogliastra and the zuppa of Gallura to the north-east.',
  alt: 'Isometric pixel-art model of Cagliari seen from inland: in the centre a walled plateau of pale limestone crowded with tall houses, a domed cathedral with a bell tower and two tall white medieval towers. Behind it are pastel houses, a port with two piers, a white ferry and small boats on a blue sea. On the right is a green lagoon with reeds, boats and pink flamingos; on the left a pine-covered hill, pink and blue salt pans with white heaps of salt and flamingos, a sandy beach with umbrellas and a rocky headland shaped like a saddle. In front are a small Roman amphitheatre cut into white rock, a row of houses with a pastry shop and its long counter of golden tarts, a trattoria with tables of yellow pasta, a white market hall with fish stalls under striped awnings, and wheat fields. In front of the city are three plots: a lagoon with boats, fishermen’s houses and racks of amber mullet roe; granite hills with oaks, a bakery beside stacks of thin round breads, a round stone hut with shelves of dark cheeses, sheep, and piglets roasting on spits over a fire; and a village with a table of stuffed pasta and a pan of fried pastries, next to granite boulders, cork oaks, a low farmhouse and a long wedding table.',
  dishes: ['fregola-con-arselle', 'malloreddus', 'pardulas', 'bottarga-di-cabras', 'pane-carasau', 'fiore-sardo', 'porceddu', 'culurgiones', 'seadas', 'zuppa-gallurese'],
  north: [1, 0],
  // Tylko miejsca związane z jedzeniem. Castello, wieże, katedra, amfiteatr, port, saliny i Sella del Diavolo są scenografią bez tagów.
  tags: [
    { id: 'mercato', name: 'Mercato di San Benedetto · fregola con arselle', text: 'The San Benedetto market, one of the largest fish markets in Italy. On the stalls are fish and arselle, the clams that go into Cagliari’s frègula cun còciula; beside them fregola is rolled in a big terracotta bowl.', dishes: ['fregola-con-arselle'], more: [
      ['Fregola', 'Semolina pasta made by rolling the semolina in a large terracotta basin, then toasted in the oven: irregular little balls 2 to 6 mm across.'],
      ['The clams', 'In Sardinia clams are called arselle. The ones for this dish are Venerupis decussata, not the common arsella, Donax trunculus.'],
      ['Oldest record', 'The 14th-century statute of the millers of Tempio Pausania: fregola was to be made from Monday to Friday, so that the water of Saturday and Sunday could go to the fields.'],
      ['Also from Cagliari', 'Burrida a sa casteddaia, catshark with vinegar and walnuts; cassòla, a soup of mixed fish; spaghetti with clams and bottarga.']],
      src: [['Wikipedia (it): Fregula', WIKI + 'Fregula'], ['Wikipedia (it): Cagliari', WIKI + 'Cagliari'], ['Wikipedia (it): Cucina sarda', WIKI + 'Cucina_sarda']] },
    { id: 'trattoria', name: 'Trattoria · malloreddus', text: 'A trattoria under the walls of Castello. On the tables are malloreddus alla campidanese: small ridged shells of semolina pasta with a ragù of Sardinian sausage, tomato and saffron, and grated pecorino sardo.', dishes: ['malloreddus'], more: [
      ['By hand', 'Semolina and water are rolled into ropes and cut into small cubes. Each cube is pressed against the edge of a straw basket, su ciuliri, to ridge it.'],
      ['The saffron', 'It used to go into the dough itself. Now a few threads go into the sauce ten minutes before it is done.'],
      ['The name', 'Perhaps from the Latin mallolus, a small lump of dough. Or from malloru, a bull in Campidanese Sardinian: malloreddus, little calves.'],
      ['Feast food', 'The dish most often made for feasts, village fairs and weddings. It belongs to the Medio Campidano, north-west of Cagliari.']],
      src: [['Wikipedia (it): Malloreddus', WIKI + 'Malloreddus']] },
    { id: 'pasticceria', name: 'Pasticceria · pardulas', text: 'A pastry shop with trays of pardulas: small tarts filled with ricotta or cheese, made for Easter.', dishes: ['pardulas'], more: [
      ['Campidano style', 'The filling has ricotta, semolina and yeast, so the tart rises tall and puffed. Saffron is essential.'],
      ['Casadinas', 'The version of Nuoro and the Logudoro has a cheese filling scented only with citrus, without semolina or yeast, so it is creamier and keeps less well.'],
      ['Sweet or savoury', 'Depending on the area they are sweet or savoury, scented with orange or lemon, and more rarely made with raisins.'],
      ['The name', 'Pardulas in the Sulcis, the Campidano of Cagliari and Oristano and Ogliastra; in Italian often formaggelle.']],
      src: [['Wikipedia (it): Pardulas', WIKI + 'Pardulas']] },
    { id: 'cabras', name: 'Cabras · bottarga', text: 'North-west of Cagliari, on the Gulf of Oristano: the lagoon of Cabras, where fishermen’s cooperatives catch mostly grey mullet. The roe is salted and dried into amber bottarga.', dishes: ['bottarga-di-cabras'], more: [
      ['What it is', 'The roe sac of the fish, salted and dried by traditional methods. Mullet bottarga is amber; tuna bottarga runs from light to dark pink and tastes stronger.'],
      ['The lagoon', 'One of the most important wetlands of Sardinia, fished for mullet, eels, sea bass and gilthead bream.'],
      ['At the table', 'In thin slices with a thread of oil, or grated over pasta. In Sardinia it often goes with celery or raw spiny artichokes.'],
      ['The name', 'From the Arabic buṭāriḵ, salted fish roe. In Sardinian it is butàriga.'],
      ['The label', 'Bottarga di muggine is a traditional food product (PAT) of Sardinia.']],
      src: [['Wikipedia (it): Bottarga', WIKI + 'Bottarga'], ['Wikipedia (it): Cabras', WIKI + 'Cabras'], ['Wikipedia (it): Stagno di Cabras', WIKI + 'Stagno_di_Cabras'], ['Wikipedia (it): Cucina sarda', WIKI + 'Cucina_sarda']] },
    { id: 'barbagia', name: 'Barbagia · pane carasau', text: 'North of Cagliari, in Barbagia: a bakery beside its stacks of pane carasau, a very thin, crisp disc of bread that keeps for a long time. It is made all over Sardinia.', dishes: ['pane-carasau'], more: [
      ['Baked twice', 'In a very hot oven the disc of dough swells into a ball. It is quickly cut into two sheets with a knife, and each sheet goes back into the oven: the carasadura, the toasting.'],
      ['Sa cotta', 'The whole baking was a rite of family and neighbourhood that took at least three women, starting before sunrise.'],
      ['The stacks', 'The finished sheets are piled in baskets of asphodel, in stacks up to a metre high, and pressed under a weight.'],
      ['At the table', 'Dry, or quickly wetted so that it turns soft and can be rolled around cheese and cured meat. Pane frattau layers it with tomato sauce, grated pecorino and a poached egg.'],
      ['Carta da musica', 'Outside Sardinia it is sometimes called music paper, for the noise it makes when chewed.']],
      src: [['Wikipedia (it): Pane carasau', WIKI + 'Pane_carasau']] },
    { id: 'gavoi', name: 'Gavoi · fiore sardo', text: 'In the Barbagia di Ollolai, around Gavoi: a shepherd’s hut, sheep of the Sarda breed and shelves of Fiore Sardo, a hard cheese of raw sheep’s milk.', dishes: ['fiore-sardo'], more: [
      ['The villages', 'It is best known from Gavoi, Austis, Ovodda, Tiana, Teti, Ollolai, Lodine and Olzai, in the province of Nuoro, but the PDO rules allow it to be made anywhere in Sardinia.'],
      ['The name', 'Usually explained by the old wooden moulds of chestnut or wild pear: a flower carved in the bottom marked the cheese. The PDO papers point instead to a plant once used to curdle the milk.'],
      ['The cheese', 'Milk of Sarda sheep only, curdled raw with lamb or kid rennet. The wheels weigh 1.5 to 4 kg; after six months it becomes a grating cheese.'],
      ['History', 'Until the Pecorino Romano dairies arrived at the end of the 1800s it was the most-made cheese on the island.'],
      ['The label', 'A PDO since 1996. Gavoi has had a Fiore Sardo museum since 2018.']],
      src: [['PDO specification: Fiore Sardo', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/c%252Fd%252Fd%252FD.04c3296554f6cba65d6c/P/BLOB%3AID%3D3340/E/pdf?mode=download'], ['Wikipedia (it): Fiore Sardo', WIKI + 'Fiore_Sardo']] },
    { id: 'pastori', name: 'Shepherds’ fire · porceddu', text: 'Suckling pigs on spits beside a fire, with myrtle bushes around. Porceddu was first eaten by Sardinian shepherds, and only at Easter.', dishes: ['porceddu'], more: [
      ['The pig', 'A suckling pig of no more than six or seven kilos, split lengthways and threaded on the spit.'],
      ['The salt', 'It is salted only halfway through, so the rind ends crisp and the meat tender.'],
      ['Flavours', 'Saffron, black pepper or nutmeg, myrtle, thyme and mint.'],
      ['Other ways', 'A carraxiu, cooked underground. Porcheddu ammurtau is covered with myrtle leaves while it cools.']],
      src: [['Wikipedia (it): Porceddu', WIKI + 'Porceddu']] },
    { id: 'ogliastra', name: 'Ogliastra · culurgiones', text: 'North-east of Cagliari, in Ogliastra: a table where culurgiones are filled with potato, pecorino, garlic and mint and pinched shut by hand, and a pan of seadas with honey.', dishes: ['culurgiones', 'seadas'], more: [
      ['Sa spighitta', 'The hand-made seam looks like an ear of wheat. It stands for the grain and is meant to bring a good new farming year at the end of August.'],
      ['A gift', 'In Ogliastra culurgiones are a precious gift, a sign of esteem and friendship. In Ulassai, until the 1960s, they were eaten only on 2 November, the day of the dead.'],
      ['The label', 'Culurgionis d’Ogliastra have been a PGI since 2015.'],
      ['Seadas', 'A fried disc of semolina pastry filled with fresh, slightly sour cheese and dipped in warm honey. A recent study places its origin in the mountains of northern Ogliastra and the Barbagia di Ollolai, between Dorgali and Urzulei.'],
      ['Seada, seadas', 'Seadas is the Sardinian plural. It once counted as a main dish, not a dessert.']],
      src: [['Wikipedia (it): Culurgiones', WIKI + 'Culurgiones'], ['Wikipedia (it): Seada', WIKI + 'Seada']] },
    { id: 'gallura', name: 'Gallura · zuppa gallurese', text: 'Further north, in Gallura: a farmhouse among granite boulders and cork oaks, and a wedding table. Zuppa gallurese, or suppa cuata, is baked in a tin: layers of stale bread wetted with sheep broth, with cow’s milk cheese between them.', dishes: ['zuppa-gallurese'], more: [
      ['Not a soup', 'It is cooked in the oven. Mint, parsley, cinnamon or nutmeg may go in, and aged pecorino if you like.'],
      ['Wedding dish', 'Once called a dish of the poor, it is the first course of the big feasts, above all a li coi, the wedding lunches of Gallura.'],
      ['Variants', 'Some versions use spianata or pane carasau in place of stale bread.']],
      src: [['Wikipedia (it): Zuppa gallurese', WIKI + 'Zuppa_gallurese']] },
  ],
  build,
};
