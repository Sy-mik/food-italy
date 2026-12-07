// Bari od strony morza. Osie są obrócone o 180° względem pozostałych miast: +x to północ (Adriatyk), +y to wschód,
// więc widz stoi na północnym wschodzie, na wodzie (pole `north` obraca kompas). Brzeg jest prosty jak w Genui i Palermo.
// Kafel główny: Bari Vecchia jako półwysep wysunięty w morze (bazylika San Nicola za murem obronnym od północy, katedra
// z dzwonnicą, Castello Svevo od zachodu), od południa siatka Murattiano za bulwarem z palmami, od wschodu stary port
// z molo i Teatro Margherita na palach. Wszystko to scenografia bez tagów.
// Jedzenie stoi na wschodnim brzegu starego miasta, na zewnątrz i twarzą do widza (wnętrza wychodzą za ciemne):
// panificio z focaccią i taralli, friggitoria z panzerotti, stoły z orecchiette przed łukiem (wzór: Strada Arco Basso,
// która naprawdę leży po zachodniej stronie, przy zamku). Trattoria z tiellą stoi na lungomare przy molo.
// Działki według kierunków: Andria (1, 0) na zachodzie, Altamura (0, 0) na południowym zachodzie, Valle d'Itria (0, 2)
// na południowym wschodzie, Lecce (1, 2) na wschodzie (naprawdę też południowy wschód, 128°, ale dalej niż Valle d'Itria).
// Ograniczenia widoczności: południowo-zachodni róg kafla jest niski (ogród), żeby nie zasłaniać Altamury; Lecce trzyma się
// zasady z ≤ 13 + y, bo stoi przed wschodnią krawędzią kafla; Teatro Margherita jest niski, żeby nie zasłaniać trattorii.
import { COATS, M, h3 } from '../materials';
import { N, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
/** nabrzeże: od x = QUAY zaczyna się morze (poza starym miastem i molo) */
const QUAY = 61, MOLO = [61, 88, 100, 103], TEATRO = [63, 75, 106, 118];
/** stare miasto: prostokąt z zaokrąglonymi północnymi rogami */
function inOld(x: number, y: number) {
  if (x < 61 || x > 115 || y < 14 || y > 77) return false;
  if (x > 105 && y > 67 && Math.hypot(x - 105, y - 67) > 10) return false;
  if (x > 105 && y < 24 && Math.hypot(x - 105, y - 24) > 10) return false;
  return true;
}
const onMolo = (x: number, y: number) => x >= MOLO[0] && x <= MOLO[1] && y >= MOLO[2] && y <= MOLO[3];
const isSea = (x: number, y: number) => x >= QUAY && !inOld(x, y) && !onMolo(x, y);
/** Muraglia: pas muru z chodnikiem na koronie wzdłuż północnego brzegu starego miasta */
const rim = (x: number, y: number) => x >= 100 && inOld(x, y) && !inOld(x + 4, y);
const GARDEN = [2, 24, 2, 24];
const inGarden = (x: number, y: number) => x >= GARDEN[0] && x <= GARDEN[1] && y >= GARDEN[2] && y <= GARDEN[3];

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, seed, rnd, person, palazzo, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];
  const lime = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.6 ? 'baSt' : 'baSt2');

  /** dom: okna co 3 pola, piętra co 3; domyślnie płaski dach (tarasy starego miasta), `R` > 0 daje dachówkę */
  function casa(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall: Mat; z0?: number; shops?: boolean; shut?: Mat | null; R?: number; trim?: Mat; chim?: number }) {
    const lo = o.z0 ?? 0, top = lo + o.h, R = o.R ?? 0, trim = o.trim ?? 'trimW', shut = o.shut === undefined ? 'shutG' : o.shut;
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
        } else if (zw === top) m = R ? trim : h3(x, y, 9) < 0.5 ? 'baCh1' : 'baCh2';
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
  const disc = (cx: number, cy: number, r: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x - cx, y - cy) <= r) for (let z = z0; z <= z1; z++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) set(x, y, z, k); }
  };
  const tree = (x: number, y: number, z: number, big = false, leaf: [Mat, Mat, Mat] = ['tree1', 'tree3', 'tree2']) => {
    set(x, y, z + 1, 'trunk'); if (big) set(x, y, z + 2, 'trunk');
    const c = z + (big ? 3 : 2);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, c, h3(x + dx, y + dy, c) < 0.5 ? leaf[0] : leaf[1]);
    set(x, y, c + 1, leaf[2]);
  };
  const olive = (x: number, y: number, z = 0) => tree(x, y, z, false, ['olive1', 'olive2', 'olive1']);
  const palm = (x: number, y: number, z: number, h = 5) => {
    for (let k = 1; k <= h; k++) set(x, y, z + k, 'palmT');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + dx, y + dy, z + h + 1, 'palmL'); set(x + dx * 2, y + dy * 2, z + h, 'palmL2'); }
    set(x, y, z + h + 1, 'palmL2');
  };
  const lamp = (x: number, y: number, z: number) => { B(x, x, y, y, z + 1, z + 3, 'iron'); set(x, y, z + 4, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: z + 4, r: 13, c: WARM, p: 0.9 }); };
  /** latarnia lungomare: żeliwny słup z poprzeczką i trzema kloszami */
  const lampione = (x: number, y: number) => {
    B(x, x, y, y, 1, 5, 'iron'); B(x, x, y - 1, y + 1, 5, 5, 'iron');
    for (const dy of [-1, 0, 1]) set(x, y + dy, 6, 'globe');
    light({ x: x + 0.5, y: y + 0.5, z: 6, r: 15, c: WHITE, p: 0.9 });
  };
  /** łódź rybacka wzdłuż x, stoi na wodzie */
  const boat = (x: number, y: number, c: Mat) => { for (let i = 0; i < 4; i++) set(x + i, y, 0, i === 0 || i === 3 ? 'boatW' : c); set(x + 1, y, 1, 'boatW'); };
  const cow = (x: number, y: number, brown: boolean) => {
    set(x, y, 1, 'cowK'); set(x + 2, y, 1, 'cowK');
    for (let k = 0; k <= 2; k++) set(x + k, y, 2, brown ? 'cowB' : k === 1 ? 'cGrey' : 'cowW');
    set(x + 3, y, 2, brown ? 'cowB' : 'cowW'); set(x + 3, y, 3, 'bufH');
  };

  /* ---------- ziemia, bulwar, morze ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (isSea(x, y)) {
        const shore = !isSea(x - 1, y) || (y > 0 && !isSea(x, y - 1)) || (y < N - 1 && !isSea(x, y + 1));
        for (let z = -1; z >= ZMIN; z--) { const k = h3(x, y, z); set(x, y, z, z === -1 ? (shore ? (k < 0.6 ? 'seaS' : 'sea3') : k < 0.25 ? 'sea3' : k < 0.62 ? 'sea1' : 'sea2') : z >= -5 ? 'sea2' : z >= -8 ? (k < 0.5 ? 'sand' : 'sand2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2'); }
        continue;
      }
      const n = h3(x, y, 7);
      let top: Mat;
      if (onMolo(x, y)) top = lime(x, y, 0);
      else if (inOld(x, y)) top = (x - 61) % 7 === 0 || (y + 2) % 7 === 0 ? 'baCh2' : (x + y) & 1 ? 'baCh1' : 'baCh2';
      else if (x >= 52) top = (x + y) % 4 === 0 ? 'kerb' : 'paveL';
      else if (inGarden(x, y)) top = (x === 13 || y === 13) ? 'paveL' : grass(x, y);
      else top = n < 0.5 ? 'side1' : 'side2';
      set(x, y, 0, top);
      w.strata(x, y);
      if (rim(x, y)) {
        for (let z = 1; z <= 2; z++) set(x, y, z, lime(x, y, z));
        set(x, y, 3, (x + y) & 1 ? 'baCh1' : 'baCh2');
        if (!inOld(x + 1, y) && (x + y) % 2 === 0) set(x, y, 4, 'baSt');
      }
    }
  }

  /* ---------- Murattiano: siatka kamienic, ogród w rogu, bulwar z palmami ---------- */
  function buildMurat() {
    seed(1813);
    const walls = ['stC', 'stY', 'realW', 'stP', 'baWh', 'stC', 'stO'];
    const blocks = [[2, 24, 28, 50], [2, 24, 55, 77], [2, 24, 82, 117], [29, 50, 2, 24], [29, 50, 28, 50], [29, 50, 55, 77], [29, 41, 82, 117]];
    blocks.forEach(([x0, x1, y0, y1], i) => palazzo({ x0, x1, y0, y1, h: 11 + ((rnd() * 4) | 0), wall: walls[i % walls.length], trim: 'trimW', shops: true, shut: i % 2 ? 'shutG' : 'shutB', court: [x0 + 7, x1 - 7, y0 + 7, y1 - 7], R: 3, chim: 3 }));
    // ogród: fontanna na skrzyżowaniu alejek, drzewa i palmy
    disc(13, 13, 2.6, 1, 1, (x, y) => (Math.hypot(x - 13, y - 13) > 1.7 ? 'stoneL' : 'water'));
    set(13, 13, 2, 'stoneL');
    for (const [x, y] of [[5, 5], [5, 20], [20, 5], [20, 20], [8, 10], [18, 16], [9, 18], [17, 8]]) tree(x, y, 0, h3(x, y, 1) < 0.5);
    for (const [x, y] of [[4, 13], [22, 13]]) palm(x, y, 0, 4);
    lamp(11, 11, 0); lamp(15, 15, 0);
    // bulwar (Corso Vittorio Emanuele, dalej lungomare): palmy, latarnie, balustrada nad wodą
    for (let y = 6; y < N; y += 12) palm(55, y, 0);
    for (let y = 12; y < 76; y += 12) lamp(58, y, 0);
    for (let y = 80; y < N; y += 9) if (!(y >= 99 && y <= 104) && !(y >= 109 && y <= 115)) lampione(59, y);
    for (let y = 78; y < N; y++) if (y % 2 === 0 && !(y >= 100 && y <= 103) && !(y >= 110 && y <= 114)) set(60, y, 1, 'trimW');
  }

  /* ---------- Castello Svevo: mur z czterema basztami i wieża w środku ---------- */
  function buildCastle() {
    const tan = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.55 ? 'pietraF' : 'czCliff');
    const X0 = 63, X1 = 79, Y0 = 16, Y1 = 32;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const e = x === X0 || x === X1 || y === Y0 || y === Y1;
      for (let z = 1; z <= 7; z++) set(x, y, z, e && x === X1 && y >= 23 && y <= 25 && z <= 3 ? 'door' : e && z === 4 && (x + y) % 5 === 0 ? 'slit' : tan(x, y, z));
      if (e && (x + y) % 2 === 0) set(x, y, 8, 'pietraF');
    }
    for (const [cx, cy] of [[X0, Y0], [X0, Y1 - 3], [X1 - 3, Y0], [X1 - 3, Y1 - 3]]) {
      B(cx, cx + 3, cy, cy + 3, 1, 10, (x, y, z) => (z === 7 && (x + y) % 3 === 0 ? 'slit' : tan(x, y, z)));
      B(cx, cx + 3, cy, cy + 3, 11, 11, (x, y) => ((x === cx || x === cx + 3 || y === cy || y === cy + 3) && (x + y) % 2 === 0 ? 'pietraF' : 0));
    }
    B(68, 74, 21, 27, 8, 11, (x, y, z) => (z === 10 && (x === 74 || y === 27) && (x + y) % 2 ? 'slit' : tan(x, y, z)));
    B(68, 74, 21, 27, 12, 12, (x, y) => ((x === 68 || x === 74 || y === 21 || y === 27) && (x + y) % 2 === 0 ? 'pietraF' : 0));
    light({ x: 81, y: 24, z: 4, r: 12, c: WARM, p: 0.5 });
  }

  /* ---------- katedra San Sabino z dzwonnicą i bazylika San Nicola z dwiema wieżami ---------- */
  function church(X0: number, X1: number, Y0: number, Y1: number, nave: number, aisle: number) {
    const CY = (Y0 + Y1) / 2, n0 = Y0 + 3, n1 = Y1 - 3;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const inNave = y >= n0 && y <= n1, top = inNave ? nave : aisle, ex = x === X0 || x === X1, ey = y === Y0 || y === Y1;
      for (let z = 1; z <= top; z++) {
        let m: Mat = h3(x, y, z) < 0.7 ? 'baWh' : 'baSt';
        if (x === X1) {
          const c = Math.abs(y - CY);
          if (c <= 1 && z <= 4) m = 'door';
          else if (c <= 2 && z <= 5) m = 'trimW';
          else if (c >= 4 && c <= 5 && z <= 3 && c < CY - Y0) m = c === 4 ? 'door' : 'trimW';
          else if (Math.hypot(y - CY, z - (nave - 4)) <= 1.7) m = (y + z) % 2 ? 'sg1' : 'sg3';
          else if (z === top) m = 'trimW';
        } else if (ey && (x - X0) % 4 === 2 && z >= 3 && z <= 5) m = 'sg3';
        else if (z === top && (ex || ey)) m = 'trimW';
        set(x, y, z, m);
      }
      if (inNave) { const k = Math.min(y - n0, n1 - y); for (let z = nave + 1; z <= nave + 1 + k; z++) set(x, y, z, (x + z) & 1 ? 'roofM' : 'roofM2'); }
      else set(x, y, aisle + 1, 'roofM2');
    }
  }
  function buildChurches() {
    // katedra: fasada od północy, ośmioboczny bęben nad prezbiterium, wysoka dzwonnica
    church(64, 80, 47, 55, 12, 8);
    B(65, 70, 49, 53, 13, 17, (x, y, z) => ((x === 65 || x === 70 || y === 49 || y === 53) && z === 15 && (x + y) % 2 ? 'winD' : 'baWh'));
    for (let k = 0; k <= 2; k++) B(65 + k, 70 - k, 49 + k, 53 - k, 18 + k, 18 + k, 'roofM');
    for (let y = 43; y <= 46; y++) for (let x = 77; x <= 80; x++) for (let z = 1; z <= 23; z++) {
      const e = x === 77 || x === 80 || y === 43 || y === 46, mid = (x === 78 || x === 79) !== (y === 44 || y === 45);
      set(x, y, z, z >= 17 && z <= 20 && e && mid ? 0 : z === 23 || z === 15 || z === 8 ? 'trimW' : h3(x, y, z) < 0.7 ? 'baWh' : 'baSt');
    }
    B(78, 79, 44, 45, 24, 26, 'baWh'); B(78, 78, 44, 44, 27, 27, 'roofM');
    // bazylika: prosta trójdzielna fasada między dwiema niskimi wieżami, mur obronny przed nią
    church(96, 108, 41, 55, 14, 9);
    for (const y0 of [37, 56]) {
      B(104, 108, y0, y0 + 3, 1, 13, (x, y, z) => ((x === 108 || y === y0 + 3) && z >= 9 && z <= 11 && (x + y) % 3 === 0 ? 'slit' : z === 13 ? 'trimW' : h3(x, y, z) < 0.7 ? 'baWh' : 'baSt'));
    }
    light({ x: 110, y: 48, z: 6, r: 16, c: WHITE, p: 0.5 });
  }

  /* ---------- białe domy starego miasta ---------- */
  function buildOldTown() {
    seed(1087);
    const walls: Mat[] = ['baWh', 'stC', 'baWh', 'genC', 'baSt', 'napP', 'baWh'];
    const ok = (x0: number, x1: number, y0: number, y1: number) => [[x0, y0], [x0, y1], [x1, y0], [x1, y1]].every(([x, y]) => inOld(x, y) && !rim(x, y) && !rim(x + 1, y));
    const rows = (x0: number, x1: number, y0: number, y1: number, hMin: number, hMax: number) => {
      let x = x0;
      while (x <= x1 - 3) {
        const wx = Math.min(x1 - x, 4 + ((rnd() * 3) | 0));
        let y = y0;
        while (y <= y1 - 3) {
          const wy = Math.min(y1 - y, 3 + ((rnd() * 3) | 0));
          if (ok(x, x + wx, y, y + wy)) casa({ x0: x, x1: x + wx, y0: y, y1: y + wy, h: hMin + ((rnd() * (hMax - hMin + 1)) | 0), wall: walls[(rnd() * walls.length) | 0], chim: rnd() < 0.3 ? 1 : 0 });
          y += wy + 2;
        }
        x += wx + 2;
      }
    };
    rows(82, 94, 16, 39, 5, 8);   // za zamkiem
    rows(82, 94, 41, 57, 5, 7);   // między katedrą a bazyliką
    rows(96, 110, 16, 39, 5, 8);  // północny zachód
    rows(63, 75, 34, 45, 5, 7);   // między zamkiem a katedrą
    rows(98, 110, 61, 70, 4, 5);  // północny wschód: nisko, żeby nie zasłaniać stołów z orecchiette
    for (const [x, y] of [[80, 40], [97, 58], [80, 58]]) lamp(x, y, 0);
  }

  /* ---------- jedzenie na wschodnim brzegu starego miasta ---------- */
  function buildFood() {
    // panificio: okrągłe blachy focacci i kosze taralli na ladzie pod markizą, dym z pieca
    tag(T.panificio);
    seed(53);
    casa({ x0: 62, x1: 72, y0: 59, y1: 66, h: 7, wall: 'stY' });
    for (let x = 63; x <= 71; x++) for (let z = 1; z <= 3; z++) set(x, 66, z, z === 3 ? 'gold' : x === 67 ? 'door' : x === 70 || x === 71 ? (z === 1 ? 'fire' : 'celB') : 'shop');
    for (let x = 62; x <= 72; x++) set(x, 67, 5, x % 2 ? 'awnW' : 'awnG');
    B(62, 71, 69, 70, 1, 1, 'wood2');
    for (const x of [62, 65]) B(x, x + 1, 69, 70, 2, 2, (a, b) => ((a + b) % 2 ? 'baFoc' : a === x ? 'tomR' : 'baOlv'));
    B(68, 68, 69, 70, 2, 2, 'baFoc');
    B(70, 71, 69, 70, 2, 2, 'baTar'); set(70, 69, 3, 'baTar'); set(71, 70, 3, 'baTar');
    person(66, 68, 1, 'cWhite'); person(64, 72, 1); person(69, 72, 1, 'cBlue');
    { const z = w.topZ(70, 62); set(70, 62, z + 1, 'chim'); set(70, 62, z + 2, 'chim'); set(70, 62, z + 3, 'chimT'); chimney(70, 62, z + 4, true); }
    light({ x: 67, y: 69, z: 4, r: 11, c: WARM, p: 0.95 });

    // friggitoria: kocioł z olejem przed okienkiem, złote panzerotti na ladzie, kolejka
    tag(T.friggitoria);
    seed(59);
    casa({ x0: 74, x1: 82, y0: 60, y1: 66, h: 6, wall: 'napO' });
    for (let x = 75; x <= 81; x++) for (let z = 1; z <= 3; z++) set(x, 66, z, z === 3 ? 'gold' : x >= 77 && x <= 79 ? (z === 1 ? 'wood2' : 'hutIn') : 'shop');
    for (let x = 74; x <= 82; x++) set(x, 67, 5, x % 2 ? 'awnR' : 'awnW');
    B(75, 76, 69, 70, 1, 1, (x, y) => ((x + y) % 2 ? 'fire' : 'iron')); B(75, 76, 69, 70, 2, 2, 'copper'); B(75, 76, 69, 70, 3, 3, 'baOil');
    B(78, 81, 69, 69, 1, 1, 'wood2'); for (let x = 78; x <= 81; x++) set(x, 69, 2, 'baPanz'); set(79, 69, 3, 'baPanz');
    person(77, 68, 1, 'cWhite'); person(78, 71, 1); person(79, 72, 1, 'cRed'); person(80, 73, 1); person(81, 74, 1, 'cYel');
    light({ x: 76, y: 70, z: 3, r: 9, c: [1, 0.7, 0.35], p: 1 }); light({ x: 79, y: 68, z: 4, r: 9, c: WARM, p: 0.9 });

    // orecchiette: dwa domy spięte łukiem, przed nimi stoły z makaronem i ramy do suszenia
    tag(T.orecchiette);
    seed(61);
    casa({ x0: 84, x1: 88, y0: 59, y1: 66, h: 7, wall: 'baWh' });
    casa({ x0: 92, x1: 96, y0: 59, y1: 66, h: 7, wall: 'baWh' });
    B(89, 91, 64, 66, 5, 7, 'baWh'); set(89, 65, 4, 'baWh'); set(91, 65, 4, 'baWh'); B(89, 91, 66, 66, 7, 7, 'trimW');
    for (const [x, y] of [[85, 69], [87, 72], [93, 69], [95, 72], [90, 71]]) {
      set(x, y, 1, 'wood'); set(x, y, 2, 'pastaY');
      set(x + 1, y, 1, 'wood'); set(x + 1, y, 2, (x + y) % 2 ? 'semola' : 'pastaY2');
      person(x, y - 1, 1, ['cWhite', 'cBlue', 'cRed'][(x + y) % 3]);
    }
    // ramy z siatką (telai), na których schną orecchiette, i skrzynka cime di rapa
    for (const x of [84, 88, 93]) { B(x, x + 2, 75, 76, 1, 1, 'wood2'); B(x, x + 2, 75, 76, 2, 2, (a, b) => (h3(a, b, 4) < 0.7 ? 'pastaY' : 'pastaY2')); }
    set(90, 68, 1, 'wood'); set(90, 68, 2, 'baCime'); set(91, 68, 1, 'wood'); set(91, 68, 2, 'baCime');
    person(89, 73, 1); person(92, 74, 1, 'cGreen');
    light({ x: 90, y: 67, z: 4, r: 11, c: WARM, p: 0.95 }); light({ x: 86, y: 72, z: 3, r: 9, c: WARM, p: 0.8 });
    tag(0);
  }

  /* ---------- stary port: trattoria na lungomare, molo z łodziami, Teatro Margherita na palach ---------- */
  function buildHarbour() {
    tag(T.trattoria);
    seed(67);
    casa({ x0: 44, x1: 53, y0: 82, y1: 98, h: 8, wall: 'baWh', shut: 'shutB' });
    for (let y = 83; y <= 97; y++) for (let z = 1; z <= 3; z++) set(53, y, z, z === 3 ? 'wineR' : y === 90 ? 'door' : y % 4 === 0 ? 'baWh' : 'shop');
    for (let y = 82; y <= 98; y++) set(54, y, 5, y % 2 ? 'awnB' : 'awnW');
    // stoliki na promenadzie: tiella (ryż, ziemniaki, małże) i purée z bobu z cykorią
    [84, 88, 93, 97].forEach((y, i) => {
      B(56, 57, y, y, 1, 1, 'wood');
      if (i % 2) { set(56, y, 2, 'baFave'); set(57, y, 2, 'baCime'); } else { set(56, y, 2, 'baRiso'); set(57, y, 2, 'baCozza'); }
      person(56, y - 1, 1); if (i !== 1) person(57, y + 1, 1);
    });
    person(55, 91, 1, 'cWhite');
    // skrzynki małży i sieci na molo, rybacy
    for (const x of [64, 66, 70, 74]) { set(x, 100, 1, 'wood'); set(x, 100, 2, 'baCozza'); }
    B(78, 80, 100, 100, 1, 1, 'rope'); set(79, 100, 2, 'rope');
    person(65, 101, 1, 'cBlue'); person(72, 101, 1, 'cYel');
    light({ x: 56, y: 90, z: 4, r: 12, c: WARM, p: 0.95 }); light({ x: 68, y: 101, z: 3, r: 9, c: WARM, p: 0.7 });
    tag(0);
    for (const x of [62, 88]) B(x, x, 100, 103, 1, 1, (_x, y) => (y === 100 || y === 103 ? 'iron' : 0));
    person(84, 102, 1);
    // placyk z drzewami za trattorią
    for (const [x, y] of [[46, 103], [46, 110], [49, 115], [45, 116]]) tree(x, y, 0, true);
    lamp(48, 106, 0);
    boat(64, 98, 'boatB'); boat(70, 98, 'boatR'); boat(76, 98, 'boatG'); boat(82, 98, 'boatB'); boat(66, 105, 'boatG'); boat(80, 105, 'boatR');
    boat(64, 82, 'boatR'); boat(64, 88, 'boatB');

    // Teatro Margherita: czerwony pawilon na palach nad wodą, dwie wieżyczki z kopułami od strony morza
    const [X0, X1, Y0, Y1] = TEATRO;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      if (x % 4 === 3 && y % 4 === 2) { set(x, y, -1, 'baSt2'); set(x, y, 0, 'baSt2'); }
      set(x, y, 1, 'baTeat2');
      const ex = x === X0 || x === X1, ey = y === Y0 || y === Y1;
      for (let z = 2; z <= 9; z++) {
        let m: Mat | 0 = ex || ey ? 'baTeat' : z === 9 ? 'baTeat2' : 0;
        if (m && (z === 9 || z === 5)) m = 'baTeat2';
        if (x === X1 && Math.abs(y - 112) <= 2 && z <= 7) m = Math.hypot(y - 112, z - 4.5) <= 2.6 ? 'winL' : 'baTeat2';
        else if ((ex || ey) && !(ex && ey) && z >= 6 && z <= 7 && (ex ? y : x) % 3 === 0) m = 'winL';
        if (m) set(x, y, z, m);
      }
    }
    for (const y0 of [Y0, Y1 - 2]) {
      B(X1 - 2, X1, y0, y0 + 2, 10, 12, (x, y, z) => (z === 11 && (x === X1 || y === y0 + 2 || y === y0) && (x + y) % 2 ? 'winD' : 'baTeat'));
      B(X1 - 2, X1, y0, y0 + 2, 13, 13, 'domeL'); set(X1 - 1, y0 + 1, 14, 'domeL2');
    }
    for (let k = 0; k <= 1; k++) B(66 + k, 71 - k, 109 + k, 115 - k, 10 + k, 10 + k, k ? 'domeL2' : 'domeL');
    for (let y = 110; y <= 114; y++) for (const x of [61, 62]) { set(x, y, -1, 'wood2'); set(x, y, 0, 'wood'); }
    light({ x: 77, y: 112, z: 5, r: 14, c: WARM, p: 0.7 });
    // latarnia morska na końcu molo
    B(87, 88, 102, 103, 1, 8, (_x, _y, z) => (z % 3 === 0 ? 'awnR' : 'baWh')); B(87, 88, 102, 103, 9, 9, 'globe');
    light({ x: 88, y: 103, z: 9, r: 20, c: WHITE, p: 1 });
  }

  const WALK = [
    [57, 4, 57, 116, 3], [58, 114, 58, 6, 2.6], [56, 30, 56, 100, 2.2], [63, 75, 96, 75, 2.4], [94, 73, 63, 73, 2],
    [63, 102, 86, 102, 1.8], [3, 26, 50, 26, 2.8], [26, 3, 26, 116, 2.5], [113, 38, 113, 62, 1.6],
  ];
  const onWalk = (x: number, y: number) => WALK.some((p) => x >= Math.min(p[0], p[2]) - 1 && x <= Math.max(p[0], p[2]) + 1 && y >= Math.min(p[1], p[3]) - 1 && y <= Math.max(p[1], p[3]) + 1);
  function buildPeople() {
    seed(1156);
    const spots: [number, number, number, number][] = [[53, 59, 4, 116], [61, 80, 67, 76], [3, 23, 3, 23], [80, 81, 34, 58]];
    for (const [x0, x1, y0, y1] of spots) for (let i = 0; i < (x1 - x0 + 1) * (y1 - y0 + 1) / 40; i++) {
      const x = x0 + ((rnd() * (x1 - x0 + 1)) | 0), y = y0 + ((rnd() * (y1 - y0 + 1)) | 0);
      if (onWalk(x, y) || isSea(x, y)) continue;
      if (!get(x, y, 1) && !get(x, y, 2) && !get(x + 1, y, 1) && !get(x, y + 1, 1) && !get(x - 1, y, 1) && !get(x, y - 1, 1)) person(x, y, 1);
    }
  }

  /* ---------- Andria: masseria z serowarnią, krowy, Castel del Monte na wzgórzu (działka (1, 0), na zachód) ---------- */
  function buildAndria() {
    const H = (x: number, y: number) => Math.round(bump(x, y, 9, 30, 11, 6));
    const yard = (x: number, y: number) => x >= 19 && x <= 37 && y >= 21 && y <= 30;
    plot(1, 0, T.andria, (x, y) => (yard(x, y) ? 'aia' : grass(x, y)), () => {
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
        const h = H(x, y); if (h <= 0) continue;
        const cut = x === 0 || y === 39;
        for (let z = 0; z < h; z++) set(x, y, z, cut ? (h3(x, y, z) < 0.5 ? 'soil' : 'soil2') : h3(x, y, z) < 0.5 ? 'baSt2' : 'scrub1');
        set(x, y, h, h3(x, y, 2) < 0.2 ? 'scrub1' : grass(x, y));
      }
      // Castel del Monte: ośmiobok z ośmioma wieżami
      const Z = H(9, 30);
      disc(9, 30, 4.3, Z + 1, Z + 7, (x, y, z) => (Math.hypot(x - 9, y - 30) < 2.2 ? (z === Z + 7 ? 'baSt2' : 0) : z === Z + 4 && (x + y) % 3 === 0 ? 'slit' : lime(x, y, z)));
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + Math.PI / 8, x = Math.round(9 + Math.cos(a) * 4.6), y = Math.round(30 + Math.sin(a) * 4.6); B(x, x, y, y, H(x, y) + 1, Z + 8, 'baSt'); }
      // masseria: biały dom z otwartą serowarnią od wschodu
      seed(1920);
      casa({ x0: 21, x1: 33, y0: 9, y1: 20, h: 6, wall: 'baWh', shut: null, chim: 1 });
      for (let x = 23; x <= 31; x++) for (let z = 1; z <= 3; z++) set(x, 20, z, z === 3 ? 'trimW' : x === 27 ? 'door' : 'hutIn');
      for (let x = 21; x <= 33; x++) set(x, 21, 5, x % 2 ? 'awnW' : 'awnB');
      // kadź z gorącą wodą, stół z burratami, miska stracciatelli
      B(22, 23, 23, 24, 1, 1, 'copper'); B(22, 23, 23, 24, 2, 2, 'brine');
      B(26, 32, 23, 23, 1, 1, 'wood');
      for (let x = 26; x <= 32; x++) if (x !== 29) { set(x, 23, 2, 'mozz'); if (x % 2 === 0) set(x, 23, 3, 'baLeaf'); }
      set(29, 23, 2, 'brine');
      person(25, 22, 1, 'cWhite'); person(30, 22, 1, 'cWhite'); person(28, 26, 1); person(33, 27, 1, 'cBlue');
      // bańki na mleko, krowy na pastwisku, oliwki
      for (const y of [27, 28]) { set(21, y, 1, 'silo'); set(21, y, 2, 'siloT'); }
      cow(4, 6, false); cow(11, 12, true); cow(5, 17, false); cow(14, 4, false); cow(30, 34, true); cow(22, 35, false);
      for (const [x, y] of [[36, 4], [37, 12], [36, 36], [17, 24], [2, 22], [18, 37]]) olive(x, y, H(x, y));
      light({ x: 27, y: 23, z: 4, r: 11, c: WARM, p: 0.95 });
    });
  }

  /* ---------- Altamura: piec opalany drewnem, bochny na deskach, łan pszenicy twardej (działka (0, 0), na południowy zachód) ---------- */
  function buildAltamura() {
    const field = (x: number, y: number) => x <= 11 || y <= 8;
    plot(0, 0, T.altamura, (x, y) => (field(x, y) ? (x % 3 === 0 ? 'soil2' : 'soil') : (x + y) % 2 ? 'aia' : 'paveL'), () => {
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (field(x, y) && x % 3 !== 0 && !(x <= 11 && y >= 30 && x >= 5)) { set(x, y, 1, h3(x, y, 1) < 0.5 ? 'baWheat' : 'baWheat2'); if (h3(x, y, 2) < 0.4) set(x, y, 2, 'baWheat'); }
      // snopki na ściernisku
      for (const [x, y] of [[6, 32], [9, 35], [7, 38]]) { set(x, y, 1, 'baWheat2'); set(x, y, 2, 'baWheat'); }
      // piekarnia z kamienia, otwór pieca od północy
      seed(1391);
      for (let y = 12; y <= 24; y++) for (let x = 14; x <= 26; x++) {
        const e = x === 14 || x === 26 || y === 12 || y === 24;
        for (let z = 1; z <= 6; z++) {
          let m: Mat | 0 = e ? lime(x, y, z) : z === 6 ? 'baSt2' : 0;
          if (x === 26 && y >= 15 && y <= 19) m = z <= 2 && y >= 16 && y <= 18 ? (z === 1 || y === 17 ? 'fire' : 'pit') : z <= 3 ? 'cBrick' : m;
          else if (x === 26 && y === 22 && z <= 3) m = 'door';
          else if (y === 24 && (x === 18 || x === 22) && z >= 3 && z <= 4) m = 'winL';
          if (m) set(x, y, z, m);
        }
        const k = Math.min(y - 12, 24 - y);
        for (let z = 0; z <= Math.min(k, 3); z++) set(x, y, 7 + z, (x + z) & 1 ? 'terra' : 'terra2');
      }
      for (let z = 8; z <= 13; z++) set(20, 17, z, z === 13 ? 'chimT' : 'chim');
      chimney(20, 17, 14, true);
      // deski z bochnami: wysokie, „założone” bochny i niższe
      B(29, 29, 11, 22, 1, 1, 'wood');
      for (let y = 11; y <= 22; y++) { if (y % 3 === 0) continue; set(29, y, 2, 'baLoaf'); if (y % 3 === 1) set(29, y, 3, 'baLoaf2'); }
      B(33, 33, 14, 20, 1, 1, 'wood'); for (let y = 14; y <= 20; y += 2) { set(33, y, 2, 'baLoaf'); set(33, y, 3, 'baLoaf2'); }
      // drewno do pieca i worki semoliny
      B(15, 20, 27, 28, 1, 2, (x, y, z) => ((x + z) % 2 ? 'trunk' : 'wood2')); B(16, 19, 27, 28, 3, 3, 'trunk');
      for (const [x, y] of [[31, 25], [32, 25], [31, 26]]) set(x, y, 1, 'semola'); set(31, 25, 2, 'semola');
      person(28, 17, 1, 'cWhite'); person(31, 13, 1); person(34, 22, 1, 'cRed'); person(23, 27, 1, 'cBlue');
      light({ x: 28, y: 17, z: 3, r: 12, c: [1, 0.7, 0.35], p: 1 });
    });
  }

  /* ---------- Valle d'Itria: trulli, czerwona ziemia, murki, rzeźnik z fornello (działka (0, 2), na południowy wschód) ---------- */
  function buildItria() {
    const yard = (x: number, y: number) => x >= 17 && x <= 32 && y >= 20 && y <= 36;
    plot(0, 2, T.itria, (x, y) => (yard(x, y) ? ((x + y) % 2 ? 'aia' : 'paveL') : h3(x, y, 5) < 0.35 ? 'baRed2' : 'baRed'), () => {
      const trullo = (cx: number, cy: number) => {
        disc(cx, cy, 2.6, 1, 3, (x, y, z) => (x === cx + 2 && y === cy && z <= 2 ? 'door' : 'baWh'));
        for (let k = 0; k <= 3; k++) disc(cx, cy, 3.1 - k * 0.85, 4 + k, 4 + k, (x, y) => ((x + y + k) % 2 ? 'baTrul' : 'baTrul2'));
        set(cx, cy, 8, 'baWh');
      };
      for (const [x, y] of [[6, 6], [6, 13], [12, 9], [30, 6], [36, 10]]) trullo(x, y);
      // murki z kamienia bez zaprawy, oliwki, krzaki winorośli
      for (let x = 0; x < 40; x++) if (x % 7 !== 3) { set(x, 17, 1, h3(x, 17, 1) < 0.5 ? 'stoneG' : 'baTrul2'); if (x < 16) set(x, 38, 1, 'stoneG'); }
      for (let y = 0; y < 17; y++) if (y % 6 !== 2) set(19, y, 1, h3(19, y, 1) < 0.5 ? 'stoneG' : 'baTrul2');
      for (const [x, y] of [[23, 4], [25, 11], [33, 3], [3, 22], [8, 27], [3, 33], [11, 34], [36, 24], [36, 33]]) olive(x, y);
      // macelleria con fornello: biały dom, w ścianie piec, przed nim pionowe rożny z bombette
      seed(1980);
      casa({ x0: 6, x1: 16, y0: 22, y1: 34, h: 6, wall: 'baWh', shut: null, chim: 0 });
      for (let y = 23; y <= 33; y++) for (let z = 1; z <= 3; z++) set(16, y, z, y >= 25 && y <= 27 ? (z === 3 ? 'cBrick' : y === 26 || z === 1 ? 'fire' : 'pit') : y === 31 ? 'door' : z === 3 ? 'wineR' : 'baWh');
      { const z = w.topZ(12, 26); set(12, 26, z + 1, 'chim'); set(12, 26, z + 2, 'chim'); set(12, 26, z + 3, 'chimT'); chimney(12, 26, z + 4, true); }
      for (const y of [24, 26, 28]) { B(18, 18, y, y, 1, 5, 'iron'); for (let z = 2; z <= 4; z++) set(18, y, z, z % 2 ? 'baBomb2' : 'baBomb'); }
      B(18, 18, 30, 33, 1, 1, 'wood2'); for (let y = 30; y <= 33; y++) set(18, y, 2, y % 2 ? 'baBomb' : 'prosc');
      person(19, 29, 1, 'cWhite');
      for (const [x, y] of [[23, 22], [23, 28], [23, 34], [28, 25], [28, 31]]) {
        set(x, y, 1, 'wood'); set(x, y, 2, (x + y) % 3 ? 'baBomb' : 'wineR');
        person(x, y - 1, 1); if (h3(x, y, 6) < 0.7) person(x, y + 1, 1);
      }
      light({ x: 18, y: 26, z: 3, r: 11, c: [1, 0.7, 0.35], p: 1 }); light({ x: 25, y: 28, z: 4, r: 11, c: WARM, p: 0.85 });
    });
  }

  /* ---------- Lecce: barokowa fasada z miodowego kamienia, kawiarnia z pasticciotti (działka (1, 2), na wschód) ---------- */
  // Stoi przed wschodnią krawędzią kafla głównego: wysokie rzeczy tylko tam, gdzie z ≤ 13 + y.
  function buildLecce() {
    plot(1, 2, T.lecce, (x, y) => ((x % 6 === 0 || y % 6 === 0) ? 'baLec2' : (x + y) & 1 ? 'paveL' : 'kerb'), () => {
      const lec = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.6 ? 'baLec' : 'baLec2');
      // kościół: fasada od północy z rozetą, kolumnami i ażurowym szczytem
      const X0 = 2, X1 = 14, Y0 = 8, Y1 = 24, CY = 16;
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const nave = y >= Y0 + 4 && y <= Y1 - 4, top = nave ? 15 : 10;
        for (let z = 1; z <= top; z++) {
          let m: Mat = lec(x, y, z);
          if (x === X1) {
            const c = Math.abs(y - CY);
            if (c <= 1 && z <= 4) m = 'door';
            else if (Math.hypot(y - CY, z - 11) <= 2.1) m = (y + z) % 2 ? 'sg1' : 'sg2';
            else if (z === 6 || z === 7) m = z === 7 && y % 2 ? 'baLec2' : 'trimW';
            else if (c === 3 || c === 7) m = 'trimW';
            else if (z === top) m = 'trimW';
          } else if (y === Y1 && (x - X0) % 4 === 2 && z >= 4 && z <= 7) m = 'sg3';
          set(x, y, z, m);
        }
        set(x, y, top + 1, x === X1 && y % 2 === 0 ? 'trimW' : x === X1 ? 0 : 'baLec2');
        if (x === X1 && nave && Math.abs(y - CY) <= 2) set(x, y, top + 2, Math.abs(y - CY) <= 1 ? 'baLec' : 0);
      }
      set(X1, CY, 18, 'trimW');
      // kolumna z brązową figurą na placu
      B(34, 34, 6, 6, 1, 10, 'baLec2'); set(34, 6, 11, 'trimW'); set(34, 6, 12, 'bronze'); set(34, 6, 13, 'bronze');
      // kawiarnia: lada z pasticciotti pod markizą, stoliki na placu
      seed(1745);
      casa({ x0: 19, x1: 31, y0: 1, y1: 8, h: 7, wall: 'baLec', shut: 'shutB', chim: 0 });
      for (let x = 20; x <= 30; x++) for (let z = 1; z <= 3; z++) set(x, 8, z, z === 3 ? 'gold' : x === 25 ? 'door' : 'shop');
      for (let x = 19; x <= 31; x++) set(x, 9, 5, x % 2 ? 'awnW' : 'awnR');
      B(20, 24, 11, 11, 1, 1, 'wood2'); for (let x = 20; x <= 24; x++) set(x, 11, 2, 'baPast'); set(22, 11, 3, 'baPast');
      person(26, 10, 1, 'cWhite');
      for (const [x, y] of [[21, 15], [26, 15], [31, 17], [23, 20], [29, 22], [34, 27], [26, 27]]) {
        set(x, y, 1, 'cWhite'); set(x, y, 2, (x + y) % 3 ? 'baPast' : 'cacao');
        person(x - 1, y, 1); if (h3(x, y, 3) < 0.75) person(x + 1, y, 1);
      }
      palm(36, 34, 0, 4); palm(4, 32, 0, 4); lamp(17, 12, 0); lamp(32, 12, 0);
      for (const [x, y] of [[8, 30], [12, 34], [20, 34]]) { set(x, y, 1, 'trunk'); set(x, y, 2, 'baLeaf'); set(x, y, 3, h3(x, y, 1) < 0.5 ? 'awnR' : 'baLeaf'); }
      seed(1695); person(16, 16, 1); person(17, 21, 1, 'cBlue'); person(30, 32, 1);
      light({ x: 22, y: 11, z: 4, r: 11, c: WARM, p: 0.95 }); light({ x: 16, y: 16, z: 8, r: 14, c: WHITE, p: 0.5 });
    });
  }

  /* ---------- ruch ---------- */
  const seaAt = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && isSea(x, y) && !(x >= TEATRO[0] - 1 && x <= TEATRO[1] + 1 && y >= TEATRO[2] - 1);
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u), z = i === 8 ? 4 : 1;
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // dwie łodzie rybackie w starym porcie
    for (let i = 0; i < 2; i++) {
      const a = t * 0.1 + i * 2.7, x = Math.round((i ? 108 : 96) + Math.cos(a) * (i ? 3 : 5)), y = Math.round((i ? 96 : 88) + Math.sin(a) * (i ? 10 : 7));
      for (let j = 0; j < 3; j++) if (seaAt(x + j, y)) { o.push(x + j, y, 0, i ? M.boatG : M.boatB); if (j === 1) o.push(x + j, y, 1, M.boatW); }
    }
    // prom w porcie od zachodu
    const u = (t * 1.5) % 96, fx = Math.round(u < 48 ? 64 + u : 160 - u);
    for (let j = 0; j < 9; j++) for (const y of [9, 10, 11]) {
      const x = fx + j; if (x < QUAY || x >= N) continue;
      o.push(x, y, 0, M.boatW, x, y, 1, j % 3 && y !== 10 ? M.tramWin : M.boatW);
      if (y === 10 && j >= 2 && j <= 6) o.push(x, y, 2, j === 4 ? M.boatR : M.boatW);
    }
    // mewy nad portem
    for (let i = 0; i < 8; i++) {
      const a = t * (0.4 + i * 0.07) + i * 1.9, rr = 5 + (i % 4) * 4, x = Math.round(96 + Math.cos(a) * rr), y = Math.round(84 + (i % 3) * 12 + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 9 + (i % 3) * 3 + Math.round(Math.sin(t * 1.5 + i) * 2), M.pig2);
    }
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // Andria: serowar chodzi między kadzią a stołem
    const ax = SLOT[1], ay = SLOT[0], v = (t * 1.2) % 12, px = Math.round(v < 6 ? 24 + v : 36 - v);
    o.push(ax + px, ay + 25, 1, M.jeans, ax + px, ay + 25, 2, M.cWhite, ax + px, ay + 25, 3, M.skin);
  }

  buildGround(); buildMurat(); buildCastle(); buildChurches(); buildOldTown(); buildFood(); buildHarbour(); buildPeople();
  buildAndria(); buildAltamura(); buildItria(); buildLecce();
  return { actors, plotActors };
}

const WIKI = 'https://it.wikipedia.org/wiki/';
export const BARI: City = {
  id: 'bari', name: 'Bari', label: 'BARI',
  lede: 'The board shows Bari from the sea. The old town, Bari Vecchia, pushes out into the Adriatic behind its sea wall, with the white basilica, the cathedral and the castle. Along its harbour side are a bakery with focaccia and taralli, a fry shop with panzerotti, and tables where orecchiette are made in the street. A trattoria by the fishing pier serves the baked tiella of rice, potatoes and mussels. Around the city: the dairies of Andria and its burrata to the west, the bread ovens of Altamura to the south-west, the trulli and butcher-grills of the Valle d’Itria to the south-east, and Lecce with its pasticciotto further down the heel.',
  alt: 'Isometric pixel-art model of Bari seen from the sea: a white stone old town on a rounded peninsula with a sea wall, a pale basilica between two squat towers, a cathedral with a tall bell tower, and a square castle with corner towers. Behind it is a grid of cream and yellow city blocks with red tiled roofs, a boulevard with palms and a small garden. To one side is a harbour with a stone pier, small coloured fishing boats and a red pavilion on stilts with two small domes. On the edge of the old town are a bakery counter with round focaccias, a fry shop with a copper pan, and tables of yellow pasta in front of an arch between two white houses. Around the city are four small plots: a white farmhouse with white cheeses on a table, cows, and an eight-sided castle on a hill; a stone bakery with a glowing oven, rows of brown loaves and a wheat field; white round huts with grey cone roofs on red earth, with a house where meat roasts on upright spits; and a honey-coloured church front with a rose window beside a café with golden pastries.',
  dishes: ['orecchiette-cime-di-rapa', 'focaccia-barese', 'taralli', 'panzerotti', 'riso-patate-e-cozze', 'fave-e-cicorie', 'burrata', 'pane-di-altamura', 'bombette', 'pasticciotto'],
  north: [1, 0],
  // Tylko miejsca związane z jedzeniem. Bazylika, katedra, zamek, mury, Teatro Margherita, Castel del Monte i kościół w Lecce są scenografią.
  tags: [
    { id: 'orecchiette', name: 'Bari Vecchia · orecchiette', text: 'Tables in the street in front of an arch in the old town. Orecchiette are made by hand here and left to dry on mesh frames. A crate of cime di rapa, turnip greens, stands by the door.', dishes: ['orecchiette-cime-di-rapa'], more: [
      ['The shape', 'A small white dome about three quarters of a thumb across, thinner in the middle than at the rim, with a rough surface. The name means “little ears”.'],
      ['The dough', 'Only durum wheat flour, water and salt.'],
      ['Dragged', 'In Bari the dialect word “strascinati” is often used for them: the pasta takes its shape as it is dragged across the table.'],
      ['On paper', 'According to some sources the first record is a deed of 1500 in the archive of the Basilica di San Nicola: a baker left his business to his daughter, and her dowry included the making of “recchjetedde”.'],
      ['With greens', 'Orecchiette with cime di rapa is the typical recipe in Puglia and Basilicata. A Puglian version adds anchovies.']],
      src: [['Wikipedia (it): Orecchiette', WIKI + 'Orecchiette']] },
    { id: 'panificio', name: 'Panificio · focaccia', text: 'A bakery on the edge of the old town. On the counter are round tins of focaccia barese with tomatoes and olives, and baskets of taralli.', dishes: ['focaccia-barese', 'taralli'], more: [
      ['The dough', 'Re-milled durum semolina, boiled potatoes, salt, yeast and water. It rises, is spread in a round tin with plenty of olive oil, and rises again.'],
      ['On top', 'The classic one has fresh tomatoes and olives. There is also one covered in potato slices, and a white one with coarse salt and rosemary.'],
      ['From the bread oven', 'It was born in Altamura as a variant of durum wheat bread, probably to use the strong first heat of the wood-fired oven before the loaves went in.'],
      ['Taralli', 'Rings of unleavened dough baked in the oven. The basic dough is flour, water or white wine, oil and salt, sometimes with fennel seeds.']],
      src: [['Wikipedia (it): Focaccia barese', WIKI + 'Focaccia_barese'], ['Wikipedia (it): Tarallo', WIKI + 'Tarallo']] },
    { id: 'friggitoria', name: 'Friggitoria · panzerotti', text: 'A fry shop with a pan of hot oil outside the hatch and a queue. Panzerotti are half-moons of dough filled with mozzarella and tomato and fried until golden.', dishes: ['panzerotti'], more: [
      ['In the old town', 'In the streets of Bari’s Borgo Antico you can eat panzerotto made to the old recipe: semolina in the dough, mozzarella and tomato sauce inside.'],
      ['Leftover dough', 'It comes from the poorest Puglian cooking: small half-moons made with what was left of the bread dough, filled with pieces of cheese and tomato.'],
      ['The label', 'In Puglia it is recognised as a traditional food product (PAT).']],
      src: [['Wikipedia (it): Panzerotto', WIKI + 'Panzerotto']] },
    { id: 'trattoria', name: 'Trattoria · tiella', text: 'A trattoria on the seafront by the fishing pier, with crates of mussels on the quay. On the tables: tiella of rice, potatoes and mussels, and a purée of dried broad beans with chicory.', dishes: ['riso-patate-e-cozze', 'fave-e-cicorie'], more: [
      ['The pan', 'A tiella is the wide oven dish the food is layered in. The dish takes its name from the pan.'],
      ['In layers', 'Oil, tomatoes, onion, garlic and parsley on the bottom, then mussels on the half shell, rice, thin slices of potato and a few more tomatoes.'],
      ['All raw', 'Everything goes into the oven raw, so the cook has to judge the salt and the amount of broth exactly.'],
      ['Fave e cicorie', 'A typical Puglian dish, recognised by the region as a traditional food product. Matera, in Basilicata, also counts it as a local dish.']],
      src: [['Wikipedia (it): Tiella barese', WIKI + 'Tiella_barese'], ['Wikipedia (it): Fave bianche e cicorie', WIKI + 'Fave_bianche_e_cicorie']] },
    { id: 'andria', name: 'Andria · burrata', text: 'West of Bari, on the Murge: a white masseria with a dairy open to the yard, a vat of hot water and a table of burrate. Cows graze in front, and an eight-sided castle stands on the hill behind.', dishes: ['burrata'], more: [
      ['Inside', 'A hand-shaped pouch of stretched curd about 2 mm thick. It holds stracciatella: cream and shreds of the same curd, torn by hand.'],
      ['The story', 'It is said to have been invented on a masseria near Andria around 1920 by the brothers Vincenzo and Lorenzo Bianchino. Heavy snow kept them from taking the milk to town, so they used it up, cream included.'],
      ['The label', 'Burrata di Andria has been a PGI since November 2016. It may be made anywhere in Puglia.']],
      src: [['Wikipedia (it): Burrata', WIKI + 'Burrata']] },
    { id: 'altamura', name: 'Altamura · bread', text: 'South-west of Bari, on the Alta Murgia: a stone bakery with a wood-fired oven, loaves cooling on boards, a stack of firewood and a field of durum wheat.', dishes: ['pane-di-altamura'], more: [
      ['The flour', 'Re-milled semolina of durum wheat grown in the towns of the Murgia.'],
      ['Two shapes', 'The tall, folded-over loaf is called “u sckuanète”. The lower one is “a cappidde de prèvete”, the priest’s hat.'],
      ['Public ovens', 'Women kneaded the bread at home and took it to a public oven. The baker stamped each loaf with the owner’s initials so that they did not get mixed up.'],
      ['Horace', 'In his Satires, in 37 BC, the poet wrote of the best bread in the world, which the careful traveller takes along for the rest of the journey.'],
      ['The label', 'A PDO since July 2003.']],
      src: [['Wikipedia (it): Pane di Altamura', WIKI + 'Pane_di_Altamura']] },
    { id: 'itria', name: 'Valle d’Itria · bombette', text: 'South-east of Bari: white trulli with grey cone roofs, dry-stone walls and olive trees on red earth. A butcher with a wood oven in the wall roasts bombette on upright spits, and people eat at tables outside.', dishes: ['bombette'], more: [
      ['What they are', 'Thin slices of pork capocollo rolled around pieces of canestrato cheese, salt and pepper into parcels 3 to 5 cm across.'],
      ['The fornello', 'The wood oven is called a “fornello”. The spit stands upright beside the fire, so the fat that drips does not burn. A butcher who cooks this way is a “macelleria con fornello”.'],
      ['Since the 1980s', 'The dish took this name in the early 1980s in Cisternino and the other towns of the Valle d’Itria. In 2022 Puglia listed it as a traditional product with Cisternino as its place of origin.'],
      ['The name', 'From the round shape and small size, and the “explosion” of flavour from the filling.']],
      src: [['Wikipedia (it): Bombette', WIKI + 'Bombette']] },
    { id: 'lecce', name: 'Lecce · pasticciotto', text: 'Down in the Salento, the heel of Italy: a square with a church front of honey-coloured stone and a café. On the counter are pasticciotti, oval shortcrust pastries filled with custard and baked.', dishes: ['pasticciotto'], more: [
      ['For breakfast', 'People in the Salento eat it for breakfast at the local bars and pastry shops.'],
      ['When', 'The custard pasticciotto was most likely adopted in the Salento at the end of the 19th century.'],
      ['Lecce and Galatina', 'The one from Lecce is golden. The one from Galatina, which claims its own tradition, is amber with a high dome, brushed with egg before baking.'],
      ['Fruttone', 'A variant filled with almond paste and jam and covered with dark chocolate. Unlike pasticciotto, it is served cold.']],
      src: [['Wikipedia (it): Pasticciotto', WIKI + 'Pasticciotto']] },
  ],
  build,
};
