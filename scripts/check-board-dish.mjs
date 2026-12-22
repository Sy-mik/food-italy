// Danie otwarte na planszy regionu nie wyrzuca z planszy: „wstecz” (na telefonie też ruch karty w dół) wraca do niej w tym
// samym kadrze. Pieczątka w lupie Rzymu (mapa kraju i plansza) otwiera kartę miejsca. Adres serwera z gotową stroną (npm run build && npm run preview):
//   node scripts/check-board-dish.mjs http://localhost:4173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2];
if (!B) { console.error('podaj adres serwera, np. http://localhost:4173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const view = (p) => p.evaluate(() => {
  const c = document.querySelector('.xp-overlay .cp-stage canvas')?.getBoundingClientRect();
  const s = document.querySelector('#sheet').getBoundingClientRect(), hit = document.elementFromPoint(s.x + s.width / 2, s.y + 90);
  return { seen: !!hit?.closest('#sheet'), page: document.body.className, hash: location.hash, frame: c && [c.x, c.y, c.width].map(Math.round).join(), card: !!document.querySelector('.fm-card'), over: !!document.querySelector('.sheet.over-board') };
});
async function check(name, context, dish, list) {
  const p = await (await browser.newContext(context)).newPage();
  await p.goto(B);
  await p.locator('.capital', { hasText: /Roma/i }).first().waitFor();
  await p.waitForTimeout(1200);
  const at = await p.locator('.capital', { hasText: /Roma/i }).first().boundingBox();
  const x = at.x + at.width / 2, y = at.y + at.height / 2;
  if (list) { await p.locator('.tab[data-view=list]').tap(); await p.evaluate(() => { location.hash = '#explainer/capitals/roma'; }); }
  else if (context.hasTouch) {
    // na telefonie przy stolicy stoi pieczątka dania (B-230), więc stukamy w wolny ląd Lacjum
    const land = await p.evaluate(() => {
      const r = document.querySelector('.region[data-region="12"]'), b = r.getBoundingClientRect();
      for (let y = b.top; y < b.bottom; y += 3) for (let x = b.left; x < b.right; x += 3) if (document.elementFromPoint(x, y) === r) return [x, y];
    });
    await p.touchscreen.tap(...land);
  } else { await p.mouse.click(x, y); await p.locator('#panel [data-explainer=capitals]').first().click({ timeout: 8000 }); }
  await p.locator('.xp-overlay .cp-stage canvas').first().waitFor();
  await p.waitForTimeout(2500);
  const board = await view(p);
  assert.ok(board.frame, `${name}: plansza otwarta`);
  const open = async () => { await dish(p); await p.waitForTimeout(900); let v = await view(p); for (let i = 0; i < 20 && !v.seen; i++) { await p.waitForTimeout(200); v = await view(p); } /* przy kilku stronach naraz karta wysuwa się dłużej */ assert.match(v.hash, /^#dish\//, `${name}: danie ma swój adres`); assert.ok(v.seen, `${name}: kartę dania widać`); assert.equal(v.frame, board.frame, `${name}: plansza stoi pod daniem`); };
  const same = async (how) => { await p.waitForTimeout(900); assert.deepEqual(await view(p), board, `${name}: ${how} wraca do planszy`); };
  await open(); await p.goBack(); await same('„wstecz”');
  await open(); await p.keyboard.press('Escape'); await same('Escape');
  if (context.hasTouch) {
    await open();
    const box = await p.locator('.sheet-handle').boundingBox(), hx = box.x + box.width / 2, hy = box.y + box.height / 2;
    await p.mouse.move(hx, hy); await p.mouse.down(); await p.mouse.move(hx, hy + 240, { steps: 8 }); await p.mouse.up();
    await same('pociągnięcie karty w dół');
  }
  console.log(`ok ${name}`);
}
async function lens() {
  const p = await (await browser.newContext(desk)).newPage();
  await p.goto(`${B}/#explainer/capitals/roma`);
  for (const root of ['#map', '.xp-overlay']) {
    if (root !== '#map') await p.locator('#panel [data-explainer=capitals]').first().click();
    const stamp = p.locator(`${root} .pi-lens [data-key="roma/ghetto"] .seamless-hit`);
    await stamp.waitFor();
    await p.waitForTimeout(2500);
    const b = await stamp.boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await p.locator('.fm-card', { hasText: 'Portico d’Ottavia' }).waitFor({ timeout: 5000 });
    await p.locator('.fm-card-x').click(); // nie Esc: pierwszy zamyka karteczkę z faktem na scenie
    await p.waitForTimeout(1200);
  }
  console.log('ok lupa Rzymu');
}
const chip = (p) => p.locator('.cps [data-dish=carbonara]').filter({ visible: true }).first().tap();
const icon = async (p) => { const b = await p.locator('.xp-overlay [aria-label$="Open the dish"]').filter({ visible: true }).first().boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, desk = { viewport: { width: 1440, height: 900 } };
const res = await Promise.allSettled([check('telefon', phone, chip), check('telefon, widok listy', phone, chip, true), check('komputer', desk, icon), check('telefon, ograniczony ruch', { ...phone, reducedMotion: 'reduce' }, chip), check('komputer, ograniczony ruch', { ...desk, reducedMotion: 'reduce' }, icon)]);
// osobno, żeby szósta strona naraz nie spowalniała testów powyżej
res.push(...await Promise.allSettled([lens()]));
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
