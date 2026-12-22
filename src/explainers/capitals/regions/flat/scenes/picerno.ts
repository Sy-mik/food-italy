// Scena dużej karty dla miejsca Picerno (regions/flat, tag picerno w cities/matera.ts), B-233 (22 grudnia 2026): pole
// 320 × 200, pięć arkuszy (./shell.ts), postacie z ./figures.ts. Treść z tagu: wieś ze stojakami lucaniki, zagroda świń,
// stół, przy którym powstają strascinati; fakty The sausage (kiełbasa wygięta w U, koper włoski w misce) i Strascinati
// (duża deska, makaron przeciągany palcami). Umowne: wygląd wsi i domu, ludzie i ubrania, dęby, góry, kolory.
import { fx, shell } from './shell';
import { bench, birds, clouds, DAY, farTrees, man, oak, pig, sky, stones, tiles, town, tufts, win } from './figures';

/** Lucanica przewieszona przez żerdź: kiełbasa w kształcie U, góra w (x, y). */
const lucanica = (x: number, y: number, d: number) => `<g class="a-swing" style="animation-delay:${d}s"><path d="M${x - 4} ${y}v17a4 5 0 008 0v-17" stroke="#8e3226" stroke-width="4.200" fill="none"/><path d="M${x - 5} ${y + 2}v14M${x + 3} ${y + 2}v14" stroke="#c4604c" stroke-width=".9"/><path d="M${x - 6} ${y + 6}h4M${x + 2} ${y + 9}h4" stroke="#e8d3b0" stroke-width=".7"/></g>`;
/** Strascinato na desce: owalny płatek z rowkami od palców. */
const strascinato = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse class="c-pasta o" rx="4.200" ry="1.600"/><path d="M-3-.4h6M-3 .5h6" stroke="#c09a4e" stroke-width=".4"/></g>`;

export function scenePicerno(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#a7b8c6" d="M0 88C18 78 34 70 54 72S90 84 110 78 146 58 168 60 206 76 228 72 276 56 320 66V200H0z"/>
  <path ${L} fill="#8ea3a3" d="M0 104C30 94 60 90 90 96S150 104 180 94 240 84 270 88 306 94 320 92V200H0z"/>${farTrees([[16, 103, 0.7], [196, 95, 0.7], [212, 92, 0.6], [262, 90, 0.7]], '#5f7a66')}`;
  const hill = `<path ${L} fill="#7f9a5c" d="M0 122C14 108 40 96 72 94S124 104 142 116 220 118 320 112V200H0z"/>
  <g ${O}>${town(98, [[40, 9, 8, 2], [50, 10, 11], [70, 11, 12, -1], [82, 9, 9], [92, 10, 8, 3]], [62, 23])}${town(107, [[30, 10, 9, 2], [42, 11, 9], [55, 10, 10], [67, 12, 9], [81, 10, 10], [93, 11, 8, 2]])}</g>
  <path ${L} fill="#9ca566" d="M0 134C40 124 90 122 140 126S240 128 320 122V200H0z"/>${farTrees([[12, 128], [122, 124], [138, 126, 1], [170, 127, 0.9]])}
  ${pig(O, 160, 135, 0.36, 1, -1)}${pig(O, 180, 137, 0.4, -1, -2.6)}${oak(196, 140, 1, -0.8)}`;
  const yard = `<path ${L} fill="#c9b48e" d="M0 150C60 144 140 146 200 144S290 146 320 144V200H0z"/><path d="M20 158h40M90 154h50M150 164h44M40 170h60M190 178h60" stroke="#b39d74" stroke-width=".8"/>
  <g ${O}><path class="c-stone o" d="M214 158V84h112v74z"/>${stones(214, 86, 112, 70)}${tiles(208, 86, 124, 17)}${win(232, 100)}${win(294, 100)}<path class="c-stone2 o" d="M258 158v-40c0-12 24-12 24 0v40z"/><path class="c-dark o" d="M261 158v-38c0-10 18-10 18 0v38z"/></g>
  <g ${O}><path class="c-wood o" d="M16 178l2-68h3.200l1 68zM134 178l1-68h3.200l2 68zM10 112h136v3.400H10z"/><path class="c-wood o" d="M18 146l18-32 2 1.200-18 32zM138 146l-18-32-2 1.200 18 32z"/></g>
  ${[34, 48, 62, 76, 90, 104, 118].map((x, i) => lucanica(x, 113, -i * 0.5)).join('')}
  ${man(O, 168, 181, 1.12, { top: '#4f7a8c', hat: 'cap', apron: true, arms: [[-13, -26, -20, -38], [8, -22, 6, -16]] })}
  ${man(O, 262, 178, 1.12, { top: '#a4553a', legs: '#5a4030', skirt: true, hat: 'scarf', apron: true, arms: [[-11, -22, -10, -15], [10, -22, 7, -15]] })}
  <g ${O}>${bench(212, 184, 100, 21)}<path class="c-straw o" d="M222 159.600h80l3 3.800h-86z"/></g>
  ${[[230, 161, -8], [239, 162.200, 6], [247, 160.600, -4], [277, 160.800, 8], [286, 162.200, -6], [295, 161, 4]].map(([x, y, a]) => strascinato(x, y, a)).join('')}<path class="c-pasta o" d="M254 162.400c2-2 14-2 16 0-2 1.400-14 1.400-16 0z"/>`;
  const front = `<path ${L} class="c-green" d="M0 180C60 176 120 180 180 184S280 182 320 185V200H0z"/>
  <ellipse cx="66" cy="189" rx="62" ry="5" fill="#7d6247" opacity=".7"/>${pig(O, 40, 190, 1.05, 1, 0)}${pig(O, 88, 191, 0.92, -1, -2.2)}
  <g ${O}><path class="c-wood o" d="M2 199v-22h3v22zM124 199v-22h3v22z"/><path class="c-wood o" d="M0 191.6h129v2H0z"/></g>
  <g ${O}><path fill="#b5643f" d="M152 184h18l-3 9h-12z"/><path class="c-leaf o" d="M153 184c1-5 4-5 5-2 2-5 5-4 6-1 2-3 5-1 5 3z"/></g>${tufts([[180, 193], [210, 191], [262, 193], [300, 192]])}`;
  return shell(u, 'Paper-cut scene: a yard at Picerno below its hill village, with U-shaped lucanica sausages hung over a long wooden pole, a sausage maker beside them, a woman dragging strascinati on a board outside a stone house, and pink pigs in a pen in front', [sky(u, S, DAY, 268, 26) + clouds([70, 28, 1], [168, 44, 0.8], [220, 18, 0.6]) + birds([120, 52, 0.8], [134, 46, 0.6]), back, hill, yard, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu picerno. */
export const HS_PICERNO: Record<string, [number, number]> = { 'The sausage': [76, 138], Strascinati: [236, 172] };
