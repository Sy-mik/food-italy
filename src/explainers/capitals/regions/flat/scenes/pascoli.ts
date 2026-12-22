// Scena dużej karty dla pastwisk podolica (regions/flat, tag pascoli w cities/matera.ts), B-233 (22 grudnia 2026).
// Treść z tagu: krowy podolica wśród dębów na wyżynie, kamienna chata z caciocavallo wiszącym parami; fakty The milk
// (skopek mleka), Aged (najciemniejsze sery w głębi chaty) i The breed (krowa z przodu). Rasa: szara sierść i długie rogi.
// Umowne: wygląd chaty, pasterz i jego ubranie, mur, góry, kolory.
import { fx, shell } from './shell';
import { birds, cacioPair, clouds, cow, DAY, farTrees, man, oak, sky, stones, tiles, tufts } from './figures';

const GREY = { c: '#b9b3a6', sh: '#958e80', horn: true };

export function scenePascoli(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#a7b8c6" d="M0 78C22 66 40 58 62 62S96 80 120 74 158 48 182 52 220 74 246 70 292 52 320 58V200H0z"/>
  <path ${L} fill="#8ea3b3" d="M0 94C30 86 56 82 86 88S140 100 172 92 236 78 264 82 304 92 320 90V200H0z"/>
  <path ${L} fill="#7f9a6c" d="M0 108C30 100 70 98 104 104S170 110 204 104 280 96 320 102V200H0z"/>${farTrees([[14, 106], [30, 103], [44, 102, 0.6], [118, 107], [134, 109], [152, 108, 0.6], [196, 106], [212, 104], [300, 102], [314, 103]])}`;
  const mid = `<path ${L} fill="#b2b57c" d="M0 120C40 114 90 116 140 118S250 112 320 116V200H0z"/>${cow(O, 60, 121, 0.3, 1, -1, GREY)}${cow(O, 88, 120, 0.28, -1, -3, GREY)}${cow(O, 150, 121, 0.3, 1, -2, GREY)}
  <path ${L} fill="#9ca566" d="M0 134C50 128 110 130 160 132S270 126 320 130V200H0z"/>${oak(26, 140, 1.15, -0.6)}${oak(120, 138, 0.95, -1.8)}${oak(152, 140, 0.8, -2.6, 'c-olive')}
  ${cow(O, 82, 143, 0.56, 1, -0.8, GREY)}${cow(O, 136, 151, 0.62, -1, -2.8, GREY)}`;
  const hut = `<path ${L} fill="#8b9a58" d="M0 158C50 152 110 154 160 156S270 150 320 152V200H0z"/>
  <g ${O}><path class="c-stone o" d="M184 178V104h122v74z"/>${stones(184, 106, 122, 70, '#c9bda6', '#a99b84')}${tiles(177, 107, 136, 20, 'c-stone3', '#7d6847')}
    <path class="c-stone2 o" d="M200 178v-44c0-3 2-5 5-5h62c3 0 5 2 5 5v44z"/><path class="c-dark o" d="M204 178v-42c0-2 1-3 3-3h58c2 0 3 1 3 3v42z"/><path fill="#7a5530" d="M204 138h64v2.400h-64zM204 157h64v1.800h-64z"/></g>
  ${[214, 230, 246, 260].map((x, i) => cacioPair(x, 140, 0.82, i > 1 ? '#c8924a' : '#e9d18e', -i * 0.6)).join('')}
  ${[212, 226, 240, 254].map((x, i) => cacioPair(x + 1, 158.500, 0.8, i === 3 ? '#a56f35' : '#d9b45a', -i * 0.7)).join('')}
  ${man(O, 290, 183, 1.12, { top: '#5a6b3a', legs: '#4a3a2a', hat: 'straw', arms: [[-12, -24, -13, -13], [10, -22, 8, -14]] })}
  <g ${O}><path class="c-wood o" d="M268 172h12l-1.400 12h-9.200z"/><path d="M268.600 176h10.800M269.200 180.400h9.800" stroke="#5e3c17" stroke-width=".7"/><ellipse class="c-white o" cx="274" cy="172" rx="6" ry="1.500"/><path d="M268 172q6-9 12 0" stroke="#5e3c17" fill="none"/></g>
  ${oak(8, 172, 1.700, -1.400)}`;
  const front = `<path ${L} class="c-green" d="M0 182C60 178 120 181 180 183S280 181 320 184V200H0z"/>
  ${cow(O, 86, 191, 1.350, 1, 0, GREY)}${cow(O, 174, 189, 0.86, -1, -2.400, GREY)}${tufts([[22, 193], [36, 191], [128, 194], [206, 192], [232, 194], [280, 192], [304, 194]])}
  ${[[44, 192], [198, 192], [252, 193]].map(([x, y]) => `<path d="M${x} ${y}v-6" stroke="#55632a" stroke-width=".7"/><circle class="c-white" cx="${x}" cy="${y - 6.400}" r="1.200"/>`).join('')}`;
  return shell(u, 'Paper-cut scene: grey long-horned Podolica cows grazing among oaks in the uplands of Basilicata, and a stone hut with pairs of caciocavallo hanging inside, a herder with a pail of milk at the door', [sky(u, S, DAY, 50, 26) + clouds([130, 30, 1], [236, 22, 0.8], [292, 42, 0.6]) + birds([180, 40, 0.8], [194, 34, 0.6]), back, mid, hut, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu pascoli. */
export const HS_PASCOLI: Record<string, [number, number]> = { 'The milk': [254, 171], Aged: [254, 148], 'The breed': [66, 160] };
