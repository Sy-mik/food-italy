// Stolice regionów w wyszukiwarce: miasto (po włosku i po angielsku) jest pierwszym wynikiem i otwiera swój region.
// Adres serwera z gotową stroną (npm run build && npm run preview):
//   node scripts/check-search.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(B);
  for (const [q, first] of [['roma', /^Rome City · Lazio/], ['Florence', /^Florence City · Tuscany/], ['aquila', /^L'Aquila City · Abruzzo/], ['lazio', /^Lazio Region/], ['guanciale', /^Spaghetti alla carbonara/], ['rennet', /^Pecorino romano/], ['romagna', /^Emilia-Romagna Region/], ['carbonara', /^Spaghetti alla carbonara/]]) {
    await p.fill('#search-input', q);
    assert.match((await p.locator('#search [role=option]').first().locator('.sr-text').innerText()).replace(/\s+/g, ' ').trim(), first, q);
  }
  await p.fill('#search-input', 'roma');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => location.hash === '#explainer/capitals/roma');
  console.log('ok wyszukiwarka');
} finally { await browser.close(); }
