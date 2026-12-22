// B-262, B-264: „Share” na karcie dania, regionu i miejsca. Komputer kopiuje adres strony (dish/…, region/…, place/…), telefon otwiera systemowe
// udostępnianie. Strony są tylko w buildzie: npm run build && npx vite preview, potem (katalog na zrzuty opcjonalnie):
//   node scripts/check-share.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2], shots = process.argv[3];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const errs = [];
async function open(ctx, hash, init) {
  const c = await browser.newContext(ctx);
  if (!ctx.isMobile) await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: B });
  const p = await c.newPage();
  p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(`${hash}: ${e.message}`));
  if (init) await p.addInitScript(init);
  await p.goto(`${B}/${hash}`);
  return p;
}
const desk = { viewport: { width: 1440, height: 900 } }, phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const stub = () => { window.shared = []; navigator.share = async (d) => { window.shared.push(d); }; };
const PLACE = '#explainer/capitals/roma/campagna', DISH = '#dish/carbonara', FOLDED = '#explainer/capitals/roma/campagna/pecorino-romano';
/** [adres w aplikacji, adres strony]; regiony o nazwach z kilku słów */
const CASES = [[DISH, 'dish/carbonara/'], [FOLDED, 'dish/pecorino-romano/', '.fm-unfold '], [PLACE, 'place/roma/campagna/', '.fm-card-text > .share-row '],
  ['#region/02', 'region/aosta-valley/'], ['#region/04', 'region/trentino-alto-adige/'], ['#region/06', 'region/friuli-venezia-giulia/'], ['#region/08', 'region/emilia-romagna/']];

try {
  await Promise.all([
    // schowek jest wspólny dla kart, więc komputer po kolei
    (async () => {
      for (const [hash, path, root = '#panel '] of CASES) {
        const p = await open(desk, hash), b = p.locator(`${root}[data-share]`);
        await b.waitFor(); await p.waitForTimeout(800);
        const before = p.url();
        await b.click();
        await p.waitForFunction((s) => document.querySelector(s)?.textContent.trim() === 'Link copied', `${root}[data-share]`);
        const got = await p.evaluate(() => navigator.clipboard.readText());
        assert.equal(got, `${B}/${path}`, hash);
        assert.equal(p.url(), before, `${hash}: adres aplikacji bez zmian`);
        const page = await p.request.get(got), html = await page.text();
        assert.equal(page.status(), 200, got); assert.ok(html.includes(`/${path}">\n<meta property="og:title"`), `${got}: to ta strona, nie aplikacja`);
        if (shots) await p.screenshot({ path: `${shots}/desk-${path.replaceAll('/', '-')}.png` });
        await p.waitForFunction((s) => document.querySelector(s)?.textContent.trim() === 'Share', `${root}[data-share]`);
        await p.context().close();
      }
    })(),
    // region na telefonie otwiera planszę, więc jego „Share” jest w rozwiniętym pasku na dole
    ...[CASES[0], CASES[1], CASES[2], ['#region/06', 'region/friuli-venezia-giulia/', '.cps-region ']].map(async ([hash, path, root = '#panel ']) => {
      const p = await open(phone, hash, stub), b = p.locator(`${root}[data-share]`);
      if (root.startsWith('.cps')) await p.locator('.cps-line-up').tap();
      await b.waitFor(); await p.waitForTimeout(1500);
      if (shots) await p.screenshot({ path: `${shots}/phone-${path.replaceAll('/', '-')}.png` });
      await b.tap();
      const [d] = await p.evaluate(() => window.shared);
      assert.equal(d?.url, `${B}/${path}`, `telefon ${hash}`); assert.match(d.title, /\S · Flavours of Italy$/);
      // zamknięcie systemowego okna nic nie robi
      await p.evaluate(() => { navigator.share = async () => { throw new DOMException('', 'AbortError'); }; });
      const at = p.url(); await b.tap(); await p.waitForTimeout(500); assert.equal(p.url(), at, 'anulowane udostępnianie');
    }),
    // bez schowka i bez navigator.share (http w sieci lokalnej): zwykły link do strony dania
    (async () => {
      const p = await open(desk, DISH, () => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
      await p.locator('#panel [data-share]').click(); await p.waitForURL('**/dish/carbonara/');
    })(),
  ]);
  assert.deepEqual(errs, []);
  console.log('check-share: OK');
} finally { await browser.close(); }
