// Scena dużej karty dla miejsca Spilinga (regions/flat, tag spilinga w cities/catanzaro.ts), B-235 (22 grudnia 2026).
// Treść z tagu: wędzarnia z ’nduja i sznurami papryczek na zewnątrz, stół z ręcznie skręcaną fileja; fakty ’Nduja i Fileja
// (pasek ciasta skręcany na cienkim pręciku, virgula). Umowne: wygląd wędzarni i wsi, ludzie i ubrania, misa z papryką,
// płaskowyż, morze w oddali, kolory.
import { fx, shell } from './shell';
import { bench, birds, clouds, DAY, farTrees, man, oak, sky, steam, stones, tiles, town, tufts } from './figures';

/** ’Nduja: gruba czerwona kiełbasa w siatce sznurka, wisi od (x, y). */
const nduja = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-swing" style="animation-delay:${d}s"><path d="M0-3v5" stroke="#d9c49a" stroke-width="1.200"/><path fill="#a2311f" d="M0 1c-3 0-4 2-5.500 5-2.500 5-3 14-1.500 20 1 4 4 6 7 6s6-2 7-6c1.500-6 1-15-1.500-20C4 3 3 1 0 1z"/><path fill="#c9503a" opacity=".7" d="M-4 8c-1.500 5-1.600 11-.6 16l1.800-.4c-.8-5-.6-10 .6-15z"/><path d="M-5.500 7h11M-7 14h14M-7.400 21h14.800M-5.500 28h11M0 1v31" stroke="#e8d3b0" stroke-width=".8" fill="none"/></g></g>`;
const chilli = (x: number, y: number, n: number, d: number) => `<g class="a-swing" style="animation-delay:${d}s"><path d="M${x} ${y - 2}v${n * 4 + 2}" stroke="#d9b45a" stroke-width=".8"/>${Array.from({ length: n }, (_, k) => [-1, 1].map((f) => `<path fill="${(k + f) % 3 ? '#c7271b' : '#a51f1a'}" d="M${x} ${y + k * 4}c${2.600 * f} 0 ${4 * f} 2 ${4.400 * f} 6 ${-2 * f} 0 ${-4 * f} -2 ${-4.400 * f} -6z"/>`).join('')).join('')}</g>`;
/** Fileja: skręcony wałeczek makaronu. */
const fileja = (x: number, y: number, a: number) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-6 0q1.500-1.800 3 0t3 0 3 0 3 0" stroke="#ecd08a" stroke-width="2.600" stroke-linecap="round" fill="none"/><path d="M-4.500 .8l1.500-1.600M-1.500 .8L0-.8M1.500 .8L3-.8" stroke="#b8924a" stroke-width=".6"/></g>`;

export function sceneSpilinga(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#86b8c6" d="M0 84h320v116H0z"/><path class="a-ripple" d="M12 89h12M44 92h10M80 88h12" stroke="#eaf5f2" stroke-width="1" stroke-linecap="round"/><path ${L} fill="#a3b58a" d="M0 98C30 92 70 90 110 92S200 78 240 78 300 82 320 80V200H0z"/>
  <path ${L} fill="#7f9a5c" d="M0 110C40 102 90 100 140 104S240 98 320 96V200H0z"/>${town(104, [[34, 10, 9, 2], [45, 11, 11], [64, 11, 10], [76, 10, 11, 1], [87, 10, 8, 2]], [57, 22])}${farTrees([[14, 108], [106, 102], [122, 103, 1], [140, 104, 0.7]])}`;
  const mid = `<path ${L} fill="#b2b567" d="M0 122C50 114 110 116 160 118S280 112 320 114V200H0z"/><path d="M14 124l60-5M20 130l80-8M90 128l50-6" stroke="#98a052" stroke-width="1"/>${oak(18, 138, 1.050, -0.500, 'c-olive')}${oak(48, 134, 0.8, -1.600, 'c-olive')}${oak(108, 136, 0.9, -2.400)}`;
  const smokehouse = `<path ${L} fill="#c9b48e" d="M0 152C50 147 110 149 170 149S280 146 320 147V200H0z"/><path d="M12 160h56M60 168h50M20 177h40" stroke="#b39d74" stroke-width=".8"/>
  <g ${O}><path class="c-stone3 o" d="M282 66V38h16v28z"/><path class="c-stone2 o" d="M279 39h22v-3.400h-22z"/><path class="c-stone2 o" d="M134 172V82h192v90z"/>${stones(134, 84, 192, 86, '#b89b6e', '#a98f66')}${tiles(127, 84, 206, 22)}
    <path class="c-stone o" d="M268 172v-44c0-3 2-5 5-5h30c3 0 5 2 5 5v44z"/><path class="c-dark o" d="M272 172v-42c0-2 1-3 3-3h26c2 0 3 1 3 3v42z"/></g>${steam(290, 28, 4.600)}<ellipse class="a-glow" cx="288" cy="168" rx="10" ry="3.600" fill="#f2a03c"/>${[284, 289, 293].map((x, i) => `<circle class="a-ember" style="animation-delay:${-i * 0.4}s" cx="${x}" cy="167" r="1.200" fill="#f2892c"/>`).join('')}${nduja(281, 131, 0.5, -1)}${nduja(295, 131, 0.5, -1.800)}
  <g ${O}><path class="c-wood o" d="M138 96h124v3.200H138zM144 88h2.600v9H144zM254 88h2.600v9h-2.600z"/></g>
  ${[146, 252].map((x, i) => chilli(x, 101, 12, -i * 0.7)).join('')}${[166, 187, 208, 229].map((x, i) => nduja(x, 101, 1.180, -i * 0.5)).join('')}
  ${man(O, 238, 184, 1.220, { top: '#4f7a8c', legs: '#3a2c22', hat: 'cap', apron: true, arms: [[-11, -33, -10, -41], [10, -22, 8, -14]] })}`;
  const front = `<path ${L} fill="#b89f70" d="M0 180C60 177 130 180 190 182S280 180 320 182V200H0z"/>${man(O, 92, 190, 1.260, { top: '#8c5a7a', legs: '#4a3a2a', skirt: true, hat: 'bun', apron: true, arms: [[-12, -23, -9, -16], [12, -23, 9, -16]] })}
  <g ${O}>${bench(28, 197, 134, 25)}<path class="c-straw o" d="M38 169h114l3 4H35z"/></g><path d="M78 168.500h28" stroke="#6e4a1e" stroke-width="1.300" stroke-linecap="round"/><path d="M85 168.500q2-3 4 0t4 0 4 0" stroke="#ecd08a" stroke-width="2.800" fill="none"/>
  ${[[44, 170, 6], [55, 171.500, -8], [66, 170, 4], [50, 167, -4], [61, 167, 10], [118, 170.500, -6]].map(([x, y, a]) => fileja(x, y, a)).join('')}<g ${O}><path fill="#b5643f" d="M130 169c-3-3-4-6-4-9h26c0 3-1 6-4 9z"/><ellipse fill="#a2311f" cx="139" cy="160" rx="12" ry="2.400"/><path fill="#c7271b" d="M131 160c1-5 15-5 16 0z"/></g>
  <g ${O}><path class="c-wood o" d="M180 193v-13h40v13z"/><path d="M180 186.500h40M193 180v13M207 180v13" stroke="#6e4a1e" stroke-width=".8"/></g>${[184, 191, 198, 205, 212, 217].map((x, i) => `<path fill="${i % 2 ? '#c7271b' : '#a51f1a'}" transform="translate(${x} 180) rotate(${i * 23 - 60})" d="M-1.600 0c0-3 3.200-3 3.200 0L.4 9z"/>`).join('')}${[186, 195, 204, 213].map((x, i) => `<path fill="#c7271b" transform="translate(${x} 176) rotate(${80 + i * 14})" d="M-1.600-4c0-3 3.200-3 3.200 0L.4 5z"/>`).join('')}${tufts([[8, 194], [246, 193], [300, 194]], '#8a7440')}`;
  return shell(u, 'Paper-cut scene: a stone smokehouse at Spilinga with fat red ’nduja sausages and strings of chilli hanging outside, a man checking them, and a woman rolling fileja around a thin rod at a table', [sky(u, S, DAY, 46, 26) + clouds([110, 28, 1], [196, 34, 0.8], [246, 18, 0.6]) + birds([84, 52, 0.8], [98, 46, 0.6]), back, mid, smokehouse, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu spilinga (z apostrofem ’). */
export const HS_SPILINGA: Record<string, [number, number]> = { '’Nduja': [198, 150], Fileja: [28, 158] };
