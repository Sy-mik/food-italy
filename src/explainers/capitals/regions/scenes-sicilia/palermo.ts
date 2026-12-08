// Zbliżenie Palermo i Mondello (tagi ballaro, meusa, friggitoria, cala, pasticceria i mondello z cities/palermo.ts): jedna
// scena, bo na makiecie Mondello stoi tuż za Monte Pellegrino. Teren i brzeg z makiety (base.ts): Conca d'Oro płaska nad
// morzem, góry w głębi (-u), Monte Pellegrino nad miastem od północy, za nim zatoka Mondello pod Monte Gallo.
// Osie jak na wyspie: +u to północny wschód (Cassaro biegnie wzdłuż u do morza), -v północny zachód (Maqueda wzdłuż v),
// widz na wschodzie. Miejsca stoją w tych samych miejscach względem środka winietki co na makiecie (sicilia.ts), w skali 2.
// Z opisów miejsc: targ Ballarò na południe od Cassaro z bakłażanami, pomidorami, cytrusami i rybami; budka z wielkim
// garnkiem pani câ meusa i friggitoria przy Cali; stoliki trattorii na nabrzeżu Cali przy łodziach; cukiernia w klasztorze
// Santa Caterina przy Fontana Pretoria (cannoli, cassata); w Mondello budki z ośmiornicą na promenadzie.
// Scenografia umowna: Quattro Canti, katedra z czterema wieżyczkami i kopułą, Teatro Massimo, San Cataldo z czerwonymi
// kopułkami, Porta Felice, palmy, zamek Utveggio na Pellegrino, pawilon kąpielowy na palach w Mondello.
import { M, h3 } from '../../materials';
import type { Mat } from '../../engine';
import { act, kit, walker } from '../scenes/kit';
import { islandPatch, siciliaScene } from './base';

export const PALERMO_SCENE = siciliaScene({
  id: 'palermo-scene', name: 'Palermo', tags: ['ballaro', 'meusa', 'friggitoria', 'cala', 'pasticceria', 'mondello'],
  alt: 'Isometric pixel-art close-up of Palermo and Mondello, seen from the sea. Two straight streets cross at the Quattro Canti; the cathedral with four corner turrets and a dome stands on the Cassaro, the Teatro Massimo at the end of Via Maqueda, and the red domes of San Cataldo beside the Pretoria fountain, where a convent pastry shop has cannoli and cassata on its table. South of the Cassaro the stalls of Ballarò market sit under coloured awnings. By the little harbour of La Cala are a spleen-sandwich stand with a big copper pot, a fry shop with arancine and trattoria tables beside fishing boats. Monte Pellegrino rises north of the city with a pink castle on top, and behind it the beach of Mondello has striped cabins, a bathing pavilion on stilts and octopus stalls.',
}, (w) => {
  const k = kit(w, 9127);
  const { S, hgt } = k;
  const P = islandPatch(137, 100);
  const [cu, cv] = P.at('city'), [mu, mv] = P.at('mondello');
  const sc = (lon: number, lat: number): [number, number] => { const [x, y] = P.info.proj(lon, lat); return [(x - 137) * 2 + 44, (y - 100) * 2 + 44]; };
  const UTV = sc(13.355, 38.157), BEACH = sc(13.325, 38.198);
  const CITY_R = 20;
  const dC = (u: number, v: number) => Math.hypot(u - cu, v - cv);
  // Monte Pellegrino (nad miastem od północy) i Monte Gallo (za zatoką Mondello): na makiecie mają tylko kilka voxeli,
  // w scenie dostają wzniesienie z wierzchołkiem przy ich prawdziwych szczytach, żeby górowały nad zatoką
  const PELL = sc(13.348, 38.168), GALLO = sc(13.312, 38.214);
  const bump = (u: number, v: number, c: [number, number], r: number, h: number) => { const d = Math.hypot(u - c[0], v - c[1]) / r; return d >= 1 ? 0 : h * (1 - d * d) * (1 - d * d); };
  const peaks = (u: number, v: number) => bump(u, v, PELL, 11, 14) + bump(u, v, GALLO, 7, 10);
  /** miasto: równina Conca d'Oro (na makiecie poniżej 6) blisko środka winietki, poza stokami Pellegrino */
  const flatCity = (u: number, v: number) => dC(u, v) < CITY_R && P.hIsl(u, v) < 6 && peaks(u, v) < 0.5;
  /** wysokość: równina płaska na 1, wyżej zbocza rosną płynnie (× 1,8 ponad 6), do tego dwie góry nad Mondello */
  const Hs = (u: number, v: number) => {
    const raw = P.hIsl(u, v);
    if (flatCity(u, v)) return 1;
    if (Math.hypot(u - BEACH[0], v - BEACH[1]) < 6 && raw < 3) return raw < 1.5 ? 0 : 1;
    return Math.min(28, 1 + Math.max(0, raw - 6) * 1.8 + peaks(u, v));
  };
  const nearShore = (u: number, v: number) => P.land(u - 3, v) || P.land(u, v - 3) || P.land(u + 3, v) || P.land(u, v + 3);
  k.terrain((u, v, h) => {
    const kk = h3(u, v, 4);
    if (flatCity(u, v)) return (u + v) % 3 ? 'paveL' : 'cobble';
    if (h === 0) return kk < 0.5 ? 'sand' : 'sand2';
    if (h > 14) return kk < 0.3 ? 'siRock' : kk < 0.45 ? 'siRock2' : kk < 0.8 ? 'scrub1' : 'mtScrub';
    if (h > 7) return kk < 0.2 ? 'siRock' : kk < 0.65 ? 'scrub1' : kk < 0.9 ? 'scrub2' : 'broom';
    return h3(u >> 3, v >> 3, 7) < 0.5 ? (kk < 0.6 ? 'lemL2' : 'grass2') : kk < 0.5 ? 'grass2' : 'olive1';
  }, Hs, (u, v) => (P.land(u, v) ? null : P.water(u, v, nearShore(u, v))));
  P.clip(S);
  P.thin(S, hgt);

  /* ---------- Conca d'Oro: gaje cytrusowe na płaskim wokół miasta, makia i sosny na zboczach ---------- */
  for (let v = 2; v < 86; v += 4) for (let u = 2; u < 86; u += 4) {
    const uu = u + ((h3(u, v, 1) * 2) | 0), vv = v + ((h3(u, v, 2) * 2) | 0), h = hgt(uu, vv);
    if (!P.land(uu, vv) || dC(uu, vv) < CITY_R + 1 || Math.hypot(uu - BEACH[0], vv - BEACH[1]) < 10 || h < 1 || h3(uu, vv, 3) < 0.4) continue;
    if (h < 8) { k.tree(uu, vv, 'trunk', ['lemL', 'lemL2'], 2, 1.6); if (h3(uu, vv, 5) < 0.6) S(uu + 1, vv, h + 4, 'cOrange'); }
    else if (h < 20 && h3(uu, vv, 6) < 0.5) k.tree(uu, vv, 'trunk', ['pine1', 'pine2'], 3, 1.8);
  }

  /* ---------- Palermo ---------- */
  k.tag('');
  const busy = new Set<number>();
  const take = (u0: number, v0: number, wu: number, wv: number) => { for (let v = v0; v < v0 + wv; v++) for (let u = u0; u < u0 + wu; u++) busy.add(v * 100 + u); };
  const free = (u0: number, v0: number, wu: number, wv: number) => { for (let v = v0; v < v0 + wv; v++) for (let u = u0; u < u0 + wu; u++) if (busy.has(v * 100 + u) || !flatCity(u, v) || !P.land(u, v) || !P.land(u + 1, v) || !P.land(u, v + 1)) return false; return true; };
  // ulice: Cassaro (v = cv, do morza w +u) i Maqueda (u = cu); szerokość 3 z jaśniejszym środkiem
  for (let k2 = -CITY_R; k2 <= CITY_R; k2++) for (let d = -1; d <= 1; d++) {
    for (const [u, v] of [[cu + k2, cv + d], [cu + d, cv + k2]]) if (flatCity(u, v) && P.land(u, v)) { S(u, v, 1, d === 0 ? 'stoneL' : 'paveL'); busy.add(v * 100 + u); }
  }
  // Quattro Canti: cztery wklęsłe fasady na rogach, trzy kondygnacje z niszami i fontannami
  for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const u0 = du < 0 ? cu - 5 : cu + 2, v0 = dv < 0 ? cv - 5 : cv + 2;
    take(u0, v0, 4, 4);
    for (let v = v0; v < v0 + 4; v++) for (let u = u0; u < u0 + 4; u++) {
      const corner = Math.hypot(u - (du < 0 ? cu - 1 : cu + 1), v - (dv < 0 ? cv - 1 : cv + 1));
      if (corner < 2.2) continue;
      for (let z = 2; z <= 10; z++) S(u, v, z, z % 3 === 1 ? 'trimW' : corner < 3.2 && z % 3 === 0 ? 'statW' : 'palT1');
      S(u, v, 11, (u + v) % 2 ? 'palT2' : 0);
    }
  }
  // katedra: długa nawa przy Cassaro w stronę Porta Nuova, cztery wieżyczki na rogach, krenelaż, kopuła
  { const u0 = cu - 14, v0 = cv - 9, wu = 9, wv = 6;
    take(u0 - 1, v0 - 1, wu + 2, wv + 2);
    for (let v = v0; v < v0 + wv; v++) for (let u = u0; u < u0 + wu; u++) {
      const edge = u === u0 || v === v0 || u === u0 + wu - 1 || v === v0 + wv - 1;
      for (let z = 2; z <= 8; z++) S(u, v, z, edge && z % 3 === 0 && (u + v) % 2 === 0 ? 'winD' : 'palT2');
      S(u, v, 9, edge ? ((u + v) % 2 ? 'palT1' : 0) : 'palT1');
    }
    for (const [u, v] of [[u0, v0], [u0 + wu - 1, v0], [u0, v0 + wv - 1], [u0 + wu - 1, v0 + wv - 1]]) { for (let z = 9; z <= 13; z++) S(u, v, z, z === 12 ? 'slit' : 'palT2'); S(u, v, 14, 'domeR2'); }
    for (let dz = 0; dz <= 3; dz++) for (let v = v0 + 1; v < v0 + wv - 1; v++) for (let u = u0 + 4; u < u0 + 8; u++) if (Math.hypot(u - u0 - 5.5, v - v0 - 2.5) <= 2.4 - dz * 0.6) S(u, v, 10 + dz, dz === 3 ? 'gold' : 'domeL');
    // palmy przed katedrą
    for (const u of [u0 + 1, u0 + 4, u0 + 7]) { for (let z = 2; z <= 5; z++) S(u, cv - 2, z, 'palmT'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S(u + a, cv - 2 + b, 6, 'palmL'); S(u, cv - 2, 6, 'palmL'); }
  }
  // Teatro Massimo na końcu Maquedy (w głąb, -v): schody, kolumnada, kopuła
  { const u0 = cu - 4, v0 = cv - 20;
    if (free(u0, v0, 9, 7)) {
      take(u0 - 1, v0 - 1, 11, 9);
      for (let v = v0; v < v0 + 7; v++) for (let u = u0; u < u0 + 9; u++) { for (let z = 2; z <= 7; z++) S(u, v, z, v === v0 + 6 && z <= 5 ? (u % 2 ? 'colS' : 0) : 'trav'); S(u, v, 8, 'trimW'); }
      for (let u = u0; u < u0 + 9; u++) { S(u, v0 + 7, 1, 'stoneL'); S(u, v0 + 8, 1, 'stoneL'); }
      for (let dz = 0; dz <= 3; dz++) for (let v = v0; v < v0 + 6; v++) for (let u = u0 + 1; u < u0 + 8; u++) if (Math.hypot(u - u0 - 4, v - v0 - 3) <= 3 - dz * 0.75) S(u, v, 9 + dz, 'domeL2');
    } }
  // San Cataldo: kostka z trzema czerwonymi kopułkami w rzędzie
  { const u0 = cu - 9, v0 = cv + 7;
    take(u0 - 1, v0 - 1, 7, 5);
    for (let v = v0; v < v0 + 3; v++) for (let u = u0; u < u0 + 5; u++) for (let z = 2; z <= 5; z++) S(u, v, z, z === 4 && (u + v) % 2 ? 'slit' : 'palT1');
    for (const u of [u0, u0 + 2, u0 + 4]) { S(u, v0 + 1, 6, 'domeR'); S(u, v0 + 1, 7, 'domeR'); } }
  // cukiernia Santa Caterina przy Fontana Pretoria: okrągła fontanna z białego marmuru, klasztor, stół z cannoli i cassatą
  k.tag('pasticceria');
  { const fu = cu - 3, fv = cv + 7;
    take(fu - 3, fv - 3, 7, 7);
    for (let v = fv - 3; v <= fv + 3; v++) for (let u = fu - 3; u <= fu + 3; u++) { const d = Math.hypot(u - fu, v - fv); if (d <= 3.2) { S(u, v, 2, d > 2.4 ? 'statW' : 'water'); if (d > 2.4 && (u + v) % 3 === 0) S(u, v, 3, 'statW'); } }
    for (let z = 2; z <= 5; z++) S(fu, fv, z, z === 5 ? 'water' : 'statW');
    const u0 = cu - 9, v0 = cv + 12;
    take(u0, v0, 7, 6);
    k.house({ u: u0, v: v0, wu: 6, wv: 4, h: 7, wall: 'palT2', trim: 'trimW', shutter: 'shutG', roof: 'tile', door: ['u', 1], z: 2 });
    for (let z = 2; z <= 13; z++) S(u0, v0, z, z >= 11 ? (z === 13 ? 'domeL' : 'slit') : 'palT2');
    for (let v = v0; v <= v0 + 3; v++) { S(u0 + 7, v, 2, 'wood'); S(u0 + 7, v, 3, v % 2 ? 'cann' : 'cassG'); }
    k.man(u0 + 8, v0 + 1, 'cWhite', 2); k.man(u0 + 8, v0 + 3, undefined, 2);
    k.lamp(u0 + 7, v0 + 2, 4, 7); }
  // Ballarò: trzy rzędy straganów pod kolorowymi płachtami, bakłażany, pomidory, cytrusy, ryby, głowa miecznika
  k.tag('ballaro');
  { const u0 = cu - 18, v0 = cv + 7;
    take(u0, v0, 8, 11);
    const AWN: Mat[] = ['awnR', 'awnW', 'awnB', 'awnG'], GOODS: Mat[] = ['melan', 'tomR', 'lemY', 'fishS', 'cOrange', 'tomG'];
    for (let r = 0; r < 3; r++) { const v = v0 + r * 4;
      for (let u = u0; u < u0 + 8; u++) { S(u, v, 2, 'wood2'); S(u, v, 3, GOODS[(u + r) % GOODS.length]); S(u, v + 1, 5, AWN[(r + (u >> 1)) % AWN.length]); S(u, v, 5, AWN[(r + (u >> 1)) % AWN.length]); }
      for (const u of [u0, u0 + 7]) for (let z = 2; z <= 4; z++) S(u, v + 1, z, 'iron'); }
    S(u0 + 3, v0 + 4, 4, 'fishS'); S(u0 + 3, v0 + 4, 5, 'iron'); S(u0 + 3, v0 + 4, 6, 'iron');
    for (const [u, v] of [[u0 + 2, v0 + 2], [u0 + 6, v0 + 6], [u0 + 1, v0 + 10], [u0 + 5, v0 + 2]]) k.man(u, v, undefined, 2);
    k.lamp(u0 + 4, v0 + 5, 4, 9); }
  // La Cala: nabrzeże najbliżej środka winietki (jak na makiecie), trattoria, budka z meusą, friggitoria, łodzie
  const quay = (() => { let b: [number, number] = [cu + CITY_R, cv], bd = 1e9; for (let v = 0; v < 88; v++) for (let u = 0; u < 88; u++) if (P.land(u, v) && !P.land(u + 1, v) && Math.abs(v - cv) > 1 && flatCity(u, v)) { const d = dC(u, v); if (d < bd) { bd = d; b = [u, v]; } } return b; })();
  const [qu, qv] = quay;
  k.tag('cala');
  { for (let v = qv - 3; v <= qv + 3; v++) for (let u = qu - 2; u <= qu; u++) if (P.land(u, v)) { S(u, v, 1, 'stoneL'); busy.add(v * 100 + u); }
    for (const dv of [-2, 1]) { const v = qv + dv, u = qu - 1; S(u, v, 2, 'wood'); S(u, v, 3, dv < 0 ? 'pastaY' : 'fishS'); S(u - 1, v, 2, 'wood'); S(u - 1, v, 3, 'fishR'); k.man(u, v + 1, undefined, 2); }
    for (let v = qv - 3; v <= qv + 2; v++) S(qu - 1, v, 5, v % 2 ? 'awnW' : 'awnB');
    for (const v of [qv - 3, qv + 2]) for (let z = 2; z <= 4; z++) S(qu - 1, v, z, 'iron');
    for (const [bu, bv, c] of [[qu + 3, qv - 4, 'boatB'], [qu + 4, qv, 'boatR'], [qu + 3, qv + 4, 'boatG'], [qu + 7, qv - 2, 'boatB']] as [number, number, Mat][]) if (!P.land(bu, bv) && !P.land(bu + 3, bv)) { for (let i = 0; i < 4; i++) S(bu + i, bv, 0, i === 0 || i === 3 ? 'boatW' : c); S(bu + 1, bv, 1, 'boatW'); }
    k.lamp(qu - 1, qv, 4, 8); }
  k.tag('meusa');
  { const u0 = qu - 5, v0 = qv - 6;
    take(u0 - 1, v0 - 1, 4, 4);
    for (let v = v0; v <= v0 + 1; v++) { S(u0, v, 2, 'wood2'); S(u0 + 1, v, 2, 'wood2'); }
    for (const [u, v] of [[u0, v0], [u0 + 1, v0]]) S(u, v, 3, 'copper');
    S(u0, v0, 4, 'copper'); S(u0 + 1, v0 + 1, 3, 'meusa'); S(u0, v0 + 1, 3, 'sesam');
    for (let v = v0 - 1; v <= v0 + 2; v++) for (let u = u0 - 1; u <= u0 + 2; u++) S(u, v, 6, (u + v) % 2 ? 'awnR' : 'awnW');
    for (const [u, v] of [[u0 - 1, v0 - 1], [u0 + 2, v0 + 2]]) for (let z = 2; z <= 5; z++) S(u, v, z, 'iron');
    k.man(u0 + 3, v0 + 1, 'cWhite', 2); k.man(u0 + 2, v0 + 3, undefined, 2); }
  k.tag('friggitoria');
  { const u0 = qu - 7, v0 = qv + 4;
    take(u0 - 1, v0 - 1, 6, 6);
    k.house({ u: u0, v: v0, wu: 4, wv: 3, h: 5, wall: 'palO', trim: 'trimW', shutter: 'shutG', roof: 'flat', door: ['u', 1], z: 2 });
    for (let v = v0; v < v0 + 3; v++) { S(u0 + 4, v, 2, 'wood'); S(u0 + 4, v, 3, v % 2 ? 'aranc' : 'pastaY'); S(u0 + 4, v, 5, v % 2 ? 'awnR' : 'awnW'); }
    k.man(u0 + 5, v0 + 1, undefined, 2); }
  // Porta Felice: dwa filary bramy na końcu Cassaro nad morzem
  k.tag('');
  { let u = cu; while (flatCity(u + 1, cv) && P.land(u + 2, cv)) u++;
    for (const dv of [-3, 3]) for (let z = 2; z <= 9; z++) for (let du = 0; du <= 1; du++) S(u - du, cv + dv, z, z === 9 ? 'trimW' : z % 4 === 0 ? 'trimW' : 'palT1'); }
  // kamienice z tufu i tynku w kwartałach, niższe na skraju; czasem kopuła kościoła
  const WALLS: Mat[] = ['palT1', 'palT2', 'palO', 'palP', 'palT1'];
  for (let v = cv - CITY_R; v < cv + CITY_R; v += 5) for (let u = cu - CITY_R; u < cu + CITY_R; u += 5) {
    const fit = ([[0, 0, 4, 4], [0, 0, 3, 4], [0, 0, 4, 3], [1, 0, 3, 4], [0, 1, 4, 3], [1, 1, 3, 3]] as const).find(([du, dv, a, b]) => free(u + du, v + dv, a, b));
    if (!fit) continue;
    const [du, dv, wu, wv] = fit, hu = u + du, hv = v + dv;
    take(hu, hv, wu, wv);
    const near = Math.max(0, 1 - dC(hu, hv) / CITY_R), flat = h3(hu, hv, 5) < 0.45;
    const top = k.house({ u: hu, v: hv, wu, wv, h: 4 + Math.round(near * 4 + h3(hu, hv, 2) * 2), wall: WALLS[(h3(hu, hv, 3) * WALLS.length) | 0], trim: 'trimW', shutter: h3(hu, hv, 4) < 0.6 ? 'shutG' : 'shutB', roof: flat ? 'flat' : 'tile', door: ['v', 1], z: 2 });
    if (flat && h3(hu, hv, 6) < 0.15) for (let dz = 0; dz <= 1; dz++) S(hu + 1, hv + 1, top + 2 + dz, dz ? 'domeR' : 'domeL');
  }
  k.lamp(cu, cv, 6, 18, 0.85);

  /* ---------- Monte Pellegrino: zamek Utveggio (różowy) na grzbiecie nad miastem ---------- */
  { const [uu, uv] = UTV, g = hgt(uu, uv);
    if (g > 2) { for (let v = uv - 1; v <= uv + 2; v++) for (let u = uu - 2; u <= uu + 1; u++) { for (let z = g + 1; z <= g + 4; z++) S(u, v, z, z === g + 3 && (u + v) % 2 ? 'winD' : 'palP'); S(u, v, g + 5, (u + v) % 2 ? 'palP' : 0); }
      for (let z = g + 5; z <= g + 7; z++) S(uu - 2, uv - 1, z, 'palP'); } }

  /* ---------- Mondello: plaża w zatoce, kabiny w paski, parasole, pawilon na palach, budki z ośmiorniczką ---------- */
  k.tag('mondello');
  { const [bu, bv] = [mu, mv];
    // kabiny i parasole na piasku (pola na poziomie 0), promenada z budkami tuż za plażą
    for (let v = bv - 9; v <= bv + 9; v++) for (let u = bu - 9; u <= bu + 9; u++) {
      if (!P.land(u, v) || hgt(u, v) !== 0 || Math.hypot(u - BEACH[0], v - BEACH[1]) > 9) continue;
      if (!P.land(u + 1, v) || !P.land(u, v + 1)) continue;
      if ((u + v) % 4 === 0 && h3(u, v, 3) < 0.6) { S(u, v, 1, 'iron'); S(u, v, 2, 'iron'); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) S(u + a, v + b, 3, (u + v) % 8 ? 'cOrange' : 'awnB'); }
      else if (!P.land(u + 2, v) && h3(u, v, 5) < 0.4) k.man(u, v, undefined, 1);
    }
    // pawilon kąpielowy (Charleston) na palach w zatoce, z kopułkami na rogach
    let pu = BEACH[0] + 3, pv = BEACH[1]; while (P.land(pu, pv) && pu < 87) pu++; pu += 2;
    for (let i = 0; i < 2; i++) S(pu - 1 - i, pv, 1, 'wood');
    for (let v = pv - 2; v <= pv + 2; v++) for (let u = pu; u <= pu + 4; u++) {
      if ((u === pu || u === pu + 4) && (v === pv - 2 || v === pv + 2)) S(u, v, 0, 'iron');
      S(u, v, 1, 'wood2'); for (let z = 2; z <= 4; z++) S(u, v, z, (u === pu + 4 || v === pv + 2) && z === 3 && (u + v) % 2 ? 'winL' : 'siLib'); S(u, v, 5, (u + v) & 1 ? 'terra' : 'terra2');
    }
    for (const [u, v] of [[pu, pv - 2], [pu + 4, pv - 2], [pu, pv + 2], [pu + 4, pv + 2]]) { S(u, v, 6, 'siLib'); S(u, v, 7, 'domeR'); }
    // budki: ośmiornica z garnka z cytryną
    for (const [su, sv] of [[BEACH[0] - 6, BEACH[1] - 3], [BEACH[0] - 5, BEACH[1] + 4]]) {
      const g = hgt(su, sv);
      S(su, sv, g + 1, 'wood2'); S(su, sv + 1, g + 1, 'wood2'); S(su, sv, g + 2, 'copper'); S(su, sv + 1, g + 2, 'siPolp'); S(su + 1, sv + 1, g + 1, 'lemY');
      for (let v = sv - 1; v <= sv + 2; v++) for (let u = su - 1; u <= su + 1; u++) S(u, v, g + 4, (u + v) % 2 ? 'awnR' : 'awnW');
      k.man(su + 1, sv, 'cWhite', g + 1);
    }
    k.lamp(BEACH[0] - 5, BEACH[1], 3, 9); }

  /* ---------- ruch: przechodnie na Cassaro i Maquedzie, łódka wypływa z Cali, pływacy w Mondello ---------- */
  return {
    actors(t) {
      const a: number[] = [];
      walker(a, t, [cu - CITY_R + 4, cv, cu + 10, cv], 1.2, 2, M.cRed);
      walker(a, t + 5, [cu, cv - 14, cu, cv + 14], 1, 2, M.cBlue);
      walker(a, t + 9, [cu - 12, cv + 1, cu + 6, cv + 1], 0.8, 2, M.cWhite, M.lemY);
      const p = (Math.sin(t * 0.3) + 1) / 2, bu = Math.round(qu + 3 + p * 10), bv = qv - 1;
      if (!P.land(bu, bv) && !P.land(bu + 3, bv)) for (let i = 0; i < 4; i++) act(a, bu + i, bv, 0, i === 0 || i === 3 ? M.boatW : M.boatR);
      return a;
    },
  };
});
