// Zbliżenie Ogliastry (culurgiones, seadas). Z opisu miejsca (tag `ogliastra`, cities/cagliari.ts, źródła tam): stół,
// przy którym culurgiones nadziewa się ziemniakami, pecorino, czosnkiem i miętą i zaciska ręcznie, oraz patelnia seadas
// z miodem. Scenografia umowna: kamienny dom na zboczu, pergola z winoroślą nad stołem, grządka mięty, kuchnia polowa
// z patelnią, ule, tarasy winnic na zboczu z tyłu, dęby i makia, plaża i morze na wschodzie (jak przy winiecie na makiecie).
import { M, h3 } from '../../materials';
import { kit, sceneCity, bump, upland, walker, act } from './kit';

export const OGLIASTRA_SCENE = sceneCity({
  id: 'ogliastra-scene', name: 'Ogliastra', tags: ['ogliastra'],
  alt: 'Isometric pixel-art close-up of a hillside farm in Ogliastra: a stone house with a tiled roof, a vine pergola over a table where women fill and pinch culurgiones, a pan of seadas over a fire with a jar of honey, a bed of mint, beehives, terraced vineyards on the slope behind, oaks and scrub.',
}, (w) => {
  const k = kit(w, 5130);
  const { S, hgt } = k;
  // zbocze rośnie ku północy (z tyłu), tarasy co 3 pola; podwórze z przodu płaskie
  const slope = (u: number, v: number) => Math.max(0, (60 - (u + v) / 2) / 4);
  const yard = (u: number, v: number) => u + v > 76 && Math.hypot(u - 48, v - 50) < 20;
  const H = (u: number, v: number) => (yard(u, v) ? 0 : Math.floor(slope(u, v)) + bump(u, v, 84, 84, 18, 3) + bump(u, v, 4, 70, 18, 4));
  const vine = (u: number, v: number) => !yard(u, v) && u + v < 70 && u + v > 20 && u > 30 && v < 50 && u - v < 48;
  // wybrzeże na wschodzie (po prawej), jak morze tuż obok winiety Ogliastry na makiecie; przy wodzie plaża
  const coast = (u: number, v: number) => u - v - 58 - Math.round(4 * Math.sin((u + v) / 9));
  k.terrain((u, v) => (coast(u, v) > -3 ? (h3(u, v, 1) < 0.5 ? 'sand' : 'sand2') : yard(u, v) ? (h3(u, v, 1) < 0.5 ? 'aia' : 'dust') : vine(u, v) ? 'soil' : upland(u, v, 13)),
    (u, v) => (coast(u, v) > -6 ? 0 : H(u, v)), (u, v) => (coast(u, v) > 0 ? (coast(u, v) < 3 ? 'seaS' : h3(u, v, 1) < 0.5 ? 'sea1' : 'sea2') : null));
  // winnica na tarasach: rzędy krzewów na palikach
  for (let v = 0; v < 50; v++) for (let u = 30; u < 88; u++) if (vine(u, v) && (u + v) % 4 === 0 && (u - v) % 2 === 0) {
    const b = hgt(u, v) + 1; S(u, v, b, 'stake'); S(u, v, b + 1, h3(u, v, 1) < 0.5 ? 'vine1' : 'vine2'); if (h3(u, v, 2) < 0.6) S(u, v, b + 2, 'vine2');
  }
  for (const [u, v] of [[8, 30], [14, 50], [6, 76], [20, 20], [82, 64], [74, 80]] as const) k.tree(u, v, 'trunk', ['mtOak', 'mtOak2'], 3, 2.6);

  k.tag('ogliastra');
  const top = k.house({ u: 30, v: 38, wu: 12, wv: 9, h: 7, wall: 'cbSt3', shutter: 'shutG', door: ['u', 4], along: 'v', z: 1 });
  S(33, 41, top + 5, 'chim'); S(33, 41, top + 6, 'chimT'); k.smoke(33, 41, top + 7);
  // pergola z winoroślą nad stołem
  for (const [u, v] of [[46, 44], [58, 44], [46, 54], [58, 54]] as const) for (let z = 1; z <= 7; z++) S(u, v, z, 'wood');
  for (let u = 46; u <= 58; u++) for (let v = 44; v <= 54; v++) if (h3(u, v, 3) < 0.7 || u === 46 || u === 58) S(u, v, 8, h3(u, v, 4) < 0.5 ? 'vine1' : 'vine2');
  // stół: rzędy culurgiones, miska nadzienia, kobiety po obu stronach
  for (let u = 48; u <= 56; u++) for (let v = 48; v <= 50; v++) { if ((u === 48 || u === 56) && v !== 49) { S(u, v, 1, 'wood2'); S(u, v, 2, 'wood2'); } S(u, v, 3, 'wood'); if ((u + v) % 2 === 0) S(u, v, 4, 'caCul'); }
  S(52, 49, 4, 'ricot'); S(53, 49, 4, 'caMint');
  for (const u of [49, 52, 55]) { k.man(u, 52, 'cRed', 1); k.man(u, 46, 'cWhite', 1); }
  // kuchnia polowa: patelnia seadas na ogniu, słoik miodu
  { const u = 64, v = 52; S(u, v, 1, 'cbCa'); S(u + 1, v, 1, 'cbCa'); S(u, v + 1, 1, 'fire'); S(u + 1, v + 1, 1, 'fire');
    for (let du = -1; du <= 2; du++) for (let dv = 0; dv <= 2; dv++) S(u + du, v + dv, 2, 'iron');
    S(u, v + 1, 3, 'caSea'); S(u + 1, v + 1, 3, 'caSea'); S(u, v + 2, 3, 'caSea');
    S(u + 3, v - 1, 1, 'wood'); S(u + 3, v - 1, 2, 'caHoney'); S(u + 3, v - 1, 3, 'caHoney');
    k.man(u + 1, v + 4, 'cBlue', 1); k.smoke(u, v + 1, 5); k.lamp(u, v + 1, 3, 10, 0.9, [1, 0.6, 0.3]); }
  // grządka mięty
  for (let u = 62; u <= 72; u++) for (let v = 36; v <= 42; v++) S(u, v, 1, (v % 2) ? 'caMint' : 'soil');
  // ule
  for (const [u, v] of [[72, 58], [75, 58], [78, 58], [72, 62], [75, 62]] as const) for (let du = 0; du <= 1; du++) for (let dv = 0; dv <= 1; dv++) { S(u + du, v + dv, 1, 'wood2'); S(u + du, v + dv, 2, 'cWhite'); S(u + du, v + dv, 3, 'wood'); }
  k.tag('');
  k.lamp(52, 49, 6, 14, 0.9); k.lamp(36, 46, 5, 12, 0.85);

  return {
    actors(t) {
      const a: number[] = [];
      // gospodyni niesie talerz seadas od ognia do stołu
      walker(a, t, [63, 56, 57, 52], 1.2, 1, M.cRed, M.caSea);
      // pszczoły nad ulami
      for (let i = 0; i < 6; i++) { const g = t * 2 + i; act(a, 76 + 4 * Math.cos(g), 60 + 3 * Math.sin(g * 1.3), 5 + (i % 3), M.bulbY); }
      return a;
    },
  };
});
