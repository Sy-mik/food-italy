// Scena dużej karty dla miejsca Sila (regions/flat, tag sila w cities/catanzaro.ts), B-235 (22 grudnia 2026).
// Treść z tagu: płaskowyż Sila, sosny, jezioro, krowy na pastwisku i kamienna chata mleczarska z caciocavallo na żerdzi;
// fakt The shape (głowa konia i sznurki jak wodze). Umowne: wygląd chaty, pasterz i ubranie, łódka, góry, kolory.
import { fx, shell } from './shell';
import { birds, cacioPair, clouds, cow, DAY, farTrees, man, sky, steam, stones, tiles, tufts } from './figures';

/** Sosna laricio: prosty wysoki pień i korona piętrami tylko u góry. */
const pine = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#8a5a3a" d="M-2.200 0l1.400-62h1.800L2.600 0z"/><path d="M-.8-8l.4-40M.8-18l-.2-30" stroke="#6b4329" stroke-width=".6"/><path d="M0-40l-9-6M0-46l9-6" stroke="#8a5a3a" stroke-width="1.300"/><g class="a-sway" style="animation-delay:${d}s"><path class="c-pine o" d="M-17-44c-2-5 3-8 7-7 4-3 16-3 20 0 5-1 9 2 7 7-8 3-26 3-34 0z"/><path class="c-green2 o" d="M-13-53c-1-5 3-7 6-6 4-3 11-3 14 0 4-1 7 2 6 6-7 3-19 3-26 0z"/><path class="c-pine o" d="M-9-61c0-6 5-10 9-11 4 1 9 5 9 11-5 2.500-13 2.500-18 0z"/></g></g>`;

export function sceneSila(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#a7b8c6" d="M0 80C26 68 52 62 78 66S124 82 152 76 206 58 234 62 290 76 320 70V200H0z"/>
  <path ${L} fill="#5f7a64" d="M0 98C30 86 66 84 100 90S170 98 206 90 280 84 320 90V200H0z"/>${farTrees(Array.from({ length: 24 }, (_, i) => [6 + i * 13.500, 95 - Math.sin(i * 0.9) * 3.500 - (i > 15 ? 4 : 0), 0.75 + (i % 3) * 0.15]), '#41593f')}`;
  const lake = `<path ${L} fill="#8ea564" d="M0 108C50 102 110 104 170 106S280 100 320 102V200H0z"/><path fill="#dcd9b4" d="M40 121c24-9 90-12 146-7 12 2 10 8-4 11-46 8-120 8-140 1-5-2-5-4-2-5z"/><path fill="#6faabd" d="M46 121c24-7 84-10 134-6 9 2 8 5-3 8-44 7-112 7-130 2-4-1-4-3-1-4z"/><path class="a-ripple" d="M70 120h12M104 117h14M136 121h12M88 124h10M154 117h9" stroke="#e6f1ee" stroke-width="1" stroke-linecap="round"/>
  ${pine(20, 124, 0.62, -0.500)}${pine(34, 121, 0.7, -1.200)}${pine(208, 117, 0.6, -2)}${pine(222, 119, 0.7, -0.900)}
  <path ${L} fill="#a3b05e" d="M0 134C50 128 110 132 170 134S280 128 320 130V200H0z"/>${cow(O, 118, 139, 0.42, 1, -1, { patch: '#8a5a36' })}${cow(O, 152, 141, 0.44, -1, -2.500, { c: '#a06f48', sh: '#7d5434' })}${cow(O, 86, 145, 0.52, 1, -3.200, { patch: '#3b3431' })}`;
  const hut = `<path ${L} fill="#8b9a4c" d="M0 158C50 153 110 155 170 156S280 150 320 152V200H0z"/>${pine(306, 160, 1.350, -1.600)}
  <g ${O}><path class="c-granite o" d="M196 178V112h96v66z"/>${stones(196, 114, 96, 64, '#b9ab98', '#a3968a')}${tiles(189, 115, 110, 19, 'c-stone3', '#7d6847')}<path class="c-stone3 o" d="M268 98V84h11v14z"/><path class="c-stone2 o" d="M266 85h15v-2.600h-15z"/><path class="c-dark o" d="M252 178v-38h24v38z"/><path class="c-wood o" d="M249 137h30v3.200h-30z"/></g>${steam(273.500, 78, 2.600)}
  <g ${O}><path class="c-wood o" d="M142 182v-56h3.200v56zM242 182v-56h3.200v56zM136 123h115v3.600H136z"/></g>
  ${[158, 180, 202, 224].map((x, i) => cacioPair(x, 125, 1.700, i % 2 ? '#e3c677' : '#ecd593', -i * 0.6)).join('')}
  ${man(O, 268, 184, 1.160, { top: '#a4553a', legs: '#4a3a2a', hat: 'cap', arms: [[-13, -29, -19, -36], [10, -22, 8, -14]] })}
  ${pine(14, 170, 1.500, 0)}${pine(48, 164, 1.250, -1.400)}`;
  const front = `<path ${L} class="c-green" d="M0 183C60 179 120 182 180 184S280 182 320 185V200H0z"/>${cow(O, 98, 191, 1.260, -1, 0, { patch: '#8a5a36' })}${tufts([[16, 193], [44, 192], [146, 194], [186, 192], [220, 194], [290, 193]])}
  <g ${O}><path class="c-granite o" d="M296 192c-2-7 3-11 9-10 5-2 10 2 10 10z"/></g>${[[30, 192], [164, 192], [254, 193]].map(([x, y]) => `<path d="M${x} ${y}v-6" stroke="#55632a" stroke-width=".7"/><circle fill="#e9b949" cx="${x}" cy="${y - 6.400}" r="1.200"/>`).join('')}`;
  return shell(u, 'Paper-cut scene: the Sila plateau with tall pines around a lake, cows on the pasture, and a stone dairy hut with big pairs of caciocavallo hanging from a rail in front', [sky(u, S, DAY, 118, 26) + clouds([56, 24, 0.8], [190, 30, 1], [268, 40, 0.8]) + birds([150, 48, 0.8], [164, 42, 0.6]), back, lake, hut, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu sila. */
export const HS_SILA: Record<string, [number, number]> = { 'The shape': [191, 158] };
