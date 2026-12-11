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
}

const FL = 5;
const BOUG: Mat[] = ['czCip', 'cPink', 'czCip', 'vine2'];
const CLOTH: Mat[] = ['cWhite', 'cBlue', 'cRed', 'cYel', 'cWhite', 'cPink'];

export function casaKit(w: World) {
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

  function casa(o: CasaOpts) {
    const { x0, x1, y0, y1 } = o, h = o.floors * FL + 1, s = o.salt;
    w.tag(o.tag);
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
  return { casa };
}
