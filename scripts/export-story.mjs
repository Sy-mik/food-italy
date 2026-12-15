// Eksport slajdów story do PNG (tylko lokalnie):
//   npm run export [-- <nazwa>] [--brand "Nazwa"] [--handle @konto] [--tagline "Tekst"], domyślnie "lasagne",
// np. npm run export -- december --handle @example --brand "Example". Flagi tylko po `--` (bez niego npm zabiera je sobie).
// --brand, --handle i --tagline dodają stopkę marki w pasie licznika slajdów (dev/brand-footer.ts); bez nich stopki nie ma.
// Startuje Vite, otwiera dev/<nazwa>-story.html w zainstalowanym Chrome (playwright-core, channel "chrome")
// i zapisuje każdy .slide jako exports/<nazwa>-NN.png w rozmiarze 1080×1920. Wymaga slajdu z profilem smaku.
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const { positionals: [name = 'lasagne', ...extra], values: opt } = parseArgs({
  allowPositionals: true,
  options: { brand: { type: 'string', default: '' }, handle: { type: 'string', default: '' }, tagline: { type: 'string', default: '' } },
});
// npm bez `--` zjada flagi i zostawia same ich wartości: lepiej przerwać niż wyeksportować bez stopki
if (extra.length) throw new Error(`Nadmiarowe argumenty ${extra.join(' ')}: flagi podawaj po --, np. npm run export -- ${name} --handle @konto`);
if (!existsSync(`dev/${name}-story.html`)) throw new Error(`Nie ma strony dev/${name}-story.html`);
const query = new URLSearchParams(Object.entries(opt).filter(([, v]) => v));
const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'warn' });
await server.listen();
const url = `${server.resolvedUrls.local[0]}dev/${name}-story.html?${query}`;
let browser;

try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1200, height: 2000 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { throw e; });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const fontsOk = await page.evaluate(() =>
    document.fonts.check('700 60px "Bodoni Moda"') && document.fonts.check('italic 500 60px "Bodoni Moda"') && document.fonts.check('600 30px "Libre Franklin"'));
  if (!fontsOk) throw new Error('Fonty Bodoni Moda / Libre Franklin się nie załadowały (brak internetu?)');
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));

  // Każde story musi mieć slajd z profilem smaku (dev/story-kit.ts).
  if (!(await page.locator('.slide-taste').count())) throw new Error('Brak slajdu z profilem smaku: użyj renderStory() z dev/story-kit.ts');

  // Tekst nie może wyjść poza strefę bezpieczną (.frame).
  const overflow = await page.$$eval('.frame', (fs) => fs.flatMap((f, i) => (f.scrollHeight > f.clientHeight + 1 ? [i + 1] : [])));
  if (overflow.length) throw new Error(`Treść nie mieści się w strefie bezpiecznej na slajdach: ${overflow.join(', ')}`);

  // Stopka marki (jeśli jest) mieści się w jednej linii i nie zachodzi na treść (.frame) ani na licznik slajdów.
  const badFoot = await page.$$eval('.slide', (ss) => ss.flatMap((s, i) => {
    const b = s.querySelector('.brand-foot');
    if (!b) return [];
    const r = b.getBoundingClientRect();
    const hit = (el) => { const e = el.getBoundingClientRect(); return r.top < e.bottom && r.bottom > e.top && r.left < e.right && r.right > e.left; };
    if (b.scrollWidth > b.clientWidth + 1) return [`slajd ${i + 1}: stopka się nie mieści`];
    if (hit(s.querySelector('.frame')) || hit(s.querySelector('.count'))) return [`slajd ${i + 1}: stopka zachodzi na treść albo licznik`];
    return [];
  }));
  if (badFoot.length) throw new Error(`Stopka marki:\n${badFoot.join('\n')}`);

  await mkdir('exports', { recursive: true });
  const slides = page.locator('.slide');
  const n = await slides.count();
  for (let i = 0; i < n; i++) {
    const file = `exports/${name}-${String(i + 1).padStart(2, '0')}.png`;
    await slides.nth(i).screenshot({ path: file });
    console.log(file);
  }
} finally {
  // browser jest pusty, gdy Chrome nie wystartował; serwer Vite zamykamy zawsze
  try { await browser?.close(); } finally { await server.close(); }
}
