// „Wstecz”, ✕ (przycisk „← Lazio”) i Esc z planszy stolicy na komputerze wracają do regionu, a następny „wstecz” do całych Włoch.
// Adres serwera z gotową stroną (npm run build && npm run preview): node scripts/check-board-back.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const see = (p) => p.evaluate(() => ({
  board: !!document.querySelector('.xp-overlay .cp-stage'), focus: document.querySelector('#map').classList.contains('region-focus'), hash: location.hash,
  title: document.querySelector('#panel h2')?.textContent.replace(/\s/g, ''), k: +(document.querySelector('.viewport, #map svg > g[transform]')?.getAttribute('transform')?.match(/scale\(([\d.]+)/)?.[1] ?? 1) }));
/** Czeka, aż stan będzie taki, jak trzeba; inaczej pokazuje, co widać. */
async function is(p, what, want) {
  for (let i = 0; i < 40; i++) { const v = await see(p); if (Object.entries(want).every(([k, x]) => v[k] === x)) { await p.waitForTimeout(900); break; } await p.waitForTimeout(150); }
  const v = await see(p);
  for (const [k, x] of Object.entries(want)) assert.equal(v[k], x, `${what}: ${k} (${JSON.stringify(v)})`);
}
const ROMA = '#explainer/capitals/roma', region = { board: false, focus: true, hash: ROMA, title: 'Lazio' }, board = { board: true, hash: ROMA }, italy = { board: false, focus: false, hash: '', title: 'Benvenuti' };
const start = async (reducedMotion, hash = '') => { const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion })).newPage(); p.bad = []; p.on('pageerror', (e) => p.bad.push(e.message)); await p.goto(B + '/' + hash); await p.locator('.capital').first().waitFor(); await p.waitForTimeout(1200); return p; };
const enter = async (p) => { const b = await p.locator('.capital', { hasText: /Roma/i }).first().boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await is(p, 'region', region); };
const open = async (p) => { await p.locator('#panel [data-explainer=capitals]').first().click(); await is(p, 'plansza', board); };
const search = async (p, q, name) => { await p.locator('input[type=search]').first().fill(q); await p.locator('[role=option]', { hasText: name }).first().click(); };

async function walk(motion) {
  const p = await start(motion), t = `ruch ${motion}`, k = (await see(p)).k;
  await enter(p); await open(p);
  assert.equal(await p.locator('[data-cp-back]').textContent(), '← Lazio');
  await p.goBack(); await is(p, `${t}: wstecz`, region);
  await p.goBack(); await is(p, `${t}: drugi wstecz`, { ...italy, k });
  await p.goForward(); await is(p, `${t}: dalej`, region);
  await p.goForward(); await is(p, `${t}: drugi dalej`, board);
  await p.locator('[data-cp-back]').click(); await is(p, `${t}: przycisk`, region);
  await open(p); await p.keyboard.press('Escape'); await is(p, `${t}: Esc`, region);
  await p.goBack(); await is(p, `${t}: wstecz po Esc`, { ...italy, k });
  assert.deepEqual(p.bad, []); console.log(`ok ${t}`);
}
async function other() {
  const p = await start('no-preference');
  await enter(p); await open(p);
  await search(p, 'lazio', 'Lazio'); await is(p, 'ten sam region z wyszukiwarki', region);
  await p.goBack(); await is(p, 'wstecz bez martwego kroku', italy);
  await enter(p); await open(p);
  await search(p, 'toscana', 'Tuscany'); await is(p, 'inny region', { board: false, focus: true, title: 'Tuscany' });
  await p.goBack(); await is(p, 'wstecz na planszę', board);
  await p.goBack(); await is(p, 'i na region', region);
  await p.goBack(); await is(p, 'i na Włochy', italy);
  assert.deepEqual(p.bad, []); console.log('ok wyszukiwarka');
}
async function reload() {
  const p = await start('no-preference');
  await enter(p); await open(p); await p.reload(); await is(p, 'przeładowanie', region);
  await p.goBack(); await is(p, 'wstecz po przeładowaniu', italy);
  const q = await start('no-preference', ROMA);
  await is(q, 'link', region); await open(q); await q.goBack(); await is(q, 'wstecz do linku', region);
  assert.deepEqual([...p.bad, ...q.bad], []); console.log('ok przeładowanie i link');
}
async function wheel() {
  const p = await start('no-preference'), b = await p.locator('.region[data-region="12"]').boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  for (let i = 0; i < 40 && !(await see(p)).focus; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(120); }
  await is(p, 'kółko', region); await open(p);
  await p.goBack(); await is(p, 'kółko: wstecz', region);
  await p.goBack(); await is(p, 'kółko: drugi wstecz', { board: false, focus: false, hash: '' });
  assert.deepEqual(p.bad, []); console.log('ok kółko');
}
const res = await Promise.allSettled([walk('no-preference'), walk('reduce'), other(), reload()]);
res.push(...await Promise.allSettled([wheel()]));
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
