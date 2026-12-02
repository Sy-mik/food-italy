// Pobiera granice regionów i prowincji (ISTAT via openpolis/geojson-italy, CC-BY)
// i generuje lekkie pliki TopoJSON do public/data.
// Użycie: npm run geo
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, '.geo-cache');
const out = join(root, 'public', 'data');
mkdirSync(cache, { recursive: true });
mkdirSync(out, { recursive: true });

const BASE = 'https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson';
const layers = [
  { src: 'limits_IT_regions', dst: 'regions', fields: 'reg_istat_code,reg_name', simplify: '15%' },
  { src: 'limits_IT_provinces', dst: 'provinces', fields: 'prov_istat_code,prov_acr,prov_name,reg_istat_code,reg_name', simplify: '15%' },
];

for (const l of layers) {
  const file = join(cache, `${l.src}.geojson`);
  if (!existsSync(file)) {
    console.log(`Pobieram ${l.src}…`);
    const res = await fetch(`${BASE}/${l.src}.geojson`);
    if (!res.ok) throw new Error(`HTTP ${res.status} dla ${l.src}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  execFileSync(
    'npx',
    [
      'mapshaper', file,
      '-rename-layers', l.dst,
      '-filter-fields', l.fields,
      '-simplify', l.simplify, 'keep-shapes', 'weighted',
      '-clean',
      '-o', 'format=topojson', 'quantization=1e5', join(out, `${l.dst}.topo.json`),
    ],
    { stdio: 'inherit', cwd: root },
  );
}
console.log('Gotowe.');
