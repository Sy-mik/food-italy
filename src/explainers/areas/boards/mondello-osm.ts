// Pilot: plansza „Mondello i Capo Gallo” z danych OpenStreetMap. Ta sama projekcja co usunięta wersja 1
// (mondello.ts, do 9 grudnia 2026), ale brzeg, pokrycie terenu, główne drogi i zabudowa pochodzą z pliku data/mondello.osm.json
// (scripts/build-area-osm.mjs, npm run area:osm), a wieża, zakład kąpielowy i latarnia stoją w polach wyliczonych z OSM.
// Do obejrzenia: #explainer/areas/mondello-capo-gallo z ?board=mondello-osm.
// Siatka ma 120 × 172 pola (od Capo Gallo po szczyt Monte Pellegrino) i stoi we własnym świecie silnika bez działek
// (pole `world`): Sferracavallo, Barcarello i Isola delle Femmine nie mają tu jeszcze miejsca, wejdą jako kolejne klocki
// na zachód, więc ta plansza ma tagi tylko trzech miejsc. W danych okolicy wskazana jest plansza mondello-monti.
// Rzeźba terenu z modelu wysokości (pole `ele`, metry): wysokość w voxelach = (metry - 25) × 0,055, czyli ok. 2,5 raza
// przewyższona względem skali poziomej (pole to ok. 45 m).
// Celowe przesady: plaża poszerzona do 3 pól (w skali miałaby 1), budowle większe niż w skali.
// Dane © OpenStreetMap contributors, ODbL 1.0; wysokości: Tilezen Terrain Tiles (EU-DEM z danych Copernicus, SRTM z USGS).
import { h3 } from '../../capitals/materials';
import type { CityActors, Mat, World } from '../../capitals/engine';
import type { AreaBoard } from './types';
import osm from './data/mondello.osm.json';

// Pola liczymy w projekcji planszy (te same liczby co w wersji 1); siatka danych zaczyna się w polu (X0, Y0) i może rosnąć
// w każdą stronę bez zmiany pól wpisanych niżej.
const X0 = osm.proj.x0, Y0 = osm.proj.y0, NX = osm.proj.nx, NY = osm.proj.ny, X1 = X0 + NX, Y1 = Y0 + NY;
const ORIGIN = Math.max(0, -X0, -Y0);
const inside = (x: number, y: number) => x >= X0 && y >= Y0 && x < X1 && y < Y1;
const at = (x: number, y: number) => (y - Y0) * NX + x - X0;
const cover = (x: number, y: number) => (inside(x, y) ? osm.cover[y - Y0][x - X0] : '~');
const road = (x: number, y: number) => +osm.roads[y - Y0][x - X0];
const built = (x: number, y: number) => +osm.built[y - Y0][x - X0];
/** wysokość terenu w voxelach */
const height = (x: number, y: number) => Math.round(Math.max(0, parseInt(osm.ele[y - Y0].slice((x - X0) * 2, (x - X0) * 2 + 2), 36) - 25) * 0.055);
const P = osm.points as Record<string, number[]>;

function build(w: World): CityActors {
  const { T, tag, set, get, B, strata, grass, light, topZ } = w;
  const sea = (x: number, y: number) => cover(x, y) === '~';

  // odległość od morza (BFS po 8 sąsiadach)
  const dist = new Int16Array(NX * NY).fill(999), q: number[] = [];
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (sea(x, y)) { dist[at(x, y)] = 0; q.push(at(x, y)); }
  for (let k = 0; k < q.length; k++) {
    const x = (q[k] % NX) + X0, y = ((q[k] / NX) | 0) + Y0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if (!inside(nx, ny)) continue;
      const i = at(nx, ny); if (dist[i] > dist[q[k]] + 1) { dist[i] = dist[q[k]] + 1; q.push(i); }
    }
  }
  const D = (x: number, y: number) => dist[at(x, y)];
  const bay = (y: number) => y >= 46 && y <= 84;
  const addaura = (x: number, y: number) => y >= 96 && y <= 138 && x >= 55 && D(x, y) <= 7;
  // plaża: pola plaży z OSM i do 2 pól lądu za nimi (celowa przesada, w skali plaża ma 1 pole)
  const sand = new Uint8Array(NX * NY);
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    if (cover(x, y) !== 's') continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inside(x + dx, y + dy) && !sea(x + dx, y + dy) && D(x + dx, y + dy) <= 3 && !height(x + dx, y + dy)) sand[at(x + dx, y + dy)] = 1;
  }
  const beach = (x: number, y: number) => inside(x, y) && !!sand[at(x, y)];
  const [tx, ty] = P.tower;

  /* ---------- teren z pokrycia OSM ---------- */
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    tag(0);
    const c = cover(x, y);
    if (c === '~') {
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !sea(x + dx, y + dy) && inside(x + dx, y + dy));
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : h3(x, y, z) < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      continue;
    }
    const h = height(x, y), k0 = h3(x, y, 0), r = road(x, y);
    const rock: Mat = k0 < 0.5 ? 'siRock' : 'siRock2';
    let m: Mat;
    if (beach(x, y)) { if (bay(y)) tag(T['mondello-beach']); else if (addaura(x, y)) tag(T.addaura); m = k0 < 0.5 ? 'sand' : 'sand2'; }
    else if (r === 4 && !h) m = 'cobble';
    else if (r && !h) m = r >= 2 ? 'side1' : 'side2';
    else if (Math.hypot(x - tx, y - ty) < 3.5 && !h) m = (x + y) % 3 ? 'cobble' : 'paveL';
    else if (c === 'r' || (D(x, y) <= 1 && !bay(y))) m = rock;
    else if (c === 'c') m = k0 < 0.45 ? 'scrub1' : k0 < 0.85 ? 'scrub2' : rock;
    else if (c === 'f') m = (x + y) % 3 ? 'grass3' : 'soil';
    else m = grass(x, y);
    if (addaura(x, y) && h <= 3) tag(T.addaura);
    set(x, y, 0, m);
    strata(x, y);
    if (h) {
      tag(y < 44 && x > 30 && x + y > 60 ? T['capo-gallo'] : 0); // masyw Monte Gallo z Pizzo Sella
      for (let z = 1; z <= h; z++) {
        const k = h3(x, y, z), top = z === h;
        // wierzch zbocza według pokrycia: las, zarośla albo goła skała; ściany zawsze skała
        set(x, y, z, !top || c === 'r' ? (k < 0.5 ? 'siRock' : 'siRock2')
          : c === 'w' ? (k < 0.5 ? 'pine1' : 'pine2')
          : r === 4 ? 'cobble' : r ? 'side2'
          : k < 0.45 ? 'scrub1' : k < 0.8 ? 'scrub2' : k < 0.86 ? 'broom' : 'siRock');
      }
    }
    // drzewa: las gęsto, parki i ogrody rzadziej
    const g = h, tree = c === 'w' ? 0.55 : c === 'p' ? 0.3 : 0;
    if (!r && h3(x, y, 11) < tree) {
      set(x, y, g + 1, h3(x, y, 12) < 0.5 ? 'pine1' : 'pine2');
      if (h3(x, y, 13) < 0.35) set(x, y, g + 2, 'pine2');
    }
  }

  /* ---------- zabudowa: liczba budynków OSM na pole (pole to ok. 45 m) ---------- */
  // Pojedynczych domów w tej skali nie da się pokazać: pole z budynkami dostaje klocek z dachem, tym częściej i tym wyższy,
  // im więcej budynków w nim leży. Najwyżej ok. 4 pola na 10, żeby między dachami zostały ogrody.
  // Eksperyment poza zakresem pilota (brzeg i pokrycie terenu): ?noroofs go wyłącza.
  const roofs = typeof location === 'undefined' || !new URLSearchParams(location.search).has('noroofs');
  const WALLS = ['palP', 'palT1', 'palO', 'stoneL', 'palT2'];
  for (let y = Y0; roofs && y < Y1; y++) for (let x = X0; x < X1; x++) {
    const n = built(x, y);
    if (!n || sea(x, y) || road(x, y) || beach(x, y) || Math.hypot(x - tx, y - ty) < 3.5) continue;
    if (h3(x, y, 21) > Math.min(0.42, 0.06 + n * 0.07)) continue;
    const g = height(x, y);
    tag(addaura(x, y) ? T.addaura : 0);
    const hh = n >= 6 ? 2 : 1;
    for (let z = 1; z <= hh; z++) set(x, y, g + z, WALLS[(h3(x >> 1, y >> 1, 22) * WALLS.length) | 0]);
    set(x, y, g + hh + 1, h3(x, y, 23) < 0.7 ? 'terra' : 'terra2');
  }

  /* ---------- Torre della Tonnara na Piazza Mondello (pole z OSM) ---------- */
  tag(0);
  for (let z = 1; z <= 11; z++) {
    const r = z <= 3 ? 3.4 - z * 0.3 : z <= 9 ? 2.3 : 3;
    for (let y = ty - 4; y <= ty + 4; y++) for (let x = tx - 4; x <= tx + 4; x++) {
      const dd = Math.hypot(x - tx, y - ty);
      if (dd > r) continue;
      if (z === 11 && dd < r - 1.2) continue;
      set(x, y, z, z <= 3 ? 'siRock2' : z >= 10 ? 'stoneL' : (z === 7 && dd > r - 1 && (x === tx || y === ty)) ? 'slit' : 'siRock');
    }
  }

  /* ---------- plaża Mondello ---------- */
  tag(T['mondello-beach']);
  // Antico Stabilimento Balneare: budynek na palach w morzu (pole z OSM), od brzegu pomost
  {
    const [sx, sy] = P.stabilimento, X0 = sx + 1, X1 = sx + 4, Y0 = sy - 3, Y1 = sy + 3;
    for (let y = Y0; y <= Y1; y += 2) for (let x = X0; x <= X1; x += 3) B(x, x, y, y, -1, 1, 'wood2');
    B(X0, X1, Y0, Y1, 2, 2, 'stoneL');
    B(X0, X1, Y0, Y1, 3, 5, (x, y, z) => ((x === X0 || x === X1) && y % 2 === 0 && z === 4 ? 'winD' : y === Y0 || y === Y1 || x === X0 || x === X1 ? 'palT1' : 'palT2'));
    B(X0, X1, Y0, Y1, 6, 6, 'trimW');
    for (let x = X0 - 1; x >= 0 && sea(x, sy); x--) set(x, sy, 1, 'wood');
  }
  // parasole na piasku
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    if (cover(x, y) !== 's' || !bay(y) || y % 3 || get(x, y, 1)) continue;
    set(x, y, 1, 'wood'); set(x, y, 2, y % 2 ? 'awnR' : 'awnW');
  }

  /* ---------- Monte Pellegrino: sanktuarium, zamek, jaskinie (pola z OSM; budowle większe niż w skali) ---------- */
  tag(0);
  const rockAt = (x: number, y: number, z: number): Mat => (h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2');
  // Santuario di Santa Rosalia: fasada dostawiona do skały, kościół jest w grocie za nią. Skała nad i za fasadą, od frontu plac.
  {
    const [sx, sy] = P.santuario, g = height(sx, sy);
    for (let y = sy - 3; y <= sy + 3; y++) for (let x = sx - 4; x <= sx; x++) {
      // skalna ściana z nawisem: rośnie w głąb góry (w stronę -x)
      const top = g + 5 + Math.min(3, sx - x) + (h3(x, y, 31) < 0.5 ? 1 : 0);
      for (let z = Math.max(1, height(x, y)); z <= top; z++) set(x, y, z, z === top && h3(x, y, 32) < 0.4 ? 'scrub1' : rockAt(x, y, z));
    }
    for (let y = sy - 3; y <= sy + 3; y++) for (let x = sx + 1; x <= sx + 4; x++) { for (let z = height(x, y) + 1; z <= g; z++) set(x, y, z, rockAt(x, y, z)); for (let z = g + 1; z <= g + 12; z++) set(x, y, z, 0); set(x, y, g, (x + y) % 3 ? 'paveL' : 'cobble'); }
    // fasada zwrócona na +x: trzy przęsła, drzwi w środku, okno nad nimi, szczyt z dzwonem i krzyżem
    for (let y = sy - 2; y <= sy + 2; y++) for (let z = g + 1; z <= g + 5; z++) {
      const mid = y === sy;
      set(sx + 1, y, z, mid && z <= g + 2 ? 'door' : mid && z === g + 4 ? 'winD' : z === g + 5 || Math.abs(y - sy) === 2 ? 'trimW' : 'palT1');
    }
    for (let y = sy - 1; y <= sy + 1; y++) set(sx + 1, y, g + 6, y === sy ? 'winD' : 'trimW');
    set(sx + 1, sy, g + 7, 'trimW'); set(sx + 1, sy, g + 8, 'gold');
  }
  // Castello Utveggio (1928–1933): czerwonawy zamek na skalnym cyplu nad miastem, z wieżą i blankami
  {
    const [ux, uy] = P.utveggio; let g = 0;
    for (let y = uy - 2; y <= uy + 2; y++) for (let x = ux - 2; x <= ux + 2; x++) g = Math.max(g, height(x, y));
    for (let y = uy - 2; y <= uy + 2; y++) for (let x = ux - 2; x <= ux + 2; x++) for (let z = height(x, y) + 1; z <= g; z++) set(x, y, z, rockAt(x, y, z));
    B(ux - 2, ux + 2, uy - 2, uy + 2, g + 1, g + 4, (x, y, z) => ((x === ux + 2 || y === uy + 2) && z >= g + 2 && z <= g + 3 && (x + y) % 2 === 0 ? 'winD' : 'granR'));
    for (let y = uy - 2; y <= uy + 2; y++) for (let x = ux - 2; x <= ux + 2; x++) if ((x === ux - 2 || x === ux + 2 || y === uy - 2 || y === uy + 2) && (x + y) % 2 === 0) set(x, y, g + 5, 'granR');
    B(ux - 1, ux, uy - 1, uy, g + 5, g + 8, 'granR'); set(ux - 1, uy - 1, g + 9, 'granR'); set(ux, uy, g + 9, 'granR');
  }
  // Jaskinie: skalny występ z ciemnym otworem od strony widza. Trzy wejścia grot Addaura mają tag miejsca Addaura
  // (jego opis mówi o grotach z rytami), pozostałe to scenografia.
  const cave = (name: string, t: number) => {
    const [cx, cy] = P[name]; let g = 0;
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) g = Math.max(g, height(x, y));
    tag(t);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
      const front = x === cx + 1 || y === cy + 1, hole = front && (x === cx || y === cy);
      for (let z = Math.min(g, height(x, y)) + 1; z <= g + 4; z++) set(x, y, z, hole && z > g && z <= g + 3 ? 'slit' : z === g + 4 && h3(x, y, z) < 0.4 ? 'scrub2' : rockAt(x, y, z));
    }
    tag(0);
  };
  for (const n of ['caveAddaura', 'cavePerciata']) cave(n, T.addaura);
  for (const n of ['caveNiscemi', 'caveCondannato', 'caveRegina']) cave(n, 0);

  /* ---------- latarnia na Capo Gallo (OSM: Faro di Capo Gallo) ---------- */
  tag(T['capo-gallo']);
  {
    const [lx, ly] = P.lighthouse, g = Math.max(0, topZ(lx, ly));
    B(lx - 1, lx + 1, ly - 1, ly + 1, g + 1, g + 2, 'mar1');
    B(lx, lx, ly, ly, g + 3, g + 5, 'mar1');
    set(lx, ly, g + 6, 'lantL');
    light({ x: lx + 0.5, y: ly + 0.5, z: g + 6, r: 20, c: [1, 0.96, 0.88], p: 0.9 });
  }
  tag(0);
  return {};
}

export const mondelloOsm: AreaBoard = {
  id: 'mondello-osm', area: 'mondello-capo-gallo', north: [1, -1], build, credit: 'osm+terrain',
  spots: ['mondello-beach', 'addaura', 'capo-gallo'],
  // świat: kwadrat, w którym mieści się siatka przesunięta o origin (pole projekcji 0, 0 stoi w voxelu origin, origin)
  world: { side: Math.max(X1, Y1) + ORIGIN, origin: ORIGIN, top: 70 },
  alt: 'Isometric model of the coast north of Palermo seen from the sea: the Capo Gallo headland with its lighthouse and Monte Gallo on the right, the bay of Mondello with a bathing house on piles and a round watchtower in the middle, and the wooded Monte Pellegrino above the rocky shore of Addaura on the left.',
};
