// Papier dioramy (docs/NAKLEJKI.md, zasady 1–5): faktury, morze z warstw i arkusze wysokości rysowane na płótnie 2D.
// Wspólne dla mapy na Canvas (canvas.ts, ?render=canvas) i dla spodu mapy SVG (base.ts rysuje nim obraz spodu).
import type { FlatRegion } from './region';

/** to, czego z regionu potrzebuje dioCutout; same dane, bo cały FlatRegion ma funkcje i nie przejdzie do workera */
export type CutoutRegion = Pick<FlatRegion, 'geo' | 'bands' | 'mask' | 'lakes'>;

/** Światło: złota godzina, słońce od zachodu (NAKLEJKI.md, zasada 4). Dzień i wieczór z próby na razie bez przełącznika. */
export const LIGHT = { dx: 2.3, dy: 1.0, blur: 3.0, col: 'rgba(80,36,8,.42)', grade: '#ffcf8f', gradeA: 0.24 };
/** arkusze od najniższego (NAKLEJKI.md, zasada 5) */
const LAND = ['#efe2bd', '#d3d39a', '#aac27f', '#86a565', '#66854f'];
/** głębokie morze: to samo co --sea w tokens.css, żeby plansza miała morze mapy kraju */
const SEA_DEEP = '#2f6f86', SHALLOW = '#7fb3b8';
/** kafel głębokiego morza: 36 km */
export const SEA_TILE_KM = 36, SEA_TILE_PX = 1024;

/** w workerze (dio.worker.ts) płótno bez dokumentu, a dla reszty modułu to samo */
const WORKER = typeof document === 'undefined';
export function canvas(w: number, h: number) { const c = WORKER ? new OffscreenCanvas(1, 1) as unknown as HTMLCanvasElement : document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
/** worker maluje procesorem (willReadFrequently): karta graficzna jest wspólna, więc jej praca i tak zatrzymałaby mapę */
export const ctx2d = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: WORKER })!;
/** Safari trzyma pamięć płótna, dopóki ma ono rozmiar; przy wielu bitmapach na zatrzymanie łatwo o limit na iOS */
export function free(c: HTMLCanvasElement | null | undefined) { if (c) c.width = c.height = 0; }
export function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16), m = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`;
}

/* ---------- faktury: ziarno, włókna, brzeg cięcia, fale (raz na stronę) ---------- */
interface Tex { noise: HTMLCanvasElement; fibres: HTMLCanvasElement; fibresW: HTMLCanvasElement; sea: HTMLCanvasElement }
let TEX: Tex | null = null;
export function textures(): Tex {
  if (TEX) return TEX;
  const noise = canvas(256, 256), nx = ctx2d(noise), d = nx.createImageData(256, 256), r1 = rng(7);
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (r1() - 0.5) * 120 + (r1() < 0.02 ? -70 : 0); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  nx.putImageData(d, 0, 0);
  const fibres = canvas(512, 512), fx = ctx2d(fibres), r2 = rng(11);
  fx.fillStyle = '#808080'; fx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    fx.strokeStyle = r2() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.25)'; fx.lineWidth = 0.6 + r2(); fx.beginPath();
    const a = r2() * 6.28, l = 6 + r2() * 22, X = r2() * 512, Y = r2() * 512;
    fx.moveTo(X, Y); fx.quadraticCurveTo(X + Math.cos(a + 0.6) * l * 0.5, Y + Math.sin(a + 0.6) * l * 0.5, X + Math.cos(a) * l, Y + Math.sin(a) * l); fx.stroke();
  }
  // białe włókna na przezroczystym: postrzępiony brzeg cięcia (NAKLEJKI.md, zasada 2)
  const fibresW = canvas(256, 256), wx = ctx2d(fibresW), r3 = rng(31);
  for (let i = 0; i < 700; i++) {
    wx.strokeStyle = `rgba(255,251,238,${0.5 + r3() * 0.5})`; wx.lineWidth = 0.8 + r3() * 1.6; wx.beginPath();
    const a = r3() * 6.28, l = 3 + r3() * 9, X = r3() * 256, Y = r3() * 256; wx.moveTo(X, Y); wx.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); wx.stroke();
  }
  // głębokie morze: kolor, włókna (nakładka 22%) i fale jak na mapie kraju (#waves w main.ts), jeden kafel 36 km
  const sea = canvas(SEA_TILE_PX, SEA_TILE_PX), sx = ctx2d(sea);
  sx.fillStyle = SEA_DEEP; sx.fillRect(0, 0, SEA_TILE_PX, SEA_TILE_PX);
  sx.globalAlpha = 0.22; sx.globalCompositeOperation = 'overlay'; sx.fillStyle = sx.createPattern(fibres, 'repeat')!; sx.fillRect(0, 0, SEA_TILE_PX, SEA_TILE_PX);
  sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1;
  // łuk 26 × 12 z mapy kraju: 3 na szerokość i 6 rzędów na kafel, na planszy podobnej wielkości co na mapie kraju
  sx.scale(SEA_TILE_PX / 78, SEA_TILE_PX / 72); sx.strokeStyle = 'rgba(255,255,255,.16)'; sx.lineWidth = 1.2;
  for (let y = 0; y < 72; y += 12) for (let x = 0; x < 78; x += 26) sx.stroke(new Path2D(`M${x} ${y + 8}q6.5-6 13 0t13 0`));
  return (TEX = { noise, fibres, fibresW, sea });
}
/** ziarno w pikselach bitmapy, niezależnie od skali kontekstu (k = piksele na km) */
export function grain(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, k: number, alpha: number, op: GlobalCompositeOperation = 'multiply', scale = 1) {
  const pat = ctx.createPattern(img, 'repeat')!; pat.setTransform(new DOMMatrix().scale(scale / k));
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; ctx.fillStyle = pat; ctx.fillRect(-1e5, -1e5, 2e5, 2e5); ctx.restore();
}

/* ---------- rysunek ---------- */
/** Dwie warstwy papieru i płycizna wzdłuż wybrzeża `coast` (NAKLEJKI.md, zasada 3); `k`: piksele na km; `wide`: false zostawia samą płyciznę. */
export function paintSea(c: CanvasRenderingContext2D, k: number, coast: Path2D, wide = true) {
  const tex = textures();
  c.save(); c.lineJoin = 'round';
  // dwie warstwy papieru wzdłuż wybrzeża (do 26 i 12 km), z cieniem i postrzępionym brzegiem; fale widać tylko dalej
  for (const [d, col] of wide ? [[26, '#3a7a8b'], [12, '#4f92a1']] as const : []) {
    c.save(); c.shadowColor = LIGHT.col; c.shadowBlur = LIGHT.blur * 0.8 * k; c.shadowOffsetX = LIGHT.dx * 0.6 * k; c.shadowOffsetY = LIGHT.dy * 0.6 * k;
    c.fillStyle = c.strokeStyle = col; c.lineWidth = 2 * d; c.stroke(coast); c.fill(coast); c.restore();
    c.save(); const fp = c.createPattern(tex.fibresW, 'repeat')!; fp.setTransform(new DOMMatrix().scale(1.2 / k)); c.strokeStyle = fp; c.globalAlpha = 0.35; c.lineWidth = 2 * d + 0.9; c.stroke(coast); c.restore();
    c.fillStyle = c.strokeStyle = col; c.lineWidth = 2 * d; c.stroke(coast); c.fill(coast);
  }
  // płycizna przy samym brzegu: trzy pasy
  for (const [w, a] of [[14, 0.18], [9, 0.3], [5, 0.45]]) { c.strokeStyle = SHALLOW; c.globalAlpha = a; c.lineWidth = w; c.stroke(coast); }
  c.restore();
}
/** Arkusz wysokości `i` (0: wybrzeże) z grubością, cieniem i postrzępionym brzegiem (zasady 1 i 2). */
export function paintSheet(c: CanvasRenderingContext2D, k: number, path: Path2D, i: number, col = LAND[Math.min(i, LAND.length - 1)]) {
  const tex = textures();
  const n = Math.hypot(LIGHT.dx, LIGHT.dy);
  // grubość arkusza po stronie cienia: trzy przesunięte kopie, ciemniejsze o 42%
  c.fillStyle = shade(col, -0.42);
  for (let j = 3; j >= 1; j--) { c.save(); c.translate((LIGHT.dx / n) * 0.3 * j, (LIGHT.dy / n) * 0.3 * j); c.fill(path); c.restore(); }
  c.save(); c.shadowColor = LIGHT.col; c.shadowBlur = LIGHT.blur * k; c.shadowOffsetX = LIGHT.dx * k; c.shadowOffsetY = LIGHT.dy * k;
  c.fillStyle = col; c.fill(path); c.restore();
  c.fillStyle = col; c.fill(path);
  c.save(); c.clip(path); grain(c, tex.noise, k, 0.16, 'multiply'); grain(c, tex.fibres, k, 0.18, 'overlay', 1.2); c.restore();
  // złota godzina: jaśniejsza krawędź od strony słońca
  c.save(); c.clip(path); c.strokeStyle = 'rgba(255,226,170,.55)'; c.lineWidth = 0.9; c.translate(0.35, 0.18); c.stroke(path); c.restore();
  c.save(); const fp = c.createPattern(tex.fibresW, 'repeat')!; fp.setTransform(new DOMMatrix().scale(1.1 / k)); c.strokeStyle = fp; c.lineWidth = 0.7; c.lineJoin = 'round'; c.stroke(path); c.restore();
  c.save(); c.strokeStyle = 'rgba(255,252,240,.6)'; c.lineWidth = 0.2; c.lineJoin = 'round'; c.stroke(path); c.restore();
}

/** Maska regionu z sąsiadami na lądzie (R.mask, stopnie) jako ścieżka w km mapy; przelicznik jak w generatorze (flat-map). */
function maskPath({ mask, geo: { center: [lat, lon] } }: FlatRegion) {
  if (!mask) return null;
  const p = new Path2D(), kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  for (const r of mask.rings) {
    for (let i = 0; i < r.length; i += 2) p[i ? 'lineTo' : 'moveTo']((r[i] - lon) * kx, (lat - r[i + 1]) * 110.99);
    p.closePath();
  }
  return p;
}
/** Ląd sąsiadów w kadrze (Kalabria na mapie Sycylii, wszystko wokół Lacjum): blady arkusz, kolor jak `.nb` w flat.css. */
const NEIGHBOUR = '#e3dccb';
/** Wybrzeże regionu i ląd sąsiadów, po pierwszym punkcie każdego konturu: w granicy regionu z zapasem 4 km (wysepki, których ISTAT nie ma).
 *  Tylko regiony oddzielone od sąsiadów morzem; granica na lądzie to wspólny kontur, więc dzieli go maska (R.mask, maskPath). */
function splitCoast(c: CanvasRenderingContext2D, R: CutoutRegion) {
  if (R.mask) return { own: new Path2D(R.geo.coast), nb: new Path2D() };
  const own = new Path2D(), nb = new Path2D(), reg = R.geo.region ? new Path2D(R.geo.region) : null;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = 8;
  for (const d of R.geo.coast.split(/(?=M)/)) {
    const [x, y] = d.match(/-?\d*\.?\d+/g)!.map(Number);
    (!reg || c.isPointInPath(reg, x, y) || c.isPointInStroke(reg, x, y) ? own : nb).addPath(new Path2D(d));
  }
  c.restore();
  return { own, nb };
}

/** Złota godzina (zasada 4) na samym lądzie `land`: ton i światło od zachodu gasnące ku wschodowi. Morze zostaje czyste: żółte
 *  światło na błękicie dawało szarą zieleń, inną niż morze mapy kraju. */
function landLight(c: CanvasRenderingContext2D, land: Path2D, R: CutoutRegion) {
  const [x, y, w, h] = R.geo.viewBox, g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(255,214,150,.22)'); g.addColorStop(1, 'rgba(255,214,150,0)');
  c.save(); c.clip(land);
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = LIGHT.gradeA; c.fillStyle = LIGHT.grade; c.fillRect(x - w, y - h, 3 * w, 3 * h);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x - w, y - h, 3 * w, 3 * h);
  c.restore();
}

/** Woda jezior w kadrze regionu (R.lakes) na wierzchu arkuszy, z wąskim cieniem przy zachodnim brzegu. */
function paintLakes(c: CanvasRenderingContext2D, R: CutoutRegion) {
  if (!R.lakes) return;
  const [x, y, w, h] = R.geo.viewBox, coast = new Path2D(R.geo.coast), water = new Path2D();
  water.rect(x, y, w, h); water.addPath(coast);
  const [bx, by, bw, bh] = R.lakes === true ? R.geo.viewBox : R.lakes;
  c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip(); c.clip(water, 'evenodd');
  c.fillStyle = '#4b9ab5'; c.fillRect(x, y, w, h);
  c.lineJoin = 'round'; c.strokeStyle = 'rgba(190,228,230,.5)'; c.lineWidth = 1.3; c.stroke(coast);
  c.translate(0.45, 0.2); c.strokeStyle = 'rgba(30,45,50,.45)'; c.lineWidth = 0.9; c.stroke(coast);
  c.restore();
}

/** Rysuje na płótnie `c` prostokąt mapy `box` [x, y, w, h] km, `k` pikseli na km. `false`: przerwane, bo `live()` już nie jest prawdą. */
export type BasePainter = (c: HTMLCanvasElement, box: number[], k: number, live: () => boolean) => Promise<boolean>;

/** Gotowe spody z płynnego przybliżania (src/map/seamless.ts, bake) według kodu regionu: plansza bierze z nich wyspę, zamiast
 *  malować ją drugi raz. `box` w km, `k` pikseli na km. */
export const cutouts = new Map<string, { url: string; box: number[]; k: number }>();

/** Spód mapy SVG w stylu dioramy: całe morze, arkusze, zgięcia i ton złotej godziny w jednym obrazie. Oddaje wątek
 *  po każdej warstwie, żeby rysowanie nie zatrzymywało ruchu winiet. Sąsiedzi za morzem: splitCoast; sąsiedzi na
 *  lądzie: blady arkusz, a na nim arkusze regionu w masce (R.mask). */
export function dioPainter(R: FlatRegion): BasePainter {
  const [VX, VY, VW, VH] = R.geo.viewBox, coast = new Path2D(R.geo.coast), { own, nb } = splitCoast(ctx2d(canvas(1, 1)), R);
  const sheets = [own, ...R.bands.map((b) => new Path2D(R.geo.bands[b]))];
  const mask = maskPath(R);
  const tick = () => new Promise<void>((r) => setTimeout(r, 0));
  return async (cv, box, k, live) => {
    const c = ctx2d(cv), all = [box[0], box[1], box[2], box[3]] as const;
    c.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
    const sea = c.createPattern(textures().sea, 'repeat')!;
    sea.setTransform(new DOMMatrix().scale(SEA_TILE_KM / SEA_TILE_PX));
    c.fillStyle = sea; c.fillRect(...all);
    const cut = mask ? undefined : cutouts.get(R.code), img = cut && k <= cut.k ? new Image() : null;
    if (img) img.src = cut!.url;
    const ready = !!img && await img.decode().then(() => true, () => false);
    if (!live()) return false;
    if (ready) c.drawImage(img!, cut!.box[0], cut!.box[1], cut!.box[2], cut!.box[3]);
    else {
      paintSea(c, k, coast);
      if (mask) {
        paintSheet(c, k, coast, 0, NEIGHBOUR);
        // brzeg regionu na lądzie: grubość, cień i włókna na arkuszu sąsiadów
        c.save(); c.clip(coast); paintSheet(c, k, mask, 0); c.restore();
      }
      for (const [i, p] of sheets.entries()) {
        await tick();
        if (!live()) return false;
        c.save(); if (mask) c.clip(mask, 'evenodd'); paintSheet(c, k, p, i); c.restore();
      }
      paintLakes(c, R);
    }
    if (R.geo.region) paintSheet(c, k, nb, 0, NEIGHBOUR);
    // zgięcia mapy przez środek (zasada 10): jasna i ciemna linia
    for (const [d, col] of [[0, 'rgba(255,250,235,.22)'], [0.35, 'rgba(20,10,0,.16)']] as const) {
      c.fillStyle = col; c.fillRect(VX + VW / 2 + d, box[1], 0.35, box[3]); c.fillRect(box[0], VY + VH / 2 + d, box[2], 0.35);
    }
    landLight(c, ready ? nb : coast, R); // ląd regionu z gotowego spodu ma to światło już z dioCutout
    return true;
  };
}

/** Spód regionu na przezroczystym tle do płynnego przybliżania mapy kraju (src/map/seamless.ts): warstwy morza przy
 *  brzegu i arkusze, bez głębokiego morza (to jest morze mapy kraju), zgięć i ramy. Ląd sąsiadów wycięty: widać tam mapę kraju. */
export async function dioCutout(R: CutoutRegion, c: HTMLCanvasElement, box: number[], k: number) {
  const x = ctx2d(c), { own, nb } = splitCoast(x, R), sheets = [own, ...R.bands.map((b) => new Path2D(R.geo.bands[b]))];
  x.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
  // region z maską: mapa kraju przycina go 6,5 km od brzegu, więc szerokie warstwy morza miałyby ostry koniec
  // woda w granicy regionu (laguna, która w ISTAT jest lądem): kryjące tło, inaczej prześwituje ląd mapy kraju
  if (R.mask && R.geo.region) { x.fillStyle = '#4f92a1'; x.fill(new Path2D(R.geo.region)); }
  paintSea(x, k, own, !R.mask);
  if (R.geo.region) { x.save(); x.globalCompositeOperation = 'destination-out'; x.fill(nb); x.restore(); }
  for (const [i, p] of sheets.entries()) { await new Promise<void>((r) => setTimeout(r, 0)); paintSheet(x, k, p, i); }
  paintLakes(x, R);
  landLight(x, own, R);
}
