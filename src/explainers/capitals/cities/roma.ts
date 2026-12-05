// Rzym nad Tybrem. Osie jak w innych miastach: x rośnie na południe, y na zachód; widz stoi na południowym zachodzie.
// Tyber płynie z północy na południe pasem y = 87..95, dwa pola poniżej ulic, między murami z trawertynu (muraglioni);
// na rzece Isola Tiberina i trzy mosty. Na wschodnim brzegu (w głąb planszy): Panteon z Piazza della Rotonda, Koloseum
// (od północy pełny mur zewnętrzny, od południa niższy pierścień, jak naprawdę), Campo de' Fiori z targiem, Getto
// z Portykiem Oktawii przy wyspie, a na południu Testaccio: Monte dei Cocci, hala targowa, dawna rzeźnia i piramida Cestiusza.
// Na zachodnim brzegu: kopuła św. Piotra na północy, Janikul i Trastevere z placem przy przednim rogu.
// Odbity jest tylko Panteon: portyk patrzy na południe (naprawdę na północ), żeby było go widać. Kierunki są orientacyjne.
// W przekroju od południa (x = N - 1) widać koryto Tybru i skorupy amfor, z których usypano Monte dei Cocci.
// Opisy mają tylko miejsca związane z jedzeniem; zabytki to scenografia bez tagów.
// Działki: (2, 0) Ariccia na południowym wschodzie (wiadukt, fraschetta z porchettą), (2, 1) Campagna Romana na południu
// (akwedukt, owce, szałas pasterza, pecorino).
import { COATS, M, h3 } from '../materials';
import { N, SAT, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

const RY0 = 87, RY1 = 95;
const river = (y: number) => y >= RY0 && y <= RY1;
const island = (x: number, y: number) => x >= 62 && x <= 79 && y >= 90 && y <= 92 && !((x === 62 || x === 79) && y !== 91);
/** mosty: pierwsze z trzech pól szerokości */
const BRIDGES = [36, 69, 92];
const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : Math.round(h * (0.5 + 0.5 * Math.cos(Math.PI * d))); };
/** Monte dei Cocci: od zachodu ścięty, bo u stóp stoi trattoria */
const cocci = (x: number, y: number) => (y > 54 || (x >= 101 && x <= 115 && y >= 47) ? 0 : bump(x, y, 113, 42, 15, 9));
/** Janikul */
const gian = (x: number, y: number) => (x < 31 || x > 53 || y < 100 ? 0 : bump(x, y, 42, 113, 11, 5));

function build(w: World): CityActors {
  const { T, tag, set, get, B, topZ, strata, light, bulb, seed, rnd, person, palazzo, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];

  const disc = (cx: number, cy: number, r: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x - cx, y - cy) <= r) for (let z = z0; z <= z1; z++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) set(x, y, z, k); }
  };
  const house = (x0: number, x1: number, y0: number, y1: number, h: number, wall: string, o: { shut?: string; R?: number; chim?: number; shops?: boolean; roof?: string[] } = {}) =>
    palazzo({ x0, x1, y0, y1, h, wall, trim: 'trimW', shut: o.shut ?? 'shutG', R: o.R ?? 2, chim: o.chim ?? 1, shops: o.shops, roof: o.roof });
  /** pinia: goły pień i płaski parasol */
  const pine = (x: number, y: number, z0 = 0, h = 6) => {
    for (let z = z0 + 1; z <= z0 + h; z++) set(x, y, z, 'trunk');
    disc(x, y, 2.3, z0 + h + 1, z0 + h + 1, (a, b) => (h3(a, b, 1) < 0.5 ? 'pine1' : 'pine2'));
    disc(x, y, 1.2, z0 + h + 2, z0 + h + 2, 'pine2');
  };
  /** platan przy bulwarze */
  const plane = (x: number, y: number) => {
    B(x, x, y, y, 1, 3, 'trunk');
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 4, h3(x + dx, y + dy, 4) < 0.5 ? 'tree1' : 'tree3');
    set(x, y, 5, 'tree2');
  };
  const lamp = (x: number, y: number) => { B(x, x, y, y, 1, 4, 'iron'); set(x, y, 5, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: 5, r: 14, c: WARM, p: 0.9 }); };
  const table = (x: number, y: number, top: Mat) => { set(x, y, 1, 'wood'); set(x, y, 2, top); };
  const crowd = (n: number, x0: number, x1: number, y0: number, y1: number) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + ((rnd() * (x1 - x0 + 1)) | 0), y = y0 + ((rnd() * (y1 - y0 + 1)) | 0);
      if (get(x, y, 0) && !get(x, y, 1) && !get(x, y, 2) && !get(x + 1, y, 1) && !get(x, y + 1, 1) && !get(x - 1, y, 1) && !get(x, y - 1, 1)) person(x, y, 1);
    }
  };

  /* ---------- bruk, Tyber w murach, wyspa i mosty ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (river(y) && !island(x, y)) {
        for (let z = -2; z >= ZMIN; z--) { const k = h3(x, y, z); set(x, y, z, z === -2 ? (k < 0.55 ? 'tev1' : 'tev2') : z >= -6 ? (k < 0.5 ? 'sand' : 'sand2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2'); }
        continue;
      }
      const k = h3(x >> 1, y >> 1, 5);
      let m: Mat = k < 0.4 ? 'cobble' : k < 0.75 ? 'bas1' : 'bas2';
      if (island(x, y)) m = 'trav';
      else if ((y >= RY0 - 3 && y < RY0) || (y > RY1 && y <= RY1 + 3)) m = y === RY0 - 1 || y === RY1 + 1 ? 'trav' : (x + y) & 1 ? 'paveL' : 'side1';
      set(x, y, 0, m);
      strata(x, y);
      // muraglioni: trawertynowe mury nabrzeża i boki wyspy
      if (y === RY0 - 1 || y === RY1 + 1 || island(x, y)) for (let z = -1; z >= -2; z--) set(x, y, z, (x + z) % 4 === 0 ? 'stoneL' : 'trav');
    }
    for (const b of BRIDGES) for (let x = b; x <= b + 2; x++) for (let y = RY0; y <= RY1; y++) {
      if (island(x, y)) continue;
      const t = y - RY0;
      set(x, y, 0, x === b + 1 ? 'bas1' : 'trav'); set(x, y, -1, 'trav');
      if (t % 4 === 0) for (let z = -2; z >= -3; z--) set(x, y, z, 'stoneL');
    }
    // wyspa: dom z wieżą, drzewa na dziobach
    B(66, 75, 90, 92, 1, 4, (x, y, z) => (z === 4 ? 'trimW' : (y === 92 || x === 75) && x % 3 === 1 && z >= 2 ? 'winL' : 'napO'));
    B(66, 75, 91, 91, 5, 5, (x) => (x & 1 ? 'terra' : 'terra2'));
    B(72, 73, 90, 91, 5, 8, (x, y, z) => (z === 8 ? 'terra' : 'cBrick'));
    plane(64, 91); plane(77, 91);
    // platany na bulwarach (lungotevere), bez tych, które zasłaniałyby Getto i plac na Trastevere
    for (let x = 4; x <= 116; x += 6) {
      if (x < 54 || x > 84) plane(x, 85);
      if (x >= 32 && (x < 52 || x > 102)) plane(x, 97);
    }
  }

  /* ---------- Panteon: rotunda z ołowianą kopułą i okiem, portyk z granitowymi kolumnami (odbity: patrzy na południe) ---------- */
  function buildPantheon() {
    const cx = 30, cy = 56, R = 11;
    for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
      const d = Math.hypot(x - cx, y - cy); if (d > R + 0.3) continue;
      for (let z = 1; z <= 12; z++) set(x, y, z, z === 5 || z === 9 || z === 12 ? 'stoneL' : h3(x, y, z) < 0.5 ? 'pietraF' : 'levee');
      const top = 12 + Math.max(0, Math.round(Math.sqrt(Math.max(0, 1 - (d / (R - 0.5)) ** 2)) * 6.5));
      for (let z = 13; z <= top; z++) set(x, y, z, d <= 1.6 ? 'slit' : (x + y) & 1 ? 'domeL' : 'domeL2');
    }
    B(41, 43, 49, 63, 1, 12, (x, y, z) => (z === 12 ? 'stoneL' : 'pietraF'));
    B(43, 43, 55, 57, 1, 6, 'door');
    B(44, 49, 47, 65, 9, 9, 'trav');
    for (let y = 50; y <= 62; y++) set(49, y, 9, 'inscr');
    for (let k = 0; k <= 4; k++) B(44, 49, 47 + 2 * k, 65 - 2 * k, 10 + k, 10 + k, (x) => (x === 49 ? 'trav' : 'terra2'));
    for (let y = 48; y <= 64; y += 2) for (let z = 1; z <= 8; z++) set(49, y, z, z === 8 || z === 1 ? 'colS' : y % 4 === 0 ? 'gran2' : 'granR');
    for (const y of [48, 52, 60, 64]) B(46, 46, y, y, 1, 8, 'gran2');
    B(44, 50, 47, 65, 0, 0, 'trav');
    // Piazza della Rotonda: fontanna z obeliskiem, stoliki kawiarni
    for (let y = 44; y <= 68; y++) for (let x = 50; x <= 57; x++) set(x, y, 0, (x + y) % 5 === 0 ? 'cobble' : (x + y) & 1 ? 'gran1' : 'gran2');
    B(52, 56, 54, 58, 1, 1, (x, y) => (x === 52 || x === 56 || y === 54 || y === 58 ? 'trav' : 'water'));
    B(54, 54, 56, 56, 1, 3, 'trav'); B(54, 54, 56, 56, 4, 8, 'granR'); set(54, 56, 9, 'gold');
    seed(27);
    for (const [x, y] of [[52, 46], [55, 47], [52, 64], [55, 66]]) { table(x, y, 'awnW'); person(x, y + 1, 1); }
    for (const y of [46, 56, 66]) light({ x: 52, y, z: 3, r: 22, c: WHITE, p: 0.45 });
    light({ x: 34, y: 60, z: 20, r: 22, c: [0.95, 0.95, 1], p: 0.35 });
    lamp(57, 45); lamp(57, 67);
  }

  /* ---------- Koloseum: z tyłu (od północy) pełny mur z czterema kondygnacjami, z przodu niższy pierścień wewnętrzny ---------- */
  function buildColosseo() {
    const cx = 54, cy = 20, ax = 13, ay = 17;
    const wall = (z: number, ang: number, shell: boolean, cap: number): Mat => {
      const zz = (z - 1) % 5;
      if (!shell) return z === cap ? 'trav' : 'terrF2';
      if (z >= 16) return ang % 2 ? 'trav' : 'terrF';
      return zz === 4 ? 'stoneL' : zz >= 1 && zz <= 3 && ang % 2 === 0 ? 'arcade' : h3(ang, z, 3) < 0.6 ? 'trav' : 'terrF';
    };
    for (let y = cy - ay; y <= cy + ay; y++) for (let x = cx - ax; x <= cx + ax; x++) {
      const e = ((x - cx) / ax) ** 2 + ((y - cy) / ay) ** 2; if (e > 1) continue;
      const ang = Math.floor(((Math.atan2((y - cy) / ay, (x - cx) / ax) + Math.PI) / (2 * Math.PI)) * 48);
      if (e > 0.8) {
        // mur zewnętrzny ocalał od północy; na końcach ceglane przypory, które schodzą schodkami
        const over = x - (cx + 2), h = over <= 0 ? 17 : Math.max(0, 17 - over * 4);
        for (let z = 1; z <= h; z++) set(x, y, z, over > 0 ? (h3(x, y, z) < 0.5 ? 'cBrick' : 'cBrick2') : wall(z, ang, e > 0.9, 17));
      } else if (e > 0.6) {
        for (let z = 1; z <= 11; z++) set(x, y, z, wall(z, ang, e > 0.7, 11));
      } else if (e > 0.3) {
        const h = Math.round(1 + ((e - 0.3) / 0.3) * 8);
        for (let z = 1; z <= h; z++) set(x, y, z, z === h ? (ang % 6 === 0 ? 'cBrick2' : 'terrF') : 'terrF2');
      } else {
        set(x, y, 0, 'sand2');
        if (x % 3 === 0 && e < 0.26) set(x, y, 1, h3(x, y, 2) < 0.5 ? 'cBrick' : 'cBrick2');
      }
    }
    for (const [x, y] of [[70, 12], [70, 28], [60, 40], [46, 40]]) light({ x, y, z: 3, r: 26, c: [1, 0.85, 0.6], p: 0.5 });
    // Palatyn i Circus Maximus: ceglane ruiny wśród pinii, dalej długa trawiasta niecka
    seed(64);
    for (const [x, y, h] of [[71, 6, 5], [71, 10, 3], [74, 8, 6], [72, 30, 4], [75, 33, 3], [70, 34, 5]]) B(x, x + 1, y, y + 2, 1, h, (a, b, z) => (h3(a, b, z) < 0.5 ? 'cBrick' : 'cBrick2'));
    for (let y = 2; y <= 38; y++) for (let x = 70; x <= 93; x++) {
      const e = ((x - 85) / 6) ** 2 + ((y - 20) / 17) ** 2;
      set(x, y, 0, e < 0.25 ? grass(x, y) : e < 1 ? (h3(x, y, 4) < 0.5 ? 'stubble' : 'levee') : grass(x, y));
    }
    for (const [x, y] of [[72, 15], [75, 22], [72, 26], [77, 4], [92, 6], [93, 34], [78, 36]]) pine(x, y);
  }

  /* ---------- św. Piotr: korpus z trawertynu i wielka kopuła (od tej strony widać apsydę, fasada patrzy na rzekę) ---------- */
  function buildSanPietro() {
    const X0 = 6, X1 = 30, Y0 = 101, Y1 = 118, H = 13, cx = 18, cy = 110;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1, a = (ex ? y - Y0 : x - X0) % 3;
      for (let z = 1; z <= H; z++) {
        let m: Mat = 'trav';
        if (ex || ey) m = z === H || z === H - 3 ? 'stoneL' : a === 0 ? 'colS' : (z >= 3 && z <= 6) || z === 8 ? (h3(x + y, z >> 1, 2) < 0.5 ? 'winL' : 'winD') : 'trav';
        set(x, y, z, m);
      }
      if (!ex && !ey) set(x, y, H + 1, (x + y) & 1 ? 'roofM' : 'roofM2');
    }
    const ribs = (x: number, y: number) => { const a = (Math.atan2(y - cy, x - cx) * 8) / Math.PI; return Math.abs(a - Math.round(a)) < 0.2; };
    disc(cx, cy, 7.5, H + 1, H + 7, (x, y, z) => (z === H + 7 || z === H + 1 ? 'stoneL' : Math.hypot(x - cx, y - cy) < 6.4 ? 'trav' : ribs(x, y) ? 'colS' : z >= H + 3 && z <= H + 5 ? 'winD' : 'trav'));
    for (let z = 21; z <= 29; z++) disc(cx, cy, 7.5 * Math.sqrt(1 - ((z - 20) / 10.5) ** 2), z, z, (x, y) => (ribs(x, y) ? 'domeRib' : (x + y + z) & 1 ? 'domeL' : 'domeL2'));
    disc(cx, cy, 1.5, 30, 32, (x, y, z) => (z === 32 ? 'domeL' : 'colS'));
    set(cx, cy, 33, 'gold');
    // dwie małe kopuły przy fasadzie
    for (const x of [10, 26]) { disc(x, 105, 2.5, H + 1, H + 3, 'trav'); disc(x, 105, 1.8, H + 4, H + 5, 'domeL'); set(x, 105, H + 6, 'domeL2'); }
    light({ x: 24, y: 119, z: 22, r: 30, c: [0.95, 0.95, 1], p: 0.45 }); light({ x: 32, y: 112, z: 4, r: 20, c: WHITE, p: 0.5 });
  }

  /* ---------- kamienice na wschodnim brzegu, Janikul ---------- */
  function buildCity() {
    seed(753);
    house(3, 16, 3, 20, 14, 'bolO'); house(3, 16, 24, 42, 12, 'genP', { shut: 'shutB' }); house(3, 16, 46, 66, 12, 'bolR');
    house(3, 15, 70, 82, 13, 'stO'); house(20, 36, 24, 40, 12, 'napO', { shut: 'shutB' }); house(20, 38, 70, 82, 11, 'genY');
    house(42, 54, 71, 82, 10, 'genP', { shops: true });
    house(86, 92, 58, 70, 5, 'bolY'); house(86, 92, 73, 82, 6, 'stP', { shut: 'shutB' });
    // ogród z pomarańczami i piniami między Campo a Testaccio (jak na Awentynie)
    for (let y = 40; y <= 55; y++) for (let x = 84; x <= 93; x++) set(x, y, 0, grass(x, y));
    for (const [x, y] of [[86, 42], [90, 46], [86, 50], [90, 54]]) { set(x, y, 1, 'trunk'); set(x, y, 2, 'tree2'); set(x + 1, y, 2, 'tree1'); set(x, y + 1, 2, 'cOrange'); set(x, y, 3, 'tree3'); }
    pine(92, 41); pine(85, 55);
    // Janikul: zielone wzgórze z piniami; od zachodu przekrój z ziemią
    for (let y = 100; y < N; y++) for (let x = 31; x <= 53; x++) {
      const g = gian(x, y); if (!g) { set(x, y, 0, grass(x, y)); continue; }
      for (let z = 1; z <= g; z++) set(x, y, z, z === g ? grass(x, y) : h3(x, y, z) < 0.5 ? 'soil' : 'soil2');
    }
    for (const [x, y] of [[38, 108], [44, 106], [47, 113], [39, 116], [50, 104]]) pine(x, y, gian(x, y), 5);
    for (const [x, y] of [[60, 85], [84, 84], [34, 86], [94, 98], [38, 98], [100, 86], [20, 44], [18, 68], [62, 68]]) lamp(x, y);
  }

  /* ---------- Campo de' Fiori: targ pod białymi parasolami, norcineria i pasticceria w kamienicy od północy ---------- */
  function buildCampo() {
    house(59, 66, 42, 66, 8, 'genY');
    for (let y = 42; y <= 66; y++) for (let x = 67; x <= 82; x++) set(x, y, 0, (x + y) % 4 === 0 ? 'bas2' : 'cobble');
    tag(T.pasticceria);
    for (let y = 43; y <= 48; y++) { for (let z = 1; z <= 3; z++) set(66, y, z, y === 46 ? 'door' : 'shop'); set(66, y, 4, y & 1 ? 'cPink' : 'trimW'); set(67, y, 5, y & 1 ? 'cPink' : 'awnW'); }
    // taca z maritozzi: bułka i bita śmietana na przemian
    for (let y = 43; y <= 45; y++) { set(68, y, 1, 'wood2'); set(68, y, 2, y & 1 ? 'pand' : 'heron'); set(69, y, 1, 'wood2'); set(69, y, 2, y & 1 ? 'heron' : 'pand'); }
    seed(88); person(68, 47, 1, 'cWhite'); person(70, 48, 1);
    light({ x: 68, y: 46, z: 3, r: 9, c: WARM, p: 0.95 });
    tag(T.campo);
    for (let y = 50; y <= 56; y++) { for (let z = 1; z <= 3; z++) set(66, y, z, y === 53 ? 'door' : 'shop'); set(66, y, 4, y & 1 ? 'wineR' : 'gold'); set(67, y, 5, y & 1 ? 'awnR' : 'awnW'); }
    for (const y of [50, 52, 55]) { set(67, y, 4, 'rope'); set(67, y, 3, 'prosc'); set(67, y, 2, 'prosc'); }
    B(68, 68, 54, 56, 1, 1, 'wood'); for (const y of [54, 56]) set(68, y, 2, 'parmI');
    light({ x: 68, y: 53, z: 3, r: 9, c: WARM, p: 0.95 });
    // stragany: karczochy, cykoria, pomidory, cytrusy
    const crops = [['carc', 'cGreen'], ['tomR', 'carc'], ['cGreen', 'cYel'], ['carc', 'cOrange'], ['cPurple', 'cGreen']];
    [[72, 44], [72, 51], [77, 47], [77, 55], [72, 59]].forEach(([x0, y0], i) => {
      B(x0, x0 + 2, y0, y0 + 3, 1, 1, 'wood'); B(x0, x0 + 2, y0, y0 + 3, 2, 2, (x, y) => crops[i][(x + y) & 1]);
      B(x0 + 1, x0 + 1, y0 + 1, y0 + 1, 3, 4, 'iron'); B(x0, x0 + 2, y0, y0 + 3, 5, 5, 'awnW');
    });
    seed(16); for (const [x, y] of [[75, 45], [75, 53], [80, 49], [80, 57], [75, 61], [70, 57], [79, 63]]) person(x, y, 1);
    tag(0);
    // pomnik na środku placu: zakapturzona postać z brązu
    B(80, 81, 52, 53, 1, 3, 'trav'); B(80, 80, 52, 52, 4, 7, 'bronze'); set(80, 53, 5, 'bronze');
    light({ x: 76, y: 54, z: 5, r: 16, c: WARM, p: 0.7 });
  }

  /* ---------- Getto: Portyk Oktawii i trattoria z karczochami przy bulwarze ---------- */
  function buildGhetto() {
    house(64, 80, 68, 80, 9, 'stO', { shut: 'shutB' });
    // Portyk Oktawii: kolumny i fronton, w środku ceglany łuk (średniowieczna łata)
    for (const x of [56, 58, 60, 62]) B(x, x, 80, 80, 1, 8, (a, b, z) => (z === 8 ? 'colS2' : 'colS'));
    B(56, 62, 77, 80, 9, 9, 'trav');
    for (let k = 0; k <= 2; k++) B(56 + k * 1.5, 62 - k * 1.5, 77, 80, 10 + k, 10 + k, (x, y) => (y === 80 ? 'trav' : 'terra2'));
    B(56, 62, 77, 77, 1, 8, (x, y, z) => (x >= 58 && x <= 60 && z <= 6 && !(z === 6 && x !== 59) ? 0 : h3(x, y, z) < 0.5 ? 'cBrick' : 'cBrick2'));
    B(56, 62, 76, 81, 0, 0, 'trav');
    tag(T.ghetto);
    for (let x = 66; x <= 78; x++) { for (let z = 1; z <= 3; z++) set(x, 80, z, x % 4 === 2 ? 'door' : 'hutIn'); set(x, 80, 4, x & 1 ? 'awnG' : 'gold'); }
    // stoliki ze smażonymi karczochami, skrzynki surowych przy wejściu
    seed(5);
    for (const x of [66, 70, 74, 78]) { table(x, 82, 'carcF'); person(x + 1, 82, 1); if (x % 8 === 2) person(x - 1, 82, 1); }
    for (const [x, y] of [[80, 81], [81, 81], [81, 82]]) { set(x, y, 1, 'wood2'); set(x, y, 2, 'carc'); }
    person(72, 81, 1, 'cWhite');
    light({ x: 72, y: 82, z: 3, r: 12, c: WARM, p: 0.95 });
    tag(0);
    light({ x: 59, y: 83, z: 3, r: 14, c: WHITE, p: 0.5 });
  }

  /* ---------- Testaccio: Monte dei Cocci, trattoria u stóp, hala targowa, dawna rzeźnia; obok piramida i mur Aureliana ---------- */
  function buildTestaccio() {
    tag(T.testaccio);
    const sherd = (x: number, y: number, z: number): Mat => { const k = h3(x, y, z); return k < 0.12 ? 'pInk' : k < 0.5 ? 'cocci1' : k < 0.85 ? 'cocci2' : 'terra2'; };
    for (let y = 26; y <= 54; y++) for (let x = 97; x < N; x++) {
      const h = cocci(x, y); if (!h) continue;
      for (let z = 1; z <= h; z++) set(x, y, z, z === h && x < N - 1 && h3(x, y, 9) < 0.7 ? (h3(x, y, 8) < 0.5 ? 'scrub1' : 'scrub2') : sherd(x, y, z));
    }
    house(102, 114, 48, 54, 5, 'bolR', { chim: 2 });
    for (let x = 103; x <= 113; x++) { for (let z = 1; z <= 3; z++) set(x, 54, z, x % 4 === 0 ? 'door' : 'hutIn'); set(x, 54, 4, 'wineR'); }
    seed(31);
    for (const [x, y] of [[104, 57], [108, 57], [112, 57], [106, 60], [110, 60]]) { table(x, y, (x + y) & 1 ? 'awnR' : 'awnW'); person(x, y + 1, 1); if (h3(x, y, 1) < 0.6) person(x + 1, y, 1); }
    person(107, 55, 1, 'cWhite');
    light({ x: 108, y: 57, z: 3, r: 13, c: WARM, p: 0.95 });
    // hala targowa: płaski dach na słupach, w środku stragany
    for (let y = 66; y <= 80; y++) for (let x = 98; x <= 107; x++) {
      const edge = x === 98 || x === 107 || y === 66 || y === 80, al = x === 98 || x === 107 ? y - 66 : x - 98;
      set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2');
      if (edge && al % 3 === 0) B(x, x, y, y, 1, 4, 'trimW');
      else if (!edge && x % 3 === 1 && y % 4 < 2) { set(x, y, 1, 'wood'); set(x, y, 2, ['tomR', 'cGreen', 'carc', 'cOrange'][(x + y) % 4]); }
      set(x, y, 5, edge ? 'trimW' : y % 4 === 0 ? 'glassR' : 'napW');
    }
    light({ x: 103, y: 73, z: 4, r: 12, c: WARM, p: 0.8 });
    // dawna rzeźnia: dwie długie hale z cegły i tufu, brama z łukiem
    for (const x0 of [110, 115]) for (let y = 62; y <= 82; y++) for (let x = x0; x <= x0 + 3; x++) {
      const edge = x === x0 || x === x0 + 3 || y === 62 || y === 82;
      for (let z = 1; z <= 4; z++) set(x, y, z, !edge ? 'tuff2' : z === 4 || (y - 62) % 5 === 0 ? 'cBrick' : z >= 2 && (y - 62) % 5 === 2 ? 'winD' : y === 82 && z <= 3 && x > x0 && x < x0 + 3 ? 'door' : 'tuff1');
      const k = Math.min(x - x0, x0 + 3 - x); for (let z = 5; z <= 5 + k; z++) set(x, y, z, (x + y) & 1 ? 'terra' : 'terra2');
    }
    tag(0);
    // piramida Cestiusza i kawałek muru Aureliana z bramą
    for (let z = 1; z <= 10; z++) { const i = Math.round((z - 1) * 0.6); B(98 + i, 109 - i, 8 + i, 19 - i, z, z, (x, y) => (h3(x, y, z) < 0.7 ? 'statW' : 'mar3')); }
    B(95, 96, 2, 38, 1, 5, (x, y, z) => (y >= 23 && y <= 25 && z <= 4 ? 0 : z === 5 && y % 2 ? 0 : h3(x, y, z) < 0.5 ? 'cBrick' : 'cBrick2'));
    for (const y of [21, 27]) disc(95.5, y, 1.6, 1, 8, (x, yy, z) => (z === 8 && (x + yy) % 2 ? 0 : h3(x, yy, z) < 0.5 ? 'cBrick' : 'cBrick2'));
    light({ x: 111, y: 14, z: 3, r: 18, c: WHITE, p: 0.5 });
    for (const [x, y] of [[100, 24], [116, 22], [112, 4]]) pine(x, y);
  }

  /* ---------- Trastevere: plac z fontanną, trattoria pod bluszczem, rosticceria z supplì ---------- */
  function buildTrastevere() {
    seed(1870);
    for (let y = 99; y < N; y++) for (let x = 54; x < N; x++) set(x, y, 0, (x * 3 + y) % 5 === 0 ? 'bas2' : 'cobble');
    house(54, 64, 100, 117, 9, 'bolO');
    house(104, 115, 100, 107, 7, 'genY', { shut: 'shutB' });
    // bluszcz na ścianie trattorii
    for (let y = 101; y <= 116; y++) for (let z = 5; z <= 9; z++) if (h3(y, z, 4) < 0.4 + (z - 5) * 0.08) set(64, y, z, h3(y, z, 5) < 0.5 ? 'vine1' : 'vine2');
    // fontanna na placu
    disc(86, 113, 3.2, 1, 1, (x, y) => (Math.hypot(x - 86, y - 113) > 2.3 ? 'trav' : 'water'));
    B(86, 86, 113, 113, 1, 3, 'trav'); disc(86, 113, 1.2, 4, 4, 'trav'); set(86, 113, 5, 'water');
    light({ x: 88, y: 115, z: 3, r: 12, c: WHITE, p: 0.6 });
    tag(T.trattoria);
    for (let y = 102; y <= 115; y++) { for (let z = 1; z <= 3; z++) set(64, y, z, y % 5 === 3 ? 'door' : 'hutIn'); set(64, y, 4, 'wineR'); }
    for (const [x, y] of [[66, 103], [66, 108], [66, 113], [69, 105], [69, 110], [69, 115]]) { table(x, y, (x + y) & 1 ? 'awnR' : 'awnW'); person(x, y - 1, 1); if (h3(x, y, 5) < 0.7) person(x, y + 1, 1); }
    person(67, 111, 1, 'cWhite');
    for (let y = 102; y <= 116; y += 2) bulb(67, y, 5);
    B(71, 71, 101, 101, 1, 5, 'iron'); B(71, 71, 117, 117, 1, 5, 'iron');
    light({ x: 68, y: 109, z: 3, r: 14, c: WARM, p: 0.95 });
    tag(T.suppli);
    for (let x = 105; x <= 114; x++) { for (let z = 1; z <= 3; z++) set(x, 107, z, x === 113 ? 'door' : z === 1 ? 'trimW' : 'shop'); set(x, 107, 4, 'pizzSign'); }
    B(106, 111, 108, 108, 1, 1, 'silo'); for (let x = 106; x <= 111; x++) if (x & 1) set(x, 108, 2, 'fari');
    person(108, 109, 1); person(110, 110, 1); person(109, 111, 1, 'cRed'); person(112, 109, 1);
    light({ x: 109, y: 109, z: 3, r: 10, c: WARM, p: 0.95 });
    tag(0);
    for (const [x, y] of [[100, 108], [78, 118], [96, 118], [116, 112]]) lamp(x, y);
  }

  function buildPeople() {
    seed(2026);
    crowd(40, 50, 58, 44, 68); crowd(18, 66, 102, 100, 118); crowd(30, 67, 83, 62, 67); crowd(40, 2, 118, 84, 86);
    crowd(20, 60, 78, 36, 41); crowd(24, 96, 118, 58, 84); crowd(14, 32, 118, 96, 98);
    // skutery zaparkowane przy bulwarze
    for (const x of [44, 46, 48, 96, 98]) { set(x, 84, 1, x % 4 ? 'cTeal' : 'cRed'); set(x, 84, 2, 'iron'); }
  }

  /* ---------- Ariccia: wiadukt nad zalesioną doliną, miasteczko z kopułą, fraschetta z porchettą (działka (2, 0), na południowy wschód) ---------- */
  // Lokalnie x na południe, y na zachód. Dolina biegnie ku widzowi (y = 14..24) i jest wcięta 5 pól w podstawę działki,
  // więc łuki wiaduktu widać od południa w całości. Miasteczko stoi na zachodnim brzegu, winnica na wschodnim.
  function buildAriccia() {
    const dep = (y: number) => (y < 14 || y > 24 ? 0 : y === 14 || y === 24 ? 1 : y === 15 || y === 23 ? 3 : 5);
    const road = (x: number) => x >= 17 && x <= 19;
    plot(2, 0, T.ariccia, (x, y) => (road(x) ? ((x + y) & 1 ? 'bas1' : 'bas2') : y >= 26 ? ((x + y) % 3 ? 'cobble' : 'paveL') : grass(x, y)), () => {
      for (let x = 0; x < 40; x++) for (let y = 14; y <= 24; y++) {
        const d = dep(y);
        for (let z = 0; z > -d; z--) set(x, y, z, 0);
        set(x, y, -d, d === 5 ? (y === 19 ? 'water' : h3(x, y, 2) < 0.5 ? 'grass2' : 'scrub1') : h3(x, y, 3) < 0.5 ? 'tuff2' : 'scrub2');
        // las w dolinie; przed mostem polana, żeby było widać łuki
        if (d === 5 && y !== 19 && !(x >= 15 && x <= 27) && h3(x, y, 7) < 0.45) { set(x, y, -4, 'trunk'); set(x, y, -3, h3(x, y, 8) < 0.5 ? 'tree1' : 'tree2'); if (h3(x, y, 9) < 0.5) set(x, y, -2, 'tree3'); }
      }
      // wiadukt: jezdnia na poziomie miasta, pod nią wysokie łuki
      for (let x = 17; x <= 19; x++) for (let y = 13; y <= 25; y++) {
        set(x, y, 0, x === 18 ? 'bas1' : 'trav');
        for (let z = -1; z > -dep(y); z--) set(x, y, z, (y - 13) % 4 === 0 || z === -1 ? (h3(x, y, z) < 0.5 ? 'pietraF' : 'tuff2') : 0);
      }
      // wschodni brzeg: winnica w rzędach, dom, pinie
      for (let x = 2; x <= 14; x += 3) for (let y = 2; y <= 11; y++) { set(x, y, 0, 'soil'); set(x, y, 1, h3(x, y, 1) < 0.5 ? 'vine1' : 'vine2'); if (y % 4 === 0) set(x, y, 2, 'stake'); }
      house(24, 33, 2, 9, 5, 'stC', { chim: 1 });
      pine(23, 11); pine(37, 4); pine(36, 11);
      // kościół z kopułą nad miasteczkiem
      disc(8, 33, 4.3, 1, 7, (x, y, z) => (z === 7 ? 'stoneL' : (x + y) % 3 === 0 ? 'colS' : 'napW'));
      for (let z = 8; z <= 11; z++) disc(8, 33, 4.3 * Math.sqrt(1 - ((z - 7) / 5) ** 2), z, z, (x, y) => ((x + y + z) & 1 ? 'domeL' : 'domeL2'));
      set(8, 33, 12, 'colS'); set(8, 33, 13, 'gold');
      B(12, 12, 30, 36, 1, 5, (x, y, z) => (z === 5 ? 'stoneL' : y % 2 === 0 ? 'colS' : y === 33 && z <= 3 ? 'door' : 'napW'));
      house(21, 24, 27, 31, 6, 'stO', { R: 1, chim: 0 }); house(21, 24, 34, 38, 7, 'genP', { R: 1, chim: 0, shut: 'shutB' });
      // fraschetta: front od południa, na ladzie cała porchetta z przekrojem od strony widza
      palazzo({ x0: 27, x1: 35, y0: 29, y1: 37, h: 6, wall: 'napO', trim: 'trimW', shut: 'shutG', R: 2, chim: 1 });
      for (let y = 30; y <= 36; y++) { for (let z = 1; z <= 3; z++) set(35, y, z, y === 36 ? 'door' : 'hutIn'); set(35, y, 4, y & 1 ? 'gold' : 'wineR'); }
      B(36, 36, 30, 35, 1, 1, 'wood');
      B(36, 36, 30, 33, 2, 2, 'porch'); set(36, 34, 2, 'morta'); set(36, 35, 2, 'piadW');
      seed(567); person(37, 32, 1, 'cWhite');
      for (const [x, y] of [[38, 28], [39, 33], [38, 37]]) { table(x, y, (x + y) & 1 ? 'awnR' : 'awnW'); person(x, y + 1, 1); }
      B(36, 36, 38, 38, 1, 2, (x, y, z) => (z === 2 ? 'barr2' : 'barr1'));
      person(18, 18, 1); person(15, 27, 1); person(16, 31, 1);
      light({ x: 37, y: 33, z: 3, r: 11, c: WARM, p: 0.95 }); light({ x: 14, y: 33, z: 4, r: 12, c: WHITE, p: 0.5 });
    });
  }

  /* ---------- Campagna Romana: akwedukt, pinie, owce, szałas pasterza i sery (działka (2, 1), na południe) ---------- */
  // Akwedukt stoi z tyłu (x = 8..9) i jest niski, żeby nie zasłaniał przekroju głównego kafla.
  function buildCampagna() {
    const appia = (y: number) => y >= 30 && y <= 32;
    plot(2, 1, T.campagna, (x, y) => (appia(y) ? (h3(x, y, 1) < 0.2 ? 'grass2' : (x + y) & 1 ? 'bas1' : 'bas2') : h3(x >> 1, y >> 1, 6) < 0.3 ? (h3(x, y, 2) < 0.5 ? 'stubble' : 'scrub2') : grass(x, y)), () => {
      const stone = (x: number, y: number, z: number): Mat => { const k = h3(x, y, z); return k < 0.45 ? 'tuff2' : k < 0.8 ? 'pietraF' : 'cBrick'; };
      const ruin = [3, 1, 0, 0, 2, 5];
      for (let y = 0; y < 40; y++) for (let x = 8; x <= 9; x++) {
        const a = y % 4, top = y >= 22 && y <= 27 ? ruin[y - 22] : 9;
        for (let z = 1; z <= top; z++) if (a === 0 || z >= 7 || (z === 6 && a !== 2)) set(x, y, z, z === 9 ? 'cBrick2' : stone(x, y, z));
      }
      for (const [x, y] of [[12, 24], [11, 26], [13, 27]]) set(x, y, 1, 'tuff2');
      // Via Appia: bazaltowe płyty, pinie, okrągły grobowiec
      for (const x of [4, 14, 26, 36]) pine(x, 28, 0, 6);
      for (const x of [9, 20, 31]) pine(x, 35, 0, 5);
      disc(22, 37, 2.2, 1, 4, (x, y, z) => (z === 4 && (x + y) % 2 ? 0 : stone(x, y, z)));
      // szałas ze słomy, zagroda z jagniętami
      disc(31, 9, 3.2, 1, 2, 'stubble2'); disc(31, 9, 2.2, 3, 4, 'stubble'); disc(31, 9, 1, 5, 5, 'stubble2'); set(31, 12, 1, 'door');
      for (let x = 22; x <= 30; x++) for (const y of [15, 22]) { set(x, y, 1, 'wood'); if (x % 3 === 0) set(x, y, 2, 'wood2'); }
      for (let y = 15; y <= 22; y++) for (const x of [22, 30]) { set(x, y, 1, 'wood'); if (y % 3 === 0) set(x, y, 2, 'wood2'); }
      for (const [x, y] of [[24, 17], [26, 20], [28, 18], [25, 19], [28, 21]]) set(x, y, 1, 'heron');
      // wiata z serami i kocioł na ogniu
      for (const [x, y] of [[34, 3], [38, 3], [34, 8], [38, 8]]) B(x, x, y, y, 1, 4, 'wood2');
      B(33, 39, 2, 9, 5, 5, (x, y) => (y & 1 ? 'stubble' : 'stubble2'));
      B(35, 37, 4, 7, 1, 1, 'wood'); B(35, 37, 4, 7, 2, 2, (x, y) => ((x + y) & 1 ? 'parmI' : 'whey')); B(35, 37, 4, 4, 3, 3, 'parmI');
      set(33, 12, 1, 'fire'); B(33, 33, 12, 12, 2, 2, 'copper'); set(33, 12, 3, 'whey');
      seed(1107); person(34, 11, 1, 'cWhite'); person(16, 12, 1, 'cGrey'); set(17, 13, 1, 'pig2'); set(18, 13, 1, 'pig2');
      // stado
      const sheep = (x: number, y: number, dir: number) => {
        const [dx, dy] = dir ? [0, 1] : [1, 0];
        set(x, y, 1, 'heron'); set(x + dx, y + dy, 1, 'heron'); set(x, y, 2, 'heron'); set(x + 2 * dx, y + 2 * dy, 1, 'pInk');
      };
      for (const [x, y, d] of [[13, 4, 0], [17, 7, 1], [21, 3, 0], [14, 17, 1], [19, 19, 0], [12, 10, 0], [24, 10, 1], [18, 24, 0], [27, 25, 1]]) sheep(x, y, d);
      light({ x: 34, y: 11, z: 2, r: 9, c: [1, 0.7, 0.35], p: 0.9 });
    });
  }

  /* ---------- Amatrice: Monti della Laga, owce, guanciale w suszarni i sagra pod lampkami (działka (0, 0), na północny wschód) ---------- */
  // Lokalnie x na południe, y na zachód. Działka stoi najwyżej na ekranie: górna krawędź płótna ucina wszystko powyżej
  // z ≈ 21 + (x + y) / 2, dlatego góry są z tyłu (małe x) i przycięte clampem w H. Pośrodku hala z kamienną zagrodą,
  // od zachodu dom z suszarnią guanciale i chlewik, z przodu stoły sagry i kocioł, w rogu miasteczko z wieżą.
  function buildAmatrice() {
    const ridge = (y: number) => 11 + 3 * Math.exp(-(((y - 9) / 7) ** 2)) + 5 * Math.exp(-(((y - 29) / 6) ** 2));
    const H = (x: number, y: number) => {
      if (x > 9) return 0;
      const u = 1 - x / 10;
      return Math.max(0, Math.min(18 + ((x + y) >> 1), Math.round(1 + (ridge(y) - 1) * Math.pow(u, 1.1) + (h3(x >> 1, y >> 1, 7) - 0.5) * 3 * u)));
    };
    const road = (x: number, y: number) => (y === 22 || y === 23) && x >= 10;
    plot(0, 0, T.amatrice, (x, y) => (road(x, y) ? (h3(x, y, 2) < 0.3 ? 'stoneS' : 'aia') : x >= 27 && y >= 26 ? ((x + y) % 3 ? 'cobble' : 'paveL') : grass(x, y)), () => {
      // Monti della Laga: łąka, buki niżej, skała i śnieg na grzbiecie
      for (let y = 0; y < SAT; y++) for (let x = 0; x <= 9; x++) {
        const h = H(x, y);
        for (let z = 1; z <= h; z++) {
          const n = h3(x, y, z);
          set(x, y, z, z < h ? (n < 0.5 ? 'alp1' : 'alp2') : z >= 13 || (z >= 11 && h3(x, y, 11) > 0.5) ? (n < 0.6 ? 'snow' : 'snow2') : z >= 9 ? (n < 0.5 ? 'alp1' : 'alp2') : grass(x, y));
        }
      }
      seed(1639);
      for (let i = 0; i < 60; i++) {
        const x = 3 + ((rnd() * 9) | 0), y = 1 + ((rnd() * 38) | 0), z = topZ(x, y), m = get(x, y, z);
        if (z > 8 || road(x, y) || m === M.trunk || m === M.tree1 || m === M.tree2 || m === M.tree3) continue;
        set(x, y, z + 1, 'trunk'); set(x, y, z + 2, 'trunk');
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, z + 3, h3(x + dx, y, 3) < 0.5 ? 'tree3' : 'tree2');
        set(x, y, z + 4, 'tree3');
      }
      // stazzo: kamienna zagroda i szałas pasterza
      for (let x = 12; x <= 19; x++) for (let y = 3; y <= 13; y++) if ((x === 12 || x === 19 || y === 3 || y === 13) && !(x === 19 && (y === 7 || y === 8))) set(x, y, 1, h3(x, y, 1) < 0.5 ? 'wallS' : 'stoneS');
      B(13, 15, 15, 18, 1, 3, (x, y, z) => (x === 15 && y === 16 && z <= 2 ? 'door' : 'stoneG'));
      B(12, 16, 14, 19, 4, 4, (x, y) => ((x + y) & 1 ? 'slate' : 'slate2')); B(13, 15, 15, 18, 5, 5, 'slate2');
      const sheep = (x: number, y: number, dir: number) => {
        const [dx, dy] = dir ? [0, 1] : [1, 0];
        set(x, y, 1, 'heron'); set(x + dx, y + dy, 1, 'heron'); set(x, y, 2, 'heron'); set(x + 2 * dx, y + 2 * dy, 1, 'pInk');
      };
      for (const [x, y, d] of [[14, 5, 0], [16, 9, 1], [13, 9, 0], [17, 4, 1], [15, 11, 0], [21, 6, 1], [23, 10, 0], [11, 17, 0]]) sheep(x, y, d);
      // dom norcino: na piętrze otwarta suszarnia, guanciale wiszą na sznurach w zimnym górskim powietrzu
      B(12, 18, 26, 33, 1, 8, (x, y, z) => {
        const fx = x === 18, fy = y === 33;
        if (z <= 3) return fx && (y === 29 || y === 30) && z <= 2 ? 'door' : z === 2 && ((fx && (y === 27 || y === 32)) || (fy && (x === 14 || x === 16))) ? 'winL' : 'stoneG';
        if (z === 8 || z === 4) return 'stoneG';
        if ((fx && y > 26 && y < 33) || (fy && x > 12 && x < 18)) return (fx ? y : x) % 2 ? 'wood2' : 0;
        return fx || fy || x === 12 || y === 26 ? 'stoneG' : 0;
      });
      for (let y = 27; y <= 32; y++) for (const x of [14, 16]) { set(x, y, 7, 'rope'); if ((x + y) % 2) { set(x, y, 6, 'prosc'); set(x, y, 5, 'prosc'); } }
      for (let x = 13; x <= 17; x++) { set(x, 32, 7, 'rope'); if (x & 1) set(x, 32, 6, 'prosc'); }
      for (let i = 0; i < 3; i++) B(11 + i, 19 - i, 25, 34, 9 + i, 9 + i, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      set(13, 27, 12, 'chim'); set(13, 27, 13, 'chimT');
      light({ x: 19, y: 29.5, z: 2, r: 9, c: WARM, p: 0.85 });
      // chlewik za domem
      for (let x = 20; x <= 25; x++) for (const y of [34, 38]) set(x, y, 1, x % 2 ? 'wood' : 'wood2');
      for (let y = 34; y <= 38; y++) for (const x of [20, 25]) set(x, y, 1, 'wood');
      for (let x = 21; x <= 24; x++) for (let y = 35; y <= 37; y++) set(x, y, 0, h3(x, y, 1) < 0.5 ? 'mud' : 'mud2');
      set(22, 35, 1, 'pig1'); set(23, 35, 1, 'pig1'); set(22, 37, 1, 'pig2'); set(23, 37, 1, 'pig2'); set(24, 36, 1, 'pig1');
      // sagra: długie stoły pod sznurem lampek, kocioł z wodą na makaron i kuchnia polowa
      seed(1966);
      for (const x of [28, 33]) {
        for (let y = 5; y <= 17; y++) { set(x, y, 1, 'wood'); set(x, y, 2, y % 3 ? 'awnW' : 'awnR'); }
        for (let y = 6; y <= 16; y += 2) { if (h3(x, y, 9) < 0.55) person(x - 1, y, 1); if (h3(x, y, 8) < 0.45) person(x + 1, y + 1, 1); }
        for (const y of [4, 18]) B(x, x, y, y, 1, 4, 'wood2');
        for (let y = 4; y <= 18; y += 2) bulb(x, y, 4);
      }
      for (const [x, y] of [[24, 12], [24, 16]]) { set(x, y, 1, 'fire'); B(x - 1, x + 1, y - 1, y + 1, 2, 3, (a, b, z) => (Math.abs(a - x) + Math.abs(b - y) === 2 ? 0 : a === x && b === y && z === 3 ? 'water' : 'copper')); }
      B(22, 22, 9, 19, 1, 2, (x, y, z) => (z === 2 ? (y % 2 ? 'tomR' : 'awnW') : 'wood'));
      person(23, 14, 1, 'cWhite'); person(21, 11, 1, 'cWhite'); person(21, 17, 1, 'cWhite');
      for (const y of [12, 16]) light({ x: 24, y, z: 2, r: 8, c: [1, 0.7, 0.35], p: 0.9 });
      light({ x: 30, y: 11, z: 5, r: 16, c: WARM, p: 0.8 });
      // miasteczko: domy z kamienia i wieża miejska
      house(28, 33, 34, 39, 5, 'stC', { R: 1, chim: 1 }); house(34, 39, 33, 38, 6, 'stO', { R: 1, chim: 0 }); house(36, 39, 26, 30, 4, 'stY', { R: 1, chim: 1 });
      B(29, 30, 27, 28, 1, 15, (x, y, z) => (z >= 12 && z <= 13 && (x === 30 || y === 28) ? 'slit' : z === 15 ? 'stoneL' : 'stoneG'));
      B(29, 30, 27, 28, 16, 16, 'terra'); set(29, 27, 17, 'terra2'); set(30, 28, 17, 'terra');
      set(30, 28, 9, 'gold');
      person(33, 29, 1); person(31, 31, 1, 'cRed');
      lamp(33, 26); lamp(27, 31);
    });
  }

  /* ---------- Ladispoli: pola karczochów nad morzem, casale ze skrzynkami, stragan sagry, Torre Flavia (działka (1, 2), na zachód) ---------- */
  // Lokalnie x na południe, y na zachód. Działka stoi przed lewym bokiem kafla głównego, więc przy małym y wszystko jest niskie
  // (krzaki karczochów do z = 3). Wyższe rzeczy są z tyłu (casale przy małym x) albo przy morzu (duże y): pinie, stragan, wieża.
  function buildLadispoli() {
    const SEA = 35, path = (y: number) => y === 15 || y === 16;
    plot(1, 2, T.ladispoli, (x, y) => (y >= SEA ? 'sea1' : y >= 31 ? (h3(x, y, 1) < 0.5 ? 'sand' : 'sand2') : y === 30 ? (h3(x, y, 2) < 0.5 ? 'scrub1' : 'sand') : path(y) ? 'aia' : x >= 2 && x <= 37 && y >= 2 && y <= 28 ? 'soil' : grass(x, y)), () => {
      // morze: woda pole niżej, pod nią piasek
      for (let x = 0; x < SAT; x++) for (let y = SEA; y < SAT; y++) {
        const k = h3(x, y, 3);
        set(x, y, 0, 0); set(x, y, -1, y === SEA ? 'seaS' : k < 0.3 ? 'sea3' : k < 0.65 ? 'sea1' : 'sea2');
        for (let z = -2; z >= -6; z--) set(x, y, z, z >= -3 ? 'sea2' : h3(x, y, z) < 0.5 ? 'sand' : 'sand2');
      }
      // Torre Flavia: ruina wieży stojąca w wodzie
      B(8, 11, 36, 38, -1, 0, 'rock');
      B(9, 10, 36, 37, 1, 8, (x, y, z) => (z >= 6 && h3(x, y, z) < 0.45 ? 0 : z === 4 && x === 10 ? 'slit' : h3(x, y, z) < 0.5 ? 'tuff2' : 'stoneG'));
      B(9, 9, 37, 37, 9, 10, 'tuff2');
      // pola: rzędy srebrzystych krzaków, nad liśćmi fioletowe główki romanesco
      for (let x = 2; x <= 37; x++) for (let y = 2; y <= 28; y++) {
        if (path(y) || (y - 2) % 3 !== 0 || x % 2) continue;
        if (x <= 11 && y >= 17 && y <= 26) continue;
        set(x, y, 1, h3(x, y, 1) < 0.5 ? 'carcL' : 'carcL2');
        if (h3(x, y, 2) < 0.6) set(x, y + 1, 1, 'carcL2');
        if (h3(x, y, 3) < 0.55) { set(x, y, 2, 'carcL'); if (h3(x, y, 4) < 0.6) set(x, y, 3, 'carcV'); }
      }
      // casale ze skrzynkami zbioru
      house(3, 9, 18, 25, 6, 'stO', { R: 2, chim: 1 });
      for (const [x, y] of [[11, 18], [11, 20], [11, 22], [12, 19], [12, 21]]) { set(x, y, 1, 'wood'); set(x, y, 2, (x + y) & 1 ? 'carcV' : 'carcL'); }
      set(12, 23, 1, 'wood'); set(12, 23, 2, 'wood'); set(12, 23, 3, 'carcV');
      // ape z ładunkiem na drodze polnej
      B(22, 23, 15, 16, 1, 1, 'wood2'); B(22, 23, 15, 16, 2, 2, (x, y) => ((x + y) & 1 ? 'carcV' : 'carcL'));
      B(24, 24, 15, 16, 1, 2, 'cRed'); set(24, 15, 3, 'cRed'); set(24, 16, 3, 'winL');
      // zbieracze w rzędach
      seed(2002);
      for (const [x, y, c] of [[15, 7, 'cBlue'], [19, 10, 'cGrey'], [27, 4, 'cGreen'], [31, 13, 'cBlue'], [17, 22, 'cOrange'], [29, 25, 'cGrey']] as [number, number, string][]) person(x, y, 1, c);
      // wydmy z piniami
      for (const [x, y] of [[4, 31], [16, 32], [23, 31]]) pine(x, y, 0, 5);
      // stragan sagry: smażone karczochy pod zielono-białą markizą
      for (const [x, y] of [[29, 26], [35, 26], [29, 32], [35, 32]]) B(x, x, y, y, 1, 4, 'wood2');
      B(28, 36, 25, 33, 5, 5, (x, y) => ((y - 25) % 2 ? 'awnW' : 'awnG'));
      B(30, 34, 28, 31, 1, 1, 'wood'); B(30, 34, 28, 31, 2, 2, (x, y) => ((x + y) % 3 ? 'carcF' : 'carcV'));
      set(32, 27, 1, 'fire'); set(32, 27, 2, 'copper'); set(32, 27, 3, 'copper');
      person(33, 27, 1, 'cWhite'); person(31, 27, 1, 'cWhite');
      for (const [x, y] of [[37, 28], [37, 30], [36, 34], [33, 34], [30, 34], [27, 30]]) person(x, y, 1);
      for (let y = 26; y <= 32; y += 2) bulb(36, y, 4);
      light({ x: 32, y: 29, z: 3, r: 12, c: WARM, p: 0.95 });
      light({ x: 10, y: 22, z: 2, r: 8, c: WARM, p: 0.7 });
    });
  }

  /* ---------- ruch (współrzędne kafla głównego) ---------- */
  const WALK = [
    [6, 86, 116, 86, 3.2], [116, 84, 6, 84, 2.8], [51, 45, 51, 67, 2.6], [83, 44, 83, 66, 3], [70, 84, 70, 98, 2.4], [37, 84, 37, 98, 2.8],
    [72, 107, 102, 107, 3.2], [100, 117, 66, 117, 2.6], [68, 38, 68, 41, 1.5], [96, 60, 96, 84, 3], [58, 69, 58, 84, 2.4], [93, 96, 93, 86, 2.2],
  ];
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u);
      o.push(x, y, 1, i % 3 ? M.pInk : M.jeans, x, y, 2, M[COATS[(i * 3) % COATS.length]], x, y, 3, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // skutery na bulwarze po zachodniej stronie
    for (let i = 0; i < 2; i++) {
      const u = (t * (9 + i * 3) + i * 60) % 150, x = Math.round(i ? 134 - u : u - 15), dx = i ? -1 : 1;
      if (x >= 1 && x < N - 1) o.push(x, 98, 1, i ? M.cRed : M.cTeal, x + dx, 98, 1, M.iron, x, 98, 2, M[COATS[i * 4 + 2]], x, 98, 3, M.skin);
    }
    // wioślarska czwórka na Tybrze, wschodnim nurtem obok wyspy
    const bu = (t * 4) % 150, bx = Math.round(bu - 15);
    for (let i = 0; i < 6; i++) { const x = bx + i; if (x < 0 || x >= N || BRIDGES.some((b) => x >= b && x <= b + 2)) continue; o.push(x, 89, -1, M.boatW); if (i >= 1 && i <= 4) o.push(x, 89, 0, i & 1 ? M.cRed : M.skin); }
    // szpaki: chmara, która faluje nad rzeką
    const fx = 58 + 34 * Math.sin(t * 0.13), fy = 80 + 12 * Math.sin(t * 0.21 + 1), fz = 40 + 5 * Math.sin(t * 0.3);
    for (let i = 0; i < 24; i++) {
      const a = t * 0.9 + i * 0.7, b = t * 0.6 + i * 1.3, sp = 6 + 4 * Math.sin(t * 0.4 + i * 0.5);
      const x = Math.round(fx + Math.cos(a) * sp * (1 + (i % 5) / 4)), y = Math.round(fy + Math.sin(b) * sp), z = Math.round(fz + Math.sin(a + b) * 3);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, z, M.pInk);
    }
    return o;
  }
  // ruch na działkach (współrzędne świata)
  function plotActors(t: number, o: number[]) {
    // Campagna: owce, które przechodzą pod akweduktem, i pies za nimi
    const cx = SLOT[2], cy = SLOT[1];
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.7 + i * 5) % 44, s = u < 22 ? u : 44 - u, x = Math.round(3 + s), y = 24 + i + (i & 1), dx = u < 22 ? 1 : -1;
      o.push(cx + x, cy + y, 1, M.heron, cx + x - dx, cy + y, 1, M.heron, cx + x, cy + y, 2, M.heron, cx + x + dx, cy + y, 1, M.pInk);
    }
    // Ariccia: ktoś idzie przez wiadukt
    const ax = SLOT[2], ay = SLOT[0], u = (t * 1.4) % 40, y = Math.round(u < 20 ? 10 + u : 50 - u);
    o.push(ax + 18, ay + y, 1, M.jeans, ax + 18, ay + y, 2, M.cYel, ax + 18, ay + y, 3, M.skin);
  }

  buildGround(); buildPantheon(); buildColosseo(); buildSanPietro(); buildCity(); buildCampo(); buildGhetto(); buildTestaccio(); buildTrastevere(); buildPeople();
  buildAriccia(); buildCampagna(); buildAmatrice(); buildLadispoli();
  return { actors, plotActors };
}

export const ROMA: City = {
  id: 'roma', name: 'Roma', label: 'ROMA',
  lede: 'The board follows the Tiber, with the island and its bridges in the middle. On the east bank are the Pantheon, the Colosseum, the market on Campo de’ Fiori, the old Ghetto and Testaccio; on the west bank the dome of St Peter’s and a square in Trastevere. Four plots are built: the hill town of Ariccia to the south-east, sheep under an aqueduct in the Campagna Romana to the south, the mountain town of Amatrice to the north-east, where guanciale cures and the amatriciana comes from, and artichoke fields by the sea at Ladispoli to the west.',
  alt: 'Isometric pixel-art model of Rome: the green Tiber between pale stone embankments, with an island and three bridges. Behind it the round Pantheon with a grey dome and a columned porch, the Colosseum with its tall outer wall at the back and the lower ring in front, a market square with white umbrellas, an ancient portico with a trattoria beside it, a white pyramid by a brick wall, and a hill of pottery sherds with a trattoria at its foot, a market hall and brick sheds. On the near bank, the great dome of St Peter’s, a green hill with umbrella pines, and a Trastevere square with a fountain, ivy-covered houses, tables under strings of lights and a counter selling fried rice croquettes. Next to it, a hill town across a high bridge over a wooded valley, with a domed church and a tavern with a whole roast pig on the counter; and dry grassland with the arches of a ruined aqueduct, umbrella pines along a basalt road, a flock of sheep, a straw hut and a shelter with wheels of cheese; and, at the back, snowy mountains above a stone sheepfold, a stone house with pork cheeks hanging in an open loft, a pigsty, long tables under strings of lights beside steaming copper pots, and a small town with a bell tower; and, on the left, rows of silvery artichoke plants down to a sandy shore with umbrella pines, a farmhouse with crates of purple artichokes, a little red three-wheeler, a market stall frying artichokes under a green-and-white awning, and a ruined tower standing in the sea.',
  dishes: ['carbonara', 'cacio-e-pepe', 'amatriciana', 'carciofi-alla-giudia', 'saltimbocca', 'suppli', 'maritozzo', 'abbacchio', 'porchetta-di-ariccia', 'pecorino-romano'],
  sparkle: [18, 110, 33],
  // Tylko miejsca związane z jedzeniem. Panteon, Koloseum, św. Piotr, piramida i wyspa są scenografią: bez tagów, bez opisów.
  tags: [
    { id: 'trattoria', name: 'Trattoria · Trastevere', text: 'A trattoria with tables on a Trastevere square, under ivy and a string of lights. The menu starts with the Roman pastas, carbonara and amatriciana, and goes on to saltimbocca.', dishes: ['carbonara', 'amatriciana', 'saltimbocca'], more: [
      ['Amatriciana', 'The sauce is named after Amatrice, a mountain town in the north-east of Lazio. “Amatriciana tradizionale” has been a Traditional Speciality Guaranteed since 2020 (Implementing Regulation (EU) 2020/395).']],
      src: [['Regulation (EU) 2020/395', 'https://eur-lex.europa.eu/eli/reg_impl/2020/395/oj']] },
    { id: 'suppli', name: 'Rosticceria · supplì', text: 'A takeaway counter frying supplì: rice croquettes with tomato and a heart of mozzarella. Pull one apart and the cheese stretches into a string like a telephone cord, hence “supplì al telefono”.', dishes: ['suppli'],
      src: [['Wikipedia: Supplì', 'https://en.wikipedia.org/wiki/Suppl%C3%AC']] },
    { id: 'ghetto', name: 'Portico d’Ottavia · the Ghetto', text: 'Tables beside the ancient portico in the old Jewish quarter. The dish here is carciofi alla giudia: whole artichokes fried until the leaves open and turn crisp.', dishes: ['carciofi-alla-giudia'], more: [
      ['The artichoke', 'Carciofo Romanesco del Lazio has been a PGI since 2002 (Regulation (EC) No 2066/2002). It grows in the provinces of Viterbo, Rome and Latina.']],
      src: [['ARSIAL: Carciofo Romanesco del Lazio IGP', 'https://www.arsial.it/wp-content/uploads/2025/06/CarciofoRomanescodelLazioIGP.pdf'], ['Italia.it: the artichoke in Lazio', 'https://www.italia.it/en/lazio/things-to-do/artichoke']] },
    { id: 'campo', name: 'Campo de’ Fiori · market', text: 'A market square with stalls of artichokes and greens under white umbrellas. The norcineria on the corner hangs guanciale and stacks pecorino, the two ingredients the Roman pastas share.', dishes: ['cacio-e-pepe'] },
    { id: 'pasticceria', name: 'Pasticceria · maritozzi', text: 'A pastry shop with a tray of maritozzi: soft sweet buns, split open and filled with whipped cream.', dishes: ['maritozzo'], more: [
      ['Lent', 'A plainer maritozzo, with raisins and no cream, was the sweet Romans could eat during Lent. Giuseppe Gioachino Belli wrote about it in his 1833 sonnet “La Quaresima”.']],
      src: [['Turismo Roma: il maritozzo', 'https://www.turismoroma.it/en/page/il-maritozzo'], ['Gambero Rosso: maritozzi quaresimali', 'https://www.gamberorosso.it/notizie/rubriche/storie/maritozzi-quaresimalidolci-romani-digiuno/']] },
    { id: 'testaccio', name: 'Testaccio · Monte dei Cocci', text: 'A trattoria at the foot of Monte dei Cocci, next to the market hall and the brick sheds of the old slaughterhouse. This quarter is the home of the quinto quarto, Rome’s offal cooking.', dishes: ['abbacchio'], more: [
      ['The hill', 'Monte Testaccio is made of broken olive-oil amphorae, thrown away here in ancient times. The cut side of the board shows the sherds.'],
      ['The slaughterhouse', 'The city slaughterhouse was designed by Gioacchino Ersoch and built in 1888–91. Its workers were partly paid in offal, the “fifth quarter” of the animal.']],
      src: [['Britannica: Monte Testaccio', 'https://www.britannica.com/place/Monte-Testaccio'], ['Turismo Roma: Mattatoio', 'https://turismoroma.it/en/places/mattatoio'], ['Great Italian Chefs: quinto quarto', 'https://www.greatitalianchefs.com/features/quinto-quarto-inside-rome-offal-obsession-testaccio']] },
    { id: 'ariccia', name: 'Ariccia · porchetta', text: 'A hill town in the Castelli Romani, reached over a high bridge across a wooded valley. In the fraschetta a whole roast pig lies on the counter, sliced to order and eaten with bread and local wine.', dishes: ['porchetta-di-ariccia'], more: [
      ['The label', 'Porchetta di Ariccia has been a PGI since 2011 (Implementing Regulation (EU) No 567/2011). It may only be made within the town of Ariccia.']],
      src: [['Regulation (EU) 567/2011', 'https://eur-lex.europa.eu/eli/reg_impl/2011/567/oj/eng'], ['ARSIAL: Porchetta di Ariccia IGP', 'https://www.arsial.it/wp-content/uploads/2025/06/PorchettaAricciaIGP.pdf']] },
    { id: 'campagna', name: 'Campagna Romana · sheep', text: 'Sheep graze under the broken arches of an ancient aqueduct. Their milk becomes pecorino romano, and the milk-fed lambs are abbacchio.', dishes: ['pecorino-romano', 'abbacchio'], more: [
      ['The cheese', 'Pecorino Romano has been a PDO since 1996 (Regulation (EC) No 1107/96). Despite the name, the area covers all of Sardinia as well as Lazio and the province of Grosseto.'],
      ['The lamb', 'Abbacchio Romano has been a PGI since 2009 (Regulation (EC) No 507/2009): lambs born, raised and slaughtered in Lazio and fed on their mothers’ milk.']],
      src: [['Regulation (EC) 1030/2009 (Pecorino Romano)', 'https://eur-lex.europa.eu/eli/reg/2009/1030/oj/eng'], ['Regulation (EU) 1174/2012 (Abbacchio Romano)', 'https://www.legislation.gov.uk/eur/2012/1174']] },
    { id: 'ladispoli', name: 'Ladispoli · artichokes', text: 'Fields of carciofo romanesco on the coast west of Rome. The round heads are cut from late winter into spring and go to the city’s markets, and into carciofi alla giudia.', dishes: ['carciofi-alla-giudia'], more: [
      ['The label', 'Carciofo Romanesco del Lazio has been a PGI since 2002 (Regulation (EC) No 2066/2002). It grows in the provinces of Viterbo, Rome and Latina.'],
      ['The sagra', 'Every April Ladispoli holds a festival of the romanesco artichoke. The 2026 edition was the 73rd.']],
      src: [['ARSIAL: Carciofo Romanesco del Lazio IGP', 'https://www.arsial.it/wp-content/uploads/2025/06/CarciofoRomanescodelLazioIGP.pdf'], ['Viaggiando Italia: Sagra del carciofo romanesco 2025', 'https://viaggiando-italia.it/sagra-del-carciofo-romanesco-a-ladispoli-2025-ecco-le-date']] },
    { id: 'amatrice', name: 'Amatrice · guanciale', text: 'A mountain town under the Monti della Laga, in the north-east of Lazio. Sheep give the pecorino, and pork cheeks hang in the cold air to cure as guanciale: the two ingredients that, with tomato, make the sauce named after the town.', dishes: ['amatriciana'], more: [
      ['The town', 'Amatrice is in the province of Rieti. It belonged to Abruzzo until 1927.'],
      ['The recipe', 'Amatrice’s own recipe uses spaghetti, and no onion or garlic.'],
      ['The sagra', 'Every year at the end of August the town holds a festival of spaghetti all’amatriciana. It began in the mid-1960s.']],
      src: [['ARSIAL: Salsa all’amatriciana', 'https://www.arsial.it/app/uploads/Scheda-Salsa-Amatriciana-novembre-2017.pdf'], ['Regulation (EU) 2020/395', 'https://eur-lex.europa.eu/eli/reg_impl/2020/395/oj']] },
  ],
  build,
};
