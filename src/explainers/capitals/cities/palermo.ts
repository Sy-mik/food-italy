// Palermo od strony morza. Inaczej niż w pozostałych miastach osie są obrócone o 135°: +x to północny wschód (morze),
// +y to południowy wschód, więc widz stoi na wschodzie, na wodzie, a północ wypada po prawej (pole `north` obraca kompas).
// Dzięki temu Cassaro (Via Vittorio Emanuele) biegnie prosto wzdłuż x: od Porta Nuova w głębi planszy do Porta Felice
// przy morzu, a Via Maqueda przecina go pod kątem prostym przy Quattro Canti. Nabrzeże jest proste jak w Genui.
// Kafel główny: katedra z czterema wieżami i kopułą po północnej stronie Cassaro, Teatro Massimo na końcu Via Maqueda,
// Santa Caterina, Fontana Pretoria, San Cataldo z trzema czerwonymi kopułami i dzwonnica Martorany, zatoczka La Cala
// z łodziami, Porta Felice, ogród z palmami i San Giovanni degli Eremiti od południa. Opisy mają tylko miejsca związane
// z jedzeniem: targ Ballarò, budka z pani câ meusa i friggitoria przy Cali, trattoria na nabrzeżu, cukiernia w klasztorze.
// Działki: (1, 2) Katania pod Etną na południowym wschodzie (bakłażany, targ rybny, chiosco z granitą),
// (0, 0) saliny Trapani na zachodzie (baseny, pryzmy soli pod dachówką, wiatrak, cuscus).
import { COATS, M, h3 } from '../materials';
import { N, SLOT, type City, type CityActors, type Mat, type World } from '../engine';

/** La Cala: zatoczka wcięta w nabrzeże */
const COVE = [90, 99, 22, 48];
const isSea = (x: number, y: number) => x >= 100 || (x >= COVE[0] && y >= COVE[2] && y <= COVE[3]);
const cone = (x: number, y: number, cx: number, cy: number, r: number, h: number, p: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * Math.pow(1 - d, p); };
/** Etna na działce Katanii: szeroki stożek, wierzchołek przy zewnętrznej krawędzi działki */
const etna = (x: number, y: number) => Math.round(cone(x, y, 12, 29, 17, 27, 1.25));

function build(w: World): CityActors {
  const { T, tag, set, get, B, topZ, strata, light, chimney, seed, rnd, person, palazzo, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];
  const tufa = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.55 ? 'palT1' : 'palT2');

  function palm(x: number, y: number, h = 5) {
    B(x, x, y, y, 1, h, 'palmT');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + dx, y + dy, h + 1, 'palmL'); set(x + dx * 2, y + dy * 2, h, 'palmL2'); }
    set(x, y, h + 1, 'palmL');
  }
  /** kopuła: półkula o promieniu r na wysokości z0 */
  function dome(cx: number, cy: number, z0: number, r: number, m: (x: number, y: number, k: number) => Mat) {
    for (let k = 0; k <= r; k++) {
      const rr = Math.sqrt(r * r - k * k) + 0.3;
      for (let y = Math.floor(cy - rr); y <= Math.ceil(cy + rr); y++) for (let x = Math.floor(cx - rr); x <= Math.ceil(cx + rr); x++)
        if (Math.hypot(x - cx, y - cy) <= rr) set(x, y, z0 + k, m(x, y, k));
    }
  }
  /** stragan wzdłuż x: stół, towar, słupki i markiza */
  function stall(x0: number, y: number, len: number, goods: string[], awn: string[]) {
    for (let x = x0; x < x0 + len; x++) { set(x, y, 1, 'wood'); set(x, y, 2, goods[(x - x0) % goods.length]); }
    for (const x of [x0, x0 + len - 1]) B(x, x, y - 1, y - 1, 1, 4, 'iron');
    B(x0, x0 + len - 1, y - 1, y + 1, 5, 5, (x) => awn[(x - x0) % awn.length]);
  }
  /** łódź rybacka wzdłuż y */
  function boat(x: number, y: number, c: string) {
    for (let i = 0; i < 5; i++) { set(x, y + i, 0, i === 0 || i === 4 ? 'boatW' : c); if (i > 0 && i < 4) set(x + 1, y + i, 0, c); }
    set(x, y + 2, 1, 'boatW');
  }

  /* ---------- ziemia, ulice, morze ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (isSea(x, y)) {
        const shore = !isSea(x - 1, y) || !isSea(x, y - 1) || !isSea(x, y + 1);
        for (let z = -1; z >= -12; z--) {
          const k = h3(x, y, z);
          set(x, y, z, z === -1 ? (shore ? (k < 0.6 ? 'seaS' : 'sea3') : k < 0.25 ? 'sea3' : k < 0.62 ? 'sea1' : 'sea2') : z >= -5 ? 'sea2' : z >= -8 ? (k < 0.5 ? 'sand' : 'sand2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
        }
        continue;
      }
      let m: Mat;
      const edge = isSea(x + 1, y) || isSea(x, y + 1) || isSea(x, y - 1);
      if (edge) m = 'stoneL';
      else if ((y >= 59 && y <= 62) || (x >= 50 && x <= 53)) { const row = Math.floor((x + y) / 3); m = (x + y) % 3 === 0 ? 'side2' : h3(row, x - y, 1) < 0.5 ? 'gran1' : 'gran2'; }
      else if (y >= 100 && x >= 14) m = (x % 14 === 6 || y === 109) ? 'aia' : grass(x, y);
      else if (x >= 92 && y >= 64) m = grass(x, y);
      else if (x >= 81 && x <= 89 && y >= 20 && y <= 58) m = (x + y) & 1 ? 'paveL' : 'side1';
      else if (x >= 14 && x <= 48 && y >= 64 && y <= 99) m = (x + y) % 3 ? 'cobble' : 'paveL';
      else m = (x % 6 === 0 || y % 6 === 0) ? 'trav' : (x + y) & 1 ? 'terrF' : 'terrF2';
      set(x, y, 0, m);
      strata(x, y);
    }
  }

  /* ---------- katedra: długi bok z portykiem patrzy na Cassaro (+y), cztery smukłe wieże, kopuła ---------- */
  function buildCathedral() {
    const X0 = 6, X1 = 40, Y0 = 34, Y1 = 50, H = 13;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1, b = ((ex ? y - Y0 : x - X0) % 5);
      for (let z = 1; z <= H; z++) {
        let m: Mat = tufa(x, y, z);
        if (ex || ey) {
          if (z === H) m = 'stoneL';
          else if (b === 2 && z >= 5 && z <= 9) m = z === 9 ? 'palT2' : 'sg1';
          else if (z === 11 && (x + y) % 2 === 0) m = 'lava2';   // fryz z intarsją z lawy
          else if (z === 3) m = 'palT2';
        }
        set(x, y, z, m);
      }
      if ((ex || ey) && (x + y) % 2 === 0) set(x, y, H + 1, 'palT1');
      const nave = y >= Y0 + 5 && y <= Y1 - 5;
      if (!ex && !ey) {
        if (nave) { for (let z = H + 1; z <= H + 4; z++) set(x, y, z, (y === Y0 + 5 || y === Y1 - 5) && z < H + 4 && (x - X0) % 5 === 2 ? 'sg3' : tufa(x, y, z)); set(x, y, H + 5, (x + y) & 1 ? 'terra' : 'terra2'); }
        else set(x, y, H + 1, 'terrF');
      }
    }
    // wieże w narożnikach: ażurowe piętra, ostrosłup na szczycie
    for (const [tx, ty] of [[X0, Y0], [X0, Y1 - 2], [X1 - 2, Y0], [X1 - 2, Y1 - 2]]) {
      for (let z = H + 1; z <= 27; z++) for (let y = ty; y <= ty + 2; y++) for (let x = tx; x <= tx + 2; x++) {
        const mid = x === tx + 1 || y === ty + 1;
        set(x, y, z, z % 5 === 2 && mid ? 'slit' : z % 5 === 0 ? 'stoneL' : tufa(x, y, z));
      }
      for (let z = 28; z <= 30; z++) set(tx + 1, ty + 1, z, z === 30 ? 'gold' : 'palT1');
    }
    // kopuła nad skrzyżowaniem naw
    B(29, 37, 38, 46, H + 5, H + 8, (x, y, z) => (Math.hypot(x - 33, y - 42) > 4.6 ? 0 : (x + y) % 3 === 0 && z > H + 5 ? 'winD' : 'palT1'));
    dome(33, 42, H + 9, 4.4, (x, y) => ((x + y) % 4 === 0 ? 'domeRib' : (x + y) & 1 ? 'domeL' : 'domeL2'));
    B(33, 33, 42, 42, H + 14, H + 15, 'statW');
    // portyk od strony placu: trzy ostre łuki, tympanon ze złotem
    for (let x = 19; x <= 29; x++) for (let y = Y1 + 1; y <= Y1 + 3; y++) {
      const pil = (x - 19) % 5 === 0 || x === 29, front = y === Y1 + 3;
      for (let z = 1; z <= 8; z++) if (front && (pil || z === 8 || (z === 7 && (x - 19) % 5 !== 2 && (x - 19) % 5 !== 3))) set(x, y, z, pil ? 'colS' : 'palT1');
      const top = 12 - Math.abs(x - 24) * 0.5;
      for (let z = 9; z <= top; z++) set(x, y, z, front && z === 10 ? ((x & 1) ? 'majY' : 'majG') : z >= top - 0.5 ? 'stoneL' : 'palT1');
      set(x, y, 0, 'trav');
    }
    // plac z balustradą, posągami i palmami
    for (let x = 4; x <= 44; x += 5) { if (x >= 18 && x <= 30) continue; set(x, 57, 1, 'colS2'); set(x, 57, 2, 'statW'); set(x, 57, 3, 'statW'); }
    for (let x = 4; x <= 44; x++) if (!(x >= 20 && x <= 28)) set(x, 57, 1, 'colS2');
    palm(11, 54); palm(36, 54); palm(15, 54, 4); palm(32, 54, 4);
    for (const x of [10, 24, 38]) light({ x, y: 56, z: 3, r: 22, c: WHITE, p: 0.5 });
  }

  /* ---------- Teatro Massimo: portyk z kolumnami od strony Via Maqueda (+y), kopuła z zielonej miedzi ---------- */
  function buildMassimo() {
    const X0 = 58, X1 = 84, Y0 = 3, Y1 = 21, H = 11;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const e = x === X0 || x === X1 || y === Y0 || y === Y1, a = (x === X0 || x === X1 ? y - Y0 : x - X0) % 4;
      for (let z = 1; z <= H; z++) set(x, y, z, !e ? 'palT2' : z === H || z === 6 ? 'stoneL' : a === 2 && ((z >= 2 && z <= 4) || (z >= 8 && z <= 9)) ? 'winD' : a === 0 ? 'colS2' : 'palO');
      if (!e) set(x, y, H + 1, 'roofM');
    }
    // bęben i kopuła
    B(63, 79, 5, 19, H + 1, H + 4, (x, y, z) => (Math.hypot(x - 71, y - 12) > 7.4 ? 0 : z === H + 4 ? 'stoneL' : (x + y) % 3 === 0 ? 'winD' : 'palO'));
    dome(71, 12, H + 5, 7, (x, y) => ((x * 2 + y) % 5 === 0 ? 'verdR2' : 'verdR'));
    B(71, 71, 12, 12, H + 13, H + 15, 'bronze');
    // portyk: sześć kolumn, tympanon, schody z lwami
    for (let x = 65; x <= 77; x++) {
      for (let y = Y1 + 1; y <= Y1 + 4; y++) {
        const top = 13 - Math.abs(x - 71) * 0.5;
        for (let z = 9; z <= top; z++) set(x, y, z, z === 9 || z >= top - 0.5 ? 'stoneL' : 'palO');
        set(x, y, 1, 'colS2');
      }
      if ((x - 65) % 2 === 0 && x !== 71) B(x, x, Y1 + 4, Y1 + 4, 2, 8, 'colS');
      for (let k = 0; k < 2; k++) set(x, Y1 + 5 + k, 1, k ? 0 : 'colS2');
    }
    for (const x of [63, 79]) { B(x, x + 1, Y1 + 4, Y1 + 5, 1, 2, 'colS2'); set(x, Y1 + 5, 3, 'bronze'); set(x + 1, Y1 + 5, 3, 'bronze'); set(x + 1, Y1 + 5, 4, 'bronze'); }
    for (const x of [62, 71, 80]) light({ x, y: 28, z: 3, r: 22, c: WHITE, p: 0.5 });
  }

  /* ---------- Quattro Canti, kamienice, bramy ---------- */
  function buildCity() {
    seed(1185);
    palazzo({ x0: 3, x1: 34, y0: 3, y1: 13, h: 9, wall: 'palO', trim: 'trimW', shut: 'shutG', R: 3, chim: 2 });               // Capo
    palazzo({ x0: 38, x1: 49, y0: 3, y1: 30, h: 10, wall: 'palP', trim: 'trimW', shut: 'shutG', R: 3, shops: true, chim: 2 });
    palazzo({ x0: 43, x1: 49, y0: 34, y1: 58, h: 12, wall: 'palT1', trim: 'trimW', shut: 'shutB', R: 2, chim: 1 });             // róg Quattro Canti
    palazzo({ x0: 54, x1: 80, y0: 31, y1: 58, h: 11, wall: 'palO', trim: 'trimW', shut: 'shutG', R: 3, court: [60, 74, 37, 52], chim: 3 }); // Vucciria
    palazzo({ x0: 40, x1: 49, y0: 63, y1: 70, h: 8, wall: 'palT1', trim: 'trimW', shut: 'shutG', R: 3, chim: 1 });
    palazzo({ x0: 2, x1: 11, y0: 66, y1: 112, h: 12, wall: 'palO', trim: 'trimW', shut: 'shutG', R: 3, chim: 3 });
    palazzo({ x0: 88, x1: 98, y0: 3, y1: 15, h: 8, wall: 'palP', trim: 'trimW', shut: 'shutG', R: 3, chim: 1 });
    // Quattro Canti: ścięte narożniki z fontanną i posągami w niszach
    for (const [cx, cy, sx, sy] of [[49, 58, -1, -1], [54, 58, 1, -1], [49, 63, -1, 1], [54, 63, 1, 1]]) {
      for (let k = 0; k <= 2; k++) for (let j = 0; j <= 2 - k; j++) for (let z = 1; z <= 16; z++) set(cx + sx * k, cy + sy * j, z, 0);
      for (let k = 0; k <= 2; k++) {
        const x = cx + sx * k, y = cy + sy * (2 - k);
        if (!get(x, y, 1)) for (let z = 1; z <= 11; z++) set(x, y, z, k === 1 ? (z === 1 ? 'water' : z === 5 || z === 9 ? 'statW' : z % 4 === 3 ? 'stoneL' : 'colS2') : z % 4 === 3 ? 'stoneL' : 'colS');
      }
    }
    // Porta Nuova w głębi Cassaro: przejazd i piramida z majoliki
    B(1, 4, 56, 65, 1, 11, (x, y, z) => (y >= 59 && y <= 62 && z <= 6 ? 0 : z === 11 || z === 7 ? 'stoneL' : z >= 8 && y % 2 === 0 ? 'slit' : tufa(x, y, z)));
    for (let k = 0; k <= 3; k++) B(1 + (k > 1 ? 1 : 0), 4 - (k > 1 ? 1 : 0), 57 + k, 64 - k, 12 + k, 12 + k, (x, y) => ((x + y + k) % 2 ? 'majY' : 'majG'));
    // Porta Felice przy morzu: dwa pylony
    for (const y0 of [55, 63]) {
      B(95, 97, y0, y0 + 2, 1, 8, (x, y, z) => (z === 8 || z === 5 ? 'stoneL' : x === 97 && y === y0 + 1 && (z === 3 || z === 7) ? 'statW' : h3(x, y, z) < 0.5 ? 'colS' : 'colS2'));
      B(96, 96, y0 + 1, y0 + 1, 9, 10, 'statW');
    }
    // Santa Caterina przy Quattro Canti: bryła z kopułą, przed nią Piazza Pretoria
    palazzo({ x0: 55, x1: 70, y0: 64, y1: 82, h: 12, wall: 'palT2', trim: 'stoneL', R: 2, roof: ['terrF', 'terrF2'], chim: 0, per: 5 });
    dome(63, 73, 15, 4.4, (x, y) => ((x + y) % 3 === 0 ? 'majY' : 'majG'));
    B(63, 63, 73, 73, 20, 21, 'gold');
    // Fontana Pretoria: okrągły basen, trzy stopnie, posągi dookoła
    for (let y = 65; y <= 81; y++) for (let x = 78; x <= 94; x++) {
      const d = Math.hypot(x - 86, y - 73);
      if (d <= 7.4 && d > 6.2) { set(x, y, 1, 'colS2'); if ((x * 3 + y * 5) % 4 === 0) { set(x, y, 2, 'statW'); set(x, y, 3, 'statW'); } }
      else if (d <= 6.2 && d > 3.4) set(x, y, 1, 'water');
      else if (d <= 3.4 && d > 1.6) { set(x, y, 1, 'colS'); set(x, y, 2, 'water'); }
      else if (d <= 1.6) B(x, x, y, y, 1, d < 0.6 ? 6 : 3, 'statW');
    }
    light({ x: 86, y: 80, z: 3, r: 16, c: WHITE, p: 0.6 });
    // San Cataldo: sześcian z trzema czerwonymi kopułami; obok dzwonnica Martorany
    B(57, 69, 87, 93, 1, 6, (x, y, z) => (z === 6 ? ((x + y) % 2 ? 'palT1' : 'stoneL') : (x === 69 || y === 93) && z >= 3 && z <= 5 && (x + y) % 4 === 0 ? 'slit' : tufa(x, y, z)));
    for (const cx of [59, 63, 67]) { B(cx - 1, cx + 1, 89, 91, 7, 7, 'palT2'); dome(cx, 90, 8, 1.5, () => 'domeR'); }
    for (let z = 1; z <= 19; z++) B(72, 75, 87, 90, z, z, (x, y) => (z % 5 === 0 ? 'stoneL' : z > 5 && z % 5 >= 2 && (x === 73 || x === 74 || y === 88 || y === 89) && (x === 72 || x === 75 || y === 87 || y === 90) ? 'slit' : tufa(x, y, z)));
    dome(73.5, 88.5, 20, 1.6, () => 'domeR2');
    // San Giovanni degli Eremiti w ogrodzie: czerwone kopuły nad palmami
    B(22, 31, 103, 108, 1, 5, (x, y, z) => (z === 5 ? 'stoneL' : (y === 108 || x === 31) && z === 3 && (x + y) % 3 === 0 ? 'slit' : tufa(x, y, z)));
    for (const cx of [24, 29]) dome(cx, 105.5, 6, 2.2, () => 'domeR');
    B(33, 35, 103, 105, 1, 9, (x, y, z) => (z >= 7 && (x === 34 || y === 104) ? 'slit' : tufa(x, y, z))); dome(34, 104, 10, 1.4, () => 'domeR2');
    // ogród i Foro Italico: palmy, fikusy
    for (const [x, y] of [[18, 112], [26, 114], [38, 104], [44, 112], [52, 104], [58, 114], [66, 104], [72, 112], [80, 104], [86, 114], [94, 104], [95, 70], [95, 80], [95, 90], [96, 98], [95, 112], [78, 96], [90, 96]]) palm(x, y, 4 + ((x + y) % 3));
    for (const [x, y] of [[46, 106], [62, 108], [76, 108], [88, 108]]) { B(x, x, y, y, 1, 3, 'trunk'); B(x - 2, x + 2, y - 2, y + 2, 4, 5, (a, b, z) => (Math.abs(a - x) + Math.abs(b - y) > 3 - (z - 4) ? 0 : (a + b) & 1 ? 'tree1' : 'tree2')); }
    palm(92, 8); palm(86, 24); palm(92, 24);
    // latarnie
    for (const [x, y] of [[20, 59], [36, 59], [66, 59], [80, 59], [90, 59], [50, 40], [50, 80], [50, 96], [50, 20], [84, 40], [84, 56], [74, 84], [96, 84]]) {
      B(x, x, y, y, 1, 4, 'iron'); set(x, y, 5, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: 5, r: 15, c: WARM, p: 0.9 });
    }
  }

  /* ---------- jedzenie ---------- */
  function buildFood() {
    // Ballarò: trzy rzędy straganów pod kolorowymi płachtami, bakłażany, pomidory, cytrusy, ryby, głowa miecznika
    tag(T.ballaro);
    const AWN = [['awnR', 'awnW'], ['awnB', 'awnW'], ['cYel', 'awnW'], ['awnG', 'awnW'], ['cOrange', 'awnR']];
    const GOODS = [['melan', 'melan2', 'melan'], ['tomR', 'tomR', 'tomG'], ['cOrange', 'lemY', 'cOrange'], ['fishS', 'fishR', 'glint'], ['carc', 'verza1', 'pesto'], ['melan', 'tomR', 'cYel'], ['fishS', 'fishS', 'cozza']];
    let n = 0;
    for (const y of [68, 75, 82, 89, 96]) for (let x = 17; x <= (y === 68 ? 31 : 41); x += 7) { stall(x, y, 6, GOODS[n % GOODS.length], AWN[n % AWN.length]); n++; }
    // miecznik: głowa z mieczem do góry na ladzie
    set(43, 96, 2, 'fishS'); set(43, 96, 3, 'fishS'); set(43, 96, 4, 'iron');
    // skrzynki z cytrusami i bakłażanami na bruku
    for (const [x, y, m] of [[16, 71, 'cOrange'], [23, 78, 'melan'], [30, 85, 'lemY'], [37, 78, 'tomR'], [44, 85, 'melan'], [20, 92, 'cOrange'], [34, 92, 'melan2']] as [number, number, string][]) { set(x, y, 1, 'wood2'); set(x + 1, y, 1, 'wood2'); set(x, y, 2, m); set(x + 1, y, 2, m); }
    seed(77);
    for (const [x, y] of [[19, 69], [26, 69], [19, 76], [33, 76], [40, 76], [22, 83], [36, 83], [43, 83], [19, 90], [26, 90], [40, 90], [22, 97], [36, 97]]) person(x, y, 1, 'cWhite');
    for (let i = 0; i < 40; i++) { const x = 15 + ((rnd() * 32) | 0), y = 65 + ((rnd() * 33) | 0); if (!get(x, y, 1) && !get(x, y, 5) && !get(x, y - 1, 1) && !get(x, y + 1, 1)) person(x, y, 1); }
    for (const x of [22, 36]) for (const y of [72, 86]) light({ x, y, z: 4, r: 12, c: WARM, p: 0.9 });

    // pani câ meusa: budka przy Cali, wielki pochylony garnek, bułki z sezamem
    tag(T.meusa);
    B(83, 87, 23, 27, 1, 1, 'wood2');
    B(83, 83, 23, 27, 2, 4, (x, y, z) => (z === 4 ? 'awnW' : y % 2 ? 'awnR' : 'awnW'));
    B(84, 86, 24, 26, 2, 2, (x, y) => (x === 85 && y === 25 ? 'meusa' : 'iron')); set(85, 25, 3, 'meusa');
    for (const y of [23, 27]) { set(87, y, 2, 'sesam'); set(87, y, 3, 'sesam'); set(86, y, 2, 'sesam'); }
    for (const [x, y] of [[83, 23], [83, 27], [88, 23], [88, 27]]) B(x, x, y, y, 2, 5, 'iron');
    B(83, 88, 23, 27, 6, 6, (x, y) => (y % 2 ? 'awnR' : 'awnW'));
    seed(9); person(85, 23, 2, 'cWhite'); person(89, 25, 1); person(89, 28, 1); person(86, 29, 1);
    light({ x: 86, y: 26, z: 4, r: 9, c: WARM, p: 0.95 });

    // friggitoria: witryna w ścianie od strony Cali, lada z arancinami i panelle
    tag(T.friggitoria);
    for (let y = 31; y <= 39; y++) { for (let z = 1; z <= 4; z++) set(80, y, z, z === 4 ? 'gold' : y >= 32 && y <= 38 ? (y === 35 ? 'door' : 'hutIn') : 'palO'); set(81, y, 5, y % 2 ? 'cOrange' : 'awnW'); set(82, y, 5, y % 2 ? 'cOrange' : 'awnW'); }
    B(83, 83, 32, 38, 1, 1, 'wood');
    for (let y = 32; y <= 38; y++) set(83, y, 2, y % 3 === 0 ? 'pastaY' : 'aranc');
    for (const y of [32, 34, 37]) set(83, y, 3, 'aranc');
    seed(15); person(82, 35, 1, 'cWhite'); person(85, 33, 1); person(85, 37, 1); person(87, 35, 1);
    light({ x: 83, y: 35, z: 4, r: 10, c: WARM, p: 0.95 });

    // trattoria na nabrzeżu Cali: stoliki pod płóciennym dachem, skrzynki z sardynkami, pęki dzikiego kopru
    tag(T.cala);
    for (let y = 41; y <= 48; y++) for (let z = 1; z <= 4; z++) set(80, y, z, z === 4 ? 'awnB' : y >= 42 && y <= 47 ? (y === 44 ? 'door' : 'hutIn') : 'palO');
    for (const [x, y] of [[83, 42], [83, 46], [86, 42], [86, 46]]) { set(x, y, 1, 'wood'); set(x, y, 2, (x + y) % 2 ? 'pastaY' : 'fishS'); person(x, y - 1, 1); person(x, y + 1, 1); }
    for (const [x, y] of [[82, 41], [82, 48], [87, 41], [87, 48]]) B(x, x, y, y, 1, 5, 'iron');
    B(82, 87, 41, 48, 6, 6, (x, y) => (x === 82 || x === 87 || y === 41 || y === 48 || (x + y) % 3 === 0 ? (x % 2 ? 'awnB' : 'awnW') : 0));
    for (const y of [50, 51]) { set(88, y, 1, 'wood2'); set(88, y, 2, 'fishS'); set(87, y, 1, 'wood2'); set(87, y, 2, 'basil2'); }
    person(84, 44, 1, 'cWhite');
    light({ x: 85, y: 45, z: 4, r: 11, c: WARM, p: 0.95 });

    // cukiernia w klasztorze Santa Caterina: stoły przed wejściem od strony Piazza Pretoria, cannoli i cassaty
    tag(T.pasticceria);
    for (let y = 68; y <= 78; y++) for (let z = 1; z <= 5; z++) set(70, y, z, z === 5 ? 'gold' : y >= 72 && y <= 74 ? 'door' : (y === 69 || y === 77) && z >= 2 && z <= 4 ? 'winL' : 'palT2');
    for (const y of [66, 67, 68, 69, 77, 78, 79, 80]) { set(72, y, 1, 'wood2'); set(73, y, 1, 'wood2'); }
    for (const y of [66, 67, 68, 69]) { set(72, y, 2, y % 2 ? 'cassG' : 'cassW'); set(73, y, 2, y % 2 ? 'cassW' : 'cassG'); if (y % 2) set(72, y, 3, 'cand'); }
    for (const y of [77, 78, 79, 80]) { set(72, y, 2, 'cann'); set(73, y, 2, y % 2 ? 'ricot' : 'cann'); }
    seed(21); person(71, 66, 1, 'cWhite'); person(71, 80, 1, 'cWhite'); person(75, 68, 1); person(75, 78, 1); person(76, 72, 1);
    light({ x: 73, y: 73, z: 4, r: 11, c: WARM, p: 0.95 });
    tag(0);
  }

  function buildHarbour() {
    boat(91, 24, 'boatB'); boat(94, 25, 'boatR'); boat(97, 24, 'boatG'); boat(91, 41, 'boatR'); boat(94, 42, 'boatB'); boat(97, 41, 'boatW');
    boat(103, 8, 'boatB'); boat(106, 70, 'boatG'); boat(110, 92, 'boatB');
  }

  function buildPeople() {
    seed(831);
    for (let i = 0; i < 120; i++) {
      const x = 4 + ((rnd() * 94) | 0), y = 24 + ((rnd() * 74) | 0);
      const free = !get(x, y, 1) && !get(x, y, 2) && !get(x + 1, y, 1) && !get(x, y + 1, 1) && !get(x - 1, y, 1) && !get(x, y - 1, 1) && !get(x, y, 5) && !get(x, y, 6);
      if (free && !isSea(x, y) && get(x, y, 0) && !(y >= 59 && y <= 62) && !(x >= 50 && x <= 53)) person(x, y, 1);
    }
  }

  /* ---------- Katania pod Etną (działka (1, 2), na południowy wschód) ---------- */
  // Lokalnie: +x ku morzu, +y dalej na południowy wschód. Etna stoi przy zewnętrznej krawędzi (duże y), żeby nie zasłaniać
  // kafla głównego: wysokość musi zostać pod z ≈ 13 + y. Miasto z czarnej lawy i białego kamienia leży przy morzu.
  function buildCatania() {
    plot(1, 2, T.catania, (x, y) => {
      if (x >= 36) return h3(x, y, 1) < 0.5 ? 'sea1' : 'sea2';
      if (x >= 33) return (x + y) & 1 ? 'bas1' : 'bas2';
      if (x >= 19 && y <= 11) return 'soil';
      if (x >= 18) return (x + y) % 3 ? 'bas2' : 'lava3';
      return h3(x, y, 2) < 0.5 ? 'scrub1' : 'scrub2';
    }, () => {
      // Etna: zarośla i żarnowiec u stóp, wyżej czarna lawa, śnieg na szczycie, krater z żarem i dymem
      let px = 0, py = 0, ph = 0;
      for (let y = 0; y < 40; y++) for (let x = 0; x <= 18; x++) {
        const h = Math.min(etna(x, y), (19 - x) * 3); if (h < 1) continue;
        if (h > ph) { ph = h; px = x; py = y; }
        for (let z = 1; z <= h; z++) {
          const k = h3(x, y, z), top = z === h;
          set(x, y, z, z >= 21 + (k < 0.3 ? 1 : 0) ? (k < 0.5 ? 'snow' : 'snow2') : z >= 9 ? (k < 0.4 ? 'lava1' : k < 0.8 ? 'lava2' : 'lava3') : top ? (k < 0.12 ? 'broom' : k < 0.55 ? 'scrub1' : k < 0.8 ? 'scrub2' : 'lava3') : 'lava2');
        }
      }
      set(px, py, ph, 0); set(px, py, ph - 1, 'fire'); set(px + 1, py, ph, 'lava1'); set(px, py - 1, ph, 'lava1');
      chimney(px, py, ph + 1, true);
      light({ x: px, y: py, z: ph + 1, r: 9, c: [1, 0.45, 0.15], p: 0.9 });
      // pole bakłażanów
      for (let x = 20; x <= 31; x += 2) for (let y = 1; y <= 10; y++) { set(x, y, 1, y % 3 === 1 ? 'melan' : 'tomG2'); if (y % 3 === 1) set(x, y, 2, 'tomG'); }
      seed(44); person(25, 6, 1, 'cWhite');
      // Bronte: pistacje na lawie, niskie drzewka z różowymi gronami, murki z czarnego kamienia
      tag(T.bronte);
      for (let y = 1; y <= 11; y++) for (let x = 1; x <= 17; x++) { if (etna(x, y) > 0) continue; set(x, y, 0, h3(x, y, 7) < 0.45 ? 'lava3' : h3(x, y, 7) < 0.8 ? 'lava2' : 'scrub1'); if (x === 17 || y === 1 || y === 11) set(x, y, 1, 'lava1'); }
      for (let y = 3; y <= 9; y += 3) for (let x = 3; x <= 15; x += 4) { if (etna(x, y) > 0) continue; set(x, y, 1, 'trunk'); set(x, y, 2, 'trunk'); B(x - 1, x + 1, y - 1, y + 1, 3, 3, (a, b) => ((a === x - 1 && b === y + 1) || (a === x + 1 && b === y - 1) ? 'siPistR' : 'siPist')); set(x, y, 4, 'siPist'); }
      person(9, 5, 1, 'cWhite'); set(10, 5, 1, 'wood2'); set(10, 5, 2, 'siPist'); set(13, 8, 1, 'wood2'); set(13, 8, 2, 'siPistR');
      tag(T.catania);
      // trattoria: stoliki z pasta alla Norma (makaron, sos, bakłażan, biała ricotta salata)
      for (const [x, y] of [[21, 14], [24, 14], [21, 17]]) { set(x, y, 1, 'wood'); set(x, y, 2, 'tomR'); set(x + 1, y, 1, 'wood'); set(x + 1, y, 2, (x + y) % 2 ? 'melan' : 'ricot'); person(x, y + 1, 1); }
      B(20, 26, 13, 18, 5, 5, (x, y) => (x === 20 || x === 26 || y === 13 || y === 18 ? ((x + y) % 2 ? 'awnR' : 'awnW') : 0));
      for (const [x, y] of [[20, 13], [26, 13], [20, 18], [26, 18]]) B(x, x, y, y, 1, 4, 'iron');
      // targ rybny: lady z rybami pod czerwonymi parasolami
      for (const x of [20, 25, 30]) { B(x, x + 2, 21, 21, 1, 1, 'wood2'); B(x, x + 2, 21, 21, 2, 2, (a) => (a % 2 ? 'fishS' : 'fishR')); B(x + 1, x + 1, 22, 22, 1, 4, 'iron'); B(x, x + 2, 21, 23, 5, 5, 'awnR'); }
      person(21, 20, 1, 'cWhite'); person(31, 20, 1, 'cWhite'); person(27, 23, 1);
      // słoń z lawy z obeliskiem na grzbiecie
      B(27, 31, 25, 27, 1, 1, 'statW'); B(28, 30, 26, 26, 2, 3, (x, y, z) => (x === 29 && z === 2 ? 0 : 'lava1')); set(31, 26, 3, 'lava1'); set(31, 26, 2, 'lava1');
      B(29, 29, 26, 26, 4, 8, 'colS'); set(29, 26, 9, 'gold');
      // pałac z czarnej lawy z białymi obramieniami
      palazzo({ x0: 21, x1: 31, y0: 31, y1: 38, h: 6, wall: 'bas1', trim: 'trimW', shut: 'shutG', R: 2, chim: 1 });
      for (let y = 1; y <= 38; y += 6) { set(34, y, 1, 'iron'); set(34, y, 2, 'iron'); set(34, y, 3, 'globe'); }
      for (let y = 4; y <= 36; y += 9) for (let i = 0; i < 4; i++) set(37, y + i, 1, i === 0 || i === 3 ? 'boatW' : y % 2 ? 'boatB' : 'boatR');
      light({ x: 24, y: 16, z: 3, r: 10, c: WARM, p: 0.9 }); light({ x: 27, y: 23, z: 3, r: 10, c: WARM, p: 0.9 });
      // chiosco: kiosk z granitą i brioszkami
      tag(T.granita);
      B(28, 31, 13, 16, 1, 4, (x, y, z) => ((x === 31 || y === 16) && z >= 2 && z <= 3 && !(x === 31 && y === 16) ? 0 : z === 4 ? 'trimW' : (x + y) % 2 ? 'awnG' : 'awnW'));
      B(29, 30, 14, 15, 1, 3, 0); B(28, 31, 16, 16, 1, 1, 'awnW'); B(31, 31, 13, 16, 1, 1, 'awnW');
      set(29, 16, 2, 'granL'); set(30, 16, 2, 'granI'); set(31, 14, 2, 'brio'); set(31, 15, 2, 'granL');
      B(27, 32, 12, 17, 5, 5, (x, y) => ((x + y) % 2 ? 'awnG' : 'awnW')); set(29, 14, 6, 'lemY'); set(30, 15, 6, 'lemY');
      person(29, 14, 1, 'cWhite'); person(30, 18, 1); person(32, 17, 1);
      light({ x: 30, y: 17, z: 3, r: 8, c: WARM, p: 0.95 });
      tag(T.catania);
    });
  }

  /* ---------- saliny Trapani (działka (0, 0), na zachód) ---------- */
  // Morze od strony tylnego rogu. Baseny w kratę: od niebieskich przez różowe po białą skorupę soli, na groblach pryzmy
  // soli przykryte dachówką, wiatrak z czerwonymi skrzydłami. Z przodu dom ze stołem, na którym stoi misa z cuscus.
  function buildTrapani() {
    const lev = (x: number, y: number) => x % 9 === 3 || y % 9 === 3;
    plot(0, 0, T.trapani, (x, y) => {
      if (x + y < 9) return h3(x, y, 1) < 0.5 ? 'sea1' : 'sea2';
      if (x >= 27 && y >= 27) return (x + y) & 1 ? 'aia' : 'paveL';
      if (lev(x, y) || x + y < 11) return h3(x, y, 2) < 0.5 ? 'levee' : 'stoneG';
      const k = h3(Math.floor((x - 3) / 9), Math.floor((y - 3) / 9), 5), s = x + y;
      return s < 26 ? (k < 0.5 ? 'sea3' : 'saltB') : s < 44 ? (k < 0.45 ? 'saltP' : k < 0.8 ? 'saltB' : 'saltP2') : k < 0.5 ? 'saltW' : 'saltP2';
    }, () => {
      // pryzmy soli: trójkątny przekrój, część pod dachówką
      const heap = (x0: number, y: number, len: number, tiled: boolean) => { for (let x = x0; x < x0 + len; x++) for (let k = 0; k < 3; k++) for (let dy = -2 + k; dy <= 2 - k; dy++) set(x, y + dy, 1 + k, tiled && (k === 2 || Math.abs(dy) === 2 - k) && x > x0 ? ((x + dy) & 1 ? 'terra' : 'terra2') : 'saltW'); };
      heap(6, 21, 7, true); heap(16, 21, 6, false); heap(24, 12, 7, true); heap(6, 30, 5, false);
      // wiatrak: biała ścięta wieża, czerwony stożek, skrzydła
      for (let z = 1; z <= 8; z++) { const r = z <= 3 ? 2.4 : z <= 6 ? 2 : 1.6; for (let y = 9; y <= 15; y++) for (let x = 9; x <= 15; x++) if (Math.hypot(x - 12, y - 12) <= r) set(x, y, z, z === 2 && x === 12 && y > 12 ? 'door' : z === 5 && (x + y) % 3 === 0 ? 'winD' : 'millW'); }
      for (let k = 0; k <= 2; k++) for (let y = 10 + k; y <= 14 - k; y++) for (let x = 10 + k; x <= 14 - k; x++) if (Math.hypot(x - 12, y - 12) <= 2.2 - k * 0.8) set(x, y, 9 + k, 'millS');
      // ludzie z taczkami i łopatami
      seed(52); person(14, 23, 1, 'cWhite'); person(22, 19, 1, 'cBlue'); person(8, 27, 1); set(15, 23, 1, 'wood2'); set(15, 23, 2, 'saltW');
      // czaple w basenach
      for (const [x, y] of [[18, 8], [8, 17], [30, 22], [22, 31]]) { set(x, y, 1, 'heron'); set(x, y, 2, 'heron'); }
      // dom: biały sześcian z tarasem, na stole misa z cuscus i zupa rybna
      palazzo({ x0: 29, x1: 38, y0: 29, y1: 34, h: 6, wall: 'millW', trim: 'trimW', shut: 'awnB', R: 1, roof: ['terrF', 'terrF2'], chim: 0 });
      B(30, 36, 36, 38, 1, 1, 'wood'); for (let x = 30; x <= 36; x++) set(x, 37, 2, x % 3 === 0 ? 'cusc' : x % 3 === 1 ? 'fishR' : 'cocc');
      set(33, 37, 3, 'cusc');
      person(31, 39, 1, 'cWhite'); person(35, 39, 1); person(37, 36, 1);
      palm(28, 37, 4);
      light({ x: 33, y: 37, z: 3, r: 9, c: WARM, p: 0.95 });
    });
  }

  /* ---------- Mondello pod Monte Pellegrino (działka (2, 0), na północ) ---------- */
  // Lokalnie: +x ku morzu, lewy róg (małe x, duże y) to strona Palermo: tam stoi Monte Pellegrino ze ściętym szczytem.
  // Zatoka z turkusową wodą, plaża z kabinami, pawilon kąpielowy na palach, budki z ośmiornicą.
  function buildMondello() {
    const shore = (y: number) => 27 - Math.round(5 * Math.sin((y / 39) * Math.PI));
    const peak = (x: number, y: number) => Math.max(0, Math.min(21, Math.round(cone(x, y, 2, 37, 21, 40, 1.1)), (16 - x) * 5));
    plot(2, 0, T.mondello, (x, y) => {
      const s = shore(y);
      if (x >= s + 6) return h3(x, y, 1) < 0.5 ? 'sea3' : 'sea1';
      if (x >= s) return h3(x, y, 2) < 0.6 ? 'siTurq' : 'siTurq2';
      if (x >= s - 6) return h3(x, y, 3) < 0.5 ? 'sand' : 'sand2';
      if (x >= s - 9) return (x + y) & 1 ? 'paveL' : 'side1';
      return grass(x, y);
    }, () => {
      // Monte Pellegrino: wapienne urwiska, makia na płaskim szczycie, różowy zamek
      for (let y = 0; y < 40; y++) for (let x = 0; x <= 16; x++) {
        const h = peak(x, y); if (h < 1) continue;
        for (let z = 1; z <= h; z++) { const k = h3(x, y, z); set(x, y, z, z === h ? (h >= 21 ? (k < 0.5 ? 'scrub1' : 'scrub2') : k < 0.25 ? 'scrub2' : k < 0.6 ? 'siRock' : 'siRock2') : k < 0.5 ? 'siRock' : k < 0.85 ? 'siRock2' : 'stoneS'); }
      }
      B(3, 7, 31, 35, 22, 25, (x, y, z) => (z === 25 ? ((x + y) % 2 ? 'palP' : 0) : (x === 7 || y === 35) && z === 23 && (x + y) % 2 ? 'winD' : 'palP'));
      B(3, 4, 31, 32, 26, 28, 'palP');
      // pawilon kąpielowy na palach i pomost
      for (let x = shore(20) - 1; x <= 29; x++) { set(x, 20, 2, 'wood'); if (x % 3 === 0) set(x, 20, 1, 'iron'); }
      for (const [x, y] of [[30, 17], [36, 17], [30, 23], [36, 23], [33, 20]]) set(x, y, 1, 'iron');
      B(30, 36, 17, 23, 2, 2, 'wood2');
      B(31, 35, 18, 22, 3, 6, (x, y, z) => (z === 6 ? 'trimW' : (x === 35 || y === 22) && z >= 4 && z <= 5 && (x + y) % 2 === 0 ? 'winL' : 'siLib'));
      B(31, 35, 18, 22, 7, 7, (x, y) => ((x + y) & 1 ? 'terra' : 'terra2')); B(32, 34, 19, 21, 8, 8, 'terra');
      for (const [x, y] of [[31, 18], [35, 18], [31, 22], [35, 22]]) { B(x, x, y, y, 7, 9, 'siLib'); set(x, y, 10, 'domeR'); }
      // kabiny i parasole na plaży
      for (let y = 3; y <= 36; y++) { const x = shore(y) - 6; if (y >= 18 && y <= 22) continue; for (let z = 1; z <= 3; z++) set(x, y, z, z === 3 ? 'awnW' : ['boatB', 'awnW', 'cYel', 'awnW', 'boatR', 'awnW'][y % 6]); }
      for (let y = 5; y <= 35; y += 5) { if (y === 20) continue; const x = shore(y) - 3; B(x, x, y, y, 1, 3, 'iron'); B(x - 1, x + 1, y - 1, y + 1, 4, 4, (a, b) => (a === x && b === y ? 'awnW' : y % 10 ? 'cOrange' : 'awnB')); set(x + 1, y + 1, 1, 'awnW'); }
      // budki na promenadzie: ośmiornica z garnka, druga lada z lodem i cytrynami
      const sx = shore(10) - 9;
      B(sx, sx + 2, 8, 12, 1, 1, 'wood2'); set(sx + 1, 9, 2, 'copper'); set(sx + 1, 10, 2, 'siPolp'); set(sx + 1, 11, 2, 'siPolp'); set(sx + 1, 11, 3, 'siPolp'); set(sx + 2, 9, 2, 'lemY');
      for (const y of [8, 12]) B(sx, sx, y, y, 2, 4, 'iron'); B(sx, sx + 2, 8, 12, 5, 5, (x, y) => (y % 2 ? 'awnR' : 'awnW'));
      const ux = shore(30) - 9;
      B(ux, ux + 2, 28, 32, 1, 1, 'wood2'); for (const y of [29, 30, 31]) { set(ux + 1, y, 2, 'glint'); set(ux + 2, y, 2, y % 2 ? 'fishS' : 'lemY'); set(ux + 1, y, 3, 'siPolp'); }
      for (const y of [28, 32]) B(ux, ux, y, y, 2, 4, 'iron'); B(ux, ux + 2, 28, 32, 5, 5, (x, y) => (y % 2 ? 'awnB' : 'awnW'));
      seed(63); person(sx + 1, 8, 2, 'cWhite'); person(sx + 3, 10, 1); person(sx + 3, 12, 1); person(ux + 1, 28, 2, 'cWhite'); person(ux + 3, 30, 1);
      for (let i = 0; i < 12; i++) { const y = 2 + ((rnd() * 36) | 0), x = shore(y) - 1 - ((rnd() * 4) | 0); if (!get(x, y, 1) && !get(x, y, 4)) person(x, y, 1); }
      for (const y of [3, 15, 25, 37]) palm(shore(y) - 8, y, 5);
      light({ x: sx + 2, y: 10, z: 3, r: 9, c: WARM, p: 0.95 }); light({ x: ux + 2, y: 30, z: 3, r: 9, c: WARM, p: 0.95 }); light({ x: 33, y: 23, z: 5, r: 10, c: WARM, p: 0.8 });
    });
  }

  /* ---------- Modica i Ragusa (działka (0, 2), na południe) ---------- */
  // Miasto wspina się tarasami w głąb działki; na szczycie barokowy kościół, do którego prowadzą długie schody.
  // Z przodu na płaskim: pracownia czekolady z ladą na ulicy, a obok zagroda za murkiem z kamienia i sery ragusano na belce.
  function buildModica() {
    const lev = (x: number, y: number) => Math.min(8, Math.floor(Math.max(0, 47 - (x + y)) / 5)) * 2;
    const stair = (x: number, y: number) => Math.abs(x - y) <= 1;
    plot(0, 2, T.modica, (x, y) => (x + y >= 47 ? (y >= 24 && x <= 22 ? grass(x, y) : (x + y) % 3 ? 'cobble' : 'paveL') : 'soil'), () => {
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        const h = lev(x, y); if (!h) continue;
        for (let z = 1; z <= h; z++) set(x, y, z, z === h ? (stair(x, y) ? 'stoneL' : (x + y) & 1 ? 'terrF' : 'terrF2') : lev(x + 1, y) < z || lev(x, y + 1) < z ? (h3(x, y, z) < 0.5 ? 'palT2' : 'stoneG') : 'soil');
        if (stair(x, y) && lev(x + 1, y + 1) < h) set(x, y, h, 'colS2');
      }
      // domy na tarasach: małe kostki z płaskimi dachami i dachówką
      seed(88);
      const WALLS = ['palT1', 'palP', 'palO', 'cWhite', 'palT2'];
      for (let s2 = 6; s2 <= 42; s2 += 5) for (let d = -18; d <= 18; d += 5) {
        const x = Math.round((s2 + d) / 2), y = s2 - x;
        if (Math.abs(x - y) <= 3 || x < 1 || y < 1 || x > 36 || y > 36 || !lev(x + 2, y + 2)) continue;
        const h0 = lev(x, y), hh = 3 + ((rnd() * 3) | 0), wall = WALLS[(rnd() * WALLS.length) | 0];
        B(x, x + 2, y, y + 2, lev(x + 2, y + 2) + 1, h0 + hh, (a, b, z) => ((a === x + 2 || b === y + 2) && (a + b) % 2 === 1 && (z === h0 + 2 || z === h0 - 1) ? 'winD' : wall));
        B(x, x + 2, y, y + 2, h0 + hh + 1, h0 + hh + 1, (a, b) => ((a + b) & 1 ? 'terra' : 'terra2'));
      }
      // kościół na szczycie schodów: wysoka fasada-wieża, kopuła
      const cz = lev(7, 7);
      B(4, 11, 4, 11, cz + 1, cz + 7, (x, y, z) => (z === cz + 7 ? 'stoneL' : (x === 11 || y === 11) && (x + y) % 3 === 0 && z >= cz + 3 && z <= cz + 5 ? 'sg1' : tufa(x, y, z)));
      B(8, 11, 8, 11, cz + 8, cz + 13, (x, y, z) => (z === cz + 13 || z === cz + 10 ? 'stoneL' : (x === 11 || y === 11) && z >= cz + 11 && (x + y) % 2 === 1 ? 'slit' : 'palT1'));
      dome(9.5, 9.5, cz + 14, 1.6, () => 'domeL'); dome(6, 6, cz + 8, 2.2, () => 'domeL2');
      B(10, 11, 10, 11, cz + 1, cz + 3, 'door');
      // pracownia czekolady: otwarty front, lada z tabliczkami, kamień do ucierania
      palazzo({ x0: 26, x1: 36, y0: 26, y1: 31, h: 6, wall: 'palT1', trim: 'trimW', shut: 'shutB', R: 2, chim: 1 });
      for (let x = 27; x <= 35; x++) for (let z = 1; z <= 4; z++) set(x, 31, z, z === 4 ? 'choc' : x === 31 ? 'door' : 'hutIn');
      B(27, 35, 33, 33, 1, 1, 'wood'); for (let x = 27; x <= 35; x++) set(x, 33, 2, x % 3 === 0 ? 'cacao' : x % 3 === 1 ? 'choc' : 'choc2');
      B(29, 30, 35, 35, 1, 1, 'lava2'); set(29, 35, 2, 'choc'); set(33, 35, 1, 'wood2'); set(33, 35, 2, 'cacao');
      for (let x = 26; x <= 36; x++) set(x, 32, 5, x % 2 ? 'choc2' : 'awnW');
      person(28, 34, 1, 'cWhite'); person(32, 36, 1); person(35, 35, 1); person(30, 37, 1);
      light({ x: 31, y: 34, z: 3, r: 10, c: WARM, p: 0.95 });
      // Ragusa: murek z kamienia, krowy, drzewo chleba świętojańskiego, sery ragusano powieszone parami na belce
      tag(T.ragusano);
      for (let x = 2; x <= 21; x++) for (const y of [26, 38]) set(x, y, 1, h3(x, y, 1) < 0.5 ? 'stoneG' : 'stoneS');
      for (let y = 26; y <= 38; y++) for (const x of [2, 21]) set(x, y, 1, h3(x, y, 1) < 0.5 ? 'stoneG' : 'stoneS');
      const cow = (x: number, y: number) => { B(x, x + 3, y, y + 1, 2, 3, (a, b, z) => (h3(a, b, z) < 0.35 ? 'cowW' : 'cowB')); for (const a of [x, x + 3]) set(a, y, 1, 'cowK'); set(x + 4, y, 3, 'cowB'); set(x + 4, y, 2, 'pigP'); };
      cow(5, 29); cow(12, 33); cow(6, 35);
      B(17, 17, 29, 29, 1, 3, 'trunk'); B(15, 19, 27, 31, 4, 5, (a, b, z) => (Math.abs(a - 17) + Math.abs(b - 29) > 3 - (z - 4) ? 0 : (a + b) & 1 ? 'tree1' : 'tree2'));
      for (const x of [14, 19]) B(x, x, 36, 36, 1, 4, 'wood2'); B(14, 19, 36, 36, 5, 5, 'wood');
      for (const x of [15, 16, 17, 18]) { set(x, 36, 4, 'rope'); set(x, 36, 3, 'siRag'); set(x, 36, 2, 'siRag'); }
      person(20, 37, 1, 'cWhite');
      tag(T.modica);
    });
  }

  /* ---------- Marsala i dolina Belice (działka (0, 1), na południowy zachód) ---------- */
  // Baglio (folwark z dziedzińcem) i piwnica z otwartą ścianą od +y: wielkie beczki. Winnica w niskich krzakach,
  // z tyłu gaj oliwny Nocellara ze skrzynkami zielonych oliwek (osobny tag).
  function buildMarsala() {
    plot(0, 1, T.marsala, (x, y) => (x >= 22 ? ((x + y) & 1 ? 'aia' : 'paveL') : y <= 15 ? grass(x, y) : y === 16 || y === 17 ? 'aia' : x % 3 === 1 ? 'soil' : 'stubble'), () => {
      // winnica: krzaki w rzędach, złote grona
      for (let y = 19; y <= 38; y++) for (let x = 1; x <= 19; x += 3) { set(x, y, 1, y % 2 ? 'vine1' : 'vine2'); if (h3(x, y, 4) < 0.3) set(x, y, 2, 'riceY1'); }
      seed(71); person(8, 28, 1, 'cWhite'); person(14, 34, 1, 'cBlue'); set(9, 28, 1, 'wood2'); set(9, 28, 2, 'riceY1');
      // baglio: niski mur z dziedzińcem i bramą
      palazzo({ x0: 24, x1: 37, y0: 3, y1: 19, h: 5, wall: 'palT1', trim: 'trimW', shut: 'shutB', R: 2, court: [28, 33, 7, 15], chim: 1 });
      B(30, 31, 19, 19, 1, 3, 'door'); palm(30, 11, 5);
      // piwnica: dach na słupach, pod nim beczki w dwóch rzędach
      B(24, 37, 24, 35, 6, 6, (x, y) => ((x + y) & 1 ? 'terra' : 'terra2')); B(26, 35, 26, 33, 7, 7, 'terra');
      B(24, 37, 24, 24, 1, 5, 'palT2'); B(24, 24, 24, 35, 1, 5, (x, y, z) => (y % 4 === 1 && z >= 2 && z <= 3 ? 'winD' : 'palT2'));
      for (const x of [37]) for (const y of [29, 35]) B(x, x, y, y, 1, 5, 'colS');
      for (const x of [24, 30]) B(x, x, 35, 35, 1, 5, 'colS');
      for (const y of [27, 32]) for (let x = 26; x <= 34; x += 4) B(x, x + 2, y, y + 2, 1, 3, (a, b, z) => (a === x + 1 ? 'iron' : (b === y + 1 && z === 2) ? 'barr2' : 'barr1'));
      // beczki na placu przed piwnicą: pod dachem jest za ciemno, żeby je było widać
      for (let x = 25; x <= 35; x += 4) B(x, x + 2, 37, 38, 1, 2, (c, b, z) => (c === x + 1 ? 'iron' : z === 2 && b === 38 ? 'barr2' : 'barr1'));
      person(36, 31, 1, 'cWhite'); set(38, 37, 1, 'barr2'); set(38, 37, 2, 'wineR');
      light({ x: 31, y: 34, z: 4, r: 11, c: WARM, p: 0.9 });
      // gaj oliwny
      tag(T.belice);
      for (let y = 3; y <= 13; y += 5) for (let x = 3; x <= 18; x += 5) { B(x, x, y, y, 1, 2, 'trunk'); B(x - 1, x + 1, y - 1, y + 1, 3, 4, (a, b, z) => (z === 4 && (a !== x || b !== y) ? 0 : (a + b) & 1 ? 'olive1' : 'olive2')); }
      for (const [x, y] of [[6, 6], [11, 11], [16, 6]]) { set(x, y, 1, 'wood2'); set(x, y, 2, 'siOliv'); }
      person(10, 6, 1, 'cGreen');
      tag(T.marsala);
    });
  }

  /* ---------- tonnara w Scopello (działka (1, 0), na północny zachód) ---------- */
  // Morze od +x. Długi budynek tonnary z łukami przy pochylni, czarne łodzie, rzędy kotwic na placu, skały (faraglioni) w wodzie.
  function buildTonnara() {
    const hill = (x: number, y: number) => Math.max(0, Math.min(9, (9 - x) * 2 - Math.round(h3(x >> 1, y >> 1, 3) * 2)));
    plot(1, 0, T.tonnara, (x, y) => (x >= 30 ? (h3(x, y, 1) < 0.5 ? 'sea1' : 'sea3') : x >= 26 ? (h3(x, y, 2) < 0.6 ? 'siTurq' : 'siTurq2') : x >= 23 ? (h3(x, y, 3) < 0.5 ? 'pebl' : 'pebl2') : (x + y) % 3 ? 'paveL' : 'terrF'), () => {
      for (let y = 0; y < 40; y++) for (let x = 0; x <= 9; x++) { const h = hill(x, y); for (let z = 1; z <= h; z++) set(x, y, z, z === h ? (h3(x, y, 5) < 0.5 ? 'scrub1' : 'scrub2') : h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2'); }
      // wieża strażnicza na skale
      B(2, 4, 30, 32, hill(3, 31) + 1, hill(3, 31) + 6, (x, y, z) => (z === hill(3, 31) + 6 && (x + y) % 2 ? 0 : 'siRock2'));
      // budynek tonnary: łuki od strony morza, dziedziniec
      palazzo({ x0: 12, x1: 21, y0: 5, y1: 27, h: 6, wall: 'palP', trim: 'trimW', shut: 'shutB', R: 2, chim: 1 });
      for (let y = 7; y <= 25; y++) { const a = (y - 7) % 5; if (a >= 1 && a <= 3) for (let z = 1; z <= (a === 2 ? 4 : 3); z++) set(21, y, z, 'hutIn'); }
      // łodzie na pochylni: długie, czarne
      for (const y of [8, 14, 20]) { B(23, 28, y, y + 1, 1, 1, (x) => (x === 23 || x === 28 ? 'iron' : 'pInk')); B(24, 27, y, y, 2, 2, 'iron'); }
      // kotwice w rzędach
      for (let x = 12; x <= 20; x += 2) for (const y of [31, 35]) { set(x, y, 1, 'iron'); set(x, y + 1, 1, 'iron'); set(x, y + 2, 1, 'iron'); set(x, y, 2, 'iron'); }
      // stół: tuńczyk w słoikach, bottarga
      B(23, 24, 31, 36, 1, 1, 'wood'); for (let y = 31; y <= 36; y++) { set(23, y, 2, y % 2 ? 'fishR' : 'glint'); set(24, y, 2, y % 3 ? 'cOrange' : 'fishR'); }
      seed(93); person(22, 33, 1, 'cWhite'); person(25, 38, 1); person(22, 12, 1, 'cBlue'); person(24, 24, 1);
      // faraglioni
      for (const [cx, cy, r, h] of [[32, 6, 3, 12], [36, 13, 2.2, 8], [33, 27, 2, 6], [37, 33, 1.6, 4]]) for (let z = 1; z <= h; z++) { const rr = r * (1 - (z / h) * 0.55); for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) if (x < 40 && Math.hypot(x - cx, y - cy) <= rr) set(x, y, z, z === h && h3(x, y, 1) < 0.5 ? 'scrub2' : h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2'); }
      light({ x: 23, y: 34, z: 3, r: 9, c: WARM, p: 0.9 }); light({ x: 22, y: 16, z: 3, r: 10, c: WARM, p: 0.7 });
    });
  }

  /* ---------- Wyspy Liparyjskie (działka (2, 2), na wschód) ---------- */
  // Sama woda i dwie wyspy: zielona Salina z dwoma garbami, białymi domami i tarasami kaparów oraz czarny stożek Stromboli
  // z żarem na szczycie. Wysokość musi zostać pod z ≈ 13 + max(x, y), żeby nie zasłonić przedniego rogu kafla głównego.
  function buildEolie() {
    const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
    const salina = (x: number, y: number) => Math.round(Math.max(bump(x, y, 26, 9, 9, 12), bump(x, y, 32, 18, 8, 10)) + (Math.hypot(x - 29, y - 13) < 11.5 ? 1 : 0));
    const strom = (x: number, y: number) => Math.round(cone(x, y, 9, 29, 8.5, 18, 1.1));
    plot(2, 2, T.eolie, (x, y) => (h3(x, y, 1) < 0.3 ? 'sea3' : h3(x, y, 1) < 0.65 ? 'sea1' : 'sea2'), () => {
      let px = 9, py = 29, ph = 0;
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        const hs = salina(x, y), ht = strom(x, y);
        for (let z = 1; z <= hs; z++) { const k = h3(x, y, z), top = z === hs; set(x, y, z, hs === 1 ? (k < 0.5 ? 'pebl' : 'lava3') : top ? (hs <= 5 && (x + y) % 3 === 0 ? (k < 0.4 ? 'siCapF' : 'siCap') : k < 0.5 ? 'scrub1' : k < 0.8 ? 'scrub2' : 'tree1') : (hs <= 5 && z === hs - 1 ? 'stoneG' : 'siRock2')); }
        if (ht > ph) { ph = ht; px = x; py = y; }
        for (let z = 1; z <= ht; z++) { const k = h3(x, y, z); set(x, y, z, ht <= 1 ? 'lava1' : z === ht && ht <= 6 && k < 0.4 ? 'scrub1' : k < 0.45 ? 'lava1' : k < 0.85 ? 'lava2' : 'lava3'); }
      }
      set(px, py, ph, 'fire'); chimney(px, py, ph + 1, true); light({ x: px, y: py, z: ph + 1, r: 8, c: [1, 0.45, 0.15], p: 0.9 });
      // Sciara del Fuoco: jasna blizna po zboczu ku morzu
      for (let k = 1; k <= 7; k++) { const x = px + k, y = py + Math.round(k * 0.4); const h = strom(x, y); if (h > 0) set(x, y, h, 'lava3'); }
      for (const [x, y] of [[3, 34], [5, 36], [13, 36]]) { const h = strom(x, y); B(x, x + 1, y, y + 1, h + 1, h + 2, 'cWhite'); }
      // Salina: białe domy z niebieskimi drzwiami, pergola, stół z kaparami w soli
      for (const [x, y] of [[30, 24], [34, 23], [36, 19], [22, 15], [20, 11], [33, 11], [28, 17]]) { const h = salina(x, y); if (h < 1) continue; B(x, x + 2, y, y + 1, h + 1, h + 3, (a, b, z) => (a === x + 1 && b === y + 1 && z <= h + 2 ? 'boatB' : 'cWhite')); }
      const th = salina(31, 26);
      if (th > 0) { B(30, 33, 26, 26, th + 1, th + 1, 'wood'); for (let x = 30; x <= 33; x++) set(x, 26, th + 2, x % 2 ? 'saltW' : 'siCap'); }
      seed(27); person(32, 27, Math.max(salina(32, 27), 0) + 1, 'cWhite'); person(25, 18, salina(25, 18) + 1); person(35, 21, salina(35, 21) + 1);
      for (const y of [22, 25]) for (let i = 0; i < 3; i++) set(37 + (y === 25 ? 1 : 0), y + i, 1, i === 1 ? 'boatB' : 'boatW');
      light({ x: 32, y: 26, z: th + 3, r: 9, c: WARM, p: 0.9 });
    });
  }

  /* ---------- ruch ---------- */
  const WALK = [
    [6, 60, 92, 60, 3.2], [92, 61, 6, 61, 2.8], [51, 4, 51, 98, 3], [52, 98, 52, 4, 3.4], [85, 20, 85, 57, 2.4], [89, 57, 89, 20, 2.8],
    [14, 65, 38, 65, 2.2], [46, 99, 14, 99, 2.6], [74, 64, 74, 84, 2], [44, 53, 6, 53, 2.4], [56, 29, 86, 29, 2.6], [76, 96, 76, 118, 2.2],
  ];
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u);
      o.push(x, y, 1, i % 3 ? M.pInk : M.jeans, x, y, 2, M[COATS[(i * 3) % COATS.length]], x, y, 3, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // trójkołowa furgonetka z towarem na Cassaro
    const u = (t * 5) % 200, fwd = u < 100, ax = Math.round(fwd ? 4 + u * 0.9 : 94 - (u - 100) * 0.9), ay = fwd ? 60 : 61, cab = fwd ? ax + 2 : ax;
    for (let i = 0; i < 3; i++) { const x = ax + i; o.push(x, ay, 1, M.iron, x, ay, 2, x === cab ? M.cTeal : M.wood2); if (x !== cab) o.push(x, ay, 3, i % 2 ? M.cOrange : M.lemY); }
    // łódź wypływa z Cali i wraca
    const b = (t * 1.8) % 60, bx = Math.round(b < 30 ? 100 + b * 0.5 : 115 - (b - 30) * 0.5);
    for (let i = 0; i < 4; i++) o.push(bx + i, 34, 0, i === 0 || i === 3 ? M.boatW : M.boatB);
    o.push(bx + 1, 34, 1, M.cWhite, bx + 2, 34, 1, M.skin);
    // mewy nad nabrzeżem
    for (let i = 0; i < 6; i++) {
      const a = t * (0.5 + i * 0.06) + i * 1.3, rr = 8 + (i % 3) * 4;
      const x = Math.round(98 + Math.cos(a) * rr), y = Math.round(35 + Math.sin(a) * rr * 1.4);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 10 + (i % 4) * 2 + Math.round(Math.sin(t * 1.3 + i) * 2), M.heron);
    }
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // Trapani: skrzydła wiatraka (krzyż obraca się co pół sekundy między dwiema pozycjami)
    const tx = SLOT[0] + 12, ty = SLOT[0] + 15, ph = ((t * 2) | 0) % 2;
    for (let k = 1; k <= 4; k++) for (const [dx, dz] of ph ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 1], [-1, 1], [1, -1], [-1, -1]]) o.push(tx + dx * k, ty, 7 + dz * k, k % 2 ? M.millS : M.wood);
    // Wyspy Liparyjskie: wodolot między wyspami
    const ex = SLOT[2], ey = SLOT[2], eu = (t * 2) % 44, ep = eu < 22 ? eu : 44 - eu;
    for (let i = 0; i < 4; i++) o.push(ex + 14 + Math.round(ep * 0.5) + i, ey + 33 - Math.round(ep * 0.35), 1, i === 3 ? M.boatB : M.boatW);
    // Mondello: pływacy w zatoce i łódka
    const mx = SLOT[2], my = SLOT[0];
    for (let i = 0; i < 5; i++) { const yy = 5 + i * 7, xx = 26 + (i % 3) * 2; if (Math.sin(t * 2 + i * 1.7) > -0.3) o.push(mx + xx, my + yy, 1, M.skin); }
    const mb = (t * 1.2) % 60, mby = Math.round(mb < 30 ? 3 + mb : 63 - mb);
    for (let i = 0; i < 3; i++) o.push(mx + 38, my + Math.min(mby + i, 39), 1, i === 1 ? M.boatR : M.boatW);
    // Katania: łódź rybacka wzdłuż brzegu
    const cx = SLOT[1] + 38, cy = SLOT[2], u = (t * 1.5) % 64, y = Math.round(u < 32 ? 2 + u : 66 - u);
    for (let i = 0; i < 4; i++) if (y + i < 40) o.push(cx, cy + y + i, 1, i === 0 || i === 3 ? M.boatW : M.boatG);
    o.push(cx, cy + Math.min(y + 1, 39), 2, M.skin);
  }

  buildGround(); buildCathedral(); buildMassimo(); buildCity(); buildFood(); buildHarbour(); buildPeople();
  buildCatania(); buildTrapani(); buildMondello(); buildModica(); buildMarsala(); buildTonnara(); buildEolie();
  return { actors, plotActors };
}

export const PALERMO: City = {
  id: 'palermo', name: 'Palermo', label: 'PALERMO',
  lede: 'The board shows Palermo from the sea. The Cassaro runs straight from the water to the cathedral and crosses Via Maqueda at the Quattro Canti. By the old harbour of La Cala are a spleen-sandwich stand, a friggitoria and a trattoria. Ballarò market fills the streets to the south, and a convent beside the Pretoria fountain sells cannoli and cassata. Seven plots are built around it: Catania under Etna with the pistachio groves of Bronte, the Aeolian Islands, the beach of Mondello, the tuna fishery of Scopello, the salt pans of Trapani, the cellars of Marsala, and Modica and Ragusa in the south.',
  alt: 'Isometric pixel-art model of Palermo seen from the sea: a golden stone cathedral with four slim towers and a grey dome, an opera house with a columned porch and a green dome, a crossroads with four curved corner fronts, a round white fountain ringed with statues, a small cubic church with three red domes, a convent with a tiled dome, and palm gardens along the shore. Fishing boats lie in a small harbour, with a striped street-food stand, a fry shop counter of orange rice balls and trattoria tables on the quay. A street market has rows of stalls under coloured awnings with aubergines, tomatoes, citrus and fish. Next to it, a snow-capped smoking volcano above a town of black lava stone with a fish market, an aubergine field and a granita kiosk; and a grid of pink and white salt pans with salt heaps under tiles and a white windmill with red sails; a turquoise bay under a flat-topped limestone mountain, with beach cabins, a yellow bathing pavilion on stilts and seafood stalls; and a hill town of stacked stone houses under a domed church, with a chocolate workshop, cows behind stone walls and cheeses hanging from a beam. Also: a walled farm with wine casks under a roof, a vineyard and an olive grove; a pink fishery building on a cove with black boats, rows of anchors and rock stacks in the sea; and two islands, one green with white houses and caper terraces, one a black smoking cone.',
  dishes: ['arancine', 'pani-ca-meusa', 'pasta-con-le-sarde', 'sarde-a-beccafico', 'caponata', 'cannolo', 'cassata', 'pasta-alla-norma', 'granita-siciliana', 'cuscus-trapanese'],
  north: [1, -1],
  // Tylko miejsca związane z jedzeniem. Katedra, teatr, fontanna, kościoły i bramy to scenografia: bez tagów, bez opisów.
  tags: [
    { id: 'ballaro', name: 'Ballarò · street market', text: 'A street market in the old town, south of the Cassaro. Stalls under coloured awnings sell aubergines, tomatoes, citrus and fish. Aubergine is the base of caponata, a sweet-and-sour stew with celery, olives and capers.', dishes: ['caponata'] },
    { id: 'meusa', name: 'Meusaro · spleen sandwich', text: 'A street stand with one big tilted pot. Inside, slices of veal spleen and lung fry in lard. They go into a soft sesame bun.', dishes: ['pani-ca-meusa'], more: [
      ['What is inside', 'Calf spleen, lung and sometimes trachea. The meat is boiled or steamed first, then fried in lard.'],
      ['Single or married', '“Schietto” (single) comes with a squeeze of lemon. “Maritatu” (married) comes with fresh ricotta or shredded caciocavallo.'],
      ['The legend', 'Legend has it that the sandwich goes back to the Middle Ages, when the Jewish butchers of Palermo were paid in offal.']],
      src: [['Italia.it: pane con la milza', 'https://italia.it/en/sicily/things-to-do/sicilian-food-pane-con-la-milza']] },
    { id: 'friggitoria', name: 'Friggitoria · arancine', text: 'A fry shop with a counter on the street. The arancina is a fried ball of rice with a filling of ragù, peas or cheese.', dishes: ['arancine'], more: [
      ['Arancina or arancino', 'Palermo and the west of Sicily say arancina and make it round. Catania and the east say arancino and often shape it like a cone. The Accademia della Crusca accepts both words.']],
      src: [['Geopop, summarising the Accademia della Crusca', 'https://www.geopop.it/si-dice-arancino-o-arancina-ecco-la-risposta-dellaccademia-della-crusca/']] },
    { id: 'cala', name: 'La Cala · trattoria', text: 'Tables on the quay of the old harbour, beside the fishing boats. On the menu: pasta with sardines and wild fennel, and sarde a beccafico, sardines rolled around breadcrumbs, raisins and pine nuts.', dishes: ['pasta-con-le-sarde', 'sarde-a-beccafico'] },
    { id: 'pasticceria', name: 'Santa Caterina · convent pastry shop', text: 'A pastry shop inside the convent of Santa Caterina, on Piazza Bellini. It makes the sweets that Palermo’s nuns used to make: cannoli filled with sheep’s milk ricotta, and cassata under green marzipan and candied fruit.', dishes: ['cannolo', 'cassata'], more: [
      ['The recipes', 'The nuns kept their recipes secret and wrote down only the amounts. The recipes were rebuilt from talks with elderly nuns and from old notes.'],
      ['Also on the counter', 'Martorana, buccellato, “minne della Vergine” and candied citrus peel.']],
      src: [['Gambero Rosso International (2019)', 'https://www.gamberorossointernational.com/?p=311276']] },
    { id: 'catania', name: 'Catania · under Etna', text: 'A town of black lava stone at the foot of Etna, on the east coast. Aubergines grow in the fields, and the fish market is beside the main square. Pasta alla Norma is from here: pasta with tomato sauce, fried aubergine and grated salted ricotta.', dishes: ['pasta-alla-norma'] },
    { id: 'granita', name: 'Etna coast · granita', text: 'A kiosk selling granita, a smooth half-frozen ice of lemon, almond, coffee or mulberry. In eastern Sicily it is breakfast, with a soft brioche for dipping.', dishes: ['granita-siciliana'] },
    { id: 'trapani', name: 'Trapani · salt pans and couscous', text: 'Shallow salt pans by the sea on the west coast, with windmills and heaps of salt under roof tiles. In Trapani couscous is served with fish broth.', dishes: ['cuscus-trapanese'], more: [
      ['The label', 'Sale Marino di Trapani has been a PGI since 2012 (Commission Implementing Regulation (EU) No 1175/2012).']],
      src: [['Regulation (EU) 1175/2012', 'https://www.legislation.gov.uk/eur/2012/1175/article/1']] },
    { id: 'bronte', name: 'Bronte · pistachio', text: 'Pistachio trees on the black lava of Etna’s western slope, around the town of Bronte. The green nuts go into pastries, gelato and pesto.', more: [
      ['The label', 'Pistacchio Verde di Bronte has been a PDO since 2010 (Commission Regulation (EU) No 21/2010).']],
      src: [['Regulation (EU) 21/2010', 'https://www.legislation.gov.uk/eur/2010/21']] },
    { id: 'marsala', name: 'Marsala · wine cellars', text: 'A baglio, a walled farm with a courtyard, among low vineyards on the west coast. In the cellar, Marsala ages in big wooden casks. It is a fortified wine: spirit is added to it.', more: [
      ['The English merchant', 'In 1773 the English merchant John Woodhouse stopped at Marsala and liked the local wine. He added a little brandy so it would keep at sea, and sent the first casks to Britain.'],
      ['The label', 'Marsala became a DOC in 1969.']],
      src: [['Italia.it: Cantine Florio (in French)', 'https://www.italia.it/fr/sicile/caves-florio']] },
    { id: 'belice', name: 'Belice valley · olives', text: 'An olive grove inland from the south-west coast. The Nocellara del Belice olive is big, green and firm. It is eaten at the table and also pressed for oil.', more: [
      ['The black bread', 'Castelvetrano also bakes a dark round loaf with sesame seeds on the crust. The colour comes from tumminia, an old local durum wheat.'],
      ['The temples', 'The ruins of the Greek city of Selinunte stand by the sea, within the municipality of Castelvetrano.']],
      src: [['Gazzetta del Gusto: pane nero di Castelvetrano (in Italian)', 'https://gazzettadelgusto.it/cibo/pane-nero-di-castelvetrano/'], ['Wikipedia: Selinunte', 'https://en.wikipedia.org/wiki/Selinunte']] },
    { id: 'tonnara', name: 'Scopello · tonnara', text: 'An old tuna fishery on a cove with rock stacks in the water, north-west of Palermo. Long black boats and rows of anchors are still kept here. In Sicily tuna is preserved in oil, and its roe is salted and dried into bottarga.', more: [
      ['How old', 'The buildings go back to the 13th century and were enlarged in the 15th.'],
      ['The last catch', 'Tuna fishing here ended in 1984. Today the tonnara can be visited.']],
      src: [['Italia.it: Scopello', 'https://italia.it/en/sicily/trapani/scopello']] },
    { id: 'eolie', name: 'Aeolian Islands · capers', text: 'Volcanic islands off the north-east coast. On Salina, caper bushes grow on dry-stone terraces. The flower buds are picked by hand and kept in sea salt. Stromboli smokes across the water.', more: [
      ['The label', 'Cappero delle Isole Eolie has been a PDO since 2020 (Commission Implementing Regulation (EU) 2020/624).']],
      src: [['Regulation (EU) 2020/624', 'https://www.legislation.gov.uk/eur/2020/624']] },
    { id: 'mondello', name: 'Mondello · beach stalls', text: 'Palermo’s beach, in a bay under Monte Pellegrino. Stalls on the seafront sell boiled octopus with lemon.' },
    { id: 'modica', name: 'Modica · chocolate', text: 'A baroque town climbing its hillside in the south-east. Its chocolate is worked cold, and the sugar gives the bar a rough look and a grainy texture.', more: [
      ['Cold chocolate', 'The cocoa mass is worked at 40 °C with caster sugar and is not conched. The sugar gives the bar its rough look and grainy texture.'],
      ['Where it came from', 'Sicily’s tourism site calls the recipe Aztec in origin, brought to Modica by the Spaniards.'],
      ['The label', 'Cioccolato di Modica has been a PGI since 2018 (Commission Implementing Regulation (EU) 2018/1529).']],
      src: [['Visit Sicily: Modica chocolate', 'https://www.visitsicily.info/en/cioccolato-di-modica/'], ['Regulation (EU) 2018/1529', 'https://www.legislation.gov.uk/eur/2018/1529']] },
    { id: 'ragusano', name: 'Ragusa · Ragusano cheese', text: 'Cows graze between dry-stone walls on the plateau around Ragusa. Their milk makes Ragusano, a stretched-curd cheese shaped into big blocks and hung in pairs over a beam to age.', more: [
      ['The old bridge', 'The Ponte Vecchio crosses the Santa Domenica valley in the middle of Ragusa. It was built between 1837 and 1843, and today it is open only to people on foot.'],
      ['The donkey', 'The Ragusano donkey is a local breed with a dark bay coat and a pale muzzle. It was recognised in 1953.']],
      src: [['Wikipedia: Ponte Vecchio (in Italian)', 'https://it.wikipedia.org/wiki/Ponte_Vecchio_(Ragusa)'], ['Wikipedia: Ragusano donkey', 'https://en.wikipedia.org/wiki/Ragusano_donkey']] },
  ],
  build,
};
