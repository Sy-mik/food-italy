// Rysunki SVG osi dojrzewania: ser (klin z lupą), szynka (udziec i plaster), balsamico (baterie beczek, łyżka, butelka).
// Wygląd w czasie to szacunek; patrz data.ts.
import type { Product, Vis } from './data';

type Opts = { mini?: boolean; uid?: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type V = Record<string, any>;
export const NS = 'http://www.w3.org/2000/svg';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function hex2rgb(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function rgb2hex(r: number[]) { return '#' + r.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); }
function mix(a: string, b: string, t: number) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(A.map((v, i) => lerp(v, B[i], t))); }
function shade(c: string, k: number) { return k < 0 ? mix(c, '#2a1c12', -k) : mix(c, '#ffffff', k); }
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
/* interpolate numbers and #colours between keyframes {at, ...} */
export function interp(kfs: Vis[], x: number): Vis {
  if (x <= kfs[0].at) return { ...kfs[0] };
  for (let i = 1; i < kfs.length; i++) {
    const a = kfs[i - 1], b = kfs[i];
    if (x <= b.at) {
      const t = (x - a.at) / (b.at - a.at), o: Record<string, unknown> = {};
      for (const k in b) {
        const av = a[k], bv = b[k];
        if (typeof bv === 'number') o[k] = lerp(av as number, bv, t);
        else if (typeof bv === 'string' && bv[0] === '#') o[k] = mix(av as string, bv, t);
        else if (bv && typeof bv === 'object') { const ot: Record<string, number> = {}; for (const j in bv) ot[j] = lerp((av as Record<string, number>)[j], (bv as Record<string, number>)[j], t); o[k] = ot; }
        else o[k] = bv;
      }
      return o as Vis;
    }
  }
  return { ...kfs[kfs.length - 1] };
}
export const pickBy = <T extends { from: number }>(list: T[], x: number): T => { let r = list[0]; for (const it of list) if (x >= it.from) r = it; return r; };

function el(tag: string, attrs: Record<string, string | number>, parent?: Element) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(e);
  return e;
}
const INK = '#2a1c12';

/* cheese: a wedge with its cut face toward us, plus a loupe on the paste */
function drawCheese(svg: SVGSVGElement, p: Product, vv: Vis, opts: Opts = {}) {
  const v = vv as V;
  const r = rng(p.id.length * 97 + 13);
  const defs = el('defs', {}, svg);
  const uid = 'ag-' + p.id + (opts.uid || '');
  // table shadow
  el('ellipse', { cx: 300, cy: 338, rx: 250, ry: 18, fill: '#2a1c1222' }, svg);
  // geometry: top face, front cut face, right rind face
  const T: [number, number] = [70, 168], R1: [number, number] = [420, 92], R2: [number, number] = [520, 170];          // top face
  const H = 150;                                                   // height
  const top = `M${T} L${R1} Q${R1[0] + 92},${R1[1] + 8} ${R2} Z`;
  const front = `M${T} L${R2} L${R2[0]},${R2[1] + H} L${T[0]},${T[1] + H} Z`;
  // clip for the front face
  const cp = el('clipPath', { id: 'f' + uid }, defs); el('path', { d: front }, cp);
  const pasteShade = shade(v.paste, -0.06);
  el('path', { d: front, fill: v.paste }, svg);
  const g = el('g', { 'clip-path': `url(#f${uid})` }, svg);
  // vertical shading gradient on face
  const lg = el('linearGradient', { id: 'g' + uid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0.25 * (0.4 + v.gloss) }, lg);
  el('stop', { offset: 1, 'stop-color': INK, 'stop-opacity': 0.08 }, lg);
  el('rect', { x: 0, y: 0, width: 640, height: 400, fill: `url(#g${uid})` }, g);
  // flakes: short irregular breaks along a grain that radiates from the tip
  const nFlakes = 70;
  for (let i = 0; i < nFlakes; i++) {
    const th = r(), x = lerp(T[0] + 30, R2[0] - 20, r()), y = lerp(T[1] + 15, T[1] + H - 10, r()) + (x - T[0]) * 0.02;
    const len = 6 + r() * 16, ang = -0.25 + r() * 0.5;
    if (th < v.flakes) {
      el('path', { d: `M${x},${y} q${len / 2},${(r() - 0.5) * 6} ${len * Math.cos(ang)},${len * Math.sin(ang)}`, fill: 'none', stroke: shade(v.paste, -0.35), 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: 0.4 + 0.6 * clamp((v.flakes - th) * 4, 0, 1) }, g);
    }
  }
  // eyes
  if (v.eyes) {
    const nEyes = 26;
    for (let i = 0; i < nEyes; i++) {
      const th = r(), x = lerp(T[0] + 40, R2[0] - 30, r()), y = lerp(T[1] + 20, T[1] + H - 16, r()) + (x - T[0]) * 0.02;
      const rr = (2.5 + r() * 4.5) * v.eyeSize;
      if (th < v.eyes) {
        el('ellipse', { cx: x, cy: y, rx: rr * 1.25, ry: rr, fill: shade(v.paste, -0.2) }, g);
        el('ellipse', { cx: x + rr * 0.2, cy: y + rr * 0.25, rx: rr * 0.95, ry: rr * 0.7, fill: shade(v.paste, -0.08) }, g);
      }
    }
  }
  // crystals: white specks appearing one by one
  const nCr = 120;
  for (let i = 0; i < nCr; i++) {
    const th = r(), x = lerp(T[0] + 30, R2[0] - 20, r()), y = lerp(T[1] + 12, T[1] + H - 8, r()) + (x - T[0]) * 0.02, s = 1.1 + r() * 1.8;
    if (th < v.crystals) el('circle', { cx: x, cy: y, r: s, fill: '#fffdf5', stroke: shade(v.paste, -0.25), 'stroke-width': 0.6 }, g);
  }
  // rind band on the front face (right edge, and along the top edge near the rind)
  el('path', { d: `M${R2[0] - v.rindW},${R2[1]} L${R2[0]},${R2[1]} L${R2[0]},${R2[1] + H} L${R2[0] - v.rindW},${R2[1] + H} Z`, fill: v.rind }, g);
  el('path', { d: `M${T[0]},${T[1] + H - 4} L${R2[0]},${R2[1] + H - 4} L${R2[0]},${R2[1] + H} L${T[0]},${T[1] + H} Z`, fill: v.rind, opacity: 0.85 }, g);
  el('path', { d: `M${T} L${R2} L${R2[0]},${R2[1] + 4} L${T[0]},${T[1] + 4} Z`, fill: v.rind, opacity: 0.85 }, g);
  el('path', { d: front, fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
  // top face
  el('path', { d: top, fill: shade(v.paste, 0.12), stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
  el('path', { d: `M${R1} Q${R1[0] + 92},${R1[1] + 8} ${R2}`, fill: 'none', stroke: v.rind, 'stroke-width': v.rindW * 0.9, 'stroke-linecap': 'round', transform: `translate(-${v.rindW * 0.35},${v.rindW * 0.25})` }, svg);
  el('path', { d: top, fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
  // rind side (curved outer face, slightly visible to the right)
  const side = `M${R2} Q${R1[0] + 92},${R1[1] + 8} ${R1} L${R1[0] + 6},${R1[1] + 10} Q${R1[0] + 104},${R1[1] + 22} ${R2[0] + 14},${R2[1] + 20} L${R2[0] + 14},${R2[1] + H - 8} L${R2[0]},${R2[1] + H} Z`;
  el('path', { d: side, fill: shade(v.rind, -0.12), stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
  // pin-dot lettering on the rind side (only a hint)
  if (p.dots) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++)
    el('circle', { cx: R2[0] + 4 + j * 3.2, cy: R2[1] + 28 + i * 11 + j * 2, r: 0.9, fill: shade(v.rind, -0.45) }, svg);

  if (opts.mini) return;
  // loupe on the paste
  const L = { x: 118, y: 84, r: 62 }, src = { x: 250, y: 262 };
  const lc = el('clipPath', { id: 'l' + uid }, defs); el('circle', { cx: L.x, cy: L.y, r: L.r }, lc);
  el('line', { x1: src.x, y1: src.y, x2: L.x + 36, y2: L.y + 50, stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, svg);
  el('circle', { cx: src.x, cy: src.y, r: 9, fill: 'none', stroke: INK, 'stroke-width': 1.5 }, svg);
  const lg2 = el('g', { 'clip-path': `url(#l${uid})` }, svg);
  el('circle', { cx: L.x, cy: L.y, r: L.r, fill: v.paste }, lg2);
  const r2 = rng(7 + p.id.length);
  for (let i = 0; i < 26; i++) { // grain flakes, big
    const th = r2(), x = L.x - L.r + r2() * L.r * 2, y = L.y - L.r + r2() * L.r * 2, len = 14 + r2() * 30;
    if (th < v.flakes) el('path', { d: `M${x},${y} q${len / 2},${(r2() - 0.5) * 14} ${len},${(r2() - 0.5) * 10}`, fill: 'none', stroke: shade(v.paste, -0.35), 'stroke-width': 2, 'stroke-linecap': 'round' }, lg2);
  }
  if (v.eyes) for (let i = 0; i < 6; i++) {
    const th = r2(), x = L.x - L.r + 15 + r2() * (L.r * 2 - 30), y = L.y - L.r + 15 + r2() * (L.r * 2 - 30), rr = (6 + r2() * 9) * v.eyeSize;
    if (th < v.eyes) { el('ellipse', { cx: x, cy: y, rx: rr * 1.25, ry: rr, fill: shade(v.paste, -0.2) }, lg2); el('ellipse', { cx: x + 2, cy: y + 2, rx: rr, ry: rr * 0.75, fill: shade(v.paste, -0.07) }, lg2); }
  }
  for (let i = 0; i < 30; i++) { // crystals, faceted
    const th = r2(), x = L.x - L.r + r2() * L.r * 2, y = L.y - L.r + r2() * L.r * 2, s = 2.2 + r2() * 3.4;
    if (th < v.crystals) {
      el('path', { d: `M${x},${y - s} L${x + s * 0.9},${y - s * 0.2} L${x + s * 0.5},${y + s} L${x - s * 0.6},${y + s * 0.8} L${x - s},${y - s * 0.1} Z`, fill: '#fffef8', stroke: shade(v.paste, -0.3), 'stroke-width': 0.9 }, lg2);
      el('path', { d: `M${x},${y - s} L${x + s * 0.1},${y + s * 0.2} L${x + s * 0.9},${y - s * 0.2} M${x + s * 0.1},${y + s * 0.2} L${x - s * 0.6},${y + s * 0.8}`, fill: 'none', stroke: shade(v.paste, -0.15), 'stroke-width': 0.6 }, lg2);
    }
  }
  if (v.gloss > 0.25) el('ellipse', { cx: L.x - 22, cy: L.y - 26, rx: 26, ry: 10, fill: '#fff', opacity: (v.gloss - 0.25) * 0.8, transform: `rotate(-25 ${L.x - 22} ${L.y - 26})` }, lg2);
  el('circle', { cx: L.x, cy: L.y, r: L.r, fill: 'none', stroke: INK, 'stroke-width': 2.5 }, svg);
  el('circle', { cx: L.x, cy: L.y, r: L.r - 5, fill: 'none', stroke: INK, 'stroke-width': 0.8, opacity: 0.5 }, svg);
  const t = el('text', { x: L.x + L.r + 10, y: L.y - 30, 'text-anchor': 'start', 'font-size': 13, 'font-family': 'Libre Franklin, sans-serif', fill: '#76604a' }, svg);
  t.textContent = 'close-up of the paste';
}

/* ham: whole leg on the left, a slice on the right */
function drawHam(svg: SVGSVGElement, p: Product, vv: Vis, opts: Opts = {}) {
  const v = vv as V;
  const r = rng(41);
  const defs = el('defs', {}, svg);
  const uid = 'ag-' + p.id + (opts.uid || '');
  el('ellipse', { cx: 200, cy: 345, rx: 170, ry: 16, fill: '#2a1c1222' }, svg);
  // leg (pear shape, hock up-left)
  const leg = 'M98,70 C84,60 72,72 78,88 C88,120 96,150 92,186 C86,240 104,300 168,326 C236,352 320,330 344,276 C366,226 340,170 290,140 C240,110 190,104 150,94 C126,88 112,82 98,70 Z';
  el('path', { d: leg, fill: v.skin, stroke: INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, svg);
  // exposed lean face (the “open” side, with fat rim)
  const face = 'M160,128 C220,128 300,150 322,212 C340,262 304,312 236,316 C178,320 134,282 130,226 C126,176 132,140 160,128 Z';
  el('path', { d: face, fill: v.fat, stroke: INK, 'stroke-width': 1.6 }, svg);
  const lean = 'M168,146 C222,148 290,168 306,218 C318,258 290,296 238,300 C190,302 152,272 148,226 C144,186 148,154 168,146 Z';
  el('path', { d: lean, fill: v.lean, stroke: shade(v.lean, -0.3), 'stroke-width': 1 }, svg);
  // muscle seams
  el('path', { d: 'M190,160 C210,200 214,240 196,292 M228,152 C250,190 262,230 262,296 M150,214 C190,220 240,214 304,206', fill: 'none', stroke: v.fat, 'stroke-width': 2.2, opacity: 0.8 }, svg);
  // hock knuckle
  el('ellipse', { cx: 88, cy: 76, rx: 13, ry: 9, fill: v.fat, stroke: INK, 'stroke-width': 1.8, transform: 'rotate(-30 88 76)' }, svg);
  // string loop
  el('path', { d: 'M86,66 C80,40 104,30 110,50 C114,62 100,70 92,70', fill: 'none', stroke: INK, 'stroke-width': 1.6 }, svg);
  // salt crystals
  if (v.salt > 0.02) {
    const sg = el('g', { opacity: v.salt }, svg);
    for (let i = 0; i < 110; i++) {
      const x = 110 + r() * 220, y = 120 + r() * 200;
      el('rect', { x, y, width: 3 + r() * 2.5, height: 3 + r() * 2.5, fill: '#fff', stroke: '#b9b2a8', 'stroke-width': 0.6, transform: `rotate(${r() * 90} ${x} ${y})` }, sg);
    }
  }
  // sugna (lard paste) over the lean face
  if (v.sugna > 0.02) {
    const sg = el('g', { opacity: v.sugna }, svg);
    el('path', { d: lean, fill: '#ece4d4', stroke: '#c8bca6', 'stroke-width': 1 }, sg);
    for (let i = 0; i < 40; i++) { const x = 160 + r() * 140, y = 158 + r() * 130; el('circle', { cx: x, cy: y, r: 0.9 + r(), fill: '#5c4a3a', opacity: 0.6 }, sg); }
    el('path', { d: 'M170,170 q30,-8 60,4 M160,230 q40,10 90,-6 M200,280 q30,6 70,-10', fill: 'none', stroke: '#d6ccb8', 'stroke-width': 3, 'stroke-linecap': 'round' }, sg);
  }
  // crown brand on the skin
  if (v.age >= 14) {
    const cg = el('g', { opacity: 1, transform: 'translate(108,200) rotate(-12)' }, svg);
    el('circle', { cx: 0, cy: 0, r: 22, fill: 'none', stroke: '#5b3a1e', 'stroke-width': 2.4 }, cg);
    el('path', { d: 'M-13,6 L-15,-9 L-7,-2 L0,-12 L7,-2 L15,-9 L13,6 Z', fill: 'none', stroke: '#5b3a1e', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, cg);
    el('path', { d: 'M-12,11 H12', stroke: '#5b3a1e', 'stroke-width': 2.2 }, cg);
    const tt = el('text', { x: 0, y: 36, 'text-anchor': 'middle', 'font-size': 10, 'font-family': 'Libre Franklin, sans-serif', fill: '#5b3a1e', 'font-weight': 600 }, cg); tt.textContent = 'PARMA';
  }
  el('path', { d: leg, fill: 'none', stroke: INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, svg);

  // slice on a board (right)
  el('rect', { x: 392, y: 288, width: 220, height: 26, rx: 4, fill: '#c89a5e', stroke: INK, 'stroke-width': 2 }, svg);
  el('path', { d: 'M396,300 H608', stroke: '#a77b44', 'stroke-width': 1 }, svg);
  const slice = 'M402,210 C404,140 470,92 540,98 C600,104 622,150 612,206 C602,262 548,286 486,282 C430,278 400,252 402,210 Z';
  const sc = el('clipPath', { id: 's' + uid }, defs); el('path', { d: slice }, sc);
  el('path', { d: slice, fill: v.fat, transform: 'translate(0,0)' }, svg);
  const sg = el('g', { 'clip-path': `url(#s${uid})` }, svg);
  const sLean = 'M418,206 C420,150 474,114 536,118 C588,122 600,160 594,204 C588,250 544,266 490,262 C444,258 416,238 418,206 Z';
  el('path', { d: sLean, fill: v.lean }, sg);
  // lean texture, darker muscle groups
  el('path', { d: 'M470,124 C460,170 466,220 492,262 M540,120 C560,170 556,220 520,262', fill: 'none', stroke: v.fat, 'stroke-width': 2, opacity: 0.85 }, sg);
  el('path', { d: 'M500,140 C520,170 530,200 510,240 C490,220 482,180 500,140 Z', fill: shade(v.lean, -0.08) }, sg);
  // translucency sheen
  el('path', { d: 'M440,170 C460,140 500,126 530,128', fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.25 }, sg);
  // tyrosine specks in long-aged ham
  for (let i = 0; i < 26; i++) { const th = r(), x = 440 + r() * 140, y = 140 + r() * 110; if (th < v.specks) el('circle', { cx: x, cy: y, r: 1.3 + r() * 1.2, fill: '#fffaf0', stroke: shade(v.lean, -0.2), 'stroke-width': 0.5 }, sg); }
  el('path', { d: slice, fill: 'none', stroke: INK, 'stroke-width': 2 }, svg);
  // fold of the slice
  el('path', { d: 'M560,276 C590,268 612,240 612,206', fill: 'none', stroke: INK, 'stroke-width': 1.2, opacity: 0.6 }, svg);
  if (!opts.mini) {
    const t1 = el('text', { x: 220, y: 368, 'text-anchor': 'middle', 'font-size': 13, 'font-family': 'Libre Franklin, sans-serif', fill: '#76604a' }, svg); t1.textContent = 'the whole leg';
    const t2 = el('text', { x: 506, y: 336, 'text-anchor': 'middle', 'font-size': 13, 'font-family': 'Libre Franklin, sans-serif', fill: '#76604a' }, svg); t2.textContent = v.age >= 14 ? 'a slice' : 'a slice (not ready to eat)';
  }
  if (v.age < 14) svg.querySelectorAll('path[d^="M402,210"]').forEach((n) => n.setAttribute('opacity', '0.55'));
}

/* balsamic: battery of barrels, a spoon with a drop, the bottle */
function drawBalsamic(svg: SVGSVGElement, p: Product, vv: Vis, opts: Opts = {}) {
  const v = vv as V;
  const defs = el('defs', {}, svg);
  const uid = 'ag-' + p.id + (opts.uid || '');
  // battery: five barrels, biggest first (sizes illustrative)
  const sizes = [1, 0.86, 0.74, 0.63, 0.54];
  let x = 22;
  el('rect', { x: 10, y: 196, width: 345, height: 10, fill: '#8f5d28', stroke: INK, 'stroke-width': 1.6 }, svg);
  sizes.forEach((s, i) => {
    const w = 80 * s, h = 92 * s, y = 196 - h;
    const g = el('g', {}, svg);
    const body = `M${x},${y + h * 0.12} Q${x - w * 0.08},${y + h / 2} ${x},${y + h * 0.88} Q${x + w / 2},${y + h * 1.04} ${x + w},${y + h * 0.88} Q${x + w * 1.08},${y + h / 2} ${x + w},${y + h * 0.12} Q${x + w / 2},${y - h * 0.04} ${x},${y + h * 0.12} Z`;
    el('path', { d: body, fill: ['#9b6a3a', '#8a5c30', '#a87645', '#7d5229', '#94653a'][i], stroke: INK, 'stroke-width': 1.8 }, g);
    for (let k = 1; k < 5; k++) el('path', { d: `M${x + (w * k) / 5},${y + h * 0.02} Q${x + (w * k) / 5 + (k - 2.5) * 1.5},${y + h / 2} ${x + (w * k) / 5},${y + h * 0.98}`, fill: 'none', stroke: INK, 'stroke-width': 0.6, opacity: 0.35 }, g);
    [0.22, 0.78].forEach((f) => el('path', { d: `M${x + w * f},${y + h * 0.02} Q${x + w * f + (f < 0.5 ? -3 : 3)},${y + h / 2} ${x + w * f},${y + h * 0.98}`, fill: 'none', stroke: '#3b3a38', 'stroke-width': 3 }, g));
    // bung hole with cloth
    el('ellipse', { cx: x + w / 2, cy: y + h * 0.06, rx: 8 * s + 3, ry: 3, fill: '#efe6d2', stroke: INK, 'stroke-width': 1 }, g);
    // sight window with level
    const wx = x + w * 0.36, ww = w * 0.28, wy = y + h * 0.22, wh = h * 0.56;
    el('rect', { x: wx, y: wy, width: ww, height: wh, rx: 2, fill: '#f6ead2', stroke: INK, 'stroke-width': 1 }, g);
    const lvl = clamp(v.level - i * 0.06, 0.25, 1);
    el('rect', { x: wx + 1, y: wy + wh * (1 - lvl), width: ww - 2, height: wh * lvl - 1, fill: mix(v.liquid, '#7a3a17', i * 0.12) }, g);
    x += w + 6;
  });
  if (!opts.mini) {
    const t = el('text', { x: 180, y: 226, 'text-anchor': 'middle', 'font-size': 13, 'font-family': 'Libre Franklin, sans-serif', fill: '#76604a' }, svg); t.textContent = 'the battery: topped up each year from the next bigger barrel';
    el('path', { d: 'M300,96 C270,70 220,70 196,96', fill: 'none', stroke: INK, 'stroke-width': 1.4, 'marker-end': `url(#ar${uid})` }, svg);
    const m = el('marker', { id: 'ar' + uid, viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 Z', fill: INK }, m);
  }
  // plate + spoon + drop
  el('ellipse', { cx: 190, cy: 318, rx: 150, ry: 34, fill: '#fbf8f0', stroke: INK, 'stroke-width': 2 }, svg);
  el('ellipse', { cx: 190, cy: 318, rx: 112, ry: 22, fill: 'none', stroke: '#d9cdb3', 'stroke-width': 1.2 }, svg);
  // spoon
  el('path', { d: 'M48,250 C90,246 150,254 196,258', fill: 'none', stroke: '#8b8b8b', 'stroke-width': 7, 'stroke-linecap': 'round' }, svg);
  el('path', { d: 'M48,250 C90,246 150,254 196,258', fill: 'none', stroke: INK, 'stroke-width': 1.2, opacity: 0.6 }, svg);
  el('ellipse', { cx: 222, cy: 260, rx: 32, ry: 13, fill: '#d6d6d2', stroke: INK, 'stroke-width': 1.8 }, svg);
  el('ellipse', { cx: 224, cy: 260, rx: 24, ry: 8, fill: v.liquid }, svg);
  el('ellipse', { cx: 216, cy: 257, rx: 9, ry: 2.5, fill: '#fff', opacity: 0.3 + v.visc * 0.4 }, svg);
  // falling stream: thin & broken when young, thick & continuous when old
  const sx = 252, sy = 264, len = 30 + v.visc * 18, wTop = 2 + v.visc * 4;
  if (v.visc > 0.35) {
    el('path', { d: `M${sx - wTop},${sy} C${sx - wTop * 0.6},${sy + len * 0.5} ${sx - 1.5},${sy + len * 0.8} ${sx - 1},${sy + len} L${sx + 1},${sy + len} C${sx + 1.5},${sy + len * 0.8} ${sx + wTop * 0.6},${sy + len * 0.5} ${sx + wTop},${sy} Z`, fill: v.liquid }, svg);
  } else {
    [0, 1, 2].forEach((k) => el('ellipse', { cx: sx, cy: sy + 8 + k * 14, rx: 2.2, ry: 3.2, fill: v.liquid }, svg));
  }
  // pool on the plate: flat & spread when young, domed & round when old
  const pr = lerp(38, 24, v.visc), ph = lerp(4, 9, v.visc);
  el('ellipse', { cx: sx, cy: 318, rx: pr, ry: ph + 4, fill: v.liquid }, svg);
  el('ellipse', { cx: sx - pr * 0.3, cy: 316 - ph * 0.3, rx: pr * 0.35, ry: 1.8 + v.visc * 1.5, fill: '#fff', opacity: 0.18 + v.visc * 0.4 }, svg);
  el('ellipse', { cx: sx, cy: 318, rx: pr, ry: ph + 4, fill: 'none', stroke: mix(v.liquid, '#a0522d', 0.4), 'stroke-width': 1.2 }, svg);

  // bottle: sphere on a square base
  const bx = 500, by = 200;
  const bg = el('g', { opacity: lerp(0.35, 1, v.bottle) }, svg);
  el('rect', { x: bx - 62, y: by + 64, width: 124, height: 40, rx: 3, fill: '#f2efe6', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': v.bottle < 0.5 ? '5 4' : 'none' }, bg);
  el('path', { d: `M${bx - 62},${by + 64} L${bx - 50},${by + 56} L${bx + 74},${by + 56} L${bx + 62},${by + 64}`, fill: '#e3ded0', stroke: INK, 'stroke-width': 1.6 }, bg);
  el('circle', { cx: bx, cy: by + 6, r: 58, fill: v.bottle > 0.5 ? v.liquid : '#f6ead2', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': v.bottle < 0.5 ? '5 4' : 'none' }, bg);
  el('ellipse', { cx: bx - 22, cy: by - 22, rx: 16, ry: 9, fill: '#fff', opacity: v.bottle > 0.5 ? 0.35 : 0, transform: `rotate(-35 ${bx - 22} ${by - 22})` }, bg);
  el('rect', { x: bx - 11, y: by - 76, width: 22, height: 28, fill: v.bottle > 0.5 ? v.liquid : '#f6ead2', stroke: INK, 'stroke-width': 2 }, bg);
  const cap = v.gold > 0.5 ? '#d4a52a' : '#efe3c4';
  el('rect', { x: bx - 15, y: by - 98, width: 30, height: 26, rx: 3, fill: v.bottle > 0.5 ? cap : 'none', stroke: INK, 'stroke-width': 2 }, bg);
  if (v.gold > 0.5) el('path', { d: `M${bx - 9},${by - 92} v14 M${bx - 2},${by - 92} v14`, stroke: '#fff3c4', 'stroke-width': 2 }, bg);
  if (!opts.mini) {
    const t = el('text', { x: bx, y: by + 130, 'text-anchor': 'middle', 'font-size': 13, 'font-family': 'Libre Franklin, sans-serif', fill: '#76604a' }, svg);
    t.textContent = v.bottle < 0.5 ? 'not yet bottled as Tradizionale' : v.gold > 0.5 ? 'Extravecchio: gold cap' : 'Affinato (cap colour illustrative)';
  }
}

export const DRAW: Record<Product['draw'], (svg: SVGSVGElement, p: Product, v: Vis, opts?: Opts) => void> = { cheese: drawCheese, ham: drawHam, balsamic: drawBalsamic };

/* DOP stamp in the corner of the drawing */
export function stamp(svg: SVGSVGElement, p: Product, m: number, x: number, y: number, s = 1) {
  const ok = m >= p.min;
  const g = el('g', { transform: `translate(${x},${y}) rotate(${ok ? -10 : -6}) scale(${s})`, opacity: ok ? 0.92 : 0.75 }, svg);
  const col = ok ? '#2f6b58' : '#b8321f';
  el('circle', { cx: 0, cy: 0, r: 34, fill: 'none', stroke: col, 'stroke-width': 3 }, g);
  el('circle', { cx: 0, cy: 0, r: 28, fill: 'none', stroke: col, 'stroke-width': 1 }, g);
  const t = el('text', { x: 0, y: ok ? 6 : 1, 'text-anchor': 'middle', 'font-size': ok ? 18 : 11, 'font-weight': 700, 'font-family': 'Libre Franklin, sans-serif', fill: col }, g);
  t.textContent = ok ? p.tag : 'NOT YET';
  if (!ok) { const t2 = el('text', { x: 0, y: 14, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, 'font-family': 'Libre Franklin, sans-serif', fill: col }, g); t2.textContent = p.tag; }
}

