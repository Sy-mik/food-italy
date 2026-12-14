// Eksport slajdów karuzeli do PNG (tylko lokalnie): npm run export:carousel <okolica>, np. mondello-capo-gallo.
// Startuje Vite, otwiera dev/<okolica>-carousel.html w zainstalowanym Chrome (playwright-core, channel "chrome")
// i zapisuje każdy .slide jako exports/<okolica>-NN.png w rozmiarze 1080×1440 (karuzela 3:4 kanału).
// Przerywa bez zapisu plików, gdy cokolwiek wychodzi poza strefę bezpieczną (.frame). Nie jest częścią npm run build.
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const name = process.argv[2];
if (!name) throw new Error('Podaj okolicę: npm run export:carousel <okolica>, np. mondello-capo-gallo');
if (!existsSync(`dev/${name}-carousel.html`)) throw new Error(`Nie ma strony dev/${name}-carousel.html`);
const W = 1080, H = 1440;
const server = await createServer({ server: { port: 5232, strictPort: false }, logLevel: 'warn' });
await server.listen();
const url = `${server.resolvedUrls.local[0]}dev/${name}-carousel.html`;
const browser = await chromium.launch({ channel: 'chrome' });

try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1600 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  // plansza buduje się kilka sekund; strona ustawia body[data-ready] albo body[data-error]
  await page.waitForFunction(() => document.body.dataset.ready || document.body.dataset.error, null, { timeout: 180_000 });
  const err = await page.evaluate(() => document.body.dataset.error);
  if (err || errors.length) throw new Error(err ?? errors.join('\n'));
  await page.evaluate(() => document.fonts.ready);
  const fontsOk = await page.evaluate(() =>
    document.fonts.check('700 60px "Bodoni Moda"') && document.fonts.check('italic 500 60px "Bodoni Moda"') && document.fonts.check('600 30px "Libre Franklin"'));
  if (!fontsOk) throw new Error('Fonty Bodoni Moda / Libre Franklin się nie załadowały (brak internetu?)');

  // Strefa bezpieczna: treść nie może przelać się z .frame (w pionie ani w poziomie), a żaden jej element,
  // także numery położone na planszy, nie może z niej wystawać.
  const bad = await page.$$eval('.slide', (ss) => ss.flatMap((s, i) => {
    const f = s.querySelector('.frame'), r = f.getBoundingClientRect();
    const out = [];
    if (f.scrollHeight > f.clientHeight + 1 || f.scrollWidth > f.clientWidth + 1) out.push('treść się nie mieści');
    for (const el of f.querySelectorAll('*')) {
      const e = el.getBoundingClientRect();
      if (e.width && (e.left < r.left - 1 || e.top < r.top - 1 || e.right > r.right + 1 || e.bottom > r.bottom + 1)) {
        out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} wystaje`);
        break;
      }
    }
    return out.length ? [`slajd ${i + 1}: ${out.join(', ')}`] : [];
  }));
  if (bad.length) throw new Error(`Treść wychodzi poza strefę bezpieczną:\n${bad.join('\n')}`);

  await mkdir('exports', { recursive: true });
  const slides = page.locator('.slide');
  const n = await slides.count();
  for (let i = 0; i < n; i++) {
    const file = `exports/${name}-${String(i + 1).padStart(2, '0')}.png`;
    await slides.nth(i).screenshot({ path: file });
    // nagłówek PNG (IHDR): szerokość i wysokość na bajtach 16–23
    const png = await readFile(file), w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    if (w !== W || h !== H) throw new Error(`${file} ma ${w}×${h}, a karuzela wymaga ${W}×${H}`);
    console.log(`${file} ${w}×${h}`);
  }
} finally {
  await browser.close();
  await server.close();
}
