// Karty Bronte, Modiki, Marsali i Ragusy (ragusano) pokazują na zmianę po dwa obrazy w stylu okładek, a ?scenes=b trzyma jeden. Castelvetrano (belice) ma trzy na zmianę. Cukiernia w Palermo, Scopello, Trapani, Salina, Katania, Acireale i trattoria w Mediolanie mają po jednym obrazie. Adres serwera:
//   node scripts/check-cover-scenes.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
/** wariant (litera) przy czterech otwarciach karty: pierwsze z adresu, następne po przejściu dalej i z powrotem */
async function seen(place, query, city) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errs = [], out = [];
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
  await p.close();
  return out.join('');
}
// [id miejsca, litery obrazów z czterech otwarć, parametry adresu, stolica]
const cards = [
  ['bronte', /^(bcbc|cbcb)$/],
  ['bronte', /^bbbb$/, '?scenes=b'],
  ['modica', /^(cdcd|dcdc)$/],
  ['pasticceria', /^bbbb$/],
  ['marsala', /^(abab|baba)$/],
  ['tonnara', /^bbbb$/],
  ['trapani', /^cccc$/],
  ['eolie', /^aaaa$/],
  ['catania', /^cccc$/],
  ['granita', /^bbbb$/],
  ['belice', /^(abca|bcab|cabc)$/],
  ['ragusano', /^(abab|baba)$/],
  ['trattoria-milanese', /^bbbb$/, '', 'milano'],
];
// po cztery naraz: wszystkie jednocześnie na obciążonym komputerze nie mieszczą się w limicie 20 s
while (cards.length) await Promise.all(cards.splice(0, 4).map(async ([place, want, query = '', city = 'palermo']) => {
  try { const got = await seen(place, query, city); assert.match(got, want); console.log('ok', place + query, got); }
  catch (e) { console.error(`BŁĄD ${place}${query}: ${e.message}`); process.exitCode = 1; }
}));
await browser.close();
