// Scena dużej karty dla miejsca Senise (regions/flat, tag senise w cities/matera.ts), B-233 (22 grudnia 2026).
// Treść z tagu: pola papryki wzdłuż dolin Sinni i Agri, dom obwieszony sertami, długimi sznurami papryk; fakty Serte
// (sznury na ścianie), Crusco (moździerz z mieloną papryką i suche papryki na stole) i History (rolnik na polu).
// Umowne: wygląd domu, ludzie i ubrania, moździerz, rzeka w dolinie, wzgórza, kolory.
import { fx, shell } from './shell';
import { bench, birds, clouds, farTrees, man, sky, tiles, town, tufts, WARM, win } from './figures';

/** Papryka: długi stożek czubkiem w dół, ogonek w (0, 0). */
const pepper = (x: number, y: number, a: number, s = 1, c = '#c7271b') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path fill="${c}" d="M-2.300 1.400c1-1.200 3.600-1.200 4.600 0 .6 3.600-.6 7.400-2.300 10-1.700-2.600-2.900-6.400-2.300-10z"/><path d="M-1 3c0 2 .2 3.600.8 5" stroke="#ee8a6a" stroke-width=".7" fill="none"/><path fill="#55632a" d="M-1.600 1.500L-.4-.6h.8l1.200 2.100z"/></g>`;
/** Serta: sznur papryk na przemian w lewo i w prawo, od (x, y) w dół. */
const serta = (x: number, y: number, n: number, d: number) => `<g class="a-swing" style="animation-delay:${d}s;animation-duration:3.600s"><path d="M${x} ${y - 2}v${n * 4.600 + 4}" stroke="#d9b45a" stroke-width=".9"/>${Array.from({ length: n }, (_, i) => pepper(x - 0.6, y + i * 4.600, 34, 0.86, i % 3 ? '#b8231a' : '#8e1d18') + pepper(x + 0.6, y + 2 + i * 4.600, -34, 0.86, i % 3 === 1 ? '#a51f1a' : '#c7271b')).join('')}</g>`;
/** Krzak papryki na polu. */
const bush = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-green2 o" d="M-7 0c-4-5 0-10 4-9 2-4 7-3 8 0 4-1 6 5 3 9z"/><path class="c-leaf" d="M-4-5c1-3 5-3 5-1-1 2-4 2-5 1z"/>${pepper(-4, -5, 6, 0.6)}${pepper(1, -6, -4, 0.6)}${pepper(5, -5, -8, 0.6)}</g>`;

export function sceneSenise(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#b5bcc0" d="M0 80C26 68 50 60 76 66S116 84 142 80 190 56 216 60 280 78 320 70V200H0z"/>
  <path ${L} fill="#a9ae8e" d="M0 96C30 88 64 84 96 92S150 102 186 94 260 84 320 92V200H0z"/>${town(97, [[88, 9, 8, 1], [98, 10, 10], [115, 10, 9, 1], [126, 9, 8, 2]], [109, 19])}${farTrees([[20, 94], [40, 91, 0.7], [72, 92, 0.6], [148, 100], [160, 100, 0.7]], '#6b7d4e')}`;
  const fieldRows = [[122, 0.42, 9], [130, 0.56, 12], [141, 0.74, 16]].map(([y, s, st], r) => `<path d="M0 ${y + 0.6}h200" stroke="#7a4e30" stroke-width="${1.400 + r * 0.6}"/>${Array.from({ length: Math.ceil(184 / st) }, (_, i) => bush(6 + i * st + r * 3, y, s)).join('')}`).join('');
  const mid = `<path ${L} fill="#b9b878" d="M0 108C50 102 100 104 160 106S270 100 320 104V200H0z"/><path fill="#9cc3cc" d="M0 113C40 109 70 114 110 111S170 108 200 110v2.600C160 111 140 116 104 115S40 113 0 117z"/><path ${L} fill="#a8744a" d="M0 118C60 114 130 116 200 116S290 112 320 114V200H0z"/>${fieldRows}
  ${man(O, 40, 156, 0.86, { top: '#c9a23a', legs: '#4a3a2a', hat: 'straw', arms: [[11, -24, 15, -13], [8, -20, 13, -10]] })}<g ${O}><path class="c-straw o" d="M48 148h14l-2 8h-10z"/></g>${pepper(51, 143, 20, 0.7)}${pepper(55, 142, -10, 0.7)}${pepper(59, 143, 30, 0.7)}`;
  const house = `<path ${L} fill="#cdb48a" d="M0 158C50 154 110 156 170 156S280 152 320 154V200H0z"/><path d="M12 166h60M50 172h70M20 178h50M106 164h40" stroke="#b39869" stroke-width=".8"/>
  <g ${O}><path fill="#f1e2c0" d="M148 172V62h166v110z"/><path fill="#d9c49a" d="M148 172v-8h166v8z"/>${tiles(141, 64, 180, 20)}<path class="c-wood o" d="M150 76h162v2.600H150z"/>${win(206, 88, 13, 17)}${win(244, 88, 13, 17)}
    <path class="c-stone2 o" d="M219 172v-38c0-13 28-13 28 0v38z"/><path class="c-dark o" d="M222.500 172v-36c0-11 21-11 21 0v36z"/></g>
  ${[156, 166, 176, 186, 196].map((x, i) => serta(x, 80, 15 - (i % 2) * 2, -i * 0.5)).join('')}${[268, 278, 288, 298, 308].map((x, i) => serta(x, 80, 13 + (i % 2) * 2, -i * 0.6)).join('')}
  ${man(O, 232, 183, 1.200, { top: '#5f8fb8', legs: '#4a3a4a', skirt: true, hat: 'scarf', apron: true, arms: [[-12, -23, -13, -15], [11, -26, 16, -19]] })}`;
  const front = `<path ${L} fill="#bfa273" d="M0 184C60 181 130 183 190 185S280 183 320 185V200H0z"/>
  <g ${O}>${bench(62, 194, 104, 24)}</g><g ${O}><path class="c-stone3 o" d="M84 169c-2-3-3-9-3-13h20c0 4-1 10-3 13z"/><ellipse class="c-stone o" cx="91" cy="156" rx="10" ry="2.600"/><ellipse cx="91" cy="156" rx="8" ry="1.800" fill="#a51f1a"/><path class="c-wood o" d="M92 155l8-19 2.600 1-7.600 19z"/></g>
  <g ${O}><path class="c-white o" d="M112 166h18l-2 3h-14z"/><path fill="#b8231a" d="M114 166c2-5 12-5 14 0z"/></g>${pepper(136, 165, 70, 1)}${pepper(144, 167, 100, 1, '#8e1d18')}${pepper(152, 164, 60, 1)}${pepper(158, 168, 96, 1)}
  ${[16, 22, 28, 34, 40, 46].map((x, i) => pepper(x, 180 + (i % 2) * 2, i % 2 ? 165 : 195, 1, i % 2 ? '#c7271b' : '#8e1d18')).join('')}
  <g ${O}><path class="c-straw o" d="M12 176h38l-5 16H17z"/><path d="M13 181h36M15 186.500h32" stroke="#a8843a" stroke-width=".9"/></g>${tufts([[190, 194], [254, 192], [300, 194]], '#8a7440')}`;
  return shell(u, 'Paper-cut scene: a house at Senise hung with long strings of red peppers drying in the air, a woman at the door, a table with a mortar of ground dried pepper, and pepper fields along the river with a farmer picking', [sky(u, S, WARM, 46, 26) + clouds([112, 34, 0.9], [180, 22, 0.7]) + birds([92, 54, 0.7], [104, 48, 0.6]), back, mid, house, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu senise. */
export const HS_SENISE: Record<string, [number, number]> = { Serte: [264, 150], Crusco: [112, 171], History: [76, 128] };
