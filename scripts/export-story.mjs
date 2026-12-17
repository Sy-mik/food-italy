// Eksport slajdów story do PNG (tylko lokalnie):
//   npm run export [-- <nazwa>] [--ratio 9:16|4:5] [--brand "Nazwa"] [--handle @konto] [--tagline "Tekst"], domyślnie "lasagne",
// np. npm run export -- december --handle @example --brand "Example". Flagi tylko po `--` (bez niego npm zabiera je sobie).
// --ratio 9:16 (domyślnie) daje story 1080×1920, --ratio 4:5 to samo story jako karuzelę w kanale 1080×1350, bez nowej
// grafiki (ramka i stopka jak w karuzelach, wariant w dev/story.css), np. npm run export -- lasagne --ratio 4:5.
// --brand, --handle i --tagline dodają stopkę marki (dev/brand-footer.ts): w 9:16 w pasie licznika slajdów, w 4:5 na dolnej
// ramce; bez nich stopki nie ma.
// Startuje Vite, otwiera dev/<nazwa>-story.html w zainstalowanym Chrome (playwright-core, channel "chrome")
// i zapisuje każdy .slide jako exports/<nazwa>-NN.png (9:16) albo exports/<nazwa>-4x5-NN.png (4:5, żeby nie nadpisać story).
// Wymaga slajdu z profilem smaku, chyba że story o temacie bez dania zadeklarowało to samo (renderStory(…, { noTaste: true })
// w dev/story-kit.ts, body[data-taste="none"]). Przerywa bez zapisu plików, gdy treść wychodzi poza strefę bezpieczną (.frame)
// albo stopka na nią (lub na licznik) zachodzi. Karuzele dev/<nazwa>-carousel.html eksportuje scripts/export-carousel.mjs.
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { checkFonts } from './export-fonts.mjs';

const SIZES = { '9:16': [1080, 1920], '4:5': [1080, 1350] };
const { positionals: [name = 'lasagne', ...extra], values: opt } = parseArgs({
  allowPositionals: true,
  options: {
    ratio: { type: 'string', default: '9:16' },
    brand: { type: 'string', default: '' }, handle: { type: 'string', default: '' }, tagline: { type: 'string', default: '' },
  },
});
// npm bez `--` zjada flagi i zostawia same ich wartości: lepiej przerwać niż wyeksportować bez stopki
if (extra.length) throw new Error(`Nadmiarowe argumenty ${extra.join(' ')}: flagi podawaj po --, np. npm run export -- ${name} --handle @konto`);
if (!existsSync(`dev/${name}-story.html`)) throw new Error(`Nie ma strony dev/${name}-story.html`);
if (!SIZES[opt.ratio]) throw new Error(`Nieznane proporcje --ratio ${opt.ratio}: dostępne ${Object.keys(SIZES).join(', ')}`);
const [W, H] = SIZES[opt.ratio];
const prefix = opt.ratio === '9:16' ? name : `${name}-${opt.ratio.replace(':', 'x')}`;
const query = new URLSearchParams(Object.entries(opt).filter(([, v]) => v));
const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'warn' });
await server.listen();
const url = `${server.resolvedUrls.local[0]}dev/${name}-story.html?${query}`;
let browser;

try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1200, height: 2000 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  // renderStory() ustawia body[data-ready] albo body[data-error] (dev/story-kit.ts). Strona, która zawisła po błędzie,
  // nie ustawi żadnego, więc przy limicie czasu zgłaszamy też zebrane błędy strony (jak export-carousel.mjs)
  await page.waitForFunction(() => document.body.dataset.ready || document.body.dataset.error, null, { timeout: 60_000 })
    .catch((e) => { throw new Error([e.message, ...errors].join('\n')); });
  const err = await page.evaluate(() => document.body.dataset.error);
  if (err || errors.length) throw new Error(err ?? errors.join('\n'));
  // czcionki, których slajdy faktycznie używają, są wczytane (scripts/export-fonts.mjs)
  await checkFonts(page);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));

  // Każde story o daniu musi mieć slajd z profilem smaku (dev/story-kit.ts); story o temacie bez dania deklaruje to samo.
  const noTaste = await page.evaluate(() => document.body.dataset.taste === 'none');
  if (!noTaste && !(await page.locator('.slide-taste').count()))
    throw new Error('Brak slajdu z profilem smaku: użyj renderStory() z dev/story-kit.ts (story bez dania: { noTaste: true })');

  // Tekst nie może wyjść poza strefę bezpieczną (.frame), w pionie ani w poziomie.
  const overflow = await page.$$eval('.frame', (fs) => fs.flatMap((f, i) => (f.scrollHeight > f.clientHeight + 1 || f.scrollWidth > f.clientWidth + 1 ? [i + 1] : [])));
  if (overflow.length) throw new Error(`Treść nie mieści się w strefie bezpiecznej na slajdach: ${overflow.join(', ')}`);

  // Stopka marki (jeśli jest) mieści się w slajdzie, w jednej linii i nie zachodzi na treść (.frame) ani na licznik slajdów
  // (gdy go widać; w 4:5 licznika nie ma).
  const badFoot = await page.$$eval('.slide', (ss) => ss.flatMap((s, i) => {
    const b = s.querySelector('.brand-foot');
    if (!b) return [];
    const r = b.getBoundingClientRect(), sr = s.getBoundingClientRect();
    const hit = (el) => { if (!el?.getClientRects().length) return false; const e = el.getBoundingClientRect(); return r.top < e.bottom && r.bottom > e.top && r.left < e.right && r.right > e.left; };
    if (b.scrollWidth > b.clientWidth + 1) return [`slajd ${i + 1}: stopka się nie mieści`];
    if (r.left < sr.left || r.right > sr.right || r.top < sr.top || r.bottom > sr.bottom) return [`slajd ${i + 1}: stopka wychodzi poza slajd`];
    if (hit(s.querySelector('.frame')) || hit(s.querySelector('.count'))) return [`slajd ${i + 1}: stopka zachodzi na treść albo licznik`];
    return [];
  }));
  if (badFoot.length) throw new Error(`Stopka marki:\n${badFoot.join('\n')}`);

  await mkdir('exports', { recursive: true });
  const slides = page.locator('.slide');
  const n = await slides.count();
  for (let i = 0; i < n; i++) {
    const file = `exports/${prefix}-${String(i + 1).padStart(2, '0')}.png`;
    await slides.nth(i).screenshot({ path: file });
    // nagłówek PNG (IHDR): szerokość i wysokość na bajtach 16–23
    const png = await readFile(file), w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    if (w !== W || h !== H) throw new Error(`${file} ma ${w}×${h}, a story ${opt.ratio} wymaga ${W}×${H}`);
    console.log(`${file} ${w}×${h}`);
  }
} finally {
  // browser jest pusty, gdy Chrome nie wystartował; serwer Vite zamykamy zawsze
  try { await browser?.close(); } finally { await server.close(); }
}
