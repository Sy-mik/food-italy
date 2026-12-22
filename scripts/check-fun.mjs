// Próba ?fun (B-250): żywe morze jest tylko z flagą, rusza się, staje, gdy powinno, i nie przeszkadza w klikaniu mapy, a trasy
// statków nie przecinają lądu. Adres serwera deweloperskiego (test czyta trasy z /src): node scripts/check-fun.mjs http://localhost:5173
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:5173';
const browser = await chromium.launch({ channel: 'chrome' });
let bad = 0;
const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', name, info); };
const open = async (query, ctx = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...ctx })).newPage();
  p.setDefaultTimeout(15000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(`${base}/${query}`, { waitUntil: 'commit', timeout: 60000 });
  await p.waitForSelector(query.includes('fun') ? '.fun-under style' : '.relief-base path[d]', { state: 'attached', timeout: 60000 });
  await p.waitForTimeout(500);
  return p;
};
const ships = (p) => p.evaluate(() => [...document.querySelectorAll('.fun-ship')].map((e) => getComputedStyle(e).transform));
/** ile statków przesunęło się w ciągu 1,2 s */
const moved = async (p) => { const a = await ships(p); await p.waitForTimeout(1200); const b = await ships(p); return a.filter((t, i) => t !== b[i]).length; };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

const cases = [
  async () => {
    const p = await open('?fun=paper');
    const seen = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => { const c = getComputedStyle(e); return c.visibility === 'visible' && +c.opacity > 0.99; }), sel);
    ok('papier: obrazy są', await p.waitForFunction(() => document.querySelector('#map.paper .fun-land') && document.querySelector('.fun-sea')).then(() => true, () => false));
    // obraz lądu leży na granicach regionów (cień i zapas wokół obrazu są symetryczne co do prostokąta wybrzeża)
    const off = await p.evaluate(() => { const c = document.querySelector('.relief-base path').getBBox(), i = document.querySelector('.fun-land').getBBox(); return [i.x + i.width / 2 - c.x - c.width / 2, i.y + i.height / 2 - c.y - c.height / 2, (i.width - c.width) - (i.height - c.height)]; });
    ok('papier: obraz pasuje do mapy', off.every((v) => Math.abs(v) < 0.5), off.map((v) => v.toFixed(2)).join(' '));
    await p.waitForTimeout(400);
    ok('papier: zamiast zwykłego spodu', (await seen('.fun-land'))[0] && !(await seen('.relief-base'))[0]);
    await p.click('[data-region="20"]'); await p.waitForFunction(() => document.querySelector('#map.region-focus:not(.paper)')); await p.waitForTimeout(600);
    ok('papier: blisko wraca zwykły spód', !(await seen('.fun-land'))[0] && (await seen('.relief-base'))[0]);
    ok('papier: bez błędów', !p.errs.length, p.errs.join(' | '));
  },
  async () => { const p = await open(''); ok('bez flagi: nic nie dochodzi', await p.evaluate(() => !document.querySelector('.fun, .fun-on') && !performance.getEntriesByType('resource').some((r) => /map\/fun/.test(r.name)))); },
  async () => { const p = await open('?fun', { reducedMotion: 'reduce' }); ok('ograniczony ruch: stoi', (await moved(p)) === 0); },
  async () => { const p = await open('?fun&noanim'); ok('?noanim: stoi', (await moved(p)) === 0); },
  async () => {
    const p = await open('?fun', phone), n = await moved(p);
    ok('telefon: wszystkie statki płyną', n === 7, n);
    ok('telefon: bez błędów', !p.errs.length, p.errs.join(' | '));
  },
  async () => {
    const p = await open('?fun'), n = await moved(p);
    ok('komputer: wszystkie statki płyną', n === 7, n);
    await p.click('[data-view="list"]'); ok('lista: stoi', (await moved(p)) === 0);
    await p.click('[data-view="map"]:visible'); ok('powrót na mapę: płynie', (await moved(p)) === 7);
    await p.mouse.move(150, 500); await p.mouse.down(); await p.mouse.move(210, 530, { steps: 4 });
    ok('gest: stoi', (await moved(p)) === 0);
    const cam = await p.evaluate(() => { const m = (e) => { const c = e.getScreenCTM(); return [c.a, c.e, c.f]; }; const a = m(document.querySelector('#map g.viewport')), r = document.querySelector('.fun-cam').getBoundingClientRect(); return [a[1] - r.x, a[2] - r.y, r.x]; });
    await p.mouse.up();
    ok('przesunięcie: morze idzie z mapą', Math.abs(cam[0]) < 0.6 && Math.abs(cam[1]) < 0.6, cam.map((v) => v.toFixed(2)).join(' '));
    ok('po geście: płynie', (await moved(p)) === 7);
    await p.mouse.click(...await p.evaluate(() => { const r = document.querySelector('[data-region="20"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }));
    const until = (f) => p.waitForFunction(f).then(() => true, () => false); // lot kamery trwa różnie, zależnie od obciążenia
    ok('klik w Sardynię: fokus, bez statków', await until(() => document.querySelector('#map').classList.contains('region-focus') && [...document.querySelectorAll('.fun-cam')].every((c) => getComputedStyle(c).visibility === 'hidden')));
    ok('fokus: stoi', (await moved(p)) === 0);
    await p.click('#zoom-reset');
    ok('powrót do Włoch: płynie', await until(() => !document.querySelector('.fun.near, .fun.rest')) && (await moved(p)) === 7);
    ok('komputer: bez błędów', !p.errs.length, p.errs.join(' | '));
    // trasy a ląd (dane w setnych stopnia)
    const routes = await p.evaluate(async () => (await import('/src/map/fun.ts')).SHIPS.map((s) => ({ name: s.name, path: s.loop ? [...s.path, s.path[0]] : s.path })));
    const land = JSON.parse(readFileSync(new URL('../src/map/data/country-relief.json', import.meta.url))).coast.map(([r]) => { let x = 0, y = 0; const o = []; for (let i = 0; i < r.length; i += 2) o.push([(x += r[i]) / 100, (y += r[i + 1]) / 100]); return o; });
    const inside = ([x, y], r) => r.reduce((c, [x1, y1], i) => { const [x2, y2] = r[(i || r.length) - 1]; return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !c : c; }, false);
    const hits = routes.filter(({ path }) => path.slice(1).some((q, i) => Array.from({ length: 101 }, (_, t) => path[i].map((v, a) => v + ((q[a] - v) * t) / 100)).some((c) => land.some((r) => inside(c, r)))));
    ok('trasy omijają ląd', !hits.length, hits.map((h) => h.name).join(', '));
  },
];
// po dwie strony naraz: sześć jednocześnie nie wczytuje się na czas na zajętym komputerze
await Promise.all([0, 1].map(async () => { while (cases.length) await cases.shift()(); }));
await browser.close();
console.log(bad ? `FAIL (${bad})` : 'OK'); process.exit(bad ? 1 : 0);
