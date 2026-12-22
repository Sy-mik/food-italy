// Objaśnienie otwarte z dania przy planszy stolicy: ✕, Esc i „wstecz” wracają do planszy z tym samym daniem, a następny
// „wstecz” do samej planszy. Adres serwera z gotową stroną: node scripts/check-board-explainer.mjs http://localhost:4173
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
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, desk = { viewport: { width: 1440, height: 900 } };
let failed = false;
for (const [n, o] of [['komputer', desk], ['komputer, ograniczony ruch', { ...desk, reducedMotion: 'reduce' }], ['telefon', phone]])
  await run(n, o).catch((e) => { failed = true; console.error(`BŁĄD ${n}: ${e.message}`); });
await browser.close();
process.exit(failed ? 1 : 0);
