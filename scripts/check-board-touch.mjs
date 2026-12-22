// Telefon: stuknięcie tuż nad i pod krążkiem dania na planszy (pole 44 px) otwiera to danie, a każdy krążek otwiera swoje.
// Adres serwera z gotową stroną (npm run build && npm run preview): node scripts/check-board-touch.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
async function city(name, place) {
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })).newPage();
  await p.goto(`${B}/#explainer/capitals/${name}`);
  const row = p.locator('.xp-overlay .pi-place', { hasText: place }).first().locator('.pi-pucks:not(.pi-crowded) .seamless-puck');
  await row.first().waitFor(); await p.waitForTimeout(2000);
  const seen = new Set(), n = await row.count();
  for (let i = 0; i < n; i++) for (const dy of i ? [0] : [0, -20, 20]) {
    const b = await row.nth(i).locator('circle, image').first().boundingBox(), want = (await row.nth(i).getAttribute('aria-label')).split('. ')[0];
    await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2 + dy); await p.waitForTimeout(700);
    assert.match(await p.evaluate(() => location.hash), /^#dish\//, `${place}: ${want}, przesunięcie ${dy}`);
    const h = await p.evaluate(() => document.querySelector('#panel h2')?.textContent.replace(/\s+/g, ' ').trim());
    assert.equal(h, want, `${place}: przesunięcie ${dy}`); seen.add(h);
    await p.goBack(); await p.waitForTimeout(700);
  }
  assert.equal(seen.size, n); console.log(`ok ${place}: ${n}`);
}
const res = await Promise.allSettled([city('roma', 'Campagna Romana'), city('napoli', 'Sorrento'), city('ancona', 'Ascoli Piceno')]);
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
