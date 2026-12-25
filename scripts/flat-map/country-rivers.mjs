// Główne rzeki na mapie całych Włoch (B-269): 12 rzek z Natural Earth 10m (domena publiczna), przyciętych do lądu z
// src/map/data/country-relief.json, więc kończą się równo z wybrzeżem, jeziorami i granicą tej samej mapy.
//
// Użycie: node scripts/flat-map/country-rivers.mjs   (po country.mjs; brakujące pliki pobiera do .geo-cache/)
// Wynik: src/map/data/country-rivers.json: 4 listy linii, od najcieńszej (źródła) do najgrubszej (ujście Padu), linia jak
// pierścień w country-relief.json: [x0, y0, dx1, dy1, …] w setnych stopnia. Rysuje je src/map/relief.ts.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url).pathname, CACHE = `${ROOT}.geo-cache`;
const TOL = 1.2, REACH = 8; /* setne stopnia: uproszczenie linii; najdalsza przerwa do brzegu, którą domykamy */
const RIVERS = {
  ne_10m_rivers_lake_centerlines: ['Po', 'Adige', 'Ticino', 'Dora Baltea', 'Tevere', 'Ofanto'],
  ne_10m_rivers_europe: ['Adda', 'Piave', 'Tanaro', 'Arno', 'Volturno', 'Simeto'],
};
const coast = JSON.parse(readFileSync(`${ROOT}src/map/data/country-relief.json`, 'utf8')).coast.flat().map((r) => {
  const pts = [[r[0], r[1]]];
  for (let i = 2; i < r.length; i += 2) pts.push([pts.at(-1)[0] + r[i], pts.at(-1)[1] + r[i + 1]]);
  return pts;
});
const edges = coast.flatMap((r) => r.map((p, i) => [p, r[(i + 1) % r.length]]));
const onLand = ([x, y]) => edges.reduce((n, [a, b]) => (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) ? !n : n), false);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const onEdge = (p, [a, b]) => { const u = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1))); return [a[0] + t * u[0], a[1] + t * u[1]]; };
const shore = (p) => edges.map((e) => onEdge(p, e)).reduce((m, q) => (dist(p, q) < dist(p, m) ? q : m));
const simplify = (l, tol) => { // Douglas–Peucker: końce (ujście, dopływ) zostają na miejscu
  let far = 0, at = 0;
  for (let i = 1; i < l.length - 1; i++) { const d = dist(l[i], onEdge(l[i], [l[0], l.at(-1)])); if (d > far) { far = d; at = i; } }
  return far > tol ? [...simplify(l.slice(0, at + 1), tol).slice(0, -1), ...simplify(l.slice(at), tol)] : [l[0], l.at(-1)];
};
const out = [[], [], [], []];
for (const [file, names] of Object.entries(RIVERS)) {
  const f = `${CACHE}/${file}.geojson`;
  if (!existsSync(f)) {
    const res = await fetch(`https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/${file}.geojson`);
    if (!res.ok) throw new Error(`Natural Earth: HTTP ${res.status} ${file}`);
    mkdirSync(CACHE, { recursive: true });
    writeFileSync(f, Buffer.from(await res.arrayBuffer()));
  }
  const all = JSON.parse(readFileSync(f, 'utf8')).features.filter((x) => x.geometry && x.properties.featurecla === 'River');
  for (const name of names) {
    const parts = all.filter((x) => x.properties.name === name).flatMap((x) => (x.geometry.type === 'LineString' ? [x.geometry.coordinates] : x.geometry.coordinates));
    // górny Pad jest w danych od Saluzzo w górę: odwrócony i dołączony, żeby linia szła od źródła do ujścia
    if (parts.length === 2 && dist(parts[0][0], parts[1][0]) < 0.01) parts.push([...parts.shift().reverse(), ...parts.shift().slice(1)]);
    const runs = parts.flatMap((line) => {
      // gęsto co 0,5, żeby przycięcie trafiało w brzeg
      const pts = line.map(([x, y]) => [x * 100, y * 100]);
      const fine = pts.flatMap((p, i) => (i ? Array.from({ length: Math.ceil(dist(pts[i - 1], p) / 0.5) }, (_, k, n = Math.ceil(dist(pts[i - 1], p) / 0.5)) => [0, 1].map((c) => pts[i - 1][c] + ((p[c] - pts[i - 1][c]) * (k + 1)) / n)) : [p]));
      const cut = [[]];
      for (const p of fine) if (onLand(p)) cut.at(-1).push(p); else if (cut.at(-1).length) cut.push([]);
      return cut.filter((r) => r.length > 20);
    });
    if (!runs.length) throw new Error(`brak rzeki ${name}`);
    for (const run of runs) {
      for (const [end, add] of [[run[0], 'unshift'], [run.at(-1), 'push']]) { const s = shore(end); if (dist(s, end) < REACH) run[add](s); }
      const line = simplify(run, TOL), third = (i) => Math.min(2, Math.floor((i / (line.length - 1)) * 3));
      for (let c = 0; c < 3; c++) {
        const seg = line.filter((_, i) => i < line.length - 1 && third(i) === c || i > 0 && third(i - 1) === c).map((p) => p.map(Math.round));
        if (seg.length > 1) out[c + (name === 'Po' ? 1 : 0)].push(seg.flatMap((p, i) => (i ? [p[0] - seg[i - 1][0], p[1] - seg[i - 1][1]] : p)));
      }
    }
    console.log(name, 'odcinki', runs.length, 'początek', runs[0][0].map((v) => (v / 100).toFixed(2)).join(), 'koniec', runs.at(-1).at(-1).map((v) => (v / 100).toFixed(2)).join());
  }
}
const json = JSON.stringify(out);
writeFileSync(`${ROOT}src/map/data/country-rivers.json`, json);
console.log('kB', (json.length / 1024).toFixed(1));
