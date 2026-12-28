// Bolonia: Piazza Maggiore widziana z południowego zachodu. Osie: x rośnie na południe, y na zachód (jak w innych miastach).
// Zespół placu jest odbity jak w Neapolu, żeby fasady patrzyły na widza: San Petronio stoi od północy (naprawdę od południa)
// z niedokończoną fasadą (dół w marmurze, góra z gołej cegły), Palazzo d'Accursio z wieżą zegarową od wschodu
// (naprawdę od zachodu), obok niego fontanna Neptuna. Za nimi, w tylnym rogu, Due Torri: Asinelli i krzywa Garisenda.
// Od zachodu rząd Palazzo dei Banchi z portykiem od strony placu, a za nim uliczka Quadrilatero z salumerią, straganami
// i Osteria del Sole. Od południa rząd z portykiem (jak przy Archiginnasio): laboratorium sfogliny i trattoria ze stolikami.
// W przekroju podstawy od zachodu (y = N - 1) ukryty kanał pod miastem. Opisy mają tylko miejsca związane z jedzeniem;
// kościół, pałac, fontanna i wieże to scenografia bez tagów.
// Działki: (1, 2) Modena i Reggio na zachodzie (caseificio z kotłami, magazyn z kołami parmigiano, acetaia na strychu),
// (2, 0) Rimini na południowym wschodzie (plaża z parasolami, kiosk z piadiną),
// (0, 2) Zibello nad Padem (wał, mgła, dom i piwnica z culatelli), (2, 2) Langhirano (wzgórza, dojrzewalnie szynek),
// (0, 0) Ferrara (Castello Estense z fosą, pole dyni, stół sfogliny z cappellacci).
import { COATS, M, h3 } from '../materials';
import { N, SLOT, type City, type CityActors, type Mat, type World } from '../engine';

type Side = 'x' | '-x' | 'y' | '-y';

function build(w: World): CityActors {
  const { T, tag, set, get, B, topZ, strata, light, chimney, seed, rnd, person, palazzo, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];

  /** kamienica z portykiem po stronie `side`: kolumny co 4 pola, głębokość `d`, sklepy w cofniętej ścianie */
  function portico(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall: string; trim: string; shut?: string; side: Side; d?: number; chim?: number; lamps?: boolean }) {
    palazzo({ x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, h: o.h, wall: o.wall, trim: o.trim, shut: o.shut, R: 3, chim: o.chim ?? 2 });
    const d = o.d ?? 3, alongX = o.side === 'y' || o.side === '-y';
    const u0 = alongX ? o.x0 : o.y0, u1 = alongX ? o.x1 : o.y1;
    const at = (u: number, k: number): [number, number] =>
      o.side === 'x' ? [o.x1 - k, u] : o.side === '-x' ? [o.x0 + k, u] : o.side === 'y' ? [u, o.y1 - k] : [u, o.y0 + k];
    for (let u = u0 + 1; u < u1; u++) {
      const a = (u - u0) % 4;
      for (let k = 0; k < d; k++) {
        const [x, y] = at(u, k);
        for (let z = 1; z <= 4; z++) set(x, y, z, k === 0 && a === 0 ? (z === 4 ? o.trim : 'colS') : 0);
        set(x, y, 5, k === 0 ? o.trim : 'trimW');
        set(x, y, 0, (x + y) & 1 ? 'terrF' : 'terrF2');
      }
      const [x, y] = at(u, d);
      for (let z = 1; z <= 4; z++) set(x, y, z, z === 4 ? o.trim : (a === 1 || a === 2) && z <= 3 ? 'shop' : a === 3 && z <= 3 && h3(u, 3, 9) < 0.3 ? 'door' : o.wall);
      if (o.lamps !== false && (u - u0) % 8 === 2) { const [lx, ly] = at(u, 1); light({ x: lx, y: ly, z: 4, r: 9, c: WARM, p: 0.8 }); }
    }
  }

  /* ---------- bruk, Crescentone i kanał w przekroju ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let m: string;
      if (x >= 58 && x <= 84 && y >= 40 && y <= 80) m = x === 58 || x === 84 || y === 40 || y === 80 ? 'kerb' : (x - 58) % 6 === 0 || (y - 40) % 6 === 0 ? 'stoneL' : (x + y) & 1 ? 'trav' : 'terrF';
      else { const row = Math.floor(y / 3), off = row % 2 ? 3 : 0, joint = y % 3 === 0 || (x + off) % 6 === 0; m = joint ? 'side2' : h3(Math.floor((x + off) / 6), row, 1) < 0.5 ? 'gran1' : 'gran2'; }
      set(x, y, 0, m);
      strata(x, y);
    }
    // ulice za rzędami (Quadrilatero od zachodu, ulica pod portykiem od południa): drobny bruk
    for (let y = 109; y < N; y++) for (let x = 43; x <= 101; x++) set(x, y, 0, (x + y) % 3 ? 'cobble' : 'paveL');
    for (let y = 2; y <= 94; y++) for (let x = 113; x < N; x++) set(x, y, 0, (x + y) % 3 ? 'cobble' : 'paveL');
    // ukryty kanał (jak Canale delle Moline): ceglane sklepienie, woda, filary co 12 pól
    const y = N - 1;
    for (let x = 14; x <= 112; x++) for (let z = -11; z <= -2; z++) {
      const b = (x - 14) % 12;
      let m: Mat = 'celB';
      if (b !== 0 && z <= -4 && z >= -10) m = z <= -9 ? 'cistW' : z === -4 && (b === 1 || b === 11) ? 'celB' : b === 6 && z === -4 ? 'tunLight' : 'tunD';
      set(x, y, z, m);
    }
  }

  /* ---------- San Petronio: marmurowy dół fasady, goła cegła wyżej ---------- */
  function buildPetronio() {
    const X0 = 3, XF = 40, Y0 = 46, Y1 = 76, C0 = 55, C1 = 67, CY = 61;
    const facade = (y: number, z: number, top: number): Mat => {
      const c = Math.abs(y - CY), s = Math.min(Math.abs(y - 50), Math.abs(y - 72));
      if (z === top) return 'stoneL';
      if (c <= 1 && z <= 7) return 'door';
      if (c <= 2 && z <= 9) return z >= 8 && c <= 1 ? 'gold' : 'trav';
      if (s === 0 && z <= 5) return 'door';
      if (s <= 1 && z <= 6) return 'trav';
      if (z <= 10) return z === 1 || z === 10 || (y - Y0) % 5 === 0 ? 'statW' : (y + z) % 4 === 0 ? 'marP' : 'napP';
      return y % 4 === 1 && z % 4 === 2 ? 'pInk' : h3(y, z, 6) < 0.5 ? 'bolB' : 'bolB2';
    };
    for (let y = Y0; y <= Y1; y++) {
      const nave = y >= C0 && y <= C1, top = nave ? 25 + Math.max(0, 6 - Math.abs(y - CY)) : 17 + Math.round((y < C0 ? y - Y0 : Y1 - y) * 0.55);
      for (let x = X0; x <= XF; x++) {
        const h = x === XF ? top : nave ? 25 : 17, b = (x - X0) % 6;
        for (let z = 1; z <= h; z++) {
          let m: Mat = 'bolB';
          if (x === XF) m = facade(y, z, top);
          else if (y === Y1 || y === Y0) m = b === 0 ? 'bolB2' : z >= 5 && z <= 13 && (b === 2 || b === 3) ? 'sg1' : z === 16 ? 'stoneL' : 'bolB';
          else if ((y === C1 || y === C0) && z > 17) m = b === 3 && z >= 20 && z <= 22 ? 'sg3' : 'bolB';
          set(x, y, z, m);
        }
        if (x < XF) {
          if (nave) { const k = Math.min(y - C0, C1 - y); for (let z = 26; z <= 26 + Math.floor(k / 2); z++) set(x, y, z, (x + y) & 1 ? 'terra' : 'terra2'); }
          else set(x, y, 18, (x + y) & 1 ? 'terra' : 'terra2');
        }
      }
    }
    // przypory od zachodu i stopnie przed fasadą
    for (let x = X0; x < XF; x += 6) for (let z = 1; z <= 15; z++) set(x, Y1 + 1, z, z === 15 ? 'stoneL' : 'bolB2');
    B(41, 42, Y0 - 2, Y1 + 2, 1, 1, 'trav'); B(41, 41, Y0 - 2, Y1 + 2, 2, 2, 0);
    for (const y of [50, 61, 72]) light({ x: 47, y, z: 2, r: 26, c: WHITE, p: 0.5 });
    light({ x: 50, y: 61, z: 24, r: 26, c: [0.95, 0.95, 1], p: 0.4 });
  }

  /* ---------- Palazzo d'Accursio: cegła, blanki, wieża zegarowa, portal z posągiem ---------- */
  function buildAccursio() {
    const X0 = 46, X1 = 94, Y0 = 3, Y1 = 24, H = 16;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1, a = ex ? y - Y0 : x - X0, b = a % 6;
      for (let z = 1; z <= H; z++) {
        let m: Mat = 'bolB';
        if (ex || ey) {
          if (z === 7 || z === H) m = 'stoneL';
          else if ((b === 2 || b === 3) && ((z >= 3 && z <= 5) || (z >= 10 && z <= 13))) m = z === 5 || z === 13 ? 'bolB2' : h3(a, z, 4) < 0.5 ? 'winL' : 'winD';
          else if (h3(x + y, z, 8) < 0.35) m = 'bolB2';
        }
        set(x, y, z, m);
      }
      if ((ex || ey) && (x + y) % 2 === 0) set(x, y, H + 1, 'bolB');
      if (!ex && !ey) set(x, y, H + 1, (x + y) & 1 ? 'terra' : 'terra2');
    }
    // portal i nisza z brązowym posągiem nad nim
    for (let x = 68; x <= 72; x++) for (let z = 1; z <= 8; z++) set(x, Y1, z, x >= 69 && x <= 71 && z <= 6 ? 'door' : 'stoneL');
    for (let z = 9; z <= 13; z++) for (let x = 69; x <= 71; x++) set(x, Y1, z, z === 13 ? 'stoneL' : 'trav');
    for (let z = 9; z <= 12; z++) set(70, Y1 + 1, z, 'bronze');
    // wieża zegarowa
    const TX0 = 53, TX1 = 59, TY0 = 8, TY1 = 14, TH = 34;
    for (let y = TY0; y <= TY1; y++) for (let x = TX0; x <= TX1; x++) for (let z = H + 1; z <= TH; z++) {
      const e = x === TX0 || x === TX1 || y === TY0 || y === TY1, mid = x === 56 || y === 11;
      set(x, y, z, z >= 31 && z <= 33 && e && mid ? 'slit' : z === TH || z === 30 ? 'stoneL' : 'bolB');
    }
    for (let x = TX0; x <= TX1; x++) for (let z = 24; z <= 29; z++) {
      const r = Math.hypot(x - 56, z - 26.5);
      if (r <= 2.6) set(x, TY1, z, (x === 56 && z >= 26 && z <= 28) || (z === 26 && x === 57) ? 'iron' : 'trav');
      else if (r <= 3.2) set(x, TY1, z, 'gold');
    }
    for (let k = 0; k <= 3; k++) B(TX0 + k, TX1 - k, TY0 + k, TY1 - k, TH + 1 + k, TH + 1 + k, (x, y) => ((x + y + k) & 1 ? 'terra' : 'terra2'));
    for (const x of [52, 70, 88]) light({ x, y: 30, z: 2, r: 22, c: WHITE, p: 0.45 });
    light({ x: 56, y: 20, z: 27, r: 12, c: [1, 0.95, 0.8], p: 0.6 });
  }

  /* ---------- fontanna Neptuna ---------- */
  function buildNeptune() {
    B(47, 53, 29, 35, 1, 1, 'stoneL');
    B(48, 52, 30, 34, 2, 2, (x, y) => (x === 48 || x === 52 || y === 30 || y === 34 ? 'colS' : 'water'));
    B(49, 51, 31, 33, 3, 5, 'colS2');
    for (const [x, y] of [[48, 30], [52, 30], [48, 34], [52, 34]]) set(x, y, 3, 'bronze');
    for (let z = 6; z <= 10; z++) set(50, 32, z, 'bronze');
    set(50, 33, 9, 'bronze'); set(50, 32, 11, 'bronze');
    for (let z = 6; z <= 12; z++) set(51, 32, z, 'bronzeR');
    for (const y of [31, 32, 33]) set(51, y, 13, 'bronzeR');
    light({ x: 54, y: 36, z: 2, r: 12, c: WHITE, p: 0.6 });
  }

  /* ---------- Due Torri: wysoka Asinelli i niższa, przechylona Garisenda ---------- */
  function buildTowers() {
    // Asinelli: rocchetta u podstawy, smukły trzon z otworami po rusztowaniach, blanki
    B(19, 30, 17, 28, 1, 6, (x, y, z) => (z === 6 ? 'stoneL' : (x === 30 || y === 28) && z <= 3 && (x + y) % 4 === 0 ? 'shop' : 'bolB2'));
    for (let y = 20; y <= 25; y++) for (let x = 22; x <= 27; x++) for (let z = 7; z <= 52; z++) {
      const e = x === 22 || x === 27 || y === 20 || y === 25;
      set(x, y, z, !e ? 'bolB' : z % 6 === 0 && (x + y) % 3 === 0 ? 'pInk' : h3(x + y, z, 3) < 0.5 ? 'bolB' : 'bolB2');
    }
    B(21, 28, 19, 26, 53, 53, 'bolB2');
    for (let y = 19; y <= 26; y++) for (let x = 21; x <= 28; x++) if ((x === 21 || x === 28 || y === 19 || y === 26) && (x + y) % 2 === 0) set(x, y, 54, 'bolB2');
    // Garisenda: kamienny cokół, przechył o 2 pola na całej wysokości
    for (let z = 1; z <= 26; z++) {
      const dx = Math.floor(z / 10);
      for (let y = 32; y <= 36; y++) for (let x = 33; x <= 37; x++) set(x + dx, y, z, z <= 6 ? (h3(x, y, z) < 0.5 ? 'stoneS' : 'stoneG') : z === 26 ? 'cBrick2' : (x + y + z) % 5 === 0 ? 'pInk' : h3(x, y, z) < 0.5 ? 'cBrick' : 'cBrick2');
    }
    light({ x: 34, y: 34, z: 3, r: 20, c: WHITE, p: 0.5 }); light({ x: 30, y: 30, z: 40, r: 26, c: [0.95, 0.95, 1], p: 0.4 });
  }

  /* ---------- kamienice z portykami ---------- */
  function buildCity() {
    seed(1088);
    // za wieżami i obok San Petronio
    portico({ x0: 3, x1: 16, y0: 3, y1: 16, h: 17, wall: 'bolO', trim: 'trimW', shut: 'shutG', side: 'x' });
    portico({ x0: 32, x1: 43, y0: 3, y1: 14, h: 14, wall: 'bolY', trim: 'trimW', shut: 'shutG', side: 'y' });
    portico({ x0: 3, x1: 15, y0: 30, y1: 43, h: 15, wall: 'bolR', trim: 'trimG', shut: 'shutB', side: 'x' });
    portico({ x0: 3, x1: 20, y0: 81, y1: 117, h: 18, wall: 'bolO', trim: 'trimW', shut: 'shutG', side: 'y' });
    portico({ x0: 24, x1: 40, y0: 82, y1: 117, h: 13, wall: 'bolY', trim: 'trimW', shut: 'shutB', side: 'y' });
    // Palazzo dei Banchi: długi portyk od strony placu
    portico({ x0: 44, x1: 100, y0: 96, y1: 108, h: 12, wall: 'bolY', trim: 'trimW', shut: 'shutG', side: '-y', chim: 4 });
    portico({ x0: 103, x1: 118, y0: 97, y1: 117, h: 11, wall: 'bolR', trim: 'trimG', shut: 'shutB', side: 'x' });
    // rząd od południa z portykiem od ulicy
    portico({ x0: 98, x1: 112, y0: 4, y1: 46, h: 11, wall: 'bolR', trim: 'trimW', shut: 'shutG', side: 'x', chim: 3 });
    portico({ x0: 98, x1: 112, y0: 49, y1: 92, h: 12, wall: 'bolO', trim: 'trimW', shut: 'shutB', side: 'x', chim: 3 });
    // latarnie na placu
    for (const [x, y] of [[46, 40], [46, 84], [56, 92], [90, 92], [94, 30], [94, 60], [86, 38], [86, 82], [44, 60], [116, 20], [116, 70], [70, 116]]) {
      B(x, x, y, y, 1, 5, 'iron'); set(x, y, 6, 'globe');
      light({ x: x + 0.5, y: y + 0.5, z: 6, r: 16, c: WARM, p: 0.9 });
    }
  }

  /* ---------- jedzenie: Quadrilatero, Osteria del Sole, sfoglina, trattoria ---------- */
  function buildFood() {
    // salumeria w Quadrilatero: witryna, szynki i mortadele pod markizą, lada na ulicy
    tag(T.salumeria);
    for (let x = 48; x <= 64; x++) {
      for (let z = 1; z <= 4; z++) set(x, 108, z, z === 4 ? 'trimW' : x >= 50 && x <= 62 && z <= 3 ? (x === 56 ? 'door' : 'shop') : 'bolY');
      set(x, 108, 5, x % 2 ? 'gold' : 'wineR'); set(x, 109, 6, x % 2 ? 'awnG' : 'awnW');
    }
    for (const x of [49, 51, 53, 59, 61, 63]) { set(x, 109, 5, 'rope'); set(x, 109, 4, 'prosc'); set(x, 109, 3, 'prosc'); }
    for (const x of [55, 57]) { set(x, 109, 5, 'rope'); B(x, x, 109, 109, 2, 4, 'morta'); }
    B(50, 62, 110, 111, 1, 1, 'wood2');
    for (let x = 50; x <= 62; x++) set(x, 110, 2, x % 4 === 0 ? 'morta' : x % 4 === 1 ? 'parmR' : x % 4 === 2 ? 'sfog' : 'prosc');
    seed(41); person(53, 109, 1, 'cWhite'); person(58, 113, 1); person(60, 114, 1); person(52, 115, 1);
    light({ x: 56, y: 111, z: 4, r: 11, c: WARM, p: 0.95 });
    // stragany z warzywami i rybami dalej w uliczce
    for (const [x0, c] of [[67, ['tomR', 'cOrange', 'cGreen', 'cYel']], [74, ['tomG', 'cPurple', 'tomR', 'verza1']], [81, ['seaS', 'pig2', 'glint', 'seaS']]] as [number, string[]][]) {
      for (let x = x0; x <= x0 + 5; x++) { set(x, 110, 1, 'wood'); set(x, 111, 1, 'wood'); set(x, 110, 2, c[(x - x0) % 4]); set(x, 111, 2, c[(x - x0 + 2) % 4]); }
      for (const x of [x0, x0 + 5]) for (const y of [110, 111]) B(x, x, y, y, 3, 4, 'iron');
      B(x0, x0 + 5, 109, 112, 5, 5, (x) => (x % 2 ? 'awnW' : 'awnR'));
    }
    // Osteria del Sole: drzwi, szyld ze słońcem; przy stolikach ludzie z własnym jedzeniem
    tag(T.osteria);
    for (let x = 88; x <= 97; x++) for (let z = 1; z <= 4; z++) set(x, 108, z, z === 4 ? 'trimW' : x >= 91 && x <= 93 && z <= 3 ? 'hutIn' : x === 96 && z <= 3 ? 'winL' : 'bolY');
    for (const [x, z] of [[92, 6], [91, 6], [93, 6], [92, 7], [92, 5]]) set(x, 109, z, 'gold');
    for (const [x, y] of [[90, 112], [95, 112]]) { set(x, y, 1, 'wood'); set(x, y, 2, (x + y) % 2 ? 'wineR' : 'morta'); person(x - 1, y, 1); person(x + 1, y, 1); }
    light({ x: 92, y: 110, z: 3, r: 10, c: WARM, p: 0.95 });

    // sfoglina: witryna laboratorium pod portykiem, stół ze sfoglią i wałkiem, tace z tortellini
    tag(T.sfoglina);
    for (let y = 60; y <= 72; y++) for (let z = 1; z <= 4; z++) set(109, y, z, z === 4 ? 'gold' : y >= 61 && y <= 71 && z <= 3 ? (y === 66 ? 'door' : 'shop') : 'bolO');
    B(110, 111, 62, 66, 1, 1, 'wood'); B(110, 111, 62, 66, 2, 2, 'sfog'); B(110, 110, 61, 67, 3, 3, 'wood2');
    seed(7); person(110, 68, 1, 'cWhite'); person(112, 63, 1, 'cRed');
    for (const y of [69, 70, 71]) { set(111, y, 1, 'wood2'); set(111, y, 2, 'sfog'); }
    light({ x: 111, y: 66, z: 4, r: 9, c: WARM, p: 0.95 });

    // trattoria: szyld, stoliki w kratę na ulicy, kelner, piwnica z winem w przekroju (x = N - 1)
    tag(T.trattoria);
    for (let y = 18; y <= 36; y++) for (let z = 1; z <= 4; z++) set(109, y, z, z === 4 ? 'wineR' : y >= 19 && y <= 35 && z <= 3 ? (y % 6 === 3 ? 'door' : 'hutIn') : 'bolR');
    seed(5);
    for (const [x, y] of [[115, 20], [115, 26], [115, 32], [118, 23], [118, 29], [118, 35]]) {
      set(x, y, 1, 'wood'); set(x, y, 2, (x + y) % 2 ? 'awnR' : 'awnW');
      person(x, y - 1, 1); if (h3(x, y, 5) < 0.7) person(x, y + 1, 1);
    }
    person(114, 29, 1, 'cWhite');
    for (const [x, y] of [[116, 23], [116, 33]]) { B(x, x, y, y, 1, 4, 'iron'); B(x - 1, x + 1, y - 1, y + 1, 5, 5, (a, b) => ((a + b) % 2 ? 'awnW' : 'awnR')); }
    for (let y = 16; y <= 38; y++) for (let z = -9; z <= -2; z++) {
      let m: Mat = 'celB';
      for (const c of [22, 32]) { const dy = Math.abs(y - c); if (dy <= 4 && z >= -8 && z <= -3 - Math.floor((dy * dy) / 6)) m = dy === 0 && z === -4 ? 'tunLight' : z <= -7 && dy <= 3 ? (dy % 2 ? 'barr1' : 'barr2') : 'tunD'; }
      set(N - 1, y, z, m);
    }
    light({ x: 116, y: 28, z: 3, r: 14, c: WARM, p: 0.95 });
    tag(0);
  }

  function buildPeople() {
    // rowery oparte o kolumny portyku
    for (const y of [50, 54, 58, 78, 82]) { set(113, y, 1, 'iron'); set(113, y + 1, 1, 'iron'); set(113, y, 2, COATS[y % COATS.length]); }
    seed(1506);
    for (let i = 0; i < 110; i++) {
      const x = 43 + ((rnd() * 54) | 0), y = 25 + ((rnd() * 70) | 0);
      const free = !get(x, y, 1) && !get(x, y, 2) && !get(x + 1, y, 1) && !get(x, y + 1, 1) && !get(x - 1, y, 1) && !get(x, y - 1, 1);
      if (free && !(x >= 46 && x <= 54 && y >= 28 && y <= 36)) person(x, y, 1);
    }
  }

  /* ---------- Modena i Reggio: caseificio, magazyn kół parmigiano, acetaia na strychu (działka (1, 2), na zachód) ---------- */
  // Lokalnie: x na południe, y na zachód. Magazyn z tyłu ma otwartą ścianę od południa (x = 13), caseificio i dom
  // z acetaią stoją przy przedniej krawędzi i mają otwartą ścianę od zachodu (y = 37), jak domek dla lalek.
  function buildEmilia() {
    const road = (y: number) => y === 21 || y === 22;
    const yard = (x: number, y: number) => y >= 23 && (x <= 17 || (x >= 18 && x <= 36));
    plot(1, 2, T.parmigiano, (x, y) => (road(y) ? 'aia' : yard(x, y) ? ((x + y) % 2 ? 'aia' : 'paveL') : x >= 17 && y <= 19 ? grass(x, y) : (x + y) % 3 ? 'levee' : 'stubble'), () => {
      // magazyn: regały aż pod dach, na każdej półce koła sera
      palazzo({ x0: 2, x1: 13, y0: 2, y1: 18, h: 12, wall: 'stC', trim: 'trimW', shut: 'shutG', R: 3, chim: 0 });
      for (let y = 3; y <= 17; y++) for (let x = 10; x <= 13; x++) for (let z = 1; z <= 11; z++) {
        set(x, y, z, x === 10 ? 'wood2' : z % 3 === 0 ? 'wood2' : y % 3 === 0 ? 'wood' : x === 13 && z % 3 === 2 && y % 3 === 1 ? 'parmI' : 'parmR');
      }
      for (let y = 3; y <= 17; y++) for (let z = 1; z <= 11; z++) if (z % 3 !== 0 && y % 3 !== 0) set(13, y, z, 'parmR');
      for (let y = 3; y <= 17; y++) for (let z = 1; z <= 11; z++) set(14, y, z, 0);
      seed(12); person(15, 9, 1, 'cWhite'); set(15, 10, 2, 'iron');
      // caseificio: kotły z miedzi w kształcie dzwonu, serowar wyjmuje masę w płótnie, formy na stole
      palazzo({ x0: 19, x1: 35, y0: 26, y1: 37, h: 7, wall: 'napW', trim: 'trimG', shut: 'shutG', R: 3, chim: 0 });
      for (let x = 20; x <= 34; x++) for (let y = 34; y <= 37; y++) { for (let z = 1; z <= 5; z++) set(x, y, z, 0); set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2'); }
      for (const cx of [22, 27]) {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(cx + dx, 35 + dy, 1, 'copper');
        B(cx - 1, cx + 1, 34, 36, 2, 3, (x, y, z) => (z === 3 && x === cx && y === 35 ? 'whey' : 'copper'));
      }
      B(31, 34, 35, 36, 1, 1, 'wood'); for (const x of [31, 33]) B(x, x + 1, 35, 36, 2, 2, 'parmI');
      seed(19); person(24, 37, 1, 'cWhite'); person(29, 37, 1, 'cWhite'); set(25, 36, 3, 'rope'); set(25, 36, 2, 'parmI');
      const cz = topZ(30, 30); set(30, 30, cz + 1, 'chim'); set(30, 30, cz + 2, 'chimT'); chimney(30, 30, cz + 3, true);
      light({ x: 26, y: 36, z: 4, r: 10, c: WARM, p: 0.9 });
      // pastwisko z krowami, ogrodzenie, bele siana, topole wzdłuż drogi
      for (let x = 17; x <= 38; x++) for (const y of [1, 19]) { set(x, y, 1, 'wood'); if (x % 3 === 0) set(x, y, 2, 'wood2'); }
      for (let y = 1; y <= 19; y++) for (const x of [17, 38]) { set(x, y, 1, 'wood'); if (y % 3 === 0) set(x, y, 2, 'wood2'); }
      const cow = (x: number, y: number, dir: number, graze: boolean) => {
        const p = (i: number, j: number): [number, number] => (dir ? [x + j, y + i] : [x + i, y + j]);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          const [cx, cy] = p(i, j);
          if (i === 0 || i === 3) set(cx, cy, 1, 'pInk');
          set(cx, cy, 2, h3(cx, cy, 2) < 0.4 ? 'pInk' : 'heron'); set(cx, cy, 3, h3(cx, cy, 3) < 0.35 ? 'pInk' : 'heron');
        }
        const [hx, hy] = p(4, 0);
        if (graze) { set(hx, hy, 2, 'heron'); set(hx, hy, 1, 'pigP'); } else { set(hx, hy, 3, 'heron'); set(hx, hy, 2, 'pigP'); }
      };
      cow(20, 4, 0, true); cow(28, 8, 1, false); cow(22, 13, 0, false); cow(32, 14, 0, true); cow(33, 3, 1, true);
      for (const [x, y] of [[19, 16], [21, 17]]) B(x, x + 1, y, y + 1, 1, 2, (a, b, z) => ((a + z) % 2 ? 'riceY1' : 'riceY2'));
      for (let x = 1; x <= 37; x += 4) { set(x, 20, 1, 'trunk'); for (let z = 2; z <= 9; z++) set(x, 20, z, z % 2 ? 'pop1' : 'pop2'); }
      // dom z acetaią: na otwartym strychu dwie baterie beczek coraz mniejszych, z różnych drewien
      tag(T.acetaia);
      palazzo({ x0: 3, x1: 15, y0: 25, y1: 37, h: 12, wall: 'bolY', trim: 'trimW', shut: 'shutG', R: 3, chim: 1 });
      for (let x = 4; x <= 14; x++) for (let y = 33; y <= 37; y++) { for (let z = 9; z <= 12; z++) set(x, y, z, y === 33 ? 'wood' : 0); set(x, y, 8, 'wood2'); }
      const woods = ['barr1', 'barr2', 'wood2', 'wood', 'barr2'], sizes = [[3, 3], [3, 3], [2, 2], [2, 2], [1, 1]];
      for (const yy of [34, 36]) {
        let x = 4;
        sizes.forEach(([wd, hg], i) => {
          for (let k = 0; k < wd; k++) for (let z = 9; z < 9 + hg; z++) set(x + k, yy, z, hg > 1 && z === 9 + Math.floor(hg / 2) ? 'iron' : woods[i]);
          x += wd;
        });
      }
      seed(23); person(13, 35, 9, 'cBlue');
      light({ x: 9, y: 36, z: 11, r: 8, c: WARM, p: 0.8 });
      tag(T.parmigiano);
    });
  }

  /* ---------- Rimini: plaża z parasolami w rzędach, kabiny, kiosk z piadiną (działka (2, 0), na południowy wschód) ---------- */
  // Morze od wschodu (małe y): w widoku podstawowym to prawy róg planszy, przed nim nic nie stoi.
  function buildRimini() {
    const shore = (x: number) => 10 + Math.round(Math.sin(x / 4) * 1.2);
    plot(2, 0, T.piadina, (x, y) => {
      const s = shore(x);
      if (y < s - 4) return h3(x, y, 1) < 0.5 ? 'sea1' : 'sea2';
      if (y < s - 1) return h3(x, y, 2) < 0.6 ? 'sea3' : 'sea1';
      if (y < s) return 'seaS';
      if (y <= 26) return h3(x, y, 3) < 0.5 ? 'sand' : 'sand2';
      if (y <= 30) return (x + y) & 1 ? 'paveL' : 'side1';
      return (x + y) % 3 ? 'cobble' : 'paveL';
    }, () => {
      // parasole w równych rzędach, każdy rząd w innym kolorze, leżaki obok
      const rows: [number, string][] = [[14, 'awnR'], [18, 'awnB'], [22, 'cYel']];
      for (const [y, c] of rows) for (let x = 2; x <= 36; x += 5) {
        B(x, x, y, y, 1, 3, 'iron'); B(x - 1, x + 1, y - 1, y + 1, 4, 4, (a, b) => (a === x && b === y ? 'awnW' : c));
        set(x + 2, y, 1, 'awnW'); set(x + 2, y + 1, 1, 'awnW');
      }
      // kabiny w pasy i wieżyczka ratownika
      for (let x = 2; x <= 30; x++) for (let z = 1; z <= 3; z++) for (const y of [25, 26]) set(x, y, z, z === 3 ? 'awnW' : x % 2 ? 'boatB' : 'awnW');
      B(36, 37, 11, 12, 1, 4, (x, y, z) => (z <= 3 ? (x === 36 && y === 11 ? 'boatR' : x === 37 && y === 12 ? 'boatR' : 0) : 'boatR'));
      set(36, 11, 5, 'boatR'); set(36, 11, 6, 'cWhite');
      // palmy na promenadzie
      for (const x of [3, 11, 25, 33]) {
        for (let z = 1; z <= 7; z++) set(x, 29, z, 'palmT');
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) set(x + dx, 29 + dy, Math.abs(dx + dy) === 2 ? 7 : 8, Math.abs(dx + dy) === 2 ? 'palmL2' : 'palmL');
        set(x, 29, 8, 'palmL');
      }
      // kiosk z piadiną w zielono-białe pasy: lada od zachodu, w środku blacha z piadiną
      B(13, 20, 32, 36, 1, 4, (x, y, z) => (y === 36 && x >= 14 && x <= 19 && z >= 2 && z <= 3 ? 0 : z === 4 ? 'trimW' : x % 2 ? 'awnG' : 'awnW'));
      B(14, 19, 33, 35, 1, 3, 0);
      B(14, 19, 36, 36, 1, 1, 'awnW');
      B(14, 17, 34, 34, 1, 1, 'iron'); B(14, 17, 34, 34, 2, 2, (x) => (x % 2 ? 'piadW' : 'iron'));
      person(16, 33, 1, 'cWhite'); person(18, 35, 1, 'cGreen');
      B(12, 21, 31, 37, 5, 5, (x) => (x % 2 ? 'awnG' : 'awnW'));
      for (let x = 14; x <= 19; x++) set(x, 37, 6, x % 2 ? 'gold' : 'awnR');
      for (const [x, y] of [[12, 39], [17, 39], [22, 38]]) { set(x, y, 1, 'wood'); set(x, y, 2, 'piadW'); person(x + 1, y, 1); }
      // hotele w pastelach przy przedniej krawędzi
      palazzo({ x0: 27, x1: 38, y0: 32, y1: 39, h: 10, wall: 'napP', trim: 'trimW', shut: 'shutG', R: 2, roof: ['roofM', 'roofM2'], chim: 0 });
      palazzo({ x0: 0, x1: 8, y0: 33, y1: 39, h: 11, wall: 'tuff1', trim: 'trimW', shut: 'shutB', R: 2, roof: ['roofM', 'roofM2'], chim: 0 });
      seed(31);
      for (let i = 0; i < 18; i++) { const x = 1 + ((rnd() * 37) | 0), y = 12 + ((rnd() * 12) | 0); if (!get(x, y, 1) && !get(x, y, 4)) person(x, y, 1); }
      light({ x: 16, y: 37, z: 3, r: 11, c: WARM, p: 0.95 });
      for (const x of [7, 19, 30]) light({ x, y: 30, z: 6, r: 12, c: WARM, p: 0.7 });
    });
  }

  /* ---------- Zibello: Pad, wał, pole we mgle, dom z culatelli pod stropem i piwnica w przekroju (działka (0, 2), na północny zachód) ---------- */
  // Lokalnie: x na południe, y na zachód. Pad płynie od północy (małe x), za wałem. Dom ma otwartą ścianę od zachodu (y = 37),
  // a pod podwórzem, w przekroju krawędzi y = 39, jest piwnica: to lewa krawędź planszy, nic jej nie zasłania.
  function buildZibello() {
    const yard = (x: number, y: number) => x >= 20 && x <= 37 && y >= 23;
    plot(0, 2, T.culatello, (x, y) => {
      if (x <= 5) return h3(x, y, 1) < 0.5 ? 'water' : 'water2';
      if (x === 6) return 'mud';
      if (x <= 13) return grass(x, y);
      if (yard(x, y)) return (x + y) % 2 ? 'aia' : 'paveL';
      if (x >= 16 && x <= 24 && y >= 3 && y <= 15) return h3(x, y, 5) < 0.5 ? 'mud' : 'mud2';
      return y % 4 === 0 ? 'stubble2' : h3(x, y, 4) < 0.55 ? 'stubble' : 'levee';
    }, () => {
      // wał przeciwpowodziowy ze ścieżką na koronie
      for (let y = 0; y < 40; y++) for (let x = 8; x <= 12; x++) {
        const h = 3 - Math.abs(x - 10);
        for (let z = 1; z <= h; z++) set(x, y, z, z < h ? 'soil' : x === 10 ? 'levee' : grass(x, y));
      }
      // łódka przy brzegu i topole pod wałem
      B(3, 4, 9, 13, 1, 1, (x, y) => (y === 9 || y === 13 ? 'wood2' : x === 3 ? 'wood2' : 'wood'));
      for (let y = 2; y <= 38; y += 4) { set(14, y, 1, 'trunk'); for (let z = 2; z <= 10; z++) set(14, y, z, z % 2 ? 'pop1' : 'pop2'); }
      // zagroda ze świniami
      for (let x = 16; x <= 24; x++) for (const y of [3, 15]) { set(x, y, 1, 'wood'); if (x % 3 === 0) set(x, y, 2, 'wood2'); }
      for (let y = 3; y <= 15; y++) for (const x of [16, 24]) { set(x, y, 1, 'wood'); if (y % 3 === 0) set(x, y, 2, 'wood2'); }
      for (const [x, y, d] of [[18, 6, 0], [21, 10, 1], [19, 12, 0], [22, 5, 1]]) { set(x, y, 1, 'pigP'); set(x + (d ? 0 : 1), y + (d ? 1 : 0), 1, 'pigP'); set(x, y, 2, 'pigP'); }
      B(27, 31, 6, 9, 1, 3, (x, y, z) => (z === 3 ? 'terra' : 'cBrick2'));
      // ceglany dom: w otwartej izbie culatelli wiszą rzędami pod belkami
      palazzo({ x0: 22, x1: 35, y0: 25, y1: 37, h: 9, wall: 'cBrick', trim: 'trimW', shut: 'shutG', R: 3, chim: 1 });
      for (let x = 23; x <= 34; x++) for (let y = 33; y <= 37; y++) {
        for (let z = 1; z <= 8; z++) set(x, y, z, y === 33 ? 'napW' : z === 8 ? 'wood2' : 0);
        set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2');
      }
      for (let x = 23; x <= 33; x += 3) for (const y of [34, 36]) { set(x, y, 7, 'rope'); set(x, y, 6, 'boCul'); B(x, x + 1, y, y, 4, 5, 'boCul'); }
      B(24, 27, 37, 37, 1, 1, 'wood'); set(25, 37, 2, 'boCul'); set(27, 37, 2, 'rope');
      seed(61); person(29, 37, 1, 'cWhite'); person(33, 39, 1);
      light({ x: 29, y: 38, z: 4, r: 12, c: WARM, p: 1 });
      // piwnica w przekroju: ceglane sklepienie, culatelli na sznurkach, lampy
      for (let x = 20; x <= 37; x++) for (let z = -6; z <= -1; z++) {
        let m: Mat = 'celB';
        if (x >= 21 && x <= 36 && z >= -5 && z <= -2) m = x % 3 === 1 ? (z === -2 ? 'rope' : z >= -4 ? 'boCulU' : 'tunD') : x % 3 === 2 && z === -4 ? 'boCulU' : x % 6 === 3 && z === -2 ? 'tunLight' : 'tunD';
        set(x, 39, z, m);
      }
    });
  }

  /* ---------- Langhirano: wzgórza z winnicą, wysokie prosciuttificio z wąskimi oknami, szynki na stojakach (działka (2, 2), na południowy zachód) ---------- */
  // Przedni róg planszy: wzgórza są z tyłu i niskie, a budynki dalej od tylnego rogu (z < 13 + max(x, y), inaczej zasłonią róg kafla głównego).
  // Dojrzewalnia ma otwartą ścianę od zachodu (y = 31): trzy piętra stojaków z szynkami.
  function buildLanghirano() {
    const lev = (x: number, y: number) => Math.max(0, Math.round(5 - Math.hypot(x - 6, y - 8) / 2.4), Math.round(4 - Math.hypot(x - 31, y - 4) / 2.6));
    const windows = (wall: string) => (a: number, z: number): Mat => (z % 5 === 0 ? 'trimG' : z <= 1 ? wall : a === 1 ? 'slit' : wall);
    plot(2, 2, T.prosciutto, (x, y) => {
      if (lev(x, y) > 0) return grass(x, y);
      if (y === 17 || y === 18) return 'aia';
      if (y >= 19 && x >= 3) return (x + y) % 2 ? 'aia' : 'paveL';
      return grass(x, y);
    }, () => {
      // wzgórza: winnica w rzędach na pierwszym, drzewa na drugim
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        const h = lev(x, y); if (!h) continue;
        for (let z = 1; z <= h; z++) set(x, y, z, z < h ? 'soil' : grass(x, y));
        if (x < 20 && y % 3 === 1 && h >= 2) set(x, y, h + 1, (x + y) % 2 ? 'vine1' : 'vine2');
      }
      for (const [x, y] of [[29, 3], [33, 5], [31, 8], [36, 2]]) { const z = lev(x, y); set(x, y, z + 1, 'trunk'); B(x - 1, x + 1, y - 1, y + 1, z + 2, z + 3, (a, b, c) => (h3(a, b, c) < 0.5 ? 'tree1' : 'tree3')); set(x, y, z + 4, 'tree2'); }
      // dojrzewalnia: wysoki budynek, okna wąskie i wysokie na każdym piętrze
      palazzo({ x0: 22, x1: 36, y0: 21, y1: 31, h: 16, wall: 'stC', trim: 'trimW', per: 2, R: 2, chim: 0, face: windows('stC') });
      for (let x = 23; x <= 35; x++) for (let y = 28; y <= 31; y++) {
        for (let z = 1; z <= 15; z++) set(x, y, z, y === 28 ? 'napW' : z % 5 === 0 ? 'wood2' : 0);
        set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2');
      }
      for (let x = 23; x <= 35; x++) for (const y of [29, 30]) for (let f = 0; f < 3; f++) {
        if ((x + y) % 2) { set(x, y, f * 5 + 4, 'rope'); set(x, y, f * 5 + 3, 'prosc'); set(x, y, f * 5 + 2, 'prosc'); }
        else if (y === 30 && x % 4 === 0) for (let z = f * 5 + 1; z <= f * 5 + 4; z++) set(x, y, z, 'wood');
      }
      for (const z of [3, 8, 13]) light({ x: 29, y: 32, z, r: 9, c: WARM, p: 0.9 });
      // korona książęca nad bramą: pięć szpiców
      for (let y = 24; y <= 28; y++) { set(37, y, 12, 'gold'); if (y % 2 === 0) set(37, y, 13, 'gold'); }
      for (let z = 1; z <= 4; z++) for (const y of [25, 26, 27]) set(36, y, z, 'door');
      // druga, niższa dojrzewalnia
      palazzo({ x0: 5, x1: 17, y0: 24, y1: 35, h: 11, wall: 'stO', trim: 'trimW', per: 2, R: 2, chim: 0, face: windows('stO') });
      // degustacja na podwórzu: szynka na stojaku, deski z plastrami
      B(8, 13, 38, 38, 1, 1, 'wood'); set(9, 38, 2, 'prosc'); set(9, 38, 3, 'prosc'); set(11, 38, 2, 'morta'); set(13, 38, 2, 'morta');
      seed(77); person(7, 38, 1, 'cWhite'); person(11, 39, 1); person(14, 39, 1); person(26, 33, 1, 'cWhite'); person(20, 36, 1); person(38, 34, 1);
      light({ x: 11, y: 38, z: 3, r: 9, c: WARM, p: 0.9 });
    });
  }

  /* ---------- Ferrara: Castello Estense z fosą, pole dyni violina, stół sfogliny z cappellacci (działka (0, 0), na północny wschód) ---------- */
  // Tylny róg: zamek jest niski (płótno ucina voxele nad z ≈ 21 + (x + y) / 2). Wieża Asinelli zasłania pas wzdłuż przekątnej
  // (x ≈ y, od 20 w górę), a domy w tylnym rogu kafla głównego wszystko, gdzie min(x, y) > 33: stół stoi z boku, przy małym y.
  function buildFerrara() {
    const moat = (x: number, y: number) => x >= 1 && x <= 24 && y >= 1 && y <= 24 && !(x >= 4 && x <= 21 && y >= 4 && y <= 21);
    const yard = (x: number, y: number) => x >= 27 && y >= 2 && y <= 14;
    plot(0, 0, T.cappellacci, (x, y) => {
      if (moat(x, y)) return h3(x, y, 1) < 0.5 ? 'water' : 'water2';
      if (x <= 25 && y <= 25) return x >= 4 && x <= 21 && y >= 4 && y <= 21 ? 'paveL' : 'kerb';
      if (yard(x, y)) return (x + y) % 2 ? 'aia' : 'paveL';
      return (x >= 27 ? y : x) % 3 === 0 ? 'soil' : h3(x, y, 7) < 0.6 ? 'boLeaf' : 'vine2';
    }, () => {
      // zamek: ceglany czworobok, biała balustrada, cztery wieże w rogach
      B(6, 19, 6, 19, 1, 10, (x, y, z) => {
        const e = x === 6 || x === 19 || y === 6 || y === 19, a = (x === 6 || x === 19 ? y : x) % 3;
        if (z === 10) return e ? 'stoneL' : (x + y) & 1 ? 'terra' : 'terra2';
        if (e && z === 1) return 'stoneS';
        return e && a === 1 && (z === 4 || z === 5 || z === 8) ? 'winD' : h3(x + y, z, 2) < 0.5 ? 'bolB' : 'bolB2';
      });
      for (const tx of [4, 17]) for (const ty of [4, 17]) {
        B(tx, tx + 4, ty, ty + 4, 1, 12, (x, y, z) => (z === 1 ? 'stoneS' : (x === tx + 2 || y === ty + 2) && (z === 6 || z === 10) ? 'winD' : h3(x + y, z, 3) < 0.5 ? 'bolB' : 'bolB2'));
        B(tx, tx + 4, ty, ty + 4, 13, 13, 'stoneL');
        B(tx + 1, tx + 3, ty + 1, ty + 3, 14, 15, (x, y) => (x === tx + 2 || y === ty + 2 ? 'winD' : 'bolB'));
        B(tx + 1, tx + 3, ty + 1, ty + 3, 16, 16, 'terra'); set(tx + 2, ty + 2, 17, 'terra2');
      }
      // brama i most przez fosę
      for (const y of [12, 13]) { for (let z = 1; z <= 3; z++) set(19, y, z, 'door'); for (let x = 20; x <= 25; x++) set(x, y, 0, 'wood'); }
      for (let x = 20; x <= 25; x += 5) for (const y of [11, 14]) set(x, y, 1, 'wood2');
      // dynie violina (podłużne, płowe) między liśćmi
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        if ((x <= 25 && y <= 25) || yard(x, y)) continue;
        const r = x >= 27 ? y : x, u = x >= 27 ? x : y;
        if (r % 3 === 1 && h3(x, y, 9) < 0.22) { set(x, y, 1, u % 2 ? 'boZuc' : 'boZuc2'); if (h3(x, y, 11) < 0.5) set(x, y, 2, 'boZuc'); }
      }
      // dom i stół sfogliny na podwórzu: sfoglia, rząd cappellacci, dynie na taczce
      palazzo({ x0: 27, x1: 33, y0: 3, y1: 9, h: 6, wall: 'bolO', trim: 'trimW', shut: 'shutG', R: 2, chim: 1 });
      B(36, 37, 3, 12, 1, 1, 'wood');
      B(36, 37, 3, 6, 2, 2, 'sfog');
      for (let y = 8; y <= 12; y++) for (const x of [36, 37]) set(x, y, 2, (x + y) % 2 ? 'boCap' : 'trimW');
      seed(83); person(35, 5, 1, 'cWhite'); person(35, 10, 1, 'cWhite'); person(38, 14, 1);
      B(34, 35, 12, 13, 1, 1, 'wood2'); B(34, 35, 12, 13, 2, 2, (x, y) => ((x + y) % 2 ? 'boZuc' : 'boZuc2')); set(34, 12, 3, 'boZuc');
      light({ x: 37, y: 8, z: 4, r: 10, c: WARM, p: 0.9 });
      for (const [x, y] of [[23, 23], [23, 2], [2, 23]]) light({ x, y, z: 3, r: 12, c: WHITE, p: 0.4 });
    });
  }

  /* ---------- ruch (współrzędne kafla głównego) ---------- */
  const WALK = [
    [44, 96 - 2, 98, 94, 3.4], [46, 26, 96, 26, 3], [60, 38, 60, 82, 2.8], [82, 82, 82, 38, 3.2], [96, 30, 96, 92, 3.6], [45, 44, 45, 80, 2.6],
    [114, 40, 114, 92, 3.2], [117, 92, 117, 40, 2.8], [46, 114, 100, 114, 3], [100, 116, 46, 116, 3.6], [101, 108, 101, 95, 2], [30, 79, 2, 79, 2.6],
  ];
  const PIGEONS = Array.from({ length: 18 }, (_, i) => [64 + ((h3(i, 5, 1) * 16) | 0), 50 + ((h3(i, 9, 2) * 20) | 0)]);
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u);
      o.push(x, y, 1, i % 3 ? M.pInk : M.jeans, x, y, 2, M[COATS[(i * 3) % COATS.length]], x, y, 3, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // rowery: studenci na ulicy pod portykiem i przez plac
    for (let i = 0; i < 3; i++) {
      const u = (t * (6 + i * 2) + i * 40) % 110, fwd = i !== 1;
      const x = i === 2 ? Math.round(fwd ? 44 + (u % 54) : 97 - (u % 54)) : i ? 118 : 115, y = i === 2 ? 90 : Math.round(fwd ? u - 6 : 100 - u);
      if (y >= (i === 2 ? 2 : 40) && y <= 94) o.push(x, y, 1, M.iron, x, y + 1, 1, M.iron, x, y, 2, M[COATS[i * 3 + 1]], x, y, 3, M.skin);
    }
    // gołębie na Crescentone
    const cp = t % 14, fly = cp < 3.2 ? cp / 3.2 : -1;
    PIGEONS.forEach(([x, y], i) => {
      if (fly >= 0) {
        const a = i * 0.9 + fly * 5, rr = (3 + (i % 4) * 1.6) * Math.sin(fly * Math.PI);
        o.push(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.6), 1 + Math.round(Math.sin(fly * Math.PI) * (5 + (i % 5) * 1.5)), ((t * 8 + i) | 0) % 2 ? M.pig2 : M.pig1);
      } else o.push(x, y, 1, ((t * 2 + i * 0.37) | 0) % 9 === 0 ? M.pig2 : M.pig1);
    });
    // jerzyki wokół wież
    for (let i = 0; i < 6; i++) {
      const a = t * (0.55 + i * 0.07) + i * 1.2, rr = 7 + (i % 3) * 3;
      const x = Math.round(25 + Math.cos(a) * rr), y = Math.round(23 + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 34 + (i % 4) * 5 + Math.round(Math.sin(t * 1.3 + i) * 2), M.pig1);
    }
    return o;
  }

  // ruch na działkach (współrzędne świata)
  function plotActors(t: number, o: number[]) {
    // Rimini: łódź pod żaglem i pływacy
    const rx = SLOT[2], ry = SLOT[0];
    const bu = (t * 1.6) % 52, bx = Math.round(bu < 26 ? 4 + bu : 56 - bu) ;
    for (let i = 0; i < 4; i++) o.push(rx + bx + i, ry + 3, 1, i === 0 || i === 3 ? M.boatW : M.boatB);
    for (let z = 2; z <= 5; z++) o.push(rx + bx + 2, ry + 3, z, z === 2 ? M.iron : M.boatW);
    o.push(rx + bx + 1, ry + 3, 3, M.boatW, rx + bx + 1, ry + 3, 4, M.boatW);
    for (let i = 0; i < 5; i++) { const x = rx + 5 + i * 7, y = ry + 6 + (i % 2), b = Math.sin(t * 2 + i) > 0 ? 1 : 0; o.push(x, y, b, M.skin); }
    // Zibello: pasma mgły suną znad Padu nad wałem i polem
    const zx = SLOT[0], zy = SLOT[2];
    for (let i = 0; i < 7; i++) {
      const y0 = Math.floor((t * (0.5 + (i % 3) * 0.15) + i * 9) % 46) - 5, x = 1 + i * 3, z = 5 + (i % 3);
      for (let k = 0; k < 5; k++) { const y = y0 + k; if (y >= 0 && y < 40) o.push(zx + x, zy + y, z, M.boFog); }
    }
    // Modena: cysterna z mlekiem jedzie drogą do caseificio
    const mx = SLOT[1], my = SLOT[2], u = (t * 2.2) % 70, fwd = u < 35, px = Math.round(fwd ? -2 + u : 68 - u), cab = fwd ? px + 3 : px;
    for (let i = 0; i < 4; i++) { const x = px + i; if (x < 0 || x > 39) continue; for (const y of [21, 22]) o.push(mx + x, my + y, 1, M.iron, mx + x, my + y, 2, x === cab ? M.cBlue : M.silo); }
  }

  buildGround(); buildPetronio(); buildAccursio(); buildNeptune(); buildTowers(); buildCity(); buildFood(); buildPeople();
  buildEmilia(); buildRimini(); buildZibello(); buildLanghirano(); buildFerrara();
  return { actors, plotActors };
}

export const BOLOGNA: City = {
  id: 'bologna', name: 'Bologna', label: 'BOLOGNA',
  lede: 'The board puts Piazza Maggiore in the middle, with the unfinished front of San Petronio, the Neptune fountain and the Two Towers. Under the porticoes are a salumeria and an old osteria in the Quadrilatero market streets, a sfoglina’s pasta workshop and a trattoria. Five plots surround it: a dairy and a vinegar attic between Modena and Reggio to the west, Rimini’s beach with a piadina kiosk to the south-east, a culatello house behind the Po levee at Zibello, the ham curing houses of Langhirano, and a pumpkin field under the castle of Ferrara.',
  alt: 'Isometric pixel-art model of Bologna: the basilica of San Petronio with a marble lower front and bare brick above, the crenellated brick town hall with a clock tower, the bronze Neptune fountain, the tall Asinelli tower and the leaning Garisenda, and red and ochre houses with long porticoes. In the market lane behind, a salumeria with hams and mortadella hanging under a green awning, fruit, vegetable and fish stalls, and an osteria with a sun sign. Under the southern portico, a pasta workshop with a yellow sheet of dough on the table, and trattoria tables in the street. Below ground, a hidden canal and a wine cellar. Next to it, a dairy farm with copper vats, a warehouse of cheese wheels stacked to the roof, cows in a pasture and a farmhouse attic full of vinegar barrels of shrinking size; and a beach with rows of coloured umbrellas, striped cabins, palms and a green-and-white piadina kiosk. In the far left corner, a river behind a grassy levee, poplars, a pig pen and a brick farmhouse where dark culatelli hang from the beams, with more hanging in a brick cellar cut open below. In the front corner, two low hills with vines and trees and a tall pale curing house with narrow windows, cut open to show three floors of hams on racks. In the back corner, a squat brick castle with four towers in a moat, rows of tan pumpkins, and a table with a yellow sheet of pasta and a row of filled cappellacci.',
  dishes: ['tortellini', 'tagliatelle-al-ragu', 'lasagne-alla-bolognese', 'mortadella-bologna', 'parmigiano-reggiano', 'aceto-balsamico-tradizionale', 'piadina-romagnola', 'culatello-di-zibello', 'prosciutto-di-parma', 'cappellacci-di-zucca'],
  sparkle: [51, 32, 13],
  // Tylko miejsca związane z jedzeniem. San Petronio, Palazzo d'Accursio, Neptun i wieże są scenografią: bez tagów, bez opisów.
  tags: [
    { id: 'salumeria', name: 'Salumeria · Quadrilatero', text: 'A cured-meat shop in the Quadrilatero, the old market streets beside Piazza Maggiore. Mortadella hangs next to the hams, and fresh tortellini sit on the counter.', dishes: ['mortadella-bologna', 'tortellini'], more: [
      ['Mortadella', 'Mortadella Bologna has been a PGI since 1998 (Regulation (EC) No 1549/98). Despite the name, the production area reaches well beyond Emilia-Romagna: six more regions and the province of Trento.'],
      ['Tortellini', 'On 7 December 1974 the Dotta Confraternita del Tortellino and the Accademia Italiana della Cucina deposited the filling recipe with a notary: pork loin, prosciutto, mortadella, Parmigiano Reggiano, egg and nutmeg. It is served in capon broth.']],
      src: [['Consorzio Mortadella Bologna', 'https://mortadellabologna.com/en/mortadella-bologna/'], ['Emilia-Romagna Tourism: PGI Mortadella Bologna', 'https://emiliaromagnaturismo.it/en/food-valley/pgi-mortadella-bologna'], ['Dotta Confraternita del Tortellino', 'https://www.confraternitadeltortellino.it/en/the-registered-recipe/']] },
    { id: 'osteria', name: 'Osteria del Sole', text: 'An osteria that has poured wine since 1465. It has no kitchen: you buy a drink and bring your own food, often from the shops in the next street.', more: [
      ['The rule', 'The house sells only drinks. Food comes from outside: salumi, bread and cheese from the Quadrilatero.']],
      src: [['Gambero Rosso International', 'https://www.gamberorossointernational.com/?p=542128'], ['Bologna Welcome', 'https://www.bolognawelcome.com/en/clubs/typical-bolognese-tavern/osteria-del-sole-en']] },
    { id: 'sfoglina', name: 'Sfoglina · pasta workshop', text: 'A sfoglina rolls egg dough by hand into a thin yellow sheet, the sfoglia, and cuts it into tagliatelle or folds it into tortellini.', dishes: ['tortellini', 'tagliatelle-al-ragu'], more: [
      ['The golden measure', 'In 1972 a notarial deed fixed the width of a Bologna tagliatella: 8 mm once cooked, about one part in 12,270 of the height of the Asinelli tower. A gold sample is kept by the Chamber of Commerce.']],
      src: [['Bologna Chamber of Commerce (2023)', 'https://www.bo.camcom.gov.it/sites/default/files/comunicazione/comunicati/2023/CameradiCommercioBologna17022023.pdf']] },
    { id: 'trattoria', name: 'Trattoria', text: 'A trattoria with tables in the street under the portico, and wine in the vaulted cellar below. On the menu: tagliatelle al ragù and lasagne alla bolognese.', dishes: ['tagliatelle-al-ragu', 'lasagne-alla-bolognese'], more: [
      ['The width', 'Cooked tagliatelle should be 8 mm wide: the golden measure deposited in Bologna in 1972.']],
      src: [['Bologna Chamber of Commerce (2023)', 'https://www.bo.camcom.gov.it/sites/default/files/comunicazione/comunicati/2023/CameradiCommercioBologna17022023.pdf']] },
    { id: 'parmigiano', name: 'Between Modena and Reggio · Parmigiano Reggiano', text: 'A dairy with bell-shaped copper vats, cows in the pasture and a warehouse where the wheels mature on shelves up to the roof.', dishes: ['parmigiano-reggiano'], more: [
      ['The vats', 'The milk curdles in bell-shaped copper vats. Each vat makes at most two wheels.'],
      ['The wheel', 'A wheel weighs about 40 kg on average, and at least 30 kg by the rules.'],
      ['The wait', 'At least 12 months in the area of origin. At 12 months an expert taps every wheel with a hammer to find cracks and holes.'],
      ['The label', 'A PDO since 1996. The area covers Parma, Reggio Emilia, Modena, Mantua south of the Po and Bologna west of the Reno.']],
      src: [['Regulation (EC) 1107/96', 'https://eur-lex.europa.eu/eli/reg/1996/1107/oj/eng'], ['Consorzio: product specification', 'https://backend.parmigianoreggiano.com/uploads/disciplinare_PR_EN_clean_02072025_55f8b10686.pdf'], ['Consorzio: FAQ', 'https://parmigianoreggiano.com/faq']] },
    { id: 'acetaia', name: 'Acetaia · balsamic vinegar', text: 'Barrels in a farmhouse attic. Traditional balsamic vinegar of Modena ages here in a battery of barrels, each smaller than the last.', dishes: ['aceto-balsamico-tradizionale'], more: [
      ['The battery', 'At least three barrels, often five to twelve, of different woods: oak, chestnut, cherry, juniper, ash and mulberry.'],
      ['How long', 'At least 12 years before it can be bottled.'],
      ['Why the attic', 'Families keep their batteries under the roof, where summers are hot and winters cold.'],
      ['The label', 'A PDO since 2000. It is made only in the province of Modena.']],
      src: [['Regulation (EC) 813/2000', 'https://eur-lex.europa.eu/eli/reg/2000/813/oj/eng'], ['Consorzio: the product', 'https://www.balsamicotradizionale.it/en/the-product/'], ['Falstaff', 'https://www.falstaff.com/en/news/seven-things-to-know-about-traditional-balsamic-vinegar'], ['Saveur', 'https://www.saveur.com/food/balsamic-vinegar-italy-black-gold']] },
    { id: 'piadina', name: 'Rimini · piadina', text: 'A striped kiosk on the seafront, cooking piadina: a flatbread from Romagna, folded around ham, cheese or greens. It is thin here and thicker around Forlì and Ravenna.', dishes: ['piadina-romagnola'], more: [
      ['The label', 'Piadina Romagnola, or Piada Romagnola, has been a PGI since 2014 (Regulation (EU) No 1174/2014). It may only be made in Romagna, by hand or industrially.']],
      src: [['Emilia-Romagna Tourism: Piadina', 'https://emiliaromagnaturismo.it/en/food-valley/pgi-piadina-romagnola'], ['Regulation (EU) 1174/2014', 'https://eur-lex.europa.eu/eli/reg_impl/2014/1174/oj/eng'], ['ANSA (2014)', 'https://www.ansa.it/english/news/2014/11/04/romagnas-piadina-stretches-italys-quality-food-lead_0182f639-8c97-4e43-a583-f244b7fcfe8c.html']] },
    { id: 'culatello', name: 'Zibello · culatello', text: 'A brick farmhouse behind the Po levee. Culatello is the best part of the pork thigh, packed into a pig’s bladder, tied with string and hung to age. The cut edge of the plot shows the cellar below.', dishes: ['culatello-di-zibello'], more: [
      ['The cut', 'The most prized part of the thigh of an adult pig goes into the pig’s bladder and is tied with string. After ageing the string hangs in a loose, irregular net.'],
      ['The season', 'Traditionally it is made in the cold months, from October to February. It ages for at least 10 months.'],
      ['The fog', 'The land by the Po is often wrapped in thick fog: cold, damp winters, then hot, sultry summers. In the cellar the culatello goes through both.'],
      ['The label', 'A PDO since 1996 (Regulation (EC) No 1263/96). It may be made in seven places in the province of Parma: Busseto, Colorno, Polesine Zibello, Roccabianca, San Secondo, Sissa Trecasali and Soragna.']],
      src: [['Wikipedia (it): Culatello di Zibello', 'https://it.wikipedia.org/wiki/Culatello_di_Zibello'], ['Visit Emilia-Romagna: PDO Culatello di Zibello', 'https://www.visitemiliaromagna.com/en/things-to-do/pdo-pgi-products/pdo-culatello-di-zibello']] },
    { id: 'prosciutto', name: 'Langhirano · Prosciutto di Parma', text: 'Langhirano, in the hills south of Parma, is the capital of Prosciutto di Parma. The curing house on the plot is cut open: hams hang on racks, floor after floor.', dishes: ['prosciutto-di-parma'], more: [
      ['Two ingredients', 'Pork and sea salt. No colourings and no preservatives such as nitrites or nitrates.'],
      ['The area', 'Hams are cured only in the province of Parma, at least 5 km south of the Via Emilia and no higher than 900 m, between the river Enza in the east and the Stirone stream in the west.'],
      ['The crown', 'Only a ham that bears the five-point Ducal Crown, branded at the end of ageing, may be called Parma Ham. A PDO since 1996.'],
      ['The museum', 'The Museo del Prosciutto di Parma is in Langhirano, in the former Foro Boario, a rural building of 1928. The Parma Ham Festival has been held since 1997.']],
      src: [['Consorzio del Prosciutto di Parma: territory', 'https://www.prosciuttodiparma.com/en/territory-and-culture/'], ['Consorzio del Prosciutto di Parma: preparation', 'https://www.prosciuttodiparma.com/en/preparation-of-parma-ham/'], ['Visit Emilia-Romagna: PDO Prosciutto di Parma', 'https://www.visitemiliaromagna.com/en/things-to-do/pdo-pgi-products/pdo-prosciutto-di-parma']] },
    { id: 'cappellacci', name: 'Ferrara · cappellacci di zucca', text: 'A pumpkin field beside the moated Este castle. At the table a sfoglina folds cappellacci: squares of egg pasta filled with baked pumpkin, grated grana, nutmeg and salt.', dishes: ['cappellacci-di-zucca'], more: [
      ['The pumpkin', 'Traditionally zucca violina, baked in the oven before it goes into the filling.'],
      ['The name', 'Cappellaccio, caplàz in the Ferrara dialect, comes from the peasants’ straw hat that the shape recalls. Closed, each one is 4 to 7 cm across.'],
      ['1584', 'The first written record is in the recipe book of Giovan Battista Rossetti, steward of the Este court under Duke Alfonso II. He called them tortelli di zucca, with butter.'],
      ['On the plate', 'Ferrara prefers meat ragù. The other classic is melted butter and sage with grated grana.'],
      ['The label', 'A PGI since 2016. The production area is the province of Ferrara.']],
      src: [['PGI specification', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/b%252Fe%252Fc%252FD.b3bba3f3d7d635975c47/P/BLOB%3AID%3D3348/E/pdf?mode=download'], ['Wikipedia (it): Cappellacci di zucca', 'https://it.wikipedia.org/wiki/Cappellacci_di_zucca']] },
  ],
  build,
};
