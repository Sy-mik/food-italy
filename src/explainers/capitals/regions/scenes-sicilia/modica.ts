// Zbliżenie Modiki i Ragusy (tagi `modica` i `ragusano`, cities/palermo.ts): jedna scena, bo winietki stoją na makiecie
// 20 pól od siebie. Teren z makiety (base.ts): wapienny płaskowyż Iblei, morze na zachodzie (z lewej).
// Z opisów miejsc: Modica wspina się po zboczu, czekolada ucierana na zimno, z ladą na ulicy; wokół Ragusy krowy pasą się
// między murkami z kamienia, a ragusano wisi parami na belce. Scenografia umowna: wąwóz Modiki (dolina wzdłuż u, miasto na
// zboczu zwróconym do widza), schody do kościoła San Giorgio z wieżą-fasadą, Ragusa Ibla na wzgórzu z kopułą katedry,
// murki z kamienia (muretti a secco) w siatce pól, drzewa chleba świętojańskiego, masseria z oborą.
// Osie jak na wyspie: +u to północny wschód, +v południowy wschód, widz na wschodzie.
import { M, h3 } from '../../materials';
import type { Mat } from '../../engine';
import { kit, walker } from '../scenes/kit';
import { islandPatch, siciliaScene } from './base';

export const MODICA_SCENE = siciliaScene({
  id: 'modica-scene', name: 'Modica', tags: ['modica', 'ragusano'],
  alt: 'Isometric pixel-art close-up of the Iblean plateau near Modica and Ragusa. Modica fills a deep valley: honey-coloured houses climb its slope in terraces up to a tall baroque church front at the top of a long stair, and on the valley floor a chocolate workshop has a counter of bars and cocoa on the street. Ragusa Ibla sits on its hill with a big dome. Around them fields are divided by dry-stone walls, with carob trees, and at a farm red-brown cows graze while pairs of Ragusano cheeses hang over a beam under a shed.',
}, (w) => {
  const k = kit(w, 5413);
  const { S, hgt } = k;
  const P = islandPatch(120, 318);
  const [mu, mv] = P.at('modica'), [ru, rv] = P.at('ragusano');
  const sc = (lon: number, lat: number): [number, number] => { const [x, y] = P.info.proj(lon, lat); return [(x - 120) * 2 + 44, (y - 318) * 2 + 44]; };
  const IBLA = sc(14.7307, 36.9258);
  const FARM_R = 11;
  /** wąwóz Modiki: dno wzdłuż u na wysokości mv, zbocza po 8 pól, wygaszony na końcach */
  const gorge = (u: number, v: number) => { const d = Math.abs(v - mv), t = Math.max(0, 1 - Math.max(0, Math.abs(u - mu) - 14) / 10); return d < 3 ? t : d < 11 ? t * (1 - (d - 3) / 8) : 0; };
  /** wysokość: scena ma voxel dwa razy drobniejszy niż makieta, więc rzeźba × 2; stała 6 odjęta (wstawka jest zakotwiczona
   *  w środku miejsc na ekranie, więc stałe przesunięcie znika), żeby płaskowyż zmieścił się pod budynkami */
  const isl = (u: number, v: number) => Math.max(0, Math.min(22, 2 * (P.hIsl(u, v) - 6)));
  const Hs = (u: number, v: number) => {
    let h = isl(u, v);
    if (Math.hypot(u - ru, v - rv) < FARM_R) h = Math.round(isl(ru, rv));
    const ib = Math.hypot(u - IBLA[0], v - IBLA[1]) / 6;
    if (ib < 1) h += 4 * (1 - ib * ib);
    return Math.round(h - gorge(u, v) * Math.min(8, h));
  };
  const nearShore = (u: number, v: number) => P.land(u - 3, v) || P.land(u, v - 3) || P.land(u + 3, v) || P.land(u, v + 3);
  /** murki z kamienia w siatce pól (co 9 pól, z przerwami na bramy) */
  const wallAt = (u: number, v: number) => (u % 9 === 0 || v % 9 === 0) && h3(u >> 2, v >> 2, 11) < 0.85;
  k.terrain((u, v, h) => {
    const kk = h3(u, v, 4);
    if (gorge(u, v) > 0.05) return kk < 0.5 ? 'palT2' : kk < 0.8 ? 'scrub1' : 'stoneG';
    if (Math.hypot(u - ru, v - rv) < FARM_R - 1) return kk < 0.5 ? 'grass2' : kk < 0.85 ? 'grass1' : 'dust';
    const f = h3(u >> 3, v >> 3, 7);
    return f < 0.35 ? (kk < 0.5 ? 'baWheat' : 'baWheat2') : f < 0.5 ? 'stubble' : f < 0.85 ? (kk < 0.6 ? 'grass2' : 'grass3') : 'soil2';
  }, Hs, (u, v) => (P.land(u, v) ? null : P.water(u, v, nearShore(u, v))));
  P.clip(S);
  P.thin(S, hgt);

  /* ---------- płaskowyż: murki z kamienia, chleby świętojańskie ---------- */
  for (let v = 0; v < 88; v++) for (let u = 0; u < 88; u++) {
    if (!P.land(u, v) || hgt(u, v) < 1 || gorge(u, v) > 0 || Math.hypot(u - IBLA[0], v - IBLA[1]) < 7) continue;
    if (wallAt(u, v) && Math.hypot(u - ru, v - rv) > FARM_R - 1.5) S(u, v, hgt(u, v) + 1, h3(u, v, 1) < 0.5 ? 'stoneG' : 'stoneS');
  }
  for (let v = 3; v < 86; v += 7) for (let u = 3; u < 86; u += 7) {
    const uu = u + ((h3(u, v, 1) * 3) | 0), vv = v + ((h3(u, v, 2) * 3) | 0);
    if (!P.land(uu, vv) || gorge(uu, vv) > 0 || wallAt(uu, vv) || h3(uu, vv, 3) < 0.55 || Math.hypot(uu - ru, vv - rv) < FARM_R + 1 || Math.hypot(uu - IBLA[0], vv - IBLA[1]) < 8) continue;
    k.tree(uu, vv, 'trunk', ['tree1', 'tree2'], 2, 2.2);
  }

  /* ---------- Modica: domy tarasami na zboczu zwróconym do widza, San Giorgio na szczycie schodów, pracownia czekolady ---------- */
  k.tag('modica');
  const WALLS: Mat[] = ['palT1', 'palT2', 'palO', 'palP'];
  // schody San Giorgio: od dna wąwozu w górę zbocza (-v), w kolumnach mu-1..mu+1
  for (let v = mv - 11; v <= mv - 2; v++) for (let u = mu - 1; u <= mu + 1; u++) S(u, v, hgt(u, v), u === mu ? 'stoneL' : 'colS2');
  // domy na dalszym zboczu (widoczne): rzędy co 3 pola w górę, przesunięte
  for (let row = 0; row < 3; row++) {
    const v0 = mv - 4 - row * 3;
    for (let u = mu - 22 + (row % 2) * 2; u < mu + 20; u += 4) {
      if (Math.abs(u + 1 - mu) <= 2 || gorge(u, v0) < 0.3) continue;
      const z = hgt(u + 1, v0 + 2) + 1;
      k.house({ u, v: v0, wu: 3, wv: 3, h: 3 + ((h3(u, v0, 2) * 2) | 0), wall: WALLS[(h3(u, v0, 3) * 4) | 0], trim: 'trimW', shutter: 'shutG', roof: h3(u, v0, 5) < 0.5 ? 'tile' : 'flat', door: ['v', 1], z });
    }
  }
  // domy po bliższej stronie (dachy widać nad dnem wąwozu)
  for (let u = mu - 20; u < mu + 20; u += 5) if (gorge(u, mv + 4) > 0.3 && Math.abs(u - mu) > 3) k.house({ u, v: mv + 4, wu: 3, wv: 3, h: 3, wall: WALLS[(h3(u, mv, 6) * 4) | 0], trim: 'trimW', roof: 'tile', door: ['v', 1], z: hgt(u + 1, mv + 4) + 1 });
  // San Giorgio: wysoka fasada-wieża na szczycie schodów, kopuła za nią
  { const u0 = mu - 2, v0 = mv - 15, z0 = hgt(mu, mv - 12) + 1;
    for (let v = v0; v < v0 + 4; v++) for (let u = u0; u < u0 + 5; u++) for (let z = z0; z <= z0 + 7; z++) S(u, v, z, v === v0 + 3 && z <= z0 + 2 && u === u0 + 2 ? 'door' : v === v0 + 3 && (z - z0) % 3 === 2 ? 'trimW' : 'palT1');
    for (let v = v0 + 2; v < v0 + 4; v++) for (let u = u0 + 1; u < u0 + 4; u++) for (let z = z0 + 8; z <= z0 + 12; z++) S(u, v, z, z === z0 + 10 && (u + v) % 2 ? 'slit' : 'palT1');
    S(u0 + 2, v0 + 3, z0 + 13, 'palT1'); S(u0 + 2, v0 + 3, z0 + 14, 'gold');
    for (let dz = 0; dz <= 2; dz++) for (let v = v0 - 3; v < v0 + 1; v++) for (let u = u0; u < u0 + 5; u++) if (Math.hypot(u - u0 - 2, v - v0 + 1.5) <= 2 - dz * 0.6) S(u, v, z0 + 8 + dz, 'domeL'); }
  // pracownia czekolady na dnie wąwozu: otwarty front od strony widza, lada z tabliczkami i kakao, kamień do ucierania
  { const u0 = mu + 3, v0 = mv - 1;
    k.house({ u: u0, v: v0 - 3, wu: 5, wv: 3, h: 4, wall: 'palT1', trim: 'trimW', shutter: 'shutB', roof: 'flat', door: ['v', 2], z: hgt(u0, v0) + 1 });
    const g = hgt(u0, v0 + 1);
    for (let u = u0; u < u0 + 5; u++) { S(u, v0 + 1, g + 1, 'wood'); S(u, v0 + 1, g + 2, u % 3 === 0 ? 'cacao' : u % 3 === 1 ? 'choc' : 'choc2'); S(u, v0, g + 4, u % 2 ? 'choc2' : 'awnW'); S(u, v0 + 1, g + 4, u % 2 ? 'awnW' : 'choc2'); }
    S(u0 + 6, v0 + 1, g + 1, 'lava2'); S(u0 + 6, v0 + 1, g + 2, 'choc');
    k.man(u0 + 1, v0 + 2, 'cWhite'); k.man(u0 + 4, v0 + 3); k.man(u0 + 6, v0 + 2, 'cWhite');
    k.lamp(u0 + 2, v0 + 1, g + 3, 8, 0.95); }
  k.lamp(mu, mv - 6, hgt(mu, mv - 6) + 3, 14, 0.85);

  /* ---------- Ragusa Ibla na wzgórzu: zwarte domy, katedra z dużą kopułą (scenografia) ---------- */
  k.tag('');
  { const [iu, iv] = IBLA;
    for (let v = iv - 5; v <= iv + 5; v += 3) for (let u = iu - 5; u <= iu + 5; u += 3) {
      if (Math.hypot(u - iu, v - iv) > 5.5 || (Math.abs(u - iu) < 2 && Math.abs(v - iv) < 2)) continue;
      k.house({ u, v, wu: 2, wv: 2, h: 2 + ((h3(u, v, 1) * 2) | 0), wall: WALLS[(h3(u, v, 2) * 4) | 0], trim: 'trimW', roof: h3(u, v, 3) < 0.5 ? 'tile' : 'flat', door: ['v', 0], z: hgt(u, v) + 1 });
    }
    const z0 = hgt(iu, iv) + 1;
    for (let v = iv - 1; v <= iv + 1; v++) for (let u = iu - 1; u <= iu + 1; u++) for (let z = z0; z <= z0 + 4; z++) S(u, v, z, 'palT1');
    for (let dz = 0; dz <= 3; dz++) for (let v = iv - 2; v <= iv + 2; v++) for (let u = iu - 2; u <= iu + 2; u++) if (Math.hypot(u - iu, v - iv) <= 2.2 - dz * 0.6) S(u, v, z0 + 5 + dz, dz === 3 ? 'gold' : 'siTurq2'); }

  /* ---------- Ragusano: masseria za murkiem, krowy, szopa z belką i parami serów ---------- */
  k.tag('ragusano');
  { const g = hgt(ru, rv);
    // murek na obwodzie z bramą od strony widza
    for (let a = 0; a < 360; a += 4) { const u = Math.round(ru + Math.cos((a * Math.PI) / 180) * (FARM_R - 1)), v = Math.round(rv + Math.sin((a * Math.PI) / 180) * (FARM_R - 1)); if (a > 30 && a < 60) continue; S(u, v, g + 1, h3(u, v, 1) < 0.5 ? 'stoneG' : 'stoneS'); S(u, v, g + 2, h3(u, v, 2) < 0.6 ? 'stoneG' : 0); }
    k.house({ u: ru - 7, v: rv - 6, wu: 7, wv: 4, h: 4, wall: 'palT2', trim: 'stoneG', shutter: 'shutG', roof: 'tile', door: ['v', 3], z: g + 1 });
    // szopa: dach na słupach, belka z serami ragusano powieszonymi parami (bloki 1×2 na sznurze)
    const su = ru + 2, sv = rv - 5;
    for (const [u, v] of [[su, sv], [su + 5, sv], [su, sv + 3], [su + 5, sv + 3]]) for (let z = g + 1; z <= g + 5; z++) S(u, v, z, 'wood2');
    for (let v = sv; v <= sv + 3; v++) for (let u = su; u <= su + 5; u++) S(u, v, g + 6, (u + v) & 1 ? 'terra' : 'terra2');
    for (let u = su; u <= su + 5; u++) S(u, sv + 2, g + 5, 'wood');
    for (const u of [su + 1, su + 2, su + 3, su + 4]) { S(u, sv + 2, g + 4, 'rope'); S(u, sv + 2, g + 3, 'siRag'); S(u, sv + 2, g + 2, 'siRag'); }
    // krowy rasy modicana: rudobrązowe, kilka na pastwisku
    const cow = (u: number, v: number) => { const b = hgt(u, v) + 1; for (let i = 0; i < 4; i++) { S(u + i, v, b + 1, i === 3 ? 'cowB' : h3(u + i, v, 2) < 0.3 ? 'cowW' : 'cowB'); S(u + i, v + 1, b + 1, 'cowB'); } for (const [a, c] of [[0, 0], [3, 0], [0, 1], [3, 1]]) S(u + a, v + c, b, 'cowK'); S(u + 4, v, b + 2, 'cowB'); S(u + 4, v, b + 1, 'pigP'); };
    cow(ru - 5, rv + 2); cow(ru + 1, rv + 4); cow(ru - 2, rv + 6);
    k.man(su + 3, sv + 4, 'cWhite', g + 1);
    k.lamp(su + 2, sv + 2, g + 4, 8, 0.9); }

  /* ---------- ruch: przechodzień na schodach, ktoś niesie tabliczki czekolady ---------- */
  return {
    actors(t) {
      const a: number[] = [];
      walker(a, t, [mu - 12, mv, mu + 12, mv], 1, hgt(mu, mv) + 1, M.cBlue);
      walker(a, t + 4, [mu + 2, mv + 1, mu + 12, mv + 1], 0.7, hgt(mu, mv) + 1, M.cWhite, M.choc);
      return a;
    },
  };
});
