// Rysowanie pizzy (SVG) i postaci 8-bit. Kod z prototypu prototypes/strange-pizza-menu.html.
import type { Draw, Pizza } from './data';

type Rand = () => number;
const INK = '#2a1c12';
function rng(seed: string): Rand { let a = 0; for (const c of seed) a = (a * 31 + c.charCodeAt(0)) >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const CX = 180, CY = 180, R = 150, SR = 132;
function blob(x: number, y: number, r: number, jit: number, rand: Rand, n = 8) {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rand() * .3; const rr = r * (1 - jit / 2 + rand() * jit); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  let d = '';
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (i === 0) { const l = pts[n - 1]; d += `M${((l[0] + p[0]) / 2).toFixed(1)},${((l[1] + p[1]) / 2).toFixed(1)}`; }
    d += `Q${p[0].toFixed(1)},${p[1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)}`; }
  return d + 'Z';
}
function scatter(n: number, rMax: number, minD: number, rand: Rand) {
  const out: [number, number][] = []; let tries = 0;
  while (out.length < n && tries < n * 200) { tries++;
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * rMax, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
    if (out.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 > minD * minD)) out.push([x, y]); }
  return out;
}
const T: Record<string, (x: number, y: number, rand: Rand, col?: string) => string> = {
  mozz: (x, y, rand, col = '#fff6e2') => `<path d="${blob(x, y, 13 + rand() * 7, .5, rand)}" fill="${col}" stroke="${INK}" stroke-width="1.2"/><ellipse cx="${x - 3}" cy="${y - 3}" rx="4" ry="2" fill="#fff" opacity=".8"/>`,
  wurstel: (x, y, rand) => `<g transform="rotate(${rand() * 360} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="12" ry="11" fill="#cf7a62" stroke="${INK}" stroke-width="1.4"/><ellipse cx="${x}" cy="${y}" rx="8" ry="7.5" fill="#eaa58c"/><path d="M${x - 4} ${y - 2}h3M${x + 1} ${y + 3}h3M${x - 1} ${y - 5}h2" stroke="#b9604a" stroke-width="1.2"/></g>`,
  fry: (x, y, rand) => { const L = 26 + rand() * 12; return `<g transform="rotate(${rand() * 180} ${x} ${y})"><rect x="${x - L / 2}" y="${y - 3.5}" width="${L}" height="7" rx="1.5" fill="#f2c14e" stroke="${INK}" stroke-width="1.2"/><path d="M${x - L / 2 + 2} ${y - 1}h${L * .6}" stroke="#fbe39a" stroke-width="1.5"/><rect x="${x + L / 2 - 4}" y="${y - 3.5}" width="4" height="7" fill="#c98d2a"/></g>`; },
  tuna: (x, y, rand) => `<path d="${blob(x, y, 8 + rand() * 4, .7, rand, 7)}" fill="#c9a27e" stroke="${INK}" stroke-width="1"/><path d="M${x - 5} ${y - 1}l9 -2M${x - 4} ${y + 3}l8 -1" stroke="#8f6a4a" stroke-width="1"/>`,
  onion: (x, y, rand) => { const r = 10 + rand() * 6; return `<g transform="rotate(${rand() * 180} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .75}" fill="none" stroke="${INK}" stroke-width="5.5"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .75}" fill="none" stroke="#a24f8a" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="${r - 3}" ry="${r * .75 - 3}" fill="none" stroke="#f1d9e6" stroke-width="1.2"/></g>`; },
  salame: (x, y, rand) => { let s = `<circle cx="${x}" cy="${y}" r="16" fill="#a92f24" stroke="${INK}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="13" fill="#c23c2c"/>`;
    for (let i = 0; i < 7; i++) { const a = rand() * 6.28, r = rand() * 10; s += `<ellipse cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" rx="1.8" ry="1.3" fill="#f3d2b8"/>`; }
    return s + `<path d="M${x - 9} ${y - 9}a13 13 0 0 1 10 -4" stroke="#e06a50" stroke-width="2" fill="none"/>`; },
  chili: (x, y, rand) => `<rect x="${x}" y="${y}" width="3" height="2" fill="#7a1a0c" transform="rotate(${rand() * 90} ${x} ${y})"/>`,
  pepper: (x, y, rand) => { const c = ['#e8b21a', '#d64124', '#4f8a2a'][Math.floor(rand() * 3)], a = rand() * 360;
    const d = `M${x - 14} ${y}q14 -12 28 0`; return `<g transform="rotate(${a} ${x} ${y})"><path d="${d}" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${x - 8} ${y - 5}q8 -5 16 0" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" fill="none"/></g>`; },
  anchovy: (x, y, rand) => `<g transform="rotate(${rand() * 360} ${x} ${y})"><path d="M${x - 24} ${y}q24 -9 48 0q-24 7 -48 0z" fill="#7d5a4a" stroke="${INK}" stroke-width="1.2"/><path d="M${x - 18} ${y - 1}q18 -4 36 0" stroke="#d9d4cc" stroke-width="1.4" fill="none"/></g>`,
  caper: (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#6d7d3a" stroke="${INK}" stroke-width=".9"/><circle cx="${x - 1}" cy="${y - 1}" r="1" fill="#a8b46a"/>`,
  oregano: (x, y, rand) => `<rect x="${x}" y="${y}" width="2.4" height="1.6" fill="#4a5d1a" transform="rotate(${rand() * 90} ${x} ${y})"/>`,
  kebab: (x, y, rand) => { const L = 18 + rand() * 10; return `<g transform="rotate(${rand() * 360} ${x} ${y})"><path d="M${x - L / 2} ${y - 4}l${L} -1l-1 9l${-L + 2} 1z" fill="#9a5a32" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M${x - L / 2 + 3} ${y - 1}h${L - 6}M${x - L / 2 + 4} ${y + 2.5}h${L - 9}" stroke="#5e3218" stroke-width="1.2"/></g>`; },
  drizzle: (x, y, rand) => { let d1 = `M${CX - 110} ${CY - 70}`, d2 = `M${CX - 105} ${CY - 20}`;
    for (let i = 0; i < 9; i++) { d1 += `q12 ${i % 2 ? 26 : -26} 24 ${i % 2 ? 4 : 10}`; d2 += `q11 ${i % 2 ? -22 : 22} 22 ${i % 2 ? 9 : 4}`; }
    return `<path d="${d1}" stroke="${INK}" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="${d1}" stroke="#fff3c4" stroke-width="4" fill="none" stroke-linecap="round"/><path d="${d2}" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round" transform="translate(0 70)"/><path d="${d2}" stroke="#f08a6c" stroke-width="3.5" fill="none" stroke-linecap="round" transform="translate(0 70)"/>`; },
  potato: (x, y, rand) => { const r = 17 + rand() * 5; return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .82}" fill="#f1d48a" stroke="${INK}" stroke-width="1.2" transform="rotate(${rand() * 180} ${x} ${y})"/><ellipse cx="${x}" cy="${y}" rx="${r - 3}" ry="${r * .82 - 3}" fill="none" stroke="#c98d3a" stroke-width="2.5" stroke-dasharray="6 5" transform="rotate(${rand() * 180} ${x} ${y})"/><ellipse cx="${x - 4}" cy="${y - 3}" rx="5" ry="2.5" fill="#fbecc0"/>`; },
  rosemary: (x, y, rand) => { const a = rand() * 360; let s = `<g transform="rotate(${a} ${x} ${y})">`; for (let i = 0; i < 3; i++) s += `<path d="M${x - 6 + i * 4} ${y - 5 + i * 2}l7 2" stroke="#2f4a1e" stroke-width="2.4" stroke-linecap="round"/>`; return s + '</g>'; },
  ham: (x, y, rand) => { const a = rand() * 360; const d = `M${x - 26} ${y}c8 -12 16 8 26 -2s18 8 26 0l2 14c-8 8 -18 -8 -28 2s-18 -8 -26 2z`; return `<path d="${d}" fill="#e7a3a0" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" transform="rotate(${a} ${x} ${y})"/><path d="M${x - 24} ${y + 10}c8 -8 18 6 28 -2" stroke="#fff3ee" stroke-width="2.5" fill="none" transform="rotate(${a} ${x} ${y})"/>`; },
  egg: () => `<path d="${blob(CX + 4, CY - 2, 46, .3, rng('egg'), 9)}" fill="#fffaf0" stroke="${INK}" stroke-width="1.6"/><circle cx="${CX + 2}" cy="${CY}" r="17" fill="#f2a81e" stroke="${INK}" stroke-width="1.6"/><circle cx="${CX - 4}" cy="${CY - 6}" r="5" fill="#fde39a"/>`,
  leaf: (x, y, rand) => { const a = rand() * 360, L = 14 + rand() * 8; return `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - L} ${y}q${L} -${L * .6} ${L * 2} 0q-${L} ${L * .55} -${L * 2} 0z" fill="#3d6b2a" stroke="${INK}" stroke-width="1.1"/><path d="M${x - L + 3} ${y}h${L * 2 - 6}" stroke="#7da55a" stroke-width="1.2"/></g>`; },
  sausage: (x, y, rand) => `<path d="${blob(x, y, 7 + rand() * 3, .6, rand, 7)}" fill="#a8664a" stroke="${INK}" stroke-width="1.1"/><circle cx="${x + 2}" cy="${y - 2}" r="1.2" fill="#e6c8a0"/><circle cx="${x - 2}" cy="${y + 2}" r="1" fill="#6f3e28"/>`,
  pear: (x, y, rand) => { const a = rand() * 360; const d = `M${x} ${y - 22}C${x + 9} ${y - 22} ${x + 13} ${y - 6} ${x + 11} ${y + 2}C${x + 18} ${y + 10} ${x + 14} ${y + 24} ${x} ${y + 24}C${x - 14} ${y + 24} ${x - 18} ${y + 10} ${x - 11} ${y + 2}C${x - 13} ${y - 6} ${x - 9} ${y - 22} ${x} ${y - 22}Z`;
    return `<g transform="rotate(${a} ${x} ${y})"><path d="${d}" fill="#f4ebbf" stroke="#b5a23a" stroke-width="4"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="1"/><path d="M${x} ${y - 16}v26" stroke="#e2d38c" stroke-width="2"/><path d="M${x} ${y - 22}l-2 -7" stroke="#5a3a1e" stroke-width="2" stroke-linecap="round"/></g>`; },
  gorgo: (x, y, rand) => { let s = `<path d="${blob(x, y, 9 + rand() * 4, .6, rand, 7)}" fill="#f4ebd0" stroke="${INK}" stroke-width="1"/>`;
    for (let i = 0; i < 4; i++) s += `<path d="M${(x - 5 + rand() * 6).toFixed(1)} ${(y - 5 + rand() * 8).toFixed(1)}l${(rand() * 5).toFixed(1)} ${(rand() * 3).toFixed(1)}" stroke="#4f7a7a" stroke-width="1.6" stroke-linecap="round"/>`; return s; },
  walnut: (x, y, rand) => `<path d="${blob(x, y, 7, .4, rand, 6)}" fill="#8a5a2c" stroke="${INK}" stroke-width="1.1"/><path d="M${x} ${y - 6}v12M${x - 5} ${y - 2}q5 3 10 0" stroke="#5a3418" stroke-width="1.2" fill="none"/>`,
  nutella: (x, y, rand) => { let o = `<path d="${blob(CX, CY, SR - 16, .12, rand, 14)}" fill="#5a2e1a" stroke="${INK}" stroke-width="1.6"/>`;
    for (let r = 20; r < SR - 30; r += 22) o += `<path d="M${CX + r} ${CY}a${r} ${r * .95} 0 1 1 -${r * .3} -${r * .95}" stroke="#7a4430" stroke-width="5" fill="none" stroke-linecap="round" transform="rotate(${(r * 7) % 360} ${CX} ${CY})"/>`;
    return o + `<path d="M${CX - 70} ${CY - 60}q30 -24 70 -18" stroke="#a0644a" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>`; },
  sugar: (x, y, rand) => `<circle cx="${x}" cy="${y}" r="${.8 + rand() * 1.4}" fill="#fff"/>`,
};
const SPACING: Record<string, number> = { wurstel: 30, fry: 22, tuna: 18, onion: 26, salame: 34, chili: 6, pepper: 28, anchovy: 40, caper: 16, oregano: 6,
  kebab: 24, potato: 30, rosemary: 18, ham: 52, leaf: 24, sausage: 20, pear: 44, gorgo: 26, walnut: 22, nutella: 56, sugar: 4 };

function plate(box: boolean) {
  if (box) return `<rect x="10" y="10" width="340" height="340" rx="6" fill="#c9a06a" stroke="${INK}" stroke-width="2"/><rect x="22" y="22" width="316" height="316" fill="#b88d58"/><path d="M10 10l12 12M350 10l-12 12M10 350l12 -12M350 350l-12 -12" stroke="${INK}" stroke-width="1.4"/><text x="180" y="344" text-anchor="middle" font-family="Libre Franklin" font-weight="600" font-size="9" fill="#7a5530">PIZZA · KEBAB · TAKEAWAY</text>`;
  return `<circle cx="${CX}" cy="${CY}" r="174" fill="#fbf4e4" stroke="${INK}" stroke-width="2"/><circle cx="${CX}" cy="${CY}" r="164" fill="none" stroke="#2f6f86" stroke-width="2" stroke-dasharray="2 6"/><circle cx="${CX}" cy="${CY}" r="159" fill="none" stroke="#2f6f86" stroke-width="1"/>`;
}
function crust(rand: Rand, dough: boolean) {
  let s = `<path d="${blob(CX, CY, R, .06, rand, 16)}" fill="${dough ? '#e8b66c' : '#e3a85c'}" stroke="${INK}" stroke-width="2"/>`;
  s += `<circle cx="${CX}" cy="${CY}" r="${R - 9}" fill="none" stroke="#f0c47e" stroke-width="5" opacity=".8"/>`;
  for (let i = 0; i < 22; i++) { const a = rand() * 6.28, r = R - 6 - rand() * 8; s += `<ellipse cx="${(CX + Math.cos(a) * r).toFixed(1)}" cy="${(CY + Math.sin(a) * r).toFixed(1)}" rx="${(2 + rand() * 4).toFixed(1)}" ry="${(1.5 + rand() * 2).toFixed(1)}" fill="#5a3420" opacity=".75" transform="rotate(${(a * 57).toFixed(0)} ${(CX + Math.cos(a) * r).toFixed(1)} ${(CY + Math.sin(a) * r).toFixed(1)})"/>`; }
  return s;
}
function base(kind: Draw['sauce'], rand: Rand) {
  if (kind === 'red') { let s = `<path d="${blob(CX, CY, SR, .07, rand, 18)}" fill="#c8361f" stroke="#8e2414" stroke-width="1.5"/>`;
    for (let i = 0; i < 14; i++) { const [x, y] = scatter(1, SR - 20, 0, rand)[0]; s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${6 + rand() * 10}" ry="${3 + rand() * 4}" fill="#de4a2c" opacity=".7"/>`; } return s; }
  if (kind === 'white') { let s = `<path d="${blob(CX, CY, SR, .07, rand, 18)}" fill="#f4e7c4" stroke="#c9ad74" stroke-width="1.5"/>`;
    for (let i = 0; i < 18; i++) { const [x, y] = scatter(1, SR - 10, 0, rand)[0]; s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${3 + rand() * 6}" ry="${2 + rand() * 3}" fill="#e2c27a" opacity=".55"/>`; } return s; }
  if (kind === 'dough') { let s = `<path d="${blob(CX, CY, SR, .07, rand, 18)}" fill="#f0cd8c"/>`;
    for (let i = 0; i < 26; i++) { const [x, y] = scatter(1, SR - 10, 0, rand)[0]; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${1.5 + rand() * 3}" fill="#c98d3a" opacity=".5"/>`; } return s; }
  return '';
}
function cheese(kind: Draw['cheese'], rand: Rand) {
  if (kind === 'none') return '';
  const n = kind === 'mozz-light' ? 6 : 11, col = kind === 'provola' ? '#f2d9a0' : '#fff6e2';
  return scatter(n, SR - 22, 34, rand).map(([x, y]) => T.mozz(x, y, rand, col)).join('');
}
function fritta(rand: Rand) {
  let s = `<path d="M60 220 C60 100 300 100 300 220 Q180 250 60 220Z" fill="#d9a446" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  s += `<path d="M66 218 Q180 246 294 218" stroke="#a8702a" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < 9; i++) s += `<path d="M${70 + i * 27} 220 q6 10 14 2" stroke="${INK}" stroke-width="1.4" fill="none"/>`;
  for (let i = 0; i < 26; i++) { const x = 90 + rand() * 180, y = 130 + rand() * 80; if ((x - 180) ** 2 / 14400 + (y - 220) ** 2 / 10000 > 1) continue;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${3 + rand() * 6}" ry="${2 + rand() * 4}" fill="${rand() > .5 ? '#f0c470' : '#b87a2e'}" stroke="${INK}" stroke-width=".6" opacity=".9"/>`; }
  s += `<path d="M110 268h140" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3 4"/><text x="180" y="292" text-anchor="middle" font-family="Bodoni Moda" font-style="italic" font-size="14" fill="${INK}">ricotta · cicoli · provola · tomato</text>`;
  return s;
}
export function drawPizza(p: Pizza, alt: boolean) {
  const rand = rng(p.id + (alt ? 'x' : ''));
  const d = alt && p.expect ? p.expect.draw : p.draw;
  let s = plate(p.plate === 'box');
  if (p.shape === 'fritta') { s += `<g class="pizza-anim"><g transform="translate(180 175) scale(1.15) translate(-180 -175)">${fritta(rand)}</g></g>`; return s; }
  s += `<g class="pizza-anim">${crust(rand, d.sauce === 'dough')}${base(d.sauce, rand)}${cheese(d.cheese, rand)}`;
  for (const [type, n] of d.top ?? []) {
    if (type === 'egg' || type === 'drizzle' || type === 'nutella') { s += T[type](CX, CY, rand); continue; }
    const pts = scatter(n, SR - (SPACING[type] > 30 ? 30 : 16), SPACING[type], rand);
    s += pts.map(([x, y]) => T[type](+x.toFixed(1), +y.toFixed(1), rand)).join('');
  }
  return s + '</g>';
}

/* ---------------- 8-bit actors ---------------- */
const PAL: Record<string, string> = { k: INK, s: '#f0c08a', h: '#e0a23a', g: '#2a1c12', w: '#ffffff', r: '#b8321f', b: '#2f7ca3', y: '#f6d34a', c: '#cf3b22' };
export const TOURIST = { calm: [
  '................', '.....hhhhhh.....', '....hhhhhhhh....', '..hhhhcchhhhhh..', '....ssssssss....', '...ssssssssss...',
  '...sggggsggggs..', '...sgggssgggss..', '...ssssssssss...', '....ssskksss....', '....ssssssss....', '.....ssssss.....',
  '...bbbbyybbbb...', '..bbbybbbbybbb..', '..bbbbbbbbbbbb..', '..bbbbbbbbbbbb..'],
  shock: [
  '.....hhhhhh.....', '....hhhhhhhh....', '..hhhhcchhhhhh..', '................', '....ssssssss....', '...ssssssssss...',
  '...sggggsggggs..', '...sgggssgggss..', '...ssssssssss...', '....sssrrsss....', '....sssrrsss....', '.....ssssss.....',
  's..bbbbyybbbb..s', 'sb.bybbbbbyb.bs', '.bbbbbbbbbbbbbb.', '..bbbbbbbbbbbb..'] };
export const CHEF = { a: [
  '......wwww......', '....wwwwwwww....', '....wwwwwwww....', '.....wwwwww.....', '....ssssssss....', '....skssssks....',
  '....ssssssss....', '....kkkkkkkk....', '.....ssrrss.....', '......ssss......', '...wwwwwwwwww...', '..wwwwwkwwwww...',
  '..swwwwwwwwwws..', '...wwwwkwwwww...', '...wwwwwwwwww...', '...kkkk..kkkk...'],
  b: [
  '......wwww......', '....wwwwwwww....', '....wwwwwwww....', '.....wwwwww.....', '...k........k...', '....skssssks....',
  '....ssssssss....', '....kkkkkkkk....', '......kkkk......', '......ssss......', 's..wwwwwwwwww..s', 'sw.wwwwkwwwww.ws',
  '.wwwwwwwwwwwwww.', '...wwwwkwwwww...', '...wwwwwwwwww...', '...kkkk..kkkk...'] };
export function sprite(rows: string[]) {
  let s = '<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) s += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`; }));
  return s + '</svg>';
}

