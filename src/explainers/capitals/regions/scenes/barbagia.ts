// Zbliżenie Barbagii (pane carasau). Z opisu miejsca (tag `barbagia`, cities/cagliari.ts, źródła tam): piekarnia
// i stosy bardzo cienkich, chrupkich krążków pane carasau. Scenografia umowna: kamienny dom piekarni, piec chlebowy
// z kopułą, długi stół, przy którym kobiety rozwałkowują ciasto, krążki schnące na płótnach, stosy na koszach z asfodelu,
// sągi drewna, granitowe wzgórze na północnym wschodzie, dęby ostrolistne, murki pastwisk i owce.
import { M, h3 } from '../../materials';
import { kit, sceneCity, bump, upland, walker, act, N } from './kit';

export const BARBAGIA_SCENE = sceneCity({
  id: 'barbagia-scene', name: 'Barbagia', tags: ['barbagia'],
  alt: 'Isometric pixel-art close-up of a bakery in the Barbagia hills: a stone house with a tiled roof, a domed wood-fired oven with a fire, women rolling thin dough at a long table, discs of pane carasau drying on cloths and piled high in baskets, stacks of firewood, a granite hill, holm oaks, dry-stone walls and sheep.',
}, (w) => {
  const k = kit(w, 3110);
  const { S, hgt } = k;
  // wzgórze z granitem na północnym wschodzie (po prawej z tyłu), łagodny pagórek na zachodzie; środek płaski
  const H = (u: number, v: number) => bump(u, v, 74, 8, 34, 13) + bump(u, v, 6, 30, 22, 5) + bump(u, v, 20, 4, 18, 4);
  const yard = (u: number, v: number) => Math.hypot(u - 46, v - 46) < 17;
  k.terrain((u, v, h) => (yard(u, v) ? (h3(u, v, 1) < 0.5 ? 'aia' : 'dust') : h > 7 && h3(u, v, 4) < 0.35 ? 'caGran' : upland(u, v)), H);
  // ścieżka od przodu do podwórza
  for (let t = 0; t < 30; t++) { const u = 58 + Math.round(t * 0.9), v = 58 + t; if (u < N && v < N) for (const d of [0, 1]) S(u + d, v, hgt(u + d, v), 'dust'); }
  // granitowe skały na wzgórzu
  for (const [u, v, r] of [[70, 10, 3], [78, 18, 2.4], [62, 6, 2], [82, 6, 2.6]] as const) k.boulder(u, v, r, ['caGran', 'caGran2']);
  // dęby ostrolistne
  for (const [u, v] of [[14, 50], [10, 62], [24, 70], [72, 34], [80, 44], [40, 10], [30, 16]] as const) k.tree(u, v, 'trunk', ['mtOak', 'mtOak2'], 3, 2.8);
  // murki pastwisk i owce na zachodzie
  k.wall(2, 40, 26, 40); k.wall(26, 40, 26, 84, undefined, [26, 62]); k.wall(2, 84, 26, 84);
  for (let i = 0; i < 12; i++) k.sheep(6 + ((i * 7) % 16), 46 + ((i * 11) % 34));

  k.tag('barbagia');
  // piekarnia: dom z kamienia, komin z dymem
  const top = k.house({ u: 30, v: 26, wu: 14, wv: 9, h: 7, wall: 'cbSt', shutter: 'shutB', door: ['v', 5] });
  S(34, 28, top + 4, 'chim'); S(34, 28, top + 5, 'chimT'); k.smoke(34, 28, top + 6);
  // piec chlebowy: kopuła z kamienia, w otworze od strony widza ogień
  { const ou = 54, ov = 32, b = hgt(ou, ov) + 1;
    for (let dz = 0; dz <= 5; dz++) for (let dv = -5; dv <= 5; dv++) for (let du = -5; du <= 5; du++) {
      const d = Math.hypot(du, dv, dz * 1.1); if (d > 5 || d < 3.6) continue;
      S(ou + du, ov + dv, b + dz, h3(ou + du, ov + dv, dz) < 0.5 ? 'cbCa' : 'cbCa2');
    }
    for (let z = b; z <= b + 1; z++) { S(ou + 4, ov, z, 'fire'); S(ou + 5, ov, z, 'fire'); S(ou + 4, ov + 1, z, 'fire'); }
    S(ou, ov, b + 6, 'cbCa2'); k.smoke(ou, ov, b + 7);
    k.lamp(ou + 5, ov, b + 2, 12, 0.95, [1, 0.6, 0.3]);
    // sągi drewna obok pieca
    for (let u = 60; u <= 64; u++) for (let v = 24; v <= 26; v++) for (let z = b; z <= b + 2; z++) S(u, v, z, (u + z) % 2 ? 'wood' : 'wood2');
  }
  // długi stół: kobiety rozwałkowują krążki ciasta
  { const b = hgt(36, 44) + 1;
    for (let u = 32; u <= 50; u++) for (let v = 43; v <= 45; v++) { if ((u === 32 || u === 50) && v !== 44) { S(u, v, b, 'wood2'); S(u, v, b + 1, 'wood2'); } S(u, v, b + 2, 'wood'); }
    for (let u = 33; u <= 49; u += 3) { S(u, 44, b + 3, 'mtDough'); S(u + 1, 44, b + 3, 'mtDough'); S(u, 43, b + 3, 'mtDough'); }
    for (const u of [34, 39, 44, 49]) k.man(u, 47, 'cWhite', b);
    k.man(41, 41, 'cGrey', b);
  }
  // krążki schną na płótnach rozłożonych na podwórzu
  for (const [u0, v0] of [[34, 52], [42, 54], [50, 52]] as const) {
    const b = hgt(u0, v0) + 1;
    for (let v = v0; v < v0 + 4; v++) for (let u = u0; u < u0 + 6; u++) S(u, v, b, (u - u0) % 2 === 0 && (v - v0) % 2 === 0 ? 'caCar' : 'rope');
  }
  // stosy carasau na koszach
  for (const [u, v, n] of [[58, 42, 6], [61, 44, 4], [58, 46, 5], [62, 48, 7], [56, 50, 3]] as const) {
    const b = hgt(u, v) + 1;
    for (let du = 0; du <= 1; du++) for (let dv = 0; dv <= 1; dv++) { S(u + du, v + dv, b, 'caReed'); for (let z = 1; z <= n; z++) S(u + du, v + dv, b + z, z % 2 ? 'caCar' : 'caCar2'); }
  }
  k.tag('');
  k.lamp(37, 36, 5, 14, 0.9); k.lamp(42, 46, 5, 14, 0.85);

  return {
    actors(t) {
      const a: number[] = [];
      // piekarz nosi stos krążków od pieca do koszy
      walker(a, t, [56, 38, 60, 46], 1.6, hgt(58, 42) + 1, M.cWhite, M.caCar);
      // pies biega przy owcach
      const g = t * 0.7, u = Math.round(14 + 7 * Math.cos(g)), v = Math.round(62 + 12 * Math.sin(g));
      act(a, u, v, hgt(u, v) + 1, M.cbDog); act(a, u + 1, v, hgt(u, v) + 1, M.cbDog); act(a, u + 1, v, hgt(u, v) + 2, M.cbDog);
      return a;
    },
  };
});
