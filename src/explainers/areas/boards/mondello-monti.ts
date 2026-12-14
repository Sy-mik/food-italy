// Duża plansza okolicy „Mondello i Capo Gallo” (wskazana w data/areas od 9 grudnia 2026). Widz stoi na morzu na wschód
// od zatoki i patrzy na zachód (północ [1, -1]). Plan i stan: docs/PLAN-MODEL-OSM.md, sekcja „Duża plansza Mondello–Sferracavallo”.
// Klocki (pola planszy; x rośnie w stronę morza, y od portu ku Valdesi):
// - borgo „na wesoło” z mondello-play (makeBuild), w skali 2× (każdy voxel kafla jako 2 × 2 × 2, ok. 230 voxeli na km):
//   kafel 120 × 190 własnych pól z całą plażą od portu do Valdesi; stragany z rybami; za nim (x < 0) pas willi Liberty
//   i domów z ulicami według OSM (data/mondello-ville.osm.json, npm run area:osm -- mondello-ville), z gajami na skraju;
// - Monte Gallo za borgo (y < 0) i Monte Pellegrino za końcem plaży (y ≥ NY): rzeźba z modelu wysokości
//   (data/mondello-monti.osm.json, npm run area:osm -- mondello-monti) w skali 66 voxeli na km, jedno przeliczenie
//   metrów na voxele dla obu gór (krzywa vox niżej) i mnożniki wysokości GH, PH; sufit świata 180;
// - zachód: kafel Sferracavallo i Barcarello (sferracavallo.ts) w skali 2 jak borgo, na zachód od Monte Gallo i za jego
//   tylną ścianą, a dalej klocek Isola delle Femmine z wysepką w skali gór;
// Z danych OSM: linia brzegu pod Monte Pellegrino (data/mondello.osm.json), serpentyna Via Grotte Partanna z odnogami
// na Pizzo Sella (pole `paths`) i domy tam, gdzie OSM ma zabudowę powyżej 80 m, stara droga pielgrzymów, położenie
// sanktuarium Santa Rosalia i Castello Utveggio, jaskinie nad Addaurą, lasy na Monte Pellegrino, kierunki do miejsc na zachodzie,
// przebieg i kolejność ulic w pasie willi (położenie dopasowane do kafla, opis przy „tył Mondello” w build).
// Umowne: przewyższenie (ok. 8 razy) i krzywa wysokości, odległości między klockami (borgo jest w większej skali niż góry),
// zejście Monte Gallo do poziomu ulic przed borgo, taras z drogą pod Pellegrino, domy i zatoczki Addaury, wille (wzór ogólny
// według zdjęć Szymona, ville.ts), nierówny skraj pasa willi, bryły i kolory
// budowli, roślinność, cały ruch (postacie, łodzie); na zachodzie położenie kafla Sferracavallo względem Monte Gallo i brzeg
// Isola delle Femmine (szczegóły przy stałych TX0, SX0, SY0 i w sferracavallo.ts); jedno morze całej planszy aż do jej krawędzi
// od strony morza, z kolorami wody liczonymi z odległości od piasku, lądu i krawędzi (opis przy „jedno morze” w build).
// Wysokości: Tilezen Terrain Tiles (SRTM z USGS, EU-DEM z danych Copernicus); brzeg © OpenStreetMap contributors, ODbL 1.0.
import { M, h3 } from '../../capitals/materials';
import type { CityActors, Mat, World } from '../../capitals/engine';
import type { AreaBoard } from './types';
import { makeBuild, xsPlay } from './mondello-play';
import { sferraBuild, sfFirstLand, sfSeaTag, SFX } from './sferracavallo';
import relief from './data/mondello-monti.osm.json';
import osm from './data/mondello.osm.json';
import ville from './data/mondello-ville.osm.json';
import { casaKit, type CasaKind, type Side } from './case';
import { villaKit, type VillaKind } from './ville';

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
/** BK: głębokość pasa willi za borgo, w polach kafla (na planszy BS razy więcej) */
const BK = 50;
/** VXW: największa głębokość pasa willi (pola kafla). villaEdge(y): zachodni skraj pasa w wierszu y kafla, nierówny
 *  (głębokość ok. 40–72 pól, zmienia się wzdłuż kafla); na obu końcach 50, równo z zachodnim skrajem klocka Pellegrino */
const VXW = 72;
const villaEdge = (y: number) => {
  const t = ss(y / 30) * ss((NT - 1 - y) / 40), g = 9 * Math.sin(y * 0.061 + 1.2) + 6 * Math.sin(y * 0.17 + 0.4) + 3 * Math.sin(y * 0.43 + 2);
  return -Math.max(40, Math.min(VXW, Math.round(BK + t * (8 + g)) + (h3(0, y, 137) < 0.3 ? 1 : 0)));
};
/* Zachód: kafel Sferracavallo i Barcarello (sferracavallo.ts, skala 2 jak borgo) i klocek Isola delle Femmine (skala gór).
   Pole kafla (tx, ty) zajmuje pola planszy od (2 (SX0 + tx), 2 (SY0 + ty)), 2 × 2. Położenie: południowy brzeg zatoczki Barcarello
   (wiersz 35 kafla) leży przy tylnej ścianie Monte Gallo (y = -BACK), a cypel (kolumny 105–118) przy zachodnim końcu tej ściany,
   mniej więcej tam, gdzie Punta di Barcarello wypada w odwzorowaniu Monte Gallo (x ≈ 34); kafel kończy się na y = 0, przy pasie
   willi. Kolumny kafla przed TX0 (sam skraj zatoki na zachód od portu) są ucięte. Klocek Isola delle Femmine: x od IX0 do IX1,
   y od IY0 do IY1. */
const TX0 = 8, SX0 = Math.floor((GX0 - 2 * 105) / 2), SY0 = Math.floor((-BACK - 2 * 35) / 2);
const IDW = 64, IX1 = 2 * (SX0 + TX0), IX0 = IX1 - IDW, IY0 = 2 * SY0, IY1 = -40;
/** początek kafla borgo w świecie: osobno wzdłuż x (zachód sięga do x = IX0) i wzdłuż y (morze za Monte Gallo i za kaflem) */
const ORIGIN = Math.max(122 + DB, -IY0), ORIGIN_X = Math.max(46 + 14 - GX0, VXW * BS + 4, -IX0);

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
/* Pas willi: łamane ulic z data/mondello-ville.osm.json (projekcja jak `mondello`, 131 voxeli na km) w polach kafla borgo.
   Plaża w danych biegnie od wiersza 313 (koniec portu) do 466 (Valdesi), na kaflu od wiersza 34 do 189. Odległość od
   prawdziwego brzegu (pole `shore`) przechodzi w odległość od linii brzegu kafla xs. */
const VP0 = 313, VP1 = 466, VK = (NT - 1 - 34) / (VP1 - VP0);
const vShore = (py: number) => ville.shore[Math.round(Math.max(VP0, Math.min(VP1, py))) - ville.proj.y0];
const vTile = (px: number, py: number): [number, number] => { const ty = 34 + (py - VP0) * VK; return [xs(Math.max(0, Math.min(NT - 1, ty))) - (vShore(py) - px), ty]; };
/* Monte Gallo: klocek x 14..119, y -BACK..-1. Rzeźba z modelu wysokości, powiększona w poziomie GS razy (masyw wypełnia
   klocek na szerokość; wysokości bez zmian, więc stoki są łagodniejsze niż w skali danych). Pole (x, y) planszy to punkt
   projekcji (GPX + (x - GX0) / GS, GPY + (y + BACK) / GS): północny brzeg masywu leży na tylnej krawędzi klocka.
   Umowne: skala pozioma, ostatnie pola przed kaflem borgo (góra schodzi do poziomu ulic) i wschodni koniec ucięty krawędzią planszy. */
const GPX = 9, GPY = -9.5;
/** GX1: wschodni koniec klocka. Sięga 3 pola danych za cypel z latarnią (pole 86), czyli poza kafel borgo (x < N) */
const GX1 = Math.max(N, GX0 + Math.round((89 - GPX) * GS));
const inGallo = (x: number, y: number) => y < 0 && y >= -BACK && x >= GX0 && x < GX1;
/** morze w klocku Monte Gallo: tam, gdzie OSM ma morze (pokrycie z data/mondello.osm.json, od wiersza 0), a wyżej model wysokości
 *  ma 0 m. Przy styku z kaflem borgo (y ≥ -24, x < N) zostaje ląd, bo kafel ma tam ląd aż do swojej krawędzi */
function galloSea(x: number, y: number) {
  if (x < N && y >= -24) return false;
  const px = Math.floor(GPX + (x + 0.5 - GX0) / GS), py = Math.floor(GPY + (y + 0.5 + BACK) / GS);
  const row = osm.cover[py - osm.proj.y0];
  return row ? row[px - osm.proj.x0] === '~' : rcell(px - RX0, py - RY0) === 0;
}
function gallo(x: number, y: number) {
  if (!inGallo(x, y) || galloSea(x, y)) return 0;
  const d = -y;
  const h = GH * vox(metres(GPX + (x + 0.5 - GX0) / GS, GPY + (y + 0.5 + BACK) / GS)) * ss((d - 2) / 7);
  return Math.max(d <= 5 ? 1 : 2, Math.round(h));
}

/* Monte Pellegrino: klocek y 190..PY1-1. Rzeźba i linia brzegu z danych, w skali PS: pole (x, y) planszy to punkt projekcji
   (PX0 + (x - CX) / PS, P0 + (y - NY) / PS), czyli brzeg z danych w wierszu P0 (koniec plaży, Valdesi) trafia w koniec plaży kafla.
   Umowne: pas przy brzegu spłaszczony na taras z drogą (wzdłuż całego brzegu) i domami Addaury, tył i bok ucięte krawędzią planszy. */
const PY1 = NY + SIDE, P0 = 92, CX = xs(NT - 1) * BS;
const OY0 = osm.proj.y0, OX0 = osm.proj.x0;
/** brzeg w danych: ostatnie pole lądu w wierszu projekcji (pokrycie z OSM), wygładzone po 5 wierszach. Wynik zapamiętany
 *  dla wiersza danych i (niżej, w coast) dla wiersza planszy: pell i column pytają o brzeg dla każdego pola i jego
 *  sąsiadów, a jedno pytanie to przejście po 10 wierszach danych (bez pamięci ok. 3,8 s budowy planszy) */
const rawMemo = new Map<number, number>();
const rawCoast = (py: number) => {
  const i = Math.max(0, Math.min(osm.proj.ny - 1, py - OY0));
  let v = rawMemo.get(i);
  if (v === undefined) { const r = osm.cover[i]; let x = r.length - 1; while (x > 0 && r[x] === '~') x--; v = x + OX0 + 1; rawMemo.set(i, v); }
  return v;
};
const realCoast = (py: number) => { const j = Math.floor(py), a = py - j; const at = (k: number) => (rawCoast(k - 2) + rawCoast(k - 1) + rawCoast(k) + rawCoast(k + 1) + rawCoast(k + 2)) / 5; return at(j) * (1 - a) + at(j + 1) * a; };
const PX0 = realCoast(P0);
const ppy = (y: number) => P0 + (y + 0.5 - NY) / PS;
const coastMemo = new Map<number, number>();
const coast = (y: number) => { let v = coastMemo.get(y); if (v === undefined) { v = CX + (realCoast(ppy(y)) - PX0) * PS; coastMemo.set(y, v); } return v; };
/** pola Addaury: odcinek brzegu wokół punktu Addaura z OSM (pole projekcji (71, 115)) */
const addauraY = (y: number) => { const py = ppy(y); return py >= 100 && py <= 134; };
/** PXMIN: zachodnia krawędź klocka (równo z pasem willi za borgo); TW: szerokość płaskiego tarasu przy brzegu */
const PXMIN = -BK * BS, TW = Math.round(7 * PS);
const inPell = (x: number, y: number) => y >= NY && y < PY1 && x >= PXMIN && x <= coast(y) + 26;
/** Zatoczki Addaury: z opisu miejsca niski skalisty brzeg z wieloma zatoczkami i piaszczystym dnem. Liczba, kształt
 *  (półkole) i rozstaw umowne. [środek y, pół szerokości, głębokość w polach od brzegu] */
const COVES: number[][] = [];
for (let y = NY + 10, k = 0; y < PY1; y += 24 + ((k * 7) % 13), k++) if (addauraY(y - 6) && addauraY(y + 6)) COVES.push([y, 4 + (k % 3), 5 + (k & 1)]);
/** pas od brzegu: obrzeże ze skał, droga, domy (tw: koniec płaskiego tarasu) */
const RIM = 3, ROAD0 = 7, ROAD1 = 10, HOUSE0 = 12;
/** szerokość tarasu: przy Addaurze o 10 pól szerszy (domy w skali borgo), z przejściem na 15 wierszach. Umowne */
const ADY0 = Math.ceil(NY + (100 - P0) * PS), ADY1 = Math.floor(NY + (134 + 1 - P0) * PS);
const twAt = (y: number) => TW + Math.round(10 * Math.max(0, Math.min(1, (y - ADY0) / 15, (ADY1 - y) / 15)));
function cove(x: number, y: number) {
  const e = coast(y) - x; if (e >= 6 || !addauraY(y)) return false;
  for (const [yc, r, d] of COVES) { const u = (y - yc) / r; if (u * u < 1 && e < d * (1 - u * u)) return true; }
  return false;
}
const pellSea = (x: number, y: number) => x > coast(y) || cove(x, y);
function pell(x: number, y: number) {
  if (!inPell(x, y) || pellSea(x, y)) return 0;
  const e = coast(y) - x;
  if (e < 3) return 1;
  const h = PH * vox(metres(PX0 + (x + 0.5 - CX) / PS, ppy(y))) * ss((y - NY - 1) / 6);
  // taras u stóp: do 13 pól od brzegu teren zostaje płaski, dalej ściana może rosnąć najwyżej o 7 voxeli na pole
  const tw = twAt(y);
  return Math.max(2, Math.round(Math.min(h, e <= tw ? 2 : 2 + (e - tw) * 7)));
}

/* Isola delle Femmine: klocek na zachód od kafla Sferracavallo, w skali gór. Od zatoki Sferracavallo dzieli go skalisty
   cypel (w stronę Punta Matese), dalej brzeg biegnie na zachód do miasteczka, a wysepka z ruiną wieży strażniczej leży na
   północ od cypla Punta dell'Isola. Z OSM i opisu miejsca: kierunki (miasteczko na zachód od Sferracavallo, wysepka na północ
   od Punta dell'Isola), niski skalisty brzeg, łodzie rybackie, wysepka z ruiną wieży. Odległości mocno ściśnięte (wysepka
   ok. 6 pól od brzegu, w skali gór byłoby to ok. 20). Umowne: kształt brzegu, zabudowa, molo, łodzie, ruina. */
/** wiersz planszy, od którego zachodnia kolumna kafla jest lądem: dalej na południe cypel łączy się z wioską */
const YT = 2 * (SY0 + sfFirstLand(TX0));
/** Punta dell'Isola: krótki cypel w brzegu miasteczka */
const IPX = IX0 + 22;
/** północny brzeg klocka: pole y, od którego (w stronę +y) zaczyna się ląd */
const icoast = (x: number) => Math.round(-180 + 2.2 * Math.sin(x * 0.41) + 1.3 * Math.sin(x * 1.07) + (h3(x, 0, 21) < 0.3 ? 1 : 0) - Math.max(0, 6 - 2 * Math.abs(x - IPX)));
/** wschodni brzeg cypla od strony zatoki Sferracavallo; od wiersza YT ląd sięga do kafla */
const ishore = (y: number) => (y >= YT ? IX1 : IX1 - 8 + Math.round(1.5 * Math.sin(y * 0.5) + (h3(0, y, 26) < 0.3 ? 1 : 0)));
const inIdf = (x: number, y: number) => x >= IX0 && x < IX1 && y >= IY0 && y < IY1;
const idfLand = (x: number, y: number) => inIdf(x, y) && y >= icoast(x) && x < ishore(y);
/** miasteczko: zachodnia część klocka przy brzegu */
const idfTown = (x: number, y: number) => x < IX0 + 46 && y < icoast(x) + 31;
/** wysepka */
const ICX = IPX + 8, ICY = -198;
const isletR = (x: number, y: number) => Math.hypot((x - ICX) / 8, (y - ICY) / 4.5);
const islet = (x: number, y: number) => isletR(x, y) <= 1 + 0.2 * (h3(x, y, 22) - 0.5);
/** molo miasteczka: od brzegu w morze */
const idfMole = (x: number, y: number) => (x === IX0 + 40 || x === IX0 + 41) && y < icoast(x) && y >= icoast(IX0 + 40) - 5;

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
    const edge = x === N - 1 || x === GX1 - 1 || x === 0 || x === PXMIN || y === -BACK || y === PY1 - 1 || x === GX0;
    for (let z = edge ? 1 : low; z < h; z++) set(x, y, z, rock(x, y, z));
    const k = h3(x, y, 5);
    set(x, y, h, steep >= 3 ? rock(x, y, h) : k < 0.42 ? 'scrub1' : k < 0.8 ? 'scrub2' : k < 0.87 ? 'broom' : 'siRock');
    return steep;
  }
  /** Teren pod budowlą wcięty w zbocze (jak budynki na Wezuwiuszu w napoli.ts): wierzch wyrównany najwyżej 3 voxele nad
   *  najniższym polem prostokąta, więc cokół od strony doliny jest niski, a od strony góry zostaje ściana skały (murek
   *  oporowy). Z `mid` wierzch wypada w połowie między najniższym a najwyższym polem, a podsypka od strony doliny jest murem
   *  `wall` (bastion pod budowlą na grani, gdzie płaskiego miejsca nie ma). Zwraca wysokość wierzchu. */
  function seat(x0: number, x1: number, y0: number, y1: number, hf: (x: number, y: number) => number, o: { top?: Mat; mid?: boolean; wall?: Mat } = {}) {
    let lo = 999, hi = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const h = hf(x, y); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const b = o.mid ? Math.round((lo + hi) / 2) : Math.min(hi, lo + 3);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const h = hf(x, y);
      for (let z = 1; z < b; z++) if (z > h && o.wall) set(x, y, z, o.wall); else if (!get(x, y, z)) set(x, y, z, rock(x, y, z));
      set(x, y, b, o.top ?? 'side1');
      for (let z = b + 1; z <= Math.max(h, b) + 8; z++) if (get(x, y, z)) set(x, y, z, 0);
    }
    // ściana od strony góry: pola wokół prostokąta pełne od wierzchu terasy do swojego wierzchu
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) continue;
      const h = hf(x, y); for (let z = b + 1; z < h; z++) if (!get(x, y, z)) set(x, y, z, rock(x, y, z));
    }
    return b;
  }
  /** środek najpłaskiego prostokąta (od cx - a do cx + b, od cy - c do cy + d) w promieniu r od punktu; bliżej punktu lepiej,
   *  z up > 0 także wyżej lepiej (budowla na szczycie grzbietu) */
  function flattest(cx: number, cy: number, [a, b, c, d]: number[], r: number, hf: (x: number, y: number) => number, up = 0) {
    let best = [cx, cy], bs = 1e9;
    for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) {
      let lo = 999, hi = 0;
      for (let y = cy + oy - c; y <= cy + oy + d; y++) for (let x = cx + ox - a; x <= cx + ox + b; x++) { const h = hf(x, y); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      const sc = hi - lo - up * lo + 0.25 * Math.hypot(ox, oy) + (lo < 3 ? 99 : 0);
      if (sc < bs) { bs = sc; best = [cx + ox, cy + oy]; }
    }
    return best;
  }
  function pine(x: number, y: number, g: number) {
    set(x, y, g + 1, 'trunk'); set(x, y, g + 2, 'trunk');
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, g + 3, (dx + dy) & 1 ? 'pine2' : 'pine1');
    set(x, y, g + 4, 'pine1');
  }

  /* ---------- tył Mondello: pas willi za borgo, w polach kafla borgo i w jego skali (krok 12) ----------
     Pas od x = -1 w stronę lądu, na całej długości kafla. Ulice z OSM (data/mondello-ville.osm.json, npm run area:osm --
     mondello-ville) jako ogólna pomoc (D-014): łamane dopasowane do kafla „na wesoło” (odcinek plaży od portu do Valdesi
     to 155 wierszy kafla, odległość od brzegu liczona od prawdziwej plaży, a na kaflu od jego linii brzegu xs), więc
     kierunki i kolejność ulic są z danych, a położenie umowne. Poprzeczne ulice kafla borgo przechodzą w pas łącznikami do
     najbliższej ulicy z OSM. Między ulicami: wille Liberty w ogrodach (ville.ts), zwykłe domy z zestawu case.ts, ogrody,
     gaje cytrusowe. Zachodni skraj pasa jest nierówny (głębokość pasa zmienia się wzdłuż kafla) i przechodzi w gaje i pola.
     Wszystko poza przebiegiem ulic umowne: żadna willa ani dom nie odwzorowuje konkretnego budynku. */
  w.scale(BS);
  w.seed(51);
  const VW = ['palT1', 'palP', 'palO', 'palT2', 'napP', 'napO', 'siTurq', 'napW'];
  const palm = (x: number, y: number) => { for (let z = 1; z <= 5; z++) set(x, y, z, 'palmT'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) set(x + dx, y + dy, Math.abs(dx) + Math.abs(dy) === 2 ? 5 : 6, (dx + dy) & 1 ? 'palmL2' : 'palmL'); };
  tag(0);
  {
    const VX = -VXW, VN = VXW * NT, vi = (x: number, y: number) => (y * VXW + x - VX);
    const inV = (x: number, y: number) => y >= 0 && y < NT && x < 0 && x >= villaEdge(y);
    /* ulice: 2 główna (2 pola), 1 zwykła; łamane z OSM w polach kafla. Najpierw główne, potem zwykłe od najdłuższych;
       zwykła ulica, która w większości biegnie bliżej niż 8 pól od już narysowanych, odpada (w tej skali co druga
       równoległa ulica zostawia przecznice zbyt gęsto, bez miejsca na wille z ogrodami) */
    const ST = new Uint8Array(VN), NEAR = new Uint8Array(VN);
    const put = (x: number, y: number, c: number) => { if (inV(x, y) && ST[vi(x, y)] < c) ST[vi(x, y)] = c; };
    const lines = (ville.streets as number[][]).map((s) => {
      const pts: number[][] = [];
      for (let i = 3; i < s.length; i += 2) {
        const [ax, ay] = vTile(s[i - 2], s[i - 1]), [bx, by] = vTile(s[i], s[i + 1]), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 3));
        for (let k = i === 3 ? 0 : 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
      }
      const inside = pts.filter(([x, y]) => inV(Math.floor(x), Math.floor(y)));
      return { c: s[0] === 3 ? 2 : 1, pts: inside };
    }).filter((l) => l.pts.length > (l.c === 2 ? 0 : 48)).sort((a, b) => b.c - a.c || b.pts.length - a.pts.length);
    for (const l of lines) {
      if (l.c === 1 && l.pts.filter(([x, y]) => NEAR[vi(Math.floor(x), Math.floor(y))]).length > l.pts.length * 0.5) continue;
      const rad = l.c === 2 ? 0.95 : 0.5;
      for (const [px, py] of l.pts) {
        for (let y = Math.floor(py - rad); y <= Math.floor(py + rad); y++) for (let x = Math.floor(px - rad); x <= Math.floor(px + rad); x++) if (Math.hypot(x + 0.5 - px, y + 0.5 - py) <= rad) put(x, y, l.c);
        for (let y = Math.floor(py) - 7; y <= Math.floor(py) + 7; y++) for (let x = Math.floor(px) - 7; x <= Math.floor(px) + 7; x++) if (inV(x, y)) NEAR[vi(x, y)] = 1;
      }
    }
    // łączniki: poprzeczna ulica kafla borgo (co 13 pól, jak w mondello-play) biegnie w pas do pierwszej ulicy z OSM,
    // jeśli ta jest bliżej niż 12 pól (dalsze łączniki dałyby z powrotem regularną siatkę)
    for (let y = 2; y < NT; y += 13) {
      if (get(0, y, 0) !== M.cobble) continue;
      let n = 1; while (n <= 12 && inV(-n, y) && !ST[vi(-n, y)]) n++;
      if (n <= 12 && inV(-n, y)) for (let x = -1; x > -n; x--) put(x, y, 1);
    }
    /** odległość (4 kierunki) od ulicy, do 12 pól */
    const DS = new Uint8Array(VN).fill(99), q: number[] = [];
    for (let k = 0; k < VN; k++) if (ST[k]) { DS[k] = 0; q.push(k); }
    for (let h = 0; h < q.length; h++) {
      const k = q[h], x = (k % VXW) + VX, y = (k / VXW) | 0; if (DS[k] >= 12) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!inV(nx, ny)) continue; const j = vi(nx, ny); if (DS[j] > DS[k] + 1) { DS[j] = DS[k] + 1; q.push(j); } }
    }
    const ds = (x: number, y: number) => (inV(x, y) ? DS[vi(x, y)] : 0);
    /** od zachodniego skraju pasa: gaje i pola */
    const fringe = (x: number, y: number) => x - villaEdge(y) < 6 + 4 * h3(0, y >> 2, 131);
    for (let y = 0; y < NT; y++) for (let x = villaEdge(y); x < 0; x++) {
      const c = ST[vi(x, y)], k = h3(x, y, 132);
      set(x, y, 0, c ? 'cobble' : ds(x, y) === 1 && !fringe(x, y) ? (k < 0.5 ? 'side1' : 'side2') : k < 0.03 ? 'flowY' : grass(x, y)); strata(x, y);
    }
    // zajętość: 1 dom albo willa, 2 dodatek (balkon, daszek, krzew)
    const used = new Uint8Array(VN);
    const mark = (x0: number, x1: number, y0: number, y1: number, v: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inV(x, y) && used[vi(x, y)] < v) used[vi(x, y)] = v; };
    const lot = (x: number, y: number) => inV(x, y) && !ST[vi(x, y)] && !used[vi(x, y)] && !fringe(x, y);
    const rectOk = (x0: number, x1: number, y0: number, y1: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!lot(x, y)) return false; return true; };
    /** strona od ulicy: ta, przy której jest najwięcej pól ulic (0 = +x, 1 = −x, 2 = +y, 3 = −y) */
    const sideOf = (x0: number, x1: number, y0: number, y1: number): Side => {
      const sc = [0, 0, 0, 0];
      for (let y = y0; y <= y1; y++) { sc[0] += ds(x1 + 1, y) <= 1 ? 1 : 0; sc[1] += ds(x0 - 1, y) <= 1 ? 1 : 0; }
      for (let x = x0; x <= x1; x++) { sc[2] += ds(x, y1 + 1) <= 1 ? 1 : 0; sc[3] += ds(x, y0 - 1) <= 1 ? 1 : 0; }
      let b = 0; for (let i = 1; i < 4; i++) if (sc[i] > sc[b]) b = i;
      return b as Side;
    };
    /** działka przy ulicy: pas o szerokości 1 pola między działką a ulicą (chodnik) */
    const nearStreet = (x0: number, x1: number, y0: number, y1: number) => {
      for (let y = y0; y <= y1; y++) if (ds(x0 - 1, y) <= 1 || ds(x1 + 1, y) <= 1) return true;
      for (let x = x0; x <= x1; x++) if (ds(x, y0 - 1) <= 1 || ds(x, y1 + 1) <= 1) return true;
      return false;
    };
    const { villa, umbrella, bush } = villaKit(w);
    const KINDS: VillaKind[] = ['torre', 'merli', 'loggia', 'torre'];
    // wille Liberty: duże działki z ogrodem przy ulicach, najpierw (rzadziej przy zachodnim skraju)
    let nv = 0;
    for (let ty = 1; ty < NT - 12; ty += 2) for (let tx = VX; tx < -2; tx += 2) {
      if (h3(tx, ty, 133) > 0.35) continue;
      const W = 10 + ((h3(tx, ty, 134) * 3) | 0), D = 10 + ((h3(tx, ty, 135) * 3) | 0), x1 = tx + W - 1, y1 = ty + D - 1;
      if (x1 > -2 || !rectOk(tx - 1, x1 + 1, ty - 1, y1 + 1) || !nearStreet(tx, x1, ty, y1)) continue;
      // rzadziej przy zachodnim skraju: do 6 pól od skraju zawsze pomijamy, od 30 pól nigdy, pomiędzy liniowo
      if (h3(tx, ty, 136) > (tx - villaEdge(ty) - 6) / 24) continue;
      mark(tx - 1, x1 + 1, ty - 1, y1 + 1, 1);
      villa({ x0: tx, x1, y0: ty, y1, kind: KINDS[nv++ % KINDS.length], front: sideOf(tx, x1, ty, y1), salt: ty * 131 + tx + 9000, tag: 0 });
    }
    // zwykłe domy z zestawu case.ts przy ulicach, z odstępem jednego pola
    const { casa } = casaKit(w);
    const SHUT = ['shutG', 'shutG', 'shutB', 'awnB'];
    const freeB = (x: number, y: number) => { if (!inV(x, y) || ST[vi(x, y)] || used[vi(x, y)]) return false; for (let z = 1; z <= 6; z++) if (get(x, y, z)) return false; return true; };
    for (let ty = 0; ty < NT - 5; ty++) for (let tx = VX; tx < -3; tx++) {
      if (h3(tx, ty, 140) < 0.12) continue;
      const W = 4 + ((h3(tx, ty, 141) * 4) | 0), D = 4 + ((h3(tx, ty, 142) * 3) | 0), x1 = tx + W - 1, y1 = ty + D - 1;
      if (x1 > -2 || !rectOk(tx - 1, x1 + 1, ty - 1, y1 + 1) || !nearStreet(tx, x1, ty, y1)) continue;
      const k = h3(tx, ty, 143), q2 = h3(tx, ty, 144), floors = k < 0.3 ? 1 : k < 0.85 ? 2 : 3;
      const kind: CasaKind = floors === 1 ? (q2 < 0.6 ? 'casetta' : 'terrazza') : floors === 3 ? (q2 < 0.7 ? 'palazzina' : 'gradoni')
        : q2 < 0.35 ? 'tetto' : q2 < 0.55 ? 'terrazza' : q2 < 0.75 && W >= 5 && D >= 5 ? 'torretta' : q2 < 0.9 ? 'gradoni' : 'tetto';
      mark(tx - 1, x1 + 1, ty - 1, y1 + 1, 1);
      const wall = VW[(h3(tx, ty, 145) * VW.length) | 0];
      casa({ x0: tx, x1, y0: ty, y1, kind, floors, wall, trim: wall === 'napW' && h3(tx, ty, 146) < 0.3 ? 'brickR' : 'trimW', shut: SHUT[(h3(tx, ty, 147) * SHUT.length) | 0],
        front: sideOf(tx, x1, ty, y1), tag: 0, salt: ty * 131 + tx + 5000, free: freeB, claim: (x, y) => mark(x, x, y, y, 2) });
    }
    // ogrody między domami i gaje przy zachodnim skraju: pinie, palmy, krzewy w kwiatach, rzędy drzewek cytrusowych
    const roomy = (x: number, y: number, r: number) => { for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) { if (!inV(xx, yy) || ST[vi(xx, yy)] || used[vi(xx, yy)]) return false; for (let z = 1; z <= 8; z++) if (get(xx, yy, z)) return false; } return true; };
    for (let y = 1; y < NT - 1; y += 2) for (let x = VX + 1; x < -1; x += 2) {
      if (!inV(x, y)) continue;
      const k = h3(x, y, 150);
      if (fringe(x, y)) {
        // gaj: drzewka cytrusowe w krzywych rzędach, przerwy na pola
        if (h3(x >> 3, y >> 3, 151) < 0.25 || (y + (x >> 2)) % 4 !== 1 || !roomy(x, y, 1)) continue;
        set(x, y, 1, 'trunk'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 2, (dx + dy) & 1 ? 'pine2' : 'scrub2'); set(x, y, 3, h3(x, y, 68) < 0.5 ? 'broom' : 'scrub2');
        mark(x - 1, x + 1, y - 1, y + 1, 2);
      } else if (k < 0.07 && roomy(x, y, 2)) { (h3(x, y, 152) < 0.5 ? umbrella : palm)(x, y); mark(x - 2, x + 2, y - 2, y + 2, 2); }
      else if (k < 0.2 && roomy(x, y, 1)) { pine(x, y, 0); mark(x - 1, x + 1, y - 1, y + 1, 2); }
      else if (k < 0.3 && roomy(x, y, 0)) bush(x, y, (k * 100) | 0);
    }
    // ludzie na ulicach pasa
    w.seed(53);
    for (let y = 3, i = 0; y < NT - 3; y += 7) for (let x = VX + 2; x < -1; x += 9) if (inV(x, y) && ST[vi(x, y)] && !get(x, y, 1) && h3(x, y, 153) < 0.35) person(x, y, 1, ['cRed', 'cBlue', 'cYel', 'cTeal', 'cWhite'][i++ % 5]);
  }
  w.seed(52);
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
  for (let y = -BACK; y < 0; y++) for (let x = GX0; x < GX1; x++) {
    if (galloSea(x, y)) {
      // morze pod klifami: przy brzegu jaśniejsze
      tag(0);
      const k = h3(x, y, 0), near = gallo(x - 1, y) || gallo(x + 1, y) || gallo(x, y - 1) || gallo(x, y + 1) || gallo(x - 2, y) || gallo(x, y + 2);
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      continue;
    }
    const h = gallo(x, y);
    tag(h > 6 ? T['capo-gallo'] : 0);
    set(x, y, 0, 'siRock'); strata(x, y);
    const steep = column(x, y, h, gallo);
    if (h <= 14 && steep < 2 && h3(x, y, 11) < 0.1 && x > GX0 + 1 && x < GX1 - 2) pine(x, y, h);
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
      // na stromszych działkach dom zniknąłby w wykopie (ściana od strony góry wyższa niż dom), więc ich nie zabudowujemy
      if (clear && base - low <= 16 && (!best || base - low < best[3])) best = [x0, y0, base, base - low];
    }
    if (!best) continue;
    const [x0, y0] = best, x1 = x0 + W - 1, y1 = y0 + D - 1, floors = 1 + (h3(lx, ly, 41) < 0.4 ? 1 : 0);
    tag(T['capo-gallo']);
    const wall = WALLS[hi++ % WALLS.length];
    // taras pod domem, wcięty w zbocze
    const base = seat(x0 - 1, x1 + 1, y0 - 1, y1 + 1, gallo), top = base + 1 + floors * 4;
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
  /* Morze na wschód od kafla borgo, do wschodniego końca klocka Monte Gallo (za cyplem): w skali kafla i jego wzorem wody,
     żeby brzeg planszy przy cyplu nie miał schodka. Płycizna przy lądzie kafla. */
  w.scale(BS);
  tag(0);
  for (let y = 0; y < NT; y++) for (let x = N / BS; x < GX1 / BS; x++) {
    const k = h3(x, y, 0), near = x === N / BS && get(x - 1, y, 0) !== 0;
    for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
  }
  w.scale(1);
  /* Cypel Capo Gallo: latarnia w polu z OSM (data/mondello.osm.json, points.lighthouse) i ścieżka wzdłuż brzegu od strony
     Mondello do latarni (z opisu miejsca: ścieżka od Torre di Mondello do latarni). Umowne: bryła latarni i domu latarnika,
     turyści. Łodzi przy cyplu nie stawiamy: to strefa B obszaru
     morskiego (OSM), a na zachód od cypla według it.wikipedia leży kawałek strefy A. */
  const LH = (osm.points as Record<string, number[]>).lighthouse;
  tag(T['capo-gallo']);
  if (LH) {
    // najbliższe płaskie miejsce na lądzie przy punkcie z OSM: kwadrat 7 × 7 bez morza, z najmniejszą różnicą wysokości
    const px0 = Math.round(gbx(LH[0] + 0.5)), py0 = Math.round(gby(LH[1] + 0.5));
    let best: number[] | null = null;
    for (let oy = -8; oy <= 8; oy++) for (let ox = -8; ox <= 8; ox++) {
      const x0 = px0 + ox - 3, y0 = py0 + oy - 3; let lo = 999, hi = 0;
      for (let y = y0; y <= y0 + 6; y++) for (let x = x0; x <= x0 + 6; x++) { const h = gallo(x, y); lo = Math.min(lo, h); hi = Math.max(hi, h); }
      if (lo < 2) continue;
      const score = hi - lo + 0.3 * Math.hypot(ox, oy);
      if (!best || score < best[3]) best = [x0, y0, hi, score];
    }
    if (best) {
      const [x0, y0] = best, b = seat(x0, x0 + 6, y0, y0 + 6, gallo);
      // dom latarnika: biały, z płaskim dachem
      for (let y = y0 + 1; y <= y0 + 4; y++) for (let x = x0; x <= x0 + 4; x++) {
        const edge = x === x0 || x === x0 + 4 || y === y0 + 1 || y === y0 + 4;
        for (let z = b + 1; z <= b + 5; z++) if (edge || z === b + 5) set(x, y, z, z === b + 5 ? 'stoneL' : z === b + 3 && (x + y) % 2 === 0 ? 'winD' : 'napW');
      }
      // wieża z galerią i laterną
      const tx = x0 + 4, ty = y0 + 4;
      const TH = 20;
      for (let z = b + 1; z <= b + TH; z++) for (let y = ty; y <= ty + 2; y++) for (let x = tx; x <= tx + 2; x++) set(x, y, z, (z === b + 9 || z === b + 15) && x === tx + 1 && y === ty ? 'winD' : 'trimW');
      for (let y = ty - 1; y <= ty + 3; y++) for (let x = tx - 1; x <= tx + 3; x++) if (x === tx - 1 || x === tx + 3 || y === ty - 1 || y === ty + 3) set(x, y, b + TH + 1, 'iron');
      for (let y = ty; y <= ty + 2; y++) for (let x = tx; x <= tx + 2; x++) { set(x, y, b + TH + 1, x === tx + 1 && y === ty + 1 ? 'bulbY' : 'iron'); set(x, y, b + TH + 3, 'iron'); }
      set(tx + 1, ty + 1, b + TH + 2, 'bulbY'); set(tx + 1, ty + 1, b + TH + 4, 'iron');
      w.bulb(tx + 1, ty + 1, b + TH + 5); w.light({ x: tx + 1, y: ty + 1, z: b + TH + 2, r: 18, c: [1, 0.92, 0.6], p: 1 });
    }
  }
  /* Ścieżki z OSM (łamane w polach projekcji, rzut jak w scripts/build-area-osm.mjs): od strony Mondello droga
     Via Gallo a Partanna Mondello (way 54173196) i dalej dróżka brzegiem do latarni (way 54173197); od strony Barcarello
     „Accesso occidentale a Capo Gallo” (way 86494221) u północnej stopy góry. Umowne: szerokość (2 pola) i turyści. */
  const TRAILS = [
    [75.5,35.7,75.4,34.7,75.2,33.7,75.1,32.9,75.5,31.8,76.1,30.5,76.5,29.6,76.9,28.5,77.5,28,78.6,27.5,79.3,27,79.8,26.3,80.2,25.6,80.7,25.1,81.6,24.4,82.1,24,82.7,23,83,22.4,83.3,21.3,83.3,20.5,84,19.1,84.2,18.5,84.3,17.4,84.2,16.5,84.3,15.8,84.3,15.1,84.7,13.6,85,13,85.5,12.2,85.3,11.2,85,10.2,84.8,9.7,84.3,8.6],
    [23.7,-8.8,24.4,-8.6,25.5,-8.2,26.4,-7.8,27.1,-7.6,27.9,-7.6,28.6,-7.7,29.5,-7.7,30.4,-7.6,31,-7.5,32.9,-7.6,34.1,-7.3,34.8,-7.2,36.1,-7.2,37,-7.3,38.5,-7.6,39.8,-8,41.3,-8.3,41.9,-8.5,41.7,-9.2],
  ];
  w.seed(33);
  let hikers = 0;
  for (const p of TRAILS) {
    const cells: number[][] = [], seen = new Set<number>();
    for (let i = 2; i < p.length; i += 2) {
      const ax = gbx(p[i - 2]), ay = gby(p[i - 1]), bx = gbx(p[i]), by = gby(p[i + 1]), steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
      for (let k = 0; k <= steps; k++) {
        const x = Math.floor(ax + ((bx - ax) * k) / steps), y = Math.floor(ay + ((by - ay) * k) / steps), key = rk(x, y);
        if (seen.has(key) || !inGallo(x, y) || y > -2) continue;
        seen.add(key); cells.push([x, y]);
      }
    }
    for (const [x, y] of cells) for (const [dx, dy, m] of [[0, 0, 'kerb'], [1, 0, 'side1'], [0, 1, 'side1']] as [number, number, Mat][]) {
      const h = gallo(x + dx, y + dy); if (h < 1 || (m !== 'kerb' && seen.has(rk(x + dx, y + dy)))) continue;
      set(x + dx, y + dy, h, m); for (let z = h + 1; z <= h + 5; z++) if (get(x + dx, y + dy, z)) set(x + dx, y + dy, z, 0);
    }
    for (const f of [0.3, 0.7]) { const c = cells[Math.floor(cells.length * f)]; if (c) person(c[0], c[1], gallo(c[0], c[1]) + 1, ['cRed', 'cTeal', 'cYel', 'cBlue'][hikers++ % 4]); }
  }
  tag(0);
  /* ---------- Monte Pellegrino i Addaura ---------- */
  for (let y = NY; y < PY1; y++) for (let x = PXMIN; x <= coast(y) + 26 && x < N; x++) {
    if (pellSea(x, y)) {
      tag(x <= coast(y) ? T.addaura : 0);
      const near = x - coast(y) <= 3, k = h3(x, y, 0);
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      continue;
    }
    const h = pell(x, y), e = coast(y) - x, tw = twAt(y), terrace = e >= RIM && e <= tw && h <= 2;
    tag(e <= tw + 1 && addauraY(y) ? T.addaura : 0);
    set(x, y, 0, 'siRock'); strata(x, y);
    if (terrace) {
      // taras na poziomie borgo (wierzch w z = 0): droga wzdłuż brzegu z chodnikami, dalej ogrody
      set(x, y, 0, e >= ROAD0 && e <= ROAD1 ? 'cobble' : e === ROAD0 - 1 || e === ROAD1 + 1 ? 'side1' : h3(x, y, 5) < 0.5 ? 'scrub2' : 'grass2');
    } else if (e < RIM) {
      // obrzeże: niskie skały nad wodą
      set(x, y, 1, h3(x, y, 6) < 0.5 ? 'siRock' : 'siRock2');
    } else {
      const steep = column(x, y, h, pell);
      // stara droga pielgrzymów (Salita Santa Rosalia, pola z OSM): jasny bruk na wierzchu zbocza. Las tam, gdzie pokrycie
      // z OSM to las (sosny gęściej), poza nim pojedyncze drzewa nisko
      const qx = Math.floor(PX0 + (x + 0.5 - CX) / PS) - OX0, qy = Math.floor(ppy(y)) - OY0, wood = osm.cover[qy]?.[qx] === 'w';
      if (osm.roads[qy]?.[qx] === '4') set(x, y, h, 'kerb');
      else if (h > 2 && steep < 2 && x > PXMIN + 1 && (wood ? h3(x, y, 12) < 0.15 : h <= 16 && h3(x, y, 12) < 0.04)) pine(x, y, h);
    }
  }
  /* Budowle na Monte Pellegrino: sanktuarium Santa Rosalia i Castello Utveggio stoją w polach z OSM (data/mondello.osm.json,
     `points`), z tagami swoich miejsc. Z it.wikipedia: zamek w stylu neogotyckim, bladoróżowy, na ostrodze Monte Pellegrino
     (346 m); sanktuarium w skalnej grocie prawie na szczycie (429 m). Bryły umowne (bez zdjęć) i większe niż w skali. */
  const pbx = (px: number) => Math.round(CX + (px + 0.5 - PX0) * PS), pby = (py: number) => Math.round(NY + (py + 0.5 - P0) * PS);
  const PTS = osm.points as Record<string, number[]>;
  // tag tylko na budowli: skała wyrównana pod nią (`seat`) bez tagu, inaczej miniatura na karcie to słup od z = 0
  tag(0);
  if (PTS.utveggio && inPell(pbx(PTS.utveggio[0]), pby(PTS.utveggio[1]))) {
    // zamek: korpus z czterema narożnymi wieżami z blankami. W punkcie z OSM model wysokości ma dołek (ok. 40 m zamiast 346 m)
    // tuż pod grzbietem (do ok. 300 m), więc zamek stoi na najwyższym w miarę płaskim miejscu obok (do 14 pól), na grzbiecie. Grań jest wąska i stroma:
    // wierzch ścięty do połowy różnicy wysokości, od strony doliny bastion z kamienia. Bryła mniejsza niż dawniej (9 × 7 pól).
    const [cx, cy] = flattest(pbx(PTS.utveggio[0]), pby(PTS.utveggio[1]), [5, 5, 4, 4], 14, pell, 1), x0 = cx - 4, x1 = cx + 4, y0 = cy - 3, y1 = cy + 3;
    const b = seat(x0 - 1, x1 + 1, y0 - 1, y1 + 1, pell, { mid: true, wall: 'stoneL' });
    tag(T['castello-utveggio']);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ex = x === x0 || x === x1, ey = y === y0 || y === y1, tower = (x <= x0 + 2 || x >= x1 - 2) && (y <= y0 + 2 || y >= y1 - 2), top = b + (tower ? 18 : 12);
      for (let z = b + 1; z <= top; z++) if (ex || ey || tower || z === top) set(x, y, z, z === top ? 'trimW' : (ex || ey) && !tower && (z - b) % 4 === 2 && (x + y) % 2 === 0 ? 'winD' : 'napP');
      if ((tower || ex || ey) && (x + y) % 2 === 0) set(x, y, top + 1, 'trimW');
    }
  }
  tag(0);
  if (PTS.santuario && inPell(pbx(PTS.santuario[0]), pby(PTS.santuario[1]))) {
    // sanktuarium: jasna fasada ze szczytem i dzwonnicą (od strony morza, widoczna z widoku startowego), za nią niski korpus przy skale. Stok pod nim ma ok. 20 voxeli różnicy:
    // wcięte na 3 voxele nad najniższym polem znikało w wykopie od strony góry, więc wierzch w połowie, od doliny kamienny taras
    const cx = pbx(PTS.santuario[0]), cy = pby(PTS.santuario[1]), x0 = cx - 4, x1 = cx + 4, y0 = cy - 6, y1 = cy + 6, b = seat(x0 - 1, x1 + 3, y0 - 1, y1 + 1, pell, { mid: true, wall: 'stoneL' });
    tag(T['santuario-santa-rosalia']);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const front = x === x1, edge = front || x === x0 || y === y0 || y === y1, mid = Math.abs(y - cy), top = b + (front ? 13 - Math.max(0, mid - 2) : 8);
      for (let z = b + 1; z <= top; z++) if (edge || z === top) set(x, y, z, front && mid <= 1 && z <= b + 4 ? 'winD' : front && mid <= 1 && z >= b + 8 && z <= b + 9 ? 'winL' : front ? 'trimW' : z === top ? 'terra' : 'stoneL');
    }
    for (let z = b + 14; z <= b + 17; z++) set(x1, cy, z, z === b + 17 ? 'terra2' : 'trimW');
    person(x1 + 2, cy - 2, b + 1, 'cBlue'); person(x1 + 2, cy + 3, b + 1, 'cRed');
  }
  /* Jaskinie nad Addaurą (punkty z OSM: Grotta dell'Addaura, della Caprara, Perciata): wejście w punkcie z OSM, od strony
     morza. Zbocze schodzi tam łagodnie (do 4 voxeli na pole), więc przed wejściem jest wycięty płaski przedsionek 6 voxeli
     poniżej stoku, a w powstałej ścianie ciemny otwór 2 × 4 z tagiem addaura. Umowne: przedsionek, wielkość otworów. */
  tag(T.addaura);
  for (const k of ['caveAddaura', 'caveCaprara', 'cavePerciata']) {
    const p = PTS[k]; if (!p) continue;
    const x = pbx(p[0]), y = pby(p[1]), f = Math.min(pell(x, y), pell(x, y + 1)) - 6;
    for (let dx = 1; dx <= 3; dx++) for (let dy = -1; dy <= 2; dy++) {
      const g = pell(x + dx, y + dy);
      for (let z = f + 1; z <= Math.max(g, f) + 5; z++) if (get(x + dx, y + dy, z)) set(x + dx, y + dy, z, 0);
      if (g > f) set(x + dx, y + dy, f, 'siRock2');
    }
    for (let dy = 0; dy <= 1; dy++) for (let z = f + 1; z <= f + 4; z++) {
      set(x, y + dy, z, 'mtCave');
      if (get(x - 1, y + dy, z)) set(x - 1, y + dy, z, 'mtCave2');
    }
  }
  /* Addaura w skali borgo (pola kafla, 2 × 2 pola planszy): domy i wille między drogą a ścianą góry, palmy, ludzie na drodze.
     Z opisu miejsca: mała nadmorska dzielnica przy nadbrzeżnej drodze. Umowne: liczba, bryły i kolory domów, ogrody, ludzie. */
  w.scale(BS);
  w.seed(71);
  tag(T.addaura);
  const flat = (bx: number, by: number) => { const e = coast(by) - bx; return e >= HOUSE0 && e <= twAt(by) - 2 && !pellSea(bx, by) && addauraY(by); };
  for (let ty = Math.ceil(NY / BS) + 3, i = 0; ty < PY1 / BS - 6; i++) {
    const D = 4 + (h3(ty, i, 72) < 0.5 ? 1 : 0), y0 = ty, y1 = ty + D - 1;
    let lo = -1e9, hi = 1e9;
    for (let by = y0 * BS; by <= y1 * BS + 1; by++) { lo = Math.max(lo, coast(by) - (twAt(by) - 2)); hi = Math.min(hi, coast(by) - HOUSE0); }
    const x0 = Math.ceil(lo / BS), x1 = Math.floor((hi - 1) / BS);
    let ok = x1 - x0 >= 2;
    for (let sy = y0; ok && sy <= y1; sy++) for (let sx = x0; sx <= x1; sx++) for (let j = 0; j < 4; j++) if (!flat(sx * BS + (j & 1), sy * BS + (j >> 1))) ok = false;
    ty += D + 1 + (h3(ty, i, 73) < 0.4 ? 1 : 0);
    if (!ok) continue;
    const k = h3(x0, y0, 74);
    palazzo({ x0, x1, y0, y1, h: k < 0.7 ? 6 : 11, wall: VW[(h3(x0, y0, 75) * VW.length) | 0], trim: 'trimW', per: 3, R: 2, chim: k < 0.4 ? 1 : 0, shut: k < 0.5 ? 'shutG' : 'shutB', roof: k < 0.45 ? ['stoneL', 'stoneL'] : undefined });
    // palma w przerwie za domem, od strony drogi (dom zajmuje cały pas między drogą a ścianą)
    const gx = x1, gy = y1 + 1;
    if (h3(gx, gy, 76) < 0.6 && flat(gx * BS, gy * BS) && flat(gx * BS + 1, gy * BS + 1)) palm(gx, gy);
  }
  // ludzie na chodniku przy morzu
  for (let ty = Math.ceil(NY / BS) + 4, i = 0; ty < PY1 / BS - 4; ty += 11, i++) {
    const by = ty * BS; if (!addauraY(by)) continue;
    person(Math.floor((coast(by) - (ROAD0 - 1)) / BS), ty, 1, ['cRed', 'cBlue', 'cYel', 'cTeal', 'cPink'][i % 5]);
  }
  w.scale(1);
  tag(0);
  /* ---------- zachód: Sferracavallo i Barcarello (kafel w skali 2) ---------- */
  sferraBuild(w, { sx0: SX0, sy0: SY0, tx0: TX0, inGallo, gallo, gx0: GX0, hm: (m) => GH * vox(m), column, pine, walls: VW });
  /* ---------- morze za Monte Gallo na wschód od kafla ---------- */
  tag(0);
  for (let x = 2 * (SX0 + SFX.nx); x < GX1; x++) for (let y = IY0; y < -BACK; y++) {
    // płycizna tylko tam, gdzie tuż za krawędzią klocka Monte Gallo jest ląd (w jego pasie przy brzegu bywa też morze)
    const k = h3(x, y, 0), near = y >= -BACK - 2 && (gallo(x, -BACK) > 0 || gallo(x, -BACK + 1) > 0);
    for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
  }
  /* ---------- Isola delle Femmine ---------- */
  const IDF = T['isola-delle-femmine'];
  for (let y = IY0; y < IY1; y++) for (let x = IX0; x < IX1; x++) {
    const k = h3(x, y, 31);
    if (!idfLand(x, y)) {
      if (islet(x, y)) {
        tag(IDF);
        const r = isletR(x, y), h = r > 0.8 ? 1 : r > 0.5 ? 2 : 3;
        set(x, y, 0, 'siRock'); strata(x, y);
        for (let z = 1; z < h; z++) set(x, y, z, k < 0.5 ? 'siRock' : 'siRock2');
        set(x, y, h, r > 0.85 ? 'siRock2' : k < 0.45 ? 'scrub1' : k < 0.8 ? 'scrub2' : 'grass2');
        continue;
      }
      if (y >= YT) continue;
      tag(idfTown(x, y + 12) ? IDF : 0);
      const near = idfLand(x, y + 1) || idfLand(x, y + 2) || idfLand(x - 1, y) || idfLand(x - 2, y) || isletR(x, y) < 1.3;
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      if (idfMole(x, y)) { set(x, y, 0, k < 0.5 ? 'siRock' : 'siRock2'); set(x, y, 1, 'stoneL'); }
      continue;
    }
    const cN = y - icoast(x), cE = ishore(y) - x, town = idfTown(x, y);
    tag(town ? IDF : 0);
    // brzeg niski i skalisty, ulice co 7 pól w miasteczku, pola i zarośla dalej; droga do Sferracavallo
    const street = town && cN > 3 && ((x - IX0) % 7 === 0 || (cN - 3) % 7 === 0);
    const shore = cN <= 1 || (y < YT && cE <= 1), road = y === YT + 4 || y === YT + 5;
    set(x, y, 0, shore ? (k < 0.5 ? 'siRock' : 'siRock2') : street || road ? 'cobble' : town ? 'side1' : !town && cN > 34 && x < IX0 + 40 && (y >> 1) % 3 === 0 ? 'scrub2' : k < 0.06 ? 'scrub1' : k < 0.1 ? 'flowY' : grass(x, y));
    strata(x, y);
    if (shore && k < 0.35) set(x, y, 1, 'siRock2');
  }
  // domy miasteczka: niskie, kolorowe, dachy płaskie albo z dachówki
  w.seed(21);
  for (let gx = IX0; gx < IX0 + 42; gx += 7) for (let c0 = 4; c0 <= 25; c0 += 7) {
    const x0 = gx + 1, x1 = gx + 4 + ((h3(gx, c0, 2) * 2) | 0);
    const y0 = Math.max(icoast(x0), icoast(x1), icoast((x0 + x1) >> 1)) + c0, y1 = y0 + 3 + ((h3(gx, c0, 3) * 2) | 0);
    let ok = h3(gx, c0, 4) > 0.1;
    for (let y = y0; y <= y1 && ok; y++) for (let x = x0; x <= x1; x++) if (!idfLand(x, y) || !idfTown(x, y) || (x - IX0) % 7 === 0) { ok = false; break; }
    if (!ok) continue;
    const k = h3(gx, c0, 5);
    palazzo({ x0, x1, y0, y1, h: k < 0.6 ? 6 : 11, wall: WALLS[(h3(gx, c0, 7) * WALLS.length) | 0], trim: 'trimW', per: 3, R: 2, chim: k < 0.3 ? 1 : 0, shut: k < 0.5 ? 'shutG' : 'shutB', tag: IDF, roof: k < 0.45 ? ['stoneL', 'stoneL'] : undefined, shops: c0 === 4 && k > 0.7 });
  }
  // oliwki i pinie na cyplu i na zapleczu
  tag(0);
  for (let y = IY0; y < IY1 - 1; y += 3) for (let x = IX0 + 1; x < IX1 - 1; x += 3) {
    if (!idfLand(x, y) || idfTown(x, y) || y - icoast(x) < 3 || ishore(y) - x < 3 || h3(x, y, 33) > 0.4 || get(x, y, 1) || y === YT + 4 || y === YT + 5) continue;
    if (h3(x, y, 34) < 0.3) pine(x, y, 0);
    else { set(x, y, 1, 'trunk'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 2, 'scrub2'); set(x, y, 3, 'scrub1'); }
  }
  // ruina wieży strażniczej na wysepce: kwadrat z wyszczerbionym wierzchem
  tag(IDF);
  for (let z = 4; z <= 13; z++) for (let y = ICY - 2; y <= ICY + 2; y++) for (let x = ICX - 2; x <= ICX + 2; x++) {
    const wall = x === ICX - 2 || x === ICX + 2 || y === ICY - 2 || y === ICY + 2;
    if (!wall && z > 4) continue;
    if (z > 9 + Math.round(4 * h3(x, y, 25)) - (x + y < ICX + ICY ? 0 : 3)) continue;
    set(x, y, z, h3(x, y, z) < 0.3 ? 'siRock2' : 'stoneL');
  }
  // łodzie rybackie przy molo i przed miasteczkiem (od strony lądu, nie przy wysepce, gdzie jest strefa A)
  const HULLS = ['boatB', 'boatR', 'boatG', 'boatW'];
  const boat = (x0: number, y: number, i: number) => {
    for (let x = x0; x <= x0 + 3; x++) for (const yy of [y, y + 1]) if (idfLand(x, yy) || !inIdf(x, yy) || idfMole(x, yy) || isletR(x, yy) < 1.4 || y >= YT) return;
    B(x0, x0 + 3, y, y + 1, 0, 0, (x) => (x === x0 || x === x0 + 3 ? 'boatW' : HULLS[i % HULLS.length]));
    if (i % 2 === 0) B(x0 + 1, x0 + 2, y, y, 1, 1, 'cWhite'); else set(x0 + 2, y + 1, 1, 'wood');
  };
  [[34, -3], [34, -6], [28, -4], [12, -3], [5, -5]].forEach(([dx, dy], i) => { const x = IX0 + dx; boat(x, icoast(x) + dy - 1, i); });
  person(IX0 + 40, icoast(IX0 + 40) - 3, 2, 'cYel');
  for (let i = 0; i < 3; i++) { const x = IX0 + 7 * (i + 1) + 3, y = icoast(x) + 4 + 7 * i; if (idfLand(x, y) && !get(x, y, 1)) person(x, y, 1); }
  tag(0);

  /* ---------- jedno morze (krok 11) ----------
     Klocki rysowały dotąd każdy swoje morze: kafel borgo w skali 2 (łaty 2 × 2, dno do z = -12), góry i zachód w skali 1
     (dno do z = -6), a między nimi zostawały puste pola. Teraz na końcu budowy cała woda jest malowana jeszcze raz, wspólnie:
     morze wypełnia świat od strony morza aż do krawędzi planszy (pola połączone z wodą klocków; puste pola od strony lądu
     zostają puste), sięga tak głęboko jak ląd (z = -12) i ma jeden wzór liczony z odległości: turkus nad piaskiem plaży,
     jasny lazur przy skałach i dalej od brzegu, coraz ciemniejszy błękit ku krawędzi planszy, piana pod skałami. Kolory
     i szerokość pasów umowne (płycizna prawie turkusowa jak na zdjęciach zatoki). Tagi wody zostają jak przy budowie klocków
     (zatoczki Addaury, brzeg Barcarello, woda przed miasteczkiem Isola delle Femmine). */
  w.scale(1);
  const WX0 = -ORIGIN_X, WY0 = -ORIGIN, SW = GX1 - WX0, SH = PY1 - WY0, SN = SW * SH;
  const SEA = new Set([M.sea1, M.sea2, M.sea3, M.seaS]), WATER = new Set([M.sea1, M.sea2, M.sea3, M.seaS, M.sand2]);
  const ROCK = new Set([M.siRock, M.siRock2]), SAND = new Set([M.sand, M.sand2]);
  // 0: puste pole świata, 1: ląd, 2: woda klocka, 3: woda dopełniona
  const cls = new Uint8Array(SN);
  for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {
    const x = WX0 + i, y = WY0 + j;
    cls[j * SW + i] = SEA.has(get(x, y, -3)) ? 2 : get(x, y, -1) || get(x, y, 0) ? 1 : 0;
  }
  const fill: number[] = [];
  for (let k = 0; k < SN; k++) if (cls[k] === 2) fill.push(k);
  for (let q = 0; q < fill.length; q++) {
    const k = fill[q], i = k % SW, j = (k / SW) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ii = i + di, jj = j + dj, kk = jj * SW + ii;
      if (ii >= 0 && jj >= 0 && ii < SW && jj < SH && cls[kk] === 0) { cls[kk] = 3; fill.push(kk); }
    }
  }
  /** odległość (w polach, ok. euklidesowa: dwa przejścia z krokami 1 i √2) od pól `seed` */
  const dist = (seed: (k: number) => boolean) => {
    const d = new Float32Array(SN);
    for (let k = 0; k < SN; k++) d[k] = seed(k) ? 0 : 1e6;
    for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {
      const k = j * SW + i; let v = d[k]; if (!v) continue;
      if (i > 0) v = Math.min(v, d[k - 1] + 1);
      if (j > 0) { v = Math.min(v, d[k - SW] + 1); if (i > 0) v = Math.min(v, d[k - SW - 1] + 1.414); if (i < SW - 1) v = Math.min(v, d[k - SW + 1] + 1.414); }
      d[k] = v;
    }
    for (let j = SH - 1; j >= 0; j--) for (let i = SW - 1; i >= 0; i--) {
      const k = j * SW + i; let v = d[k]; if (!v) continue;
      if (i < SW - 1) v = Math.min(v, d[k + 1] + 1);
      if (j < SH - 1) { v = Math.min(v, d[k + SW] + 1); if (i < SW - 1) v = Math.min(v, d[k + SW + 1] + 1.414); if (i > 0) v = Math.min(v, d[k + SW - 1] + 1.414); }
      d[k] = v;
    }
    return d;
  };
  const dLand = dist((k) => cls[k] === 1);
  const dSand = dist((k) => cls[k] === 1 && SAND.has(get(WX0 + (k % SW), WY0 + ((k / SW) | 0), 0)));
  /** skały przy wodzie: ląd, którego wierzch do z = 3 jest skałą (klify gór, obrzeże Addaury, skały Barcarello i wysepki) */
  const rocky = (x: number, y: number) => { for (let z = 0; z <= 3; z++) if (ROCK.has(get(x, y, z))) return true; return false; };
  const SFX0 = 2 * (SX0 + TX0), SFX1 = 2 * (SX0 + SFX.nx), SFY0 = 2 * SY0, SFY1 = 2 * (SY0 + SFX.ny);
  const seaTag = (x: number, y: number) => {
    if (inPell(x, y) && x <= coast(y)) return T.addaura;
    if (inIdf(x, y) && y < YT) return idfTown(x, y + 12) ? IDF : 0;
    if (x >= SFX0 && x < SFX1 && y >= SFY0 && y < SFY1 && !inGallo(x, y)) return sfSeaTag(T, SX0, SY0, x, y);
    return 0;
  };
  const foam: number[] = [];
  for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {
    const k = j * SW + i, c = cls[k]; if (c < 2) continue;
    const x = WX0 + i, y = WY0 + j, ds = dSand[k], dl = dLand[k], de = Math.min(i, j, SW - 1 - i, SH - 1 - j), n = h3(x, y, 93), n2 = h3(x, y, 94);
    let top: Mat;
    if (dl < 1.5 && (rocky(x + 1, y) || rocky(x - 1, y) || rocky(x, y + 1) || rocky(x, y - 1))) {
      // piana pod skałami: biała w co drugim polu, w pozostałych jasna płycizna; fala dochodzi w ruchu (niżej)
      top = n < 0.5 ? 'lzF' : 'lzS'; foam.push(x, y, n * 6.28);
    } else if (ds < 10 + 6 * n) top = n2 < 0.5 ? 'lzT1' : 'lzT2';
    else if (dl < 2.5 + 2 * n) top = 'lzS';
    // turkus nad piaskiem przechodzi w lazur do ok. 30 pól od plaży (pola przemieszane, bez prostej granicy)
    else if (ds < 30 && n < (30 - ds) / 18) top = n2 < 0.5 ? 'lzT2' : 'lzS';
    else {
      // głębiej przy krawędzi planszy i daleko od lądu
      const t = Math.max(1 - de / 44, 0.7 * Math.min(1, Math.max(0, (dl - 24) / 110))) + (n - 0.5) * 0.3;
      top = t < 0.3 ? (n2 < 0.5 ? 'lzA1' : 'lzA2') : t < 0.62 ? 'lzM' : n2 < 0.5 ? 'lzB1' : 'lzB2';
    }
    tag(c === 2 ? seaTag(x, y) : 0);
    for (let z = -1; z >= -12; z--) {
      const cur = get(x, y, z); if (cur && !WATER.has(cur)) continue;
      set(x, y, z, z === -1 ? top : z >= -5 ? 'lzD' : 'sand2');
    }
  }
  tag(0);

  // łódź rybacka: wypływa z zatoki Sferracavallo na północ wzdłuż cypla i płynie na zachód do mola Isola delle Femmine
  const base = acts.actors;
  const HULL = M.boatB, BWH = M.boatW, MAN = M.cYel, FOAM = M.lzF;
  const R1 = { x: IX1 - 5, y: -150 }, R2 = { x: IX1 - 5, y: -191 }, R3 = { x: IX0 + 32, y: -191 }, L1 = R1.y - R2.y, L2 = R2.x - R3.x;
  acts.actors = (t: number) => {
    const o = base ? base(t) : [];
    const s = ((Math.sin(t * 0.05) + 1) / 2) * (L1 + L2), x = Math.round(s < L1 ? R1.x : R2.x - (s - L1)), y = Math.round(s < L1 ? R1.y - s : R2.y);
    for (let dx = 0; dx <= 3; dx++) for (let dy = 0; dy <= 1; dy++) o.push(x + dx, y + dy, 0, dx === 0 || dx === 3 ? BWH : HULL);
    o.push(x + 2, y, 1, MAN);
    // fala pod skałami: piana pojawia się i znika wzdłuż całego skalistego brzegu
    for (let i = 0; i < foam.length; i += 3) if (Math.sin(t * 1.3 + foam[i + 2] + foam[i] * 0.15 - foam[i + 1] * 0.1) > 0.55) o.push(foam[i], foam[i + 1], -1, FOAM);
    return o;
  };
  return acts;
}

return {
  id, credit: 'osm+terrain',
  area: 'mondello-capo-gallo',
  spots: ['mondello-beach', 'addaura', 'capo-gallo', 'barcarello', 'sferracavallo', 'isola-delle-femmine', 'santuario-santa-rosalia', 'castello-utveggio'],
  alt: 'Playful isometric model of the bay of Mondello seen from the sea, closed by two tall limestone mountains. In the middle, a curved sandy beach with striped cabins and umbrellas, a bathing house on piles, a small harbour and a village square with a round tower. Behind the village rises Monte Gallo, a broad pale limestone massif with two summits and scrub on top; a road climbs one of its valleys in hairpin bends past a few houses. At its far tip a white lighthouse stands above the sea, reached by a path along the shore. The water is turquoise over the sandy shallows and turns a deeper blue further out. Behind the village, winding streets lead through a quarter of houses and Liberty villas in ochre, cream and pale pink, some with a belvedere tower under wide tiled eaves, crenellations or an arched loggia, set in walled gardens with palms and umbrella pines; at its edge the houses give way to citrus groves. To the left, past the end of the beach, Monte Pellegrino stands a little higher, a long massif with a broad uneven top, sheer walls and pine woods; near the top a pale sanctuary is set into the rock, and on a spur stands a pale pink castle with corner towers. At its foot runs the coast road of Addaura, lined with houses and palms, along a low rocky shore with small coves; dark cave mouths open in the cliff above. On the far side of Monte Gallo lies Sferracavallo: a dense village of low houses and a church along a small bay, a harbour with moles, moored boats and a little lighthouse, and to the north the rocky point of Barcarello with bathers on the rocks and a pebble cove under the cliffs. Further west, past a rocky headland, the small town of Isola delle Femmine with fishing boats and, offshore, an islet with a ruined tower.',
  north: [1, -1],
  // z widoku startowego zachód widać tylko z tyłu, za Monte Gallo; po jednym obrocie leży z boku, blisko widza
  views: { barcarello: 1, sferracavallo: 1, 'isola-delle-femmine': 1 },
  // świat prostokątny, w którym mieści się cały nieregularny obrys; kafel borgo zaczyna się w voxelu (ORIGIN_X, ORIGIN)
  world: { side: GX1 + ORIGIN_X, sideY: NY + SIDE + ORIGIN, origin: [ORIGIN_X, ORIGIN], top: 220, zmax: c.zmax },
  build,
};
}

// Borgo powiększone 2 razy (domy, ludzie, plaża), Monte Gallo w skali 66 voxeli na km, Monte Pellegrino 33 (wybór Szymona
// z 8 grudnia 2026 po porównaniu z wariantem mniejszych gór przy borgo bez zmian).
export const mondelloMonti = make('mondello-monti', { bs: 2, ny: 190, gs: 3, gh: 1.5, ps: 3, ph: 1.6, zmax: 180 });
