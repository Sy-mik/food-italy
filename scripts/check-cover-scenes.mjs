// Karty Bronte, Modiki, Marsali i Ragusy (ragusano) pokazują na zmianę po dwa obrazy w stylu okładek, a ?scenes=b trzyma jeden. Castelvetrano (belice) ma trzy na zmianę. Cukiernia w Palermo, Scopello, Trapani, Salina, Katania, Acireale i trattoria w Mediolanie mają po jednym obrazie. Adres serwera:
//   node scripts/check-cover-scenes.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
/** wariant (litera) przy czterech otwarciach karty: pierwsze z adresu, następne po przejściu dalej i z powrotem */
async function seen(place, query, ctx, city = 'palermo') {
  const p = await (await browser.newContext(ctx)).newPage(), errs = [], out = [];
  p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${B}/${query}#explainer/capitals/${city}/${place}`);
  const img = p.locator(`.fm-card-scene image[href*="${place}-"]`);
  for (let i = 0; i < 4; i++) {
    const href = await img.getAttribute('href');
    assert.equal(await p.evaluate(async (u) => (await fetch(u)).status, href), 200, href);
    out.push(new RegExp(`${place}-(\\w)`).exec(href)[1]);
    await p.locator('.fm-card-next').click(); await img.waitFor({ state: 'detached' });
    await p.locator('.fm-card-scene :is(.fm-pop, image)').first().waitFor(); // sąsiad: swój obraz albo dotychczasowa scena
    await p.locator('.fm-card-prev').click(); await img.waitFor();
  }
  assert.deepEqual(errs, []);
  return out.join('');
}
const desk = { viewport: { width: 1440, height: 900 } };
const [free, pinned, modica, cassata, marsala, scopello, trapani, salina, catania, acireale, belice, ragusa, milano] = await Promise.all([seen('bronte', '', desk), seen('bronte', '?scenes=b', desk), seen('modica', '', desk), seen('pasticceria', '', desk), seen('marsala', '', desk), seen('tonnara', '', desk), seen('trapani', '', desk), seen('eolie', '', desk), seen('catania', '', desk), seen('granita', '', desk), seen('belice', '', desk), seen('ragusano', '', desk), seen('trattoria-milanese', '', desk, 'milano')]);
assert.match(free, /^(bcbc|cbcb)$/); assert.equal(pinned, 'bbbb'); assert.match(modica, /^(cdcd|dcdc)$/); assert.equal(cassata, 'bbbb'); assert.match(marsala, /^(abab|baba)$/); assert.equal(scopello, 'bbbb'); assert.equal(trapani, 'cccc'); assert.equal(salina, 'aaaa'); assert.equal(catania, 'cccc'); assert.equal(acireale, 'bbbb'); assert.match(belice, /^(abca|bcab|cabc)$/); assert.match(ragusa, /^(abab|baba)$/); assert.equal(milano, 'bbbb');
await browser.close();
console.log('ok', free, pinned, modica, cassata, marsala, scopello, trapani, salina, catania, acireale, belice, ragusa, milano);
