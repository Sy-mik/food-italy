// Wycina z data.json (wynik gen.mjs) to, czego potrzebuje mapa z papieru w aplikacji (regions/flat): wybrzeże, pasy
// wysokości, granicę regionu (maska warstw), nazwy krain i miast. node prototypes/calabria-2d-src/flat.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const d = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
const out = { viewBox: d.viewBox, center: [39.0, 16.3], coast: d.coast, bands: d.bands, region: d.region, marks: d.marks, areas: d.areas };
const file = new URL('../../src/explainers/capitals/regions/data/calabria.flat.json', import.meta.url);
writeFileSync(file, JSON.stringify(out));
console.log('wrote', file.pathname, (JSON.stringify(out).length / 1024).toFixed(0), 'kB');
