// Scena dużej karty dla San Pietro Avellana (regions/flat, tag tartufo w cities/campobasso.ts), B-234 (22 grudnia 2026).
// Treść z tagu: wieś otoczona lasem, zbieranie białej trufli; fakty Two fairs (wieś, w której odbywają się targi),
// Under the trees (trufla przy korzeniach, przekrój ziemi) i Season (jesienne liście; koszyk z truflami).
// Umowne: trufle pokazane w przekroju ziemi i większe niż naprawdę, zbieracz z motyczką i pies, układ drzew, góry, kolory.
import { fx, shell } from './shell';
import { birds, clouds, farTrees, man, sky, town, WARM } from './figures';

/** Biała trufla: nierówna bulwa, środek w (x, y). */
const truffle = (x: number, y: number, s: number, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path fill="#e6cf9c" d="M-6 1c-1.500-4 1-6.500 4-6 1.500-2.500 6-2 7 .5 3 .5 3.500 4 1.500 6-1.500 3-5 3-6.500 2C-2.500 5-5 4-6 1z"/><path d="M-3-1.500c1-1 2-1 3 0M1.500 1c1-1 2.500-1 3 0M-2.500 2.500c1-.6 1.800-.4 2.500.2" stroke="#b8945a" stroke-width=".8" fill="none"/></g>`;
/** Jesienne drzewo leśne: wysoki pień i korona w dwóch odcieniach. */
const wood = (x: number, y: number, s: number, a: string, b: string, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#7a5a3c" d="M-4 2c2-6 2.500-22 1.500-46h5c-1 24-.5 40 1.500 46zM1-34l9-10 1.600 1.400-9.600 12z"/><path d="M-1-6c.6-8 .6-16 .2-26" stroke="#5e432b" stroke-width=".8" fill="none"/><g class="a-sway" style="animation-delay:${d}s"><path fill="${a}" d="M-24-44c-8-8-2-22 9-20 2-13 20-16 27-6 11-3 19 9 13 19 3 8-6 14-13 10-7 6-19 6-24 0-6 3-12 1-12-3z"/><path fill="${b}" opacity=".7" d="M-14-54c1-7 10-9 14-5 4-5 14-3 13 4-5 4-23 5-27 1z"/></g></g>`;
const LEAF = ['#c9702c', '#d9a03a', '#a8502a', '#8a8a3a'];

export function sceneTartufo(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#b0bcc0" d="M0 76C22 62 46 54 70 60S108 82 134 76 176 52 204 54 250 76 276 72 306 58 320 60V200H0z"/>
  <path ${L} fill="#93a08a" d="M0 98C30 86 62 82 94 88S150 98 180 92 260 80 320 88V200H0z"/>${farTrees([[20, 95, 1], [38, 91, 1.100], [84, 88, 1], [98, 90, 1.100], [230, 88, 1], [250, 86, 1.100], [272, 86, 1]], '#a8803e')}${farTrees([[8, 98, 1], [54, 88, 1], [112, 93, 1], [240, 88, 0.9], [290, 88, 1.100]], '#7a8a4a')}`;
  const mid = `<path ${L} fill="#b3a862" d="M0 116C40 106 90 104 130 104S220 104 320 110V200H0z"/>
  <g ${O}>${town(110, [[134, 11, 10, 1], [146, 12, 12], [167, 12, 12], [180, 11, 10], [192, 11, 9, 1]], [160, 27])}${town(118, [[126, 12, 9, 2], [139, 12, 11], [152, 13, 10], [166, 12, 11], [179, 13, 9], [193, 12, 10, 1]])}</g>
  <path ${L} fill="#a39a52" d="M0 126C50 118 110 120 160 122S270 118 320 122V200H0z"/>${farTrees([[88, 122, 1.300], [106, 124, 1.500], [214, 122, 1.500], [232, 122, 1.300], [120, 126, 1.100]], '#c08436')}${farTrees([[98, 126, 1.300], [224, 126, 1.400], [246, 122, 1.300]], '#8a8a3a')}
  ${wood(66, 140, 0.72, '#b8742e', '#dba040', -0.500)}${wood(262, 138, 0.7, '#8f8a3c', '#b9a94c', -1.600)}${wood(292, 142, 0.82, '#c0632c', '#e0963e', -2.200)}`;
  const forest = `<path ${L} fill="#8f8646" d="M0 150C60 144 130 146 190 146S290 142 320 144V200H0z"/>${Array.from({ length: 34 }, (_, i) => `<ellipse cx="${(i * 47) % 318}" cy="${152 + (i * 13) % 14}" rx="2" ry="1" fill="${LEAF[i % 4]}" transform="rotate(${(i * 31) % 60 - 30} ${(i * 47) % 318} ${152 + (i * 13) % 14})"/>`).join('')}
  ${wood(26, 164, 1.420, '#a85a28', '#d98a36', -1)}
  ${man(O, 186, 168, 1.180, { top: '#5a6b3a', legs: '#4a3a2a', hat: 'cap', f: -1, arms: [[11, -25, 17, -18], [6, -21, 14, -14]] })}<g ${O}><path class="c-wood o" d="M174 148l1.600-1 -14 22-1.800-1z"/><path class="c-granite2 o" d="M155 165l9 5-2.500 3.500-7-5z"/></g>
  <g transform="translate(132 168)"><g ${O}><path fill="#e8dcc4" d="M-12-9c4-3 12-3 17-1 2 2 2 5 0 7l1 3h-2.600l-1.400-3h-9l-1.600 3h-2.600l.8-4c-2-1-2.500-3.500-1.600-5z"/><path fill="#8a5a36" d="M-7-10.400c3-.8 6-.6 8 .2 0 2.500-1.500 4-4 4s-4-1.500-4-4.200z"/><path d="M-12-8c-3-1-4-4-3-7" stroke="#e8dcc4" stroke-width="1.800" stroke-linecap="round" fill="none"/></g><g class="a-graze"><path fill="#e8dcc4" d="M3-9c2-3 6-3 8-1l5 5c1 1.500 0 3-2 2.600l-5-.6c-3 0-5-1.500-6-6z"/><path fill="#8a5a36" d="M4-10c2-1 4 0 4 2 0 3-2 5-3.500 5S2-7 4-10z"/><circle cx="16" cy="-3.600" r="1.100" fill="#2a1c12"/><circle cx="10.600" cy="-7" r=".7" fill="#2a1c12"/></g></g>
  ${wood(284, 166, 1.300, '#7f8238', '#a9a046', -2.600)}`;
  const earth = `<path ${L} fill="#8b6844" d="M0 170C50 165 110 169 160 168S280 166 320 169V200H0z"/><path fill="#7f8238" d="M0 170C50 165 110 169 160 168S280 166 320 169v3.500C280 169.500 210 171 160 171.500S50 168.500 0 173.500z"/>
  <path d="M26 170c-4 8-12 12-20 16M26 170c2 9 10 14 20 18M28 170c8 5 20 6 32 12M284 170c-6 8-16 10-26 16M284 170c2 9 8 13 16 18M286 170c8 4 18 6 26 14" stroke="#5e432b" stroke-width="2" stroke-linecap="round" fill="none"/>
  ${[[82, 182], [120, 190], [150, 180], [206, 188], [232, 178], [176, 192], [100, 194]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${2.600 + (i % 3)}" ry="1.700" fill="${i % 2 ? '#c9b48e' : '#6e5034'}"/>`).join('')}
  <g ${O}>${truffle(62, 187, 1.250, 10)}${truffle(250, 187, 1.350, -14)}${truffle(306, 188, 0.9, 30)}</g>
  <path fill="#6e5034" d="M142 171c4 8 20 8 24 0z"/><g ${O}>${truffle(154, 173, 1.150, -6)}</g>
  <g ${O}><path class="c-straw o" d="M206 156h30l-4 14h-22z"/><path d="M207 160h28M208.500 164.500h25" stroke="#a8843a" stroke-width=".9"/><path d="M208 156q13-18 26 0" stroke="#a8843a" stroke-width="1.800" fill="none"/>${truffle(213, 154.500, 0.9)}${truffle(222, 153.500, 1, 40)}${truffle(230, 154.500, 0.85, -20)}</g>`;
  return shell(u, 'Paper-cut scene: an autumn wood around San Pietro Avellana, a truffle hunter with a small hoe and a dog sniffing the ground, white truffles shown in the earth among the roots and in a basket, the village behind', [sky(u, S, WARM, 232, 26) + clouds([66, 28, 0.9], [146, 40, 0.8], [292, 34, 0.7]) + birds([186, 40, 0.8], [200, 34, 0.6]), back, mid, forest, earth]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu tartufo. */
export const HS_TARTUFO: Record<string, [number, number]> = { 'Two fairs': [204, 102], 'Under the trees': [28, 158], Season: [246, 158] };
