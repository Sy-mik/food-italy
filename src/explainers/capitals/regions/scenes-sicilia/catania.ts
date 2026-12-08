// Zbliżenie Katanii i Acireale (tagi `catania` i `granita`, cities/palermo.ts): jedna scena, bo winietki stoją na makiecie
// 17 pól od siebie. Teren i brzeg z makiety (base.ts): Katania na płaskim nad morzem, za nią zbocza Etny (w głębi, -v),
// Acireale wyżej na tarasie z lawy (Timpa), między nimi czarne wybrzeże z zamkiem Aci Castello i skałami Faraglioni.
// Z opisów miejsc: miasto z czarnej lawy u stóp Etny, pola bakłażanów, targ rybny obok placu głównego, pasta alla Norma;
// kiosk z granitą i brioszką. Scenografia umowna: Piazza Duomo ze słoniem z lawy i obeliskiem, katedra Sant'Agata z kopułą,
// Via Etnea prosto na Etnę, pałace z lawy z białymi obramieniami, port z falochronem; w Acireale katedra i ogrody cytrynowe.
// Osie jak na wyspie: +u to północny wschód, +v południowy wschód, widz na wschodzie (morze z przodu).
import { M, h3 } from '../../materials';
import type { Mat } from '../../engine';
import { kit, walker } from '../scenes/kit';
import { islandPatch, siciliaScene } from './base';

export const CATANIA_SCENE = siciliaScene({
  id: 'catania-scene', name: 'Catania', tags: ['catania', 'granita'],
  alt: 'Isometric pixel-art close-up of Catania and Acireale under Etna, seen from the sea. Catania is a grid of black lava palazzi with white window frames; in the cathedral square a lava elephant carries an obelisk, beside it fish stalls under red umbrellas and tables with pasta alla Norma, and fields of aubergines lie west of the town. Behind it the slopes of Etna rise with vineyards and black lava. Along the black coast stand the castle of Aci Castello on its rock and the stacks of the Faraglioni in the sea; higher up, in Acireale among lemon gardens, a green-and-white kiosk sells granita and brioche.',
}, (w) => {
  const k = kit(w, 7311);
  const { S, hgt } = k;
  const P = islandPatch(214, 287);
  const [cu, cv] = P.at('catania'), [au, av] = P.at('granita');
  const [ku, kv] = (() => { const [x, y] = P.info.proj(15.151, 37.557); return [(x - 214) * 2 + 44, (y - 287) * 2 + 44]; })();
  const CITY_R = 19, ACI_R = 9;
  const hA = Math.max(2, Math.round(P.hIsl(au, av) * 0.8));
  const dC = (u: number, v: number) => Math.hypot(u - cu, v - cv), dA = (u: number, v: number) => Math.hypot(u - au, v - av);
  /** wysokość: makieta × 0,8 (sufit sceny), miasto płaskie na 1, Acireale na swoim tarasie, łagodne przejścia */
  const Hs = (u: number, v: number) => {
    let h = Math.min(26, P.hIsl(u, v) * 0.8);
    const c = dC(u, v), a = dA(u, v);
    if (c < CITY_R) h = 1; else if (c < CITY_R + 6) h = 1 + (h - 1) * ((c - CITY_R) / 6);
    if (a < ACI_R) h = hA; else if (a < ACI_R + 5) h = hA + (h - hA) * ((a - ACI_R) / 5);
    return h;
  };
  const nearShore = (u: number, v: number) => P.land(u - 3, v) || P.land(u, v - 3) || P.land(u + 3, v) || P.land(u, v + 3);
  const field = (u: number, v: number) => { const c = dC(u, v); return c > CITY_R + 1 && c < CITY_R + 14 && u < cu - 2 && v < cv + 8; };

  k.terrain((u, v, h) => {
    const kk = h3(u, v, 4);
    if (dC(u, v) < CITY_R) return (u + v) % 4 === 0 ? 'bas2' : 'bas1';
    if (dA(u, v) < ACI_R) return (u + v) % 3 ? 'paveL' : 'stoneL';
    if (h <= 1 && !P.land(u + 2, v + 2)) return kk < 0.6 ? 'lava1' : 'lava2';
    if (field(u, v)) return (u % 3 === 0 ? 'soil' : 'tomG2');
    if (h > 18) return kk < 0.5 ? 'lava2' : kk < 0.8 ? 'lava3' : 'scrub1';
    if (h > 9) return h3(u >> 2, v >> 2, 6) < 0.5 ? (v % 2 ? 'vine1' : 'vine2') : kk < 0.6 ? 'lava3' : 'scrub2';
    return h3(u >> 3, v >> 3, 7) < 0.55 ? (kk < 0.7 ? 'grass2' : 'soil') : kk < 0.5 ? 'grass1' : 'olive1';
  }, Hs, (u, v) => (P.land(u, v) ? null : P.water(u, v, nearShore(u, v))));
  // poza pasem morza makiety świat jest pusty: tam scena też nie ma wody (inaczej wystaje rombem poza wyspę)
  P.clip(S);
  P.thin(S, hgt);

  /* ---------- wieś: gaje cytrusowe i drzewa oliwne na niskich zboczach, bakłażany przy mieście ---------- */
  for (let v = 2; v < 86; v += 4) for (let u = 2; u < 86; u += 4) {
    const uu = u + ((h3(u, v, 1) * 2) | 0), vv = v + ((h3(u, v, 2) * 2) | 0), h = hgt(uu, vv);
    if (!P.land(uu, vv) || dC(uu, vv) < CITY_R + 2 || dA(uu, vv) < ACI_R + 1 || field(uu, vv) || h > 16 || h < 1 || h3(uu, vv, 3) < 0.35) continue;
    const citrus = h < 9;
    k.tree(uu, vv, 'trunk', citrus ? ['lemL', 'lemL2'] : ['olive1', 'olive2'], 2, 1.6);
    if (citrus && h3(uu, vv, 5) < 0.7) S(uu + 1, vv, h + 4, h3(uu, vv, 6) < 0.5 ? 'cOrange' : 'lemY');
  }
  for (let v = 0; v < 88; v++) for (let u = 0; u < 88; u++) if (field(u, v) && u % 3 !== 0 && P.land(u, v)) { S(u, v, hgt(u, v) + 1, h3(u, v, 8) < 0.3 ? 'melan' : 'tomG'); }

  /* ---------- Katania ---------- */
  k.tag('catania');
  const busy = new Set<number>();
  const take = (u0: number, v0: number, wu: number, wv: number) => { for (let v = v0; v < v0 + wv; v++) for (let u = u0; u < u0 + wu; u++) busy.add(v * 100 + u); };
  /** wolny prostokąt na płaskim terenie miasta; `m` to odstęp od zajętych pól */
  const free = (u0: number, v0: number, wu: number, wv: number, m = 1) => { if (dC(u0 + wu / 2, v0 + wv / 2) > CITY_R - 1) return false; for (let v = v0 - m; v < v0 + wv + m; v++) for (let u = u0 - m; u < u0 + wu + m; u++) if (busy.has(v * 100 + u) || !P.land(u, v) || hgt(u, v) !== 1) return false; return true; };
  // Piazza Duomo: plac przed katedrą, w środku słoń z lawy z obeliskiem (u Liotru)
  const pu = cu - 3, pv = cv + 1;
  take(pu, pv, 9, 8);
  for (let v = pv; v < pv + 8; v++) for (let u = pu; u < pu + 9; u++) S(u, v, 1, (u + v) % 2 ? 'stoneL' : 'bas2');
  { const eu = pu + 4, ev = pv + 4;
    for (let u = eu - 1; u <= eu + 1; u++) for (let v = ev - 1; v <= ev + 1; v++) S(u, v, 2, 'statW');
    for (let u = eu - 1; u <= eu + 1; u++) { S(u, ev, 3, 'lava1'); S(u, ev, 4, 'lava1'); }
    S(eu - 1, ev - 1, 3, 'lava1'); S(eu + 1, ev - 1, 3, 'lava1'); S(eu - 1, ev + 1, 3, 'lava1'); S(eu + 1, ev + 1, 3, 'lava1');
    S(eu + 2, ev, 4, 'lava1'); S(eu + 2, ev, 3, 'lava2');
    for (let z = 5; z <= 10; z++) S(eu, ev, z, 'colS');
    S(eu, ev, 11, 'gold'); }
  // katedra Sant'Agata: biała barokowa fasada od strony placu (+u), nawa z lawy, kopuła i dzwonnica
  { const u0 = pu - 8, v0 = pv;
    take(u0, v0, 8, 8);
    k.house({ u: u0, v: v0, wu: 7, wv: 7, h: 7, wall: 'bas1', trim: 'trimW', shutter: 'trimW', roof: 'flat', z: 2 });
    for (let v = v0; v < v0 + 7; v++) for (let z = 2; z <= 10; z++) S(u0 + 7, v, z, z === 10 ? (v % 2 ? 'statW' : 0) : (v === v0 + 3 && z <= 4) ? 'door' : (z === 6 && v % 2 === 0) ? 'winD' : 'statW');
    for (let z = 11; z <= 12; z++) S(u0 + 7, v0 + 3, z, 'statW');
    for (let dz = 0; dz <= 3; dz++) for (let v = v0 + 1; v <= v0 + 5; v++) for (let u = u0 + 1; u <= u0 + 5; u++) if (Math.hypot(u - u0 - 3, v - v0 - 3) <= 2.6 - dz * 0.7) S(u, v, 11 + dz, dz === 3 ? 'gold' : 'domeL');
    for (let z = 2; z <= 14; z++) S(u0, v0 + 6, z, z >= 12 ? (z === 14 ? 'domeL' : 'slit') : 'statW'); }
  // Via Etnea: prosta ulica od placu w głąb, prosto na Etnę (-v)
  for (let v = cv - CITY_R; v < pv; v++) for (let u = cu - 1; u <= cu + 1; u++) if (P.land(u, v)) { S(u, v, 1, u === cu ? 'stoneL' : 'bas2'); take(u, v, 1, 1); }
  // targ rybny (Pescheria): lady z rybami pod czerwonymi parasolami, między placem a portem
  { const u0 = pu - 1, v0 = pv + 9;
    take(u0 - 1, v0 - 1, 12, 6);
    for (let i = 0; i < 4; i++) {
      const u = u0 + i * 3, v = v0 + (i % 2);
      for (let du = 0; du <= 1; du++) { S(u + du, v, 2, 'wood2'); S(u + du, v, 3, (i + du) % 2 ? 'fishS' : 'fishR'); }
      S(u, v + 1, 2, 'iron'); S(u, v + 1, 3, 'iron'); S(u, v + 1, 4, 'iron');
      for (let du = -1; du <= 2; du++) for (let dv = 0; dv <= 2; dv++) S(u + du, v + dv, 5, (du + dv) % 2 ? 'awnR' : 'awnW');
    }
    // miecznik: głowa z mieczem do góry na ostatniej ladzie
    S(u0 + 10, v0 + 1, 3, 'fishS'); S(u0 + 10, v0 + 1, 4, 'fishS'); S(u0 + 10, v0 + 1, 5, 'iron'); S(u0 + 10, v0 + 1, 6, 'iron');
    for (const [u, v] of [[u0 + 1, v0 + 3], [u0 + 5, v0 + 4], [u0 + 8, v0 + 3]]) k.man(u, v, undefined, 2);
    k.man(u0 + 3, v0 - 1, 'cWhite', 2); }
  // trattoria na rogu placu: stoliki pod markizą, pasta alla Norma (sos, smażony bakłażan, ricotta salata)
  { const u0 = pu + 10, v0 = pv + 3;
    if (free(u0, v0, 6, 6)) {
      take(u0, v0, 6, 6);
      k.house({ u: u0, v: v0, wu: 5, wv: 3, h: 6, wall: 'bas1', trim: 'trimW', shutter: 'shutG', roof: 'flat', door: ['v', 2], z: 2 });
      for (let u = u0; u < u0 + 5; u++) S(u, v0 + 3, 4, (u % 2) ? 'awnR' : 'awnW');
      for (const u of [u0, u0 + 3]) { S(u, v0 + 4, 2, 'wood'); S(u + 1, v0 + 4, 2, 'wood'); S(u, v0 + 4, 3, 'tomR'); S(u + 1, v0 + 4, 3, 'melan'); S(u, v0 + 5, 3, 'ricot'); k.man(u + 1, v0 + 5, undefined, 2); }
      k.lamp(u0 + 2, v0 + 4, 4, 7);
    } }
  // pałace z lawy z białymi obramieniami, w kwartałach po obu stronach Via Etnea; niższe przy brzegu
  // kwartały co 5 pól (uliczki szerokości 1), przy przeszkodach mniejszy dom albo przesunięcie o pole
  for (let v = cv - CITY_R; v < cv + CITY_R; v += 5) for (let u = cu - CITY_R; u < cu + CITY_R; u += 5) {
    const fit = ([[0, 0, 4, 4], [0, 0, 3, 4], [0, 0, 4, 3], [1, 0, 3, 4], [0, 1, 4, 3], [1, 1, 3, 3]] as const).find(([du, dv, a, b]) => free(u + du, v + dv, a, b, 0));
    if (!fit) continue;
    const [du, dv, wu, wv] = fit, hu = u + du, hv = v + dv;
    take(hu, hv, wu, wv);
    const flat = h3(hu, hv, 5) < 0.5;
    const top = k.house({ u: hu, v: hv, wu, wv, h: 4 + ((h3(hu, hv, 2) * 4) | 0), wall: h3(hu, hv, 3) < 0.75 ? 'bas1' : 'palO', trim: flat ? 'bas2' : 'trimW', shutter: h3(hu, hv, 4) < 0.5 ? 'shutG' : 'shutB', roof: flat ? 'flat' : 'tile', door: ['v', 1], z: 2 });
    // płaski taras z kamienia lawowego (zestaw kładzie jasne płyty, a Katania jest ciemna)
    if (flat) for (let v = hv + 1; v < hv + wv - 1; v++) for (let u = hu + 1; u < hu + wu - 1; u++) S(u, v, top + 1, (u + v) % 2 ? 'bas2' : 'lava3');
  }
  // port: falochron z kamienia i łodzie rybackie na wodzie przed miastem
  { let u = cu + 4, v = cv + 4; while (P.land(u, v) && v < 87) { u++; v++; }
    for (let i = 0; i < 12 && u + i < 88; i++) { S(u + i, v + 2, 0, 'stoneL'); S(u + i, v + 2, -1, 'stoneL'); }
    for (const [bu, bv, c] of [[u + 2, v + 4, 'boatB'], [u + 7, v + 5, 'boatR'], [u - 3, v + 3, 'boatG']] as [number, number, Mat][]) if (!P.land(bu, bv) && !P.land(bu + 2, bv)) { S(bu, bv, 0, 'boatW'); S(bu + 1, bv, 0, c); S(bu + 2, bv, 0, 'boatW'); S(bu + 1, bv, 1, 'boatW'); } }
  k.lamp(cu, cv, 6, 14, 0.85);

  /* ---------- wybrzeże: zamek Aci Castello na czarnej skale, Faraglioni w morzu (scenografia) ---------- */
  k.tag('');
  { const g = Math.max(1, hgt(ku, kv));
    for (let v = kv - 3; v <= kv + 3; v++) for (let u = ku - 3; u <= ku + 3; u++) { const d = Math.hypot(u - ku, v - kv); if (d > 3.2) continue; for (let z = 0; z <= g + 3 - Math.round(d); z++) S(u, v, z, h3(u, v, z) < 0.5 ? 'lava1' : 'lava2'); }
    for (let v = kv - 1; v <= kv + 1; v++) for (let u = ku - 1; u <= ku + 1; u++) for (let z = g + 3; z <= g + 6; z++) S(u, v, z, z === g + 6 && (u + v) % 2 ? 0 : 'bas1');
    for (let z = g + 7; z <= g + 8; z++) S(ku, kv, z, 'bas1'); }
  { let n = 0;
    for (let v = kv; v < 88 && n < 3; v += 3) for (let u = ku + 3; u < 88 && n < 3; u += 4) {
      if (P.land(u, v) || P.land(u - 2, v) || h3(u, v, 9) < 0.4) continue;
      const hh = 4 + n * 2; n++;
      for (let z = -1; z <= hh; z++) { const r = z < hh - 2 ? 1 : 0; for (let dv = -r; dv <= r; dv++) for (let du = -r; du <= r; du++) S(u + du, v + dv, z, z === hh ? 'scrub1' : h3(u + du, v + dv, z) < 0.5 ? 'lava1' : 'lava2'); }
    } }

  /* ---------- Acireale: katedra, ogrody cytrynowe, kiosk z granitą i brioszką ---------- */
  k.tag('granita');
  { const g = hA;
    k.house({ u: au - 7, v: av - 7, wu: 5, wv: 4, h: 6, wall: 'palT1', trim: 'trimW', shutter: 'shutG', roof: 'tile', z: g + 1 });
    for (let z = g + 1; z <= g + 11; z++) S(au - 3, av - 4, z, z >= g + 9 ? (z === g + 11 ? 'domeR' : 'slit') : 'palT1');
    for (let dz = 0; dz <= 2; dz++) for (let v = av - 7; v <= av - 4; v++) for (let u = au - 7; u <= au - 4; u++) if (Math.hypot(u - au + 5.5, v - av + 5.5) <= 1.8 - dz * 0.6) S(u, v, g + 8 + dz, 'domeR');
    // kiosk: zielono-biała markiza, lada, kubki z granitą (cytrynowa, migdałowa, kawowa, morwowa), brioszki
    const ku0 = au, kv0 = av;
    for (let v = kv0; v <= kv0 + 2; v++) for (let u = ku0; u <= ku0 + 2; u++) {
      const edge = u === ku0 + 2 || v === kv0 + 2;
      for (let z = g + 1; z <= g + 4; z++) S(u, v, z, edge && z >= g + 2 && z <= g + 3 ? 0 : z === g + 4 ? 'trimW' : (u + v) % 2 ? 'awnG' : 'awnW');
    }
    for (let v = kv0 - 1; v <= kv0 + 4; v++) for (let u = ku0 - 1; u <= ku0 + 4; u++) S(u, v, g + 5, (u + v) % 2 ? 'awnG' : 'awnW');
    S(ku0 + 2, kv0 + 2, g + 1, 'wood'); S(ku0 + 2, kv0 + 2, g + 2, 'granL'); S(ku0 + 1, kv0 + 2, g + 1, 'wood'); S(ku0 + 1, kv0 + 2, g + 2, 'brio'); S(ku0 + 2, kv0 + 1, g + 1, 'wood'); S(ku0 + 2, kv0 + 1, g + 2, 'granI');
    // stoliki przed kioskiem
    for (const [u, v] of [[ku0 + 4, kv0 + 4], [ku0 + 1, kv0 + 5], [ku0 + 5, kv0 + 1]]) { S(u, v, g + 1, 'iron'); S(u, v, g + 2, h3(u, v, 1) < 0.5 ? 'granL' : 'brio'); k.man(u + 1, v, undefined, g + 1); }
    k.man(ku0 + 3, kv0 + 3, 'cWhite', g + 1);
    // ogrody cytrynowe w obrębie miasteczka
    for (const [u, v] of [[au + 5, av - 5], [au - 6, av + 4], [au + 6, av + 2], [au - 2, av + 6]]) if (dA(u, v) < ACI_R - 1) { k.tree(u, v, 'trunk', ['lemL', 'lemL2'], 2, 1.6); S(u + 1, v, g + 4, 'lemY'); }
    k.lamp(ku0 + 1, kv0 + 1, g + 4, 8, 0.95); }

  /* ---------- ruch: przechodnie na Via Etnea i na placu, kuter na morzu ---------- */
  return {
    actors(t) {
      const a: number[] = [];
      walker(a, t, [cu, cv - CITY_R + 3, cu, pv - 1], 1.2, 2, M.cRed);
      walker(a, t + 7, [cu + 1, pv - 2, cu + 1, cv - CITY_R + 5], 1, 2, M.cBlue);
      walker(a, t + 3, [pu + 1, pv + 7, pu + 8, pv + 7], 0.9, 2, M.cWhite, M.fishS);
      walker(a, t, [au - 4, av + 6, au + 4, av + 6], 0.7, hA + 1, M.cYel, M.granL);
      return a;
    },
  };
});
