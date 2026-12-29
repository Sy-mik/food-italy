// Mapa kraju w stylu dioramy (?fun=paper, B-252): maluje raz, kodem dioram regionów (regions/flat/dio-paint.ts), dwa obrazy
// z danych spodu kraju: ląd i pasy morza przy brzegu. Wynik: src/map/data/country-paper-{land,sea}.webp i country-paper.json
// (skala rzutu i prostokąt). Po zmianie country-relief.json albo dio-paint.ts: node scripts/build-country-paper.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
const OUT = new URL('../src/map/data/', import.meta.url);
const server = await createServer({ server: { port: 5197, strictPort: false }, logLevel: 'warn' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage(), base = server.resolvedUrls.local[0];
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(`${base}blank`);
  const { json, land, sea } = await page.evaluate(async () => {
    const [P, { createProjection }, { shoreline }, { default: data }] = await Promise.all([
      import('/src/explainers/capitals/regions/flat/dio-paint.ts'), import('/src/map/geo.ts'), import('/src/map/fun.ts'), import('/src/map/data/country-relief.json')]);
    // jednostka malowania to 2,2 km zamiast 1 km: w skali kraju cienie i pasy dioramy miałyby poniżej piksela
    const UNIT = 2.2, SCALE = 6371 / UNIT, PX = 4.4, PAD = 34, MIN_AREA = 30, SKIP = '800';
    const pr = createProjection().scale(SCALE).translate([0, 0]);
    const ring = (r) => { let x = 0, y = 0; const o = []; for (let i = 0; i < r.length; i += 2) o.push(pr([(x += r[i]) / 100, (y += r[i + 1]) / 100])); return o; };
    const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i || r.length) - 1]; return s + (u * y - x * v) / 2; }, 0));
    const line = (r) => `M${r.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L')}`;
    const coastRings = data.coast.map((p) => p.map(ring));
    const all = coastRings.flat(2), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const box = [Math.min(...xs) - PAD, Math.min(...ys) - PAD, Math.max(...xs) - Math.min(...xs) + 2 * PAD, Math.max(...ys) - Math.min(...ys) + 2 * PAD];
    // arkusze gór uproszczone: bez drobnych, bez jednego z pięciu progów i z wygładzonym brzegiem (średnia z 7 punktów);
    // z cieniem i jasnym brzegiem każda dolina Alp byłaby w tej skali szumem
    // średnia liczy na gęste punkty, a arkusze mają je od B-212 tylko na zakrętach: najpierw punkt co 0,55 jednostki (ok. 1,2 km), jak dawniej
    const dense = (r) => r.flatMap((p, i) => { const q = r[(i + 1) % r.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.55); return Array.from({ length: n }, (_, k) => [0, 1].map((a) => p[a] + ((q[a] - p[a]) * k) / n)); });
    const smooth = (r) => r.map((_, i) => [0, 1].map((a) => [-3, -2, -1, 0, 1, 2, 3].reduce((s, j) => s + r[(i + j + r.length) % r.length][a], 0) / 7));
    const sheets = [coastRings, ...Object.entries(data.bands).map(([m, b]) => (m === SKIP ? [] : b.map((p) => p.map(ring).filter((r) => area(r) > MIN_AREA).map(dense).map(smooth))))]
      .map((polys) => new Path2D(polys.flat().map((r) => `${line(r)}z`).join('')));
    // pasy morza tylko wzdłuż brzegu, bez granicy lądowej; kreska otwartej linii zostawia Alpy bez błękitnej obwódki
    const shore = new Path2D(shoreline().map(({ pts, closed }) => line(pts.map((c) => pr(c))) + (closed ? 'z' : '')).join(''));
    const paint = async (draw) => {
      const cv = P.canvas(box[2] * PX, box[3] * PX), c = P.ctx2d(cv);
      c.setTransform(PX, 0, 0, PX, -box[0] * PX, -box[1] * PX);
      draw(c);
      const blob = await new Promise((r) => cv.toBlob(r, 'image/webp', 0.82));
      return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob); });
    };
    return {
      json: { scale: SCALE, box: box.map((v) => +v.toFixed(3)) },
      sea: await paint((c) => P.paintSea(c, PX, shore)),
      land: await paint((c) => {
        sheets.forEach((p, i) => P.paintSheet(c, PX, p, i));
        // ton złotej godziny na lądzie, jak dioCutout
        c.clip(sheets[0]); c.globalCompositeOperation = 'multiply'; c.globalAlpha = P.LIGHT.gradeA; c.fillStyle = P.LIGHT.grade; c.fillRect(...box);
      }),
    };
  });
  writeFileSync(new URL('country-paper.json', OUT), `${JSON.stringify(json)}\n`);
  for (const [name, b64] of Object.entries({ land, sea })) {
    const buf = Buffer.from(b64, 'base64');
    writeFileSync(new URL(`country-paper-${name}.webp`, OUT), buf);
    console.log(`country-paper-${name}.webp`, `${Math.round(buf.length / 1024)} kB`);
  }
} finally { await browser?.close(); await server.close(); }
