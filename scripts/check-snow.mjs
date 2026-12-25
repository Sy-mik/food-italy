// Próba ?snow (B-270): śnieg jest tylko z flagą, rusza się, staje, gdy powinien, nie zasłania nazw i nie łapie kliknięć. Na końcu
// klatki na sekundę z flagą i bez. Adres serwera z gotową stroną: node scripts/check-snow.mjs http://localhost:4173 [katalog zrzutów]
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:4173', shots = process.argv[3];
const browser = await chromium.launch({ channel: 'chrome' });
let bad = 0;
const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', name, info); };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const open = async (query, ctx = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...ctx })).newPage();
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(`${base}/${query}`);
  await p.waitForSelector(query.includes('snow') ? '.snow-drop' : '.relief-base path[d]', { state: 'attached' });
  await p.waitForTimeout(6500); // pomiar słabego komputera (motion-off.ts) i pierwsze sprawdzenie torów
  return p;
};
const flakes = (p) => p.evaluate(() => [...document.querySelectorAll('.snow-drop i')].map((e) => getComputedStyle(e).transform));
const moved = async (p) => { const a = await flakes(p); await p.waitForTimeout(700); const b = await flakes(p); return a.filter((t, i) => t !== b[i]).length; };
/** [widoczne płatki, ile z nich leży na nazwie, herbie albo daniu] */
const over = (p) => p.evaluate(() => {
  const busy = [...document.querySelectorAll('#map .labels text, #map .capitals > g')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.getBoundingClientRect()).filter((r) => r.width);
  const seen = [...document.querySelectorAll('.snow-drop:not(.off) i')].map((e) => e.getBoundingClientRect());
  return [seen.length, seen.filter((a) => busy.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)).length];
});
const fps = (p) => p.evaluate(() => new Promise((done) => { const t0 = performance.now(); let n = 0; const step = () => { n++; const dt = performance.now() - t0; if (dt < 3000) requestAnimationFrame(step); else done(Math.round((n * 1000) / dt)); }; requestAnimationFrame(step); }));
try {
  const speed = {};
  { const p = await open(''); ok('bez flagi: nic nie dochodzi', !(await p.$('.fun'))); speed['komputer bez'] = await fps(p); await p.context().close(); }
  for (const [name, ctx] of [['komputer', {}], ['telefon', phone]]) {
    const p = await open('?snow', ctx), [seen, hit] = await over(p);
    ok(`${name}: pada`, (await moved(p)) > 10); ok(`${name}: nazwy, herby i dania wolne`, seen >= 8 && !hit, `płatki ${seen}, na nazwach ${hit}`);
    if (shots) await p.screenshot({ path: `${shots}/snieg-${name}.png` });
    speed[`${name} ?snow`] = await fps(p);
    if (name === 'komputer') {
      await p.mouse.move(150, 500); await p.mouse.down(); await p.mouse.move(210, 530, { steps: 4 });
      ok('gest: stoi', (await moved(p)) === 0);
      await p.mouse.up(); ok('po geście: pada', (await moved(p)) > 10);
      const at = await p.evaluate(() => [...document.querySelectorAll('.snow-drop:not(.off)')].map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }).find(([x, y]) => document.elementFromPoint(x, y)?.closest('.region')));
      ok('klik przez płatek trafia w mapę', !!at); if (at) await p.mouse.click(...at);
      ok('region: śnieg znika', await p.waitForFunction(() => document.querySelector('#map.region-focus') && getComputedStyle(document.querySelector('.snow .fun-cam')).visibility === 'hidden', null, { timeout: 15000 }).then(() => true, () => false));
      ok('region: stoi', (await moved(p)) === 0);
    }
    ok(`${name}: bez błędów`, !p.errs.length, p.errs.join(' | ')); await p.context().close();
  }
  { const p = await open('', phone); speed['telefon bez'] = await fps(p); await p.context().close(); }
  { const p = await open('?snow', { reducedMotion: 'reduce' }); ok('ograniczony ruch: stoi', (await moved(p)) === 0); }
  console.log('klatki na sekundę:', speed);
} finally { await browser.close(); }
console.log(bad ? `FAIL (${bad})` : 'OK'); process.exitCode = bad ? 1 : 0;
