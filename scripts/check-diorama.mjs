// Diorama (tylko z ?dio=on) Piemontu, Lombardii, Wenecji Euganejskiej (ląd i kryjąca woda laguny), Toskanii (ląd i Elba), Kampanii (ląd i Cilento), Lacjum, Sycylii i Sardynii w fokusie regionu na mapie kraju: rama, spód z dioramy, a na Sycylii sąsiad (Kalabria) wycięty ze
// spodu, wyspa nie. Adres serwera ze stroną: node scripts/check-diorama.mjs http://localhost:4173 [miasta po przecinku]
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
async function region(city, code, land, hole, motion = 'reduce') {
  const p = await (await browser.newContext({ viewport: { width: 1360, height: 860 }, reducedMotion: motion })).newPage();
  await p.addInitScript(() => { Math.random = () => 0; });
  await p.goto(`${B}/?dio=on#explainer/capitals/${city}`);
  await p.locator('#map-wrap.dio-frame').waitFor();
  // krycie obrazu spodu w punktach mapy (km od środka, zapas bitmapy 32 km)
  const alpha = (at) => p.evaluate(async ([code, [x, y]]) => {
    const im = document.querySelector(`.seamless-dio[data-seamless="${code}"] image`), n = (a) => +im.getAttribute(a), i = new Image();
    i.src = im.getAttribute('href'); await i.decode();
    const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'), k = i.width / n('width');
    g.drawImage(i, -(x - n('x')) * k, -(y - n('y')) * k);
    return g.getImageData(0, 0, 1, 1).data[3];
  }, [code, at]);
  assert.equal(await alpha(land), 255, `${city}: ląd regionu na spodzie`);
  if (hole) assert.equal(await alpha(hole), 0, `${city}: ląd sąsiada wycięty`);
  // plansza otwarta z fokusu i powrót z niej mają tę samą wylosowaną ramę (następne losowanie dałoby ostatnią)
  const frame = await p.locator('.map-frame').getAttribute('class');
  await p.evaluate(() => { Math.random = () => 0.999; });
  await p.locator('#panel [data-explainer=capitals]').first().click();
  assert.equal((await p.locator('.fm-paper .fm-frame').getAttribute('class')).trim(), frame.replace('map-frame ', '').trim(), `${city}: rama planszy jak w fokusie`);
  await p.goBack(); await p.locator('#map-wrap.dio-frame').waitFor();
  assert.equal(await p.locator('.map-frame').getAttribute('class'), frame, `${city}: rama po powrocie z planszy`);
  await p.context().close();
  console.log(`ok ${city}, ruch ${motion}`);
}
// po kolei: kilkanaście stron naraz nie mieściło się w 30 s
const only = process.argv[3]?.split(',');
for (const run of [
  ['torino', '01', [30, 0]],
  ['torino', '01', [-30, 30], undefined, 'no-preference'],
  ['palermo', '19', [14, 10], [165, -40]],
  ['palermo', '19', [14, 10], [165, -40], 'no-preference'],
  ['roma', '12', [40, -10]],
  ['roma', '12', [40, -10], undefined, 'no-preference'],
  ['cagliari', '20', [0, 0]],
  ['milano', '03', [0, 30]],
  ['milano', '03', [0, 30], undefined, 'no-preference'],
  ['venezia', '05', [-5, 60]],
  ['venezia', '05', [29, 55], undefined, 'no-preference'],
  ['firenze', '09', [0, 10]],
  ['firenze', '09', [-63, 64], undefined, 'no-preference'],
  ['napoli', '15', [0, -30]],
  ['napoli', '15', [50, 50], undefined, 'no-preference'],
]) if (!only || only.includes(run[0])) await region(...run).catch((e) => { console.error(run[0], e.message); process.exitCode = 1; });
await browser.close();
