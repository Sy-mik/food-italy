// Objaśnienie otwarte z dania przy planszy stolicy: ✕, Esc i „wstecz” wracają do planszy z tym samym daniem, a następny
// „wstecz” do samej planszy. To samo z dania na kartce miejsca i w książce stolicy (B-238). Adres serwera z gotową stroną: node scripts/check-board-explainer.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const see = (p) => p.evaluate(() => ({
  board: !!document.querySelector('.xp-overlay .cp-stage'), xp: !!document.querySelector('.xp-overlay:not(:has(.cp-stage))'),
  dish: document.querySelector('#panel .dish-name')?.textContent ?? '', hash: location.hash }));
async function is(p, what, want) {
  let v;
  for (let i = 0; i < 100; i++) { v = await see(p); if (Object.entries(want).every(([k, x]) => v[k] === x)) { await p.waitForTimeout(700); v = await see(p); break; } await p.waitForTimeout(150); }
  for (const [k, x] of Object.entries(want)) assert.equal(v[k], x, `${what}: ${k} (${JSON.stringify(v)})`);
}
const CITY = '#explainer/capitals/roma', DISH = '#dish/amatriciana';
const withDish = { board: true, xp: false, hash: DISH }, family = { board: false, xp: true };
async function run(name, opts) {
  const p = await (await browser.newContext(opts)).newPage(), bad = [];
  p.setDefaultTimeout(15000); p.on('pageerror', (e) => bad.push(e.message));
  await p.goto(`${B}/${CITY}`);
  if (!opts.hasTouch) await p.locator('#panel [data-explainer=capitals]').first().click();
  await is(p, 'plansza', { board: true });
  const dish = async () => { const b = await p.locator('.xp-overlay [aria-label$="Open the dish"][aria-label*="matriciana"]').first().boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await is(p, 'danie', withDish); };
  await dish();
  const open = async () => { await p.locator('#panel .deeper-tile[data-explainer=families]').click(); await is(p, 'objaśnienie', family); };
  await open(); await p.goBack(); await is(p, 'wstecz', withDish);
  await open(); await p.keyboard.press('Escape'); await is(p, 'Esc', withDish);
  await open(); await p.locator('.xp-overlay .xp-x').first().click(); await is(p, '✕', withDish);
  await p.goBack(); await is(p, 'wstecz z dania', { board: true, xp: false, dish: '' });
  assert.ok((await see(p)).hash.startsWith(CITY), 'adres planszy');
  // danie wybrane w objaśnieniu otwiera się na mapie, a „wstecz” idzie przez objaśnienie do planszy z daniem
  await dish(); await open();
  await p.locator('.fm-node[data-id="carbonara"]').click(); await p.locator('.xp-overlay [data-dish="carbonara"]').click(); await is(p, 'inne danie', { board: false, xp: false, hash: '#dish/carbonara' });
  await p.goBack(); await is(p, 'wstecz do objaśnienia', family);
  await p.goBack(); await is(p, 'i do planszy z daniem', withDish);
  await p.goBack(); await is(p, 'na koniec plansza', { board: true, dish: '' });
  assert.deepEqual(bad, []); console.log(`ok ${name}`);
}
/** B-238: objaśnienie z dania na kartce miejsca (`book`: w książce stolicy) wraca do tego dania, przewiniętego jak przed nim,
 *  a następny „wstecz” zdejmuje samo danie */
async function card(name, opts, book) {
  const p = await (await browser.newContext(opts)).newPage(), bad = [], body = p.locator('.fm-unfold > .panel'), xp = p.locator('.xp-overlay:not(:has(.cp-stage))');
  p.setDefaultTimeout(20000); p.on('pageerror', (e) => bad.push(e.message));
  await p.goto(`${B}/${CITY}${book ? '' : '/campagna'}`);
  if (book) {
    const icon = p.locator(opts.hasTouch ? '.cp .fm [data-key="roma"] .pi-icon' : '.pi-capital .seamless-sticker[data-key="roma"][tabindex="0"] .pi-icon .seamless-hit').first();
    await icon.waitFor({ state: 'attached' }); await p.waitForTimeout(2500);
    const b = await icon.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await (opts.hasTouch ? p.touchscreen.tap(...b) : p.mouse.click(...b));
    await p.locator('.cb-line .dish-row').first().click();
  } else await p.locator('.fm-card-dish .dish-row').first().click();
  const ready = async () => { await xp.waitFor({ state: 'detached' }); await body.locator('.dish-name').waitFor(); await p.waitForFunction(() => !document.querySelector('.fm-folds, .cb-leaf, .xp-leaving')); await p.waitForTimeout(700); };
  const now = () => body.evaluate((e) => ({ dish: e.querySelector('.dish-name').textContent, hash: location.hash, page: history.state.fmBook?.page, hidden: getComputedStyle(e).visibility, inert: !!e.closest('[inert]') }));
  await ready(); await p.waitForTimeout(1000);
  // style planszy nie wchodzą w danie: nagłówki mają odstęp, a przyciski na scenie 8-bit jasny napis
  assert.notEqual(await body.locator('h3').first().evaluate((e) => getComputedStyle(e).marginTop), '0px', `${name}: odstęp nagłówka`);
  const act = body.locator('.pixel-act'); if (await act.count()) assert.equal(await act.first().evaluate((e) => getComputedStyle(e).color), 'rgb(255, 248, 230)', `${name}: napis na scenie`);
  const link = body.locator(`[data-explainer=${book ? 'roman-pasta' : 'aging'}]`).first(); await link.scrollIntoViewIfNeeded();
  const want = await now();
  for (const [how, back] of [['wstecz', () => p.goBack()], ['✕', () => xp.locator('.xp-x').first().click()], ['Esc', () => p.keyboard.press('Escape')]]) {
    await link.click(); await xp.locator('.xp-x').first().waitFor(); await p.waitForTimeout(500);
    await back(); await ready(); assert.deepEqual(await now(), want, `${name}: ${how}`);
    assert.ok(await link.evaluate((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }), `${name}: ${how}: przewinięcie`);
  }
  // „dalej” na objaśnienie i ✕: danie otwiera się znowu ze swojego wpisu
  await p.goForward(); await xp.locator('.xp-x').first().waitFor(); await p.waitForTimeout(900); await xp.locator('.xp-x').first().click(); await ready(); assert.deepEqual(await now(), want, `${name}: dalej i ✕`);
  // odnośnik do paszportu w daniu tak samo
  await body.locator('.mark-region').click(); await xp.locator('.xp-x').first().waitFor(); await p.waitForTimeout(500); await p.goBack(); await ready(); assert.equal((await now()).dish, want.dish, `${name}: paszport`);
  await p.goBack(); await body.waitFor({ state: 'detached' }); assert.equal(await p.locator(book ? '.cb' : '.fm-card').count(), 1, `${name}: zostaje to, na czym leżało danie`);
  assert.deepEqual(bad, []); console.log(`ok ${name}`);
}
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, desk = { viewport: { width: 1440, height: 900 } };
let failed = false;
for (const [n, o] of [['komputer', desk], ['komputer, ograniczony ruch', { ...desk, reducedMotion: 'reduce' }], ['telefon', phone]])
  await run(n, o).catch((e) => { failed = true; console.error(`BŁĄD ${n}: ${e.message}`); });
for (const [n, o, book] of [['kartka, komputer', desk], ['kartka, telefon', phone], ['książka, komputer', desk, true], ['książka, telefon', phone, true]])
  await card(n, o, book).catch((e) => { failed = true; console.error(`BŁĄD ${n}: ${e.message}`); });
await browser.close();
process.exit(failed ? 1 : 0);
