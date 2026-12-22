// Pasty rzymskie: na telefonie stuknięta warstwa i jej opis są razem na ekranie, a pod diagramem są lokale dla dania.
// Adres serwera z gotową stroną (npm run build && npm run preview): node scripts/check-roman-pasta.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const open = async (opts, url) => {
  const p = await (await browser.newContext(opts)).newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
  await p.goto(B + url);
  await p.locator('.rp-diagram:not(.rp-plated)').waitFor();
  await p.waitForTimeout(900); // warstwy dojeżdżają na miejsce
  return p;
};
try {
  const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, '/#explainer/roman-pasta/carbonara');
  const box = (sel) => p.locator(sel).boundingBox();
  const node = await box('.rp-n-amatriciana');
  assert.ok(node.x + node.width <= 390 - 12, 'przełącznik dań mieści się na ekranie');
  for (const part of ['pepper', 'sauce', 'bowl']) {
    await p.locator(`.rp-layer[data-part=${part}] .rp-outline`).last().tap({ position: { x: 120, y: 30 } });
    await p.locator(`.rp-layer[data-part=${part}].rp-sel`).waitFor();
    await p.waitForTimeout(900);
    const sheet = await box('.rp-panel'), layer = await box(`.rp-layer[data-part=${part}] .rp-outline >> nth=-1`);
    assert.ok(sheet.y > 300 && Math.abs(sheet.y + sheet.height - 844) < 2, `${part}: opis na dole ekranu`);
    assert.ok(layer.y > 0 && layer.y + layer.height / 2 < sheet.y, `${part}: warstwa nad opisem`);
    await p.locator('.rp-crumb').tap();
    await p.locator('.rp-panel:not(.rp-open)').waitFor();
  }
  assert.equal(await p.locator('.rp-eat li').count(), 6, 'lokale z carbonarą');
  await p.locator('.rp-node[data-dish=gricia]').tap();
  assert.equal(await p.locator('.rp-eat li').count(), 0, 'gricia bez lokali');
  assert.equal(await p.locator('.rp-heat').count(), 0, 'suwak tylko z ?heat');

  const d = await open({ viewport: { width: 1440, height: 900 } }, '/?heat#explainer/roman-pasta/carbonara');
  await d.locator('[data-heat]').click();
  const look = () => d.evaluate(() => ['runny', 'curds'].map((k) => Number(document.querySelector(`.rp-h-${k}`).getAttribute('opacity'))));
  assert.deepEqual(await look(), [0, 0], 'środek: krem');
  await d.locator('.rp-heat input').press('Home');
  assert.deepEqual(await look(), [1, 0], 'za chłodno');
  await d.locator('.rp-heat input').press('End');
  assert.deepEqual(await look(), [0, 1], 'za gorąco');
  await d.locator('.rp-crumb').click();
  assert.deepEqual(await look(), [0, 0], 'po wyjściu znów krem');
  console.log('ok pasty rzymskie');
} finally { await browser.close(); }
