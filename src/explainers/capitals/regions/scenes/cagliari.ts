// Zbliżenie Cagliari: trzy miejsca z miasta (tagi `mercato`, `trattoria`, `pasticceria`, cities/cagliari.ts, źródła tam):
// hala targowa San Benedetto z rybami, arselle i misą fregoli; trattoria pod murami Castello z malloreddus na stołach;
// pasticceria z tackami pardulas. Układ jak na makiecie i w mieście: Castello na wzgórzu z murami z jasnego wapienia na
// zachodzie, hala na północny wschód od niego, trattoria na wschód, pasticceria na wschód-południowy wschód (Villanova),
// port i Zatoka Aniołów na południu. Scenografia umowna: kwartały kamienic w pastelowych kolorach z płaskimi tarasami
// i dachówką, katedra z kopułą, biała wieża na skraju wzgórza, palmy wzdłuż nabrzeża, łodzie.
import { M, h3 } from '../../materials';
import type { Mat } from '../../engine';
import { kit, sceneCity, walker, act, N } from './kit';

export const CAGLIARI_SCENE = sceneCity({
  id: 'cagliari-scene', name: 'Cagliari', tags: ['mercato', 'trattoria', 'pasticceria'],
  alt: 'Isometric pixel-art close-up of Cagliari: the Castello quarter on its hill behind pale limestone walls, with a domed cathedral and a white tower, blocks of pastel houses with flat roof terraces in Villanova, the San Benedetto market hall with stalls of fish, clams and a bowl of fregola, a trattoria with a red awning and plates of malloreddus on outdoor tables, a pink pastry shop with trays of pardulas, and palms along the harbour with boats in the bay.',
}, (w) => {
  const k = kit(w, 7150);
  const { S, hgt } = k;
  const R2 = Math.SQRT1_2, K = [26, 40];
  const along = (u: number, v: number) => (u - K[0] + (v - K[1])) * R2, across = (u: number, v: number) => (u - K[0] - (v - K[1])) * R2;
  const cas = (u: number, v: number) => (along(u, v) / 24) ** 2 + (across(u, v) / 13) ** 2;
  const inCas = (u: number, v: number) => cas(u, v) <= 1;
  const SEA = 142, CZ = 12;
  const sea = (u: number, v: number) => u + v > SEA;
  /** ulice co 11 pól, szerokość 3 */
  const street = (u: number, v: number) => u % 11 < 3 || v % 11 < 3;

  k.terrain(
    (u, v, h) => (h >= CZ ? (h3(u, v, 4) < 0.5 ? 'cobble' : 'paveL') : u + v > SEA - 6 ? ((u + v) % 2 ? 'stoneL' : 'paveL') : street(u, v) ? (h3(u, v, 1) < 0.5 ? 'cobble' : 'paveL') : 'paveL'),
    (u, v) => (inCas(u, v) ? CZ : cas(u, v) < 1.25 ? 1 : 0),
    (u, v) => (sea(u, v) ? (u + v > SEA + 3 ? (h3(u, v, 1) < 0.5 ? 'sea1' : 'sea2') : 'seaS') : null),
  );
  // mury Castello: wapień zamiast ziemi na całej wysokości skarpy, blanki na krawędzi
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) if (inCas(u, v)) {
    const rim = cas(u, v) > 0.8;
    for (let z = 0; z < CZ; z++) S(u, v, z, h3(u, v, z) < 0.5 ? 'caLime' : 'caLime2');
    if (rim) S(u, v, CZ + 1, (u + v) % 2 ? 'caLime3' : 'caLime2');
  }
  // na wzgórzu: kamienice, katedra z kopułą i dzwonnicą, biała wieża na południowo-wschodnim skraju
  for (const [u, v, wu, wv, h, wall] of [[14, 26, 6, 7, 6, 'palO'], [20, 22, 7, 6, 5, 'napW'], [30, 30, 6, 6, 7, 'palT1'], [16, 40, 6, 6, 6, 'napW'], [32, 46, 6, 7, 5, 'palO'], [24, 52, 6, 6, 6, 'palT2']] as const) {
    k.house({ u, v, wu, wv, h, wall: wall as Mat, z: CZ + 1, shutter: 'shutG', roof: h3(u, v, 1) < 0.5 ? 'flat' : 'tile', trim: 'caLime3' });
  }
  { const top = k.house({ u: 22, v: 34, wu: 8, wv: 10, h: 9, wall: 'caLime3', z: CZ + 1, roof: 'flat', along: 'v', door: ['u', 5] });
    const cu = 26, cv = 39;
    for (let dz = 0; dz <= 4; dz++) for (let dv = -4; dv <= 4; dv++) for (let du = -4; du <= 4; du++) { const d = Math.hypot(du, dv, dz * 1.2); if (d <= 4 && d > 2.8) S(cu + du, cv + dv, top + 2 + dz, 'domeL'); }
    S(cu, cv, top + 7, 'domeL2');
    for (let z = CZ + 1; z <= top + 8; z++) for (const [du, dv] of [[0, 0], [1, 0], [0, 1], [1, 1]]) S(20 + du, 33 + dv, z, z > top + 5 && (z % 2) && du + dv === 1 ? 'winD' : 'caLime3');
    S(20, 33, top + 9, 'terra'); S(21, 34, top + 9, 'terra'); }
  { const tu = 40, tv = 52; for (let z = CZ - 2; z <= CZ + 14; z++) for (let du = 0; du <= 3; du++) for (let dv = 0; dv <= 3; dv++) S(tu + du, tv + dv, z, z > CZ + 11 && (du === 0 || dv === 0 || du === 3 || dv === 3) ? ((du + dv + z) % 2 ? 'caLime3' : 0) : (z === CZ + 6 && du === 3 && dv === 1) ? 'winD' : 'caLime3'); }

  // miejsca: hala targowa, trattoria, pasticceria (prostokąty zajęte, kwartały je omijają)
  const RES = [[26, 2, 48, 26], [39, 21, 52, 34], [45, 33, 58, 45]];
  const busy = (u0: number, v0: number, u1: number, v1: number) => RES.some((r) => u0 <= r[2] && u1 >= r[0] && v0 <= r[3] && v1 >= r[1]);

  k.tag('mercato');
  k.house({ u: 28, v: 4, wu: 18, wv: 12, h: 8, wall: 'stoneL', roof: 'flat', trim: 'trimW', shutter: 'stoneL', door: ['v', 8], z: 1 });
  // świetlik na dachu hali
  for (let u = 30; u <= 44; u++) S(u, 9, 10, 'glassR'), S(u, 10, 10, 'glassR');
  // stragany przed halą: markizy, ryby, arselle, misa fregoli
  for (let u = 28; u <= 46; u++) {
    const st = Math.floor((u - 28) / 5), m: Mat = st % 3 === 0 ? 'fishS' : st % 3 === 1 ? 'caArs' : 'fishR';
    if ((u - 28) % 5 === 4) continue;
    for (const v of [18, 19]) { S(u, v, 1, 'wood2'); S(u, v, 2, 'wood'); S(u, v, 3, h3(u, v, 1) < 0.7 ? m : 'saltW'); }
    S(u, 20, 5, (u % 2) ? 'awnB' : 'awnW'); S(u, 19, 5, (u % 2) ? 'awnB' : 'awnW'); S(u, 18, 5, (u % 2) ? 'awnB' : 'awnW');
    if ((u - 28) % 5 === 0) for (let z = 1; z <= 4; z++) S(u, 20, z, 'wood2');
  }
  for (let du = 0; du <= 2; du++) for (let dv = 0; dv <= 2; dv++) { S(47 + du, 18 + dv, 1, 'terra2'); S(47 + du, 18 + dv, 2, du === 1 && dv === 1 ? 'caFreg' : 'terra2'); }
  S(48, 19, 3, 'caFreg');
  for (const u of [30, 35, 40, 45]) k.man(u, 16, 'cWhite', 1);
  for (const u of [31, 37, 43, 49]) k.man(u, 23, undefined, 1);

  k.tag('trattoria');
  k.house({ u: 40, v: 22, wu: 9, wv: 7, h: 9, wall: 'palO', shutter: 'shutG', door: ['v', 4], z: 1 });
  for (let u = 40; u <= 48; u++) { S(u, 29, 4, 'awnR'); S(u, 30, 4, u % 2 ? 'awnR' : 'awnW'); }
  for (const [u, v] of [[41, 31], [45, 31], [43, 33], [47, 33]] as const) {
    for (let du = 0; du <= 1; du++) { S(u + du, v, 1, 'wood2'); S(u + du, v, 2, 'rope'); S(u + du, v, 3, du ? 'caMal' : 'wineR'); }
    k.man(u - 1, v, undefined, 1); k.man(u + 2, v, undefined, 1);
  }

  k.tag('pasticceria');
  k.house({ u: 46, v: 34, wu: 8, wv: 7, h: 10, wall: 'palP', shutter: 'shutG', roof: 'flat', trim: 'caLime3', door: ['u', 3], z: 1 });
  for (let v = 34; v <= 40; v++) { S(54, v, 4, 'awnG'); S(55, v, 4, v % 2 ? 'awnG' : 'awnW'); }
  for (let v = 35; v <= 39; v++) { S(55, v, 1, 'wood2'); S(55, v, 2, v % 2 ? 'caPard' : 'caPard2'); }
  k.man(57, 37, 'cPink', 1); k.man(57, 40, undefined, 1);
  k.tag('');

  // kwartały Villanovy i Mariny: po dwie kamienice na kwartał, pastelowe, część z tarasem, część z dachówką
  const WALLS: Mat[] = ['palP', 'palO', 'palT1', 'napW', 'siTurq', 'caLime3', 'palT2', 'napO'];
  for (let bv = 0; bv < 8; bv++) for (let bu = 0; bu < 8; bu++) {
    const u0 = bu * 11 + 3, v0 = bv * 11 + 3, u1 = u0 + 7, v1 = v0 + 7;
    if (u1 >= N || v1 >= N || u1 + v1 > SEA - 8) continue;
    if (busy(u0, v0, u1, v1)) continue;
    let near = false; for (let v = v0 - 1; v <= v1 + 1; v++) for (let u = u0 - 1; u <= u1 + 1; u++) if (cas(u, v) < 1.3) near = true;
    if (near) continue;
    const split = h3(bu, bv, 1) < 0.5;
    for (const half of [0, 1]) {
      const hu = split ? u0 + half * 4 : u0, hv = split ? v0 : v0 + half * 4, wu = split ? 4 : 8, wv = split ? 8 : 4;
      const hh = 6 + Math.round(h3(hu, hv, 2) * 5);
      k.house({ u: hu, v: hv, wu, wv, h: hh, wall: WALLS[(h3(hu, hv, 3) * WALLS.length) | 0], shutter: h3(hu, hv, 4) < 0.6 ? 'shutG' : 'shutB', roof: h3(hu, hv, 5) < 0.6 ? 'flat' : 'tile', trim: 'caLime3', along: split ? 'v' : 'u', door: split ? ['u', 3] : ['v', 3], z: 1 });
    }
  }
  // nabrzeże: palmy, mola, łodzie
  for (let u = 50; u < N; u += 6) { const v = SEA - 3 - u; if (v < 0 || v >= N) continue; const b = hgt(u, v) + 1; for (let z = b; z <= b + 6; z++) S(u, v, z, 'palmT'); for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) S(u + du, v + dv, b + 7 - (Math.abs(du + dv) > 1 ? 1 : 0), h3(u + du, v, 1) < 0.5 ? 'palmL' : 'palmL2'); }
  for (const [u0, v0] of [[66, 80], [80, 66]] as const) for (let i = 0; i < 12; i++) { S(u0 + i, v0 + i, 0, 'stoneL'); S(u0 + i + 1, v0 + i, 0, 'stoneL'); }
  for (const [u, v, c] of [[74, 82, 'boatR'], [84, 74, 'boatB'], [86, 84, 'boatG']] as const) { for (let i = 0; i < 5; i++) S(u + i, v, -1 + 1, i === 0 || i === 4 ? 'boatW' : c); S(u + 2, v, 1, 'boatW'); }
  for (let u = 4; u < N; u += 11) for (let v = 4; v < N; v += 22) if (!inCas(u, v) && !sea(u, v)) k.lamp(u, v, 8, 14, 0.8);
  k.lamp(38, 12, 6, 14, 0.9); k.lamp(44, 32, 5, 12, 0.95); k.lamp(54, 38, 5, 12, 0.9); k.lamp(26, 40, CZ + 10, 14, 0.8);

  return {
    actors(t) {
      const a: number[] = [];
      walker(a, t, [37, 24, 37, 76], 1.6, 1, M.cRed);
      walker(a, t + 7, [26, 35, 80, 35], 1.4, 1, M.cBlue);
      walker(a, t + 3, [48, 24, 48, 60], 1.2, 1, M.cYel);
      walker(a, t + 11, [59, 13, 59, 70], 1.5, 1, M.cGreen);
      // łódź wypływa z portu w zatokę
      const s = (t * 0.06) % 1, u = Math.round(64 + s * 30), v = Math.round(86 - s * 4);
      if (u + v > SEA + 2) for (let i = 0; i < 4; i++) act(a, u + i, v, 0, i === 0 || i === 3 ? M.boatW : M.boatR);
      return a;
    },
  };
});
