// „Family” reaguje na mysz: zakładka, danie w drzewie i ✕ (22 grudnia 2026 blokował je styl mapy regionu o tej samej klasie).
// Adres serwera z gotową stroną (npm run build && npm run preview): node scripts/check-family.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  p.setDefaultTimeout(15000);
  // region z mapą z papieru najpierw, żeby jej style na pewno były wczytane
  await p.goto(`${B}/#explainer/capitals/roma`);
  await p.locator('#panel [data-explainer=capitals]').first().click();
  await p.locator('.xp-overlay .fm').first().waitFor({ state: 'attached' });
  await p.evaluate(() => { location.hash = '#explainer/families/amatriciana'; });
  await p.locator('.fm-node[data-id="carbonara"]').click();
  await p.locator('.xp-overlay [data-dish="carbonara"]').waitFor();
  await p.locator('.fm-tab[data-fam]').first().click();
  await p.locator('.fm-node[data-id="carbonara"]').waitFor({ state: 'detached' });
  await p.locator('.xp-overlay .xp-x').click();
  await p.locator('.xp-overlay').waitFor({ state: 'detached' });
  assert.ok(!(await p.evaluate(() => location.hash)).startsWith('#explainer/families'));
  console.log('ok Family');
} finally { await browser.close(); }
