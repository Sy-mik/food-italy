// Genua od strony morza. Osie jak w innych miastach: x rośnie na południe, y na zachód; widz stoi na południowym zachodzie.
// Tu nic nie trzeba odbijać: morze naprawdę leży na południu (z przodu, po prawej), a miasto wspina się amfiteatrem
// na północ (w głąb planszy), więc tylne rzędy wystają nad przednimi. Teren (lev) to amfiteatr wokół portu: od nabrzeża
// (z = 0) zbocze rośnie coraz stromiej w głąb i ku bokom, aż do ok. z = 34 w tylnych rogach; na górze zieleń i fort.
// Płaskie tarasy wcięte w zbocze: plac i trattoria przy San Lorenzo (z = 3), Piazza De Ferrari (z = 7), Via Garibaldi (z = 13).
// Kamienice (casa) stoją każda na swoim kawałku zbocza: od strony doliny fasada schodzi niżej, jak w Genui.
// Na nabrzeżu: portyk Sottoripa (focacceria i sciamadda z farinatą), Palazzo San Giorgio z malowaną fasadą,
// Porto Antico z Bigo, Biosferą i akwarium, galeon przy Ponte Spinola, a na cyplu od zachodu Lanterna z herbem.
// San Lorenzo ma fasadę od zachodu, więc patrzy na widza bez odbicia. Opisy mają tylko miejsca związane z jedzeniem.
// Działki leżą wzdłuż wybrzeża (rząd i = 2 to otwarte morze): (1, 0) Recco na wschodzie, (1, 2) Pra’ na zachodzie.
import { COATS, M, h3 } from '../materials';
import { N, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

type Side = 'x' | '-x' | 'y' | '-y';

const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
const inR = (x: number, y: number, r: number[]) => x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3];
// ląd poza linią nabrzeża (x ≤ 84): molo Porto Antico, Ponte Spinola, cypel z Lanterną
const PIER1 = [85, 103, 2, 16], PIER2 = [85, 95, 60, 67], CAPE = [85, 108, 100, 119];
const land = (x: number, y: number) => x <= 84 || inR(x, y, PIER1) || inR(x, y, PIER2) || (inR(x, y, CAPE) && !(x > 100 && y < 104));
/** falochron (diga) daleko w morzu */
const diga = (x: number, y: number) => (x === 113 || x === 114) && y <= 92 && !(y >= 40 && y <= 44);
// płaskie tarasy wcięte w zbocze: [x0, x1, y0, y1, z]
const FLATS = [[44, 63, 56, 119, 3], [36, 43, 78, 96, 3], [30, 43, 20, 50, 7], [16, 29, 30, 100, 13]];
/** wysokość terenu: -1 = morze. Amfiteatr: s rośnie w głąb (małe x) i ku bokom (y daleko od 60), zbocze coraz stromsze. */
function lev(x: number, y: number) {
  if (!land(x, y)) return -1;
  if (x >= 64) return 0;
  for (const [a, b, c, d, z] of FLATS) if (x >= a && x <= b && y >= c && y <= d) return z;
  const s = (64 - x) * (1 + 0.35 * ((y - 60) / 60) ** 2);
  return Math.min(34, Math.round(0.18 * s + 0.004 * s * s)) + Math.round(bump(x, y, 6, 100, 16, 4));
}
// tynki Genui: ochra, róż, czerwień, żółć, krem; dachy z łupka
const WALLS: Mat[] = ['genY', 'genP', 'genO', 'genR', 'genC', 'stY', 'genS', 'genP', 'genY', 'napO', 'genO', 'genC'];

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, seed, rnd, person, palazzo, grass, plot } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];

  /** wysoka, wąska kamienica na tarasie z0: okna co 3 pola, piętra co 3, zielone okiennice, dach z łupka */
  function casa(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall: Mat; z0?: number; shops?: boolean; shut?: Mat | null; R?: number; roof?: Mat[]; trim?: Mat; chim?: number }) {
    let lo = o.z0 ?? 99, hi = o.z0 ?? -1;
    if (o.z0 === undefined) for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) { const L = lev(x, y); lo = Math.min(lo, L); hi = Math.max(hi, L); }
    const top = hi + o.h, R = o.R ?? 2, roof = o.roof ?? ['slate', 'slate2'], trim = o.trim ?? 'trimW', shut = o.shut === undefined ? 'shutG' : o.shut;
    const inside = (x: number, y: number) => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1;
    const dist = (x: number, y: number) => Math.min(x - o.x0, o.x1 - x, y - o.y0, o.y1 - y) + 1;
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
        } else if (zw === top) m = trim;
        set(x, y, zw, m);
      }
      const d = dist(x, y);
      for (let k = 1; k <= Math.min(d - 1, R); k++) set(x, y, top + k, roof[(x + y + k) & 1]);
    }
    for (let i = 0; i < (o.chim ?? 1); i++) {
      const x = o.x0 + 1 + ((rnd() * (o.x1 - o.x0 - 1)) | 0), y = o.y0 + 1 + ((rnd() * (o.y1 - o.y0 - 1)) | 0);
      if (!inside(x, y)) continue;
      const z = w.topZ(x, y); set(x, y, z + 1, 'chim'); set(x, y, z + 2, 'chimT'); chimney(x, y, z + 3);
    }
  }
  /** kamienica z portykiem (jak w Bolonii), tylko na nabrzeżu (z = 0) */
  function portico(o: { x0: number; x1: number; y0: number; y1: number; h: number; wall: string; trim: string; shut?: string; side: Side; d?: number }) {
    palazzo({ x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, h: o.h, wall: o.wall, trim: o.trim, shut: o.shut, R: 3, chim: 2, roof: ['slate', 'slate2'] });
    const d = o.d ?? 3, alongX = o.side === 'y' || o.side === '-y';
    const u0 = alongX ? o.x0 : o.y0, u1 = alongX ? o.x1 : o.y1;
    const at = (u: number, k: number): [number, number] => (o.side === 'x' ? [o.x1 - k, u] : o.side === '-x' ? [o.x0 + k, u] : o.side === 'y' ? [u, o.y1 - k] : [u, o.y0 + k]);
    for (let u = u0 + 1; u < u1; u++) {
      const a = (u - u0) % 3;
      for (let k = 0; k < d; k++) {
        const [x, y] = at(u, k);
        for (let z = 1; z <= 3; z++) set(x, y, z, k === 0 && a === 0 ? (z === 3 ? o.trim : 'stoneG') : 0);
        set(x, y, 4, k === 0 ? o.trim : 'genBk');
        set(x, y, 0, (x + y) & 1 ? 'gran1' : 'gran2');
      }
      const [x, y] = at(u, d);
      for (let z = 1; z <= 3; z++) set(x, y, z, z === 3 ? o.trim : a === 1 ? 'shop' : a === 2 && h3(u, 3, 9) < 0.3 ? 'door' : o.wall);
      if ((u - u0) % 6 === 2) { const [lx, ly] = at(u, 1); light({ x: lx, y: ly, z: 3, r: 8, c: WARM, p: 0.8 }); }
    }
  }
  const line = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    for (let i = 0; i <= n; i++) { const u = n ? i / n : 0; set(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u), Math.round(z0 + (z1 - z0) * u), m); }
  };
  const disc = (cx: number, cy: number, r: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x - cx, y - cy) <= r) for (let z = z0; z <= z1; z++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) set(x, y, z, k); }
  };
  const tree = (x: number, y: number, z: number, big = false) => {
    set(x, y, z + 1, 'trunk'); if (big) set(x, y, z + 2, 'trunk');
    const c = z + (big ? 3 : 2);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, c, h3(x + dx, y + dy, c) < 0.5 ? 'tree1' : 'tree3');
    set(x, y, c + 1, 'tree2');
  };
  const lamp = (x: number, y: number, z: number) => { B(x, x, y, y, z + 1, z + 4, 'iron'); set(x, y, z + 5, 'globe'); light({ x: x + 0.5, y: y + 0.5, z: z + 5, r: 14, c: WARM, p: 0.9 }); };

  /* ---------- tarasy, ulice, morze, falochron ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const L = lev(x, y), n = h3(x, y, 7);
      if (L < 0) {
        for (let z = -1; z >= ZMIN; z--) {
          const k = h3(x, y, z);
          set(x, y, z, z === -1 ? (diga(x, y) ? (k < 0.5 ? 'stoneG' : 'rock') : k < 0.25 ? 'sea3' : k < 0.62 ? 'sea1' : 'sea2') : z >= -5 ? 'sea2' : z >= -8 ? (k < 0.5 ? 'sand' : 'sand2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
        }
        if (diga(x, y) && h3(x, y, 3) < 0.6) set(x, y, 0, h3(x, y, 4) < 0.5 ? 'stoneG' : 'stoneL');
        continue;
      }
      let top: Mat;
      if (x <= 15) top = grass(x, y);
      else if (x === 84 || (x > 84 && !land(x + 1, y)) || (x > 84 && (!land(x, y + 1) || !land(x, y - 1)))) top = 'stoneL';
      else if (x > 84) top = n < 0.5 ? 'paveL' : 'side1';
      else if (x >= 78) top = (x + y) % 5 === 0 ? 'kerb' : n < 0.5 ? 'gran1' : 'gran2';
      else top = n < 0.5 ? 'side1' : 'side2';
      // mur oporowy: kamień tam, gdzie taras wyżej sąsiaduje z niższym
      // na krawędzi planszy przekrój zbocza (ziemia i skała), w środku mury oporowe tarasów
      const cut = x === 0 || y === 0 || y === N - 1;
      for (let z = 0; z < L; z++) {
        const k = h3(x, y, z);
        set(x, y, z, (cut || x <= 15) && z >= L - 3 ? (k < 0.5 ? 'soil' : 'soil2') : cut ? (h3(x >> 1, y >> 1, z) < 0.45 ? 'rock' : k < 0.15 ? 'stoneS' : 'rock2') : k < 0.5 ? 'wallS' : 'stoneG');
      }
      set(x, y, L, top);
      w.strata(x, y);
    }
    // placyki: San Lorenzo i De Ferrari
    for (let y = 81; y <= 93; y++) for (let x = 44; x <= 63; x++) set(x, y, 3, (x + y) & 1 ? 'paveL' : 'kerb');
    for (let y = 20; y <= 50; y++) for (let x = 30; x <= 43; x++) set(x, y, 7, (x - 30) % 5 === 0 || (y - 20) % 5 === 0 ? 'kerb' : (x + y) & 1 ? 'gran1' : 'gran2');
    // Via Garibaldi i alejka z trattorią: kamienne płyty
    for (let y = 0; y < N; y++) for (let x = 27; x <= 29; x++) set(x, y, lev(x, y), (x + y) % 3 ? 'paveL' : 'side1');
    for (let y = 111; y < N; y++) for (let x = 44; x <= 63; x++) set(x, y, 3, (x + y) % 3 ? 'cobble' : 'paveL');
    // creuza: schody z placu na Via Garibaldi i dalej na wzgórze (przy wschodniej krawędzi)
    for (let x = 0; x <= 63; x++) for (const y of [1, 2]) { const L = lev(x, y); set(x, y, L, (x + y) & 1 ? 'brickR' : 'stoneG'); }
  }

  /* ---------- nabrzeże: Sottoripa, Palazzo San Giorgio, domy od zachodu ---------- */
  function buildWaterfront() {
    seed(1100);
    portico({ x0: 64, x1: 77, y0: 4, y1: 32, h: 14, wall: 'genO', trim: 'trimW', shut: 'shutG', side: 'x' });
    portico({ x0: 64, x1: 77, y0: 34, y1: 58, h: 15, wall: 'genP', trim: 'trimW', shut: 'shutG', side: 'x' });
    // Palazzo San Giorgio: malowana fasada z postaciami we wnękach, blanki, krótka wieżyczka
    palazzo({ x0: 64, x1: 80, y0: 62, y1: 80, h: 16, wall: 'genR', trim: 'trimW', R: 2, chim: 0, face: (a, z, id) => {
      const zz = z % 5;
      if (z >= 16 || zz === 0) return 'trimW';
      if (z <= 4) return a === 0 ? 'stoneG' : z === 4 ? 'trimW' : 'arcade';
      if (a === 0) return 'genC';
      if (a === 2) return zz >= 2 ? (h3(id, z, 5) < 0.5 ? 'winL' : 'winD') : 'genC';
      return zz === 4 ? 'skin' : zz === 3 ? (id % 2 ? 'cBlue' : 'cRed') : zz === 2 ? (id % 3 ? 'cYel' : 'cGreen') : 'genR';
    } });
    for (let x = 64; x <= 80; x++) for (let y = 62; y <= 80; y++) if ((x === 64 || x === 80 || y === 62 || y === 80) && (x + y) % 2 === 0) set(x, y, 17, 'genR');
    B(70, 74, 68, 72, 17, 21, (x, y, z) => (z === 21 ? 'trimW' : (x === 74 || y === 72) && z === 19 ? 'winD' : 'genR'));
    light({ x: 82, y: 71, z: 3, r: 18, c: WHITE, p: 0.6 });
    // od zachodu: domy przy Via Gramsci, sklepy od strony portu
    casa({ x0: 64, x1: 77, y0: 84, y1: 92, h: 15, wall: 'genY', shops: true, z0: 0 });
    casa({ x0: 64, x1: 77, y0: 94, y1: 104, h: 17, wall: 'genP', shops: true, z0: 0 });
    casa({ x0: 64, x1: 77, y0: 106, y1: 118, h: 14, wall: 'genC', shops: true, z0: 0 });
    // przy wschodniej krawędzi
    casa({ x0: 64, x1: 77, y0: 0, y1: 2, h: 13, wall: 'genR', z0: 0, R: 1 });
    for (const y of [10, 34, 56, 84, 96, 112]) lamp(84, y, 0);
    for (const y of [4, 15]) lamp(102, y, 0);
  }

  /* ---------- San Lorenzo: czarno-białe pasy, fasada od zachodu, dwie wieże, kopuła ---------- */
  function buildCathedral() {
    const X0 = 46, X1 = 58, Y0 = 58, YF = 80, Z = 3, CX = 52;
    const stripe = (z: number): Mat => ((z - Z) % 2 ? 'genWh' : 'genBk');
    for (let y = Y0; y <= YF; y++) for (let x = X0; x <= X1; x++) {
      const nave = x >= 49 && x <= 55, top = nave ? 17 : 11;
      const ex = x === X0 || x === X1, ey = y === Y0 || y === YF;
      for (let z = 1; z <= top; z++) {
        let m: Mat = stripe(Z + z);
        if (y === YF) {
          const c = Math.abs(x - CX), s = Math.min(Math.abs(x - 48), Math.abs(x - 56));
          if (c <= 1 && z <= 6) m = z === 6 && c === 1 ? 'genWh' : 'door';
          else if (c <= 2 && z <= 8) m = 'genWh';
          else if (s === 0 && z <= 4) m = 'door';
          else if (z >= 11 && z <= 15 && Math.hypot(x - CX, z - 13) <= 2.2) m = Math.hypot(x - CX, z - 13) <= 1 ? 'gold' : (x + z) % 2 ? 'sg1' : 'sg3';
          else if (z === top) m = 'genWh';
        } else if ((ex || (nave && (x === 49 || x === 55) && z > 11)) && (y - Y0) % 4 === 2 && z >= (nave && z > 11 ? 13 : 5) && z <= (nave && z > 11 ? 15 : 8)) m = 'sg1';
        else if (ey && (x - X0) % 4 === 2 && z >= 5 && z <= 8) m = 'sg3';
        set(x, y, Z + z, m);
      }
      // dachy: dwuspadowy nad nawą, płaskie nad nawami bocznymi
      if (nave) { const k = Math.min(x - 49, 55 - x); for (let z = 18; z <= 18 + k; z++) set(x, y, Z + z, (y + z) & 1 ? 'slate' : 'slate2'); }
      else set(x, y, Z + 12, 'slate2');
    }
    // kopuła nad skrzyżowaniem
    for (let z = 0; z <= 6; z++) disc(52, 64, Math.max(0.6, 3.6 * Math.sqrt(1 - (z / 6.5) ** 2)), Z + 21 + z, Z + 21 + z, (x, y) => ((x + y + z) % 3 ? 'domeL' : 'domeL2'));
    B(50, 54, 62, 66, Z + 18, Z + 20, (x, y, z) => ((x === 50 || x === 54 || y === 62 || y === 66) && z === Z + 19 ? 'winD' : 'genWh'));
    set(52, 64, Z + 28, 'gold');
    // wieże: południowa wyższa z loggią, północna niższa
    for (const [x0, top, loggia] of [[55, 27, true], [46, 21, false]] as [number, number, boolean][]) {
      for (let y = 76; y <= 80; y++) for (let x = x0; x <= x0 + 3; x++) for (let z = 1; z <= top; z++) {
        const e = x === x0 || x === x0 + 3 || y === 76 || y === 80, mid = y === 78 || x === x0 + 1 || x === x0 + 2;
        const open = loggia && e && mid && z > top - 4 && z < top;
        set(x, y, Z + z, open ? 0 : z === top || (loggia && z === top - 4) ? 'genWh' : stripe(Z + z));
      }
      if (loggia) for (let k = 0; k <= 2; k++) B(x0 + (k > 1 ? 1 : 0), x0 + 3 - (k > 1 ? 1 : 0), 76 + k, 80 - k, Z + top + 1 + k, Z + top + 1 + k, 'slate');
    }
    // stopnie i dwa lwy przed fasadą
    B(47, 57, 81, 82, 4, 4, 'genWh'); B(47, 57, 81, 81, 5, 5, 0);
    for (const x of [47, 57]) { set(x, 82, 5, 'statW'); set(x, 82, 6, 'statW'); set(x, 83, 5, 'statW'); }
    for (const x of [48, 56]) light({ x, y: 86, z: 5, r: 22, c: WHITE, p: 0.5 });
    light({ x: 52, y: 84, z: 18, r: 22, c: [0.95, 0.95, 1], p: 0.4 });
    lamp(44, 92, 3); lamp(63, 92, 3);
  }

  /* ---------- Piazza De Ferrari z fontanną i Palazzo Ducale ---------- */
  function buildDeFerrari() {
    const Z = 7, cx = 37, cy = 35;
    disc(cx, cy, 6.2, Z + 1, Z + 1, (x, y) => (Math.hypot(x - cx, y - cy) > 5.3 ? 'stoneL' : 'water'));
    disc(cx, cy, 3.2, Z + 2, Z + 3, (x, y, z) => (Math.hypot(x - cx, y - cy) > 2.3 ? 'bronze' : z === Z + 3 ? 'water' : 'bronze'));
    disc(cx, cy, 1.4, Z + 4, Z + 5, (_x, _y, z) => (z === Z + 5 ? 'water2' : 'bronze'));
    for (let z = Z + 6; z <= Z + 8; z++) set(cx, cy, z, 'water');
    light({ x: cx + 4, y: cy + 4, z: Z + 3, r: 14, c: WHITE, p: 0.6 });
    // Palazzo Ducale: długa jasna fasada od strony placu i wieża Grimaldina
    casa({ x0: 30, x1: 43, y0: 3, y1: 18, h: 14, wall: 'genC', shut: null, R: 2, roof: ['terra', 'terra2'], chim: 0, trim: 'trimW' });
    const DZ = Math.max(lev(30, 3), lev(43, 18), lev(30, 18), lev(43, 3)) + 14;
    B(32, 35, 5, 8, DZ + 1, DZ + 8, (x, y, z) => (z === DZ + 8 ? 'stoneL' : (x === 35 || y === 8) && z === DZ + 6 ? 'slit' : 'genS'));
    for (const [x, y] of [[31, 22], [42, 22], [31, 48], [42, 48]]) lamp(x, y, Z);
    // pozostałe domy na tym tarasie
    seed(77);
    casa({ x0: 30, x1: 34, y0: 78, y1: 95, h: 11, wall: 'genO' });
  }

  /* ---------- caruggi: gęsta zabudowa starego miasta z alejkami ---------- */
  function buildCaruggi() {
    seed(1528);
    const rows = (x0: number, x1: number, y0: number, y1: number, hMin: number, hMax: number) => {
      let x = x0;
      while (x <= x1 - 4) {
        const wx = Math.min(x1 - x, 6 + ((rnd() * 3) | 0));
        let y = y0;
        while (y <= y1 - 3) {
          const wy = Math.min(y1 - y, 4 + ((rnd() * 5) | 0));
          casa({ x0: x, x1: x + wx, y0: y, y1: y + wy, h: hMin + ((rnd() * (hMax - hMin + 1)) | 0), wall: WALLS[(rnd() * WALLS.length) | 0], shops: rnd() < 0.5, R: 2, chim: 1 });
          y += wy + 2;
        }
        x += wx + 2;
      }
    };
    rows(44, 63, 4, 54, 10, 14);   // dolne stare miasto, od wschodu (niżej, żeby było widać zbocze)
    rows(30, 43, 53, 76, 11, 15);  // nad placem San Lorenzo
    rows(30, 43, 98, 114, 11, 15); // od zachodu (y 116–118 to creuza przy krawędzi)
    rows(16, 26, 4, 28, 12, 14);   // Via Garibaldi, od wschodu
    rows(3, 14, 26, 50, 9, 12);    // domy wysoko na zboczu pod Castelletto
    // Strada Nuova: Palazzo Rosso, Palazzo Bianco, Palazzo Tursi
    casa({ x0: 16, x1: 26, y0: 34, y1: 52, h: 16, wall: 'genR', shut: null, R: 3, trim: 'genC', chim: 2 });
    casa({ x0: 16, x1: 26, y0: 55, y1: 72, h: 16, wall: 'genWh', shut: 'shutG', R: 3, trim: 'stoneL', chim: 2 });
    casa({ x0: 16, x1: 26, y0: 75, y1: 96, h: 15, wall: 'genS', shut: null, R: 3, trim: 'trimW', chim: 2 });
    for (let y = 77; y <= 94; y++) if ((y - 77) % 3 === 0) for (let z = 12; z <= 15; z++) set(26, y, 13 + z, 'colS');
    casa({ x0: 16, x1: 26, y0: 99, y1: 108, h: 13, wall: 'genY' });
    for (const y of [20, 50, 80, 105]) lamp(28, y, lev(28, y));
  }

  /* ---------- wzgórze: zieleń, wille, fort, belweder Castelletto ---------- */
  function buildHills() {
    seed(1815);
    // fort na szczycie wzgórza od zachodu
    const fz = lev(6, 100);
    for (let y = 92; y <= 108; y++) for (let x = 2; x <= 11; x++) {
      const e = x === 2 || x === 11 || y === 92 || y === 108;
      if (!e) continue;
      for (let z = lev(x, y) + 1; z <= fz + 5; z++) set(x, y, z, h3(x, y, z) < 0.5 ? 'stoneG' : 'wallS');
      if ((x + y) % 2 === 0) set(x, y, fz + 6, 'stoneG');
    }
    B(4, 8, 96, 101, fz + 1, fz + 8, (x, y, z) => (z === fz + 8 ? 'stoneL' : (x === 8 || y === 101) && z === fz + 6 ? 'slit' : 'stoneG'));
    // Castelletto: taras z balustradą i kiosk windy w stylu liberty
    const cz = lev(14, 60);
    for (let y = 52; y <= 68; y++) set(15, y, cz + 1, 'iron');
    B(13, 14, 58, 60, cz + 1, cz + 4, (x, y, z) => (z === cz + 4 ? 'genFr' : z <= cz + 2 && x === 14 && y === 59 ? 'door' : 'trimW'));
    // wille i drzewa
    casa({ x0: 4, x1: 11, y0: 16, y1: 24, h: 9, wall: 'genP', roof: ['terra', 'terra2'] });
    casa({ x0: 3, x1: 10, y0: 66, y1: 74, h: 9, wall: 'genY', roof: ['terra', 'terra2'] });
    casa({ x0: 5, x1: 12, y0: 80, y1: 88, h: 10, wall: 'genC', roof: ['terra', 'terra2'] });
    for (let i = 0; i < 70; i++) {
      const x = (rnd() * 15) | 0, y = 3 + ((rnd() * 116) | 0), z = lev(x, y);
      if (y >= 109) continue;
      if (!get(x, y, z + 1) && !get(x + 1, y, z + 1) && !get(x, y + 1, z + 1) && !get(x - 1, y, z + 1) && !get(x, y - 1, z + 1)) tree(x, y, z, rnd() < 0.4);
    }
    // tory kolejki zębatej na Righi
    for (let x = 0; x <= 29; x++) for (const y of [112, 113]) set(x, y, lev(x, y), x % 2 ? 'rail' : 'wood2');
  }

  /* ---------- Porto Antico: akwarium, Bigo, Biosfera, galeon, łodzie, Lanterna ---------- */
  function buildPort() {
    // akwarium: długi niski budynek na molo
    B(86, 101, 3, 8, 1, 6, (x, y, z) => (z === 6 ? 'trimW' : z >= 3 && z <= 4 && (y === 8 || x === 101) ? 'genGl' : 'genAq'));
    // Bigo: biały maszt i ramiona dźwigu Renzo Piano
    for (let z = 1; z <= 24; z++) set(96, 13, z, 'trimW');
    line(96, 13, 2, 88, 15, 22, 'trimW'); line(96, 13, 2, 101, 9, 18, 'trimW'); line(96, 13, 2, 93, 17, 26, 'trimW');
    line(88, 15, 22, 96, 13, 24, 'rope'); line(101, 9, 18, 96, 13, 24, 'rope'); line(93, 17, 26, 96, 13, 24, 'rope');
    // Biosfera: szklana kula na wodzie
    B(105, 108, 9, 12, -1, 0, 'stoneL');
    for (let z = 0; z <= 8; z++) for (let y = 5; y <= 16; y++) for (let x = 101; x <= 112; x++) {
      const d = Math.hypot(x - 106.5, y - 10.5, z - 4.5);
      if (d <= 4.2 && d > 3.3) set(x, y, z + 1, (x + y + z) % 3 ? 'genGl' : 'iron');
      else if (d <= 3.3 && z <= 1) set(x, y, z + 1, 'tree3');
    }
    light({ x: 106, y: 10, z: 5, r: 12, c: [0.8, 1, 0.9], p: 0.6 });
    // galeon przy Ponte Spinola: kadłub, kasztel, trzy maszty z żaglami, flaga z krzyżem
    for (let x = 86; x <= 99; x++) for (let y = 69; y <= 72; y++) {
      const tip = x >= 97 ? x - 96 : 0, edge = y === 69 || y === 72;
      if (tip && (y < 69 + Math.min(1, tip - 1) || y > 72 - Math.min(1, tip - 1))) continue;
      for (let z = -1; z <= 2; z++) set(x, y, z, z === 2 ? (edge ? 'wood2' : 'wood') : z === 1 && edge ? (x % 2 === 0 ? 'iron' : 'gold') : 'wood2');
    }
    B(86, 88, 69, 72, 3, 4, (x, y, z) => (z === 4 && (x + y) % 2 ? 'wood' : 'wood2'));
    for (const x of [90, 93, 96]) {
      for (let z = 3; z <= 16; z++) set(x, 70, z, 'wood2');
      for (const [z0, z1] of [[6, 9], [11, 14]]) for (let z = z0; z <= z1; z++) for (let y = 68; y <= 73; y++) set(x + 1, y, z, 'boatW');
    }
    B(90, 90, 71, 72, 15, 16, 'genWh'); set(90, 71, 16, 'boatR'); set(90, 72, 15, 'boatR');
    // łodzie rybackie przy nabrzeżu od zachodu
    for (const [x, y, c] of [[86, 84, 'boatB'], [87, 89, 'boatG'], [86, 94, 'boatR'], [89, 86, 'boatW']] as [number, number, string][]) {
      B(x, x, y, y + 2, -1, 0, (_x, yy, z) => (z === 0 && yy === y + 1 ? 'boatW' : c));
    }
    // Lanterna na cyplu: dwa kwadratowe człony, galerie, herb Genui na górnym, latarnia
    B(94, 105, 104, 115, 1, 2, (x, y, z) => (z === 2 && (x === 94 || x === 105 || y === 104 || y === 115) && (x + y) % 2 ? 0 : 'stoneG'));
    for (let y = 107; y <= 112; y++) for (let x = 97; x <= 102; x++) for (let z = 3; z <= 24; z++) set(x, y, z, (x === 102 || y === 112) && z % 6 === 3 && (x + y) % 3 === 0 ? 'slit' : 'lantS');
    B(96, 103, 106, 113, 25, 25, 'lantS');
    for (let y = 106; y <= 113; y++) for (let x = 96; x <= 103; x++) if ((x === 96 || x === 103 || y === 106 || y === 113) && (x + y) % 2 === 0) set(x, y, 26, 'lantS');
    for (let y = 108; y <= 111; y++) for (let x = 98; x <= 101; x++) for (let z = 26; z <= 41; z++) {
      let m: Mat = 'lantS';
      const arms = z >= 31 && z <= 36;
      if (arms && x === 101) m = y === 109 || y === 110 || z === 33 || z === 34 ? 'genR' : 'genWh';
      else if (arms && y === 111) m = x === 99 || x === 100 || z === 33 || z === 34 ? 'genR' : 'genWh';
      set(x, y, z, m);
    }
    B(97, 102, 107, 112, 42, 42, 'lantS');
    B(99, 100, 109, 110, 43, 46, 'lantL'); B(98, 101, 108, 111, 47, 47, 'slate'); B(99, 100, 109, 110, 48, 48, 'slate');
    light({ x: 99.5, y: 109.5, z: 45, r: 46, c: [1, 0.94, 0.7], p: 1 });
    // drzewa i ludzie na cyplu
    for (const [x, y] of [[88, 102], [90, 116], [106, 118]]) tree(x, y, 0);
  }

  /* ---------- jedzenie: focacceria i sciamadda pod Sottoripą, trattoria, pasticceria ---------- */
  function buildFood() {
    // focacceria: witryna w cofniętej ścianie portyku, blachy z focaccią na ladzie, kubki z cappuccino
    tag(T.focacceria);
    for (let y = 18; y <= 30; y++) for (let z = 1; z <= 3; z++) set(74, y, z, z === 3 ? 'gold' : y === 24 ? 'door' : 'shop');
    for (let y = 19; y <= 29; y++) { set(75, y, 1, 'wood2'); set(75, y, 2, y % 4 === 0 ? 'iron' : (y + 1) % 3 ? 'foc' : 'focH'); }
    for (let y = 17; y <= 31; y++) set(77, y, 5, y % 2 ? 'awnB' : 'awnW');
    for (const [x, y] of [[80, 20], [80, 26]]) { set(x, y, 1, 'iron'); set(x, y, 2, 'wood'); set(x, y + 1, 2, 'foc'); set(x, y - 1, 2, 'cWhite'); person(x + 1, y, 1); person(x - 1, y + 1, 1); }
    seed(3); person(76, 22, 1, 'cWhite'); person(76, 27, 1);
    light({ x: 76, y: 24, z: 3, r: 10, c: WARM, p: 0.95 });

    // sciamadda: wielki piec opalany drewnem, miedziane blachy z farinatą, kawałki torta pasqualina
    tag(T.sciamadda);
    for (let y = 38; y <= 52; y++) for (let z = 1; z <= 3; z++) set(74, y, z, z === 3 ? 'wineR' : y >= 42 && y <= 46 ? (z <= 2 ? 'fire' : 'celB') : y === 49 ? 'door' : 'hutIn');
    for (let y = 41; y <= 47; y++) set(73, y, 1, 'fire');
    for (let y = 39; y <= 51; y++) set(75, y, 1, 'wood2');
    for (const y of [40, 44, 48]) { set(75, y, 2, 'copper'); set(75, y + 1, 2, 'fari'); set(75, y + 2, 2, 'copper'); }
    set(75, 50, 2, 'pesto'); set(75, 51, 2, 'foc');
    seed(9); person(76, 45, 1, 'cWhite'); person(79, 44, 1); person(80, 47, 1); person(79, 50, 1, 'cBlue');
    light({ x: 75, y: 44, z: 2, r: 11, c: [1, 0.7, 0.35], p: 1 });

    // trattoria: witryna od zachodu, stoliki w alejce, na jednym marmurowy moździerz z pesto; piwnica w przekroju
    tag(T.trattoria);
    seed(21);
    casa({ x0: 46, x1: 62, y0: 97, y1: 110, h: 15, wall: 'genY', shut: 'shutG', R: 2, chim: 2 });
    for (let x = 47; x <= 61; x++) for (let z = 4; z <= 6; z++) set(x, 110, z, z === 6 ? 'wineR' : x % 4 === 2 ? 'door' : 'hutIn');
    for (let x = 47; x <= 61; x++) set(x, 111, 7, x % 2 ? 'awnG' : 'awnW');
    for (const [x, y] of [[49, 114], [54, 114], [59, 114], [51, 117], [57, 117]]) {
      set(x, y, 4, 'wood'); set(x, y, 5, (x + y) % 2 ? 'awnR' : 'awnW');
      person(x - 1, y, 4); if (h3(x, y, 5) < 0.7) person(x + 1, y, 4);
    }
    set(54, 114, 5, 'pesto'); set(51, 117, 5, 'genWh'); set(51, 117, 6, 'pesto');
    person(56, 112, 4, 'cWhite');
    for (let x = 46; x <= 61; x++) for (let z = -9; z <= -2; z++) {
      let m: Mat = 'celB';
      for (const c of [50, 57]) { const dx = Math.abs(x - c); if (dx <= 3 && z >= -8 && z <= -3 - Math.floor((dx * dx) / 4)) m = dx === 0 && z === -4 ? 'tunLight' : z <= -7 && dx <= 2 ? (dx % 2 ? 'barr1' : 'barr2') : 'tunD'; }
      set(x, N - 1, z, m);
    }
    light({ x: 54, y: 115, z: 7, r: 14, c: WARM, p: 0.95 });

    // pasticceria: stara witryna z pandolce, na poziomie placu San Lorenzo
    tag(T.pasticceria);
    casa({ x0: 36, x1: 43, y0: 80, y1: 95, h: 14, wall: 'genC', shut: 'shutG', R: 2, chim: 1, z0: 3 });
    for (let y = 82; y <= 93; y++) for (let z = 4; z <= 6; z++) set(43, y, z, z === 6 ? 'gold' : y === 88 ? 'door' : y % 3 === 0 ? 'wood2' : 'shop');
    for (let y = 81; y <= 94; y++) set(44, y, 7, y % 2 ? 'awnR' : 'gold');
    for (const y of [83, 85, 90, 92]) { set(44, y, 4, 'wood2'); set(44, y, 5, 'pand'); }
    set(44, 85, 6, 'olive2'); set(44, 90, 6, 'tree3');
    seed(13); person(46, 87, 4); person(47, 91, 4, 'cRed');
    light({ x: 45, y: 88, z: 5, r: 10, c: WARM, p: 0.95 });
    tag(0);
  }

  /** czy pole leży na trasie przechodnia (z marginesem 1), żeby stali ludzie nie stali im na drodze */
  const onWalk = (x: number, y: number) => WALK.some((p) => x >= Math.min(p[0], p[2]) - 1 && x <= Math.max(p[0], p[2]) + 1 && y >= Math.min(p[1], p[3]) - 1 && y <= Math.max(p[1], p[3]) + 1);
  /* ---------- smaczki bez opisów (jak mural w Neapolu): Fabrizio De André ---------- */
  // Bez portretu, nazwiska i tekstów piosenek: tylko skojarzenia dla tych, którzy wiedzą.
  function buildEasterEggs() {
    // creuza wzdłuż zachodniej krawędzi, od zaułka trattorii pod górę; na stopniach siedzi ktoś z gitarą („Crêuza de mä”)
    for (let x = 0; x <= 43; x++) {
      for (const y of [116, 117, 118]) { const L = lev(x, y); set(x, y, L, y === 117 ? ((x & 1) ? 'brickR' : 'stoneG') : (x + y) & 1 ? 'stoneG' : 'wallS'); for (let z = L + 1; z <= L + 3; z++) set(x, y, z, 0); }
      const L = lev(x, 119); if (x % 2 === 0) set(x, 119, L + 1, 'wallS');
    }
    for (const x of [8, 22, 38]) lamp(x, 119, lev(x, 119));
    const gx = 25, gy = 117, gz = lev(gx, gy);
    set(gx, gy, gz + 1, 'cGrey'); set(gx, gy, gz + 2, 'skin');
    set(gx + 1, gy, lev(gx + 1, gy) + 1, 'jeans');
    set(gx, gy - 1, gz + 1, 'wood'); set(gx, gy - 1, gz + 2, 'wood2'); set(gx, gy - 1, gz + 3, 'wood2');
    light({ x: gx + 0.5, y: gy + 0.5, z: gz + 3, r: 6, c: WARM, p: 0.7 });
    // Via del Campo 29 rosso: biała tabliczka z czerwonym numerem (sklepy w Genui mają numery „rosso”), w witrynie gitary
    const DIG: Record<string, string[]> = { '2': ['111', '001', '111', '100', '111'], '9': ['111', '101', '111', '001', '111'], r: ['00', '11', '10', '10', '10'] };
    B(66, 77, 118, 118, 5, 11, 'genWh');
    let px = 67;
    for (const ch of ['2', '9', 'r']) { DIG[ch].forEach((row, r) => [...row].forEach((c, i) => { if (c === '1') set(px + i, 118, 10 - r, 'genR'); })); px += DIG[ch][0].length + 1; }
    for (let x = 66; x <= 75; x++) for (let z = 1; z <= 3; z++) set(x, 118, z, z === 3 ? 'genBk' : x === 75 ? 'door' : 'shop');
    for (const x of [67, 70, 73]) { set(x, 119, 1, 'wood'); set(x, 119, 2, 'wood2'); }
    light({ x: 70, y: 119.5, z: 2, r: 7, c: WARM, p: 0.8 });
  }

  function buildPeople() {
    seed(1492);
    const spots: [number, number, number, number][] = [[78, 84, 4, 116], [85, 102, 2, 16], [44, 63, 82, 93], [30, 43, 20, 50], [85, 100, 101, 118], [27, 29, 4, 108]];
    for (const [x0, x1, y0, y1] of spots) for (let i = 0; i < (x1 - x0) * (y1 - y0) / 30; i++) {
      const x = x0 + ((rnd() * (x1 - x0 + 1)) | 0), y = y0 + ((rnd() * (y1 - y0 + 1)) | 0), z = lev(x, y) + 1;
      if (z < 1 || onWalk(x, y)) continue;
      if (!get(x, y, z) && !get(x, y, z + 1) && !get(x + 1, y, z) && !get(x, y + 1, z) && !get(x - 1, y, z) && !get(x, y - 1, z)) person(x, y, z);
    }
  }

  /* ---------- Recco: domy w pastelach, focacceria na promenadzie, łodzie na kamykach (działka (1, 0), na wschód) ---------- */
  // Lokalnie: x na południe, y na zachód. Morze od południa (duże x), za domami zielone zbocze z wiaduktem kolei.
  function buildRecco() {
    const shore = (y: number) => 28 + Math.round(Math.sin(y / 5) * 1.2);
    plot(1, 0, T.recco, (x, y) => {
      const s = shore(y);
      if (x >= s) return 'sea1';
      if (x >= s - 4) return h3(x, y, 2) < 0.5 ? 'pebl' : 'pebl2';
      if (x >= 20) return (x + y) & 1 ? 'paveL' : 'side1';
      return x <= 6 ? grass(x, y) : 'cobble';
    }, () => {
      for (let y = 0; y < 40; y++) for (let x = shore(y); x < 40; x++) {
        set(x, y, 0, 0);
        for (let z = -1; z >= -6; z--) { const k = h3(x, y, z); set(x, y, z, z === -1 ? (x - shore(y) < 2 ? (k < 0.6 ? 'seaS' : 'sea3') : k < 0.3 ? 'sea3' : k < 0.65 ? 'sea1' : 'sea2') : z >= -3 ? 'sea2' : k < 0.5 ? 'sand' : 'sand2'); }
      }
      // zbocze z gajem oliwnym i wiadukt kolei z łukami
      for (let x = 0; x <= 6; x++) for (let y = 0; y < 40; y++) { const L = 6 - x; for (let z = 1; z <= L; z++) set(x, y, z, z === L ? grass(x, y) : 'wallS'); if (L > 0 && h3(x, y, 9) < 0.18) { set(x, y, L + 1, 'trunk'); set(x, y, L + 2, h3(x, y, 1) < 0.5 ? 'olive1' : 'olive2'); } }
      for (let y = 0; y < 40; y++) {
        const pier = y % 7 === 3;
        for (let z = 1; z <= 11; z++) for (const x of [5, 6]) if (pier || z >= 10 || (z === 9 && y % 7 !== 0)) if (!get(x, y, z) || z > 6 - x) set(x, y, z, z === 11 ? (y % 2 ? 'rail' : 'wood2') : 'brickR');
      }
      // domy przy promenadzie
      seed(57);
      let y = 0;
      const cols: Mat[] = ['genY', 'genP', 'genR', 'genO', 'genC', 'genP', 'genY'];
      let i = 0;
      while (y < 39) {
        const wy = y === 14 ? 7 : 4 + ((rnd() * 3) | 0), y1 = Math.min(39, y + wy);
        casa({ x0: 8, x1: 19, y0: y, y1, h: 11 + ((rnd() * 5) | 0), wall: cols[i++ % cols.length], shops: y !== 14, z0: 0, R: 2 });
        y = y1 + 1;
        if (y < 14 && y + 5 > 14) y = 14;
      }
      // focacceria: piec z ogniem w witrynie, okrągłe miedziane blachy z focaccią col formaggio na ladzie
      for (let yy = 14; yy <= 21; yy++) for (let z = 1; z <= 3; z++) set(19, yy, z, z === 3 ? 'gold' : yy >= 16 && yy <= 18 ? (z === 1 ? 'fire' : 'celB') : yy === 20 ? 'door' : 'shop');
      for (let yy = 14; yy <= 21; yy++) set(20, yy, 4, yy % 2 ? 'awnR' : 'awnW');
      B(20, 20, 14, 21, 1, 1, 'wood2');
      for (const cy of [15, 19]) { set(20, cy, 2, 'copper'); set(20, cy + 1, 2, 'copper'); set(21, cy, 1, 'iron'); }
      for (const cy of [15, 16, 19, 20]) set(20, cy, 2, h3(cy, 2, 3) < 0.5 ? 'recc' : 'reccB');
      for (const [x, yy] of [[23, 13], [23, 22]]) { set(x, yy, 1, 'wood'); set(x, yy, 2, 'recc'); person(x, yy - 1, 1); person(x, yy + 1, 1); }
      person(21, 17, 1, 'cWhite');
      light({ x: 21, y: 17, z: 3, r: 10, c: WARM, p: 0.95 });
      // łodzie na kamykach i parasole
      for (const [x, yy, c] of [[24, 3, 'boatB'], [25, 8, 'boatG'], [24, 28, 'boatR'], [25, 33, 'boatB']] as [number, number, string][]) B(x, x, yy, yy + 2, 1, 1, (_x, b) => (b === yy + 1 ? 'boatW' : c));
      for (const yy of [12, 18, 24]) { B(26, 26, yy, yy, 1, 3, 'iron'); B(25, 27, yy - 1, yy + 1, 4, 4, (a, b) => (a === 26 && b === yy ? 'awnW' : 'awnR')); }
      for (const yy of [6, 26, 36]) light({ x: 21, y: yy, z: 5, r: 11, c: WARM, p: 0.7 });
    });
  }

  /* ---------- Pra’: szklarnie z bazylią na tarasach nad morzem (działka (1, 2), na zachód) ---------- */
  function buildPra() {
    const fl = (x: number) => (x >= 18 ? 1 : x >= 10 ? 3 : 5);
    plot(1, 2, T.basilico, (x, y) => (x >= 31 ? 'sea1' : x >= 28 ? ((x + y) % 2 ? 'ballast' : 'rail') : x >= 25 ? 'cobble' : 'soil'), () => {
      for (let y = 0; y < 40; y++) for (let x = 31; x < 40; x++) {
        set(x, y, 0, 0);
        for (let z = -1; z >= -6; z--) { const k = h3(x, y, z); set(x, y, z, z === -1 ? (x === 31 ? 'stoneL' : k < 0.3 ? 'sea3' : k < 0.65 ? 'sea1' : 'sea2') : z >= -3 ? 'sea2' : k < 0.5 ? 'sand' : 'sand2'); }
      }
      for (let y = 0; y < 40; y++) for (const x of [28, 29]) set(x, y, 0, y % 2 ? 'rail' : 'ballast');
      // tarasy (fasce) z murkami z kamienia na sucho
      for (let y = 0; y < 40; y++) for (let x = 0; x <= 24; x++) {
        const L = fl(x);
        for (let z = 1; z <= L; z++) set(x, y, z, z === L ? (h3(x, y, 4) < 0.5 ? 'soil' : 'soil2') : 'wallS');
      }
      // szklarnie: szklane ściany i dach, front od południa otwarty co drugie pole, w środku rzędy bazylii
      const serra = (x0: number, x1: number, y0: number, y1: number) => {
        const L = fl(x0), H = 4;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const e = x === x0 || x === x1 || y === y0 || y === y1;
          for (let z = L + 1; z <= L + H; z++) {
            if (!e) { if (z === L + 1) set(x, y, z, (x - x0) % 2 ? 'basil' : y % 2 ? 'basil2' : 'soil'); continue; }
            const front = x === x1 || y === y1;
            set(x, y, z, front && z < L + H && (x + y) % 3 !== 0 ? 0 : (x + y + z) % 4 === 0 ? 'iron' : 'serra');
          }
          const k = Math.min(y - y0, y1 - y);
          set(x, y, L + H + 1, k >= 1 ? 'serra' : 0);
          if (k >= 3) set(x, y, L + H + 2, 'genGl');
        }
      };
      serra(19, 23, 2, 14); serra(19, 23, 17, 30);
      serra(11, 16, 3, 19); serra(11, 16, 22, 36);
      serra(2, 8, 2, 16);
      // rzędy bazylii w polu na dolnym tarasie
      for (let y = 33; y <= 38; y++) for (let x = 19; x <= 23; x++) if (y % 2) set(x, y, 2, (x + y) % 3 ? 'basil' : 'basil2');
      // dom gospodarza i stół z marmurowym moździerzem
      seed(61);
      casa({ x0: 1, x1: 8, y0: 24, y1: 36, h: 10, wall: 'genP', z0: 5, R: 2, roof: ['terra', 'terra2'] });
      set(9, 30, 6, 'wood'); set(9, 30, 7, 'genWh'); set(9, 30, 8, 'pesto'); set(9, 31, 6, 'wood'); set(9, 31, 7, 'basil2');
      person(9, 29, 6, 'cGreen');
      seed(63); person(20, 16, 2, 'cBlue'); person(13, 21, 4, 'cWhite');
      // skrzynki z bazylią przy drodze
      for (const yy of [6, 8, 10]) { set(26, yy, 1, 'wood'); set(26, yy, 2, 'basil2'); }
      light({ x: 9, y: 30, z: 8, r: 9, c: WARM, p: 0.85 });
    });
  }

  /* ---------- ruch (współrzędne kafla głównego) ---------- */
  const WALK = [
    [82, 4, 82, 118, 3.2], [83, 116, 83, 6, 3.6], [82, 60, 82, 20, 2.6], [86, 10, 100, 10, 2.4], [92, 102, 92, 118, 2.2],
    [46, 85, 62, 85, 3], [60, 90, 46, 90, 2.8], [30, 25, 43, 25, 3], [43, 45, 30, 45, 2.6], [27, 6, 27, 108, 3.4], [29, 100, 29, 10, 3],
  ];
  const sea = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && lev(x, y) < 0 && !diga(x, y) && !(x >= 101 && x <= 112 && y >= 5 && y <= 16) && !(x >= 85 && x <= 101 && y >= 67 && y <= 74);
  function actors(t: number) {
    const o: number[] = [];
    WALK.forEach((p, i) => {
      const len = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]), s = (t * p[4] + i * 13.7) % (len * 2), u = (s < len ? s : len * 2 - s) / len;
      const x = Math.round(p[0] + (p[2] - p[0]) * u), y = Math.round(p[1] + (p[3] - p[1]) * u), z = lev(x, y) + 1;
      o.push(x, y, z, i % 3 ? M.pInk : M.jeans, x, y, z + 1, M[COATS[(i * 3) % COATS.length]], x, y, z + 2, i % 4 === 3 ? M.skin2 : M.skin);
    });
    // prom wypływa z portu za falochron i wraca
    const fu = (t * 2.4) % 260, fy = Math.round(fu < 130 ? -10 + fu : 250 - fu);
    for (let j = 0; j < 9; j++) for (const dx of [0, 1, 2]) { const x = 116 + dx, y = fy + j; if (!sea(x, y)) continue; o.push(x, y, 0, M.boatW, x, y, 1, j % 3 ? M.tramWin : M.boatW); if (j >= 2 && j <= 6 && dx === 1) o.push(x, y, 2, j === 4 ? M.boatB : M.boatW); }
    // łodzie rybackie w basenie portu
    for (let i = 0; i < 2; i++) {
      const a = t * 0.12 + i * 3.1, x = Math.round(96 + Math.cos(a) * (5 + i * 3)), y = Math.round(30 + i * 52 + Math.sin(a) * (8 + i * 3));
      for (let j = 0; j < 3; j++) if (sea(x, y + j)) { o.push(x, y + j, 0, i ? M.boatG : M.boatB); if (j === 1) o.push(x, y + j, 1, M.cYel); }
    }
    // mewy nad portem i nad Lanterną
    for (let i = 0; i < 9; i++) {
      const a = t * (0.45 + i * 0.06) + i * 1.7, rr = 6 + (i % 4) * 4, cx = i < 5 ? 95 : 100, cy = i < 5 ? 60 : 109;
      const x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, (i < 5 ? 10 : 30) + (i % 3) * 4 + Math.round(Math.sin(t * 1.5 + i) * 2), M.pig1);
    }
    // wagonik kolejki zębatej jedzie pod górę i z powrotem
    const fu2 = (t * 1.6) % 56, cx = Math.round(fu2 < 28 ? 28 - fu2 : fu2 - 28);
    for (let k = 0; k < 3; k++) { const x = cx + k; if (x < 0 || x > 29) continue; for (const y of [112, 113]) { const z = lev(x, y) + 1; o.push(x, y, z, M.tramY, x, y, z + 1, k === 1 ? M.tramWin : M.tramY, x, y, z + 2, M.tramRoof); } }
    return o;
  }

  // ruch na działkach (współrzędne świata)
  function plotActors(t: number, o: number[]) {
    // Pra’: pociąg wzdłuż wybrzeża
    const px = SLOT[1], py = SLOT[2], u = (t * 5) % 90, ty = Math.round(-25 + u);
    for (let k = 0; k < 18; k++) { const y = ty + k; if (y < 0 || y > 39) continue; for (const x of [28, 29]) o.push(px + x, py + y, 1, k % 6 === 0 ? M.iron : M.trainW, px + x, py + y, 2, k % 3 === 1 ? M.trainWin : M.trainW); }
    // Recco: żaglówka i pływacy
    const rx = SLOT[1], ry = SLOT[0], bu = (t * 1.4) % 50, by = Math.round(bu < 25 ? 6 + bu : 56 - bu);
    for (let i = 0; i < 4; i++) o.push(rx + 35, ry + by + i, 0, i === 0 || i === 3 ? M.boatW : M.boatB);
    for (let z = 1; z <= 4; z++) o.push(rx + 35, ry + by + 2, z, z === 1 ? M.iron : M.boatW);
    for (let i = 0; i < 4; i++) { const x = rx + 31 + (i % 2), y = ry + 6 + i * 8, b = Math.sin(t * 2 + i) > 0 ? 0 : -1; o.push(x, y, b, M.skin); }
  }

  buildGround(); buildWaterfront(); buildCathedral(); buildDeFerrari(); buildCaruggi(); buildHills(); buildPort(); buildFood(); buildPeople();
  buildEasterEggs();
  buildRecco(); buildPra();
  return { actors, plotActors };
}

export const GENOVA: City = {
  id: 'genova', name: 'Genova', label: 'GENOVA',
  lede: 'Genoa climbs from the port in terraces. On the waterfront are the Sottoripa arcade, with a focacceria and a sciamadda baking farinata, the painted Palazzo San Giorgio, the Porto Antico and the Lanterna lighthouse. Higher up are the striped cathedral of San Lorenzo, a trattoria in the narrow lanes and an old pastry shop. Two plots are built along the coast: Recco to the east, for focaccia col formaggio, and the basil greenhouses of Pra’ to the west.',
  alt: 'Isometric pixel-art model of Genoa seen from the sea: blue water with a breakwater, a ferry and fishing boats, a wooden galleon and a glass sphere in the old port, a white crane mast, and on a cape a tall stone lighthouse painted with a red cross on white. Along the quay, an arcade of ochre and pink houses with a focaccia shop and a glowing wood oven, and a red palace with painted figures. Behind, the city rises in terraces of tall pastel houses with grey slate roofs: the cathedral with black and white stripes and a dome, a square with a round bronze fountain, red and white palaces on a long street, and green hills with a fort and a cog railway. Next to it, a seaside town with pastel houses, boats on the pebbles and a focaccia shop with copper trays, and terraces of glass greenhouses full of basil above a coastal railway.',
  dishes: ['pesto-genovese', 'focaccia-genovese', 'focaccia-di-recco', 'farinata', 'pansoti', 'torta-pasqualina', 'cappon-magro', 'pandolce-genovese', 'cima-alla-genovese', 'sardenaira'],
  sparkle: [99, 109, 46],
  // Tylko miejsca związane z jedzeniem. San Lorenzo, San Giorgio, port, Lanterna i De Ferrari są scenografią bez tagów.
  tags: [
    { id: 'focacceria', name: 'Focacceria · Sottoripa', text: 'A focacceria under the Sottoripa arcade by the port. Genoese focaccia, fugassa in dialect, is thin, oily and golden, with dimples on top.', dishes: ['focaccia-genovese'], more: [
      ['Breakfast', 'The most common Genoese breakfast: a slice of focaccia dipped in a cappuccino.']],
      src: [['Italy Segreta: the best bakeries for focaccia in Genova', 'https://italysegreta.com/the-8-best-bakeries-for-focaccia-in-genova/']] },
    { id: 'sciamadda', name: 'Sciamadda · farinata', text: 'A shop with a big wood-fired oven. Farinata bakes in wide copper pans, and slices of torta pasqualina wait on the counter.', dishes: ['farinata', 'torta-pasqualina'], more: [
      ['Farinata', 'A thin cake of chickpea flour, water, extra virgin olive oil and salt. The heat of the wood oven turns it crisp and golden.'],
      ['Antica Sciamadda', 'In via San Giorgio, a few steps from the port. Its flagship has always been farinata from the wood-fired oven.'],
      ['Torta pasqualina', 'A pie of chard and prescinseua, a fresh Genoese curd, with whole eggs set in the filling. Tradition says cooks stacked 33 sheets of pastry, in homage to Christ.']],
      src: [['Visit Genoa: farinata', 'https://www.visitgenoa.it/en/farinata-di-ceci'], ['Gambero Rosso International: the best farinata in Liguria', 'https://www.gamberorossointernational.com/news/where-to-eat-the-best-farinata-in-liguria/'], ['Visit Genoa: torta pasqualina', 'https://www.visitgenoa.it/en/torta-pasqualina']] },
    { id: 'trattoria', name: 'Trattoria · caruggi', text: 'A trattoria in the caruggi, the narrow lanes of the old town, with tables in the alley. Pasta with pesto, pansoti with walnut sauce, and cappon magro at Christmas.', dishes: ['pesto-genovese', 'pansoti', 'cappon-magro'], more: [
      ['Pesto', 'Seven ingredients: Genoese basil, extra virgin olive oil, aged Parmesan or Grana Padano, Sardinian pecorino, pine nuts, garlic and coarse salt. It is crushed in a marble mortar with an olive-wood pestle.'],
      ['Pansoti', 'Pasta parcels filled with preboggion, a mix of wild herbs, with borage and chard. They are traditionally dressed with walnut sauce.'],
      ['Cappon magro', 'Layers of fish and vegetables with green sauce. It is eaten mainly at Christmas and New Year.']],
      src: [['Visit Genoa: pesto alla genovese', 'https://www.visitgenoa.it/en/pesto-alla-genovese'], ['Visit Genoa: pansoti', 'https://www.visitgenoa.it/en/pansoti-'], ['Visit Genoa: walnut sauce', 'https://www.visitgenoa.it/en/salsa-di-noci'], ['Visit Genoa: cappon magro', 'https://www.visitgenoa.it/en/cappon-magro']] },
    { id: 'pasticceria', name: 'Pasticceria · pandolce', text: 'An old pastry shop by the cathedral square, with pandolce in the window: the Genoese Christmas cake.', dishes: ['pandolce-genovese'], more: [
      ['At the table', 'The youngest of the family plants an olive or laurel branch on top of the pandolce. One slice is kept for the poor man who comes to the door.']],
      src: [['Visit Genoa: pandolce', 'https://www.visitgenoa.it/en/pandolce-genovese-pandoce']] },
    { id: 'recco', name: 'Recco · focaccia col formaggio', text: 'East of Genoa, on the coast: a focacceria on the seafront in Recco, pastel houses, and boats pulled up on the pebbles.', dishes: ['focaccia-di-recco'], more: [
      ['The dough', 'Two sheets of dough of soft-wheat flour, olive oil, water and salt, stretched by hand thinner than a millimetre, with fresh soft cow’s-milk cheese between them.'],
      ['Where', 'Only in Recco and the neighbouring towns of Avegno, Sori and Camogli. Recco alone makes about two million portions a year.'],
      ['The label', 'A PGI since January 2015 (Commission Implementing Regulation (EU) 2015/39).']],
      src: [['Regulation (EU) 2015/39', 'https://eur-lex.europa.eu/eli/reg_impl/2015/39/oj/eng'], ['Product specification (Genoa Chamber of Commerce)', 'https://www.ge.camcom.gov.it/it/promuovi/prodotti-tipici/prodotti-dop-e-igp/disciplinare_focaccia_di_recco_settembre_2024.pdf']] },
    { id: 'basilico', name: 'Pra’ · basil greenhouses', text: 'West of Genoa, at Pra’, basil greenhouses stand on terraces above the sea and the railway, right next to the houses. This is the basil for pesto.', dishes: ['pesto-genovese'], more: [
      ['Under glass', 'Basil sold fresh is almost always grown under shelter, all year round. In the region it grows both in greenhouses and in open fields.'],
      ['The label', 'Basilico Genovese has been a PDO since 2005 (Commission Regulation (EC) No 1623/2005).']],
      src: [['Regulation (EC) 1623/2005', 'https://eur-lex.europa.eu/eli/reg/2005/1623/oj/eng'], ['Google Arts & Culture (Italian Ministry of Agriculture): Basilico Genovese', 'https://artsandculture.google.com/story/basilico-genovese/bAXhAeQ-MhoA8A'], ['Città Metropolitana di Genova: the basil park at Pra’ (2013)', 'https://www.cittametropolitana.genova.it/it/node/16359']] },
  ],
  build,
};
