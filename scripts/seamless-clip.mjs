// Maska spodu z papieru regionu z sąsiadami na mapie Włoch (B-095, src/map/seamless.ts): wielokąt „ląd regionu i jego
// morze przybrzeżne”, którym przycina się spód mapy z papieru w kamerze mapy kraju. Liczony z tych samych granic ISTAT,
// które rysuje mapa kraju (public/data/regions.topo.json), więc granica lądowa z sąsiadem to dokładnie ich wspólny łuk:
// papier nie wystaje na sąsiada i nie zostawia dziury.
//
//   maska = region ∪ (region poszerzony o SEA_KM − pozostałe regiony poszerzone o GAP_KM − ląd sąsiednich państw)
//
// Poszerzenie w morze mieści wybrzeże z siatki wysokości (do ok. 1,5 km od ISTAT) i płyciznę (3,5 km od wybrzeża), a
// odstęp od sąsiadów usuwa ich wybrzeże i płyciznę z mapy z papieru (np. Basilicata nad zatokami, Sycylia za cieśniną).
// Wyspa bez sąsiadów (Sardynia) maski nie potrzebuje.
//
// Granica państwa (B-129): w repozytorium nie ma geometrii Francji, Szwajcarii, Austrii, Słowenii ani San Marino, więc od
// pasa morza odejmuje się ląd obcych państw przy granicy: pas BORDER_KM wokół zgrubnej linii granicy (BORDER) i kilka
// wielokątów LAND tam, gdzie granica dochodzi do morza (Ventimiglia, Muggia) i dla San Marino. Pas wchodzi też w ląd
// Włoch, ale to nic nie psuje: region wraca do maski z ISTAT, a ląd innych regionów jest odjęty i tak.
// Shortcut: linia granicy jest ręczna (±3 km, pas 14 km przy 6,5 km potrzebnych), brzegi LAND ok. 1 km; po zmianie
// granic albo przy nowym regionie granicznym sprawdź wynik na mapie. Regiony bez granicy państwa wychodzą bez zmian.
//
// Użycie: node scripts/seamless-clip.mjs <kod ISTAT regionu> <nazwa pliku>, np. node scripts/seamless-clip.mjs 18 calabria
// Wynik: src/map/clip/<nazwa>.json ({ rings: [[długość, szerokość, …], …] }). Po `npm run geo` (nowe granice) policz od nowa.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const SEA_KM = 6.5, GAP_KM = 1.5;
// Zgrubny przebieg granicy państwa [długość, szerokość] (±3 km); pas wokół niej (BORDER_KM) odejmuje się od pasa morza.
const BORDER = [[
  // Francja (od Ventimiglii po Mont Blanc)
  [7.53, 43.80], [7.52, 43.87], [7.56, 43.95], [7.64, 44.02], [7.68, 44.10], [7.56, 44.15], [7.30, 44.17], [7.10, 44.26], [6.95, 44.34], [6.90, 44.42], [6.95, 44.55], [6.97, 44.65], [6.80, 44.80], [6.73, 44.93], [6.62, 45.0], [6.57, 45.10], [6.80, 45.17], [7.07, 45.21], [7.12, 45.33], [7.14, 45.48], [7.05, 45.55], [6.97, 45.62], [6.88, 45.68], [6.87, 45.80], [7.00, 45.90],
  // Szwajcaria (od Mont Blanc po Stelvio, z Ticino)
  [7.17, 45.87], [7.45, 45.95], [7.66, 45.98], [7.87, 45.94], [8.05, 46.05], [8.03, 46.25], [8.42, 46.40], [8.46, 46.46], [8.58, 46.35], [8.72, 46.10], [8.75, 46.0], [8.86, 45.97], [8.93, 45.85], [9.03, 45.83], [9.02, 45.93], [8.98, 46.02], [9.12, 46.04], [9.2, 46.18], [9.33, 46.51], [9.6, 46.4], [10.02, 46.43], [10.13, 46.60], [10.30, 46.63], [10.37, 46.50], [10.45, 46.62],
  // Austria (od Resii po Tarvisio)
  [10.50, 46.85], [10.7, 46.85], [11.0, 46.85], [11.51, 47.0], [12.17, 47.09], [12.4, 46.75], [12.45, 46.65], [12.95, 46.6], [13.5, 46.55], [13.72, 46.52],
  // Słowenia (od Tarvisio po Muggię, bez ostatnich 3 km przy morzu)
  [13.58, 46.42], [13.61, 46.30], [13.63, 46.20], [13.58, 46.10], [13.62, 46.0], [13.63, 45.93], [13.64, 45.85], [13.69, 45.80], [13.80, 45.70], [13.87, 45.64],
]];
// Obcy ląd tam, gdzie granica dochodzi do morza (pas wokół linii by tam wszedł w morze), i San Marino (enklawa): ląd 1 km
// w głąb od brzegu (Menton i Monako; zatoka Koper) oraz prostokąt San Marino, tak jak wycina je ISTAT.
const LAND = [
  [[7.50, 43.783], [7.485, 43.772], [7.46, 43.760], [7.42, 43.742], [7.35, 43.742], [7.35, 43.85], [7.60, 43.80]],
  [[13.745, 45.592], [13.745, 45.565], [13.737, 45.548], [13.715, 45.535], [13.715, 45.50], [14.2, 45.50], [14.2, 45.75], [13.87, 45.72], [13.80, 45.60]],
  [[12.36, 43.84], [12.56, 43.84], [12.56, 44.03], [12.36, 44.03]],
];
const BORDER_KM = 14;
const [code, name] = process.argv.slice(2);
if (!code || !name) throw new Error('Użycie: node scripts/seamless-clip.mjs <kod ISTAT regionu> <nazwa pliku>');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'seamless-clip-'));
const out = join(tmp, 'clip.json');
const foreign = join(tmp, 'foreign.json'), land = join(tmp, 'land.json');
writeFileSync(foreign, JSON.stringify({ type: 'MultiLineString', coordinates: BORDER }));
writeFileSync(land, JSON.stringify({ type: 'MultiPolygon', coordinates: LAND.map((r) => [[...r, r[0]]]) }));
execFileSync('npx', [
  'mapshaper', '-i', 'public/data/regions.topo.json', foreign, land, 'combine-files',
  '-filter', `reg_istat_code != "${code}"`, 'target=regions', '+', 'name=others',
  '-buffer', `radius=${GAP_KM}km`, 'target=others', '+', 'name=othersBuf',
  '-filter', `reg_istat_code == "${code}"`, 'target=regions', '+', 'name=region',
  '-buffer', `radius=${SEA_KM}km`, 'target=region', '+', 'name=wide',
  '-erase', 'othersBuf', 'target=wide', '+', 'name=sea',
  '-buffer', `radius=${BORDER_KM}km`, 'cap-style=flat', 'target=foreign',
  '-erase', 'foreign', 'target=sea', '-erase', 'land', 'target=sea',
  '-merge-layers', 'target=region,sea', 'force', 'name=clip',
  '-dissolve', 'target=clip',
  '-o', 'format=geojson', 'precision=0.00001', out, 'target=clip',
], { stdio: 'inherit', cwd: root });
const gc = JSON.parse(readFileSync(out, 'utf8'));
rmSync(tmp, { recursive: true });
const geom = gc.geometries?.[0] ?? gc.features?.[0]?.geometry;
const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
const rings = polys.flat().map((r) => r.slice(0, -1).flat().map((v) => +v.toFixed(5)));
const dir = join(root, 'src', 'map', 'clip');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `${name}.json`), JSON.stringify({ region: code, seaKm: SEA_KM, gapKm: GAP_KM, rings }) + '\n');
console.log(`${name}.json: ${rings.length} pierścieni, ${rings.reduce((s, r) => s + r.length / 2, 0)} wierzchołków`);
