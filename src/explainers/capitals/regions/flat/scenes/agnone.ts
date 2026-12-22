// Scena dużej karty dla miejsca Agnone (regions/flat, tag agnone w cities/campobasso.ts), B-234 (22 grudnia 2026).
// Treść z tagu: miasteczko na 830 m wśród lasów i łąk, mleczarnia z cynowanym miedzianym kotłem, ser formowany w gruszki;
// fakty In pairs (sery parami na żerdzi) i Ageing (ciemniejsze, orzechowe sery w wentylowanej komorze).
// Umowne: mleczarnia otwarta na podwórze, serowar i ubranie, ogień pod kotłem, wygląd domów, góry, krowy na łące, kolory.
import { fx, shell } from './shell';
import { bench, birds, cacioPair, clouds, cow, DAY, farTrees, man, oak, pot, sky, steam, tiles, town, tufts, win } from './figures';

export function sceneAgnone(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#a7b8c6" d="M0 74C18 60 38 52 58 58S92 82 118 76 150 50 174 52 214 74 244 70 290 54 320 60V200H0z"/>
  <path ${L} fill="#6f8c7a" d="M0 96C26 84 54 80 82 86S130 100 160 94 230 82 262 86 304 94 320 92V200H0z"/>${farTrees([[10, 94], [24, 90, 0.9], [40, 87], [58, 85, 0.9], [130, 96], [144, 97, 0.9], [160, 95]], '#46614a')}`;
  const mid = `<path ${L} fill="#8ea564" d="M0 116C16 104 36 94 66 92S118 100 140 112 230 114 320 108V200H0z"/>
  <g ${O}>${town(96, [[30, 10, 10, 2], [41, 11, 12], [60, 11, 12, -1], [72, 11, 10], [90, 11, 12, 1], [102, 10, 9, 3]], [53, 25])}${town(106, [[20, 10, 9, 3], [31, 12, 10, 1], [44, 11, 11], [56, 12, 10], [69, 11, 11], [81, 12, 10], [94, 11, 10, 1], [106, 11, 8, 4]])}</g><path fill="#dcc6a0" d="M82 96v-19h4.600v19z"/><path fill="#b47258" d="M81.400 77l2.900-4.600 2.900 4.600z"/>
  <path ${L} fill="#a9b56a" d="M0 128C40 120 90 118 140 122S250 124 320 118V200H0z"/>${farTrees([[8, 124, 1], [128, 120, 1], [142, 121, 1.200]])}${cow(O, 34, 134, 0.42, 1, -1, { patch: '#8a5a36' })}${cow(O, 72, 131, 0.38, -1, -3, { c: '#a06f48', sh: '#7d5434' })}${cow(O, 108, 138, 0.46, 1, -2, { patch: '#8a5a36' })}${oak(10, 146, 1.250, -1)}`;
  const dairy = `<path ${L} fill="#c9b48e" d="M0 154C50 149 110 151 170 150S280 148 320 148V200H0z"/><path d="M14 162h50M70 168h60M20 176h44" stroke="#b39d74" stroke-width=".8"/>
  <g ${O}><path fill="#f3e6c8" d="M132 176V74h194v102z"/>${tiles(125, 77, 206, 21)}<path fill="#d9c49a" d="M132 176v-7h194v7z"/>${win(146, 90, 11, 14)}
    <path class="c-stone2 o" d="M180 176v-66c0-5 3-8 8-8h110c5 0 8 3 8 8v66z"/><path fill="#4a3626" d="M184 176v-65c0-3 2-5 5-5h108c3 0 5 2 5 5v65z"/><path fill="#5e4632" d="M184 166h118v10H184z"/></g>
  <g ${O}><path class="c-dark o" d="M254 156v-32c0-14 40-14 40 0v32z"/><path fill="#7a5530" d="M254 126h40v2h-40zM254 142h40v1.800h-40z"/></g>
  ${[262, 274, 286].map((x, i) => cacioPair(x, 127, 0.68, '#a9743c', -i * 0.4) + cacioPair(x, 142.600, 0.68, '#94602c', -i * 0.7)).join('')}
  <g ${O}><path class="c-wood o" d="M186 110h62v2.600h-62z"/></g>${[195, 209, 223, 237].map((x, i) => cacioPair(x, 111.500, 1.050, i % 2 ? '#ecd593' : '#e3c677', -i * 0.5)).join('')}
  ${pot(O, 214, 181, 0.88, '#f7efd8')}${steam(214, 148)}
  ${man(O, 166, 184, 1.220, { top: '#fbf4e4', legs: '#5a6b78', hat: 'cook', apron: true, arms: [[12, -28, 21, -30], [10, -24, 19, -27]] })}<g ${O}><path class="c-wood o" d="M190 146l1.600-.8 22 12-1 1.600z"/></g>`;
  const front = `<path ${L} class="c-green" d="M0 183C60 179 120 182 180 185S280 183 320 185V200H0z"/>
  <g ${O}>${bench(238, 193, 84, 24)}</g><g ${O}><path class="c-wood o" d="M246 168l-1.400-12h26.800l-1.400 12z"/><ellipse fill="#dfeef0" cx="258" cy="156" rx="13" ry="2.600"/></g>${[252, 263].map((x) => `<path fill="#fcfaf3" d="M${x} 150c-1.500 0-2 1.500-1.600 2.800.3 1-1 1.700-1.300 3.200h5.800c-.3-1.500-1.600-2.200-1.300-3.200.4-1.300-.1-2.800-1.600-2.800z"/>`).join('')}
  ${[281, 292, 303].map((x, i) => `<path ${O} fill="${i === 1 ? '#fcfaf3' : '#f6ecd0'}" d="M${x} 153c-1.800 0-2.600 1.600-2 3.200.4 1.600-2.600 3-2.600 6.600 0 3.400 2 5 4.600 5s4.600-1.600 4.600-5c0-3.600-3-5-2.600-6.600.6-1.600-.2-3.200-2-3.200z"/>`).join('')}
  <g ${O}><path class="c-granite2 o" d="M100 193l-1.500-15c0-2 2.500-3 2.500-6h11c0 3 2.500 4 2.500 6l-1.500 15z"/><path class="c-granite o" d="M99.500 170h14v2.800h-14z"/><path class="c-granite2 o" d="M122 194l-1.200-12c0-1.600 2-2.400 2-4.800h8.800c0 2.400 2 3.200 2 4.800l-1.200 12z"/><path class="c-granite o" d="M121.600 175h11.200v2.400h-11.200z"/></g>
  ${cow(O, 44, 190, 1.080, 1, 0, { patch: '#8a5a36' })}${tufts([[8, 193], [82, 192], [148, 194], [196, 194], [222, 193]])}`;
  return shell(u, 'Paper-cut scene: a dairy at Agnone below its hill town among woods and meadows, a cheesemaker stirring milk in a copper cauldron, pear-shaped caciocavallo hung in pairs on a pole and darker aged ones in a vaulted room behind', [sky(u, S, DAY, 250, 24) + clouds([60, 26, 1], [150, 36, 0.8], [296, 40, 0.6]) + birds([104, 48, 0.7], [116, 42, 0.6]), back, mid, dairy, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu agnone. */
export const HS_AGNONE: Record<string, [number, number]> = { 'In pairs': [186, 126], Ageing: [286, 140] };
