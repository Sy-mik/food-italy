// Eksport slajdów karuzeli do PNG (tylko lokalnie):
//   npm run export:carousel -- <nazwa> [--ratio 4:5|3:4] [--lang en|pl] [--brand "Nazwa"] [--handle @konto] [--tagline "Tekst"]
// np. npm run export:carousel -- mondello-capo-gallo --handle @example --brand "Example". Flagi tylko po `--`
// (bez niego npm zabiera je sobie i skrypt ich nie dostaje).
// Ten skrypt eksportuje każdą stronę dev/<nazwa>-carousel.html. Strona może też być sparametryzowana: nazwa
// <strona>-<co> otwiera dev/<strona>-carousel.html?of=<co> (najdłuższa część nazwy przed „-”, dla której strona istnieje;
// strona musi mieć <meta name="carousel-of">, inaczej eksport się przerywa),
// więc nowe miasto czy region nie potrzebuje nowej strony. Są cztery rodzaje:
//   - karuzele okolic warstwy Places (dev/carousel-kit.ts): plansza i zbliżenia miejsc, np. mondello-capo-gallo;
//   - karuzele modułów objaśnień (dev/module-carousel.ts, B-112): panele modułu z jego danymi i rysunkami:
//     pasta-atlas (kształt makaronu, M3), aging (etapy dojrzewania, M4), borders (soczewka granic smaku, M5)
//     i roman-pasta (dania rzymskie, M11), np. npm run export:carousel -- roman-pasta --handle @example --brand "Example";
//   - karuzela stolicy z planszy voxel (dev/city-carousel.ts, B-113, M1): city-<miasto> z CITIES
//     (src/explainers/capitals/cities), np. city-milano: cała plansza, zbliżenie na każde pole z daniem, pytanie na końcu;
//     kilka miast przez „-” to seria „Eat like a local” po slajdzie na miasto, np. city-milano-napoli-firenze;
//   - karuzela mapy z papieru regionu (dev/region-carousel.ts, B-113, M12): region-<region>, np. region-sardegna
//     albo region-calabria (lista w dev/region-carousel.ts): mapa, po slajdzie na miejsce (scena albo winieta
//     z dużej karty i danie), pytanie na końcu.
// PNG mają w nazwie całą nazwę, np. exports/city-milano-napoli-firenze-01.png, więc warianty się nie nadpisują.
// Wszystkie strony mają ten sam kontrakt: section.slide > div.frame (strefa bezpieczna), stopka marki jako dziecko .slide,
// rozmiar slajdu z body[data-ratio] i body[data-ready] albo body[data-error] na końcu. Story (dev/<nazwa>-story.html,
// także w 4:5) eksportuje scripts/export-story.mjs.
// Domyślnie 4:5 (1080×1350: działa w aplikacji i w narzędziach planowania, których API kończy na 4:5) i teksty z pól `en`;
// --ratio 3:4 daje 1080×1440, --lang pl teksty z pól `pl` (moduły objaśnień, stolice i mapy z papieru mają tylko teksty
// angielskie, więc --lang pl przerywa ich eksport). --brand, --handle i --tagline dodają stopkę marki na ramce każdego
// slajdu (dev/brand-footer.ts); bez nich stopki nie ma.
// Startuje Vite, otwiera stronę w zainstalowanym Chrome (playwright-core, channel "chrome")
// i zapisuje każdy .slide jako exports/<nazwa>-NN.png. Przerywa bez zapisu plików, gdy cokolwiek wychodzi poza strefę
// bezpieczną (.frame) albo stopka na nią zachodzi lub wychodzi poza slajd. Nie jest częścią npm run build.
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const SIZES = { '4:5': [1080, 1350], '3:4': [1080, 1440] };
const { positionals: [name, ...extra], values: opt } = parseArgs({
  allowPositionals: true,
  options: {
    ratio: { type: 'string', default: '4:5' }, lang: { type: 'string', default: 'en' },
    brand: { type: 'string', default: '' }, handle: { type: 'string', default: '' }, tagline: { type: 'string', default: '' },
  },
});
if (!name) throw new Error('Podaj karuzelę: npm run export:carousel -- <nazwa>, np. mondello-capo-gallo, roman-pasta, city-milano albo region-sardegna');
// npm bez `--` zjada flagi i zostawia same ich wartości: lepiej przerwać niż wyeksportować bez stopki
if (extra.length) throw new Error(`Nadmiarowe argumenty ${extra.join(' ')}: flagi podawaj po --, np. npm run export:carousel -- ${name} --handle @konto`);
// <strona>-<co>: najdłuższa część nazwy przed „-”, dla której jest strona; reszta idzie do strony w ?of=
let stem = name, of = '';
if (!existsSync(`dev/${name}-carousel.html`)) {
  const cut = [...name.matchAll(/-/g)].map((m) => m.index).reverse().find((i) => existsSync(`dev/${name.slice(0, i)}-carousel.html`));
  if (cut === undefined) throw new Error(`Nie ma strony dev/${name}-carousel.html ani dev/<strona>-carousel.html dla nazwy ${name}`);
  stem = name.slice(0, cut); of = name.slice(cut + 1);
  // strona z parametrem deklaruje to w <meta name="carousel-of">; inna zignorowałaby ?of= i wyeksportowała się pod
  // cudzą nazwą (np. roman-pasta-xyz jako roman-pasta)
  if (!(await readFile(`dev/${stem}-carousel.html`, 'utf8')).includes('name="carousel-of"'))
    throw new Error(`Strona dev/${stem}-carousel.html nie przyjmuje parametru („${of}” w nazwie ${name}): podaj samo ${stem}`);
}
if (!SIZES[opt.ratio]) throw new Error(`Nieznane proporcje --ratio ${opt.ratio}: dostępne ${Object.keys(SIZES).join(', ')}`);
if (!['en', 'pl'].includes(opt.lang)) throw new Error(`Nieznany język --lang ${opt.lang}: dostępne en, pl`);
const [W, H] = SIZES[opt.ratio];
const query = new URLSearchParams(Object.entries({ ...opt, of }).filter(([, v]) => v));
const server = await createServer({ server: { port: 5232, strictPort: false }, logLevel: 'warn' });
await server.listen();
const url = `${server.resolvedUrls.local[0]}dev/${stem}-carousel.html?${query}`;
let browser;

try {
  browser = await chromium.launch({ channel: 'chrome' });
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
  // także numery położone na planszy, nie może z niej wystawać. Wnętrze elementu, który przycina to, co wychodzi
  // poza jego pole (overflow inne niż visible: <svg> z domyślnym overflow: hidden, np. przycięta mapa albo diagram,
  // i okno mapy z papieru, w którym mapa jest większa niż kadr), sprawdzamy przez pole samego tego elementu;
  // SVG z overflow: visible (np. kreski numerów na planszy) sprawdzamy element po elemencie. Uwaga: wnętrza elementu
  // przycinającego (okno mapy z papieru .rc-map, <svg>) nie sprawdzamy, więc to, co element ucina przy swoim brzegu
  // (np. podpis albo podziałka przy brzegu okna mapy), nie przerywa eksportu: okładki map trzeba obejrzeć.
  const bad = await page.$$eval('.slide', (ss) => ss.flatMap((s, i) => {
    const f = s.querySelector('.frame'), r = f.getBoundingClientRect();
    const out = [];
    if (f.scrollHeight > f.clientHeight + 1 || f.scrollWidth > f.clientWidth + 1) out.push('treść się nie mieści');
    for (const el of f.querySelectorAll('*')) {
      let clipped = false;
      for (let p = el.parentElement; p && p !== f && !clipped; p = p.parentElement) clipped = getComputedStyle(p).overflow !== 'visible';
      if (clipped) continue;
      const e = el.getBoundingClientRect();
      if (e.width && (e.left < r.left - 1 || e.top < r.top - 1 || e.right > r.right + 1 || e.bottom > r.bottom + 1)) {
        out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} wystaje`);
        break;
      }
    }
    return out.length ? [`slajd ${i + 1}: ${out.join(', ')}`] : [];
  }));
  if (bad.length) throw new Error(`Treść wychodzi poza strefę bezpieczną:\n${bad.join('\n')}`);

  // Stopka marki (jeśli jest) mieści się w slajdzie, w jednej linii i nie zachodzi na .frame.
  const badFoot = await page.$$eval('.slide', (ss) => ss.flatMap((s, i) => {
    const b = s.querySelector('.brand-foot');
    if (!b) return [];
    const r = b.getBoundingClientRect(), sr = s.getBoundingClientRect(), f = s.querySelector('.frame').getBoundingClientRect();
    if (b.scrollWidth > b.clientWidth + 1) return [`slajd ${i + 1}: stopka się nie mieści`];
    if (r.left < sr.left || r.right > sr.right || r.top < sr.top || r.bottom > sr.bottom) return [`slajd ${i + 1}: stopka wychodzi poza slajd`];
    if (r.top < f.bottom && r.bottom > f.top && r.left < f.right && r.right > f.left) return [`slajd ${i + 1}: stopka zachodzi na treść`];
    return [];
  }));
  if (badFoot.length) throw new Error(`Stopka marki:\n${badFoot.join('\n')}`);

  await mkdir('exports', { recursive: true });
  const slides = page.locator('.slide');
  const n = await slides.count();
  for (let i = 0; i < n; i++) {
    const file = `exports/${name}-${String(i + 1).padStart(2, '0')}.png`;
    await slides.nth(i).screenshot({ path: file });
    // nagłówek PNG (IHDR): szerokość i wysokość na bajtach 16–23
    const png = await readFile(file), w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    if (w !== W || h !== H) throw new Error(`${file} ma ${w}×${h}, a karuzela ${opt.ratio} wymaga ${W}×${H}`);
    console.log(`${file} ${w}×${h}`);
  }
} finally {
  // browser jest pusty, gdy Chrome nie wystartował; serwer Vite zamykamy zawsze
  try { await browser?.close(); } finally { await server.close(); }
}
