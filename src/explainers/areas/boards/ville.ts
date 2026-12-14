// Wille Liberty dla pasa willi za borgo na planszy mondello-monti (krok 12 planu, docs/PLAN-MODEL-OSM.md). Osobne bryły
// obok zwykłych domów z case.ts. Wzór ogólny według zdjęć Szymona z Mondello i Valdesi (tylko jako wzór, bez zdjęć w repo):
// ściany w ochrze, kremie i bladym różu, zielone okiennice, jasne gzymsy; willa z wieżą-belwederem pod szerokim okapem
// z dachówki, willa z blankami na płaskim dachu i narożną wieżyczką ze spiczastym daszkiem, willa z loggią na łukach
// i kolumnach na parterze i balkonem z żelazną balustradą; ogród za murkiem z żywopłotem, filary bramy i żelazna brama,
// palmy, pinie, oleandry i bugenwille. Żadna willa nie odwzorowuje konkretnego budynku; rozmieszczenie, wielkość
// i kolory umowne. Losowość tylko z h3 (stałe ziarno), więc reszta planszy nie zależy od liczby willi.
import { h3 } from '../../capitals/materials';
import type { Mat, World } from '../../capitals/engine';
import type { Side } from './case';

export type VillaKind = 'torre' | 'merli' | 'loggia';
export interface VillaOpts {
  /** działka z ogrodem w polach budowania (bieżąca skala świata), granice włącznie; dom stoi w środku z odstępem `gap` */
  x0: number; x1: number; y0: number; y1: number;
  kind: VillaKind; front: Side; salt: number; tag: number;
}

const FL = 5;
/** ściany willi: ochra, krem, blady róż, żółć, biel */
export const VILLA_WALLS = ['stY', 'palT1', 'stC', 'napP', 'stO', 'palP', 'arW', 'siLib'];
const BLOOM: Mat[] = ['czCip2', 'flowW', 'gsP', 'flowW'];

export function villaKit(w: World) {
  const { set, get, palazzo } = w;
  const step = (s: Side): [number, number] => (s === 0 ? [1, 0] : s === 1 ? [-1, 0] : s === 2 ? [0, 1] : [0, -1]);
  const tiles = (x: number, y: number) => ((x + y) & 1 ? 'terra' : 'terra2');
  const palm = (x: number, y: number, h = 6) => {
    for (let z = 1; z <= h; z++) set(x, y, z, 'palmT');
    set(x, y, h + 1, 'palmL');
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + dx, y + dy, h + 1, 'palmL2'); set(x + dx * 2, y + dy * 2, h, 'palmL'); }
  };
  /** pinia parasolowata: wysoki pień, płaska szeroka korona */
  const umbrella = (x: number, y: number) => {
    for (let z = 1; z <= 6; z++) set(x, y, z, 'trunk');
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { if (Math.abs(dx) + Math.abs(dy) > 3) continue; set(x + dx, y + dy, 7, h3(x + dx, y + dy, 41) < 0.5 ? 'pine1' : 'pine2'); if (Math.abs(dx) + Math.abs(dy) <= 1) set(x + dx, y + dy, 8, 'pine2'); }
  };
  /** krzew oleandra albo bugenwilli: zieleń z kwiatami */
  const bush = (x: number, y: number, k: number) => { set(x, y, 1, 'tree3'); set(x, y, 2, h3(x, y, 120) < 0.6 ? BLOOM[(k * 7 + x + y) % BLOOM.length] : 'tree1'); };

  /** dach kopertowy z okapem: warstwa dachówki o pole szersza niż ściany, wyżej coraz mniejsze warstwy */
  function eaveRoof(x0: number, x1: number, y0: number, y1: number, h: number) {
    for (let r = 0; ; r++) {
      const ax0 = x0 - 1 + r, ax1 = x1 + 1 - r, ay0 = y0 - 1 + r, ay1 = y1 + 1 - r;
      if (ax0 > ax1 || ay0 > ay1) break;
      for (let y = ay0; y <= ay1; y++) for (let x = ax0; x <= ax1; x++) set(x, y, h + 1 + r, tiles(x, y));
    }
  }
  /** blanki na krawędzi płaskiego dachu: co drugie pole wyżej */
  function merlons(x0: number, x1: number, y0: number, y1: number, h: number) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (x !== x0 && x !== x1 && y !== y0 && y !== y1) { set(x, y, h, 'paveL'); continue; }
      set(x, y, h + 1, 'trimW'); if ((x + y) % 2 === 0) set(x, y, h + 2, 'trimW');
    }
  }
  /** balkon przed środkiem ściany od ulicy: płyta i żelazna balustrada */
  function balcony(x0: number, x1: number, y0: number, y1: number, front: Side, z: number) {
    const [dx, dy] = step(front), alongX = dy !== 0, a0 = alongX ? x0 : y0, a1 = alongX ? x1 : y1, m = (a0 + a1) >> 1;
    for (let a = m - 1; a <= m + 1; a++) {
      const x = alongX ? a : dx > 0 ? x1 + 1 : x0 - 1, y = alongX ? (dy > 0 ? y1 + 1 : y0 - 1) : a;
      set(x, y, z, 'stoneL'); set(x, y, z + 1, 'iron');
    }
  }

  function villa(o: VillaOpts) {
    const { x0, x1, y0, y1, front, salt: s } = o, [dx, dy] = step(front);
    const wall = VILLA_WALLS[(h3(s, 1, 121) * VILLA_WALLS.length) | 0], shut = h3(s, 2, 122) < 0.8 ? 'shutG' : 'shutB';
    // dom w środku działki: od frontu 3 pola ogrodu (brama, ścieżka), z pozostałych stron 2
    const bx0 = x0 + (dx < 0 ? 3 : 2), bx1 = x1 - (dx > 0 ? 3 : 2), by0 = y0 + (dy < 0 ? 3 : 2), by1 = y1 - (dy > 0 ? 3 : 2);
    w.tag(o.tag);
    const h = 2 * FL + 1;
    if (o.kind === 'merli') {
      palazzo({ x0: bx0, x1: bx1, y0: by0, y1: by1, h, wall, trim: 'trimW', per: 3, R: 0, chim: 0, shut, tag: o.tag });
      merlons(bx0, bx1, by0, by1, h);
      // narożna wieżyczka od frontu: piętro wyżej, z blankami albo spiczastym daszkiem
      const tx = dx > 0 ? bx1 - 2 : dx < 0 ? bx0 : h3(s, 3, 123) < 0.5 ? bx0 : bx1 - 2, ty = dy > 0 ? by1 - 2 : dy < 0 ? by0 : h3(s, 4, 124) < 0.5 ? by0 : by1 - 2;
      const th = h + FL + 1;
      palazzo({ x0: tx, x1: tx + 2, y0: ty, y1: ty + 2, h: th, wall, trim: 'trimW', per: 3, R: 0, chim: 0, shut, tag: o.tag });
      if (h3(s, 5, 125) < 0.5) merlons(tx, tx + 2, ty, ty + 2, th);
      else { for (let y = ty; y <= ty + 2; y++) for (let x = tx; x <= tx + 2; x++) set(x, y, th + 1, tiles(x, y)); set(tx + 1, ty + 1, th + 2, 'terra'); set(tx + 1, ty + 1, th + 3, 'terra2'); set(tx + 1, ty + 1, th + 4, 'iron'); }
    } else if (o.kind === 'loggia') {
      palazzo({ x0: bx0, x1: bx1, y0: by0, y1: by1, h, wall, trim: 'trimW', per: 3, R: 0, chim: 0, shut, tag: o.tag });
      eaveRoof(bx0, bx1, by0, by1, h);
      // loggia na parterze od frontu: kolumny co drugie pole, za nimi cień, nad łukami jasny gzyms; balkon nad nią
      const alongX = dy !== 0, fx = dx > 0 ? bx1 : bx0, fy = dy > 0 ? by1 : by0, a0 = (alongX ? bx0 : by0) + 1, a1 = (alongX ? bx1 : by1) - 1;
      for (let a = a0; a <= a1; a++) {
        const x = alongX ? a : fx, y = alongX ? fy : a, col = (a - a0) % 2 === 0 || a === a1;
        for (let z = 1; z <= 4; z++) set(x, y, z, col ? 'trimW' : 0);
        if (!col) for (let z = 1; z <= 4; z++) set(x - dx, y - dy, z, z <= 3 ? 'winD' : wall);
        set(x, y, 5, 'trimW');
      }
      balcony(bx0, bx1, by0, by1, front, FL + 1);
    } else {
      palazzo({ x0: bx0, x1: bx1, y0: by0, y1: by1, h, wall, trim: 'trimW', per: 3, R: 2, chim: 1, shut, tag: o.tag });
      // wieża-belweder w rogu od frontu: dwa piętra nad dachem, szeroki okap z dachówki, na górze potrójne okna
      const T = bx1 - bx0 >= 7 && by1 - by0 >= 7 ? 4 : 3;
      const tx = dx > 0 ? bx1 - T + 1 : dx < 0 ? bx0 : h3(s, 3, 123) < 0.5 ? bx0 : bx1 - T + 1, ty = dy > 0 ? by1 - T + 1 : dy < 0 ? by0 : h3(s, 4, 124) < 0.5 ? by0 : by1 - T + 1;
      const th = h + 2 * FL;
      palazzo({ x0: tx, x1: tx + T - 1, y0: ty, y1: ty + T - 1, h: th, wall, trim: 'trimW', per: 3, R: 0, chim: 0, shut, tag: o.tag });
      for (let y = ty; y <= ty + T - 1; y++) for (let x = tx; x <= tx + T - 1; x++) {
        const ex = x === tx || x === tx + T - 1, ey = y === ty || y === ty + T - 1;
        if ((ex || ey) && !(ex && ey)) for (let z = th - 4; z <= th - 2; z++) set(x, y, z, 'winD');
      }
      eaveRoof(tx, tx + T - 1, ty, ty + T - 1, th);
      balcony(bx0, bx1, by0, by1, front, FL + 1);
    }
    // ogród: murek z żywopłotem, filary bramy i brama od ulicy, palmy i pinia, krzewy w kwiatach
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 || y === y0 || y === y1; if (!edge) continue;
      const onFront = (dx > 0 && x === x1) || (dx < 0 && x === x0) || (dy > 0 && y === y1) || (dy < 0 && y === y0);
      const mid = dx ? Math.abs(y - ((y0 + y1) >> 1)) : Math.abs(x - ((x0 + x1) >> 1));
      if (onFront && mid <= 1) { set(x, y, 1, mid === 1 ? 'stoneL' : 'iron'); if (mid === 1) { set(x, y, 2, 'stoneL'); set(x, y, 3, 'trimW'); } else set(x, y, 2, 'iron'); continue; }
      set(x, y, 1, 'stoneL'); if (h3(x, y, 126) < 0.8) set(x, y, 2, (x + y) % 3 ? 'tree1' : 'tree2');
    }
    const free = (x: number, y: number, r: number) => { for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) { if (xx <= x0 || xx >= x1 || yy <= y0 || yy >= y1) return false; for (let z = 1; z <= 8; z++) if (get(xx, yy, z)) return false; } return true; };
    const spots: number[][] = [];
    for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) spots.push([x, y, h3(x, y, s % 97 + 127)]);
    spots.sort((a, b) => a[2] - b[2]);
    let palms = 0, pines = 0, bushes = 0;
    for (const [x, y] of spots) {
      if (palms < 2 && free(x, y, 2)) { palm(x, y); palms++; }
      else if (pines < 1 && free(x, y, 2)) { umbrella(x, y); pines++; }
      else if (bushes < 6 && free(x, y, 0)) { bush(x, y, bushes); bushes++; }
    }
  }
  return { villa, palm, umbrella, bush };
}
