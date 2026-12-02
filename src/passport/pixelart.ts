// Grafika 8-bit paszportu. Wszystko rysujemy w małej rozdzielczości na canvasie, a CSS powiększa to
// z image-rendering: pixelated. Pieczątki są jednokolorowe jak prawdziwy tusz: tło regionu ze sceny 8-bit
// (src/pixel/engine.ts) przechodzi przez dithering i dostaje „zużycie” gumowej pieczątki.
import { C, H, PIXEL_FONT, W, backdropFor, person, rnd, type PersonOpts } from '../pixel/engine';
import { CATEGORY_COLORS, ICONS, iconFor, type DishEntry } from '../data';
import { STAMP_TEXT, type Badge } from './rules';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const lum = (r: number, g: number, b: number) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
const ctx2d = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;

/** Kolory tuszu pieczątek regionów (jak w prawdziwym paszporcie: każda granica ma swój). */
export const INKS = ['#b8321f', '#2a4f8f', '#2f6b3a', '#6b3a8f', '#1f6f78', '#8f2316', '#3b2a1e', '#a8452a'];
export const inkFor = (code: string) => INKS[(Number(code) * 5) % INKS.length];
/** Lekki, stały obrót pieczątki (stopnie), żeby strony nie wyglądały na wydrukowane. */
export const tiltFor = (seed: number, max = 7) => Math.round((rnd(seed) * 2 - 1) * max * 10) / 10;

const MONTHS = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];
export const stampDate = (t?: number) => {
  if (!t) return null;
  const d = new Date(t);
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/* ---------- kształty pieczątek jako funkcje odległości (ujemna = w środku) ---------- */
type Sdf = (x: number, y: number) => number;
function shapeSdf(kind: number, w: number, h: number): Sdf {
  const cx = w / 2, cy = h / 2, hw = w / 2 - 1, hh = h / 2 - 1;
  const box = (x: number, y: number) => Math.max(Math.abs(x - cx) - hw, Math.abs(y - cy) - hh);
  if (kind === 1) {
    const r = 10;
    return (x, y) => {
      const qx = Math.abs(x - cx) - (hw - r), qy = Math.abs(y - cy) - (hh - r);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
    };
  }
  if (kind === 2) {
    const c = 9;
    return (x, y) => Math.max(box(x, y), (Math.abs(x - cx) + Math.abs(y - cy) - (hw + hh - c)) / Math.SQRT2);
  }
  if (kind === 3) {
    // brzeg jak ząbkowany znaczek pocztowy
    const step = 8, r = 2.6;
    return (x, y) => {
      let d = box(x, y);
      const nx = Math.round((x - 1) / step) * step + 1, ny = Math.round((y - 1) / step) * step + 1;
      for (const [px, py] of [[nx, 1], [nx, h - 1], [1, ny], [w - 1, ny]]) d = Math.max(d, r - Math.hypot(x - px, y - py));
      return d;
    };
  }
  return box;
}

/** Tekst pikselowy: rysujemy fontem 8-bit i bierzemy tylko wyraźne piksele. */
function textMask(text: string, w: number, h: number, y: number) {
  const c = canvas(w, h), g = ctx2d(c);
  g.font = PIXEL_FONT; g.textBaseline = 'top'; g.fillStyle = '#000';
  const x = Math.round((w - g.measureText(text).width) / 2);
  g.fillText(text, x, y);
  const a = g.getImageData(0, 0, w, h).data;
  return (px: number, py: number) => a[(py * w + px) * 4 + 3] > 120;
}

/** Plamy „zużytego” tuszu: miejsca, gdzie gumka nie dotknęła papieru. */
const wear = (x: number, y: number, seed: number, amount: number) => {
  const blot = Math.sin(x * 0.21 + seed) * Math.cos(y * 0.33 - seed * 1.7) + Math.sin((x + y) * 0.09 + seed * 3);
  return blot > 1.45 - amount || rnd(x * 131 + y * 17 + seed * 7) < amount * 0.12;
};

/** Pieczątka wjazdowa regionu, 144×96 px. */
export function regionStamp(code: string, date: string | null): HTMLCanvasElement {
  const SW = 144, SH = 96, n = Number(code);
  const out = canvas(SW, SH), g = ctx2d(out);
  const sdf = shapeSdf(n % 4, SW, SH);
  const bg = canvas(W, H), bgc = ctx2d(bg);
  bgc.fillStyle = '#ffffff'; bgc.fillRect(0, 0, W, H);
  backdropFor(code)?.(bgc, 7 + n);
  const src = bgc.getImageData(0, 0, W, H).data;
  const t = STAMP_TEXT[code] ?? { name: code, city: '' };
  const top = textMask(t.name, SW, SH, 10);
  const mid = textMask(date ?? 'VISTO', SW, SH, 68);
  const bottom = textMask(`- ${t.city} -`, SW, SH, 80);
  const [r, gg, b] = hex(inkFor(code));
  const img = g.createImageData(SW, SH);
  const win = { x0: 12, x1: SW - 12, y0: 22, y1: 64 };
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const d = sdf(x + 0.5, y + 0.5);
    let ink = false, soft = false, text = false;
    if (d <= -1 && d > -3.2) ink = true; // gruby brzeg
    else if (d <= -5 && d > -6.2) ink = true; // cienka linia wewnętrzna
    else if (d <= -6.2) {
      if (top(x, y) || mid(x, y) || bottom(x, y)) ink = text = true;
      else if (x >= win.x0 && x < win.x1 && y >= win.y0 && y < win.y1) {
        if (y === win.y0 || y === win.y1 - 1) ink = x % 2 === 0;
        else {
          const sx = Math.floor(((x - win.x0) / (win.x1 - win.x0)) * W), sy = Math.floor(((y - win.y0) / (win.y1 - win.y0)) * H);
          const i = (sy * W + sx) * 4;
          const l = lum(src[i], src[i + 1], src[i + 2]);
          ink = l < (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 * 0.95;
          soft = true;
        }
      }
    }
    // napisy zostają czytelne: tylko pojedyncze piksele bez tuszu, bez większych plam
    if (!ink || (text ? rnd(x * 31 + y * 7 + n) < 0.04 : wear(x, y, n, soft ? 0.25 : 0.3))) continue;
    const k = (y * SW + x) * 4;
    img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b;
    img.data[k + 3] = 215 + Math.floor(rnd(x * 7 + y * 13 + n) * 40);
  }
  g.putImageData(img, 0, 0);
  return out;
}

/** Ikona dania jako obrazek (z tych samych plików SVG co pinezki na mapie). */
function iconImage(d: DishEntry): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${ICONS.get(iconFor(d)) ?? ''}</svg>`);
  return img.decode().then(() => img, () => img);
}

/** Mała okrągła pieczątka spróbowanego dania, 40×40 px, w kolorze kategorii. */
export async function dishStamp(d: DishEntry): Promise<HTMLCanvasElement> {
  const S = 40, out = canvas(S, S), g = ctx2d(out);
  const ic = canvas(S, S), icg = ctx2d(ic);
  icg.imageSmoothingEnabled = true;
  icg.drawImage(await iconImage(d), 8, 8, 24, 24);
  const src = icg.getImageData(0, 0, S, S).data;
  const [r, gg, b] = hex(CATEGORY_COLORS[d.category]);
  const img = g.createImageData(S, S);
  const seed = d.id.length * 3 + d.id.charCodeAt(0);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dist = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2);
    const k = (y * S + x) * 4;
    let ink = false;
    if (dist <= 19.5 && dist > 17.2) ink = true;
    else if (dist <= 15.6 && dist > 14.6) ink = (Math.round(Math.atan2(y - 20, x - 20) * 12) % 2) === 0;
    else if (src[k + 3] > 100) {
      const l = lum(src[k], src[k + 1], src[k + 2]);
      ink = l < 0.4 || (l < 0.78 && (x + y) % 2 === 0);
    }
    if (!ink || wear(x, y, seed, 0.2)) continue;
    img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = 225 + Math.floor(rnd(x * 3 + y * 11 + seed) * 30);
  }
  g.putImageData(img, 0, 0);
  return out;
}

/** Złota pieczęć „10/10” za komplet dań regionu, 44×52 px. */
export function goldSeal(text = '10'): HTMLCanvasElement {
  const out = canvas(44, 52), g = ctx2d(out);
  const R = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // wstążki
  for (let i = 0; i < 16; i++) { R(12 - Math.floor(i / 3), 30 + i, 6, 1, i % 4 ? C.red : C.red2); R(26 + Math.floor(i / 3), 30 + i, 6, 1, i % 4 ? C.red : C.red2); }
  R(6, 46, 3, 2, '#00000000');
  for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
    const dx = x + 0.5 - 22, dy = y + 0.5 - 21, a = Math.atan2(dy, dx), dist = Math.hypot(dx, dy);
    const edge = 18 + Math.round(Math.cos(a * 14) * 1.6);
    if (dist > edge) continue;
    const light = (-dx - dy) / 30;
    let c = light > 0.25 ? C.gold3 : light > -0.2 ? C.gold : C.gold2;
    if (dist > edge - 1.2) c = C.gold2;
    if (dist < 13.5 && dist > 12.4) c = C.gold2;
    R(x, y, 1, 1, c);
  }
  g.font = PIXEL_FONT; g.textBaseline = 'top'; g.fillStyle = C.gold2;
  const tx = Math.round(22 - g.measureText(text).width / 2);
  g.fillText(text, tx + 1, 14); g.fillStyle = C.brown2; g.fillText(text, tx, 13);
  for (const [x, y] of [[10, 8], [31, 9], [9, 30], [33, 28]]) R(x, y, 1, 1, '#fff8e6');
  return out;
}

/* ---------- odznaki: medal 24×24 z symbolem 7×7 ---------- */
const GLYPHS: Record<string, string[]> = {
  stamp: ['..###..', '..###..', '...#...', '...#...', '#######', '#######', '.#####.'],
  ten: ['.#..##.', '##.#..#', '.#.#..#', '.#.#..#', '.#.#..#', '.#..##.', '###....'],
  fifty: ['###.##.', '#..#..#', '##.#..#', '..##..#', '..##..#', '#.##..#', '##..##.'],
  compass: ['...#...', '..###..', '.#.#.#.', '...#...', '.#.#.#.', '..###..', '...#...'],
  island: ['.###.#.', '#.#.#..', '..#....', '..#....', '.###...', '#######', '.#.#.#.'],
  cheese: ['.......', '....##.', '..####.', '#######', '#.#####', '###.#.#', '#######'],
  fork: ['#.#.#..', '#.#.#..', '#####..', '.###...', '..#....', '..#....', '..#....'].map((r) => '.' + r.slice(0, 6)),
  cake: ['...#...', '...#...', '.#####.', '.#.#.#.', '#######', '#.#.#.#', '#######'],
  cone: ['..###..', '.#####.', '.#####.', '#######', '.#.#.#.', '..#.#..', '...#...'],
  star: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '##...##'],
  boot: ['..###..', '..###..', '...##..', '...###.', '....##.', '.#####.', '.##..#.'],
  crown: ['.......', '#..#..#', '##.#.##', '#######', '#######', '#######', '.......'],
};
const TIER = {
  bronze: ['#e3a868', '#b87333', '#7a4a1f'],
  silver: ['#f1f1ec', '#b9bcc0', '#6f7377'],
  gold: [C.gold3, C.gold, C.gold2],
} as const;

export function badgeSprite(b: Badge, on: boolean): HTMLCanvasElement {
  const out = canvas(24, 24), g = ctx2d(out);
  const R = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const [hi, mid, lo] = on ? TIER[b.tier] : ['#d8ccb4', '#bfb196', '#9c8f76'];
  // wstążka
  const rib = on ? [C.red, C.w, C.green] : ['#c8bca4', '#ddd2bc', '#c8bca4'];
  for (let y = 0; y < 8; y++) { R(7 + Math.floor(y / 3), y, 3, 1, rib[0]); R(10 + Math.floor(y / 4), y, 2, 1, rib[1]); R(12, y, 2, 1, rib[1]); R(14 - Math.floor(y / 3), y, 3, 1, rib[2]); }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x + 0.5 - 12, dy = y + 0.5 - 15, d = Math.hypot(dx, dy);
    if (d > 8.6) continue;
    R(x, y, 1, 1, d > 7.4 ? lo : (dx + dy < -3 ? hi : mid));
  }
  const glyph = GLYPHS[b.glyph] ?? GLYPHS.star;
  glyph.forEach((row, gy) => [...row].forEach((ch, gx) => { if (ch === '#') R(9 + gx, 12 + gy, 1, 1, lo); }));
  if (on) { R(7, 10, 1, 1, '#fff8e6'); R(8, 9, 1, 1, '#fff8e6'); }
  return out;
}

/** Zdjęcie posiadacza: postać 8-bit, kapelusz zależy od rangi. 20×24 px. */
export function avatar(hat: PersonOpts['hat']): HTMLCanvasElement {
  const out = canvas(20, 24), g = ctx2d(out);
  g.fillStyle = '#cfe3e8'; g.fillRect(0, 0, 20, 24);
  g.fillStyle = '#bcd6dd'; for (let y = 0; y < 24; y += 3) g.fillRect(0, y, 20, 1);
  person(g, 5, 6, { hat, coat: hat === 'chef' ? C.w : '#b8321f', apron: hat === 'chef' ? C.cream : undefined, arms: 'down', hatColor: hat === 'beret' ? '#2a1c12' : C.red, mustache: hat === 'chef' || hat === 'bun' });
  g.fillStyle = '#8fb6c0'; g.fillRect(0, 22, 20, 2);
  return out;
}
