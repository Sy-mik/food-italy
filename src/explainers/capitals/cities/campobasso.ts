// Campobasso, „transumanza i trufle”: plansza Molise (PLAN-ROZWOJU §21 i §26).
// Osie obrócone o 45°: +x to północny zachód, +y to północny wschód, więc widz stoi na północy (`north: [1, 1]`).
// Zamek Monforte stoi na północny zachód od miasta (współrzędne z it.wikipedia: zamek, San Bartolomeo i katedra schodzą
// kolejno na południowy wschód), więc wzgórze jest po prawej, a centrum murattiano w głębi po lewej. Prawie cały Molise
// leży na północ od Campobasso, więc działki z jedzeniem zajmują cztery przednie sloty:
// (2, 1) Agnone i Capracotta (północny zachód), (2, 0) San Pietro Avellana i Conca Casale (zachód, punkt pośredni),
// (2, 2) Montenero di Bisaccia (północ), (1, 2) Termoli i San Martino in Pensilis (północny wschód). Wolne: tylne sloty.
// Kafel główny w osiach kafla: wzgórze ze środkiem HC, stare miasto wachlarzem na stokach od strony miasta, park z drzewami
// na stoku północno-zachodnim, centrum murattiano w siatce ulic (małe x), plac z jedzeniem przed nim (PIAZZA),
// a z przodu, w poprzek planszy (stałe x + y, czyli z zachodu na wschód), tratturo ze stadem owiec.
import { COATS, M, h3 } from '../materials';
import { N, SLOT, type City, type CityActors, type Mat, type World } from '../engine';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
/** poziom równiny, środek i promień wzgórza zamkowego, wysokość wzgórza nad równiną */
const PL = 2, HC = [86, 34], HR = 46, HH = 22;
/** pas tratturo: x + y w [TR0, TR1] */
const TR0 = 194, TR1 = 212;
/** plac z jedzeniem [x0, x1, y0, y1], obcięty od przodu przez x + y < TR0 - 4 */
const PIAZZA = [46, 94, 74, 118];
const inRect = (x: number, y: number, r: number[], m = 0) => x >= r[0] - m && x <= r[1] + m && y >= r[2] - m && y <= r[3] + m;
const onPiazza = (x: number, y: number, m = 0) => inRect(x, y, PIAZZA, m) && x + y < TR0 - 4 + m;
/** wysokość wzgórza nad równiną: płaski szczyt (promień 9) pod zamkiem, dalej łagodny stok kosinusowy do HR */
const HK = 1 / (0.5 + 0.5 * Math.cos((Math.PI * 9) / HR));
const hill = (x: number, y: number) => Math.min(HH, bump(x, y, HC[0], HC[1], HR, HH) * HK);
/** park na stoku od strony północnego zachodu i zachodu (drzewa i ścieżka Via Matris zamiast domów) */
const park = (x: number, y: number) => x - HC[0] > 3 && y - HC[1] < 10;
/** centrum murattiano: siatka ulic w głębi kafla, na równinie */
const murat = (x: number, y: number) => x <= 46 && hill(x, y) < 0.6;
const CASTLE = [79, 93, 27, 41];

/** wysokość terenu kafla głównego */
function lev(x: number, y: number) {
  if (onPiazza(x, y)) return PL;
  return PL + 2 * Math.round(hill(x, y) / 2);
}

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, bulb, seed, rnd, person, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], FIRE = [1, 0.62, 0.3];

  /** dom z kamienia: od najniższego do najwyższego pola terenu pod nim, okna i drzwi na ścianach +x i +y, dach z dachówki */
  function house(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall?: Mat; g?: (x: number, y: number) => number; lit?: boolean; roof?: boolean }) {
    const g = o.g ?? lev;
    let lo = 99, hi = -1;
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) { const L = g(x, y); lo = Math.min(lo, L); hi = Math.max(hi, L); }
    const top = hi + o.h, wall = o.wall ?? (['cbSt', 'cbSt2', 'cbSt3', 'cbSt'] as Mat[])[(rnd() * 4) | 0];
    const dX = rnd() < 0.5, dPos = dX ? o.y0 + 1 + ((rnd() * Math.max(1, o.y1 - o.y0 - 1)) | 0) : o.x0 + 1 + ((rnd() * Math.max(1, o.x1 - o.x0 - 1)) | 0);
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
      const gz = g(x, y), fx = x === o.x1, fy = y === o.y1;
      for (let z = lo + 1; z <= top; z++) {
        let m: Mat = wall;
        if ((dX && fx && y === dPos) || (!dX && fy && x === dPos)) { if (z === gz + 1 || z === gz + 2) m = 'door'; }
        else if ((fx || fy) && z > gz + 1 && (z - hi) % 3 === 2 && z < top && (fx ? y - o.y0 : x - o.x0) % 2 === 1) m = h3(x, y, z) < 0.35 ? 'winL' : 'winD';
        set(x, y, z, m);
      }
      if (o.roof !== false) {
        const d = Math.min(x - o.x0, o.x1 - x, y - o.y0, o.y1 - y) + 1;
        for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, top + k, (x + y + k) & 1 ? 'terra' : 'terra2');
        if (d === 1) set(x, y, top + 1, 'terra2');
      }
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
  /** buk: wyższa, szersza korona */
  const beech = (x: number, y: number, z: number) => {
    for (let k = 1; k <= 3; k++) set(x, y, z + k, 'trunk');
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { set(x + dx, y + dy, z + 4, h3(x + dx, y + dy, z) < 0.5 ? 'cbBeech' : 'cbBeech3'); if (!dx || !dy) set(x + dx, y + dy, z + 5, h3(x, y + dy, dx) < 0.5 ? 'cbBeech2' : 'cbBeech'); }
    set(x, y, z + 6, 'cbBeech2');
  };
  const oak = (x: number, y: number, z: number) => tree(x, y, z, true, ['mtOak', 'mtOak2', 'mtOak']);
  const lamp = (x: number, y: number, z: number) => { B(x, x, y, y, z + 1, z + 3, 'iron'); set(x, y, z + 4, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: z + 4, r: 12, c: WARM, p: 0.9 }); };
  /** owca na polu (x, y): dwa voxele tułowia wzdłuż `ax`, ciemna głowa */
  const sheep = (x: number, y: number, z: number, ax: 'x' | 'y' = 'x') => {
    const [dx, dy] = ax === 'x' ? [1, 0] : [0, 1];
    set(x, y, z + 1, 'mtSheep'); set(x + dx, y + dy, z + 1, 'mtSheep'); set(x + 2 * dx, y + 2 * dy, z + 1, 'mtGoat');
  };
  const dog = (x: number, y: number, z: number) => { set(x, y, z + 1, 'cbDog'); set(x + 1, y, z + 1, 'cbDog'); set(x + 1, y, z + 2, 'cbDog'); };
  /** teren działki ponad z = 0 (na krawędzi działki przekrój ziemi) */
  const raise = (H: (x: number, y: number) => number, top: (x: number, y: number, h: number) => Mat) => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      const h = H(x, y); if (h <= 0) continue;
      const cut = x === 0 || y === 0 || x === 39 || y === 39;
      for (let z = 0; z < h; z++) { const k = h3(x, y, z); set(x, y, z, cut ? (z >= h - 2 ? (k < 0.5 ? 'soil' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.55 ? 'soil' : 'soil2'); }
      set(x, y, h, top(x, y, h));
    }
  };
  /** gruszka caciocavallo wisząca pod żerdzią na wysokości z (od góry: sznurek, szyjka, brzuch) */
  const cacio = (x: number, y: number, z: number) => { set(x, y, z, 'rope'); set(x, y, z - 1, 'cbCac2'); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { set(x + dx, y + dy, z - 2, 'cbCac'); set(x + dx, y + dy, z - 3, 'cbCac'); } set(x, y, z - 4, 'cbCac2'); };

  /* ---------- teren ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const L = lev(x, y), n = h3(x, y, 7), u = x + y, hl = hill(x, y);
      let top: Mat;
      if (inRect(x, y, CASTLE, 3)) top = n < 0.5 ? 'gran1' : 'gran2';
      else if (onPiazza(x, y)) top = (x + 2 * y) % 7 === 0 ? 'paveL' : n < 0.5 ? 'gran1' : 'gran2';
      else if (u >= TR0 && u <= TR1) top = n < 0.08 ? 'flowW' : n < 0.55 ? 'cbTr' : 'cbTr2';
      else if (u > TR1) top = (x - y) % 4 === 0 ? 'soil2' : n < 0.5 ? 'stubble' : 'stubble2';
      else if (murat(x, y)) top = x % 12 <= 1 || y % 12 <= 1 ? (n < 0.5 ? 'side1' : 'side2') : 'paveL';
      else if (hl >= 1 && park(x, y)) top = grass(x, y);
      else if (hl >= 1) top = n < 0.5 ? 'side1' : n < 0.8 ? 'side2' : 'cbSt2';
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

  /* ---------- zamek Monforte: czworobok, cztery okrągłe ścięte wieże w narożach, wysoka prostokątna wieża w środku ---------- */
  function buildCastle() {
    const [X0, X1, Y0, Y1] = CASTLE, Z = PL + HH, WH = 9;
    const stone = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.5 ? 'cbCa' : 'cbCa2');
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const e = x === X0 || x === X1 || y === Y0 || y === Y1, e2 = x <= X0 + 1 || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1;
      if (!e2) continue;
      for (let z = 1; z <= WH; z++) {
        let m: Mat = stone(x, y, z);
        // wejście od strony kościoła Santa Maria Maggiore (+y), małe kwadratowe okna, nad bramą krzyż z czterema różami
        if (y === Y1 && Math.abs(x - 87) <= 1 && z <= 3) m = 'door';
        else if (y === Y1 && x === 87 && z === 5) m = 'cbRag';
        else if (y === Y1 && (x === 86 || x === 88) && z === 5) m = 'gold';
        else if (e && (x === X1 || y === Y1) && z === 6 && (x + y) % 4 === 0) m = 'slit';
        set(x, y, Z + z, m);
      }
      // gwelfowe blanki na koronie muru
      if (e && (x + y) % 2 === 0) set(x, y, Z + WH + 1, stone(x, y, 9));
    }
    // dziedziniec
    B(X0 + 2, X1 - 2, Y0 + 2, Y1 - 2, Z + 1, Z + 1, (x, y) => ((x + y) % 3 ? 'gran1' : 'gran2'));
    // okrągłe wieże w narożach, ścięte nisko („mozze”)
    for (const [cx, cy] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]]) {
      disc(cx, cy, 3.2, Z + 1, Z + WH + 1, (x, y, z) => (z === Z + 6 && Math.hypot(x - cx, y - cy) > 2.6 && (x + y) % 3 === 0 ? 'slit' : stone(x, y, z)));
      disc(cx, cy, 3.2, Z + WH + 2, Z + WH + 2, (x, y) => (Math.hypot(x - cx, y - cy) > 2.3 && (x + y) % 2 === 0 ? stone(x, y, 11) : 0));
    }
    // wieża główna w środku (dziś stacja meteo lotnictwa: maszt na szczycie)
    const TX0 = 84, TX1 = 89, TY0 = 31, TY1 = 36, TH = 21;
    for (let y = TY0; y <= TY1; y++) for (let x = TX0; x <= TX1; x++) {
      const e = x === TX0 || x === TX1 || y === TY0 || y === TY1;
      for (let z = 2; z <= TH; z++) set(x, y, Z + z, e && (x === TX1 || y === TY1) && z % 5 === 0 && (x + y) % 3 === 1 ? 'slit' : stone(x, y, z));
      if (e && (x + y) % 2 === 0) set(x, y, Z + TH + 1, stone(x, y, 1));
    }
    B(86, 86, 33, 33, Z + TH + 1, Z + TH + 4, 'iron'); set(86, 33, Z + TH + 5, 'trimW');
    light({ x: 86, y: 43, z: Z + 4, r: 12, c: [1, 0.9, 0.7], p: 0.6 });
  }

  /* ---------- kościoły na wzgórzu (scenografia): Santa Maria Maggiore przy zamku, San Bartolomeo i okrągła Torre Terzano ---------- */
  function buildChurches() {
    const church = (x0: number, x1: number, y0: number, y1: number, h: number) => {
      let hi = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) hi = Math.max(hi, lev(x, y));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        for (let z = lev(x, y) + 1; z <= hi + h; z++) {
          let m: Mat = h3(x, y, z) < 0.5 ? 'cbSt3' : 'cbSt';
          if (x === x1 && Math.abs(y - (y0 + y1) / 2) <= 0.5 && z <= hi + 3) m = 'door';
          else if (x === x1 && Math.abs(y - (y0 + y1) / 2) <= 0.5 && z === hi + 5) m = 'sg2';
          set(x, y, z, m);
        }
        const k = Math.min(y - y0, y1 - y);
        for (let z = 1; z <= Math.min(k + 1, 3); z++) set(x, y, hi + h + z, (x + z) & 1 ? 'terra' : 'terra2');
      }
      return hi;
    };
    church(76, 82, 45, 50, 6);
    const hb = church(60, 68, 40, 45, 7);
    // Torre Terzano: okrągła, z kamienia, z kilkoma szczelinami
    disc(66, 49, 2.2, lev(66, 49) + 1, hb + 12, (x, y, z) => (z % 5 === 0 && x === 67 && y === 49 ? 'slit' : h3(x, y, z) < 0.5 ? 'cbCa' : 'cbCa2'));
    disc(66, 49, 2.2, hb + 13, hb + 13, (x, y) => ((x + y) % 2 ? 'cbCa' : 0));
  }

  /* ---------- stare miasto wachlarzem na stokach i park z drzewami po stronie zachodniej ---------- */
  function buildOldTown() {
    seed(1456);
    for (let gx = 2; gx < N - 3; gx += 6) for (let gy = 2; gy < N - 3; gy += 6) {
      const x0 = gx + ((rnd() * 2) | 0), y0 = gy + ((rnd() * 2) | 0), x1 = x0 + 3 + ((rnd() * 2) | 0), y1 = y0 + 3 + ((rnd() * 2) | 0);
      const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
      if (!corners.every(([x, y]) => hill(x, y) >= 1.2 && !park(x, y) && !onPiazza(x, y, 2) && Math.hypot(x - HC[0], y - HC[1]) > 12)) continue;
      if (corners.some(([x, y]) => inRect(x, y, [74, 92, 42, 54], 1) || inRect(x, y, [58, 70, 38, 52], 1))) continue;
      if (rnd() < 0.1) continue;
      house({ x0, x1, y0, y1, h: 4 + ((rnd() * 3) | 0), lit: rnd() < 0.5 });
    }
    // park: drzewa na stoku zachodnim i północno-zachodnim, ścieżka zakosami w dół
    seed(1814);
    for (let i = 0; i < 1400; i++) {
      const x = 2 + ((rnd() * (N - 4)) | 0), y = 2 + ((rnd() * (N - 4)) | 0), z = lev(x, y);
      if (!park(x, y) || hill(x, y) < 0.5 || inRect(x, y, CASTLE, 3) || x + y >= TR0 - 2) continue;
      if (get(x, y, z + 1) || get(x + 1, y, z + 1) || get(x, y + 1, z + 1) || get(x - 1, y, z + 1) || get(x, y - 1, z + 1)) continue;
      if (rnd() < 0.8) tree(x, y, z, rnd() < 0.4, rnd() < 0.3 ? ['mtOak', 'mtOak2', 'mtOak'] : ['tree1', 'tree3', 'tree2']);
    }
    for (let s = 0; s < 40; s++) {
      const x = 96 + s * 0.55, y = 34 - s * 0.55 + (Math.floor(s / 8) % 2 ? 4 : 0);
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < N && yi >= 0) { set(xi, yi, lev(xi, yi), 'paveL'); set(xi, yi + 1, lev(xi, yi + 1), 'paveL'); }
    }
  }

  /* ---------- centrum murattiano: prostopadła siatka ulic, kamienice z tynku, ogród na placu, katedra ---------- */
  function buildMurat() {
    seed(1814);
    const walls: Mat[] = ['genY', 'genC', 'napO', 'czWh', 'genY', 'cbSt3'];
    for (let bx = 2; bx < 46; bx += 12) for (let by = 2; by < N - 2; by += 12) {
      const x0 = bx, x1 = Math.min(bx + 9, 46), y0 = by, y1 = Math.min(by + 9, N - 2);
      if (![[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([x, y]) => murat(x, y) && !onPiazza(x, y, 2))) continue;
      // ogród publiczny („città giardino”): blok z trawą, drzewami i fontanną
      if (bx === 14 && by === 74 || bx === 2 && by === 26 || bx === 38 && by === 98) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, PL, (x === x0 || x === x1 || y === y0 || y === y1) ? 'paveL' : grass(x, y));
        for (const [x, y] of [[x0 + 2, y0 + 2], [x1 - 2, y0 + 2], [x0 + 2, y1 - 2], [x1 - 2, y1 - 2]]) tree(x, y, PL, true);
        disc((x0 + x1) / 2, (y0 + y1) / 2, 1.6, PL + 1, PL + 1, (x, y) => (Math.hypot(x - (x0 + x1) / 2, y - (y0 + y1) / 2) > 1 ? 'stoneG' : 'water'));
        continue;
      }
      // aleja: pas trawy z dwoma rzędami drzew zamiast rzędu kamienic
      if (by === 50) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, PL, y === y0 + 4 || y === y0 + 5 ? 'paveL' : grass(x, y));
        for (let x = x0 + 1; x <= x1 - 1; x += 3) { tree(x, y0 + 2, PL, true); tree(x, y1 - 2, PL, true); }
        continue;
      }
      // katedra: neoklasyczna fasada z kolumnami i tympanonem od strony +x
      if (bx === 26 && by === 38) {
        for (let y = y0 + 1; y <= y1 - 1; y++) for (let x = x0; x <= x1 - 2; x++) {
          for (let z = PL + 1; z <= PL + 10; z++) set(x, y, z, z === PL + 10 ? 'trimW' : 'czWh');
          const k = Math.min(y - y0 - 1, y1 - 1 - y);
          for (let z = 1; z <= Math.min(k + 1, 4); z++) set(x, y, PL + 10 + z, x === x1 - 2 ? 'colS' : (x + z) & 1 ? 'terra' : 'terra2');
        }
        for (let y = y0 + 1; y <= y1 - 1; y += 2) B(x1, x1, y, y, PL + 1, PL + 9, 'colS');
        B(x1, x1, y0 + 1, y1 - 1, PL + 10, PL + 10, 'trimW');
        set(x1 - 2, (y0 + y1) >> 1, PL + 2, 'door'); set(x1 - 2, (y0 + y1) >> 1, PL + 1, 'door');
        light({ x: x1 + 2, y: (y0 + y1) / 2, z: PL + 5, r: 12, c: [1, 0.9, 0.7], p: 0.5 });
        continue;
      }
      // blok kamienic: dwie albo trzy kamienice obok siebie
      const cut = rnd() < 0.5 ? x0 + 4 + ((rnd() * 2) | 0) : -1;
      for (const [a0, a1] of cut > 0 ? [[x0, cut], [cut + 1, x1]] : [[x0, x1]]) {
        const h = 6 + ((rnd() * 4) | 0), wall = walls[(rnd() * walls.length) | 0];
        for (let y = y0; y <= y1; y++) for (let x = a0; x <= a1; x++) {
          const ex = x === a1, ey = y === y1, al = ex ? y - y0 : x - a0;
          for (let z = PL + 1; z <= PL + h; z++) {
            const zz = (z - PL - 1) % 3;
            set(x, y, z, z === PL + h ? 'trimW' : (ex || ey) && al % 3 === 1 && zz >= 1 ? (z - PL <= 3 ? (h3(x, y, 1) < 0.3 ? 'door' : 'shop') : h3(x, y, z) < 0.45 ? 'winL' : 'winD') : wall);
          }
          const d = Math.min(x - a0, a1 - x, y - y0, y1 - y) + 1;
          for (let k = 1; k <= Math.min(d - 1, 2); k++) set(x, y, PL + h + k, (x + y + k) & 1 ? 'terra' : 'terra2');
        }
        const cx = a0 + 1 + ((rnd() * Math.max(1, a1 - a0 - 2)) | 0), cy = y0 + 2 + ((rnd() * 5) | 0), cz = w.topZ(cx, cy);
        set(cx, cy, cz + 1, 'chim'); set(cx, cy, cz + 2, 'chimT'); chimney(cx, cy, cz + 3);
      }
    }
    for (const [x, y] of [[12, 62], [24, 86], [36, 50], [36, 98], [12, 110]]) lamp(x, y, PL);
  }

  /* ---------- plac z jedzeniem: trattoria z cavatelli, cukiernia z casciatelli, sagra z torcinelli na żarze ---------- */
  function buildFood() {
    // trattoria: dom z otwartym frontem od +x, przed nim stoły z talerzami cavatelli z żeberkami w sosie
    tag(T.trattoria);
    seed(77);
    house({ x0: 48, x1: 58, y0: 78, y1: 90, h: 8, wall: 'cbSt3', lit: true });
    for (let y = 79; y <= 89; y++) set(59, y, PL + 6, y % 2 ? 'awnR' : 'awnW');
    B(59, 59, 78, 78, PL + 1, PL + 7, 'wood2');
    set(59, 84, PL + 7, 'gold'); set(59, 85, PL + 7, 'gold');
    for (const [x, y] of [[62, 79], [62, 85], [67, 79], [67, 85]]) {
      // stół z dużą misą: cavatelli na wierzchu, sos i żeberka
      B(x, x + 2, y, y + 3, PL + 1, PL + 1, 'wood');
      B(x, x + 2, y, y + 2, PL + 2, PL + 2, (a, b) => (a === x + 1 && b === y + 1 ? 'cbRag' : (a + b) % 2 ? 'cbCav' : 'cbRag'));
      set(x + 1, y + 1, PL + 3, 'cbRib'); set(x + 2, y + 1, PL + 3, 'cbCav'); set(x + 1, y, PL + 3, 'cbCav');
      person(x - 1, y + 2, PL + 1);
    }
    // stół, przy którym robi się cavatelli: semola i rządki makaronu
    B(62, 66, 92, 94, PL + 1, PL + 1, 'wood');
    for (let x = 62; x <= 66; x++) for (let y = 92; y <= 94; y++) set(x, y, PL + 2, x <= 63 ? 'semola' : 'cbCav');
    person(64, 96, PL + 1, 'cWhite'); person(61, 93, PL + 1, 'cRed');
    light({ x: 64, y: 84, z: PL + 4, r: 12, c: WARM, p: 0.95 });

    // cukiernia: dom z witryną, przed nim schodkowa lada z tacami casciatelli (okrągłe i półksiężyce)
    tag(T.forno);
    seed(91);
    house({ x0: 48, x1: 58, y0: 98, y1: 112, h: 8, wall: 'genY', lit: true });
    for (let y = 99; y <= 111; y++) set(59, y, PL + 6, y % 2 ? 'awnB' : 'awnW');
    B(60, 63, 99, 111, PL + 1, PL + 1, 'wood2'); B(60, 61, 99, 111, PL + 2, PL + 2, 'wood2');
    for (let y = 99; y <= 110; y += 3) {
      // górny stopień: okrągłe casciatelli 2×2 (złota skórka, jaśniejsze nadzienie)
      B(60, 61, y, y + 1, PL + 3, PL + 3, 'cbCas'); set(61, y + 1, PL + 3, 'cbCas2');
      // dolny stopień: półksiężyce, ciemniejsze
      B(62, 63, y, y + 1, PL + 2, PL + 2, (a, b) => ((a + b) % 2 ? 'cbCas3' : 'cbCas'));
    }
    
    person(59, 105, PL + 1, 'cWhite'); person(65, 103, PL + 1, 'cPink'); person(66, 108, PL + 1, 'cBlue');
    light({ x: 61, y: 105, z: PL + 3, r: 10, c: WARM, p: 0.95 });

    // sagra: długi palenisko z żarem, na ruszcie torcinelli, kucharze, ławy i stoły, sznury lampek na słupach
    tag(T.sagra);
    seed(2005);
    // bruk pod sagrą należy do niej (miniatura w legendzie potrzebuje zwartego obrazka)
    for (let y = 85; y <= 107; y++) for (let x = 73; x <= 91; x++) if (onPiazza(x, y)) set(x, y, PL, (x + 2 * y) % 7 === 0 ? 'paveL' : h3(x, y, 7) < 0.5 ? 'gran1' : 'gran2');
    const GX0 = 76, GY0 = 88, GY1 = 104;
    B(GX0, GX0 + 2, GY0, GY1, PL + 1, PL + 1, (x, y) => (h3(x, y, 1) < 0.5 ? 'stoneG' : 'wallS'));
    B(GX0, GX0 + 2, GY0, GY1, PL + 2, PL + 2, (x, y) => (x === GX0 + 1 ? 'fire' : h3(x, y, 2) < 0.5 ? 'stoneG' : 'wallS'));
    // torcinelli: zwinięte wałki w poprzek rusztu, jasna skórka i ciemne przypieczenia
    for (let y = GY0 + 1; y < GY1; y++) for (let x = GX0; x <= GX0 + 2; x++) set(x, y, PL + 3, y % 2 ? (x === GX0 + 1 ? 'cbTor' : 'cbTor2') : 'iron');
    for (const y of [GY0 + 3, GY0 + 9, GY1 - 3]) chimney(GX0 + 1, y, PL + 4, true);
    person(GX0 - 1, 92, PL + 1, 'cWhite'); person(GX0 - 1, 100, PL + 1, 'cWhite');
    // lada z tacą gotowych torcinelli i kolejka
    B(GX0 + 4, GX0 + 5, 92, 100, PL + 1, PL + 1, 'wood2');
    for (let y = 92; y <= 100; y++) for (const x of [GX0 + 4, GX0 + 5]) set(x, y, PL + 2, (x + y) % 2 ? 'cbTor' : 'cbTor2');
    for (const y of [94, 98]) person(GX0 + 7, y, PL + 1);
    // stoły do jedzenia
    for (const x of [84, 88]) { B(x, x, 90, 104, PL + 1, PL + 1, 'wood'); for (let y = 91; y <= 103; y += 3) { set(x, y, PL + 2, 'cbTor'); set(x, y + 1, PL + 2, 'cbTor2'); if (h3(x, y, 3) < 0.6) person(x + 1, y + 1, PL + 1); } }
    for (const [x, y] of [[74, 86], [74, 106], [90, 86], [90, 106]]) { B(x, x, y, y, PL + 1, PL + 7, 'wood2'); }
    for (let k = 0; k <= 16; k += 2) { bulb(74, 86 + Math.round(k * 1.25), PL + 7); bulb(74 + k, 106, PL + 7); }
    light({ x: GX0 + 1, y: 96, z: PL + 3, r: 14, c: FIRE, p: 1.1 });
    light({ x: 86, y: 97, z: PL + 7, r: 13, c: WARM, p: 0.8 });
    tag(0);
  }

  /* ---------- tratturo: szeroki pas trawy z zachodu na wschód, stado owiec, pasterz z psem ---------- */
  function buildTratturo() {
    tag(T.tratturo);
    seed(1447);
    // trawa pasa należy do tagu (cała szerokość)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x + y; if (u >= TR0 && u <= TR1) set(x, y, lev(x, y), h3(x, y, 7) < 0.08 ? 'flowW' : h3(x, y, 7) < 0.55 ? 'cbTr' : 'cbTr2'); }
    // stado, które stoi i się pasie (drugie idzie: actors)
    for (let i = 0; i < 70; i++) {
      const s = -38 + rnd() * 74, d = TR0 + 3 + rnd() * (TR1 - TR0 - 6), x = Math.round((d + s) / 2), y = Math.round((d - s) / 2);
      if (x >= N - 2 || y < 1 || get(x, y, PL + 1) || get(x + 1, y, PL + 1) || get(x + 2, y, PL + 1)) continue;
      sheep(x, y, PL, rnd() < 0.5 ? 'x' : 'y');
    }
    // pasterz z kijem i pies
    person(111, 90, PL + 1, 'cGreen'); B(112, 112, 90, 90, PL + 1, PL + 4, 'wood2');
    dog(108, 94, PL);
    // kamienne słupki na skraju
    for (let s = 0; s < N; s += 14) { const x = Math.round((TR1 + 1 + s) / 2), y = TR1 + 1 - x; if (x < N && y >= 0 && y < N) B(x, x, y, y, PL + 1, PL + 2, 'stoneG'); }
    tag(0);
    // za tratturo pole i kilka drzew na miedzy
    for (const [x, y] of [[118, 110], [112, 116], [116, 103]]) oak(x, y, PL);
  }

  /* ---------- łąki i ogrody na północnym zachodzie, poza wzgórzem ---------- */
  function buildFields() {
    seed(1942);
    for (let i = 0; i < 70; i++) {
      const x = 2 + ((rnd() * (N - 4)) | 0), y = 2 + ((rnd() * (N - 4)) | 0), u = x + y;
      if (u >= TR0 - 3 || hill(x, y) >= 0.5 || murat(x, y) || onPiazza(x, y, 3)) continue;
      if (get(x, y, PL + 1) || get(x + 1, y, PL + 1) || get(x, y + 1, PL + 1)) continue;
      if (rnd() < 0.6) tree(x, y, PL, rnd() < 0.5);
    }
  }

  function buildPeople() {
    seed(1528);
    for (let i = 0; i < 70; i++) {
      const x = (rnd() * N) | 0, y = (rnd() * N) | 0, z = lev(x, y) + 1;
      const ok = (murat(x, y) && (x % 12 <= 1 || y % 12 <= 1)) || (onPiazza(x, y) && inRect(x, y, [80, 94, 108, 118]));
      if (!ok || get(x, y, z) || get(x, y, z + 1) || get(x + 1, y, z) || get(x, y + 1, z) || get(x - 1, y, z) || get(x, y - 1, z)) continue;
      person(x, y, z);
    }
  }

  /* ---------- Agnone i Capracotta (działka (2, 1), północny zachód) ---------- */
  // Tył działki (małe x) stoi przed parkiem pod zamkiem: tam tylko niskie rzeczy. Capracotta po prawej (małe y, bardziej na zachód).
  function buildAgnone() {
    const H = (x: number, y: number) => 1 + Math.round(bump(x, y, 26, 6, 18, 7) + bump(x, y, 4, 34, 14, 4));
    plot(2, 1, T.agnone, (x, y) => grass(x, y), () => {
      // Agnone: kamienne domy na stoku z tyłu, mleczarnia z portykiem, kocioł, stojaki z caciocavallo parami
      raise(H, (x, y, h) => (y >= 20 && x <= 14 && h >= 2 ? ((x + y) % 4 ? 'side1' : 'side2') : grass(x, y)));
      seed(1040);
      for (const [x0, x1, y0, y1] of [[1, 5, 22, 27], [1, 5, 30, 35], [7, 11, 33, 38], [7, 11, 24, 29]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      // dzwon z odlewni na kozłach (scenografia)
      { const z = H(12, 21); B(12, 12, 19, 19, z + 1, z + 5, 'wood2'); B(12, 12, 23, 23, z + 1, z + 5, 'wood2'); B(12, 12, 19, 23, z + 6, z + 6, 'wood2'); B(11, 13, 20, 22, z + 2, z + 3, 'cbBell'); set(12, 21, z + 4, 'cbBell'); set(12, 21, z + 5, 'cbBell'); }
      // mleczarnia: dom z otwartym portykiem od +x, pod nim cynowany miedziany kocioł na ogniu
      const Z = H(20, 30);
      house({ x0: 16, x1: 22, y0: 26, y1: 35, h: 5, g: () => Z, wall: 'cbSt3', lit: true });
      disc(25, 30, 2.2, Z + 1, Z + 1, (x, y) => (Math.hypot(x - 25, y - 30) > 1.5 ? 'stoneG' : 'fire'));
      disc(25, 30, 2.4, Z + 2, Z + 4, (x, y) => (Math.hypot(x - 25, y - 30) > 1.7 ? 'copper' : 0));
      disc(25, 30, 1.8, Z + 4, Z + 4, (x, y) => (Math.hypot(x - 25, y - 30) > 1.3 ? 'cbTin' : 'whey'));
      person(23, 33, Z + 1, 'cWhite');
      light({ x: 25, y: 30, z: Z + 3, r: 9, c: FIRE, p: 1 });
      // stojaki: żerdzie z gruszkami caciocavallo zawieszonymi parami
      // jedna długa żerdź, pary gruszek po obu stronach co pięć pól (sznurek przerzucony przez żerdź)
      { const x = 32, z0 = H(x, 30);
        for (const y of [20, 38]) B(x, x, y, y, z0 + 1, z0 + 8, 'wood');
        B(x, x, 20, 38, z0 + 8, z0 + 8, 'wood');
        for (let y = 21; y <= 35; y += 5) { set(x, y, z0 + 8, 'rope'); cacio(x - 2, y, z0 + 7); cacio(x + 1, y, z0 + 7); set(x - 1, y, z0 + 8, 'rope'); set(x + 1, y, z0 + 8, 'rope'); }
      }
      person(33, 29, H(33, 29) + 1, 'cBlue');

      // Capracotta: łąka Prato Gentile na wzgórzu, owce, kotły z gotującą się owcą, długi stół
      tag(T.capracotta);
      for (let y = 0; y <= 16; y++) for (let x = 14; x < 40; x++) set(x, y, H(x, y), grass(x, y));
      seed(1961);
      for (let i = 0; i < 18; i++) { const x = 6 + ((rnd() * 18) | 0), y = 1 + ((rnd() * 14) | 0); const z = H(x, y); if (!get(x, y, z + 1) && !get(x + 1, y, z + 1) && !get(x + 2, y, z + 1)) sheep(x, y, z); }
      for (const [cx, cy] of [[27, 4], [27, 11]]) {
        const z = H(cx, cy);
        disc(cx, cy, 2, z + 1, z + 1, (x, y) => (Math.hypot(x - cx, y - cy) > 1.3 ? 'stoneG' : 'fire'));
        disc(cx, cy, 2.2, z + 2, z + 4, (x, y) => (Math.hypot(x - cx, y - cy) > 1.6 ? 'copper' : 0));
        disc(cx, cy, 1.6, z + 4, z + 4, (x, y) => ((x + y) % 2 ? 'cbBro' : 'cbPec'));
        chimney(cx, cy, z + 5, true);
        light({ x: cx, y: cy, z: z + 2, r: 8, c: FIRE, p: 0.9 });
      }
      person(26, 7, H(26, 7) + 1, 'cWhite');
      const Zt = H(34, 8);
      B(34, 35, 2, 14, Zt + 1, Zt + 1, 'wood');
      for (let y = 2; y <= 14; y++) set(34 + (y % 2), y, Zt + 2, y % 3 ? 'cbPec' : 'wineR');
      for (let y = 3; y <= 13; y += 2) { person(33, y, H(33, y) + 1); person(36, y + 1, H(36, y + 1) + 1); }
    });
  }

  /* ---------- San Pietro Avellana i Conca Casale (działka (2, 0), zachód) ---------- */
  function buildAvellana() {
    const H = (x: number, y: number) => 1 + Math.round(bump(x, y, 3, 4, 16, 10) + bump(x, y, 6, 32, 14, 4));
    plot(2, 0, T.tartufo, (x, y) => grass(x, y), () => {
      raise(H, (x, y, h) => (h >= 7 ? (h3(x, y, 1) < 0.5 ? 'rock' : 'mtScrub') : grass(x, y)));
      // las bukowo-dębowy dookoła wsi, polana z przodu
      seed(960);
      for (let i = 0; i < 120; i++) {
        const x = 1 + ((rnd() * 38) | 0), y = 18 + ((rnd() * 21) | 0);
        if ((x >= 20 && y >= 22 && y <= 36) || get(x, y, H(x, y) + 1) || get(x + 1, y, H(x + 1, y) + 1) || get(x, y + 1, H(x, y + 1) + 1) || get(x - 1, y, H(x - 1, y) + 1)) continue;
        if (rnd() < 0.6) beech(x, y, H(x, y)); else oak(x, y, H(x, y));
      }
      // wieś w głębi lasu: kilka domów i dzwonnica
      seed(961);
      for (const [x0, x1, y0, y1] of [[2, 6, 30, 34], [8, 12, 33, 37], [2, 6, 36, 39]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      // polana: trufiarz z psem i dołek, stragan z truflami
      const Z = H(28, 28);
      for (const [x, y] of [[26, 26], [27, 26], [26, 27]]) set(x, y, H(x, y), 'soil2');
      person(25, 28, Z + 1, 'cGreen'); B(25, 25, 29, 29, Z + 1, Z + 3, 'wood2');
      dog(27, 27, H(27, 27));
      set(26, 25, H(26, 25) + 1, 'cbTruf'); set(26, 24, H(26, 24) + 1, 'cbTruf2');
      B(33, 35, 26, 33, Z + 1, Z + 1, 'wood2');
      for (let y = 26; y <= 33; y++) for (const x of [33, 34, 35]) if ((x + y) % 2 === 0 || x === 34) { set(x, y, Z + 2, h3(x, y, 2) < 0.5 ? 'cbTruf' : 'cbTruf2'); if ((x + y) % 3 === 0) set(x, y, Z + 3, 'cbTruf'); }
      for (const y of [25, 34]) B(32, 32, y, y, Z + 1, Z + 5, 'wood2');
      B(32, 32, 25, 34, Z + 6, Z + 6, (x, y) => (y % 2 ? 'awnW' : 'awnG'));
      person(37, 29, Z + 1, 'cWhite'); person(31, 30, Z + 1); person(31, 32, Z + 1, 'cRed');
      light({ x: 34, y: 30, z: Z + 3, r: 9, c: WARM, p: 0.8 });

      // Conca Casale: wieś w niecce pod Monte Corno, dom z otwartą loggią, pod belką wiszą signore w kształcie ula
      tag(T.conca);
      seed(657);
      for (const [x0, x1, y0, y1] of [[12, 16, 2, 6], [12, 16, 9, 13], [18, 22, 3, 8]]) house({ x0, x1, y0, y1, h: 4, g: H, lit: true });
      const Zc = H(28, 8);
      for (let y = 2; y <= 15; y++) for (let x = 24; x <= 30; x++) set(x, y, Zc, x >= 28 ? 'aia' : grass(x, y));
      house({ x0: 23, x1: 26, y0: 2, y1: 15, h: 7, g: () => Zc, wall: 'cbSt', lit: true });
      // loggia: słupy i belka przed domem
      for (const y of [0, 18]) B(29, 29, y, y, Zc + 1, Zc + 10, 'wood2');
      B(29, 29, 0, 18, Zc + 10, Zc + 10, 'wood2');
      // signora jak ul: warstwy od dołu coraz szersze, najszersza w dolnej połowie, u góry zaokrąglona; na sznurku pod belką
      const HIVE = [1.0, 1.5, 2.2, 2.2, 1.9, 1.5, 1.0];
      for (const cy of [3, 9, 15]) {
        HIVE.forEach((r, k) => disc(29, cy, r, Zc + 2 + k, Zc + 2 + k, (x, y) => ((x + y + k) % 3 === 0 ? 'cbSig2' : 'cbSig')));
        set(29, cy, Zc + 9, 'rope');
      }
      person(32, 8, Zc + 1, 'cRed');
      light({ x: 31, y: 8, z: Zc + 4, r: 9, c: WARM, p: 0.8 });
    });
  }

  /* ---------- Montenero di Bisaccia (działka (2, 2), północ): wzgórze z miasteczkiem, tratturo Magno, plaża i morze z przodu ---------- */
  // Przedni róg planszy. Wysokie rzeczy przy tylnym rogu (małe x + y) zasłaniają przedni róg kafla głównego (tratturo), więc tam nisko.
  function buildMontenero() {
    const SEA = 64, BEACH = 58;
    const H = (x: number, y: number) => (x + y >= BEACH - 2 ? 0 : 1 + Math.round(bump(x, y, 12, 12, 22, 9)));
    plot(2, 2, T.montenero, (x, y) => (x + y >= SEA ? (h3(x, y, 1) < 0.5 ? 'sea1' : 'sea2') : x + y >= BEACH ? (h3(x, y, 2) < 0.5 ? 'sand' : 'sand2') : grass(x, y)), () => {
      raise(H, (x, y, h) => (h >= 7 ? ((x + y) % 3 ? 'side1' : 'side2') : grass(x, y)));
      // rzeka Trigno na zachodnim brzegu działki (duże x) wpada do morza
      for (let y = 0; y < 40; y++) for (const x of [37, 38]) if (x + y < SEA) set(x, y, H(x, y), h3(x, y, 3) < 0.5 ? 'water' : 'water2');
      // miasteczko na szczycie
      seed(273);
      for (const [x0, x1, y0, y1] of [[4, 8, 4, 8], [10, 14, 2, 6], [4, 8, 11, 15], [10, 14, 9, 14], [16, 19, 4, 9], [2, 6, 18, 22]]) house({ x0, x1, y0, y1, h: 5, g: H, lit: true });
      { const z = H(16, 16); B(15, 17, 15, 17, z + 1, z + 11, (x, y, zz) => (zz === z + 9 && (x === 17 || y === 17) ? 'slit' : 'cbSt3')); B(15, 17, 15, 17, z + 12, z + 12, 'terra'); }
      // loggia z ventricinami (jajowate, wiszą parami pod belką) i stół z cavatelli w ragù z ventricina
      const Z = H(24, 22);
      house({ x0: 18, x1: 22, y0: 20, y1: 30, h: 6, g: () => Z, wall: 'cbSt', lit: true });
      for (const y of [20, 30]) B(25, 25, y, y, Z + 1, Z + 7, 'wood2');
      B(25, 25, 20, 30, Z + 7, Z + 7, 'wood2');
      // ventricina: podłużne jajo, 2 voxele grube, wisi pod żerdzią
      for (const y of [22, 25, 28]) { set(25, y, Z + 6, 'rope'); set(25, y, Z + 5, 'cbVen2'); set(25, y, Z + 4, 'cbVen'); set(25, y, Z + 3, 'cbVen'); set(25, y, Z + 2, 'cbVen2'); set(24, y, Z + 4, 'cbVen'); set(24, y, Z + 3, 'cbVen2'); }
      B(29, 31, 21, 29, Z + 1, Z + 1, 'wood');
      for (let y = 21; y <= 29; y += 2) { set(30, y, Z + 2, 'cbCav'); set(29, y, Z + 2, 'cbVen'); set(31, y + 1, Z + 2, 'cbRag'); person(32, y, Z + 1); }
      person(28, 25, Z + 1, 'cWhite');
      light({ x: 27, y: 25, z: Z + 4, r: 10, c: WARM, p: 0.9 });
      // tratturo Magno: pas trawy wzdłuż wybrzeża i owce
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const u = x + y; if (u >= 48 && u <= 54 && !get(x, y, H(x, y) + 1)) set(x, y, H(x, y), h3(x, y, 4) < 0.5 ? 'cbTr' : 'cbTr2'); }
      seed(244);
      for (let i = 0; i < 16; i++) { const s = rnd() * 30 - 15, d = 49 + rnd() * 4, x = Math.round((d + s) / 2), y = Math.round((d - s) / 2); if (x > 1 && y > 1 && x < 36 && y < 39 && !get(x, y, H(x, y) + 1) && !get(x + 1, y, H(x, y) + 1)) sheep(x, y, H(x, y), 'x'); }
      // plaża: parasole
      for (const [x, y] of [[30, 30], [22, 37], [36, 23]]) { B(x, x, y, y, 1, 3, 'wood2'); B(x - 1, x + 1, y - 1, y + 1, 4, 4, (a, b) => ((a + b) % 2 ? 'awnR' : 'awnW')); }
    });
  }

  /* ---------- Termoli i San Martino in Pensilis (działka (1, 2), północny wschód) ---------- */
  // Morze od północnego wschodu (duże y), Termoli na cyplu przy wybrzeżu, San Martino w głębi lądu (małe x i y).
  function buildTermoli() {
    const cape = (x: number, y: number) => x >= 22 && x <= 36 && y >= 22 && y <= 37 - Math.max(0, x - 33);
    const sea = (x: number, y: number) => y >= 28 && !cape(x, y);
    const H = (x: number, y: number) => (sea(x, y) ? 0 : cape(x, y) ? 5 : 1 + Math.round(bump(x, y, 5, 5, 14, 6)));
    plot(1, 2, T.termoli, (x, y) => (sea(x, y) ? (h3(x, y, 1) < 0.5 ? 'sea1' : 'sea3') : y >= 25 && !cape(x, y) ? 'sand' : grass(x, y)), () => {
      raise(H, (x, y, h) => (cape(x, y) ? ((x + y) % 3 ? 'side1' : 'side2') : y >= 25 ? (h3(x, y, 2) < 0.5 ? 'sand' : 'sand2') : h >= 5 ? ((x + y) % 4 ? 'side1' : 'side2') : grass(x, y)));
      // borgo na cyplu: mury od strony morza, domy w środku, kościół na szczycie
      seed(1240);
      for (let y = 22; y <= 37; y++) for (let x = 22; x <= 36; x++) {
        if (!cape(x, y)) continue;
        const edge = !cape(x + 1, y) || !cape(x, y + 1) || !cape(x - 1, y) || !cape(x, y - 1);
        if (edge && (sea(x + 1, y) || sea(x, y + 1) || sea(x - 1, y) || sea(x, y - 1) || x === 36)) { B(x, x, y, y, 6, 7, h3(x, y, 1) < 0.5 ? 'cbCa' : 'cbCa2'); if ((x + y) % 2 === 0) set(x, y, 8, 'cbCa'); }
      }
      for (const [x0, x1, y0, y1] of [[23, 26, 23, 26], [28, 31, 23, 26], [23, 26, 29, 32], [33, 35, 24, 27], [28, 30, 32, 34]]) house({ x0, x1, y0, y1, h: 4, g: H, wall: (['cbSt3', 'genC', 'czWh'] as Mat[])[(rnd() * 3) | 0], lit: true });
      B(29, 32, 28, 30, 6, 12, (x, y, z) => (x === 32 && y === 29 && z <= 8 ? 'door' : x === 32 && y === 29 && z === 10 ? 'sg1' : 'cbSt3'));
      B(29, 32, 28, 30, 13, 13, 'terra');
      // port: molo z łodziami rybackimi, na nabrzeżu kocioł brodetto i kosze świeżej papryki
      for (let y = 28; y <= 39; y++) B(16, 17, y, y, 0, 1, 'stoneG');
      for (const [x, y, m] of [[13, 31, 'boatB'], [13, 35, 'boatR'], [19, 33, 'boatG'], [9, 33, 'boatW']] as [number, number, Mat][]) { B(x, x + 1, y, y + 2, 1, 1, m); set(x, y + 1, 2, 'boatW'); }
      const Zq = 1;
      B(10, 20, 24, 27, Zq, Zq, (x, y) => ((x + y) % 3 ? 'gran1' : 'paveL'));
      disc(14, 25.5, 2, Zq + 1, Zq + 1, (x, y) => (Math.hypot(x - 14, y - 25.5) > 1.3 ? 'stoneG' : 'fire'));
      disc(14, 25.5, 2.2, Zq + 2, Zq + 3, (x, y) => (Math.hypot(x - 14, y - 25.5) > 1.6 ? 'iron' : 0));
      disc(14, 25.5, 1.6, Zq + 3, Zq + 3, (x, y) => ((x + y) % 3 ? 'cbBrd' : 'fishR'));
      chimney(14, 25, Zq + 4, true);
      for (const [x, y, m] of [[17, 25, 'cbPepR'], [17, 26, 'cbPepG'], [18, 25, 'cbPepG'], [18, 26, 'cbPepR']] as [number, number, Mat][]) { set(x, y, Zq + 1, 'wood2'); set(x, y, Zq + 2, m); }
      B(11, 11, 24, 27, Zq + 1, Zq + 1, 'wood'); for (let y = 24; y <= 27; y++) set(11, y, Zq + 2, y % 2 ? 'cbBrd' : 'baLoaf');
      person(15, 23, Zq + 1, 'cBlue'); person(12, 28, Zq + 1, 'cWhite'); person(19, 24, Zq + 1);
      light({ x: 14, y: 25.5, z: Zq + 3, r: 10, c: FIRE, p: 1 });
      // trabucco na palach przy brzegu (nieużywany)
      B(4, 7, 31, 33, 2, 2, 'wood2'); for (const [x, y] of [[4, 31], [7, 31], [4, 33], [7, 33]]) B(x, x, y, y, 0, 1, 'wood2');
      for (let k = 0; k <= 6; k++) { set(5, 33 + k, 3 + (k >> 1), 'wood2'); }
      B(4, 6, 38, 39, 4, 4, 'rope');
      for (let y = 26; y <= 31; y++) set(5, y, 1, 'wood2');

      // San Martino in Pensilis: miasteczko na wzgórzu, piec i blacha pampanelli na liściach winorośli
      tag(T.sanmartino);
      seed(281);
      for (const [x0, x1, y0, y1] of [[1, 5, 1, 5], [7, 11, 1, 4], [1, 4, 8, 12], [7, 10, 7, 10], [13, 16, 2, 6]]) house({ x0, x1, y0, y1, h: 5, g: H, lit: true });
      const Z = H(14, 14);
      // piec: kopuła z kamienia, wylot z żarem od +x
      for (let y = 11; y <= 17; y++) for (let x = 8; x <= 13; x++) {
        const d = Math.hypot((x - 10.5) / 3, (y - 14) / 3.5);
        if (d > 1) continue;
        const hgt = Math.round(5 * Math.sqrt(1 - d * d)) + 1;
        for (let z = 1; z <= hgt; z++) set(x, y, Z + z, x === 13 && (y === 13 || y === 14) && z <= 2 ? 'fire' : h3(x, y, z) < 0.5 ? 'cBrick' : 'cBrick2');
      }
      set(10, 13, Z + 7, 'chim'); chimney(10, 13, Z + 8, true);
      // blacha: liście winorośli, na nich jaskrawoczerwone kawałki pampanelli
      B(15, 21, 11, 17, Z + 1, Z + 1, 'wood');
      B(16, 20, 12, 16, Z + 2, Z + 2, (x, y) => (x === 16 || x === 20 || y === 12 || y === 16 ? 'cbLeaf' : (x + y) % 2 ? 'cbPam' : 'cbPam2'));
      for (const [x, y] of [[17, 13], [19, 15], [18, 14], [17, 15], [19, 13]]) set(x, y, Z + 3, 'cbPam');
      person(15, 18, Z + 1, 'cWhite'); person(22, 14, Z + 1, 'cRed');
      for (let x = 2; x <= 14; x += 3) if (!get(x, 20, H(x, 20) + 1)) tree(x, 20, H(x, 20), false, ['vine1', 'vine2', 'vine1']);
      light({ x: 15, y: 14, z: Z + 2, r: 10, c: FIRE, p: 1 });
    });
  }

  /* ---------- ruch ---------- */
  const WALK = [[12, 60, 12, 116, 2.2], [24, 4, 24, 70, 2.4], [70, 76, 70, 116, 1.6], [92, 78, 92, 112, 1.8]];
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u), z = lev(x, y) + 1;
      if (get(x, y, z)) return;
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // stado idzie tratturo z zachodu na wschód (w stronę rosnącego y), pasterz i pies na końcu
    const D = (TR0 + TR1) / 2, L = 90, s0 = (t * 2.2) % L;
    for (let k = 0; k < 22; k++) {
      const s = 45 - ((s0 + (k % 7) * 2.3 + Math.floor(k / 7) * 1.1) % L), d = D - 4 + ((k * 5) % 9);
      const x = Math.round((d + s) / 2), y = Math.round((d - s) / 2);
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      if (get(x, y, PL + 1) || get(x, y + 1, PL + 1)) continue;
      o.push(x, y, PL + 1, M.mtSheep, x, y + 1, PL + 1, M.mtSheep, x, y + 2, PL + 1, M.mtGoat);
    }
    { const s = 45 - ((s0 + 22) % L) - 6, x = Math.round((D + s) / 2), y = Math.round((D - s) / 2); if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, PL + 1, M.jeans, x, y, PL + 2, M.cGreen, x, y, PL + 3, M.skin, x + 2, y + 1, PL + 1, M.cbDog); }
    return o;
  }
  function plotActors(t: number, o: number[]) {
    // Termoli: łódź rybacka wraca do portu
    const px = SLOT[1], py = SLOT[2], v = (t * 1.2) % 26, x = Math.round(1 + Math.abs(v - 13));
    o.push(px + x, py + 38, 1, M.boatB, px + x + 1, py + 38, 1, M.boatB, px + x, py + 38, 2, M.boatW);
  }

  buildGround(); buildCastle(); buildChurches(); buildOldTown(); buildMurat(); buildFood(); buildTratturo(); buildFields(); buildPeople();
  buildAgnone(); buildAvellana(); buildMontenero(); buildTermoli();
  return { actors, plotActors };
}

const WIKI = 'https://it.wikipedia.org/wiki/';
export const CAMPOBASSO: City = {
  id: 'campobasso', name: 'Campobasso', label: 'CAMPOBASSO',
  lede: 'Campobasso spreads like a fan down the slope of a hill crowned by the Castello Monforte, with the grid of the 19th-century town on the plain below. On its square: a trattoria with cavatelli, a pastry shop with casciatelli and a village feast grilling torcinelli on the embers, while a flock walks the tratturo, the broad drove road of the transhumance. Around it, Molise: the caciocavallo of Agnone and the pezzata of Capracotta, the white truffle of San Pietro Avellana and the Signora of Conca Casale, the ventricina of Montenero di Bisaccia, the brodetto of Termoli and the pampanella of San Martino in Pensilis.',
  alt: 'Isometric pixel-art model of Campobasso: on a hill to the right, a grey stone castle with four squat round corner towers, battlements and a tall square tower in the middle; below it small stone houses with red-tiled roofs step down the slopes, with two churches and a round tower, and trees on the western slope. Behind, on the flat, a grid of plastered blocks, a green garden square and a white church with columns. On a paved square in front: a trattoria with tables of pasta, a pastry shop with a counter of golden round pastries, and a long fire pit with rolls grilling, strings of lights, benches and people. Across the front runs a wide green strip with a flock of sheep, a shepherd and a dog. Around the town are four small plots: a stone village with a copper cauldron, racks of pear-shaped cheeses hanging in pairs, a bronze bell, and a hill meadow with sheep, steaming cauldrons and a long table; a beech wood with a truffle hunter and his dog, a stall of pale truffles, and a village under a mountain with big round sausages hanging from a beam; a hill town above a beach and the sea, with a rack of dark red sausages and a table of pasta; and a walled old town on a cape with a fishing port, a cauldron of fish stew and baskets of peppers, beside a hill village with a domed oven and a tray of bright red meat on vine leaves.',
  dishes: ['cavatelli', 'fiadone', 'torcinelli', 'caciocavallo-agnone', 'pezzata', 'tartufo-bianco-molise', 'signora-di-conca-casale', 'ventricina-di-montenero', 'brodetto-alla-termolese', 'pampanella'],
  north: [1, 1],
  // Tylko miejsca związane z jedzeniem (i tratturo, z którym wiążą się caciocavallo i pezzata). Zamek, kościoły i odlewnia dzwonów są scenografią.
  tags: [
    { id: 'trattoria', name: 'Trattoria · cavatelli', text: 'A trattoria on the square, with a table where cavatelli are made: a pasta of durum wheat semola and water, sometimes with potato, long in shape with a hollow inside. In Molise dialect they are cavatiell.', dishes: ['cavatelli'], more: [
      ['In Campobasso', 'They are cooked with pork ribs, tracchiulelle, in the sauce, or served in bianco with fried pork cracklings and spigatelli greens.'],
      ['Elsewhere', 'Usually with ragù, or with vegetables such as broccoli or cardoncelli.']],
      src: [['Wikipedia (it): Cavatelli', WIKI + 'Cavatelli']] },
    { id: 'forno', name: 'Pasticceria · fiadone', text: 'A pastry shop with trays of fiadone. In Molise it is called casciatello and is generally round, sometimes a half-moon.', dishes: ['fiadone'], more: [
      ['The filling', 'Anything from cheeses and sausage to raisins and candied fruit: it can be sweet or savoury.'],
      ['Easter', 'It is made for the Easter holidays, though it is eaten all year round.'],
      ['Coast and inland', 'In Abruzzo and Molise the savoury kind is more common on the coast, the sweet kind inland.'],
      ['The pastry', 'Eggs, oil, white wine and flour.']],
      src: [['Wikipedia (it): Fiadone', WIKI + 'Fiadone']] },
    { id: 'sagra', name: 'Sagra · torcinelli', text: 'A village feast with a long wood fire: torcinelli, lamb offal wrapped in lamb intestines and cooked on the embers.', dishes: ['torcinelli'], more: [
      ['In Molise', 'They are cooked on the embers of a wood fire, or at least over a direct flame; they can also be made in the oven.'],
      ['Gildone', 'Near Campobasso, Gildone has held Torcinello & Friends on the last Saturday of August since 2005.'],
      ['Three regions', 'Torcinelli belong to the cooking of Basilicata, Molise and Puglia.']],
      src: [['Wikipedia (it): Torcinello', WIKI + 'Torcinello']] },
    { id: 'tratturo', name: 'Tratturo · transhumance', text: 'A tratturo, a broad grassy drove road. Flocks walked them from the mountains of Abruzzo and Molise to the rich pastures of the Tavoliere and the Maremma. The Lucera–Castel di Sangro tratturo passes near Campobasso, at Taverna del Cortile on the road to Ripalimosani.', more: [
      ['The width', 'Normally 111 metres, sixty Neapolitan paces. Under Fascism it was cut to thirty paces; some stretches in Molise keep the full width.'],
      ['Grazing', 'The animals ate the grass that grew on the tratturo itself.'],
      ['The scale', 'In the mid-1400s at least three million sheep and thirty thousand shepherds took part.'],
      ['Today', 'Transhumance is on UNESCO’s list of the intangible cultural heritage of humanity.']],
      src: [['Wikipedia (it): Tratturo', WIKI + 'Tratturo'], ['Wikipedia (it): Transumanza', WIKI + 'Transumanza'], ['Wikipedia (it): Tratturo Lucera-Castel di Sangro', WIKI + 'Tratturo_Lucera-Castel_di_Sangro']] },
    { id: 'agnone', name: 'Agnone · caciocavallo', text: 'Agnone, at 830 metres in Upper Molise, among woods and meadows: a dairy where caciocavallo is made from cow’s milk in a tinned copper cauldron. The curd is spun in water at about 80 °C and shaped into pears.', dishes: ['caciocavallo-agnone'], more: [
      ['In pairs', 'After brining, the cheeses dry for about 20 days in a cool, airy place, and are then hung in pairs.'],
      ['Ageing', 'At least two or three months, and up to two years, in a ventilated room at a constant temperature: sweet when young, sharp when well aged. The rind is hazel-coloured.'],
      ['Old', 'It is attested since the time of Magna Graecia and is linked to transhumance.'],
      ['The label', 'A traditional food product (PAT), on the Slow Food Ark of Taste.']],
      src: [['Wikipedia (it): Caciocavallo di Agnone', WIKI + 'Caciocavallo_di_Agnone'], ['ONAF', 'https://www.onaf.it/uploads/public/7225_caciocavallo-di-agnone.pdf'], ['Wikipedia (it): Agnone', WIKI + 'Agnone']] },
    { id: 'capracotta', name: 'Capracotta · pezzata', text: 'Capracotta, at 1,421 metres: on the meadow of Prato Gentile, the pezzata, a feast of boiled sheep held every first Sunday of August since 1961.', dishes: ['pezzata'], more: [
      ['The shepherds', 'The tradition goes back to the transhumant shepherds who walked the tratturo.'],
      ['The flocks', 'In the transhumance season, the herds set off from the church of the Madonna di Loreto.'],
      ['Recognised', 'In 2014 Gambero Rosso listed it among the excellences of Molise.']],
      src: [['Wikipedia (it): Capracotta', WIKI + 'Capracotta']] },
    { id: 'tartufo', name: 'San Pietro Avellana · white truffle', text: 'San Pietro Avellana, at 960 metres, inside the wood that surrounds the village. Molise is one of the leading regions for the growth and gathering of the prized white truffle, and its main places are Frosolone, Spinete and San Pietro Avellana.', dishes: ['tartufo-bianco-molise'], more: [
      ['Two fairs', 'A national summer truffle fair on the second weekend of August, and a market of the prized white truffle in early November.'],
      ['Under the trees', 'In marly limestone soils it grows with beech, hazel, Turkey oak, sessile and downy oak, poplar, hornbeam, willow or lime.'],
      ['Season', 'It is found at the end of summer and in autumn and winter.']],
      src: [['Wikipedia (it): Tuber magnatum', WIKI + 'Tuber_magnatum'], ['Wikipedia (it): San Pietro Avellana', WIKI + 'San_Pietro_Avellana']] },
    { id: 'conca', name: 'Conca Casale · signora', text: 'Conca Casale, in a hollow below Monte Corno near Venafro: a beam hung with the Signora di Conca Casale, a large pork salume of 800 grams to 5 kg that looks like a beehive.', dishes: ['signora-di-conca-casale'], more: [
      ['One per pig', 'Only one Signora can be made from each animal. It is a prized salume, not a poor one.'],
      ['The casing', 'The pig’s blind gut, called zia locally, washed with wine, vinegar, maize flour and orange and lemon juice, and filled by hand through a funnel.'],
      ['Spices', 'Peppercorns, ground red chilli, wild fennel and coriander. It tastes of wild fennel with a note of citrus.'],
      ['Ageing', 'At least six months, so a Signora made in winter is not eaten before summer.'],
      ['The label', 'A Slow Food Presidium.']],
      src: [['Wikipedia (it): Signora di Conca Casale', WIKI + 'Signora_di_Conca_Casale'], ['Wikipedia (it): Conca Casale', WIKI + 'Conca_Casale']] },
    { id: 'montenero', name: 'Montenero · ventricina', text: 'Montenero di Bisaccia, a hill town close to the sea and the Trigno river. Its ventricina, aged in the traditional way, is the most representative of those of Molise.', dishes: ['ventricina-di-montenero'], more: [
      ['The name', 'Ventricina takes its name from the pig’s belly: the stomach was once used as the casing.'],
      ['The mix', 'Ventricine are made of pork, chopped dried pepper, fennel flowers or seeds, salt, and pepper or chilli.'],
      ['With cavatelli', 'The town’s typical dish is cavatelli with ventricina.'],
      ['Tratturo Magno', 'The L’Aquila–Foggia tratturo, at 244 km the longest in Italy, passes Montenero, Termoli and San Martino in Pensilis.']],
      src: [['Wikipedia (it): Ventricina', WIKI + 'Ventricina'], ['Wikipedia (it): Montenero di Bisaccia', WIKI + 'Montenero_di_Bisaccia'], ['Wikipedia (it): Tratturo L’Aquila-Foggia', WIKI + 'Tratturo_L%27Aquila-Foggia']] },
    { id: 'termoli', name: 'Termoli · brodetto', text: 'Termoli has the only port on the Molise coast. The old town stands on a promontory inside its walls, with narrow lanes looking over the Adriatic. On the quay, a pot of brodetto: Termoli’s differs from other brodetti in its use of fresh peppers.', dishes: ['brodetto-alla-termolese'], more: [
      ['Trabucco', 'Near Rio Vivo stands a trabucco no longer in use, the Trabucco di Bricche.']],
      src: [['Wikipedia (it): Brodetto', WIKI + 'Brodetto'], ['Wikipedia (it): Termoli', WIKI + 'Termoli']] },
    { id: 'sanmartino', name: 'San Martino · pampanella', text: 'San Martino in Pensilis, on a hill at 281 metres: pork spiced with garlic and chilli and baked in the oven until it is bright red, very soft and hot.', dishes: ['pampanella'], more: [
      ['The name', 'It would come from pàmpino, the vine leaves the meat was cooked on.'],
      ['In the ground', 'An 1806 text, La fisica appula, describes the meat being cooked in the ground.'],
      ['From home to feast', 'A home dish that spread to the village feasts of Lower Molise.']],
      src: [['Wikipedia (it): Pampanella', WIKI + 'Pampanella_(gastronomia)'], ['Wikipedia (it): San Martino in Pensilis', WIKI + 'San_Martino_in_Pensilis']] },
  ],
  build,
};
