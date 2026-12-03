// Eksport slajdów story do PNG (tylko lokalnie): npm run export [nazwa], domyślnie "lasagne".
// Startuje Vite, otwiera dev/<nazwa>-story.html w zainstalowanym Chrome (playwright-core, channel "chrome")
// i zapisuje każdy .slide jako exports/<nazwa>-NN.png w rozmiarze 1080×1920. Wymaga slajdu z profilem smaku.
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const name = process.argv[2] ?? 'lasagne';
const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'warn' });
await server.listen();
const url = `${server.resolvedUrls.local[0]}dev/${name}-story.html`;
const browser = await chromium.launch({ channel: 'chrome' });

try {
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

  await mkdir('exports', { recursive: true });
  const slides = page.locator('.slide');
  const n = await slides.count();
  for (let i = 0; i < n; i++) {
    const file = `exports/${name}-${String(i + 1).padStart(2, '0')}.png`;
    await slides.nth(i).screenshot({ path: file });
    console.log(file);
  }
} finally {
  await browser.close();
  await server.close();
}
