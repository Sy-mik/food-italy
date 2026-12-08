// Zbliżenie Gallury (zuppa gallurese). Z opisu miejsca (tag `gallura`, cities/cagliari.ts, źródła tam): gospodarstwo wśród
// granitowych głazów i dębów korkowych oraz stół weselny; zuppa gallurese (suppa cuata) piecze się w blasze, warstwami
// czerstwego chleba zwilżonego rosołem z baraniny, z serem między nimi. Scenografia umowna: stazzo z granitu, dęby korkowe
// z ogołoconymi z kory pniami, stosy kory, girlanda lampek nad stołem, goście, piec, owce.
import { M, h3 } from '../../materials';
import { kit, sceneCity, bump, upland, walker, O } from './kit';

export const GALLURA_SCENE = sceneCity({
  id: 'gallura-scene', name: 'Gallura', tags: ['gallura'],
  alt: 'Isometric pixel-art close-up of a Gallura farmstead: a granite stazzo with a tiled roof among huge rounded granite boulders and cork oaks with stripped red trunks, stacks of cork bark, and a long wedding table with a white cloth, tins of zuppa gallurese and guests on both sides under a string of lights.',
}, (w) => {
  const k = kit(w, 6140);
  const { S, hgt } = k;
  const yard = (u: number, v: number) => Math.hypot(u - 46, v - 48) < 18;
  const H = (u: number, v: number) => (yard(u, v) ? 0 : bump(u, v, 10, 10, 30, 8) + bump(u, v, 82, 20, 24, 6) + bump(u, v, 14, 84, 20, 4));
  k.terrain((u, v, h) => (yard(u, v) ? (h3(u, v, 1) < 0.6 ? 'grass2' : h3(u, v, 2) < 0.5 ? 'dust' : 'grass3') : h > 5 && h3(u, v, 3) < 0.3 ? 'caGran' : upland(u, v, 15)), H);
  // granitowe głazy: wielkie, obłe, kilka w grupach
  for (const [u, v, r] of [[12, 12, 6], [20, 6, 4], [6, 24, 4.5], [80, 16, 5], [86, 28, 3.5], [70, 8, 3], [14, 80, 4], [26, 86, 3], [64, 30, 2.5]] as const) k.boulder(u, v, r, ['caGran', 'caGran2']);
  // dęby korkowe: dolna część pnia ogołocona (czerwonobrązowa), korona szeroka
  for (const [u, v] of [[30, 22], [22, 40], [72, 44], [80, 60], [62, 78], [34, 78], [8, 52], [50, 12], [86, 80]] as const) {
    const b = hgt(u, v) + 1;
    S(u, v, b, 'caCork'); S(u, v, b + 1, 'caCork'); S(u, v, b + 2, 'trunk'); S(u, v, b + 3, 'trunk');
    k.tree(u, v, 'trunk', ['caCorkL', 'mtOak2'], 4, 3.2);
    S(u, v, b, 'caCork'); S(u, v, b + 1, 'caCork');
  }
  // stosy kory korkowej
  for (const [u, v] of [[64, 64], [67, 66]] as const) for (let du = 0; du <= 2; du++) for (let z = 1; z <= 2; z++) S(u + du, v, hgt(u, v) + z, 'caCork');
  for (let i = 0; i < 8; i++) k.sheep(70 + ((i * 7) % 14), 70 + ((i * 5) % 12));

  k.tag('gallura');
  const top = k.house({ u: 32, v: 30, wu: 14, wv: 8, h: 6, wall: 'caGran', shutter: 'shutG', trim: 'caGran2', door: ['v', 6], z: 1 });
  S(36, 32, top + 4, 'chim'); S(36, 32, top + 5, 'chimT'); k.smoke(36, 32, top + 6);
  // piec z granitu przy domu
  for (let u = 48; u <= 51; u++) for (let v = 31; v <= 34; v++) for (let z = 1; z <= 3; z++) S(u, v, z, z === 3 && (u === 48 || u === 51 || v === 31 || v === 34) ? 'caGran2' : 'caGran');
  S(51, 33, 1, 'fire'); S(51, 32, 1, 'fire');
  // stół weselny: biały obrus, blachy zuppa gallurese, chleb, goście po obu stronach
  for (let u = 36; u <= 60; u++) for (let v = 46; v <= 48; v++) {
    if ((u === 36 || u === 60 || u === 48) && v !== 47) { S(u, v, 1, 'wood2'); S(u, v, 2, 'wood2'); }
    S(u, v, 3, 'rope');
    if (v === 47 && u % 4 === 0) { S(u, v, 4, 'caZup'); S(u + 1, v, 4, 'caZup2'); }
    else if (v !== 47 && u % 3 === 0) S(u, v, 4, h3(u, v, 1) < 0.5 ? 'wineR' : 'cup1');
  }
  for (let u = 37; u <= 59; u += 3) { k.man(u, 50, undefined, 1); k.man(u + 1, 44, undefined, 1); }
  k.man(35, 47, 'cWhite', 1); k.man(61, 47, 'cWhite', 1);
  // girlanda lampek na palach nad stołem
  for (const u of [34, 62]) for (let z = 1; z <= 9; z++) S(u, 47, z, 'wood2');
  for (let u = 35; u <= 61; u += 2) w.bulb(u + O, 47 + O, 9 - (Math.abs(u - 48) < 8 ? 1 : 0));
  k.tag('');
  k.lamp(48, 47, 8, 18, 0.95); k.lamp(38, 34, 5, 12, 0.85);

  return {
    actors(t) {
      const a: number[] = [];
      // gospodyni wnosi kolejną blachę od pieca do stołu
      walker(a, t, [50, 37, 50, 44], 0.9, 1, M.cWhite, M.caZup);
      return a;
    },
  };
});
