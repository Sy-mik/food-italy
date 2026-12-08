// Pilot: plansza „Mondello i Capo Gallo” z danych OpenStreetMap. Ta sama projekcja co wersja 1
// (mondello.ts), ale brzeg, pokrycie terenu, główne drogi i zabudowa pochodzą z pliku data/mondello.osm.json
// (scripts/build-area-osm.mjs, npm run area:osm), a wieża, zakład kąpielowy i latarnia stoją w polach wyliczonych z OSM.
// Do porównania z wersją 1: #explainer/areas/mondello-capo-gallo z ?board=mondello-osm.
// Siatka ma 120 × 172 pola (od Capo Gallo po szczyt Monte Pellegrino) i stoi we własnym świecie silnika bez działek
// (pole `world`): Sferracavallo, Barcarello i Isola delle Femmine nie mają tu jeszcze miejsca, wejdą jako kolejne klocki
// na zachód, więc ta plansza ma tagi tylko trzech miejsc. Wersja 1 z działkami zostaje planszą wskazaną w danych.
// Rzeźba terenu z modelu wysokości (pole `ele`, metry): wysokość w voxelach = (metry - 25) × 0,055, czyli ok. 2,5 raza
// przewyższona względem skali poziomej (pole to ok. 45 m).
// Celowe przesady: plaża poszerzona do 3 pól (w skali miałaby 1), budowle większe niż w skali.
// Dane © OpenStreetMap contributors, ODbL 1.0; wysokości: Tilezen Terrain Tiles (EU-DEM z danych Copernicus, SRTM z USGS).
import { h3 } from '../../capitals/materials';
import type { CityActors, Mat, World } from '../../capitals/engine';
import type { AreaBoard } from './types';
import { mondello } from './mondello';
import osm from './data/mondello.osm.json';

const NX = osm.cover[0].length, NY = osm.cover.length;
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < NX && y < NY;
const cover = (x: number, y: number) => (inside(x, y) ? osm.cover[y][x] : '~');
const road = (x: number, y: number) => +osm.roads[y][x];
const built = (x: number, y: number) => +osm.built[y][x];
/** wysokość terenu w voxelach */
const height = (x: number, y: number) => Math.round(Math.max(0, parseInt(osm.ele[y].slice(x * 2, x * 2 + 2), 36) - 25) * 0.055);
const P = osm.points as Record<string, number[]>;

function build(w: World): CityActors {
  const { T, tag, set, get, B, strata, grass, light, topZ } = w;
  const sea = (x: number, y: number) => cover(x, y) === '~';

  // odległość od morza (BFS po 8 sąsiadach)
  const dist = new Int16Array(NX * NY).fill(999), q: number[] = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (sea(x, y)) { dist[y * NX + x] = 0; q.push(y * NX + x); }
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % NX, y = (q[k] / NX) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if (!inside(nx, ny)) continue;
      const i = ny * NX + nx; if (dist[i] > dist[q[k]] + 1) { dist[i] = dist[q[k]] + 1; q.push(i); }
    }
  }
  const D = (x: number, y: number) => dist[y * NX + x];
  const bay = (y: number) => y >= 46 && y <= 84;
  const addaura = (x: number, y: number) => y >= 96 && y <= 138 && D(x, y) <= 7;
  // plaża: pola plaży z OSM i do 2 pól lądu za nimi (celowa przesada, w skali plaża ma 1 pole)
  const sand = new Uint8Array(NX * NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    if (cover(x, y) !== 's') continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inside(x + dx, y + dy) && !sea(x + dx, y + dy) && D(x + dx, y + dy) <= 3 && !height(x + dx, y + dy)) sand[(y + dy) * NX + x + dx] = 1;
  }
  const beach = (x: number, y: number) => inside(x, y) && !!sand[y * NX + x];
  const [tx, ty] = P.tower;

  /* ---------- teren z pokrycia OSM ---------- */
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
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
      tag(y < 44 && x > 30 ? T['capo-gallo'] : 0); // masyw Monte Gallo z Pizzo Sella
      for (let z = 1; z <= h; z++) {
        const k = h3(x, y, z), top = z === h;
        // wierzch zbocza według pokrycia: las, zarośla albo goła skała; ściany zawsze skała
        set(x, y, z, !top || c === 'r' ? (k < 0.5 ? 'siRock' : 'siRock2')
          : c === 'w' ? (k < 0.5 ? 'pine1' : 'pine2')
          : r ? 'side2'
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
  for (let y = 0; roofs && y < NY; y++) for (let x = 0; x < NX; x++) {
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
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    if (cover(x, y) !== 's' || !bay(y) || y % 3 || get(x, y, 1)) continue;
    set(x, y, 1, 'wood'); set(x, y, 2, y % 2 ? 'awnR' : 'awnW');
  }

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
  ...mondello, id: 'mondello-osm', build,
  spots: ['mondello-beach', 'addaura', 'capo-gallo'],
  world: { side: Math.max(NX, NY), top: 60 },
  alt: 'Isometric model of the coast north of Palermo seen from the sea: the Capo Gallo headland with its lighthouse and Monte Gallo on the right, the bay of Mondello with a bathing house on piles and a round watchtower in the middle, and the wooded Monte Pellegrino above the rocky shore of Addaura on the left.',
};
