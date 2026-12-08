// Plansza okolicy „Mondello i Capo Gallo” (docs/PLAN-MIEJSCA.md, krok 4). Wersja 1, zbudowana bez zdjęć referencyjnych:
// układ z OpenStreetMap (punkty niżej), budowle tylko te, które opisują źródła miejsc w data/areas (it.wikipedia).
//
// Widz stoi na morzu na wschód od zatoki i patrzy na zachód: północ = [1, -1] (w prawo na ekranie), wschód = +x +y (do widza).
// Skala kafla głównego ok. 22 voxeli na km (punkty z OSM, 7–8 grudnia 2026, przeliczone od środka plaży 38.2015 N, 13.3273 E):
//   Piazza Mondello z Torre della Tonnara (38.2076, 13.3264) → (69, 48), Antico Stabilimento Balneare (38.2026, 13.3272) → (62, 58),
//   Valdesi (38.1962, 13.3310) → (56, 74), latarnia na Capo Gallo (38.2235, 13.3166) → (84, 8), Addaura (38.189, 13.3514) → (71, 115).
// Działki pokazują kierunek, nie odległość: (1, 0) na północny zachód za cyplem (Barcarello i Sferracavallo, ok. 285° od plaży),
// (0, 0) na zachód (Isola delle Femmine, ok. 270°).
// Zasłanianie tylnych działek: voxel (x, y, h) kafla głównego zakrywa ziemię działek, gdy h ≥ min(x, y) + 12, więc góry mają
// wysokość przyciętą do min(x, y) + 10 (cap niżej).
import { h3 } from '../../capitals/materials';
import { N, type CityActors, type Mat, type World } from '../../capitals/engine';
import type { AreaBoard } from './types';

/** Ląd kafla głównego (wielokąt x, y): reszta to morze. Brzeg z OSM w uproszczeniu: cypel z latarnią na północy, łuk plaży,
 *  niski brzeg Addaury przy przedniej krawędzi. */
const LAND: [number, number][] = [
  [0, 0], [80, 0], [86, 2], [89, 6], [86, 13], [83, 22], [80, 30], [76, 38], [71, 45], [66, 51], [62, 56], [59, 62],
  [58, 68], [59, 74], [63, 82], [68, 92], [74, 102], [78, 110], [81, 119], [0, 119],
];
function inLand(x: number, y: number) {
  let c = false;
  for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const [xi, yi] = LAND[i], [xj, yj] = LAND[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const segD = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
/** przycięcie wysokości, żeby kafel główny nie zasłaniał tylnych działek */
export const cap = (x: number, y: number, h: number) => Math.min(h, Math.min(x, y) + 10);
/** Monte Gallo i cypel Capo Gallo: grzbiet od lądu do latarni */
export const gallo = (x: number, y: number) => { const d = segD(x, y, 38, 10, 84, 8) / 24; return d >= 1 ? 0 : Math.round(34 * Math.pow(1 - d, 1.1) + 2 * h3(x, y, 9)); };
/** Monte Pellegrino: szczyt poza kaflem na południu, na kaflu jego północne zbocze aż do Addaury */
export const pellegrino = (x: number, y: number) => { const d = Math.hypot(x - 18, y - 152) / 72; return d >= 1 ? 0 : Math.round(52 * Math.pow(1 - d, 1.25)); };

const TOWER: [number, number] = [65, 45], LIGHTHOUSE: [number, number] = [84, 9];

function build(w: World): CityActors {
  const { T, tag, set, get, B, strata, grass, palazzo, light, topZ, plot } = w;

  // morze i odległość od niego (BFS po 8 sąsiadach)
  const sea = new Uint8Array(N * N), dist = new Int16Array(N * N).fill(999), q: number[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!inLand(x + 0.5, y + 0.5)) { sea[y * N + x] = 1; dist[y * N + x] = 0; q.push(y * N + x); }
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % N, y = (q[k] / N) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const i = ny * N + nx; if (dist[i] > dist[q[k]] + 1) { dist[i] = dist[q[k]] + 1; q.push(i); }
    }
  }
  const D = (x: number, y: number) => dist[y * N + x];
  // od morza do lądu: plaża Mondello między borgo a Valdesi, niski skalisty brzeg Addaury, reszta to brzeg skalisty pod górami
  const beachZone = (x: number, y: number) => y >= 44 && y <= 78;
  const addauraZone = (x: number, y: number) => y >= 82;

  /* ---------- teren ---------- */
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    tag(0);
    if (sea[y * N + x]) {
      // płytka woda przy plaży jaśniejsza
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < N && ny < N && !sea[ny * N + nx]; });
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : h3(x, y, z) < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      continue;
    }
    const d = D(x, y), hg = cap(x, y, gallo(x, y)), hp = pellegrino(x, y), h = Math.max(hg, hp);
    let m: Mat;
    if (d <= 5 && beachZone(x, y) && !h) { tag(T['mondello-beach']); m = h3(x, y, 0) < 0.5 ? 'sand' : 'sand2'; }
    else if (d <= 2 && addauraZone(x, y)) { tag(T.addaura); m = h3(x, y, 0) < 0.5 ? 'siRock' : 'siRock2'; }
    else if (d <= 2) m = h3(x, y, 0) < 0.5 ? 'siRock' : 'siRock2';
    // lungomare: droga wzdłuż plaży i dalej do Addaury
    else if ((d === 6 || d === 7) && y >= 40 && !h) m = d === 6 ? 'kerb' : 'side1';
    else if ((d === 3 || d === 4) && addauraZone(x, y) && !h) { tag(T.addaura); m = d === 3 ? 'kerb' : 'side1'; }
    else if (Math.hypot(x - TOWER[0], y - TOWER[1]) < 6.5) m = (x + y) % 3 ? 'cobble' : 'paveL';
    else m = grass(x, y);
    set(x, y, 0, m);
    strata(x, y);
    if (h) {
      tag(hg >= hp ? T['capo-gallo'] : 0);
      for (let z = 1; z <= h; z++) {
        const k = h3(x, y, z), top = z === h;
        set(x, y, z, top && h < 26 ? (k < 0.45 ? 'scrub1' : k < 0.8 ? 'scrub2' : k < 0.86 ? 'broom' : 'siRock') : k < 0.5 ? 'siRock' : 'siRock2');
      }
    }
  }

  /* ---------- borgo z Torre della Tonnara na Piazza Mondello ---------- */
  // Wieża z 1455 r.: cylinder na ściętym stożku (skarpa), u góry wieniec na wspornikach (it.wikipedia: Mondello)
  {
    const [cx, cy] = TOWER;
    for (let z = 1; z <= 13; z++) {
      const r = z <= 3 ? 4.6 - z * 0.35 : z <= 11 ? 3.4 : 4.1;
      for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 5; x <= cx + 5; x++) {
        const dd = Math.hypot(x - cx, y - cy);
        if (dd > r) continue;
        if (z === 13 && dd < r - 1.2) continue;
        if (z === 13 && (Math.round(Math.atan2(y - cy, x - cx) * 4) & 1)) continue;
        set(x, y, z, z <= 3 ? 'siRock2' : z >= 11 ? 'stoneL' : (z === 9 && dd > r - 1 && (x === cx || y === cy)) ? 'slit' : 'siRock');
      }
    }
  }
  // niskie domy borgo za placem
  for (const [x0, y0, wl] of [[52, 34, 'palP'], [52, 41, 'palO'], [57, 30, 'palT1'], [58, 37, 'palT2'], [64, 30, 'palP'], [70, 34, 'palO']] as [number, number, string][]) {
    if (gallo(x0, y0) || gallo(x0 + 4, y0 + 4)) continue;
    palazzo({ x0, x1: x0 + 4, y0, y1: y0 + 4, h: 4, wall: wl, trim: 'trimW', shut: 'shutG', R: 2, chim: 0 });
  }

  /* ---------- plaża Mondello ---------- */
  tag(T['mondello-beach']);
  // Antico Stabilimento Balneare: budynek na palach w morzu, przy brzegu pomost (it.wikipedia: Mondello; OSM)
  {
    const X0 = 67, X1 = 72, Y0 = 52, Y1 = 63;
    for (let y = Y0; y <= Y1; y += 2) for (let x = X0; x <= X1; x += 5) B(x, x, y, y, -1, 1, 'wood2');
    B(X0, X1, Y0, Y1, 2, 2, 'stoneL');
    B(X0, X1, Y0, Y1, 3, 5, (x, y, z) => ((x === X0 || x === X1) && y % 3 === 0 && z === 4 ? 'winD' : y === Y0 || y === Y1 || x === X0 || x === X1 ? 'palT1' : 'palT2'));
    B(X0, X1, Y0, Y1, 6, 6, 'trimW');
    for (let x = 60; x < X0; x++) set(x, 57, 1, 'wood');
  }
  // parasole na piasku (bez postaci w wersji 1; bez lokali: tych źródła miejsca nie wymieniają)
  for (let y = 47; y <= 76; y += 4) for (let k = 0; k < 2; k++) {
    let x = 0; for (let xx = N - 1; xx > 0; xx--) if (!sea[y * N + xx]) { x = xx - 1 - k * 2; break; }
    if (D(x, y) > 5 || get(x, y, 1)) continue;
    B(x, x, y, y, 1, 2, 'wood');
    B(x - 1, x + 1, y - 1, y + 1, 3, 3, (xx, yy) => ((xx + yy) & 1 ? 'awnR' : 'awnW'));
  }

  /* ---------- wille Liberty przy nadmorskiej ulicy (it.wikipedia: Mondello) ---------- */
  tag(0);
  for (let y = 46; y <= 74; y += 7) {
    let sx = 0; for (let xx = N - 1; xx > 0; xx--) if (!sea[y * N + xx]) { sx = xx; break; }
    const x1 = sx - 9, x0 = x1 - 4;
    if (gallo(x0, y) || Math.hypot(x1 - TOWER[0], y - TOWER[1]) < 9) continue;
    palazzo({ x0, x1, y0: y, y1: y + 4, h: 5, wall: (y / 7) & 1 ? 'palT1' : 'palP', trim: 'trimW', shut: 'shutG', R: 2, chim: 0 });
    // drzewo w ogrodzie
    const px = x0 - 2, py = y + 2; set(px, py, 1, 'trunk'); B(px - 1, px + 1, py - 1, py + 1, 2, 3, (a, b2, z) => (z === 3 && a !== px && b2 !== py ? 0 : h3(a, b2, z) < 0.5 ? 'pine1' : 'pine2'));
  }

  /* ---------- „miasto-ogród”: wille w ogrodach na równinie za plażą (it.wikipedia: Mondello, początek XX w.) ---------- */
  for (let y = 22; y < 100; y += 11) for (let x = 6; x < 50; x += 11) {
    const vx = x + Math.round(h3(x, y, 1) * 3), vy = y + Math.round(h3(x, y, 2) * 3);
    let free = true;
    for (let yy = vy - 2; yy <= vy + 6 && free; yy++) for (let xx = vx - 2; xx <= vx + 6; xx++) if (xx >= N || yy >= N || topZ(xx, yy) > 0 || D(xx, yy) < 10) { free = false; break; }
    if (!free) continue;
    palazzo({ x0: vx, x1: vx + 4, y0: vy, y1: vy + 3, h: 4, wall: h3(x, y, 3) < 0.5 ? 'palT1' : 'palP', trim: 'trimW', shut: 'shutG', R: 2, chim: 0 });
    // drzewa w ogrodzie
    for (const [tx, ty] of [[vx - 1, vy + 5], [vx + 5, vy + 5]]) if (h3(tx, ty, 4) < 0.7) { set(tx, ty, 1, 'trunk'); B(tx - 1, tx + 1, ty - 1, ty + 1, 2, 3, (a, b2, z) => (z === 3 && (a !== tx && b2 !== ty) ? 0 : h3(a, b2, z) < 0.5 ? 'pine1' : 'pine2')); }
  }

  /* ---------- Addaura: kilka domów przy nadmorskiej drodze pod Pellegrino ---------- */
  tag(T.addaura);
  for (const y of [92, 101, 110]) {
    let sx = 0; for (let xx = N - 1; xx > 0; xx--) if (!sea[y * N + xx]) { sx = xx; break; }
    const x1 = sx - 6, x0 = x1 - 3, g = Math.max(topZ(x0, y), topZ(x1, y + 3), 0);
    if (g > 0) continue;
    palazzo({ x0, x1, y0: y, y1: y + 3, h: 4, wall: 'palO', trim: 'trimW', shut: 'shutB', R: 2, chim: 0 });
  }

  /* ---------- latarnia na Capo Gallo (OSM: Faro di Capo Gallo) ---------- */
  tag(T['capo-gallo']);
  {
    const [lx, ly] = LIGHTHOUSE, g = topZ(lx, ly);
    B(lx - 2, lx + 1, ly - 1, ly + 1, g + 1, g + 2, 'mar1');
    B(lx, lx, ly, ly, g + 3, g + 5, 'mar1');
    set(lx, ly, g + 6, 'lantL');
    light({ x: lx + 0.5, y: ly + 0.5, z: g + 6, r: 20, c: [1, 0.96, 0.88], p: 0.9 });
  }
  tag(0);
  backPlots(w);
  return {};
}

/** Tylne działki (kierunek, nie odległość); wspólne dla wersji 1 i wariantu z danych OSM (mondello-osm.ts). */
export function backPlots(w: World) {
  const { T, tag, set, B, grass, plot } = w;

  /* ---------- działka (1, 0): Barcarello i Sferracavallo, za cyplem na północny zachód ---------- */
  // Lokalnie jak w kaflu: północ w prawo. Morze z tyłu po prawej (zatoka Sferracavallo otwarta na północ), wioska po lewej,
  // mały port pośrodku, a Barcarello to skalisty brzeg pod zachodnim zboczem cypla (prawy przód). OSM: Porto di Sferracavallo,
  // Punta di Barcarello. Źródło: it.wikipedia (Sferracavallo): wioska rybacka, brzeg skalisty, Baia del Corallo ze skałami.
  const sSea = (x: number, y: number) => x - y > 4 + Math.round(2 * Math.sin(y * 0.7));
  plot(1, 0, T.sferracavallo, (x, y) => (sSea(x, y) ? 'sea1' : (x + y) % 5 === 0 ? 'side1' : grass(x, y)), () => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      if (sSea(x, y)) { set(x, y, 0, 0); set(x, y, -1, h3(x, y, 5) < 0.5 ? 'sea1' : 'sea3'); continue; }
      const shore = sSea(x + 1, y) || sSea(x, y - 1) || sSea(x + 1, y - 1);
      const east = x + y > 46;
      if (east) {
        // Barcarello: skały schodzące do wody, z tyłu zbocze cypla
        tag(T.barcarello);
        const hill = Math.min(5, Math.max(0, Math.round((x + y - 56) * 0.35)));
        set(x, y, 0, shore || h3(x, y, 0) < 0.6 ? 'siRock' : 'siRock2');
        for (let z = 1; z <= hill; z++) set(x, y, z, z === hill && h3(x, y, z) < 0.6 ? 'scrub1' : 'siRock2');
        tag(T.sferracavallo);
      } else if (shore) set(x, y, 0, 'siRock2');
    }
    // port: falochron w morze i łodzie za nim. Opis Barcarello w danych mówi o małym porcie, więc port ma jego tag (OSM: Porto di Sferracavallo przy Via Barcarello)
    tag(T.barcarello);
    for (let i = 0; i < 9; i++) B(20 + i, 21 + i, 12 - i, 12 - i, 0, 1, 'siRock2');
    for (const [bx, by, c] of [[22, 15, 'boatB'], [25, 13, 'boatR'], [27, 18, 'boatW'], [30, 14, 'boatG']] as [number, number, string][]) {
      if (!sSea(bx, by)) continue;
      for (let i = 0; i < 4; i++) set(bx + i, by - i, 0, i === 0 || i === 3 ? 'boatW' : c);
    }
    tag(T.sferracavallo);
    // domy wioski
    for (let y = 6; y < 38; y += 7) for (let x = 2; x < 26; x += 7) {
      if (sSea(x + 6, y) || x + y > 40) continue;
      const hh = 3 + (h3(x, y, 1) < 0.5 ? 1 : 0);
      B(x, x + 4, y, y + 4, 1, hh, (xx, yy, z) => (z === 2 && (xx + yy) % 3 === 0 ? 'winD' : (x + y) % 2 ? 'palP' : 'palT1'));
      B(x, x + 4, y, y + 4, hh + 1, hh + 1, (x + y) % 3 ? 'terra' : 'terra2');
    }
  });

  /* ---------- działka (0, 0): Isola delle Femmine, na zachód ---------- */
  // Niskie miasteczko rybackie na skalistym brzegu, ok. 300 m od brzegu wysepka z ruiną wieży strażniczej
  // (it.wikipedia: Isola delle Femmine; OSM: wysepka i rezerwat). Morze z tyłu po prawej (na północ).
  const iSea = (x: number, y: number) => x - y > 2 + Math.round(1.5 * Math.sin(x * 0.5));
  plot(0, 0, T['isola-delle-femmine'], (x, y) => (iSea(x, y) ? 'sea1' : (x % 6 === 0 || y % 6 === 0) ? 'side1' : grass(x, y)), () => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
      if (iSea(x, y)) {
        const di = Math.hypot(x - 31, y - 7);
        set(x, y, 0, 0);
        if (di < 5.5) {
          // wysepka: niska skała porośnięta zaroślami
          const hh = Math.max(0, Math.round(3 - di * 0.6));
          set(x, y, 0, di > 4.5 ? 'siRock2' : 'siRock');
          for (let z = 1; z <= hh; z++) set(x, y, z, z === hh && h3(x, y, z) < 0.7 ? 'scrub2' : 'siRock');
        } else set(x, y, -1, h3(x, y, 5) < 0.5 ? 'sea1' : 'sea3');
        continue;
      }
      if (iSea(x + 1, y) || iSea(x, y - 1)) set(x, y, 0, 'siRock2');
    }
    // ruina wieży: kwadratowy kikut o nierównej koronie
    const g = 3;
    for (let y = 6; y <= 8; y++) for (let x = 30; x <= 32; x++) {
      const top = g + 3 + Math.round(h3(x, y, 7) * 3);
      for (let z = g + 1; z <= top; z++) if (x !== 31 || y !== 7 || z > top - 1) set(x, y, z, h3(x, y, z) < 0.5 ? 'siRock2' : 'stoneL');
    }
    // miasteczko: niskie domy w kwartałach między ulicami
    for (let y = 1; y < 40; y += 6) for (let x = 1; x < 40; x += 6) {
      if (iSea(x + 6, y) || iSea(x + 6, y - 1)) continue;
      const hh = 2 + Math.round(h3(x, y, 2) * 2);
      B(x, x + 4, y, y + 4, 1, hh, (xx, yy, z) => (z === 2 && (xx + yy) % 3 === 0 ? 'winD' : h3(x, y, 4) < 0.5 ? 'palP' : 'stoneL'));
      B(x, x + 4, y, y + 4, hh + 1, hh + 1, h3(x, y, 6) < 0.6 ? 'terra' : 'stoneL');
    }
    // łodzie rybackie przy brzegu
    for (const [bx, by, c] of [[14, 8, 'boatB'], [20, 13, 'boatR'], [26, 19, 'boatG']] as [number, number, string][]) {
      if (!iSea(bx, by)) continue;
      for (let i = 0; i < 4; i++) set(bx + i, by - i, 0, i === 0 || i === 3 ? 'boatW' : c);
    }
  });
}

export const mondello: AreaBoard = {
  id: 'mondello',
  area: 'mondello-capo-gallo',
  spots: ['mondello-beach', 'addaura', 'capo-gallo', 'barcarello', 'sferracavallo', 'isola-delle-femmine'],
  alt: 'Isometric model of the bay of Mondello seen from the sea: a curved sandy beach with a bathing house on piles and a round watchtower on the square of the old village, Monte Gallo and the Capo Gallo headland with its lighthouse on the right, the slope of Monte Pellegrino and the low rocky shore of Addaura on the left. Behind the headland, the harbour and rocks of Sferracavallo and Barcarello, and further west the town of Isola delle Femmine with its islet.',
  north: [1, -1],
  build,
};
