// Matera, „miasto w skale”: plansza Basilicaty stoi w Materze, a nie w Potenzy (decyzja z PLAN-ROZWOJU §21).
// Osie obrócone o 45° względem zwykłych miast: +x to południowy wschód, +y to południowy zachód, więc widz stoi na południu,
// a północ jest w głębi planszy (`north: [-1, -1]`). Dzięki temu działki z jedzeniem (zachód, południowy zachód, południe)
// trafiają na przednie sloty, a puste sloty z tyłu i po prawej patrzą na Apulię (Altamura jest już na planszy Bari).
// Kafel główny w osiach e = x − y (wschód, w prawo na ekranie) i s = x + y (południe, do widza):
// - Piano (górne miasto) po lewej, płasko na z = 22, niskie domy z dachówką;
// - Sassi schodzą tarasami na wschód: Sasso Barisano w głębi (małe s), Sasso Caveoso z przodu (duże s), między nimi
//   ostroga Civity (s 104–140) z katedrą; domy z tufu wchodzą w zbocze, dach jednego jest ulicą następnego;
// - po prawej wąwóz Gravina z potokiem i kładką, za nim niska Murgia z otworami grot.
// Jedzenie stoi w Sasso Caveoso, na płaskich tarasach (FLATS), na zewnątrz i twarzą do widza: publiczny piec z chlebem
// w kształcie rogala i stemplami rodzin, vicinato z miedzianym kotłem crapiaty, osteria w skale z lagane e ceci.
// Działki: (0, 1) pastwiska z krowami podolica na północnym zachodzie (cokół z = 8, bo Piano zasłania przód działki),
// (0, 2) Picerno na zachodzie (lucanica i strascinati), (1, 2) Sarconi i Moliterno na południowym zachodzie,
// (2, 2) Senise i Rotonda na południu (przedni róg: nisko przy tylnym rogu działki). Wolne: (0, 0), (1, 0), (2, 0), (2, 1).
import { COATS, M, h3 } from '../materials';
import { N, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
/** PE: granica Piano (e < PE) i Sassi */
const PIANO = 22, PE = -46, RIM = 58, GR0 = 62, GR1 = 84;
/** płaskie tarasy: [x0, x1, y0, y1, z] — piec, vicinato, osteria, plac katedralny na Civicie */
const FLATS: number[][] = [[74, 88, 84, 98, 14], [99, 113, 80, 94, 10], [86, 98, 106, 118, 18], [56, 80, 42, 62, 20]];
const inRect = (x: number, y: number, r: number[], m = 0) => x >= r[0] - m && x <= r[1] + m && y >= r[2] - m && y <= r[3] + m;
const civita = (s: number) => s >= 104 && s <= 140;
/** dwie niecki Sassi: Barisano w głębi, Caveoso z przodu */
const bowl = (s: number) => { const b = (c: number, r: number) => { const d = Math.abs(s - c) / r; return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d); }; return 4 * Math.max(b(55, 48), b(180, 52)); };
/** Madonna de Idris: stożek skały w Sasso Caveoso */
const IDRIS = [99, 61];
const idris = (x: number, y: number) => { const d = Math.hypot(x - IDRIS[0], y - IDRIS[1]) / 6.5; return d >= 1 ? 0 : Math.round(11 * (1 - d * d)); };

/** wysokość terenu kafla głównego */
function lev(x: number, y: number) {
  for (const f of FLATS) if (inRect(x, y, f)) return f[4];
  const e = x - y, s = x + y;
  if (e > GR1) return Math.min(14, 6 + Math.floor((e - GR1) / 4));
  if (e >= GR0) return 0;
  let z = e < PE ? PIANO : PIANO - ((e - PE) * 16) / (RIM - PE);
  if (e > PE) z -= Math.min(1, (e - PE) / 20) * (bowl(s) + Math.max(0, s - 196) * 0.3);
  if (civita(s)) z = Math.max(z, 20 - Math.max(0, e - 30) * 0.3);
  z = 2 * Math.round(z / 2);
  if (e > RIM) z = Math.round((z * (GR0 - e)) / (GR0 - RIM));
  return Math.max(0, z + idris(x, y));
}
const stream = (x: number, y: number) => { const e = x - y; return e === 72 || e === 73; };
const sassi = (x: number, y: number) => { const e = x - y; return e > PE + 2 && e < 54; };
const CATH = [56, 78, 44, 60];

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, seed, rnd, person, grass, plot } = w;
  const WARM = [1, 0.8, 0.45];

  /** dom z tufu: od najniższego do najwyższego pola terenu `g` pod nim, drzwi-grota na ścianie +x albo +y, płaski taras albo dachówka */
  function grotta(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall?: Mat; g?: (x: number, y: number) => number; tiles?: boolean; lit?: boolean }) {
    const g = o.g ?? lev;
    let lo = 99, hi = -1;
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) { const L = g(x, y); lo = Math.min(lo, L); hi = Math.max(hi, L); }
    const top = hi + o.h, wall = o.wall ?? (['mtTuf', 'mtTuf2', 'mtTuf3'] as Mat[])[(rnd() * 3) | 0];
    const doorX = rnd() < 0.5, dPos = doorX ? o.y0 + 1 + ((rnd() * Math.max(1, o.y1 - o.y0 - 1)) | 0) : o.x0 + 1 + ((rnd() * Math.max(1, o.x1 - o.x0 - 1)) | 0);
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
      const gz = g(x, y);
      for (let z = lo + 1; z <= top; z++) {
        let m: Mat = wall;
        const fx = x === o.x1, fy = y === o.y1;
        if ((doorX && fx && y === dPos) || (!doorX && fy && x === dPos)) { if (z === gz + 1 || z === gz + 2) m = 'mtCave'; else if (z === gz + 3) m = 'mtCave2'; }
        else if ((fx || fy) && z === top - 1 && o.h >= 4 && h3(x, y, z) < 0.25) m = 'winD';
        set(x, y, z, m);
      }
      if (o.tiles) { if (x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1) set(x, y, top + 1, (x + y) & 1 ? 'terra' : 'terra2'); }
      else set(x, y, top, (x + y) % 5 === 0 ? 'mtTuf3' : 'mtRoof');
    }
    if (o.lit) { const lx = doorX ? o.x1 + 1 : dPos, ly = doorX ? dPos : o.y1 + 1; light({ x: lx + 0.5, y: ly + 0.5, z: g(Math.min(lx, o.x1), Math.min(ly, o.y1)) + 2, r: 7, c: WARM, p: 0.7 }); }
  }
  /** dom w Piano: tynk, okna, dachówka */
  function casa(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall: Mat; z0: number }) {
    const top = o.z0 + o.h;
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
      const ex = x === o.x0 || x === o.x1, ey = y === o.y0 || y === o.y1, edge = ex || ey, corner = ex && ey, al = ex ? y - o.y0 : x - o.x0;
      for (let z = o.z0 + 1; z <= top; z++) {
        const zz = (z - o.z0 - 1) % 3;
        set(x, y, z, z === top ? 'trimW' : edge && !corner && al % 3 === 1 && zz >= 1 ? (z - o.z0 <= 3 ? (h3(x, y, 1) < 0.3 ? 'door' : 'shop') : h3(x, y, z) < 0.5 ? 'winL' : 'winD') : o.wall);
      }
      const d = Math.min(x - o.x0, o.x1 - x, y - o.y0, o.y1 - y) + 1;
      for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, top + k, (x + y + k) & 1 ? 'terra' : 'terra2');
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
  const oak = (x: number, y: number, z: number) => tree(x, y, z, true, ['mtOak', 'mtOak2', 'mtOak']);
  const lamp = (x: number, y: number, z: number) => { B(x, x, y, y, z + 1, z + 3, 'iron'); set(x, y, z + 4, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: z + 4, r: 12, c: WARM, p: 0.9 }); };
  /** teren działki ponad z = 0 (na krawędzi działki przekrój ziemi) */
  const raise = (H: (x: number, y: number) => number, top: (x: number, y: number, h: number) => Mat) => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const h = H(x, y); if (h <= 0) continue;
      const cut = x === 0 || y === 0 || x === 39 || y === 39;
      for (let z = 0; z < h; z++) { const k = h3(x, y, z); set(x, y, z, cut ? (z >= h - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.55 ? 'mtRock' : 'mtRock2'); }
      set(x, y, h, top(x, y, h));
    }
  };
  /** krowa podolica: szara, z długimi ciemnymi rogami */
  const cow = (x: number, y: number, z: number) => {
    set(x, y, z + 1, 'mtHorn'); set(x + 2, y, z + 1, 'mtHorn');
    for (let k = 0; k <= 2; k++) set(x + k, y, z + 2, k === 1 ? 'mtPodo2' : 'mtPodo');
    set(x + 3, y, z + 2, 'mtPodo2'); set(x + 3, y, z + 3, 'mtPodo2'); set(x + 3, y - 1, z + 4, 'mtHorn'); set(x + 3, y + 1, z + 4, 'mtHorn');
  };

  /* ---------- teren: Piano, Sassi, Civita, Gravina, Murgia ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const L = lev(x, y), n = h3(x, y, 7), e = x - y;
      let top: Mat;
      const flat = FLATS.some((f) => inRect(x, y, f));
      if (stream(x, y)) top = n < 0.5 ? 'water' : 'water2';
      else if (e >= GR0 && e <= GR1) top = n < 0.4 ? 'mtScrub' : n < 0.6 ? 'mtRock' : n < 0.8 ? 'mtScrub2' : 'tree1';
      else if (e > GR1) top = n < 0.45 ? 'mtScrub' : n < 0.75 ? 'mtScrub2' : 'mtRock';
      else if (flat) top = (x + y) % 4 === 0 ? 'mtTuf3' : n < 0.5 ? 'gran1' : 'gran2';
      else if (e < PE) top = (y - x) % 9 < 2 ? 'paveL' : n < 0.5 ? 'side1' : 'side2';
      else top = n < 0.18 ? 'mtScrub' : n < 0.6 ? 'mtTuf3' : 'mtRock';
      const cut = x === 0 || y === 0 || x === N - 1 || y === N - 1;
      for (let z = 0; z < L; z++) {
        const k = h3(x, y, z);
        set(x, y, z, cut ? (z >= L - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'mtRock' : k < 0.15 ? 'stoneS' : 'mtRock2') : k < 0.55 ? 'mtRock' : 'mtRock2');
      }
      set(x, y, L, top);
      w.strata(x, y);
    }
    // otwory grot w odsłoniętych ścianach skały (widać ściany +x i +y)
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const L = lev(x, y);
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const Ln = lev(x + dx, y + dy);
        if (L - Ln >= 3 && h3(x, y, dx) < 0.3) { set(x, y, Ln + 1, 'mtCave'); set(x, y, Ln + 2, 'mtCave'); if (L - Ln >= 4) set(x, y, Ln + 3, 'mtCave2'); }
      }
    }
  }

  /* ---------- Piano: niskie domy z dachówką ---------- */
  function buildPiano() {
    seed(1663);
    const walls: Mat[] = ['mtTuf3', 'genC', 'czWh', 'genY', 'mtTuf3', 'napO'];
    // kwartały o różnej szerokości, domy w nich różnej długości i wysokości; ulica co kwartał
    for (let x0 = 12; x0 < N - 6;) {
      const bw = 6 + ((rnd() * 5) | 0);
      for (let y0 = 50 + ((rnd() * 4) | 0); y0 < N - 4;) {
        const d = 4 + ((rnd() * 5) | 0), x1 = Math.min(N - 2, x0 + bw), y1 = Math.min(N - 2, y0 + d);
        if (x1 - y0 <= PE - 4 && !FLATS.some((f) => inRect(x0, y0, f, 3) || inRect(x1, y1, f, 3) || inRect(x1, y0, f, 3) || inRect(x0, y1, f, 3)))
          casa({ x0, x1, y0, y1, h: 4 + ((rnd() * 4) | 0), wall: walls[(rnd() * walls.length) | 0], z0: PIANO });
        y0 = y1 + (rnd() < 0.25 ? 3 : 1);
      }
      x0 += bw + 3;
    }
    for (const [x, y] of [[20, 70], [40, 90], [60, 112], [30, 108]]) lamp(x, y, PIANO);
    for (const [x, y] of [[10, 50], [10, 70], [10, 92], [8, 112]]) tree(x, y, PIANO);
  }

  /* ---------- Sassi: domy z tufu na tarasach ---------- */
  function buildSassi() {
    seed(1993);
    for (let gx = 2; gx < N - 3; gx += 6) for (let gy = 2; gy < N - 3; gy += 6) {
      const x0 = gx + ((rnd() * 2) | 0), y0 = gy + ((rnd() * 2) | 0), x1 = x0 + 3 + ((rnd() * 2) | 0), y1 = y0 + 3 + ((rnd() * 2) | 0);
      if (x1 >= N - 1 || y1 >= N - 1) continue;
      if (![[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([x, y]) => sassi(x, y))) continue;
      // przed tarasami z jedzeniem (od strony +x i +y) wolne pole, żeby domy ich nie zasłaniały
      const near = (f: number[]) => x1 >= f[0] - 1 && x0 <= f[1] + 7 && y1 >= f[2] - 1 && y0 <= f[3] + 7;
      const h = 3 + ((rnd() * 3) | 0), hi = Math.max(lev(x0, y0), lev(x1, y0), lev(x0, y1), lev(x1, y1));
      if (FLATS.some((f) => inRect(x0, y0, f, 1) || inRect(x1, y1, f, 1) || inRect(x0, y1, f, 1) || inRect(x1, y0, f, 1))) continue;
      // niżej niż taras: dom może stać przed nim
      if (FLATS.some((f) => near(f) && hi + h >= f[4])) continue;
      if (Math.hypot(x0 + 2 - IDRIS[0], y0 + 2 - IDRIS[1]) < 10 || inRect(x0, y0, [102, 113, 48, 58], 2)) continue;
      if (rnd() < 0.12) continue;
      grotta({ x0, x1, y0, y1, h, tiles: rnd() < 0.3, lit: rnd() < 0.6 });
    }
    // drzewa figowe i oliwne w lukach między domami
    for (let i = 0; i < 160; i++) {
      const x = 2 + ((rnd() * (N - 4)) | 0), y = 2 + ((rnd() * (N - 4)) | 0), z = lev(x, y);
      if (!sassi(x, y) || FLATS.some((f) => inRect(x, y, f, 1)) || get(x, y, z + 1) || get(x + 1, y, z + 1) || get(x, y + 1, z + 1) || get(x - 1, y, z + 1) || get(x, y - 1, z + 1)) continue;
      if (rnd() < 0.5) tree(x, y, z, false, ['olive1', 'olive2', 'olive1']);
    }
  }

  /* ---------- Civita: katedra z dzwonnicą na ostrodze, scenografia ---------- */
  function buildCathedral() {
    const Z = 20, [X0, X1, Y0, Y1] = [58, 76, 46, 54], CY = 50;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const e = x === X0 || x === X1 || y === Y0 || y === Y1;
      for (let z = 1; z <= 11; z++) {
        let m: Mat = 'mtTuf3';
        if (x === X1) {
          const c = Math.abs(y - CY);
          if (c <= 1 && z <= 4) m = 'door'; else if (c <= 2 && z <= 5) m = 'mtTuf';
          else if (z >= 7 && z <= 10 && Math.hypot(y - CY, z - 8.5) <= 1.7) m = (y + z) % 2 ? 'sg1' : 'sg3';
          else if (z === 11) m = 'mtTuf';
        } else if (e && (x - X0) % 3 === 1 && z >= 6 && z <= 8) m = 'winD';
        else if (z === 11 && e) m = 'mtTuf';
        set(x, y, Z + z, m);
      }
      const k = Math.min(y - Y0, Y1 - y);
      for (let z = 0; z <= k; z++) set(x, y, Z + 12 + z, (x + z) & 1 ? 'terra' : 'terra2');
    }
    // dzwonnica przy północnym boku
    for (let y = 55; y <= 58; y++) for (let x = 58; x <= 61; x++) for (let z = 1; z <= 24; z++) {
      const e = x === 58 || x === 61 || y === 55 || y === 58, mid = (x === 59 || x === 60) !== (y === 56 || y === 57);
      set(x, y, Z + z, z >= 19 && z <= 21 && e && mid ? 0 : z === 24 || z === 17 ? 'mtTuf' : 'mtTuf3');
    }
    B(59, 60, 56, 57, Z + 25, Z + 26, 'mtTuf'); set(59, 56, Z + 27, 'iron');
    light({ x: 79, y: 50, z: Z + 6, r: 16, c: [1, 0.9, 0.7], p: 0.5 });
    // domy Civity wokół placu
    seed(1270);
    for (const [x0, x1, y0, y1] of [[46, 52, 40, 46], [46, 52, 50, 56], [82, 87, 40, 45], [82, 87, 58, 63], [62, 68, 64, 68], [70, 76, 64, 68]]) grotta({ x0, x1, y0, y1, h: 4 + ((rnd() * 2) | 0), tiles: true, lit: true });
    for (const [x, y] of [[66, 44], [79, 56]]) lamp(x, y, Z);
  }

  /* ---------- Madonna de Idris na skale i San Pietro Caveoso nad wąwozem, scenografia ---------- */
  function buildChurches() {
    const [cx, cy] = IDRIS, top = lev(cx, cy);
    B(cx - 1, cx + 1, cy - 1, cy + 1, top + 1, top + 3, (x, y, z) => (x === cx + 1 && y === cy && z <= top + 2 ? 'door' : 'mtTuf3'));
    set(cx, cy, top + 4, 'mtTuf3'); set(cx, cy, top + 5, 'iron');
    const Z = lev(107, 53);
    B(104, 110, 50, 56, Z + 1, Z + 7, (x, y, z) => (x === 110 && Math.abs(y - 53) <= 1 && z <= Z + 3 ? 'door' : x === 110 && y === 53 && z === Z + 5 ? 'sg2' : 'mtTuf3'));
    for (let k = 0; k <= 3; k++) B(104, 110, 50 + k, 56 - k, Z + 8 + k, Z + 8 + k, 'terra2');
    B(108, 110, 57, 59, Z + 1, Z + 12, (x, y, z) => (z >= Z + 9 && z <= Z + 10 && (x === 109 || y === 58) ? 0 : 'mtTuf'));
    B(108, 110, 57, 59, Z + 13, Z + 13, 'terra');
    light({ x: 112, y: 53, z: Z + 4, r: 12, c: [1, 0.9, 0.7], p: 0.5 });
  }

  /* ---------- Gravina: kładka linowa, otwory grot w Murgii, kozy ---------- */
  function buildGravina() {
    for (let e = 56; e <= 88; e++) for (const dx of [0, 1]) {
      const x = Math.floor((118 + e) / 2) + dx, y = 118 - Math.floor((118 + e) / 2);
      if (x >= N || y < 0) continue;
      const sag = Math.round(2 * Math.sin((Math.PI * (e - 56)) / 32)), z = 7 - sag;
      if (lev(x, y) >= z) continue;
      set(x, y, z, 'wood2'); if (e % 2 === 0) set(x, y, z + 1, 'rope');
    }
    seed(1952);
    for (let i = 0; i < 26; i++) {
      const x = (rnd() * N) | 0, y = (rnd() * N) | 0, e = x - y;
      if (e < GR0 || stream(x, y)) continue;
      const z = lev(x, y);
      if (!get(x, y, z + 1) && !get(x + 1, y, z + 1)) { set(x, y, z + 1, 'mtScrub'); if (rnd() < 0.4) set(x, y, z + 2, 'mtScrub2'); }
    }
    for (const [x, y] of [[108, 14], [112, 20], [104, 6], [116, 12]]) { const z = lev(x, y); set(x, y, z + 1, 'mtGoat'); set(x + 1, y, z + 1, 'mtGoat'); set(x + 1, y, z + 2, 'mtGoat'); }
  }

  /* ---------- jedzenie w Sasso Caveoso: piec publiczny, vicinato z crapiatą, osteria w skale ---------- */
  function buildFood() {
    // piec publiczny: wylot pieca na ścianie +x, ława z bochnami w kształcie rogala, stół ze stemplami, chłopiec z deską ciasta na głowie
    tag(T.forno);
    let Z = 14;
    for (let y = 84; y <= 92; y++) for (let x = 74; x <= 80; x++) {
      for (let z = 1; z <= 6; z++) {
        let m: Mat = h3(x, y, z) < 0.5 ? 'mtTuf2' : 'mtTuf';
        if (x === 80 && (y === 87 || y === 88) && z <= 2) m = 'fire';
        else if (x === 80 && (y === 87 || y === 88) && z === 3) m = 'mtCave';
        else if (x === 80 && y === 90 && z <= 3) m = 'door';
        else if (y === 92 && x === 77 && z === 4) m = 'winL';
        set(x, y, Z + z, m);
      }
      const k = Math.min(y - 84, 92 - y);
      for (let z = 0; z <= Math.min(k, 2); z++) set(x, y, Z + 7 + z, 'mtRoof');
    }
    { const z = w.topZ(76, 86); set(76, 86, z + 1, 'chim'); set(76, 86, z + 2, 'chimT'); chimney(76, 86, z + 3, true); }
    // ławy: upieczone rogale i surowe bochny czekające na piec
    B(82, 82, 85, 91, Z + 1, Z + 1, 'wood2');
    for (const y of [85, 88]) { set(82, y, Z + 2, 'mtPane'); set(82, y + 1, Z + 2, 'mtPane2'); }
    set(82, 91, Z + 2, 'mtPane');
    B(84, 84, 85, 90, Z + 1, Z + 1, 'wood2');
    for (const y of [85, 87, 89]) { set(84, y, Z + 2, 'mtDough'); set(84, y + 1, Z + 2, 'mtDough'); }
    // stemple rodzin na stole
    B(86, 87, 88, 90, Z + 1, Z + 1, 'wood'); set(86, 88, Z + 2, 'mtStamp'); set(87, 89, Z + 2, 'mtStamp'); set(86, 90, Z + 2, 'mtStamp'); set(87, 90, Z + 2, 'mtDough');
    seed(37);
    person(81, 89, Z + 1, 'cWhite'); person(85, 95, Z + 1, 'cRed');
    // chłopiec z deską ciasta na głowie
    person(87, 95, Z + 1, 'cBlue'); B(86, 88, 95, 95, Z + 4, Z + 4, 'wood2'); set(86, 95, Z + 5, 'mtDough'); set(88, 95, Z + 5, 'mtDough');
    light({ x: 81, y: 87.5, z: Z + 2, r: 11, c: [1, 0.7, 0.35], p: 1 });

    // vicinato: domy wokół wspólnego dziedzińca, miedziany kocioł crapiaty na ogniu, długi stół
    tag(T.crapiata);
    Z = 10;
    seed(41);
    grotta({ x0: 99, x1: 102, y0: 80, y1: 87, h: 5, wall: 'mtTuf', g: () => Z, lit: true });
    grotta({ x0: 103, x1: 109, y0: 80, y1: 82, h: 5, wall: 'mtTuf2', g: () => Z, lit: true });
    grotta({ x0: 110, x1: 113, y0: 80, y1: 83, h: 4, wall: 'mtTuf3', g: () => Z });
    B(106, 108, 85, 87, Z + 1, Z + 1, (x, y) => ((x + y) % 2 ? 'fire' : 'iron'));
    B(106, 108, 85, 87, Z + 2, Z + 3, 'copper');
    B(106, 108, 85, 87, Z + 4, Z + 4, (x, y) => ((x === 106 || x === 108) && (y === 85 || y === 87) ? 'copper' : (x + y) % 3 ? 'mtCrap' : 'mtCeci'));
    person(105, 88, Z + 1, 'cWhite');
    B(103, 111, 91, 91, Z + 1, Z + 1, 'wood');
    for (let x = 103; x <= 111; x++) set(x, 91, Z + 2, x % 3 === 0 ? 'mtPane' : x % 3 === 1 ? 'mtCrap' : 'wineR');
    for (let x = 103; x <= 111; x += 2) { person(x, 90, Z + 1); if (h3(x, 3, 1) < 0.7) person(x, 92, Z + 1); }
    person(112, 87, Z + 1, 'cYel');
    light({ x: 107, y: 86, z: Z + 3, r: 10, c: [1, 0.7, 0.35], p: 1 }); light({ x: 107, y: 91, z: Z + 4, r: 10, c: WARM, p: 0.9 });

    // osteria w skale: wykuta fasada z łukowym wejściem, stoły z miskami lagane e ceci
    tag(T.osteria);
    Z = 18;
    for (let y = 106; y <= 118; y++) for (let x = 86; x <= 88; x++) for (let z = 1; z <= 6; z++) {
      const arch = x === 88 && y >= 110 && y <= 113 && (z <= 3 || (z === 4 && y >= 111 && y <= 112));
      set(x, y, Z + z, arch ? 'mtCave' : z === 6 ? 'mtRoof' : h3(x, y, z) < 0.5 ? 'mtRock' : 'mtTuf2');
    }
    set(88, 114, Z + 4, 'gold');
    for (const [x, y] of [[91, 108], [91, 115], [95, 111], [95, 117]]) {
      set(x, y, Z + 1, 'wood'); set(x, y + 1, Z + 1, 'wood');
      set(x, y, Z + 2, 'mtLag'); set(x, y + 1, Z + 2, (x + y) % 2 ? 'mtCeci' : 'mtBay');
      person(x - 1, y, Z + 1); if (h3(x, y, 2) < 0.7) person(x + 1, y + 1, Z + 1);
    }
    person(89, 112, Z + 1, 'cWhite');
    lamp(97, 107, Z);
    light({ x: 89, y: 111.5, z: Z + 2, r: 10, c: WARM, p: 0.95 });
    tag(0);
  }

  const WALK = [[14, 60, 14, 116, 2.4], [30, 66, 70, 106, 2.6], [57, 63, 79, 63, 2.2], [76, 98, 76, 112, 1.8]];
  function buildPeople() {
    seed(1528);
    for (let i = 0; i < 60; i++) {
      const x = (rnd() * N) | 0, y = (rnd() * N) | 0, z = lev(x, y) + 1;
      const ok = x - y < PE || inRect(x, y, FLATS[3]);
      if (!ok || get(x, y, z) || get(x, y, z + 1) || get(x + 1, y, z) || get(x, y + 1, z) || get(x - 1, y, z) || get(x, y - 1, z)) continue;
      person(x, y, z);
    }
  }

  /* ---------- pastwiska z krowami podolica (działka (0, 1), na północny zachód) ---------- */
  // Tylna działka: przód (duże x) zasłania Piano, więc wszystko stoi przy małym x, na cokole z = 8.
  function buildPascoli() {
    const H = (x: number, y: number) => 8 + Math.round(bump(x, y, 4, 30, 16, 5) + bump(x, y, 8, 4, 12, 3));
    plot(0, 1, T.pascoli, () => 'soil', () => {
      raise(H, (x, y) => grass(x, y));
      seed(1996);
      for (let i = 0; i < 60; i++) {
        const x = 1 + ((rnd() * 38) | 0), y = 1 + ((rnd() * 38) | 0);
        // dęby po brzegach i w głębi, łąka z krowami (x 4–24) zostaje odkryta
        if ((x <= 14 && y >= 10 && y <= 24) || (x >= 4 && x <= 24 && y >= 3 && y <= 38 && rnd() < 0.85) || get(x, y, H(x, y) + 1) || get(x + 1, y, H(x + 1, y) + 1)) continue;
        oak(x, y, H(x, y));
      }
      // stajnia z kamienia, żerdź z caciocavallo wiszącymi parami
      const Z = H(8, 16);
      for (let y = 12; y <= 20; y++) for (let x = 3; x <= 9; x++) {
        const e = x === 3 || x === 9 || y === 12 || y === 20;
        for (let z = 1; z <= 4; z++) set(x, y, Z + z, e ? (x === 9 && y === 16 && z <= 2 ? 'door' : h3(x, y, z) < 0.5 ? 'stoneG' : 'wallS') : z === 4 ? 'wood2' : 0);
        const k = Math.min(y - 12, 20 - y);
        for (let z = 0; z <= Math.min(k, 2); z++) set(x, y, Z + 5 + z, (x + z) & 1 ? 'terra' : 'terra2');
      }
      set(5, 14, Z + 8, 'chim'); set(5, 14, Z + 9, 'chimT'); chimney(5, 14, Z + 10, true);
      for (const y of [12, 21]) B(12, 12, y, y, Z + 1, Z + 5, 'wood2');
      B(12, 12, 12, 21, Z + 5, Z + 5, 'wood2');
      for (let y = 13; y <= 20; y++) { if (y % 3 === 0) continue; set(12, y, Z + 4, 'rope'); set(12, y, Z + 3, 'mtCacio'); set(12, y, Z + 2, 'mtCacio'); }
      person(11, 23, Z + 1, 'cWhite');
      for (const [x, y] of [[14, 6], [18, 30], [6, 33], [20, 14], [16, 36]]) cow(x, y, H(x, y));
      light({ x: 11, y: 17, z: Z + 3, r: 9, c: WARM, p: 0.85 });
    });
  }

  /* ---------- Picerno: wieś na pagórku, suszarnia lucaniki, chlewik, stół ze strascinati (działka (0, 2), na zachód) ---------- */
  function buildPicerno() {
    const H = (x: number, y: number) => 1 + Math.round(bump(x, y, 2, 2, 22, 7));
    plot(0, 2, T.picerno, (x, y) => grass(x, y), () => {
      raise(H, (x, y, h) => (h >= 5 ? ((x + y) % 3 ? 'side1' : 'paveL') : grass(x, y)));
      seed(2018);
      for (const [x0, x1, y0, y1] of [[1, 6, 1, 7], [8, 13, 1, 6], [1, 6, 9, 14], [15, 19, 1, 6]]) grotta({ x0, x1, y0, y1, h: 5, g: H, tiles: true, wall: (['genC', 'mtTuf3', 'czWh'] as Mat[])[(rnd() * 3) | 0], lit: true });
      // salumificio
      const sg = () => H(21, 10);
      grotta({ x0: 16, x1: 25, y0: 9, y1: 15, h: 5, g: sg, tiles: true, wall: 'czWh', lit: true });
      // suszarnia: lucanica przewieszona przez żerdzie
      const Z = H(24, 22);
      for (const y of [19, 25]) {
        for (const x of [18, 32]) B(x, x, y + 1, y + 1, Z + 1, Z + 5, 'wood2');
        B(18, 32, y + 1, y + 1, Z + 5, Z + 5, 'wood2');
        for (let x = 19; x <= 31; x++) { if (x % 2) continue; for (let z = Z + 2; z <= Z + 4; z++) { set(x, y, z, 'mtLuc'); set(x, y + 2, z, 'mtLuc2'); } }
      }
      person(34, 23, Z + 1, 'cWhite');
      // chlewik
      for (let y = 29; y <= 38; y++) for (let x = 2; x <= 13; x++) if ((x === 2 || x === 13 || y === 29 || y === 38) && (x + y) % 2 === 0) set(x, y, H(x, y) + 1, 'wood2');
      for (const [x, y] of [[5, 32], [9, 34], [6, 36]]) { const z = H(x, y); set(x, y, z + 1, 'pigP'); set(x + 1, y, z + 1, 'pigP'); set(x + 2, y, z + 1, 'pigP'); set(x + 2, y, z + 2, 'pigP'); }
      // stół ze strascinati: ciasto przeciągane palcami po desce
      const Zt = H(30, 32);
      B(28, 33, 31, 33, Zt + 1, Zt + 1, 'wood');
      for (let x = 28; x <= 33; x++) for (let y = 31; y <= 33; y++) if ((x + y) % 2 === 0) set(x, y, Zt + 2, x < 30 ? 'semola' : 'mtLag');
      person(31, 35, Zt + 1, 'cRed'); person(26, 32, Zt + 1, 'cWhite');
      light({ x: 30, y: 30, z: Zt + 3, r: 9, c: WARM, p: 0.85 });
    });
  }

  /* ---------- Sarconi i Moliterno: fasola na tyczkach, owce i kozy, sery, wieża zamku (działka (1, 2), na południowy zachód) ---------- */
  // Przednia działka: przy małym y (tuż przed kaflem głównym) trzymamy się nisko, z ≤ 4 + y / 2.
  function buildSarconi() {
    plot(1, 2, T.sarconi, (x, y) => (x >= 26 && y <= 11 ? 'aia' : y <= 21 ? (x % 4 === 2 ? 'soil2' : 'soil') : grass(x, y)), () => {
      // tyczki fasoli z liśćmi i strąkami
      for (let y = 4; y <= 20; y += 4) for (let x = 2; x <= 22; x += 4) {
        const hgt = Math.min(5, 3 + (y >> 3));
        for (let z = 1; z <= hgt; z++) set(x, y, z, z === hgt ? 'stake' : h3(x, y, z) < 0.3 ? 'mtBean' : 'mtBeanL');
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let z = 1; z <= hgt - 2; z++) if (h3(x + dx, y + dy, z) < 0.6) set(x + dx, y + dy, z, z % 2 ? 'mtBeanL' : 'mtBeanL2');
      }
      // płachta z łuskaną fasolą: kremowa z czerwonymi plamkami
      for (let y = 3; y <= 9; y++) for (let x = 27; x <= 34; x++) set(x, y, 1, h3(x, y, 1) < 0.3 ? 'mtBean2' : 'mtBean');
      person(30, 11, 1, 'cYel'); person(24, 14, 1, 'cBlue');
      light({ x: 30, y: 7, z: 3, r: 8, c: WARM, p: 0.7 });
      // Moliterno: owce i kozy na łące, stół z serami, wieża zamku nad domami
      tag(T.moliterno);
      seed(2010);
      for (let i = 0; i < 14; i++) {
        const x = 2 + ((rnd() * 18) | 0), y = 24 + ((rnd() * 14) | 0);
        if (get(x, y, 1) || get(x + 1, y, 1)) continue;
        const m: Mat = rnd() < 0.65 ? 'mtSheep' : 'mtGoat';
        set(x, y, 1, m); set(x + 1, y, 1, m); set(x + 1, y, 2, m);
      }
      person(12, 31, 1, 'cGreen');
      B(24, 29, 25, 26, 1, 1, 'wood');
      for (const x of [24, 27]) { B(x, x + 1, 25, 26, 2, 2, 'mtCan2'); set(x, 25, 3, 'mtCan'); set(x + 1, 26, 3, 'mtCan'); }
      person(26, 28, 1, 'cWhite');
      for (const [x0, x1, y0, y1] of [[22, 27, 32, 38], [29, 33, 33, 38]]) grotta({ x0, x1, y0, y1, h: 5, g: () => 0, tiles: true, wall: 'mtTuf3', lit: true });
      for (let y = 26; y <= 31; y++) for (let x = 34; x <= 38; x++) {
        const e = x === 34 || x === 38 || y === 26 || y === 31;
        for (let z = 1; z <= 12; z++) if (e || z === 12) set(x, y, z, z === 8 && (x === 38 || y === 31) && (x + y) % 2 ? 'slit' : h3(x, y, z) < 0.5 ? 'stoneG' : 'wallS');
        if (e && (x + y) % 2 === 0) set(x, y, 13, 'stoneG');
      }
      light({ x: 26, y: 27, z: 3, r: 8, c: WARM, p: 0.7 });
    });
  }

  /* ---------- Senise i Rotonda: dom z sertami papryki, pole czerwonych bakłażanów (działka (2, 2), na południe) ---------- */
  // Przedni róg: przy tylnym rogu działki (małe x + y) tylko niskie rośliny.
  function buildSenise() {
    plot(2, 2, T.rotonda, (x, y) => (x + y >= 44 ? ((x + y) % 4 ? 'aia' : 'paveL') : x % 3 === 1 ? 'soil2' : 'soil'), () => {
      for (let y = 1; y <= 36; y++) for (let x = 1; x <= 36; x++) {
        if (x + y >= 42 || x % 3 !== 1) continue;
        const k = h3(x, y, 4);
        if (k < 0.15) continue;
        set(x, y, 1, k < 0.45 ? (k < 0.3 ? 'mtMel' : 'mtMel2') : 'mtMelL');
        if (k > 0.6) set(x, y, 2, 'mtMelL');
      }
      person(16, 14, 1, 'cRed');
      // Senise: wysoki dom z balkonami, z których zwisają długie serte papryki
      tag(T.senise);
      seed(1996);
      for (let y = 26; y <= 34; y++) for (let x = 24; x <= 34; x++) {
        const e = x === 24 || x === 34 || y === 26 || y === 34;
        for (let z = 1; z <= 10; z++) set(x, y, z, z === 10 ? 'trimW' : e && (x === 34 || y === 34) && (x + y) % 3 === 0 && z % 4 !== 1 ? (z <= 3 ? 'door' : 'winD') : 'mtTuf3');
        const d = Math.min(x - 24, 34 - x, y - 26, 34 - y);
        for (let k = 1; k <= Math.min(d, 2); k++) set(x, y, 10 + k, (x + y + k) & 1 ? 'terra' : 'terra2');
      }
      for (let y = 26; y <= 34; y++) set(35, y, 7, 'iron');
      for (let x = 24; x <= 34; x++) set(x, 35, 7, 'iron');
      for (let y = 27; y <= 33; y += 2) for (let z = 1; z <= 6; z++) set(36, y, z, (y + z) % 2 ? 'mtCrus' : 'mtCrus2');
      for (let x = 25; x <= 33; x += 2) for (let z = 1; z <= 6; z++) set(x, 36, z, (x + z) % 2 ? 'mtCrus' : 'mtCrus2');
      // stojak z sertami na podwórzu
      for (const y of [22, 30]) B(38, 38, y, y, 1, 7, 'wood2');
      B(38, 38, 22, 30, 7, 7, 'wood2');
      for (let y = 23; y <= 29; y += 2) for (let z = 2; z <= 6; z++) set(38, y, z, (y + z) % 2 ? 'mtCrus2' : 'mtCrus');
      person(37, 34, 1, 'cWhite');
      light({ x: 36, y: 30, z: 6, r: 10, c: WARM, p: 0.9 });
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
    // pustułki krążą nad Graviną
    for (let i = 0; i < 8; i++) {
      const a = t * (0.45 + i * 0.06) + i * 1.7, rr = 5 + (i % 4) * 4, x = Math.round(98 + Math.cos(a) * rr), y = Math.round(22 + i * 3 + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 22 + (i % 3) * 3 + Math.round(Math.sin(t * 1.5 + i) * 2), M.pig1);
    }
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // Senise: przechodzień wzdłuż frontu domu z sertami
    const px = SLOT[2], py = SLOT[2], v = (t * 1.4) % 24, y = Math.round(v < 12 ? 24 + v : 48 - v);
    o.push(px + 39, py + Math.min(39, y), 1, M.jeans, px + 39, py + Math.min(39, y), 2, M.cBlue, px + 39, py + Math.min(39, y), 3, M.skin);
  }

  buildGround(); buildPiano(); buildSassi(); buildCathedral(); buildChurches(); buildGravina(); buildFood(); buildPeople();
  buildPascoli(); buildPicerno(); buildSarconi(); buildSenise();
  return { actors, plotActors };
}

const WIKI = 'https://it.wikipedia.org/wiki/';
export const MATERA: City = {
  id: 'matera', name: 'Matera', label: 'MATERA',
  lede: 'Matera is the city of the Sassi: two quarters of houses cut into the rock, the Sasso Barisano and the Sasso Caveoso, with the Civita and its cathedral on the spur between them, above the gorge of the Gravina. In the Sasso Caveoso are a public oven with horn-shaped loaves, a courtyard cooking crapiata in a copper pot and an osteria in the rock with lagane e ceci. Around it: Podolica cows on the upland pastures and the lucanica of Picerno to the west, the beans of Sarconi and the cheese of Moliterno to the south-west, and the dried peppers of Senise and the red aubergines of Rotonda to the south.',
  alt: 'Isometric pixel-art model of Matera: a slope of small sand-coloured stone houses stepping down in terraces, their flat roofs forming the lanes above, with dark cave doorways in the rock between them. On the ridge in the middle stands a pale stone cathedral with a tiled roof and a tall bell tower; on the left is the upper town with red-tiled roofs. To the right a green gorge with a stream and a rope bridge, and beyond it a low scrubby plateau with goats and cave openings. In front, on stone terraces: an oven with a glowing mouth and benches of brown horn-shaped loaves, a courtyard with a copper pot over a fire and a long table of people, and a rock-cut doorway with tables. Around the town are four small plots: a hilly pasture with oaks, grey long-horned cows and a stone hut with yellow cheeses hanging in pairs; a hill village with racks of dark red sausages and a pen of pink pigs; a field of bean poles, a sheet of cream beans, sheep and goats and a castle tower; and a field of small red aubergines beside a tall house hung with long strings of red peppers.',
  dishes: ['pane-di-matera', 'crapiata', 'lagane-e-ceci', 'lucanica', 'strascinati', 'caciocavallo-podolico', 'canestrato-di-moliterno', 'fagioli-di-sarconi', 'peperoni-cruschi', 'melanzana-rossa-di-rotonda'],
  north: [-1, -1],
  // Tylko miejsca związane z jedzeniem. Katedra, kościoły, kładka i groty Murgii są scenografią bez tagów.
  tags: [
    { id: 'forno', name: 'Forno · pane di Matera', text: 'A public oven in the Sasso Caveoso. Families made the dough at home and a boy collected it from the houses around. Before baking, the baker marked each loaf with the initials of the head of the family, from a stamp of wood or terracotta.', dishes: ['pane-di-matera'], more: [
      ['The shape', 'Over the centuries the loaf took its horn shape, the cornetto, unique among Italian breads. A tall loaf, pane alto, is also allowed.'],
      ['The dough', 'Sourdough with a long rise, durum wheat semola, salt and water, baked in a wood-fired oven.'],
      ['Three cuts', 'Three knife cuts in the dough stood for the Holy Trinity.'],
      ['The stamps', 'Every family had its own stamp. Many are now in the Domenico Ridola national archaeological museum in Matera.'],
      ['The label', 'Pane di Matera has been a PGI since 2008.']],
      src: [['Wikipedia (it): Pane di Matera', WIKI + 'Pane_di_Matera']] },
    { id: 'crapiata', name: 'Vicinato · crapiata', text: 'A vicinato, a courtyard shared by the houses around it. A big copper pot boils over an open fire: crapiata, a soup of the new harvest’s legumes and grains, with chickpeas, cicerchie, beans, broad beans, wheat, lentils and new potatoes.', dishes: ['crapiata'], more: [
      ['Salt only', 'The only seasoning allowed was salt.'],
      ['Together', 'Everyone contributes, and it is eaten outdoors, in company, in the neighbourhoods of the Sassi. It is celebrated every 1 August with music and dancing.'],
      ['At the table', 'It comes with Matera bread and primitivo wine from Matera.'],
      ['The label', 'A traditional food product of Basilicata (PAT) since 2022.']],
      src: [['Wikipedia (it): Crapiata', WIKI + 'Crapiata']] },
    { id: 'osteria', name: 'Osteria · lagane e ceci', text: 'An osteria cut into the rock, at the top of the Sasso Caveoso. Lagane e ceci is pasta with chickpeas, garlic or leek, and bay leaf.', dishes: ['lagane-e-ceci'], more: [
      ['Lagane', 'An old pasta shape like tagliatelle, a little shorter and thicker.'],
      ['The brigand’s dish', 'It is also called piatto del brigante: the Lucanian brigands of the 1800s are said to have loved it.']],
      src: [['Wikipedia (it): Cucina lucana', WIKI + 'Cucina_lucana']] },
    { id: 'pascoli', name: 'Pastures · caciocavallo podolico', text: 'In the uplands west of Matera: Podolica cows among the oaks, and a stone hut with caciocavallo hanging in pairs. The cows live out in the open all their lives: in winter in low woods, the rest of the year in the mountains above 800 metres.', dishes: ['caciocavallo-podolico'], more: [
      ['The milk', 'Only the milk of Podolica cows, made in the traditional way and only at certain times of the year.'],
      ['Aged', 'It can be aged for five or six years.'],
      ['At the table', 'It is eaten only at the table, usually at the end of the meal.'],
      ['The breed', 'Podolica cows are raised in the inland South: Abruzzo, Basilicata, Calabria, Campania, Molise and Puglia.']],
      src: [['Wikipedia (it): Caciocavallo podolico', WIKI + 'Caciocavallo_podolico'], ['Wikipedia (it): Podolica', WIKI + 'Podolica']] },
    { id: 'picerno', name: 'Picerno · lucanica', text: 'West of Matera, in the province of Potenza: a village with racks of Lucanica di Picerno, a pen of pigs and a table where strascinati are made.', dishes: ['lucanica', 'strascinati'], more: [
      ['The sausage', 'Pork only, flavoured with wild fennel seed; one variant adds sweet or hot chilli. It is curved into a U.'],
      ['The name', 'Varro wrote that a sausage was called lucanica because the Roman soldiers had learnt to make it from the Lucanians.'],
      ['The label', 'Lucanica di Picerno has been a PGI since 2018. It is made in Picerno, Tito, Satriano di Lucania and other towns of the province.'],
      ['Strascinati', 'Egg-free pasta dragged with the fingers across a wide wooden board: one side smooth, the other ridged to hold the sauce. In Basilicata some use four or even eight fingers, for pieces over 12 cm across.'],
      ['In Tito', 'Strascinati with chopped mint, lard, peperone crusco and horseradish.']],
      src: [['Wikipedia (it): Salsiccia Lucanica di Picerno', WIKI + 'Salsiccia_Lucanica_di_Picerno'], ['Wikipedia (it): Luganega', WIKI + 'Luganega'], ['Wikipedia (it): Strascinati', WIKI + 'Strascinati'], ['Wikipedia (it): Cucina lucana', WIKI + 'Cucina_lucana']] },
    { id: 'sarconi', name: 'Sarconi · beans', text: 'South-west of Matera, in the Val d’Agri: beans climbing on poles, and shelled beans spread out on a sheet.', dishes: ['fagioli-di-sarconi'], more: [
      ['Varieties', 'More than 20 local types are grown, dwarf and climbing; only some are covered by the PGI. Ciuoto, or Regina, is cream white with red streaks.'],
      ['Quick to cook', 'They have more simple sugars and less starch than other beans, so they cook fast.'],
      ['On the map', 'An 1865 map of the Kingdom of the Two Sicilies marks them with a sack of legumes.'],
      ['The label', 'A PGI since 1996 (Regulation (EC) No 1263/96).']],
      src: [['Wikipedia (it): Fagiolo di Sarconi', WIKI + 'Fagiolo_di_Sarconi']] },
    { id: 'moliterno', name: 'Moliterno · canestrato', text: 'Next to Sarconi, in the same bean-growing area: Moliterno, with sheep and goats on the pasture and a table of canestrato cheeses.', dishes: ['canestrato-di-moliterno'], more: [
      ['The milk', 'Sheep’s and goat’s milk from flocks grazing free.'],
      ['Two seasons', 'In summer the flocks grazed by the sea and the cheese was fatter; in winter they were on the mountain pastures.'],
      ['The name', 'Moliterno comes from the Latin mulcternum, the place where milk is drawn and curdled.'],
      ['The label', 'A PGI since 2010 (Regulation (EU) No 441/2010).']],
      src: [['Wikipedia (it): Canestrato di Moliterno', WIKI + 'Canestrato_di_Moliterno'], ['Wikipedia (it): Fagiolo di Sarconi', WIKI + 'Fagiolo_di_Sarconi']] },
    { id: 'senise', name: 'Senise · peperoni cruschi', text: 'South of Matera, where the pepper fields follow the Sinni and Agri valleys: a house hung with serte, long strings of peppers drying in the air.', dishes: ['peperoni-cruschi'], more: [
      ['Serte', 'The dried peppers come in strings 1.5 to 2 metres long, hung in sunny, airy places out of direct sun, then given a quick pass in the oven.'],
      ['Crusco', 'The dried pepper, crusco, is an essential part of Lucanian cooking. Ground, it is called zafaran p’sat.'],
      ['History', 'Farmers in Senise selected the variety between 1500 and 1600.'],
      ['The label', 'A PGI since 1996 (Regulation (EC) No 1263/96).']],
      src: [['Wikipedia (it): Peperone di Senise', WIKI + 'Peperone_di_Senise']] },
    { id: 'rotonda', name: 'Rotonda · red aubergine', text: 'Further south, in the Pollino massif: a field of red aubergines. The plant looks like an aubergine, but its round fruit turns as red as a tomato.', dishes: ['melanzana-rossa-di-rotonda'], more: [
      ['Its names', 'Melanzana rossa di Rotonda, or melanzana a pomodoro: merlingiana a pummadora in Lucanian.'],
      ['From Africa', 'It probably came to Italy with soldiers back from the colonial wars of the late 1800s.'],
      ['Saved', 'It once risked dying out in Italy. It is a Slow Food Presidium and carries a PDO.']],
      src: [['Wikipedia (it): Solanum aethiopicum', WIKI + 'Solanum_aethiopicum']] },
  ],
  build,
};
