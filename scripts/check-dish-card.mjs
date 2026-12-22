// B-255: danie kliknięte w dużej kartce miejsca rozkłada się na niej, a „Fold it up”, Esc i „wstecz” je składają; ma
// własny adres. Z ?dishcard=off kartka się zamyka i danie otwiera się w panelu. Adres serwera i opcjonalnie katalog na zrzuty:
//   node scripts/check-dish-card.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2], shots = process.argv[3];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const desk = { viewport: { width: 1440, height: 900 } }, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function check(name, ctx, query) {
  const p = await (await browser.newContext(ctx)).newPage(), errs = [];
  p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${B}/${query}#explainer/capitals/roma/campagna`);
  const row = p.locator('.fm-card-dish .dish-row').first();
  await row.waitFor(); await p.waitForTimeout(1500);
  const want = (await row.locator('strong').textContent()).trim(), sheet = p.locator('.fm-unfold');
  await row.click();
  if (query) {
    await p.waitForFunction(() => location.hash.startsWith('#dish/') || document.querySelector('#panel h2.dish-name'));
    assert.equal(await sheet.count(), 0, name);
  } else {
    if (shots && !ctx.reducedMotion) for (const t of [150, 330, 520]) {
      // zatrzymany ruch: klatka nie zależy od obciążenia komputera
      await p.evaluate((ms) => document.querySelector('.fm-folds')?.getAnimations({ subtree: true }).forEach((a) => { a.pause(); a.currentTime = ms; }), t);
      await p.screenshot({ path: `${shots}/${name}-${t}.png` });
    }
    await p.evaluate(() => document.querySelector('.fm-folds')?.getAnimations({ subtree: true }).forEach((a) => a.play()));
    await p.waitForFunction(() => !document.querySelector('.fm-folds'));
    assert.equal((await sheet.locator('> .panel .dish-name').textContent()).trim(), want, name);
    const link = await p.evaluate(() => location.hash);
    assert.equal(link, '#explainer/capitals/roma/campagna/pecorino-romano', `${name}: adres dania`);
    if (shots) { await p.waitForTimeout(500); await p.screenshot({ path: `${shots}/${name}.png` }); }
    await sheet.locator('[data-mark=tried]').click();
    assert.equal(await sheet.locator('[data-mark=tried]').getAttribute('aria-pressed'), 'true', `${name}: oznaczenie`);
    await sheet.locator('[data-back-to]').click();
    await sheet.waitFor({ state: 'detached' });
    assert.equal(await p.locator('.fm-card').count(), 1, `${name}: kartka miejsca zostaje`);
    const hash = () => p.evaluate(() => location.hash), gone = () => sheet.waitFor({ state: 'detached' }), cards = () => p.locator('.fm-card').count();
    const back = await hash();
    assert.doesNotMatch(back, /pecorino/, `${name}: adres po złożeniu`);
    await row.click(); await sheet.waitFor(); await p.keyboard.press('Escape'); await gone();
    assert.equal(await cards(), 1, `${name}: Esc składa tylko danie`);
    await row.click(); await sheet.waitFor(); await p.goBack(); await gone();
    assert.equal(await cards(), 1, `${name}: „wstecz” składa tylko danie`); assert.equal(await hash(), back, name);
    await p.goForward(); await sheet.waitFor(); assert.equal(await hash(), link, `${name}: „dalej”`);
    // przeładowanie zostawia danie, a „wstecz” dalej idzie po jednym kroku: danie, kartka, mapa
    await p.reload(); await sheet.locator('> .panel .dish-name').waitFor(); await p.waitForTimeout(1500);
    assert.equal(await hash(), link, `${name}: przeładowanie`);
    await p.goBack(); await gone(); assert.equal(await cards(), 1, `${name}: „wstecz” po przeładowaniu`);
    // strzałka i „Back to the map” przy rozłożonym daniu
    await row.click(); await sheet.waitFor(); await p.locator('.fm-card-next').click(); await gone();
    await p.waitForFunction(() => !document.querySelector('.fm-card h2')?.getAttribute('aria-label')?.includes('Campagna'));
    await p.locator('.fm-card-prev').click(); await row.waitFor();
    await row.click(); await sheet.waitFor(); await p.locator('.fm-card-x').click(); await p.locator('.fm-card').waitFor({ state: 'detached' });
    await p.waitForTimeout(1000);
    assert.equal(await cards(), 0, `${name}: kartka się zamyka`); assert.doesNotMatch(await hash(), /pecorino/, name);
    // link do dania na kartce w nowej karcie przeglądarki
    const q = await p.context().newPage(); await q.goto(`${B}/${link}`);
    assert.equal((await q.locator('.fm-unfold > .panel .dish-name').textContent()).trim(), want, `${name}: link`);
    await q.waitForTimeout(1000); await q.goBack(); await q.locator('.fm-unfold').waitFor({ state: 'detached' }); assert.equal(await q.locator('.fm-card').count(), 1, `${name}: „wstecz” z linku`);
  }
  assert.deepEqual(errs, [], name);
  console.log(`ok ${name}: ${want}`);
}
/** B-257: ikona dania na mapie regionu (komputer). Abbacchio jest też przy Testaccio, więc widać, czy kartka jest z klikniętego miejsca */
async function icon(name, ctx, query) {
  const p = await (await browser.newContext(ctx)).newPage(); p.setDefaultTimeout(20000);
  await p.goto(`${B}/${query}#explainer/capitals/roma`);
  const puck = p.locator('#map .pi-place', { hasText: 'Campagna Romana' }).locator('.seamless-puck[aria-label^="Abbacchio"]');
  await puck.waitFor(); await p.waitForTimeout(2500);
  const b = await puck.locator('circle').first().boundingBox();
  await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  if (query) { await p.waitForFunction(() => location.hash.startsWith('#dish/abbacchio')); assert.equal(await p.locator('.fm-card').count(), 0, name); }
  else {
    const sheet = p.locator('.fm-unfold');
    await sheet.waitFor();
    assert.match(await p.evaluate(() => location.hash), /^#explainer\/capitals\/roma\/campagna\/abbacchio/, name);
    assert.match(await sheet.locator('> .panel .dish-name').textContent(), /^Abbacchio/, name);
    await p.goBack(); await sheet.waitFor({ state: 'detached' }); assert.equal(await p.locator('.fm-card').count(), 1, `${name}: „wstecz” do kartki`);
    await p.goBack(); await p.locator('.fm-card').waitFor({ state: 'detached' });
    assert.equal(await p.evaluate(() => location.hash), '#explainer/capitals/roma', `${name}: „wstecz” do mapy`);
  }
  console.log(`ok ${name}`);
}
/** B-257: panel regionu: nagłówek miejsca otwiera kartkę, danie pod nim kartkę z rozłożonym daniem, stolica swoją planszę */
async function panel(name, ctx, query) {
  const p = await (await browser.newContext(ctx)).newPage(); p.setDefaultTimeout(20000);
  await p.goto(`${B}/${query}#explainer/capitals/palermo`);
  const hash = () => p.evaluate(() => location.hash), group = (t) => p.locator('.pg', { has: p.locator('h4', { hasText: t }) });
  await group('Catania').waitFor(); await p.waitForTimeout(1500);
  const vig = await p.locator('svg.pg-vig').evaluateAll((e) => e.map((x) => { const r = x.getBoundingClientRect(), h = x.closest('button').getBoundingClientRect(); return r.width > 50 && r.left >= h.left && r.bottom <= h.bottom + 1 && x.querySelector('.vig').getBBox().width > 20; }));
  assert.ok(vig.length > 5 && vig.every(Boolean), `${name}: winiety w nagłówkach`);
  assert.ok(await group('Palermo').locator('.dish-row').count() > 4, `${name}: dania stolicy pod nią`);
  await group('Catania').locator('.pg-head').click(); await p.locator('.fm-card').waitFor();
  assert.equal(await hash(), '#explainer/capitals/palermo/catania', name); assert.equal(await p.locator('.fm-unfold').count(), 0, name);
  await p.goBack(); await p.locator('.fm-card').waitFor({ state: 'detached' });
  await group('Catania').locator('.dish-row').click(); await p.locator('.fm-unfold').waitFor();
  assert.equal(await hash(), '#explainer/capitals/palermo/catania/pasta-alla-norma', name);
  await p.locator('.fm-unfold [data-mark=tried]').click(); await p.locator('.fm-card-x').click(); await p.locator('.fm-card').waitFor({ state: 'detached' });
  await group('Catania').locator('.mark-tried').waitFor();
  await group('Palermo').locator('.pg-head').click(); await p.locator('.xp-overlay .cp-stage canvas').first().waitFor();
  console.log(`ok ${name}`);
}
// po dwa naraz: animacje 3D na obciążonym komputerze inaczej nie mieszczą się w limitach
const cases = [['komputer', desk, ''], ['telefon', phone, ''], ['ograniczony-ruch', { ...desk, reducedMotion: 'reduce' }, ''], ['wylaczone', desk, '?dishcard=off'], ['ikona', desk, '', icon], ['panel', desk, '', panel], ['ikona-wylaczone', desk, '?dishcard=off', icon]], res = [];
while (cases.length) res.push(...await Promise.allSettled(cases.splice(0, 2).map(([n, c, q, f = check]) => f(n, c, q))));
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
