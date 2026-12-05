// Turyn: Piazza Castello widziana z południowego zachodu. Osie: x rośnie na południe, y na zachód.
// Od północy Palazzo Reale z ogrodzeniem i dwoma posągami przy bramie, na środku Palazzo Madama: od zachodu (+y)
// biała fasada Juvarry, od wschodu ceglany zamek z okrągłymi wieżami. Na wschodzie, w prześwicie między kamienicami,
// Mole Antonelliana (w rzeczywistości kilkaset metrów dalej, przy via Po). Kamienice z podcieniami od wschodu,
// południa i zachodu. Opisy mają tylko miejsca związane z jedzeniem (cioccolateria, bar z vermouthem w pierzei pod podcieniami,
// piola, piekarnia z grissini); pałace i Mole to scenografia bez tagów. Carpano miał sklep pod podcieniami tego placu,
// pozostałe miejsca są w mieście rozsiane, plansza zbiera je przy jednym placu.
// Działki: (2, 0) Langhe na południowym wschodzie (winnice Nebbiolo, leszczyna, lasy z truflą),
// (2, 2) Valle Grana na południowym zachodzie (hale i dojrzewalnia Castelmagno), (1, 0) Monferrato na wschodzie
// (Barbera, cardo gobbo, infernot) i (2, 1) Carrù na południu (krowy piemontese, targ Bue Grasso).
// Grzbiet gór na Castelmagno stoi przy tylnej krawędzi działki (małe x): do z ≈ 12 niczego z kafla głównego nie zasłania.
import { COATS, M, h3 } from '../materials';
import { N, SLOT, type City, type CityActors, type Mat, type World } from '../engine';

const slat = (x: number, y: number) => ((x + y) & 1 ? 'slate' : 'slate2');

function build(w: World): CityActors {
  const { T, tag, set, get, B, topZ, strata, light, chimney, seed, rnd, person, palazzo, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];
  // MX, MY: oś Mole; MAD: oś fasady Palazzo Madama
  const MX = 60, MY = 14, MAD = 60;

  /* ---------- bruk placu, ulice, piwnica pioli w przekroju ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let m: string;
      if (x >= 24 && x <= 100 && y >= 41 && y <= 95) {
        const u = (x - 24) % 10, v = (y - 41) % 10;
        m = u === 0 || v === 0 ? 'paveL' : (x + y) & 1 ? 'gran1' : 'gran2';
      } else if (y >= 96 && x >= 52 && x <= 72) m = (x === 52 || x === 72) ? 'kerb' : (x + y) % 3 ? 'paveL' : 'side1';   // via Garibaldi
      else m = h3(x, y, 0) < 0.5 ? 'side1' : 'side2';
      set(x, y, 0, m);
      strata(x, y);
    }
    // piwnica pioli w przekroju od strony +x: ceglane sklepienia, beczki i półki z butelkami
    tag(T.piola);
    const x = N - 1;
    for (let y = 58; y <= 88; y++) for (let z = -10; z <= -2; z++) {
      let m = 'brickR';
      for (const c of [65, 80]) {
        const dy = Math.abs(y - c);
        if (dy > 5 || z < -9 || z > -3 - Math.floor((dy * dy) / 7)) continue;
        m = dy === 0 && z === -4 ? 'tunLight' : dy >= 1 && dy <= 4 && z <= -8 ? (dy % 2 ? 'wood' : 'wood2') : (dy === 2 || dy === 3) && z === -6 ? 'wineR' : 'tunD';
      }
      set(x, y, z, m);
    }
    tag(0);
  }

  /* ---------- Palazzo Reale: długi pałac od północy, ogrodzenie z bramą i dwoma posągami ---------- */
  function buildReale() {
    seed(1563);
    const roof = ['slate', 'slate2'];
    palazzo({ x0: 4, x1: 20, y0: 40, y1: 86, h: 21, wall: 'stO', trim: 'trimW', R: 3, roof, chim: 3, per: 3 });
    palazzo({ x0: 3, x1: 21, y0: 30, y1: 39, h: 24, wall: 'stO', trim: 'trimW', R: 4, roof, chim: 1, per: 3 });
    palazzo({ x0: 3, x1: 21, y0: 87, y1: 96, h: 24, wall: 'stO', trim: 'trimW', R: 4, roof, chim: 1, per: 3 });
    // portal na osi
    for (let y = 60; y <= 66; y++) for (let z = 1; z <= 8; z++) set(20, y, z, y >= 62 && y <= 64 && z <= 6 ? 'door' : z === 8 ? 'trimW' : 'stC');
    // ogrodzenie: kamienny cokół, żelazne pręty ze złotymi grotami
    for (let y = 36; y <= 90; y++) {
      if (y >= 61 && y <= 65) continue;
      set(27, y, 1, 'stoneL');
      if (y % 2 === 0) { B(27, 27, y, y, 2, 5, 'iron'); if (y % 4 === 0) set(27, y, 6, 'gold'); }
    }
    for (const y of [36, 90]) for (let x = 21; x <= 27; x++) { set(x, y, 1, 'stoneL'); if (x % 2) B(x, x, y, y, 2, 5, 'iron'); }
    // filary bramy z posągami Dioskurów: koń i jeździec z brązu
    for (const y of [59, 67]) {
      B(26, 28, y, y + 1, 1, 7, (xx, yy, z) => (z === 7 ? 'trimW' : 'stoneL'));
      B(27, 27, y, y + 1, 8, 9, 'bronze'); set(26, y, 9, 'bronze'); set(28, y, 8, 'bronze');
      set(27, y, 10, 'bronze'); set(27, y, 11, 'bronze'); set(26, y + 1, 10, 'bronze');
    }
    for (const [x, y] of [[30, 56], [30, 70]]) light({ x, y, z: 3, r: 22, c: WHITE, p: 0.55 });
  }

  /* ---------- Palazzo Madama: ceglany zamek z wieżami, od zachodu barokowa fasada Juvarry ---------- */
  const madamaFace = (x: number, z: number): Mat => {
    const c = Math.abs(x - MAD), p = ((x % 4) + 4) % 4;
    if (z === 1) return 'colS2';
    if (z <= 7) {
      if (c <= 1 && z <= 5) return 'door';
      if (p === 2 && z >= 3 && z <= 5) return 'winD';
      return z % 2 ? 'trav' : 'colS2';
    }
    if (z === 8 || z === 21) return 'colS2';
    if (z <= 20) {
      if (c <= 7 && (x === 53 || x === 56 || x === 64 || x === 67)) return 'colS';   // kolumny w części środkowej
      if (p === 0) return 'colS';
      if (z >= 10 && z <= 17) return 'winL';
      return z === 18 ? 'colS2' : 'trav';
    }
    return 'trav';
  };
  function buildMadama() {
    // zamek: ceglany korpus z blankami
    B(48, 72, 46, 70, 1, 17, (x, y, z) => {
      const edge = x === 48 || x === 72 || y === 46 || y === 70;
      if (!edge) return 'cBrick2';
      const a = x === 48 || x === 72 ? y : x;
      return a % 5 === 2 && (z === 6 || z === 7 || z === 12 || z === 13) ? 'winD' : z === 16 ? 'cBrick2' : 'cBrick';
    });
    for (let y = 46; y <= 70; y++) for (let x = 48; x <= 72; x++) {
      const edge = x === 48 || x === 72 || y === 46 || y === 70;
      if (edge && (x + y) % 2 === 0) set(x, y, 18, 'cBrick');
      else if (!edge) set(x, y, 17, (x + y) & 1 ? 'terra' : 'terra2');
    }
    // okrągłe wieże w narożnikach (zachodnie częściowo wchodzą w fasadę)
    for (const [cx, cy, h] of [[48, 46, 27], [72, 46, 27], [48, 70, 25], [72, 70, 25]]) {
      for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 5; x <= cx + 5; x++) {
        const d = Math.hypot(x - cx, y - cy); if (d > 4.6) continue;
        const edge = d > 3.5;
        for (let z = 1; z <= h; z++) set(x, y, z, edge && (z === 9 || z === 10 || z === 18 || z === 19) && h3(x, y, 1) < 0.3 ? 'slit' : z === h - 2 ? 'cBrick2' : 'cBrick');
        if (edge && (x + y) % 2 === 0) set(x, y, h + 1, 'cBrick');
        else if (!edge) set(x, y, h, (x + y) & 1 ? 'terra' : 'terra2');
      }
    }
    // fasada Juvarry: biały kamień, wielkie okna piano nobile, balustrada z posągami
    B(44, 76, 71, 80, 1, 22, (x, y, z) => (y === 80 ? madamaFace(x, z) : x === 44 || x === 76 ? (z % 7 === 1 ? 'colS2' : 'trav') : z === 22 ? 'roofM' : 'trav'));
    B(52, 68, 81, 81, 1, 22, (x, y, z) => madamaFace(x, z));
    for (let x = 44; x <= 76; x++) {
      set(x, 81, 23, x % 2 ? 'statW' : 'trav');
      if (x % 4 === 0) { set(x, 81, 24, 'statW'); set(x, 81, 25, 'statW'); }
    }
    for (let x = 52; x <= 68; x++) set(x, 82, 23, x % 2 ? 'statW' : 'trav');
    for (let x = 57; x <= 63; x++) set(x, 82, 24, x === 60 ? 'gold' : 'statW');
    // schody przed wejściem
    B(54, 66, 82, 84, 1, 1, 'kerb'); B(56, 64, 82, 83, 2, 2, 'kerb');
    for (const x of [46, 60, 74]) light({ x, y: 90, z: 2, r: 26, c: WHITE, p: 0.5 });
    light({ x: 80, y: 58, z: 30, r: 24, c: [0.95, 0.95, 1], p: 0.4 });
  }

  /* ---------- Mole Antonelliana: kwadratowa podstawa z kolumnadą, stroma kopuła, świątynka i iglica z gwiazdą ---------- */
  function buildMole() {
    for (let y = MY - 10; y <= MY + 10; y++) for (let x = MX - 10; x <= MX + 10; x++) {
      const dx = x - MX, dy = y - MY, c = Math.max(Math.abs(dx), Math.abs(dy));
      const along = (Math.abs(dx) === c ? dy : dx) + 20, corner = Math.abs(dx) === Math.abs(dy);
      if (c <= 8) for (let z = 1; z <= 12; z++) set(x, y, z, c < 8 ? 'stoneL' : z === 1 || corner ? 'trav' : along % 3 === 1 && (z % 5 === 3 || z % 5 === 4) ? 'winD' : 'stoneL');
      if (c <= 9) { set(x, y, 13, 'trav'); set(x, y, 20, 'trav'); }
      for (let z = 14; z <= 19; z++) { if (c === 9 && along % 2 === 0) set(x, y, z, 'colS'); else if (c === 7) set(x, y, z, z === 19 ? 'trav' : 'slit'); else if (c < 7) set(x, y, z, 'stoneL'); }
      if (c <= 8) set(x, y, 21, c === 8 ? (along % 2 ? 'statW' : 'trav') : 'trav');
      // kopuła: kwadratowa w rzucie, stroma, żebra na narożnikach i osiach, rzędy okienek
      for (let z = 22; z <= 46; z++) {
        const hw = 7.6 * Math.pow(1 - (z - 22) / 25.5, 0.75);
        if (c > hw) continue;
        const edge = c > hw - 1;
        set(x, y, z, !edge ? 'slate2' : corner || dx === 0 || dy === 0 ? 'trav' : (z === 27 || z === 35) && along % 2 === 0 ? 'winD' : z % 2 ? 'slate' : 'slate2');
      }
      // świątynka w dwóch kondygnacjach
      if (c <= 4) { set(x, y, 47, 'trav'); set(x, y, 54, 'trav'); }
      for (let z = 48; z <= 53; z++) if (c <= 3) set(x, y, z, c === 3 ? (along % 2 === 0 ? 'colS' : 'slit') : 'stoneL');
      for (let z = 55; z <= 58; z++) if (c <= 2) set(x, y, z, c === 2 ? (along % 2 ? 'slit' : 'colS') : 'stoneL');
      if (c <= 2) set(x, y, 59, 'trav');
    }
    // iglica i gwiazda
    for (let z = 60; z <= 69; z++) B(MX - 1, MX + 1, MY - 1, MY + 1, z, z, (x, y) => (z % 3 === 0 && x !== MX && y !== MY ? 0 : 'trav'));
    for (let z = 70; z <= 81; z++) set(MX, MY, z, z % 4 === 0 ? 'colS2' : 'trav');
    for (const [dx, dy, z] of [[0, 0, 82], [0, 0, 83], [-1, 0, 82], [1, 0, 82], [0, -1, 82], [0, 1, 82]]) set(MX + dx, MY + dy, z, 'gold');
    light({ x: MX + 14, y: MY + 14, z: 4, r: 28, c: WHITE, p: 0.5 }); light({ x: MX + 12, y: MY + 12, z: 40, r: 26, c: [0.95, 0.95, 1], p: 0.45 });
  }

  /* ---------- kamienice z podcieniami ---------- */
  function portici(h: number, wall: string, trim: string, shut: string) {
    return (a: number, z: number, id: number, fc: number): Mat => {
      if (z >= h) return trim;
      if (z <= 5) return a === 0 ? trim : z === 5 ? trim : z === 4 && (a === 1 || a === 3) ? wall : 'arcade';
      const zz = (z - 6) % 5, fl = Math.floor((z - 6) / 5);
      if ((a === 1 || a === 2) && zz >= 1 && zz <= 3 && z + 3 - zz < h) return h3(id, fl, fc) < 0.5 ? 'winL' : 'winD';
      if (a === 3 && zz >= 1 && zz <= 3 && z + 3 - zz < h && h3(id, fl, fc + 9) < 0.45) return shut;
      return zz === 0 ? trim : wall;
    };
  }
  function buildCity() {
    seed(1706);
    const roof = ['terra', 'terra2'];
    const row = (x0: number, x1: number, y0: number, y1: number, h: number, wall: string, shut = 'shutG', chim = 2) =>
      palazzo({ x0, x1, y0, y1, h, wall, trim: 'trimW', R: 3, roof, chim, face: portici(h, wall, 'trimW', shut) });
    row(26, 48, 26, 40, 19, 'stC');                  // północny wschód
    row(76, 100, 26, 40, 18, 'stY', 'shutB');        // południowy wschód, początek via Po
    row(102, 112, 22, 112, 17, 'stO', 'shutG', 4);   // pierzeja południowa (vermouth i piola od ulicy)
    row(28, 50, 96, 112, 17, 'stY', 'shutB');        // północny zachód (grissini od ulicy)
    row(74, 100, 96, 112, 19, 'stP');                // południowy zachód (cioccolateria od ulicy)
    // latarnie
    for (const [x, y] of [[32, 44], [32, 92], [50, 88], [70, 88], [92, 44], [92, 92], [80, 66], [40, 66], [62, 100], [62, 116], [116, 40], [116, 100]]) {
      B(x, x, y, y, 1, 5, 'kioskT'); set(x, y, 6, 'globe');
      light({ x: x + 0.5, y: y + 0.5, z: 6, r: 16, c: WARM, p: 0.9 });
    }
  }

  /* ---------- jedzenie ---------- */
  const tables = (pts: number[][], cloth: [string, string], seedN: number) => {
    seed(seedN);
    for (const [x, y] of pts) {
      set(x, y, 1, 'wood'); set(x, y, 2, (x + y) % 2 ? cloth[0] : cloth[1]);
      person(x, y - 1, 1); if (h3(x, y, 5) < 0.75) person(x, y + 1, 1);
    }
  };
  function buildFood() {
    // cioccolateria od ulicy: witryna, lada z czekoladkami, szyld w kolorze czekolady, stoliki na chodniku
    tag(T.cioccolateria);
    for (let x = 78; x <= 92; x++) {
      for (let z = 1; z <= 4; z++) set(x, 112, z, x % 4 === 0 ? 'trimW' : z <= 3 ? 'shop' : 'choc');
      set(x, 112, 5, x % 2 ? 'choc' : 'gold');
      set(x, 113, 6, x % 2 ? 'choc2' : 'awnW');
    }
    for (const x of [79, 81, 82, 85, 89, 90]) { set(x, 113, 1, 'wood2'); set(x, 113, 2, x % 2 ? 'choc' : 'gold'); }
    tables([[80, 116], [84, 116], [88, 116], [82, 118], [86, 118], [90, 118]], ['awnW', 'choc2'], 9);
    for (let y = 113; y <= 119; y++) for (let x = 77; x <= 93; x++) if (!get(x, y, 1)) set(x, y, 0, (x + y) & 1 ? 'paveL' : 'side1');
    light({ x: 85, y: 115, z: 3, r: 11, c: WARM, p: 0.95 });

    // vermouth w pierzei południowej, od ulicy: szyld z czerwienią i złotem, butelki na ladzie, parasole
    tag(T.vermouth);
    for (let y = 30; y <= 48; y++) {
      for (let z = 1; z <= 5; z++) set(112, y, z, y % 4 === 0 ? 'trimW' : z <= 3 ? (y >= 38 && y <= 40 ? 'hutIn' : 'shop') : z === 4 ? 'wineR' : 'trimW');
      set(112, y, 6, y % 2 ? 'wineR' : 'gold');
    }
    for (const y of [32, 33, 36, 43, 44, 47]) { set(113, y, 1, 'wood2'); set(113, y, 2, y % 2 ? 'wineR' : 'iron'); }
    seed(13);
    for (const [x, y] of [[116, 32], [116, 37], [116, 42], [116, 47]]) {
      set(x, y, 1, 'wood'); set(x, y, 2, 'wineR');
      person(x, y - 1, 1); if (h3(x, y, 5) < 0.75) person(x, y + 1, 1);
      if (y === 37 || y === 47) { B(x + 1, x + 1, y - 2, y - 2, 1, 4, 'iron'); B(x, x + 2, y - 3, y - 1, 5, 5, (a, b) => ((a + b) % 2 ? 'awnW' : 'awnR')); set(x + 1, y - 2, 6, 'awnR'); }
    }
    light({ x: 114, y: 39, z: 3, r: 12, c: WARM, p: 0.95 });

    // piola od ulicy: drzwi, okna, szyld, stoły w kratę na chodniku, kelner
    tag(T.piola);
    for (let y = 62; y <= 82; y++) {
      for (let z = 1; z <= 5; z++) set(112, y, z, y % 4 === 0 ? 'trimW' : z <= 3 ? (y >= 70 && y <= 72 ? 'door' : 'hutIn') : z === 4 ? 'stO' : 'trimW');
      set(112, y, 6, y % 2 ? 'wineR' : 'trimW');
      set(113, y, 7, y % 2 ? 'awnG' : 'awnW');
    }
    const cz = topZ(108, 66); set(108, 66, cz + 1, 'chim'); set(108, 66, cz + 2, 'chim'); set(108, 66, cz + 3, 'chimT'); chimney(108, 66, cz + 4, true);
    seed(6);
    for (const [x, y] of [[116, 64], [116, 69], [116, 75], [116, 80]]) {
      B(x, x + 1, y, y, 1, 1, 'wood'); set(x, y, 2, 'awnR'); set(x + 1, y, 2, 'awnW');
      person(x, y - 1, 1); person(x + 1, y + 1, 1);
    }
    person(114, 72, 1, 'cWhite');
    light({ x: 115, y: 72, z: 3, r: 13, c: WARM, p: 0.95 });

    // piekarnia od ulicy: piec, kosze z pionowymi grissini, piekarz
    tag(T.grissini);
    for (let x = 34; x <= 46; x++) {
      for (let z = 1; z <= 4; z++) set(x, 112, z, x >= 42 && x <= 44 && z <= 2 ? 'ovenG' : x >= 36 && x <= 39 && z <= 3 ? 'hutIn' : z === 4 ? 'gold' : 'stY');
      set(x, 113, 5, x % 2 ? 'awnW' : 'awnB');
    }
    for (const x of [35, 37, 40, 45]) { set(x, 114, 1, 'wood2'); for (const dx of [0]) { set(x + dx, 114, 2, 'dust'); set(x + dx, 114, 3, 'dust'); } set(x, 115, 2, 'stubble'); }
    seed(8); person(38, 115, 1, 'cWhite'); person(42, 117, 1); person(44, 116, 1);
    for (let y = 113; y <= 118; y++) for (let x = 33; x <= 47; x++) if (!get(x, y, 1)) set(x, y, 0, (x + y) & 1 ? 'paveL' : 'side1');
    light({ x: 40, y: 115, z: 3, r: 10, c: WARM, p: 0.9 });
    tag(0);
  }

  function buildPeople() {
    seed(1861);
    for (let i = 0; i < 80; i++) {
      const x = 26 + ((rnd() * 74) | 0), y = 42 + ((rnd() * 70) | 0);
      const free = !get(x, y, 1) && !get(x, y, 2) && !get(x + 1, y, 1) && !get(x, y + 1, 1) && !get(x - 1, y, 1) && !get(x, y - 1, 1);
      if (free) person(x, y, 1);
    }
  }

  /* ---------- Langhe: wzgórza z winnicami Nebbiolo, zamek na szczycie, leszczyna, las z truflą ---------- */
  // Działka (2, 0): południowy wschód. Lokalnie x rośnie na południe, y na zachód. Winnice w kolorach jesieni (sezon trufli),
  // od południa gaj leszczynowy, od zachodu las, w którym chodzi trifolau z psem.
  const LH = (x: number, y: number) => Math.max(1, Math.min(9, Math.round(2 + 6 * Math.exp(-((x - 12) ** 2 + (y - 13) ** 2) / 120) + 1.6 * Math.sin(x * 0.33 + 1) * Math.sin(y * 0.29))));
  const VIL = (x: number, y: number) => Math.hypot(x - 12, y - 13) < 5.5;
  const VH = LH(12, 13);
  const hgt = (x: number, y: number) => (VIL(x, y) ? VH : LH(x, y));
  const woods = (x: number, y: number) => y >= 29;
  const hazel = (x: number, y: number) => x >= 29 && y < 29;
  function buildLanghe() {
    plot(2, 0, T.langhe, (x, y) => (woods(x, y) ? (h3(x, y, 2) < 0.5 ? 'scrub1' : 'grass2') : grass(x, y)), () => {
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        const h = hgt(x, y), vine = !woods(x, y) && !hazel(x, y) && !VIL(x, y);
        for (let z = 1; z <= h; z++) set(x, y, z, z < h ? 'soil' : VIL(x, y) ? 'aia' : vine ? (x % 2 ? 'soil' : 'grass2') : woods(x, y) ? (h3(x, y, 2) < 0.5 ? 'scrub1' : 'grass2') : grass(x, y));
        // rzędy winorośli: jesienne liście Nebbiolo, kiście
        if (vine && x % 2 === 0 && y % 9 !== 4) {
          const a = h3(x >> 2, y >> 2, 4);
          set(x, y, h + 1, a < 0.4 ? 'vinA2' : a < 0.75 ? 'vinA1' : 'vine1');
          if (h3(x, y, 6) > 0.5) set(x, y, h + 2, a < 0.4 ? 'vinA1' : 'riceY1');
          if (h3(x, y, 7) > 0.85) set(x + 1, y, h + 1, 'wineR');
        }
      }
      // zamek na szczycie: ceglana wieża z blankami i kilka domów
      const z0 = VH;
      B(10, 14, 11, 15, z0 + 1, z0 + 13, (x, y, z) => ((x === 10 || x === 14 || y === 11 || y === 15) && z % 5 === 3 && (x + y) % 2 ? 'slit' : z === z0 + 13 ? 'cBrick2' : 'cBrick'));
      for (let y = 11; y <= 15; y++) for (let x = 10; x <= 14; x++) if ((x === 10 || x === 14 || y === 11 || y === 15) && (x + y) % 2 === 0) set(x, y, z0 + 14, 'cBrick');
      B(8, 16, 8, 10, z0 + 1, z0 + 6, (x, y, z) => (y === 10 && x % 3 === 1 && z === z0 + 3 ? 'winL' : 'cBrick2'));
      B(8, 16, 8, 10, z0 + 7, z0 + 7, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2')); B(8, 16, 9, 9, z0 + 8, z0 + 8, 'terra2');
      for (const [x0, y0, wall] of [[15, 15, 'stC'], [8, 16, 'stO'], [15, 9, 'stY']] as [number, number, string][]) {
        B(x0, x0 + 2, y0, y0 + 2, z0 + 1, z0 + 4, (x, y, z) => (z === z0 + 2 && (x === x0 + 2 || y === y0 + 2) && (x + y) % 2 ? 'winL' : wall));
        B(x0, x0 + 2, y0, y0 + 2, z0 + 5, z0 + 5, 'terra'); set(x0 + 1, y0 + 1, z0 + 6, 'terra2');
      }
      chimney(16, 16, z0 + 6);
      // gaj leszczynowy w równych rzędach
      for (let y = 2; y < 28; y += 4) for (let x = 30; x < 40; x += 4) {
        const h = hgt(x, y); set(x, y, h + 1, 'trunk');
        B(x - 1, x + 1, y - 1, y + 1, h + 2, h + 3, (a, b, z) => (z === h + 3 && a !== x && b !== y ? 0 : h3(a, b, z) < 0.5 ? 'scrub2' : 'olive1'));
      }
      // las dębowy z truflą
      seed(77);
      for (let i = 0; i < 26; i++) {
        const x = 1 + ((rnd() * 38) | 0), y = 30 + ((rnd() * 9) | 0), h = hgt(x, y);
        if (get(x, y, h + 1)) continue;
        set(x, y, h + 1, 'trunk'); set(x, y, h + 2, 'trunk');
        B(x - 1, x + 1, y - 1, y + 1, h + 3, h + 5, (a, b, z) => ((z === h + 5 || z === h + 3) && a !== x && b !== y ? 0 : h3(a, b, z) < 0.33 ? 'tree1' : h3(a, b, z) < 0.66 ? 'tree2' : 'tree3'));
      }
      seed(4); person(6, 6, hgt(6, 6) + 1, 'cRed'); person(22, 20, hgt(22, 20) + 1, 'cBlue');
      for (const [x, y] of [[7, 7], [21, 21]]) set(x, y, hgt(x, y) + 1, 'wood2');   // skrzynki z winogronami
      light({ x: 14, y: 13, z: z0 + 4, r: 12, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Valle Grana: hala z krowami, kamienna baita z dojrzewalnią Castelmagno, kaplica ---------- */
  // Działka (2, 2): południowy zachód, przedni róg planszy. Grzbiet ze śniegiem przy tylnej krawędzi (małe x).
  const CH = (x: number, y: number) => (x > 9 ? 0 : Math.max(0, Math.min(12, Math.round(12 - x * 1.25 + 1.8 * Math.sin(y * 0.38) + (h3(x >> 1, y >> 1, 3) - 0.5) * 2))));
  function buildCastelmagno() {
    const brook = (x: number, y: number) => x >= 8 && Math.abs(y - (30 + Math.round(Math.sin(x * 0.3) * 2))) <= 0;
    plot(2, 2, T.castelmagno, (x, y) => (brook(x, y) ? 'water' : grass(x, y)), () => {
      for (let y = 0; y < 40; y++) for (let x = 0; x <= 9; x++) {
        const h = CH(x, y);
        for (let z = 1; z <= h; z++) {
          const n = h3(x, y, z);
          set(x, y, z, z < h ? (n < 0.5 ? 'alp1' : 'alp2') : z >= 9 ? (n < 0.6 ? 'snow' : 'snow2') : z >= 6 ? (n < 0.5 ? 'alp1' : 'alp2') : grass(x, y));
        }
      }
      // baita: kamień, dach z kamiennych płyt, obok otwarta dojrzewalnia z kręgami sera na półkach
      B(20, 28, 6, 13, 1, 6, (x, y, z) => (y === 13 && x === 24 && z <= 3 ? 'door' : (y === 13 || x === 28) && z === 4 && (x + y) % 3 === 0 ? 'winL' : 'stoneG'));
      for (let i = 0; i < 4; i++) B(19 + i, 29 - i, 5, 14, 7 + i, 7 + i, slat);
      set(21, 7, 11, 'chim'); set(21, 7, 12, 'chimT'); chimney(21, 7, 13, true);
      B(20, 28, 14, 18, 1, 1, 'stoneG');
      for (const x of [20, 28]) for (const y of [14, 18]) B(x, x, y, y, 2, 6, 'wood2');
      B(19, 29, 13, 19, 7, 7, slat);
      for (const z of [2, 4]) for (let x = 21; x <= 27; x++) { set(x, 15, z, 'wood'); if (x % 2) set(x, 15, z + 1, 'dust'); }
      for (const z of [2, 4]) for (let x = 21; x <= 27; x++) { set(x, 17, z, 'wood'); if (x % 2 === 0) set(x, 17, z + 1, 'dust'); }
      // kaplica z dzwonnicą
      B(13, 18, 25, 33, 1, 7, (x, y, z) => (x === 18 && y === 29 && z <= 3 ? 'door' : y === 33 && z === 5 && x % 2 ? 'slit' : 'stC'));
      for (let k = 0; k < 3; k++) B(13, 18, 25 + k, 33 - k, 8 + k, 8 + k, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      B(13, 14, 34, 35, 1, 13, (x, y, z) => (z === 11 && (x === 14 || y === 35) ? 'slit' : 'stC')); B(13, 14, 34, 35, 14, 14, 'terra'); set(13, 34, 15, 'terra2');
      // krowy na hali
      const cow = (x: number, y: number, dir: number, graze: boolean) => {
        const p = (i: number, j: number): [number, number] => (dir ? [x + j, y + i] : [x + i, y + j]);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const [cx, cy] = p(i, j); if (i === 0 || i === 3) set(cx, cy, 1, 'pig1'); set(cx, cy, 2, 'pig2'); set(cx, cy, 3, 'pig2'); }
        const [hx, hy] = p(4, 0), [nx, ny] = p(5, 0);
        if (graze) { set(hx, hy, 2, 'pig2'); set(hx, hy, 1, 'pInk'); } else { set(hx, hy, 3, 'pig2'); set(nx, ny, 3, 'pInk'); }
        const [tx, ty] = p(-1, 1); set(tx, ty, 2, 'pInk');
      };
      cow(14, 4, 0, true); cow(32, 8, 1, false); cow(24, 22, 0, true); cow(33, 18, 0, false); cow(12, 16, 1, true); cow(30, 34, 0, true);
      // kamienny murek wzdłuż potoku, krzaki rododendronów
      for (let x = 12; x <= 38; x += 2) set(x, 27, 1, 'wallS');
      seed(12);
      for (let i = 0; i < 18; i++) { const x = 11 + ((rnd() * 28) | 0), y = 34 + ((rnd() * 6) | 0); if (!get(x, y, 1) && !brook(x, y)) set(x, y, 1, h3(x, y, 1) < 0.5 ? 'cPink' : 'scrub1'); }
      seed(3); person(29, 12, 1, 'cGreen'); person(25, 16, 1, 'cWhite');
      light({ x: 24, y: 15, z: 3, r: 10, c: WARM, p: 0.9 });
    });
  }


  /* ---------- białe krowy (rasa piemontese na dwóch działkach): ciało 4×2, głowa, ogon ---------- */
  const cow = (x: number, y: number, dir: number, graze: boolean, body = 'pig2', leg = 'pig1') => {
    const p = (i: number, j: number): [number, number] => (dir ? [x + j, y + i] : [x + i, y + j]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const [cx, cy] = p(i, j); if (i === 0 || i === 3) set(cx, cy, 1, leg); set(cx, cy, 2, body); set(cx, cy, 3, body); }
    const [hx, hy] = p(4, 0), [nx, ny] = p(5, 0);
    if (graze) { set(hx, hy, 2, body); set(hx, hy, 1, 'pInk'); } else { set(hx, hy, 3, body); set(nx, ny, 3, 'pInk'); }
    const [tx, ty] = p(-1, 1); set(tx, ty, 2, 'pInk');
  };

  /* ---------- Monferrato i Asti: winnice Barbery, cardo gobbo, cascina z infernot w przekroju ---------- */
  // Działka (1, 0): wschód. Lokalnie x rośnie na południe, y na zachód. Wzgórze z rzędami Barbery od północy (małe x),
  // pole cardo gobbo od zachodu (z tyłu jeszcze stojące, z przodu przygięte i przysypane ziemią, z bladym „garbem”),
  // cascina przy południowej krawędzi, a pod nią, w przekroju od strony +x, infernot wykuty w kamieniu.
  // Infernot są w okolicy Casale, cardo gobbo w Nizza Monferrato: plansza zbiera je na jednej działce.
  const MH = (x: number, y: number) => Math.max(0, Math.min(8, Math.round(7 * Math.exp(-(((x - 5) / 10) ** 2) - (((y - 14) / 15) ** 2)) + 0.8 * Math.sin(y * 0.5))));
  function buildMonferrato() {
    const card = (x: number, y: number) => x >= 21 && x <= 38 && y >= 22 && y <= 38;
    const yard = (x: number, y: number) => x >= 24 && y <= 19;
    plot(1, 0, T.monferrato, (x, y) => (yard(x, y) ? 'aia' : card(x, y) ? 'soil' : grass(x, y)), () => {
      // wzgórze z rzędami winorośli i ciemnymi kiśćmi Barbery
      for (let y = 0; y < 40; y++) for (let x = 0; x <= 19; x++) {
        const h = MH(x, y);
        for (let z = 1; z <= h; z++) set(x, y, z, z < h ? 'soil' : x % 2 ? 'soil' : 'grass2');
        if (x % 2 === 0 && x <= 18 && y % 8 !== 3) {
          set(x, y, h + 1, 'vine2'); if (h3(x, y, 2) > 0.35) set(x, y, h + 2, h3(x, y, 3) < 0.5 ? 'vine1' : 'vine2');
          if (h3(x, y, 4) > 0.7) set(x, y, h + 1, 'wineR');
        }
      }
      // domek w winnicy na szczycie
      const hz = MH(5, 26);
      B(4, 6, 25, 27, hz + 1, hz + 4, (x, y, z) => (x === 6 && y === 26 && z <= hz + 2 ? 'door' : 'cBrick')); B(4, 6, 25, 27, hz + 5, hz + 5, 'terra'); set(5, 26, hz + 6, 'terra2');
      // cardo gobbo: tylne rzędy stoją, srebrzyste; przednie przygięte i przysypane, z bladym grzbietem
      for (let y = 23; y <= 37; y++) for (let x = 22; x <= 37; x++) {
        if (x % 3 !== 0) continue;
        if (x <= 27) { if (y % 2) { set(x, y, 1, 'verza2'); set(x, y, 2, 'verza2'); set(x, y, 3, h3(x, y, 1) < 0.5 ? 'verza2' : 'olive1'); } }
        else { set(x, y, 1, 'soil2'); if (y % 3 === 1) set(x, y, 2, 'dust'); }
      }
      seed(41); person(30, 30, 1, 'cBlue'); set(31, 30, 1, 'wood2');
      // cascina z cegły z portykiem, dach z dachówki
      B(29, 37, 4, 16, 1, 7, (x, y, z) => (x === 37 && z <= 3 && y % 3 === 1 ? 'arcade' : x === 37 && z === 5 && y % 3 === 2 ? 'winL' : y === 16 && z === 5 && x % 3 === 0 ? 'winL' : z === 4 ? 'cBrick2' : 'cBrick'));
      for (let k = 0; k < 4; k++) B(28 + k, 38 - k, 3, 17, 8 + k, 8 + k, (x, y) => ((x + y + k) % 2 ? 'terra' : 'terra2'));
      set(31, 6, 12, 'chim'); set(31, 6, 13, 'chimT'); chimney(31, 6, 14, true);
      for (const [x, y] of [[26, 8], [27, 13]]) { set(x, y, 1, 'wood2'); set(x, y, 2, 'wineR'); }   // kosze z winogronami
      seed(42); person(25, 11, 1, 'cOrange');
      // infernot w przekroju: kamień, schody spod domu, korytarz i komora z butelkami w niszach, świeca
      for (let y = 2; y <= 18; y++) for (let z = -6; z <= -1; z++) set(39, y, z, h3(y, z, 5) < 0.5 ? 'tufU1' : 'tufU2');
      for (const [y, z] of [[5, -1], [6, -1], [6, -2], [7, -2], [7, -3], [8, -3]]) set(39, y, z, 'tunD');
      for (let y = 8; y <= 15; y++) for (let z = -5; z <= -3; z++) set(39, y, z, y >= 10 && y <= 14 && z <= -4 && y % 2 === 0 ? 'wineR' : y >= 10 && y <= 14 && z === -5 ? 'iron' : 'tunD');
      set(39, 15, -3, 'tunLight');
      light({ x: 36, y: 10, z: 3, r: 10, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Carrù: stalla z białymi krowami i grudniowy targ wołów z namiotem bollito ---------- */
  // Działka (2, 1): południe. Grudzień, szron na trawie. Od wschodu (małe y) stalla z fienile i zagroda,
  // od zachodu rynek w dzień targu: zagrody z wołami rasy piemontese, namiot z parującymi garami, wieża kościoła na przednim rogu.
  // Wysokie rzeczy są daleko od tylnej krawędzi, żeby nie zasłaniać przedniego rogu kafla głównego.
  function buildCarru() {
    const square = (x: number, y: number) => y >= 20;
    plot(2, 1, T.carru, (x, y) => (square(x, y) ? ((x + y) & 1 ? 'gran1' : 'gran2') : h3(x, y, 7) < 0.35 ? 'snow2' : grass(x, y)), () => {
      // stalla z fienile: dolna kondygnacja z łukami, na górze siano
      B(3, 12, 3, 15, 1, 7, (x, y, z) => (x === 12 && z <= 3 && y % 3 === 0 ? 'arcade' : z >= 5 && x === 12 && y % 3 !== 0 ? 'riceY1' : z === 4 ? 'cBrick2' : 'cBrick'));
      for (let k = 0; k < 3; k++) B(2 + k, 13 - k, 2, 16, 8 + k, 8 + k, (x, y) => ((x + y + k) % 2 ? 'terra' : 'terra2'));
      // zagroda z krowami
      for (let y = 3; y <= 17; y++) for (const x of [15, 26]) { set(x, y, 1, 'wood'); if (y % 3 === 0) set(x, y, 2, 'wood2'); }
      for (let x = 15; x <= 26; x++) for (const y of [3, 17]) { set(x, y, 1, 'wood'); if (x % 3 === 0) set(x, y, 2, 'wood2'); }
      cow(17, 5, 0, true, 'heron'); cow(19, 11, 1, false, 'heron'); cow(22, 6, 1, true, 'heron'); cow(17, 13, 0, false, 'heron');
      B(13, 14, 8, 10, 1, 2, (x, y, z) => ((x + z) % 2 ? 'riceY1' : 'riceY2'));
      // zagrody na rynku: woły wystawione do oceny, ludzie przy barierkach
      for (const [x0, y0] of [[22, 22], [22, 31]]) {
        for (let y = y0; y <= y0 + 7; y++) for (const x of [x0, x0 + 12]) set(x, y, 1, 'iron');
        for (let x = x0; x <= x0 + 12; x++) for (const y of [y0, y0 + 7]) set(x, y, 1, 'iron');
        cow(x0 + 2, y0 + 2, 0, false, 'heron'); cow(x0 + 7, y0 + 4, 0, false, 'heron');
      }
      seed(1910);
      for (let i = 0; i < 26; i++) { const x = 20 + ((rnd() * 18) | 0), y = 20 + ((rnd() * 20) | 0); if (!get(x, y, 1) && !get(x + 1, y, 1) && !get(x, y + 1, 1) && !get(x - 1, y, 1) && !get(x, y - 1, 1)) person(x, y, 1); }
      // namiot: białe płótno, otwarty od frontu, w środku gary z parą i długi stół
      B(6, 16, 22, 36, 1, 6, (x, y, z) => (x === 16 && z <= 5 && y > 22 && y < 36 ? 0 : x === 6 || y === 22 || y === 36 || x === 16 ? 'awnW' : 0));
      for (let k = 0; k < 4; k++) B(6 + k, 16 - k, 22, 36, 7 + k, 7 + k, (x) => ((x + k) % 2 ? 'awnW' : 'cWhite'));
      for (const y of [25, 29, 33]) { B(8, 9, y, y + 1, 1, 2, 'silo'); chimney(8, y, 3, true); }
      B(12, 12, 24, 34, 1, 1, 'wood'); B(12, 12, 24, 34, 2, 2, (x, y) => (y % 2 ? 'awnW' : 'awnR'));
      seed(15); for (const y of [25, 27, 30, 32, 34]) { person(11, y, 1); person(13, y, 1); } person(10, 27, 1, 'cWhite');
      light({ x: 12, y: 29, z: 4, r: 12, c: WARM, p: 0.95 });
      // wieża kościoła na przednim rogu
      B(34, 37, 34, 37, 1, 15, (x, y, z) => (z >= 12 && z <= 13 && (x === 37 || y === 37) && (x + y) % 2 ? 'slit' : z === 11 ? 'trimW' : 'stC'));
      B(34, 37, 34, 37, 16, 16, 'terra'); B(35, 36, 35, 36, 17, 17, 'terra2'); set(35, 35, 18, 'iron');
    });
  }

  /* ---------- ruch (współrzędne kafla głównego) ---------- */
  const WALK = [
    [30, 50, 98, 50, 3.6], [98, 60, 30, 60, 3], [30, 88, 98, 88, 4], [96, 92, 34, 92, 3.2], [40, 52, 40, 94, 3.4], [86, 94, 86, 52, 3],
    [62, 96, 62, 118, 2.8], [66, 118, 66, 96, 3.4], [114, 24, 114, 110, 3.6], [117, 108, 117, 26, 3], [30, 116, 50, 116, 2.4],
    [74, 30, 74, 50, 2.6], [50, 24, 74, 24, 2.8],
  ];
  const PIGEONS = Array.from({ length: 14 }, (_, i) => [36 + ((h3(i, 5, 1) * 10) | 0), 70 + ((h3(i, 9, 2) * 12) | 0)]);
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u);
      if (get(x, y, 1) || get(x, y, 2)) return;
      o.push(x, y, 1, i % 3 ? M.pInk : M.jeans, x, y, 2, M[COATS[(i * 3) % COATS.length]], x, y, 3, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // gołębie przed Palazzo Madama
    const cp = t % 15, fly = cp < 3.4 ? cp / 3.4 : -1;
    PIGEONS.forEach(([x, y], i) => {
      if (fly >= 0) {
        const a = i * 0.9 + fly * 5, rr = (3 + (i % 4) * 1.6) * Math.sin(fly * Math.PI);
        o.push(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.6), 1 + Math.round(Math.sin(fly * Math.PI) * (5 + (i % 5) * 1.5)), ((t * 8 + i) | 0) % 2 ? M.pig2 : M.pig1);
      } else o.push(x, y, 1, ((t * 2 + i * 0.37) | 0) % 9 === 0 ? M.pig2 : M.pig1);
    });
    // jaskółki wokół iglicy Mole
    for (let i = 0; i < 6; i++) {
      const a = t * (0.5 + i * 0.07) + i * 1.3, rr = 9 + (i % 3) * 3;
      const x = Math.round(MX + Math.cos(a) * rr), y = Math.round(MY + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 48 + (i % 4) * 5 + Math.round(Math.sin(t * 1.3 + i) * 2), M.pig1);
    }
    return o;
  }

  // ruch na działkach (współrzędne świata)
  function plotActors(t: number, o: number[]) {
    // Langhe: trifolau z psem krąży po lesie
    const lx = SLOT[2], ly = SLOT[0];
    const v = (t * 1.4) % 60, hx = Math.round(v < 30 ? 4 + v : 64 - v), hy = 31 + Math.round(Math.sin(t * 0.7) * 2), hz = hgt(hx, hy) + 1;
    o.push(lx + hx, ly + hy, hz, M.jeans, lx + hx, ly + hy, hz + 1, M.cGreen, lx + hx, ly + hy, hz + 2, M.skin);
    const dx = hx + (v < 30 ? 3 : -3) + Math.round(Math.sin(t * 3) * 1.5), dy = hy + 1 + Math.round(Math.cos(t * 2.3)), dz = hgt(dx, dy) + 1;
    o.push(lx + dx, ly + dy, dz, M.wood2, lx + dx + (v < 30 ? 1 : -1), ly + dy, dz, M.wood);
    // Castelmagno: pasterz i jaskółki
    const cx = SLOT[2], cy = SLOT[2], s = (t * 1.1) % 36, py = Math.round(s < 18 ? 6 + s : 42 - s);
    o.push(cx + 35, cy + py, 1, M.jeans, cx + 35, cy + py, 2, M.cRed, cx + 35, cy + py, 3, M.skin);
    for (let i = 0; i < 3; i++) { const a = t * (0.6 + i * 0.1) + i * 2; o.push(Math.round(cx + 24 + Math.cos(a) * (6 + i * 2)), Math.round(cy + 24 + Math.sin(a) * (6 + i * 2)), 12 + i * 2, M.pig1); }
  }

  buildGround(); buildReale(); buildMadama(); buildMole(); buildCity(); buildFood(); buildPeople();
  buildLanghe(); buildCastelmagno(); buildMonferrato(); buildCarru();
  return { actors, plotActors };
}

export const TORINO: City = {
  id: 'torino', name: 'Torino', label: 'TORINO',
  lede: 'The board puts Piazza Castello in the middle, with the Mole Antonelliana behind it, and around it a chocolate shop, a vermouth bar, a piola and a breadstick bakery. Four plots are built: the Langhe hills of Barolo, hazelnuts and white truffles; the Valle Grana pastures where Castelmagno is made; Monferrato, with Barbera vines, cardoons for bagna càuda and a cellar dug into the rock; and Carrù, with the December fair of the fat ox behind bollito misto.',
  alt: 'Isometric pixel-art model of Turin: Palazzo Reale with its railing and statues, Palazzo Madama with a white baroque front and brick towers, the Mole Antonelliana with its tall dome and spire, arcaded houses with a chocolate shop, a vermouth bar, a trattoria and a bakery. Next to it, vineyard hills in autumn colours with a castle, hazelnut rows and an oak wood, and an Alpine pasture with cows, a stone hut with cheese wheels and a chapel; a vineyard hill with a cardoon field and a farmhouse above a rock-cut wine cellar; and a cattle shed beside a winter cattle fair, with a tent of steaming pots and a church tower.',
  dishes: ['vitello-tonnato', 'agnolotti-del-plin', 'bollito-misto-piemontese', 'bagna-cauda', 'gianduiotto', 'grissini-torinesi', 'tartufo-bianco-alba', 'tajarin', 'brasato-al-barolo', 'castelmagno'],
  sparkle: [60, 14, 83],
  // Tylko miejsca związane z jedzeniem. Pałace, Mole i kamienice są scenografią: bez tagów, bez opisów.
  tags: [
    { id: 'cioccolateria', name: 'Cioccolateria', text: 'A chocolate shop with gianduiotti in the window: the boat-shaped chocolates of cocoa and Piedmont hazelnuts.', dishes: ['gianduiotto'], more: [
      ['The paste', 'Gianduja is cocoa mixed with ground hazelnuts. The usual story ties it to the cocoa shortage under Napoleon’s Continental Blockade, when Turin confectioners stretched cocoa with hazelnuts.'],
      ['The name', 'At the 1865 carnival in Turin the chocolates were handed out by Gianduja, the city’s carnival mask, and took his name.'],
      ['Who made it first', 'Caffarel says it did. Other Turin makers have claimed it too, and the evidence is thin either way.']],
      src: [['Wikipedia: Gianduiotto', 'https://en.wikipedia.org/wiki/Gianduiotto'], ['Wikipedia: Caffarel', 'https://en.wikipedia.org/wiki/Caffarel'], ['Italia.it', 'https://www.italia.it/en/piedmont/turin/things-to-do/turin-and-its-chocolate']] },
    { id: 'vermouth', name: 'Vermouth bar', text: 'A bar in the arcaded houses of Piazza Castello, pouring vermouth before dinner. The drink was first made in Turin, on this square.', more: [
      ['1786', 'Antonio Benedetto Carpano, who had trained as a herbalist, created the formula for vermouth in Turin in 1786. His wine shop was on Piazza Castello, opposite the Royal Palace.'],
      ['The king', 'Carpano sent a crate to King Vittorio Amedeo III, who liked it and took it into the royal household.'],
      ['The address', 'In 1820 Carpano’s nephew registered the business under the arcades of Piazza Castello, no. 21.']],
      src: [['Carpano: the history', 'https://carpano.com/en/the-history/'], ['Turismo Torino: Museo Carpano', 'https://turismotorino.org/en/visit/things-to-do-and-things-to-see/museums-and-heritage/museo-carpano'], ['National Geographic', 'https://www.nationalgeographic.com/travel/article/italys-aperitivo-capital-turin-vermouth-torino']] },
    { id: 'piola', name: 'Piola', text: 'A piola, Turin’s word for a simple trattoria: vitello tonnato to start, agnolotti del plin, then the bollito misto. Wine in the cellar below.', dishes: ['vitello-tonnato', 'agnolotti-del-plin'], more: [
      ['The word', 'What the rest of Italy calls a trattoria or an osteria is a piola in Turin.'],
      ['The bollito', 'Several cuts of beef boiled together, served with bagnet, the green sauce.']],
      src: [['Italy Segreta: Turin’s piole', 'https://italysegreta.com/turins-piole/'], ['Turismo Torino: Tre Galline', 'https://www.turismotorino.org/en/your-trip/where-to-eat/tre-galline']] },
    { id: 'grissini', name: 'Panetteria · grissini', text: 'A bakery with grissini standing in the baskets: Turin breadsticks, stretched by hand or rolled.', dishes: ['grissini-torinesi'], more: [
      ['The story', 'Tradition says the Turin baker Antonio Brunero made the first ones in 1679 for the young duke Vittorio Amedeo II, who could not digest soft bread.'],
      ['The dough', 'He started from the dough of the ghersa, a long Turin loaf, rolled it into thin strips and baked them dry.'],
      ['Two kinds', 'Stirati are stretched by hand. Rubatà are rolled.']],
      src: [['Wikipedia: Breadstick', 'https://en.wikipedia.org/wiki/Breadstick'], ['Meet Piemonte', 'https://meetpiemonte.com/en?p=10935']] },
    { id: 'langhe', name: 'Langhe · vineyards and truffles', text: 'South-east of Turin, the hills of the Langhe: Nebbiolo vineyards for Barolo, hazelnut groves, and the oak woods where the white truffle is dug up in autumn.', dishes: ['tartufo-bianco-alba', 'tajarin', 'brasato-al-barolo'], more: [
      ['The truffle', 'Tuber magnatum, the white truffle of Alba. It grows above all in the Langhe, Roero and Monferrato. The Alba fair runs every autumn: in 2026, from 10 October to 6 December.'],
      ['The wine', 'Barolo is made from Nebbiolo. The vineyard landscape of Langhe-Roero and Monferrato has been a UNESCO World Heritage site since 2014. Barolo also goes into brasato al Barolo.'],
      ['The hazelnut', 'Nocciola Piemonte, a PGI, covers only the Tonda Gentile Trilobata grown in the south of the region. It is the hazelnut in the gianduiotto.']],
      src: [['UNESCO World Heritage', 'https://whc.unesco.org/en/list/1390'], ['Italia.it: white truffle of Alba', 'https://www.italia.it/en/piedmont/cuneo/alba/things-to-do/white-truffle-of-alba'], ['Italia.it: Alba truffle fair', 'https://www.italia.it/en/piedmont/cuneo/alba/things-to-do/event-alba-white-truffle-fair'], ['Provincia di Cuneo: Nocciola Piemonte', 'https://natura.provincia.cuneo.it/prodotti-tipici/ortofrutta/nocciola-piemonte/?lang=en']] },
    { id: 'castelmagno', name: 'Valle Grana · Castelmagno', text: 'South-west of Turin, up the Valle Grana: summer pastures, a stone hut and wheels of Castelmagno ageing on the shelves.', dishes: ['castelmagno'], more: [
      ['Where', 'Castelmagno PDO can only be made, aged and packed in three villages of the Valle Grana: Castelmagno, Pradleves and Monterosso Grana.'],
      ['The milk', 'Cow’s milk, sometimes with a little sheep’s or goat’s milk added.'],
      ['How old', 'The first known mention is from 1277, when the cheese was paid to the Marquis of Saluzzo.'],
      ['Alpeggio', 'The “di Alpeggio” version is made on the summer pastures, roughly from May to October.']],
      src: [['Provincia di Cuneo: Castelmagno PDO', 'https://natura.provincia.cuneo.it/prodotti-tipici/formaggi/castelmagno-dop/?lang=en'], ['Wikipedia: Castelmagno', 'https://en.wikipedia.org/wiki/Castelmagno_cheese'], ['ONAF', 'https://www.onaf.it/uploads/public/20088_castelmagno.pdf']] },
    { id: 'monferrato', name: 'Monferrato · Barbera and cardoons', text: 'East of Turin, the Monferrato hills around Asti: Barbera vineyards, a field of hunchback cardoons for bagna càuda, and a wine cellar dug into the rock under the farmhouse.', dishes: ['bagna-cauda'], more: [
      ['The cardoon', 'The cardo gobbo of Nizza Monferrato is bent over and buried in September. Growing back toward the light gives it its hump and pale, tender stalks. It is the only cardoon eaten raw, which is why it goes with bagna càuda. It is a Slow Food Presidium, harvested from October to February.'],
      ['The wine', 'Barbera d’Asti is a DOCG red made from at least 90% Barbera, from the provinces of Asti and Alessandria.'],
      ['The infernot', 'Small cellars dug by hand into the soft local stone, pietra da cantoni, under the houses around Casale Monferrato. No light and no air: steady cool for bottles. They are part of the UNESCO site.']],
      src: [['Slow Food: hunchback cardoon', 'https://www.fondazioneslowfood.com/en/slow-food-presidia/nizza-monferrato-hunchback-cardoon/'], ['UNESCO site: the infernot', 'https://www.paesaggivitivinicoliunesco.it/en/unesco-site-vineyard-landscape/the-components/the-infernot-of-monferrato'], ['Wikipedia: Barbera d’Asti', 'https://en.wikipedia.org/wiki/Barbera_d%27Asti']] },
    { id: 'carru', name: 'Carrù · fat ox fair', text: 'South of Turin, in Carrù, white Piemontese cattle and the December fair of the fat ox. The boiled meat in the tent is bollito misto.', dishes: ['bollito-misto-piemontese'], more: [
      ['The fair', 'The Fiera del Bue Grasso has been held in Carrù since 15 December 1910, always on the second Thursday before Christmas. Only beef cattle of the Piemontese breed take part.'],
      ['The bollito', 'The traditional bollito uses seven cuts, among them tenerone, scaramella, muscolo, stinco, spalla, fiocco di punta and cappello del prete. On fair day it is served nonstop from eight in the morning.']],
      src: [['Langhe.net: the fair', 'https://langhe.net/7333/la-fiera-del-bue-grasso-di-carru/'], ['Visit Cuneese: Fiera del Bue Grasso', 'https://www.visitcuneese.it/dettaglio-evento/-/d/fiera-del-bue-grasso'], ['Itinerari nel Gusto', 'https://www.itinerarinelgusto.it/popular-festivals/fiera-nazionale-del-bue-grasso-1332']] },
  ],
  build,
};
