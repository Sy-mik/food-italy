// Plansza okolicy „duże góry, nieregularny obrys”: borgo Mondello „na wesoło” (mondello-play, bez zmian) z dwiema górami,
// które zamykają zatokę: Monte Gallo za borgo (y < 0) i Monte Pellegrino za końcem plaży (y ≥ 190), z pasem Addaury u stóp.
// Plaża jest cała: kafel ma 120 × 190 pól (makeBuild z mondello-play), łuk plaży biegnie od portu do Valdesi pod Pellegrino.
// Plansza nie jest kwadratem: kafel 120 × 190, za nim węższy klocek Monte Gallo, z boku klocek Pellegrino.
// Świat ma sufit 128 voxeli zamiast 84 (pole `zmax`).
// Z danych (8 grudnia 2026, noc): rzeźba obu gór z modelu wysokości (data/mondello-monti.osm.json, 22 voxele na km, czyli pole
// to ok. 45 m) i linia brzegu pod Monte Pellegrino z OSM (data/mondello.osm.json). Obie góry mają jedno przeliczenie wysokości, więc proporcja szczytów wynika z modelu (zmierzone voxele w docs/PLAN-MODEL-OSM.md).
// Umowne: przewyższenie (ok. 8 razy) i krzywa wysokości, odległość gór od borgo (borgo jest w dużo większej skali niż góry),
// skala pozioma i mnożnik wysokości Monte Gallo oraz jego zejście do poziomu ulic tuż przed kaflem, taras z drogą wzdłuż brzegu Pellegrino, domy Addaury, roślinność.
// Zachód (8 grudnia 2026, wieczorem): za Monte Gallo i na lewo od niego klocek z zatoką Sferracavallo (port z falochronem),
// skałami Barcarello pod tylną ścianą góry i brzegiem do Isola delle Femmine z wysepką i ruiną wieży. Kierunki z OSM,
// odległości jak na reszcie planszy, szczegóły przy stałych WX0 i wcoast niżej. Z tym klockiem plansza ma tagi wszystkich sześciu miejsc.
// Próba większej skali (8 grudnia 2026, noc): Monte Gallo ma 66 voxeli na km (trzy razy więcej niż dane, połowa skali borgo)
// i szczyt 150 voxeli; klocek sięga na zachód poza kafel (x od -81), zachód przesunął się razem z nim. Na zboczu Pizzo Sella
// serpentyna Via Grotte Partanna z odnogami (przebieg z OSM) i domy tam, gdzie OSM ma zabudowę. Monte Pellegrino zostało
// w skali 22 voxeli na km i ma 101 voxeli, więc na razie wygląda na mniejsze od Monte Gallo (naprawdę jest wyższe).
// Wysokości: Tilezen Terrain Tiles (SRTM z USGS, EU-DEM z danych Copernicus); brzeg © OpenStreetMap contributors, ODbL 1.0.
// Do obejrzenia: #explainer/areas/mondello-capo-gallo z ?board=mondello-monti.
import { M, h3 } from '../../capitals/materials';
import type { CityActors, Mat, World } from '../../capitals/engine';
import type { AreaBoard } from './types';
import { makeBuild, xsPlay } from './mondello-play';
import relief from './data/mondello-monti.osm.json';
import osm from './data/mondello.osm.json';

const ss = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
/** Wariant planszy. bs: skala borgo (2 = każdy voxel kafla jako 2 × 2 × 2); ny: długość kafla borgo w jego własnych polach;
 *  gs, gh: skala pozioma Monte Gallo względem danych (1 = 22 voxele na km) i mnożnik jego wysokości; ps, ph: to samo dla
 *  Monte Pellegrino; zmax: sufit świata */
interface Cfg { bs: number; ny: number; gs: number; gh: number; ps: number; ph: number; zmax: number }
function make(id: string, c: Cfg): AreaBoard {
const BS = c.bs, NT = c.ny, N = 120 * BS, NY = NT * BS;
/** PS: skala Monte Pellegrino; SIDE: głębokość jego klocka w polach (108 pól danych) */
const PS = c.ps, PH = c.ph, SIDE = Math.round(108 * PS);
/** GS: skala pozioma Monte Gallo; BACK: głębokość jego klocka (45,5 pola danych); DB: o ile klocek jest głębszy niż
 *  w pierwszej wersji (50 pól), o tyle przesunięte są pola zachodu wpisane niżej dla y < -50 */
const GS = c.gs, GH = c.gh, BACK = Math.floor(45.5 * GS), DB = BACK - 50;
/** początek klocka Monte Gallo: plac z wieżą (pole 99 kafla, pole 69 projekcji) leży pod właściwym miejscem masywu */
const GX0 = Math.round(99 * BS - 60 * GS);
/** początek kafla w świecie: osobno wzdłuż x (zachodni brzeg sięga do x = WX0) i wzdłuż y (morze za Monte Gallo) */
/** BK: głębokość pasa willi za borgo, w polach kafla (na planszy BS razy więcej) */
const BK = 50;
const ORIGIN = 122 + DB, ORIGIN_X = Math.max(46 + 14 - GX0, BK * BS + 4);

/* Rzeźba z modelu wysokości (data/mondello-monti.osm.json, npm run area:osm -- mondello-monti): pola w projekcji planszy
   `mondello` (22 voxele na km, północ [1, -1]), wysokość w metrach. Jedno przeliczenie metrów na voxele dla obu gór (vox). */
const RX0 = relief.proj.x0, RY0 = relief.proj.y0, RNX = relief.proj.nx, RNY = relief.proj.ny;
/** metry → voxele. Wysoko krzywa z wykładnikiem 0,7 podnosi środek zboczy: ściany u podstawy są bardziej strome, wierzch
 *  bardziej płaski (masyw zamiast iglic przy przewyższeniu ok. 8 razy). Nisko (do ok. 115 m) przechodzi w przeliczenie liniowe,
 *  żeby równiny u stóp gór zostały płaskie; pierwsze 8 m to poziom ulic. 574 m (najwyższe pole modelu) daje 101 voxeli */
const vox = (m: number) => { const t = Math.max(0, m - 8) / 566, k = ss(t / 0.2); return 101 * (k * Math.pow(t, 0.7) + (1 - k) * t); };
const RELIEF = new Uint16Array(RNX * RNY);
for (let j = 0; j < RNY; j++) for (let i = 0; i < RNX; i++) RELIEF[j * RNX + i] = parseInt(relief.ele[j].slice(i * 2, i * 2 + 2), 36);
const rcell = (i: number, j: number) => RELIEF[Math.max(0, Math.min(RNY - 1, j)) * RNX + Math.max(0, Math.min(RNX - 1, i))];
/** wysokość w metrach w punkcie projekcji (px, py), interpolacja dwuliniowa między środkami pól */
function metres(px: number, py: number) {
  const fx = px - RX0 - 0.5, fy = py - RY0 - 0.5, i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
  return rcell(i, j) * (1 - a) * (1 - b) + rcell(i + 1, j) * a * (1 - b) + rcell(i, j + 1) * (1 - a) * b + rcell(i + 1, j + 1) * a * b;
}
/** linia brzegu całej zatoki: do pola 119 jak na mondello-play, dalej plaża ciągnie się łukiem i przy Valdesi skręca ku morzu */
const xs = (y: number) => { if (y <= 119) return xsPlay(y); const u = (y - 119) / (NT - 1 - 119); return 34 - 10 * u * (1 - u) + 28 * Math.pow(u, 2.5); };
const buildPlay = makeBuild(NT, xs);
/* Monte Gallo: klocek x 14..119, y -BACK..-1. Rzeźba z modelu wysokości, powiększona w poziomie GS razy (masyw wypełnia
   klocek na szerokość; wysokości bez zmian, więc stoki są łagodniejsze niż w skali danych). Pole (x, y) planszy to punkt
   projekcji (GPX + (x - GX0) / GS, GPY + (y + BACK) / GS): północny brzeg masywu leży na tylnej krawędzi klocka.
   Umowne: skala pozioma, ostatnie pola przed kaflem borgo (góra schodzi do poziomu ulic) i wschodni koniec ucięty krawędzią planszy. */
const GPX = 9, GPY = -9.5;
/** DX: o ile klocek Monte Gallo zaczyna się dalej na zachód niż w pierwszej wersji (x = 14); o tyle przesunięte są pola zachodu */
const DX = GX0 - 14;
const inGallo = (x: number, y: number) => y < 0 && y >= -BACK && x >= GX0 && x < N;
function gallo(x: number, y: number) {
  if (!inGallo(x, y)) return 0;
  const d = -y;
  const h = GH * vox(metres(GPX + (x + 0.5 - GX0) / GS, GPY + (y + 0.5 + BACK) / GS)) * ss((d - 2) / 7);
  return Math.max(d <= 5 ? 1 : 2, Math.round(h));
}

/* Monte Pellegrino: klocek y 190..PY1-1. Rzeźba i linia brzegu z danych, w skali PS: pole (x, y) planszy to punkt projekcji
   (PX0 + (x - CX) / PS, P0 + (y - NY) / PS), czyli brzeg z danych w wierszu P0 (koniec plaży, Valdesi) trafia w koniec plaży kafla.
   Umowne: pas przy brzegu spłaszczony na taras z drogą (wzdłuż całego brzegu) i domami Addaury, tył i bok ucięte krawędzią planszy. */
const PY1 = NY + SIDE, P0 = 92, CX = xs(NT - 1) * BS;
const OY0 = osm.proj.y0, OX0 = osm.proj.x0;
/** brzeg w danych: ostatnie pole lądu w wierszu projekcji (pokrycie z OSM), wygładzone po 5 wierszach */
const rawCoast = (py: number) => { const r = osm.cover[Math.max(0, Math.min(osm.proj.ny - 1, py - OY0))]; let x = r.length - 1; while (x > 0 && r[x] === '~') x--; return x + OX0 + 1; };
const realCoast = (py: number) => { const j = Math.floor(py), a = py - j; const at = (k: number) => (rawCoast(k - 2) + rawCoast(k - 1) + rawCoast(k) + rawCoast(k + 1) + rawCoast(k + 2)) / 5; return at(j) * (1 - a) + at(j + 1) * a; };
const PX0 = realCoast(P0);
const ppy = (y: number) => P0 + (y + 0.5 - NY) / PS;
const coast = (y: number) => CX + (realCoast(ppy(y)) - PX0) * PS;
/** pola Addaury: odcinek brzegu wokół punktu Addaura z OSM (pole projekcji (71, 115)) */
const addauraY = (y: number) => { const py = ppy(y); return py >= 100 && py <= 134; };
/** PXMIN: zachodnia krawędź klocka (równo z pasem willi za borgo); TW: szerokość płaskiego tarasu przy brzegu */
const PXMIN = -BK * BS, TW = Math.round(7 * PS);
const inPell = (x: number, y: number) => y >= NY && y < PY1 && x >= PXMIN && x <= coast(y) + 26;
const pellSea = (x: number, y: number) => x > coast(y);
function pell(x: number, y: number) {
  if (!inPell(x, y) || pellSea(x, y)) return 0;
  const e = coast(y) - x;
  if (e < 3) return 1;
  const h = PH * vox(metres(PX0 + (x + 0.5 - CX) / PS, ppy(y))) * ss((y - NY - 1) / 6);
  // taras u stóp: do 13 pól od brzegu teren zostaje płaski, dalej ściana może rosnąć najwyżej o 7 voxeli na pole
  return Math.max(2, Math.round(Math.min(h, e <= TW ? 2 : 2 + (e - TW) * 7)));
}

/* Zachód: klocek za Monte Gallo i na lewo od niego. Zatoka Sferracavallo z portem, skały Barcarello pod tylną ścianą
   Monte Gallo, dalej brzeg do Isola delle Femmine z wysepką. Pola z OSM (8 grudnia 2026) w projekcji wersji 1 (mondello.ts),
   przesunięte o (+30, -33), żeby plac z wieżą (38.2076, 13.3264) trafił w (99, 15) jak tutaj; latarnia (38.2235, 13.3166)
   wypada wtedy w (114, -25). Uwaga: rzeźba Monte Gallo ma własne odwzorowanie (skala GS, patrz wyżej), a pola zachodu
   z y < -50 są przesunięte o DB w głąb, bo klocek góry jest głębszy; liczby niżej to pola sprzed tego przesunięcia. Z danych: Barcarello (38.2112, 13.2812) → (44, -52),
   Porto di Sferracavallo (38.2006, 13.2751) → (18, -42), Sferracavallo (38.1985, 13.2772) → (17, -35),
   Isola delle Femmine (38.1983, 13.2473) → (-24, -76), Punta dell'Isola (38.2074, 13.2379) → (-21, -104).
   Wioska i port są przesunięte o kilka pól na zachód, bo w (17, -35) stoi podnóże Monte Gallo; wysepka jest bliżej brzegu
   niż w danych (ściśnięta odległość). Umowne: kształt brzegu (prosta z zębami), zabudowa, falochron, ruina wieży, łodzie. */
const WX0 = -44 + DX, SEA_W = 28;
/** brzeg na zachodzie: pole y, od którego (w stronę +y) zaczyna się ląd; za Monte Gallo brzegiem jest jego tylna ściana */
const wcoast = (x: number) => (x >= GX0 ? -BACK : Math.round(-BACK + (x - GX0) * 0.7 + 1.6 * Math.sin(x * 0.55) + (h3(x, 0, 21) < 0.3 ? 1 : 0)));
/** ląd zachodu: pas o głębokości ok. 30 pól od brzegu; przy Sferracavallo sięga do kafla (y = -1), żeby klocek się z nim łączył */
const inWest = (x: number, y: number) => x >= WX0 && x < GX0 && y < 0 && y >= wcoast(x) && (x >= -6 + DX || y - wcoast(x) <= 30 + Math.round(3 * Math.sin(x * 0.3)));
const inWSea = (x: number, y: number) => x >= WX0 && x < N && y < wcoast(x) && y >= wcoast(x) - SEA_W;
/** wysepka Isola delle Femmine */
const IX = -13 + DX, IY = -90 - DB;
const isletR = (x: number, y: number) => Math.hypot((x - IX) / 7, (y - IY) / 5);
const islet = (x: number, y: number) => isletR(x, y) <= 1 + 0.2 * (h3(x, y, 22) - 0.5);
/** port Sferracavallo: molo wzdłuż końca Monte Gallo i ramię zamykające basen */
const mole = (x: number, y: number) => ((x === GX0 || x === GX0 + 1) && y <= -51 - DB && y >= -65 - DB) || ((y === -64 - DB || y === -65 - DB) && x >= GX0 - 10 && x <= GX0 + 1);
/** skały Barcarello: półka w wodzie pod tylną ścianą Monte Gallo */
const shelf = (x: number, y: number) => x >= GX0 + 3 && x <= GX0 + Math.round(37 * GS) && y <= -51 - DB && y >= -51 - DB - (1 + Math.round(2.5 * h3(x, 0, 23) + (x > GX0 + 20 * GS ? 1.5 : 0)));

function build(w: World): CityActors {
  w.scale(BS);
  const acts = buildPlay(w);
  w.scale(1);
  if (BS > 1 && acts.actors) {
    // ruch z kafla borgo w jego własnych polach: każdy voxel postaci też rośnie BS razy
    const tile = acts.actors;
    acts.actors = (t: number) => {
      const a = tile(t), o: number[] = [];
      for (let i = 0; i < a.length; i += 4) {
        const z = a[i + 2], z0 = z > 0 ? (z - 1) * BS + 1 : z * BS, nz = z === 0 ? 1 : BS;
        for (let k = 0; k < nz; k++) for (let j = 0; j < BS; j++) for (let ii = 0; ii < BS; ii++) o.push(a[i] * BS + ii, a[i + 1] * BS + j, z0 + k, a[i + 3]);
      }
      return o;
    };
  }
  const { T, tag, set, get, B, strata, grass, person, palazzo } = w;
  const WALLS = ['palT1', 'palP', 'palO', 'napW', 'siTurq', 'napO'];

  const rock = (x: number, y: number, z: number): Mat => (z % 9 === 0 || (z % 9 === 1 && h3(x, y, z) < 0.5) ? 'siRock2' : h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2');
  /** słup skały z wierzchem: zarośla tam, gdzie łagodnie, goła skała na ścianach */
  function column(x: number, y: number, h: number, hf: (x: number, y: number) => number) {
    const steep = Math.max(Math.abs(h - hf(x + 1, y)), Math.abs(h - hf(x - 1, y)), Math.abs(h - hf(x, y + 1)), Math.abs(h - hf(x, y - 1)));
    // pod spodem wystarczy tyle skały, ile odsłaniają niższe sąsiednie pola
    const low = Math.max(1, Math.min(hf(x + 1, y) || 1, hf(x - 1, y) || 1, hf(x, y + 1) || 1, hf(x, y - 1) || 1, h) - 1);
    const edge = x === N - 1 || x === 0 || x === PXMIN || y === -BACK || y === PY1 - 1 || x === GX0;
    for (let z = edge ? 1 : low; z < h; z++) set(x, y, z, rock(x, y, z));
    const k = h3(x, y, 5);
    set(x, y, h, steep >= 3 ? rock(x, y, h) : k < 0.42 ? 'scrub1' : k < 0.8 ? 'scrub2' : k < 0.87 ? 'broom' : 'siRock');
    return steep;
  }
  function pine(x: number, y: number, g: number) {
    set(x, y, g + 1, 'trunk'); set(x, y, g + 2, 'trunk');
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, g + 3, (dx + dy) & 1 ? 'pine2' : 'pine1');
    set(x, y, g + 4, 'pine1');
  }

  /* ---------- tył Mondello i sprzedawcy ryb: w polach kafla borgo, w jego skali ---------- */
  // Pas willi za borgo (x od -BK do -1): aleja wzdłuż miasteczka, przecznice, działki z willami w ogrodach, dalej mniejsze
  // domy i gaje cytrusowe. Wszystko umowne (scenografia w stylu kafla): wille z wieżyczką nawiązują do secesyjnej zabudowy
  // Mondello, ale żadna nie odwzorowuje konkretnego budynku. Sprzedawcy ryb przy nabrzeżu i na placu to też scenografia.
  w.scale(BS);
  w.seed(51);
  const VW = ['palT1', 'palP', 'palO', 'palT2', 'napP', 'napO', 'siTurq', 'napW'];
  const palm = (x: number, y: number) => { for (let z = 1; z <= 5; z++) set(x, y, z, 'palmT'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) set(x + dx, y + dy, Math.abs(dx) + Math.abs(dy) === 2 ? 5 : 6, (dx + dy) & 1 ? 'palmL2' : 'palmL'); };
  const lane = (x: number, y: number) => x === -3 || x === -2 || x === -27 || x === -28 || ((y + 14) % 26 < 2 && x <= -2);
  tag(0);
  for (let y = 0; y < NT; y++) for (let x = -BK; x < 0; x++) {
    set(x, y, 0, lane(x, y) ? (x >= -3 ? 'cobble' : 'side1') : grass(x, y)); strata(x, y);
  }
  for (let ly = -14; ly < NT; ly += 26) for (const [lx0, lx1, row] of [[-25, -5, 0], [-48, -30, 1]]) {
    const y0 = ly + 3, y1 = ly + 23; if (y0 < 1 || y1 > NT - 2) continue;
    const k = h3(lx0, ly, 61), kind = row === 0 ? (k < 0.85 ? 'villa' : 'garden') : k < 0.4 ? 'house' : k < 0.85 ? 'grove' : 'garden';
    // żywopłot wokół działki, brama od strony alei
    for (let y = y0; y <= y1; y++) for (let x = lx0; x <= lx1; x++) if ((x === lx0 || x === lx1 || y === y0 || y === y1) && !(x === lx1 && Math.abs(y - (y0 + y1) / 2) < 2)) set(x, y, 1, kind === 'grove' ? 'stoneL' : 'scrub1');
    const cx = (lx0 + lx1) >> 1, cy = (y0 + y1) >> 1;
    if (kind === 'villa') {
      const wall = VW[(h3(lx0, ly, 62) * VW.length) | 0], tall = h3(lx0, ly, 63) < 0.5, bx0 = cx - 5, bx1 = cx + 4, by0 = cy - 4, by1 = cy + 4;
      palazzo({ x0: bx0, x1: bx1, y0: by0, y1: by1, h: tall ? 11 : 6, wall, trim: 'trimW', per: 3, R: 3, chim: 1, shut: h3(lx0, ly, 64) < 0.5 ? 'shutG' : 'shutB' });
      // wieżyczka w narożniku od strony alei, z dachem namiotowym
      const tx = bx1 - 1, ty = h3(lx0, ly, 65) < 0.5 ? by0 - 1 : by1 - 2, th = (tall ? 11 : 6) + 6;
      for (let z = 1; z <= th; z++) for (let y = ty; y <= ty + 3; y++) for (let x = tx; x <= tx + 3; x++) {
        const edge = x === tx || x === tx + 3 || y === ty || y === ty + 3, mid = (x === tx + 1 || x === tx + 2) !== (y === ty + 1 || y === ty + 2);
        if (edge || z === th) set(x, y, z, z === th ? 'trimW' : edge && mid && z >= th - 4 && z <= th - 2 ? 'winD' : wall);
      }
      for (let y = ty; y <= ty + 3; y++) for (let x = tx; x <= tx + 3; x++) set(x, y, th + 1, 'terra');
      for (let y = ty + 1; y <= ty + 2; y++) for (let x = tx + 1; x <= tx + 2; x++) set(x, y, th + 2, 'terra2');
      // ogród: palmy przy bramie, pinia z tyłu, rabata
      palm(lx1 - 3, y0 + 3); palm(lx1 - 3, y1 - 3); pine(lx0 + 3, y0 + 3, 0); if (h3(lx0, ly, 66) < 0.6) pine(lx0 + 3, y1 - 3, 0);
      for (let x = bx0; x <= bx1; x += 2) set(x, by1 + 2, 1, h3(x, ly, 67) < 0.5 ? 'flowY' : 'flowW');
    } else if (kind === 'house') {
      palazzo({ x0: cx - 4, x1: cx + 3, y0: cy - 3, y1: cy + 3, h: 6, wall: VW[(h3(lx0, ly, 62) * VW.length) | 0], trim: 'trimW', per: 3, R: 2, chim: 1, shut: 'shutG' });
      pine(lx0 + 3, y1 - 3, 0); palm(lx1 - 3, y0 + 3);
    } else if (kind === 'grove') {
      // gaj cytrusowy: rzędy niskich drzewek
      for (let y = y0 + 3; y <= y1 - 2; y += 4) for (let x = lx0 + 3; x <= lx1 - 2; x += 4) { set(x, y, 1, 'trunk'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 2, (dx + dy) & 1 ? 'pine2' : 'scrub2'); set(x, y, 3, h3(x, y, 68) < 0.5 ? 'broom' : 'scrub2'); }
    } else {
      for (let y = y0 + 3; y <= y1 - 3; y += 5) for (let x = lx0 + 3; x <= lx1 - 3; x += 5) { if (h3(x, y, 69) < 0.5) pine(x, y, 0); else palm(x, y); }
    }
  }
  // spacerowicze na alei
  for (let y = 9, i = 0; y < NT - 4; y += 23, i++) person(-2 - (i & 1), y, 1);
  // sprzedawcy ryb: stragany pod markizą tam, gdzie przy nabrzeżu i na placu jest wolne miejsce
  tag(T['mondello-beach']);
  const free = (x0: number, y0: number) => { for (let y = y0 - 2; y <= y0 + 2; y++) for (let x = x0 - 1; x <= x0 + 8; x++) { if (!get(x, y, 0)) return false; for (let z = 1; z <= 6; z++) if (get(x, y, z)) return false; } return true; };
  const stalls: number[][] = [];
  for (let y = 28; y <= 40 && stalls.length < 4; y += 1) for (let x = 40; x <= 108 && stalls.length < 4; x += 1) {
    if (Math.abs(x - 78) < 14 && Math.abs(y - 33) < 6) continue;
    if (stalls.some(([sx, sy]) => Math.abs(sx - x) < 13 && Math.abs(sy - y) < 7) || !free(x, y)) continue;
    stalls.push([x, y]);
  }
  stalls.forEach(([x, y], i) => {
    B(x, x + 6, y, y, 1, 1, 'wood'); B(x, x + 6, y, y, 2, 2, (xx) => ((xx + i) % 3 === 0 ? 'cWhite' : xx % 2 ? 'fishS' : 'fishR'));
    for (const px of [x - 1, x + 7]) B(px, px, y, y, 1, 4, 'wood2');
    B(x - 1, x + 7, y - 1, y, 5, 5, (xx) => (xx % 2 ? (i % 2 ? 'awnR' : 'awnB') : 'awnW'));
    person(x + 2, y - 1, 1, 'cWhite'); if (i % 2 === 0) person(x + 5, y - 1, 1, 'cWhite');
    person(x + 3, y + 2, 1); if (i % 2) person(x + 1, y + 2, 1);
  });
  tag(0);
  w.scale(1);

  /* ---------- Monte Gallo ---------- */
  for (let y = -BACK; y < 0; y++) for (let x = GX0; x < N; x++) {
    const h = gallo(x, y);
    tag(h > 6 ? T['capo-gallo'] : 0);
    set(x, y, 0, 'siRock'); strata(x, y);
    const steep = column(x, y, h, gallo);
    if (h <= 14 && steep < 2 && h3(x, y, 11) < 0.1 && x > GX0 + 1 && x < N - 2) pine(x, y, h);
  }
  /* Pizzo Sella: serpentyna Via Grotte Partanna z odnogami (łamane z OSM, pole `paths`) i domy na zboczu. Domy stoją tam,
     gdzie OSM ma budynki powyżej 80 m (liczba budynków na pole z data/mondello.osm.json): jeden dom na kwadrat 4 × 4 pola
     z co najmniej dwoma budynkami. Umowne: bryła, kolory i wielkość domów (większe niż w skali), szerokość drogi. */
  const gbx = (px: number) => GX0 + (px - GPX) * GS, gby = (py: number) => -BACK + (py - GPY) * GS;
  const rk = (x: number, y: number) => (y + BACK) * 512 + x - GX0;
  const kx = (k: number) => (k % 512) + GX0, ky = (k: number) => ((k / 512) | 0) - BACK;
  // droga: 3 pola szerokości (ciemna oś, jasne pobocza); każde pole dostaje wysokość osi drogi (półka dosypana skałą od strony stoku w dół)
  const roadTop = new Map<number, number>(), axis: number[][] = [], mid = new Set<number>();
  for (const p of relief.paths) for (let i = 2; i < p.length; i += 2) {
    const ax = gbx(p[i - 2]), ay = gby(p[i - 1]), bx = gbx(p[i]), by = gby(p[i + 1]), steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
    for (let k = 0; k <= steps; k++) {
      const cx = Math.floor(ax + ((bx - ax) * k) / steps), cy = Math.floor(ay + ((by - ay) * k) / steps);
      if (!inGallo(cx, cy) || cy > -5) continue;
      const hc = gallo(cx, cy); axis.push([cx, cy, hc]); mid.add(rk(cx, cy));
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, y = cy + dy; if (!inGallo(x, y) || y > -4 || x <= GX0 || x >= N - 1) continue;
        const g = gallo(x, y), t = g > hc ? (dx || dy ? -1 : g) : hc; if (t < 0) continue;
        roadTop.set(rk(x, y), Math.max(roadTop.get(rk(x, y)) ?? 0, t));
      }
    }
  }
  for (const [k, h] of roadTop) {
    const x = kx(k), y = ky(k); tag(h > 6 ? T['capo-gallo'] : 0);
    for (let z = gallo(x, y); z < h; z++) set(x, y, z, rock(x, y, z));
    set(x, y, h, mid.has(k) ? 'cobble' : 'kerb'); for (let z = h + 1; z <= h + 5; z++) if (get(x, y, z)) set(x, y, z, 0);
  }
  // domy: tam, gdzie OSM ma budynki powyżej 80 m; jeden dom na kwadrat 9 × 9 pól, na najmniej stromym miejscu kwadratu
  const lots = new Map<number, number>();
  for (let py = 0; py < 40; py++) for (let px = 20; px < 62; px++) {
    const b = +osm.built[py - OY0][px - OX0]; if (!b || metres(px + 0.5, py + 0.5) < 80) continue;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const x = Math.floor(gbx(px + (i + 0.5) / 3)), y = Math.floor(gby(py + (j + 0.5) / 3)); if (!inGallo(x, y)) continue;
      const k = rk(GX0 + Math.floor((x - GX0) / 9) * 9, -BACK + Math.floor((y + BACK) / 9) * 9); lots.set(k, (lots.get(k) ?? 0) + b / 9);
    }
  }
  let hi = 0;
  for (const [k, n] of lots) {
    if (n < 0.6) continue;
    const lx = kx(k), ly = ky(k), W = 5 + (hi & 1), D = 5; let best: number[] | null = null;
    for (let oy = 0; oy <= 9 - D - 2; oy++) for (let ox = 0; ox <= 9 - W - 2; ox++) {
      const x0 = lx + 1 + ox, y0 = ly + 1 + oy; let base = 0, low = 999, clear = true;
      for (let y = y0 - 1; y <= y0 + D; y++) for (let x = x0 - 1; x <= x0 + W; x++) { const h = gallo(x, y); base = Math.max(base, h); low = Math.min(low, h); if (roadTop.has(rk(x, y)) || !inGallo(x, y) || y > -5 || x <= GX0 + 1 || x >= N - 2) clear = false; }
      if (clear && base - low <= 16 && (!best || base - low < best[3])) best = [x0, y0, base, base - low];
    }
    if (!best) continue;
    const [x0, y0, base] = best, x1 = x0 + W - 1, y1 = y0 + D - 1, floors = 1 + (h3(lx, ly, 41) < 0.4 ? 1 : 0), top = base + 1 + floors * 4;
    tag(T['capo-gallo']);
    const wall = WALLS[hi++ % WALLS.length];
    // taras pod domem
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) { for (let z = gallo(x, y) + 1; z < base; z++) set(x, y, z, rock(x, y, z)); set(x, y, base, 'side1'); }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ex = x === x0 || x === x1, ey = y === y0 || y === y1, edge = ex || ey, corner = ex && ey;
      for (let z = base + 1; z <= top; z++) {
        const zz = (z - base - 1) % 4, win = edge && !corner && (zz === 1 || zz === 2) && ((ex ? y - y0 : x - x0) & 1) === 1;
        if (edge || z === top) set(x, y, z, z === top ? 'trimW' : win ? (h3(x, y, z) < 0.5 ? 'winD' : 'winL') : wall);
      }
      const d = Math.min(x - x0, x1 - x, y - y0, y1 - y);
      for (let r = 0; r <= Math.min(d, 2); r++) set(x, y, top + 1 + r, (x + y + r) & 1 ? 'terra' : 'terra2');
    }
  }
  // ludzie na serpentynie
  w.seed(31);
  for (let i = 40; i < axis.length; i += 97) { const [x, y, h] = axis[i]; if (roadTop.get(rk(x, y)) === h && !get(x, y, h + 1)) person(x, y, h + 1, ['cRed', 'cBlue', 'cYel', 'cTeal'][(i / 97) & 3]); }
  /* ---------- Monte Pellegrino i Addaura ---------- */
  for (let y = NY; y < PY1; y++) for (let x = PXMIN; x <= coast(y) + 26 && x < N; x++) {
    if (pellSea(x, y)) {
      tag(0);
      const near = x - coast(y) <= 3, k = h3(x, y, 0);
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      continue;
    }
    const h = pell(x, y), e = coast(y) - x, terrace = e >= 3 && e <= TW && h <= 2;
    tag(e <= TW + 1 && addauraY(y) ? T.addaura : 0);
    set(x, y, 0, 'siRock'); strata(x, y);
    if (terrace) {
      set(x, y, 1, 'siRock2');
      set(x, y, 2, e >= 5 && e <= 7 ? (e === 6 ? 'side1' : 'kerb') : h3(x, y, 5) < 0.5 ? 'scrub2' : 'grass2');
    } else {
      const steep = column(x, y, h, pell);
      // stara droga pielgrzymów (Salita Santa Rosalia, pola z OSM): jasny bruk na wierzchu zbocza
      const qx = Math.floor(PX0 + (x + 0.5 - CX) / PS) - OX0, qy = Math.floor(ppy(y)) - OY0;
      if (osm.roads[qy]?.[qx] === '4') set(x, y, h, 'kerb');
      else if (h <= 16 && h > 2 && steep < 2 && h3(x, y, 12) < 0.12 && x > PXMIN + 1) pine(x, y, h);
    }
  }
  /* Budowle na Monte Pellegrino: sanktuarium Santa Rosalia i Castello Utveggio stoją w polach z OSM (data/mondello.osm.json,
     `points`). Bryły i kolory są umowne (bez zdjęć) i większe niż w skali; nie mają tagów miejsc ani opisów. */
  const pbx = (px: number) => Math.round(CX + (px + 0.5 - PX0) * PS), pby = (py: number) => Math.round(NY + (py + 0.5 - P0) * PS);
  const PTS = osm.points as Record<string, number[]>;
  const platform = (x0: number, x1: number, y0: number, y1: number) => { let b = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) b = Math.max(b, pell(x, y)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { for (let z = pell(x, y) + 1; z <= b; z++) set(x, y, z, z === b ? 'side1' : rock(x, y, z)); for (let z = b + 1; z <= b + 8; z++) if (get(x, y, z)) set(x, y, z, 0); } return b; };
  tag(0);
  if (PTS.utveggio && inPell(pbx(PTS.utveggio[0]), pby(PTS.utveggio[1]))) {
    // zamek: korpus z czterema narożnymi wieżami z blankami
    const cx = pbx(PTS.utveggio[0]), cy = pby(PTS.utveggio[1]), x0 = cx - 8, x1 = cx + 8, y0 = cy - 6, y1 = cy + 6, b = platform(x0 - 1, x1 + 1, y0 - 1, y1 + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ex = x === x0 || x === x1, ey = y === y0 || y === y1, tower = (x <= x0 + 3 || x >= x1 - 3) && (y <= y0 + 3 || y >= y1 - 3), top = b + (tower ? 18 : 12);
      for (let z = b + 1; z <= top; z++) if (ex || ey || tower || z === top) set(x, y, z, z === top ? 'trimW' : (ex || ey) && !tower && (z - b) % 4 === 2 && (x + y) % 2 === 0 ? 'winD' : 'napR');
      if ((tower || ex || ey) && (x + y) % 2 === 0) set(x, y, top + 1, 'trimW');
    }
  }
  if (PTS.santuario && inPell(pbx(PTS.santuario[0]), pby(PTS.santuario[1]))) {
    // sanktuarium: jasna fasada ze szczytem i dzwonnicą, za nią niski korpus przy skale
    const cx = pbx(PTS.santuario[0]), cy = pby(PTS.santuario[1]), x0 = cx - 4, x1 = cx + 4, y0 = cy - 6, y1 = cy + 6, b = platform(x0 - 3, x1 + 1, y0 - 1, y1 + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const front = x === x0, edge = front || x === x1 || y === y0 || y === y1, mid = Math.abs(y - cy), top = b + (front ? 13 - Math.max(0, mid - 2) : 8);
      for (let z = b + 1; z <= top; z++) if (edge || z === top) set(x, y, z, front && mid <= 1 && z <= b + 4 ? 'winD' : front && mid <= 1 && z >= b + 8 && z <= b + 9 ? 'winL' : front ? 'trimW' : z === top ? 'terra' : 'stoneL');
    }
    for (let z = b + 14; z <= b + 17; z++) set(x0, cy, z, z === b + 17 ? 'terra2' : 'trimW');
    person(x0 - 2, cy - 2, b + 1, 'cBlue'); person(x0 - 2, cy + 3, b + 1, 'cRed');
  }
  // domy Addaury między drogą a ścianą: niskie, z płaskim dachem
  tag(T.addaura);
  for (let y = NY + 14, i = 0; y < PY1 - 6; y += 9, i++) {
    const x1 = Math.round(coast(y)) - 9, x0 = x1 - 3;
    if (!addauraY(y) || !addauraY(y + 4) || pell(x0, y) > 2 || pell(x0, y + 4) > 2) continue;
    for (let yy = y; yy <= y + 4; yy++) for (let xx = x0; xx <= x1; xx++) {
      const wallCell = xx === x0 || xx === x1 || yy === y || yy === y + 4;
      for (let z = 3; z <= 5 + (i & 1); z++) if (wallCell) set(xx, yy, z, z === 4 && (xx + yy) % 2 === 0 ? 'winD' : WALLS[i % WALLS.length]);
      set(xx, yy, 6 + (i & 1), 'stoneL');
    }
  }
  /* ---------- zachód: ląd ---------- */
  const SFE = T.sferracavallo, BAR = T.barcarello, IDF = T['isola-delle-femmine'];
  const townOf = (x: number) => (x >= -6 + DX ? SFE : x <= -14 + DX ? IDF : 0);
  for (let y = -BACK - 2 * SEA_W - 20; y < 0; y++) for (let x = WX0; x < GX0; x++) {
    if (!inWest(x, y)) continue;
    const c = y - wcoast(x), k = h3(x, y, 31);
    tag(c <= 26 ? townOf(x) : 0);
    // brzeg niski i skalisty, dalej ulice co 8 pól w miasteczkach, pola i zarośla na zapleczu
    const street = c > 2 && c <= 26 && townOf(x) && ((x - DX + 64) % 6 === 0 || c % 6 === 2);
    set(x, y, 0, c <= 2 ? (k < 0.5 ? 'siRock' : 'siRock2') : street ? 'cobble' : c <= 26 && townOf(x) ? 'side1' : k < 0.06 ? 'scrub1' : k < 0.1 ? 'flowY' : grass(x, y));
    strata(x, y);
    if (c <= 1 && k < 0.35) set(x, y, 1, 'siRock2');
  }
  // domy: niskie, kolorowe, dachy płaskie albo z dachówki
  w.seed(21);
  for (let gx = -64 + DX; gx < GX0; gx += 6) for (let c0 = 3; c0 <= 21; c0 += 6) {
    const t = townOf(gx + 3); if (!t || (c0 > 15 && h3(gx, c0, 6) < 0.5)) continue;
    const x0 = gx + 1, x1 = gx + 4 + ((h3(gx, c0, 2) * 2) | 0);
    const y0 = Math.max(wcoast(x0), wcoast(x1)) + c0, y1 = y0 + 3 + ((h3(gx, c0, 3) * 2) | 0);
    let ok = h3(gx, c0, 4) > 0.08;
    for (let y = y0; y <= y1 && ok; y++) for (let x = x0; x <= x1; x++) if (!inWest(x, y)) { ok = false; break; }
    if (!ok) continue;
    const k = h3(gx, c0, 5);
    palazzo({ x0, x1, y0, y1, h: k < 0.6 ? 6 : 11, wall: WALLS[(h3(gx, c0, 7) * WALLS.length) | 0], trim: 'trimW', per: 3, R: 2, chim: k < 0.3 ? 1 : 0, shut: k < 0.5 ? 'shutG' : 'shutB', tag: t, roof: k < 0.45 ? ['stoneL', 'stoneL'] : undefined, shops: c0 === 4 && k > 0.7 });
  }
  // oliwki i pinie na zapleczu
  tag(0);
  for (let y = -110 - DB; y < -1; y += 3) for (let x = WX0 + 1; x < GX0 - 1; x += 3) {
    if (!inWest(x, y) || (townOf(x) && y - wcoast(x) <= 27) || h3(x, y, 33) > 0.4 || get(x, y, 1)) continue;
    if (h3(x, y, 34) < 0.3) pine(x, y, 0);
    else { set(x, y, 1, 'trunk'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 2, 'scrub2'); set(x, y, 3, 'scrub1'); }
  }

  /* ---------- zachód: morze, port, skały Barcarello, wysepka ---------- */
  for (let x = WX0; x < N; x++) for (let y = wcoast(x) - SEA_W; y < wcoast(x); y++) {
    if (!inWSea(x, y)) continue;
    const k = h3(x, y, 0);
    if (islet(x, y)) {
      tag(IDF);
      const r = isletR(x, y), h = r > 0.8 ? 1 : r > 0.5 ? 2 : 3;
      set(x, y, 0, 'siRock'); strata(x, y);
      for (let z = 1; z < h; z++) set(x, y, z, k < 0.5 ? 'siRock' : 'siRock2');
      set(x, y, h, r > 0.85 ? 'siRock2' : k < 0.45 ? 'scrub1' : k < 0.8 ? 'scrub2' : 'grass2');
      continue;
    }
    tag(shelf(x, y) || mole(x, y) || (x >= 2 + DX && x <= 15 + DX && y >= -65 - DB) ? BAR : 0);
    const near = y >= wcoast(x) - 3;
    for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
    if (mole(x, y)) { set(x, y, 0, k < 0.5 ? 'siRock' : 'siRock2'); set(x, y, 1, 'stoneL'); }
    else if (shelf(x, y)) { set(x, y, 0, k < 0.5 ? 'siRock' : 'siRock2'); if (h3(x, y, 24) < 0.4) set(x, y, 1, 'siRock2'); }
  }
  // ruina wieży strażniczej na wysepce: kwadrat z wyszczerbionym wierzchem
  tag(IDF);
  for (let z = 4; z <= 13; z++) for (let y = IY - 2; y <= IY + 2; y++) for (let x = IX - 2; x <= IX + 2; x++) {
    const wall = x === IX - 2 || x === IX + 2 || y === IY - 2 || y === IY + 2;
    if (!wall && z > 4) continue;
    if (z > 9 + Math.round(4 * h3(x, y, 25)) - (x + y < IX + IY ? 0 : 3)) continue;
    set(x, y, z, h3(x, y, z) < 0.3 ? 'siRock2' : 'stoneL');
  }
  // łodzie: w porcie Sferracavallo i przed Isola delle Femmine
  const HULLS = ['boatB', 'boatR', 'boatG', 'boatW'];
  const boat = (x0: number, y: number, i: number, t: number) => {
    for (let x = x0; x <= x0 + 3; x++) for (const yy of [y, y + 1]) if (!inWSea(x, yy) || mole(x, yy) || shelf(x, yy) || islet(x, yy)) return;
    tag(t);
    B(x0, x0 + 3, y, y + 1, 0, 0, (x) => (x === x0 || x === x0 + 3 ? 'boatW' : HULLS[i % HULLS.length]));
    if (i % 2 === 0) B(x0 + 1, x0 + 2, y, y, 1, 1, 'cWhite'); else set(x0 + 2, y + 1, 1, 'wood');
  };
  [[8, -58], [6, -61], [9, -62], [-28, -82], [-36, -88], [-20, -80]].forEach(([x, y], i) => boat(x + DX, y - DB, i, x > 0 ? BAR : IDF));
  person(14 + DX, -55 - DB, 2, 'cYel');
  // kąpiący się na skałach Barcarello
  [[30, -52], [47, -53], [61, -54]].forEach(([x0, y0], i) => { const x = x0 + DX + 40 * i, y = y0 - DB, z = w.topZ(x, y) + 1; if (z > 0) person(x, y, z, ['cRed', 'cBlue', 'cTeal'][i]); });
  tag(0);

  // łódź rybacka: płynie z portu Sferracavallo do Isola delle Femmine i z powrotem
  const base = acts.actors;
  const HULL = M.boatB, BW = M.boatW, MAN = M.cYel;
  acts.actors = (t: number) => {
    const o = base ? base(t) : [];
    const u = (Math.sin(t * 0.06) + 1) / 2, x = Math.round(4 + DX - 36 * u), y = Math.round(-70 - DB - 16 * u);
    for (let dx = 0; dx <= 3; dx++) for (let dy = 0; dy <= 1; dy++) o.push(x + dx, y + dy, 0, dx === 0 || dx === 3 ? BW : HULL);
    o.push(x + 2, y, 1, MAN);
    return o;
  };
  return acts;
}

return {
  id, credit: 'osm+terrain',
  area: 'mondello-capo-gallo',
  spots: ['mondello-beach', 'addaura', 'capo-gallo', 'barcarello', 'sferracavallo', 'isola-delle-femmine'],
  alt: 'Playful isometric model of the bay of Mondello seen from the sea, closed by two tall limestone mountains. In the middle, a curved sandy beach with striped cabins and umbrellas, a bathing house on piles, a small harbour and a village square with a round tower. Behind the village rises Monte Gallo, a broad pale limestone massif with two summits and scrub on top; a road climbs one of its valleys in hairpin bends past a few houses. To the left, past the end of the beach, Monte Pellegrino stands a little higher, a long massif with a broad uneven top, sheer walls, a narrow coast road and a few low houses of Addaura at its foot. Behind Monte Gallo, on its far side, the rocks of Barcarello drop into the sea, followed by the small harbour and houses of Sferracavallo and, further along the coast, the town of Isola delle Femmine with its islet and a ruined tower.',
  north: [1, -1],
  // kafel stoi w voxelu (ORIGIN, ORIGIN); świat to kwadrat, w którym mieści się cały nieregularny obrys
  world: { side: N + ORIGIN_X, sideY: NY + SIDE + ORIGIN, origin: [ORIGIN_X, ORIGIN], top: 220, zmax: c.zmax },
  build,
};
}

// Borgo powiększone 2 razy (domy, ludzie, plaża), Monte Gallo w skali 66 voxeli na km, Monte Pellegrino 33 (wybór Szymona
// z 8 grudnia 2026 po porównaniu z wariantem mniejszych gór przy borgo bez zmian).
export const mondelloMonti = make('mondello-monti', { bs: 2, ny: 190, gs: 3, gh: 1.5, ps: 3, ph: 1.6, zmax: 180 });
