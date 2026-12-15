// Maska spodu z papieru regionu z sąsiadami na mapie Włoch (B-095, src/map/seamless.ts): wielokąt „ląd regionu i jego
// morze przybrzeżne”, którym przycina się spód mapy z papieru w kamerze mapy kraju. Liczony z tych samych granic ISTAT,
// które rysuje mapa kraju (public/data/regions.topo.json), więc granica lądowa z sąsiadem to dokładnie ich wspólny łuk:
// papier nie wystaje na sąsiada i nie zostawia dziury.
//
//   maska = region ∪ (region poszerzony o SEA_KM − pozostałe regiony poszerzone o GAP_KM)
//
// Poszerzenie w morze mieści wybrzeże z siatki wysokości (do ok. 1,5 km od ISTAT) i płyciznę (3,5 km od wybrzeża), a
// odstęp od sąsiadów usuwa ich wybrzeże i płyciznę z mapy z papieru (np. Basilicata nad zatokami, Sycylia za cieśniną).
// Wyspa bez sąsiadów (Sardynia) maski nie potrzebuje.
//
// Użycie: node scripts/seamless-clip.mjs <kod ISTAT regionu> <nazwa pliku>, np. node scripts/seamless-clip.mjs 18 calabria
// Wynik: src/map/clip/<nazwa>.json ({ rings: [[długość, szerokość, …], …] }). Po `npm run geo` (nowe granice) policz od nowa.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const SEA_KM = 6.5, GAP_KM = 1.5;
const [code, name] = process.argv.slice(2);
if (!code || !name) throw new Error('Użycie: node scripts/seamless-clip.mjs <kod ISTAT regionu> <nazwa pliku>');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'seamless-clip-'));
const out = join(tmp, 'clip.json');
execFileSync('npx', [
  'mapshaper', '-i', 'public/data/regions.topo.json',
  '-filter', `reg_istat_code != "${code}"`, '+', 'name=others',
  '-buffer', `radius=${GAP_KM}km`, 'target=others', '+', 'name=othersBuf',
  '-filter', `reg_istat_code == "${code}"`, 'target=regions', '+', 'name=region',
  '-buffer', `radius=${SEA_KM}km`, 'target=region', '+', 'name=wide',
  '-erase', 'othersBuf', 'target=wide', '+', 'name=sea',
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
