// „My trip” (docs/PLAN-PLANER.md): karta → lista → plan, link z daniami, papierowa mapa regionu, plan każdego z 20 regionów,
// zapis podróży i dolny pasek na telefonie; lokale na karcie zaraz po „How to order it”. Adres serwera i opcjonalnie katalog na zrzuty:
//   node scripts/check-plan.mjs http://localhost:5173
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const B = process.argv[2], shots = process.argv[3];
if (!B) { console.error('podaj adres serwera, np. http://localhost:5173'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
const errs = [];
const open = async (ctx, want = []) => {
  const c = await browser.newContext(ctx);
  // tylko przy pierwszym wejściu, żeby test widział zapisy strony
  await c.addInitScript((ids) => { const k = 'flavours-of-italy:progress:v1'; if (ids.length && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ v: 1, marks: Object.fromEntries(ids.map((id) => [id, 'want'])) })); }, want);
  const p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.message));
  return p;
};
const hash = (p) => p.evaluate(() => location.hash);
const picks = (p) => p.locator('.plan-picks .plan-dish').evaluateAll((xs) => Object.fromEntries(xs.map((x) => [x.getAttribute('href').slice(6), x.querySelector('small').textContent])));

async function journey(name, ctx) {
  const p = await open(ctx);
  await p.goto(`${B}/#dish/carbonara`);
  const card = p.locator('#panel');
  await card.locator('.eat').waitFor();
  const heads = await card.locator('h3').allTextContents(), at = (t) => heads.indexOf(t);
  assert.equal(at('Where to eat it'), at('How to order it') + 1, `${name}: ${heads}`);
  assert.equal(await card.locator('.eat > .eat-list > li').count(), 3, `${name}: trzy lokale, reszta zwinięta`);
  const link = card.locator('.mark-plan');
  assert.equal(await link.isVisible(), false, `${name}: bez oznaczenia nie ma linku`);
  await card.locator('[data-mark=want]').click(); await link.waitFor();
  assert.equal(await link.textContent(), 'Plan a trip with 1 dish from your list');
  assert.ok(await link.evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 4)); }), `${name}: link do planu w kadrze`);
  if (shots) await p.screenshot({ path: `${shots}/${name}-karta.png` });
  await link.click(); await p.locator('.plan-picks').waitFor();
  assert.equal(await hash(p), '#plan/lazio:2', name);
  assert.match((await picks(p)).carbonara, /^Day 1 · Rome$/, name);
  if (shots) { await p.screenshot({ path: `${shots}/${name}-plan.png` }); await p.locator('.plan-day').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${shots}/${name}-dzien.png` }); }
  await p.goBack(); await p.locator('.plan-root').waitFor({ state: 'detached' });
  assert.equal(await hash(p), '#dish/carbonara', `${name}: „wstecz” wraca do karty`);
}

async function list() {
  // cztery dania Rzymu, jedno z innego regionu z lokalem i jedno bez lokalu
  const want = ['carbonara', 'suppli', 'maritozzo', 'carciofi-alla-giudia', 'arancine', 'ribollita'];
  const p = await open({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }, want);
  await p.goto(`${B}/#plan`); await p.locator('.plan-day').first().waitFor();
  assert.equal(await hash(p), '#plan/toscana:2,lazio:2,sicilia:2');
  await p.locator('.plan-paper').nth(2).waitFor();
  const got = await picks(p);
  assert.equal(got.ribollita, 'Day 1 · Florence', 'danie bez lokalu stoi w mieście z planszy');
  assert.match(got.arancine, /^Day [56] · /);
  const rome = ['carbonara', 'suppli', 'maritozzo', 'carciofi-alla-giudia'].map((id) => got[id]);
  assert.ok(rome.every((x) => /^Day [34] · /.test(x)), rome.join()); assert.equal(new Set(rome).size, 2, 'dania nie stoją wszystkie w jednym dniu');
  if (shots) { await p.waitForLoadState('networkidle'); await p.screenshot({ path: `${shots}/lista.png` }); }
  await p.locator('[data-copy]').click(); await p.getByText('Copied').waitFor();
  const url = await p.evaluate(() => navigator.clipboard.readText());
  await p.locator('[data-act=remove][data-code="19"]').click();
  assert.equal((await picks(p)).arancine, 'Add Sicily to eat it there');
  await p.locator('[data-act=remove][data-code="12"]').click();
  await p.locator('[data-act=remove][data-code="09"]').click();
  assert.equal(await hash(p), '#plan', 'usunięte regiony same nie wracają');

  // odbiorca bez listy widzi ten sam plan, a jego lista rośnie dopiero po kliknięciu
  const q = await open({ viewport: { width: 1440, height: 900 } });
  await q.goto(url); await q.locator('.plan-paper').nth(2).waitFor();
  assert.deepEqual(await picks(q), got);
  const saved = () => q.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('flavours-of-italy:progress:v1') ?? '{"marks":{}}').marks).sort());
  assert.deepEqual(await saved(), []);
  await q.locator('[data-act=more][data-code="12"]').click();
  assert.match(await hash(q), /^#plan\/toscana:2,lazio:3,sicilia:2\/\w/, 'zmiana dni nie gubi dań z linku');
  await q.locator('[data-keep]').click();
  assert.deepEqual(await saved(), [...want].sort()); assert.match(await hash(q), /sicilia:2\/\w/, 'dodanie dań do listy nie przejmuje planu');
  await q.locator('[data-own]').click();
  assert.equal(await hash(q), '#plan/toscana:2,lazio:3,sicilia:2');
}

async function edges() {
  const p = await open({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${B}/#plan//carbonara`); await p.locator('.plan-day').first().waitFor();
  assert.equal(await hash(p), '#plan/lazio:2/carbonara', 'link ze strony dania');
  const q = await open({ viewport: { width: 1440, height: 900 } });
  await q.goto(`${B}/#plan/lazio:3`); await q.locator('.plan-day').nth(2).waitFor();
  assert.equal(await hash(q), '#plan/lazio:3'); assert.equal(await q.locator('.plan-picks').count(), 0);
  assert.equal(await q.locator('.plan-day').first().locator('.plan-try-head').first().textContent(), 'Try today', 'bez listy plan jak dawniej');
}

const days = (p) => p.locator('.plan-day h3').allTextContents().then((xs) => xs.map((x) => x.replace(/\s+/g, ' ').trim()));
/** Mapa regionu: dodanie i zabranie dnia, zapis podróży, dopisanie regionu z jego karty i dolny pasek. */
async function trip() {
  const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await p.goto(`${B}/#plan/lazio:2`); await p.locator('.plan-paper').waitFor();
  assert.deepEqual(await days(p), ['Day 1 Rome', 'Day 2 Rome']);
  await p.locator('.pm-spot[data-stop=amatrice]').click();
  assert.equal(await hash(p), '#plan/lazio:3+roma+amatrice');
  assert.deepEqual(await days(p), ['Day 1 Rome', 'Day 2 Rome', 'Day 3 Amatrice']);
  assert.equal(await p.locator('.pm-spot[data-stop=amatrice]').getAttribute('aria-pressed'), 'true');
  await p.locator('.plan-chip[data-stop=ariccia]').click();
  assert.equal((await days(p)).length, 4);
  await p.locator('.pm-spot[data-stop=amatrice]').click();
  assert.deepEqual(await days(p), ['Day 1 Rome', 'Day 2 Rome', 'Day 3 Ariccia']);
  if (shots) await p.screenshot({ path: `${shots}/telefon-mapa.png` });
  // z dnia na planszę regionu i „wstecz” z powrotem do planu
  await p.locator('.plan-spot a').click(); await p.locator('.plan-root').waitFor({ state: 'detached' });
  assert.equal(await hash(p), '#explainer/capitals/roma/ariccia');
  await p.goBack(); await p.locator('.plan-paper').waitFor(); assert.equal(await hash(p), '#plan/lazio:3+roma+ariccia');
  // pasek: Map zamyka podróż, My trip otwiera zapisaną, a cudzy link jej nie nadpisuje
  await p.locator('#tabbar [data-view=map]').click(); await p.locator('.plan-root').waitFor({ state: 'detached' });
  assert.equal((await hash(p)).startsWith('#plan'), false);
  await p.locator('#tabbar [href="#plan"]').click(); await p.locator('.plan-paper').waitFor();
  assert.equal(await hash(p), '#plan/lazio:3+roma+ariccia');
  assert.equal(await p.locator('#tabbar [aria-current=page]').textContent(), '☆My trip ');
  await p.goto('about:blank'); await p.goto(`${B}/#plan/molise:1/pampanella`); await p.locator('.plan-paper').waitFor();
  await p.locator('[data-act=more]').click();
  // link bez dań też jest cudzy: zmiana w nim nie rusza zapisanej podróży, dopiero „Replace my trip”
  const trip = () => p.evaluate(() => localStorage.getItem('flavours-of-italy:trip:v1'));
  await p.goto('about:blank'); await p.goto(`${B}/#plan/molise:1`); await p.locator('.plan-foreign').waitFor();
  await p.locator('[data-act=more]').click();
  assert.equal(await hash(p), '#plan/molise:2'); assert.equal(await trip(), '#plan/lazio:3+roma+ariccia');
  await p.goto('about:blank'); await p.goto(`${B}/#plan/+20`); await p.locator('.plan-paper').nth(1).waitFor();
  assert.equal(await hash(p), '#plan/lazio:3+roma+ariccia,sardegna:2');
  await p.locator('#tabbar [data-tab-explore]').click(); await p.locator('.plan-root').waitFor({ state: 'detached' });
  assert.ok(await p.locator('.xm-passport').isVisible(), 'More: menu z paszportem');
}

/** Zepsuty link otwiera mapę, a plansza, która się nie wczytała, mówi o tym i daje spróbować jeszcze raz. */
async function broken() {
  const p = await open({ viewport: { width: 390, height: 844 } });
  await p.goto(`${B}/#plan/%`); await p.locator('#tabbar [href="#plan"]').waitFor();
  await p.locator('#tabbar [href="#plan"]').click(); await p.locator('.plan-root .plan-chip').first().waitFor();
  const q = await open({ viewport: { width: 390, height: 844 } });
  await q.route(/toscana-board/, (x) => x.abort());
  await q.goto(`${B}/#plan/toscana:2`); await q.locator('.plan-ask[role=alert]').waitFor();
  await q.unroute(/toscana-board/);
  await q.locator('[data-act=retry]').click(); await q.locator('.plan-paper').waitFor();
  assert.equal((await days(q)).length, 2);
}

/** Każdy region ma mapę, komplet dni bez powtórzeń i nic nie wystaje poza ekran telefonu. */
const NORTH = ['piemonte', 'valle-d-aosta', 'lombardia', 'trentino-alto-adige', 'veneto', 'friuli-venezia-giulia', 'liguria', 'emilia-romagna', 'toscana', 'umbria'];
const SOUTH = ['marche', 'lazio', 'abruzzo', 'molise', 'campania', 'puglia', 'basilicata', 'calabria', 'sicilia', 'sardegna'];
async function regions(slugs) {
  const p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  for (const slug of slugs) {
    await p.goto('about:blank'); await p.goto(`${B}/#plan/${slug}:4`); await p.locator('.plan-paper').waitFor();
    const s = await p.evaluate(() => { const r = document.querySelector('.plan-root'); return { over: r.scrollWidth - r.clientWidth, bad: /undefined|NaN|null/.test(r.innerText), pins: r.querySelectorAll('.pm-spot').length, on: r.querySelectorAll('.pm-spot.on').length, scenes: r.querySelectorAll('.plan-scene svg').length,
      black: [...r.querySelectorAll('.plan-scene path[class], .pm-spot .vig path[class]')].filter((e) => /\b[cd]-/.test(e.getAttribute('class')) && getComputedStyle(e).fill === 'rgb(0, 0, 0)').map((e) => e.getAttribute('class')).slice(0, 3) }; });
    const list = await days(p);
    assert.equal(list.length, 4, `${slug}: ${list}`); assert.ok(s.pins >= 3 && s.on >= 1 && s.scenes >= 1, `${slug}: ${JSON.stringify(s)}`);
    assert.ok(!s.over && !s.bad && !s.black.length, `${slug}: ${JSON.stringify(s)}`);
    if (shots) console.log(slug, list.join(' | '));
  }
}

const res = await Promise.allSettled([journey('komputer', { viewport: { width: 1440, height: 900 } }).then(() => journey('telefon', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })), list().then(edges).then(trip), broken(), regions(NORTH), regions(SOUTH)]);
await browser.close();
for (const r of res) if (r.status === 'rejected') { console.error(r.reason.message); process.exitCode = 1; }
if (errs.length) { console.error('błędy strony:', errs); process.exitCode = 1; }
if (!process.exitCode) console.log('ok: My trip');
