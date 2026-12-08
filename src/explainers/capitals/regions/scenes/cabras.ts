// Zbliżenie Cabras (próba „więcej szczegółów”): scena jednego miejsca w skali dwa razy drobniejszej niż działki 40 × 40
// plansz stolic, otwierana z makiety Sardynii (?region, kliknięcie Cabras). Ludzie mają 5 voxeli wzrostu zamiast 3.
// Z opisu miejsca (tag `cabras` z cities/cagliari.ts, źródła tam): laguna Cabras nad Zatoką Oristano, spółdzielnie rybaków,
// łowione głównie cefale, z ich ikry solona i suszona bursztynowa bottarga.
// Scenografia (umowne): układ brzegu, trzcinowisko, sieci na palikach, pomost, łodzie (w tym jedna z trzciny), domy rybaków
// i chata z trzciny, stojaki z parami worków ikry, stół do solenia, skrzynki z cefalami, czaple, flamingi i ludzie.
// Laguna leży na zachodzie (po lewej), jak woda przy winiecie Cabras na makiecie. Scena leży na makiecie wyspy w miejscu winiety Cabras,
// więc to cienki płat terenu bez głębokich boków klocka.
import { M, h3 } from '../../materials';
import type { City, CityActors, Mat, World } from '../../engine';
import { CAGLIARI } from '../../cities/cagliari';

/** bok kafla, przesunięcie kafla w świecie */
const N = 88, O = 6;
/** brzeg: pola z u + v mniejszym niż shore(u - v) to laguna */
const shore = (s: number) => 74 + Math.round(5 * Math.sin(s / 11) + 2 * Math.sin(s / 4.3));
const isWater = (u: number, v: number) => u + v < shore(u - v);
const dShore = (u: number, v: number) => u + v - shore(u - v);

function build(w: World): CityActors {
  const { set, light, chimney, seed, rnd } = w;
  // scena rysowana w układzie „laguna z tyłu”, a kładziona obrócona o 90°: laguna po lewej, na zachodzie, jak woda obok
  // winiety Cabras na makiecie wyspy (u, v sceny → x = v, y = N − 1 − u świata)
  const X = (u: number, v: number) => v + O, Y = (u: number) => N - 1 - u + O;
  const S = (u: number, v: number, z: number, m: Mat | 0) => set(X(u, v), Y(u), z, m);
  const WARM = [1, 0.8, 0.45];
  seed(1509);

  /* ---------- teren i laguna ---------- */
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
    const edge = u === 0 || v === 0 || u === N - 1 || v === N - 1;
    if (isWater(u, v)) {
      const d = -dShore(u, v), k = h3(u, v, 1);
      S(u, v, -1, d <= 2 ? 'lagS' : k < 0.35 ? 'lag1' : k < 0.75 ? 'lag2' : 'lag3');
      for (let z = -2; z >= -3; z--) S(u, v, z, z === -2 ? 'lag2' : z === -3 ? 'mud2' : 'soil2');
      continue;
    }
    const d = dShore(u, v), k = h3(u, v, 2);
    // pas piasku przy wodzie, ubite podwórze w środku, trawa i makia dalej
    const yard = Math.hypot(u - 52, v - 50) < 15 || (Math.abs(u - v - 2) <= 2 && d > 0);
    // poza podwórzem te same pola co na makiecie dookoła (równina Oristano: pszenica, ugór, oliwki, łąka, makia), łaty dwa
    // razy mniejsze, żeby scena wtapiała się w wyspę
    const f = h3(u >> 3, v >> 3, 7), field: Mat = f < 0.3 ? (k < 0.5 ? 'baWheat' : 'baWheat2') : f < 0.42 ? 'soil2' : f < 0.62 ? (k < 0.5 ? 'olive1' : 'grass2') : f < 0.82 ? (k < 0.45 ? 'grass2' : k < 0.75 ? 'scrub1' : 'grass3') : k < 0.97 ? (k < 0.5 ? 'grass1' : 'grass2') : 'flowW';
    S(u, v, 0, d <= 2 ? (k < 0.5 ? 'sand' : 'sand2') : yard ? (k < 0.5 ? 'aia' : 'dust') : field);
    for (let z = -1; z >= -2; z--) S(u, v, z, z === -1 ? 'bed' : 'soil');
  }

  /* ---------- trzcinowisko wzdłuż brzegu i na płyciznach ---------- */
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
    const d = dShore(u, v), k = h3(u, v, 3);
    if (Math.abs(u - v - 2) <= 3) continue; // przejście na pomost
    if (d >= -3 && d <= 1 && k < 0.55 && h3(u >> 2, v >> 2, 4) < 0.7) {
      const z0 = d <= 0 ? 0 : 1, hh = 2 + Math.round(h3(u, v, 5) * 3);
      for (let z = z0; z < z0 + hh; z++) S(u, v, z, z === z0 + hh - 1 && h3(u, v, 6) < 0.4 ? 'stubble' : 'caReed');
    }
  }

  /* ---------- pomost z desek w głąb laguny ---------- */
  for (let k = 0; k < 18; k++) {
    const u = 38 - k, v = 36 - k;
    if (!isWater(u, v) && k > 3) break;
    for (const [du, dv] of [[0, 0], [1, 0], [0, 1], [1, -1], [-1, 1]]) S(u + du, v + dv, 0, (k + du) % 3 ? 'wood' : 'wood2');
    if (k % 4 === 0) { S(u + 1, v - 1, 1, 'wood2'); S(u - 1, v + 1, 1, 'wood2'); }
  }

  /* ---------- sieci na palikach: płot w lagunie ---------- */
  for (let k = 0; k <= 26; k++) {
    const u = 8 + k, v = 40 - Math.round(k * 0.35);
    if (!isWater(u, v)) continue;
    if (k % 3 === 0) for (let z = -1; z <= 3; z++) S(u, v, z, 'wood2');
    else { S(u, v, 2, 'rope'); if (k % 2) S(u, v, 1, 'rope'); S(u, v, 0, 'rope'); }
  }

  /* ---------- łodzie ---------- */
  /** łódź: kadłub długości L wzdłuż u, burty w kolorze, białe obrzeże, ławki w środku; z = poziom wody */
  function boat(u0: number, v0: number, L: number, hull: Mat) {
    for (let i = 0; i < L; i++) {
      const tip = i === 0 || i === L - 1, wide = !tip;
      for (const dv of wide ? [-1, 0, 1] : [0]) {
        const side = dv !== 0 || tip;
        S(u0 + i, v0 + dv, 0, side ? hull : 'wood2');
        if (side) S(u0 + i, v0 + dv, 1, tip ? 'boatW' : 'boatW');
      }
      if (i % 3 === 1 && wide) S(u0 + i, v0, 1, 'wood');
    }
  }
  boat(18, 24, 8, 'boatB'); boat(10, 34, 7, 'boatR');
  // łódź z trzciny na brzegu: wiązki zwężone na końcach, podniesiony dziób
  for (let i = 0; i < 9; i++) for (const dv of i === 0 || i === 8 ? [0] : [-1, 0]) { S(58 + i, 22 + dv, 1, 'caReed'); if (i > 1 && i < 7) S(58 + i, 22 + dv, 2, 'stubble'); }
  S(58, 22, 2, 'caReed'); S(58, 22, 3, 'caReed'); S(66, 22, 2, 'caReed');

  /* ---------- domy rybaków ---------- */
  /** dom z dwuspadowym dachem wzdłuż u: ściany z oknami i okiennicami, drzwi od strony podwórza (+v) */
  function house(u0: number, v0: number, wu: number, wv: number, h: number, wall: Mat, trim: Mat) {
    const half = (wv - 1) / 2;
    for (let v = v0; v < v0 + wv; v++) for (let u = u0; u < u0 + wu; u++) {
      const eu = u === u0 || u === u0 + wu - 1, ev = v === v0 || v === v0 + wv - 1;
      for (let z = 1; z <= h; z++) {
        let m: Mat = wall;
        if (z === 1) m = 'stoneS';
        else if (ev && !eu) {
          const a = (u - u0) % 4;
          if (v === v0 + wv - 1 && u === u0 + 3 && z <= 4) m = 'door';
          else if (a === 2 && z >= 3 && z <= 4) m = h3(u, v, z) < 0.5 ? 'winD' : 'winL';
          else if ((a === 1 || a === 3) && z >= 3 && z <= 4 && u !== u0 + 3) m = 'shutG';
        } else if (eu && !ev && (v - v0) % 3 === 1 && z >= 3 && z <= 4) m = 'winD';
        if (z === h) m = ev || eu ? trim : m;
        S(u, v, z, m);
      }
      // dach: dachówka rośnie o jeden na pole od okapu do kalenicy, szczyty ścian domknięte murem
      const r = Math.round(half - Math.abs(v - v0 - half));
      for (let k = 0; k <= r; k++) S(u, v, h + 1 + k, k === r ? ((u + v) & 1 ? 'terra' : 'terra2') : eu ? wall : 0);
      if (!eu) S(u, v, h + 1 + r, (u + v) & 1 ? 'terra' : 'terra2');
    }
    // okap: rząd dachówek poza ścianą od frontu
    for (let u = u0; u < u0 + wu; u++) S(u, v0 + wv, h + 1, 'terra2');
  }
  house(60, 30, 12, 7, 6, 'czWh', 'caLime2');
  house(70, 46, 10, 7, 6, 'genC', 'caLime3');
  S(64, 31, 11, 'chim'); S(64, 31, 12, 'chimT'); chimney(X(64, 31), Y(64), 13);
  // ławka i sieci rozłożone do suszenia przed domem
  for (let u = 62; u <= 66; u++) { S(u, 38, 1, 'wood'); }
  for (let u = 74; u <= 79; u++) for (let v = 55; v <= 57; v++) if ((u + v) % 2) S(u, v, 1, 'rope');
  // chata z trzciny na kamiennej podmurówce
  {
    const cu = 44, cv = 66, R = 4.5;
    for (let v = cv - 5; v <= cv + 5; v++) for (let u = cu - 5; u <= cu + 5; u++) {
      const d = Math.hypot(u - cu, v - cv);
      if (d > R) continue;
      for (let z = 1; z <= 4; z++) S(u, v, z, d > R - 1 ? (z === 1 ? 'cbCa' : u - cu > 2 && Math.abs(v - cv) <= 1 && z <= 3 ? 'door' : 'caReed') : 'hutIn');
      for (let k = 0; k < 5; k++) if (d <= R - k * 0.95) S(u, v, 5 + k, k % 2 ? 'stubble' : 'caReed');
    }
  }

  /* ---------- stojaki z bottargą: pary worków ikry wiszą na żerdziach ---------- */
  for (const [ru, rv] of [[40, 46], [48, 54]]) {
    for (const k of [0, 14]) for (let z = 1; z <= 9; z++) S(ru + k, rv, z, 'wood2');
    for (let k = 0; k <= 14; k++) S(ru + k, rv, 9, 'wood2');
    for (let k = 2; k <= 12; k += 2) {
      S(ru + k, rv, 8, 'rope');
      for (const [dv, len] of [[-1, 3], [1, 3]]) for (let z = 7; z > 7 - len; z--) S(ru + k, rv + dv, z, z === 7 ? 'caBott2' : h3(ru + k, rv + dv, z) < 0.5 ? 'caBott' : 'caBott2');
      S(ru + k, rv - 1, 8, 'rope'); S(ru + k, rv + 1, 8, 'rope');
    }
  }

  /* ---------- stół do solenia, misa z solą, skrzynki z cefalami ---------- */
  for (let u = 54; u <= 64; u++) for (let v = 62; v <= 64; v++) {
    if ((u === 54 || u === 64) && (v === 62 || v === 64)) { S(u, v, 1, 'wood2'); S(u, v, 2, 'wood2'); }
    S(u, v, 3, 'wood');
    S(u, v, 4, v === 63 && u % 2 === 0 ? (u % 4 ? 'caBott' : 'caBott2') : (u + v) % 3 === 0 ? 'saltW' : (u + v) % 3 === 1 ? 'caBott2' : 'saltW');
  }
  for (let u = 66; u <= 68; u++) for (let v = 62; v <= 64; v++) { S(u, v, 1, 'wood2'); S(u, v, 2, u === 67 && v === 63 ? 'saltW' : 'wood2'); if (u === 67 && v === 63) S(u, v, 3, 'saltW'); }
  for (const [cu, cv, n] of [[56, 70, 3], [60, 70, 2], [64, 70, 1], [58, 74, 2]]) for (let z = 1; z <= n; z++) {
    for (let u = cu; u < cu + 3; u++) for (let v = cv; v < cv + 2; v++) S(u, v, z, (u === cu || u === cu + 2 || v === cv) ? 'wood' : 'wood2');
    if (z === n) for (let u = cu; u < cu + 3; u++) S(u, cv + 1, n + 1, (u + n) % 2 ? 'fishS' : 'cozza');
  }

  /* ---------- ludzie (5 voxeli) i ptaki ---------- */
  const COATS = ['cWhite', 'cBlue', 'cRed', 'cYel', 'cGrey', 'cGreen'];
  function man(u: number, v: number, coat?: Mat) {
    const c = coat ?? COATS[(rnd() * COATS.length) | 0];
    S(u, v, 1, 'pInk'); S(u, v, 2, rnd() < 0.5 ? 'jeans' : 'pInk'); S(u, v, 3, c); S(u, v, 4, c); S(u, v, 5, rnd() < 0.8 ? 'skin' : 'skin2');
  }
  man(59, 66, 'cWhite'); man(61, 66, 'cBlue'); man(57, 60, 'cYel'); man(46, 50, 'cGrey'); man(66, 72, 'cRed'); man(30, 31, 'cGreen');
  // czaple na płyciźnie i stadko flamingów dalej w lagunie
  for (const [u, v] of [[24, 46], [14, 52]]) { S(u, v, 0, 'iron'); S(u, v, 1, 'heron'); S(u, v, 2, 'heron'); S(u + 1, v, 2, 'heron'); }
  for (let i = 0; i < 9; i++) { const u = 8 + ((i * 7) % 18), v = 8 + ((i * 5) % 14); if (!isWater(u, v)) continue; S(u, v, 0, 'iron'); S(u, v, 1, 'caFlam'); S(u + 1, v, 1, 'caFlam'); S(u + 1, v, 2, 'caFlam'); S(u + 1, v, 3, 'caFlam2'); }

  /* ---------- noc ---------- */
  light({ x: X(66, 39), y: Y(66), z: 4, r: 14, c: WARM, p: 0.95 }); light({ x: X(75, 54), y: Y(75), z: 4, r: 12, c: WARM, p: 0.85 });
  light({ x: X(60, 66), y: Y(60), z: 5, r: 12, c: WARM, p: 0.9 }); light({ x: X(44, 66), y: Y(44), z: 3, r: 8, c: [1, 0.7, 0.35], p: 0.8 });

  /* ---------- ruch: łódź z wioślarzem na lagunie, rybak chodzi między stojakami a stołem, ptaki ---------- */
  return {
    actors(t) {
      const a: number[] = [];
      const rot = () => { for (let i = 0; i < a.length; i += 4) { const u = a[i] - O, v = a[i + 1] - O; a[i] = X(u, v); a[i + 1] = Y(u); } return a; };
      const p = (t * 0.05) % 1, ang = p * Math.PI * 2, bu = Math.round(24 + 13 * Math.cos(ang)), bv = Math.round(14 + 7 * Math.sin(ang));
      for (let i = 0; i < 6; i++) { const u = bu + i; if (!isWater(u, bv)) continue; a.push(u + O, bv + O, 0, i === 0 || i === 5 ? M.boatW : M.boatG); }
      if (isWater(bu + 2, bv)) a.push(bu + 2 + O, bv + O, 1, M.cWhite, bu + 2 + O, bv + O, 2, M.skin);
      // rybak niesie worki ikry od stołu do stojaków
      const s = (t * 0.12) % 2, k = s < 1 ? s : 2 - s, u = Math.round(56 - 10 * k), v = Math.round(60 - 6 * k);
      a.push(u + O, v + O, 1, M.pInk, u + O, v + O, 2, M.jeans, u + O, v + O, 3, M.cBlue, u + O, v + O, 4, M.cBlue, u + O, v + O, 5, M.skin, u + 1 + O, v + O, 3, M.caBott);
      // mewy krążą nad laguną
      for (let i = 0; i < 4; i++) { const g = t * 0.4 + i * 1.6; a.push(Math.round(30 + 22 * Math.cos(g)) + O, Math.round(26 + 14 * Math.sin(g)) + O, 18 + (i % 3) * 2, M.heron); }
      return rot();
    },
  };
}

const TAG = CAGLIARI.tags.find((t) => t.id === 'cabras')!;
export const CABRAS_SCENE: City = {
  id: 'cabras', name: 'Cabras', label: 'CABRAS',
  lede: TAG.text,
  alt: 'Isometric pixel-art close-up of the lagoon shore at Cabras: green-blue water with reed beds, a wooden jetty, nets on stakes, painted boats and a boat of bundled reeds, two whitewashed fishermen’s houses and a round reed hut, wooden racks hung with pairs of amber mullet roe, a salting table with salt and roe, crates of fish, herons and flamingos.',
  dishes: [], tags: [TAG], north: [-1, -1],
  build,
};
/** świat sceny: kafel 88 × 88 z marginesem */
export const CABRAS_GEO = { side: N + 2 * O, origin: 0, plots: false, top: 50, zmax: 30 };
