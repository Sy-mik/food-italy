// Scena dużej karty dla miejsca Sarconi (regions/flat, tag sarconi w cities/matera.ts), B-233 (22 grudnia 2026).
// Treść z tagu: Val d’Agri, fasola pnąca się po tyczkach i łuskana fasola rozłożona na płachcie; fakty Varieties (na
// płachcie Ciuoto, kremowa w czerwone prążki, obok jednolite odmiany) i On the map (worek strączków, jak na mapie z 1865).
// Umowne: układ pola, zbierająca kobieta i mężczyzna przy worku, wieś w dolinie, góry, kolory odmian poza Ciuoto.
import { fx, shell } from './shell';
import { birds, clouds, DAY, farTrees, man, oak, sky, town, tufts } from './figures';

/** Tyczka z fasolą: podstawa w (x, y), wysokość 46 w skali s; liście, strąki i kwiaty. */
const pole = (x: number, y: number, s: number, i: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-.8 0l.3-50h1l.3 50z"/><g class="a-sway" style="animation-delay:${-i * 0.4}s"><path d="M0-1c5-4 4-8 0-11s-5-7 0-11 5-8 0-12-3-7 0-9" stroke="#4f7030" stroke-width="1.100" fill="none"/>
  ${[-4, -10, -16, -22, -28, -34, -40, -45].map((yy, k) => { const f = k % 2 ? 1 : -1; return `<path class="${(k + i) % 3 ? 'c-leaf' : 'c-green2'} o" d="M0 ${yy}c${2 * f} -5 ${8 * f} -6 ${9 * f} -1 ${-f} 4 ${-6 * f} 5 ${-9 * f} 1z"/>`; }).join('')}
  ${[-8, -19, -31].map((yy, k) => { const f = (k + i) % 2 ? 1 : -1; return `<path d="M${4 * f} ${yy}q${3 * f} 4 ${1.500 * f} 9" stroke="${k === 1 ? '#c98a5a' : '#a9c26a'}" stroke-width="1.700" stroke-linecap="round" fill="none"/>`; }).join('')}<circle class="c-white" cx="3" cy="-37" r="1.100"/><circle class="c-white" cx="-4" cy="-25" r="1.100"/></g></g>`;
const row = (y: number, s: number, x0: number, x1: number, step: number) => { const o: string[] = []; for (let x = x0, i = 0; x <= x1; x += step, i++) o.push(pole(x, y, s, i)); return o.join(''); };
/** Fasola Ciuoto (kremowa w czerwone prążki) albo jednolita. */
const bean = (x: number, y: number, a: number, k: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><path fill="${['#f6ead0', '#f6ead0', '#fbf6ea', '#8e3a2a', '#f6ead0', '#c99a5a'][k % 6]}" d="M-3.200 0c0-2.200 2-2.600 3.200-1.800 1.200-.8 3.200-.4 3.200 1.800s-1.800 2.200-3.200 2-3.200.2-3.200-2z"/>${k % 6 < 2 || k % 6 === 4 ? '<path d="M-2-.9l.8 2M-.2-1l.8 2.200M1.500-1.200l.6 1.800" stroke="#b8321f" stroke-width=".7"/>' : ''}</g>`;

export function sceneSarconi(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#a7b8c6" d="M0 72C20 60 44 50 66 56S104 82 130 78 172 60 196 62 236 44 262 46 306 66 320 64V200H0z"/>
  <path ${L} fill="#8ea3b3" d="M0 90C30 80 60 78 88 86S146 98 176 90 236 72 266 78 306 88 320 86V200H0z"/>
  <path ${L} fill="#7f9a6c" d="M0 104C40 96 80 100 120 104S210 98 250 94 300 98 320 100V200H0z"/>${farTrees([[16, 102], [34, 99, 0.7], [120, 104], [138, 105, 0.7], [206, 100], [300, 98], [313, 100, 0.7]])}
  ${town(100, [[226, 10, 9], [237, 11, 11], [256, 10, 9], [267, 11, 8, 1], [279, 9, 9, 1]], [249, 21])}`;
  const mid = `<path ${L} fill="#b2b57c" d="M0 116C60 110 130 114 190 112S290 108 320 110V200H0z"/><path d="M10 122l40-6M40 124l44-9M80 125l40-10M190 120l30-8M224 120l28-9" stroke="#8f9a58" stroke-width="1"/>
  ${oak(306, 124, 0.9, -1)}${row(134, 0.52, 14, 206, 12)}<path ${L} fill="#9a7a50" d="M0 134C60 131 130 133 200 134S290 130 320 132V200H0z"/>${man(O, 232, 146, 0.72, { top: '#8c5a7a', legs: '#5a4030', skirt: true, hat: 'straw', arms: [[-11, -26, -16, -33], [-9, -22, -15, -24]] })}<path d="M0 142h200M0 148h214" stroke="#7d6247" stroke-width=".9"/>`;
  const field = `${row(162, 0.92, 12, 176, 20)}<path ${L} fill="#8a6a44" d="M0 162C60 158 130 160 196 162S290 156 320 158V200H0z"/><path d="M0 169h190M0 175h170" stroke="#6e5236" stroke-width="1"/>
  ${man(O, 288, 178, 1.180, { top: '#4f7a8c', legs: '#4a3a2a', hat: 'cap', arms: [[-13, -25, -16, -17], [-6, -20, -14, -13]] })}
  <g ${O}><path fill="#c9ab78" d="M250 181c-4-8-3-20 1-27 3-2 14-2 17 0 4 7 5 19 1 27-5 2-14 2-19 0z"/><path fill="#e0c698" d="M250 155c0-4 19-4 19 0-1 3-18 3-19 0z"/><path d="M253 163c1 6 1 11 0 16M260 161v19M266 163c-1 6-1 11 0 16" stroke="#a5875a" stroke-width=".8" fill="none"/></g>
  ${[[254, 153], [259, 152], [264, 153.200], [257, 154.600], [262, 154.800]].map(([x, y], i) => bean(x, y, i * 37, i)).join('')}`;
  const beans = Array.from({ length: 64 }, (_, i) => { const r = Math.floor(i / 16), c = i % 16; return bean(78 + c * 9.400 + (r % 2) * 4 - r * 1.500 + ((i * 7) % 3), 169 + r * 4.800 + ((i * 5) % 3) * 0.6, (i * 47) % 180, i * 5 + r); }).join('');
  const front = `<path ${L} class="c-green" d="M0 172C40 166 90 163 140 163S270 172 320 180V200H0z"/><g ${O}><path class="c-white o" d="M72 164l162 1 14 25H56z"/><path d="M72 164c6 6 4 16-2 26M234 165c-4 7-2 16 4 25" stroke="#d8cdb6" stroke-width="1.200" fill="none"/></g>${beans}
  <g ${O}><path class="c-straw o" d="M14 178h32l-4 14H18z"/><path d="M15 182h30M16 187h28" stroke="#a8843a" stroke-width=".9"/>${[17, 21, 25, 29, 33, 37, 41].map((x, i) => `<path d="M${x} 178q${i % 2 ? 4 : -3}-5 ${i % 2 ? 1 : 2}-9" stroke="${i % 3 ? '#a9c26a' : '#c98a5a'}" stroke-width="2" stroke-linecap="round" fill="none"/>`).join('')}</g>${tufts([[4, 194], [262, 193], [284, 195], [306, 193]])}`;
  return shell(u, 'Paper-cut scene: rows of beans climbing on poles at Sarconi in the Val d’Agri, shelled cream beans with red streaks spread out on a white sheet, and a farmer beside a sack of beans', [sky(u, S, DAY, 120, 24) + clouds([52, 34, 0.9], [196, 28, 1], [284, 20, 0.7]) + birds([226, 40, 0.7]), back, mid, field, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu sarconi. */
export const HS_SARCONI: Record<string, [number, number]> = { Varieties: [150, 171], 'On the map': [234, 160] };
