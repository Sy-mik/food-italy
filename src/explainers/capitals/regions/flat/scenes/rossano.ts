// Scena dużej karty dla miejsca Rossano (regions/flat, tag rossano w cities/catanzaro.ts), B-235 (22 grudnia 2026).
// Treść z tagu: wybrzeże Morza Jońskiego, rzędy krzewów lukrecji, concio z ceglanym kominem, na podwórzu wiązki korzeni
// i kotły czarnego ekstraktu; fakty The extract (kocioł), The plant (krzewy) i The conci (budynek).
// Umowne: wygląd concio, robotnik i ubranie, ogień pod kotłem, żaglówki, wzgórza, kolory.
import { fx, shell } from './shell';
import { birds, clouds, man, pot, sky, steam, tiles, tufts, WARM } from './figures';

/** Krzew lukrecji: pierzaste liście i fioletowe kwiatostany. */
const shrub = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-sway" style="animation-delay:${d}s">${[-34, -17, 0, 17, 34].map((a, i) => `<g transform="rotate(${a})"><path d="M0 0v-19" stroke="#4f6a2c" stroke-width="1"/>${[5, 9, 13, 17].map((k) => `<path class="${i % 2 ? 'c-leaf' : 'c-green2'}" d="M0-${k}c-2-3-5-3-6-1 1 2 4 3 6 1zM0-${k}c2-3 5-3 6-1-1 2-4 3-6 1z"/>`).join('')}${i % 2 ? '<path fill="#8f6bb0" d="M-1.500-18c-.6-3 .4-6 1.500-7 1.100 1 2.100 4 1.500 7z"/>' : ''}</g>`).join('')}</g></g>`;
/** Wiązka korzeni przewiązana sznurem, środek podstawy w (x, y). */
const roots = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})">${[[-1, -2, 2], [1, -4.500, -2], [-2, -7, 3], [2, -9.500, -3], [0, -12, 1]].map(([dx, dy, a], i) => `<path d="M${-22 + dx} ${dy}q22 ${a * 1.500} 44 0" stroke="${['#8a5a2e', '#a06c3a', '#7a4c24', '#94643a', '#a87a48'][i]}" stroke-width="3.200" stroke-linecap="round" fill="none"/>`).join('')}<path d="M-9-14v14M9-14v14" stroke="#d9b45a" stroke-width="2.200"/></g>`;

export function sceneRossano(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#6faabd" d="M0 92h320v108H0z"/><path class="a-ripple" d="M20 98h12M60 102h14M104 97h10M132 103h12M40 107h10" stroke="#e6f1ee" stroke-width="1" stroke-linecap="round"/><path fill="#fbf4e4" d="M52 93l8-15v15zM61 93V76l9 17z"/><path fill="#8f5d28" d="M50 93h22l-3 3H53zM112 94h12l-2 2h-8z"/><path fill="#fbf4e4" d="M114 94l4-8v8z"/>
  <path ${L} fill="#a9b0a0" d="M168 100C190 80 214 68 240 66S292 74 320 60V200H168z"/><path ${L} fill="#8f9f74" d="M130 108C170 94 220 88 260 90S304 92 320 88V200H130z"/>`;
  const rowsOf = ([[122, 0.42, 11], [133, 0.6, 15], [147, 0.84, 21]] as const).map(([y, s, st], r) => `<path d="M0 ${y + 1}h200" stroke="#9a7444" stroke-width="${1.500 + r * 0.7}"/>${Array.from({ length: Math.ceil(170 / st) }, (_, i) => shrub(6 + i * st + r * 4, y, s, -i * 0.3 - r)).join('')}`).join('');
  const fields = `<path ${L} fill="#e9d8a8" d="M0 111C50 108 110 109 170 108S280 104 320 104V200H0z"/><path ${L} fill="#c79f62" d="M0 116C60 113 130 114 200 114S290 110 320 112V200H0z"/>${rowsOf}`;
  const bricks = Array.from({ length: 42 }, (_, i) => { const x = 172 + (i * 37) % 134, y = 100 + Math.floor(i / 6) * 9; return `<path d="M${x} ${y}h6"/>`; }).join('');
  const works = `<path ${L} fill="#c9ae7e" d="M0 158C50 154 110 156 170 156S280 152 320 154V200H0z"/><path d="M14 168h50M80 164h60M40 177h60" stroke="#b0945f" stroke-width=".9"/>
  <g ${O}><path class="c-brick o" d="M276 84V22h15v62z"/><path class="c-brick2 o" d="M273 23h21v-4.600h-21zM275 40h17v2.600h-17zM275 58h17v2.600h-17z"/></g>${steam(283.500, 12, 4.400)}
  <g ${O}><path class="c-brick o" d="M164 174V94h152v80z"/><g stroke="#8e4029" stroke-width="1.100" opacity=".7">${bricks}</g>${tiles(157, 96, 166, 19)}<path class="c-stone2 o" d="M164 174v-6h152v6zM164 97h152v2.600H164z"/>
    ${[178, 268, 292].map((x) => `<path class="c-stone2 o" d="M${x - 2} 134v-17c0-10 18-10 18 0v17z"/><path class="c-dark o" d="M${x} 132v-15c0-7 14-7 14 0v15z"/><path d="M${x + 7} 112v20M${x} 122h14" stroke="#cdb48a" stroke-width=".9"/>`).join('')}
    <path class="c-stone2 o" d="M208 174v-44c0-20 44-20 44 0v44z"/><path class="c-dark o" d="M212.500 174v-43c0-16 35-16 35 0v43z"/></g>
  <g ${O} opacity=".9">${roots(230, 173, 0.72)}${roots(230, 163, 0.66)}</g>
  ${man(O, 170, 184, 1.200, { top: '#efe6d4', legs: '#4a5a68', hat: 'cap', apron: true, arms: [[-13, -26, -21, -28], [-9, -21, -18, -25]] })}`;
  const front = `<path ${L} fill="#b99a64" d="M0 180C60 177 130 180 190 182S280 180 320 182V200H0z"/>${pot(O, 126, 189, 1, '#1f1712')}${steam(126, 151, 3)}<g ${O}><path class="c-wood o" d="M126 155l22-20 1.200 1.400-21 20z"/></g>
  <g ${O}><path class="c-copper o" d="M190 190c-3-4-4-10-4-14h28c0 4-1 10-4 14z"/><ellipse class="c-copper2 o" cx="200" cy="176" rx="15" ry="3.200"/><ellipse cx="200" cy="176" rx="12.500" ry="2.300" fill="#1f1712"/><path d="M193 175.600h7" stroke="#6b5a4e" stroke-width=".9"/></g>
  <g ${O}>${roots(260, 193, 1.050)}${roots(293, 193, 0.95)}${roots(276, 179, 1)}</g>${shrub(22, 192, 1.500, 0)}${shrub(62, 194, 1.350, -1.500)}${tufts([[90, 194], [226, 193]], '#8a7440')}`;
  return shell(u, 'Paper-cut scene: rows of liquorice shrubs by the Ionian Sea at Rossano, a brick liquorice works with a smoking chimney, bundles of roots in the yard and a worker stirring a cauldron of black extract', [sky(u, S, WARM, 96, 26) + clouds([40, 38, 0.8], [168, 26, 0.9], [226, 40, 0.7]) + birds([128, 52, 0.8], [142, 46, 0.6]), back, fields, works, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu rossano. */
export const HS_ROSSANO: Record<string, [number, number]> = { 'The extract': [96, 160], 'The plant': [42, 146], 'The conci': [262, 108] };
