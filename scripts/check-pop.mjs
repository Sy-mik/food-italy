// ?pop: winiety wstają raz po wejściu w region (plansza z fokusu ich nie powtarza), a bez flagi i przy ograniczonym ruchu stoją
// od razu:  node scripts/check-pop.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
// każda zmiana klasy ikon, bez powtórzeń: L leżą, W wstają
const watch = () => {
  window.seen = '';
  new MutationObserver((ms) => { for (const { target: t } of ms) { const c = t.classList?.contains('pi-flat') ? 'L' : t.classList?.contains('pi-rise') ? 'W' : ''; if (c && !window.seen.endsWith(c)) window.seen += c; } })
    .observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
};
const folded = (p) => p.locator('.place-icons .pi-art').evaluateAll((els) => els.filter((e) => e.getClientRects().length && new DOMMatrix(getComputedStyle(e).transform).d < 0.99).length);
async function visit(name, query, opt, want) {
  const p = await (await browser.newContext({ viewport: { width: 1360, height: 860 }, ...opt })).newPage(), bad = [];
  p.on('pageerror', (e) => bad.push(e.message));
  await p.addInitScript(watch);
  await p.goto(`${B}/${query}#explainer/capitals/palermo`);
  await p.locator('.place-icons.seamless-focused, .fm-map .place-icons').first().waitFor({ state: 'attached' });
  await p.waitForTimeout(3000);
  assert.equal(await p.evaluate(() => window.seen), want, `${name}: wejście w region`);
  if (!opt.isMobile) {
    await p.locator('#panel [data-explainer=capitals]').first().click();
    await p.locator('.fm-map .place-icons').first().waitFor({ state: 'attached' });
    await p.waitForTimeout(1000);
    assert.equal(await p.evaluate(() => window.seen), want, `${name}: plansza nie podnosi ich drugi raz`);
  }
  assert.equal(await folded(p), 0, `${name}: wszystkie stoją`);
  assert.deepEqual(bad, []);
  console.log('ok', name);
}
// wejście przewijaniem: wstają najwyżej raz (tylko gdy przed fokusem nie było ich widać) i na końcu stoją
async function scroll() {
  const p = await browser.newPage({ viewport: { width: 1360, height: 860 } });
  await p.addInitScript(watch);
  await p.goto(`${B}/?pop`);
  await p.waitForTimeout(2500);
  const r = await p.locator('#map').boundingBox();
  await p.mouse.move(r.x + r.width * 0.5, r.y + r.height * 0.55);
  const focused = p.locator('.place-icons.seamless-focused');
  for (let i = 0; i < 24 && !(await focused.count()); i++) { await p.mouse.wheel(0, -240); await p.waitForTimeout(150); }
  assert.equal(await focused.count(), 1, 'przewijanie: region złapał fokus');
  await p.waitForTimeout(2000);
  assert.match(await p.evaluate(() => window.seen), /^(LW)?$/, 'przewijanie: najwyżej raz');
  assert.equal(await folded(p), 0, 'przewijanie: wszystkie stoją');
  console.log('ok przewijanie');
}
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const res = await Promise.allSettled([scroll(), visit('komputer', '?pop', {}, 'LW'), visit('telefon', '?pop', phone, 'LW'), visit('ograniczony ruch', '?pop', { reducedMotion: 'reduce' }, ''), visit('bez flagi', '', {}, '')]);
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
