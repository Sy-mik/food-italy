// Zbliżenie Gavoi (fiore sardo) z ogniskiem pasterzy (porceddu). Z opisów miejsc (tagi `gavoi` i `pastori`,
// cities/cagliari.ts, źródła tam): szałas pasterza, owce rasy sardyńskiej, półki z kołami fiore sardo z surowego mleka
// owczego; prosięta na rożnach przy ogniu, dookoła krzaki mirtu. Układ jak na makiecie: szałas na północy, ognisko
// na południowym wschodzie. Scenografia umowna: okrągła pinnetta z kamienia ze stożkowym dachem, wiata z półkami serów,
// kocioł z mlekiem na ogniu, zagroda z murków, stado, pies, dęby ostrolistne na pagórkach.
import { M, h3 } from '../../materials';
import { kit, sceneCity, bump, upland, walker, act } from './kit';

export const GAVOI_SCENE = sceneCity({
  id: 'gavoi-scene', name: 'Gavoi', tags: ['gavoi', 'pastori'],
  alt: 'Isometric pixel-art close-up of a shepherds’ upland near Gavoi: a round stone hut with a conical roof, a wooden shed with shelves of fiore sardo cheese wheels, a copper cauldron of milk over a fire, a flock of sheep in a dry-stone pen, a shepherd and his dog, and further on a fire with suckling pigs on spits among myrtle bushes, with shepherds around it.',
}, (w) => {
  const k = kit(w, 4120);
  const { S, hgt } = k;
  const H = (u: number, v: number) => bump(u, v, 8, 8, 30, 9) + bump(u, v, 84, 30, 26, 6) + bump(u, v, 40, 0, 20, 5) + h3(u >> 3, v >> 3, 1) * 0.6;
  const flat = (u: number, v: number) => Math.hypot(u - 36, v - 34) < 16 || Math.hypot(u - 62, v - 62) < 12;
  k.terrain((u, v) => (flat(u, v) && h3(u, v, 1) < 0.25 ? 'dust' : upland(u, v, 11)), (u, v) => (flat(u, v) ? 0 : H(u, v)));
  for (const [u, v] of [[10, 30], [16, 12], [74, 20], [84, 44], [20, 74], [48, 82], [80, 80]] as const) k.tree(u, v, 'trunk', ['mtOak', 'mtOak2'], 3, 2.8);
  for (const [u, v, r] of [[6, 6, 2.5], [20, 4, 2], [86, 28, 2]] as const) k.boulder(u, v, r, ['caGran', 'caGran2']);

  k.tag('gavoi');
  // pinnetta: okrągły szałas z kamienia, stożkowy dach z drewna i trzciny, drzwi od strony widza
  { const pu = 30, pv = 26, R = 6.5, b = hgt(pu, pv) + 1;
    for (let dv = -7; dv <= 7; dv++) for (let du = -7; du <= 7; du++) {
      const d = Math.hypot(du, dv); if (d > R) continue;
      for (let z = b; z <= b + 5; z++) S(pu + du, pv + dv, z, d > R - 1.2 ? (du > 5 && Math.abs(dv) <= 1 && z <= b + 3 ? 'door' : h3(pu + du, pv + dv, z) < 0.5 ? 'cbCa' : 'cbCa2') : 'hutIn');
      for (let kk = 0; kk <= 7; kk++) if (d <= R + 0.5 - kk * 0.95) S(pu + du, pv + dv, b + 6 + kk, kk % 2 ? 'wood' : 'caReed');
    }
    S(pu, pv, b + 14, 'wood2'); k.smoke(pu, pv, b + 15);
  }
  // wiata z półkami serów
  { const b = hgt(44, 24) + 1;
    for (const [u, v] of [[42, 22], [54, 22], [42, 28], [54, 28]] as const) for (let z = b; z <= b + 7; z++) S(u, v, z, 'wood2');
    for (let u = 41; u <= 55; u++) for (let v = 21; v <= 29; v++) S(u, v, b + 8, (u + v) % 2 ? 'wood' : 'wood2');
    for (const z of [b + 1, b + 3, b + 5]) for (let u = 43; u <= 53; u++) {
      S(u, 24, z, 'wood'); S(u, 26, z, 'wood');
      if (u % 2) { S(u, 24, z + 1, h3(u, 24, z) < 0.5 ? 'caFiore' : 'caFiore2'); S(u, 26, z + 1, h3(u, 26, z) < 0.5 ? 'caFiore2' : 'caFiore'); }
    }
  }
  // kocioł z mlekiem na ogniu
  { const u = 48, v = 36, b = hgt(u, v) + 1;
    S(u, v, b, 'fire'); S(u + 1, v, b, 'fire');
    for (let du = -1; du <= 2; du++) for (let dv = -1; dv <= 1; dv++) { S(u + du, v + dv, b + 1, 'copper'); if (Math.abs(dv) === 1 || du === -1 || du === 2) S(u + du, v + dv, b + 2, 'copper'); else S(u + du, v + dv, b + 2, 'whey'); }
    k.smoke(u, v, b + 4);
    k.man(51, 38, 'cGrey', b);
    k.lamp(u, v, b + 2, 10, 0.9, [1, 0.6, 0.3]);
  }
  k.tag('');
  // zagroda z murków i stado
  k.wall(14, 40, 34, 40); k.wall(14, 40, 14, 62); k.wall(14, 62, 34, 62); k.wall(34, 40, 34, 62, undefined, [34, 52]);
  for (let i = 0; i < 26; i++) { const u = 16 + ((i * 7) % 16), v = 42 + ((i * 5) % 18); k.sheep(u, v, h3(u, v, 1) < 0.12 ? 'mtGoat' : 'mtSheep'); }
  for (let i = 0; i < 8; i++) k.sheep(40 + ((i * 9) % 20), 46 + ((i * 7) % 10));
  k.man(38, 50, 'cGrey');

  k.tag('pastori');
  // ognisko pasterzy: krąg kamieni, ogień, prosięta na rożnach wbitych w ziemię wokół ognia, mirt dookoła
  { const fu = 62, fv = 62, b = hgt(fu, fv) + 1;
    for (let a = 0; a < 16; a++) { const u = Math.round(fu + 3 * Math.cos((a / 16) * 6.28)), v = Math.round(fv + 3 * Math.sin((a / 16) * 6.28)); S(u, v, b, 'cbCa'); }
    for (const [du, dv] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]]) { S(fu + du, fv + dv, b, 'fire'); if (du + dv <= 1 && du + dv >= 0) S(fu + du, fv + dv, b + 1, 'fire'); }
    k.smoke(fu, fv, b + 3);
    // rożny: pal, a na nim rozpłaszczone prosię (2 × 3), po czterech stronach ognia
    for (const [su, sv] of [[fu + 6, fv], [fu, fv + 6], [fu - 5, fv + 1], [fu + 1, fv - 5]] as const) {
      for (let z = b; z <= b + 5; z++) S(su, sv, z, 'wood2');
      for (let z = b + 2; z <= b + 4; z++) { S(su, sv, z, z === b + 3 ? 'pig2' : 'pig1'); if (Math.abs(su - fu) > Math.abs(sv - fv)) S(su, sv + 1, z, 'pig2'); else S(su + 1, sv, z, 'pig2'); }
    }
    for (const [u, v] of [[fu + 9, fv - 4], [fu + 8, fv + 7], [fu - 6, fv + 8], [fu - 8, fv - 3], [fu + 3, fv + 10]] as const) {
      const bb = hgt(u, v) + 1;
      for (let du = 0; du <= 2; du++) for (let dv = 0; dv <= 1; dv++) { S(u + du, v + dv, bb, 'caMyrt'); if (h3(u + du, v + dv, 1) < 0.7) S(u + du, v + dv, bb + 1, 'caMyrt'); }
    }
    for (const [u, v] of [[fu + 4, fv + 3], [fu - 3, fv + 4], [fu + 4, fv - 3]] as const) k.man(u, v, 'cGrey', b);
    k.lamp(fu, fv, b + 2, 16, 0.95, [1, 0.6, 0.3]);
  }
  k.tag('');

  return {
    actors(t) {
      const a: number[] = [];
      // pasterz idzie od zagrody do wiaty z serami
      walker(a, t, [36, 46, 46, 32], 1.4, 1, M.cGrey, M.caFiore);
      // pies obiega stado
      const g = t * 0.8, u = Math.round(24 + 13 * Math.cos(g)), v = Math.round(51 + 13 * Math.sin(g));
      act(a, u, v, hgt(u, v) + 1, M.cbDog); act(a, u + 1, v, hgt(u, v) + 1, M.cbDog); act(a, u + 1, v, hgt(u, v) + 2, M.cbDog);
      return a;
    },
  };
});
