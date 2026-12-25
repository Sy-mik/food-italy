// L'Aquila, „Gran Sasso i szafran”: plansza Abruzji (PLAN-ROZWOJU §21 i §27).
// Osie jak w Palermo: +x to północny wschód, +y to południowy wschód, więc widz stoi na wschodzie (`north: [1, -1]`).
// Prawie cała kuchnia Abruzji leży na wschód od L'Aquili (kierunki policzone ze współrzędnych gmin), więc działki zajmują przednie sloty:
// (2, 0) północ: jezioro Campotosto i Teramo (36°, dalej za Gran Sasso), (2, 1) północny wschód: Campo Imperatore,
// (2, 2) wschód: wybrzeże, Pescara i Vasto z trabocco, (1, 2) południowy wschód: Navelli i Sulmona. Wolne: tylne sloty.
// Kafel główny w osiach kafla (położenie ze współrzędnych z it.wikipedia): miasto na niskim wzgórzu (HC), rzeka Aterno wzdłuż krawędzi
// x = 0 (południowy zachód), przy niej Fontana delle 99 cannelle (na południowy zachód od centrum), Forte spagnolo na wschód od centrum
// (z przodu, w parku), bazylika Collemaggio na południowy wschód, poza miastem; z jej placu rusza tratturo L'Aquila–Foggia (w stronę +y).
import { COATS, M, h3 } from '../materials';
import { N, SLOT, type City, type CityActors, type Mat, type World } from '../engine';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
/** poziom równiny, środek, promień i wysokość wzgórza miasta */
const PL = 2, HC = [60, 46], HR = 50, HH = 6;
const HK = 1 / (0.5 + 0.5 * Math.cos((Math.PI * 10) / HR));
const hill = (x: number, y: number) => Math.min(HH, bump(x, y, HC[0], HC[1], HR, HH) * HK);
const inRect = (x: number, y: number, r: number[], m = 0) => x >= r[0] - m && x <= r[1] + m && y >= r[2] - m && y <= r[3] + m;
/** rzeka Aterno: pas x w [2, 6] */
const river = (x: number) => x >= 2 && x <= 6;
/** plac przed trattorią (taras na stoku) i jego poziom */
const PIAZ = [74, 88, 26, 46], PZ = PL + 4;
const TRAT = [66, 73, 29, 43];
/** Fontana delle 99 cannelle przy rzece */
const FONT = [9, 24, 56, 74];
/** Forte spagnolo: kwadrat, w narożach lancetowate bastiony skierowane na cztery strony świata (osie kafla są obrócone o 45°) */
const FX0 = 86, FX1 = 102, FY0 = 80, FY1 = 96;
function fort(x: number, y: number, m = 0) {
  if (x >= FX0 - m && x <= FX1 + m && y >= FY0 - m && y <= FY1 + m) return true;
  for (const [cx, cy, sx, sy] of [[FX0, FY0, -1, -1], [FX1, FY0, 1, -1], [FX0, FY1, -1, 1], [FX1, FY1, 1, 1]]) {
    const u = (x - cx) * sx, v = (y - cy) * sy, a = (u + v) / 2, b = (u - v) / 2;
    if (a >= -3 && a <= 6 + m && Math.abs(b) <= Math.min(3 + m, 0.8 * (6 + m - a))) return true;
  }
  return false;
}
const bridge = (x: number, y: number) => x > FX1 && y >= 87 && y <= 89;
/** głęboka, szeroka fosa, nigdy niewypełniona wodą */
const moat = (x: number, y: number) => fort(x, y, 3) && !fort(x, y) && !bridge(x, y);
/** bazylika Collemaggio (fasada od +x), plac przed nią, pas tratturo w stronę +y */
const COLL = [38, 54, 100, 110], SAGR = [55, 70, 98, 108], TRB = [56, 72, 109, 119];
/** pola uprawne w kotlinie, poza miastem: prostokąty [x0, x1, y0, y1] */
const FARM = [[74, 117, 2, 18], [106, 117, 22, 70], [10, 34, 92, 117], [10, 20, 2, 40]];
const farm = (x: number, y: number) => FARM.some((r) => inRect(x, y, r)) && hill(x, y) < 0.6;

/** wysokość terenu kafla głównego */
function lev(x: number, y: number) {
  if (river(x)) return PL - 1;
  if (inRect(x, y, PIAZ)) return PZ;
  if (moat(x, y)) return PL - 2;
  return PL + 2 * Math.round(hill(x, y) / 2);
}

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, seed, rnd, person, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], FIRE = [1, 0.62, 0.3];

  /** dom z kamienia: od najniższego do najwyższego pola terenu pod nim, okna i drzwi na ścianach +x i +y, dach z dachówki */
  function house(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall?: Mat; g?: (x: number, y: number) => number; lit?: boolean }) {
    const g = o.g ?? lev;
    let lo = 99, hi = -1;
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) { const L = g(x, y); lo = Math.min(lo, L); hi = Math.max(hi, L); }
    const top = hi + o.h, wall = o.wall ?? (['aqSt', 'aqSt2', 'aqSt3', 'aqSt'] as Mat[])[(rnd() * 4) | 0];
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
  const lamp = (x: number, y: number, z: number) => { B(x, x, y, y, z + 1, z + 3, 'iron'); set(x, y, z + 4, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: z + 4, r: 12, c: WARM, p: 0.9 }); };
  /** owca na polu (x, y): dwa voxele tułowia wzdłuż `ax`, ciemna głowa */
  const sheep = (x: number, y: number, z: number, ax: 'x' | 'y' = 'x') => {
    const [dx, dy] = ax === 'x' ? [1, 0] : [0, 1];
    set(x, y, z + 1, 'mtSheep'); set(x + dx, y + dy, z + 1, 'mtSheep'); set(x + 2 * dx, y + 2 * dy, z + 1, 'mtGoat');
  };
  const dog = (x: number, y: number, z: number) => { set(x, y, z + 1, 'cbDog'); set(x + 1, y, z + 1, 'cbDog'); set(x + 1, y, z + 2, 'cbDog'); };
  const free = (x: number, y: number, z: number) => !get(x, y, z) && !get(x + 1, y, z) && !get(x, y + 1, z) && !get(x - 1, y, z) && !get(x, y - 1, z);
  /** teren działki ponad z = 0 (na krawędzi działki przekrój ziemi) */
  const raise = (H: (x: number, y: number) => number, top: (x: number, y: number, h: number) => Mat) => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const h = H(x, y); if (h <= 0) continue;
      const cut = x === 0 || y === 0 || x === 39 || y === 39;
      for (let z = 0; z < h; z++) { const k = h3(x, y, z); set(x, y, z, cut ? (z >= h - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.55 ? 'soil' : 'soil2'); }
      set(x, y, h, top(x, y, h));
    }
  };
  /** salceson na sznurku pod belką: od góry sznurek, potem jajowaty kształt dwa voxele grube (wzdłuż −x) */
  const hang = (x: number, y: number, z: number, a: Mat, b: Mat) => { set(x, y, z, 'rope'); set(x, y, z - 1, b); set(x, y, z - 2, a); set(x, y, z - 3, a); set(x - 1, y, z - 2, a); set(x - 1, y, z - 3, b); set(x, y, z - 4, b); };

  /* ---------- teren ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const L = lev(x, y), n = h3(x, y, 7), hl = hill(x, y);
      let top: Mat;
      if (river(x)) top = n < 0.5 ? 'water' : 'water2';
      else if (inRect(x, y, PIAZ)) top = (x + 2 * y) % 7 === 0 ? 'paveL' : n < 0.5 ? 'gran1' : 'gran2';
      else if (inRect(x, y, SAGR)) top = (x + y) % 2 ? 'aqSt' : 'aqSt2';
      else if (inRect(x, y, TRB)) top = n < 0.08 ? 'flowW' : n < 0.55 ? 'cbTr' : 'cbTr2';
      else if (inRect(x, y, FONT)) top = (x + y) % 2 ? 'aqSt' : 'aqPk';
      else if (moat(x, y)) top = n < 0.5 ? 'grass2' : 'grass3';
      else if (bridge(x, y) && fort(x, y, 3)) top = 'aqFor';
      else if (hl >= 1) top = n < 0.5 ? 'side1' : n < 0.8 ? 'side2' : 'aqSt2';
      else if (farm(x, y)) { const k = (Math.floor(x / 9) * 7 + Math.floor(y / 11) * 3) % 4; top = k === 0 ? (n < 0.5 ? 'stubble' : 'stubble2') : k === 1 ? ((x + y) % 3 === 0 ? 'soil2' : 'soil') : k === 2 ? ((x - y) % 3 === 0 ? 'grass3' : 'riceG1') : grass(x, y); }
      else top = grass(x, y);
      const cut = x === 0 || y === 0 || x === N - 1 || y === N - 1;
      for (let z = 0; z < L; z++) {
        const k = h3(x, y, z);
        set(x, y, z, cut ? (z >= L - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.55 ? 'rock' : 'rock2');
      }
      set(x, y, L, top);
      w.strata(x, y);
    }
  }

  /* ---------- Forte spagnolo: kwadrat z czterema lancetowatymi bastionami, sucha fosa, most murowany od +x, park dookoła ---------- */
  function buildForte() {
    const FH = 7;
    const stone = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.5 ? 'aqFor' : 'aqFor2');
    for (let y = FY0 - 9; y <= FY1 + 9; y++) for (let x = FX0 - 9; x <= FX1 + 9; x++) {
      if (!fort(x, y)) continue;
      const inner = x >= FX0 + 3 && x <= FX1 - 3 && y >= FY0 + 3 && y <= FY1 - 3;
      if (inner) { set(x, y, PL, (x + y) % 3 ? 'gran1' : 'gran2'); continue; }
      const edge = !fort(x + 1, y) || !fort(x, y + 1) || !fort(x - 1, y) || !fort(x, y - 1);
      // fosa sięga PL - 2: mur od dna fosy
      for (let z = PL - 1; z <= PL + FH; z++) {
        let m: Mat = stone(x, y, z);
        if (x >= FX1 - 2 && x <= FX1 && y >= 87 && y <= 89 && z >= PL + 1 && z <= PL + 3) m = 'door';
        else if (edge && z === PL + 4 && (x + y) % 5 === 0) m = 'slit';
        set(x, y, z, m);
      }
      if (edge && (x + y) % 2 === 0) set(x, y, PL + FH + 1, stone(x, y, 1));
    }
    // most przez fosę
    for (let x = FX1 + 1; x <= FX1 + 4; x++) for (let y = 87; y <= 89; y++) { set(x, y, PL - 1, 'aqFor2'); set(x, y, PL, 'aqFor'); }
    for (let x = FX1 + 1; x <= FX1 + 4; x++) { set(x, 86, PL + 1, 'aqFor2'); set(x, 90, PL + 1, 'aqFor2'); }
    light({ x: FX1 + 3, y: 88, z: PL + 3, r: 10, c: WARM, p: 0.6 });
    // park dookoła
    seed(1534);
    for (let i = 0; i < 600; i++) {
      const x = FX0 - 14 + ((rnd() * 46) | 0), y = FY0 - 14 + ((rnd() * 46) | 0);
      if (x < 0 || y < 0 || x >= N || y >= N || fort(x, y, 4) || bridge(x, y) || hill(x, y) >= 0.6 || inRect(x, y, SAGR, 3) || inRect(x, y, TRB, 2)) continue;
      const z = lev(x, y);
      if (!free(x, y, z + 1) || !free(x, y, z + 2)) continue;
      if (rnd() < 0.7) tree(x, y, z, rnd() < 0.5, rnd() < 0.3 ? ['mtOak', 'mtOak2', 'mtOak'] : ['tree1', 'tree3', 'tree2']);
    }
  }

  /* ---------- Fontana delle 99 cannelle: plac prawie w całości otoczony murem z białego i różowego kamienia, maski z wodą, korytka ---------- */
  function buildFontana() {
    const [X0, X1, Y0, Y1] = FONT;
    const chk = (y: number, z: number, x = 0): Mat => ((y + z + x) % 2 ? 'aqSt' : 'aqPk');
    // mur tylny (od rzeki) i ukośny mur boczny (plan trapezu); od przodu niski murek, żeby było widać wnętrze
    for (let y = Y0; y <= Y1; y++) for (let z = PL + 1; z <= PL + 5; z++) set(X0, y, z, z === PL + 2 && y % 2 === 0 ? 'aqMask' : chk(y, z));
    const yS = (x: number) => Y0 + Math.floor((x - X0) * 0.3);
    for (let x = X0; x <= X1; x++) for (let z = PL + 1; z <= PL + 4; z++) set(x, yS(x), z, z === PL + 2 && x % 2 === 1 ? 'aqMask' : chk(x, z));
    for (let x = X0; x <= X1; x++) set(x, Y1, PL + 1, chk(x, 1));
    // korytka z wodą wzdłuż murów, pod maskami
    for (let y = Y0 + 1; y < Y1; y++) set(X0 + 1, y, PL + 1, y % 2 === 0 ? 'water' : 'water2');
    for (let x = X0 + 1; x <= X1; x++) set(x, yS(x) + 1, PL + 1, x % 2 ? 'water' : 'water2');
    for (let y = Y0 + 1; y < Y1; y++) set(X0 + 2, y, PL + 1, 'aqSt2');
    person(18, 66, PL + 1, 'cBlue'); person(20, 70, PL + 1, 'cRed');
    light({ x: X0 + 4, y: (Y0 + Y1) / 2, z: PL + 3, r: 12, c: [0.85, 0.9, 1], p: 0.6 });
  }

  /* ---------- miasto na wzgórzu: domy z jasnego kamienia, dzwonnica w środku ---------- */
  function buildTown() {
    seed(1254);
    for (let gx = 8; gx < N - 3; gx += 6) for (let gy = 8; gy < N - 3; gy += 6) {
      const x0 = gx + ((rnd() * 2) | 0), y0 = gy + ((rnd() * 2) | 0), x1 = x0 + 3 + ((rnd() * 2) | 0), y1 = y0 + 3 + ((rnd() * 2) | 0);
      const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
      if (!corners.every(([x, y]) => hill(x, y) >= 1 && !inRect(x, y, PIAZ, 2) && !inRect(x, y, TRAT, 1) && !inRect(x, y, FONT, 2) && !inRect(x, y, [51, 57, 47, 53], 1) && !fort(x, y, 6))) continue;
      if (rnd() < 0.08) continue;
      house({ x0, x1, y0, y1, h: 4 + ((rnd() * 3) | 0), lit: rnd() < 0.5 });
    }
    // dzwonnica przy placu w środku miasta
    const z0 = lev(54, 50);
    B(52, 56, 48, 52, z0, z0, (x, y) => ((x + y) % 2 ? 'gran1' : 'gran2'));
    B(53, 55, 49, 51, z0 + 1, z0 + 14, (x, y, z) => ((x === 55 || y === 51) && z >= z0 + 11 && z <= z0 + 12 && (x + y) % 2 === 0 ? 'slit' : 'aqSt'));
    B(53, 55, 49, 51, z0 + 15, z0 + 15, 'terra'); set(54, 50, z0 + 16, 'terra2');
    for (const [x, y] of [[40, 30], [62, 66], [34, 58]]) if (!get(x, y, lev(x, y) + 1)) lamp(x, y, lev(x, y));
  }

  /* ---------- trattoria na tarasie: stół z chitarrą i makaronem, stoły z talerzami, gliniany tegame z pallotte ---------- */
  function buildTrattoria() {
    tag(T.trattoria);
    seed(1272);
    for (let y = PIAZ[2]; y <= PIAZ[3]; y++) for (let x = PIAZ[0]; x <= PIAZ[1]; x++) set(x, y, PZ, (x + 2 * y) % 7 === 0 ? 'paveL' : h3(x, y, 7) < 0.5 ? 'gran1' : 'gran2');
    house({ ...{ x0: TRAT[0], x1: TRAT[1], y0: TRAT[2], y1: TRAT[3] }, h: 7, wall: 'aqSt', lit: true });
    for (let y = TRAT[2] + 1; y < TRAT[3]; y++) set(TRAT[1] + 1, y, PZ + 5, y % 2 ? 'awnG' : 'awnW');
    // chitarra: rama na stole, struny (żelazo) na przemian z pociętym makaronem; obok gniazda makaronu
    // stół z dala od ściany domu; duża rama (6×4) z bokami o voxel wyżej, w środku struny na przemian z pociętym makaronem
    B(76, 81, 31, 38, PZ + 1, PZ + 1, 'wood');
    B(76, 81, 31, 34, PZ + 2, PZ + 2, (x, y) => (x === 76 || x === 81 || y === 31 || y === 34 ? 'wood2' : x % 2 ? 'aqChi' : 'iron'));
    for (const [x, y] of [[76, 31], [81, 31], [76, 34], [81, 34]]) set(x, y, PZ + 3, 'wood2');
    B(76, 79, 36, 37, PZ + 2, PZ + 2, (x, y) => ((x + y) % 3 ? 'aqChi' : 'aqScr2')); set(77, 36, PZ + 3, 'aqChi'); set(78, 37, PZ + 3, 'aqChi');
    B(80, 81, 36, 38, PZ + 2, PZ + 2, 'semola'); B(80, 81, 38, 38, PZ + 2, PZ + 2, 'wood2');
    person(75, 33, PZ + 1, 'cWhite'); person(75, 37, PZ + 1, 'cWhite');
    // stoły: talerze maccheroni alla chitarra z sosem i pallottine
    for (const [x, y] of [[83, 27], [86, 31], [84, 35], [86, 41]]) {
      B(x, x + 2, y, y + 2, PZ + 1, PZ + 1, 'wood');
      B(x, x + 1, y, y + 1, PZ + 2, PZ + 2, (a, b) => ((a + b) % 2 ? 'aqChi' : 'cbRag'));
      set(x, y, PZ + 3, 'aqPall'); set(x + 1, y + 1, PZ + 3, 'aqChi');
      set(x + 2, y + 2, PZ + 2, 'wineR');
      person(x - 1, y + 1, PZ + 1);
    }
    // tegame z terakoty z pallotte cacio e ova w sosie pomidorowym
    B(78, 81, 40, 44, PZ + 1, PZ + 1, 'wood');
    disc(79.5, 42, 1.8, PZ + 2, PZ + 2, (x, y) => (Math.hypot(x - 79.5, y - 42) > 1.2 ? 'cocci1' : 'cbRag'));
    for (const [x, y] of [[79, 41], [80, 42], [79, 43]]) set(x, y, PZ + 3, 'aqPal');
    person(83, 42, PZ + 1, 'cRed'); person(77, 45, PZ + 1, 'cBlue');
    light({ x: 80, y: 36, z: PZ + 4, r: 13, c: WARM, p: 0.95 });
    tag(0);
  }

  /* ---------- bazylika Collemaggio z fasadą w biało-różową szachownicę i trzema rozetami; z placu rusza tratturo ze stadem ---------- */
  function buildCollemaggio() {
    tag(T.tratturo);
    const [X0, X1, Y0, Y1] = COLL;
    // nawa z dwuspadowym dachem
    for (let y = Y0 + 1; y <= Y1 - 1; y++) for (let x = X0; x <= X1 - 2; x++) {
      for (let z = PL + 1; z <= PL + 8; z++) set(x, y, z, (y === Y1 - 1) && z === PL + 6 && x % 3 === 0 ? 'slit' : 'aqSt2');
      const k = Math.min(y - Y0 - 1, Y1 - 1 - y);
      for (let z = 1; z <= Math.min(k + 1, 4); z++) set(x, y, PL + 8 + z, (x + z) & 1 ? 'terra' : 'terra2');
    }
    // fasada: prostokątna ściana z płaskim zwieńczeniem
    for (let y = Y0; y <= Y1; y++) for (let x = X1 - 1; x <= X1; x++) for (let z = PL + 1; z <= PL + 13; z++) {
      let m: Mat = (y + z) % 2 ? 'aqSt' : 'aqPk';
      if (x === X1 && Math.abs(y - 105) <= 1 && z <= PL + 4) m = 'door';
      else if (x === X1 && (y === 102 || y === 108) && z <= PL + 3) m = 'door';
      set(x, y, z, m);
    }
    for (let y = Y0; y <= Y1; y++) set(X1, y, PL + 13, 'aqSt3');
    for (const [cy, cz] of [[102, PL + 8], [105, PL + 9], [108, PL + 8]]) {
      for (const [dy, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) set(X1, cy + dy, cz + dz, 'glassR');
      set(X1, cy, cz, 'gold');
    }
    light({ x: X1 + 3, y: 105, z: PL + 6, r: 13, c: [1, 0.9, 0.7], p: 0.6 });
    // plac przed bazyliką i pas tratturo w stronę południowego wschodu
    for (let y = SAGR[2]; y <= SAGR[3]; y++) for (let x = SAGR[0]; x <= SAGR[1]; x++) set(x, y, PL, (x + y) % 2 ? 'aqSt' : 'aqSt2');
    for (let y = TRB[2]; y <= TRB[3]; y++) for (let x = TRB[0]; x <= TRB[1]; x++) set(x, y, PL, h3(x, y, 7) < 0.08 ? 'flowW' : h3(x, y, 7) < 0.55 ? 'cbTr' : 'cbTr2');
    seed(1294);
    for (let i = 0; i < 60; i++) {
      const x = 58 + ((rnd() * 13) | 0), y = 99 + ((rnd() * 6) | 0);
      if (get(x, y, PL + 1) || get(x, y + 1, PL + 1) || get(x, y + 2, PL + 1) || get(x + 1, y, PL + 1) || get(x - 1, y, PL + 1)) continue;
      sheep(x, y, PL, 'y');
    }
    person(62, 99, PL + 1, 'cGreen'); B(63, 63, 99, 99, PL + 1, PL + 4, 'wood2'); dog(66, 100, PL);
    // kamienne słupki na skraju pasa
    for (let y = TRB[2]; y <= TRB[3]; y += 5) { B(TRB[0] - 1, TRB[0] - 1, y, y, PL + 1, PL + 2, 'stoneG'); B(TRB[1] + 1, TRB[1] + 1, y, y, PL + 1, PL + 2, 'stoneG'); }
    tag(0);
  }

  function buildFields() {
    seed(1703);
    for (let i = 0; i < 160; i++) {
      const x = 8 + ((rnd() * (N - 10)) | 0), y = 2 + ((rnd() * (N - 4)) | 0), z = lev(x, y);
      if (hill(x, y) >= 0.6 || farm(x, y) || fort(x, y, 5) || bridge(x, y) || inRect(x, y, FONT, 2) || inRect(x, y, COLL, 2) || inRect(x, y, SAGR, 2) || inRect(x, y, TRB, 2) || inRect(x, y, PIAZ, 2)) continue;
      if (!free(x, y, z + 1) || !free(x, y, z + 2)) continue;
      if (rnd() < 0.5) tree(x, y, z, rnd() < 0.5);
    }
    // nad rzeką topole
    for (let y = 4; y < N - 2; y += 5) if (!inRect(7, y, FONT, 1)) tree(8, y, lev(8, y), true, ['pop1', 'pop2', 'pop1']);
  }

  /* ---------- Campotosto i Teramo (działka (2, 0), północ) ---------- */
  // Jezioro na płaskowyżu (z = 3), zapora od wschodu (w stronę rosnącego x + y). Teramo niżej, przy przednim brzegu (duże y),
  // między rzeką Vezzola (pas y 23–25) a Tordino (x 38–39), które się tu łączą.
  function buildCampotosto() {
    const ell = (x: number, y: number) => ((x - 15) / 12) ** 2 + ((y - 11) / 9.5) ** 2;
    const lake = (x: number, y: number) => ell(x, y) <= 1 && x + y <= 37;
    const dam = (x: number, y: number) => ell(x, y) <= 1.25 && x + y >= 38 && x + y <= 39;
    const water = (x: number, y: number) => (y >= 23 && y <= 25) || (x >= 38 && y >= 26);
    const H = (x: number, y: number) => (water(x, y) ? 0 : y >= 26 ? 1 : lake(x, y) ? 2 : 3 + Math.round(bump(x, y, 37, 2, 8, 4)));
    plot(2, 0, T.campotosto, (x, y) => (water(x, y) ? (h3(x, y, 1) < 0.5 ? 'water' : 'water2') : grass(x, y)), () => {
      raise(H, (x, y, h) => (lake(x, y) ? (h3(x, y, 2) < 0.5 ? 'water' : 'water2') : y >= 26 ? (x === 23 || x === 28 || y === 32 || inRect(x, y, [28, 36, 30, 36]) ? 'paveL' : grass(x, y)) : ell(x, y) <= 1.3 ? 'paveL' : h >= 5 ? 'mtScrub' : grass(x, y)));
      for (let y = 0; y < 23; y++) for (let x = 0; x < 40; x++) if (dam(x, y)) B(x, x, y, y, 3, 5, (a, b, z) => (z === 5 ? 'paveL' : 'stoneG'));
      // wieś na północnym brzegu i rzeźnik z mortadelami
      seed(1313);
      for (const [x0, x1, y0, y1] of [[29, 33, 0, 4], [35, 38, 6, 10], [33, 37, 0, 3]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      // stół z mortadelami: całe owalne leżą rzędami, jedna przekrojona (różowa z białą sztabką słoniny); obok drewniane koryto (scifone)
      B(29, 35, 11, 18, 4, 4, 'wood');
      for (const [x, y] of [[29, 11], [29, 14], [29, 17], [31, 11], [31, 14], [31, 17]]) { B(x, x, y, Math.min(y + 1, 18), 5, 5, 'aqMor'); set(x + 1, y, 5, 'cbVen2'); }
      set(34, 14, 5, 'aqLard'); for (const [x, y] of [[33, 14], [35, 14], [34, 13], [34, 15]]) set(x, y, 5, 'aqMorI');
      B(33, 33, 17, 18, 5, 5, 'aqMor');
      B(36, 38, 14, 17, 4, 5, (x, y, z) => (z === 5 && x === 37 && (y === 15 || y === 16) ? 'aqMorI' : 'wood2'));
      person(36, 12, 4, 'cWhite'); person(32, 20, 4, 'cBlue'); person(28, 15, 4);
      light({ x: 34, y: 15, z: 7, r: 9, c: WARM, p: 0.8 });

      // Teramo: domy na brzegu między rzekami, katedra, plac ze stołem: scrippelle 'mbusse w rosole i timballo z warstw scrippelle
      tag(T.teramo);
      seed(1176);
      for (const [x0, x1, y0, y1] of [[18, 22, 27, 31], [18, 22, 33, 38], [36, 37, 27, 31], [12, 16, 28, 32], [12, 16, 34, 38]]) house({ x0, x1, y0, y1, h: 5, g: H, wall: (['aqSt', 'genY', 'aqSt3'] as Mat[])[(rnd() * 3) | 0], lit: true });
      // katedra z wieżą
      B(24, 27, 27, 32, 2, 8, (x, y, z) => (x === 27 && y === 29 && z <= 4 ? 'door' : 'aqSt2'));
      B(24, 27, 27, 32, 9, 9, 'terra');
      B(24, 25, 27, 28, 9, 14, (x, y, z) => (z === 13 && (x === 25 || y === 28) ? 'slit' : 'aqSt2'));
      // stół
      B(29, 35, 31, 34, 2, 2, 'wood');
      for (const [x, y] of [[29, 31], [29, 33], [31, 33]]) { B(x, x + 1, y, y + 1, 3, 3, 'aqBro'); set(x, y, 3, 'aqScr'); set(x + 1, y, 3, 'aqScr'); set(x, y + 1, 4, 'aqScr'); }
      // timballo: kolejne warstwy scrippelle i nadzienia, przypieczony wierzch
      B(32, 34, 31, 32, 3, 6, (x, y, z) => (z === 6 ? 'aqScr2' : z % 2 ? 'aqScr' : 'aqFill'));
      set(34, 34, 3, 'wineR');
      for (const [x, y] of [[28, 32], [36, 32], [36, 34]]) person(x, y, 2);
      person(32, 35, 2, 'cWhite');
      light({ x: 32, y: 33, z: 5, r: 10, c: WARM, p: 0.9 });
    });
  }

  /** lina kolejki na Campo Imperatore w osiach działki (2, 1), t od 0 (krawędź) do 1 (górna stacja) */
  let cz0 = 11, cz1 = 17;
  const cable = (t: number) => [Math.round(1 + 23 * t), Math.round(38 - 22 * t), Math.round(cz0 + (cz1 - cz0) * t - 2 * Math.sin(Math.PI * t))];

  /* ---------- Campo Imperatore (działka (2, 1), północny wschód): płaskowyż, Gran Sasso na zewnętrznej krawędzi, Fonte Vetica ---------- */
  function buildImperatore() {
    const H = (x: number, y: number): number => { const m = bump(x, y, 31, 13, 15, 15) + bump(x, y, 22, 6, 11, 8) + bump(x, y, 36, 28, 9, 5); return Math.min(22, 4 + Math.round(m + (m > 4 ? 2.5 * h3(x >> 1, y >> 1, 9) : 0))); };
    plot(2, 1, T.imperatore, (x, y) => grass(x, y), () => {
      raise(H, (x, y, h) => (h >= 13 ? (h3(x, y, 1) < 0.5 ? 'alp1' : 'alp2') : h >= 9 ? (h3(x, y, 2) < 0.4 ? 'alp2' : 'mtScrub') : h3(x, y, 3) < 0.06 ? 'flowY' : h3(x, y, 3) < 0.5 ? 'aqPas' : 'aqPas2'));
      // hotel wysoko na stoku i górna stacja kolejki
      seed(1934);
      house({ x0: 23, x1: 27, y0: 23, y1: 27, h: 6, g: H, wall: 'aqSt3', lit: true });
      // kolejka linowa: dolna stacja na krawędzi działki, górna wysoko na stoku, lina na dwóch słupach
      { const z = H(1, 38); B(0, 2, 37, 39, z + 1, z + 9, 'aqSt2'); B(0, 2, 37, 39, z + 10, z + 10, 'iron'); cz0 = z + 9; }
      { const z = H(24, 16); B(23, 25, 15, 17, z + 1, z + 4, 'aqSt2'); B(23, 25, 15, 17, z + 5, z + 5, 'iron'); cz1 = z + 4; }
      for (let k = 0; k <= 50; k++) { const [x, y, z] = cable(k / 50); if (!get(x, y, z)) set(x, y, z, 'rope'); }
      for (const t of [0.45, 0.75]) { const [x, y, z] = cable(t); B(x, x, y, y, H(x, y) + 1, z - 1, 'iron'); }
      // kopuły obserwatorium
      for (const [cx, cy] of [[33, 25], [36, 22]]) { const z = H(cx, cy); B(cx - 1, cx + 1, cy - 1, cy + 1, z + 1, z + 2, 'aqSt2'); disc(cx, cy, 1.5, z + 3, z + 3, 'aqDome'); set(cx, cy, z + 4, 'aqDome'); }
      // owce na płaskowyżu, pasterz i pies
      seed(2130);
      for (let i = 0; i < 40; i++) { const x = 2 + ((rnd() * 14) | 0), y = 2 + ((rnd() * 22) | 0), z = H(x, y); if (!get(x, y, z + 1) && !get(x + 1, y, z + 1) && !get(x + 2, y, z + 1)) sheep(x, y, z); }
      person(12, 14, H(12, 14) + 1, 'cGreen'); B(13, 13, 14, 14, H(13, 14) + 1, H(13, 14) + 4, 'wood2'); dog(15, 16, H(15, 16));
      // Fonte Vetica: kiosk z wędlinami i serami, fornacelle z arrosticini, stół z chlebem
      const Z = 4;
      house({ x0: 4, x1: 8, y0: 29, y1: 36, h: 4, g: () => Z, wall: 'wood2', lit: true });
      B(10, 10, 29, 36, Z + 1, Z + 1, 'wood');
      for (let y = 29; y <= 36; y++) set(10, y, Z + 2, y % 2 ? 'cbPec' : 'aqMor');
      for (const xc of [14, 19]) {
        const y0 = 27, y1 = 36;
        B(xc - 1, xc + 1, y0, y1, Z + 1, Z + 1, 'iron');
        B(xc - 1, xc + 1, y0, y1, Z + 2, Z + 2, (x) => (x === xc ? 'fire' : 'iron'));
        // szpadki w poprzek rynny: kostki mięsa na środku, końce patyczków po bokach
        for (let y = y0 + 1; y < y1; y++) { set(xc - 1, y, Z + 3, 'aqSkw'); set(xc, y, Z + 3, y % 3 === 0 ? 'aqArr' : 'cbTor'); set(xc + 1, y, Z + 3, 'aqSkw'); }
        chimney(xc, 31, Z + 4, true);
        person(xc - 2, 30, Z + 1, 'cWhite'); person(xc + 2, 33, Z + 1);
        light({ x: xc, y: 31, z: Z + 3, r: 10, c: FIRE, p: 1 });
      }
      B(24, 25, 26, 32, Z + 1, Z + 1, 'wood');
      for (let y = 26; y <= 32; y++) { set(24, y, Z + 2, y % 2 ? 'baLoaf' : 'baLoaf2'); if (y % 3 === 0) set(25, y, Z + 2, 'aqArr'); }
      for (const y of [27, 30]) person(23, y, Z + 1); person(26, 29, Z + 1, 'cRed');
    });
  }

  /* ---------- Pescara i Vasto (działka (2, 2), wschód): morze w przednim rogu ---------- */
  // Pescara po prawej (bliżej północy): płasko, ujście rzeki, piaszczyste plaże. Vasto po lewej na cyplu nad morzem, przed nim trabocco.
  function buildCoast() {
    const SEA = 50, BEACH = 43;
    const riv = (x: number, y: number) => y >= 8 && y <= 9 && x >= 8;
    const H = (x: number, y: number) => (x + y >= BEACH || riv(x, y) ? 0 : 1 + Math.round(bump(x, y, 5, 31, 13, 8)));
    plot(2, 2, T.pescara, (x, y) => (x + y >= SEA ? (h3(x, y, 1) < 0.5 ? 'sea1' : 'sea2') : riv(x, y) ? 'water' : x + y >= BEACH ? (h3(x, y, 2) < 0.5 ? 'sand' : 'sand2') : grass(x, y)), () => {
      raise(H, (x, y, h) => (h >= 5 ? ((x + y) % 3 ? 'side1' : 'side2') : x >= 11 && y <= 22 ? ((x + y) % 4 ? 'gran1' : 'paveL') : grass(x, y)));
      // Pescara: niskie domy po obu stronach rzeki
      seed(1927);
      for (const [x0, x1, y0, y1] of [[13, 17, 1, 5], [19, 23, 1, 5], [25, 29, 1, 5], [31, 35, 1, 5], [12, 16, 12, 16], [12, 16, 18, 22]]) house({ x0, x1, y0, y1, h: 5 + ((rnd() * 3) | 0), g: H, wall: (['genY', 'genC', 'aqSt', 'napO'] as Mat[])[(rnd() * 4) | 0], lit: true });
      // cukiernia z ladą: kopuły parrozzo w czekoladzie, jedna przekrojona (żółte w środku)
      house({ x0: 19, x1: 23, y0: 12, y1: 17, h: 4, g: H, wall: 'genY', lit: true });
      for (let y = 13; y <= 16; y++) set(24, y, 4, y % 2 ? 'awnB' : 'awnW');
      B(25, 28, 12, 18, 2, 2, 'wood2');
      for (const [x, y] of [[25, 12], [25, 15], [27, 12]]) { B(x, x + 1, y, y + 1, 3, 3, 'choc'); set(x, y, 4, 'choc2'); }
      set(27, 15, 3, 'aqParY'); set(27, 16, 3, 'aqParY'); set(28, 15, 3, 'choc'); set(28, 16, 3, 'choc'); set(28, 15, 4, 'choc');
      person(24, 18, 2, 'cWhite'); person(29, 14, 1, 'cPink'); person(29, 17, 1);
      light({ x: 26, y: 15, z: 4, r: 10, c: WARM, p: 0.9 });
      for (const [x, y] of [[33, 12], [36, 11]]) { B(x, x, y, y, 1, 3, 'wood2'); B(x - 1, x + 1, y - 1, y + 1, 4, 4, (a, b) => ((a + b) % 2 ? 'awnR' : 'awnW')); }

      // Vasto: domy na cyplu, żerdź z ventricinami; trabocco na palach w morzu
      tag(T.vasto);
      seed(1500);
      for (const [x0, x1, y0, y1] of [[1, 5, 24, 28], [1, 5, 30, 34], [7, 11, 26, 30], [7, 10, 32, 36], [2, 6, 36, 39]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      { let Z = 0; for (let y = 23; y <= 31; y++) Z = Math.max(Z, H(14, y));
        for (const y of [23, 31]) B(14, 14, y, y, H(14, y) + 1, Z + 7, 'wood2');
        B(14, 14, 23, 31, Z + 7, Z + 7, 'wood2');
        for (const y of [25, 27, 29]) hang(14, y, Z + 6, 'cbVen', 'cbVen2');
        person(16, 27, H(16, 27) + 1, 'cWhite');
        light({ x: 15, y: 27, z: Z + 3, r: 9, c: WARM, p: 0.8 }); }
      // trabocco: kładka z desek prostopadle do brzegu, platforma z chatką i kołowrotem, dwie antenny i sieć nad wodą
      for (let k = 18; k <= 23; k++) { set(k, k + 6, 2, 'wood2'); if (k % 2 === 0) B(k, k, k + 6, k + 6, 0, 1, 'wood2'); }
      B(24, 27, 29, 33, 2, 2, 'wood2');
      for (const [x, y] of [[24, 29], [27, 29], [24, 33], [27, 33]]) B(x, x, y, y, 0, 1, 'wood2');
      B(24, 25, 29, 30, 3, 4, 'wood'); B(24, 25, 29, 30, 5, 5, 'terra');
      set(26, 31, 3, 'iron');
      // trzy antenny wychodzą z platformy w morze i w górę; z ich końców liny opuszczają sieć do wody
      const tips: number[][] = [];
      for (const [x0, y0, dx, dy] of [[27, 33, 0.6, 1], [27, 31, 1, 1], [27, 29, 1, 0.6]]) {
        let tx = x0, ty = y0, tz = 3;
        for (let k = 0; k <= 8; k++) { tx = Math.round(x0 + dx * k); ty = Math.min(39, Math.round(y0 + dy * k)); tz = 3 + Math.round(k * 0.75); set(tx, ty, tz, 'wood2'); }
        tips.push([tx, ty, tz]);
      }
      for (const [x, y, z] of tips) B(x, x, y, y, 2, z - 1, 'rope');
      for (let x = 30; x <= 35; x++) for (let y = 33; y <= 39; y++) if (x + y >= 66 && x + y <= 72 && ((x + y) % 2 === 0 || x === 30 || y === 39)) set(x, y, 1, 'rope');
      person(27, 32, 3, 'cBlue');
      light({ x: 25, y: 31, z: 4, r: 8, c: WARM, p: 0.8 });
    });
  }

  /* ---------- Navelli i Sulmona (działka (1, 2), południowy wschód) ---------- */
  // Navelli na południowym stoku wzgórza w środku, pola szafranu po prawej i z tyłu; Sulmona w lewym rogu (góry Maiella i Morrone tylko w tekście).
  function buildNavelli() {
    const H = (x: number, y: number) => 1 + Math.round(bump(x, y, 22, 16, 12, 7) + bump(x, y, 1, 22, 7, 2));
    const field = (x: number, y: number) => (x >= 27 && y <= 26) || (x <= 13 && y <= 13) || (x >= 18 && y >= 31 && !(x >= 26 && x <= 32 && y <= 33));
    const saffron = (x: number, y: number): Mat => ((x + y) % 3 === 0 ? 'aqLeafS' : h3(x, y, 4) < 0.06 ? 'aqStig' : h3(x, y, 4) < 0.55 ? 'aqSaf' : 'aqSaf2');
    plot(1, 2, T.navelli, (x, y) => grass(x, y), () => {
      raise(H, (x, y, h) => (h >= 8 ? (h3(x, y, 1) < 0.5 ? 'alp1' : 'mtScrub') : field(x, y) && h <= 2 ? saffron(x, y) : h >= 4 ? ((x + y) % 3 ? 'side1' : 'side2') : grass(x, y)));
      seed(1272);
      for (const [x0, x1, y0, y1] of [[13, 17, 17, 21], [17, 21, 21, 25], [21, 25, 23, 27], [22, 26, 17, 21], [12, 15, 23, 26]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      // kościół na szczycie
      { const z = H(21, 13); B(19, 23, 11, 15, z + 1, z + 7, (x, y, zz) => (x === 23 && y === 13 && zz <= z + 3 ? 'door' : 'aqSt')); B(19, 23, 11, 15, z + 8, z + 8, 'terra'); B(19, 20, 11, 12, z + 8, z + 12, (x, y, zz) => (zz === z + 11 && (x === 20 || y === 12) ? 'slit' : 'aqSt')); }
      // zbieracze z koszami na polach
      for (const [x, y] of [[31, 8], [35, 15], [29, 20], [36, 3], [6, 6], [24, 35], [33, 36]]) { person(x, y, H(x, y) + 1, ['cRed', 'cBlue', 'cWhite'][(x + y) % 3]); set(x + 1, y, H(x + 1, y) + 1, 'wood2'); set(x + 1, y, H(x + 1, y) + 2, 'aqSaf2'); }
      // suszenie: sito ze znamionami nad żarem
      { const cx = 29, cy = 29, z = H(cx, cy);
        disc(cx, cy, 1.6, z + 1, z + 1, (x, y) => (Math.hypot(x - cx, y - cy) > 1 ? 'stoneG' : 'fire'));
        disc(cx, cy, 1.9, z + 3, z + 3, (x, y) => (Math.hypot(x - cx, y - cy) > 1.3 ? 'wood2' : 'aqStig'));
        for (const [x, y] of [[cx - 2, cy], [cx + 2, cy]]) set(x, y, z + 2, 'wood2');
        person(cx - 1, cy + 3, z + 1, 'cWhite');
        light({ x: cx, y: cy, z: z + 2, r: 8, c: FIRE, p: 0.9 }); }

      // Sulmona: domy, sklep z confetti: przed nim miedziane misy z migdałami w cukrze i bukiety z confetti na ladzie
      tag(T.sulmona);
      seed(1783);
      for (const [x0, x1, y0, y1] of [[1, 5, 32, 36], [6, 9, 36, 39], [11, 14, 35, 39], [1, 4, 26, 30]]) house({ x0, x1, y0, y1, h: 5, g: H, lit: true });
      const Z = 1;
      house({ x0: 6, x1: 11, y0: 27, y1: 33, h: 5, g: () => Z, wall: 'genC', lit: true });
      for (let y = 28; y <= 32; y++) set(12, y, Z + 4, y % 2 ? 'awnR' : 'awnW');
      B(13, 15, 27, 34, Z + 1, Z + 1, 'wood2');
      const COL: Mat[] = ['aqCW', 'aqCP', 'aqCB', 'aqCY', 'aqCR'];
      for (const [k, y] of [[0, 27], [1, 30], [2, 33]]) { set(13, y, Z + 2, 'aqLeafS'); B(13, 14, y - 1 < 27 ? 27 : y - 1, y, Z + 3, Z + 3, (a, b) => COL[(a + b + k) % 5]); set(13, y, Z + 4, COL[(k + 2) % 5]); }
      for (let y = 27; y <= 34; y++) set(15, y, Z + 2, COL[y % 5]);
      for (const cy of [29, 33]) { B(18, 18, cy, cy, Z + 1, Z + 1, 'iron'); disc(18, cy, 1.5, Z + 2, Z + 2, (x, y) => (Math.hypot(x - 18, y - cy) > 1 ? 'copper' : 'aqCW')); }
      person(16, 31, Z + 1, 'cWhite'); person(20, 30, Z + 1, 'cPink'); person(20, 34, Z + 1);
      light({ x: 15, y: 30, z: Z + 3, r: 10, c: WARM, p: 0.95 });
    });
  }

  /* ---------- ruch ---------- */
  const WALK = [[74, 26, 88, 26, 1.6], [74, 30, 74, 46, 1.8], [56, 97, 70, 97, 1.4], [22, 63, 22, 72, 1.2]];
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u), z = lev(x, y) + 1;
      if (get(x, y, z)) return;
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // stado wyrusza z placu przed bazyliką tratturo w stronę południowego wschodu (rosnące y)
    const L = 14, s0 = (t * 1.6) % L;
    for (let k = 0; k < 14; k++) {
      const y = 106 + Math.round((s0 + (k % 5) * 2.7 + Math.floor(k / 5) * 1.3) % L), x = 58 + ((k * 5) % 13);
      if (y < 106 || y > N - 3) continue;
      if (get(x, y, PL + 1) || get(x, y + 1, PL + 1) || get(x, y + 2, PL + 1)) continue;
      o.push(x, y, PL + 1, M.mtSheep, x, y + 1, PL + 1, M.mtSheep, x, y + 2, PL + 1, M.mtGoat);
    }
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // kolejka na Campo Imperatore: wagonik jedzie po linie od krawędzi działki do górnej stacji
    const px = SLOT[2], py = SLOT[1], u = ((t * 0.04) % 2), v = u < 1 ? u : 2 - u;
    const [x, y, z] = cable(0.08 + 0.84 * v);
    o.push(px + x, py + y, z - 1, M.cRed, px + x, py + y, z - 2, M.cRed, px + x + 1, py + y, z - 2, M.cRed);
  }

  buildGround(); buildForte(); buildFontana(); buildTown(); buildTrattoria(); buildCollemaggio(); buildFields();
  buildCampotosto(); buildImperatore(); buildCoast(); buildNavelli();
  return { actors, plotActors };
}

const WIKI = 'https://it.wikipedia.org/wiki/';
export const LAQUILA: City = {
  id: 'laquila', name: "L'Aquila", label: "L'AQUILA",
  lede: "L'Aquila sits on a hill in the middle of its basin, along the river Aterno and below the Gran Sasso. In a trattoria egg pasta is cut on the chitarra, and pallotte of cheese and egg simmer in tomato sauce; from the churchyard of Collemaggio sets off the longest tratturo in Italy. Around it, Abruzzo: the mortadella of Campotosto and the scrippelle of Teramo, arrosticini on the plateau of Campo Imperatore, the parrozzo of Pescara and the ventricina of Vasto, the saffron of Navelli and the confetti of Sulmona.",
  alt: "Isometric pixel-art model of L'Aquila: a low hill covered with pale stone houses with red-tiled roofs and a bell tower in the middle; on a terrace at its edge, a trattoria with a table where pasta is cut on a wire frame, tables with plates of pasta and a terracotta pan of cheese balls in tomato sauce. Along the back runs a river with poplars and a walled square of white and pink stone with water spouts. In front stands a square fortress with four pointed bastions in a dry moat, among trees. To the left, a church with a flat white-and-pink chequered façade and three round windows, and from its square a flock of sheep with a shepherd and a dog walks off along a wide green strip. Around the town are four small plots: a lake on a plateau with a dam and a village with a table of small oval sausages, one cut open, beside a small town between two rivers with a table of rolled crêpes in broth and a layered timbale; a high grassy plateau under a rocky mountain, with a hotel, observatory domes, a cable car, sheep and long braziers of skewers; a flat seaside town at a river mouth with a pastry counter of chocolate domes, and a hill town over the sea with a wooden fishing platform on piles and a big net; and a hill village above purple saffron fields with pickers and a sieve over embers, beside a town with copper pans of sugared almonds and bunches of coloured sugared almonds.",
  dishes: ['spaghetti-alla-chitarra', 'pallotte-cacio-e-ova', 'arrosticini', 'mortadella-di-campotosto', 'scrippelle-mbusse', 'timballo-teramano', 'parrozzo', 'ventricina-vastese', 'zafferano-dell-aquila', 'confetti-di-sulmona'],
  north: [1, -1],
  // Tylko miejsca związane z jedzeniem (i tratturo). Forte spagnolo, Fontana delle 99 cannelle i dzwonnica są scenografią.
  tags: [
    { id: 'trattoria', name: 'Trattoria · chitarra', text: 'A trattoria where egg pasta is cut on the chitarra, a kitchen tool strung with wires: the rolling pin is run over the sheet so the wires cut through it, giving pasta with a square section about 2 mm a side. Beside it, pallotte cacio e ova: balls of cheese and egg, fried and then cooked in tomato sauce.', dishes: ['spaghetti-alla-chitarra', 'pallotte-cacio-e-ova'], more: [
      ['The dough', 'Durum wheat semola, eggs and a pinch of salt, worked for a long time, rested and rolled out with a rolling pin.'],
      ['In Teramo', 'The traditional Teramo way is with a sauce of pallottine, very small meatballs of mixed meat with a pinch of nutmeg.'],
      ['Pallotte', 'Stale breadcrumb, eggs, medium-aged pecorino and parsley. They are served as a starter in a terracotta pan, traditionally at Easter.'],
      ['Nothing wasted', 'A dish of leftover ingredients, made so as not to waste them. Its origin is not known for certain; it seems to come from the Chieti area.']],
      src: [['Wikipedia (it): Spaghetti alla chitarra', WIKI + 'Spaghetti_alla_chitarra'], ['Wikipedia (it): Pallotte cacio e ova', WIKI + 'Pallotte_cacio_e_ova']] },
    { id: 'tratturo', name: 'Collemaggio · tratturo', text: 'From the basilica of Santa Maria di Collemaggio, just outside the walls, starts the L’Aquila–Foggia tratturo. At 244 km it is the longest and most important of the Italian drove roads, and the transhumance traditionally set off from the churchyard.', more: [
      ['The basilica', 'Founded in 1288 by Pietro da Morrone, who was crowned pope here as Celestine V on 29 August 1294.'],
      ['The façade', 'Blocks of white and red stone, the old civic colours of L’Aquila, with three Gothic rose windows above three portals.'],
      ['The pardon', 'It holds a yearly jubilee, the first in history, set up by the Bull of Pardon of 29 September 1294.'],
      ['Further on', 'The same tratturo crosses Molise near Montenero di Bisaccia, Termoli and San Martino in Pensilis on its way to Foggia.']],
      src: [['Wikipedia (it): Tratturo L’Aquila-Foggia', WIKI + 'Tratturo_L%27Aquila-Foggia'], ['Wikipedia (it): Basilica di Santa Maria di Collemaggio', WIKI + 'Basilica_di_Santa_Maria_di_Collemaggio']] },
    { id: 'campotosto', name: 'Campotosto · mortadella', text: 'Lake Campotosto, at 1,313 metres between the Gran Sasso and the Monti della Laga: the largest artificial lake in Abruzzo, made with three dams in the 1930s and 40s. In the village, mortadella di Campotosto: a small oval of finely ground pork, traditionally 330 g, with a bar of lard running through its whole length.', dishes: ['mortadella-di-campotosto'], more: [
      ['Cut open', 'The slice is pink and the bar of lard in the middle is white.'],
      ['The making', 'Seasoned with salt, pepper and white wine, the mix rests at least 24 hours in a wooden tub, the scifone, and is mixed with an infusion of cloves and cinnamon. It is stuffed by hand and the casing is sewn around it.'],
      ['Patience', 'It can be eaten at least three months after grinding.'],
      ['Old and rare', 'Made in small quantities in Campotosto, and thought to be more than 500 years old in its present form. Its popular name is coglioni di mulo.']],
      src: [['Wikipedia (it): Mortadella di Campotosto', WIKI + 'Mortadella_di_Campotosto'], ['Wikipedia (it): Lago di Campotosto', WIKI + 'Lago_di_Campotosto']] },
    { id: 'teramo', name: 'Teramo · scrippelle', text: 'Teramo, where the river Tordino meets the Vezzola stream, the two waters around its old town. Scrippelle ’mbusse: crêpes peeled off a round pan with the fingers when they are thin as a veil, sprinkled with grated pecorino or parmesan, rolled up and soaked in hot broth, preferably hen broth.', dishes: ['scrippelle-mbusse', 'timballo-teramano'], more: [
      ['The name', '’Mbusse means wet in the dialect of Teramo.'],
      ['A portion', 'Three to five scrippelle in a deep plate.'],
      ['Timballo', 'Timballo alla teramana is made of scrippelle instead of pasta, laid in layers in a deep tray 6 to 10 cm high, with ladles of sauce with pallottine and pieces of stretched-curd cheese, usually mozzarella, between them.']],
      src: [['Wikipedia (it): Scrippelle ’mbusse', WIKI + 'Scrippelle_%27mbusse'], ['Wikipedia (it): Timballo alla teramana', WIKI + 'Timballo_alla_teramana'], ['Wikipedia (it): Teramo', WIKI + 'Teramo']] },
    { id: 'imperatore', name: 'Campo Imperatore · arrosticini', text: 'Campo Imperatore, a vast plateau between 1,500 and 2,100 metres under the Gran Sasso, a summer pasture for herds and flocks. At Fonte Vetica, kiosks sell cured meats and cheeses, and fresh meat, arrosticini among them, to cook outdoors.', dishes: ['arrosticini'], more: [
      ['Arrosticini', 'Skewers of sheep meat: cubes about 1 cm a side on a wooden skewer about 20 cm long.'],
      ['The brazier', 'They are cooked over embers on a long brazier shaped like a channel, called fornacella or canalina, and only salted.'],
      ['With bread', 'Served with slices of country bread with extra virgin olive oil. An adult eats about 15 to 20.'],
      ['The story', 'They are said to have been invented in the 1930s by two shepherds of the Voltigno, on the south-east side of the Gran Sasso.'],
      ['On the plateau', 'At 2,130 m stands the historic hotel and at 2,145 m the domes of an observatory. The Gran Sasso cable car is a modern rope-way.']],
      src: [['Wikipedia (it): Arrosticini', WIKI + 'Arrosticini'], ['Wikipedia (it): Campo Imperatore', WIKI + 'Campo_Imperatore']] },
    { id: 'pescara', name: 'Pescara · parrozzo', text: 'Pescara grew around the mouth of the river Pescara, with low sandy beaches north and south of it. Here in 1920 the pastry cook Luigi D’Amico created the parrozzo: semolina, sugar, chopped almonds and orange or lemon peel, baked in a half-sphere mould and covered with dark chocolate.', dishes: ['parrozzo'], more: [
      ['The model', 'D’Amico took the shape and colours of a farmers’ bread, a half-round loaf of maize. Eggs give the yellow of the maize, and the chocolate replaced the dark crust burnt in the wood oven.'],
      ['D’Annunzio', 'The first to taste it was Gabriele D’Annunzio, who wrote a madrigal about it, La canzone del parrozzo.'],
      ['Christmas', 'It belongs to the Christmas traditions of Abruzzo, and today it is also made industrially.']],
      src: [['Wikipedia (it): Parrozzo', WIKI + 'Parrozzo'], ['Wikipedia (it): Pescara', WIKI + 'Pescara']] },
    { id: 'vasto', name: 'Vasto · ventricina', text: 'The old centre of Vasto stands on a promontory at 144 metres, less than a kilometre from the sea, on the Costa dei Trabocchi. Its ventricina del vastese is among the most expensive Italian salumi: pork cut with a knife into irregular cubes of 3–4 cm, with dried sweet or hot pepper, fennel flowers or seeds and pepper.', dishes: ['ventricina-vastese'], more: [
      ['The name', 'It comes from the pig’s belly: the stomach was once used as the casing and gave it its rounded shape.'],
      ['Ageing', 'At least 100 days, at no more than 13 °C. After the 50th day it is spread with lard.'],
      ['Trabocchi', 'Old fishing machines on piles: a wooden platform out over the sea, with arms called antennas holding a huge fine-meshed net. In Abruzzo the platform stands across the coast and is reached by a footbridge of wooden boards.'],
      ['Aleppo pine', 'Trabocchi are traditionally built of Aleppo pine wood.']],
      src: [['Wikipedia (it): Ventricina', WIKI + 'Ventricina'], ['Wikipedia (it): Vasto', WIKI + 'Vasto'], ['Wikipedia (it): Trabucco (pesca)', WIKI + 'Trabucco_(pesca)'], ['Wikipedia (it): Costa dei Trabocchi', WIKI + 'Costa_dei_Trabocchi']] },
    { id: 'navelli', name: 'Navelli · saffron', text: 'Navelli, on the south side of a hill at about 760 metres, at the south-eastern end of the Gran Sasso. On its plateau grows zafferano dell’Aquila: flowers with six pinkish-violet petals and three scarlet threads, picked at dawn in the second half of October, before they open.', dishes: ['zafferano-dell-aquila'], more: [
      ['Toasting', 'The stigmas are laid on a sieve over embers of almond or oak wood; afterwards they weigh a sixth of what they did.'],
      ['200,000 flowers', 'One kilogram of saffron takes about 200,000 flowers.'],
      ['Only here', 'It is produced only in the province of L’Aquila, especially on the Navelli plateau.'],
      ['From Spain', 'The story says that a Dominican friar of the Santucci family of Navelli brought saffron from Spain in the 13th century. No written record of him has been found.']],
      src: [['Wikipedia (it): Zafferano dell’Aquila', WIKI + 'Zafferano_dell%27Aquila'], ['Wikipedia (it): Navelli', WIKI + 'Navelli'], ['Great Italian Chefs: saffron', 'https://www.greatitalianchefs.com/features/abruzzo-saffron-laquila-navelli']] },
    { id: 'sulmona', name: 'Sulmona · confetti', text: 'Sulmona, in the middle of the Valle Peligna, west of the Maiella and Morrone mountains. Its confetti are almonds turned in copper pans under white or coloured sugar syrup, with no flour or starch, and polished at the end. The most typical are made into bunches of many-coloured flowers, daisies or poppies.', dishes: ['confetti-di-sulmona'], more: [
      ['Colours', 'White for weddings, pink for a birth, light blue for baptism and first communion, red for a degree.'],
      ['Pelino', 'The Pelino factory was founded in 1783; in 1988 the family opened the Museo del Confetto.'],
      ['The almonds', 'From the Valle Peligna and Abruzzo, and also from Sicily.']],
      src: [['Wikipedia (it): Confetto di Sulmona', WIKI + 'Confetto_di_Sulmona'], ['Wikipedia (it): Sulmona', WIKI + 'Sulmona']] },
  ],
  build,
};
