// Mapa Włoch bez fokusu regionu: ikony miejsc z karteczkami nie wchodzą na siebie, także między regionami, z daleka jest
// ich mało, a z przybliżaniem przybywa. Widok startowy: 20 herbów bez dań (na telefonie bez nazw miast) i bez nałożeń,
// a dania wracają z filtrem kategorii. Adres serwera z gotową stroną: node scripts/check-country-icons.mjs http://localhost:4173 [folder na zrzuty]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [, , base = 'http://localhost:4173', out] = process.argv;
if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const views = {
  phone: { ks: [2.6, 3.3, 5, 9], ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } },
  // od ×4 gest na komputerze włącza fokus regionu
  desk: { ks: [2.6, 3.3, 3.8], ctx: { viewport: { width: 1440, height: 900 } } },
};
const areas = {
  south: ['Napoli', 'Roma', 'Aquila', 'Campobasso', 'Bari', 'Matera', 'Catanzaro', 'Palermo', 'Perugia', 'Napoli'],
  north: ['Bologna', 'Firenze', 'Genova', 'Torino', 'Aosta', 'Milano', 'Trento', 'Venezia', 'Trieste', 'Ancona', 'Bologna'],
};
let bad = 0;
const zoomed = Promise.all(Object.entries(views).flatMap(([view, v]) => Object.entries(areas).map(([area, cities]) => [`${view}-${area}`, v, cities])).map(async ([name, { ks, ctx }, cities]) => {
  const p = await (await browser.newContext(ctx)).newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base); await p.waitForSelector('#map .capital'); await p.waitForTimeout(1200);
  const k = () => p.evaluate(() => +(document.querySelector('#map g.viewport').getAttribute('transform').match(/scale\(([\d.]+)/)?.[1] ?? 1));
  // kółko w punkcie mapy (herb stolicy) aż do przybliżenia `to`
  const wheel = async (city, to) => {
    for (let i = 0; i < 12; i++) {
      const now = await k(); if (Math.abs(now / to - 1) < 0.01) break;
      await p.evaluate(([city, dy]) => {
        const svg = document.querySelector('#map'), t = [...svg.querySelectorAll('.capital')].find((c) => c.textContent.includes(city));
        const m = t.getScreenCTM();
        svg.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: m.e, clientY: m.f, bubbles: true, cancelable: true }));
      }, [city, Math.max(-400, Math.min(400, -Math.log2(to / now) / 0.002))]);
      await p.waitForTimeout(60);
    }
  };
  for (const c of cities) { await wheel(c, 1); await wheel(c, 2.5); await p.waitForTimeout(250); }
  await p.waitForTimeout(1500);
  const seen = [];
  for (const to of ks) {
    await wheel(cities[0], to); await p.waitForTimeout(900);
    const m = await p.evaluate(() => {
      const vis = (e) => e.checkVisibility() && e.getBoundingClientRect().width > 0;
      const its = [...document.querySelectorAll('#map .pi-place')].filter(vis).map((e) => ({ n: e.querySelector('text').textContent, r: ['.pi-icon .seamless-hit', '.pi-box'].map((s) => e.querySelector(s).getBoundingClientRect()) }));
      const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
      const over = []; its.forEach((a, i) => its.slice(i + 1).forEach((b) => { if (a.r.some((x) => b.r.some((y) => hit(x, y)))) over.push(`${a.n}/${b.n}`); }));
      return { regions: [...document.querySelectorAll('#map .place-icons')].filter(vis).length, places: its.length, pucks: [...document.querySelectorAll('#map .seamless-puck')].filter(vis).length, overlaps: over.length, over: over.slice(0, 4) };
    });
    seen.push(m.places); if (m.overlaps || !m.places) bad++;
    console.log(name, `x${(await k()).toFixed(1)}`, JSON.stringify(m));
    if (out) await p.screenshot({ path: `${out}/${name}-${to}.png` });
  }
  if (errs.length) { bad++; console.log(name, 'errors:', errs.slice(0, 3).join(' | ')); }
}));
await Promise.all(Object.entries(views).map(async ([view, { ctx }]) => {
  const p = await (await browser.newContext(ctx)).newPage();
  await p.goto(base); await p.waitForSelector('#map .capital-shield'); await p.waitForTimeout(1200);
  const look = () => p.evaluate(() => {
    const seen = (sel) => [...document.querySelectorAll(`#map ${sel}`)].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
    const crests = seen('.capital-shield');
    const over = crests.flatMap((a, i) => crests.slice(i + 1).filter((b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3)).length;
    return { crests: crests.length, names: seen('.capital-name').length, dishes: seen('.capital-dish').length, over };
  });
  const start = await look();
  if (out) await p.screenshot({ path: `${out}/${view}-start.png` });
  await p.evaluate(() => [...document.querySelectorAll('#filters button')].find((b) => /Dolc|Dessert|Sweet/i.test(b.textContent)).click()); await p.waitForTimeout(300);
  const filtered = await look();
  if (out) await p.screenshot({ path: `${out}/${view}-filter.png` });
  await p.evaluate(() => document.getElementById('filters-reset').click()); await p.waitForTimeout(300);
  const back = await look();
  const ok = start.crests === (view === 'phone' ? 13 : 20) && start.dishes === (view === 'phone' ? 7 : 0) && !start.over && start.names === (view === 'phone' ? 0 : 20) && filtered.dishes > 0 && filtered.crests === (view === 'phone' ? 20 - filtered.dishes : 20) && JSON.stringify(back) === JSON.stringify(start);
  if (!ok) bad++;
  console.log(`${view}-start`, ok ? 'ok' : 'FAIL', JSON.stringify({ start, filtered, back }));
}));
await zoomed;
await browser.close();
console.log(bad ? `FAIL (${bad})` : 'OK'); process.exit(bad ? 1 : 0);
