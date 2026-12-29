// Planer wokół dań „Want to try” (docs/PLAN-PLANER.md): karta → lista → plan, link z daniami, danie bez lokalu; lokale na
// karcie zaraz po „How to order it”. Adres serwera i opcjonalnie katalog na zrzuty:
//   node scripts/check-plan.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2], shots = process.argv[3];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const errs = [];
const open = async (ctx, want = []) => {
  const c = await browser.newContext(ctx);
  // tylko przy pierwszym wejściu, żeby test widział zapisy strony
  await c.addInitScript((ids) => { const k = 'flavours-of-italy:progress:v1'; if (ids.length && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ v: 1, marks: Object.fromEntries(ids.map((id) => [id, 'want'])) })); }, want);
  const p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.message));
  return p;
};
const hash = (p) => p.evaluate(() => location.hash);
const picks = (p) => p.locator('.plan-picks .plan-dish').evaluateAll((xs) => Object.fromEntries(xs.map((x) => [x.getAttribute('href').slice(6), x.querySelector('small').textContent])));

async function journey(name, ctx) {
  const p = await open(ctx);
  await p.goto(`${B}/#dish/carbonara`);
  const card = p.locator('#panel');
  await card.locator('.eat').waitFor();
  const heads = await card.locator('h3').allTextContents(), at = (t) => heads.indexOf(t);
  assert.equal(at('Where to eat it'), at('How to order it') + 1, `${name}: ${heads}`);
  assert.equal(await card.locator('.eat > .eat-list > li').count(), 3, `${name}: trzy lokale, reszta zwinięta`);
  const link = card.locator('.mark-plan');
  assert.equal(await link.isVisible(), false, `${name}: bez oznaczenia nie ma linku`);
  await card.locator('[data-mark=want]').click(); await link.waitFor();
  assert.equal(await link.textContent(), 'Plan a trip with 1 dish from your list');
  assert.ok(await link.evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 4)); }), `${name}: link do planu w kadrze`);
  if (shots) await p.screenshot({ path: `${shots}/${name}-karta.png` });
  await link.click(); await p.locator('.plan-picks').waitFor();
  assert.equal(await hash(p), '#plan/lazio:2', name);
  assert.match((await picks(p)).carbonara, /^Day 1 · Rome$/, name);
  if (shots) { await p.screenshot({ path: `${shots}/${name}-plan.png` }); await p.locator('.plan-day').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${shots}/${name}-dzien.png` }); }
  await p.goBack(); await p.locator('.plan-root').waitFor({ state: 'detached' });
  assert.equal(await hash(p), '#dish/carbonara', `${name}: „wstecz” wraca do karty`);
}

async function list() {
  // cztery dania Rzymu, jedno z innego regionu z lokalem i jedno bez lokalu
  const want = ['carbonara', 'suppli', 'maritozzo', 'carciofi-alla-giudia', 'arancine', 'ribollita'];
  const p = await open({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }, want);
  await p.goto(`${B}/#plan`); await p.locator('.plan-day').first().waitFor();
  assert.equal(await hash(p), '#plan/lazio:2,sicilia:2');
  const got = await picks(p);
  assert.equal(got.ribollita, 'Tuscany · no place on our list yet');
  assert.match(got.arancine, /^Day [34] · /);
  const rome = ['carbonara', 'suppli', 'maritozzo', 'carciofi-alla-giudia'].map((id) => got[id]);
  assert.ok(rome.every((x) => /^Day [12] · /.test(x)), rome.join()); assert.equal(new Set(rome).size, 2, 'dania nie stoją wszystkie w jednym dniu');
  if (shots) { await p.waitForLoadState('networkidle'); await p.screenshot({ path: `${shots}/lista.png` }); }
  await p.locator('[data-copy]').click(); await p.getByText('Copied').waitFor();
  const url = await p.evaluate(() => navigator.clipboard.readText());
  await p.locator('[data-act=remove][data-code="19"]').click();
  assert.equal((await picks(p)).arancine, 'Add Sicily to eat it there');
  await p.locator('[data-act=remove][data-code="12"]').click();
  assert.equal(await hash(p), '#plan', 'usunięte regiony same nie wracają');

  // odbiorca bez listy widzi ten sam plan, a jego lista rośnie dopiero po kliknięciu
  const q = await open({ viewport: { width: 1440, height: 900 } });
  await q.goto(url); await q.locator('.plan-day').first().waitFor();
  assert.deepEqual(await picks(q), got);
  const saved = () => q.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('flavours-of-italy:progress:v1') ?? '{"marks":{}}').marks).sort());
  assert.deepEqual(await saved(), []);
  await q.locator('[data-act=more][data-code="12"]').click();
  assert.match(await hash(q), /^#plan\/lazio:3,sicilia:2\/carbonara,|^#plan\/lazio:3,sicilia:2\/\w/, 'zmiana dni nie gubi dań z linku');
  await q.locator('[data-keep]').click();
  assert.deepEqual(await saved(), [...want].sort()); assert.equal(await hash(q), '#plan/lazio:3,sicilia:2');
}

async function edges() {
  const p = await open({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${B}/#plan//carbonara`); await p.locator('.plan-day').first().waitFor();
  assert.equal(await hash(p), '#plan/lazio:2/carbonara', 'link ze strony dania');
  const q = await open({ viewport: { width: 1440, height: 900 } });
  await q.goto(`${B}/#plan/lazio:3`); await q.locator('.plan-day').nth(2).waitFor();
  assert.equal(await hash(q), '#plan/lazio:3'); assert.equal(await q.locator('.plan-picks').count(), 0);
  assert.equal(await q.locator('.plan-day').first().locator('.plan-try-head').first().textContent(), 'Try today', 'bez listy plan jak dawniej');
  const r = await open({ viewport: { width: 1440, height: 900 } }, ['ribollita']);
  await r.goto(`${B}/#dish/ribollita`); await r.locator('#panel [data-mark=want]').waitFor();
  assert.equal(await r.locator('#panel .mark-plan').isVisible(), false, 'lista bez lokali nie prowadzi do pustego planu');
}

const res = await Promise.allSettled([journey('komputer', { viewport: { width: 1440, height: 900 } }).then(() => journey('telefon', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })), list().then(edges)]);
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
if (errs.length) { console.error('błędy strony:', errs); process.exitCode = 1; }
if (!process.exitCode) console.log('ok: planer z listą dań');
