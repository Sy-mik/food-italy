/* Mały silnik pikselowy: wszystko rysujemy na canvasie 128×64 przez fillRect,
   a CSS powiększa go z image-rendering: pixelated. Czas kwantujemy do 12 kl./s. */
export const W = 128, H = 64, FPS = 12;
export type Ctx = CanvasRenderingContext2D;

export const C = {
  k: '#1b1410', ink: '#2a1c12', w: '#fff8e6', cream: '#f3e3b8', skin: '#f0b98a',
  red: '#cf3b22', red2: '#8f2316', gold: '#e8b64a', gold2: '#c98d2b', gold3: '#f6d77e',
  green: '#5b9a2e', green2: '#3d6e1f', green3: '#8cc63f', blue: '#2f7ca3', blue2: '#1f5672',
  sky: '#9fd3e6', sky2: '#c9ecf2', sea: '#2f6f86', sand: '#e8cf9f', brown: '#8f5d28', brown2: '#5e3a17',
  grey2: '#6a6a66', grey3: '#cfcfc8', orange: '#e0782a', yellow: '#ffd23f', pink: '#b3437a',
  brick: '#a8452a', brick2: '#7e3019', coffee: '#4a2a14', cocoa: '#6b3d1f',
};

export function R(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
export function P(ctx: Ctx, x: number, y: number, c: string) { R(ctx, x, y, 1, 1, c); }
export function disc(ctx: Ctx, cx: number, cy: number, r: number, c: string) {
  ctx.fillStyle = c;
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.8));
    ctx.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
  }
}
export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, c: string) {
  ctx.fillStyle = c;
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5)))));
    ctx.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
  }
}
export function clipped(ctx: Ctx, x: number, y: number, w: number, h: number, fn: () => void) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(); ctx.restore();
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);
/** Postęp 0..1 w przedziale [a, b]. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export function rnd(seed: number) { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1, 7), 16), pb = parseInt(b.slice(1, 7), 16);
  const ch = (s: number) => (((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t) | 0;
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
export const PIXEL_FONT = '8px "Press Start 2P", ui-monospace, monospace';
export function label(ctx: Ctx, s: string, y: number, c: string, shadow: string = C.k) {
  ctx.font = PIXEL_FONT; ctx.textBaseline = 'top';
  const x = Math.round((W - ctx.measureText(s).width) / 2);
  ctx.fillStyle = shadow; ctx.fillText(s, x + 1, y + 1);
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
export function sparkle(ctx: Ctx, x: number, y: number, t: number, c: string = C.w) {
  const f = Math.floor(t * FPS) % 4;
  if (f === 3) return;
  P(ctx, x, y, c);
  if (f >= 1) { P(ctx, x - 1, y, c); P(ctx, x + 1, y, c); P(ctx, x, y - 1, c); P(ctx, x, y + 1, c); }
  if (f === 2) { P(ctx, x - 2, y, c); P(ctx, x + 2, y, c); P(ctx, x, y - 2, c); P(ctx, x, y + 2, c); }
}
/** Napis na końcu sceny: stały w trakcie, miga w pętli spoczynkowej. */
export const showLabel = (t: number, idle: boolean) => !idle || Math.floor(t * 2) % 2 === 1;

/* ---------- postać 10×16, (x, y) = lewy górny róg, stopy na y+16; patrzy w prawo, chyba że face = -1 ---------- */
export interface PersonOpts {
  face?: 1 | -1; coat?: string; pants?: string; hair?: string; skin?: string; apron?: string; belt?: string;
  frame?: 0 | 1; arms?: 'down' | 'forward' | 'forwardLow' | 'push' | 'up' | 'tray';
  hat?: 'chef' | 'cap' | 'bun' | 'beret' | 'none'; hatColor?: string; mustache?: boolean;
}
export function person(ctx: Ctx, x: number, y: number, o: PersonOpts = {}) {
  const f = o.face === -1 ? -1 : 1;
  const px = (lx: number, ly: number, w: number, h: number, c: string) => R(ctx, f === 1 ? x + lx : x + 9 - lx - (w - 1), y + ly, w, h, c);
  const coat = o.coat ?? C.w, pants = o.pants ?? C.blue2, hair = o.hair ?? C.brown2, skin = o.skin ?? C.skin;
  const arms = o.arms ?? 'down';
  if (arms === 'up') { px(2, 2, 1, 4, coat); px(2, 1, 1, 1, skin); }
  if (o.frame === 1) {
    px(3, 11, 2, 1, pants); px(2, 12, 2, 1, pants); px(1, 13, 2, 2, pants);
    px(5, 11, 2, 1, pants); px(6, 12, 2, 1, pants); px(7, 13, 2, 2, pants);
    px(0, 15, 3, 1, C.k); px(7, 15, 3, 1, C.k);
  } else {
    px(3, 11, 2, 4, pants); px(5, 11, 2, 4, pants);
    px(3, 15, 2, 1, C.k); px(5, 15, 3, 1, C.k);
  }
  px(2, 5, 6, 6, coat);
  if (o.apron) px(3, 7, 5, 4, o.apron);
  px(2, 10, 6, 1, o.belt ?? C.red);
  px(3, 1, 4, 4, skin); px(7, 3, 1, 1, skin);
  px(5, 2, 1, 1, C.k);
  if (o.mustache) px(5, 4, 3, 1, C.k);
  px(3, 0, 4, 1, hair); px(2, 0, 1, 3, hair);
  if (o.hat === 'chef') { px(2, -4, 6, 3, C.w); px(3, -1, 4, 1, C.w); px(2, -4, 1, 1, C.grey3); }
  else if (o.hat === 'cap') { px(2, -1, 5, 1, C.w); px(3, -2, 3, 1, C.w); px(7, -1, 2, 1, C.w); }
  else if (o.hat === 'bun') { px(1, -1, 3, 2, hair); }
  else if (o.hat === 'beret') { px(2, -1, 6, 1, o.hatColor ?? C.red); px(3, -2, 4, 1, o.hatColor ?? C.red); }
  if (arms === 'down') { px(7, 5, 1, 4, coat); px(7, 9, 1, 1, skin); }
  else if (arms === 'forward') { px(7, 6, 3, 1, coat); px(10, 6, 1, 1, skin); }
  else if (arms === 'forwardLow') { px(7, 7, 3, 1, coat); px(10, 7, 1, 2, skin); }
  else if (arms === 'push') { px(7, 6, 2, 2, coat); px(9, 6, 2, 2, skin); }
  else if (arms === 'up') { px(7, 2, 1, 4, coat); px(7, 1, 1, 1, skin); }
  else if (arms === 'tray') { px(7, 6, 2, 1, coat); px(8, 5, 1, 1, coat); px(9, 4, 1, 1, skin); }
}
/** Podskok przy radości: co drugą ćwierć sekundy postać jest 2 px wyżej. */
export const hop = (t: number, on: boolean) => (on && Math.floor(t * 4) % 2 ? -2 : 0);

/* ---------- tła ---------- */
export function bgPoValley(ctx: Ctx, t: number) {
  R(ctx, 0, 0, W, H, C.sky); R(ctx, 0, 0, W, 10, C.sky2);
  const cx = ((t * 2) % (W + 40)) - 20;
  R(ctx, cx, 8, 14, 3, C.w); R(ctx, cx + 3, 6, 8, 2, C.w);
  R(ctx, ((cx + 70) % (W + 40)) - 20, 14, 10, 2, C.w);
  for (let x = 0; x < W; x++) { const h1 = 36 + Math.round(Math.sin(x / 14) * 3 + Math.sin(x / 5)); R(ctx, x, h1, 1, H - h1, C.green); }
  for (const p of [12, 18, 96, 104, 110]) { R(ctx, p, 26, 3, 10, C.green2); R(ctx, p + 1, 24, 1, 2, C.green2); }
  R(ctx, 64, 26, 22, 12, C.cream); R(ctx, 62, 24, 26, 3, C.brick); R(ctx, 66, 22, 18, 2, C.brick);
  R(ctx, 72, 31, 5, 7, C.brown2); R(ctx, 66, 29, 3, 3, C.blue2); R(ctx, 80, 29, 3, 3, C.blue2);
  R(ctx, 0, 46, W, 18, C.green3); R(ctx, 0, 48, W, 10, C.sand); R(ctx, 0, 58, W, 6, C.green);
  for (let x = 0; x < W; x += 7) P(ctx, x + 3, 52, C.gold2);
}
export function bgKitchen(ctx: Ctx, wall: 'tiles' | 'bricks' = 'tiles') {
  if (wall === 'bricks') {
    R(ctx, 0, 0, W, H, C.brick);
    for (let y = 0; y < 44; y += 4) {
      R(ctx, 0, y + 3, W, 1, C.brick2);
      for (let x = (y / 4) % 2 ? 0 : 4; x < W; x += 8) R(ctx, x, y, 1, 3, C.brick2);
    }
  } else {
    // kafle w palecie Vintage (docs/STYL.md): papier i ochra zamiast błękitu
    R(ctx, 0, 0, W, H, '#fbf4e4');
    for (let y = 0; y < 44; y += 6) for (let x = 0; x < W; x += 6) if (((x + y) / 6) % 2 === 0) R(ctx, x, y, 6, 6, '#ead09b');
  }
  R(ctx, 0, 44, W, 3, C.brown); R(ctx, 0, 47, W, 17, C.brown2);
  for (let x = 4; x < W; x += 16) R(ctx, x, 50, 10, 1, C.brown);
}
/** Wnętrza z ciemniejszą, spokojną ścianą, żeby jasny pierwszy plan (fartuchy, krem, para) się nie zlewał. */
export type Room = 'hearth' | 'pastry' | 'trattoria';
export function bgRoom(ctx: Ctx, room: Room) {
  const floor = () => { R(ctx, 0, 44, W, 3, C.brown); R(ctx, 0, 47, W, 17, C.brown2); for (let x = 4; x < W; x += 16) R(ctx, x, 50, 10, 1, C.brown); };
  if (room === 'hearth') {
    // szałwiowa ściana kuchni, belka, miedziane rondle tylko po bokach (środek zostaje dla garnka i pary)
    R(ctx, 0, 0, W, 44, '#5f6f4a');
    for (let i = 0; i < 40; i++) P(ctx, Math.floor(rnd(i) * W), Math.floor(rnd(i + 50) * 44), '#56653f');
    R(ctx, 0, 0, W, 3, '#3a2a1a'); R(ctx, 0, 8, 34, 1, '#3a2a1a'); R(ctx, 94, 8, 34, 1, '#3a2a1a');
    for (const [x, r] of [[8, 3], [19, 4], [29, 2], [100, 3], [111, 4], [122, 2]]) {
      R(ctx, x, 9, 1, 3, '#3a2a1a'); disc(ctx, x, 12 + r, r, '#b8733a'); P(ctx, x - 1, 11 + r, '#d9955a');
    }
    for (const x of [44, 84]) { R(ctx, x, 3, 1, 6, '#3a2a1a'); for (let i = 0; i < 3; i++) R(ctx, x - 1 + (i % 2) * 2, 9 + i * 2, 2, 2, '#efe6cc'); }
  } else if (room === 'pastry') {
    // morska ściana cukierni z boazerią i półką ze słoikami
    R(ctx, 0, 0, W, 44, '#2f5a6a'); R(ctx, 0, 30, W, 14, '#28505e');
    for (let x = 0; x < W; x += 16) R(ctx, x, 30, 1, 14, '#204452');
    R(ctx, 0, 30, W, 1, '#3f6f80');
    R(ctx, 0, 14, W, 1, '#1f3f4a');
    const jars: [number, string][] = [[4, '#f3c4d8'], [11, C.gold3], [18, C.cream], [104, C.cream], [111, '#f3c4d8'], [118, C.gold3]];
    for (const [x, c] of jars) { R(ctx, x, 9, 5, 5, c); R(ctx, x, 8, 5, 1, '#1f3f4a'); P(ctx, x + 1, 10, C.w); }
  } else {
    // trattoria: butelkowa zieleń, ciemniejsza boazeria ze złotą listwą, obrazki w złotych ramach, półka z winem
    R(ctx, 0, 0, W, 44, '#2f4a3a'); R(ctx, 0, 28, W, 16, '#243a2d'); R(ctx, 0, 28, W, 1, C.gold2);
    for (let x = 0; x < W; x += 20) R(ctx, x, 29, 1, 15, '#1c2f24');
    for (const [x, y] of [[12, 8], [98, 6]]) {
      R(ctx, x, y, 16, 12, C.gold2); R(ctx, x + 1, y + 1, 14, 10, '#9fd3e6'); R(ctx, x + 1, y + 7, 14, 4, '#7d9a4a'); disc(ctx, x + 11, y + 4, 1, C.yellow);
    }
    R(ctx, 40, 14, 20, 1, '#5a3a1f');
    for (let i = 0; i < 4; i++) { R(ctx, 42 + i * 5, 8, 3, 6, i % 2 ? '#5b2a1a' : '#2a3a1a'); P(ctx, 43 + i * 5, 7, '#2a1c12'); }
  }
  floor();
}
export function bgLiguria(ctx: Ctx, t: number) {
  R(ctx, 0, 0, W, H, '#ffe2a8'); R(ctx, 0, 0, W, 12, '#ffd08a');
  disc(ctx, 100, 12, 6, C.yellow);
  R(ctx, 0, 30, W, 14, C.sea);
  for (let x = 0; x < W; x += 9) R(ctx, (x + Math.floor(t * 4)) % W, 34 + (x % 3) * 3, 4, 1, '#5fa3bb');
  for (let i = 0; i < 6; i++) R(ctx, 0, 18 + i * 3, 34 - i * 2, 3, i % 2 ? C.green2 : C.green);
  const houses: [number, number, string][] = [[2, 22, C.orange], [8, 20, C.yellow], [14, 23, C.pink], [20, 21, C.red], [5, 27, C.gold]];
  for (const [hx, hy, c] of houses) { R(ctx, hx, hy, 5, 5, c); R(ctx, hx + 2, hy + 3, 1, 2, C.brown2); }
  R(ctx, 0, 44, W, 3, '#d8d4cc'); R(ctx, 0, 47, W, 17, '#b9b3a8');
}
export function bgRome(ctx: Ctx) {
  R(ctx, 0, 0, W, H, '#ffc98a'); R(ctx, 0, 0, W, 10, '#ffb36b');
  R(ctx, 70, 14, 50, 26, '#d9a66b'); R(ctx, 70, 14, 50, 2, '#b8834e');
  for (let r = 0; r < 3; r++) for (let a = 0; a < 7; a++) R(ctx, 73 + a * 7, 18 + r * 7, 3, 4, C.brown);
  R(ctx, 112, 10, 8, 30, '#d9a66b');
  for (const [px, py] of [[14, 18], [40, 22]]) { R(ctx, px, py + 4, 2, 16, C.brown2); ellipse(ctx, px + 1, py + 2, 8, 3, C.green2); }
  R(ctx, 0, 40, W, 4, '#c58b5c'); R(ctx, 0, 44, W, 20, '#f0e2c2');
  for (let x = 0; x < W; x += 8) for (let y = 46; y < 64; y += 6) if (((x + y) / 2) % 4 < 2) R(ctx, x, y, 8, 3, '#d33d2a');
}
export function bgEtna(ctx: Ctx, t: number) {
  R(ctx, 0, 0, W, H, '#ffb87a'); R(ctx, 0, 0, W, 8, '#ff9a6b');
  for (let x = 0; x < W; x++) {
    const d = Math.abs(x - 88), top = d < 6 ? 16 : 16 + (d - 6) * 0.7;
    if (top < 44) R(ctx, x, Math.round(top), 1, 44 - Math.round(top), d < 30 ? '#6a4a3a' : '#7d5a44');
  }
  R(ctx, 84, 16, 9, 2, C.w);
  for (let i = 0; i < 4; i++) {
    const p = (t * 0.5 + i / 4) % 1;
    ellipse(ctx, 88 + Math.sin(p * 4 + i) * 3 + p * 8, 14 - p * 14, 2 + Math.round(p * 3), 1 + Math.round(p * 2), mixHex('#8a7a72', '#ffb87a', p * 0.6));
  }
  R(ctx, 12, 26, 2, 18, C.brown2); disc(ctx, 13, 22, 7, C.green2);
  for (const [lx, ly] of [[9, 20], [15, 18], [17, 24], [10, 25]]) R(ctx, lx, ly, 2, 2, C.yellow);
  R(ctx, 0, 44, W, 3, '#3b6ea5'); R(ctx, 0, 47, W, 17, '#2d5a8a');
  for (let x = 0; x < W; x += 10) for (let y = 49; y < 64; y += 8) R(ctx, x + ((y / 8) % 2) * 5, y, 3, 3, C.yellow);
}
export function bgAlps(ctx: Ctx, t: number) {
  R(ctx, 0, 0, W, H, '#bfe3f0'); R(ctx, 0, 0, W, 8, '#a9d8ea');
  const cx = ((t * 2) % (W + 40)) - 20;
  R(ctx, cx, 6, 12, 3, C.w); R(ctx, cx + 3, 4, 6, 2, C.w);
  // szczyty ze śniegiem powyżej linii y = 17
  const peaks = [[18, 8], [56, 4], [92, 11], [124, 7]];
  for (let x = 0; x < W; x++) {
    let top = 99;
    for (const [px, py] of peaks) top = Math.min(top, py + Math.abs(x - px) * 0.95);
    top = Math.round(top);
    if (top < 40) { R(ctx, x, top, 1, 40 - top, x % 9 < 4 ? '#7d8fa3' : '#71839a'); if (top < 17) R(ctx, x, top, 1, 17 - top, '#f4f8fb'); }
  }
  for (let x = 0; x < W; x++) { const h = 34 + Math.round(Math.sin(x / 9) * 2 + Math.sin(x / 4)); R(ctx, x, h, 1, 44 - h, C.green2); }
  for (const p of [8, 28, 104, 118]) { for (let i = 0; i < 9; i++) R(ctx, p - Math.floor(i / 2), 25 + i, 1 + Math.floor(i / 2) * 2, 1, '#2f5a1a'); R(ctx, p, 34, 1, 3, C.brown2); }
  R(ctx, 0, 44, W, 20, C.green); R(ctx, 0, 49, W, 8, '#d9c79a');
  for (let x = 2; x < W; x += 11) { P(ctx, x, 46, C.w); P(ctx, x + 5, 60, C.yellow); }
}
/** Wzgórza środkowych Włoch: cyprysy, winnice, miasteczko na wzgórzu. */
export function bgHills(ctx: Ctx, t: number) {
  R(ctx, 0, 0, W, H, '#ffe7b0'); R(ctx, 0, 0, W, 10, '#ffd890');
  const cx = ((t * 1.5) % (W + 40)) - 20;
  R(ctx, cx, 7, 12, 2, '#fff3d6');
  for (let x = 0; x < W; x++) { const h = 24 + Math.round(Math.sin(x / 16) * 4 + Math.sin(x / 7)); R(ctx, x, h, 1, 44 - h, '#a9b86a'); }
  // miasteczko z wieżą na szczycie wzgórza
  for (const [hx, hy, w] of [[84, 17, 6], [91, 15, 5], [97, 18, 7], [105, 19, 5]]) { R(ctx, hx, hy, w, 6, C.cream); R(ctx, hx, hy - 1, w, 1, C.brick); P(ctx, hx + 2, hy + 3, C.brown2); }
  R(ctx, 95, 8, 3, 8, C.cream); R(ctx, 95, 7, 3, 1, C.brick);
  for (let x = 0; x < W; x++) { const h = 33 + Math.round(Math.sin(x / 11 + 2) * 3); R(ctx, x, h, 1, 44 - h, '#8aa04a'); }
  for (let y = 37; y < 44; y += 3) for (let x = (y % 2) * 3; x < W; x += 6) R(ctx, x, y, 3, 1, C.green2);
  for (const p of [12, 20, 58, 118]) { R(ctx, p, 22, 3, 14, '#2f5a1a'); R(ctx, p + 1, 19, 1, 3, '#2f5a1a'); }
  R(ctx, 0, 44, W, 20, '#d9b77a'); R(ctx, 0, 44, W, 2, '#c79a55');
  for (let x = 3; x < W; x += 13) R(ctx, x, 55, 6, 1, '#c79a55');
}
/** Południe: morze, białe domy, trullo, drzewo oliwne, jasny bruk. */
export function bgSouth(ctx: Ctx, t: number) {
  R(ctx, 0, 0, W, H, '#bfe6f5'); R(ctx, 0, 0, W, 9, '#a6dcf2');
  disc(ctx, 88, 9, 5, C.yellow);
  R(ctx, 0, 28, W, 16, '#2f8fb0');
  for (let x = 0; x < W; x += 8) R(ctx, (x + Math.floor(t * 3)) % W, 31 + (x % 3) * 4, 4, 1, '#7cc3d8');
  for (const [hx, hy, w, h] of [[0, 24, 12, 20], [10, 28, 10, 16], [19, 31, 8, 13]]) { R(ctx, hx, hy, w, h, C.w); R(ctx, hx, hy, w, 1, '#e3dccb'); R(ctx, hx + 3, hy + h - 6, 3, 6, C.blue); }
  // trullo: stożkowy kamienny dach
  R(ctx, 28, 34, 12, 10, C.w);
  for (let i = 0; i < 9; i++) R(ctx, 28 + Math.floor(i * 0.6), 34 - i, 12 - Math.floor(i * 1.2), 1, i % 2 ? '#8a8a84' : '#9b9b94');
  R(ctx, 33, 24, 2, 2, C.w); R(ctx, 32, 38, 3, 6, C.brown2);
  R(ctx, 108, 30, 3, 14, C.brown2); R(ctx, 106, 34, 2, 1, C.brown2);
  ellipse(ctx, 109, 26, 12, 6, '#7d9a5a');
  for (const [ox, oy] of [[-8, -2], [-3, 1], [2, -3], [6, 0], [9, -2], [-6, 3]]) P(ctx, 109 + ox, 26 + oy, '#c4d1a8');
  R(ctx, 0, 44, W, 20, '#efe4cc');
  for (let y = 47; y < H; y += 5) { R(ctx, 0, y, W, 1, '#ddd0b1'); for (let x = (y % 2) * 5; x < W; x += 10) R(ctx, x, y - 4, 1, 4, '#ddd0b1'); }
}

/** Tło sceny plenerowej. */
export type Backdrop = (ctx: Ctx, t: number) => void;
/** Tło według kodu ISTAT regionu dania. */
const REGION_BACKDROP: Record<string, Backdrop> = {
  '01': bgPoValley, '02': bgAlps, '03': bgPoValley, '04': bgAlps, '05': bgPoValley, '06': bgPoValley, '07': bgLiguria,
  '08': bgPoValley, '09': bgHills, '10': bgHills, '11': bgHills, '12': (ctx) => bgRome(ctx), '13': bgAlps, '14': bgHills,
  '15': bgEtna, '16': bgSouth, '17': bgSouth, '18': bgSouth, '19': bgEtna, '20': bgSouth,
};
export const backdropFor = (region: string | undefined): Backdrop | undefined => (region ? REGION_BACKDROP[region] : undefined);
