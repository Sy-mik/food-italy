// Scena dużej karty dla miejsca Capracotta (regions/flat, tag capracotta w cities/campobasso.ts), B-234 (22 grudnia 2026).
// Treść z tagu: miasteczko na 1421 m, łąka Prato Gentile i pezzata, święto gotowanej baraniny; fakty The shepherds
// (pasterz ze stadem idącym trawiastym szlakiem) i The flocks (kościół Madonna di Loreto, spod którego ruszały stada).
// Umowne: wygląd kościoła i miasteczka, liczba kotłów, chorągiewki, ludzie i ubrania, jodły, góry, kolory.
import { fx, shell } from './shell';
import { bench, birds, clouds, DAY, man, pot, sheep, sky, steam, town, tufts } from './figures';

const fir = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-1.200 0v-6h2.400v6z"/><g class="a-sway" style="animation-delay:${d}s"><path class="c-pine o" d="M0-42l7 12h-3l7 11h-3.500l7.500 14h-30l7.500-14h-3.500l7-11h-3z"/><path class="c-green2" opacity=".6" d="M0-42l3 5-4 7 2 11-5 14h-6l5.500-14h-3l7-11h-3z"/></g></g>`;

export function sceneCapracotta(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#a7b8c6" d="M0 70L26 54 48 62 78 40 104 58 132 50 160 68 196 46 226 58 258 42 290 60 320 52V200H0z"/>
  <path ${L} fill="#869cab" d="M0 88C30 76 58 72 84 80S136 94 164 86 220 70 250 76 300 88 320 84V200H0z"/><path ${L} fill="#6f8c6a" d="M0 102C40 92 80 92 120 98S200 96 236 88 296 86 320 90V200H0z"/>
  <g ${O}>${town(92, [[214, 9, 9, 3], [224, 10, 11, 1], [235, 10, 9], [252, 10, 11], [263, 10, 9], [274, 10, 11, 1], [285, 9, 8, 2]], [246, 22])}</g>`;
  const mid = `<path ${L} fill="#9db163" d="M0 116C50 108 110 108 160 112S270 104 320 104V200H0z"/>${[[186, 114, 0.5], [197, 112, 0.62], [208, 113, 0.5], [300, 107, 0.6], [311, 109, 0.72]].map(([x, y, s], i) => fir(x, y, s, -i)).join('')}
  <path fill="#c3c98a" d="M0 150C40 136 84 128 104 114l12 0C104 132 70 146 30 164z"/>
  <g ${O}><path fill="#f3e9d2" d="M104 114V92h26v22z"/><path fill="#b47258" d="M101.500 93l15.500-9 15.500 9z"/><path fill="#ead9b8" d="M130 114V80h8v34z"/><path fill="#b47258" d="M129 80l5-7 5 7z"/><path d="M134 73v-5M132.200 70h3.600" stroke="#6e5a48" stroke-width=".9"/><path fill="#4a3626" d="M113.500 114v-8c0-5 7-5 7 0v8zM132.500 84h3v5h-3z"/><circle cx="117" cy="96" r="2.200" fill="#6e5a48"/></g>
  ${sheep(O, 96, 123, 0.34, -1, 0)}${sheep(O, 86, 128, 0.4, -1, -1.500)}${sheep(O, 100, 129, 0.38, -1, -3)}${sheep(O, 70, 134, 0.48, -1, -2)}${sheep(O, 84, 137, 0.5, -1, -0.8)}
  <path ${L} fill="#8b9f55" d="M0 142C60 146 110 138 170 136S280 130 320 128V200H0z"/>${sheep(O, 54, 149, 0.62, -1, -1)}${sheep(O, 74, 153, 0.66, -1, -2.600)}
  ${man(O, 98, 158, 0.86, { top: '#6b4a30', legs: '#3a2c22', hat: 'cap', f: -1, arms: [[11, -26, 13, -22], [-8, -22, -7, -14]] })}<path ${O} d="M86.800 158l0-34c0-4-5-4-5 0" stroke="#8f5d28" stroke-width="1.600" fill="none" stroke-linecap="round"/>`;
  const flags = `<path d="M150 116Q196 134 242 116T330 112" stroke="#8a6a3a" stroke-width=".9" fill="none"/>${[[160, 119.500], [174, 123], [188, 125], [202, 125], [216, 123], [230, 120], [252, 113], [266, 110], [280, 109], [294, 109.500], [308, 110.500]].map(([x, y], i) => `<path class="a-swing" style="animation-delay:${-i * 0.3}s" fill="${['#b8321f', '#fbf4e4', '#5f8fb8', '#e9b949'][i % 4]}" d="M${x - 3.500} ${y}h7l-3.500 7z"/>`).join('')}`;
  const feast = `<path ${L} fill="#9ca952" d="M0 166C50 162 100 160 160 158S280 154 320 154V200H0z"/>${flags}<path class="c-wood o" d="M148 162v-47h2.600v47z"/>
  ${pot(O, 184, 180, 0.92, '#d9c08a')}${pot(O, 238, 178, 0.92, '#d9c08a')}${steam(184, 144, 3.200)}${steam(238, 142, 3.200)}${[[178, 149], [186, 148.600], [232, 147], [241, 146.800]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.800" ry="1.300" fill="#a9683f"/>`).join('')}
  ${man(O, 212, 180, 1.120, { top: '#b8321f', legs: '#4a3a2a', hat: 'cook', apron: true, arms: [[-11, -28, -18, -31], [11, -28, 17, -31]] })}`;
  const front = `<path ${L} class="c-green" d="M0 180C60 177 120 181 180 184S280 182 320 183V200H0z"/>
  ${man(O, 284, 187, 1.180, { top: '#5f8fb8', legs: '#6a4a5a', skirt: true, hat: 'bun', arms: [[-12, -24, -10, -19], [10, -24, 6, -19]] })}<g ${O}><ellipse class="c-white o" cx="282" cy="164.500" rx="7.500" ry="2"/><path fill="#a9683f" d="M277 164c1-4 9-4 10 0z"/></g>
  <g ${O}>${bench(250, 194, 74, 21)}</g>${[262, 304].map((x) => `<g ${O}><ellipse class="c-white o" cx="${x}" cy="169.500" rx="9" ry="2.200"/><path fill="#a9683f" d="M${x - 6} 169c0-4 4-5 6-3 2-2 6-1 6 3z"/><path d="M${x + 3} 165.500l5-3" stroke="#f3e9d2" stroke-width="1.600" stroke-linecap="round"/></g>`).join('')}<path class="c-bread o" d="M276 170c0-6 14-6 14 0z"/>
  ${sheep(O, 34, 189, 1.300, 1, -0.500)}${sheep(O, 78, 190, 1.150, -1, -2.600)}${sheep(O, 122, 191, 1.050, 1, -3.800)}${fir(4, 184, 1.500, -1)}${tufts([[52, 193], [98, 194], [148, 193], [206, 194], [238, 193]])}
  ${[[60, 191], [142, 192], [226, 192]].map(([x, y]) => `<path d="M${x} ${y}v-6" stroke="#55632a" stroke-width=".7"/><circle class="c-white" cx="${x}" cy="${y - 6.400}" r="1.200"/>`).join('')}`;
  return shell(u, 'Paper-cut scene: the pezzata feast on the mountain meadow of Prato Gentile at Capracotta, two big copper pots of mutton over fires, plates on a table, and a shepherd leading a flock along a grassy track from a small church', [sky(u, S, DAY, 164, 24) + clouds([50, 24, 0.9], [226, 22, 0.8], [292, 32, 0.7]) + birds([108, 34, 0.7], [120, 28, 0.6]), back, mid, feast, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu capracotta. */
export const HS_CAPRACOTTA: Record<string, [number, number]> = { 'The shepherds': [118, 142], 'The flocks': [90, 104] };
