// Rysunki kształtów makaronu: SVG generowane w kodzie, w stylu ryciny (kontur atramentem, gradienty,
// kreskowanie w cieniu, płaski cień druku). Każdy kształt to <symbol id="pa-sym-…"> w viewBox 0 0 200 150,
// używany na planszy, w karcie kształtu i na mapie. Wszystkie id mają przedrostek pa-, żeby nie kolidowały z aplikacją.
import type { ShapeId } from './shapes';

type K = 'd' | 'e' | 's'; // semola (durum), jajeczne (egg), szafranowe
type P = [number, number];

const INK = '#2a1c12';
const PAL: Record<K, { base: string; light: string; dark: string; deep: string; cav: string }> = {
  d: { base: '#e7bf6c', light: '#f9e8b6', dark: '#b88638', deep: '#7a5222', cav: '#5a3a16' }, // durum semolina
  e: { base: '#f0b437', light: '#fde08e', dark: '#c27f1d', deep: '#7c4a10', cav: '#5a3208' }, // egg
  s: { base: '#f3a524', light: '#fdd676', dark: '#c4730f', deep: '#7d4306', cav: '#5a2e05' }, // saffron
};

/* ---------- tiny helpers ---------- */
let UID = 0; const uid = (p: string) => `${p}${++UID}`;
function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f1 = (n: number) => Math.round(n * 10) / 10;
const pts2d = (pts: P[]) => 'M' + pts.map(p => f1(p[0]) + ',' + f1(p[1])).join('L');
const g = (x: number, y: number, rot: number, sc: number, inner: string) => `<g transform="translate(${x},${y}) rotate(${rot || 0}) scale(${sc || 1})">${inner}</g>`;
const SK = (w = 1.2) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const hatch = (d: string, mask = 'm-b') => `<path d="${d}" fill="url(#pa-hatch)" mask="url(#pa-${mask})" style="opacity:var(--pa-hatch,.5)"/>`;

/* ---------- shared defs: gradients, hatch, masks, shadow ---------- */
function defs() {
  let s = `<pattern id="pa-hatch" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="2.6" stroke="${INK}" stroke-width=".55"/></pattern>
  <linearGradient id="pa-mg-b" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <linearGradient id="pa-mg-br" x1="0" y1="0" x2="1" y2="1"><stop offset=".45" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="pa-m-b" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#pa-mg-b)"/></mask>
  <mask id="pa-m-br" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#pa-mg-br)"/></mask>
  <filter id="pa-drop" x="-15%" y="-15%" width="140%" height="140%"><feOffset in="SourceAlpha" dx="2.2" dy="2.8"/><feComponentTransfer><feFuncA type="linear" slope=".17"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <pattern id="pa-waves" width="26" height="12" patternUnits="userSpaceOnUse"><path d="M0,8 Q6.5,3 13,8 T26,8" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="1.1"/></pattern>`;
  for (const k of Object.keys(PAL) as K[]) {
    const c = PAL[k];
    s += `<linearGradient id="pa-tube-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.dark}"/><stop offset=".14" stop-color="${c.base}"/><stop offset=".3" stop-color="${c.light}"/><stop offset=".52" stop-color="${c.base}"/><stop offset=".84" stop-color="${c.dark}"/><stop offset="1" stop-color="${c.deep}"/></linearGradient>
    <linearGradient id="pa-flat-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.light}"/><stop offset=".55" stop-color="${c.base}"/><stop offset="1" stop-color="${c.dark}"/></linearGradient>
    <radialGradient id="pa-cup-${k}" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="${c.light}"/><stop offset=".55" stop-color="${c.base}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>
    <radialGradient id="pa-cav-${k}" cx=".62" cy=".66" r=".7"><stop offset="0" stop-color="${c.light}"/><stop offset=".5" stop-color="${c.base}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>
    <radialGradient id="pa-in-${k}" cx=".66" cy=".5" r=".75"><stop offset="0" stop-color="${c.dark}"/><stop offset=".6" stop-color="${c.deep}"/><stop offset="1" stop-color="${c.cav}"/></radialGradient>`;
  }
  return s;
}

/* ---------- primitives ---------- */
// round strand or flat ribbon along a polyline, drawn in chunks so crossings read correctly
function ribbon(pts: P[], w: number, k: K, o: { caps?: boolean; chunk?: number; flat?: boolean; dimFn?: (p: P) => number } = {}) {
  const c = PAL[k]; const chunk = o.chunk || 14; let s = '';
  const capR = (w + 2) / 2;
  if (o.caps !== false) s += `<circle cx="${f1(pts[0][0])}" cy="${f1(pts[0][1])}" r="${capR}" fill="${INK}"/><circle cx="${f1(pts[0][0])}" cy="${f1(pts[0][1])}" r="${w / 2}" fill="${c.base}"/>`;
  for (let i = 0; i < pts.length - 1; i += chunk) {
    const seg = pts.slice(i, Math.min(pts.length, i + chunk + 1));
    const dInk = pts2d(seg); const d = pts2d(pts.slice(Math.max(0, i - 1), Math.min(pts.length, i + chunk + 1)));
    const dim = o.dimFn ? o.dimFn(seg[Math.floor(seg.length / 2)]) : 0;
    s += `<path d="${dInk}" fill="none" stroke="${INK}" stroke-width="${w + 2}" stroke-linejoin="round"/>`;
    s += `<path d="${d}" fill="none" stroke="${dim ? c.dark : c.base}" stroke-width="${w}" stroke-linejoin="round"/>`;
    if (o.flat) {
      s += `<path d="${d}" fill="none" stroke="${c.light}" stroke-width="${f1(w * .5)}" stroke-linejoin="round" opacity="${dim ? .2 : .55}" transform="translate(${f1(-w * .1)},${f1(-w * .1)})"/>`;
    } else {
      s += `<path d="${d}" fill="none" stroke="${dim ? c.deep : c.dark}" stroke-width="${f1(w * .34)}" stroke-linejoin="round" transform="translate(${f1(w * .19)},${f1(w * .19)})" opacity=".85"/>`;
      if (!dim) s += `<path d="${d}" fill="none" stroke="${c.light}" stroke-width="${f1(w * .3)}" stroke-linejoin="round" transform="translate(${f1(-w * .17)},${f1(-w * .17)})"/>`;
    }
  }
  const e = pts[pts.length - 1];
  if (o.caps !== false) s += `<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="${w / 2 + .1}" fill="${c.base}" stroke="${INK}" stroke-width="1"/>`;
  return s;
}

// a tube seen from the side; axis along x, centred on 0,0
function tube(o: { L: number; r: number; k?: K; cut?: 'diag'; s?: number; er?: number; ridges?: number; rings?: number; seam?: boolean; wall?: number }) {
  const { L, r, k = 'd' } = o; const c = PAL[k];
  const s = o.cut === 'diag' ? (o.s ?? r * .95) : 0; const er = o.er ?? r * .4;
  const x0 = -L / 2, x1 = L / 2; let body: string, op: { rx: number; ry: number; rot: number };
  if (!s) {
    body = `M${x0},${-r}L${x1},${-r}A${er},${r} 0 0 1 ${x1},${r}L${x0},${r}A${er},${r} 0 0 1 ${x0},${-r}Z`;
    op = { rx: er, ry: r, rot: 0 };
  } else {
    const a = f1(Math.hypot(s, r)), rot = f1(Math.atan2(2 * r, -2 * s) * 180 / Math.PI);
    body = `M${x0 + s},${-r}L${x1 + s},${-r}A${a},${f1(er)} ${rot} 0 1 ${x1 - s},${r}L${x0 - s},${r}A${a},${f1(er)} ${rot} 0 1 ${x0 + s},${-r}Z`;
    op = { rx: a, ry: f1(er), rot };
  }
  const clip = uid('tc');
  let out = `<clipPath id="pa-${clip}"><path d="${body}"/></clipPath>`;
  out += `<path d="${body}" fill="url(#pa-tube-${k})" ${SK(1.3)}/>`;
  out += `<g clip-path="url(#pa-${clip})">`;
  out += hatch(`M${x0 - s - er},${r * .25}H${x1 + s + er}V${r}H${x0 - s - er}Z`);
  if (o.ridges) {
    const n = o.ridges;
    for (let i = 0; i < n; i++) {
      const th = (-80 + 160 * i / (n - 1)) * Math.PI / 180; const y = f1(r * Math.sin(th));
      const sh = s * (y / r);
      out += `<path d="M${f1(x0 - sh - 2)},${y}L${f1(x1 - sh + er + 2)},${y}" stroke="${c.deep}" stroke-width=".9" opacity=".55"/>`;
      out += `<path d="M${f1(x0 - sh - 2)},${f1(y - 1.1)}L${f1(x1 - sh + er + 2)},${f1(y - 1.1)}" stroke="${c.light}" stroke-width=".7" opacity=".7"/>`;
    }
  }
  if (o.rings) {
    for (let x = x0 + 4; x < x1 + s; x += o.rings) {
      out += `<path d="M${f1(x + s)},${-r}A${op.rx},${op.ry} ${op.rot} 0 1 ${f1(x - s)},${r}" fill="none" stroke="${c.deep}" stroke-width=".9" opacity=".6"/>`;
      out += `<path d="M${f1(x + s - 1.2)},${-r}A${op.rx},${op.ry} ${op.rot} 0 1 ${f1(x - s - 1.2)},${r}" fill="none" stroke="${c.light}" stroke-width=".7" opacity=".75"/>`;
    }
  }
  if (o.seam) {
    const d = `M${f1(x0 + s * .2 + 4)},${-r}C${f1(x0 + L * .35)},${f1(-r * .1)} ${f1(x0 + L * .5)},${f1(r * .5)} ${f1(x1 - s * .4)},${r}`;
    out += `<path d="${d}" fill="none" stroke="${c.light}" stroke-width="1.6" transform="translate(-1.2,0)"/><path d="${d}" fill="none" ${SK(1)}/>`;
  }
  out += `</g><path d="${body}" fill="none" ${SK(1.3)}/>`;
  // front opening
  out += `<g transform="translate(${x0},0) rotate(${op.rot})"><ellipse rx="${op.rx}" ry="${op.ry}" fill="url(#pa-flat-${k})" ${SK(1.2)}/>`;
  const t = o.wall ?? .8;
  out += `<ellipse rx="${f1(op.rx * t)}" ry="${f1(op.ry * t)}" fill="url(#pa-in-${k})" ${SK(.8)}/>`;
  if (o.ridges) { // notched rim
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; out += `<circle cx="${f1(Math.cos(a) * op.rx * .9)}" cy="${f1(Math.sin(a) * op.ry * .9)}" r=".55" fill="${c.deep}" opacity=".6"/>`; }
  }
  out += `</g>`;
  return out;
}

// helix (busiate, fusilli): axis along x
function helix(o: { len: number; R: number; pitch: number; w: number; k?: K; tilt?: number; phase?: number; squash?: number; middle?: string }) {
  const { len, R, pitch, w, k = 'd', tilt = .38 } = o; const turns = len / pitch;
  const N = Math.round(turns * 40); const P: [number, number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N * turns * Math.PI * 2;
    const z = Math.sin(t + (o.phase || 0)), y = Math.cos(t + (o.phase || 0));
    P.push([-len / 2 + pitch * t / (Math.PI * 2) + tilt * R * z, R * y * (o.squash || 1), z]);
  }
  // split into runs of back (z<0) and front (z>=0)
  const runs: [number, number, number][][] = []; let cur = [P[0]];
  for (let i = 1; i < P.length; i++) {
    if ((P[i][2] >= 0) !== (P[i - 1][2] >= 0)) { cur.push(P[i]); runs.push(cur); cur = [P[i]]; } else cur.push(P[i]);
  }
  runs.push(cur);
  const back = runs.filter(r => r[Math.floor(r.length / 2)][2] < 0), front = runs.filter(r => r[Math.floor(r.length / 2)][2] >= 0);
  let s = back.map(r => ribbon(r.map((p): P => [p[0], p[1]]), w, k, { caps: false, chunk: 60, dimFn: () => 1 })).join('');
  if (o.middle) s += o.middle;
  s += front.map(r => ribbon(r.map((p): P => [p[0], p[1]]), w, k, { caps: false, chunk: 60 })).join('');
  return s;
}

function stipple(seed: number, n: number, fn: (R: () => number) => P | null, color: string, rr = .55, op = .5) {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n; i++) { const p = fn(R); if (p) s += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(rr * (.6 + R() * .8))}" fill="${color}" opacity="${op}"/>`; }
  return s;
}
const flour = (seed: number, n: number, box: number[]) => stipple(seed, n, R => [box[0] + R() * box[2], box[1] + R() * box[3]], '#fffaf0', .7, .75);

/* ---------- the twenty specimens (viewBox 0 0 200 150) ---------- */
const DRAW: Record<ShapeId, () => string> = {
  spaghetti() {
    const A = [28, 128], B = [176, 24], C = [100, 78];
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]); const nx = -Math.sin(ang), ny = Math.cos(ang);
    let s = ''; const N = 15;
    for (let i = 0; i < N; i++) {
      const off = (i - (N - 1) / 2) * 1.9; const R = rng(i + 3);
      const p0 = [A[0] + nx * off * 1.45 + R() * 3, A[1] + ny * off * 1.45 + R() * 2];
      const pc = [C[0] + nx * off * .7, C[1] + ny * off * .7];
      const p1 = [B[0] + nx * off * 1.5 - R() * 3, B[1] + ny * off * 1.5];
      const P: P[] = []; for (let t = 0; t <= 1.0001; t += .05) P.push([(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * pc[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * pc[1] + t * t * p1[1]]);
      s += ribbon(P, 2.4, 'd', { chunk: 40 });
    }
    // twine
    const tw = '#8b5a2b';
    s += g(C[0], C[1], ang * 180 / Math.PI + 90, 1, `
      <path d="M-15,-5 C-6,-9 6,-9 15,-5" fill="none" stroke="${INK}" stroke-width="3.6"/><path d="M-15,-5 C-6,-9 6,-9 15,-5" fill="none" stroke="${tw}" stroke-width="2"/>
      <path d="M-15,0 C-6,-4 6,-4 15,0" fill="none" stroke="${INK}" stroke-width="3.6"/><path d="M-15,0 C-6,-4 6,-4 15,0" fill="none" stroke="${tw}" stroke-width="2"/>
      <path d="M-15,5 C-6,1 6,1 15,5" fill="none" stroke="${INK}" stroke-width="3.6"/><path d="M-15,5 C-6,1 6,1 15,5" fill="none" stroke="${tw}" stroke-width="2"/>
      <path d="M14,-3 C26,-16 30,-2 18,1 C30,4 28,16 15,4" fill="none" stroke="${INK}" stroke-width="3.4"/><path d="M14,-3 C26,-16 30,-2 18,1 C30,4 28,16 15,4" fill="none" stroke="${tw}" stroke-width="1.8"/>
      <path d="M17,1 C22,10 20,16 24,22 M17,1 C24,4 30,8 36,8" fill="none" stroke="${INK}" stroke-width="3"/><path d="M17,1 C22,10 20,16 24,22 M17,1 C24,4 30,8 36,8" fill="none" stroke="${tw}" stroke-width="1.5"/>`);
    // loose strands
    s += ribbon(([[20, 140], [70, 136], [120, 139], [160, 134]] as P[]).flatMap((p, i, a) => i < a.length - 1 ? lerpLine(p, a[i + 1], 6) : [p]), 2.4, 'd', { chunk: 40 });
    s += section(178, 126, 'circle', 'd');
    return s;
  },
  bucatini() {
    let s = ''; const N = 8; const A = [30, 122], B = [172, 30];
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]); const nx = -Math.sin(ang), ny = Math.cos(ang);
    const ends = [];
    for (let i = 0; i < N; i++) {
      const off = (i - (N - 1) / 2) * 4.9; const R = rng(i + 11);
      const p0: P = [A[0] + nx * off + R() * 4, A[1] + ny * off], p1: P = [B[0] + nx * off - R() * 4, B[1] + ny * off];
      s += ribbon(lerpLine(p0, p1, 24), 4, 'd', { chunk: 40, caps: false });
      ends.push(p0, p1);
    }
    for (const e of ends) s += `<circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="3" fill="url(#pa-flat-d)" ${SK(.9)}/><circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="1" fill="${PAL.d.cav}"/>`;
    // paper band
    s += g(101, 76, ang * 180 / Math.PI, 1, `<rect x="-11" y="-24" width="22" height="48" rx="1.5" fill="#fbf4e4" ${SK(1.2)}/><rect x="-8" y="-24" width="2" height="48" fill="#b8321f"/><rect x="6" y="-24" width="2" height="48" fill="#b8321f"/><path d="M-3,-14 L3,-14 M-3,-8 L3,-8" ${SK(.6)}/>`);
    s += section(178, 126, 'hole', 'd');
    return s;
  },
  linguine() {
    let s = ''; const N = 7;
    for (let i = 0; i < N; i++) {
      const R = rng(i + 21); const y0 = 30 + i * 12 + R() * 3; const sp = (i - 3) * 5;
      const p0: P = [22 + R() * 6, y0 + 22 + sp * .3], p1: P = [178 - R() * 8, y0 - 6 - sp * .4];
      const P = lerpLine(p0, p1, 20);
      s += ribbon(P, 4.6, 'd', { chunk: 40, flat: true, caps: false });
      for (const e of [p0, p1]) s += g(e[0], e[1], -9, 1, `<ellipse rx="1.3" ry="2.8" fill="url(#pa-flat-d)" ${SK(.8)}/>`);
    }
    s += section(178, 128, 'oval', 'd');
    return s;
  },
  pici() {
    const P: P[] = []; const R = rng(5);
    for (let t = 0; t <= Math.PI * 4.3; t += .06) {
      const rr = 18 + t * 3.6 + Math.sin(t * 7) * 1.2;
      P.push([100 + rr * Math.cos(t) * 1.3 + Math.sin(t * 3) * 1.5, 74 + rr * Math.sin(t) * .78]);
    }
    let s = ribbon(P, 7.5, 'd', { chunk: 10 });
    s += ribbon(lerpCurve([[22, 132], [60, 124], [104, 140], [150, 130], [184, 138]], 40), 7, 'd', { chunk: 10 });
    s += flour(9, 70, [26, 20, 150, 125]);
    return s;
  },
  tagliatelle() {
    let s = ''; const R = rng(42);
    for (let i = 0; i < 7; i++) {
      const cx = 96 + (R() - .5) * 10, cy = 72 + (R() - .5) * 8, rx = 34 + R() * 14, ry = 22 + R() * 9, rot = R() * 180, a0 = R() * 6;
      const P: P[] = []; for (let t = 0; t <= Math.PI * 2.15; t += .07) { const w = 1 + Math.sin(t * 3 + i) * .06; const x = Math.cos(t + a0) * rx * w, y = Math.sin(t + a0) * ry * w; const cr = Math.cos(rot * Math.PI / 180), sr = Math.sin(rot * Math.PI / 180); P.push([cx + x * cr - y * sr, cy + x * sr + y * cr]); }
      s += ribbon(P, 7.5, 'e', { chunk: 5, flat: true, caps: false, });
    }
    s += ribbon(lerpCurve([[120, 96], [150, 112], [170, 104], [190, 126]], 34), 8, 'e', { chunk: 7, flat: true, caps: false });
    s += flour(4, 60, [40, 30, 130, 95]);
    // 8 mm gauge mark
    s += `<g transform="translate(26,128)"><path d="M0,0H22M0,-4V4M22,-4V4" fill="none" ${SK(1)}/><text x="11" y="13" font-family="Libre Franklin, sans-serif" font-size="8.5" text-anchor="middle" fill="${INK}">8 mm</text></g>`;
    return s;
  },
  pappardelle() {
    let s = '';
    const lines: P[][] = [[[14, 52], [60, 34], [100, 62], [140, 40], [186, 58]], [[14, 82], [56, 66], [100, 92], [146, 70], [188, 90]], [[16, 116], [62, 98], [104, 124], [148, 104], [186, 122]]];
    lines.forEach((L) => { s += ribbon(lerpCurve(L, 120), 21, 'e', { chunk: 30, flat: true, caps: false }); });
    // crimped ends
    lines.forEach(L => { for (const e of [L[0], L[L.length - 1]]) { let z = `M${e[0]},${e[1] - 11.5}`; for (let k = 0; k <= 8; k++) z += `L${e[0] + (k % 2 ? 2.2 : -.5)},${f1(e[1] - 11.5 + k * 23 / 8)}`; s += `<path d="${z}" fill="none" ${SK(1)}/>`; } });
    s += flour(17, 50, [20, 30, 160, 100]);
    return s;
  },
  busiate() {
    const stem = `<path d="M-96,0L96,0" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/><path d="M-96,0L96,0" stroke="#bda56a" stroke-width="2.6" stroke-linecap="round"/><path d="M-96,-.5L96,-.5" stroke="#e6d6a0" stroke-width=".8"/><circle cx="-40" cy="0" r="2.6" fill="#a88f55" ${SK(.8)}/><circle cx="52" cy="0" r="2.6" fill="#a88f55" ${SK(.8)}/>`;
    let s = g(100, 52, -14, 1, helix({ len: 150, R: 11, pitch: 13.5, w: 4.4, k: 'd', middle: stem }));
    s += g(104, 112, -8, 1, helix({ len: 140, R: 10, pitch: 15, w: 4.4, k: 'd', phase: 1.2 }));
    return s;
  },
  penne() {
    let s = '';
    s += g(70, 58, -24, 1, tube({ L: 62, r: 9, cut: 'diag', s: 11, ridges: 9 }));
    s += g(124, 84, 16, 1, tube({ L: 62, r: 9, cut: 'diag', s: 11, ridges: 9 }));
    s += g(76, 116, 6, 1, tube({ L: 62, r: 9, cut: 'diag', s: 11 }));
    return s;
  },
  rigatoni() {
    let s = '';
    s += g(64, 52, -12, 1, tube({ L: 52, r: 12.5, ridges: 13 }));
    s += g(134, 70, 28, 1, tube({ L: 52, r: 12.5, ridges: 13 }));
    s += g(82, 108, 4, 1, tube({ L: 52, r: 12.5, ridges: 13 }));
    return s;
  },
  paccheri() {
    let s = '';
    s += g(70, 62, -10, 1, tube({ L: 50, r: 21, er: 8, wall: .88 }));
    s += g(136, 94, 20, 1, tube({ L: 50, r: 21, er: 8, wall: .88 }));
    return s;
  },
  garganelli() {
    let s = '';
    s += g(72, 60, -20, 1, tube({ L: 52, r: 9.5, cut: 'diag', s: 14, rings: 3.4, seam: true, k: 'e' }));
    s += g(126, 98, 14, 1, tube({ L: 52, r: 9.5, cut: 'diag', s: 14, rings: 3.4, seam: true, k: 'e' }));
    // the comb (pettine)
    let comb = `<rect x="-36" y="-5" width="72" height="10" rx="1.5" fill="#c79a5e" ${SK(1.1)}/>`;
    for (let x = -34; x <= 34; x += 2.4) comb += `<path d="M${f1(x)},-4.5V4.5" stroke="${INK}" stroke-width=".5" opacity=".7"/>`;
    s = g(56, 128, -4, 1, comb) + s;
    return s;
  },
  fusilli() {
    let s = '';
    s += g(66, 52, -28, 1, helix({ len: 58, R: 9.5, pitch: 10, w: 9.5, k: 'd' }));
    s += g(132, 70, 18, 1, helix({ len: 58, R: 9.5, pitch: 10, w: 9.5, k: 'd', phase: 2 }));
    s += g(84, 112, 4, 1, helix({ len: 58, R: 9.5, pitch: 10, w: 9.5, k: 'd', phase: 4 }));
    return s;
  },
  trofie() {
    let s = ''; const R = rng(77);
    const spots = [[52, 42, -30], [112, 34, 12], [158, 58, -54], [70, 86, 20], [126, 92, -16], [46, 124, 8], [104, 128, -36], [162, 116, 30]];
    for (const [x, y, r] of spots) s += g(x, y, r, 1, trofia(R));
    return s;
  },
  orecchiette() {
    let s = '';
    s += g(60, 54, -8, 1, orecchietta(1, .78));
    s += g(140, 52, 14, 1, orecchietta(2, .62));
    s += g(98, 104, 0, 1.08, orecchietta(3, .86));
    s += g(160, 116, -20, .9, orecchietta(4, .5, true));
    s += g(36, 118, 10, .85, orecchietta(5, .7));
    return s;
  },
  conchiglie() {
    let s = '';
    s += g(66, 56, -14, 1.15, shell(1));
    s += g(140, 66, 18, 1.1, shell(2));
    s += g(96, 112, 2, 1.2, shell(3));
    return s;
  },
  malloreddus() {
    let s = ''; const spots = [[48, 40, -20], [96, 34, 10], [148, 44, -30], [60, 82, 26], [112, 78, -8], [160, 92, 40], [44, 122, -6], [96, 122, 18], [148, 130, -24]];
    spots.forEach(([x, y, r], i) => s += g(x, y, r, 1.25, malloreddu(i)));
    // su ciuliri: basket weave hint
    return s;
  },
  farfalle() {
    let s = '';
    s += g(64, 54, -14, 1, farfalla(1));
    s += g(140, 62, 20, .95, farfalla(2));
    s += g(98, 112, 4, 1.05, farfalla(3));
    return s;
  },
  corzetti() {
    let s = '';
    s += g(136, 108, 0, 1, corzetto('edge'));
    s += g(64, 62, 0, 1, corzetto('cross'));
    s += g(138, 50, 0, 1, corzetto('rose'));
    return s;
  },
  tortellini() {
    let s = ''; const spots = [[56, 48, -10, 1.05], [118, 40, 14, 1], [164, 76, -18, .95], [88, 96, 4, 1.2], [146, 122, -6, 1], [44, 126, 18, .95]];
    spots.forEach(([x, y, r, sc], i) => s += g(x, y, r, sc, tortellino(i)));
    return s;
  },
  agnolotti() {
    let s = '';
    s += g(84, 50, -6, 1.15, plinStrip(3));
    s += g(118, 104, 8, 1.15, plinStrip(2));
    s += g(40, 112, -18, 1.15, plinStrip(1));
    s += g(172, 52, 28, 1.15, plinStrip(1));
    return s;
  },
};

/* ---------- shape parts ---------- */
function lerpLine(a: P, b: P, n: number) { const P: P[] = []; for (let i = 0; i <= n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return P; }
function lerpCurve(K: P[], n: number) { // Catmull-Rom through keys
  const P: P[] = []; for (let i = 0; i < K.length - 1; i++) {
    const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)];
    const m = Math.round(n / (K.length - 1));
    for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t;
      P.push(<P>([0, 1] as const).map((d) => .5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); }
  }
  P.push(K[K.length - 1]); return P;
}
function section(x: number, y: number, kind: 'circle' | 'hole' | 'oval', k: K) { // cross-section glyph, like a specimen-plate inset
  let inner = '';
  if (kind === 'circle') inner = `<circle r="3.2" fill="url(#pa-cup-${k})" ${SK(1)}/>`;
  if (kind === 'hole') inner = `<circle r="4.2" fill="url(#pa-cup-${k})" ${SK(1)}/><circle r="1.4" fill="${PAL[k].cav}"/>`;
  if (kind === 'oval') inner = `<ellipse rx="4.6" ry="2.4" fill="url(#pa-cup-${k})" ${SK(1)}/>`;
  return `<g transform="translate(${x},${y})"><circle r="10" fill="none" stroke="${INK}" stroke-width=".7" stroke-dasharray="1.5 1.8"/>${inner}</g>`;
}
function trofia(R: () => number) {
  const L = 30 + R() * 6, h = 4.8; const id = uid('tr');
  const d = `M${-L / 2},0C${-L / 4},${-h * 1.5} ${L / 4},${-h * 1.5} ${L / 2},0C${L / 4},${h * 1.5} ${-L / 4},${h * 1.5} ${-L / 2},0Z`;
  let s = `<clipPath id="pa-${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#pa-tube-d)" ${SK(1.1)}/><g clip-path="url(#pa-${id})">`;
  for (let x = -L / 2 + 3; x < L / 2; x += 4.2) {
    const c = `M${f1(x - 4)},${-h * 1.2}C${f1(x + 2)},-2 ${f1(x - 2)},2 ${f1(x + 4)},${h * 1.2}`;
    s += `<path d="${c}" fill="none" stroke="${PAL.d.deep}" stroke-width="1" opacity=".7"/><path d="${c}" fill="none" stroke="${PAL.d.light}" stroke-width=".8" transform="translate(-1.3,0)"/>`;
  }
  s += hatch(`M${-L / 2},1H${L / 2}V${h * 1.5}H${-L / 2}Z`);
  return s + `</g><path d="${d}" fill="none" ${SK(1.1)}/>`;
}
function orecchietta(seed: number, tilt: number, flipped?: boolean) {
  const rx = 22, ry = 22 * tilt; const k: K = 'd';
  if (flipped) { // the rough dome, seen from the back
    let s = `<ellipse rx="${rx}" ry="${ry}" fill="url(#pa-cup-${k})" ${SK(1.3)}/>`;
    s += stipple(seed * 7, 90, R => { const a = R() * 6.283, q = Math.sqrt(R()) * .92; return [Math.cos(a) * rx * q, Math.sin(a) * ry * q]; }, PAL[k].deep, .6, .45);
    s += hatch(`M${-rx},0A${rx},${ry} 0 0 0 ${rx},0Z`, 'm-br');
    return s;
  }
  let s = `<ellipse rx="${rx}" ry="${ry}" fill="url(#pa-flat-${k})" ${SK(1.3)}/>`;
  s += stipple(seed * 13, 46, R => { const a = R() * 6.283, q = .78 + R() * .2; return [Math.cos(a) * rx * q, Math.sin(a) * ry * q]; }, PAL[k].deep, .5, .45);
  s += `<ellipse cx="1.2" cy="${f1(1.4 * tilt)}" rx="${rx * .7}" ry="${f1(ry * .68)}" fill="url(#pa-cav-${k})" stroke="${PAL[k].dark}" stroke-width="1"/>`;
  s += `<path d="M${-rx * .62},${f1(-ry * .2)}A${rx * .7},${f1(ry * .68)} 0 0 1 ${rx * .5},${f1(-ry * .5)}" fill="none" stroke="${PAL[k].deep}" stroke-width="1.6" opacity=".55"/>`;
  s += `<path d="M${-rx * .92},${f1(-ry * .2)}A${rx},${ry} 0 0 1 ${rx * .2},${-ry * .98}" fill="none" stroke="${PAL[k].light}" stroke-width="1.6" opacity=".9"/>`;
  return s;
}
function shell(_seed: number) {
  const k: K = 'd', c = PAL[k];
  const outer = 'M-26,2C-26,-16 14,-22 26,-6C30,4 18,16 0,16C-16,16 -26,12 -26,2Z';
  const top: P[] = [[-26, 2], [-26, -16], [14, -22], [26, -6]]; const lip: P[] = [[-18, 4], [-10, -6], [12, -8], [22, -2]];
  const bz = (Q: P[], t: number): P => <P>([0, 1] as const).map((d) => (1 - t) ** 3 * Q[0][d] + 3 * (1 - t) ** 2 * t * Q[1][d] + 3 * (1 - t) * t * t * Q[2][d] + t ** 3 * Q[3][d]);
  const id = uid('sh');
  let s = `<clipPath id="pa-${id}"><path d="${outer}"/></clipPath><path d="${outer}" fill="url(#pa-cup-${k})" ${SK(1.3)}/><g clip-path="url(#pa-${id})">`;
  for (let f = .12; f < .95; f += .105) {
    const P: P[] = []; for (let t = 0; t <= 1.001; t += .05) { const a = bz(top, t), b = bz(lip, t); P.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
    s += `<path d="${pts2d(P)}" fill="none" stroke="${c.deep}" stroke-width=".9" opacity=".6"/><path d="${pts2d(P)}" fill="none" stroke="${c.light}" stroke-width=".7" transform="translate(0,-1.1)"/>`;
  }
  s += hatch('M-30,4H30V20H-30Z');
  s += `</g><path d="M-18,4C-10,-6 12,-8 22,-2C14,8 -6,12 -18,4Z" fill="url(#pa-in-${k})" ${SK(1.1)}/>`;
  s += `<path d="M-18,4C-6,11 12,8 22,-2" fill="none" stroke="${c.light}" stroke-width="2.6"/><path d="M-18,4C-6,11 12,8 22,-2" fill="none" ${SK(.8)}/>`;
  s += `<path d="M-16,3.5C-9,-4.5 11,-6.5 20,-2" fill="none" stroke="${c.light}" stroke-width="1.4" opacity=".9"/>`;
  return s;
}
function malloreddu(_i: number) {
  const k: K = 's', c = PAL[k]; const id = uid('ml');
  const d = 'M-15,0C-13,-9 9,-10 15,-1C11,6 -9,7.5 -15,0Z';
  let s = `<clipPath id="pa-${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#pa-tube-${k})" ${SK(1.1)}/><g clip-path="url(#pa-${id})">`;
  for (let x = -12; x < 14; x += 2.5) s += `<path d="M${f1(x - 1)},-10Q${f1(x + 2.2)},-1 ${f1(x - .6)},8" fill="none" stroke="${c.deep}" stroke-width=".8" opacity=".6"/><path d="M${f1(x - 2)},-10Q${f1(x + 1.2)},-1 ${f1(x - 1.6)},8" fill="none" stroke="${c.light}" stroke-width=".6" opacity=".8"/>`;
  s += hatch('M-16,1H16V9H-16Z');
  s += `</g><path d="M-11,2.6C-4,6 6,5 12,.5" fill="none" stroke="${c.cav}" stroke-width="2"/><path d="M-11,2.6C-4,6 6,5 12,.5" fill="none" stroke="${c.light}" stroke-width=".7" transform="translate(0,1.4)"/>`;
  return s;
}
function farfalla(seed: number) {
  const k: K = 'd', c = PAL[k]; const R = rng(seed * 31);
  const wing = (side: number) => {
    const sx = side; let d = `M${3 * sx},-5C${12 * sx},-16 ${26 * sx},-22 ${34 * sx},-20`;
    for (let j = 0; j <= 10; j++) d += `L${f1((34 + (j % 2 ? 2.6 : 0)) * sx)},${f1(-20 + j * 4)}`;
    d += `C${26 * sx},22 ${12 * sx},16 ${3 * sx},5Z`; return d;
  };
  let s = '';
  for (const sx of [-1, 1]) {
    const d = wing(sx); const id = uid('fw');
    s += `<clipPath id="pa-${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#pa-flat-${k})" ${SK(1.2)}/><g clip-path="url(#pa-${id})">`;
    for (const yy of [-13, -6, 0, 6, 13]) s += `<path d="M${3 * sx},${yy * .2}C${14 * sx},${yy * .9} ${24 * sx},${yy * 1.2} ${36 * sx},${yy * 1.35}" fill="none" stroke="${c.dark}" stroke-width="1" opacity=".6"/><path d="M${3 * sx},${yy * .2 - 1}C${14 * sx},${yy * .9 - 1} ${24 * sx},${yy * 1.2 - 1} ${36 * sx},${yy * 1.35 - 1}" fill="none" stroke="${c.light}" stroke-width=".8"/>`;
    s += `<path d="M${30 * sx},-22V22" stroke="${c.dark}" stroke-width="5" opacity=".35"/>`;
    s += hatch(`M0,4H${38 * sx}V24H0Z`);
    s += `</g>`;
  }
  s += `<path d="M-5,-7C-2,-4 2,-4 5,-7L5,7C2,4 -2,4 -5,7Z" fill="url(#pa-tube-${k})" ${SK(1.2)}/><path d="M-2,-5V5M1.5,-5V5" stroke="${c.deep}" stroke-width=".8"/>`;
  return s;
}
function corzetto(kind: 'edge' | 'cross' | 'rose') {
  const k: K = 'd', c = PAL[k];
  if (kind === 'edge') {
    return `<ellipse cx="0" cy="4" rx="30" ry="10" fill="${c.dark}" ${SK(1.2)}/><path d="M-30,4V0M30,4V0" ${SK(1.2)}/><ellipse rx="30" ry="10" fill="url(#pa-flat-${k})" ${SK(1.2)}/><ellipse rx="26" ry="8.3" fill="none" stroke="${c.dark}" stroke-width=".8" stroke-dasharray="1 1.6"/>
      <g transform="scale(1,.33)"><path d="M-12,-14 C-4,-26 4,-26 12,-14 C4,-6 -4,-6 -12,-14Z M0,-6V16" fill="none" stroke="${c.deep}" stroke-width="2.2" opacity=".55"/><circle cx="-9" cy="4" r="5" fill="none" stroke="${c.deep}" stroke-width="2" opacity=".5"/><circle cx="9" cy="4" r="5" fill="none" stroke="${c.deep}" stroke-width="2" opacity=".5"/></g>`;
  }
  let s = `<circle r="30" fill="url(#pa-cup-${k})" ${SK(1.3)}/><circle r="27.5" fill="none" stroke="${c.dark}" stroke-width=".9"/>`;
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; s += `<circle cx="${f1(Math.cos(a) * 25)}" cy="${f1(Math.sin(a) * 25)}" r="1" fill="${c.light}" stroke="${c.dark}" stroke-width=".5"/>`; }
  const emb = (d: string) => `<path d="${d}" fill="${c.deep}" opacity=".55" transform="translate(.9,1.1)"/><path d="${d}" fill="${c.light}" transform="translate(-.6,-.7)"/><path d="${d}" fill="${c.base}"/>`;
  if (kind === 'cross') {
    const shield = 'M-14,-17H14V2C14,12 6,17 0,20C-6,17 -14,12 -14,2Z';
    s += `<path d="${shield}" fill="${c.deep}" opacity=".5" transform="translate(.9,1.1)"/><path d="${shield}" fill="${c.light}" transform="translate(-.6,-.7)"/><path d="${shield}" fill="${c.base}" stroke="${c.dark}" stroke-width=".6"/>`;
    s += emb('M-3,-15H3V-4H12V2H3V18H-3V2H-12V-4H-3Z');
    s += `<path d="M-14,-17H14V2C14,12 6,17 0,20C-6,17 -14,12 -14,2Z" fill="url(#pa-hatch)" mask="url(#pa-m-br)" style="opacity:var(--pa-hatch,.5)"/>`;
  } else {
    for (let i = 0; i < 8; i++) s += `<g transform="rotate(${i * 45})">${emb('M0,-3C5,-9 5,-17 0,-20C-5,-17 -5,-9 0,-3Z')}</g>`;
    s += emb('M-4,0A4,4 0 1 0 4,0A4,4 0 1 0 -4,0Z');
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; s += `<circle cx="${f1(Math.cos(a) * 15)}" cy="${f1(Math.sin(a) * 15)}" r="1.4" fill="${c.deep}" opacity=".5"/>`; }
  }
  return s;
}
function tortellino(_i: number) {
  const k: K = 'e', c = PAL[k];
  // the folded tip rises behind the ring
  let s = `<path d="M-10,-7Q-2,-25 3,-23Q6,-16 10,-7Z" fill="url(#pa-flat-${k})" ${SK(1.2)}/><path d="M-4,-10Q0,-18 2,-21" fill="none" stroke="${c.dark}" stroke-width=".9"/>`;
  // plump ring
  const body = 'M-21,3C-21,-9 -11,-12 0,-12C11,-12 21,-9 21,3C21,13 11,19 0,19C-11,19 -21,13 -21,3Z';
  s += `<path d="${body}" fill="url(#pa-cup-${k})" ${SK(1.3)}/>`;
  s += hatch(body, 'm-br');
  // the hole and the folded rim around it
  s += `<ellipse cx="0" cy="-2.5" rx="7.5" ry="4.6" fill="url(#pa-in-${k})" ${SK(1)}/>`;
  s += `<path d="M-13,-1C-12,-10 12,-10 13,-1" fill="none" stroke="${c.dark}" stroke-width="1" opacity=".7"/><path d="M-12.5,-2.2C-11,-10.5 11,-10.5 12.5,-2.2" fill="none" stroke="${c.light}" stroke-width="1.2"/>`;
  // where the two tips are pressed together, under the hole
  s += `<path d="M-2,2.5C-3,8 -8,12 -14,12.5M2,2.5C3,8 8,12 14,12.5" fill="none" stroke="${c.deep}" stroke-width="1" opacity=".7"/>`;
  s += `<ellipse cx="-9" cy="7" rx="5" ry="2.6" fill="${c.light}" opacity=".6" transform="rotate(-20 -9 7)"/>`;
  return s;
}
function plinStrip(n: number) {
  const k: K = 'e', c = PAL[k]; const W = n * 24; const x0 = -W / 2;
  let top = `M${x0},-9`; for (let i = 0; i < n; i++) top += `Q${x0 + i * 24 + 12},-14 ${x0 + (i + 1) * 24},-9`;
  let d = top;
  for (let j = 1; j <= 8; j++) d += `L${x0 + W + (j % 2 ? 2 : 0)},${f1(-9 + j * 19 / 8)}`;
  for (let j = 1; j <= n * 10; j++) d += `L${f1(x0 + W - j * W / (n * 10))},${10 + (j % 2 ? 2 : 0)}`;
  for (let j = 1; j <= 8; j++) d += `L${x0 - (j % 2 ? 2 : 0)},${f1(10 - j * 19 / 8)}`;
  d += 'Z';
  let s = `<path d="${d}" fill="url(#pa-flat-${k})" ${SK(1.2)}/>`;
  for (let i = 0; i < n; i++) {
    const cx = x0 + i * 24 + 12;
    s += `<ellipse cx="${cx}" cy="0" rx="9.5" ry="7.5" fill="url(#pa-cup-${k})" stroke="${c.dark}" stroke-width=".9"/>`;
    s += `<ellipse cx="${cx - 3}" cy="-2.6" rx="3.6" ry="2" fill="${c.light}" opacity=".7"/>`;
    s += hatch(`M${cx - 9.5},0A9.5,7.5 0 0 0 ${cx + 9.5},0Z`);
  }
  for (let i = 1; i < n; i++) { const x = x0 + i * 24; s += `<path d="M${x - 1.6},-9Q${x},-3 ${x - 1},3M${x + 1.6},-9Q${x + .6},-2 ${x + 1.4},4M${x - 3},-10.5Q${x},-8 ${x + 3},-10.5" fill="none" stroke="${c.deep}" stroke-width=".9"/>`; }
  s += `<path d="M${x0 + 2},7.5H${x0 + W - 2}" stroke="${c.dark}" stroke-width=".8" stroke-dasharray="2 1.6" opacity=".7"/>`;
  return s;
}


/** Wspólne definicje (gradienty, kreskowanie, cień) i symbole wszystkich kształtów. */
export function atlasDefs(ids: readonly ShapeId[]) {
  let s = defs();
  for (const id of ids) s += `<symbol id="pa-sym-${id}" viewBox="0 0 200 150" overflow="visible"><g filter="url(#pa-drop)">${DRAW[id]()}</g></symbol>`;
  return s;
}
