// Zestaw domów nadmorskich dla plansz okolic (pierwsze użycie: kafel Sferracavallo, sferracavallo.ts; później Addaura
// i pas willi w mondello-monti.ts). Ściany, okna, okiennice i sklepy daje `palazzo` z silnika, a tu dochodzi bryła, dach
// i dodatki. Rodzaje: dom z tarasem na płaskim dachu (balustrada, pergola, nadbudówka schodów, pranie), dom schodkowy
// (niższa część od ulicy z tarasem), parterowy domek pod dachem dwuspadowym, kamienica z balkonami, dom z wieżyczką pod
// dachówką. Dodatki: ceglane narożniki, daszek z dachówki nad drzwiami, balkony z żelazną balustradą, bugenwilla.
// Wszystko umowne. Wzory brane luźno ze zdjęć Szymona z Mondello i Valdesi (białe domy z ceglanymi narożnikami, daszki
// z dachówki, tarasy z pergolą i balustradą, willa z wieżyczką, bugenwille); zdjęć domów z samego Sferracavallo nie ma.
// Losowość tylko z h3 (stałe ziarno, bez w.rnd()), więc reszta planszy nie zmienia się od liczby domów.
import { h3 } from '../../capitals/materials';
import type { Mat, World } from '../../capitals/engine';

/** strona domu od ulicy: 0 = +x, 1 = −x, 2 = +y, 3 = −y */
export type Side = 0 | 1 | 2 | 3;
export type CasaKind = 'terrazza' | 'gradoni' | 'casetta' | 'palazzina' | 'torretta' | 'tetto';

export interface CasaOpts {
  /** prostokąt domu w polach budowania (w bieżącej skali świata), granice włącznie */
  x0: number; x1: number; y0: number; y1: number;
  kind: CasaKind;
  /** liczba pięter (po 5 voxeli) */
  floors: number;
  /** nazwy materiałów (palazzo przyjmuje nazwy, nie numery) */
  wall: string; trim?: string; shut?: string;
  shops?: boolean;
  front: Side;
  tag: number;
  /** ziarno domu (np. pole działki): z niego wszystkie wybory */
  salt: number;
  /** pole poza domem wolne na dodatki (balkon, daszek, krzew); zaznaczenie zajętości po stronie wołającego */
  free?: (x: number, y: number) => boolean;
  claim?: (x: number, y: number) => void;
  /** wersja kreskówkowa: pole poza domem wolne na część nad ziemią (okap, wykusz, balkon; może być nad ulicą) */
  freeUp?: (x: number, y: number) => boolean;
  /** wersja kreskówkowa: drugi kolor ścian (wyższe kondygnacje domu-tortu, wieżyczka, czasem piętro krzywego domu) */
  wall2?: string;
}

const FL = 5;
const BOUG: Mat[] = ['czCip', 'cPink', 'czCip', 'vine2'];
const CLOTH: Mat[] = ['cWhite', 'cBlue', 'cRed', 'cYel', 'cWhite', 'cPink'];

/** `toon`: wersja kreskówkowa (na próbę, za ?cartoon w adresie; opis przy toonCasa) */
export function casaKit(w: World, toon = false) {
  const { set, get, palazzo } = w;
  const step = (s: Side): [number, number] => (s === 0 ? [1, 0] : s === 1 ? [-1, 0] : s === 2 ? [0, 1] : [0, -1]);
  /** pola ściany od strony s: [x, y, pozycja wzdłuż ściany liczona jak w palazzo] */
  function faceCells(x0: number, x1: number, y0: number, y1: number, s: Side) {
    const out: number[][] = [];
    if (s < 2) { const x = s === 0 ? x1 : x0; for (let y = y0 + 1; y < y1; y++) out.push([x, y, y - y0]); }
    else { const y = s === 2 ? y1 : y0; for (let x = x0 + 1; x < x1; x++) out.push([x, y, x - x0]); }
    return out;
  }
  const shell = (x0: number, x1: number, y0: number, y1: number, h: number, o: CasaOpts, R = 0, roof?: string[]) =>
    palazzo({ x0, x1, y0, y1, h, wall: o.wall, trim: o.trim ?? 'trimW', per: 3, R, chim: 0, shut: o.shut ?? 'shutG', shops: o.shops, roof, tag: o.tag });

  /** płaski dach z tarasem: posadzka, murek w kolorze ściany albo jasna balustrada (słupki co drugie pole pod listwą) */
  function terrace(x0: number, x1: number, y0: number, y1: number, h: number, o: CasaOpts, salt: number) {
    const rail = h3(salt, 3, 91) < 0.5, trim = o.trim ?? 'trimW';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 || y === y0 || y === y1;
      if (!edge) { set(x, y, h, (x + y) & 1 ? 'paveL' : 'terrF'); continue; }
      const corner = (x === x0 || x === x1) && (y === y0 || y === y1);
      if (rail) { if (corner || (x + y) % 2 === 0) set(x, y, h + 1, trim); set(x, y, h + 2, trim); }
      else set(x, y, h + 1, o.wall);
    }
  }
  /** dodatki na tarasie: nadbudówka schodów, pergola, pranie, komin */
  function roofProps(x0: number, x1: number, y0: number, y1: number, h: number, o: CasaOpts, salt: number) {
    const ix0 = x0 + 1, ix1 = x1 - 1, iy0 = y0 + 1, iy1 = y1 - 1;
    if (ix1 - ix0 < 1 || iy1 - iy0 < 1) return;
    const k = h3(salt, 4, 92), back = (o.front ^ 1) as Side;
    // nadbudówka schodów w rogu od tyłu (2 × 2, drzwi do środka tarasu)
    if (k < 0.6) {
      const bx = back === 0 ? ix1 - 1 : back === 1 ? ix0 : h3(salt, 5, 93) < 0.5 ? ix0 : ix1 - 1;
      const by = back === 2 ? iy1 - 1 : back === 3 ? iy0 : h3(salt, 6, 94) < 0.5 ? iy0 : iy1 - 1;
      for (let y = by; y <= by + 1; y++) for (let x = bx; x <= bx + 1; x++) { for (let z = h + 1; z <= h + 3; z++) set(x, y, z, o.wall); set(x, y, h + 4, o.trim ?? 'trimW'); }
      const [dx, dy] = step(o.front);
      const fx = dx > 0 ? bx + 1 : bx, fy = dy > 0 ? by + 1 : by;
      set(fx, fy, h + 1, 'door'); set(fx, fy, h + 2, 'door');
    }
    // pergola: słupki w rogach, na górze rama z pnączem albo płótnem
    if (h3(salt, 7, 95) < 0.4 && ix1 - ix0 >= 2 && iy1 - iy0 >= 2) {
      const [dx, dy] = step(o.front), px0 = dx > 0 ? ix1 - 2 : ix0, py0 = dy > 0 ? iy1 - 2 : dy < 0 ? iy0 : Math.round((iy0 + iy1) / 2) - 1;
      const vine = h3(salt, 8, 96) < 0.6;
      for (let y = py0; y <= py0 + 2; y++) for (let x = px0; x <= px0 + 2; x++) {
        if (get(x, y, h + 1)) continue;
        const post = (x === px0 || x === px0 + 2) && (y === py0 || y === py0 + 2);
        if (post) for (let z = h + 1; z <= h + 3; z++) set(x, y, z, 'iron');
        set(x, y, h + 4, vine ? (h3(x, y, 97) < 0.7 ? ((x + y) & 1 ? 'vine1' : 'vine2') : 'iron') : 'awnW');
      }
    } else if (h3(salt, 9, 98) < 0.5) {
      // pranie na sznurze między dwoma słupkami, wzdłuż dłuższego boku
      const along = ix1 - ix0 >= iy1 - iy0, n = along ? ix1 - ix0 : iy1 - iy0;
      const lx = along ? ix0 : h3(salt, 10, 99) < 0.5 ? ix0 : ix1, ly = along ? (h3(salt, 10, 99) < 0.5 ? iy0 : iy1) : iy0;
      for (let i = 0; i <= n; i++) {
        const x = along ? lx + i : lx, y = along ? ly : ly + i;
        if (get(x, y, h + 1) || get(x, y, h + 3)) continue;
        if (i === 0 || i === n) { for (let z = h + 1; z <= h + 3; z++) set(x, y, z, 'iron'); continue; }
        set(x, y, h + 3, 'rope');
        if (h3(x, y, 100) < 0.75) set(x, y, h + 2, CLOTH[(i + salt) % CLOTH.length]);
      }
    }
    if (h3(salt, 11, 101) < 0.25) {
      const cx = Math.round((ix0 + ix1) / 2), cy = Math.round((iy0 + iy1) / 2);
      if (!get(cx, cy, h + 1)) { set(cx, cy, h + 1, 'chim'); set(cx, cy, h + 2, 'chim'); set(cx, cy, h + 3, 'chimT'); w.chimney(cx, cy, h + 4); }
    }
  }
  /** dach dwuspadowy z dachówki, kalenica wzdłuż dłuższego boku; szczyty w kolorze ściany */
  function gable(x0: number, x1: number, y0: number, y1: number, h: number, o: CasaOpts) {
    const alongX = x1 - x0 >= y1 - y0, A = alongX ? x1 - x0 + 1 : y1 - y0 + 1, Bw = alongX ? y1 - y0 + 1 : x1 - x0 + 1, half = (Bw - 1) / 2;
    for (let b = 0; b < Bw; b++) for (let a = 0; a < A; a++) {
      const x = alongX ? x0 + a : x0 + b, y = alongX ? y0 + b : y0 + a, r = Math.round(half - Math.abs(b - half)), end = a === 0 || a === A - 1;
      for (let k = 0; k <= r; k++) set(x, y, h + 1 + k, k === r ? ((x + y) & 1 ? 'terra' : 'terra2') : end ? o.wall : 0);
    }
  }
  /** mały dach kopertowy wieżyczki: warstwa dachówki i szczyt */
  function cap(x0: number, x1: number, y0: number, y1: number, h: number) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, h + 1, (x + y) & 1 ? 'terra' : 'terra2');
    set(Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2), h + 2, 'terra2');
  }
  /** balkony na ścianie od ulicy: płyta przed oknami i żelazna balustrada, czasem doniczka */
  function balconies(x0: number, x1: number, y0: number, y1: number, h: number, o: CasaOpts, from: number) {
    const [dx, dy] = step(o.front);
    for (let fl = from; (fl + 1) * FL + 1 <= h; fl++) {
      if (h3(o.salt, fl, 102) > 0.7) continue;
      const zb = fl * FL + 1;
      for (const [x, y, along] of faceCells(x0, x1, y0, y1, o.front)) {
        const a = along % 3;
        if (a === 0) continue;
        const bx = x + dx, by = y + dy;
        if (o.free && !o.free(bx, by)) continue;
        set(bx, by, zb, 'stoneL'); set(bx, by, zb + 1, h3(bx, by, zb + 103) < 0.12 ? 'cRed' : 'iron');
        o.claim?.(bx, by);
      }
    }
  }
  /** drzwi w środku ściany od ulicy z daszkiem z dachówki nad nimi */
  function door(x0: number, x1: number, y0: number, y1: number, o: CasaOpts) {
    const cells = faceCells(x0, x1, y0, y1, o.front).filter((c) => c[2] % 3 === 0);
    if (!cells.length) return;
    const [x, y] = cells[(cells.length - 1) >> 1], [dx, dy] = step(o.front);
    for (let z = 1; z <= 3; z++) set(x, y, z, 'door');
    if (h3(o.salt, 12, 104) < 0.6) {
      const sx = dy ? 1 : 0, sy = dx ? 1 : 0;
      for (let i = -1; i <= 1; i++) { const cx = x + dx + sx * i, cy = y + dy + sy * i; if (!o.free || o.free(cx, cy)) { set(cx, cy, 4, (cx + cy) & 1 ? 'terra' : 'terra2'); o.claim?.(cx, cy); } }
    }
  }
  /** ceglane narożniki (jak przy białych domach na zdjęciach z Mondello) */
  function quoins(x0: number, x1: number, y0: number, y1: number, h: number) {
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) for (let z = 1; z < h; z++) set(x, y, z, 'brickR');
  }
  /** bugenwilla przy rogu od ulicy: krzew 1 × 1 do 3–5 voxeli, magenta z liśćmi */
  function bougainvillea(x0: number, x1: number, y0: number, y1: number, o: CasaOpts) {
    const [dx, dy] = step(o.front), left = h3(o.salt, 13, 105) < 0.5;
    const cx = dx ? (dx > 0 ? x1 + 1 : x0 - 1) : left ? x0 - 1 : x1 + 1, cy = dy ? (dy > 0 ? y1 + 1 : y0 - 1) : left ? y0 - 1 : y1 + 1;
    for (const [x, y] of [[cx, cy], [cx - dx, cy - dy]]) {
      if (o.free && !o.free(x, y)) continue;
      const hh = 3 + ((h3(x, y, 106) * 3) | 0);
      for (let z = 1; z <= hh; z++) set(x, y, z, z === 1 ? 'vine2' : BOUG[(x * 3 + y + z) % BOUG.length]);
      o.claim?.(x, y);
      return;
    }
  }

  /* ---------- wersja kreskówkowa ----------
   * Przerysowane formy zamiast podobieństwa: mocne pastele z białym gzymsem na każdej kondygnacji jak lukier, białe nadproża
   * i otwarte okiennice w mocnym kolorze, kolorowe drzwi, pasiaste markizy nad sklepami. Bryły: krzywy dom
   * (każde piętro przesunięte o pole albo z wykuszem nad ulicą) pod stromym dachem z okapem i krzywym kominem, domek
   * z wielkim stromym dachem i okienkiem w szczycie, dom-tort (kondygnacje coraz węższe, w dwóch kolorach, z białą
   * balustradą i doniczkami), chuda wieża ze spiczastym daszkiem i chorągiewką, dom z tarasem (czasem z czerwoną
   * kopułką: karykatura kopuł arabsko-normańskich kościołów Palermo, na domach ich nie ma) i pranie przez ulicę. */
  const TDOOR = ['cRed', 'cBlue', 'cGreen', 'cYel', 'cTeal', 'cPurple'];
  const TSHUT = ['cGreen', 'cTeal', 'cBlue', 'cGreen', 'shutG'];
  const TROOF: string[][] = [['terra', 'terra2'], ['terra', 'terra2'], ['terra', 'terra2'], ['domeR', 'domeR2'], ['majG', 'cTeal']];
  const TAWN = ['awnR', 'awnG', 'awnB'];
  const FLOWER = ['cRed', 'cPink', 'czCip', 'cRed', 'cWhite'];
  const TCLOTH = ['cRed', 'cBlue', 'cYel', 'cWhite', 'cPink', 'cTeal', 'cOrange'];
  type Rect = [number, number, number, number];
  const houses: { r: Rect; front: Side; tag: number }[] = [];
  const inLot = (o: CasaOpts, x: number, y: number) => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1;
  /** pole nad ziemią wolne dla domu (w obrysie zawsze); `take` je zajmuje */
  const fitsUp = (o: CasaOpts, x: number, y: number) => inLot(o, x, y) || !(o.freeUp ?? o.free) || (o.freeUp ?? o.free)!(x, y);
  const take = (o: CasaOpts, x: number, y: number) => { if (!inLot(o, x, y)) o.claim?.(x, y); };
  const rectUp = (o: CasaOpts, r: Rect) => { for (let y = r[2]; y <= r[3]; y++) for (let x = r[0]; x <= r[1]; x++) if (!fitsUp(o, x, y)) return false; return true; };
  const takeRect = (o: CasaOpts, r: Rect) => { for (let y = r[2]; y <= r[3]; y++) for (let x = r[0]; x <= r[1]; x++) take(o, x, y); };

  /** bryła: nf pięter od z = b, zwraca wysokość gzymsu (b + 5·nf). `ground`: parter (drzwi albo sklepy) */
  function tbox(r: Rect, b: number, nf: number, o: CasaOpts, wall: string, ground: boolean) {
    const [x0, x1, y0, y1] = r, t = b + nf * FL, trim = o.trim ?? 'trimW', s = o.salt;
    const shut = TSHUT[(h3(s, 20, 113) * TSHUT.length) | 0], dm = TDOOR[(h3(s, 21, 114) * TDOOR.length) | 0];
    const L = o.front < 2 ? y1 - y0 + 1 : x1 - x0 + 1, kmax = Math.max(0, Math.floor((L - 4) / 3));
    const dk = Math.max(0, Math.min(kmax, Math.round(((L - 1) / 2 - 1.5) / 3)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ex = x === x0 || x === x1, ey = y === y0 || y === y1;
      const side: Side = ex ? (x === x1 ? 0 : 1) : y === y1 ? 2 : 3, along = ex ? y - y0 : x - x0, a = along % 3, id = (along / 3) | 0;
      const win = a === 1 || a === 2;
      for (let z = b; z <= t; z++) {
        let m = wall;
        if (z === t) m = trim;
        else if ((ex || ey) && !(ex && ey)) {
          const fl = ((z - b) / FL) | 0, zz = (z - b) % FL, g = ground && fl === 0;
          if (g && o.shops) m = win ? (zz <= 2 ? 'shop' : zz === 3 ? trim : wall) : wall;
          else if (g && side === o.front && win && id === dk) m = zz <= 3 ? dm : trim;
          else if (win) m = zz >= 1 && zz <= 3 ? (h3(id, fl + b, side + s) < 0.5 ? 'winL' : 'winD') : zz === 4 ? trim : wall;
          else if (zz >= 1 && zz <= 3 && h3(id + s, fl + b, side + 7) < 0.6) m = shut;
        }
        set(x, y, z, m);
      }
    }
    // pasiaste markizy nad sklepami (jak w palazzo: na wysokości 4, bez sprawdzania miejsca)
    if (ground && o.shops) {
      const awn = TAWN[(h3(s, 24, 119) * TAWN.length) | 0];
      for (const sd of [0, 1, 2, 3] as Side[]) for (const [x, y, along] of faceCells(x0, x1, y0, y1, sd)) {
        if (along % 3 === 0) continue;
        const [dx, dy] = step(sd);
        if (!get(x + dx, y + dy, b + 3)) set(x + dx, y + dy, b + 3, along & 1 ? awn : 'awnW');
      }
    }
    // balkony na piętrach od ulicy: płyta i balustrada, czasem kwiaty
    if (h3(s, 22, 115) < 0.7) {
      const [dx, dy] = step(o.front);
      for (let fl = ground ? 1 : 0; fl < nf; fl++) {
        const zb = b + fl * FL;
        for (const [x, y, along] of faceCells(x0, x1, y0, y1, o.front)) {
          if (along % 3 === 0) continue;
          const bx = x + dx, by = y + dy;
          if (get(bx, by, zb) || get(bx, by, zb + 1) || !fitsUp(o, bx, by)) continue;
          take(o, bx, by);
          set(bx, by, zb, 'stoneL'); set(bx, by, zb + 1, h3(bx, by, zb + 116) < 0.35 ? FLOWER[(h3(bx, by, 117) * FLOWER.length) | 0] : 'iron');
        }
      }
    }
    return t;
  }
  /** taras: posadzka, biała balustrada (słupki co drugie pole pod poręczą), w rogach doniczki z kwiatami */
  function tterrace(r: Rect, h: number, o: CasaOpts) {
    const [x0, x1, y0, y1] = r, trim = o.trim ?? 'trimW';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ex = x === x0 || x === x1, ey = y === y0 || y === y1;
      if (!ex && !ey) { set(x, y, h, (x + y) & 1 ? 'paveL' : 'terrF'); continue; }
      if (ex && ey) { set(x, y, h + 1, 'cocci1'); set(x, y, h + 2, FLOWER[(h3(x, y, 118) * FLOWER.length) | 0]); continue; }
      if ((x + y) % 2 === 0) set(x, y, h + 1, trim);
      set(x, y, h + 2, trim);
    }
  }
  /** stromy dach kopertowy (`rise` voxeli na pole), z okapem o pole poza ścianami tam, gdzie jest miejsce; zwraca obrys z okapem */
  function hat(r: Rect, h: number, o: CasaOpts, tiles: string[], rise: number): Rect {
    const [x0, x1, y0, y1] = r;
    const e: Rect = [
      rectUp(o, [x0 - 1, x0 - 1, y0, y1]) ? x0 - 1 : x0, rectUp(o, [x1 + 1, x1 + 1, y0, y1]) ? x1 + 1 : x1,
      rectUp(o, [x0, x1, y0 - 1, y0 - 1]) ? y0 - 1 : y0, rectUp(o, [x0, x1, y1 + 1, y1 + 1]) ? y1 + 1 : y1,
    ];
    for (let y = e[2]; y <= e[3]; y++) for (let x = e[0]; x <= e[1]; x++) {
      const outX = x < x0 || x > x1, outY = y < y0 || y > y1;
      if (outX && outY && !fitsUp(o, x, y)) continue;
      if (outX || outY) take(o, x, y);
      const d = Math.min(x - e[0], e[1] - x, y - e[2], e[3] - y), top = h + 1 + rise * d;
      for (let z = Math.max(h + 1, top - rise + 1); z <= top; z++) set(x, y, z, tiles[(x + y + z) & 1]);
    }
    return e;
  }
  /** stromy dach dwuspadowy, kalenica wzdłuż dłuższego boku, okap po długich bokach, szczyty w kolorze ściany z okienkiem */
  function gable2(r: Rect, h: number, o: CasaOpts, tiles: string[], wall: string) {
    const [x0, x1, y0, y1] = r, alongX = x1 - x0 >= y1 - y0, a0 = alongX ? x0 : y0, a1 = alongX ? x1 : y1;
    const b0 = alongX ? y0 : x0, b1 = alongX ? y1 : x1;
    const strip = (b: number): Rect => (alongX ? [x0, x1, b, b] : [b, b, y0, y1]);
    const B0 = rectUp(o, strip(b0 - 1)) ? b0 - 1 : b0, B1 = rectUp(o, strip(b1 + 1)) ? b1 + 1 : b1;
    if (B0 < b0) takeRect(o, strip(B0));
    if (B1 > b1) takeRect(o, strip(B1));
    let peak = 0;
    for (let b = B0; b <= B1; b++) for (let a = a0; a <= a1; a++) {
      const x = alongX ? a : b, y = alongX ? b : a, rr = Math.min(b - B0, B1 - b), top = h + 1 + 2 * rr;
      const end = (a === a0 || a === a1) && b >= b0 && b <= b1;
      peak = Math.max(peak, rr);
      for (let z = end ? h + 1 : Math.max(h + 1, top - 1); z <= top; z++) set(x, y, z, z >= top - 1 ? tiles[(x + y + z) & 1] : wall);
    }
    // okienko w obu szczytach
    if (peak >= 2) for (const a of [a0, a1]) {
      const b = (B0 + B1) >> 1, x = alongX ? a : b, y = alongX ? b : a;
      set(x, y, h + peak, 'winL');
    }
    return { B0, B1, alongX };
  }
  /** krzywy komin: dwa voxele w górę, krok w bok o pole, jeszcze dwa, czapka i dym */
  function crooked(x: number, y: number, z: number, jx: number, jy: number) {
    for (let k = 0; k < 3; k++) set(x, y, z + k, 'chim');
    for (let k = 2; k < 4; k++) set(x + jx, y + jy, z + k, 'chim');
    set(x + jx, y + jy, z + 4, 'chimT'); w.chimney(x + jx, y + jy, z + 5, true);
  }
  /** piętro krzywego domu: przesunięte o pole albo z wykuszem; bez miejsca na to cofnięte z tej strony */
  function lean(r: Rect, o: CasaOpts, k: number): Rect {
    const dir = (h3(o.salt, 26 + k, 121) * 4) | 0, grow = h3(o.salt, 27 + k, 122) < 0.5, [x0, x1, y0, y1] = r;
    const n: Rect = dir === 0 ? [grow ? x0 : x0 + 1, x1 + 1, y0, y1] : dir === 1 ? [x0 - 1, grow ? x1 : x1 - 1, y0, y1]
      : dir === 2 ? [x0, x1, grow ? y0 : y0 + 1, y1 + 1] : [x0, x1, y0 - 1, grow ? y1 : y1 - 1];
    if (rectUp(o, n)) { takeRect(o, n); return n; }
    const sb: Rect = dir === 0 ? [x0, x1 - 1, y0, y1] : dir === 1 ? [x0 + 1, x1, y0, y1] : dir === 2 ? [x0, x1, y0, y1 - 1] : [x0, x1, y0 + 1, y1];
    return sb[1] - sb[0] >= 2 && sb[3] - sb[2] >= 2 ? sb : r;
  }
  /** czerwona kopułka na białym bębnie w środku tarasu (3 × 3) */
  function cupola(r: Rect, h: number) {
    const [x0, x1, y0, y1] = r, cx = (x0 + x1) >> 1, cy = (y0 + y1) >> 1;
    if (x1 - x0 < 4 || y1 - y0 < 4) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (get(cx + dx, cy + dy, h + 1)) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      set(cx + dx, cy + dy, h + 1, (dx === 0) !== (dy === 0) ? 'slit' : 'trimW'); set(cx + dx, cy + dy, h + 2, 'trimW');
      set(cx + dx, cy + dy, h + 3, 'domeR');
      if (!dx || !dy) set(cx + dx, cy + dy, h + 4, 'domeR');
    }
    set(cx, cy, h + 5, 'domeR2');
    return true;
  }

  function toonCasa(o: CasaOpts) {
    const s = o.salt, r: Rect = [o.x0, o.x1, o.y0, o.y1], tiles = TROOF[(h3(s, 23, 118) * TROOF.length) | 0];
    const [dx, dy] = step(o.front), w2 = o.wall2 ?? o.wall;
    /** krzywy dom: piętra po kolei, każde wyższe przesunięte, nad ostatnim stromy dach z kominem */
    const stack = (nf: number) => {
      let q: Rect = r, b = 1;
      for (let k = 0; k < nf; k++) {
        if (k > 0) q = lean(q, o, k);
        b = tbox(q, b, 1, o, k > 0 && h3(s, 25 + k, 120) < 0.3 ? w2 : o.wall, k === 0) + 1;
      }
      const e = hat(q, b - 1, o, tiles, 2);
      if (h3(s, 28, 123) < 0.7 && e[1] - e[0] >= 3 && e[3] - e[2] >= 3) crooked(e[0] + 1, e[2] + 1, b - 1 + 1 + 2 + 1, -1, 0);
    };
    /** dom-tort: kondygnacje coraz węższe o pole z każdej strony, na każdym stopniu balustrada z doniczkami */
    const torta = () => {
      let q: Rect = r, t = tbox(q, 1, Math.max(1, o.floors - 1), o, o.wall, true);
      for (let k = 1; k <= 2; k++) {
        const n: Rect = [q[0] + 1, q[1] - 1, q[2] + 1, q[3] - 1];
        if (n[1] - n[0] < 2 || n[3] - n[2] < 2 || (k === 2 && o.floors < 3)) break;
        tterrace(q, t, o);
        t = tbox(n, t + 1, 1, o, k & 1 ? w2 : o.wall, false);
        q = n;
      }
      tterrace(q, t, o);
      if (!cupola(q, t)) {
        // drzewko cytrynowe w donicy na szczycie
        const cx = (q[0] + q[1]) >> 1, cy = (q[2] + q[3]) >> 1;
        set(cx, cy, t + 1, 'cocci1'); set(cx, cy, t + 2, 'vine1'); set(cx, cy, t + 3, 'lemY');
      }
    };
    switch (o.kind) {
      case 'casetta': {
        const h = tbox(r, 1, 1, o, o.wall, true), g = gable2(r, h, o, tiles, o.wall);
        if (h3(s, 29, 124) < 0.7) {
          const a = g.alongX ? o.x0 + 1 : o.y0 + 1, b = g.B0 + 1, x = g.alongX ? a : b, y = g.alongX ? b : a;
          crooked(x, y, h + 4, g.alongX ? -1 : 0, g.alongX ? 0 : -1);
        }
        break;
      }
      case 'tetto': stack(Math.max(2, o.floors)); break;
      case 'palazzina': if (h3(s, 30, 125) < 0.5) stack(o.floors); else torta(); break;
      case 'gradoni': torta(); break;
      case 'torretta': {
        const h = tbox(r, 1, o.floors, o, o.wall, true);
        tterrace(r, h, o);
        // chuda wieża 3 × 3 w tylnym rogu, dwa piętra nad tarasem, spiczasty daszek, maszt z chorągiewką
        const tx0 = dx > 0 ? o.x0 : dx < 0 ? o.x1 - 2 : h3(s, 15, 108) < 0.5 ? o.x0 : o.x1 - 2;
        const ty0 = dy > 0 ? o.y0 : dy < 0 ? o.y1 - 2 : h3(s, 16, 109) < 0.5 ? o.y0 : o.y1 - 2;
        const tr: Rect = [tx0, tx0 + 2, ty0, ty0 + 2], t = tbox(tr, h + 1, 2, o, w2, false);
        const e = hat(tr, t, o, tiles, 3), cx = tx0 + 1, cy = ty0 + 1;
        const top = t + 1 + 3 * Math.min(cx - e[0], e[1] - cx, cy - e[2], e[3] - cy);
        set(cx, cy, top + 1, 'iron'); set(cx, cy, top + 2, 'iron'); set(cx, cy, top + 3, 'iron');
        set(cx + 1, cy, top + 3, 'cRed'); set(cx + 1, cy, top + 2, 'cRed');
        break;
      }
      default: {
        const h = tbox(r, 1, o.floors, o, o.wall, true);
        tterrace(r, h, o);
        if (!(h3(s, 31, 126) < 0.35 && cupola(r, h))) roofProps(o.x0, o.x1, o.y0, o.y1, h, o, s);
      }
    }
    houses.push({ r, front: o.front, tag: o.tag });
    if (h3(s, 19, 112) < 0.5) bougainvillea(o.x0, o.x1, o.y0, o.y1, o);
  }
  /** pranie na sznurze przez ulicę: od ściany domu do ściany domu naprzeciwko (3–9 pól), na wysokości drugiego piętra.
   *  Sznur i ubrania w drobnych voxelach świata (skala 1), bo w skali budowania sznur wyglądałby jak belka; `k`: skala, w której
   *  stawiane są domy (po rysowaniu wraca) */
  function lines(z = 9, k = 2) {
    const draws: [Side, number, number, number, number, number][] = [];
    for (const H of houses) for (const sd of [H.front, (H.front ^ 1) as Side, (H.front ^ 2) as Side, (H.front ^ 3) as Side]) {
      const [x0, x1, y0, y1] = H.r;
      if (h3(x0 + sd, y0, 127) > 0.6) continue;
      const [dx, dy] = step(sd), cx = dx ? (dx > 0 ? x1 : x0) : (x0 + x1) >> 1, cy = dy ? (dy > 0 ? y1 : y0) : (y0 + y1) >> 1;
      if (!get(cx, cy, z)) continue;
      let j = 1;
      while (j < 4 && get(cx + dx * j, cy + dy * j, z)) j++;
      const j0 = j;
      while (j - j0 < 10 && !get(cx + dx * j, cy + dy * j, z) && !get(cx + dx * j, cy + dy * j, z - 1)) j++;
      const hx = cx + dx * j, hy = cy + dy * j;
      if (j - j0 < 3 || j - j0 >= 10 || !get(hx, hy, z) || !houses.some((K) => K !== H && hx >= K.r[0] - 1 && hx <= K.r[1] + 1 && hy >= K.r[2] - 1 && hy <= K.r[3] + 1)) continue;
      draws.push([sd, cx, cy, j0, j, H.tag]);
    }
    if (!draws.length) return;
    w.scale(1);
    const zt = (z - 1) * k + k; // górny voxel świata w polu budowania z
    for (const [sd, cx, cy, j0, j, tag] of draws) {
      w.tag(tag);
      const [dx, dy] = step(sd);
      // pierwszy i ostatni voxel świata między ścianami, wzdłuż osi sznura
      const a0 = dx > 0 ? (cx + j0) * k : dx < 0 ? (cx - j + 1) * k : dy > 0 ? (cy + j0) * k : (cy - j + 1) * k;
      const a1 = a0 + (j - j0) * k - 1, p = dx ? cy * k + (k >> 1) : cx * k + (k >> 1);
      for (let a = a0; a <= a1; a++) {
        const x = dx ? a : p, y = dx ? p : a;
        set(x, y, zt, 'cGrey');
        const u = a - a0 - 1;
        if (u >= 0 && a < a1 - 1 && u % 3 !== 2 && h3(a - (u % 3), p, 128) < 0.85) {
          const m = TCLOTH[(((u / 3) | 0) + x + y) % TCLOTH.length], n = u % 3 === 0 ? 3 : 2;
          for (let i = 1; i <= n; i++) set(x, y, zt - i, m);
        }
      }
    }
    w.scale(k);
    w.tag(houses[houses.length - 1].tag);
  }

  function casa(o: CasaOpts) {
    const { x0, x1, y0, y1 } = o, h = o.floors * FL + 1, s = o.salt;
    w.tag(o.tag);
    if (toon) { toonCasa(o); return; }
    const [dx, dy] = step(o.front);
    switch (o.kind) {
      case 'casetta':
        shell(x0, x1, y0, y1, FL + 1, o); gable(x0, x1, y0, y1, FL + 1, o); break;
      case 'tetto':
        shell(x0, x1, y0, y1, h, o, 2); break;
      case 'palazzina':
        if (h3(s, 1, 90) < 0.5) shell(x0, x1, y0, y1, h, o, 2);
        else { shell(x0, x1, y0, y1, h, o); terrace(x0, x1, y0, y1, h, o, s); roofProps(x0, x1, y0, y1, h, o, s); }
        break;
      case 'gradoni': {
        // niższa część od ulicy (o piętro niższa, z tarasem), wyższa z tyłu
        const alongX = dx !== 0, len = alongX ? x1 - x0 + 1 : y1 - y0 + 1, fd = Math.max(2, Math.round(len * 0.4));
        const fr = alongX ? (dx > 0 ? [x1 - fd + 1, x1, y0, y1] : [x0, x0 + fd - 1, y0, y1]) : dy > 0 ? [x0, x1, y1 - fd + 1, y1] : [x0, x1, y0, y0 + fd - 1];
        const rr = alongX ? (dx > 0 ? [x0, x1 - fd, y0, y1] : [x0 + fd, x1, y0, y1]) : dy > 0 ? [x0, x1, y0, y1 - fd] : [x0, x1, y0 + fd, y1];
        const hr = Math.max(2, o.floors) * FL + 1, hf = hr - FL;
        if (h3(s, 2, 90) < 0.4) shell(rr[0], rr[1], rr[2], rr[3], hr, o, 2);
        else { shell(rr[0], rr[1], rr[2], rr[3], hr, o); terrace(rr[0], rr[1], rr[2], rr[3], hr, o, s + 1); }
        shell(fr[0], fr[1], fr[2], fr[3], hf, o); terrace(fr[0], fr[1], fr[2], fr[3], hf, o, s);
        if (!o.shops) door(fr[0], fr[1], fr[2], fr[3], o);
        if (h3(s, 14, 107) < 0.35) bougainvillea(x0, x1, y0, y1, o);
        return;
      }
      case 'torretta': {
        shell(x0, x1, y0, y1, h, o); terrace(x0, x1, y0, y1, h, o, s);
        // wieżyczka 3 × 3 w tylnym rogu, piętro wyżej, z dachówką
        const tx0 = dx > 0 ? x0 : dx < 0 ? x1 - 2 : h3(s, 15, 108) < 0.5 ? x0 : x1 - 2;
        const ty0 = dy > 0 ? y0 : dy < 0 ? y1 - 2 : h3(s, 16, 109) < 0.5 ? y0 : y1 - 2;
        shell(tx0, tx0 + 2, ty0, ty0 + 2, h + FL, o); cap(tx0, tx0 + 2, ty0, ty0 + 2, h + FL);
        break;
      }
      default:
        shell(x0, x1, y0, y1, h, o); terrace(x0, x1, y0, y1, h, o, s); roofProps(x0, x1, y0, y1, h, o, s);
    }
    if (o.kind !== 'casetta' && o.floors >= 2 && h3(s, 17, 110) < 0.65) balconies(x0, x1, y0, y1, h, o, 1);
    if (!o.shops) door(x0, x1, y0, y1, o);
    if ((o.wall === 'napW' || o.wall === 'arW' || o.wall === 'siLib' || o.wall === 'palT1') && o.floors <= 2 && h3(s, 18, 111) < 0.35) quoins(x0, x1, y0, y1, o.kind === 'casetta' ? FL + 1 : h);
    if (h3(s, 19, 112) < 0.35) bougainvillea(x0, x1, y0, y1, o);
  }
  return { casa, lines };
}
