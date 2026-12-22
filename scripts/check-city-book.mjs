// B-237, B-265: kliknięcie samej stolicy (fokus, plansza, telefon) otwiera książkę; strony i dania to wpisy historii bez
// zmiany adresu. Adres serwera i opcjonalnie katalog na zrzuty:
//   node scripts/check-city-book.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2], shots = process.argv[3];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const desk = { viewport: { width: 1440, height: 860 } }, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

async function check(name, ctx, onBoard) {
  const p = await (await browser.newContext(ctx)).newPage(), errs = [];
  p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.message));
  const book = p.locator('.cb'), shot = async (s) => { if (shots) { await p.waitForTimeout(700); await p.screenshot({ path: `${shots}/${name}-${s}.png` }); } };
  const state = () => p.evaluate(() => { const b = history.state?.fmBook; return { len: history.length, hash: location.hash, page: b?.page, dish: b?.dish }; });
  // ruch skończony: kartka zniknęła, a na ekranie jest strona z wpisu
  const at = (page, dish) => p.waitForFunction(([pg, d]) => { const b = history.state?.fmBook; return b?.page === pg && !!b.dish === d && !document.querySelector('.cb-leaf, .fm-folds') && !!document.querySelector('.cb .fm-unfold') === d && !!document.querySelector('.cb-r .cb-toc') === (pg < 0); }, [page, !!dish]);
  const gone = () => book.waitFor({ state: 'detached' });
  await p.goto(`${B}/#explainer/capitals/roma`);
  let open;
  if (onBoard) {
    if (!ctx.isMobile) { await p.locator('.pi-capital .seamless-sticker[data-key="roma"][tabindex="0"]').waitFor(); await p.evaluate(() => [...document.querySelectorAll('#panel button')].find((b) => /^\s*Roma\b/.test(b.textContent))?.click()); }
    const icon = p.locator('.cp .fm [data-key="roma"] .pi-icon').first();
    await icon.waitFor({ state: 'attached' }); await p.waitForTimeout(2500);
    open = async () => { const r = await icon.evaluate((e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await (ctx.isMobile ? p.touchscreen.tap(...r) : p.mouse.click(...r)); await book.waitFor(); };
  } else {
    const hit = p.locator('.pi-capital .seamless-sticker[data-key="roma"][tabindex="0"] .pi-icon .seamless-hit');
    await hit.waitFor(); await p.waitForTimeout(1500);
    open = async () => { await hit.click(); await book.waitFor(); };
  }
  const start = await state(), boards = await p.locator('.cp').count();
  await open(); await at(-1); await shot('spis');
  assert.equal(await book.locator('.cb-line').count() > 2, true, `${name}: spis`);
  const wide = await book.evaluate((e) => [...e.querySelectorAll('.cb-half')].some((h) => h.scrollWidth > h.clientWidth + 1));
  assert.equal(wide, false, `${name}: bez przewijania w bok`);

  // danie ze spisu: strona jego miejsca i danie na niej; złożone zostawia stronę, a „wstecz” wraca do spisu
  const row = book.locator('.cb-line').nth(1).locator('.dish-row').first(), want = (await row.locator('strong').textContent()).trim();
  await row.click(); await at(1, true); await shot('danie');
  assert.equal((await book.locator('.fm-unfold .dish-name').textContent()).trim(), want, name);
  await book.locator('.fm-unfold [data-mark=tried]').click();
  await book.locator('.fm-unfold [data-back-to]').click(); await at(1);
  assert.equal(await book.locator('.fm-card-dish .mark-tried').count(), 1, `${name}: znaczek przy daniu na stronie`);
  await shot('miejsce');
  await p.goBack(); await at(-1);

  // strony strzałkami i danie ze strony: „wstecz” cofa po kolei, na końcu zamyka
  await p.keyboard.press('ArrowRight'); await at(0);
  await p.keyboard.press('ArrowRight'); await at(1);
  await book.locator('.fm-card-dish .dish-row').first().click(); await at(1, true);
  await p.goBack(); await at(1); await p.goBack(); await at(0); await p.goBack(); await at(-1);
  await p.goBack(); await gone();
  assert.equal((await state()).hash, start.hash, `${name}: adres po wyjściu`);
  assert.equal(await p.locator('.cp').count(), boards, `${name}: pod książką to, co było`);

  // szybkie klikanie i zamknięcie z głębi jednym przyciskiem
  await open(); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
  await at(2);
  // dwa kliknięcia w ✕, zanim przyjdzie popstate: zdejmują tylko książkę
  await book.locator('.fm-card-x').evaluate((b) => { b.click(); b.click(); }); await gone(); await p.waitForTimeout(500);
  assert.equal((await state()).hash, start.hash, `${name}: dwa razy ✕`); assert.equal(await p.locator('.cp').count(), boards, `${name}: dwa razy ✕ nie zamyka planszy`);
  assert.equal((await state()).page, undefined, `${name}: ✕ zdejmuje wpisy książki`);
  // Esc: danie, strona, spis, koniec
  await open(); await at(-1); await book.locator('.cb-name').first().click(); await at(0);
  await p.keyboard.press('Escape'); await at(-1); await p.keyboard.press('Escape'); await gone();
  assert.equal(await p.locator('.cp').count(), boards, `${name}: Esc nie zamyka planszy`);
  // Tab nie wychodzi z książki
  await open(); await at(-1);
  for (let i = 0; i < 30; i++) { await p.keyboard.press('Tab'); assert.equal(await p.evaluate(() => !!document.activeElement.closest('.cb')), true, `${name}: Tab`); }
  // przeładowanie wraca pod książkę
  await book.locator('.cb-name').first().click(); await at(0);
  await p.reload(); await p.waitForTimeout(2500);
  const s = await state();
  assert.equal(await book.count(), 0, `${name}: po przeładowaniu`); assert.equal(s.page, undefined, `${name}: wpis po przeładowaniu`); assert.equal(s.hash, start.hash, `${name}: adres po przeładowaniu`);
  assert.deepEqual(errs, [], name);
  console.log('ok', name);
  await p.context().close();
}
const only = process.argv[4];
for (const [n, ctx, board] of [['komputer-fokus', desk, false], ['komputer-plansza', desk, true], ['telefon', phone, true], ['bez-ruchu', { ...desk, reducedMotion: 'reduce' }, false]]) if (!only || only === n) await check(n, ctx, board);
await browser.close();
