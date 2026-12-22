// Scena dużej karty dla miejsca Tropea (regions/flat, tag tropea w cities/catanzaro.ts), B-235 (22 grudnia 2026).
// Treść z tagu: pola czerwonej cebuli, stragan z warkoczami cebuli, wysokie domy Tropei na klifie nad białą plażą; fakt
// Where (pola wzdłuż wybrzeża). Sanktuarium na skale jak w winiecie calabria.ts.
// Umowne: wygląd domów, sanktuarium i straganu, sprzedawczyni, rolnik i ubrania, łodzie, kolory.
import { fx, shell } from './shell';
import { birds, clouds, DAY, man, sky, tufts } from './figures';

const onion = (x: number, y: number, s: number, a = 0, c = '#8e2c55') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path fill="${c}" d="M0-7c1 2 6 3 6 7.500C6 4 3 5.500 0 5.500S-6 4-6 .5C-6-4-1-5 0-7z"/><path d="M-3.500 2c-.6-3 1-5 2.800-6M0 4.500V-4M3.500 2c.6-3-1-5-2.800-6" stroke="#c46a94" stroke-width=".7" fill="none"/><path d="M-1.500 5.500l-.6 1.600M0 5.500v2M1.500 5.500l.6 1.600" stroke="#d9c49a" stroke-width=".5"/></g>`;
/** Warkocz: słomiany splot i cebule na przemian. */
const braid = (x: number, y: number, n: number, d: number) => `<g class="a-swing" style="animation-delay:${d}s"><path d="M${x} ${y - 3}v${n * 6.500 + 3}" stroke="#d9b45a" stroke-width="3" stroke-linecap="round"/>${Array.from({ length: n }, (_, i) => onion(x + (i % 2 ? 3.600 : -3.600), y + 7 + i * 6.200, 0.82, i % 2 ? -24 : 24, i % 3 ? '#8e2c55' : '#a63c68')).join('')}</g>`;
/** Roślina cebuli na polu: rurkowe liście i czubek bulwy. */
const plant = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0c-1-5-3-9-6-12M0 0c0-6 0-11-1-16M0 0c1-5 3-9 6-13M0 0c2-3 5-6 8-7" stroke="#6f9a3a" stroke-width="1.700" stroke-linecap="round" fill="none"/><path fill="#8e2c55" d="M-4 1.500c0-4 8-4 8 0z"/></g>`;

export function sceneTropea(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#6fb3c4" d="M0 88h320v112H0z"/><path class="a-ripple" d="M10 95h14M50 99h12M92 94h16M24 106h12M80 109h14M126 101h12M130 112h10" stroke="#eaf5f2" stroke-width="1" stroke-linecap="round"/><path fill="#fbf4e4" d="M28 90l7-14v14zM36 90V74l9 16z"/><path fill="#8f5d28" d="M25 90h22l-3 3.400H28z"/>
  <path fill="#a9bcc4" d="M0 88c10-5 18-6 28-4 8-3 14-1 20 4z"/>`;
  const housesOnCliff: [number, number, number, string][] = [[180, 15, 40, '#efe0b8'], [195, 16, 48, '#e4c07a'], [211, 14, 43, '#ead0a8'], [225, 17, 54, '#f0e4cb'], [242, 15, 46, '#dfae84'], [257, 16, 52, '#efe0b8'], [273, 15, 45, '#e4c07a'], [288, 17, 50, '#ead0a8'], [305, 17, 42, '#f0e4cb']];
  const cliff = `<g ${O}><path class="c-cliff o" d="M80 130c2-16 5-30 11-37 7-5 25-5 31 1 6 8 9 21 10 36z"/><path class="c-cliff2" opacity=".55" d="M92 128l4-24h4l-2 24zM114 128l-1-26h4l4 26z"/><path fill="#f7f1e2" d="M92 94V78l13-9 13 9v16z"/><path fill="#cdb48a" d="M90 79l15-11 15 11-1.600 1.800L105 71l-13.400 9.800z"/><path fill="#f0e6cf" d="M118 94V66h9v28z"/><path fill="#c4683f" d="M117 66c0-7 11-7 11 0z"/><path class="c-dark" d="M101.500 94v-8c0-4.500 7-4.500 7 0v8zM120.700 70h3.600v5h-3.600z"/><circle class="c-dark" cx="105" cy="78" r="1.700"/><path fill="#7a8a4a" d="M82 112c-3-5 1-9 5-8 2-3 6-2 7 1-2 5-7 8-12 7zM122 104c0-4 5-5 7-2 3 1 3 5 1 7-4 0-7-2-8-5z"/></g>
  <g ${O}><path class="c-cliff o" d="M160 146c4-14 8-36 16-48h148v50z"/><path class="c-cliff2" opacity=".5" d="M178 142l6-38h5l-4 38zM206 144l3-42h6l-3 42zM238 144l1-40h5v40zM268 142l2-40h6l-2 40zM298 142l0-38h6l1 38z"/>
  ${housesOnCliff.map(([x, w, h, c]) => `<path fill="${c}" d="M${x} 100v-${h}h${w}v${h}z"/><path class="c-roof o" d="M${x - 1} ${100.600 - h}l1.600-3.600h${w - 1.200}l1.600 3.600z"/>${Array.from({ length: Math.floor((h - 6) / 11) }, (_, r) => [0.24, 0.62].map((k) => `<path class="c-dark" opacity=".6" d="M${(x + w * k).toFixed(1)} ${100 - h + 6 + r * 11}h2.600v5h-2.600z"/>`).join('')).join('')}`).join('')}</g>
  <path ${L} fill="#f6eed8" d="M0 128C40 120 90 122 130 126S180 138 220 140L320 142V200H0z"/><path d="M0 125C40 117 88 119 128 123" stroke="#fdfaf0" stroke-width="2" fill="none"/>${[[34, 129, '#b8321f'], [54, 130, '#e9b949'], [146, 135, '#5f8fb8']].map(([x, y, c]) => `<path d="M${x} ${y}v-8" stroke="#8f5d28" stroke-width=".9"/><path fill="${c}" d="M${+x - 6} ${+y - 7}c1-4 11-4 12 0z"/>`).join('')}`;
  const fieldRows = ([[146, 0.4, 9], [154, 0.55, 12], [165, 0.75, 16]] as const).map(([y, s, st], r) => `<path d="M0 ${y + 1.500}h230" stroke="#8a5a36" stroke-width="${1.600 + r * 0.6}"/>${Array.from({ length: Math.ceil(196 / st) }, (_, i) => plant(5 + i * st + r * 3, y, s)).join('')}`).join('');
  const fields = `<path ${L} fill="#b5804e" d="M0 140C60 136 130 142 190 146S280 146 320 148V200H0z"/>${fieldRows}
  ${man(O, 92, 172, 0.96, { top: '#e9b949', legs: '#4a5a68', hat: 'straw', arms: [[11, -24, 13, -13], [-9, -22, -11, -12]] })}<g>${onion(79, 160, 0.9, 10)}${onion(84, 162, 0.9, -14)}</g>
  <g ${O}><path class="c-wood o" d="M184 188v-86h3.600v86zM310 188v-86h3.600v86z"/><path fill="#fbf4e4" d="M180 92h138l7 15H173z"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path fill="#8e2c55" d="M${180 + i * 20} 92h10l${(-2 + i * 0.6).toFixed(1)} 15h-11z"/>`).join('')}<path class="c-wood o" d="M184 111h130v2.800H184z"/></g>
  ${[196, 210, 224, 274, 288, 302].map((x, i) => braid(x, 115, 5 + (i % 2), -i * 0.5)).join('')}
  ${man(O, 249, 186, 1.260, { top: '#6fa38f', legs: '#4a3a4a', skirt: true, hat: 'scarf', apron: true, arms: [[-12, -24, -13, -17], [12, -24, 13, -17]] })}`;
  const front = `<path ${L} class="c-green" d="M0 180C60 175 120 178 180 183S280 181 320 183V200H0z"/>
  <g ${O}><path class="c-wood o" d="M184 200v-16h132v16z"/><path fill="#a9763c" d="M179 179h142v5.600H179z"/><path d="M206 185v15M230 185v15M254 185v15M278 185v15M300 185v15" stroke="#6e4a1e" stroke-width=".9"/></g>
  ${[190, 203, 216, 229, 268, 281, 294, 307].map((x, i) => onion(x, 174.500, 1, i % 2 ? 8 : -8, i % 3 ? '#8e2c55' : '#a63c68')).join('')}${[196.500, 209.500, 222.500, 274.500, 287.500, 300.500].map((x, i) => onion(x, 165.500, 1, i % 2 ? -10 : 6, i % 2 ? '#8e2c55' : '#a63c68')).join('')}
  <g>${plant(20, 188, 1.500)}${plant(54, 190, 1.500)}</g><g ${O}><path class="c-straw o" d="M96 178h52l-6 16h-40z"/><path d="M97.500 183h49M100 188.500h44" stroke="#a8843a" stroke-width=".9"/></g>${[104, 116, 128, 140].map((x, i) => onion(x, 175, 1.050, i * 12 - 18, i % 2 ? '#a63c68' : '#8e2c55')).join('')}${tufts([[4, 194], [74, 194], [158, 194]])}`;
  return shell(u, 'Paper-cut scene: Tropea’s tall houses on the cliff above a white beach, a church on its rock by the sea, fields of red onions with a farmer, and a striped market stall hung with onion braids', [sky(u, S, DAY, 60, 26) + clouds([124, 32, 1], [206, 22, 0.7], [288, 26, 0.8]) + birds([148, 56, 0.8], [160, 50, 0.6]), back, cliff, fields, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu tropea. */
export const HS_TROPEA: Record<string, [number, number]> = { Where: [40, 158] };
