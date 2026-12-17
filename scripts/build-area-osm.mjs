// Rasteryzuje dane OpenStreetMap do siatki planszy okolicy (warstwa Places, docs/PLAN-MIEJSCA.md): linia brzegowa,
// pokrycie terenu, główne drogi i liczba budynków na pole. Wynik to statyczny plik w repo
// (src/explainers/areas/boards/data/<plansza>.osm.json), który czyta plik planszy; ręcznie stawiane budowle leżą na nim.
// Projekcja geo → voxel jest stała dla planszy (origin, at, scale, north), więc rozbudowa modelu to większa siatka.
// Użycie: npm run area:osm [-- <plansza>] [--refresh]   (odpowiedź Overpass leży w .geo-cache)
// Dane © OpenStreetMap contributors, ODbL 1.0.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, '.geo-cache');
const outDir = join(root, 'src', 'explainers', 'areas', 'boards', 'data');

/** origin: [lat, lon] punktu, który trafia w pole `at`; scale: voxele na km; north: kierunek północy na siatce; nx, ny: wymiary siatki
 *  x0, y0: pole projekcji w rogu siatki. Projekcja się nie zmienia, gdy siatka rośnie: nowe klocki dostają tylko inne x0, y0, nx, ny,
 *  więc pola wpisane w plikach plansz zostają ważne (Mondello: od Capo Gallo po Arenellę, z całym Monte Pellegrino).
 *  check: punkty kontrolne (nazwa, lat, lon → oczekiwane pole) do samokontroli projekcji; dla `mondello` przepisane z nagłówka
 *  usuniętej planszy v1 (boards/mondello.ts). points: budowle stawiane ręcznie. */
const AREAS = {
  // Same wysokości dla planszy mondello-monti (rzeźba Monte Gallo i Monte Pellegrino): projekcja jak `mondello`, siatka sięga
  // 24 pola dalej na północ, żeby objąć całe Monte Gallo z tylną ścianą nad Barcarello. Tryb `eleOnly`: bez zapytania do Overpass,
  // w pliku tylko projekcja i pole `ele` (morze ma 0). `ways`: drogi z OSM pobierane po numerach (serpentyna Via Grotte Partanna
  // na Pizzo Sella z odnogami i drogi osiedla wyżej), zapisywane w polu `paths` jako łamane w polach projekcji.
  'mondello-monti': {
    origin: [38.2015, 13.3273], at: [60.5, 60.6], scale: 22, north: [1, -1], x0: -24, y0: -24, nx: 144, ny: 256, eleOnly: true,
    ways: [54171678, 54171680, 54171682, 54171683, 54171684, 54171691, 318116970, 318116971, 318116972, 318116974, 318116975, 318116976, 318116977, 318116978, 318116979, 318116980, 1447088101],
    check: [], points: {},
  },
  // Kafel zachodu planszy mondello-monti: zatoka Sferracavallo od portu (mola z OSM) po Punta di Barcarello pod zachodnim
  // zboczem Capo Gallo. Wzór układu dla kafla „na wesoło” (brzeg, mola, główne ulice, gdzie stoi zabudowa); 80 voxeli na km,
  // czyli geografia ściśnięta względem borgo Mondello (ok. 115), a domy i postacie na planszy tej samej wielkości co tam.
  // `lines`: ulice zapisane też jako łamane (pole `streets`), bo przy tej skali rastrowane pasy dróg zlewają się w plamy.
  sferracavallo: {
    origin: [38.2003574, 13.2754514], at: [16, 44], scale: 80, north: [1, -1], x0: 0, y0: 0, nx: 134, ny: 103, detail: true, lines: true,
    check: [],
    points: { barcarello: [38.2112446, 13.2812358], porto: [38.2006, 13.2751], centro: [38.198467, 13.2771519] },
  },
  // Zbliżenie: borgo Mondello z portem, placem i wieżą, północna część plaży i Antico Stabilimento Balneare.
  // 400 voxeli na km (pole to 2,5 m), tryb `detail`: obrysy budynków, wszystkie ulice, mola i drzewa zamiast liczby budynków na pole.
  'mondello-borgo': {
    origin: [38.2051, 13.3268], at: [145, 145], scale: 400, north: [1, -1], x0: 0, y0: 0, nx: 260, ny: 260, detail: true,
    check: [],
    points: { tower: [38.2076, 13.3264], stabilimento: [38.2026, 13.3272] },
  },
  // Pas willi za borgo na planszy mondello-monti (krok 12): ulice dzielnicy willi między plażą a Partanną, od portu po Valdesi.
  // Projekcja jak `mondello`, ale 131 voxeli na km, żeby odcinek od wieży na placu do Valdesi miał tyle pól, ile plaża kafla
  // borgo (155). Tryb `slim`: w pliku tylko ulice jako łamane (`streets`) i brzeg w każdym wierszu (`shore`), bez rastrów.
  'mondello-ville': {
    origin: [38.2015, 13.3273], at: [360.3, 360.9], scale: 131, north: [1, -1], x0: 170, y0: 290, nx: 290, ny: 260, detail: true, lines: true, slim: true,
    check: [['Piazza Mondello', 38.2076, 13.3264, 416, 291], ['Valdesi', 38.1962, 13.3310, 336, 445]],
    points: { tower: [38.2076, 13.3264], stabilimento: [38.2026, 13.3272], valdesi: [38.1962, 13.3310] },
  },
  mondello: {
    origin: [38.2015, 13.3273], at: [60.5, 60.6], scale: 22, north: [1, -1], x0: -24, y0: 0, nx: 144, ny: 232,
    check: [
      ['Piazza Mondello', 38.2076, 13.3264, 69, 48], ['Antico Stabilimento Balneare', 38.2026, 13.3272, 62, 58],
      ['Valdesi', 38.1962, 13.3310, 56, 74], ['Faro di Capo Gallo', 38.2235, 13.3166, 84, 8], ['Addaura', 38.189, 13.3514, 71, 115],
    ],
    points: {
      tower: [38.2076, 13.3264], stabilimento: [38.2026, 13.3272], lighthouse: [38.2235, 13.3166],
      // Monte Pellegrino (OSM, 8 grudnia 2026): sanktuarium, zamek i wejścia do jaskiń
      santuario: [38.1680065, 13.3518476], utveggio: [38.1519945, 13.3555436],
      caveAddaura: [38.1867985, 13.3513591], caveCaprara: [38.1868237, 13.3523053], cavePerciata: [38.18656, 13.353935],
      caveNiscemi: [38.1653373, 13.3439094], caveCondannato: [38.1519398, 13.3613865], caveRegina: [38.1462911, 13.3715424],
    },
  },
};

const args = process.argv.slice(2), refresh = args.includes('--refresh');
const id = args.find((a) => !a.startsWith('--')) ?? 'mondello';
const A = AREAS[id];
if (!A) throw new Error(`Nie ma planszy ${id}. Znane: ${Object.keys(AREAS).join(', ')}`);

/* ---------- projekcja ---------- */
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((A.origin[0] * Math.PI) / 180);
const nl = Math.hypot(...A.north), nv = [A.north[0] / nl, A.north[1] / nl], ev = [-nv[1], nv[0]];
/** (km na wschód, km na północ) → przesunięcie na siatce */
const vec = (dE, dN) => [A.scale * (dN * nv[0] + dE * ev[0]), A.scale * (dN * nv[1] + dE * ev[1])];
/** pole siatki (liczone od jej rogu, czyli pole projekcji minus x0, y0) */
const AT = [A.at[0] - A.x0, A.at[1] - A.y0];
const proj = (lat, lon) => { const [dx, dy] = vec((lon - A.origin[1]) * KM_LON, (lat - A.origin[0]) * KM_LAT); return [AT[0] + dx, AT[1] + dy]; };
const unproj = (x, y) => {
  const u = (x - AT[0]) / A.scale, v = (y - AT[1]) / A.scale;
  const dN = u * nv[0] + v * nv[1], dE = u * ev[0] + v * ev[1];
  return [A.origin[0] + dN / KM_LAT, A.origin[1] + dE / KM_LON];
};
const NX = A.nx, NY = A.ny;
const corners = [[0, 0], [NX, 0], [0, NY], [NX, NY]].map(([x, y]) => unproj(x, y));
const pad = 0.003;
const bbox = [Math.min(...corners.map((c) => c[0])) - pad, Math.min(...corners.map((c) => c[1])) - pad, Math.max(...corners.map((c) => c[0])) + pad, Math.max(...corners.map((c) => c[1])) + pad].map((v) => +v.toFixed(4));

/* ---------- pobranie ---------- */
const NATURAL = 'beach|sand|wood|scrub|heath|grassland|bare_rock|scree|shingle';
const bb = `(${bbox.join(',')})`;
const query = A.ways ? `[out:json][timeout:60];way(id:${A.ways.join(',')});out geom;` : `[out:json][timeout:120];
(way["natural"="coastline"]${bb};
 way["natural"~"^(${NATURAL})$"]${bb}; relation["natural"~"^(${NATURAL})$"]${bb};
 way["landuse"]${bb}; relation["landuse"]${bb};
 way["leisure"~"^(park|garden|nature_reserve)$"]${bb};
 way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]${bb};
 way["highway"]["name"="Salita Santa Rosalia"]${bb};
 node["natural"="peak"]${bb};
${A.detail ? ` way["building"]${bb}; relation["building"]${bb};
 way["highway"]${bb};
 way["man_made"~"^(pier|breakwater|groyne)$"]${bb};
 way["leisure"~"^(pitch|swimming_pool)$"]${bb};
 node["natural"="tree"]${bb};
);out geom;` : `);out geom;
way["building"]${bb};out center qt;`}`;
mkdirSync(cache, { recursive: true });
const cacheFile = join(cache, `area-${id}.json`);
if ((!A.eleOnly || A.ways) && (refresh || !existsSync(cacheFile))) {
  console.log(`Pobieram OSM dla ${id}, bbox ${bbox.join(', ')}…`);
  // serwer bywa zajęty (429, 502, 504): próby z rosnącą przerwą, do ok. 10 minut
  let body = '', err = '';
  for (let tries = 0; tries < 12 && !body; tries++) {
    const host = 'overpass-api.de';
    try {
      const res = await fetch(`https://${host}/api/interpreter`, {
        method: 'POST', body: new URLSearchParams({ data: query }),
        headers: { 'User-Agent': 'area-board-build-script/1.0' },
      });
      const text = await res.text();
      // serwer potrafi odpowiedzieć 200 ze stroną błędu: do pamięci podręcznej trafia tylko poprawny JSON z elementami
      if (res.ok && text.startsWith('{') && JSON.parse(text).elements?.length) body = text;
      else err = `${host}: HTTP ${res.status}`;
    } catch (e) { err = `${host}: ${e.message}`; }
    if (!body) { console.log(`  ${err}, ponawiam…`); await new Promise((r) => setTimeout(r, Math.min(60, 10 * 2 ** tries) * 1000)); }
  }
  if (!body) throw new Error(`Overpass nie odpowiada (${err})`);
  writeFileSync(cacheFile, body);
}
const osm = A.eleOnly && !A.ways ? { elements: [] } : JSON.parse(readFileSync(cacheFile, 'utf8'));
const els = osm.elements;
const line = (geom) => geom.map((p) => proj(p.lat, p.lon));

/* ---------- ląd i morze z linii brzegowej ---------- */
// Linia brzegowa w OSM ma ląd po lewej stronie kierunku linii. Na siatce S razy gęstszej rysujemy ją jako barierę,
// dzielimy resztę na spójne obszary i każdy obszar głosuje: próbki po lewej stronie odcinków to ląd, po prawej morze.
const S = 4, GX = NX * S, GY = NY * S;
const barrier = new Uint8Array(GX * GY);
const coast = els.filter((e) => e.type === 'way' && e.tags?.natural === 'coastline').map((e) => line(e.geometry).map(([x, y]) => [x * S, y * S]));
const inG = (x, y) => x >= 0 && y >= 0 && x < GX && y < GY;
for (const l of coast) for (let i = 1; i < l.length; i++) {
  const [ax, ay] = l[i - 1], [bx, by] = l[i], steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
  for (let k = 0; k <= steps; k++) { const x = Math.floor(ax + ((bx - ax) * k) / steps), y = Math.floor(ay + ((by - ay) * k) / steps); if (inG(x, y)) barrier[y * GX + x] = 1; }
}
// próbkowanie co pół pola daje barierę 8-spójną, a zalewanie 4-spójne przez nią nie przechodzi
const comp = new Int32Array(GX * GY).fill(-1); let nc = 0;
for (let s = 0; s < GX * GY; s++) {
  if (barrier[s] || comp[s] >= 0) continue;
  const q = [s]; comp[s] = nc;
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % GX, y = (q[k] / GX) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!inG(nx, ny)) continue; const i = ny * GX + nx; if (!barrier[i] && comp[i] < 0) { comp[i] = nc; q.push(i); } }
  }
  nc++;
}
const votes = new Int32Array(nc);
// lewa strona w terenie: dla kierunku (dE, dN) to (-dN, dE); odwracamy projekcję odcinka, żeby dostać kierunek w terenie
for (const l of coast) for (let i = 1; i < l.length; i++) {
  const [ax, ay] = l[i - 1], [bx, by] = l[i], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
  if (len < 1e-6) continue;
  const dN = dx * nv[0] + dy * nv[1], dE = dx * ev[0] + dy * ev[1];
  const [lx, ly] = vec(-dN, dE), ll = Math.hypot(lx, ly), ux = (lx / ll) * 1.6, uy = (ly / ll) * 1.6;
  const steps = Math.max(1, Math.ceil(len));
  for (let k = 0; k <= steps; k++) {
    const px = ax + (dx * k) / steps, py = ay + (dy * k) / steps;
    for (const sg of [1, -1]) { const x = Math.floor(px + ux * sg), y = Math.floor(py + uy * sg); if (inG(x, y) && comp[y * GX + x] >= 0) votes[comp[y * GX + x]] += sg; }
  }
}
const fine = new Uint8Array(GX * GY);
for (let i = 0; i < GX * GY; i++) fine[i] = comp[i] >= 0 && votes[comp[i]] >= 0 ? 1 : 0;
// pola bariery: jak większość sąsiadów
for (let i = 0; i < GX * GY; i++) {
  if (!barrier[i]) continue;
  const x = i % GX, y = (i / GX) | 0; let land = 0, sea = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (!inG(nx, ny) || barrier[ny * GX + nx]) continue; if (fine[ny * GX + nx]) land++; else sea++; }
  fine[i] = land >= sea ? 1 : 0;
}
const land = new Uint8Array(NX * NY);
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
  let c = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) c += fine[(y * S + j) * GX + x * S + i];
  land[y * NX + x] = c * 2 >= S * S ? 1 : 0;
}

/* ---------- pokrycie terenu ---------- */
// znak pola: ~ morze, . ląd bez danych, u zabudowa, f uprawy, p park lub ogród, c zarośla i murawy, w las, r goła skała, s plaża
const CLASS = (t) => {
  const n = t.natural, l = t.landuse, le = t.leisure;
  if (n === 'beach' || n === 'sand' || n === 'shingle') return 's';
  if (n === 'bare_rock' || n === 'scree') return 'r';
  if (n === 'wood' || l === 'forest') return 'w';
  if (n === 'scrub' || n === 'heath' || n === 'grassland' || l === 'meadow' || l === 'grass') return 'c';
  if (le === 'park' || le === 'garden' || l === 'recreation_ground' || l === 'village_green') return 'p';
  if (l === 'farmland' || l === 'orchard' || l === 'vineyard' || l === 'allotments' || l === 'greenhouse_horticulture') return 'f';
  if (l === 'residential' || l === 'commercial' || l === 'retail' || l === 'industrial' || l === 'construction') return 'u';
  return '';
};
const ORDER = 'ufpcwrs';
/** zamknięte pierścienie z odcinków relacji (sklejane końcami) */
function rings(parts) {
  const out = [], open = parts.map((p) => p.slice());
  while (open.length) {
    let r = open.pop(), grew = true;
    const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
    while (!same(r[0], r[r.length - 1]) && grew) {
      grew = false;
      for (let i = 0; i < open.length; i++) {
        const p = open[i];
        if (same(p[0], r[r.length - 1])) r = r.concat(p.slice(1));
        else if (same(p[p.length - 1], r[r.length - 1])) r = r.concat(p.slice().reverse().slice(1));
        else continue;
        open.splice(i, 1); grew = true; break;
      }
    }
    if (r.length >= 4 && same(r[0], r[r.length - 1])) out.push(r);
  }
  return out;
}
const polys = [];
for (const e of els) {
  if (!e.tags) continue;
  const c = CLASS(e.tags); if (!c) continue;
  if (e.type === 'way' && e.geometry) {
    const g = e.geometry; if (g.length < 4 || g[0].lat !== g[g.length - 1].lat || g[0].lon !== g[g.length - 1].lon) continue;
    polys.push({ c, outer: [line(g)], inner: [] });
  } else if (e.type === 'relation') {
    const part = (role) => e.members.filter((m) => m.type === 'way' && m.geometry && (m.role || 'outer') === role).map((m) => m.geometry.map((p) => [p.lat, p.lon]));
    const toGrid = (r) => r.map(([la, lo]) => proj(la, lo));
    polys.push({ c, outer: rings(part('outer')).map(toGrid), inner: rings(part('inner')).map(toGrid) });
  }
}
const inRing = (r, x, y) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; }
  return c;
};
const cover = new Array(NX * NY).fill('.');
polys.sort((a, b) => ORDER.indexOf(a.c) - ORDER.indexOf(b.c));
for (const p of polys) for (const r of p.outer) {
  const x0 = Math.max(0, Math.floor(Math.min(...r.map((q) => q[0])))), x1 = Math.min(NX - 1, Math.ceil(Math.max(...r.map((q) => q[0]))));
  const y0 = Math.max(0, Math.floor(Math.min(...r.map((q) => q[1])))), y1 = Math.min(NY - 1, Math.ceil(Math.max(...r.map((q) => q[1]))));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (inRing(r, x + 0.5, y + 0.5) && !p.inner.some((h) => inRing(h, x + 0.5, y + 0.5))) cover[y * NX + x] = p.c;
  }
}
for (let i = 0; i < NX * NY; i++) if (!land[i]) cover[i] = '~';

/* ---------- drogi i budynki ---------- */
const RANK = { tertiary: 1, secondary: 2, primary: 3, trunk: 3, motorway: 3 };
const roads = new Uint8Array(NX * NY);
for (const e of els) {
  if (e.type !== 'way' || !e.tags?.highway || !e.geometry || e.tags.tunnel === 'yes') continue;
  // 4: stara droga pielgrzymów na Monte Pellegrino (ścieżka)
  const rk = e.tags.name === 'Salita Santa Rosalia' ? 4 : RANK[e.tags.highway]; if (!rk) continue;
  const l = line(e.geometry);
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1], [bx, by] = l[i], steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 3));
    for (let k = 0; k <= steps; k++) { const x = Math.floor(ax + ((bx - ax) * k) / steps), y = Math.floor(ay + ((by - ay) * k) / steps); if (x >= 0 && y >= 0 && x < NX && y < NY && land[y * NX + x] && roads[y * NX + x] !== 4) roads[y * NX + x] = rk === 4 ? 4 : Math.max(roads[y * NX + x], rk); }
  }
}
const built = new Uint8Array(NX * NY); let nb = 0;
for (const e of els) {
  if (e.type !== 'way' || !e.tags?.building || !e.center) continue;
  const [x, y] = proj(e.center.lat, e.center.lon).map(Math.floor);
  if (x >= 0 && y >= 0 && x < NX && y < NY) { built[y * NX + x] = Math.min(9, built[y * NX + x] + 1); nb++; }
}

/* ---------- tryb szczegółowy: obrysy budynków, ulice z szerokością, mola, drzewa ---------- */
const bld = new Uint16Array(NX * NY), lev = new Uint8Array(NX * NY), named = {}, trees = [];
const CLS = { motorway: 3, trunk: 3, primary: 3, secondary: 3, tertiary: 3, residential: 2, unclassified: 2, living_street: 2, service: 2, pedestrian: 1, footway: 1, path: 1, steps: 1, cycleway: 1, track: 1 };
if (A.detail) {
  const fill = (r, f) => {
    const x0 = Math.max(0, Math.floor(Math.min(...r.map((q) => q[0])))), x1 = Math.min(NX - 1, Math.ceil(Math.max(...r.map((q) => q[0]))));
    const y0 = Math.max(0, Math.floor(Math.min(...r.map((q) => q[1])))), y1 = Math.min(NY - 1, Math.ceil(Math.max(...r.map((q) => q[1]))));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inRing(r, x + 0.5, y + 0.5)) f(y * NX + x);
  };
  const disc = (l, rad, f) => {
    for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], [bx, by] = l[i], steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
      for (let k = 0; k <= steps; k++) {
        const px = ax + ((bx - ax) * k) / steps, py = ay + ((by - ay) * k) / steps;
        for (let y = Math.floor(py - rad); y <= Math.ceil(py + rad); y++) for (let x = Math.floor(px - rad); x <= Math.ceil(px + rad); x++) if (x >= 0 && y >= 0 && x < NX && y < NY && Math.hypot(x + 0.5 - px, y + 0.5 - py) <= rad) f(y * NX + x);
      }
    }
  };
  const closed = (g) => g.length >= 4 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon;
  // ulice: 3 główna, 2 zwykła, 1 piesza (deptak, ścieżka, schody); place piesze jako wielokąty
  roads.fill(0);
  // szerokości dobrane dla 400 voxeli na km; w mniejszej skali węższe, ale co najmniej pół pola
  const RAD = [0, 0.7, 1.2, 1.7].map((r) => Math.max(0.5, (r * Math.min(400, A.scale)) / 400));
  for (const e of els) {
    if (e.type !== 'way' || !e.geometry || !e.tags?.highway || e.tags.tunnel === 'yes') continue;
    const c = CLS[e.tags.highway]; if (!c) continue;
    const put = (i) => { if (land[i] && roads[i] < c) roads[i] = c; };
    if (e.tags.area === 'yes' && closed(e.geometry)) fill(line(e.geometry), put); else disc(line(e.geometry), RAD[c], put);
  }
  // mola i falochrony: pole „m” także na morzu
  for (const e of els) {
    if (e.type !== 'way' || !e.geometry || !e.tags?.man_made) continue;
    const put = (i) => { cover[i] = 'm'; };
    if (closed(e.geometry)) fill(line(e.geometry), put); else disc(line(e.geometry), 0.9, put);
  }
  // budynki: numer budynku na pole (większe najpierw, żeby małe nie zginęły pod dużymi) i liczba kondygnacji
  const bs = [];
  for (const e of els) {
    if (!e.tags?.building) continue;
    const rs = e.type === 'way' && e.geometry && closed(e.geometry) ? [line(e.geometry)]
      : e.type === 'relation' ? rings(e.members.filter((m) => m.type === 'way' && m.geometry && (m.role || 'outer') === 'outer').map((m) => m.geometry.map((p) => [p.lat, p.lon]))).map((r) => r.map(([la, lo]) => proj(la, lo))) : [];
    if (!rs.length) continue;
    const area = rs.reduce((a, r) => a + Math.abs(r.reduce((t, q, i) => t + q[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * q[1], 0)) / 2, 0);
    const small = /^(garage|garages|shed|hut|roof|kiosk|carport|service)$/.test(e.tags.building);
    bs.push({ rs, area, name: e.tags.name, levels: Math.max(1, Math.min(9, Math.round(+e.tags['building:levels'] || (+e.tags.height || 0) / 3 || (small ? 1 : 2)))) });
  }
  bs.sort((a, b) => b.area - a.area);
  bs.forEach((b, k) => {
    const n = (k % 1295) + 1; let cells = 0;
    for (const r of b.rs) fill(r, (i) => { bld[i] = n; lev[i] = b.levels; roads[i] = 0; cells++; });
    if (b.name && cells) named[b.name] = n;
  });
  for (const e of els) if (e.type === 'node' && e.tags?.natural === 'tree') { const [x, y] = proj(e.lat, e.lon).map(Math.floor); if (x >= 0 && y >= 0 && x < NX && y < NY) trees.push([x + A.x0, y + A.y0]); }
  console.log(`Tryb szczegółowy: budynki ${bs.length}, z nazwą ${Object.keys(named).length}, drzewa ${trees.length}.`);
}

const peaks = els.filter((e) => e.type === 'node' && e.tags?.natural === 'peak' && e.tags.ele).map((e) => {
  const [x, y] = proj(e.lat, e.lon);
  return { name: e.tags.name ?? '', ele: +e.tags.ele, x: +(x + A.x0).toFixed(1), y: +(y + A.y0).toFixed(1) };
}).filter((p) => p.x >= A.x0 && p.y >= A.y0 && p.x < A.x0 + NX && p.y < A.y0 + NY);


/* ---------- wysokości (model terenu) ---------- */
// Kafle „terrarium” (Mapzen/Tilezen Terrain Tiles na AWS Open Data): wysokość w metrach = R * 256 + G + B / 256 - 32768.
// Wzór sprawdzamy niżej na szczytach z OSM (znacznik ele). Źródła i wymagane podpisy: tilezen/joerd, docs/attribution.md
// (dla Europy m.in. EU-DEM z danych Copernicus i SRTM z USGS).
const { inflateSync } = await import('node:zlib');
function png(buf) {
  let o = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || (ct !== 2 && ct !== 6)) throw new Error('DEM: nieobsługiwany PNG'); }
    if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), st = w * bpp, px = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let i = 0; i < st; i++) {
      const v = raw[y * (st + 1) + 1 + i], a = i >= bpp ? px[y * st + i - bpp] : 0, b = y ? px[(y - 1) * st + i] : 0, c = y && i >= bpp ? px[(y - 1) * st + i - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      px[y * st + i] = (v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
  }
  return { w, bpp, px };
}
const Z = 12, tiles = new Map();
const mercX = (lon) => ((lon + 180) / 360) * 2 ** Z, mercY = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** Z;
for (let ty = Math.floor(mercY(bbox[2])); ty <= Math.floor(mercY(bbox[0])); ty++) for (let tx = Math.floor(mercX(bbox[1])); tx <= Math.floor(mercX(bbox[3])); tx++) {
  const f = join(cache, `terrarium-${Z}-${tx}-${ty}.png`);
  if (refresh || !existsSync(f)) {
    const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`);
    if (!res.ok) throw new Error(`DEM: HTTP ${res.status} dla kafla ${tx}/${ty}`);
    writeFileSync(f, Buffer.from(await res.arrayBuffer()));
  }
  tiles.set(`${tx}/${ty}`, png(readFileSync(f)));
}
const demPx = (gx, gy) => {
  const t = tiles.get(`${Math.floor(gx / 256)}/${Math.floor(gy / 256)}`); if (!t) return 0;
  const i = ((gy % 256) * t.w + (gx % 256)) * t.bpp;
  return t.px[i] * 256 + t.px[i + 1] + t.px[i + 2] / 256 - 32768;
};
/** wysokość w metrach, interpolacja dwuliniowa */
const eleAt = (lat, lon) => {
  const fx = mercX(lon) * 256 - 0.5, fy = mercY(lat) * 256 - 0.5, x = Math.floor(fx), y = Math.floor(fy), a = fx - x, b = fy - y;
  return demPx(x, y) * (1 - a) * (1 - b) + demPx(x + 1, y) * a * (1 - b) + demPx(x, y + 1) * (1 - a) * b + demPx(x + 1, y + 1) * a * b;
};
const ele = new Uint16Array(NX * NY);
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (land[y * NX + x]) ele[y * NX + x] = Math.max(0, Math.min(1295, Math.round(eleAt(...unproj(x + 0.5, y + 0.5)))));

/* ---------- zapis i raport ---------- */
const rows = (f) => Array.from({ length: NY }, (_, y) => Array.from({ length: NX }, (_, x) => f(y * NX + x)).join(''));
const points = Object.fromEntries(Object.entries(A.points).map(([k, [la, lo]]) => [k, proj(la, lo).map((v, i) => Math.round(v) + (i ? A.y0 : A.x0))]));
const shore = Array.from({ length: NY }, (_, y) => { let x = NX - 1; while (x > 0 && !land[y * NX + x]) x--; return x + 1 + A.x0; });
const out = A.slim ? {
  attribution: 'Data © OpenStreetMap contributors, ODbL 1.0',
  fetched: (osm.osm3s?.timestamp_osm_base ?? '').slice(0, 10),
  proj: { origin: A.origin, at: A.at, scale: A.scale, north: A.north, x0: A.x0, y0: A.y0, nx: NX, ny: NY },
  bbox, points,
  // pierwsze pole morza w wierszu (po ostatnim polu lądu od strony morza), w polach projekcji
  shore,
  // tylko ulice (klasy 3 i 2, bez dojazdów `service`), punkty łamanych zaokrąglone do pola
  streets: els.filter((e) => e.type === 'way' && e.geometry && e.tags?.highway && e.tags.tunnel !== 'yes' && CLS[e.tags.highway] >= 2 && e.tags.highway !== 'service' && !(e.tags.area === 'yes'))
    .map((e) => [CLS[e.tags.highway], ...line(e.geometry).flatMap(([x, y]) => [Math.round(x + A.x0), Math.round(y + A.y0)])]),
} : A.eleOnly ? {
  attribution: 'Roads © OpenStreetMap contributors, ODbL 1.0. Elevation: Tilezen Terrain Tiles (EU-DEM from Copernicus data, SRTM courtesy of the U.S. Geological Survey)',
  proj: { origin: A.origin, at: A.at, scale: A.scale, north: A.north, x0: A.x0, y0: A.y0, nx: NX, ny: NY },
  bbox,
  ele: rows((i) => ele[i].toString(36).padStart(2, '0')),
  // drogi: każda jako [x0, y0, x1, y1, …] w polach projekcji
  paths: els.filter((e) => e.type === 'way' && e.geometry).map((e) => line(e.geometry).flatMap(([x, y]) => [+(x + A.x0).toFixed(1), +(y + A.y0).toFixed(1)])),
} : {
  attribution: 'Data © OpenStreetMap contributors, ODbL 1.0. Elevation: Tilezen Terrain Tiles (EU-DEM from Copernicus data, SRTM courtesy of the U.S. Geological Survey)',
  fetched: (osm.osm3s?.timestamp_osm_base ?? '').slice(0, 10),
  proj: { origin: A.origin, at: A.at, scale: A.scale, north: A.north, x0: A.x0, y0: A.y0, nx: NX, ny: NY },
  bbox,
  cover: rows((i) => cover[i]), roads: rows((i) => roads[i]), built: rows((i) => built[i]),
  // wysokość pola w metrach: dwa znaki w systemie 36 na pole
  ele: rows((i) => ele[i].toString(36).padStart(2, '0')),
  points, peaks,
  ...(A.detail ? { bld: rows((i) => bld[i].toString(36).padStart(2, '0')), lev: rows((i) => lev[i]), named, trees } : {}),
  // ulice jako łamane: [klasa, x0, y0, x1, y1, …] w polach projekcji (klasy jak wyżej: 3 główna, 2 zwykła, 1 piesza)
  ...(A.lines ? { streets: els.filter((e) => e.type === 'way' && e.geometry && e.tags?.highway && e.tags.tunnel !== 'yes' && CLS[e.tags.highway] && !(e.tags.area === 'yes'))
    .map((e) => [CLS[e.tags.highway], ...line(e.geometry).flatMap(([x, y]) => [+(x + A.x0).toFixed(1), +(y + A.y0).toFixed(1)])]) } : {}),
};
mkdirSync(outDir, { recursive: true });
const file = join(outDir, `${id}.osm.json`);
// tryb slim: jedna ulica w wierszu, reszta pól w jednej linii (plik mniejszy, różnice w gicie czytelne)
writeFileSync(file, A.slim
  ? `{\n${Object.entries(out).map(([k, v]) => ` ${JSON.stringify(k)}: ${k === 'streets' ? `[\n${v.map((q) => `  ${JSON.stringify(q)}`).join(',\n')}\n ]` : JSON.stringify(v)}`).join(',\n')}\n}\n`
  : JSON.stringify(out, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]') + '\n');

console.log(`Samokontrola projekcji (pole wyliczone / pole oczekiwane):`);
for (const [name, la, lo, ex, ey] of A.check) { const [x, y] = proj(la, lo).map((v, i) => v + (i ? A.y0 : A.x0)); console.log(`  ${name}: (${x.toFixed(1)}, ${y.toFixed(1)}) / (${ex}, ${ey})  różnica ${Math.hypot(x - ex, y - ey).toFixed(1)}`); }
const cnt = {}; for (const c of cover) cnt[c] = (cnt[c] ?? 0) + 1;
console.log(`Linia brzegowa: ${coast.length} odcinków, obszary: ${nc}. Pokrycie: ${Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(', ')}.`);
console.log(`Wielokąty: ${polys.length}, pola z drogą: ${roads.reduce((a, b) => a + (b ? 1 : 0), 0)}, budynki na siatce: ${nb}, szczyty: ${peaks.length}.`);
console.log('Samokontrola wysokości (model terenu / znacznik ele szczytu w OSM):');
for (const e of els) if (e.type === 'node' && e.tags?.natural === 'peak' && e.tags.ele && e.tags.name) console.log(`  ${e.tags.name}: ${Math.round(eleAt(e.lat, e.lon))} m / ${e.tags.ele} m`);
console.log(`Zapisano ${file}`);
if (args.includes('--ascii')) console.log(out.cover.map((r, y) => r.split('').map((c, x) => (roads[y * NX + x] ? '#' : c)).join('')).join('\n'));
