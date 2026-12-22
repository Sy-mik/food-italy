// Silnik voxeli „stolic jedzenia” (prototyp: prototypes/iso-capital-milano-v3.html).
// Rzut: X = OX + (x - y)*2, Y = OY + (x + y) - 2(z+1). Voxel maluje blok 4×4 px: dwa wiersze góry,
// dwa wiersze ścian (lewa = ściana +y, prawa = ściana +x). Statyczny świat renderuje się raz do buforów
// kolor + głębia + tag; ruchome obiekty („aktorzy”) są dorysowywane co klatkę z testem głębi.
// Świat to plansza 3×3: kafel główny 120×120 w środku i do ośmiu działek 40×40 dookoła.
// Plansze okolic warstwy Places mogą mieć inny świat: kwadrat o dowolnym boku, bez działek (engine({ side, plots: false })).
// Geometria (bok świata, rozmiar płótna) należy do instancji silnika, więc dwie plansze różnej wielkości mogą żyć naraz.
// Miasto = obiekt City z funkcją build(w), która stawia voxele przez API World (patrz cities/milano.ts).
import { COATS, M, MATS, h3 } from './materials';

/** rozmiar płótna standardowej planszy stolicy */
export const W = 912, H = 512;
/** N: kafel główny, SAT: działka, GAP: odstęp, MO: początek kafla głównego w świecie, WN: bok świata. */
export const N = 120, SAT = 40, GAP = 12, MO = SAT + GAP, WN = MO * 2 + N, ZMIN = -12, ZMAX = 84;
const STD_ZMAX = ZMAX, STD_N = N;
/** Początek działki w świecie dla kolumny/wiersza 0, 1, 2 (środkowa działka stoi na osi kafla głównego). */
export const SLOT = [0, MO + SAT, MO + N + GAP];

export type Mat = string | number;
export type MatFn = (x: number, y: number, z: number) => Mat;
/** Miejsce, które kursor może wskazać. Dwa zastosowania: na planszach stolic (capitals/) to miejsca związane z jedzeniem,
 *  a zabytki i reszta scenografii nie mają tagów (bez informacji turystycznej); na planszach okolic warstwy Places
 *  (areas/, docs/PLAN-MIEJSCA.md) to miejsca z postów kanału, a tekst bierze się z data/areas. `more`: karta faktów, `src`: źródła faktów [etykieta, adres], `dishes`: id dań z bazy, `chip: false`: bez przycisku w legendzie. */
export interface TagInfo {
  id: string; name: string; text: string; more?: [string, string][]; src?: [string, string][]; dishes?: string[]; chip?: boolean;
}
/** Nocne światło punktowe: pozycja, promień, kolor (0..1) i moc. */
export interface Light { x: number; y: number; z: number; r: number; c: number[]; p: number }
export interface PalazzoOpts {
  x0: number; x1: number; y0: number; y1: number; h: number; wall: string; trim: string;
  /** szerokość przęsła okiennego, wysokość dachu, materiały dachu, liczba kominów */
  per?: number; R?: number; roof?: string[]; chim?: number;
  shut?: string; shops?: boolean; court?: number[]; tag?: number;
  /** własna elewacja: a = pozycja w przęśle, z = wysokość, id = numer przęsła, fc = numer ściany */
  face?: (a: number, z: number, id: number, fc: number) => Mat;
}
/** API budowania. Współrzędne są lokalne dla kafla, który właśnie powstaje (kafel główny albo działka w plot()). */
export interface World {
  /** indeks tagu po id; id spoza listy tagów miasta daje 0 (scenografia bez opisu) */
  T: Record<string, number>;
  /** od teraz stawiane voxele należą do tego tagu (0 = żaden) */
  tag(i: number): void;
  set(x: number, y: number, z: number, m: Mat | 0): void;
  get(x: number, y: number, z: number): number;
  /** prostopadłościan, granice włącznie */
  B(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: Mat | MatFn): void;
  topZ(x: number, y: number): number;
  /** warstwy ziemi pod polem (x, y) kafla głównego: od z = -1 w dół */
  strata(x: number, y: number): void;
  light(l: Light): void;
  /** komin: silnik puszcza z niego dym (z = pierwszy voxel nad kominem) */
  chimney(x: number, y: number, z: number, always?: boolean): void;
  /** migająca lampka */
  bulb(x: number, y: number, z: number): void;
  seed(n: number): void;
  rnd(): number;
  person(x: number, y: number, z: number, coat?: string): void;
  palazzo(o: PalazzoOpts): void;
  /** skala budowania: po scale(k) każdy stawiany voxel zajmuje k × k × k voxeli świata (współrzędne podajemy dalej bez skali); scale(1) wyłącza */
  scale(k: number): void;
  grass(x: number, y: number): string;
  /** działka 40×40 w kolumnie i, wierszu j planszy (0..2, bez środka); `top` daje materiał powierzchni */
  plot(i: number, j: number, tag: number, top: (x: number, y: number) => Mat, fn?: () => void): void;
  /** pole dowolnej wielkości poza siatką działek: prostokąt wx × wy z rogiem w polu świata (x0, y0) (układ SLOT; może sięgać
   *  w ujemne pola, jeśli miasto ma `world.pad`). `top` daje materiał powierzchni albo 0, gdy pola tam nie ma, więc obrys
   *  może być dowolny (np. koło pod wulkanem). W `fn` współrzędne są lokalne dla pola, jak w plot(). */
  field(x0: number, y0: number, wx: number, wy: number, tag: number, top: (x: number, y: number) => Mat | 0, fn?: () => void): void;
  /** początek bieżącego kafla we współrzędnych świata */
  origin(): [number, number];
  /** podpis z własnym tekstem nad prostokątem świata (x0, y0, wx, wy), dla miejsca, które nie jest jednym polem z jednym
   *  tagiem (np. miasto z kilkoma miejscami na makiecie regionu); stoi jak podpisy działek */
  caption(x0: number, y0: number, wx: number, wy: number, text: string): void;
  /** true: od teraz zapisy w polach (field, plot, place: tag ≠ 0) idą też do dziennika tego tagu, razem ze światłami,
   *  kominami i lampkami; false kończy. Z dziennika plansza może potem schować pole i pokazać to, co było pod nim przed
   *  jego budową (Board.hide; zbliżenie na makiecie regionu zasłania swoją winietkę). */
  remember(on: boolean): void;
}
/** Ruch. `actors`: współrzędne kafla głównego, `plotActors`: współrzędne świata (SLOT). Płaska lista [x, y, z, materiał, …]. */
export interface CityActors { actors?(t: number): number[]; plotActors?(t: number, o: number[]): void }
export interface City {
  id: string; name: string; label: string; lede: string; alt: string;
  /** dania tej stolicy (id z bazy): lista w panelu obok planszy */
  dishes: string[];
  tags: TagInfo[];
  /** iskra na szczycie (np. Madonnina): voxel w kaflu głównym */
  sparkle?: [number, number, number];
  /** północ jako wektor w osiach kafla (domyślnie [-1, 0]: x rośnie na południe, jak we wszystkich miastach) */
  north?: [number, number];
  /** własny świat zamiast standardowego: `pad` dokłada pola przed układem 3×3 (dla World.field), `zmax` podnosi sufit
   *  (góry, wulkany), `top` to margines płótna nad tylnym rogiem w pikselach. Silnik dla miasta daje engineFor(). */
  world?: { pad?: [number, number]; zmax?: number; top?: number };
  build(w: World): CityActors;
}
export interface Board {
  /** rozmiar płótna w pikselach planszy [szerokość, wysokość] (zależy od geometrii silnika) */
  size: [number, number];
  tags: (TagInfo | null)[];
  T: Record<string, number>;
  destroy(): void;
  rotate(): void;
  setNight(v: boolean): void;
  highlight(tag: number): void;
  /** true: bez podpisów działek, etykiety wskazanego miejsca i kompasu (przybliżenie na jedno miejsce) */
  setQuiet(v: boolean): void;
  tagAt(clientX: number, clientY: number): number;
  /** Mapa z papieru: punkt trafia w samą stolicę (ikona albo podpis), która otwiera swoją książkę (map/city-book.ts); true, gdy otwarta. */
  openCity?(clientX: number, clientY: number): boolean;
  /** Prostokąt samego miasta z działkami na płótnie [x0, y0, x1, y1] (bez nieba), dla bieżącego obrotu. */
  bounds(): [number, number, number, number];
  /** Prostokąt samego kafla głównego na płótnie [x0, y0, x1, y1] dla bieżącego obrotu (bez działek dookoła). */
  mainBounds(): [number, number, number, number];
  /** Szyldy z ikonami dań przy przednim rogu działek (rysowane po zbudowaniu miasta). */
  setSigns(signs: Sign[]): void;
  /** Obrazki działek w podstawowym obrocie, według id (z już zbudowanego miasta, liczone raz). */
  plotSprites(): Record<string, HTMLCanvasElement>;
  /** Szyld pod punktem ekranu (dla kliknięcia i kursora). */
  signAt(clientX: number, clientY: number): Pick<Sign, 'tag' | 'dish'> | null;
  /** Prostokąt miejsca (tagu) na płótnie [x0, y0, x1, y1] w bieżącym obrocie, null gdy go nie widać. */
  tagBounds(tag: number): [number, number, number, number] | null;
  /** bieżący obrót 0–3 (docelowy, także w trakcie płynnego obrotu) */
  rot(): number;
  /** Punkt świata (współrzędne ciągłe: voxel (x, y, z) zajmuje [x, x+1] × [y, y+1] × [z, z+1]) na płótnie, w bieżącym
   *  obrocie. Służy do przypięcia jednej planszy do drugiej co do pola (zbliżenie na makiecie regionu). */
  project(x: number, y: number, z: number): [number, number];
  /** Chowa pola o podanych tagach, zbudowane przy World.remember(true): na ich miejscu jest to, co było pod nimi przed
   *  budową, bez ich świateł, kominów i lampek. Lista rysowania nowego wariantu liczy się w tle, do tego czasu widać
   *  poprzedni; [] przywraca całą planszę (jej listy zostają w pamięci, więc od razu). */
  hide(tags: number[]): void;
}
/** Szyld dania: `img` to gotowy pikselowy obrazek SIGN_ICON×SIGN_ICON, `gold`, gdy danie jest oznaczone „Tried it” (src/progress.ts). */
export interface Sign { tag: number; dish: string; img: CanvasImageSource; gold: boolean }
export const SIGN_ICON = 18;

const hexc = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const cl = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
const pk = (r: number, g: number, b: number) => (255 << 24) | (cl(b) << 16) | (cl(g) << 8) | cl(r);
const pkh = (s: string) => { const c = hexc(s); return pk(c[0], c[1], c[2]); };
export interface List {
  /** obrót, dla którego lista powstała */
  r: number;
  n: number; key: Int32Array; X: Int16Array; Y: Int16Array; z: Int16Array; sum: Int16Array; tag: Uint8Array;
  col: [Uint32Array, Uint32Array]; cache: [Uint32Array | null, Uint32Array | null]; depth: Int32Array | null; tagb: Uint8Array | null;
}
const SUN = [-0.256, 0.427, 0.626];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const T_FLOOR = 1.1, T_BUILT = 5.2;

/** Geometria świata jednej instancji silnika. `side`: bok kwadratowego świata w voxelach, `origin`: przesunięcie współrzędnych
 *  budowania względem rogu świata (w planszach stolic to początek kafla głównego), `plots`: układ kafel + działki 40×40,
 *  `top`: margines nad tylnym rogiem świata w pikselach (miejsce na wysokie budowle i góry),
 *  `zmax`: sufit świata w voxelach (domyślnie 84); wyższy pozwala na góry i wulkany, kosztem pamięci (bok² × wysokość). */
export interface Geo {
  side: number; origin: number; plots: boolean; top?: number; zmax?: number;
  /** świat prostokątny: `side` to wtedy wymiar wzdłuż x, `sideY` wzdłuż y (domyślnie kwadrat o boku `side`) */
  sideY?: number;
  /** dodatkowe pola świata przed standardowym układem (od strony małego x i małego y): miejsce na duże pola poza siatką 3×3.
   *  Współrzędne budowania się nie zmieniają: pola dopłaty mają współrzędne ujemne. `side` ma już zawierać dopłatę. */
  pad?: [number, number];
  /** skala nakładek (podpisy, kompas, etykieta z szyldami, nazwa w rogu): 2 = dwa razy większe w pikselach płótna. Dla
   *  bardzo dużych płócien (dawna makieta Sycylii ?hd, B-108), które na ekranie są pomniejszone, żeby podpisy dało się przeczytać. */
  ui?: number;
}

/** Silnik dla danej geometrii. Plansze stolic używają instancji standardowej (eksporty na końcu pliku). */
export function engine(geo: Geo) {
const WN = geo.side, WY = geo.sideY ?? WN, MO = geo.origin, N = geo.plots ? STD_N : WN - MO, NN = WN * WY;
const ZMAX = geo.zmax ?? STD_ZMAX, NZ = ZMAX - ZMIN;
const PX = geo.pad?.[0] ?? 0, PY = geo.pad?.[1] ?? 0, MOX = MO + PX, MOY = MO + PY;
const OY = geo.top ?? 44, W = (WN + WY) * 2 + 16, H = WN + WY + OY + 20;
/** nakładki rysują się w jednostkach U pikseli płótna (Geo.ui); WU × HU to płótno w tych jednostkach */
const U = geo.ui ?? 1, WU = Math.floor(W / U), HU = Math.floor(H / U);
/** wymiary siatki po obrocie r i kolumna ekranu jej pola (0, 0); dla kwadratu to zawsze środek płótna */
const RXD = (r: number) => (r & 1 ? WY : WN), RYD = (r: number) => (r & 1 ? WN : WY), OXR = (r: number) => RYD(r) * 2 + 8;
const I = (x: number, y: number, z: number) => (z - ZMIN) * NN + y * WN + x;
/** zakresy wysokości kolumn świata według jego tablicy voxeli (wypełnia createWorld, czyta buildList) */
const COLS = new WeakMap<Uint16Array, { bot: Int16Array; top: Int16Array }>();
const inb = (x: number, y: number, z: number) => x >= 0 && y >= 0 && x < WN && y < WY && z >= ZMIN && z < ZMAX;
const ease = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
function rot(x: number, y: number, r: number): [number, number] {
  switch (r & 3) { case 0: return [x, y]; case 1: return [WY - 1 - y, x]; case 2: return [WN - 1 - x, WY - 1 - y]; default: return [y, WN - 1 - x]; }
}

/* ---------- świat w bazowej orientacji ---------- */
function createWorld(tags: (TagInfo | null)[]) {
  const vox = new Uint16Array(NN * NZ), tagG = new Uint8Array(NN * NZ);
  // najniższe i najwyższe z postawionego voxela w każdej kolumnie (y * WN + x): buildList przegląda tylko ten zakres.
  // Usunięcie voxela granic nie zawęża, więc zostają z zapasem, ale zawsze obejmują wszystkie voxele kolumny.
  const colBot = new Int16Array(NN).fill(ZMAX), colTop = new Int16Array(NN).fill(ZMIN - 1);
  COLS.set(vox, { bot: colBot, top: colTop });
  const lights: Light[] = [], chimneys: number[][] = [], bulbs: number[][] = [];
  const known: Record<string, number> = {};
  tags.forEach((t, i) => { if (t) known[t.id] = i; });
  const T = new Proxy(known, { get: (o, k) => o[k as string] ?? 0 });
  let curTag = 0, ox = MOX, oy = MOY, seed = 7, chimCount = 0;
  // World.remember: dziennik zapisów w polach, po tagu; trójki (indeks, stary voxel | stary tag << 16, nowy voxel)
  let rec = false;
  const journals = new Map<number, Journal>();
  const jr = () => { let j = journals.get(curTag); if (!j) journals.set(curTag, (j = { a: new Int32Array(3 << 12), n: 0, lights: new Set(), marks: new Set() })); return j; };
  function note(i: number, nv: number) {
    if (!curTag) return;
    const j = jr();
    if (j.n + 3 > j.a.length) { const b = new Int32Array(j.a.length * 2); b.set(j.a); j.a = b; }
    j.a[j.n++] = i; j.a[j.n++] = vox[i] | (tagG[i] << 16); j.a[j.n++] = nv;
  }

  // skala budowania (World.scale): voxel budowany w (x, y, z) zajmuje sc × sc × sc voxeli świata; poziom 0 zostaje jedną warstwą
  let sc = 1;
  const zs = (z: number) => (z > 0 ? (z - 1) * sc + 1 : z * sc);
  function set(x: number, y: number, z: number, m: Mat | 0) {
    if (sc > 1) {
      const z0 = zs(z), nz = z === 0 ? 1 : sc;
      for (let k = 0; k < nz; k++) for (let j = 0; j < sc; j++) for (let i = 0; i < sc; i++) set1(x * sc + i, y * sc + j, z0 + k, m);
    } else set1(x, y, z, m);
  }
  function set1(x: number, y: number, z: number, m: Mat | 0) {
    x += ox; y += oy;
    if (!inb(x, y, z)) return;
    const i = I(x, y, z);
    if (!m) { if (rec) note(i, 0); vox[i] = 0; return; }
    const id = typeof m === 'string' ? M[m] : m;
    if (!id) throw new Error('capitals: unknown material ' + m);
    if (rec) note(i, id);
    vox[i] = id; tagG[i] = curTag;
    const c = y * WN + x;
    if (z < colBot[c]) colBot[c] = z;
    if (z > colTop[c]) colTop[c] = z;
  }
  const get1 = (x: number, y: number, z: number) => (inb(x + ox, y + oy, z) ? vox[I(x + ox, y + oy, z)] : 0);
  const get = (x: number, y: number, z: number) => (sc > 1 ? get1(x * sc, y * sc, zs(z)) : get1(x, y, z));
  function B(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: Mat | MatFn) {
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, z, typeof m === 'function' ? m(x, y, z) : m);
  }
  const topZ = (x: number, y: number) => { for (let z = Math.ceil((ZMAX - 1) / sc); z >= ZMIN; z--) if (get(x, y, z)) return z; return ZMIN; };
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grass = (x: number, y: number) => { const h = h3(x, y, 3); return h > 0.985 ? 'flowW' : h > 0.97 ? 'flowY' : h < 0.4 ? 'grass1' : h < 0.75 ? 'grass2' : 'grass3'; };
  function strata(x: number, y: number) {
    const t = curTag; curTag = 0;
    for (let z = -1; z >= ZMIN; z--) {
      const h = h3(x, y, z);
      set(x, y, z, z === -1 ? 'bed' : z >= -4 ? (h < 0.07 ? 'stoneS' : 'soil') : z >= -9 ? (h < 0.05 ? 'stoneS' : 'soil2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2');
    }
    curTag = t;
  }
  function person(x: number, y: number, z: number, coat?: string) {
    set(x, y, z, rnd() < 0.5 ? 'pInk' : 'jeans'); set(x, y, z + 1, coat || COATS[(rnd() * COATS.length) | 0]); set(x, y, z + 2, rnd() < 0.8 ? 'skin' : 'skin2');
  }
  const chimney = (x: number, y: number, z: number, always = false) => { const c = [x * sc + ox, y * sc + oy, sc > 1 ? zs(z) : z, always || chimCount++ % 2 === 0 ? 1 : 0]; chimneys.push(c); if (rec && curTag) jr().marks.add(c); };

  /* kamienica: ściany po obwodzie z oknami, okiennicami i sklepami, dach czterospadowy, kominy */
  function palazzo(o: PalazzoOpts) {
    const prevTag = curTag;
    if (o.tag !== undefined) curTag = o.tag;
    const per = o.per ?? 4, R = o.R ?? 4, tiles = o.roof ?? ['terra', 'terra2'], c = o.court;
    const inside = (x: number, y: number) => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1 && !(c && x >= c[0] && x <= c[1] && y >= c[2] && y <= c[3]);
    const dist = (x: number, y: number) => { for (let d = 1; d <= R + 1; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!inside(x + dx, y + dy)) return d; return R + 2; };
    const face = o.face ?? ((a: number, z: number, id: number, fc: number): Mat => {
      const fl = Math.floor((z - 1) / 5), zz = (z - 1) % 5, w = a === 1 || a === 2;
      if (z >= o.h) return o.trim;
      if (fl === 0 && o.shops) return w && zz <= 2 ? 'shop' : zz === 4 ? o.trim : o.wall;
      if (w && zz >= 1 && zz <= 3) return z + 3 - zz >= o.h ? o.wall : h3(id, fl, fc) < 0.5 ? 'winL' : 'winD';
      if (w && zz === 4 && z < o.h - 1) return o.trim;
      if (!w && zz >= 1 && zz <= 3 && o.shut && z + 3 - zz < o.h && h3(id + (a === 3 ? 1 : 0), fl, fc + 9) < 0.45) return o.shut;
      return o.wall;
    });
    for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
      if (!inside(x, y)) continue;
      const d = dist(x, y), ex = !inside(x + 1, y) || !inside(x - 1, y), ey = !inside(x, y + 1) || !inside(x, y - 1);
      const edge = ex || ey, corner = ex && ey;
      const along = ex ? y - o.y0 : x - o.x0, fc = ex ? (inside(x + 1, y) ? 1 : 2) + x : (inside(x, y + 1) ? 3 : 4) + y * 3;
      const a = along % per, id = Math.floor(along / per);
      for (let z = 1; z <= o.h; z++) set(x, y, z, edge && !corner ? face(a, z, id, fc) : z >= o.h ? o.trim : o.wall);
      for (let k = 1; k <= Math.min(d - 1, R); k++) set(x, y, o.h + k, tiles[(x + y + k) & 1]);
      // markizy i balkony wystają ze ściany
      if (edge && !corner && o.shops && (a === 1 || a === 2)) {
        const sx = !inside(x + 1, y) ? 1 : !inside(x - 1, y) ? -1 : 0, sy = sx ? 0 : !inside(x, y + 1) ? 1 : -1;
        const hh = h3(id, 77, fc);
        if (hh < 0.7 && !(c && inside(x - sx * 2, y - sy * 2) === false)) set(x + sx, y + sy, 4, ['awnR', 'awnG', 'awnW', 'awnB'][((hh * 40) | 0) % 4]);
        if (h3(id, 31, fc) < 0.3 && o.h > 12) set(x + sx, y + sy, 6, 'iron');
      }
    }
    for (let i = 0; i < (o.chim ?? 4); i++) {
      const x = o.x0 + 2 + ((rnd() * (o.x1 - o.x0 - 3)) | 0), y = o.y0 + 2 + ((rnd() * (o.y1 - o.y0 - 3)) | 0);
      if (!inside(x, y) || dist(x, y) < 3) continue;
      const z = topZ(x, y); set(x, y, z + 1, 'chim'); set(x, y, z + 2, 'chim'); set(x, y, z + 3, 'chimT');
      chimney(x, y, z + 4);
    }
    curTag = prevTag;
  }

  /** tagi pól poza siatką: takie pole może leżeć na kilku slotach, a podpis ma dostać tylko raz */
  const fieldTags = new Set<number>();
  /** prostokąty zbudowanych działek i pól (współrzędne świata): z nich liczone są podpisy */
  const regions: number[][] = [];
  /** podpisy z własnym tekstem (World.caption): numer prostokąta w `regions` → tekst */
  const captions = new Map<number, string>();
  function field(x0: number, y0: number, wx: number, wy: number, tag: number, top: (x: number, y: number) => Mat | 0, fn?: () => void) { fieldTags.add(tag); place(x0, y0, wx, wy, tag, top, fn); }
  function place(x0: number, y0: number, wx: number, wy: number, tag: number, top: (x: number, y: number) => Mat | 0, fn?: () => void) {
    regions.push([x0 + PX, y0 + PY, wx, wy]);
    ox = x0 + PX; oy = y0 + PY; curTag = tag;
    for (let y = 0; y < wy; y++) for (let x = 0; x < wx; x++) {
      const m = top(x, y); if (!m) continue;
      set(x, y, 0, m);
      for (let z = -1; z >= -6; z--) { const h = h3(x + ox, y + oy, z); set(x, y, z, z >= -2 ? (h < 0.06 ? 'stoneS' : 'soil') : z >= -4 ? (h < 0.05 ? 'stoneS' : 'soil2') : h3(x >> 1, y, z) < 0.5 ? 'rock' : 'rock2'); }
    }
    fn?.();
    ox = MOX; oy = MOY; curTag = 0;
  }
  const plot = (i: number, j: number, tag: number, top: (x: number, y: number) => Mat, fn?: () => void) => place(SLOT[i], SLOT[j], SAT, SAT, tag, top, fn);

  const w: World = {
    T, tag: (i) => { curTag = i; }, set, get, B, topZ, strata, grass, person, palazzo, plot, field, chimney, rnd,
    caption: (x0, y0, wx, wy, text) => { captions.set(regions.length, text); regions.push([x0 + PX, y0 + PY, wx, wy]); },
    light: (l) => { const o = sc > 1 ? { ...l, x: l.x * sc + ox, y: l.y * sc + oy, z: zs(l.z), r: l.r * sc } : { ...l, x: l.x + ox, y: l.y + oy }; lights.push(o); if (rec && curTag) jr().lights.add(o); },
    bulb: (x, y, z) => { const b = [x * sc + ox, y * sc + oy, sc > 1 ? zs(z) : z]; bulbs.push(b); if (rec && curTag) jr().marks.add(b); },
    remember: (on) => { rec = on; },
    scale: (k) => { sc = Math.max(1, k | 0); },
    seed: (n) => { seed = n; },
    origin: () => [ox - PX, oy - PY],
  };
  return { w, vox, tagG, lights, chimneys, bulbs, T, fieldTags, regions, captions, journals };
}
/** dziennik World.remember dla jednego tagu: zapisy voxeli (trójki w `a`, `n` liczb), światła oraz kominy i lampki pola */
interface Journal { a: Int32Array; n: number; lights: Set<Light>; marks: Set<number[]> }

/* ---------- oświetlenie i posortowana lista statycznych voxeli dla jednego obrotu ---------- */
function buildList(vox: Uint16Array, tagG: Uint8Array, lights: Light[], r: number): List {
  const it = listSteps(vox, tagG, lights, r);
  let s = it.next();
  while (!s.done) s = it.next();
  return s.value;
}
/** buildList w kawałkach: generator oddaje sterowanie co 32 kolumny i po każdym wierszu siatki, między dużymi przydziałami
 *  pamięci i co 64k voxeli przy przepisywaniu posortowanej listy, a gotową listę zwraca na końcu. Plansza liczy tak listę następnego obrotu w wolnych chwilach
 *  (createBoard, opts.turns); wynik jest ten sam co z buildList. */
function* listSteps(vox: Uint16Array, tagG: Uint8Array, lights: Light[], r: number, size = 0): Generator<void, List, void> {
  r &= 3;
  const RX = RXD(r), RY = RYD(r), OX = OXR(r);
  // Świat czytany wprost, bez obróconej kopii: pole (x, y) obrotu r to kolumna świata C0 + x * DX + y * DY
  // (odwrotność rot()). Z zakresami wysokości kolumn pętle omijają powietrze.
  const C0 = r === 0 ? 0 : r === 1 ? (WY - 1) * WN : r === 2 ? (WY - 1) * WN + WN - 1 : WN - 1;
  const DX = r === 0 ? 1 : r === 1 ? -WN : r === 2 ? -1 : WN, DY = r === 0 ? WN : r === 1 ? 1 : r === 2 ? -WN : -1;
  let cols = COLS.get(vox);
  if (!cols) {
    // świat spoza createWorld: zakresy liczone z voxeli
    const bot = new Int16Array(NN).fill(ZMAX), top = new Int16Array(NN).fill(ZMIN - 1);
    for (let zo = 0, z = ZMIN; z < ZMAX; zo += NN, z++) for (let c = 0; c < NN; c++) if (vox[zo + c]) { if (z < bot[c]) bot[c] = z; top[c] = z; }
    COLS.set(vox, (cols = { bot, top }));
  }
  const cBot = cols.bot, cTop = cols.top;
  const G = (x: number, y: number, z: number) => (x < 0 || y < 0 || x >= RX || y >= RY || z < ZMIN || z >= ZMAX ? 0 : vox[(z - ZMIN) * NN + C0 + x * DX + y * DY]);
  // AHEAD[y * RX + x]: najwyższe z voxela w ćwiartce x' ≤ x, y' ≥ y, czyli wszędzie, dokąd promień do słońca jeszcze dojdzie
  // (SUN idzie w stronę mniejszego x i większego y). Promień ponad tą wysokością już niczego nie trafi: koniec marszu.
  // TOP[y * RX + x]: najwyższe z w samej kolumnie (mała tablica w układzie obrotu: promień zagląda do wielkiej tablicy
  // voxeli tylko wtedy, gdy jest nie wyżej niż szczyt kolumny, w której właśnie jest)
  const AHEAD = new Int16Array(NN), TOP = new Int16Array(NN);
  for (let y = RY - 1; y >= 0; y--) for (let x = 0; x < RX; x++) {
    const c = y * RX + x; let v = (TOP[c] = cTop[C0 + x * DX + y * DY]);
    if (x > 0 && AHEAD[c - 1] > v) v = AHEAD[c - 1];
    if (y < RY - 1 && AHEAD[c + RX] > v) v = AHEAD[c + RX];
    AHEAD[c] = v;
  }
  yield;
  const shaded = (px: number, py: number, pz: number) => {
    for (let k = 0; k < 240; k++) {
      px += SUN[0]; py += SUN[1]; pz += SUN[2];
      if (px < 0 || py >= RY || pz >= ZMAX) return false;
      const ix = px | 0, iy = py | 0, fz = Math.floor(pz), c = iy * RX + ix;
      if (fz > AHEAD[c]) return false;
      if (fz <= TOP[c] && vox[(fz - ZMIN) * NN + C0 + ix * DX + iy * DY]) return true;
    }
    return false;
  };
  const src = lights.map((l) => { const p = rot(l.x, l.y, r); return { x: p[0], y: p[1], z: l.z, r: l.r, c: l.c, p: l.p }; });
  // światła w kubełkach 16 × 16 pól: voxel sprawdza tylko te, których zasięg sięga jego kubełka, w tej samej kolejności
  const LB = 16, LBX = Math.ceil(RX / LB), LBY = Math.ceil(RY / LB), LCELL: number[][] = Array.from({ length: LBX * LBY }, () => []);
  src.forEach((q, s) => {
    const x0 = Math.max(0, Math.floor((q.x - q.r) / LB)), x1 = Math.min(LBX - 1, Math.floor((q.x + q.r) / LB));
    const y0 = Math.max(0, Math.floor((q.y - q.r) / LB)), y1 = Math.min(LBY - 1, Math.floor((q.y + q.r) / LB));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) LCELL[cy * LBX + cx].push(s);
  });
  // wyniki w rosnących tablicach typowanych; `size`: spodziewana długość listy (np. z innego obrotu), żeby przy liczeniu
  // w kawałkach tablice nie musiały rosnąć (każde podwojenie to jedno długie kopiowanie)
  let cap = Math.max(1 << 15, size | 0), n = 0;
  let keys = new Int32Array(cap), xs = new Int16Array(cap), ys = new Int16Array(cap), zs = new Int16Array(cap), sums = new Int16Array(cap), tags = new Uint8Array(cap);
  yield;
  let day = new Uint32Array(cap * 5);
  yield;
  let night = new Uint32Array(cap * 5);
  yield;
  const grow = () => {
    cap *= 2;
    const k2 = new Int32Array(cap); k2.set(keys); keys = k2;
    const x2 = new Int16Array(cap); x2.set(xs); xs = x2; const y2 = new Int16Array(cap); y2.set(ys); ys = y2;
    const z2 = new Int16Array(cap); z2.set(zs); zs = z2; const s2 = new Int16Array(cap); s2.set(sums); sums = s2;
    const t2 = new Uint8Array(cap); t2.set(tags); tags = t2;
    const d2 = new Uint32Array(cap * 5); d2.set(day); day = d2; const n2 = new Uint32Array(cap * 5); n2.set(night); night = n2;
  };
  const SH0 = 0.64, SH1 = 0.68, SH2 = 0.82;
  // kolejność y, x, z (zamiast z, y, x): po stabilnym sortowaniu po kluczu wychodzi ta sama lista, bo równe klucze mają
  // równe z i x + y, a takie voxele w obu kolejnościach powstają według rosnącego y
  for (let y = 0; y < RY; y++) {
  for (let x = 0; x < RX; x++) {
  const oc = C0 + x * DX + y * DY, zHi = Math.min(ZMAX - 1, cTop[oc]);
  for (let z = Math.max(ZMIN, cBot[oc]); z <= zHi; z++) {
    const gi = (z - ZMIN) * NN + oc, m = vox[gi]; if (!m) continue;
    const eT = !G(x, y, z + 1), eL = !G(x, y + 1, z), eR = !G(x + 1, y, z);
    if (!eT && !eL && !eR && z !== 0) continue;
    if (n === cap) grow();
    const mt = MATS[m]!, nz = 1 + (h3(x * 1.3 + r, y * 0.7, z) - 0.5) * 2 * mt.noise;
    const b0 = mt.c[0] * nz, b1 = mt.c[1] * nz, b2 = mt.c[2] * nz, o = n * 5;
    keys[n] = (x + y + z) * 256 + z + 16; xs[n] = OX + (x - y) * 2; ys[n] = OY + (x + y) - 2 * (z + 1); zs[n] = z; sums[n] = x + y; tags[n] = tagG[gi];
    n++;
    if (mt.unlit) {
      day[o] = night[o] = pk(b0, b1, b2); day[o + 1] = night[o + 1] = pk(b0 * 0.9, b1 * 0.9, b2 * 0.9); day[o + 2] = night[o + 2] = pk(b0 * 0.86, b1 * 0.86, b2 * 0.86);
      day[o + 3] = night[o + 3] = pk(b0 * 0.7, b1 * 0.7, b2 * 0.7); day[o + 4] = night[o + 4] = pk(b0 * 0.66, b1 * 0.66, b2 * 0.66);
      continue;
    }
    // cieniowanie kontaktowe
    let aT = 1, aL = 1, aR = 1;
    if (eT) aT -= 0.07 * ((G(x - 1, y, z + 1) ? 1 : 0) + (G(x + 1, y, z + 1) ? 1 : 0) + (G(x, y - 1, z + 1) ? 1 : 0) + (G(x, y + 1, z + 1) ? 1 : 0));
    if (eL) aL -= (G(x, y + 1, z - 1) ? 0.12 : 0) + (G(x - 1, y + 1, z) ? 0.08 : 0) + (G(x + 1, y + 1, z) ? 0.08 : 0);
    if (eR) aR -= (G(x + 1, y, z - 1) ? 0.12 : 0) + (G(x + 1, y - 1, z) ? 0.08 : 0) + (G(x + 1, y + 1, z) ? 0.08 : 0);
    const sT = eT && shaded(x + 0.5, y + 0.5, z + 1.02), sL = eL && shaded(x + 0.5, y + 1.02, z + 0.5);
    const fT0 = sT ? SH0 * aT : 1.02 * aT, fT1 = sT ? SH1 * aT : aT, fT2 = sT ? SH2 * aT : 0.97 * aT;
    const fL0 = sL ? ((0.6 * SH0) / 0.64) * aL * 0.92 : 0.9 * aL, fL1 = sL ? ((0.6 * SH1) / 0.64) * aL * 0.92 : 0.885 * aL, fL2 = sL ? ((0.6 * SH2) / 0.64) * aL * 0.92 : 0.86 * aL;
    const fR0 = 0.6 * aR, fR1 = 0.62 * aR, fR2 = 0.7 * aR;
    const hi = eT ? 1.07 : 1, hiR = eT ? 1.12 : 1, lo = G(x, y, z - 1) ? 1 : 0.9;
    day[o] = pk(b0 * fT0, b1 * fT1, b2 * fT2); day[o + 1] = pk(b0 * fL0 * hi, b1 * fL1 * hi, b2 * fL2 * hi); day[o + 2] = pk(b0 * fL0 * lo, b1 * fL1 * lo, b2 * fL2 * lo);
    day[o + 3] = pk(b0 * fR0 * hiR, b1 * fR1 * hiR, b2 * fR2 * hiR); day[o + 4] = pk(b0 * fR0 * lo, b1 * fR1 * lo, b2 * fR2 * lo);
    if (mt.em) {
      const e = mt.em, n2 = 0.9 + h3(x, y, z) * 0.2;
      night[o] = pk(e[0] * n2, e[1] * n2, e[2] * n2); night[o + 1] = pk(e[0] * n2, e[1] * n2 * 0.97, e[2] * n2 * 0.94); night[o + 2] = pk(e[0] * n2 * 0.95, e[1] * n2 * 0.92, e[2] * n2 * 0.88);
      night[o + 3] = pk(e[0] * 0.9, e[1] * 0.86, e[2] * 0.8); night[o + 4] = pk(e[0] * 0.85, e[1] * 0.8, e[2] * 0.74);
      continue;
    }
    let l0 = 0, l1 = 0, l2 = 0;
    if (z >= 0) for (const s of LCELL[((y / LB) | 0) * LBX + ((x / LB) | 0)]) {
      const q = src[s], dx = x - q.x, dy = y - q.y, dz = z - q.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= q.r * q.r) continue;
      let k = 1 - Math.sqrt(d2) / q.r; k = k * k * q.p; l0 += k * q.c[0]; l1 += k * q.c[1]; l2 += k * q.c[2];
    }
    const nT0 = (0.2 + l0) * aT, nT1 = (0.24 + l1) * aT, nT2 = (0.42 + l2) * aT;
    const nL0 = (0.17 + l0 * 0.95) * aL, nL1 = (0.2 + l1 * 0.95) * aL, nL2 = (0.36 + l2 * 0.95) * aL;
    const nR0 = (0.12 + l0 * 0.7) * aR, nR1 = (0.15 + l1 * 0.7) * aR, nR2 = (0.28 + l2 * 0.7) * aR;
    night[o] = pk(b0 * nT0, b1 * nT1, b2 * nT2); night[o + 1] = pk(b0 * nL0 * hi, b1 * nL1 * hi, b2 * nL2 * hi); night[o + 2] = pk(b0 * nL0 * lo, b1 * nL1 * lo, b2 * nL2 * lo);
    night[o + 3] = pk(b0 * nR0 * hiR, b1 * nR1 * hiR, b2 * nR2 * hiR); night[o + 4] = pk(b0 * nR0 * lo, b1 * nR1 * lo, b2 * nR2 * lo);
  }
  // w obróconych widokach dużych plansz jeden wiersz przez góry to kilkadziesiąt ms: krok co 32 kolumny
  if ((x & 31) === 31) yield;
  }
  yield;
  }
  // sortowanie po głębokości przez zliczanie (stabilne: równe klucze w kolejności powstania, jak przy sort); duże przydziały
  // pamięci i przejścia po całej liście rozdzielone, żeby żaden kawałek nie był długi
  let kmin = 0x7fffffff, kmax = -0x7fffffff;
  for (let i = 0; i < n; i++) { const k = keys[i]; if (k < kmin) kmin = k; if (k > kmax) kmax = k; }
  yield;
  const order = new Uint32Array(n);
  if (n) {
    const C = new Int32Array(kmax - kmin + 2);
    for (let i = 0; i < n; i++) C[keys[i] - kmin + 1]++;
    for (let k = 1; k < C.length; k++) C[k] += C[k - 1];
    yield;
    for (let i = 0; i < n; i++) order[C[keys[i] - kmin]++] = i;
  }
  yield;
  const key = new Int32Array(n), X = new Int16Array(n), Y = new Int16Array(n), Z = new Int16Array(n), sum = new Int16Array(n), tag = new Uint8Array(n);
  yield;
  const day5 = new Uint32Array(n * 5);
  yield;
  const night5 = new Uint32Array(n * 5);
  yield;
  const L: List = { r, n, key, X, Y, z: Z, sum, tag, col: [day5, night5], cache: [null, null], depth: null, tagb: null };
  for (let i = 0; i < n; i++) {
    const o = order[i]; L.key[i] = keys[o]; L.X[i] = xs[o]; L.Y[i] = ys[o]; L.z[i] = zs[o]; L.sum[i] = sums[o]; L.tag[i] = tags[o];
    for (let c = 0; c < 5; c++) { L.col[0][i * 5 + c] = day[o * 5 + c]; L.col[1][i * 5 + c] = night[o * 5 + c]; }
    if ((i & 0xffff) === 0xffff) yield;
  }
  return L;
}
function paint(L: List, mode: number, out: Uint32Array, level: number, sweep: number, depth: Int32Array | null, tagb: Uint8Array | null) {
  const col = L.col[mode], X = L.X, Y = L.Y, Z = L.z, S = L.sum;
  for (let i = 0; i < L.n; i++) {
    const z = Z[i]; if (z <= 0 ? S[i] > sweep : z > level) continue;
    const c = i * 5, cT = col[c], p0 = Y[i] * W + X[i], p1 = p0 + W, p2 = p1 + W, p3 = p2 + W;
    out[p0 - 1] = cT; out[p0] = cT; out[p1 - 2] = cT; out[p1 - 1] = cT; out[p1] = cT; out[p1 + 1] = cT;
    out[p2 - 2] = col[c + 1]; out[p2 - 1] = col[c + 1]; out[p2] = col[c + 3]; out[p2 + 1] = col[c + 3];
    out[p3 - 2] = col[c + 2]; out[p3 - 1] = col[c + 2]; out[p3] = col[c + 4]; out[p3 + 1] = col[c + 4];
    if (depth && tagb) {
      const k = L.key[i], t = L.tag[i];
      depth[p0 - 1] = k; depth[p0] = k; depth[p1 - 2] = k; depth[p1 - 1] = k; depth[p1] = k; depth[p1 + 1] = k; depth[p2 - 2] = k; depth[p2 - 1] = k; depth[p2] = k; depth[p2 + 1] = k; depth[p3 - 2] = k; depth[p3 - 1] = k; depth[p3] = k; depth[p3 + 1] = k;
      tagb[p0 - 1] = t; tagb[p0] = t; tagb[p1 - 2] = t; tagb[p1 - 1] = t; tagb[p1] = t; tagb[p1 + 1] = t; tagb[p2 - 2] = t; tagb[p2 - 1] = t; tagb[p2] = t; tagb[p2 + 1] = t; tagb[p3 - 2] = t; tagb[p3 - 1] = t; tagb[p3] = t; tagb[p3 + 1] = t;
    }
  }
}
/** Klatka płynnego obrotu: voxele gotowej listy obrócone o kąt `phi` (radiany) wokół środka świata, rzucone na nowo
 *  i posortowane kubełkowo po głębokości. Kolory ścian zostają z listy (to tylko ułamek sekundy przejścia). */
const TB = (WN + WY + ZMAX - ZMIN + 8) * 4;
let tOrd = new Uint32Array(0), tX = new Int16Array(0), tY = new Int16Array(0), tK = new Uint16Array(0);
const tCnt = new Uint32Array(TB + 1);
function turntable(L: List, mode: number, out: Uint32Array, phi: number) {
  const n = L.n, co = Math.cos(phi), si = Math.sin(phi), col = L.col[mode];
  // środek siatki tego obrotu; na ekranie leży zawsze w kolumnie W / 2
  const OX = OXR(L.r), CX = (RXD(L.r) - 1) / 2, CY = (RYD(L.r) - 1) / 2, CM = (CX + CY) / 2;
  if (tOrd.length < n) { tOrd = new Uint32Array(n); tX = new Int16Array(n); tY = new Int16Array(n); tK = new Uint16Array(n); }
  tCnt.fill(0);
  for (let i = 0; i < n; i++) {
    // współrzędne voxela w siatce tego obrotu odzyskane z rzutu: x - y z kolumny ekranu, x + y z L.sum
    const d = (L.X[i] - OX) / 2, sm = L.sum[i], x = (sm + d) / 2 - CX, y = (sm - d) / 2 - CY, z = L.z[i];
    const xr = co * x - si * y + CM, yr = si * x + co * y + CM;
    tX[i] = Math.round(W / 2 + (xr - yr) * 2); tY[i] = Math.round(OY + xr + yr - 2 * (z + 1));
    const k = Math.max(0, Math.min(TB, ((xr + yr + z - ZMIN + 4) * 4) | 0)); tK[i] = k; tCnt[k]++;
  }
  for (let k = 0, acc = 0; k <= TB; k++) { const c = tCnt[k]; tCnt[k] = acc; acc += c; }
  for (let i = 0; i < n; i++) tOrd[tCnt[tK[i]]++] = i;
  for (let j = 0; j < n; j++) {
    const i = tOrd[j], X = tX[i], Y = tY[i];
    if (X < 2 || X > W - 2 || Y < 0 || Y > H - 4) continue;
    const c = i * 5, cT = col[c], p0 = Y * W + X, p1 = p0 + W, p2 = p1 + W, p3 = p2 + W;
    out[p0 - 1] = cT; out[p0] = cT; out[p1 - 2] = cT; out[p1 - 1] = cT; out[p1] = cT; out[p1 + 1] = cT;
    out[p2 - 2] = col[c + 1]; out[p2 - 1] = col[c + 1]; out[p2] = col[c + 3]; out[p2 + 1] = col[c + 3];
    out[p3 - 2] = col[c + 2]; out[p3 - 1] = col[c + 2]; out[p3] = col[c + 4]; out[p3 + 1] = col[c + 4];
  }
}
function cached(L: List, mode: number) {
  if (!L.cache[mode]) {
    const c = new Uint32Array(W * H), first = !L.depth;
    if (first) { L.depth = new Int32Array(W * H); L.tagb = new Uint8Array(W * H); }
    // cała scena: sufit i zasięg gruntu z wymiarów świata (stałe 999 ucinały grunt na planszach, w których x + y > 999)
    paint(L, mode, c, ZMAX + 1, WN + WY + 4, first ? L.depth : null, first ? L.tagb : null);
    L.cache[mode] = c;
  }
  return L.cache[mode]!;
}

/* ---------- niebo ---------- */
function makeSky(stops: string[]) {
  const out = new Uint32Array(W * H), c = stops.map(pkh), n = c.length - 1;
  for (let y = 0; y < H; y++) { const f = (y / (H - 1)) * n, i = Math.min(n - 1, Math.floor(f)), fr = f - i; for (let x = 0; x < W; x++) out[y * W + x] = fr > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? c[i + 1] : c[i]; }
  return out;
}
function makeSkies() {
  const SKY = [makeSky(['#dde3dd', '#e4e7dd', '#eae9dc', '#efecdd', '#f3efe2', '#f6f1e5']), makeSky(['#060a20', '#0a1030', '#101840', '#182252', '#222e66', '#2e3a78'])];
  for (let i = 0; i < 220; i++) { const x = (h3(i, 1, 2) * W) | 0, y = (h3(i, 3, 4) * H * 0.8) | 0; SKY[1][y * W + x] = pkh(i % 7 ? '#aab4e6' : '#fff6c0'); }
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 84) SKY[1][(44 + y) * W + W - 70 + x] = pkh((x + 3) * (x + 3) + (y - 2) * (y - 2) < 9 || (x - 4) * (x - 4) + (y + 4) * (y + 4) < 5 ? '#d6d0b0' : '#f4f0d8');
  return SKY;
}
function makeClouds() {
  return Array.from({ length: 10 }, (_, i) => {
    const w = 44 + ((h3(i, 7, 7) * 40) | 0), h = 16, m = new Uint8Array(w * h);
    for (let k = 0; k < 6; k++) { const cx = 8 + h3(i, k, 1) * (w - 16), cy = 9 + h3(i, k, 2) * 3, r = 4 + h3(i, k, 3) * 4; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot(x - cx, (y - cy) * 1.5) <= r && y <= 12) m[y * w + x] = 1; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] && (y + 2 >= h || !m[(y + 2) * w + x])) m[y * w + x] = 2;
    // duże płótno (Geo.ui): chmura U razy większa i szybsza, żeby na ekranie wyglądała jak na zwykłej planszy
    if (U !== 1) { const w2 = w * U, h2 = h * U, m2 = new Uint8Array(w2 * h2); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) m2[y * w2 + x] = m[((y / U) | 0) * w + ((x / U) | 0)]; return { w: w2, h: h2, m: m2, y: 10 + ((h3(i, 4, 4) * H * 0.55) | 0), sp: (1.5 + h3(i, 5, 5) * 2.5) * U, off: h3(i, 6, 6) * (W + 100) }; }
    return { w, h, m, y: 10 + ((h3(i, 4, 4) * H * 0.55) | 0), sp: 1.5 + h3(i, 5, 5) * 2.5, off: h3(i, 6, 6) * (W + 100) };
  });
}

/** Board.hide na samym świecie: dla każdego tagu przywraca z dziennika World.remember voxele sprzed budowy pola, tylko tam,
 *  gdzie wciąż stoi to, co pole zostawiło (późniejsze zapisy innych pól zostają). Każda przywracana wartość przeszła kiedyś
 *  przez set1 w tym samym miejscu, więc zakresy kolumn (COLS) zostają ważne. Zwraca, czym to cofnąć (unhideFields), oraz
 *  światła, kominy i lampki schowanych pól. */
function hideFields(vox: Uint16Array, tagG: Uint8Array, journals: Map<number, Journal>, tags: number[]) {
  const ui: number[] = [], uv: number[] = [], lights = new Set<Light>(), marks = new Set<number[]>();
  for (const tag of tags) {
    const j = journals.get(tag); if (!j) continue;
    j.lights.forEach((l) => lights.add(l)); j.marks.forEach((m) => marks.add(m));
    // od końca: pierwszy zapis danego voxela to ostatni (co pole zostawiło), ostatni to najwcześniejszy (co było przedtem)
    const last = new Map<number, number>(), first = new Map<number, number>();
    for (let k = j.n - 3; k >= 0; k -= 3) { const i = j.a[k]; if (!last.has(i)) last.set(i, j.a[k + 2]); first.set(i, j.a[k + 1]); }
    for (const [i, nv] of last) {
      if (vox[i] !== nv || (nv && tagG[i] !== tag)) continue;
      const ov = first.get(i)!;
      ui.push(i); uv.push(vox[i] | (tagG[i] << 16));
      vox[i] = ov & 0xffff; tagG[i] = ov >>> 16;
    }
  }
  return { undo: { i: Int32Array.from(ui), v: Int32Array.from(uv) }, lights, marks };
}
/** cofa hideFields; od końca, żeby voxel przywracany przez dwa pola wrócił do stanu sprzed pierwszego */
function unhideFields(vox: Uint16Array, tagG: Uint8Array, undo: { i: Int32Array; v: Int32Array }) {
  for (let k = undo.i.length - 1; k >= 0; k--) { const i = undo.i[k], v = undo.v[k]; vox[i] = v & 0xffff; tagG[i] = v >>> 16; }
}

/* ---------- plansza na canvasie ---------- */
/** Buduje miasto i rysuje je na canvasie 912×512, od razu gotowe (bez animacji budowy, decyzja Szymona 2026-12-09).
 *  `opts.t`: sekunda animacji, od której zacząć, tylko do zrzutów ekranu (?cpt); domyślnie plansza jest już zbudowana.
 *  `opts.noLabel`: bez nazwy miasta w rogu. `opts.clear`: przezroczyste tło zamiast nieba i chmur (scena położona na makiecie
 *  regionu, capitals/regions). */
function createBoard(cv: HTMLCanvasElement, city: City, opts: { night?: boolean; rotation?: number; t?: number; noLabel?: boolean; clear?: boolean; only?: (x: number, y: number) => boolean; turns?: boolean; noDim?: boolean } = {}): Board {
  cv.width = W; cv.height = H;
  const screen = cv.getContext('2d')!;
  const img = screen.createImageData(W, H), buf = new Uint32Array(img.data.buffer);
  // `ctx` to płótno nakładek poza ekranem (podpisy działek, kompas, etykieta, nazwa miasta), nakładane na `screen`: patrz „klatki”
  const ov = document.createElement('canvas'); ov.width = W; ov.height = H;
  const ctx = ov.getContext('2d')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const world = createWorld(TAGS);
  const acts = city.build(world.w);
  const { vox, tagG, lights, chimneys, bulbs } = world;
  // opts.only(x, y): które pola świata zostają (bez dopłaty `pad`); z całej planszy zostaje jedna działka albo kafel główny,
  // osadzane potem na makiecie regionu (zbliżenia Sycylii 2D, regions/sicilia-2d.ts). Reszta voxeli, świateł, kominów i aktorów znika.
  const only = opts.only, inOnly = (x: number, y: number) => !only || only(x - PX, y - PY);
  if (only) {
    for (let z = 0; z < NZ; z++) for (let y = 0; y < WY; y++) for (let x = 0; x < WN; x++) if (!inOnly(x, y)) { const i = z * NN + y * WN + x; vox[i] = 0; tagG[i] = 0; }
    const keep = <V,>(a: V[], f: (v: V) => boolean) => { let n = 0; for (const v of a) if (f(v)) a[n++] = v; a.length = n; };
    keep(lights, (l) => inOnly(l.x, l.y)); keep(chimneys, (c) => inOnly(c[0], c[1])); keep(bulbs, (c) => inOnly(c[0], c[1]));
  }

  // kolory aktorów: [dzień, noc] × [góra, lewa, prawa]
  const DYN = MATS.map((m) => m && [0, 1].map((mode) => {
    let c = m.c;
    if (mode === 1 && !m.unlit) c = m.em ? m.em : [c[0] * 0.42, c[1] * 0.44, c[2] * 0.6];
    return [pk(c[0], c[1], c[2]), pk(c[0] * 0.86, c[1] * 0.86, c[2] * 0.86), pk(c[0] * 0.66, c[1] * 0.67, c[2] * 0.72)];
  }));
  const SKY = makeSkies(), CLOUDS = makeClouds();
  const CC = [[pkh('#fffdf7'), pkh('#e4ddcb')], [pkh('#283364'), pkh('#1e2852')]];
  // Board.hide: listy rysowania są na wariant planszy (klucz: schowane tagi po przecinku, '' = cała plansza). Zostają cała
  // plansza i wariant pokazany; `lists` to listy wariantu pokazanego. Świat (vox, tagG) jest zawsze w stanie wariantu
  // `voxKey`; gdy różni się od pokazanego, lista nowego wariantu liczy się w tle (`pending`), a do tego czasu widać stary.
  const variants = new Map<string, (List | undefined)[]>([['', []]]);
  let lists = variants.get('')!, shownKey = '', voxKey = '', vLights = lights, hidMarks: Set<number[]> | null = null;
  let undo: { i: Int32Array; v: Int32Array } | null = null;
  let pending: { key: string; r: number; it: Generator<void, List, void> | null } | null = null;
  // opts.turns (plansza z przyciskiem ROTATE): lista następnego obrotu liczy się zawczasu, w kawałkach w wolnych chwilach,
  // tylko gdy plansza jest widoczna i stoi (nie w trakcie obrotu), więc kliknięcie nie czeka na buildList (na dużych planszach
  // ponad sekundę). Najwyżej jedna lista naprzód; niedokończona nie trafia do `lists`, kliknięcie wcześniej dokończy ją od razu.
  let ahead: { r: number; it: Generator<void, List, void> } | null = null, aheadId = 0;
  const list = (r: number) => {
    // świat jest już w stanie nowego wariantu: listy starego nie da się policzyć, więc najpierw nowy
    if (!lists[r] && pending) settle();
    if (!lists[r]) {
      if (ahead && ahead.r === r) { let s = ahead.it.next(); while (!s.done) s = ahead.it.next(); lists[r] = s.value; ahead = null; }
      else lists[r] = buildList(vox, tagG, vLights, r);
    }
    return lists[r]!;
  };
  /** kończy od razu listę czekającego wariantu i go pokazuje */
  function settle() {
    const p = pending!, L = variants.get(p.key)!;
    pending = null;
    if (!L[p.r]) { if (p.it) { let s = p.it.next(); while (!s.done) s = p.it.next(); L[p.r] = s.value; } else L[p.r] = buildList(vox, tagG, vLights, p.r); }
    show(p.key);
  }
  // tło sceny (`back`) jest zapamiętane pod obrotem i trybem, nie pod listą: po zmianie wariantu liczy się od nowa
  // w pamięci zostają tylko cała plansza, wariant pokazany i czekający (lista wariantu z buforami płótna to przy dużych płótnach ok. 95 MB)
  function show(key: string) {
    lists = variants.get(key)!; shownKey = key; boxes.clear(); backKey = ''; needFull = true; kick();
    for (const k of [...variants.keys()]) if (k && k !== key && k !== voxKey) variants.delete(k);
  }
  const ric = typeof requestIdleCallback === 'function';
  function prepareNext() {
    if (dead || aheadId || (!pending && (!opts.turns || lists[(rotation + 1) & 3]))) return;
    aheadId = ric ? requestIdleCallback(stepAhead) : window.setTimeout(stepAhead, 8);
  }
  function stepAhead(dl?: IdleDeadline) {
    aheadId = 0;
    if (dead || !visible) return; // wraca z następną klatką po pojawieniu się planszy
    // kawałek najwyżej 10 ms; bez requestIdleCallback (Safari) 8 ms z 8 ms przerwy, żeby nie opóźniać reakcji na kliknięcie
    const end = performance.now() + (dl ? Math.min(10, dl.timeRemaining()) : 8);
    if (pending) {
      const p = pending;
      p.it ??= listSteps(vox, tagG, vLights, p.r, ((lists[p.r]?.n ?? 0) * 1.1) | 0);
      do {
        const s = p.it.next();
        if (s.done) { variants.get(p.key)![p.r] = s.value; pending = null; show(p.key); return; }
      } while (performance.now() < end);
      prepareNext();
      return;
    }
    const r = (rotation + 1) & 3;
    if (lists[r]) return;
    if (turn) { prepareNext(); return; }
    // tablice od razu na długość listy bieżącego obrotu z zapasem (listy obrotów różnią się o kilka procent)
    if (!ahead || ahead.r !== r) ahead = { r, it: listSteps(vox, tagG, vLights, r, ((lists[rotation]?.n ?? 0) * 1.1) | 0) };
    do {
      const s = ahead.it.next();
      if (s.done) { lists[r] = s.value; ahead = null; return; }
    } while (performance.now() < end);
    prepareNext();
  }
  /** Świat w stan wariantu `tags`: cofa poprzedni wariant i chowa pola z dziennika (hideFields) */
  function hideWorld(tags: number[]) {
    if (undo) { unhideFields(vox, tagG, undo); undo = null; }
    vLights = lights; hidMarks = null;
    if (!tags.length) return;
    const h = hideFields(vox, tagG, world.journals, tags);
    undo = h.undo; hidMarks = h.marks;
    vLights = lights.filter((l) => !h.lights.has(l));
  }

  let sprites: Record<string, HTMLCanvasElement> | undefined;
  let signs: Sign[] = [], signRects: [number, number, number, number, Sign][] = [], labelRect: number[] | null = null;
  let rotation = (opts.rotation ?? 0) & 3, night = !!opts.night, speed = 1, hoverTag = 0, raf = 0, dead = false, quiet = false;
  let t0 = performance.now() - (opts.t ?? T_BUILT) * 1000;
  // trwający płynny obrót: z którego obrotu i od kiedy (rotation to już obrót docelowy)
  const TURN_MS = 450;
  let turn: { from: number; t0: number } | null = null;

  function dynamic(t: number) {
    const a = acts.actors?.(t) ?? [];
    for (let i = 0; i < a.length; i += 4) { a[i] += MOX; a[i + 1] += MOY; }
    const n0 = a.length;
    acts.plotActors?.(t, a);
    if (PX || PY) for (let i = n0; i < a.length; i += 4) { a[i] += PX; a[i + 1] += PY; }
    if (only) { let n = 0; for (let i = 0; i < a.length; i += 4) if (inOnly(a[i], a[i + 1])) { a[n] = a[i]; a[n + 1] = a[i + 1]; a[n + 2] = a[i + 2]; a[n + 3] = a[i + 3]; n += 4; } a.length = n; }
    // dym z kominów
    chimneys.forEach((c, i) => { const [x, y, z, on] = c; if (!on || hidMarks?.has(c)) return; for (let k = 0; k < 3; k++) { const p = (t * 0.35 + k / 3 + i * 0.17) % 1; a.push(x + Math.round(p * 3), y - Math.round(p * 2), z + Math.round(p * 8), p < 0.5 ? M.smoke2 : M.smoke1); } });
    // lampki
    const ph = (t * 2.2) | 0;
    bulbs.forEach((b, i) => { const [x, y, z] = b, k = (ph + i) % 4; if (k < 3 && !hidMarks?.has(b)) a.push(x, y, z, [M.bulbR, M.bulbY, M.bulbB][k]); });
    return a;
  }

  // ---------- klatki ----------
  // Gotowa plansza (po budowie, poza obrotem) nie maluje co klatkę całego płótna. Tło (niebo i scena, z podświetleniem
  // wskazanej działki) leży w buforze `back` i wraca tylko w kafelkach TILE × TILE, w których coś się zmieniło: aktorzy,
  // dym, lampki, chmury, iskra, pulsujący obrys, kołysząca się etykieta. putImageData wysyła tylko te prostokąty, więc koszt
  // klatki zależy od tego, co się rusza, a nie od wielkości planszy. Nakładki 2D (podpisy działek, kompas, etykieta, nazwa
  // miasta) leżą na płótnie `ov` (kontekst `ctx`) poza ekranem: rysowane tylko po zmianie, nakładane na każdy wysłany prostokąt.
  // Ruch w gotowej planszy chodzi w 15 klatkach na sekundę (pikselowy ruch i tak skacze co voxel); budowa i obrót w pełnym
  // tempie, a zmiana stanu (kursor, noc, szyldy, przewinięcie) rysuje się od razu. Gdy płótna nie widać, pętla stoi.
  const AMBIENT_MS = 1000 / 15, TILE = 16, GAP_T = 4, TW = Math.ceil(W / TILE), TH = Math.ceil(H / TILE), dirty = new Uint8Array(TW * TH);
  let back: Uint32Array | null = null, backKey = '', ovKey = '', ovBob = 0, signsVer = 0;
  let needFull = true, urgent = true, lastDraw = 0, visible = true, prevPulse = -1;
  let prevAct = new Set<number>(), prevCloud: number[] = [];
  /** prostokąty narysowanych nakładek [x0, y0, x1, y1): płótno `ov` nakładamy tylko tam, gdzie wysłany prostokąt je przecina */
  let ovRects: number[] = [];

  /** zaznacza kafelki pod prostokątem pikseli [x0, x1] × [y0, y1] (włącznie) */
  function mark(x0: number, y0: number, x1: number, y1: number) {
    const a = Math.max(0, (x0 / TILE) | 0), b = Math.min(TW - 1, (x1 / TILE) | 0), c = Math.max(0, (y0 / TILE) | 0), d = Math.min(TH - 1, (y1 / TILE) | 0);
    for (let ty = c; ty <= d; ty++) for (let tx = a; tx <= b; tx++) dirty[ty * TW + tx] = 1;
  }
  /** zaznaczone kafelki jako prostokąty pikseli [x0, y0, x1, y1) (ciągi w wierszu, sklejane w pionie, gdy się pokrywają) */
  function runs(): number[] {
    const out: number[] = []; let prevRow: number[] = [];
    for (let ty = 0; ty < TH; ty++) {
      const row: number[] = [];
      for (let tx = 0; tx < TW;) {
        if (!dirty[ty * TW + tx]) { tx++; continue; }
        // ciąg zaznaczonych kafelków; przerwy do GAP kafelków wchodzą do niego (wysłanie paru zbędnych pikseli jest tańsze
        // niż osobne wywołanie putImageData, a bufor poza zaznaczeniem i tak zgadza się z ekranem)
        let e = tx + 1;
        for (let k = e; k < TW && k <= e + GAP_T; k++) if (dirty[ty * TW + k]) e = k + 1;
        const x0 = tx * TILE, x1 = Math.min(W, e * TILE), y1 = Math.min(H, (ty + 1) * TILE);
        const j = prevRow.find((q) => out[q] === x0 && out[q + 2] === x1);
        if (j !== undefined) { out[j + 3] = y1; row.push(j); } else { row.push(out.length); out.push(x0, ty * TILE, x1, y1); }
        tx = e;
      }
      prevRow = row;
    }
    return out;
  }
  // chmura wchodzi i schodzi za lewą krawędzią płótna (zapas w jednostkach nakładek, Geo.ui)
  const cloudX = (c: (typeof CLOUDS)[number], now: number) => Math.floor((((now / 1000) * c.sp + c.off) % (W + 100 * U)) - 80 * U);
  /** chmura na niebie; `scene`: tylko tam, gdzie nie ma sceny (chmura leży za miastem) */
  function cloud(c: (typeof CLOUDS)[number], x0: number, mode: number, scene: Uint32Array | null) {
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
      const v = c.m[y * c.w + x], xx = x0 + x, i = (c.y + y) * W + xx;
      if (v && xx >= 0 && xx < W && (!scene || !scene[i])) buf[i] = CC[mode][v - 1];
    }
  }
  /** nakładki 2D na płótnie `ov` (`ctx`); przy okazji ustawia prostokąty szyldów i etykiety (do trafiania kursorem) */
  function drawOverlay(t: number, settled: boolean, box: number[] | null, own: Sign[], bob: number) {
    if (U !== 1) ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // od tu wszystko w jednostkach nakładek (U pikseli płótna); prostokąty do trafiania i odświeżania zostają w pikselach płótna
    if (U !== 1) { ctx.setTransform(U, 0, 0, U, 0, 0); ctx.imageSmoothingEnabled = false; }
    signRects = []; labelRect = null; ovRects = [];
    if (settled && !quiet) {
      for (const l of plotLabels(rotation)) if (l.tag !== hoverTag) chip(l.text, l.x, l.y);
      compass(rotation);
    }
    if (box && !quiet) label(TAGS[hoverTag]?.name ?? '', box[4] / U, box[5] / U, bob, own);
    if (t >= T_BUILT && !opts.noLabel) {
      ctx.font = '8px "Press Start 2P", ui-monospace, monospace'; ctx.textBaseline = 'top';
      ovRect(9, HU - 23, Math.max(60, 13 + Math.ceil(ctx.measureText(city.label).width)), HU - 9);
      ctx.fillStyle = '#1b1410'; ctx.fillText(city.label, 11, HU - 21); ctx.fillStyle = night ? '#ffe08a' : '#fff8e6'; ctx.fillText(city.label, 10, HU - 22);
      ctx.fillStyle = '#cf3b22'; ctx.fillRect(10, HU - 12, 16, 2); ctx.fillStyle = '#fff8e6'; ctx.fillRect(26, HU - 12, 16, 2); ctx.fillStyle = '#5b9a2e'; ctx.fillRect(42, HU - 12, 16, 2);
    }
  }
  /** prostokąt nakładki (jednostki nakładek) do odświeżania, w pikselach płótna */
  const ovRect = (x0: number, y0: number, x1: number, y1: number) => { ovRects.push(x0 * U, y0 * U, x1 * U, y1 * U); };
  // zapas na cień, strzałkę i kołysanie etykiety, w jednostkach nakładek
  const markLabel = () => { const a = labelRect; if (a) mark(a[0] - U, a[1] - 8 * U, a[0] + a[2] + 3 * U, a[1] + a[3] + 8 * U); };

  function frame(now: number) {
    raf = 0;
    if (dead) return;
    let t = ((now - t0) / 1000) * speed;
    if (reduced) t = 60;
    const settled = t >= T_BUILT && !(turn && now - turn.t0 < TURN_MS);
    if (settled && !urgent && !needFull && now - lastDraw < AMBIENT_MS) { if (visible) raf = requestAnimationFrame(frame); return; }
    urgent = false; lastDraw = now;
    const mode = night ? 1 : 0, L = list(rotation);
    if (!settled) {
      // budowa i płynny obrót: całe płótno co klatkę, bez nakładek poza nazwą miasta
      if (opts.clear) buf.fill(0); else buf.set(SKY[mode]);
      if (!opts.clear) for (const c of CLOUDS) cloud(c, cloudX(c, now), mode, null);
      if (t < T_BUILT) {
        const sweep = Math.min(1, t / T_FLOOR) * (WN + WY + 4), level = t < T_FLOOR ? 0 : ease((t - T_FLOOR) / (T_BUILT - T_FLOOR)) * (ZMAX + 1);
        paint(L, mode, buf, level, sweep, null, null);
      } else {
        // pierwsza połowa: lista obrotu wyjściowego obrócona o φ, druga: docelowa obrócona o φ − 90°, więc na końcu obraz
        // zgadza się co do piksela ze zwykłym rzutem
        const phi = ease((now - turn!.t0) / TURN_MS) * (Math.PI / 2);
        if (phi < Math.PI / 4) turntable(list(turn!.from), mode, buf, phi);
        else turntable(L, mode, buf, phi - Math.PI / 2);
      }
      const key = `b|${t >= T_BUILT}|${night}`;
      if (key !== ovKey) { ovKey = key; drawOverlay(t, false, null, [], 0); }
      screen.putImageData(img, 0, 0); screen.drawImage(ov, 0, 0);
      needFull = true;
    } else {
      turn = null;
      settledFrame(now, t, mode, L);
      // wariant (Board.hide) trzyma tylko obrót bieżący i przygotowany następny: lista z buforami płótna to przy dużych płótnach ok. 80 MB
      if (shownKey) for (let r = 0; r < 4; r++) if (r !== rotation && r !== ((rotation + 1) & 3)) lists[r] = undefined;
      prepareNext();
    }
    if (!reduced && visible) raf = requestAnimationFrame(frame);
  }

  function settledFrame(now: number, t: number, mode: number, L: List) {
    const c = cached(L, mode), dep = L.depth!, tb = L.tagb!;
    // tło: niebo i scena; podświetlona działka rozjaśniona, reszta przygaszona do ~60%
    const bk = `${rotation}|${mode}|${hoverTag}`;
    if (bk !== backKey) {
      backKey = bk; needFull = true;
      const b = (back ??= new Uint32Array(W * H)), sky = SKY[mode];
      for (let i = 0; i < W * H; i++) {
        const v = c[i];
        // opts.noDim: reszta planszy bez przyciemnienia, samo rozjaśnienie i obrys miejsca (zbliżenie nad mapą 2D Sycylii)
        b[i] = !v ? (opts.clear ? 0 : sky[i]) : !hoverTag ? v : tb[i] === hoverTag ? (v - ((v >>> 3) & 0x1f1f1f) + 0x1f1f1f) | 0xff000000 : opts.noDim ? v : (((v >>> 1) & 0x7f7f7f) + ((v >>> 3) & 0x1f1f1f)) | 0xff000000;
      }
    }
    // nakładki: przerysowane przy zmianie stanu (wtedy cała klatka), a przy samym kołysaniu etykiety tylko jej okolica
    vx = viewX();
    const box = hoverTag ? bbox(rotation, hoverTag) : null;
    // szyldy dań tylko we wskazanej działce, w jej etykiecie (przy małej skali planszy nie dałoby się w nie trafić)
    const own = (cv.getBoundingClientRect().width / W) * U >= 0.7 ? signs.filter((g) => g.tag === hoverTag) : [];
    const bob = box && !quiet && !reduced ? Math.round(Math.sin(now / 260) * 2) : 0;
    const key = `s|${quiet}|${hoverTag}|${rotation}|${night}|${vx[0]}|${vx[1]}|${own.length}|${signsVer}`;
    if (key !== ovKey) { ovKey = key; ovBob = bob; needFull = true; drawOverlay(t, true, box, own, bob); }
    else if (bob !== ovBob) { markLabel(); ovBob = bob; drawOverlay(t, true, box, own, bob); markLabel(); }
    let full = needFull || reduced;
    needFull = false;

    // chmury: kafelki starego i nowego miejsca, gdy się przesunęła
    const cx = opts.clear ? [] : CLOUDS.map((k) => cloudX(k, now));
    if (!full) cx.forEach((x, i) => { if (x !== prevCloud[i]) { const k = CLOUDS[i]; mark(prevCloud[i] ?? x, k.y, (prevCloud[i] ?? x) + k.w - 1, k.y + k.h - 1); mark(x, k.y, x + k.w - 1, k.y + k.h - 1); } });
    prevCloud = cx;
    // aktorzy z testem głębi względem statycznej sceny; kafelki voxeli, które się pojawiły albo zniknęły od ostatniej klatki
    const a = dynamic(now / 1000), n = a.length / 4, items: number[][] = [], cur = new Set<number>();
    for (let i = 0; i < n; i++) {
      const p = rot(a[i * 4], a[i * 4 + 1], rotation), z = a[i * 4 + 2], X = OXR(rotation) + (p[0] - p[1]) * 2, Y = OY + p[0] + p[1] - 2 * (z + 1), m = a[i * 4 + 3];
      if (!DYN[m] || Y < 0 || Y > H - 4 || X < 2 || X > W - 2) continue;
      items.push([(p[0] + p[1] + z) * 256 + z + 16, X, Y, m]);
      cur.add(((m * 256 + z + 32) * 4096 + Y) * 8192 + X);
    }
    if (!full) {
      for (const k of cur) if (!prevAct.has(k)) { const X = k % 8192, Y = Math.floor(k / 8192) % 4096; mark(X - 2, Y, X + 1, Y + 3); }
      for (const k of prevAct) if (!cur.has(k)) { const X = k % 8192, Y = Math.floor(k / 8192) % 4096; mark(X - 2, Y, X + 1, Y + 3); }
    }
    prevAct = cur;
    // iskra na szczycie
    let spark: number[] | null = null;
    if (city.sparkle) {
      const s = city.sparkle, p = rot(s[0] + MOX, s[1] + MOY, rotation);
      spark = [OXR(rotation) + (p[0] - p[1]) * 2 - 1, OY + p[0] + p[1] - 2 * (s[2] + 1) - 2];
      if (!full) mark(spark[0] - 2, spark[1] - 2, spark[0] + 2, spark[1] + 2);
    }
    // obrys działki pulsuje między czerwienią a kremem
    const ph = reduced ? 1 : ((now / 380) | 0) % 2;
    if (box && !full && ph !== prevPulse) mark(box[0] - 3, box[1] - 3, box[2] + 3, box[3] + 3);
    prevPulse = box ? ph : -1;

    // przywrócenie tła: całe albo w zaznaczonych prostokątach (gdy zaznaczone ponad pół płótna, taniej całe)
    let rects: number[] = [];
    if (!full) {
      rects = runs();
      let area = 0; for (let i = 0; i < rects.length; i += 4) area += (rects[i + 2] - rects[i]) * (rects[i + 3] - rects[i + 1]);
      if (area > (W * H) / 2) full = true;
    }
    dirty.fill(0);
    if (full) buf.set(back!);
    else for (let i = 0; i < rects.length; i += 4) { const x0 = rects[i], x1 = rects[i + 2]; for (let y = rects[i + 1]; y < rects[i + 3]; y++) buf.set(back!.subarray(y * W + x0, y * W + x1), y * W + x0); }

    if (!opts.clear) CLOUDS.forEach((k, i) => cloud(k, cx[i], mode, c));
    items.sort((p, q) => p[0] - q[0]);
    for (const it of items) {
      const k = it[0], col = DYN[it[3]]![mode], p0 = it[2] * W + it[1], p1 = p0 + W, p2 = p1 + W, p3 = p2 + W;
      if (k >= dep[p0 - 1]) buf[p0 - 1] = col[0]; if (k >= dep[p0]) buf[p0] = col[0];
      if (k >= dep[p1 - 2]) buf[p1 - 2] = col[0]; if (k >= dep[p1 - 1]) buf[p1 - 1] = col[0]; if (k >= dep[p1]) buf[p1] = col[0]; if (k >= dep[p1 + 1]) buf[p1 + 1] = col[0];
      if (k >= dep[p2 - 2]) buf[p2 - 2] = col[1]; if (k >= dep[p2 - 1]) buf[p2 - 1] = col[1]; if (k >= dep[p2]) buf[p2] = col[2]; if (k >= dep[p2 + 1]) buf[p2 + 1] = col[2];
      if (k >= dep[p3 - 2]) buf[p3 - 2] = col[1]; if (k >= dep[p3 - 1]) buf[p3 - 1] = col[1]; if (k >= dep[p3]) buf[p3] = col[2]; if (k >= dep[p3 + 1]) buf[p3 + 1] = col[2];
    }
    if (spark) {
      const [sx, sy] = spark, f = ((now / 90) | 0) % 10, w = pkh(night ? '#fff6a0' : '#ffffff');
      if (f < 5 && sy > 4) { buf[sy * W + sx] = w; if (f > 0) { buf[sy * W + sx - 1] = w; buf[sy * W + sx + 1] = w; buf[(sy - 1) * W + sx] = w; buf[(sy + 1) * W + sx] = w; } if (f === 2 || f === 3) { buf[sy * W + sx - 2] = w; buf[sy * W + sx + 2] = w; buf[(sy - 2) * W + sx] = w; buf[(sy + 2) * W + sx] = w; } }
    }
    // obrys: piksele tuż za brzegiem działki (po aktorach, żeby nic go nie zasłoniło)
    if (box) {
      const pulse = ph ? pkh('#fff1b8') : pkh('#cf3b22'), dark = pkh('#1b1410');
      for (let y = Math.max(1, box[1] - 1); y <= Math.min(H - 2, box[3] + 1); y++) for (let x = Math.max(1, box[0] - 1); x <= Math.min(W - 2, box[2] + 1); x++) {
        const i = y * W + x; if (tb[i] === hoverTag) continue;
        if (tb[i - 1] === hoverTag || tb[i + 1] === hoverTag || tb[i - W] === hoverTag || tb[i + W] === hoverTag) buf[i] = pulse;
        else if (tb[i - 2] === hoverTag || tb[i + 2] === hoverTag || tb[i - 2 * W] === hoverTag || tb[i + 2 * W] === hoverTag) buf[i] = dark;
      }
    }

    if (full) { screen.putImageData(img, 0, 0); screen.drawImage(ov, 0, 0); }
    else {
      for (let i = 0; i < rects.length; i += 4) screen.putImageData(img, 0, 0, rects[i], rects[i + 1], rects[i + 2] - rects[i], rects[i + 3] - rects[i + 1]);
      for (let i = 0; i < rects.length; i += 4) for (let j = 0; j < ovRects.length; j += 4) {
        const x0 = Math.max(rects[i], ovRects[j]), y0 = Math.max(rects[i + 1], ovRects[j + 1]), x1 = Math.min(rects[i + 2], ovRects[j + 2], W), y1 = Math.min(rects[i + 3], ovRects[j + 3], H);
        if (x1 > x0 && y1 > y0) screen.drawImage(ov, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
      }
    }
  }
  /** Działka na ekranie dla danego obrotu, liczona raz: prostokąt [x0, y0, x1, y1] i kotwica etykiety [x, y]
   *  (środek ciężkości w poziomie, najwyższy piksel działki w pasie ±8 px wokół niego). */
  const boxes = new Map<number, number[] | null>();
  function bbox(r: number, tag: number) {
    const key = r * 256 + tag;
    if (!boxes.has(key)) {
      // bufor działek powstaje przy pierwszym rysowaniu danego obrotu; zaraz po obrocie może go jeszcze nie być
      const L = list(r); if (!L.tagb) cached(L, night ? 1 : 0);
      const tb = L.tagb!; let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tb[y * W + x] === tag) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) { boxes.set(key, null); return null; }
      let sx = 0, n = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (tb[y * W + x] === tag) { sx += x; n++; }
      const ax = Math.round(sx / n); let ay = y1;
      for (let y = y0; y <= y1 && ay === y1; y++) for (let x = Math.max(x0, ax - 8); x <= Math.min(x1, ax + 8); x++) if (tb[y * W + x] === tag) { ay = y; break; }
      // przedni róg: środek najniższych pikseli działki (tam wisi szyld z daniami)
      let bx = 0, bn = 0;
      for (let y = Math.max(y0, y1 - 2); y <= y1; y++) for (let x = x0; x <= x1; x++) if (tb[y * W + x] === tag) { bx += x; bn++; }
      boxes.set(key, [x0, y0, x1, y1, ax, ay, Math.round(bx / bn)]);
    }
    return boxes.get(key)!;
  }
  /** Prostokąt całego miasta z działkami (bez nieba) dla obrotu, liczony raz. */
  const cityBoxes: number[][] = [];
  function cityBox(r: number) {
    if (!cityBoxes[r]) {
      const L = list(r); let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let i = 0; i < L.n; i++) { const x = L.X[i], y = L.Y[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      cityBoxes[r] = [Math.max(0, x0 - 2), Math.max(0, y0), Math.min(W, x1 + 2), Math.min(H, y1 + 4)];
    }
    return cityBoxes[r];
  }
  /** Prostokąt kafla głównego (voxele w jego kwadracie świata) dla obrotu, liczony raz. */
  const mainBoxes: number[][] = [];
  function mainBox(r: number) {
    if (mainBoxes[r]) return mainBoxes[r];
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let z = ZMIN; z < ZMAX; z++) for (let y = MOY; y < Math.min(WY, MOY + N); y++) for (let x = MOX; x < Math.min(WN, MOX + N); x++) {
      if (!vox[I(x, y, z)]) continue;
      const p = rot(x, y, r), sx = OXR(r) + (p[0] - p[1]) * 2, sy = OY + p[0] + p[1] - 2 * (z + 1);
      if (sx - 2 < x0) x0 = sx - 2; if (sx + 2 > x1) x1 = sx + 2; if (sy < y0) y0 = sy; if (sy + 4 > y1) y1 = sy + 4;
    }
    const b = x1 > x0 ? [Math.max(0, x0), Math.max(0, y0), Math.min(W, x1), Math.min(H, y1)] : cityBox(r);
    // przy schowanych polach (Board.hide) świat jest inny niż cała plansza: wtedy bez zapamiętywania
    if (!voxKey) mainBoxes[r] = b;
    return b;
  }
  /** Krótkie podpisy działek, widoczne zawsze po zbudowaniu: dla każdej zbudowanej działki tag, który ma w niej najwięcej
   *  voxeli (nazwa do „ · ”). Podpis stoi na zewnątrz planszy: działka w dolnej połowie ma go pod sobą, w górnej nad sobą,
   *  a gdy przy brzegu płótna brak miejsca, z boku. Liczone raz na obrót, w jednostkach nakładek (Geo.ui). */
  const CH = 12, plotLbl: { tag: number; text: string; x: number; y: number }[][] = [];
  function plotLabels(r: number) {
    if (plotLbl[r]) return plotLbl[r];
    if (!world.regions.length) return (plotLbl[r] = []);
    const out: { tag: number; text: string; x: number; y: number }[] = [];
    const mc = rot(MOX + N / 2, MOY + N / 2, r), midY = (OY + mc[0] + mc[1]) / U, placed: number[][] = [];
    ctx.font = '8px "Press Start 2P", ui-monospace, monospace';
    for (let ri = 0; ri < world.regions.length; ri++) {
      const [rx0, ry0, rwx, rwy] = world.regions[ri], cap = world.captions.get(ri);
      const x0 = Math.max(0, rx0), y0 = Math.max(0, ry0), x1 = Math.min(WN, rx0 + rwx), y1 = Math.min(WY, ry0 + rwy), cnt = new Map<number, number>(); let top = H, bot = -1, left = W, right = -1;
      for (let z = ZMIN; z < ZMAX; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const k = I(x, y, z); if (!vox[k]) continue;
        const tg = tagG[k]; if (tg) cnt.set(tg, (cnt.get(tg) ?? 0) + 1);
        const p = rot(x, y, r), sx = OXR(r) + (p[0] - p[1]) * 2, sy = OY + p[0] + p[1] - 2 * (z + 1);
        if (sy < top) top = sy; if (sy + 4 > bot) bot = sy + 4; if (sx - 2 < left) left = sx - 2; if (sx + 2 > right) right = sx + 2;
      }
      if (U !== 1) { top /= U; bot /= U; left /= U; right /= U; }
      let best = 0, bn = 0; cnt.forEach((n, tg) => { if (n > bn) { bn = n; best = tg; } });
      // podpis z własnym tekstem: tag −1, więc nie znika przy wskazaniu żadnego z miejsc
      if (cap !== undefined) { if (bot < 0) continue; best = -1; }
      else if (!best || !TAGS[best] || (world.fieldTags.has(best) && out.some((o) => o.tag === best))) continue;
      const text = cap ?? TAGS[best]!.name.split(' · ')[0], w = Math.ceil(ctx.measureText(text).width) + 8, cx = Math.round((left + right) / 2 - w / 2), my = Math.round((top + bot) / 2 - CH / 2);
      const above: [number, number] = [cx, top - CH - 5], below: [number, number] = [cx, bot + 5], side: [number, number] = left - w - 6 >= 2 ? [left - w - 6, my] : [right + 6, my];
      const fits = (q: [number, number]) => q[1] >= 2 && q[1] + CH <= HU - 2 && q[0] >= 2 && q[0] + w <= WU - 2;
      const order = (top + bot) / 2 > midY ? [below, side, above] : [above, side, below];
      // podpis nie może zachodzić na wcześniejsze (dwa sąsiednie miejsca na makiecie regionu): najpierw zwykłe miejsca,
      // potem te same przesunięte o wysokość podpisu w dół albo w górę; gdy nic nie pasuje, zostaje zwykłe miejsce
      const at = (q: [number, number]): [number, number] => [Math.max(2, Math.min(WU - w - 2, q[0])), q[1]];
      const clear = (q: [number, number]) => { const [x, y] = at(q); return !placed.some(([x0, y0, x1, y1]) => x < x1 + 2 && x + w > x0 - 2 && y < y1 + 1 && y + CH > y0 - 1); };
      const more = order.flatMap((q): [number, number][] => [[q[0], q[1] + CH + 2], [q[0], q[1] - CH - 2]]);
      const ok = (q: [number, number]) => fits(q) && clear(q);
      const [qx, qy] = at(order.find(ok) ?? more.find(ok) ?? order.find(fits) ?? [cx, Math.max(2, top)]);
      placed.push([qx, qy, qx + w, qy + CH]);
      out.push({ tag: best, text, x: qx, y: qy });
    }
    // przy schowanych polach (Board.hide) podpisy liczone ze świata bez nich: bez zapamiętywania
    if (voxKey) return out;
    return (plotLbl[r] = out);
  }
  /** Widoczna w oknie część płótna, poziomo, w pikselach planszy. Na telefonie płótno bywa szersze niż okno
   *  (przewijane), więc podpisy częściowo w kadrze i etykieta przyciągają się do jego krawędzi, zamiast wychodzić poza niego. */
  let vx: [number, number] = [0, W];
  function viewX(): [number, number] {
    const host = cv.parentElement, c = cv.getBoundingClientRect();
    if (!host || !c.width) return [0, W];
    const h = host.getBoundingClientRect(), k = W / c.width;
    return [Math.max(0, (h.left - c.left) * k), Math.min(W, (h.right - c.left) * k)];
  }
  /** x (jednostki nakładek) przyciągnięte do widocznej części płótna */
  const inView = (x: number, w: number, m: number) => Math.round(Math.max(vx[0] / U + m, Math.min(vx[1] / U - w - m, x)));
  // przy „ogranicz ruch” pętla nie kręci się sama: po przewinięciu kadru trzeba przerysować podpisy
  cv.parentElement?.addEventListener('scroll', () => kick(), { passive: true });
  /** Mały podpis działki w ramce. */
  function chip(text: string, x0: number, y: number) {
    ctx.font = '8px "Press Start 2P", ui-monospace, monospace'; ctx.textBaseline = 'top';
    const w = Math.ceil(ctx.measureText(text).width) + 8, h = CH;
    // podpis działki całkiem poza kadrem pomijamy (inaczej wszystkie dalekie działki zbiłyby się przy krawędzi)
    if (x0 + w <= vx[0] / U || x0 >= vx[1] / U) return;
    const x = inView(x0, w, 2);
    ovRect(x, y, x + w + 2, y + h + 2);
    ctx.fillStyle = '#1b1410'; ctx.fillRect(x + 1, y + 1, w + 1, h + 1);
    ctx.fillStyle = night ? '#f3e6c4' : '#fbf4e4'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1b1410'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
    ctx.fillText(text, x + 4, y + 2);
  }
  /** Kompas w pustym lewym dolnym rogu prostokąta miasta: tarcza leży na ziemi (elipsa 2:1 jak rzut), igła wskazuje
   *  północ i obraca się razem z planszą. */
  function compass(r: number) {
    const b = cityBox(r); let [vx, vy] = city.north ?? [-1, 0];
    for (let k = 0; k < (r & 3); k++) [vx, vy] = [-vy, vx];
    const sx = (vx - vy) * 2, sy = vx + vy, l = Math.hypot(sx, sy), ux = sx / l, uy = sy / l, RX = 17, RY = 9, cx = Math.round(b[0] / U) + 32, cy = Math.round(b[3] / U) - 24;
    const reach = 1 / Math.hypot(ux / RX, uy / RY), ink = '#2a1c12', red = '#b8321f', paper = night ? '#f3e6c4' : '#fbf4e4';
    const px = (x: number, y: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const e = (x: number, y: number) => (x / RX) ** 2 + (y / RY) ** 2;
    for (let y = -RY - 1; y <= RY + 1; y++) for (let x = -RX - 1; x <= RX + 1; x++) if (e(x, y) <= 1.02) px(cx + x, cy + y + 2, '#1b1410');
    for (let y = -RY; y <= RY; y++) for (let x = -RX; x <= RX; x++) { const v = e(x, y); if (v <= 1.02) px(cx + x, cy + y, v > 0.72 ? ink : paper); }
    // igła: czerwony grot na północ, ciemny na południe
    const len = reach * 0.68;
    for (let k = -len; k <= len; k += 0.5) { const wdt = Math.max(0, 1.6 * (1 - Math.abs(k) / len)); for (let s2 = -wdt; s2 <= wdt; s2 += 0.5) px(cx + ux * k - uy * s2 * 2, cy + uy * k + ux * s2, k > 0 ? red : ink); }
    ctx.font = '8px "Press Start 2P", ui-monospace, monospace'; ctx.textBaseline = 'top';
    const nx = Math.round(cx + ux * (reach + 8)) - 4, ny = Math.round(cy + uy * (reach + 8)) - 4;
    ovRect(Math.min(cx - RX - 2, nx - 1), Math.min(cy - RY - 2, ny - 1), Math.max(cx + RX + 3, nx + 11), Math.max(cy + RY + 5, ny + 11));
    ctx.fillStyle = night ? '#1b1410' : paper; ctx.fillText('N', nx + 1, ny + 1);
    ctx.fillStyle = night ? '#ffe08a' : ink; ctx.fillText('N', nx, ny);
  }
  /** Pikselowa etykieta z nazwą nad działką i strzałką w dół; przy górnej krawędzi stoi pod nią. Pod nazwą rząd szyldów
   *  dań działki (ramka z ikoną, złota gdy danie jest oznaczone „Tried it”); kliknięcie szyldu otwiera kartę dania. */
  function label(text: string, cx: number, top: number, bob: number, list: Sign[]) {
    ctx.font = '8px "Press Start 2P", ui-monospace, monospace'; ctx.textBaseline = 'top';
    const S = SIGN_ICON + 4, GAP = 3, row = list.length ? list.length * S + (list.length - 1) * GAP : 0;
    const tw = Math.ceil(ctx.measureText(text).width), w = Math.max(tw, row) + 12, h = list.length ? 16 + S + 4 : 16;
    const x = inView(Math.max(4, Math.min(WU - w - 4, cx - (w >> 1))), w, 4);
    let y = top - h - 9 + bob; const below = y < 4; if (below) y = top + 10 + bob;
    // etykieta: kursor nad nią (i w pasie między nią a działką) dalej wskazuje działkę, więc da się dojechać do szyldów
    labelRect = [x * U, y * U, w * U, h * U, below ? 1 : 0];
    ovRect(x - 1, y - 8, x + w + 3, y + h + 8);
    ctx.fillStyle = '#1b1410'; ctx.fillRect(x + 2, y + 2, w, h);
    ctx.fillStyle = '#fbf4e4'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#1b1410'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
    ctx.fillStyle = '#b8321f'; ctx.fillText(text, x + 6, y + 4);
    let sx = x + ((w - row) >> 1);
    for (const g of list) {
      const sy = y + 16;
      ctx.fillStyle = '#1b1410'; ctx.fillRect(sx + 2, sy + 2, S, S);
      ctx.fillStyle = g.gold ? '#e8b64a' : '#1b1410'; ctx.fillRect(sx, sy, S, S);
      if (g.gold) { ctx.fillStyle = '#1b1410'; ctx.fillRect(sx, sy, S, 1); ctx.fillRect(sx, sy + S - 1, S, 1); ctx.fillRect(sx, sy, 1, S); ctx.fillRect(sx + S - 1, sy, 1, S); }
      ctx.fillStyle = '#fbf4e4'; ctx.fillRect(sx + 2, sy + 2, S - 4, S - 4);
      ctx.drawImage(g.img, sx + 2, sy + 2);
      signRects.push([sx * U, sy * U, S * U, S * U, g]);
      sx += S + GAP;
    }
    // strzałka do działki
    const ax = Math.max(x + 4, Math.min(x + w - 5, cx));
    ctx.fillStyle = '#1b1410';
    if (below) for (let k = 0; k < 6; k++) ctx.fillRect(ax - k, y - 1 - (5 - k), 2 * k + 1, 1);
    else for (let k = 0; k < 6; k++) ctx.fillRect(ax - (5 - k), y + h + k, 2 * (5 - k) + 1, 1);
  }
  // zmiana stanu: następna klatka od razu, bez czekania na takt ruchu tła
  const kick = () => { urgent = true; if (!raf && !dead) raf = requestAnimationFrame(frame); };
  // płótno poza ekranem (przewinięte, schowane): pętla staje, wraca po pojawieniu się
  const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) kick(); });
  io?.observe(cv);
  // nakładki rysują się tylko po zmianie: gdy czcionka pikselowa dojdzie później, trzeba je przerysować
  const onFonts = () => { ovKey = ''; kick(); };
  document.fonts?.addEventListener('loadingdone', onFonts);
  kick();

  return {
    size: [W, H], tags: TAGS, T: world.T,
    destroy() {
      dead = true; ahead = null;
      if (aheadId) { if (ric) cancelIdleCallback(aheadId); else clearTimeout(aheadId); }
      io?.disconnect(); document.fonts?.removeEventListener('loadingdone', onFonts); if (raf) cancelAnimationFrame(raf);
    },
    // obrót tylko zmienia widok gotowej sceny (bez ponownej budowy)
    // płynnie tylko po zbudowaniu i bez ograniczonego ruchu; lista docelowa liczy się od razu (przed animacją, nie w jej środku)
    rotate() {
      const built = ((performance.now() - t0) / 1000) * speed >= T_BUILT;
      const from = rotation; rotation = (rotation + 1) & 3;
      cached(list(rotation), night ? 1 : 0);
      turn = built && !reduced ? { from, t0: performance.now() } : null;
      kick();
    },
    setNight(v) { night = v; kick(); },
    highlight(tag) { hoverTag = tag; kick(); },
    setSigns(list) { signs = list; signsVer++; kick(); },
    // obrazki działek zawsze z całej planszy (bez pól schowanych przez hide)
    plotSprites() { return (sprites ??= spritesFrom(voxKey ? variants.get('')![0] ?? list(0) : list(0), TAGS)); },
    hide(tags) {
      const ts = [...new Set(tags)].sort((a, b) => a - b), key = ts.join(',');
      if (key === voxKey) return;
      // generatory list czytają świat po kawałku: przed zmianą świata żaden nie może zostać w połowie
      ahead = null; pending = null;
      hideWorld(ts); voxKey = key;
      if (!variants.has(key)) { for (const k of [...variants.keys()]) if (k && k !== shownKey) variants.delete(k); variants.set(key, []); }
      if (variants.get(key)![rotation]) show(key);
      else { pending = { key, r: rotation, it: null }; prepareNext(); }
    },
    signAt(clientX, clientY) {
      const r = cv.getBoundingClientRect(), x = ((clientX - r.left) * W) / r.width, y = ((clientY - r.top) * H) / r.height;
      // margines 2 px: na dotyku łatwiej trafić
      return signRects.find(([sx, sy, sw, sh]) => x >= sx - 2 && x < sx + sw + 2 && y >= sy - 2 && y < sy + sh + 2)?.[4] ?? null;
    },
    setQuiet(v) { quiet = v; kick(); },
    bounds() { const b = cityBox(rotation); return [b[0], b[1], b[2], b[3]]; },
    mainBounds() { const b = mainBox(rotation); return [b[0], b[1], b[2], b[3]]; },
    rot: () => rotation,
    tagBounds(tag) { const b = tag ? bbox(rotation, tag) : null; return b ? [b[0], b[1], b[2], b[3]] : null; },
    project(x, y, z) {
      const r = rotation & 3, p = r === 0 ? [x, y] : r === 1 ? [WY - y, x] : r === 2 ? [WN - x, WY - y] : [y, WN - x];
      return [OXR(r) + (p[0] - p[1]) * 2, OY + p[0] + p[1] - 2 * z];
    },
    tagAt(clientX, clientY) {
      const L = lists[rotation]; if (!L || !L.tagb) return 0;
      const r = cv.getBoundingClientRect(), x = (((clientX - r.left) * W) / r.width) | 0, y = (((clientY - r.top) * H) / r.height) | 0;
      const lr = labelRect;
      if (lr && hoverTag && x >= lr[0] && x < lr[0] + lr[2] && y >= 0 && y < H) {
        if (y >= lr[1] && y < lr[1] + lr[3]) return hoverTag;
        // pas między etykietą a działką (np. luki między czubkami drzew): od kursora w stronę etykiety jest ona,
        // a w drugą stronę, w tej samej kolumnie, wskazana działka
        const up = lr[4] ? -1 : 1, edge = lr[4] ? lr[1] + lr[3] : lr[1];
        if ((y - edge) * up >= 0) for (let yy = y; yy >= 0 && yy < H && Math.abs(yy - y) < 80; yy += up) if (L.tagb[yy * W + x] === hoverTag) return hoverTag;
      }
      return x >= 0 && y >= 0 && x < W && y < H ? L.tagb[y * W + x] : 0;
    },
  };
}

/* ---------- pojedyncze działki jako obrazki (wioski na mapie: src/map-plots.ts) ---------- */
/** Maluje każdą działkę osobno (bez kafla głównego i sąsiadów, więc nic jej nie zasłania), przyciętą do jej pikseli.
 *  Bez DOM, więc działa też w Web Workerze (sprites.worker.ts). Dwa przejścia po liście: najpierw prostokąt każdej działki,
 *  potem malowanie w kolejności listy do bufora wielkości tego prostokąta. */
function spritePixels(L: List, TAGS: (TagInfo | null)[]): SpritePixels[] {
  const nt = TAGS.length, x0 = new Int32Array(nt).fill(W), y0 = new Int32Array(nt).fill(H), x1 = new Int32Array(nt).fill(-1), y1 = new Int32Array(nt).fill(-1);
  for (let i = 0; i < L.n; i++) {
    const t = L.tag[i], X = L.X[i], Y = L.Y[i];
    if (!TAGS[t]) continue;
    if (X - 2 < x0[t]) x0[t] = X - 2; if (X + 1 > x1[t]) x1[t] = X + 1;
    if (Y < y0[t]) y0[t] = Y; if (Y + 3 > y1[t]) y1[t] = Y + 3;
  }
  const bufs: (Uint32Array | null)[] = [], ws = new Int32Array(nt);
  for (let t = 0; t < nt; t++) {
    if (!TAGS[t] || x1[t] < 0) { bufs.push(null); continue; }
    ws[t] = x1[t] - x0[t] + 1;
    bufs.push(new Uint32Array(ws[t] * (y1[t] - y0[t] + 1)));
  }
  const col = L.col[0];
  for (let i = 0; i < L.n; i++) {
    const t = L.tag[i], buf = bufs[t];
    if (!buf) continue;
    const w = ws[t], c = i * 5, p0 = (L.Y[i] - y0[t]) * w + L.X[i] - x0[t], p1 = p0 + w, p2 = p1 + w, p3 = p2 + w;
    buf[p0 - 1] = buf[p0] = buf[p1 - 2] = buf[p1 - 1] = buf[p1] = buf[p1 + 1] = col[c];
    buf[p2 - 2] = buf[p2 - 1] = col[c + 1]; buf[p2] = buf[p2 + 1] = col[c + 3];
    buf[p3 - 2] = buf[p3 - 1] = col[c + 2]; buf[p3] = buf[p3 + 1] = col[c + 4];
  }
  const out: SpritePixels[] = [];
  TAGS.forEach((info, t) => { const px = bufs[t]; if (info && px) out.push({ id: info.id, w: ws[t], h: y1[t] - y0[t] + 1, px }); });
  return out;
}
function spritesFrom(L: List, TAGS: (TagInfo | null)[]): Record<string, HTMLCanvasElement> {
  const out: Record<string, HTMLCanvasElement> = {};
  for (const s of spritePixels(L, TAGS)) {
    const cv = document.createElement('canvas');
    cv.width = s.w; cv.height = s.h;
    const g = cv.getContext('2d')!, im = g.createImageData(s.w, s.h);
    new Uint32Array(im.data.buffer).set(s.px);
    g.putImageData(im, 0, 0);
    out[s.id] = cv;
  }
  return out;
}
/** Buduje miasto bez planszy i zwraca obrazki działek według id (kilkaset ms: wołać leniwie, trzymać wynik). */
function renderPlotSprites(city: City, rotation = 0): Record<string, HTMLCanvasElement> {
  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const world = createWorld(TAGS);
  city.build(world.w);
  return spritesFrom(buildList(world.vox, world.tagG, world.lights, rotation & 3), TAGS);
}
/** To samo co renderPlotSprites, ale jako surowe piksele, bez DOM: liczy to Web Worker mapy (sprites.worker.ts). */
function renderPlotPixels(city: City, rotation = 0): SpritePixels[] {
  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const world = createWorld(TAGS);
  city.build(world.w);
  return spritePixels(buildList(world.vox, world.tagG, world.lights, rotation & 3), TAGS);
}
return { createWorld, buildList, listSteps, hideFields, unhideFields, createBoard, renderPlotSprites, renderPlotPixels };
}

/** Obrazek jednej działki jako piksele: `px` w układzie ImageData (RGBA w Uint32, wiersz po wierszu), w × h. */
export interface SpritePixels { id: string; w: number; h: number; px: Uint32Array }

/* ---------- standardowa plansza stolicy: kafel 120×120 i działki, płótno 912×512 ---------- */
const STD = engine({ side: WN, origin: MO, plots: true });
export const createWorld = STD.createWorld, buildList = STD.buildList, createBoard = STD.createBoard, renderPlotSprites = STD.renderPlotSprites;

/** Silnik dla miasta: standardowy albo, gdy miasto ma pole `world`, własna instancja (większy świat, wyższy sufit). */
const custom = new Map<string, ReturnType<typeof engine>>();
export function engineFor(city: City) {
  const g = city.world;
  if (!g) return STD;
  if (!custom.has(city.id)) custom.set(city.id, engine({ side: WN + Math.max(g.pad?.[0] ?? 0, g.pad?.[1] ?? 0), origin: MO, plots: true, pad: g.pad, top: g.top, zmax: g.zmax }));
  return custom.get(city.id)!;
}
