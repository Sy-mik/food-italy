// Catanzaro, „miasto między dwoma morzami”. Osie jak w innych miastach: x rośnie na południe, y na zachód; widz stoi na południowym zachodzie.
// Stare miasto leży na płaskowyżu (z = 16) między dwoma wąwozami. Od zachodu wąwóz Fiumarelli (y 85–104), nad nim betonowy łuk
// wiaduktu (Ponte Bisantis) i dalej niższy zachodni brzeg (z = 10), żeby nie zasłaniał łuku. Od południa zbocze schodzi tarasami
// do Lido nad Morzem Jońskim (x ≥ 110), po zboczu jeździ wagonik kolejki. Od wschodu tarasy z oliwkami.
// Jedzenie stoi na południowym placu, na zewnątrz i twarzą do widza (wnętrza wychodzą za ciemne): osteria z morzello,
// salumeria z soppressatą i piekarnia z pittą 'mpigliatą. Opisy mają tylko miejsca związane z jedzeniem.
// Działki według kierunków: Sila (0, 1) na północy, Rossano (0, 0) na północnym wschodzie, Pizzo (1, 2) na zachodzie,
// Tropea ze Spilingą (2, 2) na południowym zachodzie, Reggio (2, 1) na południu. Morze Tyrreńskie widać na działkach zachodnich.
// Ograniczenia widoczności: północny koniec kafla jest niski (domy do ok. z = 27), a Sila stoi na cokole z = 8, bo inaczej
// miasto zasłania jej przód; Reggio trzyma się nisko przy tylnej krawędzi (z < x + 3).
import { COATS, M, h3 } from '../materials';
import { N, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
const SEA = 110, TOP = 16, DECK = 16;
/** wiadukt: jezdnia x 20–23 od krawędzi płaskowyżu (y = 83) do zachodniej krawędzi kafla */
const onDeck = (x: number, y: number) => x >= 20 && x <= 23 && y >= 83;
/** wysokość terenu kafla głównego: -1 = morze */
function lev(x: number, y: number) {
  if (x >= SEA) return -1;
  if (x >= 92) return 0;
  const a = x <= 76 ? TOP : 2 * Math.floor((92 - x) / 2);
  if (y < 14) return 2 * Math.round((a * (0.5 + 0.5 * (y / 14))) / 2);
  const g = y >= 111 ? 0.625 : y === 110 ? 0.35 : y >= 85 ? 0.07 : y === 84 ? 0.3 : y === 83 ? 0.62 : 1;
  return Math.round(a * g);
}
const stream = (x: number, y: number) => (y === 96 || y === 97) && x < SEA;
const PIAZZA = [59, 76, 26, 82], CORSO = [54, 57];
const WALLS: Mat[] = ['czWh', 'genC', 'napO', 'genY', 'napP', 'czWh', 'stC', 'genP', 'genC', 'stY'];

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, seed, rnd, person, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];

  /** dom na poziomie z0 (albo na zboczu: od najniższego do najwyższego pola): okna co 3 pola, piętra co 3, dach z dachówki */
  function casa(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall: Mat; z0?: number; shops?: boolean; shut?: Mat | null; R?: number; roof?: Mat[]; trim?: Mat; chim?: number }) {
    let lo = o.z0 ?? 99, hi = o.z0 ?? -1;
    if (o.z0 === undefined) for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) { const L = lev(x, y); lo = Math.min(lo, L); hi = Math.max(hi, L); }
    const top = hi + o.h, R = o.R ?? 2, roof = o.roof ?? ['terra', 'terra2'], trim = o.trim ?? 'trimW', shut = o.shut === undefined ? 'shutG' : o.shut;
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
      const ex = x === o.x0 || x === o.x1, ey = y === o.y0 || y === o.y1, edge = ex || ey, corner = ex && ey;
      const al = ex ? y - o.y0 : x - o.x0, a = al % 3, id = Math.floor(al / 3);
      for (let zw = lo + 1; zw <= top; zw++) {
        const z = zw - lo;
        let m: Mat = o.wall;
        if (edge && !corner) {
          const fl = Math.floor((z - 1) / 3), zz = (z - 1) % 3;
          if (zw === top) m = trim;
          else if (fl === 0) m = o.shops && a === 1 ? (zz <= 1 ? (h3(id, x, y) < 0.3 ? 'door' : 'shop') : trim) : o.wall;
          else if (a === 1 && zz >= 1) m = h3(id, fl, x + y) < 0.5 ? 'winL' : 'winD';
          else if (a !== 1 && zz >= 1 && shut && h3(id + a, fl, x * 3 + y) < 0.5) m = shut;
          else if (a === 1 && zz === 0) m = trim;
        } else if (zw === top) m = trim;
        set(x, y, zw, m);
      }
      const d = Math.min(x - o.x0, o.x1 - x, y - o.y0, o.y1 - y) + 1;
      for (let k = 1; k <= Math.min(d - 1, R); k++) set(x, y, top + k, roof[(x + y + k) & 1]);
    }
    for (let i = 0; i < (o.chim ?? 1); i++) {
      const x = o.x0 + 1 + ((rnd() * (o.x1 - o.x0 - 1)) | 0), y = o.y0 + 1 + ((rnd() * (o.y1 - o.y0 - 1)) | 0);
      const z = w.topZ(x, y); set(x, y, z + 1, 'chim'); set(x, y, z + 2, 'chimT'); chimney(x, y, z + 3);
    }
  }
  const disc = (cx: number, cy: number, r: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x - cx, y - cy) <= r) for (let z = z0; z <= z1; z++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) set(x, y, z, k); }
  };
  const tree = (x: number, y: number, z: number, big = false, leaf: [Mat, Mat, Mat] = ['tree1', 'tree3', 'tree2']) => {
    set(x, y, z + 1, 'trunk'); if (big) set(x, y, z + 2, 'trunk');
    const c = z + (big ? 3 : 2);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, c, h3(x + dx, y + dy, c) < 0.5 ? leaf[0] : leaf[1]);
    set(x, y, c + 1, leaf[2]);
  };
  const olive = (x: number, y: number, z: number) => tree(x, y, z, false, ['olive1', 'olive2', 'olive1']);
  /** pinia kalabryjska (pino laricio): wysoki pień, wąska ciemna korona */
  const pine = (x: number, y: number, z: number, h = 4) => {
    for (let k = 1; k <= h; k++) set(x, y, z + k, 'trunk');
    for (let k = 0; k < 4; k++) { const c = z + h + k; set(x, y, c, k % 2 ? 'spr1' : 'spr2'); if (k < 3) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, c, h3(x + dx, y + dy, c) < 0.5 ? 'spr1' : 'spr2'); }
  };
  const palm = (x: number, y: number, z: number, h = 4) => {
    for (let k = 1; k <= h; k++) set(x, y, z + k, 'palmT');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + dx, y + dy, z + h + 1, 'palmL'); set(x + dx * 2, y + dy * 2, z + h, 'palmL2'); }
    set(x, y, z + h + 1, 'palmL2');
  };
  const lamp = (x: number, y: number, z: number) => { B(x, x, y, y, z + 1, z + 3, 'iron'); set(x, y, z + 4, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: z + 4, r: 13, c: WARM, p: 0.9 }); };
  /** kolumna morza na działce */
  const seaCol = (x: number, y: number, shore = false) => {
    set(x, y, 0, 0);
    for (let z = -1; z >= -6; z--) { const k = h3(x, y, z); set(x, y, z, z === -1 ? (shore ? (k < 0.6 ? 'seaS' : 'sea3') : k < 0.3 ? 'sea3' : k < 0.65 ? 'sea1' : 'sea2') : z >= -3 ? 'sea2' : k < 0.5 ? 'sand' : 'sand2'); }
  };
  /** teren działki ponad z = 0: `H` wysokość, `top` powierzchnia, `cliff` materiał odsłoniętych ścian (na krawędzi działki przekrój ziemi) */
  const raise = (H: (x: number, y: number) => number, top: (x: number, y: number, h: number) => Mat, cliff: [Mat, Mat] = ['czCliff', 'czCliff2']) => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const h = H(x, y); if (h <= 0) continue;
      const cut = x === 0 || y === 0 || x === 39 || y === 39;
      for (let z = 0; z < h; z++) { const k = h3(x, y, z); set(x, y, z, cut ? (z >= h - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.55 ? cliff[0] : cliff[1]); }
      set(x, y, h, top(x, y, h));
    }
  };

  /* ---------- teren: płaskowyż, wąwóz, zbocze, Lido, morze ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const L = lev(x, y), n = h3(x, y, 7);
      if (L < 0) {
        for (let z = -1; z >= ZMIN; z--) { const k = h3(x, y, z); set(x, y, z, z === -1 ? (x <= SEA + 1 ? (k < 0.6 ? 'seaS' : 'sea3') : k < 0.25 ? 'sea3' : k < 0.62 ? 'sea1' : 'sea2') : z >= -5 ? 'sea2' : z >= -8 ? (k < 0.5 ? 'sand' : 'sand2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2'); }
        continue;
      }
      const gorge = y >= 85 && y <= 109, plateau = x <= 76 && y >= 14 && y <= 82;
      let top: Mat;
      if (stream(x, y) && L <= 1) top = n < 0.5 ? 'water' : 'water2';
      else if (x >= 104) top = n < 0.5 ? 'czSand' : 'sand';
      else if (x >= 100) top = (x + y) % 4 === 0 ? 'kerb' : 'paveL';
      else if (x >= 92) top = n < 0.5 ? 'side1' : 'side2';
      else if (plateau) {
        const pz = x >= PIAZZA[0] && y >= PIAZZA[2];
        top = pz ? ((x - 59) % 6 === 0 || (y - 26) % 6 === 0 ? 'kerb' : (x + y) & 1 ? 'gran1' : 'gran2') : y >= CORSO[0] && y <= CORSO[1] ? ((x + y) % 3 ? 'paveL' : 'side1') : x >= 19 && x <= 24 && y >= 58 ? (n < 0.5 ? 'bas1' : 'bas2') : n < 0.5 ? 'side1' : 'side2';
      } else if (gorge) top = n < 0.15 ? 'scrub1' : grass(x, y);
      else top = n < 0.12 ? 'scrub2' : grass(x, y);
      const cut = x === 0 || y === 0 || y === N - 1, rocky = (y >= 82 && y <= 86) || (y >= 109 && y <= 112);
      for (let z = 0; z < L; z++) {
        const k = h3(x, y, z);
        set(x, y, z, cut ? (z >= L - 3 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : rocky ? (k < 0.5 ? 'czCliff' : k < 0.85 ? 'czCliff2' : 'scrub1') : k < 0.5 ? 'wallS' : 'stoneG');
      }
      set(x, y, L, top);
      w.strata(x, y);
    }
    // balustrada belwederu na południowej i zachodniej krawędzi placu
    for (let y = PIAZZA[2]; y <= 82; y++) if (y % 2 === 0 && !(y >= 28 && y <= 33)) set(76, y, TOP + 1, 'trimW');
    for (let x = 60; x <= 76; x++) if (x % 2 === 0) set(x, 82, TOP + 1, 'trimW');
  }

  /* ---------- wiadukt: jeden betonowy łuk nad wąwozem, jezdnia na cienkich słupach ---------- */
  function buildBridge() {
    const arch = (y: number) => Math.round(1 + 12.4 * (1 - ((y - 97) / 12.5) ** 2));
    for (let y = 85; y <= 109; y++) {
      const za = arch(y), zb = Math.min(arch(y - 1), arch(y + 1), za - 1);
      for (let x = 20; x <= 23; x++) for (let z = Math.max(1, zb); z <= za; z++) set(x, y, z, x === 20 || x === 23 ? 'czConc' : 'czConc2');
      if ((y - 85) % 6 === 3 && za < DECK - 2) for (const x of [20, 23]) for (let z = za + 1; z < DECK; z++) set(x, y, z, 'czConc2');
    }
    for (const y of [114, 118]) for (const x of [20, 23]) for (let z = lev(x, y) + 1; z < DECK; z++) set(x, y, z, 'czConc2');
    for (let y = 83; y < N; y++) for (let x = 20; x <= 23; x++) {
      set(x, y, DECK, x === 20 || x === 23 ? 'czConc' : h3(x, y, 2) < 0.5 ? 'bas1' : 'bas2');
      if ((x === 20 || x === 23) && y % 2 === 0) set(x, y, DECK + 1, 'czConc');
    }
    for (const y of [86, 96, 106, 116]) light({ x: 21.5, y, z: DECK + 2, r: 9, c: WHITE, p: 0.6 });
  }

  /* ---------- stare miasto na płaskowyżu ---------- */
  function buildTown() {
    seed(1593);
    const rows = (x0: number, x1: number, y0: number, y1: number, hMin: number, hMax: number) => {
      let x = x0;
      while (x <= x1 - 4) {
        const wx = Math.min(x1 - x, 6 + ((rnd() * 3) | 0));
        let y = y0;
        while (y <= y1 - 3) {
          const wy = Math.min(y1 - y, 4 + ((rnd() * 5) | 0));
          casa({ x0: x, x1: x + wx, y0: y, y1: y + wy, h: hMin + ((rnd() * (hMax - hMin + 1)) | 0), wall: WALLS[(rnd() * WALLS.length) | 0], shops: rnd() < 0.5, z0: TOP, chim: 1 });
          y += wy + 2;
        }
        x += wx + 2;
      }
    };
    rows(3, 14, 16, 52, 6, 7);     // północny koniec: nisko, żeby nie zasłaniać Sili
    rows(16, 47, 16, 52, 7, 10);   // na wschód od corso
    rows(3, 17, 59, 80, 6, 8);     // na zachód od corso, za ulicą na wiadukt
    rows(50, 57, 16, 33, 7, 9);
    casa({ x0: 50, x1: 58, y0: 76, y1: 81, h: 7, wall: 'genP', z0: TOP });
    // latarnie na corso i na placu
    for (const x of [8, 24, 40]) lamp(x, 53, TOP);
    for (const [x, y] of [[60, 34], [60, 56], [75, 40], [75, 70], [66, 81]]) lamp(x, y, TOP);
    // fontanna na placu i pinie belwederu
    disc(68, 50, 3.2, TOP + 1, TOP + 1, (x, y) => (Math.hypot(x - 68, y - 50) > 2.3 ? 'stoneL' : 'water'));
    set(68, 50, TOP + 2, 'stoneL'); set(68, 50, TOP + 3, 'water');
    for (const y of [36, 44, 62, 76]) pine(74, y, TOP, 3);
  }

  /* ---------- katedra: biała bryła z kopułą i dzwonnicą nad wąwozem ---------- */
  function buildDuomo() {
    const X0 = 28, X1 = 46, Y0 = 62, Y1 = 76, Z = TOP, CY = 69;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const nave = y >= 66 && y <= 72, top = nave ? 13 : 8, ex = x === X0 || x === X1, ey = y === Y0 || y === Y1;
      for (let z = 1; z <= top; z++) {
        let m: Mat = 'czWh';
        if (x === X1) {
          const c = Math.abs(y - CY);
          if (c <= 1 && z <= 5) m = 'door';
          else if (c <= 2 && z <= 6) m = 'trimW';
          else if (z >= 8 && z <= 11 && Math.hypot(y - CY, z - 9.5) <= 1.8) m = (y + z) % 2 ? 'sg1' : 'sg3';
          else if (z === top || c === 4) m = 'trimW';
        } else if (ey && (x - X0) % 4 === 2 && z >= 3 && z <= 6) m = 'sg3';
        else if (z === top && (ex || ey)) m = 'trimW';
        set(x, y, Z + z, m);
      }
      if (nave) { const k = Math.min(y - 66, 72 - y); for (let z = 14; z <= 14 + k; z++) set(x, y, Z + z, (x + z) & 1 ? 'terra' : 'terra2'); }
      else set(x, y, Z + 9, 'terra2');
    }
    // kopuła nad prezbiterium (od północy)
    B(30, 36, 66, 72, Z + 14, Z + 16, (x, y, z) => ((x === 30 || x === 36 || y === 66 || y === 72) && z === Z + 15 && (x + y) % 2 ? 'winD' : 'czWh'));
    for (let z = 0; z <= 5; z++) disc(33, 69, Math.max(0.6, 3.6 * Math.sqrt(1 - (z / 5.5) ** 2)), Z + 17 + z, Z + 17 + z, (x, y) => ((x + y + z) % 3 ? 'domeL' : 'domeL2'));
    set(33, 69, Z + 23, 'gold');
    // dzwonnica przy fasadzie
    for (let y = 77; y <= 80; y++) for (let x = 43; x <= 46; x++) for (let z = 1; z <= 20; z++) {
      const e = x === 43 || x === 46 || y === 77 || y === 80, mid = (x === 44 || x === 45) !== (y === 78 || y === 79);
      set(x, y, Z + z, z >= 15 && z <= 17 && e && mid ? 0 : z === 20 || z === 13 ? 'trimW' : 'czWh');
    }
    for (let k = 0; k <= 1; k++) B(43 + k, 46 - k, 77 + k, 80 - k, Z + 21 + k, Z + 21 + k, 'terra');
    light({ x: 49, y: 69, z: Z + 6, r: 16, c: WHITE, p: 0.5 });
  }

  /* ---------- jedzenie na placu: osteria z morzello, salumeria, piekarnia ---------- */
  function buildFood() {
    const Z = TOP;
    // osteria: wielki garnek z morzello na ogniu przed wejściem, bochny pitty na ladzie, stoliki
    tag(T.osteria);
    seed(31);
    casa({ x0: 50, x1: 58, y0: 60, y1: 74, h: 9, wall: 'napO', z0: Z, chim: 1 });
    for (let y = 61; y <= 73; y++) for (let z = 1; z <= 3; z++) set(58, y, Z + z, z === 3 ? 'wineR' : y === 67 || y === 68 ? 'door' : 'hutIn');
    for (let y = 60; y <= 74; y++) set(59, y, Z + 5, y % 2 ? 'awnR' : 'awnW');
    B(60, 60, 61, 65, Z + 1, Z + 1, 'wood2');
    for (const y of [61, 62, 65]) set(60, y, Z + 2, 'czPitta');
    set(60, 63, Z + 2, 'czMorz'); set(60, 64, Z + 2, 'czPitta');
    // garnek (tiana) na palenisku
    B(61, 63, 69, 71, Z + 1, Z + 1, (x, y) => ((x + y) % 2 ? 'fire' : 'iron')); B(61, 63, 69, 71, Z + 2, Z + 3, 'copper');
    B(61, 63, 69, 71, Z + 4, Z + 4, (x, y) => ((x === 61 || x === 63) && (y === 69 || y === 71) ? 'copper' : 'czMorz'));
    person(60, 67, Z + 1, 'cWhite');
    for (const [x, y] of [[67, 62], [67, 68], [67, 74], [71, 65], [71, 72]]) {
      set(x, y, Z + 1, 'wood'); set(x, y, Z + 2, (x + y) % 4 ? 'czPitta' : 'czMorz');
      person(x, y - 1, Z + 1); if (h3(x, y, 5) < 0.7) person(x, y + 1, Z + 1);
    }
    light({ x: 64, y: 70, z: Z + 3, r: 10, c: [1, 0.7, 0.35], p: 1 }); light({ x: 60, y: 63, z: Z + 4, r: 10, c: WARM, p: 0.9 });

    // salumeria: soppressaty i sznury papryczek wiszą na żerdzi przed sklepem
    tag(T.salumeria);
    seed(37);
    casa({ x0: 50, x1: 58, y0: 36, y1: 52, h: 8, wall: 'genC', z0: Z, chim: 1 });
    for (let y = 37; y <= 51; y++) for (let z = 1; z <= 3; z++) set(58, y, Z + z, z === 3 ? 'gold' : y === 44 ? 'door' : y % 3 === 0 ? 'wood2' : 'shop');
    for (let y = 36; y <= 52; y++) set(59, y, Z + 6, y % 2 ? 'awnG' : 'awnW');
    for (const y of [37, 51]) B(62, 62, y, y, Z + 1, Z + 6, 'wood2');
    B(62, 62, 37, 51, Z + 6, Z + 6, 'wood2');
    for (let y = 38; y <= 50; y++) {
      if (y % 3 === 2) continue;
      const chili = y % 6 === 0;
      set(62, y, Z + 5, chili ? 'czPep' : 'rope'); for (let z = 2; z <= 4; z++) set(62, y, Z + z, chili ? 'czPep' : z === 3 ? 'czNduja' : 'prosc');
    }
    person(60, 46, Z + 1, 'cWhite'); person(64, 53, Z + 1, 'cBlue');
    light({ x: 61, y: 44, z: Z + 4, r: 11, c: WARM, p: 0.95 });

    // piekarnia: fasada od zachodu, pitta 'mpigliata na ladzie pod markizą, dym z pieca
    tag(T.forno);
    seed(41);
    casa({ x0: 62, x1: 74, y0: 15, y1: 25, h: 8, wall: 'genY', z0: Z, chim: 0 });
    for (let x = 63; x <= 73; x++) for (let z = 1; z <= 3; z++) set(x, 25, Z + z, z === 3 ? 'gold' : x === 68 ? 'door' : x === 71 || x === 72 ? (z === 1 ? 'fire' : 'celB') : 'shop');
    for (let x = 62; x <= 74; x++) set(x, 26, Z + 5, x % 2 ? 'awnW' : 'awnB');
    B(62, 69, 28, 29, Z + 1, Z + 1, 'wood2');
    for (const x of [62, 65, 68]) { B(x, x + 1, 28, 29, Z + 2, Z + 2, 'czPitta'); set(x, 29, Z + 2, 'pand'); set(x + 1, 28, Z + 2, 'pand'); }
    person(71, 28, Z + 1, 'cWhite'); person(73, 31, Z + 1);
    { const z = w.topZ(72, 20); set(72, 20, z + 1, 'chim'); set(72, 20, z + 2, 'chim'); set(72, 20, z + 3, 'chimT'); chimney(72, 20, z + 4, true); }
    light({ x: 66, y: 30, z: Z + 4, r: 11, c: WARM, p: 0.95 });
    tag(0);
  }

  /* ---------- zbocze z kolejką, wąwóz, tarasy z oliwkami, zachodni brzeg ---------- */
  function buildSlopes() {
    seed(1783);
    // tory kolejki po południowym zboczu i dolna stacja
    for (let x = 76; x <= 97; x++) for (const y of [30, 31]) set(x, y, lev(x, y), x % 2 ? 'rail' : 'wood2');
    B(96, 98, 28, 33, 1, 4, (x, y, z) => (z === 4 ? 'terra' : x === 96 && (y === 30 || y === 31) && z <= 2 ? 0 : 'czWh'));
    const free = (x: number, y: number, z: number) => !get(x, y, z + 1) && !get(x + 1, y, z + 1) && !get(x, y + 1, z + 1) && !get(x - 1, y, z + 1) && !get(x, y - 1, z + 1);
    for (let i = 0; i < 520; i++) {
      const x = (rnd() * 92) | 0, y = (rnd() * N) | 0, z = lev(x, y);
      const plateau = x <= 76 && y >= 14 && y <= 82;
      if (plateau || (y >= 28 && y <= 33) || stream(x, y) || (x >= 18 && x <= 25 && y >= 82) || !free(x, y, z)) continue;
      if (y < 14 || x > 76) { if (rnd() < 0.55) olive(x, y, z); else if (rnd() < 0.25) { set(x, y, z + 1, 'scrub1'); set(x, y, z + 2, 'tomG'); } }
      else if (y >= 85 && y <= 109) { if (rnd() < 0.5) tree(x, y, z, rnd() < 0.3); }
      else if (y >= 111 && rnd() < 0.45) olive(x, y, z);
    }
    // dwa domy na zachodnim brzegu
    casa({ x0: 34, x1: 41, y0: 112, y1: 117, h: 5, wall: 'czWh' });
    casa({ x0: 56, x1: 62, y0: 112, y1: 117, h: 5, wall: 'genY' });
  }

  /* ---------- Lido: domy, promenada z palmami, plaża, molo, łodzie ---------- */
  function buildLido() {
    seed(1960);
    const cols: Mat[] = ['czWh', 'genP', 'genY', 'burB', 'genC', 'napP', 'czWh', 'genO'];
    let y = 2, i = 0;
    while (y < 116) {
      const wy = 5 + ((rnd() * 4) | 0), y1 = Math.min(117, y + wy);
      if (!(y1 >= 27 && y <= 34) && !(y1 >= 94 && y <= 99)) casa({ x0: 93, x1: 98, y0: y, y1, h: 5 + ((rnd() * 3) | 0), wall: cols[i++ % cols.length], shops: true, z0: 0, chim: 0 });
      y = y1 + 2;
    }
    for (let yy = 6; yy < 116; yy += 12) { if (yy >= 92 && yy <= 100) continue; palm(101, yy, 0); lamp(102, yy + 6, 0); }
    // parasole, leżaki i łodzie na piasku
    for (let yy = 8; yy < 112; yy += 7) {
      if (yy >= 92 && yy <= 100) continue;
      const c: Mat = ['awnR', 'awnB', 'cYel', 'awnG'][(yy / 7) & 3];
      B(106, 106, yy, yy, 1, 2, 'iron'); B(105, 107, yy - 1, yy + 1, 3, 3, (a, b) => (a === 106 && b === yy ? 'awnW' : c));
    }
    for (const [x, yy, c] of [[108, 20, 'boatB'], [108, 50, 'boatR'], [108, 76, 'boatG']] as [number, number, string][]) B(x, x, yy, yy + 2, 1, 1, (_x, b) => (b === yy + 1 ? 'boatW' : c));
    // molo
    for (let x = SEA; x <= 117; x++) for (const yy of [60, 61]) { set(x, yy, 0, 'wood'); if (x % 3 === 0) set(x, yy, -1, 'wood2'); }
    lamp(117, 60, 0);
  }

  const WALK = [
    [6, 55, 57, 55, 3], [56, 56, 8, 56, 2.6], [65, 34, 65, 80, 2.8], [73, 78, 73, 34, 2.4],
    [22, 58, 22, 118, 3.4], [101, 4, 101, 88, 3], [102, 86, 102, 6, 2.6], [102, 100, 102, 116, 2.2],
  ];
  const ground = (x: number, y: number) => (onDeck(x, y) ? DECK : lev(x, y));
  const onWalk = (x: number, y: number) => WALK.some((p) => x >= Math.min(p[0], p[2]) - 1 && x <= Math.max(p[0], p[2]) + 1 && y >= Math.min(p[1], p[3]) - 1 && y <= Math.max(p[1], p[3]) + 1);
  function buildPeople() {
    seed(1528);
    const spots: [number, number, number, number][] = [[66, 75, 32, 80], [100, 103, 4, 116], [104, 108, 4, 116], [4, 57, 54, 57]];
    for (const [x0, x1, y0, y1] of spots) for (let i = 0; i < (x1 - x0 + 1) * (y1 - y0 + 1) / 44; i++) {
      const x = x0 + ((rnd() * (x1 - x0 + 1)) | 0), y = y0 + ((rnd() * (y1 - y0 + 1)) | 0), z = lev(x, y) + 1;
      if (onWalk(x, y) || stream(x, y)) continue;
      if (!get(x, y, z) && !get(x, y, z + 1) && !get(x + 1, y, z) && !get(x, y + 1, z) && !get(x - 1, y, z) && !get(x, y - 1, z)) person(x, y, z);
    }
  }

  /* ---------- Sila: płaskowyż z jeziorem i piniami, krowy, szałas serowara (działka (0, 1), na północ) ---------- */
  function buildSila() {
    const lake = (x: number, y: number) => Math.hypot((x - 27) / 7, (y - 9) / 5) < 1;
    const flat = (x: number, y: number) => x >= 5 && x <= 24 && y >= 19 && y <= 35;
    const H = (x: number, y: number) => (lake(x, y) ? 7 : flat(x, y) ? 9 : 8 + Math.round(bump(x, y, 5, 5, 15, 6) + bump(x, y, 36, 36, 10, 2)));
    plot(0, 1, T.sila, () => 'soil', () => {
      raise(H, (x, y) => (lake(x, y) ? (h3(x, y, 1) < 0.5 ? 'water' : 'water2') : grass(x, y)), ['alp1', 'alp2']);
      seed(1927);
      for (let i = 0; i < 90; i++) {
        const x = 1 + ((rnd() * 38) | 0), y = 1 + ((rnd() * 38) | 0);
        if (lake(x, y) || lake(x + 1, y) || lake(x - 1, y) || lake(x, y + 1) || lake(x, y - 1) || (x >= 4 && x <= 36 && y >= 17 && y <= 37)) continue;
        if (!get(x, y, H(x, y) + 1) && !get(x + 1, y, H(x + 1, y) + 2) && !get(x, y + 1, H(x, y + 1) + 2)) pine(x, y, H(x, y), 3 + ((rnd() * 3) | 0));
      }
      // szałas z kamienia z gontem
      const Z = 9;
      for (let y = 22; y <= 31; y++) for (let x = 7; x <= 14; x++) {
        const e = x === 7 || x === 14 || y === 22 || y === 31;
        for (let z = 1; z <= 4; z++) set(x, y, Z + z, e ? (x === 14 && (y === 26 || y === 27) && z <= 2 ? 'door' : x === 14 && (y === 24 || y === 29) && z === 2 ? 'winL' : h3(x, y, z) < 0.5 ? 'stoneG' : 'wallS') : z === 4 ? 'wood2' : 0);
        const k = Math.min(y - 22, 31 - y);
        for (let z = 0; z <= Math.min(k, 3); z++) set(x, y, Z + 5 + z, (x + z) & 1 ? 'shing' : 'shing2');
      }
      set(9, 24, Z + 9, 'chim'); set(9, 24, Z + 10, 'chimT'); chimney(9, 24, Z + 11, true);
      // żerdź z caciocavallo wiszącymi parami, stół z serami
      for (const y of [21, 33]) B(17, 17, y, y, Z + 1, Z + 5, 'wood2');
      B(17, 17, 21, 33, Z + 5, Z + 5, 'wood2');
      for (let y = 22; y <= 32; y++) { if (y % 3 === 0) continue; set(17, y, Z + 4, 'rope'); set(17, y, Z + 3, 'czCacio'); set(17, y, Z + 2, 'czCacio'); }
      B(20, 20, 25, 28, Z + 1, Z + 1, 'wood'); set(20, 25, Z + 2, 'czCacio'); set(20, 26, Z + 2, 'czCacio'); set(20, 26, Z + 3, 'czCacio'); set(20, 28, Z + 2, 'mozz');
      person(19, 30, Z + 1, 'cWhite'); person(22, 26, Z + 1, 'cBlue');
      // krowy na pastwisku
      const cow = (x: number, y: number, brown: boolean) => {
        const z = H(x, y);
        set(x, y, z + 1, 'cowK'); set(x + 2, y, z + 1, 'cowK');
        for (let k = 0; k <= 2; k++) set(x + k, y, z + 2, brown ? 'cowB' : k === 1 ? 'cGrey' : 'cowW');
        set(x + 3, y, z + 2, brown ? 'cowB' : 'cowW'); set(x + 3, y, z + 3, 'bufH');
      };
      cow(26, 22, false); cow(30, 28, true); cow(27, 33, false); cow(33, 20, false); cow(8, 36, true);
      light({ x: 17, y: 27, z: Z + 4, r: 10, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Rossano: pola lukrecji i concio z kominem (działka (0, 0), na północny wschód) ---------- */
  function buildRossano() {
    const yard = (x: number, y: number) => x >= 18 && x <= 31 && y >= 5 && y <= 26;
    const house = (x: number, y: number) => x >= 5 && x <= 17 && y >= 7 && y <= 22;
    plot(0, 0, T.rossano, (x, y) => (yard(x, y) ? ((x + y) % 2 ? 'aia' : 'paveL') : y % 3 === 0 ? 'soil2' : 'soil'), () => {
      // krzewy lukrecji w rzędach, z przodu pas już wykopany
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        if (yard(x, y) || house(x, y) || y % 3 !== 1 || (x >= 33 && y >= 28)) continue;
        if (h3(x, y, 4) < 0.85) { set(x, y, 1, 'czLiqL'); if (h3(x, y, 5) < 0.35) set(x, y, 2, 'czLiqL'); }
      }
      for (const [x, y] of [[34, 30], [36, 34], [34, 37]]) { B(x, x + 2, y, y, 1, 1, 'czRoot'); set(x + 1, y, 2, 'czRoot'); }
      person(37, 31, 1, 'cBlue');
      // concio: ceglany budynek z wysokim kominem
      for (let y = 7; y <= 22; y++) for (let x = 5; x <= 17; x++) {
        const e = x === 5 || x === 17 || y === 7 || y === 22;
        for (let z = 1; z <= 7; z++) set(x, y, z, e ? (x === 17 && y >= 13 && y <= 16 && z <= 4 ? (z === 4 ? 'trimW' : 'hutIn') : (x === 17 || y === 22) && (x + y) % 4 === 1 && z >= 3 && z <= 5 ? 'winL' : z === 7 ? 'trimW' : (y + z) % 2 ? 'cBrick' : 'cBrick2') : z === 7 ? 'cBrick2' : 0);
        const k = Math.min(x - 5, 17 - x);
        for (let z = 0; z <= Math.min(k, 3); z++) set(x, y, 8 + z, (y + z) & 1 ? 'terra' : 'terra2');
      }
      for (let z = 1; z <= 19; z++) B(7, 8, 24, 25, z, z, z === 19 ? 'chimT' : z % 6 === 0 ? 'trimW' : 'cBrick');
      chimney(7, 24, 20, true);
      // podwórze: wiązki korzeni, kotły z czarnym ekstraktem na ogniu, tace z gotową lukrecją
      B(20, 22, 7, 11, 1, 2, (x, y, z) => ((x + y + z) % 3 ? 'czRoot' : 'stake')); B(20, 21, 8, 10, 3, 3, 'czRoot');
      for (const y of [15, 20]) { B(22, 23, y, y + 1, 1, 1, 'fire'); B(22, 23, y, y + 1, 2, 2, 'copper'); B(22, 23, y, y + 1, 3, 3, 'czLiq'); }
      B(27, 27, 8, 13, 1, 1, 'wood'); for (let y = 8; y <= 13; y++) set(27, y, 2, y % 2 ? 'czLiq' : 'cWhite');
      B(29, 29, 18, 22, 1, 1, 'wood'); for (let y = 18; y <= 22; y++) set(29, y, 2, 'czLiq');
      seed(1731); person(25, 17, 1, 'cWhite'); person(25, 22, 1); person(28, 15, 1, 'cGreen');
      light({ x: 23, y: 18, z: 3, r: 11, c: [1, 0.7, 0.35], p: 1 }); light({ x: 18, y: 14, z: 3, r: 9, c: WARM, p: 0.8 });
    });
  }

  /* ---------- Pizzo: plac z lodziarnią nad klifem, zamek, Morze Tyrreńskie (działka (1, 2), na zachód) ---------- */
  function buildPizzo() {
    const beach = (x: number, y: number) => (y === 30 || y === 31) && x >= 8 && x <= 30;
    const H = (_x: number, y: number) => (y <= 27 ? 6 : y === 28 ? 4 : y === 29 ? 2 : 0);
    plot(1, 2, T.pizzo, (x, y) => (beach(x, y) ? 'czSand' : 'sea1'), () => {
      for (let y = 30; y < 40; y++) for (let x = 0; x < 40; x++) if (!beach(x, y)) seaCol(x, y, y <= 32);
      raise(H, (x, y, h) => (h < 6 ? (h3(x, y, 3) < 0.4 ? 'scrub1' : 'czCliff') : x >= 13 && y >= 7 ? ((x - 13) % 5 === 0 || (y - 7) % 5 === 0 ? 'kerb' : (x + y) & 1 ? 'gran1' : 'gran2') : 'side1'));
      const Z = 6;
      seed(1952);
      // domy od północy i wschodu placu
      casa({ x0: 2, x1: 11, y0: 0, y1: 7, h: 8, wall: 'napP', z0: Z });
      casa({ x0: 2, x1: 11, y0: 19, y1: 26, h: 7, wall: 'genY', z0: Z });
      casa({ x0: 14, x1: 21, y0: 0, y1: 5, h: 7, wall: 'czWh', z0: Z, shops: true });
      casa({ x0: 23, x1: 31, y0: 0, y1: 5, h: 8, wall: 'genP', z0: Z, shops: true });
      casa({ x0: 33, x1: 38, y0: 0, y1: 5, h: 6, wall: 'genC', z0: Z });
      // lodziarnia: lada z tartufi pod markizą, stoliki na placu
      casa({ x0: 2, x1: 11, y0: 9, y1: 17, h: 8, wall: 'czWh', z0: Z, chim: 0 });
      for (let y = 10; y <= 16; y++) for (let z = 1; z <= 3; z++) set(11, y, Z + z, z === 3 ? 'gold' : y === 13 ? 'door' : 'shop');
      for (let y = 9; y <= 17; y++) set(12, y, Z + 5, y % 2 ? 'awnW' : 'awnR');
      B(13, 13, 9, 12, Z + 1, Z + 1, 'czWh'); for (let y = 9; y <= 12; y++) set(13, y, Z + 2, y % 2 ? 'cacao' : 'choc');
      person(13, 14, Z + 1, 'cWhite');
      for (const [x, y] of [[16, 10], [16, 15], [16, 20], [20, 12], [20, 18], [24, 22]]) {
        set(x, y, Z + 1, 'cWhite'); set(x, y, Z + 2, 'cacao');
        person(x, y - 1, Z + 1); if (h3(x, y, 2) < 0.75) person(x, y + 1, Z + 1);
      }
      lamp(22, 8, Z); lamp(14, 24, Z);
      // zamek na krawędzi klifu: mur z blankami i dwie okrągłe baszty
      for (let y = 15; y <= 25; y++) for (let x = 29; x <= 37; x++) {
        const e = x === 29 || x === 37 || y === 15 || y === 25;
        for (let z = 1; z <= 5; z++) set(x, y, Z + z, e ? (x === 29 && y === 20 && z <= 3 ? 'door' : (x === 37 || y === 25) && z === 3 && (x + y) % 3 === 0 ? 'slit' : h3(x, y, z) < 0.5 ? 'pietraF' : 'czCliff2') : z === 5 ? 'stoneG' : 0);
        if (e && (x + y) % 2 === 0) set(x, y, Z + 6, 'pietraF');
      }
      for (const [cx, cy] of [[36, 24], [30, 16]]) {
        disc(cx, cy, 2.6, Z + 1, Z + 8, (x, y, z) => (z === 6 && (x + y) % 3 === 0 ? 'slit' : h3(x, y, z) < 0.5 ? 'pietraF' : 'czCliff2'));
        disc(cx, cy, 2.6, Z + 9, Z + 9, (x, y) => (Math.hypot(x - cx, y - cy) > 1.6 && (x + y) % 2 === 0 ? 'pietraF' : 0));
      }
      // łodzie na plaży
      for (const [x, c] of [[12, 'boatB'], [20, 'boatR'], [27, 'boatG']] as [number, string][]) B(x, x + 2, 31, 31, 1, 1, (a) => (a === x + 1 ? 'boatW' : c));
      light({ x: 14, y: 13, z: Z + 4, r: 11, c: WARM, p: 0.95 });
    });
  }

  /* ---------- Tropea i Spilinga: miasto na klifie, biała plaża, skała z kościołem, pola cebuli, wędzarnia 'ndui (działka (2, 2)) ---------- */
  function buildTropea() {
    const isle = (x: number, y: number) => bump(x, y, 30, 34, 5.5, 9);
    const H = (x: number, y: number) => (y <= 21 ? 5 : y === 22 ? 3 : y >= 28 && isle(x, y) >= 1 ? Math.round(isle(x, y)) : 0);
    const hut = (x: number, y: number) => x >= 1 && x <= 13 && y >= 1 && y <= 11;
    plot(2, 2, T.tropea, () => 'czSand', () => {
      for (let y = 28; y < 40; y++) for (let x = 0; x < 40; x++) if (H(x, y) <= 0) seaCol(x, y, y <= 29);
      raise(H, (x, y, h) => (y >= 28 ? (h3(x, y, 3) < 0.5 ? 'scrub1' : 'czCliff') : h < 5 ? 'czCliff' : x >= 21 ? 'side1' : hut(x, y) ? 'aia' : x % 2 ? 'soil' : 'soil2'));
      const Z = 5;
      // pola czerwonej cebuli: rzędy zielonego szczypioru, w co drugim rzędzie wystają bulwy
      for (let y = 0; y <= 20; y++) for (let x = 0; x <= 19; x++) if (!hut(x, y) && x % 2 === 0 && h3(x, y, 6) < 0.9) set(x, y, Z + 1, (y + (x >> 1)) % 3 === 0 ? 'czCip' : 'tomG');
      // stragan z warkoczami cebuli
      for (const y of [13, 19]) B(20, 20, y, y, Z + 1, Z + 4, 'wood2');
      B(20, 20, 13, 19, Z + 4, Z + 4, 'wood2');
      for (let y = 14; y <= 18; y++) { set(20, y, Z + 3, y % 2 ? 'czCip' : 'czCip2'); set(20, y, Z + 2, y % 2 ? 'czCip2' : 'czCip'); }
      B(20, 20, 15, 17, Z + 1, Z + 1, 'wood'); person(21, 12, Z + 1, 'cWhite');
      // Tropea: wysokie domy na samej krawędzi klifu
      seed(2008);
      const cols: Mat[] = ['czWh', 'genC', 'napP', 'stC', 'genY', 'czWh'];
      let x = 23, i = 0;
      while (x < 37) { const wx = 4 + ((rnd() * 2) | 0), x1 = Math.min(38, x + wx); casa({ x0: x, x1, y0: 14, y1: 21, h: 7 + ((rnd() * 4) | 0), wall: cols[i++ % cols.length], z0: Z }); x = x1 + 1; }
      x = 23;
      while (x < 37) { const wx = 5 + ((rnd() * 2) | 0), x1 = Math.min(38, x + wx); casa({ x0: x, x1, y0: 2, y1: 10, h: 6 + ((rnd() * 3) | 0), wall: cols[i++ % cols.length], z0: Z, shops: true }); x = x1 + 1; }
      // kościół na skale w morzu
      const iz = Math.round(isle(30, 34));
      B(29, 31, 33, 35, iz + 1, iz + 3, (a, b, z) => (a === 31 && b === 34 && z <= iz + 2 ? 'door' : 'czWh')); B(29, 31, 34, 34, iz + 4, iz + 4, 'terra'); set(29, 34, iz + 5, 'czWh');
      // parasole na plaży
      for (const xx of [4, 10, 16, 22]) { B(xx, xx, 25, 25, 1, 2, 'iron'); B(xx - 1, xx + 1, 24, 26, 3, 3, (a, b) => (a === xx && b === 25 ? 'awnW' : xx % 4 ? 'awnB' : 'awnR')); }
      // Spilinga: kamienna wędzarnia, przed nią 'nduja i sznury papryczek, stół z fileją
      tag(T.spilinga);
      for (let y = 2; y <= 8; y++) for (let xx = 2; xx <= 8; xx++) {
        const e = xx === 2 || xx === 8 || y === 2 || y === 8;
        for (let z = 1; z <= 4; z++) set(xx, y, Z + z, e ? (xx === 8 && y === 5 && z <= 2 ? 'door' : h3(xx, y, z) < 0.5 ? 'stoneG' : 'wallS') : z === 4 ? 'wood2' : 0);
        const k = Math.min(y - 2, 8 - y);
        for (let z = 0; z <= Math.min(k, 2); z++) set(xx, y, Z + 5 + z, (xx + z) & 1 ? 'terra' : 'terra2');
      }
      set(4, 5, Z + 8, 'chim'); set(4, 5, Z + 9, 'chimT'); chimney(4, 5, Z + 10, true);
      for (const y of [1, 10]) B(10, 10, y, y, Z + 1, Z + 5, 'wood2');
      B(10, 10, 1, 10, Z + 5, Z + 5, 'wood2');
      for (let y = 2; y <= 9; y++) { const chili = y % 3 === 0; set(10, y, Z + 4, chili ? 'czPep' : 'rope'); set(10, y, Z + 3, chili ? 'czPep' : 'czNduja'); set(10, y, Z + 2, chili ? 'czPep' : 'czNduja'); }
      B(12, 12, 4, 7, Z + 1, Z + 1, 'wood'); set(12, 4, Z + 2, 'pastaY'); set(12, 5, Z + 2, 'pastaY2'); set(12, 6, Z + 2, 'semola'); set(12, 7, Z + 2, 'czNduja');
      person(13, 5, Z + 1, 'cWhite'); person(11, 11, Z + 1, 'cRed');
      light({ x: 11, y: 5, z: Z + 4, r: 10, c: WARM, p: 0.95 });
      tag(T.tropea);
      light({ x: 21, y: 16, z: Z + 3, r: 9, c: WARM, p: 0.85 });
    });
  }

  /* ---------- Reggio: gaje bergamotki, promenada z palmami, Cieśnina (działka (2, 1), na południe) ---------- */
  // Nisko przy tylnej krawędzi (z < x + 3), bo wyższe rzeczy zasłaniają przód kafla głównego.
  function buildReggio() {
    const house = (x: number, y: number) => x >= 12 && x <= 25 && y >= 25 && y <= 38;
    plot(2, 1, T.reggio, (x, y) => (x >= 30 ? 'sea1' : x >= 26 ? ((x + y) % 4 === 0 ? 'kerb' : 'paveL') : house(x, y) ? 'aia' : grass(x, y)), () => {
      for (let y = 0; y < 40; y++) for (let x = 30; x < 40; x++) seaCol(x, y, x <= 31);
      // gaj: niskie drzewka z żółtozielonymi owocami
      for (let y = 2; y < 40; y += 4) for (let x = 3; x <= 23; x += 4) {
        if (house(x, y) || house(x + 1, y + 1)) continue;
        set(x, y, 1, 'trunk');
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 2, h3(x + dx, y + dy, 8) < 0.3 ? 'czBerg' : h3(x + dx, y, 2) < 0.5 ? 'czBergL' : 'czBergL2');
        set(x, y, 3, h3(x, y, 9) < 0.5 ? 'czBergL' : 'czBerg');
      }
      // dom z destylarnią: skrzynki owoców i miedziany alembik przed wejściem
      seed(2001);
      casa({ x0: 14, x1: 21, y0: 28, y1: 36, h: 6, wall: 'czWh', z0: 0 });
      for (let y = 29; y <= 35; y++) for (let z = 1; z <= 2; z++) if (y === 32) set(21, y, z, 'door');
      for (const y of [27, 29, 31]) { set(23, y, 1, 'wood'); set(23, y, 2, 'czBerg'); }
      B(24, 24, 34, 35, 1, 3, 'copper'); set(24, 33, 3, 'copper'); set(24, 33, 2, 'iron'); set(24, 36, 1, 'czBerg');
      person(23, 33, 1, 'cWhite'); person(9, 20, 1, 'cYel');
      // promenada: palmy, latarnie, balustrada
      for (const y of [3, 13, 23, 33]) palm(27, y, 0, 4);
      for (const y of [8, 18, 28, 38]) lamp(28, y, 0);
      for (let y = 0; y < 40; y += 2) set(29, y, 1, 'trimW');
      light({ x: 23, y: 31, z: 3, r: 9, c: WARM, p: 0.9 });
    });
  }

  /* ---------- ruch ---------- */
  const sea = (x: number, y: number) => x >= SEA && x < N && y >= 0 && y < N && !(x <= 118 && y >= 59 && y <= 62);
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u), z = ground(x, y) + 1;
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // wagonik kolejki po południowym zboczu
    const fu = (t * 1.6) % 40, cx = Math.round(fu < 20 ? 76 + fu : 116 - fu);
    for (let k = 0; k < 3; k++) { const x = cx - k; if (x < 76 || x > 95) continue; for (const y of [30, 31]) { const z = lev(x, y) + 1; o.push(x, y, z, M.cRed, x, y, z + 1, k === 1 ? M.tramWin : M.cRed, x, y, z + 2, M.tramRoof); } }
    // samochód na wiadukcie
    const cu = (t * 7) % 150, cy = Math.round(cu < 75 ? 60 + cu * 0.8 : 120 - (cu - 75) * 0.8), lane = cu < 75 ? 21 : 22;
    for (let k = 0; k < 2; k++) { const y = cy + k; if (y >= 58 && y < N) o.push(lane, y, DECK + 1, cu < 75 ? M.cBlue : M.cWhite); }
    // łodzie rybackie i mewy nad Lido
    for (let i = 0; i < 2; i++) {
      const a = t * 0.1 + i * 2.7, x = Math.round(114 + Math.cos(a) * 3), y = Math.round(28 + i * 60 + Math.sin(a) * 12);
      for (let j = 0; j < 3; j++) if (sea(x, y + j)) { o.push(x, y + j, 0, i ? M.boatG : M.boatB); if (j === 1) o.push(x, y + j, 1, M.boatW); }
    }
    for (let i = 0; i < 7; i++) {
      const a = t * (0.4 + i * 0.07) + i * 1.9, rr = 5 + (i % 4) * 4, x = Math.round(108 + Math.cos(a) * rr), y = Math.round(20 + i * 14 + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 8 + (i % 3) * 3 + Math.round(Math.sin(t * 1.5 + i) * 2), M.pig2);
    }
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // Reggio: prom przez Cieśninę
    const rx = SLOT[2], ry = SLOT[1], u = (t * 2.2) % 80, fy = Math.round(u < 40 ? u : 80 - u) - 2;
    for (let j = 0; j < 8; j++) for (const dx of [35, 36]) { const y = fy + j; if (y < 0 || y > 39) continue; o.push(rx + dx, ry + y, 0, M.boatW, rx + dx, ry + y, 1, j % 3 ? M.tramWin : M.boatW); if (j >= 2 && j <= 5 && dx === 35) o.push(rx + dx, ry + y, 2, j === 3 ? M.boatR : M.boatW); }
    // Pizzo i Tropea: łódki na Morzu Tyrreńskim
    for (const [px, py, yy, ph] of [[SLOT[1], SLOT[2], 36, 0], [SLOT[2], SLOT[2], 38, 9]]) {
      const v = (t * 1.3 + ph) % 44, bx = Math.round(v < 22 ? 2 + v : 46 - v);
      for (let i = 0; i < 3; i++) { const x = bx + i; if (x < 0 || x > 22) continue; o.push(px + x, py + yy, 0, i === 1 ? M.boatW : M.boatB); if (i === 1) o.push(px + x, py + yy, 1, M.cYel); }
    }
  }

  buildGround(); buildBridge(); buildTown(); buildDuomo(); buildFood(); buildSlopes(); buildLido(); buildPeople();
  buildSila(); buildRossano(); buildPizzo(); buildTropea(); buildReggio();
  return { actors, plotActors };
}

const WIKI = 'https://it.wikipedia.org/wiki/';
export const CATANZARO: City = {
  id: 'catanzaro', name: 'Catanzaro', label: 'CATANZARO',
  lede: 'Catanzaro is called the city between two seas. The old town sits on a high ridge: a concrete arch bridge crosses the gorge to the west, and the slope runs down to the Lido on the Ionian Sea. On the square at the edge are an osteria with a pot of morzello, a salumeria with soppressata and strings of chilli, and a bakery with pitta ’mpigliata. Around it: the Sila plateau with caciocavallo to the north, the liquorice works of Rossano beyond it on the Ionian coast, Pizzo and its tartufo on the Tyrrhenian coast, Tropea’s red onions and the ’nduja of Spilinga further down that coast, and the bergamot groves of Reggio at the tip of the peninsula.',
  alt: 'Isometric pixel-art model of Catanzaro: a town of cream and ochre houses with tiled roofs on a high plateau, a white cathedral with a grey dome and a bell tower, and a pale concrete bridge with one big arch over a green gorge with a stream. In front, a terraced slope with olive trees and a red funicular car leads down to a row of pastel houses, a promenade with palms, a beach with umbrellas, a wooden pier and the blue sea. On the square at the edge of the plateau are a copper pot of red stew over a fire, a rail hung with dark red salami and bright red chilli strings, and a bakery under a striped awning. Around the town are five small plots: a mountain plateau with dark pines, a lake, cows and a stone hut with pale yellow cheeses hanging in a row; a brick works with a tall chimney among rows of green shrubs, with black paste in copper pots; a cliff-top square with an ice-cream shop, a stone castle with round towers and the sea below; fields of red onions, a hut with red sausages and chillies hanging outside, tall houses on a cliff above a white beach and a rock with a small church in the sea; and a grove of small trees with yellow-green fruit beside a seafront with palms and a ferry.',
  dishes: ['morzello', 'soppressata-di-calabria', 'pitta-mpigliata', 'caciocavallo-silano', 'liquirizia-di-calabria', 'tartufo-di-pizzo', 'cipolla-tropea', 'nduja', 'fileja', 'bergamotto'],
  // Tylko miejsca związane z jedzeniem. Wiadukt, katedra, kolejka, Lido i zamek w Pizzo są scenografią bez tagów.
  tags: [
    { id: 'osteria', name: 'Osteria · morzello', text: 'An osteria on the square, with a big pot over the fire. Morzello is a spicy stew of veal tripe and offal with tomato, chilli, oregano and bay.', dishes: ['morzello'], more: [
      ['In bread', 'It can come on a plate, but by tradition it is served inside a pitta, the local loaf known as “a ruota di carro”, the cartwheel.'],
      ['Morning snack', 'From about 1800 to about 1970 it was the mid-morning snack of labourers and workers.'],
      ['The name', 'From the dialect “morzha morzha”: cut into small pieces.']],
      src: [['Wikipedia (it): Morzello', WIKI + 'Morzello']] },
    { id: 'salumeria', name: 'Salumeria · soppressata', text: 'A cured-meat shop on the square. Soppressate hang on a rail outside, between strings of dried chilli.', dishes: ['soppressata-di-calabria'], more: [
      ['The meat', 'The best parts of the pig’s leg, minced and cleaned of sinew, seasoned with salt and hot red chilli. In the south of the region it is salt and black pepper instead.'],
      ['Pressed', 'In the north of Calabria the salami are laid under weights, which gives them their flattened shape, and then aged, often for five to six months. The PDO rules ask for at least 45 days.'],
      ['The label', 'A PDO since 1998 (Regulation (EC) No 134/98).']],
      src: [['PDO specification', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/b%252Fc%252F4%252FD.273e0cbe8041f47e5a2e/P/BLOB%3AID%3D3339/E/pdf?mode=download'], ['Wikipedia (it): Soppressata di Calabria', WIKI + 'Soppressata_di_Calabria']] },
    { id: 'forno', name: 'Forno · pitta ’mpigliata', text: 'A bakery with pitta ’mpigliata on the counter: a flat, round pastry of durum wheat dough, olive oil, walnuts and raisins. It is common all over the Sila area, north of the city.', dishes: ['pitta-mpigliata'], more: [
      ['On paper', 'A notarial deed from San Giovanni in Fiore, dated 1728, already mentions it.'],
      ['When', 'It was made above all for weddings, and it is a typical Christmas sweet.']],
      src: [['Wikipedia (it): Pitta ’mpigliata', WIKI + 'Pitta_%27mpigliata']] },
    { id: 'sila', name: 'Sila · caciocavallo', text: 'North of Catanzaro, on the Sila plateau: pines, a lake, cows on the pasture and a stone dairy hut with caciocavallo hanging on a rail.', dishes: ['caciocavallo-silano'], more: [
      ['The shape', 'The cheese is said to look like a horse’s head, and the strings it hangs by like reins. One weighs between 1 and 2.5 kg.'],
      ['The label', 'Caciocavallo Silano has been a PDO since 1996 (Regulation (EC) No 1263/96). It is made in Calabria, Basilicata, Molise, Puglia and Campania; the original comes from the Sila.']],
      src: [['Wikipedia (it): Caciocavallo silano', WIKI + 'Caciocavallo_silano']] },
    { id: 'rossano', name: 'Rossano · liquorice', text: 'Beyond the Sila, at Rossano on the Ionian coast: rows of liquorice shrubs and a concio, a liquorice works with a brick chimney. In the yard are bundles of roots and pots of black extract.', dishes: ['liquirizia-di-calabria'], more: [
      ['The extract', 'The roots are cut and crushed, then boiled in hot water. The juice is clarified and boiled again until it is a dense black paste.'],
      ['The plant', 'Glycyrrhiza glabra of the Cordara variety, both cultivated and growing wild.'],
      ['The conci', 'Large works, called conci locally, are recorded in 1875. In Rossano, sources attest the founding of the Amarelli family’s concio in 1731; a liquorice museum opened there in 2001.'],
      ['The label', 'Liquirizia di Calabria has been a PDO since 2011.']],
      src: [['Wikipedia (it): Liquirizia di Calabria', WIKI + 'Liquirizia_di_Calabria'], ['Wikipedia (it): Amarelli', WIKI + 'Amarelli']] },
    { id: 'pizzo', name: 'Pizzo · tartufo', text: 'On the Tyrrhenian coast: the cliff-top square of Pizzo, with an ice-cream shop and tables. Tartufo is a ball of hazelnut ice cream with a heart of melted dark chocolate, dusted with cocoa.', dishes: ['tartufo-di-pizzo'], more: [
      ['Who', 'Giuseppe De Maria, known as “Don Pippo”, a young pastry cook from Messina, at the Gran Bar Excelsior, later renamed Gelateria Dante.'],
      ['When', 'In its present form it was born around 1952, by pure chance.']],
      src: [['Wikipedia (it): Tartufo di Pizzo', WIKI + 'Tartufo_di_Pizzo']] },
    { id: 'tropea', name: 'Tropea · red onion', text: 'Further down the Tyrrhenian coast: fields of red onions, a stall with onion braids, and Tropea’s tall houses on the cliff above a white beach.', dishes: ['cipolla-tropea'], more: [
      ['Where', 'Mostly between Briatico and Capo Vaticano. The wider growing area runs along the coast from Nicotera to Campora San Giovanni.'],
      ['The label', 'Cipolla Rossa di Tropea Calabria has been a PGI since 2008.']],
      src: [['Wikipedia (it): Cipolla rossa di Tropea Calabria', WIKI + 'Cipolla_rossa_di_Tropea_Calabria']] },
    { id: 'spilinga', name: 'Spilinga · ’nduja', text: 'Just inland from Tropea, the village where ’nduja comes from: a smokehouse with ’nduja and strings of chilli hanging outside, and a table of hand-rolled fileja.', dishes: ['nduja', 'fileja'], more: [
      ['’Nduja', 'Minced fatty cuts of pork with hot Calabrian chilli, about 70% meat to 30% chilli, stuffed into a casing and then smoked.'],
      ['The festival', 'Since 1975 Spilinga has held its ’nduja festival every year on 8 August.'],
      ['Fileja', 'A pasta from the province of Vibo Valentia: a strip of dough twisted around a thin rod called a “virgula”. It is often dressed with a ’nduja sauce.']],
      src: [['Wikipedia (it): ’Nduja', WIKI + '%27Nduja'], ['Wikipedia (it): Fileja', WIKI + 'Fileja']] },
    { id: 'reggio', name: 'Reggio · bergamot', text: 'At the tip of the peninsula, on the Strait of Messina: groves of bergamot, a small distillery with crates of fruit and a copper still, and the seafront with palms.', dishes: ['bergamotto'], more: [
      ['Where', 'Along the coastal strip of the province of Reggio Calabria.'],
      ['The label', 'The essential oil, Bergamotto di Reggio Calabria, has been a PDO since 2001 (Regulation (EC) No 509/2001).']],
      src: [['Wikipedia (it): Bergamotto di Reggio Calabria – Olio essenziale', WIKI + 'Bergamotto_di_Reggio_Calabria_-_Olio_essenziale']] },
  ],
  build,
};
