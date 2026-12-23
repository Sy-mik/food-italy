// Mediolan: Piazza del Duomo jako kafel główny i działki dookoła: risaia (pole ryżu, południowy zachód), Valtellina (północ)
// marcite z oborą (południe), Brianza (północ), Novara z piwnicą gorgonzoli (zachód)
// Mantova z dyniami nad Padem (południowy wschód) Bergamo z Città Alta i casoncelli (wschód)
// oraz pracownia panettone (północny zachód, tu bez geografii). Plan kolejnych działek: docs/PLAN-ROZWOJU.md, sekcja 13.
// Kod budujący pochodzi z prototypes/iso-capital-milano-v3.html. Nowa działka: funkcja z w.plot(i, j, …),
// wpis w tags (pole `more` to karta faktów, `dishes` to id dań z bazy) i ewentualny ruch w plotActors.
import { COATS, M, MATS, h3 } from '../materials';
import { N, SAT, SLOT, type City, type CityActors, type Mat, type MatFn, type World } from '../engine';

const marble = (x: number, y: number, z: number) => { const h = h3(x >> 1, y >> 1, z >> 1); return h < 0.6 ? 'mar1' : h < 0.85 ? 'mar2' : 'mar3'; };
const sg = (x: number, y: number, z: number) => { const h = h3(x, y, z >> 1); return h < 0.55 ? 'sg1' : h < 0.8 ? 'sg2' : 'sg3'; };

function build(w: World): CityActors {
  const { T, tag, set, get, B, topZ, strata, light, chimney, bulb, seed, rnd, person, palazzo, grass, plot, origin } = w;
  const pinnacle = (x: number, y: number, z0: number, h: number) => { for (let i = 0; i < h; i++) set(x, y, z0 + i, i >= h - 2 ? 'tip' : i % 3 === 2 ? 'pin2' : 'pin'); };
  const waterCells: number[][] = [];

  /* ---------- ground + cutaway base ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let m: string; tag(T.piazza);
      if (y >= 107) { tag(T.tram); m = (y === 109 || y === 112 || y === 114 || y === 117) ? 'rail' : 'cobble'; }
      else if (y === 106) m = 'kerb';
      else if (x >= 28 && x <= 92 && y >= 75 && y <= 105) {
        const u = (x - 28) % 8, v = (y - 75) % 8;
        m = (u === 0 || v === 0 || (u === 4 && v === 4)) ? 'paveL' : ((x + y) & 1 ? 'gran1' : 'gran2');
      } else { tag(T.city); m = h3(x, y, 0) < 0.5 ? 'side1' : 'side2'; }
      set(x, y, 0, m);
      strata(x, y);
    }
    // old foundations in the cutaway on the +x side (a nod to the baptistery remains under the forecourt)
    for (let y = 58; y <= 84; y++) for (let z = -8; z <= -3; z++) {
      const a = (y - 58) % 9;
      if (z === -3 || a === 0 || a === 8 || (z === -4 && (a === 1 || a === 7))) set(N - 1, y, z, 'brickR');
    }
    // metro tunnel in the cutaway on the +y side
    tag(T.metro);
    const y = N - 1;
    for (let x = 0; x < N; x++) {
      const st = x >= 34 && x <= 86;
      set(x, y, -4, 'tunC'); set(x, y, -10, 'ballast');
      for (let z = -9; z <= -5; z++) {
        let m = 'tunD';
        if (st) m = z === -9 ? (x % 2 ? 'plat' : 'platY') : z === -8 ? 'tile2' : z === -7 ? 'm1band' : 'tile';
        else if (z === -5 && x % 12 === 6) m = 'tunLight';
        set(x, y, z, m);
      }
    }
    for (const x of [38, 41, 47, 52, 53, 60, 66, 71, 72, 79, 83]) { set(x, y, -8, COATS[x % COATS.length]); set(x, y, -7, 'skin'); }
  }

  /* ---------- Duomo ---------- */
  function buildDuomo() {
    tag(T.duomo);
    const CX = 61.5, Y0 = 10, YE = 63, YF = YE + 1, mir = (x: number) => 123 - x;
    const topH = (d: number) => d < 8 ? 33 + Math.floor((8 - d) / 2) : d < 16 ? 25 + Math.floor((16 - d) / 3) : 20 + Math.floor((24 - d) / 3);
    B(34, 89, YF + 2, YF + 10, 1, 1, 'sagr');
    // five-aisled body with stepped roofs, lancet windows and clerestories
    for (let x = 38; x <= 85; x++) {
      const d = Math.abs(x - CX), th = topH(d), outer = x === 38 || x === 85;
      for (let y = Y0; y <= YE; y++) {
        const b = (y - Y0) % 6;
        for (let z = 1; z <= th; z++) {
          let m = z === th ? (y % 3 === 0 ? 'roofM2' : 'roofM') : marble(x, y, z);
          if (outer) {
            if (z <= 2) m = 'mar3'; else if (z === 4) m = 'butt';
            else if (z >= 6 && z <= 16 && b >= 2 && b <= 4) m = (b === 3 && z <= 13) ? 'trac' : (z === 16 && b !== 3) ? m : sg(x, y, z);
          }
          if ((x === 46 || x === 77) && (z === 23 || z === 24) && b === 3) m = sg(x, y, z);
          if ((x === 54 || x === 69) && z >= 28 && z <= 31 && (b === 2 || b === 4 || (b === 3 && z === 31))) m = sg(x, y, z);
          set(x, y, z, m);
        }
      }
    }
    // gablets over each window, lace cresting, piers, pinnacles and flying buttresses
    for (let y = Y0; y <= YE; y++) {
      const b = (y - Y0) % 6;
      for (const x of [38, 85]) {
        if (b >= 1 && b <= 5) set(x, y, 21, 'pin'); if (b >= 2 && b <= 4) set(x, y, 22, 'pin');
        if (b === 3) { set(x, y, 23, 'pin'); set(x, y, 24, 'tip'); }
      }
          if (b === 0) for (const s of [0, 1]) {
        const X = (x: number) => s ? mir(x) : x;
        for (let z = 1; z <= 22; z++) set(X(37), y, z, z <= 2 ? 'mar3' : z % 6 === 0 ? 'tip' : 'butt');
        for (let z = 1; z <= 10; z++) set(X(36), y, z, z <= 2 ? 'mar3' : 'butt');
        pinnacle(X(38), y, 21, 9); pinnacle(X(46), y, 26, 8); pinnacle(X(54), y, 34, 8);
        for (let x = 39; x <= 45; x++) set(X(x), y, 23 + Math.round((x - 39) * 0.5), 'butt2');
        for (let x = 47; x <= 53; x++) set(X(x), y, 28 + Math.round((x - 47) * 0.8), 'butt2');
      }
    }
    // transept
    for (let y = 22; y <= 39; y++) for (let x = 30; x <= 93; x++) {
      const inBody = x >= 38 && x <= 85, central = y >= 24 && y <= 37;
      const th = central ? 33 + Math.floor((7 - Math.abs(y - 30.5)) / 2) : 22;
      if (inBody) { if (central) for (let z = 1; z <= th; z++) if (!get(x, y, z)) set(x, y, z, z === th ? 'roofM' : marble(x, y, z)); continue; }
      const end = x === 30 || x === 93;
      for (let z = 1; z <= th; z++) {
        let m = z === th ? (x % 3 === 0 ? 'roofM2' : 'roofM') : marble(x, y, z);
        if (z <= 2) m = 'mar3'; else if (z === 4) m = 'butt';
        if (end && central) {
          const dy = Math.abs(y - 30.5);
          if (z >= 7 && ((z <= 20 && dy < 3) || (z === 21 && dy < 2) || (z === 22 && dy < 1))) m = (dy < 1 && z <= 18) ? 'trac' : sg(x, y, z);
        }
        if ((y === 22 || y === 39) && (x === 33 || x === 34 || x === 89 || x === 90) && z >= 6 && z <= 14) m = sg(x, y, z);
        set(x, y, z, m);
      }
    }
    for (const x of [30, 93]) {
      for (let y = 24; y <= 37; y++) {
        const g = 34 + Math.round((7 - Math.abs(y - 30.5)) * 0.9);
        for (let z = 30; z <= g; z++) if (!get(x, y, z)) set(x, y, z, marble(x, y, z));
        if (y % 2) set(x, y, g + 1, 'pin');
      }
      pinnacle(x, 31, 41, 6);
      for (const y of [22, 39]) pinnacle(x, y, 23, 10);
      const xo = x === 30 ? 29 : 94;
      for (const y of [24, 37]) { for (let z = 1; z <= 30; z++) set(xo, y, z, z <= 2 ? 'mar3' : z % 6 === 0 ? 'tip' : 'butt'); pinnacle(xo, y, 31, 9); }
    }
    // apse with its three great windows
    const aw = (y: number) => 24.5 - (9 - y) * 3.2, inA = (x: number, y: number) => y >= 3 && y <= 9 && Math.abs(x - CX) <= aw(y);
    for (let y = 3; y <= 9; y++) for (let x = 36; x <= 87; x++) {
      if (!inA(x, y)) continue;
      const d = Math.abs(x - CX), choir = d < aw(y) - 6 && y >= 6, th = choir ? 33 : 22;
      const edge = !inA(x + 1, y) || !inA(x - 1, y) || !inA(x, y - 1);
      for (let z = 1; z <= th; z++) {
        let m = z === th ? 'roofM' : marble(x, y, z);
        if (edge && z <= 2) m = 'mar3';
        if (edge && z >= 6 && z <= 18 && x % 5 !== 0) m = x % 5 === 2 ? 'trac' : sg(x, y, z);
        set(x, y, z, m);
      }
      if (edge && x % 5 === 0) pinnacle(x, y, 23, 8);
    }
    // tiburio (octagonal lantern tower), four stair turrets, the great spire
    const oct = (x: number, y: number, r: number) => { const dx = Math.abs(x - CX), dy = Math.abs(y - 30.5); return dx <= r && dy <= r && dx + dy <= r * 1.45; };
    const ring = (z0: number, z1: number, r: number, fn: (x: number, y: number, z: number, e: boolean) => Mat | null) => { for (let z = z0; z <= z1; z++) for (let y = 20; y <= 41; y++) for (let x = 51; x <= 72; x++) if (oct(x, y, r)) {
      const e = !oct(x + 1, y, r) || !oct(x - 1, y, r) || !oct(x, y + 1, r) || !oct(x, y - 1, r); const m = fn(x, y, z, e); if (m) set(x, y, z, m); } };
    ring(33, 45, 8.5, (x, y, z, e) => z === 45 ? 'roofM' : e && z >= 37 && z <= 42 && (x + y) % 3 !== 0 ? sg(x, y, z) : e && (z === 44 || z === 36) ? 'pin' : marble(x, y, z));
    ring(46, 46, 8.5, (x, y, z, e) => e && (x + y) % 2 ? 'pin' : null);
    [7.5, 6.5, 5.5, 5, 4.5].forEach((r, i) => ring(46 + i, 46 + i, r, () => (i % 2 ? 'roofM2' : 'roofM')));
    ring(51, 58, 3.5, (x, y, z, e) => z === 58 || z === 51 ? 'pin' : e && (x + y) % 2 ? 'slit' : 'pin2');
    for (const [x, y] of [[56, 30], [67, 31], [61, 25], [62, 36], [57, 26], [66, 26], [57, 35], [66, 35]]) pinnacle(x, y, 50, 9);
    ring(59, 64, 2.5, (x, y, z) => z % 4 === 0 ? 'tip' : 'pin'); ring(65, 70, 1.5, (x, y, z) => z % 4 === 0 ? 'tip' : 'pin2'); ring(71, 76, 0.5, (x, y, z) => z % 3 === 0 ? 'tip' : 'pin');
    for (let z = 77; z <= 79; z++) set(62, 31, z, 'pin');
    tag(T.madonnina); for (let z = 80; z <= 82; z++) set(62, 31, z, 'gold'); tag(T.duomo);
    for (const [x, y] of [[52, 22], [70, 22], [52, 38], [70, 38]]) {
      for (let z = 23; z <= 50; z++) for (let i = 0; i < 4; i++) set(x + (i & 1), y + (i >> 1), z, z % 5 === 0 ? 'slit' : z === 50 ? 'pin' : 'butt');
      pinnacle(x + 1, y + 1, 51, 9);
    }
    // west facade: sloped gable, six buttresses, five portals, windows on three levels
    const fH = (x: number) => 27 + Math.round((24 - Math.min(24, Math.abs(x - CX))) * 0.72);
    for (let x = 38; x <= 85; x++) {
      const h1 = fH(x);
      for (let z = 1; z <= h1; z++) for (const y of [YF, YF + 1]) set(x, y, z, z <= 3 ? (x % 2 ? 'relief' : 'mar3') : marble(x, y, z));
      if (x % 2 === 0) set(x, YF, h1 + 1, 'pin');
      if ((x - 38) % 4 === 1) { set(x, YF, h1 + 1, 'pin'); set(x, YF, h1 + 2, 'pin'); set(x, YF, h1 + 3, 'tip'); }
    }
    const F = (x0: number, x1: number, z0: number, z1: number, m: Mat | MatFn) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (const xx of [x, mir(x)]) set(xx, YF + 1, z, typeof m === 'function' ? m(xx, YF + 1, z) : m); };
    F(40, 45, 1, 8, 'butt'); F(41, 44, 1, 7, 'door'); F(41, 44, 9, 9, 'pin'); F(42, 43, 10, 10, 'pin');
    F(41, 44, 12, 19, 'butt'); F(42, 43, 13, 18, sg); F(41, 44, 20, 20, 'pin'); F(42, 43, 21, 21, 'pin'); F(42, 43, 23, 26, sg);
    F(48, 53, 1, 9, 'butt'); F(49, 52, 1, 8, 'door'); F(48, 53, 10, 10, 'pin'); F(49, 52, 11, 11, 'pin'); F(50, 51, 12, 12, 'pin');
    F(49, 52, 14, 22, 'butt'); F(50, 51, 15, 21, sg); F(49, 52, 23, 23, 'pin'); F(50, 51, 24, 24, 'pin'); F(50, 51, 27, 32, sg);
    F(58, 61, 1, 11, 'butt'); F(59, 61, 1, 10, 'door'); F(58, 61, 12, 12, 'pin'); F(59, 61, 13, 13, 'pin'); F(60, 61, 14, 14, 'pin');
    for (let x = 58; x <= 65; x++) set(x, YF + 2, 16, 'pin');
    F(59, 61, 17, 26, 'butt'); F(60, 61, 18, 25, sg); F(59, 61, 27, 27, 'pin'); F(60, 61, 28, 28, 'pin'); F(60, 61, 31, 38, sg); F(61, 61, 39, 39, sg);
    for (const x0 of [38, 46, 54]) for (const s of [0, 1]) {
      const xa = s ? mir(x0 + 1) : x0, top = Math.max(fH(xa), fH(xa + 1)) + 5;
      for (let z = 1; z <= top; z++) for (let i = 0; i < 4; i++) set(xa + (i & 1), YF + 2 + (i >> 1), z, z <= 3 ? 'mar3' : z % 6 === 0 ? 'tip' : z % 6 === 5 ? 'butt2' : 'butt');
      pinnacle(xa + (s ? 0 : 1), YF + 2, top + 1, 9);
    }
    for (const x of [61, 62]) { set(x, YF, fH(x) + 2, 'pin'); set(x, YF, fH(x) + 3, 'tip'); }
    // floodlights for the night view
    for (let x = 40; x <= 84; x += 6) light({ x, y: YF + 9, z: 3, r: 50, c: [1, 0.96, 0.88], p: 0.26 });
    for (let y = 14; y <= 60; y += 9) { light({ x: 91, y, z: 2, r: 36, c: [1, 0.96, 0.88], p: 0.4 }); light({ x: 32, y, z: 2, r: 36, c: [1, 0.96, 0.88], p: 0.4 }); }
    light({ x: 61.5, y: 2, z: 2, r: 40, c: [1, 0.96, 0.88], p: 0.5 });
    light({ x: 66, y: 36, z: 56, r: 30, c: [1, 0.95, 0.85], p: 0.9 });
    for (let y = 14; y <= 62; y += 12) for (const x of [50, 73]) light({ x, y, z: 44, r: 26, c: [0.95, 0.95, 1], p: 0.3 });
    // visitors on the roof terraces
    seed(99); for (let i = 0; i < 10; i++) { const x = (i % 2 ? 80 : 74) + ((rnd() * 4) | 0), y = 12 + ((rnd() * 48) | 0); if ((y - Y0) % 6) person(x, y, topZ(x, y) + 1); }
  }

  /* ---------- Galleria Vittorio Emanuele II ---------- */
  function buildGalleria() {
    palazzo({ x0: 2, x1: 27, y0: 52, y1: 103, h: 22, per: 5, R: 2, roof: ['slate', 'slate2'], chim: 0, tag: T.galleria, wall: 'gWall', trim: 'gTrim',
      face: (a, z, id, fc) => {
        const w = a === 2 || a === 3, lit = h3(id, z > 13 ? 2 : 1, fc) < 0.55 ? 'winL' : 'winD';
        if (z <= 5) return (a >= 1 && (z < 5 || w)) ? 'arcade' : 'gStone';
        if (z === 6 || z === 9 || z === 18 || z >= 21) return (z === 22 && a % 2) ? 'gStone' : 'gTrim';
        if (z <= 8) return w && z === 7 ? 'winD' : 'gWall';
        if (z <= 12) return w ? lit : 'gWall';
        if (z === 13) return a >= 1 ? 'gTrim' : 'gWall';
        if (z === 14) return 'gWall';
        if (z <= 17) return w ? lit : a === 0 ? 'col' : 'gWall';
        return a === 2 ? 'winD' : 'gWall';
      } });
    tag(T.galleria);
    // triumphal arch facing the square
    for (let x = 26; x <= 30; x++) for (let y = 77; y <= 98; y++) for (let z = 1; z <= 30; z++) {
      const dy = Math.abs(y - 87.5), open = dy < 5 && (z <= 17 || (z - 17) * (z - 17) + dy * dy <= 26);
      if (open) { set(x, y, z, 0); set(25, y, z, 'arcade'); continue; }
      let m = 'gWall';
      if (z >= 29 || z === 23 || z === 24) m = 'gTrim';
      else if (z <= 2) m = 'gStone';
      if (x === 30) {
        if ((y === 78 || y === 81 || y === 94 || y === 97) && z >= 3 && z <= 22) m = 'col';
        if ((y === 79 || y === 80 || y === 95 || y === 96)) { if (z <= 7) m = 'arcade'; else if (z >= 10 && z <= 13) m = 'winL'; else if (z >= 16 && z <= 19) m = 'winD'; }
        if (z >= 26 && z <= 27 && y >= 81 && y <= 94) m = 'inscr';
        if (dy < 6 && dy >= 5 && z <= 22) m = 'col';
      }
      set(x, y, z, m);
    }
    for (let y = 83; y <= 92; y++) for (let x = 26; x <= 30; x++) set(x, y, 0, (x + y) % 2 ? 'paveL' : 'granR');
    B(28, 30, 80, 95, 31, 31, 'gTrim'); B(28, 30, 84, 91, 32, 33, 'gWall'); B(28, 30, 86, 89, 34, 34, 'gTrim');
    for (const y of [77, 98, 80, 95]) { set(29, y, 31, 'tip'); set(29, y, 32, 'tip'); }
    // glass barrel vaults and the dome
    for (let x = 3; x <= 27; x++) for (let y = 81; y <= 94; y++) for (let z = 23; z <= 29; z++) {
      const dy = Math.abs(y - 87.5); if (dy * dy + (z - 23) * (z - 23) <= 32) set(x, y, z, x % 4 === 0 || dy > 5 ? 'rib' : 'glassR');
    }
    for (let y = 54; y <= 101; y++) for (let x = 10; x <= 19; x++) for (let z = 23; z <= 28; z++) {
      const dx = Math.abs(x - 14.5); if (dx * dx + (z - 23) * (z - 23) <= 22) set(x, y, z, y % 4 === 0 || dx > 4 ? 'rib' : 'glassR');
    }
    for (let z = 23; z <= 37; z++) for (let y = 77; y <= 98; y++) for (let x = 4; x <= 25; x++) {
      const dx = x - 14.5, dy = y - 87.5, d = Math.hypot(dx, dy);
      if (z <= 25) { if (d <= 8.6) set(x, y, z, z === 25 ? 'gTrim' : 'gWall'); }
      else if (z <= 34) { const rr = Math.sqrt(Math.max(0, 74 - (z - 26) * (z - 26) * 0.95)); if (d <= rr) { const s = (Math.atan2(dy, dx) + Math.PI) * 8 / Math.PI; set(x, y, z, s - Math.floor(s) < 0.2 ? 'rib' : 'glassR'); } }
      else if (d <= 1.6) set(x, y, z, z === 37 ? 'tip' : 'gTrim');
    }
    light({ x: 33, y: 87.5, z: 6, r: 16, c: [1, 0.8, 0.5], p: 0.8 });
  }

  /* ---------- the rest of the block ---------- */
  function buildCity() {
    seed(11);
    palazzo({ x0: 2, x1: 25, y0: 4, y1: 46, h: 16, wall: 'stY', trim: 'trimW', shut: 'shutG', shops: true, court: [9, 18, 12, 38] });
    palazzo({ x0: 97, x1: 117, y0: 4, y1: 19, h: 21, wall: 'stP', trim: 'trimW', shut: 'shutB', shops: true });
    palazzo({ x0: 97, x1: 117, y0: 23, y1: 37, h: 16, wall: 'stO', trim: 'trimG', shut: 'shutG', shops: true, court: [103, 111, 28, 32] });
    palazzo({ x0: 95, x1: 117, y0: 41, y1: 76, h: 16, wall: 'realW', trim: 'realT', court: [101, 111, 53, 76], tag: T.reale, chim: 3 });
    const arFace = (a: number, z: number) => a === 0 ? (z === 9 || z === 10 || z >= 20 ? 'arT' : 'arW') : (z >= 2 && z <= 8) || (z >= 11 && z <= 17) ? 'arD' : z === 9 || z >= 20 || z === 1 ? 'arT' : 'arW';
    for (const x0 of [95, 108]) palazzo({ x0, x1: x0 + 9, y0: 84, y1: 103, h: 21, per: 3, R: 1, roof: ['arT', 'arW'], chim: 0, wall: 'arW', trim: 'arT', tag: T.arengario, face: arFace });
    tag(T.reale);
    for (const x of [100, 104, 108, 112]) { B(x, x + 1, 79, 80, 1, 1, 'stoneL'); B(x, x + 1, 79, 80, 2, 3, (xx, yy, z) => (z === 3 && (xx + yy) % 2 ? 'tree3' : 'tree2')); }
    for (const x of [98, 114]) for (let z = 1; z <= 13; z++) set(x, 80, z, z === 13 ? 'gold' : 'iron');
  }

  function buildPiazza() {
    // monument to Vittorio Emanuele II
    tag(T.monument);
    B(56, 67, 84, 95, 1, 1, 'stoneL'); B(57, 66, 85, 94, 2, 2, 'stoneL'); B(58, 65, 86, 93, 3, 4, 'granR');
    B(59, 64, 87, 92, 5, 9, (x, y, z) => (z >= 6 && z <= 8 && (x === 59 || x === 64 || y === 87 || y === 92) ? 'bronzeR' : 'mar1')); B(58, 65, 86, 93, 10, 10, 'stoneL');
    for (const [x, y] of [[57, 88], [57, 91], [66, 88], [66, 91]]) { set(x, y, 3, 'stoneL'); set(x, y, 4, 'stoneL'); set(x, y - 1, 3, 'stoneL'); }
    for (const x of [61, 62]) {
      for (const y of [87, 88, 91, 92]) { set(x, y, 11, 'bronze'); set(x, y, 12, 'bronze'); }
      B(x, x, 87, 92, 13, 15, 'bronze'); set(x, 93, 14, 'bronze'); set(x, 93, 13, 'bronze');
      set(x, 86, 15, 'bronze'); set(x, 86, 16, 'bronze'); set(x, 86, 17, 'bronze'); set(x, 85, 17, 'bronze'); set(x, 85, 16, 'bronze');
      B(x, x, 89, 90, 16, 18, 'bronze'); set(x, 89, 19, 'bronze');
    }
    set(62, 89, 20, 'bronze'); set(63, 89, 17, 'bronze'); set(60, 89, 17, 'bronze');
    // street lamps
    tag(T.piazza);
    for (const [x, y] of [[33, 76], [54, 78], [70, 78], [92, 78], [33, 101], [54, 104], [69, 104], [92, 104]]) {
      set(x, y, 1, 'iron'); B(x, x, y, y, 2, 8, 'iron'); set(x - 1, y, 7, 'iron'); set(x + 1, y, 7, 'iron'); set(x, y - 1, 7, 'iron'); set(x, y + 1, 7, 'iron');
      set(x - 1, y, 8, 'globe'); set(x + 1, y, 8, 'globe'); set(x, y - 1, 8, 'globe'); set(x, y + 1, 8, 'globe'); set(x, y, 9, 'globe');
      light({ x: x + 0.5, y: y + 0.5, z: 8, r: 17, c: [1, 0.8, 0.45], p: 0.95 });
    }
    // metro entrances with the red M
    tag(T.metro);
    for (const [x0, y0] of [[35, 94], [86, 80]]) {
      for (let y = y0; y <= y0 + 5; y++) for (let x = x0; x <= x0 + 3; x++) set(x, y, 0, y > y0 + 2 ? 'pitStep' : 'pit');
      for (let y = y0; y <= y0 + 5; y++) { set(x0 - 1, y, 1, 'iron'); set(x0 + 4, y, 1, 'iron'); } for (let x = x0 - 1; x <= x0 + 4; x++) set(x, y0 - 1, 1, 'iron');
      B(x0 - 1, x0 - 1, y0 + 6, y0 + 6, 1, 6, 'iron'); B(x0 - 1, x0 - 1, y0 + 6, y0 + 6, 7, 8, 'metroR'); set(x0 - 1, y0 + 6, 9, 'metroW');
      light({ x: x0 + 2, y: y0 + 4, z: 2, r: 8, c: [1, 0.9, 0.7], p: 0.7 });
    }
    // newsstand
    tag(T.piazza);
    B(84, 87, 94, 97, 1, 4, (x, y, z) => (z >= 2 && z <= 3 && (y === 97 || x === 87) && (x + y) % 2 ? 'shop' : 'kioskG')); B(83, 88, 93, 98, 5, 5, 'kioskT'); B(85, 86, 95, 96, 6, 6, 'kioskT');
    // December layer: tree and market huts
    tag(T.xmas);
    const TX = 46.5, TY = 84.5;
    for (let z = 1; z <= 24; z++) {
      const r = z === 1 ? 1 : Math.max(0.7, 6.6 * (1 - (z - 2) / 23) + ((z % 4) - 1.5) * 0.35);
      for (let y = 77; y <= 92; y++) for (let x = 39; x <= 54; x++) {
        const d = Math.hypot(x - TX, y - TY); if (d > r) continue;
        const surf = d > r - 1.2, h = h3(x, y, z);
        set(x, y, z, z === 1 ? 'trunk' : surf && h > 0.86 ? ['baubR', 'baubG', 'baubB'][(h * 100 | 0) % 3] : h < 0.33 ? 'tree1' : h < 0.66 ? 'tree2' : 'tree3');
        if (z > 1 && surf && h > 0.6 && h <= 0.72) bulb(x, y, z);
      }
    }
    for (const [dx, dy, z] of [[0, 0, 25], [1, 1, 25], [0, 0, 26], [1, 1, 26], [1, 0, 26], [0, 1, 26], [1, 1, 27]]) set(46 + dx, 84 + dy, z, 'star');
    for (const [x, y, m] of [[42, 90, 'baubR'], [44, 91, 'baubB'], [49, 91, 'baubG'], [52, 89, 'cPurple'], [51, 91, 'baubR']] as [number, number, string][]) set(x, y, 1, m);
    light({ x: TX, y: TY + 4, z: 10, r: 16, c: [1, 0.85, 0.5], p: 0.7 });
    for (const x0 of [71, 76, 81, 86]) {
      B(x0, x0 + 3, 100, 103, 1, 3, (x, y, z) => (y === 103 && z >= 2 && x > x0 && x < x0 + 3 ? 'hutIn' : z === 1 ? 'wood2' : 'wood'));
      B(x0, x0 + 3, 99, 104, 4, 4, (x) => ((x - x0) % 2 ? 'awnW' : 'awnR')); B(x0 + 1, x0 + 2, 99, 104, 5, 5, (x, y) => (y % 2 ? 'awnR' : 'awnW'));
      for (let x = x0; x <= x0 + 3; x++) bulb(x, 104, 4);
      light({ x: x0 + 2, y: 105, z: 2, r: 8, c: [1, 0.8, 0.5], p: 0.8 });
    }
    // people standing around
    tag(T.piazza); seed(2024);
    for (let i = 0; i < 60; i++) { const x = 30 + ((rnd() * 62) | 0), y = 75 + ((rnd() * 30) | 0); if (!get(x, y, 1) && !get(x, y, 2) && (MATS[get(x, y, 0)]?.c[0] ?? 0) > 100) person(x, y, 1); }
    for (let i = 0; i < 12; i++) { const x = 40 + ((rnd() * 44) | 0), y = 69 + ((rnd() * 5) | 0); if (!get(x, y, 2)) person(x, y, 2); }
  }

  /* ---------- risaia: the rice plot south-west of the city ---------- */
  function buildRisaia() {
    plot(2, 2, T.risaia, (x, y) => {
      if (x < 2 || y < 2 || x > 37 || y > 37) return grass(x, y);                                  // outer levee
      if (x <= 3) return 'water';                                                                   // feeder canal
      if ((x >= 19 && x <= 21) || (y >= 18 && y <= 20)) return (x === 20 || y === 19) ? 'levee' : grass(x, y);
      if (x < 19 && y < 18) return 'aia';                                                           // farmyard
      if (y < 18) return (x + y) % 2 ? 'stubble' : 'stubble2';                                      // autumn: drained
      if (x < 19) return (x % 3 === 1 && y % 2 === 0) ? 'seedW' : 'water';                          // spring: flooded and sown
      return 'water2';                                                                              // summer: plants in standing water
    }, () => {
      for (let y = 2; y <= 37; y++) for (let x = 2; x <= 18; x++) if ((x <= 3 || y > 20) && get(x, y, 0) === M.water) waterCells.push([x + origin()[0], y + origin()[1]]);
      for (let y = 2; y <= 17; y++) for (let x = 22; x <= 30; x++) { set(x, y, 1, x % 2 ? 'riceY1' : 'riceY2'); if (h3(x, y, 8) > 0.55) set(x, y, 2, 'riceY1'); }
      for (let y = 21; y <= 37; y++) for (let x = 22; x <= 37; x++) { set(x, y, 1, x % 2 ? 'riceG1' : 'riceG2'); if (h3(x, y, 9) > 0.7) set(x, y, 2, 'riceG1'); }
      B(2, 3, 18, 20, 1, 2, 'cBrick'); set(2, 19, 3, 'iron'); set(3, 19, 3, 'iron'); B(19, 21, 28, 29, 1, 1, 'cBrick');   // sluice gates
      // poplars along the back levees
      const poplar = (x: number, y: number) => { set(x, y, 1, 'trunk'); set(x, y, 2, 'trunk'); B(x, x + 1, y, y + 1, 3, 11, (a, b, z) => (h3(a, b, z) < 0.5 ? 'pop1' : 'pop2')); set(x, y, 12, 'pop1'); set(x + 1, y + 1, 12, 'pop2'); set(x + 1, y + 1, 13, 'pop1'); };
      for (const y of [5, 10, 15, 23, 28, 33]) poplar(0, y); for (const x of [6, 11, 16, 24, 29, 34]) poplar(x, 0);
      // cascina: house, barn with a portico, silo, drying yard
      B(5, 16, 3, 7, 1, 7, (x, y, z) => (y === 7 && x % 3 === 1 && (z === 2 || z === 3 || z === 5 || z === 6) ? (h3(x, z, 1) < 0.5 ? 'winL' : 'winD') : y === 7 && (x === 10 || x === 11) && z <= 3 ? 'door' : x === 16 && y === 5 && (z === 5 || z === 6) ? 'winL' : z === 4 ? 'cBrick2' : 'cBrick'));
      B(4, 17, 2, 8, 8, 8, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2')); B(4, 17, 3, 7, 9, 9, (x, y) => ((x + y) % 2 ? 'terra2' : 'terra')); B(4, 17, 4, 6, 10, 10, 'terra'); B(4, 17, 5, 5, 11, 11, 'terra2');
      set(14, 4, 11, 'chim'); set(14, 4, 12, 'chim'); set(14, 4, 13, 'chimT'); chimney(14, 4, 14, true);
      B(5, 9, 8, 15, 1, 5, (x, y, z) => (x === 9 && z <= 3 && (y === 9 || y === 10 || y === 12 || y === 13) ? 'arcade' : z === 5 ? 'cBrick' : 'cBrick2'));
      B(4, 10, 8, 16, 6, 6, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2')); B(5, 9, 8, 16, 7, 7, 'terra2'); B(6, 8, 8, 16, 8, 8, 'terra'); B(7, 7, 8, 16, 9, 9, 'terra2');
      B(16, 17, 10, 11, 1, 8, (x, y, z) => (z % 3 === 0 ? 'siloT' : 'silo')); B(16, 17, 10, 11, 9, 9, 'siloT'); set(16, 10, 10, 'siloT');
      for (const [x, y] of [[12, 11], [14, 14]]) { B(x - 1, x + 1, y - 1, y + 1, 1, 1, 'riceY2'); set(x, y, 2, 'riceY1'); }
      B(11, 13, 16, 17, 1, 1, 'iron'); B(11, 13, 16, 17, 2, 2, 'trG'); B(13, 13, 16, 17, 3, 3, 'shop'); B(13, 13, 16, 17, 4, 4, 'trG');
      seed(5); person(11, 13, 1, 'cBlue'); person(17, 15, 1, 'cOrange');
      light({ x: 11, y: 11, z: 5, r: 12, c: [1, 0.8, 0.45], p: 0.9 });
    });
  }

  /* ---------- Valtellina: the Alpine valley north of the city ---------- */
  // Działka (0, 0): północny wschód, najwyżej na ekranie. Górna krawędź płótna ucina tu wszystko powyżej z ≈ 21 + (x + y) / 2,
  // dlatego najwyższy szczyt stoi od zachodu (duże y), a grzbiet przy rogu (0, 0) jest niższy; clamp w H pilnuje reszty.
  // Lokalnie: x rośnie z północy na południe, y ze wschodu na zachód. Szczyty z tyłu, tarasy na stoku wystawionym na południe,
  // potem droga, pole gryki i dom z suszarnią bresaoli. Pas od x ≈ 26 zasłania w podstawowym widoku Galleria,
  // dlatego leży tam tylko łąka i Adda płynąca na zachód (widać je po obróceniu planszy).
  const riverCells: number[][] = [];
  function buildValtellina() {
    const ridge = (y: number) => 18 + 0.25 * y + 4 * Math.exp(-(((y - 12) / 6) ** 2)) + 8 * Math.exp(-(((y - 30) / 5) ** 2));
    const terr = (x: number) => (x >= 8 && x <= 19 ? Math.floor((x - 8) / 3) : -1);   // four terraces, 3 deep, 2 high
    const H = (x: number, y: number) => {
      if (x <= 7) { const u = 1 - x / 8; return Math.min(20 + ((x + y) >> 1), Math.round(9 + (ridge(y) - 9) * Math.pow(u, 1.2) + (h3(x >> 1, y >> 1, 5) - 0.5) * 3 * u)); }
      const k = terr(x); return k >= 0 ? 8 - 2 * k : 0;
    };
    const STAIR = (y: number) => y === 19 || y === 20;
    plot(0, 0, T.valtellina, (x, y) => {
      if (x === 31 || x === 32) return h3(x, y, 4) < 0.5 ? 'water' : 'water2';                     // the Adda
      if (x === 30 || x === 33) return h3(x, y, 6) < 0.3 ? 'stoneS' : 'aia';                        // gravel banks
      if (x === 20 || (x <= 25 && (y === 10 || y >= 21)) || (x <= 29 && (y === 12 || y === 13))) return 'aia';   // road, yard, path to the bridge
      return x <= 25 ? 'soil' : grass(x, y);
    }, () => {
      const [ox0, oy0] = origin();
      for (let y = 0; y < SAT; y++) for (const x of [31, 32]) riverCells.push([x + ox0, y + oy0]);
      // the slope: rock and snow on top, meadow and firs lower down, then terraces held up by dry-stone walls
      for (let y = 0; y < SAT; y++) for (let x = 0; x <= 19; x++) {
        const h = H(x, y), k = terr(x), front = k >= 0 && (x - 8) % 3 === 2;
        for (let z = 1; z <= h; z++) {
          let m: Mat;
          if (k < 0) {
            const n = h3(x, y, z);
            m = z < h ? (h < 19 && z > h - 3 ? 'soil' : n < 0.5 ? 'alp1' : 'alp2')
              : z >= 25 || (z >= 21 && h3(x, y, 11) > 0.45) ? (n < 0.6 ? 'snow' : 'snow2')
              : z >= 19 ? (n < 0.5 ? 'alp1' : 'alp2') : grass(x, y);
          } else if (front && z >= h - 1) m = h3(x, y, z) < 0.55 ? 'wallS' : 'stoneS';
          else m = z === h && STAIR(y) ? 'stoneS' : 'soil';
          set(x, y, z, m);
        }
        if (front && STAIR(y)) set(x, y, h, 0);                                                     // steps through the walls
        if (k >= 0 && (x - 8) % 3 === 1 && !STAIR(y) && y % 7 !== 3 && y > 0 && y < SAT - 1) {    // a row of vines on each terrace
          set(x, y, h + 1, 'vine2'); set(x, y, h + 2, h3(x, y, 2) < 0.5 ? 'vine1' : 'vine2');
          if (h3(x, y, 3) > 0.72) set(x + 1, y, h + 1, 'wineR');
        }
      }
      // firs between the meadow and the rock
      seed(31);
      for (let i = 0; i < 90; i++) {
        const x = 1 + ((rnd() * 7) | 0), y = 1 + ((rnd() * 38) | 0), z = topZ(x, y), m = get(x, y, z);
        if (z < 10 || z > 19 || m === M.trunk || m === M.tree1 || m === M.tree2) continue;
        set(x, y, z + 1, 'trunk');
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + dx, y + dy, z + 2, 'tree2'); set(x + dx, y + dy, z + 3, dx || dy ? 'tree1' : 'tree2'); }
        set(x, y, z + 4, 'tree1'); set(x, y, z + 5, 'tree2');
      }
      // a village bell tower on the top terrace
      B(8, 9, 35, 36, 9, 18, (x, y, z) => (z >= 15 && z <= 16 && (x === 9 || y === 36) ? 'slit' : 'stoneG'));
      B(8, 9, 35, 36, 19, 19, 'terra'); set(8, 35, 20, 'terra'); set(9, 36, 20, 'terra2');
      // buckwheat: flowering in summer (back strip), rust-red and ripe in autumn (front strip)
      for (let y = 0; y <= 20; y++) for (let x = 21; x <= 25; x++) {
        if (y === 10) continue;
        if (y < 10) { set(x, y, 1, 'gsS'); set(x, y, 2, h3(x, y, 1) < 0.55 ? 'gsW' : 'gsP'); }
        else { set(x, y, 1, 'gsR'); if (h3(x, y, 2) > 0.45) set(x, y, 2, 'gsR'); }
      }
      // stone house with a slatted loft where bresaola hangs to dry, roofed with stone slabs
      B(21, 24, 26, 35, 1, 8, (x, y, z) => {
        const fx = x === 24, fy = y === 35;
        if (z <= 3) return fx && (y === 30 || y === 31) && z <= 2 ? 'door' : z === 2 && ((fx && (y === 27 || y === 34)) || (fy && x === 22)) ? 'winL' : 'stoneG';
        if (z === 8 || z === 4) return 'stoneG';
        if ((fx && y > 26 && y < 35) || (fy && x > 21 && x < 24)) return (fx ? y : x) % 2 ? 'wood2' : 0;
        return fx || fy || x === 21 || y === 26 ? 'stoneG' : 0;
      });
      for (let y = 27; y <= 34; y++) { set(22, y, 7, 'rope'); set(23, y, 7, 'rope'); const bx = y % 2 ? 23 : 22; set(bx, y, 6, 'wineR'); set(bx, y, 5, 'wineR'); }
      for (let i = 0; i < 3; i++) B(20 + i, 25 - i, 25, 36, 9 + i, 9 + i, (x, y) => ((x + y) % 2 ? 'slate' : 'slate2'));
      set(22, 33, 12, 'chim'); set(22, 33, 13, 'chimT'); chimney(22, 33, 14, true);
      light({ x: 25, y: 30.5, z: 2, r: 10, c: [1, 0.8, 0.45], p: 0.9 });
      // a stone bridge over the Adda and alders on the far bank
      B(30, 33, 12, 13, 1, 1, 'stoneG'); for (const y of [12, 13]) { set(30, y, 2, 'stoneG'); set(33, y, 2, 'stoneG'); }
      for (const y of [4, 22, 31]) { set(36, y, 1, 'trunk'); B(35, 37, y - 1, y + 1, 2, 3, (a, b, z) => (h3(a, b, z) < 0.5 ? 'pop1' : 'pop2')); set(36, y, 4, 'pop1'); }
      seed(8); person(11, 8, H(11, 8) + 1, 'cRed'); person(25, 23, 1, 'cBlue');
    });
  }

  /* ---------- marcite + stalla: the water meadows and the cowshed south of the city ---------- */
  // Działka (2, 1), Bassa milanese. Lokalnie: x rośnie na południe, y na zachód. Od wschodu (małe y) obora z fienile
  // i portykiem, przed nią zagroda z krowami i cielętami. Od zachodu marcita: grzbiety z rowem nawadniającym na górze,
  // woda spływa cienką warstwą po trawie do rowów między grzbietami. Z tyłu głowica fontanile, skąd płynie ciepła woda.
  // Dookoła szron, a marcita zostaje zielona. Wysokie rzeczy są przy małym y, żeby nie zasłaniać przekroju kafla głównego.
  const filmCells: number[][] = [], crestCells: number[][] = [];
  function buildMarcite() {
    const MY = 15, bed = (y: number) => (y - MY) % 6;                                              // beds 6 wide from y = 15
    const pool = (x: number, y: number) => ((x - 5) / 3.4) ** 2 + ((y - 27) / 8) ** 2 <= 1;        // fontanile head
    plot(2, 1, T.marcite, (x, y) => {
      if (pool(x, y)) return 'water';
      if (y >= MY && x === 38) return 'water2';                                                     // collector ditch
      if (y >= MY && x >= 9 && x <= 37) return bed(y) === 0 ? 'water2' : h3(x, y, 4) < 0.5 ? 'marc1' : 'marc2';
      if (x === 9 && y === 27) return 'water';                                                      // pool outlet
      if (y >= 9 && y <= 13 && x >= 4 && x <= 37) return 'aia';                                     // farmyard
      if (x >= 30 && x <= 37 && y >= 1 && y <= 8) return h3(x, y, 2) < 0.6 ? 'soil' : 'soil2';      // trampled paddock
      return h3(x, y, 5) < 0.5 ? (h3(x, y, 6) < 0.5 ? 'snow' : 'snow2') : grass(x, y);             // frost everywhere else
    }, () => {
      const [ox0, oy0] = origin();
      // the beds: raised flanks and a feeder channel on each crest, all fed by the roggia along x = 10
      for (let y = MY; y <= 38; y++) {
        const k = bed(y);
        set(10, y, 1, 'water'); crestCells.push([10 + ox0, y + oy0, 1]);
        for (let x = 11; x <= 37; x++) {
          if (k === 2 || k === 4) { set(x, y, 1, h3(x, y, 7) < 0.5 ? 'marc1' : 'marc2'); filmCells.push([x + ox0, y + oy0, 1]); }
          else if (k === 3) { set(x, y, 1, 'water'); crestCells.push([x + ox0, y + oy0, 1]); }
          else if (k !== 0) filmCells.push([x + ox0, y + oy0, 0]);
        }
      }
      B(9, 9, 26, 28, 1, 1, 'cBrick'); set(9, 27, 1, 'iron');                                       // sluice from the pool
      // fontanile: a stone rim, the iron pipes that tap the spring, alders around it
      for (let y = 17; y <= 37; y++) for (let x = 0; x <= 9; x++) if (!pool(x, y) && (pool(x + 1, y) || pool(x - 1, y) || pool(x, y + 1) || pool(x, y - 1))) set(x, y, 1, 'stoneS');
      for (const [x, y] of [[4, 23], [6, 26], [4, 30], [6, 32]]) set(x, y, 1, 'iron');
      const alder = (x: number, y: number) => { set(x, y, 1, 'trunk'); set(x, y, 2, 'trunk'); B(x - 1, x + 1, y - 1, y + 1, 3, 6, (a, b, z) => (h3(a, b, z) < 0.5 ? 'pop1' : 'pop2')); B(x, x, y, y, 7, 7, 'pop1'); };
      for (const y of [16, 22, 33, 38]) alder(1, y);
      // cascina: cowshed below, hayloft above with brick lattice, portico in front, roof on top
      B(6, 27, 2, 7, 1, 4, (x, y, z) => (y === 7 && (x === 16 || x === 17) && z <= 3 ? 'door' : y === 7 && z === 3 && x % 3 === 0 ? 'winD' : x === 27 && z === 3 && y === 4 ? 'winL' : 'cBrick'));
      B(6, 27, 2, 7, 5, 9, (x, y, z) => {
        const face = y === 7 || x === 27 || y === 2 || x === 6;
        if (z === 9 || (face && (x === 6 || x === 27 || x % 5 === 1))) return 'cBrick2';            // floor band and piers
        return face ? ((x + y + z) % 2 ? 'cBrick2' : 'riceY1') : 'riceY2';                          // gelosie with hay behind
      });
      for (let i = 0; i < 4; i++) B(5, 28, 1 + i, 8 - i, 10 + i, 10 + i, (x, y) => ((x + y + i) % 2 ? 'terra' : 'terra2'));
      for (const x of [6, 11, 16, 21, 27]) B(x, x, 11, 11, 1, 4, 'cBrick');                        // portico pillars
      B(5, 28, 8, 12, 5, 5, (x, y) => ((x + y) % 2 ? 'terra2' : 'terra'));
      for (let x = 8; x <= 25; x++) if (x !== 16 && x !== 17) set(x, 8, 1, 'wood');                 // manger along the wall
      B(22, 25, 9, 10, 1, 2, (x, y, z) => (z === 2 && (x + y) % 2 ? 'riceY2' : 'riceY1'));          // hay under the portico
      for (const [x, y] of [[28, 9], [28, 10], [29, 9]]) { set(x, y, 1, 'silo'); set(x, y, 2, 'siloT'); }   // milk churns
      // paddock fence and the herd: cows and their calves
      for (let x = 29; x <= 38; x++) { if (x % 3 === 2) set(x, 0, 1, 'wood2'); set(x, 0, 2, 'wood'); }
      for (let y = 0; y <= 8; y++) { if (y % 3 === 0) { set(29, y, 1, 'wood2'); set(38, y, 1, 'wood2'); } set(29, y, 2, 'wood'); set(38, y, 2, 'wood'); }
      for (let x = 29; x <= 38; x++) if (x < 32 || x > 34) { if (x % 3 === 2) set(x, 8, 1, 'wood2'); set(x, 8, 2, 'wood'); }
      const spot = (x: number, y: number, z: number) => (h3(x, y, z * 3) < 0.42 ? 'pInk' : 'cWhite');
      const cow = (x: number, y: number) => {
        for (const [dx, dy] of [[0, 0], [2, 0], [0, 1], [2, 1]]) set(x + dx, y + dy, 1, 'pInk');
        B(x, x + 2, y, y + 1, 2, 3, spot); set(x + 3, y, 3, 'cWhite'); set(x + 3, y + 1, 3, 'cWhite'); set(x + 4, y, 3, 'skin'); set(x + 4, y + 1, 3, 'skin');
      };
      const calf = (x: number, y: number) => { set(x, y, 1, 'pInk'); set(x + 1, y, 1, 'pInk'); set(x, y, 2, spot(x, y, 2)); set(x + 1, y, 2, spot(x + 1, y, 2)); set(x + 2, y, 2, 'cWhite'); };
      cow(31, 2); cow(30, 5); calf(35, 3); calf(35, 6);
      seed(12); person(20, 12, 1, 'cGreen'); person(8, 21, 1, 'cOrange');
      light({ x: 16.5, y: 9, z: 3, r: 10, c: [1, 0.8, 0.45], p: 0.9 });
    });
  }

  /* ---------- Brianza: savoy cabbage in the frost and the pigs, north of the city ---------- */
  // Działka (0, 1). Lokalnie: x rośnie na południe (ku Duomo), y na zachód. Pas od x ≈ 26 zasłania w podstawowym
  // widoku Galleria, więc wszystko, co ważne, stoi z tyłu (małe x): pole kapusty, chlewik z zagrodą, dom, wiata
  // z kiełbasami po świniobiciu i kapliczka Sant'Antonio. Z przodu tylko oszroniona łąka i rząd drzew.
  function buildBrianza() {
    plot(0, 1, T.brianza, (x, y) => {
      if (x >= 2 && x <= 25 && y >= 2 && y <= 16) return h3(x, y, 8) < 0.35 ? 'snow2' : h3(x, y, 9) < 0.5 ? 'soil' : 'soil2';   // cabbage field
      if (x >= 9 && x <= 18 && y >= 19 && y <= 26) return h3(x, y, 2) < 0.5 ? 'soil2' : 'soil';                                  // pig pen
      if (x === 20 || (x <= 19 && y >= 27 && y <= 38)) return 'aia';                                                              // road and yard
      return h3(x, y, 5) < 0.5 ? (h3(x, y, 6) < 0.5 ? 'snow' : 'snow2') : grass(x, y);
    }, () => {
      // savoy cabbages in rows: frosted on top
      for (let x = 3; x <= 24; x += 3) for (let y = 3; y <= 15; y += 3) {
        if (h3(x, y, 1) < 0.12) continue;                                                           // some already cut
        B(x, x + 1, y, y + 1, 1, 1, 'verza1'); B(x, x + 1, y, y + 1, 2, 2, (a, b) => (h3(a, b, 2) < 0.6 ? 'verza2' : 'verza1'));
      }
      // a basket of cut cabbages at the end of a row
      B(22, 23, 17, 18, 1, 1, 'wood'); set(22, 17, 2, 'verza2'); set(23, 18, 2, 'verza1');
      // pigsty: low brick sty with a tiled roof, fenced pen
      B(3, 8, 19, 26, 1, 3, (x, y, z) => (x === 8 && (y === 21 || y === 24) && z <= 2 ? 'door' : 'cBrick'));
      for (let i = 0; i < 2; i++) B(2, 9 - i, 18 + i, 27 - i, 4 + i, 4 + i, (x, y) => ((x + y + i) % 2 ? 'terra' : 'terra2'));
      for (let x = 9; x <= 19; x++) { if (x % 3 === 0) { set(x, 18, 1, 'wood2'); set(x, 27, 1, 'wood2'); } set(x, 18, 2, 'wood'); set(x, 27, 2, 'wood'); }
      for (let y = 18; y <= 27; y++) { if (y % 3 === 0) set(19, y, 1, 'wood2'); if (y < 22 || y > 23) set(19, y, 2, 'wood'); }
      B(10, 12, 25, 26, 1, 1, 'wood2');                                                            // trough
      const pig = (x: number, y: number) => { B(x, x + 2, y, y + 1, 1, 1, 'pigP'); B(x, x + 1, y, y + 1, 2, 2, 'pigP'); set(x + 3, y, 1, 'skin'); set(x + 3, y + 1, 1, 'skin'); };
      pig(14, 20); pig(11, 23);
      // farmhouse
      palazzo({ x0: 3, x1: 11, y0: 29, y1: 37, h: 8, wall: 'stO', trim: 'trimW', shut: 'shutG', per: 3, R: 4, chim: 0 });
      set(6, 33, 13, 'chim'); set(6, 33, 14, 'chimT'); chimney(6, 33, 15, true);
      // open shed where salami and cotechini hang after the winter slaughter
      for (const [x, y] of [[13, 29], [17, 29], [13, 36], [17, 36]]) B(x, x, y, y, 1, 5, 'wood2');
      for (let x = 13; x <= 17; x++) for (let y = 29; y <= 36; y++) set(x, y, 6, (x + y) % 2 ? 'terra' : 'terra2');
      for (const x of [14, 16]) for (let y = 30; y <= 35; y++) { set(x, y, 5, 'rope'); set(x, y, 4, 'wineR'); if ((x + y) % 2) set(x, y, 3, 'wineR'); }
      B(14, 16, 32, 33, 1, 1, 'wood');                                                             // the norcino's table
      // roadside shrine of Sant'Antonio Abate, patron of farm animals
      B(22, 23, 31, 32, 1, 5, (x, y, z) => (z === 3 && x === 23 ? 'gold' : z === 3 && y === 32 ? 'pin2' : 'stoneG'));
      B(21, 24, 30, 33, 6, 6, 'terra'); B(22, 23, 31, 32, 7, 7, 'terra2');
      // a row of plane trees along the road at the front
      for (const y of [4, 12, 20, 28, 36]) { set(31, y, 1, 'trunk'); set(31, y, 2, 'trunk'); B(30, 32, y - 1, y + 1, 3, 6, (a, b, z) => (h3(a, b, z) < 0.5 ? 'tree1' : 'tree3')); }
      seed(17); person(20, 9, 1, 'cRed'); person(21, 30, 1, 'cPurple'); person(15, 34, 1, 'cWhite');
      light({ x: 12, y: 33, z: 3, r: 10, c: [1, 0.8, 0.45], p: 0.9 });
    });
  }

  /* ---------- Novara: the dairy and the gorgonzola cellar, west of the city ---------- */
  // Działka (1, 2). Lokalnie: x rośnie na południe, y na zachód. Działka stoi przed ścianą +y kafla głównego (tunel metra):
  // przy małym y wszystko powyżej z ≈ y + 6 zasłania metro, więc z tyłu jest tylko oszronione ściernisko ryżowe i droga
  // dla cysterny z mlekiem. W środku mleczarnia z rampą i chłodnią, z przodu zejście do piwnicy. Sama piwnica jest
  // w przekroju podstawy, na obu widocznych ścianach (y = 39 i x = 39): ceglane łuki, regały z kręgami, jeden krąg
  // przekrojony z niebieskimi żyłkami i serowar, który nakłuwa krąg igłą (ruch w plotActors).
  function buildNovara() {
    plot(1, 2, T.novara, (x, y) => {
      if (y <= 8) return h3(x, y, 8) < 0.3 ? 'snow2' : (x + y) % 2 ? 'stubble' : 'stubble2';    // rice stubble after the harvest
      if (y === 9) return 'levee';
      if (y >= 10 && y <= 12) return 'aia';                                                         // road
      if (x <= 30 && y >= 13 && y <= 31) return 'aia';                                              // dairy yard
      return h3(x, y, 5) < 0.45 ? (h3(x, y, 6) < 0.5 ? 'snow' : 'snow2') : grass(x, y);
    }, () => {
      // the cellar in the cutaway: brick vaults every 8 voxels, shelves of wheels, a lamp in each bay
      const cellar = (u: number, z: number): Mat => {
        const b = u % 8, bay = u >> 3;
        if (u === 0 || u === 39 || b === 0 || z === -1 || (z === -2 && (b === 1 || b === 7))) return 'celB';
        if (z === -6) return 'tunC';
        if (z === -2 && b === 4) return 'tunLight';
        if (bay === 2) {                                                                            // the needling bay
          if (b >= 2 && b <= 4 && z >= -5 && z <= -4) return z === -4 && b === 3 ? 'gzP' : 'gzR';
          if (b === 6) return z === -5 ? 'trainD' : z === -4 ? 'tile' : z === -3 ? 'skin' : 'tunD';
          return 'tunD';
        }
        if (z === -5 || z === -3) return 'trainD';                                                  // dark wooden shelves
        if (b === 3 || b === 5 || b === 2 || b === 6) {                                             // two wheels per shelf
          const cut = (bay === 1 || bay === 3) && z === -4 && (b === 5 || b === 6);
          return cut ? (b === 5 ? 'gzP' : 'cistW') : 'gzR';
        }
        return 'tunD';
      };
      for (let u = 0; u < SAT; u++) for (let z = -6; z <= -1; z++) { set(u, SAT - 1, z, cellar(u, z)); set(SAT - 1, u, z, cellar(u, z)); }
      // caseificio: stucco walls, tiled roof, loading dock on the west side, a blue sign
      palazzo({ x0: 4, x1: 23, y0: 16, y1: 27, h: 7, wall: 'stC', trim: 'trimW', shut: 'shutG', per: 3, R: 4, chim: 0 });
      for (let x = 12; x <= 15; x++) for (let z = 1; z <= 3; z++) set(x, 27, z, 'door');
      B(9, 18, 28, 29, 1, 1, 'stoneS');                                                            // dock
      B(9, 18, 28, 29, 4, 4, 'shutG'); for (const x of [9, 18]) B(x, x, 29, 29, 1, 3, 'iron');     // canopy
      for (let x = 6; x <= 21; x++) set(x, 28, 6, x === 6 || x === 21 ? 'trimW' : x % 3 ? 'cBlue' : 'gold');
      set(19, 22, 12, 'chim'); set(19, 22, 13, 'chimT'); chimney(19, 22, 14, true);
      // milk cooling tank and churns by the road
      B(25, 27, 15, 17, 1, 6, (x, y, z) => (z === 6 || (x === 26 && y === 16) ? 'siloT' : 'silo'));
      for (const [x, y] of [[24, 14], [25, 13], [28, 14]]) { set(x, y, 1, 'silo'); set(x, y, 2, 'siloT'); }
      // crates of foil-wrapped half wheels on the dock
      B(10, 12, 28, 29, 2, 2, 'wood'); for (const [x, y] of [[10, 28], [12, 28], [11, 29]]) set(x, y, 3, 'silo');
      // steps down to the cellar: a small brick doorway at the top, open stairs with a railing in front of it
      B(24, 29, 30, 31, 1, 3, (x, y, z) => (y === 31 && x >= 25 && x <= 28 && z <= 2 ? 'door' : 'cBrick'));
      B(23, 30, 29, 32, 4, 4, 'terra'); B(24, 29, 30, 31, 5, 5, 'terra2');
      for (let y = 32; y <= 37; y++) for (let x = 25; x <= 28; x++) set(x, y, 0, y > 34 ? 'pit' : 'pitStep');
      for (let y = 32; y <= 37; y++) { set(24, y, 1, 'iron'); set(29, y, 1, 'iron'); }
      // alders along the ditch at the front
      const alder = (x: number, y: number) => { set(x, y, 1, 'trunk'); set(x, y, 2, 'trunk'); B(x - 1, x + 1, y - 1, y + 1, 3, 6, (a, b, z) => (h3(a, b, z) < 0.5 ? 'pop1' : 'pop2')); set(x, y, 7, 'pop1'); };
      for (const y of [17, 26, 35]) alder(35, y);
      seed(23); person(20, 30, 1, 'cWhite'); person(27, 20, 1, 'cBlue');
      light({ x: 13.5, y: 30, z: 3, r: 10, c: [1, 0.8, 0.45], p: 0.9 });
    });
  }

  /* ---------- Mantova: pumpkins, the corte and the Po, south-east of the city ---------- */
  // Działka (2, 0). Lokalnie: x rośnie na południe, y na zachód. Ta działka nie zasłania niczego na kafelku głównym
  // (leży w kolumnach ekranu na prawo od niego), ale stoi przy prawej krawędzi płótna, więc przy rogu (39, 0) nic wysokiego.
  // Od wschodu sad topolowy, potem pole dyń i grusze z pigwami na mostardę, od zachodu corte: dom i stodoła z portykiem
  // otwartym na południe, gdzie sfoglina lepi tortelli, a dynie leżą na słomie. Z przodu wał (argine) i Pad.
  const poCells: number[][] = [];
  function buildMantova() {
    const argine = (x: number) => (x >= 29 && x <= 32 ? (x === 30 || x === 31 ? 2 : 1) : 0);
    plot(2, 0, T.mantova, (x, y) => {
      if (x >= 34 && x <= 38) return h3(x, y, 4) < 0.5 ? 'water' : 'water2';                      // the Po
      if (x === 33 || x === 39) return h3(x, y, 6) < 0.4 ? 'stoneS' : 'sand';                       // banks
      if (x >= 3 && x <= 20 && y >= 10 && y <= 23) return h3(x, y, 2) < 0.5 ? 'soil' : 'soil2';    // pumpkin field
      if (x >= 22 && x <= 27 && y >= 26 && y <= 37) return 'aia';                                   // farmyard
      if (y === 24 || y === 25) return x <= 28 ? 'aia' : grass(x, y);                               // farm track
      return grass(x, y);
    }, () => {
      const [ox0, oy0] = origin();
      for (let y = 0; y < SAT; y++) for (let x = 34; x <= 38; x++) poCells.push([x + ox0, y + oy0]);
      // the argine: a grassy embankment with a track along the top
      for (let y = 0; y < SAT; y++) for (let x = 29; x <= 32; x++) for (let z = 1; z <= argine(x); z++) set(x, y, z, z === 2 ? 'aia' : grass(x, y));
      // a poplar plantation in rows, as all along the Po
      const poplar = (x: number, y: number) => { set(x, y, 1, 'trunk'); set(x, y, 2, 'trunk'); set(x, y, 3, 'trunk'); B(x, x, y, y, 4, 10, (a, b, z) => (h3(a, b, z) < 0.5 ? 'pop1' : 'pop2')); for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) B(x + dx, x + dx, y + dy, y + dy, 5, 9, (a, b, z) => (h3(a, b, z) < 0.5 ? 'pop1' : 'pop2')); set(x, y, 11, 'pop1'); };
      for (let x = 3; x <= 25; x += 4) for (const y of [2, 6]) poplar(x, y);
      // pumpkins among the dying leaves: orange ones and the grey-green zucca mantovana
      for (let x = 4; x <= 19; x++) for (let y = 11; y <= 22; y++) if (h3(x, y, 3) < 0.35) set(x, y, 1, h3(x, y, 4) < 0.5 ? 'tomG' : 'gsS');
      const pumpkin = (x: number, y: number, z = 1) => {
        const c = h3(x, y, 9) < 0.65 ? (h3(x, y, 10) < 0.5 ? 'cOrange' : 'napO') : 'olive2';
        B(x, x + 1, y, y + 1, z, z, c); set(x, y, z + 1, c); set(x + 1, y + 1, z + 1, c); set(x, y, z + 2, 'tomG2');
      };
      for (let x = 4; x <= 18; x += 3) for (let y = 11; y <= 21; y += 3) if (h3(x, y, 5) > 0.2) pumpkin(x + (y % 2), y);
      // pear and quince trees for the mostarda
      for (const [x, y] of [[23, 11], [26, 14], [23, 17], [26, 20], [23, 22]]) {
        set(x, y, 1, 'trunk'); set(x, y, 2, 'trunk');
        B(x - 1, x + 1, y - 1, y + 1, 3, 4, (a, b, z) => (h3(a, b, z) > 0.8 ? 'cYel' : h3(a, b, z) < 0.5 ? 'tree1' : 'tree3')); set(x, y, 5, 'tree1');
      }
      // the corte: farmhouse, and a brick barn whose portico opens to the south
      palazzo({ x0: 3, x1: 10, y0: 27, y1: 37, h: 9, wall: 'stO', trim: 'trimW', shut: 'shutG', per: 3, R: 4, chim: 0 });
      set(6, 31, 14, 'chim'); set(6, 31, 15, 'chimT'); chimney(6, 31, 16, true);
      B(12, 16, 27, 37, 1, 7, (x, y, z) => (z === 7 || x === 12 || y === 27 || y === 37 ? ((x + y + z) % 5 === 0 && z > 3 && z < 7 ? 'winD' : 'cBrick') : 'riceY2'));
      for (const y of [27, 31, 34, 37]) B(20, 20, y, y, 1, 6, 'cBrick');                           // portico pillars
      for (let i = 0; i < 4; i++) B(11 + i, 21 - i, 26, 38, 7 + i, 7 + i, (x, y) => ((x + y + i) % 2 ? 'terra' : 'terra2'));
      // under the portico: the sfoglina's table, a sheet of pasta, rows of tortelli; pumpkins curing on straw
      B(17, 18, 29, 32, 1, 1, 'wood2'); B(17, 18, 29, 32, 2, 2, (x, y) => ((x + y) % 2 ? 'cYel' : 'cWhite'));
      person(19, 30, 1, 'cRed');
      for (const [x, y] of [[17, 34], [17, 36]]) pumpkin(x, y);
      // in the yard: straw, more pumpkins, a cart
      B(22, 27, 27, 30, 1, 1, (x, y) => ((x + y) % 2 ? 'riceY1' : 'riceY2'));
      for (const [x, y] of [[22, 27], [25, 27], [23, 29], [26, 29]]) pumpkin(x, y, 2);
      B(23, 26, 33, 35, 1, 1, 'wood'); B(23, 26, 33, 35, 2, 2, (x, y) => ((x + y) % 2 ? 'cOrange' : 'napO')); for (const y of [33, 35]) set(24, y, 1, 'wood2');
      seed(29); person(14, 24, 1, 'cBlue');
      light({ x: 18, y: 31, z: 4, r: 10, c: [1, 0.8, 0.45], p: 0.9 });
    });
  }

  /* ---------- Bergamo: Città Alta on its walls and a casoncelli shop below, east of the city ---------- */
  // Działka (1, 0). Lokalnie: x rośnie na południe, y na zachód (ku Duomo). Przed ścianą +y stoją w podstawowym widoku
  // Duomo i Palazzo Reale, więc pas przy dużym y jest zasłonięty: wzgórze z murami weneckimi stoi z tyłu (małe x, małe y),
  // a dolne miasto z laboratorium casoncelli patrzy na południe (+x), skąd widać je najlepiej. Kolejka linowa
  // (funicolare) łączy obie części; wagonik jeździ w plotActors.
  const FUN = (x: number) => 9 - (x - 21);                                                          // track height, x = 22..30
  function buildBergamo() {
    const PZ = 9;                                                                                   // the top of the walls
    const bastion = (x: number, y: number) => x >= 18 && y >= 20 && x <= 25 && y <= 27 && (x - 18) + (y - 20) <= 11;
    const R = (x: number, y: number) => x >= 0 && y >= 0 && ((x <= 21 && y <= 23) || bastion(x, y));
    const edge = (x: number, y: number) => R(x, y) && (!R(x + 1, y) || !R(x, y + 1) || !R(x - 1, y) || !R(x, y - 1));
    plot(1, 0, T.bergamo, (x, y) => {
      if (x >= 37) return x === 37 ? 'kerb' : 'cobble';                                             // street along the front
      if (x >= 22 && x <= 24 && !bastion(x, y)) return 'cobble';                                    // road at the foot of the walls
      return h3(x, y, 0) < 0.5 ? 'side1' : 'side2';
    }, () => {
      // the Venetian walls: a battered stone face with a white cordon, earth behind, an avenue of trees on top
      for (let y = 0; y < SAT; y++) for (let x = 0; x < SAT; x++) {
        if (!R(x, y)) continue;
        const e = edge(x, y) && (x >= 19 || y >= 21);
        for (let z = 1; z <= PZ; z++) set(x, y, z, e ? (z === PZ - 1 ? 'stoneL' : h3(x, y, z) < 0.5 ? 'wallS' : 'stoneG') : z === PZ ? (h3(x, y, 1) < 0.5 ? 'side1' : 'side2') : 'soil');
        if (e) set(x, y, PZ + 1, (x + y) % 2 ? 'stoneG' : 0);                                       // parapet
      }
      for (let i = 0; i < 6; i++) {                                                                 // trees on the walls
        const [x, y] = i < 3 ? [17, 3 + i * 7] : [4 + (i - 3) * 6, 19];
        set(x, y, PZ + 1, 'trunk'); B(x - 1, x + 1, y - 1, y + 1, PZ + 2, PZ + 4, (a, b, z) => (h3(a, b, z) < 0.5 ? 'tree1' : 'tree3'));
      }
      // Porta San Giacomo: white marble gate in the south wall
      B(21, 22, 6, 10, 1, PZ + 2, (x, y, z) => (y >= 7 && y <= 9 && z <= 4 ? (x === 22 ? 'door' : 'soil') : z === PZ + 2 ? 'tip' : 'mar1'));
      // Città Alta: tall houses packed on the hill, the Campanone, the chapel with its dome
      palazzo({ x0: 1, x1: 7, y0: 1, y1: 9, h: PZ + 8, wall: 'stY', trim: 'trimW', shut: 'shutG', per: 3, R: 3, chim: 1 });
      palazzo({ x0: 12, x1: 16, y0: 1, y1: 7, h: PZ + 6, wall: 'stO', trim: 'trimW', shut: 'shutB', per: 3, R: 3, chim: 1 });
      palazzo({ x0: 1, x1: 6, y0: 12, y1: 17, h: PZ + 6, wall: 'stC', trim: 'trimG', shut: 'shutG', per: 3, R: 3, chim: 0 });
      B(9, 11, 8, 10, 1, PZ + 20, (x, y, z) => (z >= PZ + 15 && z <= PZ + 17 && (x === 10 || y === 9) ? 'slit' : z === PZ + 14 || z === PZ + 18 ? 'stoneL' : 'stoneG'));
      B(9, 11, 8, 10, PZ + 21, PZ + 21, 'cup1'); set(10, 9, PZ + 22, 'cup2');
      B(10, 15, 12, 17, PZ + 1, PZ + 7, (x, y, z) => (x === 15 ? ((y + z) % 2 ? 'mar1' : 'marP') : y === 17 && z % 3 === 0 ? 'marP' : 'mar2'));
      for (let z = PZ + 8; z <= PZ + 12; z++) for (let y = 12; y <= 17; y++) for (let x = 10; x <= 15; x++) {
        const d = Math.hypot(x - 12.5, y - 14.5), r = 3.2 - (z - PZ - 8) * 0.55;
        if (d <= r) set(x, y, z, (x + y) % 3 ? 'domeL' : 'domeL2');
      }
      set(12, 14, PZ + 13, 'tip'); set(13, 15, PZ + 13, 'tip');
      // the funicular: a straight track up the slope, a station at each end
      for (let x = 22; x <= 30; x++) for (const y of [14, 15]) { const h = FUN(x); for (let z = 1; z < h; z++) set(x, y, z, 'stoneS'); set(x, y, h, y === 14 || x % 2 ? 'iron' : 'wood2'); }
      B(18, 20, 13, 16, PZ + 1, PZ + 3, (x, y, z) => (x === 20 && z <= PZ + 2 ? 'arcade' : 'stC')); B(17, 21, 12, 17, PZ + 4, PZ + 4, 'terra');
      B(31, 34, 12, 17, 1, 4, (x, y, z) => (x === 34 && z <= 3 && (y === 14 || y === 15) ? 'arcade' : z === 4 ? 'trimW' : 'stC')); B(30, 35, 11, 18, 5, 5, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      // the lower town along the street: houses, and the pasta shop with tables outside
      palazzo({ x0: 27, x1: 35, y0: 1, y1: 9, h: 9, wall: 'stP', trim: 'trimW', shut: 'shutB', shops: true, per: 3, R: 3, chim: 1 });
      palazzo({ x0: 27, x1: 35, y0: 20, y1: 30, h: 8, wall: 'stY', trim: 'trimW', shut: 'shutG', shops: true, per: 3, R: 3, chim: 0 });
      for (let y = 21; y <= 29; y++) set(36, y, 4, y % 2 ? 'awnG' : 'awnW');                          // the shop's awning
      for (let y = 22; y <= 28; y++) set(35, y, 6, y === 22 || y === 28 ? 'trimW' : 'cYel');          // sign
      for (const y of [22, 25, 28]) { set(38, y, 1, 'wood2'); set(38, y, 2, 'cWhite'); set(38, y + 1, 1, 'wood'); }   // tables
      B(36, 36, 31, 34, 1, 1, 'wood2'); for (let y = 31; y <= 34; y++) set(36, y, 2, (y % 2) ? 'cYel' : 'riceY1');   // a tray of fresh casoncelli
      for (const y of [33, 37]) { set(36, y + 1, 1, 'trunk'); B(35, 37, y, y + 2, 2, 4, (a, b, z) => (h3(a, b, z) < 0.5 ? 'tree1' : 'tree3')); }
      seed(41); person(37, 23, 1, 'cWhite'); person(38, 27, 1); person(39, 24, 1); person(24, 20, 1, 'cTeal');
      light({ x: 37, y: 25, z: 3, r: 10, c: [1, 0.8, 0.45], p: 0.9 });
    });
  }

  /* ---------- panettone: a bakery in a casa di ringhiera, north-west of the city ---------- */
  // Działka (0, 2). Tu nie chodzi o geografię: to mediolańska pracownia panettone, jedynego dania miasta bez własnej działki.
  // Lokalnie: x rośnie na południe, y na zachód. Działka nie zasłania niczego (leży w kolumnach ekranu na lewo od kafla
  // głównego), ale jej róg (0, 39) jest przy lewej krawędzi płótna. Skrzydła kamienicy z balkonami (ringhiera) stoją z tyłu
  // (małe x i małe y), podwórze otwiera się ku widzowi: pod wiatą panettone wiszą do góry nogami na szpikulcach, obok piec,
  // a od ulicy (+x) sklep z kolejką.
  function buildPanettone() {
    plot(0, 2, T.panettone, (x, y) => {
      if (x >= 38) return x === 38 ? 'kerb' : 'cobble';                                             // street
      if (y >= 38) return h3(x, y, 0) < 0.5 ? 'side1' : 'side2';                                    // pavement on the west side
      return (x + y) % 2 ? 'paveL' : 'gran2';                                                       // courtyard
    }, () => {
      // casa di ringhiera: two wings with long balconies on the courtyard side
      palazzo({ x0: 1, x1: 9, y0: 1, y1: 37, h: 14, wall: 'stY', trim: 'trimW', shut: 'shutG', per: 3, R: 3, chim: 3 });
      palazzo({ x0: 10, x1: 29, y0: 1, y1: 8, h: 14, wall: 'stO', trim: 'trimW', shut: 'shutG', per: 3, R: 3, chim: 2 });
      for (const z of [5, 10]) {
        for (let y = 9; y <= 37; y++) { set(10, y, z - 1, 'stoneL'); if (y % 2 || y === 37) set(10, y, z, 'iron'); }
        for (let x = 10; x <= 29; x++) { set(x, 9, z - 1, 'stoneL'); if (x % 2 || x === 29) set(x, 9, z, 'iron'); }
      }
      for (const [x, y] of [[10, 15], [10, 27], [18, 9], [25, 9]]) { set(x, y, 6, 'cWhite'); set(x, y, 11, 'cBlue'); }   // washing on the rails
      // the cooling rack: open beams on posts, so the rows of panettoni hanging upside down from skewers stay in view
      for (const [x, y] of [[15, 12], [15, 34], [28, 12], [28, 34]]) B(x, x, y, y, 1, 8, 'wood2');
      for (const y of [12, 34]) for (let x = 15; x <= 28; x++) set(x, y, 8, 'wood');               // two beams carry the skewers
      for (const x of [18, 22, 26]) {
        for (const y of [12, 34]) set(x, y, 9, 'iron');                                           // skewer ends on the beams
        for (let y = 14; y <= 31; y += 4) {
          B(x - 1, x, y, y + 1, 7, 7, 'riceY2');                                                    // golden paper case, now on top
          B(x - 1, x, y, y + 1, 5, 6, 'choc2'); set(x - 1, y, 4, 'choc'); set(x, y + 1, 4, 'choc');  // the dark crown hangs down
        }
      }
      // the oven against the back wing with its brick chimney, a rack of trays, flour sacks, raisins and candied peel
      B(11, 14, 29, 36, 1, 5, (x, y, z) => (x === 14 && y >= 31 && y <= 34 && z >= 2 && z <= 3 ? 'ovenG' : z === 5 ? 'cBrick2' : 'cBrick'));
      B(11, 12, 29, 30, 6, 16, 'cBrick'); set(11, 29, 17, 'chimT'); chimney(11, 29, 18, true);
      B(11, 12, 18, 21, 1, 4, (x, y, z) => (z % 2 ? 'iron' : y % 2 ? 'choc2' : 'trimW'));
      for (const [x, y] of [[12, 12], [13, 12], [12, 13]]) { set(x, y, 1, 'cWhite'); set(x, y, 2, 'stC'); }
      B(12, 13, 15, 16, 1, 1, 'wood'); set(12, 15, 2, 'cOrange'); set(13, 16, 2, 'cYel'); set(12, 16, 2, 'wineR');
      // the shop on the street: a low pavilion with a window full of panettoni, a queue outside
      palazzo({ x0: 33, x1: 37, y0: 12, y1: 36, h: 5, wall: 'stC', trim: 'trimW', shut: 'shutB', shops: true, per: 3, R: 2, chim: 0 });
      for (let y = 14; y <= 34; y++) set(37, y, 5, y === 14 || y === 34 ? 'trimW' : y % 4 === 0 ? 'gold' : 'cBlue');   // sign
      for (const y of [17, 23, 29]) { B(38, 38, y, y + 1, 1, 2, (_x, yy, z) => (z === 2 ? 'gold' : yy % 2 ? 'cBlue' : 'cRed')); }   // boxes outside
      seed(53); for (const y of [20, 21, 25, 26, 32]) person(39, y, 1); person(16, 24, 1, 'cWhite'); person(15, 32, 1, 'cWhite');
      light({ x: 15.5, y: 32.5, z: 3, r: 10, c: [1, 0.6, 0.3], p: 1 }); light({ x: 38, y: 24, z: 3, r: 12, c: [1, 0.8, 0.45], p: 0.9 });
    });
  }

  /* ---------- actors (base coordinates, flat [x,y,z,m,...]) ---------- */
  const WALK = [
    [30, 76, 90, 76, 5], [90, 76, 30, 76, 3.6], [56, 77, 88, 77, 4.4], [55, 75, 55, 105, 4], [69, 75, 69, 98, 3.4], [30, 103, 66, 103, 4.6], [66, 102, 30, 102, 3.2],
    [32, 54, 32, 104, 4.2], [31, 104, 31, 54, 3.5], [91, 42, 91, 79, 3.8], [2, 105, 118, 105, 5.2], [118, 105, 2, 105, 4], [23, 87, 33, 87, 2.6], [33, 89, 23, 89, 2.2],
    [27, 6, 27, 50, 3.4], [95, 4, 95, 40, 3], [72, 99, 90, 99, 2.4], [90, 98, 72, 98, 2],
  ];
  const PIGEONS = Array.from({ length: 22 }, (_, i) => [56 + ((h3(i, 5, 1) * 28) | 0), 78 + ((h3(i, 9, 2) * 5) | 0)]);
  function actors(t: number) {
    const o: number[] = [];
    const tram = (x0: number, y0: number, dir: number) => {
      const Lg = 14;
      for (let i = 0; i < Lg; i++) {
        const x = x0 + i; if (x < 0 || x >= N) continue;
        for (let j = 0; j < 4; j++) {
          const y = y0 + j, side = j === 0 || j === 3, end = i === 0 || i === Lg - 1, front = (dir > 0 && i === Lg - 1) || (dir < 0 && i === 0);
          o.push(x, y, 1, M.tramD, x, y, 2, front && !side ? M.globe : M.tramY, x, y, 3, M.tramY2,
            x, y, 4, (side && i % 2 === 1 && !end) || (end && !side) ? M.tramWin : M.tramY, x, y, 5, M.tramC, x, y, 6, M.tramRoof);
          if (!side && !end) o.push(x, y, 7, M.tramRoof);
        }
      }
      for (let k = 0; k < 3; k++) { const x = x0 + 6 + k * dir; if (x >= 0 && x < N) o.push(x, y0 + 1, 8 + k, M.iron, x, y0 + 2, 8 + k, M.iron); }
    };
    const c1 = (t + 3) % 17; if (c1 < 11) tram(Math.round(-14 + (c1 / 11) * (N + 14)), 109, 1);
    const c2 = (t + 11) % 23; if (c2 < 12) tram(Math.round(N - (c2 / 12) * (N + 14)), 114, -1);
    // metro train: arrives, waits at the platform, leaves
    const cm = t % 15; let mx: number | null = null;
    if (cm < 4) mx = N + 4 + (46 - N - 4) * (1 - Math.pow(1 - cm / 4, 2)); else if (cm < 7.5) mx = 46; else if (cm < 11.5) mx = 46 + (-34 - 46) * Math.pow((cm - 7.5) / 4, 2);
    if (mx !== null) { mx = Math.round(mx); for (let i = 0; i < 28; i++) { const x = mx + i; if (x < 0 || x >= N) continue; o.push(x, N - 1, -9, M.trainD, x, N - 1, -8, M.m1red, x, N - 1, -7, i % 7 === 3 ? M.trainW : i % 7 === 0 ? M.m1red : M.trainWin, x, N - 1, -6, M.trainW); } }
    // walkers
    WALK.forEach((w, i) => {
      if (!w[4]) return;
      const len = Math.abs(w[2] - w[0]) + Math.abs(w[3] - w[1]), s = (t * w[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(w[0] + (w[2] - w[0]) * u), y = Math.round(w[1] + (w[3] - w[1]) * u);
      o.push(x, y, 1, i % 3 ? M.pInk : M.jeans, x, y, 2, M[COATS[(i * 3) % COATS.length]], x, y, 3, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // pigeons on the square: every so often the flock takes off
    const cp = t % 14, fly = cp < 3.6 ? cp / 3.6 : -1;
    PIGEONS.forEach(([x, y], i) => {
      if (fly >= 0) {
        const a = i * 0.9 + fly * 5, rr = (3 + (i % 4) * 1.6) * Math.sin(fly * Math.PI);
        o.push(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.6), 1 + Math.round(Math.sin(fly * Math.PI) * (5 + (i % 5) * 1.5)), ((t * 8 + i) | 0) % 2 ? M.pig2 : M.pig1);
      } else o.push(x, y, 1, ((t * 2 + i * 0.37) | 0) % 9 === 0 ? M.pig2 : M.pig1);
    });
    // birds circling the spire
    for (let i = 0; i < 7; i++) {
      const a = t * (0.45 + i * 0.04) + i * 0.9, rr = 11 + (i % 3) * 4;
      o.push(Math.round(61.5 + Math.cos(a) * rr), Math.round(30.5 + Math.sin(a) * rr), 56 + (i * 5) % 18 + Math.round(Math.sin(t + i) * 2), ((t * 6 + i) | 0) % 2 ? M.pig2 : M.pig1);
    }
    // flags
    for (const x of [98, 114]) for (let k = 0; k < 3; k++) { const dz = Math.round(Math.sin(t * 4 - k * 1.1 + x) * 0.6); for (let z = 10; z <= 12; z++) o.push(x, 81 + k, z + dz, [M.fG, M.fW, M.fR][k]); }
    return o;
  }

  // actors on the satellite plots (world coordinates)
  function plotActors(t: number, o: number[]) {
    const rx = SLOT[2], ry = SLOT[2];
    // combine harvester working the ripe paddy
    const u = (t * 0.9) % 20, py = Math.round(3 + (u < 10 ? u : 20 - u)), fwd = u < 10 ? 1 : -1;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
      const x = rx + 32 + i, y = ry + py + j, corner = (i === 0 || i === 3) && (j === 0 || j === 4);
      o.push(x, y, 1, corner ? M.iron : M.hvR, x, y, 2, M.hvR);
      if (i > 0 && i < 3 && j > 0 && j < 4) o.push(x, y, 3, j < 3 ? M.shop : M.hvR, x, y, 4, M.hvR);
    }
    for (let i = -1; i < 5; i++) o.push(rx + 32 + i, ry + py + (fwd > 0 ? 5 : -1), 1, ((t * 6 + i) | 0) % 2 ? M.gold : M.tramY2);
    for (let k = 0; k < 3; k++) { const p = (t * 0.8 + k / 3) % 1; o.push(rx + 33 + Math.round(p * 2), ry + py + (fwd > 0 ? -1 : 5) - fwd * Math.round(p * 3), 2 + Math.round(p * 3), M.dust); }
    // an egret hunting in the flooded paddy
    const hx = rx + 9 + (((t * 0.4) | 0) % 5), hy = ry + 30, bob = ((t * 1.5) | 0) % 4 === 0;
    o.push(hx, hy, 1, M.heron, hx, hy, 2, M.heron, hx, hy + 1, bob ? 2 : 3, M.heron, hx, hy + 2, bob ? 1 : 3, M.cYel);
    // light on the water
    for (let i = 0; i < waterCells.length; i++) { const h = h3(i, 2, 7); if ((((t * 3 + h * 40) | 0) % 13) === 0) o.push(waterCells[i][0], waterCells[i][1], 0, M.glint); }
    // swallows over the fields
    for (let i = 0; i < 4; i++) { const a = t * (0.7 + i * 0.1) + i * 1.6; o.push(Math.round(rx + 20 + Math.cos(a) * 14), Math.round(ry + 20 + Math.sin(a * 1.3) * 12), 9 + i * 2, M.pInk); }
    // Valtellina: the Adda flowing west, an eagle circling the peak
    for (const [x, y] of riverCells) if ((((y - t * 6) % 9) + 9) % 9 < 1 && h3(x, y, 1) < 0.6) o.push(x, y, 0, M.glint);
    const vx = SLOT[0], vy = SLOT[0];
    for (let i = 0; i < 2; i++) { const a = t * (0.35 + i * 0.12) + i * 2.5, rr = 6 + i * 3; o.push(Math.round(vx + 6 + Math.cos(a) * rr), Math.round(vy + 28 + Math.sin(a) * rr), 32 + i * 3 + Math.round(Math.sin(t * 0.7 + i) * 1.5), M.iron); }
    // marcite: water running down the crests and over the grass, winter steam, a farmer cutting the winter grass
    for (let i = 0; i < crestCells.length; i++) { const [x, y, z] = crestCells[i]; if ((((x - t * 5) % 7) + 7) % 7 < 1) o.push(x, y, z, M.glint); }
    for (let i = 0; i < filmCells.length; i++) { const [x, y, z] = filmCells[i]; if ((((t * 2.5 + h3(i, 3, 9) * 60) | 0) % 17) === 0) o.push(x, y, z, M.glint); }
    for (let i = 0; i < 6; i++) {
      const c = crestCells[(i * 37 + 11) % crestCells.length], p = (t * 0.3 + i / 6) % 1;
      if (p < 0.5) o.push(c[0] + Math.round(p * 2), c[1] - Math.round(p * 1.5), c[2] + 1 + Math.round(p * 5), p < 0.35 ? M.smoke1 : M.smoke2);
    }
    const mx = SLOT[2], my = SLOT[1], mu = (t * 1.6) % 48, fx = mx + 12 + Math.round(mu < 24 ? mu : 48 - mu), fy = my + 17;
    o.push(fx, fy, 2, M.pInk, fx, fy, 3, M.cBlue, fx, fy, 4, M.skin);
    const sw = Math.sin(t * 5) > 0 ? 1 : -1; o.push(fx + (mu < 24 ? 1 : -1), fy + sw, 2, M.iron);
    // Brianza: a piglet running around the pen
    const bx = SLOT[0], by = SLOT[1], pu = (t * 0.8) % 12, px = bx + 10 + Math.round(pu < 6 ? pu : 12 - pu);
    o.push(px, by + 21, 1, M.pigP, px + 1, by + 21, 1, M.pigP, px + (pu < 6 ? 2 : -1), by + 21, 1, M.skin);
    // a calf trotting along the fence
    const cu = (t * 0.7) % 10, cx = mx + 31 + Math.round(cu < 5 ? cu : 10 - cu);
    o.push(cx, my + 7, 1, M.pInk, cx + 1, my + 7, 1, M.pInk, cx, my + 7, 2, M.cWhite, cx + 1, my + 7, 2, M.pInk, cx + (cu < 5 ? 2 : -1), my + 7, 2, M.cWhite);
    // Novara: the milk tanker comes up the road to the tank, waits, drives off; the cheesemaker's needle in the cellar
    const nx = SLOT[1], ny = SLOT[2], tc = (t * 1) % 18;
    const tx0 = tc < 6 ? -12 + Math.round((tc / 6) * 30) : tc < 11 ? 18 : 18 + Math.round(((tc - 11) / 7) * 30);
    for (let i = 0; i < 9; i++) {
      const x = tx0 + i; if (x < 0 || x >= SAT) continue;
      const cab = i >= 7;
      for (let j = 0; j < 3; j++) {
        const y = 10 + j;
        o.push(nx + x, ny + y, 1, M.iron);
        if (cab) o.push(nx + x, ny + y, 2, M.cRed, nx + x, ny + y, 3, i === 8 && j === 1 ? M.winD : M.cRed);
        else { o.push(nx + x, ny + y, 2, M.silo, nx + x, ny + y, 3, j === 1 ? M.silo : M.siloT); if (j === 1) o.push(nx + x, ny + y, 4, M.silo); }
      }
    }
    const pierce = ((t * 1.2) | 0) % 3, nu = 19 + pierce;
    o.push(nx + nu, ny + SAT - 1, -3, M.trainD); if (((t * 2.4) | 0) % 2) o.push(nx + nu, ny + SAT - 1, -2, M.trainD);
    o.push(nx + 21, ny + SAT - 1, -4, M.tile);                                                     // the cheesemaker's arm
    // Mantova: the Po flowing east, a barge going downstream, a farmer carrying pumpkins to the yard
    const ax = SLOT[2], ay = SLOT[0];
    for (const [x, y] of poCells) if ((((-y - t * 4) % 11) + 11) % 11 < 1 && h3(x, y, 2) < 0.6) o.push(x, y, 0, M.glint);
    const by0 = 44 - Math.round((t * 2) % 64);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
      const y = by0 + i; if (y < 0 || y >= SAT) continue;
      const x = ax + 35 + j, edge = j !== 1 || i === 0 || i === 6;
      o.push(x, ay + y, 1, edge ? M.boatB : M.wood2);
      if (i >= 4 && i <= 5 && j === 1) o.push(x, ay + y, 2, M.boatW, x, ay + y, 3, M.boatW);
    }
    const fu = (t * 1.4) % 36, fwx = 4 + Math.round(fu < 18 ? fu : 36 - fu);
    o.push(ax + fwx, ay + 24, 1, M.pInk, ax + fwx, ay + 24, 2, M.cGreen, ax + fwx, ay + 24, 3, M.skin);
    if (fu < 18) o.push(ax + fwx + 1, ay + 24, 2, M.cOrange);
    // Bergamo: the funicular car climbing to Città Alta, waiting, coming back down
    const gx = SLOT[1], gy = SLOT[0], fc = (t * 0.8) % 16;
    const fp = fc < 5 ? fc / 5 : fc < 8 ? 1 : fc < 13 ? 1 - (fc - 8) / 5 : 0, cx0 = Math.round(28 - fp * 6);
    for (let i = 0; i < 3; i++) { const x = cx0 + i, z = FUN(x) + 1; for (const y of [14, 15]) o.push(gx + x, gy + y, z, M.cRed, gx + x, gy + y, z + 1, i === 1 ? M.tramWin : M.cRed); }
    // panettone: a baker carrying a fresh one from the oven to the cooling shed
    const kx = SLOT[0], ky = SLOT[2], ku = (t * 1.5) % 26, ky0 = 13 + Math.round(ku < 13 ? ku : 26 - ku);
    o.push(kx + 16, ky + ky0, 1, M.pInk, kx + 16, ky + ky0, 2, M.cWhite, kx + 16, ky + ky0, 3, M.skin, kx + 16, ky + ky0, 4, M.cWhite);
    if (ku >= 13) o.push(kx + 17, ky + ky0, 2, M.choc2, kx + 17, ky + ky0, 3, M.trimW);
  }

  buildGround(); buildDuomo(); buildGalleria(); buildCity(); buildPiazza();
  buildRisaia(); buildValtellina(); buildMarcite(); buildBrianza(); buildNovara(); buildMantova(); buildBergamo(); buildPanettone();
  return { actors, plotActors };
}

export const MILANO: City = {
  id: 'milano', name: 'Milano', label: 'MILANO',
  lede: 'The board puts Piazza del Duomo in the middle and, around it, the places Milan’s food comes from. So far: a risaia, the rice paddies behind risotto alla milanese; Valtellina, the Alpine valley of pizzoccheri and bresaola; the marcite, the water meadows that feed the cows behind cotoletta and ossobuco; Brianza, where frosted savoy cabbage and winter pork make cassoeula; Novara, where gorgonzola ripens in cold cellars; Mantova, where pumpkins from the Po plain go into tortelli di zucca; Bergamo, where casoncelli are made below the walls of the old town; and, back in the city, a bakery where panettoni hang upside down to cool.',
  alt: "Isometric pixel-art model of Milan's Piazza del Duomo: the cathedral, Galleria Vittorio Emanuele II, Palazzo Reale, the Arengario, trams, a Christmas market and a metro tunnel in the cutaway base. Around it, a rice-paddy plot with a farmstead and an Alpine valley with snowy peaks, terraced vineyards, a buckwheat field and a stone house where bresaola dries. To the south, green water meadows steaming among frosty fields, a spring-fed pool and a brick cowshed with a hayloft, cows and calves. To the north, a frosty field of savoy cabbage, a pigsty, a farmhouse, a shed hung with salami and a roadside shrine. To the west, a dairy with a milk tank and a loading dock, and in the cutaway below it a brick-vaulted cellar with shelves of gorgonzola wheels, one cut open to show its blue veins, and a cheesemaker piercing a wheel with a needle. To the south-east, a pumpkin field between rows of poplars and pear trees, a farmhouse and a brick barn whose portico shelters a table of fresh tortelli and pumpkins on straw, and an embankment above the Po with a barge on the river. To the east, Bergamo's upper town on its Venetian walls, with a white gate, a bell tower and a domed chapel, a red funicular car running down to the lower town, and a pasta shop with a green awning, a tray of fresh casoncelli and tables on the street. To the north-west, a Milanese courtyard house with long iron balconies, a shed where rows of panettoni hang upside down on skewers, a brick oven, and a shop on the street with a queue outside.",
  dishes: ['risotto-alla-milanese', 'cotoletta-alla-milanese', 'ossobuco', 'cassoeula', 'panettone'],
  sparkle: [62, 31, 82],
  // Tylko miejsca związane z jedzeniem. Zabytki (Duomo, Galleria…) są scenografią: bez tagów, bez opisów.
  tags: [
    { id: 'trattoria-milanese', name: 'Trattoria · risotto and ossobuco', text: 'A trattoria in the city, where the three classics meet on one menu: yellow risotto alla milanese, ossobuco, and the cotoletta fried in butter.', dishes: ['risotto-alla-milanese', 'ossobuco', 'cotoletta-alla-milanese'], more: [
      ['On one plate', 'Ossobuco often comes on top of the yellow risotto, so the two make a one-course meal.'],
      ['Why yellow', 'The risotto takes its colour from saffron, and beef marrow goes into the pot too. Legend ties it to the glassmakers of the Duomo, who are said to have had saffron stirred into the rice at a wedding in 1574.'],
      ['The city’s recipe', 'Since 14 December 2007 risotto alla milanese has had a municipal De.Co. label, for versions that follow a set recipe.']],
      src: [['Wikipedia: Risotto alla milanese (in Italian)', 'https://it.wikipedia.org/wiki/Risotto_alla_milanese'], ['Wikipedia: Risotto', 'https://en.wikipedia.org/wiki/Risotto'], ['Veneranda Fabbrica del Duomo: the legend of risotto alla milanese', 'https://artsandculture.google.com/story/the-legend-of-risotto-alla-milanese-veneranda-fabbrica-del-duomo-di-milano/vAUxhRe9GVJFKA?hl=en']] },
    { id: 'xmas', name: 'Christmas market', text: 'December huts and the big tree in front of the cathedral. This is panettone season.' },
    { id: 'risaia', name: 'Risaia · rice paddies', text: 'South-west of Milan the plain turns into a chessboard of flooded fields. This is where risotto starts.', dishes: ['risotto-alla-milanese'], more: [
      ['Where', "Lomellina and the Pavese, in the province of Pavia. Pavia, Vercelli and Novara together hold about 90% of Italy's rice fields, and Italy is the largest rice grower in the EU."],
      ['The year', 'April–May: fields are flooded and sown (left paddy). Summer: plants stand in water (front). September–October: drained and harvested (right).'],
      ['In the pot', 'Carnaroli, Arborio and Vialone Nano are all grown here. Carnaroli is the best-known risotto rice.'],
      ['Water', 'Canals matter as much as fields: the Canale Cavour, dug in 1863–66, carries Po water from Chivasso to the Ticino for the paddies of Vercelli, Novara and Lomellina.']],
      src: [['Il Sole 24 Ore, 2025', 'https://en.ilsole24ore.com/art/rice-harvest-starts-italy-is-the-largest-rice-field-in-europe-increase-cultivated-land-AHHNigjC'], ['Visit Pavia', 'https://www.visitpavia.com/en/turismo-enogastronomico/province-pavia-italian-capital-rice'], ['FAO rice profile', 'https://www.fao.org/4/y4347e/y4347e0z.htm'], ['Italia.it: Canale Cavour', 'https://www.italia.it/en/piedmont/il-canale-cavour']] },
    { id: 'valtellina', name: 'Valtellina · Alpine valley', text: 'North of Milan the plain ends and the Alps begin. In Valtellina the sunny side of the valley is terraced for vines, buckwheat goes into pizzoccheri and beef hangs to dry as bresaola.', dishes: ['pizzoccheri', 'bresaola-valtellina'], more: [
      ['Where', 'The valley of the Adda in the province of Sondrio, below the Swiss border. The river runs west to Lake Como.'],
      ['Terraces', 'The south-facing slope is stepped with dry-stone walls, about 2,500 km of them, holding up vineyards of Nebbiolo. Here the grape is called Chiavennasca.'],
      ['Pizzoccheri', 'Short, flat buckwheat noodles cooked with potatoes and cabbage or chard, then layered with cheese and butter. A PGI since 2016. The Accademia del Pizzocchero in Teglio, founded in 2002, keeps the recipe and runs a mill that still grinds buckwheat.'],
      ['Bresaola', 'Beef from the hind leg, salted with spices, then dried and aged. The PGI is about where it is made, the province of Sondrio, not where the cattle come from: much of the beef is zebu from South America.'],
      ['The field', 'Buckwheat flowers white and pink in summer (back strip) and turns rust-red when it ripens in autumn (front strip).']],
      src: [['Regione Lombardia: PGI products', 'https://www.buonalombardia.regione.lombardia.it/wps/portal/site/buonalombardia/prodotti/igp'], ['Wikipedia: Pizzoccheri', 'https://en.wikipedia.org/wiki/Pizzoccheri'], ['Consorzio Bresaola della Valtellina', 'https://bresaolavaltellina.it/?p=9390'], ['Wine Enthusiast', 'https://www.wineenthusiast.com/culture/wine/nebbiolo-altitude-italy-alps/']] },
    { id: 'marcite', name: 'Marcite · water meadows', text: 'South of Milan, in the Bassa, spring water flows over the meadows all winter, so the grass keeps growing while the fields around it freeze. That grass feeds the cows, and the cows give the veal and butter of cotoletta and ossobuco.', dishes: ['cotoletta-alla-milanese', 'ossobuco'], more: [
      ['Where', "The Bassa milanese, the flat farmland south of the city, now largely inside the Parco Agricolo Sud Milano."],
      ['The trick', 'The meadow is shaped into long, gently sloping beds. A channel runs along each crest, and water spills over it in a thin sheet down both sides into ditches between the beds (front of the plot).'],
      ['Why it works', 'The water comes from fontanili, springs where groundwater rises at about the same temperature all year, above 10°C. Running water that warm stops the grass from freezing, so it can be cut even in winter (back left: a fontanile head with its iron pipes).'],
      ['Who', 'The Cistercian monks of Chiaravalle, whose abbey was founded in 1135 just south-east of Milan, reclaimed the marshy land south of the city, and the marcite are traditionally credited to them.'],
      ['In the pot', 'Cotoletta alla milanese is a bone-in veal chop, breaded and fried in butter (Milan gave the costoletta a municipal De.Co. label in 2008). Ossobuco is braised veal shank, with the marrow in the bone, served with gremolata and often with risotto.'],
      ['Today', 'Only a few marcite are still kept. They take a lot of work and water, and most have been turned into ordinary fields.']],
      src: [['Città metropolitana di Milano: La marcita', 'https://opencms10.cittametropolitana.mi.it/export/sites/default/parco_agricolo_sud_milano/pubblicazioni/.content/allegati/pieghevoli/marcita.pdf'], ['Città metropolitana di Milano: Abbazia di Chiaravalle', 'https://cittametropolitana.mi.it/strada_abbazie_en/Abbazie/chiaravalle.html'], ['Wikipedia: Chiaravalle Abbey', 'https://en.wikipedia.org/wiki/Chiaravalle_Abbey'], ['Comune di Milano: Parco della Vettabbia', 'https://www.comune.milano.it/en/aree-tematiche/verde/verde-pubblico/parchi-cittadini/parco-della-vettabbia'], ['Gambero Rosso: la vera storia della costoletta', 'https://www.gamberorosso.it/attualita/la-vera-storia-della-costoletta-alla-milanese/'], ['Wikipedia: Veal milanese', 'https://en.wikipedia.org/wiki/Veal_milanese'], ['Wikipedia: Ossobuco', 'https://en.wikipedia.org/wiki/Ossobuco']] },
    { id: 'brianza', name: 'Brianza · cabbage and pigs', text: 'North of Milan, toward Como and Lecco, winter means savoy cabbage left out until the frost and the pig killed in the cold. Together they make cassoeula.', dishes: ['cassoeula'], more: [
      ['Where', 'Brianza, the hilly country between Milan, Como and Lecco. Cassoeula is cooked all over Lombardy.'],
      ['The frost', "Tradition says the savoy cabbage should take the first frost before it is cut: it turns sweeter and more tender and gives off more liquid in the pot. Hence the saying 'verza congelada, cazzoeula bagnada'."],
      ['17 January', "On the feast of Sant'Antonio Abate, the patron of farm animals, animals are blessed, and the day traditionally closed the pig-slaughtering season. Cassoeula is also called the dish of Sant'Antonio. Some tie it to San Martino, 11 November, instead."],
      ['In the pot', 'The cheap cuts of the pig (ribs, rind, trotters and small sausages called verzini) cooked slowly with the cabbage. Recipes differ from town to town.']],
      src: [['RSI: Nei giorni più freddi torna la cazzoeula', 'https://www.rsi.ch/food/extra/territorio-e-tradizioni/Nei-giorni-pi%C3%B9-freddi-torna-la-cazzoeula--3426948.html'], ['Linkiesta, 2024', 'https://www.linkiesta.it/2024/02/ricetta-cassoeula-come-vero-lombardo/'], ['Gambero Rosso: i segreti della cassoeula', 'https://www.gamberorosso.it/attualita/segreti-ricetta-cassoeula/'], ['Scatti di Gusto', 'https://www.scattidigusto.it/cassoeula-la-ricetta-scientifica-spiegata-in-5-punti/']] },
    { id: 'novara', name: 'Novara · gorgonzola cellar', text: 'West of Milan, around Novara, the milk of the plain becomes gorgonzola. The wheels ripen in cold, damp cellars, and they are pierced with needles so that air can reach the blue mould inside.', dishes: ['gorgonzola'], more: [
      ['Where', 'Gorgonzola PDO may be made in 15 provinces of Lombardy and Piedmont, Milan among them. Most of it comes from the province of Novara, just across the Ticino in Piedmont, where the consortium has been based since 1970. In 2025 Piedmont made about 73% of the 5.4 million wheels.'],
      ['The name', 'The cheese is named after Gorgonzola, a small town just east of Milan. It still carries the name, but most wheels are now made around Novara.'],
      ['The needles', 'Penicillium spores go into the milk, but the mould needs air to grow. During ripening the wheels are pierced right through with long needles, several times, and the blue-green veins spread along the holes (cutaway: the cheesemaker at work, and a wheel cut open on the shelf).'],
      ['Dolce and piccante', 'Gorgonzola dolce is soft and creamy and ripens for at least 50 days. Piccante is firmer and sharper and ripens for at least 80 days (60 for the smaller wheels). The cellars are kept cold and very humid, 85–100%.']],
      src: [['Consorzio Gorgonzola: production area', 'https://en.gorgonzola.com/production-area/'], ['Consorzio Gorgonzola: 2025 production', 'https://en.gorgonzola.com/news/gorgonzola-pdo-2025-production-over-5-million-400000-wheels-2-72/'], ['Disciplinare Gorgonzola DOP (2017)', 'https://gorgonzola.com/wp-content/uploads/2023/08/Disciplinare_Gorgonzola_22.9.2017.pdf'], ['Wikipedia: Gorgonzola', 'https://en.wikipedia.org/wiki/Gorgonzola']] },
    { id: 'mantova', name: 'Mantova · pumpkins by the Po', text: 'South-east of Milan, toward Mantua and Cremona, the low plain along the Po grows pumpkins. In autumn they are piled up to cure, and in winter they become the filling of tortelli di zucca.', dishes: ['tortelli-di-zucca'], more: [
      ['Where', 'The flat farmland of the provinces of Mantua and Cremona, along the Po, with rows of poplars and big farm courtyards, the corti.'],
      ['The filling', 'Baked pumpkin, crumbled amaretti, grated Grana or Parmigiano, nutmeg and mostarda. Recipes differ from house to house in how much of each goes in.'],
      ['Mostarda', 'Fruit candied in syrup and sharpened with mustard. In Mantua it is traditionally made with small, tart apples (mele campanine), sometimes with pears or quince (the trees behind the field).'],
      ['Christmas Eve', 'Tortelli di zucca are the classic dish of the Christmas Eve supper in Mantua and Cremona, a meatless meal by Church tradition. They are dressed simply with melted butter, sage and more cheese.']],
      src: [['Dissapore: tortelli di zucca, la ricetta mantovana', 'https://www.dissapore.com/ricette/tortelli-di-zucca/'], ['Scatti di Gusto: la ricetta scientifica', 'https://www.scattidigusto.it/cibo-ricette/tortelli-zucca-mantovani-ricetta-scientifica'], ['Scatti di Gusto: tortelli con la mostarda', 'https://www.scattidigusto.it/2012/10/04/i-migliori-tortelli-di-zucca-con-la-mostarda-li-prepari-con-questa-ricetta/']] },
    { id: 'bergamo', name: 'Bergamo · casoncelli', text: 'East of Milan, where the Alps meet the plain, Bergamo and Brescia make casoncelli: folded pasta with a filling that in Bergamo is both savoury and sweet.', dishes: ['casoncelli'], more: [
      ['Where', 'Bergamo, about 50 km north-east of Milan. The old upper town, Città Alta, sits on a hill inside the walls the Republic of Venice began in 1561. The walls run for about 6 km and have been a UNESCO World Heritage Site since 2017. A funicular climbs from the lower town.'],
      ['In Bergamo', 'Casonsèi are filled with roast beef and salame, Grana Padano, breadcrumbs, garlic and parsley, plus something sweet: crumbled amaretti, raisins or pear. They are served with melted butter, crisp sage and pancetta.'],
      ['In Brescia', 'Casoncelli bresciani have a simpler filling of breadcrumbs, Grana Padano and butter, and the pasta is rolled very thin.']],
      src: [['Dissapore: casoncelli alla bergamasca', 'https://www.dissapore.com/ricette/casoncelli-alla-bergamasca/'], ['Scatti di Gusto: piatti tipici di Bergamo e Brescia', 'https://www.scattidigusto.it/cibo/piatti-tipici-di-bergamo-e-brescia/'], ['Camera di Commercio di Bergamo: disciplinare casonsei', 'https://bg.camcom.it/sites/default/files/contenuto_redazione/mille-sapori/disciplinari/casonsei-de-la-bergamasca-2024.pdf'], ['Italia.it: Venetian walls', 'https://italia.it/en/lombardy/bergamo/venetian-walls'], ['Wikipedia: Casoncelli', 'https://en.wikipedia.org/wiki/Casoncelli']] },
    { id: 'panettone', name: 'Panettone · the bakery', text: 'Not a place outside the city but a Milanese courtyard: in the shed, fresh panettoni hang upside down on skewers, because the soft, buttery crumb would sink under its own weight if they cooled standing up.', dishes: ['panettone'], more: [
      ['What it is', 'A tall, domed sweet bread from Milan with raisins and candied citrus peel, made for Christmas. The dough rises slowly over many hours, traditionally with a natural sourdough starter.'],
      ['By law', 'Since a 2005 decree, a cake sold in Italy as panettone must contain at least 16% butterfat and at least 20% raisins and candied citrus peel.'],
      ['Upside down', 'Straight from the oven, each panettone is pierced near the base with two long skewers and hung upside down for several hours, often overnight, until the crumb sets (the shed in the courtyard).'],
      ['The courtyard', "The building is a casa di ringhiera, Milan's typical working-class tenement, where long iron-railed balconies run around a shared courtyard and workshops often filled the ground floor."]],
      src: [['Decreto 22 luglio 2005 (dolci da ricorrenza)', 'https://www.frareg.com/cms/wp-content/uploads/DM_22072005.pdf'], ['Altroconsumo: come scegliere il panettone', 'https://www.altroconsumo.it/alimentazione/panettone/come-scegliere'], ['Eataly: how panettone is made', 'https://www.eataly.com/us_en/magazine/culture-and-tradition/how-panettone-is-made'], ['Saveur: how to make panettone', 'https://www.saveur.com/techniques/how-to-make-panettone/']] },
  ],
  build,
};
