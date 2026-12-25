// Perugia, „Umbria od Trasimeno po Vettore”: plansza Umbrii (PLAN-ROZWOJU §21 i §28).
// Osie: +x to zachód, +y to północ (`north: [0, 1]`), więc widz stoi na północnym zachodzie i patrzy na południowy wschód,
// tam gdzie leży prawie cała kuchnia Umbrii (kierunki policzone ze współrzędnych gmin): Asyż 105°, Spoleto 146°,
// Norcia 122°, Castelluccio 115°, a za widzem po prawej Trasimeno (−86°).
// Działki w siatce 3×3: (2, 1) zachód: Trasimeno i Castiglione del Lago; (0, 1) wschód: Asyż pod Monte Subasio;
// (0, 0) południowy wschód: Spoleto z Rocca Albornoziana i Ponte delle Torri. Dalej w tym samym kierunku (pola poza siatką,
// World.field, współrzędne ujemne dzięki `world.pad`): Norcia na płaskowyżu Santa Scolastica, a za nią na wschód Piano Grande
// z Castelluccio i masywem Monte Vettore. Odległości są ściśnięte, kierunki zachowane (zasady: docs/ZASADY-PLANSZ.md).
// Wysokości pól na jednej skali: 1 voxel ≈ 35 m ponad 300 m n.p.m. (Norcia 604 m → 9, Piano Grande 1350 m → 30,
// Castelluccio 1452 m → 33, Cima del Redentore 2448 m → 61, Monte Vettore 2476 m → 62). Wzgórze Perugii i góry na działkach
// mają wysokość umowną. Umowne są też: kształty, odległości, układ ulic, stragany, ludzie, owce, łodzie i kolejność straganów.
// Kafel główny: akropol na wzgórzu, Corso Vannucci z północy na południe, na północnym końcu Piazza IV Novembre z Fontana
// Maggiore i Palazzo dei Priori (schody wachlarzowe, gryf i lew), na plac wychodzą cukiernia z torcolo i stragan z testo;
// na zboczu dzwonnica San Pietro; na równinie przed miastem jarmark z porchettą; Tybr wzdłuż wschodniej krawędzi.
import { COATS, M, h3 } from '../materials';
import { N, SLOT, type City, type CityActors, type Mat, type World } from '../engine';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
const inRect = (x: number, y: number, r: number[], m = 0) => x >= r[0] - m && x <= r[1] + m && y >= r[2] - m && y <= r[3] + m;
/** poziom równiny, środek, promień i wysokość wzgórza (wydłużonego z północy na południe), poziom placu na szczycie */
const PL = 2, HC = [58, 60], HR = 46, HH = 14, TOP = PL + HH;
const HK = 1 / (0.5 + 0.5 * Math.cos((Math.PI * 13) / HR));
const hill = (x: number, y: number) => { const d = Math.hypot(x - HC[0], (y - HC[1]) / 1.5) / HR; return d >= 1 ? 0 : Math.min(HH, HH * HK * (0.5 + 0.5 * Math.cos(Math.PI * d))); };
/** Tybr wzdłuż wschodniej krawędzi kafla (małe x) */
const river = (x: number) => x >= 2 && x <= 5;
/** wyrównane na poziomie szczytu: Piazza IV Novembre i Corso Vannucci */
const PIAZ = [48, 72, 76, 88], CORSO = [55, 62, 40, 76];
const PRIORI = [45, 53, 58, 75], PAST = [63, 70, 64, 74];
/** jarmark z porchettą na równinie przed miastem (północny zachód) */
const FAIR = [88, 114, 92, 116];
const flat = (x: number, y: number) => inRect(x, y, PIAZ) || inRect(x, y, CORSO) || inRect(x, y, PRIORI) || inRect(x, y, PAST);

function lev(x: number, y: number) {
  if (river(x)) return PL - 1;
  if (flat(x, y)) return TOP;
  return PL + 2 * Math.round(hill(x, y) / 2);
}

/* pola poza siatką: róg i rozmiar w układzie SLOT (współrzędne ujemne leżą w dopłacie `world.pad`) */
const NOR = [-50, 0, 40, 40], CAS = [-130, 12, 76, 64];
/** Piano Grande: równina na 30 (elipsa), dookoła grzbiety, od wschodu (małe x) masyw Vettore (62) z Cima del Redentore (61);
 *  ku brzegom pola teren opada do 12, żeby góry stały na bloku, a nie na walcu. Castelluccio na wzgórzu od zachodu (33–34). */
const casE = (x: number, y: number) => ((x - 47) / 23) ** 2 + ((y - 32) / 25) ** 2;
const vettore = (x: number, y: number) => Math.max(bump(x, y, 18, 27, 21, 32), bump(x, y, 22, 42, 17, 31), bump(x, y, 12, 12, 13, 15), bump(x, y, 30, 54, 12, 12));
function casH(x: number, y: number) {
  if (x < 0 || y < 0 || x >= CAS[2] || y >= CAS[3]) return -1;
  const e = casE(x, y);
  // grzbiety niższe od strony widza (duże x i duże y), żeby równina była widać
  const front = Math.min(1, 0.3 + (CAS[2] - 1 - x) / 20) * Math.min(1, 0.3 + (CAS[3] - 1 - y) / 20);
  const rim = e > 1 ? Math.min(11, (e - 1) * 14) * (0.7 + 0.6 * h3(x >> 2, y >> 2, 3)) * front : 0;
  let h = 30 + Math.max(rim, vettore(x, y), bump(x, y, 66, 34, 9, 4));
  const d = Math.min(x, y, CAS[2] - 1 - x, CAS[3] - 1 - y), t = Math.min(1, d / 7);
  h = 8 + (h - 8) * (0.75 + 0.25 * t);
  return Math.round(h);
}

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, bulb, seed, rnd, person, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], FIRE = [1, 0.62, 0.3];

  function house(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall?: Mat; g?: (x: number, y: number) => number; lit?: boolean }) {
    const g = o.g ?? lev;
    let lo = 999, hi = -99;
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) { const L = g(x, y); lo = Math.min(lo, L); hi = Math.max(hi, L); }
    const top = hi + o.h, wall = o.wall ?? (['pgSt', 'pgSt2', 'pgSt3', 'pgSt'] as Mat[])[(rnd() * 4) | 0];
    const dX = rnd() < 0.5, dPos = dX ? o.y0 + 1 + ((rnd() * Math.max(1, o.y1 - o.y0 - 1)) | 0) : o.x0 + 1 + ((rnd() * Math.max(1, o.x1 - o.x0 - 1)) | 0);
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
      const gz = g(x, y), fx = x === o.x1, fy = y === o.y1;
      for (let z = lo + 1; z <= top; z++) {
        let m: Mat = wall;
        if ((dX && fx && y === dPos) || (!dX && fy && x === dPos)) { if (z === gz + 1 || z === gz + 2) m = 'door'; }
        else if ((fx || fy) && z > gz + 1 && (z - hi) % 3 === 2 && z < top && (fx ? y - o.y0 : x - o.x0) % 2 === 1) m = h3(x, y, z) < 0.35 ? 'winL' : 'winD';
        set(x, y, z, m);
      }
      const d = Math.min(x - o.x0, o.x1 - x, y - o.y0, o.y1 - y) + 1;
      for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, top + k, (x + y + k) & 1 ? 'terra' : 'terra2');
      if (d === 1) set(x, y, top + 1, 'terra2');
    }
    if (o.lit) { const lx = dX ? o.x1 + 1 : dPos, ly = dX ? dPos : o.y1 + 1; light({ x: lx + 0.5, y: ly + 0.5, z: g(Math.min(lx, o.x1), Math.min(ly, o.y1)) + 2, r: 7, c: WARM, p: 0.7 }); }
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
  /** jodła: wąska, stożkowa */
  const fir = (x: number, y: number, z: number) => { set(x, y, z + 1, 'trunk'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, z + 2, 'pgFir'); set(x, y, z + 3, 'pgFir2'); set(x, y, z + 4, 'pgFir'); };
  const sheep = (x: number, y: number, z: number, ax: 'x' | 'y' = 'x') => {
    const [dx, dy] = ax === 'x' ? [1, 0] : [0, 1];
    set(x, y, z + 1, 'mtSheep'); set(x + dx, y + dy, z + 1, 'mtSheep'); set(x + 2 * dx, y + 2 * dy, z + 1, 'mtGoat');
  };
  const dog = (x: number, y: number, z: number) => { set(x, y, z + 1, 'cbDog'); set(x + 1, y, z + 1, 'cbDog'); set(x + 1, y, z + 2, 'cbDog'); };
  const free = (x: number, y: number, z: number) => !get(x, y, z) && !get(x + 1, y, z) && !get(x, y + 1, z) && !get(x - 1, y, z) && !get(x, y - 1, z);
  /** teren pola ponad z = 0 (w lokalnych współrzędnych pola wx × wy; na krawędziach przekrój ziemi i skały) */
  const raise = (wx: number, wy: number, H: (x: number, y: number) => number, top: (x: number, y: number, h: number) => Mat) => {
    for (let y = 0; y < wy; y++) for (let x = 0; x < wx; x++) {
      const h = H(x, y); if (h <= 0) continue;
      const cut = x === 0 || y === 0 || x === wx - 1 || y === wy - 1 || H(x + 1, y) < 0 || H(x - 1, y) < 0 || H(x, y + 1) < 0 || H(x, y - 1) < 0;
      for (let z = 1; z < h; z++) { const k = h3(x, y, z); set(x, y, z, cut ? (z >= h - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z >> 1) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.55 ? 'rock' : 'rock2'); }
      set(x, y, h, top(x, y, h));
    }
  };
  /** torcolo: pierścień 3×3 z dziurką, złota skórka, kilka zielonych kropek cedratu */
  const torcolo = (x: number, y: number, z: number) => { for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if (dx !== 1 || dy !== 1) set(x + dx, y + dy, z, (dx + dy * 3 + x) % 4 === 0 ? 'pgCand' : (dx + dy) % 2 ? 'pgTor' : 'pgTor2'); };

  /* ---------- teren kafla głównego ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const L = lev(x, y), n = h3(x, y, 7), hl = hill(x, y);
      let top: Mat;
      if (river(x)) top = n < 0.5 ? 'water' : 'water2';
      else if (inRect(x, y, PIAZ)) top = (x + y) % 4 === 0 ? 'paveL' : n < 0.5 ? 'pgSt3' : 'pgPink';
      else if (flat(x, y)) top = n < 0.5 ? 'gran1' : 'gran2';
      else if (inRect(x, y, FAIR)) top = n < 0.4 ? 'aia' : n < 0.8 ? 'gran1' : 'gran2';
      else if (hl >= 1.5) top = n < 0.5 ? 'side1' : n < 0.8 ? 'side2' : 'pgSt2';
      else top = (Math.floor(x / 10) + Math.floor(y / 13)) % 3 === 0 && x > 8 ? (n < 0.5 ? 'stubble' : 'stubble2') : grass(x, y);
      const cut = x === 0 || y === 0 || x === N - 1 || y === N - 1;
      for (let z = 0; z < L; z++) {
        const k = h3(x, y, z);
        set(x, y, z, cut ? (z >= L - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : flat(x, y) && z > PL + 2 * Math.round(hill(x, y) / 2) ? (h3(x, y, z) < 0.5 ? 'pgSt2' : 'pgSt') : k < 0.55 ? 'rock' : 'rock2');
      }
      set(x, y, L, top);
      w.strata(x, y);
    }
  }

  /* ---------- akropol: domy na zboczach, Palazzo dei Priori, Fontana Maggiore, dzwonnica San Pietro ---------- */
  function buildTown() {
    seed(1278);
    for (let gx = 8; gx < N - 3; gx += 6) for (let gy = 4; gy < N - 3; gy += 6) {
      const x0 = gx + ((rnd() * 2) | 0), y0 = gy + ((rnd() * 2) | 0), x1 = x0 + 3 + ((rnd() * 2) | 0), y1 = y0 + 3 + ((rnd() * 2) | 0);
      const cs = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
      if (!cs.every(([x, y]) => hill(x, y) >= 2 && !inRect(x, y, PIAZ, 2) && !inRect(x, y, CORSO, 1) && !inRect(x, y, PRIORI, 1) && !inRect(x, y, PAST, 1) && !inRect(x, y, [21, 27, 27, 33], 1))) continue;
      if (rnd() < 0.08) continue;
      house({ x0, x1, y0, y1, h: 4 + ((rnd() * 3) | 0), lit: rnd() < 0.5 });
    }
    // domy wzdłuż Corso Vannucci (od zachodu niskie, żeby nie zasłaniały ulicy)
    for (let y = 42; y <= 62; y += 7) { house({ x0: 63, x1: 68, y0: y, y1: y + 5, h: 6, lit: true }); house({ x0: 48, x1: 53, y0: y - 1, y1: y + 4, h: 8, lit: true }); }
    // Palazzo dei Priori: gotycki, z gwelfowymi blankami, fasada od placu (+y) ze schodami wachlarzowymi, na niej gryf i lew
    const [X0, X1, Y0, Y1] = PRIORI, PH = 13;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const e = x === X1 || y === Y1;
      for (let z = TOP + 1; z <= TOP + PH; z++) {
        let m: Mat = h3(x, y, z) < 0.5 ? 'pgSt' : 'pgPink';
        if (e && (z - TOP) % 4 === 3 && (x + y) % 2 === 0) m = 'winD';
        if (y === Y1 && x >= 48 && x <= 50 && z <= TOP + 3) m = 'door';
        set(x, y, z, m);
      }
      if ((x === X0 || x === X1 || y === Y0 || y === Y1) && (x + y) % 2 === 0) set(x, y, TOP + PH + 1, 'pgSt');
    }
    for (const [dy, x0, x1] of [[1, 47, 51], [2, 46, 52], [3, 45, 53]] as number[][]) for (let x = x0; x <= x1; x++) for (let z = TOP + 1; z <= TOP + 4 - dy; z++) set(x, Y1 + dy, z, 'pgSt3');
    set(52, Y1 + 1, TOP + 5, 'bronze'); set(52, Y1 + 1, TOP + 6, 'bronze'); set(46, Y1 + 1, TOP + 5, 'bronze'); set(46, Y1 + 1, TOP + 6, 'gold');
    light({ x: 49, y: Y1 + 3, z: TOP + 4, r: 12, c: [1, 0.9, 0.7], p: 0.6 });
    // Fontana Maggiore: dwie koncentryczne wieloboczne misy z kamienia i marmuru, na nich brązowa czasza z figurami
    const fx = 55, fy = 83;
    disc(fx, fy, 3.6, TOP + 1, TOP + 2, (x, y, z) => (Math.hypot(x - fx, y - fy) > 2.8 || z === TOP + 1 ? ((x + y) % 2 ? 'pgPink' : 'pgSt3') : 'water'));
    disc(fx, fy, 2.2, TOP + 3, TOP + 4, (x, y, z) => (Math.hypot(x - fx, y - fy) > 1.4 || z === TOP + 3 ? ((x + y + z) % 2 ? 'pgSt3' : 'pgPink') : 'water'));
    B(fx, fx, fy, fy, TOP + 5, TOP + 6, 'bronze'); disc(fx, fy, 1.2, TOP + 7, TOP + 7, 'bronze'); B(fx, fx, fy, fy, TOP + 8, TOP + 9, 'bronze');
    light({ x: fx, y: fy, z: TOP + 4, r: 10, c: [0.85, 0.9, 1], p: 0.6 });
    // dzwonnica San Pietro, najwyższa budowla miasta, na południowo-wschodnim zboczu
    { const z0 = lev(24, 30); B(22, 26, 28, 32, z0 + 1, z0 + 2, 'pgSt2'); B(23, 25, 29, 31, z0 + 3, z0 + 26, (x, y, z) => ((x === 25 || y === 31) && z >= z0 + 20 && z <= z0 + 22 && (x + y) % 2 === 0 ? 'slit' : 'pgSt'));
      B(23, 25, 29, 31, z0 + 27, z0 + 27, 'pgSt3'); set(24, 30, z0 + 28, 'pgSt3'); set(24, 30, z0 + 29, 'pgSt3'); set(24, 30, z0 + 30, 'pgSt3'); }
  }

  /* ---------- na placu: cukiernia z torcolo i stragan z testo ---------- */
  function buildPiazza() {
    tag(T.forno);
    seed(1305);
    house({ x0: PAST[0], x1: PAST[1], y0: PAST[2], y1: PAST[3], h: 8, wall: 'pgSt3', lit: true });
    for (let x = PAST[0] + 1; x < PAST[1]; x++) set(x, PAST[3] + 1, TOP + 5, x % 2 ? 'awnR' : 'awnW');
    B(PAST[0], PAST[1], 76, 78, TOP + 1, TOP + 1, 'wood2');
    for (const x of [PAST[0], PAST[0] + 4]) torcolo(x, 76, TOP + 2);
    torcolo(PAST[0] + 2, 76, TOP + 3);
    person(PAST[0] + 1, 80, TOP + 1, 'cPink'); person(PAST[1], 80, TOP + 1);
    light({ x: 66, y: 77, z: TOP + 3, r: 10, c: WARM, p: 0.95 });

    tag(T.testo);
    // palenisko z trzema testi na żarze, na nich placki; obok deska z przekrojonymi tortami z wędliną
    B(64, 70, 82, 84, TOP + 1, TOP + 1, (x, y) => (h3(x, y, 1) < 0.5 ? 'stoneG' : 'wallS'));
    B(64, 70, 82, 84, TOP + 2, TOP + 2, (x, y) => (y === 83 ? 'fire' : 'stoneG'));
    for (const cx of [65, 67.5, 70]) disc(cx, 83, 1.2, TOP + 3, TOP + 3, (x, y) => (Math.hypot(x - cx, y - 83) > 0.8 ? 'pgTesto' : 'pgTorta'));
    B(64, 70, 86, 87, TOP + 1, TOP + 1, 'wood');
    for (let x = 64; x <= 70; x += 2) { set(x, 86, TOP + 2, 'pgTorta2'); set(x, 87, TOP + 2, 'pgTorta'); set(x + 1, 86, TOP + 2, 'pgProsc2'); }
    chimney(67, 83, TOP + 4, true);
    person(63, 83, TOP + 1, 'cWhite'); person(67, 88, TOP + 1, 'cBlue'); person(71, 88, TOP + 1);
    light({ x: 67, y: 83, z: TOP + 3, r: 11, c: FIRE, p: 1 });
    tag(0);
  }

  /* ---------- jarmark z porchettą na równinie: cały pieczony prosiak na ladzie, krojenie, kolejka, lampki ---------- */
  function buildFair() {
    tag(T.porchetta);
    seed(1540);
    const [X0, X1, Y0, Y1] = FAIR;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) set(x, y, PL, h3(x, y, 7) < 0.4 ? 'aia' : h3(x, y, 7) < 0.8 ? 'gran1' : 'gran2');
    // stragan z porchettą: lada, na niej prosiak (ciemna skórka), z boku plastry (różowe mięso, biały tłuszcz)
    B(98, 101, 98, 110, PL + 1, PL + 2, 'wood2');
    B(99, 100, 99, 107, PL + 3, PL + 3, 'pgPork'); B(99, 100, 100, 106, PL + 4, PL + 4, 'pgPork'); set(99, 108, PL + 3, 'pgPork'); set(100, 108, PL + 3, 'pgPork2');
    for (let y = 108; y <= 109; y++) set(101, y, PL + 3, 'pgPork2'); set(98, 109, PL + 3, 'cbCas2');
    for (const y of [97, 111]) B(102, 102, y, y, PL + 1, PL + 7, 'wood2');
    for (let y = 97; y <= 111; y++) set(102, y, PL + 7, y % 2 ? 'awnR' : 'awnW');
    person(97, 103, PL + 1, 'cWhite');
    for (const [x, y] of [[104, 100], [105, 103], [104, 106], [106, 108]]) person(x, y, PL + 1, COATS[(x + y) % COATS.length]);
    // inne stragany jarmarku
    for (const [x0, y0, m] of [[90, 94, 'awnB'], [90, 104, 'awnG'], [108, 94, 'awnB']] as [number, number, Mat][]) {
      B(x0, x0 + 3, y0, y0 + 5, PL + 1, PL + 1, 'wood'); for (let y = y0; y <= y0 + 5; y++) set(x0 + 1, y, PL + 2, (['cbCac', 'baLoaf', 'tomR', 'wineR'] as Mat[])[(y + x0) % 4]);
      for (const y of [y0, y0 + 5]) B(x0 + 3, x0 + 3, y, y, PL + 1, PL + 5, 'wood2'); B(x0 + 3, x0 + 3, y0, y0 + 5, PL + 5, PL + 5, m);
    }
    for (let k = 0; k <= 24; k += 3) { bulb(88 + k, 92, PL + 6); bulb(114, 92 + k, PL + 6); }
    light({ x: 100, y: 104, z: PL + 4, r: 14, c: WARM, p: 1 });
    tag(0);
  }

  function buildFields() {
    seed(1416);
    for (let i = 0; i < 300; i++) {
      const x = 7 + ((rnd() * (N - 9)) | 0), y = 2 + ((rnd() * (N - 4)) | 0), z = lev(x, y);
      if (hill(x, y) >= 2 || inRect(x, y, FAIR, 2) || flat(x, y)) continue;
      if (!free(x, y, z + 1) || !free(x, y, z + 2)) continue;
      if (rnd() < 0.55) tree(x, y, z, rnd() < 0.4, rnd() < 0.5 ? ['olive1', 'olive2', 'olive1'] : ['tree1', 'tree3', 'tree2']);
    }
    for (let y = 4; y < N - 2; y += 5) tree(6, y, lev(6, y), true, ['pop1', 'pop2', 'pop1']);
  }

  /* ---------- Trasimeno (działka (2, 1), zachód): jezioro z trzema wyspami, Castiglione del Lago na cyplu od zachodu, fagiolina ---------- */
  function buildTrasimeno() {
    const cape = (x: number, y: number) => x >= 19 && x <= 31 && y >= 15 && y <= 25 && !(x <= 21 && (y <= 16 || y >= 24));
    const lake = (x: number, y: number) => x <= 26 + Math.round(2 * Math.sin(y / 5)) && !cape(x, y);
    const isl = (x: number, y: number) => ((x - 6) / 4.5) ** 2 + ((y - 8) / 3) ** 2 <= 1 || ((x - 9) / 3) ** 2 + ((y - 31) / 2.5) ** 2 <= 1 || ((x - 16) / 1.6) ** 2 + ((y - 35) / 1.2) ** 2 <= 1;
    const H = (x: number, y: number) => (cape(x, y) ? 3 : lake(x, y) ? (isl(x, y) ? 1 : 0) : 1 + Math.round(bump(x, y, 38, 6, 10, 2)));
    plot(2, 1, T.trasimeno, (x, y) => (lake(x, y) && !isl(x, y) ? (h3(x, y, 1) < 0.5 ? 'water' : 'water2') : grass(x, y)), () => {
      raise(40, 40, H, (x, y) => (cape(x, y) ? ((x + y) % 3 ? 'side1' : 'side2') : isl(x, y) ? grass(x, y) : x >= 30 && y >= 26 ? ((x % 2) ? 'pgBeanL' : 'soil') : grass(x, y)));
      // Castiglione del Lago: domy na cyplu, od strony jeziora (małe x) Rocca del Leone na planie pięciokąta
      seed(1247);
      for (const [x0, x1, y0, y1] of [[26, 29, 16, 19], [26, 29, 21, 24], [30, 31, 17, 23]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      const P5 = [[20, 17], [24, 15], [25, 20], [24, 25], [20, 23]];
      for (let k = 0; k < 5; k++) {
        const [ax, ay] = P5[k], [bx, by] = P5[(k + 1) % 5], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
        for (let s = 0; s <= n; s++) { const x = Math.round(ax + ((bx - ax) * s) / n), y = Math.round(ay + ((by - ay) * s) / n); B(x, x, y, y, 4, 8, h3(x, y, 1) < 0.5 ? 'pgSt' : 'pgSt2'); if ((x + y) % 2) set(x, y, 9, 'pgSt'); }
        B(ax, ax, ay, ay, 4, 11, 'pgSt2');
      }
      // wyspy: na Maggiore kilka domów, na Polvese drzewa
      for (const [x0, x1, y0, y1] of [[8, 10, 30, 32]]) house({ x0, x1, y0, y1, h: 3, g: H, lit: true });
      for (const [x, y] of [[5, 8], [8, 9], [4, 7]]) tree(x, y, 1, true);
      // fagiolina: zagony na lądzie od zachodu, worki z ziarnem, rolnicy
      for (const [x, y] of [[33, 30], [37, 34], [35, 37]]) person(x, y, 2, 'cGreen');
      B(31, 32, 27, 28, 2, 2, 'wood2'); B(31, 32, 27, 28, 3, 3, (x, y) => ((x + y) % 2 ? 'pgBean' : 'baTar'));
      for (const [x, y] of [[33, 8], [36, 14]]) tree(x, y, H(x, y), false, ['olive1', 'olive2', 'olive1']);
      // łodzie rybaków
      for (const [x, y, m] of [[14, 20, 'boatB'], [12, 14, 'boatW']] as [number, number, Mat][]) { B(x, x + 1, y, y + 2, 1, 1, m); set(x, y + 1, 2, 'boatW'); }
    });
  }

  /* ---------- Asyż (działka (0, 1), wschód): miasto na północno-zachodnim zboczu Monte Subasio, bazylika, piekarnia z rocciatą ---------- */
  function buildAssisi() {
    const H = (x: number, y: number) => 1 + Math.round(bump(x, y, 0, 10, 30, 22) + bump(x, y, 8, 30, 16, 6));
    plot(0, 1, T.assisi, (x, y) => grass(x, y), () => {
      raise(40, 40, H, (x, y, h) => (h >= 15 ? (h3(x, y, 1) < 0.5 ? 'mtScrub' : 'rock') : h >= 4 && x + y > 22 ? ((x + y) % 3 ? 'side1' : 'side2') : grass(x, y)));
      seed(1182);
      for (const [x0, x1, y0, y1] of [[14, 17, 14, 17], [19, 22, 18, 21], [14, 17, 20, 23], [10, 13, 24, 27], [16, 19, 25, 28], [21, 24, 23, 26], [12, 15, 30, 33]]) house({ x0, x1, y0, y1, h: 4, g: H, wall: (['pgSt2', 'pgSt3', 'pgSt'] as Mat[])[(rnd() * 3) | 0], lit: true });
      // bazylika San Francesco na zachodnim końcu miasta: dwa kościoły jeden nad drugim, przed nimi łuki
      { const z0 = H(30, 14) + 1;
        for (let y = 10; y <= 18; y++) for (let x = 26; x <= 37; x++) for (let z = Math.min(H(x, y) + 1, z0); z <= z0 + 12; z++) {
          let m: Mat = 'pgSt3';
          if (z <= z0 + 4 && (y === 18 || x === 37) && (x + y) % 2 === 0 && z >= z0 + 1) m = 'winD';
          if (x === 37 && y >= 13 && y <= 15 && z >= z0 + 6 && z <= z0 + 8) m = y === 14 && z === z0 + 7 ? 'glassR' : 'pgSt3';
          set(x, y, z, m);
        }
        for (let y = 10; y <= 18; y++) for (let x = 26; x <= 37; x++) { const k = Math.min(y - 10, 18 - y); for (let z = 1; z <= Math.min(k + 1, 3); z++) set(x, y, z0 + 12 + z, (x + z) & 1 ? 'terra' : 'terra2'); }
        B(24, 26, 16, 18, z0, z0 + 16, 'pgSt3'); B(24, 26, 16, 18, z0 + 17, z0 + 17, 'terra'); }
      // piekarnia: lada z rocciatami (spiralne zawijańce, czerwone od alchermesu)
      tag(T.assisi);
      const Z = H(30, 33);
      house({ x0: 24, x1: 29, y0: 30, y1: 36, h: 5, g: () => Z, wall: 'pgSt3', lit: true });
      B(31, 34, 30, 36, Z + 1, Z + 1, 'wood2');
      for (const [x, y] of [[31, 30], [33, 30], [31, 33], [33, 33]]) { B(x, x + 1, y, y + 1, Z + 2, Z + 2, (a, b) => ((a + b) % 2 ? 'pgRoc' : 'pgRoc2')); set(x, y, Z + 3, 'pgRoc'); }
      set(32, 36, Z + 2, 'pgRoc2'); set(33, 36, Z + 2, 'pgRoc');
      person(30, 34, Z + 1, 'cWhite'); person(36, 31, Z + 1, 'cBlue'); person(36, 34, Z + 1, 'cRed');
      light({ x: 32, y: 33, z: Z + 3, r: 9, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Spoleto (działka (0, 0), południowy wschód): Rocca na colle Sant'Elia, wąwóz i Ponte delle Torri, trattoria ---------- */
  // Wąwóz biegnie wzdłuż przekątnej x = y, most w poprzek (wzdłuż x + y = 40), żeby był widoczny z boku.
  function buildSpoleto() {
    const s = (x: number, y: number) => x - y;
    const H = (x: number, y: number) => { const d = s(x, y); return d > 6 ? 4 + Math.round(bump(x, y, 30, 8, 16, 8)) : d < -6 ? 4 + Math.round(bump(x, y, 6, 32, 18, 12)) : Math.max(1, Math.round(4 - (6 - Math.abs(d)) * 0.6)); };
    plot(0, 0, T.spoleto, (x, y) => grass(x, y), () => {
      raise(40, 40, H, (x, y, h) => (Math.abs(s(x, y)) <= 1 ? 'water' : s(x, y) < -6 ? (h3(x, y, 1) < 0.5 ? 'tree2' : 'pop2') : h >= 9 ? ((x + y) % 3 ? 'side1' : 'side2') : grass(x, y)));
      // Rocca Albornoziana: prostokąt z dwoma dziedzińcami i sześcioma wieżami
      const Zr = H(30, 8);
      for (let y = 3; y <= 13; y++) for (let x = 24; x <= 37; x++) {
        const wall = x === 24 || x === 37 || y === 3 || y === 13 || x === 30;
        if (!wall) { set(x, y, Zr + 1, 'gran1'); continue; }
        for (let z = H(x, y) + 1; z <= Zr + 7; z++) set(x, y, z, z === Zr + 5 && (x + y) % 4 === 0 ? 'slit' : h3(x, y, z) < 0.5 ? 'pgSt' : 'pgSt2');
        if ((x + y) % 2 === 0) set(x, y, Zr + 8, 'pgSt');
      }
      for (const [x, y] of [[24, 3], [37, 3], [24, 13], [37, 13], [30, 3], [30, 13]]) { B(x, x + 1, y, y + 1, H(x, y) + 1, Zr + 10, 'pgSt2'); set(x, y, Zr + 11, 'pgSt2'); }
      // Ponte delle Torri: dziewięć łuków nad wąwozem
      const Zb = 13;
      for (let k = -8; k <= 8; k++) {
        const x = 20 + k, y = 20 - k;
        set(x, y, Zb, 'pgSt2'); if (k & 1) set(x, y, Zb + 1, 'pgSt');
        const pier = (k + 8) % 2 === 0;
        for (let z = H(x, y) + 1; z < Zb; z++) if (pier || z >= Zb - 2) set(x, y, z, h3(x, y, z) < 0.5 ? 'pgSt' : 'pgSt2');
      }
      // trattoria na zboczu pod twierdzą: rożen z gołębiami nad żarem, pod nim brytfanna (leccarda) na sos; stół ze strangozzi z czarną truflą
      tag(T.spoleto);
      const Z = H(33, 24);
      house({ x0: 34, x1: 39, y0: 18, y1: 25, h: 5, g: () => Z, wall: 'pgSt3', lit: true });
      B(28, 32, 26, 28, Z + 1, Z + 1, (x, y) => (y === 27 && x > 28 && x < 32 ? 'fire' : 'stoneG'));
      B(29, 31, 27, 27, Z + 2, Z + 2, 'iron');
      for (const y of [26, 28]) B(28, 28, y, y, Z + 2, Z + 4, 'iron'), B(32, 32, y, y, Z + 2, Z + 4, 'iron');
      B(28, 32, 27, 27, Z + 4, Z + 4, 'iron');
      for (const x of [29, 31]) { set(x, 27, Z + 4, 'pgPig'); set(x, 26, Z + 4, 'pgPig'); set(x, 27, Z + 5, 'pgPig'); }
      B(30, 37, 30, 33, Z + 1, Z + 1, 'wood');
      for (let x = 30; x <= 36; x += 2) { set(x, 31, Z + 2, 'pgStr'); set(x + 1, 31, Z + 2, 'pgStr'); set(x, 32, Z + 2, 'pgStr'); set(x + 1, 32, Z + 3, 'pgTruf'); }
      person(27, 27, Z + 1, 'cWhite'); for (const x of [31, 35]) person(x, 34, Z + 1); person(38, 31, Z + 1, 'cRed');
      light({ x: 30, y: 27, z: Z + 3, r: 10, c: FIRE, p: 1 });
    });
  }

  /* ---------- Norcia (pole poza siatką): miasto w murach na północnym skraju płaskowyżu Santa Scolastica (z = 9), norcineria ---------- */
  function buildNorcia() {
    const Z = 9;
    const H = (x: number, y: number) => (x < 0 || y < 0 || x >= 40 || y >= 40 ? -1 : Z);
    w.field(NOR[0], NOR[1], NOR[2], NOR[3], T.norcia, () => 'soil', () => {
      raise(40, 40, H, (x, y) => (y >= 20 ? (h3(x, y, 2) < 0.5 ? 'gran1' : 'gran2') : (Math.floor(x / 7) + Math.floor(y / 6)) % 3 === 0 ? 'stubble' : grass(x, y)));
      // mury dookoła starego miasta
      for (let y = 20; y <= 39; y++) for (let x = 3; x <= 36; x++) {
        const e = x === 3 || x === 36 || y === 20 || y === 39; if (!e) continue;
        if (y === 20 && x >= 19 && x <= 20) continue;
        B(x, x, y, y, Z + 1, Z + 4, h3(x, y, 1) < 0.5 ? 'pgSt' : 'pgSt2'); if ((x + y) % 2) set(x, y, Z + 5, 'pgSt');
      }
      seed(1006);
      for (const [x0, x1, y0, y1] of [[5, 9, 22, 26], [5, 9, 29, 33], [5, 9, 35, 38], [11, 15, 35, 38], [26, 30, 35, 38], [26, 30, 22, 26], [11, 15, 22, 26]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      // bazylika San Benedetto z dzwonnicą przy placu
      B(16, 23, 31, 36, Z + 1, Z + 8, (x, y, z) => (x === 23 && y === 33 && z <= Z + 3 ? 'door' : x === 23 && y === 33 && z === Z + 6 ? 'glassR' : 'pgSt3'));
      for (let y = 31; y <= 36; y++) { const k = Math.min(y - 31, 36 - y); for (let z = 1; z <= Math.min(k + 1, 3); z++) B(16, 22, y, y, Z + 8 + z, Z + 8 + z, (z + y) & 1 ? 'terra' : 'terra2'); }
      B(16, 17, 36, 37, Z + 1, Z + 14, 'pgSt3'); set(16, 36, Z + 15, 'terra');
      // norcineria przy placu: lada z szynkami (gruszkowate), kiełbasami i czarnymi truflami; stół z pasta alla norcina
      B(26, 29, 28, 33, Z + 1, Z + 1, 'wood2');
      for (const y of [28, 31]) { B(26, 27, y, y + 1, Z + 2, Z + 2, 'pgProsc'); set(28, y, Z + 2, 'pgProsc'); set(26, y, Z + 3, 'pgProsc'); set(27, y + 1, Z + 3, 'pgProsc2'); }
      for (let y = 28; y <= 33; y++) set(29, y, Z + 2, y % 2 ? 'pgSaus' : 'pgTruf');
      B(31, 34, 28, 33, Z + 1, Z + 1, 'wood');
      for (const [x, y] of [[31, 28], [33, 28], [31, 31], [33, 31]]) { B(x, x + 1, y, y + 1, Z + 2, Z + 2, (a, b) => ((a + b) % 2 ? 'pgCream' : 'pgStr')); set(x, y, Z + 3, 'pgSaus'); set(x + 1, y + 1, Z + 3, 'pgTruf'); }
      person(25, 30, Z + 1, 'cWhite'); for (const [x, y] of [[35, 29], [35, 32], [30, 34]]) person(x, y, Z + 1);
      light({ x: 30, y: 31, z: Z + 3, r: 10, c: WARM, p: 0.95 });
      // na płaskowyżu: dęby, poszukiwacz trufli z psem
      seed(1016);
      for (let i = 0; i < 40; i++) { const x = 2 + ((rnd() * 36) | 0), y = 1 + ((rnd() * 16) | 0); if (free(x, y, Z + 1)) tree(x, y, Z, true, ['mtOak', 'mtOak2', 'mtOak']); }
      person(20, 8, Z + 1, 'cGreen'); dog(22, 9, Z); set(21, 7, Z + 1, 'pgTruf');
    });
  }

  /* ---------- Piano Grande i Castelluccio (pole poza siatką, dalej na wschód): równina w kwiatach i soczewicy, masyw Vettore ---------- */
  function buildCastelluccio() {
    const H = (x: number, y: number) => casH(x, y);
    // łaty kwitnącej równiny: soczewica, maki, chabry, margerytki, łąka
    const bloom = (x: number, y: number): Mat => {
      const k = h3(Math.floor(x / 6), Math.floor(y / 6), 11), n = h3(x, y, 12);
      if (k < 0.3) return x % 2 ? 'pgLent' : 'pgLent2';
      if (k < 0.48) return n < 0.6 ? 'pgPop' : 'pgMead';
      if (k < 0.62) return n < 0.55 ? 'pgCorn' : 'pgMead2';
      if (k < 0.76) return n < 0.5 ? 'pgDaisy' : n < 0.7 ? 'pgYel' : 'pgMead';
      return n < 0.5 ? 'pgMead' : 'pgMead2';
    };
    /** las w kształcie Italii: but z obcasem, na stoku obok Castelluccio (miejsce umowne) */
    const italy = (x: number, y: number) => { const u = x - 60, v = y - 44; return (u >= 0 && u <= 3 && v >= 6 && v <= 16) || (u >= -2 && u <= 1 && v >= 1 && v <= 7 && u + v >= 2) || (u >= 2 && u <= 4 && v >= 0 && v <= 2); };
    w.field(CAS[0], CAS[1], CAS[2], CAS[3], T.castelluccio, () => 'soil', () => {
      raise(CAS[2], CAS[3], H, (x, y, h) => (h >= 52 ? (h3(x, y, 1) < 0.5 ? 'alp1' : 'alp2') : h >= 40 ? (h3(x, y, 2) < 0.35 ? 'alp2' : h3(x, y, 2) < 0.7 ? 'mtScrub' : 'pgMead2') : h >= 32 || casE(x, y) > 1 ? (h3(x, y, 3) < 0.5 ? 'pgMead' : 'pgMead2') : bloom(x, y)));
      for (let y = 0; y < CAS[3]; y++) for (let x = 0; x < CAS[2]; x++) if (italy(x, y) && H(x, y) > 0) fir(x, y, H(x, y));
      // Castelluccio na wzgórzu nad równiną
      seed(1452);
      for (const [x0, x1, y0, y1] of [[61, 64, 30, 33], [66, 69, 30, 33], [62, 65, 35, 38], [67, 70, 35, 38], [71, 73, 32, 35]]) house({ x0, x1, y0, y1, h: 4, g: H, wall: (['pgSt', 'pgSt3'] as Mat[])[(rnd() * 2) | 0], lit: true });
      // droga z wioski w dół i ludzie na łące
      for (let k = 0; k < 22; k++) { const x = 60 - k, y = 34 - (k >> 2); set(x, y, H(x, y), 'aia'); }
      for (const [x, y] of [[44, 30], [40, 24], [52, 20], [46, 40]]) person(x, y, H(x, y) + 1, COATS[(x * 7 + y) % COATS.length]);
      seed(1961);
      for (let i = 0; i < 14; i++) { const x = 34 + ((rnd() * 22) | 0), y = 14 + ((rnd() * 30) | 0), z = H(x, y); if (z <= 30 && casE(x, y) < 0.8 && !get(x, y, z + 1) && !get(x + 1, y, z + 1) && !get(x + 2, y, z + 1)) sheep(x, y, z); }
    });
  }

  /* ---------- ruch ---------- */
  const WALK = [[58, 42, 58, 74, 1.4], [60, 44, 60, 74, 1.7], [50, 80, 50, 88, 1.1], [92, 113, 112, 113, 1.6], [112, 112, 112, 100, 1.5]];
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u), z = lev(x, y) + 1;
      if (get(x, y, z)) return;
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // łódź rybacka na Trasimeno
    const px = SLOT[2], py = SLOT[1], v = (t * 0.8) % 30, y = Math.round(4 + Math.abs(v - 15) * 1.6), x = 17;
    o.push(px + x, py + y, 1, M.boatG, px + x + 1, py + y, 1, M.boatG, px + x, py + y, 2, M.boatW);
  }

  buildGround(); buildTown(); buildPiazza(); buildFair(); buildFields();
  buildTrasimeno(); buildAssisi(); buildSpoleto(); buildNorcia(); buildCastelluccio();
  return { actors, plotActors };
}

const WIKI = 'https://it.wikipedia.org/wiki/';
export const PERUGIA: City = {
  id: 'perugia', name: 'Perugia', label: 'PERUGIA',
  lede: 'Perugia stands on its hills a short way from the Tiber, with the Fontana Maggiore and the Palazzo dei Priori at the top of the town. On the square: a pastry shop with torcolo and a stall cooking torta al testo, and at a fair below the town, porchetta. Around it, Umbria: the fagiolina of Lake Trasimeno, the rocciata of Assisi, palomba and strangozzi in Spoleto, the ham and the norcineria of Norcia, and above it the lentils of Castelluccio on the Piano Grande, under Monte Vettore.',
  alt: 'Isometric pixel-art model of Perugia: a town of pale stone houses with red-tiled roofs on a long hill, with a tall bell tower on its slope. At the top, a square with a round two-tier fountain topped with bronze, a crenellated palace with a fan-shaped stair, a pastry counter with ring cakes and a stall with round dark griddles on embers and flatbreads. On the plain in front, a fair with striped stalls and a counter with a whole roast pig. A river with poplars runs along the back. Around the town: a lake with three islands and a town on a promontory with a five-sided fortress, beside fields of beans; a town of pale stone on a mountain slope with a great church on arches and a counter of spiral pastries; a hill fortress with six towers above a gorge crossed by a tall bridge of arches, and a spit of birds over a fire beside a table of pasta with black truffle; a walled town on a plateau with a church and a counter of pear-shaped hams, sausages and truffles; and, high above, a wide plain patched red, blue, white and green with flowers and lentils, a hilltop village, a wood in the shape of Italy and a great bare mountain.',
  dishes: ['torcolo-di-san-costanzo', 'torta-al-testo', 'porchetta-umbra', 'fagiolina-del-trasimeno', 'rocciata', 'palomba-alla-ghiotta', 'strangozzi-al-tartufo', 'prosciutto-di-norcia', 'pasta-alla-norcina', 'lenticchie-castelluccio'],
  north: [0, 1],
  world: { pad: [130, 0], top: 150 },
  // Tylko miejsca związane z jedzeniem. Palazzo dei Priori, Fontana Maggiore, San Pietro, Rocca, Ponte delle Torri i bazyliki są scenografią.
  tags: [
    { id: 'forno', name: 'Pasticceria · torcolo', text: 'On Piazza IV Novembre, a pastry shop with torcolo di San Costanzo, a ring-shaped cake typical of Perugia, made with sugar, lard, candied citron, raisins, pine nuts and aniseed.', dishes: ['torcolo-di-san-costanzo'], more: [
      ['The feast', 'It is made for the feast of San Costanzo, on 29 January; today it is sold all year.'],
      ['The square', 'In the middle stands the Fontana Maggiore, two polygonal basins under a bronze cup, made between 1278 and 1280; on one side, the Palazzo dei Priori with its fan-shaped stair.']],
      src: [['Wikipedia (it): Torcolo di San Costanzo', WIKI + 'Torcolo_di_San_Costanzo'], ['Wikipedia (it): Fontana Maggiore', WIKI + 'Fontana_Maggiore'], ['Wikipedia (it): Palazzo dei Priori (Perugia)', WIKI + 'Palazzo_dei_Priori_(Perugia)']] },
    { id: 'testo', name: 'Torta al testo', text: 'Torta al testo, typical of the Perugia area: a dough of water, flour, bicarbonate and salt, cooked on the testo. It is filled with cured meats, cheese, greens or meat.', dishes: ['torta-al-testo'], more: [
      ['The testo', 'Today a cast-iron disc; originally it was made of heat-proof stone.'],
      ['Other names', 'Torta al testo around Perugia, Trasimeno and the middle Tiber valley, crescia around Gubbio and Gualdo, ciaccia in the upper Tiber valley.']],
      src: [['Wikipedia (it): Torta al testo', WIKI + 'Torta_al_testo'], ['Wikipedia (it): Cucina umbra', WIKI + 'Cucina_umbra']] },
    { id: 'porchetta', name: 'Fair · porchetta', text: 'A fair below the town, with a porchetta stall: a whole pig, emptied and boned, cooked on the spit or in the oven and seasoned. In Umbria it is flavoured with wild fennel.', dishes: ['porchetta-umbra'], more: [
      ['Where it is sold', 'Porchetta is traditionally sold by street sellers at fairs, markets and sagre.'],
      ['Where it was born', 'Still uncertain: in Umbria they say it was born in Norcia, while the people of Ariccia, in Lazio, claim the original recipe.'],
      ['Slow', 'Cooking takes five to eight hours.']],
      src: [['Wikipedia (it): Porchetta', WIKI + 'Porchetta']] },
    { id: 'trasimeno', name: 'Trasimeno · fagiolina', text: 'Lake Trasimeno, 128 km² and at most 7 metres deep, with three islands: Polvese, Maggiore and Minore. On its western shore, Castiglione del Lago stands on a limestone promontory, with the Rocca del Leone. The fagiolina del Trasimeno grown here is a Slow Food Presidium.', dishes: ['fagiolina-del-trasimeno'], more: [
      ['The fortress', 'The five-sided plan of the Rocca del Leone recalls the constellation of Leo.'],
      ['The islands', 'Isola Maggiore has about fifteen inhabitants.'],
      ['Lake fish', 'Eighteen species, among them pike, carp, tench and chub. Tegamaccio is a lake-fish soup cooked for hours in a terracotta pan.']],
      src: [['Wikipedia (it): Lago Trasimeno', WIKI + 'Lago_Trasimeno'], ['Wikipedia (it): Castiglione del Lago', WIKI + 'Castiglione_del_Lago'], ['Wikipedia (it): Cucina umbra', WIKI + 'Cucina_umbra']] },
    { id: 'assisi', name: 'Assisi · rocciata', text: 'Assisi lies on the north-western slope of Monte Subasio, with the Basilica of San Francesco. In a bakery, rocciata: a spiral roll of pastry filled with walnuts, sugar, olive oil and apples.', dishes: ['rocciata'], more: [
      ['Where', 'Today it is found mostly in Foligno, Spello and Assisi; around Spoleto it is called attorta and made only at Christmas.'],
      ['Red', 'Alchermes may be added.']],
      src: [['Wikipedia (it): Rocciata', WIKI + 'Rocciata'], ['Wikipedia (it): Assisi', WIKI + 'Assisi'], ['Wikipedia (it): Cucina umbra', WIKI + 'Cucina_umbra']] },
    { id: 'spoleto', name: 'Spoleto · palomba', text: 'Spoleto stands on the Colle Sant’Elia; on top, the Rocca Albornoziana with two courtyards and six towers, and across the gorge the Ponte delle Torri, nine arches 230 metres long. Palomba alla ghiotta is cooked in Spoleto and in Todi, and both call it their own: the pigeon is roasted on the spit over a pan that catches its juices, which are made into a sauce with its giblets.', dishes: ['palomba-alla-ghiotta', 'strangozzi-al-tartufo'], more: [
      ['Strangozzi', 'Long pasta with a rectangular section, about 3–4 mm wide and 30 cm long, without egg. From the Foligno and Spoleto areas.'],
      ['With truffle', 'They are served with the black truffle of Norcia.'],
      ['The bridge', 'An arched bridge 80 metres high, derived from an aqueduct; it was completed at the end of the 14th century, probably on the remains of a Roman structure.']],
      src: [['Wikipedia (it): Cucina umbra', WIKI + 'Cucina_umbra'], ['Umbria Tourism: Palomba alla ghiotta', 'https://www.umbriatourism.it/en/-/palomba-alla-ghiotta'], ['Wikipedia (it): Strangozzi', WIKI + 'Strangozzi'], ['Wikipedia (it): Spoleto', WIKI + 'Spoleto'], ['Wikipedia (it): Ponte delle Torri', WIKI + 'Ponte_delle_Torri']] },
    { id: 'norcia', name: 'Norcia · prosciutto', text: 'Norcia, at about 600 metres on the northern edge of the Santa Scolastica plateau, inside walls that still circle the old town almost intact. From its butchers comes the word norcineria, used in central Italy for a pork butcher’s shop. Prosciutto di Norcia IGP is pear-shaped, at least 8.5 kg, and aged at least twelve months.', dishes: ['prosciutto-di-norcia', 'pasta-alla-norcina'], more: [
      ['Norcini', 'The norcino is the pig butcher; the work is seasonal, from 30 November to 17 January.'],
      ['Pasta alla norcina', 'Penne or tagliatelle with cream and sausage, sometimes with fresh truffle and parmesan; in the old version, sheep’s ricotta instead of cream.'],
      ['Black truffle', 'Tuber melanosporum is also called tartufo nero di Norcia. It is found from December to March.'],
      ['2016', 'On 30 October 2016 an earthquake brought down the nave and bell tower of the Basilica of San Benedetto; it reopened on 31 October 2025.']],
      src: [['Wikipedia (it): Norcia', WIKI + 'Norcia'], ['Wikipedia (it): Prosciutto di Norcia', WIKI + 'Prosciutto_di_Norcia'], ['Wikipedia (it): Norcino', WIKI + 'Norcino'], ['Wikipedia (it): Cucina umbra', WIKI + 'Cucina_umbra'], ['Wikipedia (it): Tuber melanosporum', WIKI + 'Tuber_melanosporum']] },
    { id: 'castelluccio', name: 'Castelluccio · lentils', text: 'Castelluccio, at 1,452 metres on a hill above the Piani di Castelluccio, about 15 km² at 1,350 metres. To the east rises Monte Vettore, 2,476 metres, the highest of the Sibillini. Between late May and early July the plain flowers with poppies, cornflowers and daisies. The lentils of Castelluccio di Norcia are an IGP.', dishes: ['lenticchie-castelluccio'], more: [
      ['The wood', 'Near the plain grows a wood in the shape of Italy, planted in 1961.'],
      ['Lago di Pilato', 'On Monte Vettore lies Lago di Pilato, at 1,941 metres.'],
      ['How they are eaten', 'Stewed with tomato, above all at Christmas.'],
      ['2016', 'On 30 October 2016 the village was almost completely destroyed by an earthquake.']],
      src: [['Wikipedia (it): Castelluccio', WIKI + 'Castelluccio_(Norcia)'], ['Wikipedia (it): Lenticchia di Castelluccio di Norcia', WIKI + 'Lenticchia_di_Castelluccio_di_Norcia'], ['Wikipedia (it): Monte Vettore', WIKI + 'Monte_Vettore'], ['Wikipedia (it): Cucina umbra', WIKI + 'Cucina_umbra']] },
  ],
  build,
};
