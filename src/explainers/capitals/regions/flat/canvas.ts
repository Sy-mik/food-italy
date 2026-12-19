// Mapa z papieru na Canvas w stylu dioramy (B-056, decyzje D-010 i D-012, 13 grudnia 2026). Na razie tylko Sardynia, pod
// przełącznikiem ?render=canvas (regions/index.ts); bez niego mapa jest SVG jak dotąd (index.ts, svgLayer).
// Wzór techniki i wyglądu: próba stylów poc/style-poc.html, zakładka „Diorama z papieru” (folder poc/ produktu w fabryce
// projektów, poza tym repo; kod w poc/src/template.html: STYLES.diorama, LIGHT, buildLow/buildHigh, frame, buildFrame).
// Zasady stylu: docs/NAKLEJKI.md, plan: docs/PLAN-MAPY-PAPIER.md, krok 3.
//
// Kamera zostaje w board-view.ts: płótno planszy (cv) jest puste i niewidoczne (opacity 0, ale łapie kliknięcia), a board-view
// zmienia jego szerokość i przewija .cp-stage jak przy mapie SVG. To płótno (.fm-cv) leży nad oknem planszy, w jego rozmiarze,
// i w każdej klatce odczytuje z położenia cv, który kawałek mapy widać. Dzięki temu przybliżanie do miejsca, przyciski, gesty,
// panel, pasek kart na telefonie i adresy miejsc działają bez zmian.
//
// Wydajność (NAKLEJKI.md, zasada 12): kosztowne rzeczy rysują się raz.
//  - Morze z warstw głębokości, arkusze wysokości i warstwa podpisów to osobne bitmapy (paralaksa: wyższe arkusze bliżej oka).
//    Na start cała mapa w niższej rozdzielczości (LOW_PX), po zatrzymaniu (SETTLE ms bez ruchu) ostry wycinek widoku
//    (HIGH_PX), warstwa po warstwie w kolejnych zadaniach, podmieniany naraz, gdy gotowy.
//  - Winiety z art.ts wypalone raz do obrazków: biały brzeg i cień (sylwetka), a rysunek pocięty na kawałki w kolejności
//    rysowania. Kawałki z ruchem (klasy a-* z flat.css, rożen z data-spit) to osobne obrazki, które w każdej klatce dostają
//    przekształcenie z tych samych klatek kluczowych co w CSS; dlatego ogień, dym, łódki, owce i flaga ruszają się też
//    w trakcie gestu (B-054). Rysunki w stylu dioramy (B-013) bierze z R.dio.vig (art-dio.ts, VIG_DIO), brakujące z R.vig;
//    rożen ma biały brzeg i cień we własnych obrazkach (obie strony), poza sylwetką całej winiety.
//  - Podpisy miejsc z taśmą i pieczątkami dań, pieczątki w stolicy, łódź i rama: obrazki rysowane raz.
// W każdej klatce zostaje składanie bitmap, ruch, ton światła (złota godzina), zasłona nocy i rama.
// ?bench: test 5 s jak w próbie (przybliżenie do Cabras, przejazd do Gallury), wynik w prawym górnym rogu i w window.__bench.
import { dishes, ICONS, iconFor } from '../../../../data';
import { illustrationFor } from '../../../../illustrations';
import type { FlatRegion, FlatLayout } from './region';
import { inlineClone } from './base';

/** Warstwa mapy w createFlatBoard (index.ts): SVG albo Canvas. */
export interface MapLayer {
  /** rysunek mapy w DOM (SVG; tam szuka rożnów pętla spin w index.ts) albo null (Canvas) */
  root: Element | null;
  tagAt(clientX: number, clientY: number): number;
  highlight(tag: number): void;
  setNight(v: boolean): void;
  /** true: duża karta zasłania mapę, Canvas przestaje rysować */
  pause?(v: boolean): void;
  destroy(): void;
}

export interface CanvasMapOpts {
  R: FlatRegion; cv: HTMLCanvasElement; stage: HTMLElement; stagewrap: HTMLElement; lay: FlatLayout;
  metrics: { VX: number; VY: number; VW: number; VH: number; VIG_W: number; VH2: number };
  night: boolean;
}

const NS = 'http://www.w3.org/2000/svg';
const Q = new URLSearchParams(location.search);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
/** bez ruchu: ograniczony ruch w systemie albo TYMCZASOWE ?noanim (jak w index.ts) */
const still = () => reduceMotion.matches || Q.has('noanim');
/** po ilu ms bez ruchu kamery rysuje się ostry wycinek */
const SETTLE = 160;
/** limity pikseli bitmap warstw (4 bajty na piksel): cała mapa na start i ostry wycinek; mniejsze na wąskim ekranie */
const LOW_PX = 9e6, HIGH_PX = 14e6, LOW_PX_NARROW = 4.5e6, HIGH_PX_NARROW = 7e6;
/** winiety: najwięcej pikseli na ekranie (szerokość pola 100 × 80) i margines obrazka na brzeg i cień, w jednostkach pola */
const VIG_MAX = 260, PAD = 14;
/** brzeg i cień winiety w jednostkach pola 100 × 80 (NAKLEJKI.md, zasada 6: liczby z próby o 1/6 mniejsze) */
const EDGE = 2.7, SH_BLUR = 5, SH_X = 1.7, SH_Y = 2.5;
const SERIF = '"Bodoni Moda", Georgia, serif', SANS = '"Libre Franklin", system-ui, sans-serif';
/** Światło: złota godzina, słońce od zachodu (NAKLEJKI.md, zasada 4). Dzień i wieczór z próby na razie bez przełącznika. */
const LIGHT = { dx: 2.3, dy: 1.0, blur: 3.0, col: 'rgba(80,36,8,.42)', grade: '#ffcf8f', gradeA: 0.24 };
/** arkusze od najniższego (NAKLEJKI.md, zasada 5) */
const LAND = ['#efe2bd', '#d3d39a', '#aac27f', '#86a565', '#66854f'];
const SEA_DEEP = '#2d6676', SHALLOW = '#7fb3b8';
/** kafel głębokiego morza: 36 km, fale co 9 km */
const SEA_TILE_KM = 36, SEA_TILE_PX = 1024;

/* ---------- narzędzia ---------- */
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
const ctx2d = (c: HTMLCanvasElement) => c.getContext('2d')!;
/** Safari trzyma pamięć płótna, dopóki ma ono rozmiar; przy wielu bitmapach na zatrzymanie łatwo o limit na iOS */
function free(c: HTMLCanvasElement | null | undefined) { if (c) c.width = c.height = 0; }
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16), m = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`;
}
const inter = (a: number[], b: number[]) => {
  const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]), x1 = Math.min(a[0] + a[2], b[0] + b[2]), y1 = Math.min(a[1] + a[3], b[1] + b[3]);
  return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
};
const pad = (b: number[], m: number) => [b[0] - m, b[1] - m, b[2] + 2 * m, b[3] + 2 * m];
const union = (a: number[], b: number[]) => { const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]); return [x0, y0, Math.max(a[0] + a[2], b[0] + b[2]) - x0, Math.max(a[1] + a[3], b[1] + b[3]) - y0]; };
/** Prostokąt ścieżki z generatora (M, l, z; też L, m) [x, y, w, h]; null, gdy są inne polecenia. */
function pathBox(d: string) {
  const tok = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) ?? [];
  let x = 0, y = 0, sx = 0, sy = 0, cmd = '', x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < tok.length;) {
    const t = tok[i];
    if (/[a-zA-Z]/.test(t)) {
      cmd = t; i++;
      if (cmd === 'z' || cmd === 'Z') { x = sx; y = sy; }
      else if (!'MmLl'.includes(cmd)) return null;
      continue;
    }
    const a = +t, b = +tok[i + 1]; i += 2;
    if (cmd === 'M') { x = a; y = b; sx = x; sy = y; cmd = 'L'; }
    else if (cmd === 'm') { x += a; y += b; sx = x; sy = y; cmd = 'l'; }
    else if (cmd === 'L') { x = a; y = b; } else { x += a; y += b; }
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return x1 >= x0 ? [x0, y0, x1 - x0, y1 - y0] : null;
}

/* ---------- faktury: ziarno, włókna, brzeg cięcia, fale (raz na stronę) ---------- */
interface Tex { noise: HTMLCanvasElement; fibres: HTMLCanvasElement; fibresW: HTMLCanvasElement; sea: HTMLCanvasElement }
let TEX: Tex | null = null;
function textures(): Tex {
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
  // głębokie morze: kolor, włókna (nakładka 22%) i nadrukowane fale co 9 km (55%), jeden kafel 36 km
  const waves = canvas(96, 96), vx = ctx2d(waves);
  vx.strokeStyle = 'rgba(225,240,236,.55)'; vx.lineWidth = 2.2; vx.lineCap = 'round';
  for (const [a, b] of [[14, 24], [62, 48], [30, 78]]) { vx.beginPath(); vx.arc(a, b, 7, Math.PI * 1.1, Math.PI * 1.9); vx.arc(a + 13, b, 7, Math.PI * 1.1, Math.PI * 1.9); vx.stroke(); }
  const sea = canvas(SEA_TILE_PX, SEA_TILE_PX), sx = ctx2d(sea);
  sx.fillStyle = SEA_DEEP; sx.fillRect(0, 0, SEA_TILE_PX, SEA_TILE_PX);
  sx.globalAlpha = 0.22; sx.globalCompositeOperation = 'overlay'; sx.fillStyle = sx.createPattern(fibres, 'repeat')!; sx.fillRect(0, 0, SEA_TILE_PX, SEA_TILE_PX);
  sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 0.55;
  const wp = sx.createPattern(waves, 'repeat')!; wp.setTransform(new DOMMatrix().scale(SEA_TILE_PX / (96 * (SEA_TILE_KM / 9))));
  sx.fillStyle = wp; sx.fillRect(0, 0, SEA_TILE_PX, SEA_TILE_PX);
  free(waves);
  return (TEX = { noise, fibres, fibresW, sea });
}
/** ziarno w pikselach bitmapy, niezależnie od skali kontekstu (k = piksele na km) */
function grain(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, k: number, alpha: number, op: GlobalCompositeOperation = 'multiply', scale = 1) {
  const pat = ctx.createPattern(img, 'repeat')!; pat.setTransform(new DOMMatrix().scale(scale / k));
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = op; ctx.fillStyle = pat; ctx.fillRect(-1e5, -1e5, 2e5, 2e5); ctx.restore();
}
/** ziarno tylko tam, gdzie obrazek ma piksele */
function grainInside(c: HTMLCanvasElement, alpha: number) {
  const t = canvas(c.width, c.height), x = ctx2d(t);
  x.drawImage(c, 0, 0);
  x.globalAlpha = alpha; x.globalCompositeOperation = 'multiply'; x.fillStyle = x.createPattern(textures().noise, 'repeat')!; x.fillRect(0, 0, t.width, t.height);
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(c, 0, 0);
  const o = ctx2d(c); o.clearRect(0, 0, c.width, c.height); o.drawImage(t, 0, 0);
  free(t);
}

/* ---------- SVG → obrazek ---------- */
/** Rysunek SVG (`inner` w układzie `box` [x, y, w, h]) na nowym płótnie, `s` pikseli na jednostkę. Płótno ma całe piksele,
 *  więc pokrywa prostokąt odrobinę większy niż `box`: ten prawdziwy daje covered(c, box, s). */
async function raster(inner: string, box: number[], s: number) {
  const [x, y, w, h] = box, pw = Math.max(1, Math.ceil(w * s)), ph = Math.max(1, Math.ceil(h * s));
  const doc = `<svg xmlns="${NS}" viewBox="${x} ${y} ${pw / s} ${ph / s}" width="${pw}" height="${ph}" preserveAspectRatio="none">${inner}</svg>`;
  const url = URL.createObjectURL(new Blob([doc], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = canvas(pw, ph);
    ctx2d(c).drawImage(img, 0, 0, pw, ph);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
const covered = (c: HTMLCanvasElement, box: number[], s: number) => [box[0], box[1], c.width / s, c.height / s];
async function loadImage(src: string) { const img = new Image(); img.src = src; await img.decode(); return img; }
/** Biały brzeg wycięcia i miękki cień pod sylwetką `src` (obrazek z przezroczystym tłem), `r`, `blur`, `dx`, `dy` w pikselach. */
function edgeOf(src: HTMLCanvasElement, r: number, blur: number, dx: number, dy: number) {
  const W = src.width, H = src.height;
  const sil = canvas(W, H), b = ctx2d(sil);
  b.drawImage(src, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#fffaf0'; b.fillRect(0, 0, W, H);
  const out = canvas(W, H), o = ctx2d(out);
  o.save(); o.shadowColor = 'rgba(25,18,10,.45)'; o.shadowBlur = blur; o.shadowOffsetX = dx; o.shadowOffsetY = dy;
  for (let i = 0; i < 16; i++) { const t = (i / 16) * 6.283; o.drawImage(sil, Math.cos(t) * r, Math.sin(t) * r); }
  o.restore();
  for (let i = 0; i < 16; i++) { const t = (i / 16) * 6.283; o.drawImage(sil, Math.cos(t) * r, Math.sin(t) * r); }
  free(sil);
  return out;
}

/** obrazek `src` na białym brzegu z cieniem (jak sylwetka winiety), `s` pikseli na jednostkę pola 100 × 80; `fy` = −1:
 *  obrazek rysowany odbity w pionie (druga strona rożna), więc cień idzie w górę, żeby po odbiciu padał w dół */
function withEdge(src: HTMLCanvasElement, s: number, fy = 1) {
  const out = edgeOf(src, EDGE * s, SH_BLUR * s, SH_X * s, SH_Y * s * fy);
  ctx2d(out).drawImage(src, 0, 0);
  free(src);
  return out;
}

/* ---------- ruch winiet: klatki kluczowe z flat.css (a-*) ---------- */
interface Pose { op: number; tx: number; ty: number; rot: number; sx: number; sy: number; kx: number; ky: number }
interface Anim { dur: number; o: [number, number]; ease: boolean; rev?: boolean; at(u: number): Partial<Pose>; rest?: Partial<Pose> }
/** wartość między klatkami kluczowymi [moment 0–1, wartość]; ease-in-out jak w CSS (przybliżone smoothstepem) */
function track(stops: number[][], u: number, ease: boolean) {
  for (let i = 1; i < stops.length; i++) {
    if (u > stops[i][0]) continue;
    const [a, va] = stops[i - 1], [b, vb] = stops[i];
    let f = b > a ? (u - a) / (b - a) : 1;
    if (ease) f = f * f * (3 - 2 * f);
    return va + (vb - va) * f;
  }
  return stops[stops.length - 1][1];
}
const FLICK = (u: number, e: boolean) => ({ sx: track([[0, 1], [0.25, 0.92], [0.5, 1.05], [0.75, 0.96], [1, 1]], u, e), sy: track([[0, 1], [0.25, 1.1], [0.5, 0.9], [0.75, 1.06], [1, 1]], u, e), kx: track([[0, 0], [0.25, -4], [0.5, 3], [0.75, -2], [1, 0]], u, e) });
/** Klasy ruchu (flat.css, @keyframes fm-*): czas, punkt zaczepienia w prostokącie rysunku (transform-origin przy fill-box),
 *  przebieg. `rest`: wygląd bez ruchu (CSS przy ograniczonym ruchu: animacja wyłączona, dym i skok ryby niewidoczne). */
const ANIMS: Record<string, Anim> = {
  'a-flame': { dur: 1.1, o: [0.5, 1], ease: true, at: (u) => FLICK(u, true) },
  'a-flame2': { dur: 0.8, o: [0.5, 1], ease: true, rev: true, at: (u) => FLICK(u, true) },
  'a-flame3': { dur: 0.6, o: [0.5, 1], ease: true, at: (u) => FLICK(u, true) },
  'a-smoke': { dur: 3.6, o: [0.5, 0.5], ease: false, at: (u) => ({ tx: 7 * u, ty: -22 * u, sx: 0.6 + 1.6 * u, sy: 0.6 + 1.6 * u, op: track([[0, 0], [0.15, 0.75], [1, 0]], u, false) }), rest: { op: 0 } },
  'a-smoke-big': { dur: 4.8, o: [0.5, 0.5], ease: false, at: (u) => ({ tx: 18 * u, ty: -70 * u, sx: 0.5 + 2.7 * u, sy: 0.5 + 2.7 * u, op: track([[0, 0], [0.12, 0.6], [1, 0]], u, false) }), rest: { op: 0 } },
  'a-bob': { dur: 3.2, o: [0.5, 1], ease: true, at: (u) => ({ ty: track([[0, 0], [0.5, 1.6], [1, 0]], u, true), rot: track([[0, 0], [0.5, -1.6], [1, 0]], u, true) }) },
  'a-ripple': { dur: 4, o: [0, 0], ease: true, at: (u) => ({ tx: track([[0, 0], [0.5, 3], [1, 0]], u, true) }) },
  'a-graze': { dur: 5, o: [0.3, 1], ease: true, at: (u) => ({ rot: track([[0, 0], [0.55, 0], [0.65, 7], [0.88, 7], [1, 0]], u, true) }) },
  'a-sway': { dur: 4.5, o: [0.5, 1], ease: true, at: (u) => ({ rot: track([[0, -1.4], [0.5, 1.4], [1, -1.4]], u, true) }) },
  'a-flag': { dur: 1.4, o: [0, 0.5], ease: true, at: (u) => ({ ky: track([[0, 0], [0.5, 9], [1, 0]], u, true), sx: track([[0, 1], [0.5, 0.82], [1, 1]], u, true) }) },
  'a-jump': {
    dur: 6, o: [0.5, 0.5], ease: true, rest: { op: 0 },
    at: (u) => ({ tx: track([[0, 0], [0.68, 0], [0.84, 5], [0.94, 10], [1, 0]], u, true), ty: track([[0, 7], [0.68, 7], [0.84, -4], [0.94, 7], [1, 0]], u, true),
      rot: track([[0, 10], [0.68, 10], [0.84, -20], [0.94, 35], [1, 0]], u, true), op: track([[0, 0], [0.68, 0], [0.74, 1], [0.84, 1], [0.94, 0], [1, 0]], u, true) }),
  },
  'a-glow': { dur: 2.2, o: [0, 0], ease: true, at: (u) => ({ op: track([[0, 0.55], [0.4, 0.85], [0.7, 0.65], [1, 0.55]], u, true) }), rest: { op: 0.7 } },
  'a-ember': { dur: 1.3, o: [0, 0], ease: true, at: (u) => ({ op: track([[0, 0.45], [0.5, 1], [1, 0.45]], u, true) }) },
  'a-twinkle': { dur: 3, o: [0, 0], ease: true, at: (u) => ({ op: track([[0, 0.95], [0.5, 0.25], [1, 0.95]], u, true) }) },
  // ruch winiet Kalabrii (kołysanie na sznurku, błysk miedzi, kapanie): gotowe na kolejne regiony
  'a-swing': { dur: 2.6, o: [0.5, 0], ease: true, at: (u) => ({ rot: track([[0, -5], [0.5, 5], [1, -5]], u, true) }) },
  'a-glint': { dur: 2.8, o: [0, 0], ease: true, at: (u) => ({ op: track([[0, 0.25], [0.5, 0.9], [1, 0.25]], u, true) }) },
  'a-drip': { dur: 2.4, o: [0, 0], ease: false, rest: { op: 0 }, at: (u) => ({ ty: track([[0, 0], [0.6, 0], [1, 6]], u, false), op: track([[0, 0], [0.6, 0], [0.7, 1], [1, 0]], u, false) }) },
};
/** ruch, który przy zatrzymanym obrazie znika: nie wchodzi do sylwetki (białego brzegu) winiety */
const FADING = new Set(['a-smoke', 'a-smoke-big', 'a-jump', 'a-glow', 'a-ember', 'a-twinkle', 'a-drip', 'a-spark']);
const POSE0: Pose = { op: 1, tx: 0, ty: 0, rot: 0, sx: 1, sy: 1, kx: 0, ky: 0 };

/** Kawałek winiety: obrazek w prostokącie `box` (jednostki pola albo, przy ruchu, własny układ elementu). */
interface Slice {
  img: HTMLCanvasElement; box: number[];
  /** ruch: klasa a-* albo 'spit'; brak = bez ruchu */
  kind?: string;
  /** przekształcenie układu elementu do pola 100 × 80 (getCTM) i punkt zaczepienia ruchu w układzie elementu */
  m?: DOMMatrix; o?: [number, number]; delay?: number;
  /** rożen: druga strona (mięso), środek, kąt, okres i faza z data-spit */
  img2?: HTMLCanvasElement; spit?: number[];
}
interface Vig { edge: HTMLCanvasElement; slices: Slice[]; s: number }

/** Winieta z art.ts wypalona do obrazków: biały brzeg z cieniem i kawałki rysunku w kolejności rysowania. `host`: ukryty
 *  element .fm w DOM, w którym rysunek dostaje style z flat.css (klasy c-*, .o, .l), wpisywane potem wprost (inlineClone). */
async function bakeVig(svg: string, s: number, host: HTMLElement): Promise<Vig> {
  // .still: bez animacji CSS, inaczej getComputedStyle oddałby wartości z połowy ruchu (np. krycie)
  host.innerHTML = `<svg xmlns="${NS}" viewBox="0 0 100 80" width="100" height="80" overflow="visible"><g class="vig still">${svg}</g></svg>`;
  const svgEl = host.querySelector('svg')!, root = svgEl.querySelector('g')!, sr = svgEl.getBoundingClientRect();
  const kindOf = (el: Element) => (el.hasAttribute('data-spit') ? 'spit' : [...el.classList].find((c) => c in ANIMS));
  // jednostki w kolejności rysowania: elementy z ruchem (najbardziej zewnętrzne) i liście bez ruchu
  const units: { el: SVGGraphicsElement; kind?: string; box: number[] }[] = [];
  const walk = (el: Element) => {
    for (const c of el.children) {
      const kind = kindOf(c);
      if (!kind && c.localName === 'g') { walk(c); continue; }
      const r = c.getBoundingClientRect();
      units.push({ el: c as SVGGraphicsElement, kind, box: [r.left - sr.left, r.top - sr.top, r.width, r.height] });
    }
  };
  walk(root);
  const orig = units.map((u) => u.el.style.display);
  const show = (on: (u: (typeof units)[number]) => boolean) => units.forEach((u, i) => (u.el.style.display = on(u) ? orig[i] : 'none'));
  const ser = new XMLSerializer(), xml = (el: Element) => ser.serializeToString(inlineClone(el));
  /** kopia elementu we własnym układzie: bez jego transformacji (ta jest w getCTM) */
  const local = (c: Element) => { c.removeAttribute('transform'); return ser.serializeToString(c); };
  // kawałki w kolejności rysowania: kolejne liście bez ruchu razem, każdy element z ruchem osobno
  const groups: number[][] = [];
  units.forEach((u, i) => { const g = groups[groups.length - 1]; if (!u.kind && g && !units[g[0]].kind) g.push(i); else groups.push([i]); });
  const jobs = groups.map(async (g): Promise<Slice> => {
    const u = units[g[0]];
    if (!u.kind) {
      // bez ruchu: tylko te liście widoczne (show i serializacja przed pierwszym await, więc po kolei)
      show((q) => g.includes(units.indexOf(q)));
      const box = pad(g.map((i) => units[i].box).reduce(union), 2), c = await raster(xml(root), box, s);
      grainInside(c, 0.12);
      return { img: c, box: covered(c, box, s) };
    }
    // z ruchem: we własnym układzie, żeby ruch szedł wokół jego punktu zaczepienia (transform-origin przy fill-box);
    // wszystko widoczne, bo kawałek bez ruchu przed chwilą ukrył resztę (inaczej getBBox da 0, a style display:none)
    show(() => true);
    const el = u.el, m = el.getCTM() ?? new DOMMatrix(), sk = s * (Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1);
    if (u.kind === 'spit') {
      // rożen (data-spit="cx cy kąt okres faza"): strona skóry (spit-a) i mięsa (spit-b); obraca go drawSlice jak spin() w index.ts
      const sa = el.querySelector<SVGElement>('.spit-a'), sb = el.querySelector<SVGElement>('.spit-b');
      const b1 = el.getBBox(), xa = local(inlineClone(el));
      let b2 = b1, xb = xa;
      if (sa && sb) {
        const da = sa.style.display, db = sb.style.display;
        sa.style.display = 'none'; sb.style.display = '';
        b2 = el.getBBox(); xb = local(inlineClone(el));
        sa.style.display = da; sb.style.display = db;
      }
      // biały brzeg i cień w obu obrazkach (nie w sylwetce całej winiety): obracają się razem z prosięciem, więc gdy
      // rożen pokazuje bok, nie zostaje za nim biała plama w kształcie prosięcia; margines na brzeg w układzie elementu
      const box = pad(union([b1.x, b1.y, b1.width, b1.height], [b2.x, b2.y, b2.width, b2.height]), 1.5 + (EDGE + SH_BLUR + SH_Y) * (s / sk));
      const spit = el.getAttribute('data-spit')!.split(' ').map(Number);
      const [ra, rb] = await Promise.all([raster(xa, box, sk), raster(xb, box, sk)]);
      const ia = withEdge(ra, s), ib = withEdge(rb, s, -1);
      return { img: ia, img2: ib, box: covered(ia, box, sk), kind: 'spit', m, spit };
    }
    const bb = el.getBBox(), A = ANIMS[u.kind], box = pad([bb.x, bb.y, bb.width, bb.height], 2);
    const o: [number, number] = A ? [bb.x + A.o[0] * bb.width, bb.y + A.o[1] * bb.height] : [0, 0];
    const delay = parseFloat(el.style.animationDelay) || 0, xs = local(inlineClone(el));
    const c = await raster(xs, box, sk);
    return { img: c, box: covered(c, box, sk), kind: u.kind, m, o, delay };
  });
  // sylwetka do białego brzegu: cały rysunek bez ruchu, bez dymu i skaczącej ryby; bez rożna, który ma brzeg we własnych obrazkach
  show((u) => !FADING.has(u.kind ?? '') && u.kind !== 'spit');
  const silXml = xml(root);
  show(() => true);
  const E = [-PAD, -PAD, 100 + 2 * PAD, 80 + 2 * PAD];
  const done = await Promise.all(jobs);
  const sil = await raster(silXml, E, s);
  const edge = edgeOf(sil, EDGE * s, SH_BLUR * s, SH_X * s, SH_Y * s);
  free(sil);
  return { edge, slices: done, s };
}

/** Wygląd kawałka z ruchem w chwili `t` (ms). */
function poseOf(sl: Slice, t: number, st: boolean): Pose {
  const A = ANIMS[sl.kind ?? ''];
  if (!A) return POSE0;
  if (st) return { ...POSE0, ...A.rest };
  let u = ((t / 1000 - (sl.delay ?? 0)) / A.dur) % 1;
  if (u < 0) u += 1;
  if (A.rev) u = 1 - u;
  return { ...POSE0, ...A.at(u) };
}
function drawSlice(ctx: CanvasRenderingContext2D, sl: Slice, t: number, st: boolean) {
  const [x, y, bw, bh] = sl.box;
  if (!sl.kind) { ctx.drawImage(sl.img, x, y, bw, bh); return; }
  const m = sl.m!;
  ctx.save();
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  if (sl.kind === 'spit') {
    const [cx, cy, a, per, ph] = sl.spit!, c = st ? 1 : Math.cos(2 * Math.PI * (t / 1000 / per + ph));
    const k = (c < 0 ? -1 : 1) * Math.max(Math.abs(c), 0.07);
    ctx.translate(cx, cy); ctx.rotate((a * Math.PI) / 180); ctx.scale(1, k);
    ctx.drawImage(c >= 0 || !sl.img2 ? sl.img : sl.img2, x, y, bw, bh);
    ctx.restore();
    return;
  }
  const p = poseOf(sl, t, st);
  if (p.op > 0.01) {
    const [ox, oy] = sl.o!;
    ctx.translate(ox + p.tx, oy + p.ty);
    if (p.rot) ctx.rotate((p.rot * Math.PI) / 180);
    if (p.sx !== 1 || p.sy !== 1) ctx.scale(p.sx, p.sy);
    if (p.kx || p.ky) ctx.transform(1, Math.tan((p.ky * Math.PI) / 180), Math.tan((p.kx * Math.PI) / 180), 1, 0, 0);
    ctx.translate(-ox, -oy);
    ctx.globalAlpha *= p.op;
    ctx.drawImage(sl.img, x, y, bw, bh);
  }
  ctx.restore();
}

/** Mapa regionu na Canvas: warstwa mapy dla createFlatBoard (index.ts). */
export function createCanvasMap(o: CanvasMapOpts): MapLayer {
  const { R, cv, stage, stagewrap, lay } = o, { VX, VY, VW, VH, VIG_W, VH2 } = o.metrics, GEO = R.geo;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const tex = textures();
  const out = document.createElement('canvas');
  out.className = 'fm-cv'; out.setAttribute('aria-hidden', 'true');
  stage.after(out);
  const ctx = out.getContext('2d')!;
  stagewrap.classList.add('fm-sea');
  // płótno planszy zostaje dla board-view i kliknięć, ale nic nie pokazuje: bez malowania (opacity 0)
  const cvOpacity = cv.style.opacity;
  cv.style.opacity = '0';
  // ukryty element do wypalania rysunków z art.ts ze stylami z flat.css
  const host = document.createElement('div');
  host.className = 'fm';
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:100px;height:80px;visibility:hidden;pointer-events:none;overflow:hidden';
  document.body.append(host);

  /* ---------- rozmiar okna i skala całej mapy ---------- */
  let vw = 1, vh = 1, fitK = 1, narrow = false;
  const frameKm = [R.frame[2] - R.frame[0], R.frame[3] - R.frame[1]];
  function sizeOut() {
    vw = Math.max(1, stage.clientWidth); vh = Math.max(1, stage.clientHeight);
    out.style.left = `${stage.offsetLeft + stage.clientLeft}px`; out.style.top = `${stage.offsetTop + stage.clientTop}px`;
    out.style.width = `${vw}px`; out.style.height = `${vh}px`;
    out.width = Math.round(vw * dpr); out.height = Math.round(vh * dpr);
    const nf = Math.min(vw / frameKm[0], vh / frameKm[1]), was = fitK;
    fitK = nf; narrow = vw < 700;
    // skala całej mapy zmieniła się mocno (np. obrót telefonu): nowa bitmapa całości, inaczej zostaje stara
    if (low.length && (nf / was > 1.4 || was / nf > 1.4)) void buildLow();
    free(frameImg); frameImg = null; dropHigh(); dirty = true;
    // otwarta karta: pętla stoi, a zmiana rozmiaru wyczyściła płótno; jedna klatka, żeby mapa pod tłem karty nie znikła
    if (paused && ready && !dead) { readCam(); frame(performance.now()); }
  }

  /* ---------- kamera z położenia płótna planszy ---------- */
  const cam = { k: 1, ox: 0, oy: 0, cx: 0, cy: 0, left: 0, top: 0 };
  function readCam() {
    const s = stage.getBoundingClientRect(), r = cv.getBoundingClientRect();
    cam.left = s.left + stage.clientLeft; cam.top = s.top + stage.clientTop;
    cam.k = r.width / VW || 1; cam.ox = r.left - cam.left; cam.oy = r.top - cam.top;
    cam.cx = VX + (vw / 2 - cam.ox) / cam.k; cam.cy = VY + (vh / 2 - cam.oy) / cam.k;
  }
  const toScreen = (x: number, y: number): [number, number] => [cam.ox + (x - VX) * cam.k, cam.oy + (y - VY) * cam.k];
  /** paralaksa (NAKLEJKI.md, zasada 1): punkt na wysokości h oddala się od środka kadru tym mocniej, im bliżej kamera */
  const lift = (h: number) => 1 + h * 0.0026 * Math.pow(cam.k / fitK, 0.8);
  function toScreenH(x: number, y: number, h: number): [number, number] {
    const [sx, sy] = toScreen(x, y), f = lift(h);
    return [vw / 2 + (sx - vw / 2) * f, vh / 2 + (sy - vh / 2) * f];
  }

  /* ---------- warstwy: morze z warstw głębokości, arkusze, podpisy ---------- */
  interface Layer { h: number; box: number[]; draw(c: CanvasRenderingContext2D, k: number): void }
  interface Bmp { c: HTMLCanvasElement; k: number; box: number[]; h: number }
  const coast = new Path2D(GEO.coast), sheets = [coast, ...R.bands.map((b) => new Path2D(GEO.bands[b]))];
  const fullBox = [VX, VY, VW, VH];
  const coastBox = pathBox(GEO.coast) ?? fullBox;
  const props: { img: HTMLCanvasElement; box: number[]; alpha?: number }[] = [];
  const layers: Layer[] = [
    { h: 0, box: pad(coastBox, 34), draw: drawSea },
    ...sheets.map((p, i) => ({ h: 1 + i, box: pad((i ? pathBox(GEO.bands[R.bands[i - 1]]) : coastBox) ?? fullBox, 6), draw: (c: CanvasRenderingContext2D, k: number) => drawSheet(c, k, p, i) })),
    { h: 1.5, box: union(pad(coastBox, 10), pad([R.frame[0], R.frame[1], frameKm[0], frameKm[1]], 12)), draw: drawLabels },
  ];
  function drawSea(c: CanvasRenderingContext2D, k: number) {
    c.save(); c.lineJoin = 'round';
    // dwie warstwy papieru wzdłuż wybrzeża (do 26 i 12 km), z cieniem i postrzępionym brzegiem; fale widać tylko dalej
    for (const [d, col] of [[26, '#3a7a8b'], [12, '#4f92a1']] as const) {
      c.save(); c.shadowColor = LIGHT.col; c.shadowBlur = LIGHT.blur * 0.8 * k; c.shadowOffsetX = LIGHT.dx * 0.6 * k; c.shadowOffsetY = LIGHT.dy * 0.6 * k;
      c.fillStyle = c.strokeStyle = col; c.lineWidth = 2 * d; c.stroke(coast); c.fill(coast); c.restore();
      c.save(); const fp = c.createPattern(tex.fibresW, 'repeat')!; fp.setTransform(new DOMMatrix().scale(1.2 / k)); c.strokeStyle = fp; c.globalAlpha = 0.35; c.lineWidth = 2 * d + 0.9; c.stroke(coast); c.restore();
      c.fillStyle = c.strokeStyle = col; c.lineWidth = 2 * d; c.stroke(coast); c.fill(coast);
    }
    // płycizna przy samym brzegu: trzy pasy
    for (const [w, a] of [[14, 0.18], [9, 0.3], [5, 0.45]]) { c.strokeStyle = SHALLOW; c.globalAlpha = a; c.lineWidth = w; c.stroke(coast); }
    c.restore();
  }
  function drawSheet(c: CanvasRenderingContext2D, k: number, path: Path2D, i: number) {
    const col = LAND[Math.min(i, LAND.length - 1)], n = Math.hypot(LIGHT.dx, LIGHT.dy);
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
  function drawLabels(c: CanvasRenderingContext2D, k: number) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    // krainy: szeryfowa kursywa z jasnym odbiciem (wytłoczone)
    c.font = `italic 500 4.2px ${SERIF}`;
    for (const n of R.areas) { const p = GEO.areas[n]; if (!p) continue; c.fillStyle = 'rgba(255,255,255,.45)'; c.fillText(n, p[0] + 0.18, p[1] + 0.22); c.fillStyle = 'rgba(59,46,34,.82)'; c.fillText(n, p[0], p[1]); }
    // miasta: łebki szpilek z cieniem i odblaskiem
    c.font = `600 3.1px ${SANS}`;
    for (const [id, n] of Object.entries(R.towns)) {
      const p = GEO.marks[id];
      if (!p) continue;
      const [x, y] = p, left = R.townsLeft?.includes(id);
      pin(c, x, y, k);
      c.fillStyle = '#3b2e22'; c.textAlign = left ? 'right' : 'left'; c.fillText(n, x + (left ? -2 : 2), y + 0.1);
    }
    // małe rysunki (nuraghe) wypalone raz
    for (const p of props) { c.globalAlpha = p.alpha ?? 1; c.drawImage(p.img, p.box[0], p.box[1], p.box[2], p.box[3]); }
    c.globalAlpha = 1;
    const D = R.dio;
    if (D?.compass) compass(c, D.compass[0], D.compass[1]);
    if (D?.bar) scaleBar(c, D.bar[0], D.bar[1]);
    // tytuł z wyciętych liter, każda na swoim skrawku (NAKLEJKI.md, zasada 10)
    c.font = `italic 600 9px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    let tx = R.frame[0] + 2;
    const ty = R.frame[1] + 12, r = rng(5);
    for (const ch of R.name) {
      const w = c.measureText(ch).width;
      c.save(); c.translate(tx + w / 2, ty); c.rotate((r() - 0.5) * 0.14);
      c.save(); c.shadowColor = 'rgba(20,12,4,.45)'; c.shadowBlur = 1.2 * k; c.shadowOffsetX = 0.5 * k; c.shadowOffsetY = 0.9 * k; c.fillStyle = '#fbf3df';
      c.beginPath(); c.moveTo(-w / 2 - 0.8, -6); c.lineTo(w / 2 + 0.9, -5.6); c.lineTo(w / 2 + 0.6, 3.2); c.lineTo(-w / 2 - 0.6, 3); c.closePath(); c.fill(); c.restore();
      c.fillStyle = '#b4553a'; c.fillText(ch, 0, 1.6); c.restore();
      tx += w + 1.6;
    }
    c.restore();
  }
  /** łebek szpilki (NAKLEJKI.md, zasada 8) */
  function pin(c: CanvasRenderingContext2D, x: number, y: number, k: number) {
    c.save(); c.shadowColor = 'rgba(20,10,0,.45)'; c.shadowBlur = 0.7 * k; c.shadowOffsetX = 0.5 * k; c.shadowOffsetY = 0.7 * k;
    c.fillStyle = '#b8372a'; c.beginPath(); c.arc(x, y, 1.15, 0, 6.283); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,230,220,.8)'; c.beginPath(); c.arc(x - 0.35, y - 0.4, 0.38, 0, 6.283); c.fill();
  }
  /** kompas z art.ts (compass), w kolorze papieru */
  function compass(c: CanvasRenderingContext2D, x: number, y: number) {
    c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = '#fbf4e4';
    c.lineWidth = 0.5; c.beginPath(); c.arc(0, 0, 9, 0, 6.283); c.stroke();
    c.lineWidth = 0.3; c.beginPath(); c.arc(0, 0, 7.4, 0, 6.283); c.stroke();
    c.beginPath(); c.moveTo(0, -12); c.lineTo(2, 0); c.lineTo(0, 12); c.lineTo(-2, 0); c.closePath(); c.fill();
    c.globalAlpha = 0.55; c.beginPath(); c.moveTo(-12, 0); c.lineTo(0, -2); c.lineTo(12, 0); c.lineTo(0, 2); c.closePath(); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#b8321f'; c.beginPath(); c.moveTo(0, -12); c.lineTo(2, 0); c.lineTo(-2, 0); c.closePath(); c.fill();
    c.fillStyle = '#fbf4e4'; c.font = `italic 600 4px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('N', 0, -13.5);
    c.restore();
  }
  /** podziałka 30 km z art.ts (scaleBar) */
  function scaleBar(c: CanvasRenderingContext2D, x: number, y: number) {
    c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = '#fbf4e4';
    c.fillRect(0, 0, 10, 1.2); c.fillRect(20, 0, 10, 1.2); c.lineWidth = 0.3; c.strokeRect(10, 0, 10, 1.2);
    c.font = `400 2.8px ${SANS}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillText('0', 0, -1.2); c.textAlign = 'center'; c.fillText('30 km', 30, -1.2);
    c.restore();
  }

  /** Warstwa `L` w prostokącie `box` km, `k` pikseli na km, na nowym płótnie. */
  function render(L: Layer, box: number[], k: number): Bmp {
    const c = canvas(box[2] * k, box[3] * k), x = ctx2d(c);
    x.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
    L.draw(x, k);
    return { c, k, box, h: L.h };
  }
  let low: Bmp[] = [], high: (Bmp | null)[] = [], lowSeq = 0, highSeq = 0, building = false, highFresh = false;
  const tick = () => new Promise<void>((r) => setTimeout(r, 0));
  /** cała mapa w niższej rozdzielczości, warstwa po warstwie (widać ją w trakcie gestu i przesuwania) */
  async function buildLow() {
    const my = ++lowSeq, area = layers.reduce((a, L) => a + L.box[2] * L.box[3], 0);
    const k = Math.min(Math.sqrt((narrow ? LOW_PX_NARROW : LOW_PX) / area), fitK * dpr * 2.2);
    const next: Bmp[] = [];
    for (const L of layers) {
      next.push(render(L, L.box, k));
      await tick();
      if (my !== lowSeq || dead) { next.forEach((b) => free(b.c)); return; }
    }
    low.forEach((b) => free(b.c));
    low = next; dropHigh(); dirty = true;
  }
  function dropHigh() { highSeq++; building = false; highFresh = false; high.forEach((b) => free(b?.c)); high = []; }
  /** ostry wycinek widoku (z zapasem 15%), wszystkie warstwy, podmieniany naraz; ruch kamery przerywa budowę */
  async function buildHigh() {
    const my = ++highSeq;
    building = true;
    const w = vw / cam.k, h = vh / cam.k, vbox = [cam.cx - w * 0.65, cam.cy - h * 0.65, w * 1.3, h * 1.3];
    const boxes = layers.map((L) => inter(vbox, L.box)), area = boxes.reduce((a, b) => a + (b ? b[2] * b[3] : 0), 0);
    const k = Math.min(cam.k * dpr, Math.sqrt((narrow ? HIGH_PX_NARROW : HIGH_PX) / Math.max(1, area)));
    const next: (Bmp | null)[] = [];
    for (let i = 0; i < layers.length; i++) {
      const b = boxes[i];
      next.push(b && low[i] && k > low[i].k * 1.05 ? render(layers[i], b, k) : null);
      await tick();
      if (my !== highSeq || dead) { next.forEach((x) => free(x?.c)); return; }
    }
    high.forEach((b) => free(b?.c));
    high = next; building = false; highFresh = true; dirty = true;
  }
  function covers(b: Bmp, L: Layer) {
    const w = vw / cam.k, h = vh / cam.k, need = inter([cam.cx - w / 2, cam.cy - h / 2, w, h], L.box);
    if (!need) return true;
    return b.box[0] <= need[0] + 0.01 && b.box[1] <= need[1] + 0.01 && b.box[0] + b.box[2] >= need[0] + need[2] - 0.01 && b.box[1] + b.box[3] >= need[1] + need[3] - 0.01;
  }
  function drawBitmap(b: Bmp) {
    const f = lift(b.h), [sx, sy] = toScreenH(b.box[0], b.box[1], b.h), sc = (cam.k / b.k) * f;
    ctx.drawImage(b.c, sx * dpr, sy * dpr, b.c.width * sc * dpr, b.c.height * sc * dpr);
  }

  /* ---------- miejsca: winiety, podpisy z taśmą i pieczątkami, pieczątki w stolicy ---------- */
  const S = (VIG_MAX / 100) * Math.min(2, dpr);
  const catColor = (cat: string) => getComputedStyle(document.documentElement).getPropertyValue(`--cat-${cat}`).trim() || '#76604a';
  /** obrazek do środka pieczątki: ilustracja dania albo jego ikona */
  const stampPics = new Map<string, CanvasImageSource>();
  async function stampPic(id: string) {
    if (stampPics.has(id)) return;
    const d = dishes.find((x) => x.id === id);
    if (!d) return;
    try {
      const illo = illustrationFor(id);
      stampPics.set(id, illo ? await loadImage(illo) : await raster(ICONS.get(iconFor(d)) ?? '', [0, 0, 64, 64], 4));
    } catch (e) { console.warn('regions/flat: stamp picture failed for', id, e); }
  }
  /** pieczątka dania (jak stampSvg w index.ts): pierścień w kolorze kategorii, w środku ilustracja albo ikona */
  function drawStamp(c: CanvasRenderingContext2D, id: string | undefined, glyph: HTMLCanvasElement | undefined, x: number, y: number, r: number) {
    const d = id ? dishes.find((q) => q.id === id) : undefined, ks = c.getTransform().a;
    c.save(); c.shadowColor = 'rgba(25,18,10,.4)'; c.shadowBlur = r * 0.35 * ks; c.shadowOffsetY = r * 0.12 * ks;
    c.fillStyle = '#fbf3df'; c.beginPath(); c.arc(x, y, r * 1.12, 0, 6.283); c.fill(); c.restore();
    c.fillStyle = d ? catColor(d.category) : '#76604a'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    const ri = r * 0.74;
    c.fillStyle = '#fbf4e4'; c.beginPath(); c.arc(x, y, ri, 0, 6.283); c.fill();
    const pic = glyph ?? (id ? stampPics.get(id) : undefined);
    if (!pic) return;
    c.save(); c.beginPath(); c.arc(x, y, ri, 0, 6.283); c.clip();
    const q = glyph ? ri * 0.8 : d && illustrationFor(d.id) ? ri : ri * 0.8;
    c.drawImage(pic, x - q, y - q, 2 * q, 2 * q);
    c.restore();
  }
  /** Podpis miejsca na skrawku papieru z taśmą (NAKLEJKI.md, zasada 7) i pieczątki dań obok, w jednostkach pola winiety. */
  interface Tag { img: HTMLCanvasElement; w: number; h: number; ax: number; ay: number; paper: number[]; stamps: number[][] }
  function bakeTag(name: string, sub: string | undefined, ds: string[], s: number): Tag {
    const m = ctx2d(canvas(1, 1)), P = 6, R0 = 14, GAP = 31;
    m.font = `italic 600 16px ${SERIF}`; const nw = m.measureText(name).width;
    m.font = `400 10px ${SANS}`; const sw = sub ? m.measureText(sub).width : 0;
    const W = Math.max(nw, sw) + 16, H = sub ? 33 : 24, SW = ds.length ? 5 + ds.length * GAP : 0;
    const tw = W + SW + 2 * P, th = Math.max(H, ds.length ? 2 * R0 * 1.15 : 0) + 2 * P;
    const c = canvas(tw * s, th * s), x = ctx2d(c);
    x.scale(s, s); x.translate(P, P);
    x.save(); x.shadowColor = 'rgba(25,18,10,.35)'; x.shadowBlur = 4 * s; x.shadowOffsetY = 1.6 * s; x.fillStyle = '#fbf3df';
    x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 1); x.lineTo(W - 1, H); x.lineTo(1, H - 1); x.closePath(); x.fill(); x.restore();
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#3b2e22'; x.font = `italic 600 16px ${SERIF}`;
    x.fillText(name, W / 2, sub ? 17 : 17.5);
    if (sub) { x.font = `400 10px ${SANS}`; x.fillStyle = '#7a6a58'; x.fillText(sub, W / 2, 28); }
    // dwa paski taśmy w rogach, przekrzywione w przeciwne strony
    for (const [a, b, r] of [[3, 1, -0.5], [W - 3, 2, 0.45]]) {
      x.save(); x.translate(a, b); x.rotate(r);
      x.fillStyle = 'rgba(232,206,150,.78)'; x.fillRect(-7, -2.6, 14, 5.2);
      x.fillStyle = 'rgba(184,85,58,.35)'; for (let i = -6; i < 7; i += 3) x.fillRect(i, -2.6, 1.2, 5.2);
      x.restore();
    }
    const stamps = ds.map((id, i) => { const sx = W + 5 + R0 + i * GAP, sy = H / 2; drawStamp(x, id, undefined, sx, sy, R0); return [sx + P, sy + P, R0]; });
    return { img: c, w: tw, h: th, ax: P + W / 2, ay: P, paper: [P, P, W, H], stamps };
  }
  /** pieczątka miejsca w stolicy z krótkim podpisem pod nią; środek pieczątki w (ax, ay) */
  function bakeCityStamp(st: (typeof lay.stamps)[number], glyph: HTMLCanvasElement | undefined, s: number) {
    const r = 18, P = 6, m = ctx2d(canvas(1, 1));
    m.font = `600 12px ${SANS}`; const tw = Math.max(2 * r * 1.15, m.measureText(st.short).width + 6);
    const W = tw + 2 * P, H = 2 * r * 1.15 + 16 + 2 * P;
    const c = canvas(W * s, H * s), x = ctx2d(c);
    x.scale(s, s);
    const cx = W / 2, cy = P + r * 1.15;
    drawStamp(x, st.dish, glyph, cx, cy, r);
    x.font = `600 12px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    x.strokeStyle = '#fbf4e4'; x.lineWidth = 3.6; x.strokeText(st.short, cx, cy + r * 1.15 + 12); x.fillStyle = '#2a1c12'; x.fillText(st.short, cx, cy + r * 1.15 + 12);
    return { img: c, w: W, h: H, ax: cx, ay: cy, r, text: [cx - tw / 2, cy + r * 1.15 + 1, tw, 14] };
  }
  /** łódź z papieru z cieniem, wypalona raz (pole 40 × 36, kil w (20, 24)) */
  function bakeBoat(s: number) {
    const c = canvas(40 * s, 36 * s), x = ctx2d(c);
    x.scale(s, s); x.translate(20, 24);
    x.shadowColor = LIGHT.col; x.shadowBlur = 2 * s; x.shadowOffsetX = LIGHT.dx * 1.2 * s; x.shadowOffsetY = LIGHT.dy * 1.2 * s;
    x.fillStyle = '#a9643b'; x.beginPath(); x.moveTo(-10, 0); x.quadraticCurveTo(0, 5, 10, 0); x.lineTo(7, 2.5); x.lineTo(-7, 2.5); x.closePath(); x.fill();
    x.fillStyle = '#fbf3df'; x.beginPath(); x.moveTo(0, -13); x.lineTo(7.5, -0.5); x.lineTo(0, -0.5); x.closePath(); x.fill();
    return c;
  }

  interface Place {
    tag: number; vig?: Vig; label?: Tag; pt: [number, number] | null;
    /** podstawa winiety w km mapy (dół pola 100 × 80) */
    base: [number, number];
    pop: { on: boolean; t0: number }; i: number;
    /** ostatnio narysowane prostokąty na ekranie (do trafień) */
    hit: number[][];
  }
  const places: Place[] = [...lay.spots.map((sp, i) => ({ tag: sp.tag, pt: sp.pt, base: [sp.at[0], sp.at[1] + VH2] as [number, number], pop: { on: false, t0: 0 }, i, hit: [] })),
    { tag: 0, pt: lay.city.pt, base: [lay.city.at[0], lay.city.at[1] + VH2] as [number, number], pop: { on: false, t0: 0 }, i: lay.spots.length, hit: [] }];
  const cityStamps: { st: (typeof lay.stamps)[number]; img?: ReturnType<typeof bakeCityStamp>; hit: { c: number[]; r: number[] } | null }[] = lay.stamps.map((st) => ({ st, hit: null }));
  let boatImg: HTMLCanvasElement | null = null, frameImg: HTMLCanvasElement | null = null, ready = false;

  /** Wypalanie trwa (bakeAll): destroy() nie odpina wtedy ukrytego elementu .fm, bo wypalana winieta jeszcze z niego
   *  czyta (getBBox na odpiętym elemencie w Firefoksie rzuca wyjątek); robi to bakeAll po wyjściu. */
  let baking = false;
  const glyphs = new Map<string, HTMLCanvasElement>();
  async function bakeAll() {
    baking = true;
    try { await bakeSteps(); } finally {
      baking = false;
      // mapę zamknięto w trakcie: zwolnij też to, co powstało po destroy()
      if (dead) { freeBaked(); host.remove(); }
    }
  }
  async function bakeSteps() {
    const fontsOk = fonts(2500);
    await Promise.all([...lay.spots.flatMap((sp) => sp.dishes), ...lay.stamps.map((s) => s.dish ?? '')].filter(Boolean).map(stampPic));
    if (dead) return;
    for (const st of lay.stamps) {
      if (!st.glyph) continue;
      glyphs.set(st.id, await raster(st.glyph, [0, 0, 20, 20], S * 2));
      if (dead) return;
    }
    // winiety i małe rysunki po kolei: jeden ukryty element .fm
    const vigs: [Place, string][] = [...lay.spots.map((sp, i): [Place, string] => [places[i], sp.vig]), [places[places.length - 1], lay.city.vig]];
    for (const [pl, v] of vigs) {
      pl.vig = await bakeVig(R.dio?.vig?.[v] ?? R.vig[v] ?? '', S, host);
      if (dead) return;
    }
    for (const p of R.dio?.props ?? []) {
      host.innerHTML = `<svg xmlns="${NS}" viewBox="${p.box.join(' ')}" width="100" height="${(100 * p.box[3]) / p.box[2]}"><g class="vig still">${p.svg}</g></svg>`;
      const pk = 32 * Math.min(2, dpr), src = await raster(new XMLSerializer().serializeToString(inlineClone(host.querySelector('g')!)), p.box, pk);
      if (dead) { free(src); return; }
      const e = edgeOf(src, 0.5 * pk, 0.8 * pk, 0.3 * pk, 0.5 * pk);
      ctx2d(e).drawImage(src, 0, 0); free(src);
      props.push({ img: e, box: p.box, alpha: p.alpha });
    }
    host.replaceChildren();
    await fontsOk;
    if (dead) return;
    bakeText();
    boatImg = bakeBoat(S * 1.6);
    await buildLow();
    if (dead) return;
    ready = true; dirty = true;
    // czcionki doszły później niż czekaliśmy: podpisy jeszcze raz, już właściwym krojem
    if (!fontsLoaded()) void document.fonts.ready.then(() => { if (dead) return; bakeText(); void buildLow(); });
    if (Q.has('bench')) setTimeout(startBench, 1200);
  }
  function bakeText() {
    lay.spots.forEach((sp, i) => { free(places[i].label?.img); places[i].label = bakeTag(sp.name, sp.sub, sp.dishes, S); });
    const c = places[places.length - 1];
    free(c.label?.img); c.label = bakeTag(lay.city.name, undefined, [], S);
    for (const cs of cityStamps) { free(cs.img?.img); cs.img = bakeCityStamp(cs.st, glyphs.get(cs.st.id), S); }
  }
  const FONTS = [`italic 600 16px "Bodoni Moda"`, `italic 500 16px "Bodoni Moda"`, `600 16px "Libre Franklin"`, `400 16px "Libre Franklin"`];
  const fontsLoaded = () => FONTS.every((f) => document.fonts.check(f));
  async function fonts(ms: number) {
    try { await Promise.race([Promise.all(FONTS.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, ms))]); } catch { /* bez czcionek strony zostają zapasowe */ }
  }

  /* ---------- klatka ---------- */
  let raf = 0, dead = false, paused = false, dirty = true, night = o.night, nightA = o.night ? 0.6 : 0, hl = 0;
  let lastKey = '', lastMove = 0, lastT = 0;
  /** wielkość winiety na ekranie: rośnie wolniej niż mapa (wykładnik 0,55), do VIG_MAX px (NAKLEJKI.md, zasada 6) */
  const vigSize = () => Math.min(VIG_MAX, Math.max(56, VIG_W * fitK * 1.15) * Math.pow(cam.k / fitK, 0.55));
  function buildFrame() {
    // rama z motywem tkackim (NAKLEJKI.md, zasada 11), raz na rozmiar kadru
    const W = out.width, H = out.height, d = dpr, b = 18 * d, c = canvas(W, H), x = ctx2d(c);
    const band = new Path2D(); band.rect(0, 0, W, H); band.rect(b, b, W - 2 * b, H - 2 * b);
    x.save(); x.shadowColor = 'rgba(15,8,2,.55)'; x.shadowBlur = 14 * d; x.shadowOffsetY = 3 * d; x.fillStyle = '#a8462f'; x.fill(band, 'evenodd'); x.restore();
    x.save(); x.clip(band, 'evenodd'); x.globalAlpha = 0.18; x.globalCompositeOperation = 'multiply'; x.fillStyle = x.createPattern(tex.noise, 'repeat')!; x.fillRect(0, 0, W, H); x.restore();
    x.fillStyle = '#f3e3c3';
    const step = 22 * d, m = b / 2;
    const motif = (cx: number, cy: number) => {
      x.beginPath(); x.moveTo(cx, cy - 5 * d); x.lineTo(cx + 5 * d, cy); x.lineTo(cx, cy + 5 * d); x.lineTo(cx - 5 * d, cy); x.closePath(); x.fill();
      x.fillStyle = '#a8462f'; x.fillRect(cx - 1.4 * d, cy - 1.4 * d, 2.8 * d, 2.8 * d); x.fillStyle = '#f3e3c3';
      x.fillRect(cx + 8 * d, cy - d, 3 * d, 2 * d); x.fillRect(cx - 11 * d, cy - d, 3 * d, 2 * d);
    };
    for (let X = step; X < W - step / 2; X += step) { motif(X, m); motif(X, H - m); }
    for (let Y = step; Y < H - step / 2; Y += step) {
      x.save(); x.translate(m, Y); x.rotate(Math.PI / 2); motif(0, 0); x.restore();
      x.save(); x.translate(W - m, Y); x.rotate(Math.PI / 2); motif(0, 0); x.restore();
    }
    x.strokeStyle = 'rgba(243,227,195,.9)'; x.lineWidth = 1.2 * d; x.strokeRect(b - 3 * d, b - 3 * d, W - 2 * b + 6 * d, H - 2 * b + 6 * d);
    return c;
  }
  const seaPat = ctx.createPattern(tex.sea, 'repeat')!;
  function frame(t: number) {
    const st = still();
    warmUp();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // głębokie morze z falami: kafel przypięty do mapy
    const k0 = cam.k * dpr * (SEA_TILE_KM / SEA_TILE_PX), [ox, oy] = toScreen(0, 0);
    seaPat.setTransform(new DOMMatrix([k0, 0, 0, k0, ox * dpr, oy * dpr]));
    ctx.fillStyle = seaPat; ctx.fillRect(0, 0, out.width, out.height);
    low.forEach((b, i) => { const hb = high[i]; if (hb && covers(hb, layers[i]) && Math.abs(Math.log(hb.k / (cam.k * dpr))) < 0.7) drawBitmap(hb); else drawBitmap(b); });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // zgięcia mapy: jasna i ciemna linia przez środek
    for (const [x0, y0, x1, y1] of [[VX + VW / 2, VY - 400, VX + VW / 2, VY + VH + 400], [VX - 400, VY + VH / 2, VX + VW + 400, VY + VH / 2]]) {
      const [a, b] = toScreen(x0, y0), [c, d] = toScreen(x1, y1);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(255,250,235,.22)'; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,10,0,.16)'; ctx.beginPath(); ctx.moveTo(a + 1.4, b + 1.4); ctx.lineTo(c + 1.4, d + 1.4); ctx.stroke();
    }
    // łodzie: kołysanie i powolny dryf
    const size = vigSize(), sc = size / 100;
    if (boatImg) for (const [i, [bx, by]] of (R.dio?.boats ?? []).entries()) {
      const tt = st ? 0 : t;
      const [px, py] = toScreenH(bx + 3 * Math.sin(tt / 9000 + i), by + 0.6 * Math.sin(tt / 700 + i), 0.5), bs = Math.max(22, size * 0.3);
      ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(tt / 520 + i) * 0.08); ctx.drawImage(boatImg, -bs / 2, -bs * 0.6, bs, bs * 0.9); ctx.restore();
    }
    // linie od prawdziwego punktu miejsca do winiety i kropki miejsc
    ctx.save(); ctx.setLineDash([2, 4]); ctx.lineCap = 'round'; ctx.strokeStyle = '#fbf4e4'; ctx.lineWidth = 1.4;
    const pts: [number, number][] = [];
    for (const p of places) {
      if (!p.pt) continue;
      const a = toScreenH(p.pt[0], p.pt[1], 1.5), b = toScreenH(p.base[0], p.base[1], 1.5);
      pts.push(a);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 12) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    }
    ctx.restore();
    const dot = Math.max(2.2, 3 * sc);
    for (const [x, y] of pts) { ctx.fillStyle = '#fbf4e4'; ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, dot, 0, 6.283); ctx.fill(); ctx.stroke(); }
    // winiety od najdalszej (wyżej na ekranie) do najbliższej; wstają, gdy wchodzą w kadr
    const order = places.map((p) => ({ p, s: toScreenH(p.base[0], p.base[1], 1.5) })).sort((a, b) => a.s[1] - b.s[1]);
    let stagger = 0;
    for (const { p, s: [sx, sy] } of order) {
      p.hit = [];
      if (!p.vig || sx < -size || sx > vw + size || sy < -size * 0.4 || sy > vh + size * 0.9) { p.pop.on = false; continue; }
      if (!p.pop.on) p.pop = { on: true, t0: t + stagger++ * 90 };
      const u = Math.max(0, Math.min(1, (t - p.pop.t0) / 560)), pop = st ? 1 : easeBack(u);
      const sway = st ? 0 : Math.sin(t / 1500 + p.i * 1.7) * 0.012, lean = ((sx - vw / 2) / vw) * 0.22;
      // cień u podstawy, potem figurka: biały brzeg z cieniem, kawałki rysunku w kolejności, ruch
      ctx.fillStyle = 'rgba(25,18,10,.22)'; ctx.beginPath(); ctx.ellipse(sx + size * 0.06, sy + size * 0.015, size * 0.44, size * 0.07, 0, 0, 6.283); ctx.fill();
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(sway); ctx.transform(1, 0, -lean, 1, 0, 0); ctx.scale(sc, sc * Math.max(0.02, pop)); ctx.translate(-50, -80);
      const v = p.vig;
      ctx.drawImage(v.edge, -PAD, -PAD, v.edge.width / v.s, v.edge.height / v.s);
      for (const sl of v.slices) drawSlice(ctx, sl, t, st);
      ctx.restore();
      p.hit.push([sx - 50 * sc, sy - 82 * sc, sx + 50 * sc, sy]);
      const L = p.label;
      if (L) {
        const lx = sx - L.ax * sc, ly = sy + 3 * sc - L.ay * sc;
        ctx.drawImage(L.img, lx, ly, L.w * sc, L.h * sc);
        p.hit.push([lx + L.paper[0] * sc, ly + L.paper[1] * sc, lx + (L.w - 6) * sc, ly + (L.paper[1] + L.paper[3]) * sc]);
        if (p.tag && p.tag === hl) {
          ctx.save(); ctx.strokeStyle = '#b8321f'; ctx.lineWidth = 2;
          ctx.strokeRect(lx + (L.paper[0] - 1.5) * sc, ly + (L.paper[1] - 1.5) * sc, (L.paper[2] + 3) * sc, (L.paper[3] + 3) * sc);
          for (const [cx, cy, r] of L.stamps) { ctx.beginPath(); ctx.arc(lx + cx * sc, ly + cy * sc, (r * 1.12 + 1.5) * sc, 0, 6.283); ctx.stroke(); }
          ctx.restore();
        }
      }
    }
    // pieczątki miejsc w stolicy: linia od miasta, pieczątka i podpis (rosną jak winiety)
    const [cpx, cpy] = toScreenH(lay.city.pt[0], lay.city.pt[1], 1.5), ss = sc;
    for (const cs of cityStamps) {
      cs.hit = null;
      const I = cs.img;
      if (!I) continue;
      const [x, y] = toScreenH(cs.st.at[0], cs.st.at[1], 1.5), r = I.r * ss;
      ctx.save(); ctx.setLineDash([2, 4]); ctx.lineCap = 'round'; ctx.strokeStyle = '#fbf4e4'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cpx, cpy + 2); ctx.lineTo(x, y - r * 1.12); ctx.stroke(); ctx.restore();
      ctx.drawImage(I.img, x - I.ax * ss, y - I.ay * ss, I.w * ss, I.h * ss);
      cs.hit = { c: [x, y, r * 1.35], r: [x - I.ax * ss + I.text[0] * ss, y - I.ay * ss + I.text[1] * ss, x - I.ax * ss + (I.text[0] + I.text[2]) * ss, y - I.ay * ss + (I.text[1] + I.text[3]) * ss] };
      if (cs.st.tag === hl) { ctx.save(); ctx.strokeStyle = '#b8321f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 1.12 + 2, 0, 6.283); ctx.stroke(); ctx.restore(); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // światło: ton całego kadru (mnożenie) i ciepło od zachodu
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = LIGHT.gradeA; ctx.fillStyle = LIGHT.grade; ctx.fillRect(0, 0, out.width, out.height); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = warm; ctx.fillRect(0, 0, out.width, out.height); ctx.restore();
    // noc (przycisk NIGHT): granatowa zasłona (te same kolor i krycie co .fm-veil w flat.css, bez mieszania, B-140), wchodzi w 0,4 s
    const nt = night ? 0.55 : 0, step = (Math.min(100, Math.max(0, t - lastT)) / 400) * 0.55;
    if (nightA !== nt) nightA = st ? nt : nt > nightA ? Math.min(nt, nightA + step) : Math.max(nt, nightA - step);
    if (nightA > 0.001) { ctx.save(); ctx.globalAlpha = nightA; ctx.fillStyle = '#00071f'; ctx.fillRect(0, 0, out.width, out.height); ctx.restore(); }
    // rama: cztery pasy obrazka (bez rysowania pustego środka)
    if (!frameImg) frameImg = buildFrame();
    const fb = Math.min(out.width / 2, out.height / 2, Math.ceil(40 * dpr)), W = out.width, H = out.height;
    for (const [x, y, w, h] of [[0, 0, W, fb], [0, H - fb, W, fb], [0, fb, fb, H - 2 * fb], [W - fb, fb, fb, H - 2 * fb]]) if (w > 0 && h > 0) ctx.drawImage(frameImg, x, y, w, h, x, y, w, h);
  }
  let warm: CanvasGradient = ctx.createLinearGradient(0, 0, 1, 0), warmW = 0;
  /** ciepło od zachodu (frame): gradient na szerokość płótna, nowy po zmianie rozmiaru */
  function warmUp() {
    if (warmW === out.width) return;
    warmW = out.width; warm = ctx.createLinearGradient(0, 0, out.width, 0);
    warm.addColorStop(0, 'rgba(255,214,150,.22)'); warm.addColorStop(1, 'rgba(255,214,150,0)');
  }
  /** zwolnienie wszystkich wypalonych obrazków (destroy i przerwane wypalanie); można wołać wiele razy */
  function freeBaked() {
    low.forEach((b) => free(b.c)); high.forEach((b) => free(b?.c)); low = []; high = [];
    for (const p of places) { free(p.vig?.edge); p.vig?.slices.forEach((s) => { free(s.img); free(s.img2); }); free(p.label?.img); }
    for (const cs of cityStamps) free(cs.img?.img);
    props.forEach((p) => free(p.img)); glyphs.forEach(free); stampPics.forEach((c) => c instanceof HTMLCanvasElement && free(c));
    free(boatImg); free(frameImg);
  }
  const easeBack = (u: number) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

  function loop(t: number) {
    raf = 0;
    if (dead || paused) return;
    if (bench) benchStep(t);
    readCam();
    const key = `${cam.k.toFixed(4)} ${cam.ox.toFixed(1)} ${cam.oy.toFixed(1)} ${vw} ${vh}`;
    if (key !== lastKey) { lastKey = key; lastMove = t; if (highFresh || building) { highSeq++; building = false; highFresh = false; } dirty = true; }
    else if (ready && !bench && !building && !highFresh && t - lastMove > SETTLE) void buildHigh();
    // pierwsza klatka testu i pierwsza po powrocie do ukrytej karty przeglądarki nie liczą się; wszystkie inne tak, także długie
    if (bench && lastT) { if (bench.skip) bench.skip = false; else bench.dts.push(t - lastT); }
    // bez ruchu (ograniczony ruch): rysujemy tylko po zmianie; inaczej co klatkę (ogień, dym, łodzie, wstawanie)
    if (ready && (dirty || !still() || nightA !== (night ? 0.6 : 0))) {
      frame(t); dirty = false;
    }
    lastT = t;
    raf = requestAnimationFrame(loop);
  }

  /* ---------- ?bench: test 5 s (jak w próbie): z całej wyspy do Cabras (×3,5), potem przejazd do Gallury i oddalenie ---------- */
  let bench: { t0: number; dts: number[]; skip: boolean; from: number[]; k0: number; a: number[]; b: number[]; save: [string, string, number, number] } | null = null;
  const box = document.createElement('div');
  box.className = 'fm-bench'; box.hidden = !Q.has('bench'); box.setAttribute('role', 'status');
  stagewrap.append(box);
  const browser = () => { const u = navigator.userAgent; return /Firefox\//.test(u) ? 'Firefox' : /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'other'; };
  /** karta przeglądarki ukryta w trakcie testu: przerwa do jej powrotu to nie klatka */
  const onVisibility = () => { if (bench) bench.skip = true; };
  document.addEventListener('visibilitychange', onVisibility);
  function startBench() {
    if (dead || bench || !ready) return;
    readCam();
    const spot = (id: string, d: number[]) => { const s = lay.spots.find((x) => x.id === id); return s ? [...(s.pt ?? s.at)] : d; };
    bench = { t0: performance.now(), dts: [], skip: true, from: [cam.cx, cam.cy], k0: cam.k, a: spot('cabras', [-52, 14]), b: spot('gallura', [16, -90]), save: [cv.style.width, cv.style.maxWidth, stage.scrollLeft, stage.scrollTop] };
    dropHigh();
    box.innerHTML = '5 s test running…';
  }
  function benchStep(now: number) {
    const B = bench!, u = Math.min(1, (now - B.t0) / 5000), e = u < 0.5 ? u * 2 : (1 - u) * 2, ease = e * e * (3 - 2 * e);
    const tgt = u < 0.5 ? B.a : [B.a[0] + (B.b[0] - B.a[0]) * ((u - 0.5) * 2), B.a[1] + (B.b[1] - B.a[1]) * ((u - 0.5) * 2)];
    const x = B.from[0] + (tgt[0] - B.from[0]) * ease, y = B.from[1] + (tgt[1] - B.from[1]) * ease, k = B.k0 * (1 + 2.5 * ease);
    // prawdziwa droga: szerokość płótna planszy i przewinięcie okna, jak przy przybliżaniu w board-view.ts
    cv.style.width = `${VW * k}px`; cv.style.maxWidth = 'none';
    stage.scrollLeft = (x - VX) * k - stage.clientWidth / 2; stage.scrollTop = (y - VY) * k - stage.clientHeight / 2;
    if (u >= 1) finishBench();
  }
  function finishBench() {
    const B = bench!;
    bench = null;
    const a = B.dts, srt = [...a].sort((x, y) => x - y);
    const avg = a.reduce((p, c) => p + c, 0) / (a.length || 1), p95 = srt[Math.floor(srt.length * 0.95)] ?? 0;
    const slow = a.filter((d) => d > 33.4).length, long = a.filter((d) => d > 250).length, worst = srt[srt.length - 1] ?? 0;
    const res = { browser: browser(), avg: +avg.toFixed(1), p95: +p95.toFixed(1), slow, long, worst: +worst.toFixed(0), frames: a.length, ok: p95 < 20, dpr, size: [vw, vh] };
    const w = window as unknown as { __bench?: (typeof res)[] };
    (w.__bench ??= []).push(res);
    console.info('regions/flat: ?bench', res);
    box.innerHTML = `<b>5 s test · ${res.browser}</b><br>mean ${res.avg} ms · 95% under ${res.p95} ms<br>frames over 33 ms: ${slow} of ${res.frames} (over 250 ms: ${long}, worst ${res.worst} ms)<br><span class="${res.ok ? 'fm-bench-ok' : 'fm-bench-bad'}">${res.ok ? 'smooth (95% under 20 ms)' : 'stutters (95% over 20 ms)'}</span> <button type="button">Run again</button>`;
    box.querySelector('button')!.onclick = startBench;
    [cv.style.width, cv.style.maxWidth] = [B.save[0], B.save[1]];
    stage.scrollLeft = B.save[2]; stage.scrollTop = B.save[3];
  }

  /* ---------- Safari: szczypanie na gładziku przychodzi jako gesturechange, nie jako kółko z ctrlKey ----------
     Zamieniamy je na takie kółko, więc przybliża ta sama droga co w Chrome i Firefoksie (board-view.ts: wheel). Jeśli
     przeglądarka sama wysyła kółko z ctrlKey, gest tylko blokuje przybliżanie całej strony. */
  let gs = 1, nativeCtrl = false;
  const onWheelSeen = (e: WheelEvent) => { if (e.isTrusted && e.ctrlKey) nativeCtrl = true; };
  const onGestureStart = (e: Event) => { e.preventDefault(); gs = 1; };
  const onGestureChange = (e: Event) => {
    e.preventDefault();
    const g = e as Event & { scale: number; clientX: number; clientY: number }, f = g.scale / gs;
    gs = g.scale;
    if (nativeCtrl || !f || !Number.isFinite(f)) return;
    // board-view: przy ctrlKey deltaY × 6, potem skala × exp(−deltaY · 0,0015)
    stage.dispatchEvent(new WheelEvent('wheel', { deltaY: -Math.log(f) / 0.009, ctrlKey: true, clientX: g.clientX, clientY: g.clientY, bubbles: true, cancelable: true }));
  };
  stage.addEventListener('wheel', onWheelSeen, { capture: true, passive: true });
  stage.addEventListener('gesturestart', onGestureStart);
  stage.addEventListener('gesturechange', onGestureChange);

  const ro = new ResizeObserver(() => sizeOut());
  ro.observe(stage);
  sizeOut();
  readCam();
  void bakeAll().catch((e) => { if (!dead) console.warn('regions/flat: canvas map failed to build', e); });
  raf = requestAnimationFrame(loop);

  return {
    root: null,
    tagAt(x, y) {
      const s = stage.getBoundingClientRect(), px = x - s.left - stage.clientLeft, py = y - s.top - stage.clientTop;
      // najpierw małe pieczątki stolicy, potem winiety od najbliższej (narysowanej na wierzchu)
      for (const cs of cityStamps) if (cs.hit && (Math.hypot(px - cs.hit.c[0], py - cs.hit.c[1]) <= cs.hit.c[2] || (px >= cs.hit.r[0] && px <= cs.hit.r[2] && py >= cs.hit.r[1] && py <= cs.hit.r[3]))) return cs.st.tag;
      const drawn = places.filter((p) => p.tag && p.hit.length).sort((a, b) => b.hit[0][3] - a.hit[0][3]);
      for (const p of drawn) if (p.hit.some((r) => px >= r[0] && px <= r[2] && py >= r[1] && py <= r[3])) return p.tag;
      return 0;
    },
    highlight(tag) { hl = tag; dirty = true; },
    setNight(v) { night = v; dirty = true; },
    pause(v) {
      paused = v;
      if (!v && !raf && !dead) { dirty = true; lastT = 0; raf = requestAnimationFrame(loop); }
    },
    destroy() {
      dead = true; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); lowSeq++; highSeq++;
      stage.removeEventListener('wheel', onWheelSeen, { capture: true }); document.removeEventListener('visibilitychange', onVisibility);
      stage.removeEventListener('gesturestart', onGestureStart); stage.removeEventListener('gesturechange', onGestureChange);
      if (bench) { cv.style.width = bench.save[0]; cv.style.maxWidth = bench.save[1]; bench = null; }
      freeBaked();
      out.remove(); box.remove(); free(out);
      if (!baking) host.remove();
      stagewrap.classList.remove('fm-sea'); cv.style.opacity = cvOpacity;
    },
  };
}
