// Ruch małych winiet: w spoczynku stoją, pod kursorem rusza się tylko wskazana (także stolica, na mapie i na planszy), z bliska
// wszystkie, a przy ograniczonym ruchu i ?noanim żadna:  node scripts/check-vig-motion.mjs http://localhost:5173 [folder na zrzuty]
// Każda winieta każdego regionu ma ruch i żaden element a-* nie ma atrybutu transform (animacja by go nadpisała):
//   node scripts/check-vig-motion.mjs http://localhost:5173 flat [palermo,bari] [folder na zrzuty]
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const [, , B, out] = process.argv;
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const ICONS = { map: '#map .place-icons.seamless-focused', board: '.fm-map .place-icons' };
/** telefon: po wejściu nic, po przybliżeniu wszystkie, a jedno stuknięcie dalej otwiera miejsce */
async function phone() {
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); await awake(p);
  await p.goto(`${B}/#explainer/capitals/palermo`);
  await p.locator(ICONS.board).first().waitFor({ state: 'attached' }); await p.waitForTimeout(4000);
  assert.deepEqual(await moving(p, ICONS.board), [], 'telefon: po wejściu');
  await p.touchscreen.tap(...await point(p, ICONS.board, 'Trapani')); await p.waitForTimeout(1500);
  assert.match(await p.evaluate(() => location.hash), /trapani/, 'telefon: jedno stuknięcie otwiera miejsce');
  await p.goto('about:blank'); await p.goto(`${B}/#explainer/capitals/palermo`);
  await p.locator(ICONS.board).first().waitFor({ state: 'attached' }); await p.waitForTimeout(3000);
  await p.evaluate(async () => {
    const cv = document.querySelector('.fm-stage canvas'), r = cv.getBoundingClientRect();
    for (let i = 0; i < 6; i++) { cv.dispatchEvent(new WheelEvent('wheel', { deltaY: -60, ctrlKey: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true, cancelable: true })); await new Promise((d) => setTimeout(d, 100)); }
  });
  await p.waitForTimeout(1200);
  await expect(p, ICONS.board, await all(p, ICONS.board), 'telefon: z bliska');
  console.log('ok telefon');
}
/** czeka, aż ruszają się dokładnie `want` (strona pod obciążeniem reaguje z opóźnieniem), najdłużej 4 s */
const expect = async (p, sel, want, msg) => {
  let got;
  for (let i = 0; i < 40; i++) { got = await moving(p, sel); if (String(got) === String(want)) return; await p.waitForTimeout(100); }
  assert.deepEqual(got, want, msg);
};
/** nazwy miejsc, w których naprawdę biegnie animacja */
const moving = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(`${sel} .pi-place`)]
  .filter((e) => e.querySelector('.pi-art').getAnimations({ subtree: true }).some((a) => a.animationName && a.playState === 'running'))
  .map((e) => e.querySelector('text').textContent).sort(), sel);
const point = (p, sel, name) => p.evaluate(([sel, name]) => {
  const r = [...document.querySelectorAll(`${sel} .pi-place`)].find((e) => e.querySelector('text').textContent === name).querySelector('.pi-box').getBoundingClientRect();
  return [r.x + 12, r.y + r.height / 2];
}, [sel, name]);
/** kilka kart naraz albo zajęty komputer: strona uznaje go za słaby i gasi ruch (motion-off.ts), a tu sprawdzamy same winiety */
const awake = (p) => p.addInitScript(() => {
  const off = () => { const h = document.documentElement; if (h?.classList.contains('calm')) h.classList.remove('calm'); };
  if (!new URLSearchParams(location.search).has('noanim')) new MutationObserver(off).observe(document, { subtree: true, childList: true, attributeFilter: ['class'] });
});
async function visit(name, code, query, opt, run) {
  const p = await (await browser.newContext({ viewport: { width: 1360, height: 860 }, ...opt })).newPage(), bad = [];
  await awake(p);
  p.on('pageerror', (e) => bad.push(e.message));
  p.on('console', (m) => { if (/stays as SVG/.test(m.text())) bad.push(m.text()); });
  await p.goto(`${B}/${query}#explainer/capitals/${code}`);
  await p.locator(ICONS.map).first().waitFor({ state: 'attached' });
  await p.waitForTimeout(3500);
  await run(p);
  assert.deepEqual(bad, [], name);
  if (out && out !== 'flat') await p.screenshot({ path: `${out}/${name}.png` });
  console.log('ok', name);
}
/** w spoczynku nic, pod kursorem sama wskazana, po zejściu znów nic */
const hovers = async (p, sel, names) => {
  await p.mouse.move(5, 5); await expect(p, sel, [], 'spoczynek');
  for (const n of names) {
    await p.mouse.move(...await point(p, sel, n)); await expect(p, sel, [n], `kursor na ${n}`);
    if (out) { const [x, y] = await point(p, sel, n); await p.waitForTimeout(2200); await p.screenshot({ path: `${out}/${sel === ICONS.map ? 'map' : 'board'}-${n}.png`, clip: { x: x - 60, y: Math.max(0, y - 130), width: 220, height: 160 } }); }
  }
  await p.mouse.move(5, 5); await expect(p, sel, [], 'kursor zszedł');
};
const all = (p, sel) => p.locator(`${sel} .pi-place text`).allTextContents().then((t) => t.sort());
const zoomIn = async (p, sel) => {
  const [x, y] = await point(p, sel, 'Palermo');
  await p.mouse.move(x + 60, y + 60);
  for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(120); }
  await p.mouse.move(5, 5); await p.waitForTimeout(1200);
};
const names = () => (p) => all(p, ICONS.map).then((ns) => hovers(p, ICONS.map, ns));
if (out === 'flat') {
  const left = (process.argv[4] ?? 'palermo,catanzaro,matera,bari,napoli,campobasso,roma,laquila,perugia,firenze,ancona,bologna,genova,torino,milano,venezia,aosta,trento,trieste,cagliari').split(','), dir = process.argv[5], weak = [];
  const cmp = await browser.newPage();
  /** ile pikseli wyraźnie różni się między zrzutami (najbardziej różna para) */
  const diff = (shots) => cmp.evaluate(async (urls) => {
    const px = await Promise.all(urls.map(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = new OffscreenCanvas(im.width, im.height).getContext('2d'); c.drawImage(im, 0, 0); return c.getImageData(0, 0, im.width, im.height).data; }));
    const n = (a, b) => { let k = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) k++; return k; };
    return Math.max(n(px[0], px[1]), n(px[1], px[2]), n(px[0], px[2]));
  }, shots.map((b) => `data:image/png;base64,${b.toString('base64')}`));
  const work = async () => { for (let c; (c = left.shift());) await visit(c, c, '', { deviceScaleFactor: 2 }, async (p) => {
    const sel = ICONS.map;
    assert.equal(await p.locator(`${sel} [transform][class*="a-"]`).evaluateAll((es) => es.filter((e) => /(^| )a-/.test(e.getAttribute('class'))).length), 0, `${c}: a-* z atrybutem transform`);
    await p.mouse.move(5, 5); await expect(p, sel, [], `${c}: spoczynek`);
    for (const n of await all(p, sel)) {
      // punkt karteczki, którego nie zasłania pasek przycisków ani sąsiednia winieta
      const at = await p.evaluate(([sel, n]) => {
        const e = [...document.querySelectorAll(`${sel} .pi-place`)].find((e) => e.querySelector('text').textContent === n), r = e.querySelector('.pi-box').getBoundingClientRect();
        for (let u = 0.1; u < 1; u += 0.1) for (const v of [0.5, 0.2, 0.8]) { const x = r.x + r.width * u, y = r.y + r.height * v; if (document.elementFromPoint(x, y)?.closest('.pi-place') === e) return [x, y]; }
      }, [sel, n]);
      if (!at) { console.log(`zasłonięta: ${c} ${n}`); continue; }
      await p.mouse.move(...at); await expect(p, sel, [n], `${c}: kursor na ${n}`); await p.waitForTimeout(300);
      const clip = await p.evaluate(([sel, n]) => { const r = [...document.querySelectorAll(`${sel} .pi-place`)].find((e) => e.querySelector('text').textContent === n).querySelector('.pi-art').getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: r.width, height: r.height }; }, [sel, n]), shots = [];
      // nierówne odstępy: przy równych (ok. 0,7 s ze zrzutem) flagi o okresie 1,4 s wychodziły na każdym zrzucie tak samo
      for (const wait of [350, 550, 0]) { shots.push(await p.screenshot({ clip })); await p.waitForTimeout(wait); }
      weak.push([await diff(shots), c, n]);
      if (dir) await import('node:fs').then((f) => f.writeFileSync(`${dir}/flat-${c}-${n}.png`, shots[2]));
    }
  }); };
  await Promise.all([work(), work(), work()]);
  weak.sort((a, b) => a[0] - b[0]);
  console.log(`${weak.length} winiet; najmniej widoczny ruch (piksele przy gęstości 2):\n` + weak.slice(0, 40).map((w) => w.join(' ')).join('\n'));
  await browser.close(); process.exit(0);
}
await Promise.all([
  visit('sycylia', 'palermo', '', { deviceScaleFactor: 2 }, async (p) => { await names()(p); await zoomIn(p, ICONS.map); await expect(p, ICONS.map, await all(p, ICONS.map), 'z bliska ruszają się wszystkie'); }),
  ...(out ? ['palermo', 'milano', 'venezia', 'firenze', 'roma'] : ['palermo', 'roma']).map((c) => visit(`diorama-${c}`, c, '?dio=on', { deviceScaleFactor: 2 }, names())),
  visit('plansza', 'palermo', '', {}, async (p) => {
    await p.locator('#panel [data-explainer=capitals]').first().click();
    await p.locator(ICONS.board).first().waitFor({ state: 'attached' }); await p.waitForTimeout(1500);
    await p.mouse.move(5, 5); await p.waitForTimeout(400);
    const order = () => p.locator(`${ICONS.board} .pi-place text`).allTextContents(), before = await order();
    await hovers(p, ICONS.board, ['Trapani', 'Palermo', 'Catania']);
    assert.deepEqual(await order(), before, 'wskazana ikona wraca na swoje miejsce w kolejności');
    // danie wskazane w panelu podświetla swoje miejsce, a stolica pod kursorem i tak ma pierwszeństwo
    await p.mouse.move(...await point(p, ICONS.board, 'Trapani')); await p.mouse.move(...await point(p, ICONS.board, 'Palermo'));
    await expect(p, ICONS.board, ['Palermo'], 'z miejsca prosto na stolicę');
  }),
  phone(),
  ...[['ograniczony-ruch', '', { reducedMotion: 'reduce' }], ['noanim', '?noanim', {}]].map(([n, q, o]) => visit(n, 'palermo', q, o, async (p) => {
    await p.mouse.move(...await point(p, ICONS.map, 'Trapani')); await p.waitForTimeout(400);
    assert.deepEqual(await moving(p, ICONS.map), []); await zoomIn(p, ICONS.map); assert.deepEqual(await moving(p, ICONS.map), []);
  })),
]);
await browser.close();
