// Obrazek podglądu linku (og:image, B-263): PNG 1200 × 630, papierowa kartka na morzu, po lewej ilustracje albo scena miejsca, po prawej nazwa.
// Rysuje resvg (WebAssembly), więc build nie potrzebuje przeglądarki. Fonty z scripts/fonts/ (OFL): resvg nie czyta
// Google Fonts, a stałe odmiany Bodoni Moda 700 i Libre Franklin 600 to te same kroje co na stronie.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { Worker, isMainThread, workerData } from 'node:worker_threads';
import { Resvg, initWasm } from '@resvg/resvg-wasm';

const OG_W = 1200, OG_H = 630;
const read = (f: string) => readFileSync(join(import.meta.dirname, 'fonts', f));
const font = { fontBuffers: [read('BodoniModa-Bold.ttf'), read('LibreFranklin-SemiBold.ttf')], loadSystemFonts: false };
const INK = '#2a1c12', MUTED = '#76604a', ACCENT = '#b8321f', PAPER = '#fbf4e4', SEA = '#2f6f86';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">${body}</svg>`;
const text = (s: string, x: number, y: number, size: number, fill: string, family = 'Bodoni Moda', extra = '') =>
  `<text x="${x}" y="${y}" font-family="${family}" font-weight="${family === 'Bodoni Moda' ? 700 : 600}" font-size="${size}" fill="${fill}"${extra}>${esc(s)}</text>`;
const widths = new Map<string, number>();
/** Szerokość napisu w px; mierzona raz przy 100 px, bo rośnie proporcjonalnie do rozmiaru. */
function width(s: string, size: number, family?: string) {
  const key = `${family}|${s}`;
  if (!widths.has(key)) {
    const r = new Resvg(svg(text(s, 0, 200, 100, INK, family)), { font }), b = r.getBBox();
    widths.set(key, (b?.width ?? 0) / 100);
    b?.free(); r.free();
  }
  return widths.get(key)! * size;
}
/** Największy rozmiar, w którym `s` mieści się w `max` px szerokości i `lines` wierszach. */
function fit(s: string, max: number, lines: number, sizes: number[], family?: string) {
  for (const size of sizes) {
    const out: string[] = [];
    for (const w of s.split(' ')) {
      const next = out.length ? `${out.at(-1)} ${w}` : w;
      if (out.length && width(next, size, family) <= max) out[out.length - 1] = next; else out.push(w);
    }
    if (out.length <= lines && out.every((l) => width(l, size, family) <= max)) return { size, out };
  }
  throw new Error(`og-image: „${s}” nie mieści się na obrazku`);
}
/** Poszarpany brzeg kartki, jak jag() w regions/flat/card.ts. */
function jagged(x: number, y: number, w: number, h: number) {
  const d = (i: number) => (((Math.sin(i * 78.233) * 43758.5453) % 1) + 1) % 1 * 6, p: string[] = [], s = 24;
  let i = 0;
  for (let a = 0; a < w; a += s) p.push(`${x + a},${(y + d(i++)).toFixed(1)}`);
  for (let a = 0; a < h; a += s) p.push(`${(x + w - d(i++)).toFixed(1)},${y + a}`);
  for (let a = w; a > 0; a -= s) p.push(`${x + a},${(y + h - d(i++)).toFixed(1)}`);
  for (let a = h; a > 0; a -= s) p.push(`${(x + d(i++)).toFixed(1)},${y + a}`);
  return p.join(' ');
}
const CARD = jagged(36, 32, OG_W - 72, OG_H - 64);
const waves = Array.from({ length: 14 }, (_, r) => `<path d="M-20 ${r * 48 + 14}${'q15 -12 30 0t30 0'.repeat(21)}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3"/>`).join('');
const tape = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-75" y="-19" width="150" height="38" fill="#e8cf9a" fill-opacity=".92"/>${[-50, -25, 0, 25, 50].map((k) => `<path d="M${k} -19v38" stroke="#fff" stroke-opacity=".45" stroke-width="7"/>`).join('')}</g>`;

/** `pictures`: pliki SVG ilustracji (0, 1 albo 3); bez nich tekst stoi na całej szerokości.
 *  `scene`: plik SVG sceny miejsca (320 × 200) zamiast ilustracji. `file`: gdzie zapisać PNG. */
export interface OgImage { file: string; kicker: string; title: string; sub?: string; pictures?: string[]; scene?: string }
function draw(o: OgImage): Uint8Array {
  // trzy talerze regionu: jeden większy z przodu, dwa z tyłu
  const pictures = o.pictures ?? [];
  const at = pictures.length > 1 ? [[76, 92, 260], [292, 92, 260], [150, 262, 320]] : [[74, 92, 446]];
  const dishes = pictures.map((f, i) => {
    const [x, y, s] = at[i], src = readFileSync(f, 'utf8').replaceAll('id="a"', `id="p${i}"`).replaceAll('href="#a"', `href="#p${i}"`)
      .replace(/var\(--e,\s*([^)]+)\)/g, '$1'); // resvg nie zna var(); zapas to właściwy kolor, a biały brzeg daje obrys
    return `<g filter="url(#sh)">${src.replace(/<svg [^>]*?viewBox="([^"]+)"[^>]*>/, `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="$1">`)}</g>`;
  }).join('');
  // cienie arkuszy sceny to setki filtrów (2–3 s na obrazek), a w tej skali prawie ich nie widać
  const scene = o.scene && `<rect x="80" y="129" width="550" height="350" fill="#173e4c" fill-opacity=".35"/><rect x="72" y="120" width="550" height="350" fill="#fff"/>${
    readFileSync(o.scene, 'utf8').replace(/ filter="[^"]*"/g, '').replace(/<svg [^>]*>/, '<svg x="82" y="130" width="530" height="330" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">')}`;
  const pics = scene || dishes;
  const x = scene ? 662 : pics ? 578 : 110, max = OG_W - 84 - x;
  const t = fit(o.title, max, 3, [88, 80, 70, 62, 54, 46, 40]), lh = t.size * 1.06;
  const sub = o.sub ? fit(o.sub, max, 2, [34, 30, 26], 'Libre Franklin') : { size: 0, out: [] };
  // podpis nad nazwą (kilka prowincji bywa długich): najwyżej dwa wiersze; zapas 12% na odstępy między literami
  const k = fit(o.kicker.toUpperCase(), max * 0.88, 2, [27, 24, 21, 18], 'Libre Franklin'), kh = (k.out.length - 1) * k.size * 1.25;
  // blok tekstu na środku wysokości kartki, nad podpisem strony
  const h = 48 + kh + t.out.length * lh + (sub.out.length ? 22 + sub.out.length * sub.size * 1.3 : 0);
  let y = 290 - h / 2 + 26;
  const lines = k.out.map((l, i) => text(l, x, y + i * k.size * 1.25, k.size, ACCENT, 'Libre Franklin', ' letter-spacing="2"'));
  y += kh + 22 + t.size * 0.8;
  for (const l of t.out) { lines.push(text(l, x, y, t.size, INK)); y += lh; }
  y += 22 - t.size * 0.8 + sub.size * 0.8;
  for (const l of sub.out) { lines.push(text(l, x, y, sub.size, MUTED, 'Libre Franklin')); y += sub.size * 1.3; }
  const r = new Resvg(svg(`<defs><filter id="sh" x="-15%" y="-15%" width="135%" height="135%" color-interpolation-filters="sRGB"><feDropShadow dx="6" dy="9" stdDeviation="5" flood-color="${INK}" flood-opacity=".38"/></filter></defs>
    <rect width="${OG_W}" height="${OG_H}" fill="${SEA}"/>${waves}<polygon points="${CARD}" transform="translate(8 11)" fill="#173e4c" fill-opacity=".55"/><polygon points="${CARD}" fill="${PAPER}"/>
    ${tape(70, 58, -36)}${tape(OG_W - 70, 58, 36)}${pics}${lines.join('')}
    <path d="M${x} 520h90" stroke="${INK}" stroke-width="3"/>${text('Flavours of Italy', x, 563, 34, INK)}`), { font });
  const im = r.render(), png = im.asPng();
  im.free(); r.free();
  return png;
}

/** Rysuje wszystkie obrazki w kilku wątkach (jeden obrazek to ok. 0,25 s, a jest ich ponad 200). */
export async function ogImages(all: OgImage[]) {
  const n = Math.min(4, availableParallelism());
  await Promise.all(Array.from({ length: n }, (_, k) => new Promise<void>((ok, fail) => {
    new Worker(new URL(import.meta.url), { workerData: all.filter((_, i) => i % n === k) })
      .once('error', fail).once('exit', (code) => (code ? fail(new Error(`og-image: wątek zakończony kodem ${code}`)) : ok()));
  })));
}
if (!isMainThread) {
  await initWasm(readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm')));
  for (const o of workerData as OgImage[]) writeFileSync(o.file, draw(o));
}
