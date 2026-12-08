// Pilot zbliżenia: borgo Mondello z portem, placem i wieżą, północna część plaży i Antico Stabilimento Balneare.
// Skala 2,5 m na voxel (400 voxeli na km), siatka 260 × 260 pól, czyli kwadrat 650 m; widz na morzu na wschodzie jak na
// planszy okolicy (północ = [1, -1]). Wszystko z pliku data/mondello-borgo.osm.json (scripts/build-area-osm.mjs w trybie
// szczegółowym): brzeg, plaża, obrysy budynków z liczbą kondygnacji, ulice, mola i pomosty, drzewa.
// Umowne: kondygnacja ma 2 voxele (5 m zamiast ok. 3 m), żeby zmieściły się okna; kolory ścian i rodzaj dachu są losowane
// na budynek, bo OSM ich nie podaje; parasole, łodzie i drzewa w ogrodach są dosypane regułą. Wieża stoi w polu z OSM,
// jej bryła jak na planszy okolicy (it.wikipedia: Mondello).
// Ruch jest scenografią, nie danymi: pływacy na płyciźnie, spacerowicze przy wodzie, dwa autobusy na głównej ulicy
// (klasa 3 z OSM; kolory umowne, bez numeru linii), kuter wypływający z portu i żaglówka w zatoce.
// Wersja „na wesoło”: postacie i autobusy większe niż w skali, do tego koła do pływania, piana, piłki plażowe,
// windsurferzy, delfiny, mewy i latawiec.
// Do obejrzenia: #explainer/areas/mondello-capo-gallo z ?board=mondello-borgo.
// Dane © OpenStreetMap contributors, ODbL 1.0; wysokości: Tilezen Terrain Tiles (EU-DEM z danych Copernicus, SRTM z USGS).
import { COATS, M, h3 } from '../../capitals/materials';
import type { CityActors, Mat, World } from '../../capitals/engine';
import type { AreaBoard } from './types';
import osm from './data/mondello-borgo.osm.json';

const NX = osm.proj.nx, NY = osm.proj.ny;
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < NX && y < NY;
const cover = (x: number, y: number) => (inside(x, y) ? osm.cover[y][x] : '~');
const road = (x: number, y: number) => (inside(x, y) ? +osm.roads[y][x] : 0);
const bid = (x: number, y: number) => (inside(x, y) ? parseInt(osm.bld[y].slice(x * 2, x * 2 + 2), 36) : 0);
const floors = (x: number, y: number) => +osm.lev[y][x];
/** wysokość terenu w voxelach: miasteczko leży płasko, z tyłu zaczyna się zbocze Monte Gallo (przycięte, żeby nie zasłaniało) */
const height = (x: number, y: number) => (cover(x, y) === '~' ? 0 : Math.min(36, Math.round(Math.max(0, parseInt(osm.ele[y].slice(x * 2, x * 2 + 2), 36) - 12) / 2.5)));
const P = osm.points as Record<string, number[]>;
const STAB = (osm.named as Record<string, number>)['Antico stabilimento balneare'] ?? -1;
const WALLS = ['palT1', 'palP', 'palO', 'stoneL', 'palT2', 'mar1'];

function build(w: World): CityActors {
  const { T, tag, set, get, B, strata, grass } = w;
  const sea = (x: number, y: number) => { const c = cover(x, y); return c === '~' || (c === 'm' && !inside(x, y)); };
  const water = (x: number, y: number) => cover(x, y) === '~';
  const [tx, ty] = P.tower, nearTower = (x: number, y: number) => Math.hypot(x - tx, y - ty) < 4.5;

  // odległość od otwartej wody (do płycizny przy brzegu i do parasoli)
  const dist = new Int16Array(NX * NY).fill(999), q: number[] = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (water(x, y)) { dist[y * NX + x] = 0; q.push(y * NX + x); }
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % NX, y = (q[k] / NX) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!inside(nx, ny)) continue; const i = ny * NX + nx; if (dist[i] > dist[q[k]] + 1) { dist[i] = dist[q[k]] + 1; q.push(i); } }
  }
  const D = (x: number, y: number) => dist[y * NX + x];
  // odległość od lądu (płycizna): tylko kilka pól
  const shallow = (x: number, y: number) => { for (let r = 1; r <= 4; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const c = cover(x + dx, y + dy); if (inside(x + dx, y + dy) && c !== '~' && c !== 'm') return true; } return false; };

  /* ---------- teren ---------- */
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    tag(0);
    const c = cover(x, y), k0 = h3(x, y, 0);
    const underSea = c === '~' || (c === 'm' && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => water(x + dx, y + dy)).length >= 2);
    if (underSea) {
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (shallow(x, y) ? 'seaS' : k0 < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      // pomost albo falochron nad wodą
      if (c === 'm') set(x, y, 0, k0 < 0.5 ? 'wood' : 'wood2');
      continue;
    }
    const h = height(x, y), r = road(x, y);
    let m: Mat;
    if (c === 's') { tag(T['mondello-beach']); m = k0 < 0.5 ? 'sand' : 'sand2'; }
    else if (c === 'm') m = k0 < 0.5 ? 'siRock' : 'siRock2';
    else if (r === 3) m = 'side2';
    else if (r === 2) m = 'side1';
    else if (r === 1) m = (x + y) % 3 ? 'paveL' : 'cobble';
    else if (bid(x, y)) m = 'paveL';
    else if (c === 'c') m = k0 < 0.5 ? 'scrub1' : 'scrub2';
    else m = grass(x, y);
    for (let z = 1; z <= h; z++) set(x, y, z, h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2');
    set(x, y, h, h && !r && !bid(x, y) && c !== 's' ? (k0 < 0.45 ? 'scrub1' : k0 < 0.8 ? 'scrub2' : 'siRock') : m);
    if (h) set(x, y, 0, 'siRock2');
    strata(x, y);
  }

  /* ---------- budynki z obrysów OSM ---------- */
  const same = (x: number, y: number, b: number) => bid(x, y) === b;
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    const b = bid(x, y); if (!b || nearTower(x, y)) continue;
    const stab = b === STAB, g = height(x, y), f = stab ? 2 : floors(x, y), top = g + f * 2;
    tag(stab ? T['mondello-beach'] : 0);
    const edge = !same(x + 1, y, b) || !same(x - 1, y, b) || !same(x, y + 1, b) || !same(x, y - 1, b);
    const inner = !edge && same(x + 1, y + 1, b) && same(x - 1, y - 1, b) && same(x + 1, y - 1, b) && same(x - 1, y + 1, b);
    const wall = stab ? 'palT1' : WALLS[(h3(b, 3, 7) * WALLS.length) | 0], flat = !stab && h3(b, 5, 9) < 0.35;
    // zakład kąpielowy stoi na palach w morzu: pale co drugie pole, nad wodą platforma
    if (water(x, y)) { if ((x + y) % 2 === 0) B(x, x, y, y, -1, 0, 'wood2'); else set(x, y, 0, 'stoneL'); }
    for (let z = g + 1; z <= top; z++) {
      const win = edge && (z - g) % 2 === 0 && (x + y) % 2 === 0;
      set(x, y, z, win ? (h3(x, y, z) < 0.5 ? 'winD' : 'winL') : stab && z === top ? 'trimW' : wall);
    }
    if (flat) set(x, y, top + 1, edge ? 'trimW' : 'side2');
    else {
      set(x, y, top + 1, (x + y) & 1 ? 'terra' : 'terra2');
      if (inner) set(x, y, top + 2, (x + y) & 1 ? 'terra2' : 'terra');
    }
  }

  /* ---------- Torre della Tonnara na placu (pole z OSM) ---------- */
  tag(0);
  for (let z = 1; z <= 12; z++) {
    const r = z <= 3 ? 3.8 - z * 0.3 : z <= 10 ? 2.6 : 3.3;
    for (let y = ty - 4; y <= ty + 4; y++) for (let x = tx - 4; x <= tx + 4; x++) {
      const dd = Math.hypot(x - tx, y - ty);
      if (dd > r) continue;
      if (z === 12 && (dd < r - 1.2 || (Math.round(Math.atan2(y - ty, x - tx) * 4) & 1))) continue;
      set(x, y, z, z <= 3 ? 'siRock2' : z >= 11 ? 'stoneL' : z === 8 && dd > r - 1 && (x === tx || y === ty) ? 'slit' : 'siRock');
    }
  }

  /* ---------- drzewa: z OSM, w parkach i w ogrodach między domami ---------- */
  const free = (x: number, y: number) => inside(x, y) && !bid(x, y) && !road(x, y) && cover(x, y) !== '~' && cover(x, y) !== 's' && cover(x, y) !== 'm';
  const tree = (x: number, y: number) => {
    if (!free(x, y) || nearTower(x, y)) return;
    const g = height(x, y); if (get(x, y, g + 1)) return;
    set(x, y, g + 1, 'trunk'); set(x, y, g + 2, 'trunk');
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!get(x + dx, y + dy, g + 3)) set(x + dx, y + dy, g + 3, h3(x + dx, y + dy, 41) < 0.5 ? 'pine1' : 'pine2');
      if (!dx || !dy) set(x + dx, y + dy, g + 4, h3(x + dx, y + dy, 42) < 0.5 ? 'pine2' : 'pine1');
    }
  };
  for (const [x, y] of osm.trees) tree(x, y);
  for (let y = 2; y < NY - 2; y += 2) for (let x = 2; x < NX - 2; x += 2) {
    const c = cover(x, y), k = h3(x, y, 43);
    if (height(x, y) > 3) continue;
    if ((c === 'p' && k < 0.3) || (c === '.' && k < 0.07)) tree(x, y);
  }

  /* ---------- plaża: parasole w rzędach ---------- */
  tag(T['mondello-beach']);
  const AWN = ['awnR', 'awnW', 'awnB', 'awnW'];
  for (let y = 2; y < NY - 2; y += 4) for (let x = 2; x < NX - 2; x += 4) {
    if (cover(x, y) !== 's' || D(x, y) < 3 || h3(x, y, 51) > 0.7) continue;
    let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (cover(x + dx, y + dy) !== 's' || get(x + dx, y + dy, 1)) { ok = false; break; }
    if (!ok) continue;
    const col = AWN[((x >> 2) + (y >> 2)) % AWN.length];
    set(x, y, 1, 'wood');
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!dx || !dy) set(x + dx, y + dy, 2, col);
  }

  /* ---------- port: łodzie przy pomostach ---------- */
  tag(0);
  const BOATS = ['boatB', 'boatR', 'boatW', 'boatG'];
  for (let y = 1; y < NY - 3; y += 3) for (let x = 1; x < NX - 3; x++) {
    if (cover(x, y) !== 'm' || !water(x, y + 1) || !water(x, y + 2) || !water(x, y + 3) || h3(x, y, 61) > 0.45 || get(x - 1, y + 1, 0) || get(x + 1, y + 1, 0)) continue;
    const c = BOATS[(h3(x, y, 62) * BOATS.length) | 0];
    set(x, y + 1, 0, 'boatW'); set(x, y + 2, 0, c); set(x, y + 3, 0, 'boatW');
  }

  /* ---------- ruch: wszystko liczone raz, actors(t) tylko wybiera pola ---------- */
  const m = (n: string) => { const v = M[n]; if (!v) throw new Error(`mondello-borgo: brak materiału ${n}`); return v; };
  const SKIN = [m('skin'), m('skin2')], COAT = COATS.map(m), HULL = [m('boatR'), m('boatB'), m('boatG')];
  const BW = m('boatW'), WHITE = m('cWhite'), BUS = m('cOrange'), GLASS = m('winD');
  const GREY = m('cGrey'), RED = m('cRed'), YEL = m('cYel'), PINK = m('cPink'), LEGS = [m('jeans'), m('pInk')];
  /** trasa po polach maski: najkrótsza droga (8 kierunków), wygładzona średnią ruchomą, bez powtórzeń */
  const route = (ok: Uint8Array, from: number, to: number) => {
    const prev = new Int32Array(NX * NY).fill(-1), qq = [from]; prev[from] = from;
    for (let k = 0; k < qq.length && prev[to] < 0; k++) {
      const x = qq[k] % NX, y = (qq[k] / NX) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + dx, ny = y + dy, i = ny * NX + nx; if (inside(nx, ny) && ok[i] && prev[i] < 0) { prev[i] = qq[k]; qq.push(i); } }
    }
    if (prev[to] < 0) return [];
    const raw: number[] = []; for (let i = to; ; i = prev[i]) { raw.push(i); if (i === from) break; } raw.reverse();
    const out: number[][] = [], R = 4;
    for (let k = 0; k < raw.length; k++) {
      let sx = 0, sy = 0, n = 0;
      for (let j = Math.max(0, k - R); j <= Math.min(raw.length - 1, k + R); j++) { sx += raw[j] % NX; sy += (raw[j] / NX) | 0; n++; }
      const x = Math.round(sx / n), y = Math.round(sy / n), l = out[out.length - 1];
      if (!l || l[0] !== x || l[1] !== y) out.push([x, y]);
    }
    return out;
  };
  /** najbliższe pole maski */
  const near = (ok: Uint8Array, x0: number, y0: number) => { let best = -1, bd = 1e9; for (let i = 0; i < NX * NY; i++) if (ok[i]) { const d = Math.hypot((i % NX) - x0, ((i / NX) | 0) - y0); if (d < bd) { bd = d; best = i; } } return best; };

  // wolna woda (bez pomostów, łodzi i platformy zakładu) i woda z zapasem 2 pól dla łodzi
  const freeW = new Uint8Array(NX * NY), lane = new Uint8Array(NX * NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (water(x, y) && !get(x, y, 0)) freeW[y * NX + x] = 1;
  for (let y = 2; y < NY - 2; y++) for (let x = 2; x < NX - 2; x++) { let ok = 1; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2; dx++) if (!freeW[(y + dy) * NX + x + dx]) { ok = 0; break; } lane[y * NX + x] = ok; }

  // pływacy: pola wody 2–9 pól od piasku
  const dS = new Int16Array(NX * NY).fill(999), qs: number[] = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (cover(x, y) === 's') { dS[y * NX + x] = 0; qs.push(y * NX + x); }
  for (let k = 0; k < qs.length; k++) {
    const x = qs[k] % NX, y = (qs[k] / NX) | 0; if (dS[qs[k]] >= 9) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, i = ny * NX + nx; if (inside(nx, ny) && freeW[i] && dS[i] > dS[qs[k]] + 1) { dS[i] = dS[qs[k]] + 1; qs.push(i); } }
  }
  const swim: number[][] = [];
  for (let y = 1; y < NY - 1; y++) for (let x = 1; x < NX - 1; x++) { const d = dS[y * NX + x]; if (freeW[y * NX + x] && d >= 2 && d <= 9 && h3(x, y, 71) < 0.028) swim.push([x, y, h3(x, y, 72) * 40]); }

  // piana: woda tuż przy piasku, fala przesuwa się wzdłuż brzegu
  const foam: number[][] = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const d = dS[y * NX + x]; if (freeW[y * NX + x] && d <= 2) foam.push([x, y, d]); }

  // spacerowicze: linia piasku tuż przy wodzie, po jednym polu na wiersz, najdłuższy ciągły odcinek
  let shore: number[][] = [], run: number[][] = [];
  for (let y = 0; y < NY; y++) {
    let sx = -1; for (let x = NX - 1; x >= 0; x--) if (cover(x, y) === 's' && D(x, y) <= 2 && !get(x, y, 1)) { sx = x; break; }
    const l = run[run.length - 1];
    if (sx < 0 || (l && Math.abs(l[0] - sx) > 3)) { if (run.length > shore.length) shore = run; run = []; }
    if (sx >= 0) run.push([sx, y]);
  }
  if (run.length > shore.length) shore = run;

  // autobusy: główna ulica (klasa 3) wchodzi i wychodzi tylną krawędzią planszy, więc autobus przejeżdża i wraca od początku
  const main = new Uint8Array(NX * NY); let b0 = -1, b1 = -1;
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (road(x, y) === 3) main[y * NX + x] = 1;
  for (let y = 0; y < 230; y++) if (main[y * NX]) { if (b0 < 0) b0 = y * NX; b1 = y * NX; }
  const busPath = b0 >= 0 && b1 !== b0 ? route(main, b0, b1) : [];

  // łodzie: kuter z portu na zatokę i z powrotem, żaglówka wzdłuż plaży dalej od brzegu
  const surf = [route(lane, near(lane, 120, 205), near(lane, 235, 235)), route(lane, near(lane, 110, 150), near(lane, 170, 250))];
  const seaA = near(lane, 150, 225), cutter = route(lane, near(lane, 200, 104), seaA), sail = route(lane, near(lane, 96, 236), near(lane, 250, 170));

  const tri = (v: number, len: number) => { const s = ((v % (len * 2)) + len * 2) % (len * 2); return s < len ? s : len * 2 - s; };
  function actors(t: number) {
    const o: number[] = [];
    // pływacy: głowa nad wodą, lekko dryfuje, co jakiś czas nurkuje
    for (let i = 0; i < swim.length; i++) {
      const [ax, ay, ph] = swim[i]; if ((t * 0.11 + ph) % 1 < 0.14) continue;
      let x = ax + Math.round(Math.sin(t * 0.45 + ph) * 1.6), y = ay + Math.round(Math.cos(t * 0.37 + ph) * 1.6);
      if (!freeW[y * NX + x] || dS[y * NX + x] < 2) { x = ax; y = ay; }
      o.push(x, y, 0, SKIN[i & 1]);
      // co piąty pływa w kolorowym kole
      if (i % 5 === 0) { const c = [PINK, YEL, RED][(i / 5) % 3 | 0]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (freeW[(y + dy) * NX + x + dx]) o.push(x + dx, y + dy, 0, c); }
    }
    // piana przy brzegu
    for (let i = 0; i < foam.length; i++) { const f = foam[i]; if (Math.sin(t * 1.6 - f[2] * 1.4 + f[1] * 0.21 + f[0] * 0.13) > 0.72) o.push(f[0], f[1], -1, WHITE); }
    // spacerowicze przy wodzie
    if (shore.length > 12) for (let i = 0; i < 12; i++) {
      const p = shore[Math.round(tri(t * (1.1 + (i % 4) * 0.25) + i * shore.length / 6.3, shore.length - 1))];
      if (get(p[0], p[1], 1)) continue;
      o.push(p[0], p[1], 1, LEGS[i & 1], p[0], p[1], 2, COAT[(i * 3) % COAT.length], p[0], p[1], 3, SKIN[i % 3 ? 0 : 1]);
    }
    // piłka plażowa lata łukiem między dwojgiem stojących na piasku
    if (shore.length > 60) for (let i = 0; i < 3; i++) {
      const a = shore[Math.round(shore.length * (0.2 + i * 0.27))], b = shore[Math.round(shore.length * (0.2 + i * 0.27)) + 9];
      for (const q of [a, b]) if (!get(q[0], q[1], 1)) o.push(q[0], q[1], 1, LEGS[i & 1], q[0], q[1], 2, COAT[(i * 4 + (q === a ? 1 : 6)) % COAT.length], q[0], q[1], 3, SKIN[0]);
      const u = tri(t * 0.7 + i * 0.4, 1);
      o.push(Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u), 4 + Math.round(Math.sin(u * Math.PI) * 5), i & 1 ? YEL : RED);
    }
    // autobusy: 6 pól wzdłuż trasy, dół w kolorze, pas okien, biały dach; drugi jedzie w przeciwną stronę
    const L = busPath.length, LEN = 8;
    if (L > 40) for (let b = 0; b < 2; b++) {
      const head = Math.floor((t * 9 + b * L * 0.55) % (L + LEN));
      for (let k = 0; k < LEN; k++) {
        const j = head - k; if (j < 1 || j >= L) continue;
        const i = b ? L - 1 - j : j, [x, y] = busPath[i], q = busPath[Math.max(0, i - 1)], side = [x - (y - q[1]), y + (x - q[0])];
        for (const [cx, cy] of [[x, y], side]) {
          const z = height(cx, cy) + 1; if (!inside(cx, cy) || get(cx, cy, z)) continue;
          const end = k === 0 || k === LEN - 1;
          o.push(cx, cy, z, BUS, cx, cy, z + 1, end || k % 3 === 0 ? BUS : GLASS, cx, cy, z + 2, end || k % 3 === 0 ? BUS : GLASS, cx, cy, z + 3, WHITE);
        }
      }
    }
    // kuter: kadłub 4 pola, rybak na środku
    if (cutter.length > 8) {
      const h = Math.round(tri(t * 4, cutter.length - 4));
      for (let k = 0; k < 4; k++) { const [x, y] = cutter[h + k]; o.push(x, y, 0, k === 0 || k === 3 ? BW : HULL[0]); }
      const c = cutter[h + 2]; o.push(c[0], c[1], 1, WHITE, c[0], c[1], 2, SKIN[0]);
    }
    // żaglówka: kadłub 5 pól, maszt z trójkątnym żaglem
    if (sail.length > 10) {
      const h = Math.round(tri(t * 2.5 + 60, sail.length - 5));
      for (let k = 0; k < 5; k++) { const [x, y] = sail[h + k]; o.push(x, y, 0, k === 0 || k === 4 ? BW : HULL[1]); }
      const a = sail[h + 2], b = sail[h + 3];
      for (let z = 1; z <= 6; z++) o.push(a[0], a[1], z, WHITE);
      for (let z = 1; z <= 3; z++) o.push(b[0], b[1], z, WHITE);
    }
    // windsurferzy: deska i kolorowy żagiel
    surf.forEach((r, i) => {
      if (r.length < 10) return;
      const h = Math.round(tri(t * (3.2 + i) + i * 40, r.length - 3)), a = r[h], b = r[h + 1], c = r[h + 2], col = i ? YEL : PINK;
      o.push(a[0], a[1], 0, WHITE, b[0], b[1], 0, WHITE, c[0], c[1], 0, WHITE, a[0], a[1], 1, SKIN[i], a[0], a[1], 2, SKIN[i]);
      for (let z = 1; z <= 5; z++) o.push(b[0], b[1], z, col); for (let z = 2; z <= 3; z++) o.push(c[0], c[1], z, col);
    });
    // delfiny: trzy skaczą łukiem na otwartej wodzie
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.22 + i * 0.37) % 1; if (u > 0.35) continue;
      const v = u / 0.35, lap = Math.floor(t * 0.22 + i * 0.37), bx = 150 + Math.floor(h3(lap, i, 81) * 70), by = 185 + Math.floor(h3(lap, i, 82) * 50);
      for (let k = 0; k < 3; k++) {
        const w = Math.min(1, Math.max(0, v - k * 0.07)), x = bx + Math.round(w * 14), z = Math.round(Math.sin(w * Math.PI) * 6);
        if (inside(x, by) && freeW[by * NX + x] && w > 0 && w < 1) o.push(x, by, z, GREY);
      }
      if (v < 0.15 || v > 0.85) { const x = bx + (v < 0.5 ? 0 : 14); if (inside(x + 1, by + 1) && freeW[by * NX + x]) o.push(x, by, 0, WHITE, x + 1, by, 0, WHITE, x, by + 1, 0, WHITE); }
    }
    // mewy krążą nad portem i nad plażą, machają skrzydłami
    for (let i = 0; i < 10; i++) {
      const a = t * (0.5 + (i % 3) * 0.12) + i * 1.9, cx = i < 6 ? 205 : 120, cy = i < 6 ? 108 : 185, r = 12 + (i % 4) * 5;
      const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.8), z = 16 + (i % 5) * 2, up = Math.sin(t * 7 + i) > 0 ? 1 : 0;
      if (!inside(x - 1, y - 1) || !inside(x + 1, y + 1)) continue;
      o.push(x, y, z, WHITE, x + 1, y, z + up, WHITE, x - 1, y, z + up, WHITE);
    }
    // latawiec nad plażą
    if (shore.length > 60) {
      const k = shore[Math.round(shore.length * 0.6)], x = k[0] - 6 + Math.round(Math.sin(t * 0.6) * 3), y = k[1] + Math.round(Math.cos(t * 0.45) * 3), z = 22 + Math.round(Math.sin(t * 0.9) * 2);
      o.push(x, y, z, RED, x, y, z + 1, YEL, x, y, z + 2, RED, x + 1, y, z + 1, RED, x - 1, y, z + 1, RED);
      for (let j = 1; j <= 4; j++) o.push(x - j, y, z - j + Math.round(Math.sin(t * 3 + j)), j & 1 ? YEL : RED);
    }
    return o;
  }
  return { actors };
}

export const mondelloBorgo: AreaBoard = {
  id: 'mondello-borgo', credit: 'osm+terrain',
  area: 'mondello-capo-gallo',
  spots: ['mondello-beach'],
  alt: 'Isometric close-up of the old fishing village of Mondello seen from the sea: a small harbour with pontoons and boats, the round watchtower on the square, low houses along narrow streets, and the sandy beach with rows of umbrellas running to a bathing house built on piles in the water. People swim in the shallows and walk along the shore, buses pass on the main street, and a fishing boat and a sailing boat cross the bay.',
  north: [1, -1],
  world: { side: Math.max(NX, NY), top: 50 },
  build,
};
