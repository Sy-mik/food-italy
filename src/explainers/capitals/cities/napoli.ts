// Neapol od strony morza. Widz stoi na południowym zachodzie: z przodu zatoka, na nabrzeżu Castel dell’Ovo,
// Castel Nuovo, port i Piazza del Plebiscito, za nimi gęste stare miasto i wzgórze Vomero z Castel Sant’Elmo,
// a z prawej nad wszystkim szeroki Wezuwiusz z dwoma wierzchołkami (Monte Somma po lewej, Gran Cono po prawej).
// Osie kafla: +x to południe, +y to zachód. Skala jest umowna: odległości są ściśnięte, a zamki, plac i wulkan
// powiększone, żeby dało się je rozpoznać. Zespół placu jest odbity lustrzanie (bazylika od wschodu), bo inaczej
// kolumnada stałaby tyłem do widza. Opisy mają tylko miejsca związane z jedzeniem (pizzeria, Caffè Gambrinus,
// zatoka, Wezuwiusz z tarasami pomidorów na zboczu); reszta to scenografia bez tagów.
// Działka (0, 2): bawoły i caseificio pod Castel Volturno. Działka (2, 1): cytryny w Sorrento.
// Działka (2, 0): makaron w Gragnano. Działka (1, 2): port, targ rybny, małże i Macellum w Pozzuoli. Mural z Maradoną (easter egg) jest na tylnej
// ścianie kamienicy przy północnej krawędzi kafla (buildMural). Poprzednie plansze leżą w
// /mnt/project-files/food-italy/app-capitals-archive/.
import { M, h3 } from '../materials';
import { MO, N, SLOT, ZMIN, type City, type CityActors, type Mat, type World } from '../engine';

// Pola wokół miasta stoją w prawdziwych kierunkach od Neapolu, nie w slotach siatki 3×3 (zasady: docs/ZASADY-PLANSZ.md).
// Współrzędne świata w układzie SLOT (kafel główny zajmuje 52..171), +x południe, +y zachód; kierunki z plot-geo.ts:
// Wezuwiusz na wschód (14 km), tarasy pomidorów na jego południowym podnóżu, Gragnano dalej na południowy wschód (28 km),
// Sorrento na południe z odchyleniem na wschód (26 km, za zatoką). Pozzuoli (zachód) i Castel Volturno (północny zachód)
// zostały w slotach (1, 2) i (0, 2), bo te wypadają we właściwych kierunkach. Odległości są ściśnięte.
const P_VOL = [120, -24], P_GRA = [220, -52], P_LIM = [200, 52];
const RAD = Math.PI / 180, SCX = 128, SCY = 112;   // środek łuku zatoki leży poza kaflem
const gs = (t: number) => Math.exp(-t * t);
/** kąt punktu widziany ze środka zatoki, w stopniach (176 = Chiaia, 204 = cypel, 225 = port, 255 = pod Wezuwiuszem) */
const ang = (x: number, y: number) => { const a = Math.atan2(y - SCY, x - SCX) / RAD; return a < 0 ? a + 360 : a; };
const coastR = (a: number) => 78 - 8 * gs((a - 204) / 4.5) + 3 * gs((a - 229) / 8) + 0.9 * Math.sin(a * 0.9) + 0.6 * Math.sin(a * 2.3 + 1);
/** odległość od brzegu: dodatnia na lądzie, ujemna na morzu */
const dSea = (x: number, y: number) => Math.hypot(x - SCX, y - SCY) - coastR(ang(x, y));
/** punkt na wybrzeżu: kąt i odległość od brzegu w głąb lądu */
const at = (a: number, ds: number): [number, number] => { const r = coastR(a) + ds; return [Math.round(SCX + Math.cos(a * RAD) * r), Math.round(SCY + Math.sin(a * RAD) * r)]; };
const bump = (x: number, y: number, cx: number, cy: number, r: number, h: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * d)); };
const cone = (x: number, y: number, cx: number, cy: number, r: number, h: number, p: number) => { const d = Math.hypot(x - cx, y - cy) / r; return d >= 1 ? 0 : h * Math.pow(1 - d, p); };

// Wezuwiusz: szeroka podstawa o wklęsłych zboczach, na niej dwa stożki. Gran Cono (ścięty, z kraterem) jest wyższy
// i stoi z prawej, Monte Somma niższa z lewej, między nimi wyraźne siodło. Oba wierzchołki leżą prawie na tej samej
// przekątnej (x + y), bo w rzucie izometrycznym to, co dalej, wypada wyżej na ekranie i Somma przerastałaby stożek.
const VX = 78, VY = 19, GX = 80, GY = 17, SX = 63, SY = 28, VCITY = 6.5;   // do VCITY miasto wchodzi na dolne zbocza
const VBARE = 24, VSCRUB = 15;   // od VBARE goła skała, od VSCRUB zarośla, niżej las
// Próba z 8 grudnia 2026: wulkan nie stoi już na kaflu, tylko w tle na własnym, dużym polu (buildVolcano, World.field).
// Na kaflu jego wysokość jest zerowa, więc wschodni brzeg zajmują przedmieścia, pola i miasteczka; gałęzie kodu
// dla zboczy na kaflu zostały, ale nic nie rysują. Jeśli próba zostaje, trzeba je usunąć.
function vesu(_x: number, _y: number) { return 0; }
/** strugi zastygłej lawy schodzące ze stożka */
const flow = (x: number, y: number) => { const a = Math.atan2(y - GY, x - GX), d = Math.hypot(x - GX, y - GY); return d < 30 && h3(Math.round(a * 8 + Math.sin(d / 5) * 0.8), 5, 5) < 0.22; };
// wzgórza: Vomero i Capodimonte
const VOX = 22, VOY = 100;
const vomero = (x: number, y: number) => bump(x, y, VOX, VOY, 22, 18);
const capod = (x: number, y: number) => bump(x, y, 4, 40, 15, 8);
/** wysepka Castel dell’Ovo z nabrzeżem Borgo Marinari */
const islet = (x: number, y: number) => x >= 68 && x <= 83 && y >= 84 && y <= 92 && !((x === 68 || x === 83) && (y === 84 || y === 92));
// wyrównane tarasy pod duże budowle: [x0, x1, y0, y1, wysokość]
const FLATS = [[15, 33, 55, 67, 6], [28, 59, 46, 83, 2], [58, 73, 48, 64, 1]];
/** wysokość terenu; -1 = morze */
function height(x: number, y: number) {
  if (islet(x, y)) return 0;
  const ds = dSea(x, y); if (ds <= 0) return -1;
  for (const [a, b, c, d, h] of FLATS) if (x >= a && x <= b && y >= c && y <= d) return h;
  // szczyt Vomero jest ścięty na płasko pod zamek
  return Math.max(0, Math.round(Math.min(vesu(x, y) > 1 ? 99 : 22, (Math.min(8, ds / 5.5) + vesu(x, y) + vomero(x, y) + capod(x, y))) * Math.min(1, ds / 4)));
}
/** dzielnice: 1 stare miasto, 2 Chiaia i Vomero, 3 pas przy porcie, 4 przedmieścia i pola, 5 miasteczka pod wulkanem, 0 nic */
function zone(x: number, y: number) {
  const v = vesu(x, y), ds = dSea(x, y);
  if (ds < 1) return 0;
  if (v > VCITY) return v < 9.5 && ds < 18 ? 5 : 0;
  if (x > 92) return 5;
  if (y < 24) return 4;
  if (x > 57 && y <= 50) return 3;
  if (capod(x, y) > 2.5) return 0;
  if ((x <= 36 && y <= 80) || (x <= 57 && y <= 46)) return vomero(x, y) > 5 ? 2 : 1;
  return 2;
}
/** tarasy na działce: wysokość pola w zależności od y */
const lev = (y: number) => (y < 3 ? 5 : y < 9 ? 3 : y < 16 ? 2 : y < 23 ? 1 : 0);
// tynki: żółty tuf, ochra, pompejańska czerwień, róż, krem
const WALLS: Mat[] = ['tuff1', 'napO', 'napP', 'napR', 'napW', 'stC', 'stY', 'stO', 'stP', 'tuff2', 'napO', 'stY', 'tuff1', 'napP'];
const ROOFS: (Mat | null)[] = [null, 'roofM', null, 'slate', 'terra', null, 'napG', 'roofM', 'terra2', null, 'stoneS', null];
const ELEG: Mat[] = ['napW', 'stC', 'napP', 'stY', 'tuff1', 'stP', 'napW', 'stO'];
/** punkt na łamanej dla u z zakresu 0..1 */
function along(pts: number[][], u: number): [number, number] {
  let L = 0; const seg: number[] = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  let s = u * L;
  for (let i = 0; i < seg.length; i++) { if (s <= seg[i] || i === seg.length - 1) { const k = Math.min(1, s / seg[i]); return [Math.round(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k), Math.round(pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k)]; } s -= seg[i]; }
  return [pts[0][0], pts[0][1]];
}

function build(w: World): CityActors {
  const { T, tag, set, get, B, light, chimney, seed, rnd, grass, plot, palazzo, person, topZ } = w;
  const WARM = [1, 0.8, 0.45], WHITE = [1, 0.96, 0.88];
  const HS = new Int8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) HS[y * N + x] = height(x, y);
  const H = (x: number, y: number) => (x < 0 || y < 0 || x >= N || y >= N ? -1 : HS[y * N + x]);
  const villa = (x: number, y: number) => { const a = ang(x, y), ds = dSea(x, y); return a >= 176 && a <= 197 && ds > 4.2 && ds < 8.2; };
  const promenade = (x: number, y: number) => ang(x, y) < 200 && dSea(x, y) < 4.2;
  /** rodzaj pola za miastem: 0 łąka, 1 rzędy upraw, 2 gaj */
  const patch = (x: number, y: number) => { const k = h3(x >> 3, y >> 3, 21); return k < 0.3 ? 1 : k < 0.55 ? 2 : 0; };
  // prostokąty bez zwykłej zabudowy (place, zamki, miejsca z jedzeniem, Spaccanapoli)
  const blocked: number[][] = [[28, 59, 46, 83], [58, 73, 48, 64], [15, 36, 55, 67], [12, 32, 90, 110], [33, 37, 95, 106], [0, 12, 33, 47], [27, 28, 24, 92], [0, 7, 51, 70]];
  const isBlocked = (x: number, y: number) => blocked.some(([a, b, c, d]) => x >= a && x <= b && y >= c && y <= d);
  const disc = (cx: number, cy: number, r: number, z0: number, z1: number, m: Mat | ((x: number, y: number, z: number) => Mat | 0)) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if (Math.hypot(x - cx, y - cy) <= r) for (let z = z0; z <= z1; z++) { const k = typeof m === 'function' ? m(x, y, z) : m; if (k) set(x, y, z, k); }
  };

  /* ---------- teren, morze, wulkan ---------- */
  function buildGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const h = H(x, y), ds = dSea(x, y), n = h3(x, y, 7);
      if (h < 0) {
        tag(T.sea);
        for (let z = -1; z >= ZMIN; z--) {
          const k = h3(x, y, z);
          set(x, y, z, z === -1 ? (ds > -2.4 ? (k < 0.7 ? 'seaS' : 'sea3') : ds > -7 ? (k < 0.45 ? 'sea3' : 'sea1') : k < 0.25 ? 'sea3' : k < 0.62 ? 'sea1' : 'sea2') : z >= -4 ? 'sea2' : z >= -7 ? (k < 0.5 ? 'sand' : 'sand2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
        }
        continue;
      }
      const v = vesu(x, y), volc = v > VCITY && !islet(x, y), zn = zone(x, y);
      let top: Mat;
      if (islet(x, y)) top = y >= 91 ? 'stoneL' : n < 0.5 ? 'tufU1' : 'tufU2';
      else if (volc) top = v >= VBARE || (v >= 12 && flow(x, y)) ? (n < 0.45 ? 'vesA' : n < 0.8 ? 'vesB' : 'vesC')
        : v >= VSCRUB ? (n < 0.3 ? 'vesB' : n < 0.68 ? 'scrub1' : n < 0.94 ? 'scrub2' : 'broom')
        : n < 0.42 ? 'pop2' : n < 0.78 ? 'tree2' : 'scrub2';
      else if (ds < 1.3) top = 'stoneL';
      else if (promenade(x, y)) top = ds < 3 ? ((x + y) & 1 ? 'paveL' : 'trav') : n < 0.5 ? 'bas1' : 'bas2';
      else if (villa(x, y) || capod(x, y) > 2.5 || (vomero(x, y) > 4 && vomero(x, y) < 15.5)) top = grass(x, y);
      else if (zn === 1) top = n < 0.5 ? 'bas1' : 'bas2';
      else if (zn === 4 || (zn === 5 && ds > 5)) top = patch(x, y) === 1 ? (x % 2 ? 'soil' : n < 0.5 ? 'tomG' : 'pop2') : grass(x, y);
      else top = n < 0.5 ? 'side1' : 'side2';
      tag(volc ? T.vesuvio : 0);
      for (let z = 0; z <= h; z++) set(x, y, z, z === h ? top : volc ? (h3(x, y, z) < 0.5 ? 'lava2' : 'soil2') : h3(x >> 1, y >> 1, z) < 0.5 ? 'tuff1' : 'tuff2');
      tag(0);
      for (let z = -1; z >= ZMIN; z--) {
        const k = h3(x, y, z);
        set(x, y, z, z === -1 ? 'bed' : z >= -9 ? (k < 0.05 ? 'stoneS' : h3(x >> 1, y >> 1, z) < 0.5 ? 'tuff1' : 'tuff2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
      }
    }
    // białe głazy falochronu wzdłuż promenady
    for (let a = 175; a <= 199; a += 0.7) { const [x, y] = at(a, -1.6 + h3(Math.round(a * 3), 2, 2)); if (H(x, y) < 0 && h3(x, y, 5) < 0.75) { set(x, y, -1, 'stoneL'); if (h3(x, y, 6) < 0.4) set(x, y, 0, 'gran1'); } }
  }

  /* ---------- kamienica: okna co drugie pole, płaski dach z nadbudówkami; stoi na najniższym polu działki ---------- */
  function block(x0: number, y0: number, sx: number, sy: number, hh: number, wall: Mat, roof: Mat | null, shop = false, steep = 4) {
    let lo = 99, hi = -1;
    for (let y = y0; y < y0 + sy; y++) for (let x = x0; x < x0 + sx; x++) { const h = H(x, y); if (h < 0 || isBlocked(x, y) || get(x, y, h + 1)) return false; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > steep) return false;
    const top = hi + hh;
    for (let y = y0; y < y0 + sy; y++) for (let x = x0; x < x0 + sx; x++) {
      const ex = x === x0 || x === x0 + sx - 1, ey = y === y0 || y === y0 + sy - 1, al = ex ? y - y0 : x - x0;
      for (let z = lo + 1; z <= top; z++) {
        const f = z - hi, k = h3(x, y, z);
        let m: Mat = wall;
        if (ex !== ey && al % 2 === 1 && f >= 1 && f < hh) { if (f % 2 === 0) m = k < 0.55 ? 'winD' : k < 0.82 ? 'winL' : 'shutG'; else if (f === 1 && shop) m = 'shop'; }
        set(x, y, z, m);
      }
      set(x, y, top + 1, roof ?? ((x + y) & 1 ? 'terrF' : 'terrF2'));
    }
    // nadbudówki i zbiorniki na dachu
    if (!roof && sx * sy >= 15) { const r = rnd(); if (r < 0.55) set(x0 + 1 + ((r * 40) | 0) % (sx - 2), y0 + 1, top + 2, r < 0.25 ? 'napW' : r < 0.4 ? 'silo' : 'terrF2'); if (r > 0.8) set(x0 + sx - 2, y0 + sy - 2, top + 2, 'tree3'); }
    if (h3(x0, y0, 31) < 0.14) light({ x: x0 + sx, y: y0 + sy, z: hi + 2, r: 8, c: WARM, p: 0.75 });
    return true;
  }
  /** pinia: wysoki pień i płaska korona */
  function pine(x: number, y: number) {
    const h = H(x, y); if (h < 0) return;
    B(x, x, y, y, h + 1, h + 4, 'trunk');
    B(x - 2, x + 2, y - 1, y + 1, h + 5, h + 5, (a, b) => (Math.abs(a - x) === 2 && b !== y ? 0 : 'tree2')); B(x - 1, x + 1, y, y, h + 6, h + 6, 'tree3');
  }
  function palm(x: number, y: number) {
    const h = H(x, y); if (h < 0) return;
    B(x, x, y, y, h + 1, h + 3, 'palmT'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, h + 4, dx || dy ? 'palmL2' : 'palmL');
  }

  /* ---------- nabrzeże: Castel dell’Ovo, Castel Nuovo, port, promenada ---------- */
  function buildWaterfront() {
    // Castel dell’Ovo: masywny blok z żółtego tufu na wysepce, niższy bastion od strony morza, grobla do brzegu
    B(69, 78, 85, 89, 1, 7, (x, y, z) => (z >= 3 && z <= 5 && y === 89 && x % 3 === 1 ? 'winD' : h3(x, y, z) < 0.5 ? 'tufU1' : h3(x, y, z) < 0.8 ? 'tufU2' : 'tuff2'));
    B(70, 76, 86, 88, 8, 9, (x, y, z) => (h3(x, y, z) < 0.5 ? 'tufU1' : 'tufU2'));
    B(71, 73, 86, 87, 10, 10, 'tufU2');
    B(79, 82, 85, 89, 1, 4, (x, y, z) => (z === 4 && (x + y) % 2 ? 0 : h3(x, y, z) < 0.5 ? 'tufU1' : 'tufU2'));
    for (let x = 62; x <= 68; x++) for (const y of [86, 87]) if (H(x, y) < 0) { set(x, y, -1, x % 3 ? 'stoneL' : 'gran1'); set(x, y, 0, 'stoneL'); }
    // Borgo Marinari: kilka niskich domów na nabrzeżu pod zamkiem
    for (const [x, m] of [[70, 'napO'], [74, 'napP'], [78, 'napW']] as [number, Mat][]) { B(x, x + 2, 90, 91, 1, 2, (a, _b, z) => (z === 1 && a === x + 1 ? 'winD' : m)); B(x, x + 2, 90, 91, 3, 3, 'terra'); }
    light({ x: 76, y: 91, z: 4, r: 13, c: WARM, p: 0.85 }); light({ x: 70, y: 91, z: 6, r: 12, c: WARM, p: 0.6 });

    // Castel Nuovo: mury z tufu, pięć okrągłych baszt z ciemnego piperna, między dwiema biały łuk triumfalny
    B(61, 70, 51, 61, 2, 7, (x, y, z) => (z === 7 && (x === 61 || x === 70 || y === 51 || y === 61) && (x + y) % 2 ? 0 : h3(x, y, z) < 0.5 ? 'pietraF' : 'tufU2'));
    B(63, 68, 53, 59, 6, 7, 0);
    for (const [cx, cy] of [[61, 51], [70, 51], [61, 61], [66, 62], [70, 61]]) {
      disc(cx, cy, 2.3, 2, 3, (x, y, z) => (h3(x, y, z) < 0.5 ? 'bas1' : 'bas2'));
      disc(cx, cy, 1.9, 4, 10, (x, y, z) => (h3(x, y, z) < 0.5 ? 'bas1' : 'bas2'));
      disc(cx, cy, 2.3, 11, 11, (x, y) => ((x + y) % 2 ? 'bas2' : 0));
    }
    B(63, 64, 62, 62, 2, 8, (_x, _y, z) => (z <= 4 ? 'arcade' : z === 8 ? 'mar3' : 'mar1'));
    light({ x: 64, y: 65, z: 5, r: 13, c: WARM, p: 0.8 }); light({ x: 73, y: 56, z: 5, r: 12, c: WARM, p: 0.6 });

    // Stazione Marittima: molo z długim białym dworcem, przy nim statek wycieczkowy
    for (let y = 48; y <= 68; y++) for (let x = 77; x <= 82; x++) if (H(x, y) < 0) { set(x, y, -1, 'gran1'); set(x, y, 0, y === 68 || x === 77 || x === 82 ? 'kerb' : 'stoneL'); }
    B(78, 81, 52, 65, 1, 3, (x, y, z) => (z === 2 && (x === 81 || y === 65) && (x + y) % 2 ? 'arD' : 'arW'));
    B(78, 81, 52, 65, 4, 4, 'roofM'); B(79, 80, 64, 65, 5, 6, 'arT');
    B(85, 89, 52, 68, -1, 1, (x, y, z) => ((y === 68 && x !== 87) || (y === 67 && (x === 85 || x === 89)) ? 0 : z === -1 ? 'boatB' : 'boatW'));
    B(85, 89, 53, 65, 2, 4, (x, y, z) => ((x === 89 || y === 65) && z < 4 && (x + y) % 2 ? 'tramWin' : 'boatW'));
    B(86, 88, 55, 62, 5, 5, 'boatW'); B(87, 87, 57, 58, 6, 7, 'cYel'); set(87, 57, 8, 'boatB'); set(87, 58, 8, 'boatB');
    light({ x: 90, y: 66, z: 4, r: 12, c: WHITE, p: 0.7 }); light({ x: 83, y: 67, z: 4, r: 12, c: WHITE, p: 0.6 });
    // promy przy Molo Beverello
    for (const [fx, fy] of [[73, 63], [75, 68]]) { B(fx, fx + 1, fy, fy + 4, 0, 0, 'boatW'); B(fx, fx + 1, fy + 1, fy + 3, 1, 1, (_x, y) => (y % 2 ? 'tramWin' : 'boatW')); set(fx, fy + 2, 2, 'boatB'); }
    // port towarowy: kontenery, dwie suwnice, statek
    const BOX: Mat[] = ['cRed', 'cBlue', 'cOrange', 'cTeal', 'cWhite'];
    for (let a = 236; a <= 246; a += 1.6) { const [x, y] = at(a, 2.5), h = H(x, y); if (h >= 0 && H(x + 1, y) >= 0 && !get(x, y, h + 1)) { const m = BOX[Math.round(a * 3) % 5]; set(x, y, h + 1, m); set(x + 1, y, H(x + 1, y) + 1, m); if (Math.round(a) % 2) set(x, y, h + 2, 'cOrange'); } }
    for (const a of [238.5, 244]) { const [x, y] = at(a, 0.6), h = Math.max(0, H(x, y)); B(x, x, y, y, h + 1, h + 6, 'cRed'); B(x, x, y + 1, y + 3, h + 6, h + 6, 'cRed'); set(x, y + 3, h + 5, 'iron'); }
    const [gx, gy] = at(241, -5);
    B(gx, gx + 8, gy, gy + 2, -1, 0, (_x, _y, z) => (z === -1 ? 'boatR' : 'iron')); B(gx + 1, gx + 5, gy, gy + 2, 1, 1, (x, y) => BOX[(x + y) % 4]); B(gx + 7, gx + 8, gy, gy + 2, 1, 2, 'boatW');
    // magazyny portowe z cegły wzdłuż nabrzeża
    for (const d of [232.5, 236.5, 241, 245.5]) { const [x, y] = at(d, 7); block(x - 2, y - 1, 6, 3, 2, 'cBrick', 'roofM'); }
    // falochron z czerwoną latarnią na końcu
    for (let x = 66; x <= 97; x++) for (const y of [73, 74]) if (H(x, y) < 0) { set(x, y, -1, 'gran1'); if (y === 73 || x % 5 === 0) set(x, y, 0, h3(x, y, 3) < 0.5 ? 'gran1' : 'gran2'); }
    B(97, 97, 73, 74, 0, 0, 'stoneL'); B(97, 97, 73, 73, 1, 3, 'cRed'); set(97, 73, 4, 'globe');
    light({ x: 97, y: 73, z: 5, r: 10, c: [1, 0.5, 0.4], p: 0.9 });
    for (const a of [222, 233, 240, 246]) { const [x, y] = at(a, 1); light({ x, y, z: 4, r: 13, c: WHITE, p: 0.55 }); }

    // promenada: palmy i sznur latarni wzdłuż zatoki, pinie na skraju
    for (let a = 177; a <= 198; a += 2.6) { const [x, y] = at(a, 3.6); palm(x, y); }
    for (let a = 176; a <= 200; a += 3) { const [x, y] = at(a, 2); light({ x, y, z: H(x, y) + 3, r: 10, c: WARM, p: 0.9 }); }
    seed(41);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (villa(x, y) && H(x, y) >= 0 && !get(x, y, H(x, y) + 1) && rnd() < 0.5) { const r = rnd(), h = H(x, y); set(x, y, h + 1, r < 0.3 ? 'tree1' : r < 0.7 ? 'tree2' : 'tree3'); if (r < 0.35) set(x, y, h + 2, 'tree2'); }
    for (const [x, y] of [[7, 112], [14, 116], [44, 116], [3, 104]]) pine(x, y);
    // hotele przy via Partenope, na nasadzie cypla
    block(56, 84, 5, 4, 4, 'napW', null, true); block(56, 90, 5, 4, 3, 'napP', null, true);
  }

  /* ---------- Piazza del Plebiscito: półkole kolumnady z kopułą bazyliki, naprzeciw czerwony Palazzo Reale ---------- */
  function buildPiazza() {
    const CX = 47.5, CY = 66, G = 2;
    const paved = (x: number, y: number) => (y <= CY ? Math.hypot(x - CX, y - CY) <= 9.6 : x >= 38 && x <= 57 && y <= 77);
    for (let y = 54; y <= 77; y++) for (let x = 36; x <= 59; x++) if (paved(x, y)) set(x, y, G, (x + y) % 4 === 0 ? 'side2' : (x + y) & 1 ? 'trav' : 'paveL');
    // rotunda z kopułą, dwie małe kopuły po bokach
    disc(CX, 53, 5.4, G + 1, G + 7, (_x, _y, z) => (z === G + 7 ? 'colS2' : 'napW'));
    for (let k = 0; k < 6; k++) disc(CX, 53, 5.4 * Math.cos((k / 6) * 1.48), G + 8 + k, G + 8 + k, (x, y) => (Math.abs(x - CX) < 1 || Math.abs(y - 53) < 1 ? 'domeRib' : k % 2 ? 'domeL2' : 'domeL'));
    B(47, 48, 53, 53, G + 14, G + 15, 'colS');
    for (const cx of [40.5, 54.5]) { disc(cx, 55.5, 2.3, G + 1, G + 3, 'napW'); disc(cx, 55.5, 2.3, G + 4, G + 4, 'domeL'); disc(cx, 55.5, 1.3, G + 5, G + 5, 'domeL2'); }
    // portyk: sześć kolumn i trójkątny fronton
    B(43, 52, 58, 58, G + 1, G + 4, (x) => (x === 47 || x === 48 ? 'arcade' : 'napW'));
    for (const x of [43, 45, 47, 48, 50, 52]) B(x, x, 59, 59, G + 1, G + 4, 'colS');
    B(42, 53, 58, 59, G + 5, G + 5, 'colS2'); B(44, 51, 59, 59, G + 6, G + 6, 'colS'); B(46, 49, 59, 59, G + 7, G + 7, 'colS');
    // ramiona kolumnady: kolumny na tle ciemnej wnęki, na nich belka
    const seen = new Set<number>(); let i = 0;
    for (const s of [-1, 1]) for (let f = 30; f <= 92; f += 2) {
      const x = Math.round(CX + s * 9.6 * Math.sin(f * RAD)), y = Math.round(CY - 9.6 * Math.cos(f * RAD)), key = y * N + x;
      if (seen.has(key)) continue; seen.add(key); i++;
      for (let z = G + 1; z <= G + 3; z++) set(x, y, z, i % 2 ? 'colS' : 'arcade');
      set(x, y, G + 4, 'colS2'); set(x + s, y, G + 4, 'colS2');
      for (let z = G + 1; z <= G + 3; z++) if (!get(x + s, y, z)) set(x + s, y, z, 'napW');
    }
    // dwa pomniki konne przed kolumnadą
    for (const x of [43, 52]) { set(x, 65, G + 1, 'colS2'); set(x, 65, G + 2, 'bronze'); set(x, 66, G + 2, 'bronze'); set(x, 65, G + 3, 'bronze'); }
    // Palazzo Reale: długa czerwono-szara fasada
    B(38, 57, 78, 82, G + 1, G + 5, (x, y, z) => (z === G + 1 || z === G + 5 || x % 4 === 2 ? 'napG' : (y === 82 || y === 78) && z === G + 3 && x % 2 ? 'winD' : x === 57 && z === G + 3 && y % 2 ? 'winD' : 'napR'));
    B(38, 57, 78, 82, G + 6, G + 6, (x, y) => ((x + y) & 1 ? 'terrF' : 'terrF2'));
    light({ x: 47, y: 68, z: G + 3, r: 16, c: WHITE, p: 0.75 }); light({ x: 47, y: 60, z: G + 6, r: 12, c: WARM, p: 0.7 });
  }

  /* ---------- wzgórza: Castel Sant’Elmo i biała Certosa nad miastem, czerwona Reggia w parku Capodimonte ---------- */
  function buildHills() {
    const ez = 22;
    for (let y = VOY - 9; y <= VOY + 9; y++) for (let x = VOX - 9; x <= VOX + 9; x++) {
      const dx = Math.abs(x - VOX), dy = Math.abs(y - VOY);
      if (dx + dy <= 9 && Math.max(dx, dy) <= 6) for (let z = Math.max(0, H(x, y)) + 1; z <= ez + 6; z++) { if (z === ez + 6 && (dx + dy > 7 || Math.max(dx, dy) > 5)) continue; set(x, y, z, z === ez + 3 && (x + y) % 4 === 0 && dx + dy > 7 ? 'winD' : h3(x, y, z) < 0.5 ? 'tuff1' : h3(x, y, z) < 0.85 ? 'tuff2' : 'tufU2'); }
    }
    B(VOX - 2, VOX + 2, VOY - 2, VOY + 1, ez + 7, ez + 7, 'tuff2');
    // Certosa di San Martino: biały klasztor na krawędzi wzgórza, pod zamkiem
    const cz = Math.max(H(33, 97), H(36, 104));
    B(33, 36, 96, 105, Math.min(H(36, 96), H(36, 105)) + 1, cz + 3, (x, y, z) => (z === cz + 2 && (x === 36 || y === 105) && (x + y) % 2 ? 'winD' : 'napW'));
    B(33, 36, 96, 105, cz + 4, cz + 4, (x, y) => ((x + y) & 1 ? 'terra' : 'terra2')); B(33, 34, 96, 97, cz + 5, cz + 6, 'napW'); set(33, 96, cz + 7, 'terra');
    light({ x: 32, y: 110, z: ez + 4, r: 14, c: WARM, p: 0.7 }); light({ x: 37, y: 106, z: cz + 3, r: 11, c: WARM, p: 0.6 });
    // Reggia di Capodimonte
    const rz = H(6, 40);
    B(3, 9, 36, 43, Math.min(H(9, 43), rz) + 1, rz + 3, (x, y, z) => (z === rz + 2 && (x === 9 || y === 43) && (x + y) % 2 ? 'winD' : x === 9 && y % 3 === 0 ? 'napG' : 'napR'));
    B(3, 9, 36, 43, rz + 4, rz + 4, 'napG');
    for (const [x, y] of [[11, 31], [2, 50], [12, 46]]) pine(x, y);
  }

  /* ---------- jedzenie: pizzeria przy Spaccanapoli, Gambrinus przy placu, łodzie na zatoce ---------- */
  function buildFood() {
    // pizzeria: biały dom z czerwonym szyldem, paszcza pieca, markiza i komin, który zawsze dymi; przed nią placyk ze stolikami
    const zx = 18, zy = 58, pz = 6;
    tag(T.pizzeria);
    for (let y = 56; y <= 66; y++) for (let x = 16; x <= 33; x++) if (x < zx || x > zx + 6 || y < zy || y > zy + 6) set(x, y, pz, (x + y) & 1 ? 'trav' : 'paveL');
    B(zx, zx + 6, zy, zy + 6, pz + 1, pz + 5, (x, y, z) => (z === pz + 4 && (x === zx + 6 || y === zy + 6) ? 'pizzSign'
      : y === zy + 6 && (x === zx + 2 || x === zx + 3) && z <= pz + 2 ? 'ovenG'
      : x === zx + 6 && (y === zy + 3 || y === zy + 4) && z <= pz + 2 ? 'door'
      : z === pz + 2 && ((y === zy + 6 && x === zx + 5) || (x === zx + 6 && y === zy + 1)) ? 'winL' : 'napW'));
    B(zx, zx + 6, zy, zy + 6, pz + 6, pz + 6, (x, y) => ((x + y) & 1 ? 'terra' : 'terra2'));
    for (let y = zy; y <= zy + 6; y++) set(zx + 7, y, pz + 3, y % 2 ? 'awnR' : 'awnW');
    set(zx + 1, zy + 1, pz + 7, 'chim'); set(zx + 1, zy + 1, pz + 8, 'chimT'); chimney(zx + 1, zy + 1, pz + 9, true);
    [[10, 0], [10, 3], [10, 6], [13, 1], [13, 5], [15, 3], [1, 8], [4, 8]].forEach(([dx, dy], i) => { set(zx + dx, zy + dy, pz + 1, 'wood'); set(zx + dx, zy + dy, pz + 2, i % 2 ? 'awnW' : 'awnR'); });
    light({ x: zx + 9, y: zy + 7, z: pz + 3, r: 13, c: [1, 0.65, 0.3], p: 1 });

    // Caffè Gambrinus: kremowa kamienica w rogu placu, złoty szyld, biało-zielone markizy i stoliki
    const gx = 30, gy = 70, gz = 2;
    tag(T.gambrinus);
    B(gx, gx + 5, gy, gy + 7, gz + 1, gz + 6, (x, y, z) => (z === gz + 4 && (x === gx + 5 || y === gy + 7) ? 'gold'
      : z <= gz + 2 && ((x === gx + 5 && (y - gy) % 2 === 1) || (y === gy + 7 && (x - gx) % 2 === 1)) ? 'shop'
      : z === gz + 5 && ((x === gx + 5 && (y - gy) % 2 === 1) || (y === gy + 7 && (x - gx) % 2 === 1)) ? 'winD' : 'napW'));
    B(gx, gx + 5, gy, gy + 7, gz + 7, gz + 7, (x, y) => ((x + y) & 1 ? 'terrF' : 'terrF2'));
    for (let y = gy; y <= gy + 7; y++) set(gx + 6, y, gz + 3, y % 2 ? 'awnW' : 'awnG');
    for (let x = gx; x <= gx + 5; x++) set(x, gy + 8, gz + 3, x % 2 ? 'awnW' : 'awnG');
    for (let y = 68; y <= 83; y++) for (let x = 28; x <= 37; x++) if ((x < gx || x > gx + 5 || y < gy || y > gy + 7) && !get(x, y, gz + 1)) set(x, y, gz, (x + y) & 1 ? 'trav' : 'paveL');
    for (const [x, y] of [[37, 71], [37, 73], [37, 75], [31, 80], [33, 81], [35, 80]]) if (!get(x, y, gz + 1)) { set(x, y, gz + 1, 'iron'); set(x, y, gz + 2, 'awnW'); }
    light({ x: 37, y: 76, z: gz + 3, r: 11, c: WARM, p: 0.95 });

    // łodzie rybackie na zatoce i przy Borgo Marinari
    tag(T.sea);
    const hulls: Mat[] = ['boatB', 'boatW', 'boatR', 'boatG'];
    [[70, 94], [73, 95], [77, 94], [81, 95], [96, 86], [104, 98], [90, 104], [110, 70], [58, 104], [100, 52], [112, 112]].forEach(([x, y], i) => {
      if (H(x, y) >= 0 || H(x, y + 2) >= 0) return;
      B(x, x, y, y + 2, 0, 0, hulls[i % 4]);
      if (i > 3 && i % 3 === 1) { set(x, y + 1, 1, 'iron'); set(x, y + 1, 2, 'boatW'); set(x, y + 1, 3, 'boatW'); set(x, y + 2, 2, 'boatW'); } else set(x, y + 1, 1, i % 2 ? 'cYel' : 'cWhite');
    });
    tag(0);
  }

  /* ---------- zabudowa ---------- */
  function buildCity() {
    seed(1139);
    const all = (x0: number, y0: number, sx: number, sy: number, z: number) => zone(x0, y0) === z && zone(x0 + sx - 1, y0) === z && zone(x0, y0 + sy - 1) === z && zone(x0 + sx - 1, y0 + sy - 1) === z;
    // kościoły starego miasta: nawa, kopuła z majoliki, dzwonnica
    for (const [x0, y0] of [[10, 36], [38, 30], [19, 72], [47, 38]]) {
      const g = Math.max(H(x0, y0), H(x0 + 7, y0 + 6));
      B(x0, x0 + 7, y0, y0 + 6, Math.min(H(x0, y0), H(x0 + 7, y0 + 6)) + 1, g + 5, (x, y, z) => (z === g + 3 && (x === x0 + 7 || y === y0 + 6) && (x + y) % 3 === 0 ? 'winD' : 'stC'));
      B(x0, x0 + 7, y0, y0 + 6, g + 6, g + 6, 'terrF2');
      disc(x0 + 4.5, y0 + 3, 2.6, g + 7, g + 7, 'stC');
      for (let k = 0; k < 3; k++) disc(x0 + 4.5, y0 + 3, 2.6 * Math.cos((k / 3) * 1.35), g + 8 + k, g + 8 + k, (x, y, z) => (h3(x, y, z) < 0.3 ? 'majG' : 'majY'));
      set(x0 + 4, y0 + 3, g + 11, 'colS');
      B(x0, x0 + 1, y0 + 5, y0 + 6, g + 6, g + 10, 'tuff2'); B(x0, x0 + 1, y0 + 5, y0 + 6, g + 11, g + 11, 'terra');
    }
    // stare miasto: długie, wąskie kwartały między prostymi ulicami; Spaccanapoli zostaje pusta (x = 27, 28)
    for (const x0 of [1, 10, 19, 29, 38, 47]) for (let y0 = 24; y0 <= 78; y0 += 4) {
      const r1 = rnd(), r2 = rnd();
      if (!all(x0, y0, 8, 3, 1)) continue;
      block(x0, y0, 8, 3, 5 + ((r1 * 4) | 0), WALLS[(r2 * 97 | 0) % WALLS.length], ROOFS[(r1 * 89 | 0) % ROOFS.length]);
    }
    // Chiaia i Vomero: większe, jaśniejsze kamienice, na stoku rzadziej
    for (let y0 = 48; y0 <= 114; y0 += 6) for (let x0 = 2; x0 <= 113; x0 += 6) {
      const r1 = rnd(), r2 = rnd(), cx = x0 + 2, cy = y0 + 2, vo = vomero(cx, cy);
      if (!all(x0, y0, 5, 5, 2) || villa(cx, cy) || promenade(cx, cy) || dSea(x0 + 4, y0 + 2) < (ang(cx, cy) < 199 ? 9 : 4)) continue;
      if (r1 > (vo > 5 && vo < 15 ? 0.7 : 0.97)) continue;
      block(x0, y0, 5, 5, 5 + ((r2 * 3) | 0), ELEG[(r2 * 97 | 0) % ELEG.length], ROOFS[(r1 * 89 | 0) % ROOFS.length], vo < 3, 6);
    }
    // pas przy porcie
    for (let y0 = 26; y0 <= 46; y0 += 5) for (let x0 = 58; x0 <= 88; x0 += 7) {
      const r1 = rnd(), r2 = rnd();
      if (!all(x0, y0, 6, 4, 3) || dSea(x0 + 5, y0 + 3) < 5.5 || r1 > 0.92) continue;
      block(x0, y0, 6, 4, 4 + ((r2 * 3) | 0), WALLS[(r2 * 97 | 0) % WALLS.length], ROOFS[(r1 * 89 | 0) % ROOFS.length]);
    }
    // przedmieścia za miastem
    for (let y0 = 1; y0 <= 20; y0 += 6) for (let x0 = 1; x0 <= 52; x0 += 7) {
      const r1 = rnd(), r2 = rnd();
      if (!all(x0, y0, 5, 4, 4) || r1 > 0.5) continue;
      block(x0, y0, 5, 4, 2 + (r2 < 0.5 ? 1 : 0), WALLS[(r2 * 97 | 0) % WALLS.length], r2 > 0.6 ? 'terra' : null);
    }
    // miasteczka pod wulkanem
    for (let y0 = 1; y0 <= 52; y0 += 4) for (let x0 = 74; x0 <= 116; x0 += 4) {
      const r1 = rnd(), r2 = rnd(), ds = dSea(x0 + 1, y0 + 1);
      if (!all(x0, y0, 3, 3, 5) || ds < 3 || r1 > (ds < 12 ? 0.62 : 0.3)) continue;
      block(x0, y0, 3, 3, 2 + (r2 < 0.35 ? 1 : 0), WALLS[(r2 * 97 | 0) % WALLS.length], r2 > 0.5 ? 'terra' : null);
    }
    // drzewa: stok Vomero, park Capodimonte, lasy i gaje
    seed(77);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const h = H(x, y); if (h < 0 || get(x, y, h + 1) || isBlocked(x, y)) continue;
      const r = rnd(), vo = vomero(x, y), v = vesu(x, y), zn = zone(x, y);
      if ((vo > 4 && vo < 15.5 && r < 0.3) || (capod(x, y) > 2.5 && r < 0.4)) { set(x, y, h + 1, r < 0.1 ? 'tree3' : r < 0.2 ? 'tree1' : 'tree2'); if (r < 0.08) set(x, y, h + 2, 'tree3'); }
      else if (v > VCITY && v < VSCRUB && zn !== 5 && r < 0.2) { tag(T.vesuvio); set(x, y, h + 1, r < 0.1 ? 'tree2' : 'pop2'); tag(0); }
      else if (zn === 4) { const k = patch(x, y); if (k === 2 ? x % 3 === 0 && y % 3 === 0 : k === 0 && r < 0.05) set(x, y, h + 1, k === 2 ? ((x + y) % 2 ? 'olive1' : 'olive2') : 'tree2'); }
    }
    // pola pomidorów między miasteczkami pod wulkanem
    tag(T.vesuvio);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const v = vesu(x, y), h = H(x, y);
      if (h < 0 || zone(x, y) !== 5 || v < 2 || get(x, y, h + 1) || h3(x >> 3, y >> 3, 12) < 0.4) continue;
      if (x % 2) { set(x, y, h, 'soil'); continue; }
      set(x, y, h, h3(x, y, 6) < 0.5 ? 'tomG' : 'tomG2'); if (h3(x, y, 8) < 0.3) set(x, y, h + 1, 'tomR');
    }
    tag(0);
  }

  /* ---------- pole w tle: Wezuwiusz. Szeroki masyw za miastem, poza siatką działek ---------- */
  // Wzór: widok z zatoki (zdjęcie od Szymona, 8 grudnia 2026): masyw kilka razy szerszy niż wyższy, dwa łagodne szczyty
  // daleko od siebie (Somma z lewej, Gran Cono z prawej), płytkie siodło, długie zbocza i miasteczka u podnóża.
  // Pole to elipsa wyciągnięta wzdłuż przekątnej planszy, więc na ekranie leży poziomo. Stoi na wschód od kafla
  // (P_VOL), jak naprawdę: z miejsca widza w tle po prawej. Proporcja szczytów z danych (1281 m i 1132 m).
  // Na zboczach (dawniej osobna działka i osobna plansza, połączone 8 grudnia 2026): od zachodu obserwatorium
  // (Osservatorio Vesuviano, 1841, najstarsze obserwatorium wulkanologiczne na świecie) i ścieżka zakosami na krawędź
  // krateru z turystami; od południa, u podnóża, tarasy pomidorów z murkami z lawy i dom z pękami piennolo pod portykiem.
  // Umowne: kształt, jęzor lawy, dym (dziś z krateru unoszą się tylko słabe opary), ptaki, pinie, domy, kolor obserwatorium.
  let crater = [0, 0, 0], vo = [0, 0], vh: (x: number, y: number) => number = () => 0, trailAt: (p: number) => [number, number] = () => [0, 0];
  function buildVolcano() {
    const FS = 125, FC = 62, AU = 80, AV = 38, UG = 22, US = -26, CR = 3.5, Q = Math.SQRT1_2;
    const ss = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
    /** u: wzdłuż masywu (w prawo na ekranie), v: w stronę widza */
    const uv = (x: number, y: number): [number, number] => [((x - FC) - (y - FC)) * Q, ((x - FC) + (y - FC)) * Q];
    const xy = (u: number, v: number): [number, number] => [Math.round(FC + (u + v) * Q), Math.round(FC + (v - u) * Q)];
    const dG = (u: number, v: number) => Math.hypot((u - UG) / 1.6, v), dS = (u: number, v: number) => Math.hypot((u - US) / 1.8, v);
    const aG = (u: number, v: number) => Math.atan2(v, (u - UG) / 1.6) / RAD;
    const hump = (d: number, h: number) => (d >= 24 ? 0 : h * Math.pow(1 - d / 24, 1.2));
    const raw = (x: number, y: number) => {
      const [u, v] = uv(x, y), e = Math.hypot(u / AU, v / AV);
      if (e > 1) return -1;
      const base = 30 * Math.pow(1 - e, 1.1), d = dG(u, v);
      let c = hump(Math.max(d, CR), 52);
      if (d < CR) c -= 6 * (1 - (d / CR) * (d / CR)); else c *= 1 - 0.08 * Math.pow(Math.abs(Math.sin(Math.atan2(v, u - UG) * 7)), 2) * ss((d - 5) / 4);
      return Math.max(0, Math.round(base + Math.max(c, hump(dS(u, v), 37)) + (h3(x >> 1, y >> 1, 4) - 0.5) * 1.6 * ss((14 - c) / 8)));
    };
    // tarasy pomidorów u południowego podnóża (prostokąt w układzie pola), dom z portykiem przy ich dolnym brzegu
    const TER = [94, 112, 36, 50], HOUSE = [100, 107, 45, 48], PORCH = [100, 107, 49, 50];
    // obserwatorium na zachodnim zboczu; oba budynki są wcięte w stok (teren wyrównany do najniższego pola pod nimi,
    // murek oporowy wypada za budynkiem, od strony góry), bo na stromym zboczu stałyby na wysokim cokole
    const [ox, oy] = xy(UG - 19, 13), OBS = [ox - 3, ox + 2, oy - 2, oy + 1];
    const inR = (x: number, y: number, r: number[]) => x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3];
    let HP = 99, OP = 99;
    for (let y = HOUSE[2]; y <= PORCH[3]; y++) for (let x = HOUSE[0]; x <= HOUSE[1]; x++) HP = Math.min(HP, raw(x, y));
    for (let y = OBS[2]; y <= OBS[3]; y++) for (let x = OBS[0]; x <= OBS[1]; x++) OP = Math.min(OP, raw(x, y));
    const inTer = (x: number, y: number) => inR(x, y, TER) && !inR(x, y, HOUSE) && !inR(x, y, PORCH);
    const hv = (x: number, y: number) => {
      const r = raw(x, y); if (r < 0) return r;
      if (inR(x, y, HOUSE) || inR(x, y, PORCH)) return HP;
      if (inR(x, y, OBS)) return OP;
      if (inTer(x, y)) return (r >> 1) << 1;
      return r;
    };
    /** ścieżka na krater: zakosy na zachodnim zboczu stożka, od obserwatorium do krawędzi */
    const TR0 = 13, TR1 = CR + 0.8, tri = (r: number) => { const p = (r / 3) % 1; return p < 0.5 ? p * 2 : 2 - p * 2; };
    const tAng = (r: number) => 118 + 22 * tri(r);
    const trail = (x: number, y: number) => { const [u, v] = uv(x, y), r = dG(u, v); if (r < TR1 || r > TR0) return false; const da = Math.abs(((aG(u, v) - tAng(r) + 540) % 360) - 180); return da * RAD * r < 0.9; };
    const lava = (x: number, y: number) => { const [u, v] = uv(x, y), d = dG(u, v); return d > 4 && v > 0 && v < 26 && Math.abs(u - UG + 6 * Math.sin(v / 5) + v * 0.35) < 1.2 + v * 0.1; };
    const kind = (x: number, y: number) => h3(x >> 3, y >> 3, 21);
    const town = (x: number, y: number) => { const [, v] = uv(x, y); return v > 12 && !inR(x, y, [TER[0] - 3, TER[1] + 3, TER[2] - 3, TER[3] + 3]) && h3(x >> 2, y >> 2, 31) < 0.42; };
    const surface = (x: number, y: number, h: number, steep: number): Mat => {
      const n = h3(x, y, 7), [u, v] = uv(x, y), onS = hump(dS(u, v), 37) > hump(dG(u, v), 52) + 1;
      if (inR(x, y, OBS)) return (x + y) % 2 ? 'paveL' : 'trav';
      if (inR(x, y, HOUSE) || inR(x, y, PORCH)) return 'aia';
      if (inTer(x, y)) return x % 2 ? 'soil' : 'soil2';
      if (trail(x, y)) return n < 0.6 ? 'aia' : 'vesB';
      if (dG(u, v) < CR - 0.5) return n < 0.5 ? 'vesC' : 'lava2';
      if (lava(x, y)) return n < 0.4 ? 'lava1' : n < 0.8 ? 'lava2' : 'lava3';
      if (steep >= 4) return n < 0.5 ? 'vesC' : 'lava3';
      if (h >= (onS ? 50 : 45)) return n < 0.45 ? 'vesA' : n < 0.8 ? 'vesB' : 'vesC';
      if (h >= (onS ? 42 : 32)) return n < 0.3 ? 'vesB' : n < 0.68 ? 'scrub1' : n < 0.94 ? 'scrub2' : 'broom';
      if (h >= 9) return n < 0.42 ? 'pop2' : n < 0.78 ? 'tree2' : 'scrub2';
      if (town(x, y)) return n < 0.5 ? 'side1' : 'side2';
      const k = kind(x, y);
      return k < 0.35 ? (x % 3 ? 'soil' : 'soil2') : k < 0.6 ? (x % 2 ? 'soil' : 'tomG') : grass(x, y);
    };
    const HOUSE_M: Mat[] = ['napP', 'napO', 'napW', 'tuff1', 'napR'];
    w.field(P_VOL[0] - FC, P_VOL[1] - FC, FS, FS, T.vesuvio, (x, y) => { const h = hv(x, y); return h < 0 ? 0 : h === 0 ? surface(x, y, 0, 0) : 'soil2'; }, () => {
      for (let y = 0; y < FS; y++) for (let x = 0; x < FS; x++) {
        const h = hv(x, y); if (h < 0) continue;
        const nb = [hv(x + 1, y), hv(x - 1, y), hv(x, y + 1), hv(x, y - 1)], edge = nb.some((v) => v < 0);
        const steep = Math.max(...nb.map((v) => (v < 0 ? 0 : Math.abs(h - v)))), ter = inTer(x, y) || inR(x, y, HOUSE) || inR(x, y, PORCH) || inR(x, y, OBS);
        if (h > 0) {
          const low = edge ? 1 : Math.max(1, Math.min(h, ...nb) - 1);
          // murki tarasów z ciemnego kamienia lawowego
          for (let z = low; z < h; z++) set(x, y, z, ter ? (h3(x, y, z) < 0.5 ? 'bas1' : 'lava3') : h >= 38 ? (h3(x, y, z) < 0.5 ? 'vesC' : 'lava1') : h3(x, y, z) < 0.5 ? 'lava2' : 'soil2');
          set(x, y, h, surface(x, y, h, steep));
        }
        const n = h3(x, y, 9);
        if (lava(x, y) || trail(x, y) || inR(x, y, OBS) || inR(x, y, HOUSE) || inR(x, y, PORCH)) continue;
        if (inTer(x, y)) {
          // rzędy pomidorów co drugie pole, tyczki co kilka pól, czerwone owoce
          if (x % 2) continue;
          set(x, y, h + 1, h3(x, y, 6) < 0.5 ? 'tomG' : 'tomG2');
          if (y % 5 === 2) { set(x, y, h + 2, 'stake'); set(x, y, h + 3, 'stake'); } else if (h3(x, y, 8) < 0.45) set(x, y, h + 2, 'tomR');
        } else if (h < 9 && town(x, y)) {
          // miasteczka u podnóża: mały dom na polu siatki 4 × 4
          const gx = x & ~3, gy = y & ~3, k = h3(gx, gy, 32);
          if (x - gx < 3 && y - gy < 3 && k < 0.8 && Math.abs(hv(gx, gy) - hv(gx + 2, gy + 2)) <= 1 && hv(gx, gy) >= 0) {
            const g = Math.max(hv(gx, gy), hv(gx + 2, gy + 2)), hh = k < 0.3 ? 3 : 2;
            for (let z = h + 1; z <= g + hh; z++) set(x, y, z, z === g + 2 && (x + y) % 2 === 0 ? 'winD' : HOUSE_M[(k * 40 | 0) % HOUSE_M.length]);
            set(x, y, g + hh + 1, k < 0.5 ? 'terra' : 'roofM');
          }
        } else if (h < 9) {
          const k = kind(x, y);
          if (k < 0.35 && x % 3 === 0) set(x, y, h + 1, n < 0.5 ? 'vine1' : 'vine2');
          else if (k >= 0.35 && k < 0.6 && x % 2 === 0 && n < 0.35) set(x, y, h + 1, 'tomR');
          else if (k >= 0.6 && n < 0.06) { set(x, y, h + 1, 'trunk'); set(x, y, h + 2, 'tree2'); }
        } else if (h < 34 && steep < 3 && n < 0.22) { set(x, y, h + 1, n < 0.1 ? 'tree2' : 'pop2'); if (n < 0.04) set(x, y, h + 2, 'tree2'); }
      }
      // pinie parasolowate u podnóża
      for (let y = 4; y < FS - 4; y += 3) for (let x = 4; x < FS - 4; x += 3) {
        const h = hv(x, y); if (h < 0 || h > 7 || h3(x, y, 45) > 0.09 || town(x, y) || inR(x, y, [TER[0] - 2, TER[1] + 2, TER[2] - 2, TER[3] + 2]) || get(x, y, h + 1)) continue;
        if ([[2, 2], [-2, -2], [2, -2], [-2, 2]].some(([dx, dy]) => hv(x + dx, y + dy) < 0 || get(x + dx, y + dy, h + 3))) continue;
        for (let z = 1; z <= 4; z++) set(x, y, h + z, 'trunk');
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) set(x + dx, y + dy, h + 5, (dx + dy) & 1 ? 'pine1' : 'pine2');
        for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) set(x + dx, y + dy, h + 5, 'pine2');
        set(x, y, h + 6, 'pine2');
      }
      // dom przy tarasach: tufowe ściany, płaski taras na dachu, z przodu drewniany portyk, pod nim pęki piennolo
      const [h0, h1, h2, h3_] = HOUSE, z0 = HP;
      B(h0, h1, h2, h3_, z0 + 1, z0 + 5, (x, y, z) => (y === h3_ && (x === h0 + 3 || x === h0 + 4) && z <= z0 + 3 ? 'door' : (y === h3_ && (x === h0 + 1 || x === h1 - 1) && z === z0 + 3) || (x === h1 && (y === h2 + 1 || y === h3_ - 1) && z === z0 + 3) ? 'winL' : h3(x, y, z) < 0.5 ? 'tuff1' : 'tuff2'));
      B(h0 - 1, h1 + 1, h2 - 1, h3_ + 1, z0 + 6, z0 + 6, (x, y) => ((x + y) % 2 ? 'terrF' : 'terrF2'));
      for (const x of [h0, h0 + 4, h1]) B(x, x, PORCH[3], PORCH[3], z0 + 1, z0 + 4, 'wood');
      B(h0, h1, PORCH[2], PORCH[3], z0 + 5, z0 + 5, 'wood2');
      for (let x = h0 + 1; x < h1; x++) if (x !== h0 + 4) { set(x, PORCH[3], z0 + 4, 'tomR'); if (x % 2) set(x, PORCH[3], z0 + 3, 'tomR'); }
      light({ x: h0 + 3, y: PORCH[3] + 1, z: z0 + 3, r: 10, c: WARM, p: 0.9 });
      // obserwatorium: pompejańsko-czerwony budynek z białym gzymsem i małą kopułą
      const [o0, o1, o2, o3] = OBS;
      for (let y = o2; y <= o3; y++) for (let x = o0; x <= o1; x++) for (let z = OP + 1; z <= OP + 5; z++) set(x, y, z, z === OP + 5 ? 'napW' : z === OP + 3 && (x + y) % 2 === 0 ? 'winL' : 'napR');
      B(o0, o1, o2, o3, OP + 6, OP + 6, 'terra');
      B(ox - 1, ox, oy - 1, oy, OP + 7, OP + 8, 'napW'); set(ox, oy, OP + 9, 'napW');
      // krater i ścieżka we współrzędnych świata (układ SLOT) dla dymu i turystów w plotActors
      const gx = Math.round(FC + UG * Q), gy = Math.round(FC - UG * Q), [fx, fy] = w.origin();
      crater = [fx + gx, fy + gy, hv(gx, gy) + 2]; vo = [fx, fy]; vh = hv;
      trailAt = (p: number) => { const r = TR0 - p * (TR0 - TR1), a = tAng(r) * RAD; return xy(UG + 1.6 * r * Math.cos(a), r * Math.sin(a)); };
    });
  }

  /* ---------- Castel Volturno: bawoły w sadzawce z błota, obora pod daszkiem, caseificio (działka (0, 2), na północny zachód) ----------
     Lokalnie: x na południe, y na zachód. W widoku podstawowym działka jest lewym rogiem planszy, widać ściany od +x i +y.
     Droga z mlekiem biegnie wzdłuż x (y = 21–22). Na wschód od niej pastwisko z rowem melioracyjnym (Mazzoni to dawne
     bagna), na zachód obora i caseificio. Caseificio ma otwartą ścianę od południa (x = 37), jak domek dla lalek:
     kocioł z serwatką, kadź, w której serowar ciągnie masę w gorącej wodzie, i basen z solanką pełen kulek mozzarelli. */
  function buildBufala() {
    const road = (y: number) => y === 21 || y === 22;
    const ditch = (y: number) => y === 1 || y === 2;
    const pond = (x: number, y: number) => ((x - 12) / 6.5) ** 2 + ((y - 11) / 4.2) ** 2 <= 1;
    const pondIn = (x: number, y: number) => ((x - 12) / 4.6) ** 2 + ((y - 11) / 2.6) ** 2 <= 1;
    const yard = (x: number, y: number) => y >= 24 && x >= 2;
    plot(0, 2, T.bufala, (x, y) => {
      if (road(y)) return (x + y) % 3 ? 'aia' : 'levee';
      if (ditch(y)) return h3(x, y, 2) < 0.7 ? 'water' : 'water2';
      if (pondIn(x, y)) return h3(x, y, 3) < 0.3 ? 'mud2' : 'water2';
      if (pond(x, y)) return 'mud';
      if (yard(x, y)) return (x + y) % 2 ? 'aia' : 'paveL';
      return grass(x, y);
    }, () => {
      // trzciny przy rowie
      for (let x = 0; x < 40; x++) if (h3(x, 0, 8) < 0.35) { set(x, 0, 1, 'scrub2'); if (h3(x, 0, 9) < 0.5) set(x, 0, 2, 'broom'); }
      // ogrodzenie pastwiska
      for (let x = 3; x <= 37; x++) for (const y of [5, 19]) { set(x, y, 1, 'wood'); if (x % 3 === 0) set(x, y, 2, 'wood2'); }
      for (let y = 5; y <= 19; y++) for (const x of [3, 37]) { set(x, y, 1, 'wood'); if (y % 3 === 0) set(x, y, 2, 'wood2'); }
      // bawół: ciemny, 4 × 2, rogi zakręcone do tyłu; dir 0 = głowa w stronę +x, 1 = w stronę +y
      const buf = (x: number, y: number, dir: number, graze: boolean) => {
        const p = (i: number, j: number): [number, number] => (dir ? [x + j, y + i] : [x + i, y + j]);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          const [bx, by] = p(i, j);
          if (i === 0 || i === 3) set(bx, by, 1, 'bufK');
          set(bx, by, 2, h3(bx, by, 2) < 0.6 ? 'bufK' : 'bufK2'); set(bx, by, 3, 'bufK');
        }
        const hz = graze ? 1 : 3, [hx, hy] = p(4, 0), [sx, sy] = p(4, 1), [rx, ry] = p(3, 1);
        set(hx, hy, hz, 'bufK2'); set(hx, hy, hz + 1, 'bufH'); set(sx, sy, hz + 1, 'bufH');
        if (!graze) { set(hx, hy, 2, 'bufK'); set(rx, ry, 4, 'bufH'); }
      };
      // bawoły w sadzawce: widać tylko grzbiety i głowy z rogami
      const wallow = (x: number, y: number, dir: number) => {
        const p = (i: number): [number, number] => (dir ? [x, y + i] : [x + i, y]);
        for (let i = 0; i < 3; i++) { const [a, b] = p(i); set(a, b, 1, 'bufK'); }
        const [hx, hy] = p(3); set(hx, hy, 1, 'bufK2'); set(hx, hy, 2, 'bufH');
      };
      wallow(9, 10, 0); wallow(14, 12, 1); wallow(11, 13, 0);
      buf(22, 8, 0, true); buf(28, 13, 1, false); buf(31, 7, 0, true); buf(20, 14, 0, false); buf(6, 16, 0, true);
      // czaple złotawe chodzą przy bawołach
      for (const [x, y] of [[27, 11], [26, 16], [8, 7]]) set(x, y, 1, 'heron');
      seed(211); person(33, 16, 1, 'cGreen');
      // obora: daszek na słupach, żłób i siano, dwa bawoły w środku
      for (const x of [3, 11]) for (const y of [26, 37]) B(x, x, y, y, 1, 5, 'wood2');
      B(2, 12, 25, 38, 6, 6, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      B(4, 10, 26, 26, 1, 1, 'wood'); for (let x = 4; x <= 10; x += 2) set(x, 26, 2, 'riceY1');
      buf(5, 28, 1, false); buf(14, 31, 0, true);
      for (const [x, y] of [[18, 26], [18, 28], [19, 27]]) B(x, x + 1, y, y + 1, 1, 2, (a, b, z) => ((a + z) % 2 ? 'riceY1' : 'riceY2'));
      // caseificio z otwartą ścianą od południa
      palazzo({ x0: 24, x1: 37, y0: 25, y1: 37, h: 7, wall: 'napW', trim: 'trimW', shut: 'shutG', R: 3, chim: 0 });
      for (let x = 33; x <= 37; x++) for (let y = 26; y <= 36; y++) { for (let z = 1; z <= 5; z++) set(x, y, z, 0); set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2'); }
      // kocioł z serwatką (ricotta) i kadź z gorącą wodą do ciągnięcia masy
      B(33, 35, 27, 29, 1, 2, (x, y, z) => (z === 2 && x === 34 && y === 28 ? 'whey' : 'silo'));
      B(33, 35, 31, 32, 1, 1, 'wood'); B(34, 35, 31, 32, 2, 2, (x, y) => ((x + y) & 1 ? 'mozz' : 'whey'));
      seed(213); person(36, 31, 1, 'cWhite'); set(35, 31, 3, 'wood');
      // basen z solanką i kulki mozzarelli; na stole koszyczki z ricottą
      B(33, 35, 34, 36, 1, 1, (x, y) => ((x + y) % 2 ? 'mozz' : 'brine'));
      B(37, 37, 27, 28, 1, 1, 'wood'); set(37, 27, 2, 'mozz'); set(37, 28, 2, 'whey');
      // wejście do sklepiku od zachodu, z markizą
      B(28, 29, 37, 37, 1, 3, 'door'); for (const x of [27, 28, 29, 30]) set(x, 38, 4, 'awnB');
      const cz = topZ(27, 30); set(27, 30, cz + 1, 'chim'); set(27, 30, cz + 2, 'chimT'); chimney(27, 30, cz + 3, true);
      light({ x: 35, y: 31, z: 4, r: 10, c: WARM, p: 0.9 });
      // eukaliptusy jako wiatrochron wzdłuż tylnej krawędzi
      for (let y = 24; y <= 38; y += 4) { set(0, y, 1, 'trunk'); for (let z = 2; z <= 8; z++) set(0, y, z, z % 2 ? 'olive1' : 'olive2'); set(0, y, 9, 'olive1'); }
    });
  }

  /* ---------- Sorrento: gaje cytrynowe na tarasach nad klifem z tufu (działka (2, 1), na południe, po drugiej stronie zatoki) ----------
     Lokalnie: x na południe, y na zachód. Od północy (małe x) morze, potem żółty klif; tarasy schodzą ku zachodowi
     (duże y), więc mury oporowe patrzą na widza (+y). Drzewa rosną pod pergolami z kasztanowych pali, część pergoli
     przykrywają maty ze słomy (pagliarelle). Na najniższym tarasie dom z limoncello, otwarty od zachodu (y = 38).
     Z przodu kafla głównego działka musi zostać niska: przy małym x wysokość rośnie dopiero od klifu (z ≤ x + 3). */
  function buildLimoni() {
    const terr = (y: number) => (y >= 30 ? 2 : y >= 24 ? 4 : y >= 18 ? 6 : y >= 12 ? 8 : y >= 6 ? 10 : 12);
    const ll = (x: number, y: number) => (x <= 5 ? 0 : Math.min(terr(y), 2 * (x - 5)));
    const beach = (x: number, y: number) => x >= 3 && x <= 5 && y >= 31;
    const house = (x: number, y: number) => x >= 25 && x <= 36 && y >= 31 && y <= 38;
    const riser = (y: number) => y < 39 && terr(y) > terr(y + 1);
    w.field(P_LIM[0], P_LIM[1], 40, 40, T.limoni, (x, y) => (beach(x, y) ? (h3(x, y, 2) < 0.5 ? 'sand' : 'sand2') : x <= 5 ? (h3(x, y, 3) < 0.6 ? 'sea1' : 'sea3') : 'tuff1'), () => {
      // klif, tarasy i mury oporowe
      for (let y = 0; y < 40; y++) for (let x = 6; x < 40; x++) {
        const h = ll(x, y), flat = h === terr(y);
        for (let z = 1; z <= h; z++) {
          const n = h3(x, y, z);
          const top: Mat = !flat ? (n < 0.5 ? 'scrub1' : 'scrub2') : riser(y) ? 'stoneS' : house(x, y) || (y >= 30 && x >= 22) ? ((x + y) & 1 ? 'aia' : 'paveL') : n < 0.6 ? 'soil' : 'grass2';
          set(x, y, z, z === h ? top : riser(y) && flat && z > terr(y + 1) ? (n < 0.5 ? 'wallS' : 'stoneS') : n < 0.5 ? 'tuff1' : 'tuff2');
        }
      }
      // drzewa cytrynowe i pergole: słupy co 4 pola, belki wzdłuż x co 2 rzędy, część przykryta matami
      for (let y = 0; y < 40; y++) for (let x = 8; x < 40; x++) {
        const h = ll(x, y);
        if (h !== terr(y) || riser(y) || house(x, y) || (y >= 30 && x >= 22) || h + 4 > x + 3) continue;
        const pole = x % 4 === 0 && y % 3 === 0, mat = h3(x >> 2, y >> 2, 31) < 0.16;
        if (pole) for (let z = h + 1; z <= h + 3; z++) set(x, y, z, 'wood2');
        else if ((x + y * 3) % 5 !== 0) {
          const n = h3(x, y, 11);
          set(x, y, h + 1, n < 0.15 ? 'lemY' : 'trunk');
          set(x, y, h + 2, n < 0.3 ? 'lemY' : n < 0.65 ? 'lemL' : 'lemL2');
          if (n > 0.1) set(x, y, h + 3, n < 0.38 ? 'lemY' : n < 0.7 ? 'lemL' : 'lemL2');
        }
        if (mat) set(x, y, h + 4, (x + y) % 3 ? 'pagl' : 'stubble');
        else if (y % 3 === 0 && x % 2 === 0) set(x, y, h + 4, 'wood');
      }
      // zbieracz z drabiną i skrzynki cytryn
      seed(311); person(30, 26, terr(26) + 1, 'cBlue'); for (let z = terr(27) + 1; z <= terr(27) + 3; z++) set(31, 27, z, 'wood');
      for (const [x, y] of [[28, 27], [29, 28]]) { set(x, y, terr(y) + 1, 'wood2'); set(x, y, terr(y) + 2, 'lemY'); }
      // dom z limoncello: ochra, płaski dach z tarasem, otwarta ściana od zachodu; na ladzie butelki, z tyłu skrzynki
      const z0 = terr(31) + 1;
      B(25, 36, 31, 38, z0, z0 + 6, (x, y, z) => {
        const edge = x === 25 || x === 36 || y === 31 || y === 38;
        if (!edge) return 0;
        if (y === 38) return z === z0 + 6 || x === 25 || x === 36 ? 'tuff2' : 0;
        if (x === 36 && (y === 33 || y === 36) && z === z0 + 3) return 'winL';
        if (x === 36 && y >= 34 && y <= 35 && z <= z0 + 2) return 'door';
        return z === z0 + 6 ? 'trimW' : 'genY';
      });
      B(25, 36, 31, 38, z0 + 7, z0 + 7, (x, y) => ((x + y) % 2 ? 'terrF' : 'terrF2'));
      B(26, 35, 32, 37, z0 - 1, z0 - 1, (x, y) => ((x + y) & 1 ? 'tile' : 'tile2'));
      B(27, 34, 36, 37, z0, z0, 'wood2'); for (let x = 27; x <= 34; x++) set(x, 37, z0 + 1, x % 2 ? 'limc' : 'glint');
      for (const x of [27, 29, 31]) { set(x, 32, z0, 'wood'); set(x, 32, z0 + 1, 'lemY'); set(x + 1, 33, z0, 'wood'); }
      seed(313); person(31, 35, z0, 'cWhite');
      for (let x = 25; x <= 36; x++) set(x, 39, z0 + 5, x % 2 ? 'awnW' : 'majY');
      light({ x: 31, y: 36, z: z0 + 3, r: 10, c: WARM, p: 0.9 });
      // pergola z cytrynami na dachu
      for (const [x, y] of [[26, 32], [35, 32], [26, 37], [35, 37]]) B(x, x, y, y, z0 + 8, z0 + 9, 'wood2');
      B(26, 35, 32, 37, z0 + 10, z0 + 10, (x, y) => ((x + y) % 3 === 0 ? 'lemY' : (x + y) % 2 ? 'lemL' : 'wood'));
      // dwie łodzie na plaży
      for (const y of [33, 37]) { B(4, 5, y, y + 2, 1, 1, (x, yy) => (yy === y + 1 ? 'boatW' : 'boatB')); }
    });
  }

  /* ---------- Gragnano: makaron schnący na via Roma, pastificio z brązową trafilą, ruiny młynów (działka (2, 0), na południowy wschód) ----------
     Lokalnie: x na południe, y na zachód. W widoku podstawowym działka jest prawym rogiem planszy, widać ściany od +x i +y.
     Od wschodu (małe y) zbocze Monti Lattari porośnięte kasztanami, pod nim potok i ruiny młynów (Valle dei Mulini);
     młyn na południowym skraju ma koło wodne na ścianie +x, widoczne w widoku podstawowym. Niżej via Roma biegnie wzdłuż x: po obu stronach ulicy ramy z trzcinami, na których wisi
     długi makaron. Pastificio ma otwartą ścianę od południa (x = 31): dzieża z ciastem, prasa z trafilą
     z brązu, z której wychodzi makaron, worki semoliny i trzciny z makaronem w suszarni. Od zachodu tylko niskie domy
     i ogródek, żeby nie zasłaniały ulicy. */
  const WHEEL = [39, 14, 3];   // środek koła młyna: x, y, z (koło stoi w płaszczyźnie y-z, na południowej krawędzi)
  const hillH = (x: number, y: number) => (y > 9 ? 0 : Math.round(Math.min(16, (10 - y) * 1.25 + (x < 8 ? (8 - x) * 0.5 : 0) + h3(x >> 1, y >> 1, 41) * 1.6)));
  const STREET = [28, 33];
  function buildPasta() {
    const stream = (y: number) => y === 10 || y === 11;
    const street = (y: number) => y >= STREET[0] && y <= STREET[1];
    const garden = (x: number, y: number) => y >= 35 && x >= 12 && x <= 28;
    w.field(P_GRA[0], P_GRA[1], 40, 40, T.gragnano, (x, y) => {
      if (stream(y) || (x === 39 && y >= 10 && y <= 18)) return h3(x, y, 2) < 0.75 ? 'water' : 'water2';
      if (street(y)) return (x + y) % 2 ? 'bas1' : 'bas2';
      if (garden(x, y)) return x % 2 ? 'soil' : 'soil2';
      if (y <= 9) return 'soil2';
      return y < 17 ? grass(x, y) : (x + y) & 1 ? 'aia' : 'paveL';
    }, () => {
      // zbocze Monti Lattari: wapień, na wierzchu zarośla i kasztany
      for (let y = 0; y <= 9; y++) for (let x = 0; x < 40; x++) {
        const h = hillH(x, y);
        for (let z = 1; z <= h; z++) { const n = h3(x, y, z); set(x, y, z, z < h ? (n < 0.5 ? 'stoneS' : n < 0.85 ? 'gran2' : 'soil2') : n < 0.4 ? 'scrub1' : n < 0.75 ? 'scrub2' : 'grass2'); }
        const r = h3(x, y, 43);
        if (h > 2 && r < 0.3 && x % 2 === y % 2) { set(x, y, h + 1, 'trunk'); set(x, y, h + 2, r < 0.12 ? 'tree3' : 'tree2'); if (r < 0.2) set(x, y, h + 3, 'tree2'); }
      }
      // brzegi potoku z kamieni
      for (let x = 0; x < 40; x++) if (h3(x, 12, 5) < 0.4) set(x, 12, 1, 'stoneS');
      // ruina młyna: mury bez dachu, wyszczerbiona korona, łukowe wejście; koło wodne w potoku
      const ruin = (x0: number, x1: number, y0: number, y1: number, hh: number) => B(x0, x1, y0, y1, 1, hh, (x, y, z) => {
        const edge = x === x0 || x === x1 || y === y0 || y === y1;
        if (!edge) return 0;
        if (z > hh - 3 && h3(x, y, 47) < (z - hh + 3) * 0.3) return 0;
        if (y === y1 && x === ((x0 + x1) >> 1) && z <= 3) return 0;
        if (z === 3 && (x + y) % 3 === 0) return 'winD';
        return h3(x, y, z) < 0.55 ? 'stoneS' : h3(x, y, z) < 0.85 ? 'gran2' : 'scrub2';
      });
      ruin(32, 38, 12, 17, 7); ruin(4, 10, 13, 16, 5);
      set(7, 14, 1, 'trunk'); set(7, 14, 2, 'trunk'); B(6, 8, 14, 15, 3, 3, 'tree2'); set(7, 15, 4, 'tree3');
      const [wx, wy, wz] = WHEEL;
      for (let z = 0; z <= wz + 3; z++) for (let y = wy - 4; y <= wy + 4; y++) { const d = Math.hypot(y - wy, z - wz); if (Math.abs(d - 3) < 0.55) set(wx, y, z, 'wood2'); }
      set(wx, wy, wz, 'iron'); set(wx - 1, wy, wz, 'iron');
      // via Roma: ramy z trzcinami po obu stronach ulicy, na nich długi makaron
      for (const ry of [STREET[0] + 1, STREET[1] - 1]) for (let x = 1; x <= 38; x++) {
        if (x % 6 === 1) { for (let z = 1; z <= 4; z++) set(x, ry, z, 'wood2'); continue; }
        set(x, ry, 4, 'wood');
        if (x % 2 === 0) for (let z = 3; z >= (h3(x, ry, 53) < 0.6 ? 1 : 2); z--) set(x, ry, z, z === 3 ? 'pastaY2' : 'pastaY');   // pasma z przerwami, żeby było widać, że wiszą
      }
      // kamienice od wschodu ulicy: fasady patrzą na ulicę (y = 27)
      const house = (x0: number, x1: number, hh: number, wall: Mat) => B(x0, x1, 19, 27, 1, hh, (x, y, z) => {
        if (z === hh) return 'trimW';
        if (y === 27 && (x - x0) % 2 === 1 && x < x1) return z === 1 ? 'shop' : z % 2 === 0 && z < hh - 1 ? (h3(x, y, z) < 0.6 ? 'winL' : 'shutG') : wall;
        if (x === x1 && (y - 19) % 2 === 1 && z % 2 === 0 && z < hh - 1) return 'winD';
        return wall;
      });
      house(1, 8, 8, 'napO'); B(1, 8, 19, 27, 9, 9, (x, y) => ((x + y) % 2 ? 'terrF' : 'terrF2'));
      house(10, 16, 7, 'napP'); B(10, 16, 19, 27, 8, 8, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      // balkon z makaronem na pierwszej kamienicy
      for (let x = 2; x <= 7; x++) { set(x, 28, 4, 'iron'); set(x, 28, 6, 'wood'); if (x % 2) set(x, 28, 5, 'pastaY'); }
      // pastificio: duży biały budynek, szyld od ulicy, otwarta ściana od południa
      const px0 = 18, px1 = 31, ph = 8;
      B(px0, px1, 19, 27, 1, ph, (x, y, z) => {
        if (z === ph) return 'trimW';
        if (y === 27 && z === 5) return x % 2 ? 'trafila' : 'gold';
        if (y === 27 && z <= 2 && (x === 21 || x === 22)) return 'door';
        if (y === 27 && (x - px0) % 3 === 1 && (z === 2 || z === 7)) return 'winL';
        return 'napW';
      });
      B(px0, px1, 19, 27, ph + 1, ph + 1, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      for (let x = 28; x <= px1; x++) for (let y = 20; y <= 26; y++) { for (let z = 1; z <= ph - 2; z++) set(x, y, z, 0); set(x, y, 0, (x + y) & 1 ? 'tile' : 'tile2'); }
      // dzieża z ciastem i worki semoliny
      B(28, 29, 20, 21, 1, 1, 'wood'); B(28, 29, 20, 21, 2, 2, (x, y) => ((x + y) % 2 ? 'semola' : 'wood'));
      for (const [x, y, z] of [[28, 25, 1], [28, 26, 1], [29, 26, 1], [28, 26, 2]]) set(x, y, z, 'semola');
      // prasa: żelazna kolumna, na dole trafila z brązu, z której wychodzi makaron
      B(29, 29, 23, 23, 1, 5, 'iron'); B(28, 30, 22, 24, 6, 6, 'iron');
      B(30, 30, 22, 24, 3, 3, 'trafila'); set(31, 23, 3, 'pastaY'); set(31, 23, 2, 'pastaY'); set(31, 22, 2, 'pastaY2');
      seed(411); person(30, 21, 1, 'cWhite');
      // suszarnia: trzciny z makaronem pod sufitem
      for (const x of [25, 26, 27]) for (let y = 20; y <= 26; y++) { set(x, y, 5, 'wood'); set(x, y, 4, (x + y) % 2 ? 'pastaY' : 'pastaY2'); }
      light({ x: 31, y: 23, z: 5, r: 10, c: WARM, p: 0.9 }); light({ x: 26, y: 30, z: 5, r: 12, c: WARM, p: 0.7 });
      // na dachu pastificio też schnie makaron
      for (let x = 20; x <= 26; x += 2) for (let y = 21; y <= 25; y++) { set(x, y, ph + 2, 'wood2'); if (y > 21 && y < 25) set(x, y, ph + 3, 'pastaY'); }
      // od zachodu ulicy: niskie domy z tarasami i ogródek z pomidorami
      for (const [x0, x1, m] of [[1, 9, 'stY'], [30, 38, 'napW']] as [number, number, Mat][]) {
        B(x0, x1, 35, 39, 1, 3, (x, y, z) => (z === 2 && y === 35 && (x - x0) % 2 === 1 ? 'winD' : z === 2 && x === x1 && y % 2 ? 'winD' : m));
        B(x0, x1, 35, 39, 4, 4, (x, y) => ((x + y) % 2 ? 'terrF' : 'terrF2'));
        for (let x = x0 + 1; x < x1; x += 3) { set(x, 37, 5, 'wood2'); set(x, 37, 6, 'pastaY'); }
      }
      B(30, 30, 35, 35, 1, 2, 'door');
      for (let x = 12; x <= 28; x++) { set(x, 34, 1, 'stoneS'); if (x % 2 === 0) for (let y = 36; y <= 38; y++) set(x, y, 1, h3(x, y, 6) < 0.6 ? 'tomG' : 'tomR'); }
      // ludzie: pastaio niesie trzcinę z makaronem, kobieta przy ramie
      seed(413); person(20, 30, 1, 'cWhite'); for (let x = 19; x <= 21; x++) set(x, 30, 4, 'wood'); set(19, 30, 3, 'pastaY'); set(21, 30, 3, 'pastaY');
      person(10, 30, 1, 'cRed');
    });
  }

  /* ---------- Pozzuoli: port z targiem rybnym, hodowla małży, Macellum, Rione Terra, Solfatara (działka (1, 2), na zachód) ----------
     Lokalnie: x na południe, y na zachód. Ląd leży na z = 1, morze (zatoka Pozzuoli) od x = 27 na południe.
     Na morzu rzędy boi z linami małży i molo z latarnią. Przy nabrzeżu zadaszony targ rybny ze skrzynkami ryb i małży.
     Z przodu (duże y) Macellum: rzymski targ spożywczy z zatopionym dziedzińcem, kikutami kolumn, okrągłym tholosem
     i trzema stojącymi kolumnami z cipollino, na których ciemny pas dziur po małżach pokazuje, że targ był pod morzem.
     Z tyłu cypel Rione Terra z katedrą i biała, dymiąca Solfatara. Działka stoi przed lewą ścianą kafla głównego:
     przy małym y wysokość nie może przekraczać z ≈ 13 + y, bo zasłoniłaby zatokę na kaflu. */
  const POZ_SEA = 27;
  function buildPozzuoli() {
    const mole = (x: number, y: number) => x >= POZ_SEA && x <= 37 && y >= 30 && y <= 32;
    const terra = (x: number, y: number) => x >= 13 && x <= 26 && y <= 12;
    const terraH = (x: number, y: number) => (terra(x, y) ? Math.min(6, 2 + Math.min(x - 13, 26 - x, 12 - y)) : 0);
    const crater = (x: number, y: number) => Math.hypot(x - 5.5, y - 6.5) <= 6;
    const court = (x: number, y: number) => x >= 6 && x <= 15 && y >= 26 && y <= 35;
    plot(1, 2, T.pozzuoli, (x, y) => (x >= POZ_SEA && !mole(x, y) ? (h3(x, y, 3) < 0.6 ? 'sea1' : 'sea3') : 'tuff1'), () => {
      // ląd na z = 1: nabrzeże, bruk, cypel z tufu, krater
      for (let y = 0; y < 40; y++) for (let x = 0; x < POZ_SEA; x++) {
        const th = terraH(x, y), n = h3(x, y, 5);
        if (th) { for (let z = 1; z <= th; z++) set(x, y, z, z < th ? (n < 0.5 ? 'tuff1' : 'tuff2') : (x + y) & 1 ? 'bas1' : 'bas2'); continue; }
        const top: Mat = crater(x, y) ? (Math.hypot(x - 5.5, y - 6.5) > 4.6 ? 'solfW' : n < 0.25 ? 'sulf' : n < 0.4 ? 'mud2' : 'solfW')
          : x >= 23 ? (x === 26 ? 'kerb' : 'stoneL') : (x + y) & 1 ? 'paveL' : 'side1';
        set(x, y, 1, top);
      }
      for (let x = POZ_SEA; x <= 37; x++) for (let y = 30; y <= 32; y++) set(x, y, 1, y === 31 ? 'stoneL' : 'gran1');
      B(37, 37, 31, 31, 2, 4, 'cGreen'); set(37, 31, 5, 'globe'); light({ x: 37, y: 31, z: 6, r: 9, c: [0.5, 1, 0.6], p: 0.9 });
      // Solfatara: wał krateru, fumarole dymią cały czas
      for (let y = 0; y <= 13; y++) for (let x = 0; x <= 11; x++) { const d = Math.hypot(x - 5.5, y - 6.5); if (d > 4.6 && d <= 6) { set(x, y, 2, h3(x, y, 7) < 0.6 ? 'solfW' : 'sulf'); if (d > 5.3) set(x, y, 3, 'scrub2'); } }
      for (const [x, y] of [[4, 5], [7, 8], [5, 9]]) { set(x, y, 2, 'sulf'); chimney(x, y, 3, true); }
      // Rione Terra: domy na cyplu i katedra (dawna świątynia Augusta)
      const th = 6;
      B(16, 22, 3, 9, th + 1, th + 5, (x, y, z) => (z === th + 3 && (x === 22 || y === 9) && (x + y) % 2 ? 'winD' : y === 9 && x === 19 && z <= th + 2 ? 'door' : 'napW'));
      B(16, 22, 3, 9, th + 6, th + 6, (x, y) => ((x + y) % 2 ? 'terra' : 'terra2'));
      B(16, 17, 8, 9, th + 7, th + 10, 'napW'); B(16, 17, 8, 9, th + 11, th + 11, 'terra');
      for (const [x0, y0, hh, m] of [[23, 2, 3, 'napO'], [23, 7, 4, 'napP'], [14, 10, 3, 'stY'], [19, 11, 2, 'napR']] as [number, number, number, Mat][]) {
        const z0 = terraH(x0 + 1, y0 + 1);
        B(x0, x0 + 2, y0, y0 + 1, z0 + 1, z0 + hh, (x, y, z) => (z === z0 + hh - 1 && (x === x0 + 2 || y === y0 + 1) && (x + y) % 2 ? 'winD' : m));
        B(x0, x0 + 2, y0, y0 + 1, z0 + hh + 1, z0 + hh + 1, 'terrF');
      }
      light({ x: 20, y: 10, z: th + 3, r: 10, c: WARM, p: 0.7 });
      // kilka kamienic między kraterem a Macellum
      for (const [x0, y0, hh, m] of [[1, 15, 5, 'napO'], [7, 15, 4, 'stY']] as [number, number, number, Mat][]) {
        B(x0, x0 + 4, y0, y0 + 4, 2, hh + 1, (x, y, z) => (z === 2 && y === y0 + 4 && (x - x0) % 2 ? 'shop' : z % 2 && z > 2 && (x === x0 + 4 || y === y0 + 4) && (x + y) % 2 ? 'winD' : m));
        B(x0, x0 + 4, y0, y0 + 4, hh + 2, hh + 2, (x, y) => ((x + y) % 2 ? 'terrF' : 'terrF2'));
      }
      // targ rybny na nabrzeżu: daszek na słupach, stoły ze skrzynkami ryb i małży
      for (const x of [14, 22]) for (const y of [13, 17, 21]) B(x, x, y, y, 2, 5, 'iron');
      B(14, 22, 13, 21, 6, 6, (x, y) => ((x + y) % 2 ? 'roofM' : 'roofM2'));
      for (const [x, y0, y1] of [[17, 14, 20], [19, 14, 20]] as number[][]) for (let y = y0; y <= y1; y++) {
        set(x, y, 2, 'wood'); const k = (y + x) % 4; set(x, y, 3, k === 0 ? 'cozza' : k === 1 ? 'fishR' : k === 2 ? 'fishS' : 'brine');
      }
      seed(511); person(18, 17, 2, 'cWhite'); person(16, 15, 2, 'cBlue'); person(21, 19, 2, 'cYel');
      for (const [x, y] of [[24, 15], [24, 16], [25, 15]]) { set(x, y, 2, 'wood2'); set(x, y, 3, h3(x, y, 9) < 0.5 ? 'fishS' : 'cozza'); }
      light({ x: 18, y: 21, z: 5, r: 11, c: WHITE, p: 0.8 });
      // Macellum: obniżony dziedziniec (z = 0, częściowo pod wodą), kikuty kolumn, ruiny sklepów po obwodzie
      for (let y = 23; y <= 38; y++) for (let x = 3; x <= 18; x++) {
        if (court(x, y)) { set(x, y, 1, 0); set(x, y, 0, h3(x, y, 11) < 0.45 ? 'water' : (x + y) & 1 ? 'mar1' : 'mar3'); continue; }
        const edge = x === 3 || x === 18 || y === 23 || y === 38, cell = (x + y) % 4 === 0;
        set(x, y, 1, (x + y) & 1 ? 'mar3' : 'paveL');
        if (edge || (cell && (x <= 4 || x >= 17 || y <= 24 || y >= 37))) for (let z = 2; z <= (h3(x, y, 13) < 0.5 ? 2 : 3); z++) set(x, y, z, h3(x, y, z) < 0.6 ? 'cBrick' : 'cBrick2');
      }
      for (let x = 6; x <= 15; x += 3) for (const y of [26, 35]) set(x, y, 1, 'gran2');
      for (let y = 29; y <= 32; y += 3) for (const x of [6, 15]) set(x, y, 1, 'gran2');
      // tholos: okrągłe podium z kikutami kolumn
      disc(10.5, 30.5, 2.6, 0, 1, (x, y, z) => (z === 1 && Math.hypot(x - 10.5, y - 30.5) < 1.8 ? 0 : 'mar1'));
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; set(Math.round(10.5 + Math.cos(a) * 2.2), Math.round(30.5 + Math.sin(a) * 2.2), 2, 'cipol'); }
      // trzy stojące kolumny z pasem dziur po małżach (Lithophaga)
      for (const y of [27, 30, 33]) { for (let z = 1; z <= 10; z++) set(5, y, z, z >= 5 && z <= 7 ? 'lithoB' : 'cipol'); set(5, y, 11, 'mar1'); }
      // na morzu: rzędy boi z linami małży i łódź hodowcy
      for (const x of [31, 34, 37]) for (let y = 2; y <= 24; y++) {
        if (y % 2 === 0) set(x, y, 1, (y / 2) % 3 ? 'cWhite' : 'cOrange');
        if (y % 8 === 2) B(x, x, y, y, 1, 2, 'wood2');
      }
      B(32, 33, 10, 13, 1, 1, 'boatB'); set(32, 11, 2, 'cozza'); set(33, 12, 2, 'cozza'); seed(513); person(33, 11, 2, 'cOrange');
      // łodzie rybackie przy nabrzeżu
      for (const [x, y, m] of [[28, 15, 'boatB'], [28, 19, 'boatW'], [28, 24, 'boatG'], [28, 35, 'boatR']] as [number, number, Mat][]) { B(x, x, y, y + 2, 1, 1, m); set(x, y + 1, 2, 'cYel'); }
      light({ x: 25, y: 30, z: 4, r: 12, c: WARM, p: 0.7 });
    });
  }

  /* ---------- easter egg: Largo Maradona w Quartieri Spagnoli. Kamienica przy północnej krawędzi kafla ma mural na ścianie
     zwróconej do tyłu planszy (x = 3), więc widać go dopiero po obrocie (ROTATE dwa albo trzy razy). Własny rysunek:
     piłkarz z dziesiątką od tyłu, z rękami w górze, na tle promieni. Wiersz 0 to góra muralu, kolumna 0 to y = MY
     (po obrocie lewa strona). Spacja to tło: promienie liczone z kąta. Pod muralem wąski placyk ze zniczami i szalikami. ---------- */
  const MURAL = [
    ' ss            ss ',
    '  ss   hhhh   ss  ',
    '  ss  hhhhhh  ss  ',
    '   ss hhkhhh ss   ',
    '    jjjhhhhjjj    ',
    '    jjjjssjjjj    ',
    '    njjjjjjjjn    ',
    '    njwwjwwwjn    ',
    '    njjwjwjwjn    ',
    '    njjwjwjwjn    ',
    '    njjwjwjwjn    ',
    '    njjwjwwwjn    ',
  ];
  const MC: Record<string, Mat> = { s: 'murS', j: 'murJ', n: 'murN', w: 'murW', h: 'murH', k: 'murK' };
  const MX = 3, MY = 52, MW = MURAL[0].length, MH = MURAL.length;
  function buildMural() {
    let base = 99;
    for (let y = MY; y < MY + MW; y++) for (let x = 0; x <= MX + 4; x++) base = Math.min(base, Math.max(0, H(x, y)));
    const top = base + MH + 1;
    tag(T.maradona);
    // placyk: wyrównany bruk między krawędzią planszy a muralem
    for (let y = MY - 1; y <= MY + MW; y++) for (let x = 0; x < MX; x++) { for (let z = H(x, y) + 1; z <= base; z++) set(x, y, z, 'tuff2'); for (let z = base + 1; z <= base + 12; z++) set(x, y, z, 0); set(x, y, base, (x + y) & 1 ? 'trav' : 'bas1'); }
    B(MX, MX + 4, MY, MY + MW - 1, 0, top, (x, y, z) => {
      if (z <= base) return z < Math.max(0, H(x, y)) ? 'tuff2' : 'tuff1';
      if (z === top) return 'terrF';
      if (x === MX) {
        const r = top - 1 - z, c = y - MY;
        if (r < 0) return 'trav';
        const ch = MURAL[r][c];
        if (ch !== ' ') return MC[ch];
        return Math.floor((Math.atan2(r - MH, c - (MW - 1) / 2) + Math.PI) * 9 / Math.PI) % 2 ? 'murSky' : 'murSky2';
      }
      const win = z % 3 === 0 && z < top - 1 && ((x === MX + 4 && y % 3 === 1) || ((y === MY || y === MY + MW - 1) && x === MX + 2));
      return win ? (h3(x, y, z) < 0.6 ? 'winL' : 'winD') : (h3(x >> 1, y, z >> 2) < 0.5 ? 'napO' : 'napP');
    });
    for (const y of [MY + 3, MY + 14]) { set(MX + 3, y, top + 1, 'bas1'); chimney(MX + 3, y, top + 2); }
    // pod muralem: znicze i szaliki
    for (const y of [MY + 4, MY + 6, MY + 9, MY + 11, MY + 13]) set(MX - 1, y, base + 1, 'gold');
    for (const y of [MY + 7, MY + 8, MY + 10]) { set(MX - 1, y, base + 1, 'murJ'); set(MX - 1, y, base + 2, 'murW'); }
    light({ x: 1, y: MY + MW / 2, z: base + 3, r: 12, c: WARM, p: 1 });
    tag(0);
  }

  /* ---------- ruch (współrzędne kafla głównego) ---------- */
  const FERRY = [[84, 71], [98, 70], [104, 80], [119, 104]], HYDRO = [[119, 84], [102, 78], [99, 70], [92, 68]];
  const CARS = [M.cRed, M.cWhite, M.cYel, M.cBlue, M.cTeal, M.cOrange, M.cGrey];
  function actors(t: number) {
    const o: number[] = [];
    const sea = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && H(x, y) < 0;
    // prom wychodzi z portu za falochron, wodolot wraca
    const [fx, fy] = along(FERRY, (t * 0.011) % 1);
    for (let j = 0; j < 6; j++) for (const dx of [0, 1]) { const x = fx + dx, y = fy + j; if (!sea(x, y)) continue; o.push(x, y, 0, M.boatW, x, y, 1, j % 5 ? M.tramWin : M.boatW); if (j >= 2 && j <= 3) o.push(x, y, 2, j === 2 ? M.boatB : M.boatW); }
    const [hx, hy] = along(HYDRO, (t * 0.017 + 0.4) % 1);
    for (let j = 0; j < 4; j++) if (sea(hx, hy + j)) { o.push(hx, hy + j, 0, M.boatW); if (j === 1 || j === 2) o.push(hx, hy + j, 1, M.boatB); }
    // dwie łodzie rybackie w ruchu
    for (let i = 0; i < 2; i++) {
      const a = t * 0.11 + i * 3.1, x = Math.round(100 + Math.cos(a) * (9 + i * 5)), y = Math.round(92 + i * 12 + Math.sin(a) * (6 + i * 3));
      for (let j = 0; j < 3; j++) if (sea(x, y + j)) { o.push(x, y + j, 0, i ? M.boatG : M.boatB); if (j === 1) o.push(x, y + j, 1, M.cYel); }
    }
    // skutery i auta na promenadzie
    for (let i = 0; i < 7; i++) {
      const u = (t * (0.8 + (i % 3) * 0.25) + i * 3.7) % 24, a = i % 2 ? 176 + u : 200 - u, [x, y] = at(a, i % 2 ? 1.6 : 2.6), h = H(x, y);
      if (h >= 0) o.push(x, y, h + 1, CARS[i]);
    }
    // mewy nad portem i zamkiem
    for (let i = 0; i < 10; i++) {
      const a = t * (0.4 + i * 0.05) + i * 1.3, rr = 6 + (i % 4) * 3;
      const x = Math.round(72 + (i % 3) * 9 + Math.cos(a) * rr), y = Math.round(72 + (i % 5) * 6 + Math.sin(a) * rr);
      if (x >= 0 && y >= 0 && x < N && y < N) o.push(x, y, 11 + (i % 3) * 3 + Math.round(Math.sin(t + i)), ((t * 5 + i) | 0) % 2 ? M.pig2 : M.cWhite);
    }
    // światło na wodzie
    for (let i = 0; i < 110; i++) if ((((t * 2 + h3(i, 3, 3) * 30) | 0) % 9) === 0) { const x = 50 + ((h3(i, 1, 1) * 70) | 0), y = 40 + ((h3(i, 2, 2) * 80) | 0); if (sea(x, y) && dSea(x, y) < -3 && !get(x, y, 0)) o.push(x, y, -1, M.glint); }
    return o;
  }

  // ruch na działce (współrzędne świata)
  function plotActors(t: number, o: number[]) {
    // kłąb dymu nad kraterem Wezuwiusza: obłoczki rosną, wznoszą się i znosi je wiatr; nad nim krążą ptaki
    {
      const [vx, vy, vz] = crater;
      for (let i = 0; i < 12; i++) {
        const p = (t * 0.08 + i / 12) % 1, rad = 1 + Math.round(p * 2.5), c = i & 1 ? M.smoke2 : M.smoke1;
        const cx = vx + Math.round(p * p * 14 + Math.sin(t * 0.6 + i * 2.1) * (1 + p * 2)), cy = vy - Math.round(p * p * 9 + Math.cos(t * 0.5 + i * 1.3) * (1 + p * 2)), cz = vz + Math.round(p * 30);
        for (let dz = -1; dz <= 1; dz++) for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
          if (dx * dx + dy * dy + dz * dz * 4 > rad * rad + 1 || h3(cx + dx + i, cy + dy, cz + dz) < 0.25 + p * 0.45) continue;
          o.push(cx + dx, cy + dy, cz + dz, c);
        }
      }
      for (let i = 0; i < 5; i++) {
        const a = t * (0.35 + (i % 3) * 0.1) + i * 1.7, rr = 9 + (i % 3) * 5, bx = Math.round(vx - (i > 2 ? 12 : 0) + Math.cos(a) * rr), by = Math.round(vy + (i > 2 ? 12 : 0) + Math.sin(a) * rr * 0.8), bz = vz + 6 + (i % 4) * 3, up = Math.sin(t * 6 + i) > 0 ? 1 : 0;
        o.push(bx, by, bz, M.pInk, bx + 1, by, bz + up, M.pInk, bx - 1, by, bz + up, M.pInk);
      }
    }
    // turyści idą zakosami na krawędź krateru i schodzą z powrotem
    for (let i = 0; i < 4; i++) {
      const q = (t * 0.025 + i / 4) % 1, [lx, ly] = trailAt(q < 0.5 ? q * 2 : 2 - q * 2), z = vh(lx, ly);
      if (z < 0) continue;
      const x = vo[0] + lx, y = vo[1] + ly;
      o.push(x, y, z + 1, i % 2 ? M.jeans : M.cBlue, x, y, z + 2, [M.cYel, M.cWhite, M.shop, M.cTeal][i], x, y, z + 3, M.skin);
    }
    // rolnik między rzędami pomidorów na tarasach
    {
      const v = (t * 1.2) % 24, ly = Math.round(v < 12 ? 37 + v : 61 - v), lx = 99, z = vh(lx, ly);
      if (z >= 0) o.push(vo[0] + lx, vo[1] + ly, z + 1, M.jeans, vo[0] + lx, vo[1] + ly, z + 2, M.cWhite, vo[0] + lx, vo[1] + ly, z + 3, M.cYel);
    }
    // Sorrento: gozzo płynie wzdłuż klifu
    const [lx, ly] = P_LIM, gu = (t * 1.4) % 64, gy = Math.round(gu < 32 ? 2 + gu : 66 - gu);
    for (let i = 0; i < 4; i++) { const y = gy + i; if (y < 0 || y > 39) continue; o.push(lx + 2, ly + y, 1, i === 0 || i === 3 ? M.boatW : M.boatG); }
    o.push(lx + 2, ly + gy + 1, 2, M.cWhite, lx + 2, ly + gy + 1, 3, M.skin);
    // Castel Volturno: cysterna z mlekiem jedzie drogą do caseificio
    const bx = SLOT[0], by = SLOT[2], mu = (t * 2.2) % 70, mf = mu < 35, mx = Math.round(mf ? -2 + mu : 68 - mu), mcab = mf ? mx + 3 : mx;
    for (let i = 0; i < 4; i++) { const x = mx + i; if (x < 0 || x > 39) continue; for (const y of [21, 22]) o.push(bx + x, by + y, 1, M.iron, bx + x, by + y, 2, x === mcab ? M.cBlue : M.silo); }
    // Pozzuoli: kuter wraca do mola i wypływa z powrotem
    const zx = SLOT[1], zy = SLOT[2], ku = (t * 1.6) % 40, kx = Math.round(ku < 20 ? 38 - ku * 0.45 : 29 + (ku - 20) * 0.45), ky = Math.round(ku < 20 ? 37 - ku * 0.2 : 33 + (ku - 20) * 0.2);
    for (let i = 0; i < 3; i++) if (ky + i <= 39) o.push(zx + kx, zy + ky + i, 1, i === 1 ? M.boatW : M.boatB);
    if (ky + 1 <= 39) o.push(zx + kx, zy + ky + 1, 2, M.boatW);
    // Gragnano: koło młyna się obraca, Ape z workami semoliny jedzie via Roma
    const [qx, qy] = P_GRA, [wx, wy, wz] = WHEEL, wa = t * 1.2;
    for (let k = 0; k < 4; k++) for (const r of [1, 2]) { const a = wa + (k * Math.PI) / 2; o.push(qx + wx, qy + wy + Math.round(Math.cos(a) * r), wz + Math.round(Math.sin(a) * r), M.wood); }
    const au = (t * 2.6) % 72, af = au < 36, ax = Math.round(af ? -2 + au : 70 - au), acab = af ? ax + 2 : ax;
    for (let i = 0; i < 3; i++) { const x = ax + i; if (x < 0 || x > 39) continue; o.push(qx + x, qy + 31, 1, M.iron, qx + x, qy + 31, 2, x === acab ? M.cBlue : M.semola); if (x === acab) o.push(qx + x, qy + 31, 3, M.cBlue); }
  }

  buildGround(); buildWaterfront(); buildPiazza(); buildHills(); buildFood(); buildCity();
  buildVolcano(); buildBufala(); buildLimoni(); buildPasta(); buildPozzuoli();
  buildMural();
  return { actors, plotActors };
}

export const NAPOLI: City = {
  id: 'napoli', name: 'Napoli', label: 'NAPOLI',
  // Wezuwiusz i pola na wschód od miasta stoją poza siatką działek: świat większy o 88 pól od wschodu, wyższy sufit
  world: { pad: [0, 88], zmax: 112, top: 72 },
  lede: 'The board shows Naples from the sea: the waterfront with its castles, the old town climbing the hill, and Vesuvius above the gulf. Tomatoes grow on terraces on the volcano’s lower slope. Four plots are built: a buffalo farm with a dairy on the plain to the north-west, lemon groves on the cliffs of Sorrento across the gulf, the pasta town of Gragnano in the hills to the south-east, and the port of Pozzuoli to the west, with its fish market, mussel lines and the Roman food market.',
  alt: 'Isometric pixel-art model of Naples seen from the sea: blue water in front with ferries and fishing boats, a yellow castle on a small island, a castle with dark round towers by the port, a square with a domed church and a curved colonnade, dense yellow, red and pink houses with flat roofs, a hill with a fortress on the left, and broad Mount Vesuvius with its two peaks on the right: smoke above the crater, a zigzag path with walkers up the cone, a red observatory on the western slope, towns, vineyards and umbrella pines at the foot, and tomato terraces with dark stone walls and a farmhouse with bunches of tomatoes hanging under its porch. Next to it, a farm on the plain with dark water buffalo in a mud pond and in a pasture, white egrets, a shed with hay, and a white dairy open on one side, with a whey cauldron, a cheesemaker stretching curd in a wooden tub and a brine tank full of mozzarella balls; and yellow tuff cliffs above the sea with terraces of lemon trees under wooden pergolas, some covered with straw mats, a picker on a ladder, boats on a small beach and an ochre house with a counter of limoncello bottles and lemons growing over its roof; and a small hill town with long pasta hanging to dry on wooden frames along its main street, a white pasta factory open on one side with a press, a bronze die, sacks of semolina and racks of drying pasta, and the ruins of old mills with a turning water wheel on a stream below a wooded slope; and a small port with a covered fish market selling crates of fish and black mussels, rows of buoys holding mussel lines in the sea, fishing boats, a Roman market ruin with a sunken courtyard and three tall marble columns marked with a dark band, a promontory with a white cathedral, and a pale volcanic crater with steaming fumaroles.',
  dishes: ['pizza-napoletana', 'pizza-fritta', 'ragu-napoletano', 'spaghetti-alle-vongole', 'sfogliatella', 'baba', 'pastiera', 'mozzarella-di-bufala', 'limone-di-sorrento', 'pasta-di-gragnano'],
  // Tylko miejsca związane z jedzeniem. Zamki, port, plac z kopułą i domy są scenografią: bez tagów, bez opisów.
  tags: [
    { id: 'pizzeria', name: 'Pizzeria', text: 'A wood-fired oven that never goes out. The pizza spends 60 to 90 seconds in it.', dishes: ['pizza-napoletana', 'pizza-fritta'] },
    { id: 'gambrinus', name: 'Caffè Gambrinus', text: 'A café that opened in 1860: espresso at the counter, with a sfogliatella or a babà next to it.', dishes: ['sfogliatella', 'baba'],
      src: [['Gran Caffè Gambrinus', 'https://grancaffegambrinus.com/en/'], ['Wikipedia', 'https://en.wikipedia.org/wiki/Caff%C3%A8_Gambrinus']] },
    { id: 'sea', name: 'The gulf', text: 'Fishing boats on the gulf, and clams for spaghetti alle vongole.', dishes: ['spaghetti-alle-vongole'] },
    { id: 'vesuvio', name: 'Vesuvio · tomatoes on the volcano', text: 'The volcano behind the city: the main cone with its crater on the right and the ridge of Monte Somma on the left. Its soil is where the tomatoes of Neapolitan cooking come from: terraces on the lower slope, and bunches of piennolo hanging under the farmhouse porch.', dishes: ['pomodoro-san-marzano', 'pizza-napoletana', 'ragu-napoletano'], more: [
      ['Height', 'The summit of the main cone is 1,281 m above sea level. The ridge of Monte Somma reaches 1,132 m.'],
      ['Last eruption', '17–23 March 1944. There have been no eruptions since.'],
      ['Piennolo', 'Pomodorino del Piennolo del Vesuvio has been a PDO since 2009. It is grown in 18 municipalities around the volcano, inside the national park, and kept hanging in bunches.'],
      ['San Marzano', 'The long plum tomato of the Sarno valley, on the plain behind Vesuvius, in the provinces of Salerno, Naples and Avellino. A PDO since 1996.'],
      ['On the plate', 'San Marzano is the classic tomato for pizza napoletana and for a slow ragù.']],
      src: [['Wikipedia: Mount Vesuvius', 'https://en.wikipedia.org/wiki/Mount_Vesuvius'], ['Wikipedia: Piennolo', 'https://en.wikipedia.org/wiki/Pomodorino_del_Piennolo_del_Vesuvio'], ['Google Arts & Culture: San Marzano', 'https://artsandculture.google.com/story/pomodoro-s-marzano-dell-agro-sarnese-nocerino/ngVxg9E9qgAA8A'], ['Wikipedia: San Marzano', 'https://en.wikipedia.org/wiki/San_Marzano_tomato']] },
    { id: 'bufala', name: 'Castel Volturno · buffalo mozzarella', text: 'Water buffalo cool off in a mud pond on the plain north-west of Naples. In the dairy next door the curd is stretched by hand in hot water and pinched off into balls: mozzare means to cut off.', dishes: ['mozzarella-di-bufala', 'pastiera', 'sfogliatella'], more: [
      ['The PDO', 'Mozzarella di Bufala Campana has been a PDO since 1996. Its area covers the provinces of Caserta and Salerno, parts of the provinces of Naples and Benevento, and smaller areas of Lazio, Puglia and Molise.'],
      ['Ricotta', 'The whey left after the mozzarella is heated again to make ricotta. Ricotta di Bufala Campana has been a PDO since 2010 (Regulation (EU) No 634/2010). Ricotta is the filling of pastiera and sfogliatella.']],
      src: [['Consorzio Mozzarella di Bufala Campana: territory', 'https://www.mozzarelladop.it/territory'], ['Wikipedia: Buffalo mozzarella', 'https://en.wikipedia.org/wiki/Buffalo_mozzarella'], ['EUR-Lex: Regulation (EU) No 634/2010', 'https://eur-lex.europa.eu/eli/reg/2010/634/oj']] },
    { id: 'limoni', name: 'Sorrento · lemon groves', text: 'Lemon groves on the cliffs of the Sorrento peninsula, across the gulf from Naples. The trees grow under pergolas of wooden poles, and straw mats laid on top protect them from cold and wind.', dishes: ['limone-di-sorrento'], more: [
      ['Two PGIs', 'Limone di Sorrento, the oval femminello of the peninsula and Capri, has been a PGI since 2000. Limone Costa d’Amalfi, the tapered sfusato from the other side of the hills, has been a PGI since 2001.'],
      ['Pagliarelle', 'The straw mats on the pergolas are called pagliarelle. Besides sheltering the trees, they delay ripening.'],
      ['Limoncello', 'A liqueur made from lemon zest, served chilled after a meal. Sorrento lemons also go into babà al limone.']],
      src: [['Wikipedia: Limone di Sorrento', 'https://it.wikipedia.org/wiki/Limone_di_Sorrento'], ['EUR-Lex: Regulation (EC) No 2446/2000', 'https://eur-lex.europa.eu/eli/reg/2000/2446/oj'], ['EUR-Lex: Regulation (EC) No 1356/2001', 'https://eur-lex.europa.eu/eli/reg/2001/1356/oj'], ['Wikipedia: Limoncello', 'https://en.wikipedia.org/wiki/Limoncello']] },
    { id: 'gragnano', name: 'Gragnano · dried pasta', text: 'A town in the Lattari mountains south-east of Naples that has made dried pasta since at least the 16th century. Around 1900 its main street, Via Roma, was used as an open-air drying room: long pasta hung on canes in the sun and the wind.', dishes: ['pasta-di-gragnano', 'spaghetti-alle-vongole', 'ragu-napoletano'], more: [
      ['The PGI', 'Pasta di Gragnano has been a PGI since 2013 (Implementing Regulation (EU) No 969/2013). It is made only in the comune of Gragnano, from durum wheat semolina and local groundwater.'],
      ['Bronze dies', 'The dough is pushed through bronze dies, which give the pasta its rough surface. It then dries slowly, at 40 to 85 °C for 4 to 60 hours depending on the shape.'],
      ['Wind', 'Drying depended on the air, and the town plan of 1843 redrew the streets so that the air currents could flow through them.'],
      ['Valle dei Mulini', 'Above the town, a walking route along the Valley of the Mills passes the remains of the old mills and tools.']],
      src: [['Wikipedia (it): Pasta di Gragnano', 'https://it.wikipedia.org/wiki/Pasta_di_Gragnano'], ['EUR-Lex: Regulation (EU) No 969/2013', 'https://eur-lex.europa.eu/eli/reg_impl/2013/969/oj'], ['Qualigeo: Pasta di Gragnano PGI', 'https://www.qualigeo.eu/prodotto-qualigeo/pasta-di-gragnano-igp/']] },
    { id: 'pozzuoli', name: 'Pozzuoli · fish and mussels', text: 'A port town west of Naples, in the Campi Flegrei. Fishing boats come into the harbour, the town has a large wholesale fish market, and mussels grow on lines hung from buoys in the gulf.', dishes: ['spaghetti-alle-vongole'], more: [
      ['Macellum', 'The ruin long called the Temple of Serapis was in fact the food market of Roman Puteoli, built in the late 1st or early 2nd century AD. Three marble columns still stand.'],
      ['Mollusc holes', 'A band of holes bored by marine molluscs runs round the three columns: the market sank below the sea and later rose again. The ground here still moves up and down, which is called bradyseism.'],
      ['Mussels', 'The Phlegraean coast is one of the oldest mussel-farming areas in Italy. In Naples, mussels cooked in their shells with only black pepper are called impepata di cozze.'],
      ['Oysters', 'Sergius Orata, around 95 BC, is credited with inventing oyster farming. He kept his oyster beds at the Lucrine Lake, near Baiae, a few kilometres west.']],
      src: [['Wikipedia: Macellum of Pozzuoli', 'https://en.wikipedia.org/wiki/Macellum_of_Pozzuoli'], ['Wikipedia (it): Pozzuoli', 'https://it.wikipedia.org/wiki/Pozzuoli'], ['Wikipedia (it): Mytilus galloprovincialis', 'https://it.wikipedia.org/wiki/Mytilus_galloprovincialis'], ['Wikipedia: Sergius Orata', 'https://en.wikipedia.org/wiki/Sergius_Orata']] },
    // easter egg: bez przycisku na liście (chip: false), widać go po obrocie planszy
    { id: 'maradona', name: 'Largo Maradona', chip: false, text: 'Diego Maradona played for Napoli from 1984 to 1991 and brought the club its first league titles, in 1987 and 1990. A mural of him in the Quartieri Spagnoli turned a small square into a place of pilgrimage, with scarves and candles under the wall. The board hides a small mural of its own on the back of a building: rotate the city to find it.' },
  ],
  build,
};
