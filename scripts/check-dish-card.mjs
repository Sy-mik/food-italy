// B-255: danie kliknięte w dużej kartce miejsca rozkłada się na niej, a „Fold it up”, Esc i „wstecz” je składają; ma
// własny adres. B-261: danie z mapy regionu i z panelu otwiera się na środku. Z ?dishcard=off kartka się zamyka i danie otwiera się w panelu. Adres serwera i opcjonalnie katalog na zrzuty:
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
/** B-261: ikona dania na mapie regionu (komputer) otwiera danie na środku, z mapką regionu i winietami jego miejsc */
async function icon(name, ctx, query) {
  const p = await (await browser.newContext(ctx)).newPage(), errs = []; p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${B}/${query}#explainer/capitals/roma`);
  const puck = p.locator('#map .pi-place', { hasText: 'Campagna Romana' }).locator('.seamless-puck[aria-label^="Abbacchio"]');
  await puck.waitFor(); await p.locator('.place-sec h3').waitFor(); await p.waitForTimeout(2500);
  const hash = () => p.evaluate(() => location.hash), card = p.locator('.dc'), region = '#explainer/capitals/roma', dish = '#dish/abbacchio';
  const click = async () => { const b = await puck.locator('.seamless-hit').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  await click(); await p.waitForFunction((h) => location.hash === h, dish);
  if (query) { assert.equal(await card.count(), 0, name); await p.locator('#panel h2.dish-name').waitFor(); }
  else {
    const gone = async (h) => { await card.waitFor({ state: 'detached' }); await p.waitForFunction((x) => location.hash === x, h); await p.locator('#panel[data-kind=region]').waitFor(); };
    await card.locator('[data-dc-place]').nth(1).waitFor(); await p.waitForFunction(() => !document.querySelector('.fm-folds'));
    assert.equal(await card.locator('[data-dc-place]').count(), 2, `${name}: dwa miejsca`); assert.equal(await card.locator('.dc-map circle').count(), 2, `${name}: punkty`);
    if (shots) await p.screenshot({ path: `${shots}/srodek.png` });
    await p.keyboard.press('Escape'); await gone(region);
    await click(); await card.waitFor(); await p.mouse.click(8, 500); await gone(region);
    await click(); await card.locator('.fm-unfold > .panel [data-dc-region]').click(); await gone(region);
    await click(); await card.waitFor(); await p.goBack(); await gone(region); await p.goForward(); await card.waitFor();
    // miejsce nad daniem: Esc i „wstecz” wracają do dania
    for (const back of [async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(300); if (await p.locator('.fm-card').count()) await p.keyboard.press('Escape'); }, () => p.goBack()]) {
      await card.locator('.fm-unfold > .panel [data-dc-place=campagna]').click(); await p.locator('.fm-card').waitFor(); assert.equal(await hash(), `${region}/campagna`, name);
      await back(); await p.locator('.fm-card').waitFor({ state: 'detached' }); await p.waitForFunction((h) => location.hash === h, dish); await p.waitForTimeout(900);
      assert.equal(await card.count(), 1, `${name}: danie zostaje pod miejscem`);
    }
    // plansza miasta z kartki zajmuje panel; po „wstecz” danie jest widać w kartce albo w panelu
    const board = card.locator('.fm-unfold > .panel [data-explainer=capitals]').first();
    if (await board.count()) { await board.click(); await p.locator('.xp-overlay').waitFor(); assert.equal(await card.count(), 0, name); await p.goBack(); await p.locator('.xp-overlay').waitFor({ state: 'detached' }); await p.locator('.dc .dish-name, #panel h2.dish-name').first().waitFor(); }
  }
  if (!query) {
    // objaśnienie z kartki: ✕/Esc i „wstecz” wracają do dania na środku, także za drugim razem; potem „wstecz” zamyka kartkę
    await p.goto('about:blank'); await p.goto(`${B}/${region}`);
    await p.locator('.place-sec h3').first().waitFor(); await p.waitForTimeout(1500); await p.locator('#panel .dish-row[data-id=carbonara]:visible').first().click(); const deep = card.locator('.fm-unfold > .panel [data-explainer=roman-pasta]').first();
    for (const back of [() => p.keyboard.press('Escape'), () => p.goBack(), () => p.locator('.xp-overlay .xp-x').first().click()]) {
      await p.waitForFunction(() => !document.querySelector('.fm-folds')); await deep.click(); await p.locator('.xp-overlay').waitFor(); await p.waitForTimeout(500);
      await back(); await p.locator('.xp-overlay').waitFor({ state: 'detached' }); await p.waitForTimeout(900);
      assert.equal(await card.count(), 1, `${name}: danie po objaśnieniu`); assert.equal(await hash(), '#dish/carbonara', name);
    }
    // jedno „wstecz” zdejmuje danie: ✕ objaśnienia nie zostawia po sobie martwego wpisu (B-238)
    await p.goBack(); await card.waitFor({ state: 'detached' }); await p.waitForFunction((h) => location.hash === h, region);
  }
  assert.deepEqual(errs, [], name);
  console.log(`ok ${name}`);
}
/** B-257: panel regionu: nagłówek miejsca otwiera kartkę, danie pod nim kartkę dania (B-261), stolica swoją planszę */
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
  const row = group('Catania').locator('.dish-row'); await row.click(); await p.locator('.dc').waitFor();
  assert.equal(await hash(), '#dish/pasta-alla-norma', name);
  // link „See this place on the map” otwiera kartkę miejsca, „wstecz” wraca do dania na środku
  await p.locator('.dc .fm-unfold > .panel [data-story] a[href^="#explainer/capitals/"]').first().click(); await p.locator('.fm-card').waitFor();
  await p.goBack(); await p.locator('.fm-card').waitFor({ state: 'detached' }); await p.locator('.dc').waitFor(); assert.equal(await hash(), '#dish/pasta-alla-norma', `${name}: powrót z linku`);
  await p.waitForFunction(() => !document.querySelector('.fm-folds'));
  await p.locator('.dc .fm-unfold > .panel [data-mark=tried]').click(); const top = await p.locator('#panel').evaluate((e) => e.scrollTop);
  await p.locator('.dc-x').click(); await p.locator('.dc').waitFor({ state: 'detached' });
  assert.equal(await p.locator('#panel').evaluate((e) => e.scrollTop), top, `${name}: przewinięcie panelu`); assert.ok(await row.evaluate((e) => e === document.activeElement), `${name}: fokus wraca`);
  await group('Catania').locator('.mark-tried').waitFor();
  await group('Palermo').locator('.pg-head').click(); await p.locator('.xp-overlay .cp-stage canvas').first().waitFor();
  console.log(`ok ${name}`);
}
// po dwa naraz: animacje 3D na obciążonym komputerze inaczej nie mieszczą się w limitach
const cases = [['komputer', desk, ''], ['telefon', phone, ''], ['ograniczony-ruch', { ...desk, reducedMotion: 'reduce' }, ''], ['wylaczone', desk, '?dishcard=off'], ['ikona', desk, '', icon], ['panel', desk, '', panel], ['ikona-wylaczone', desk, '?dishcard=off', icon]], res = [];
while (cases.length) res.push(...await Promise.allSettled(cases.splice(0, 2).map(([n, c, q, f = check]) => f(n, c, q))));
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
