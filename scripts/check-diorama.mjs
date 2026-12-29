// Oprawa dioramy na płaskiej mapie (domyślna, B-277) i pełna diorama (tylko z ?dio=on) Piemontu, Lombardii, Wenecji Euganejskiej (ląd i kryjąca woda laguny), Toskanii (ląd i Elba), Kampanii (ląd i Cilento), Lacjum, Sycylii i Sardynii w fokusie regionu na mapie kraju: rama, spód z dioramy, a na Sycylii sąsiad (Kalabria) wycięty ze
// spodu, wyspa nie. Adres serwera ze stroną: node scripts/check-diorama.mjs http://localhost:4173 [miasta po przecinku]
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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
// domyślnie (B-277): rama i roślina (w części regionów też winiety dioramy), ale teren z płaskiej mapy; ?dio=off bez oprawy
async function framed(city, phone) {
  const c = await browser.newContext(phone ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true } : { viewport: { width: 1360, height: 860 } });
  const p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${B}/#explainer/capitals/${city}`);
  const frame = p.locator(phone ? '.fm-paper .fm-frame' : '#map-wrap.dio-frame .map-frame');
  await frame.waitFor({ state: 'attached' });
  assert.match(await frame.getAttribute('class'), /fm-frame/, `${city}: rama`);
  assert.equal(await frame.locator('.region-plant').count(), 1, `${city}: roślina w rogu`);
  assert.equal(await p.locator('.seamless-dio, .fm-dio, .fm-dio-on').count(), 0, `${city}: teren płaskiej mapy`);
  // obrazki miejsc w stylu dioramy (kolory d-*), na mapie i na planszy
  const art = (sel) => p.waitForFunction((s) => document.querySelector(s), `${phone ? '.cp' : '#map'} .place-icons .pi-art ${sel}`, { timeout: 8000 }).then(() => true, () => false);
  if (DIO_ART.includes(city)) assert.ok(await art('[class^="d-"]'), `${city}: obrazki miejsc w stylu dioramy`);
  // odnośnik z karteczki rośliny prowadzi do istniejącego produktu, dania albo trunku
  {
    const href = await frame.locator('.region-plant-note a').getAttribute('href'), id = href.split('/').pop();
    assert.ok((href.startsWith('#dish/') ? DISHES : href.includes('drinks/#drink/') ? DRINKS : PRODUCE).includes(`"${id}"`), `${city}: ${href}`);
  }
  // karteczki miejsc na telefonie nie wchodzą pod ramę
  if (phone) {
    await p.waitForTimeout(2500);
    const [all, cut] = await p.evaluate(() => { const rs = [...document.querySelectorAll('.cp .place-icons .pi-label')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      return [rs.length, rs.filter((r) => r.left < 11 || r.right > innerWidth - 11).length]; });
    assert.ok(all > 2, `${city}: karteczki miejsc na mapie (${all})`);
    assert.equal(cut, 0, `${city}: karteczki pod ramą`);
  }
  assert.deepEqual(errs, []);
  await p.goto(`${B}/?dio=off#explainer/capitals/${city}`);
  await p.locator(phone ? '.fm-paper .fm-veil' : '#map.region-focus .seamless-stickers').first().waitFor({ state: 'attached' });
  assert.equal(await p.locator('#map-wrap.dio-frame, .fm-paper .fm-frame').count(), 0, `${city}: ?dio=off bez ramy`);
  await c.close();
  console.log(`ok ${city}, oprawa na płaskiej mapie${phone ? ', telefon' : ''}`);
}
const PRODUCE = readFileSync('data/seasons/produce.json', 'utf8');
const all = (dir) => readdirSync(dir).map((f) => readFileSync(`${dir}/${f}`, 'utf8')).join(''), DISHES = all('data/regions'), DRINKS = all('data/spirits');
const FRAMED = ['torino', 'palermo', 'roma', 'cagliari', 'milano', 'venezia', 'firenze', 'napoli', 'genova', 'bologna', 'bari', 'catanzaro',
  'aosta', 'trento', 'trieste', 'perugia', 'ancona', 'laquila', 'campobasso', 'matera'];
// obrazek bez ruchu zamienia się w bitmapę i kolorów nie widać, więc bez Turynu i Neapolu (tam żaden się nie rusza)
const DIO_ART = FRAMED.slice(0, 12).filter((c) => c !== 'torino' && c !== 'napoli');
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
for (const city of FRAMED) if (!only || only.includes(city)) for (const phone of [false, true]) await framed(city, phone).catch((e) => { console.error(city, e.message); process.exitCode = 1; });
await browser.close();
