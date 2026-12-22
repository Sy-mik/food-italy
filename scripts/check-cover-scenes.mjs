// Karta Bronte pokazuje na zmianę dwa obrazy w stylu okładek, a ?scenes=b trzyma jeden. Adres serwera:
//   node scripts/check-cover-scenes.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
/** wariant (b, c) przy czterech otwarciach karty: pierwsze z adresu, następne po przejściu dalej i z powrotem */
async function seen(query, ctx) {
  const p = await (await browser.newContext(ctx)).newPage(), errs = [], out = [];
  p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${B}/${query}#explainer/capitals/palermo/bronte`);
  const img = p.locator('.fm-card-scene image');
  for (let i = 0; i < 4; i++) {
    const href = await img.getAttribute('href');
    assert.equal(await p.evaluate(async (u) => (await fetch(u)).status, href), 200, href);
    out.push(/bronte-(\w)/.exec(href)[1]);
    await p.locator('.fm-card-next').click(); await img.waitFor({ state: 'detached' });
    await p.locator('.fm-pop').waitFor(); // sąsiad ma swoją dotychczasową scenę
    await p.locator('.fm-card-prev').click(); await img.waitFor();
  }
  assert.deepEqual(errs, []);
  return out.join('');
}
const desk = { viewport: { width: 1440, height: 900 } };
const [free, pinned] = await Promise.all([seen('', desk), seen('?scenes=b', desk)]);
assert.match(free, /^(bcbc|cbcb)$/); assert.equal(pinned, 'bbbb');
await browser.close();
console.log('ok', free, pinned);
