// Wspólne postacie i plany scen dużej karty Basilicaty, Molise i Kalabrii (B-233, 22 grudnia 2026): poziom szczegółu scen
// Sardynii (gavoi.ts), czyli pięć pasów nieba, dwa–trzy grzbiety, miasteczko w oddali, zwierzęta i ludzie w kilku skalach.
// Klocki z ../kit.ts są rysowane dla winiet 100 × 80 i powiększone wyglądają na kanciaste, więc na pierwszym planie stoją te.
// Każda postać stoi stopami w (x, y), `s` skaluje, `f = -1` odbija, `O` to filtr cienia przedmiotu z fx().
import { cloud } from './shell';

const at = (x: number, y: number, s = 1, f = 1) => `transform="translate(${x} ${y}) scale(${s * f} ${s})"`;

/** Niebo: pięć pasów `tones` od góry i słońce w (sx, sy). */
export const sky = (u: string, S: string, tones: string[], sx: number, sy: number) => `<rect width="320" height="200" fill="${tones[0]}"/>
  <path ${S} fill="${tones[1]}" d="M0 24c40-3 80 2 120 0s80-4 120-1 60 3 80 0v177H0z"/><path ${S} fill="${tones[2]}" d="M0 42c30-3 70 2 110-1s90-3 130 0 60 3 80 0v159H0z"/>
  <path ${S} fill="${tones[3]}" d="M0 58c40-2 80 2 120 0s80-3 120 0 60 2 80-1v143H0z"/><path ${S} fill="${tones[4]}" d="M0 72c40-2 80 1 120 0s80-2 120 0 60 1 80 0v130H0z"/>
  <circle class="a-glow" cx="${sx}" cy="${sy}" r="42" fill="url(#fm-sun-${u})"/><circle cx="${sx}" cy="${sy}" r="9.6" fill="#fff6d6"/>`;
export const DAY = ['#78a9c6', '#8fb9d0', '#a8c8d7', '#c2d7dc', '#dbe4da'];
export const WARM = ['#9cc4d6', '#b4d2dc', '#cddfdd', '#e6e5cd', '#f3e2bb'];
export const clouds = (...c: [number, number, number][]) => c.map(([x, y, s], i) => cloud(x, y, s, -i * 3)).join('');
export const birds = (...b: [number, number, number][]) => b.map(([x, y, s], i) => `<g ${at(x, y, s)}><g class="a-bob" style="animation-delay:${-i * 1.2}s"><path class="l" d="M-6 0q3-3.4 6 0 3-3.4 6 0"/></g></g>`).join('');

/** Drzewa w oddali, bez ruchu. */
export const farTrees = (pts: number[][], fill = '#4f6a45') => pts.map(([x, y, s = 0.8]) => `<path ${at(x, y, s)} fill="${fill}" d="M-6-2c-2-4 1-7 4-6 1-3 6-3 7 0 3 0 4 4 2 6-2 2-11 2-13 0z"/>`).join('');
/** Dąb: pień i dwie warstwy korony, chwieje się od podstawy. */
export const oak = (x: number, y: number, s = 1, d = 0, a = 'c-green2', b = 'c-green') => `<g ${at(x, y, s)}><path class="c-wood o" d="M-1.8 0c.8-4 .8-8 .2-12h3.2c-.6 4-.4 8 .4 12z"/><g class="a-sway" style="animation-delay:${d}s"><path class="${a} o" d="M-13-10c-5-5-1-13 6-12 2-7 13-8 16-1 6-1 10 6 6 12-4 4-24 5-28 1z"/><path class="${b}" opacity=".55" d="M-8-15c1-4 6-5 8-2 2-3 7-1 7 2-3 2-12 2-15 0z"/></g></g>`;
/** Domy miasteczka w oddali: [x, szerokość, wysokość] od podstawy y; `t`: wieża kościoła [x, wysokość]. */
export const town = (y: number, houses: number[][], t?: number[], walls = ['#ead9b8', '#dcc6a0', '#f0e4cb']) => `${t ? `<path fill="${walls[1]}" d="M${t[0]} ${y}v-${t[1]}h5v${t[1]}z"/><path fill="#b47258" d="M${t[0] - 0.8} ${y - t[1]}l3.3-4.6 3.3 4.6z"/><path fill="#6e5a48" d="M${t[0] + 1.7} ${y - t[1] + 2.4}h1.6v2.6h-1.6z"/>` : ''}
  ${houses.map(([x, w, h, dy = 0], i) => `<path fill="${walls[i % 3]}" d="M${x} ${y + dy}v-${h}h${w}v${h}z"/><path fill="${i % 2 ? '#b47258' : '#c07d5f'}" d="M${x - 0.8} ${y + dy - h + 0.2}l${w / 2 + 0.8}-3 ${w / 2 + 0.8} 3z"/><path fill="#6e5a48" d="M${x + w * 0.24} ${y + dy - h * 0.66}h1.5v2h-1.5zM${x + w * 0.62} ${y + dy - h * 0.66}h1.5v2h-1.5z"/>`).join('')}`;
/** Kępki trawy na pasie z przodu. */
export const tufts = (pts: number[][], c = '#55632a') => `<path d="${pts.map(([x, y]) => `M${x} ${y}l1-4 1 4M${x + 5} ${y - 0.6}l1-3 1 3`).join('')}" stroke="${c}" stroke-width=".9" fill="none"/>`;
/** Kamienie w ścianie (x, y = lewy górny róg): rozrzucone, w dwóch odcieniach. */
export const stones = (x: number, y: number, w: number, h: number, a = '#d9c6a0', b = '#c0a67a') => { const o: string[] = [];
  for (let r = 0; r * 6 < h - 3; r++) for (let i = 0; i * 13 < w - 9; i++) if ((r * 5 + i * 3) % 4 < 2) o.push(`<rect fill="${(r + i) % 2 ? a : b}" x="${x + 2 + i * 13 + (r % 2) * 4}" y="${y + 2 + r * 6}" width="${5.6 + ((r + i) % 3) * 1.2}" height="3.4" rx="1.4"/>`);
  return o.join(''); };
/** Dachówki: dach od x na szerokość w, okap na y, wysokość h. */
export const tiles = (x: number, y: number, w: number, h: number, c = 'c-roof', line = '#9a4c2c') => `<path class="${c} o" d="M${x} ${y}l5-${h}h${w - 10}l5 ${h}z"/><path d="${Array.from({ length: Math.floor(w / 6) - 1 }, (_, i) => `M${x + 6 + i * 6} ${y - 0.4}l${((w / 2 - 6 - i * 6) / w * 6).toFixed(1)}-${h - 1}`).join('')}M${x + 2.4} ${y - h / 2}h${w - 4.8}" stroke="${line}" stroke-width=".6" fill="none" opacity=".75"/>`;
/** Okno z okiennicami, lewy górny róg szyby w (x, y). */
export const win = (x: number, y: number, w = 10, h = 13, shut = 'c-green2') => `<path class="c-dark" opacity=".7" d="M${x} ${y}h${w}v${h}h-${w}z"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#e8d8b8" stroke-width=".8"/><path class="${shut} o" d="M${x - 4.6} ${y}h4.2v${h}h-4.2zM${x + w + 0.4} ${y}h4.2v${h}h-4.2z"/><path class="c-stone2 o" d="M${x - 2} ${y + h}h${w + 4}v1.8h-${w + 4}z"/>`;
/** Stół z desek: blat od x na szerokość w, nogi do y, wysokość h. */
export const bench = (x: number, y: number, w: number, h = 20) => `<path class="c-wood o" d="M${x + 4} ${y}v-${h - 4}h2.8v${h - 4}zM${x + w - 6.8} ${y}v-${h - 4}h2.8v${h - 4}z"/><path class="c-wood o" d="M${x + 3} ${y - h - 4}h${w - 6}l3 5h-${w}z"/><path fill="#a9763c" d="M${x} ${y - h + 1}h${w}v3.4h-${w}z"/>`;

/** Kłęby dymu albo pary. */
export const steam = (x: number, y: number, r = 2.8) => [0, -1.2, -2.4].map((d, i) => `<circle class="a-smoke" style="animation-delay:${d}s" cx="${x + (i - 1) * 3}" cy="${y}" r="${r}" fill="#f6f1e6"/>`).join('');
/** Ognisko: kamienie, polana i trzy płomienie, środek podstawy w (x, y). */
export const fire = (x: number, y: number, s = 1) => `<g ${at(x, y, s)}>${[-15, -9, -3, 3, 9, 15].map((a, i) => `<ellipse cx="${a}" cy="${1 + (i % 2) * 0.8}" rx="3.8" ry="2.4" fill="${i % 2 ? '#a3968a' : '#8c7f72'}"/>`).join('')}<path class="c-wood o" d="M-14-1l28-4 .6 2.2-28 4zM-13-5l27 5-.6 2.2-27-5z"/>
  <path class="a-flame" fill="#d9532b" d="M-14-2c-2-5 1-10 4-13 0 3 2 5 3 6 1-4 3-8 7-10-1 5 2 7 3 10 1-4 3-7 6-8 0 5 3 9 3 15z"/><path class="a-flame2" fill="#ef8a2f" d="M-10-2c-1-4 1-7 3-9 1 2 2 3 3 4 1-3 2-6 5-7 0 4 2 6 3 8 1-2 2-4 4-5 1 4 1 6 1 9z"/><path class="a-flame3" fill="#f6c94e" d="M-5-2c-1-3 1-5 2-6 1 1 1 2 2 3 1-2 2-4 3-5 1 4 2 5 2 8z"/></g>`;
/** Miedziany kocioł na trójnogu nad ogniskiem; `inside`: kolor zawartości, środek podstawy w (x, y), wysokość ok. 60. */
export const pot = (O: string, x: number, y: number, s: number, inside: string) => `${fire(x, y, s)}<g ${O} ${at(x, y, s)}><path class="c-dark o" d="M-21 3L-1.2-57h2.4L-18.6 3zM21 3L1.2-57h-2.4L18.6 3z"/><path class="c-dark o" d="M-.6-57h1.2v20h-1.2z"/><path d="M-15-33c0-10 7-14 15-14s15 4 15 14" stroke="#2a1c12" fill="none"/>
  <path class="c-copper o" d="M-18-33c-1 10 2 17 6 20 3 2 7 3 12 3s9-1 12-3c4-3 7-10 6-20z"/><path class="c-copper2 o" d="M-16-21c2 6 6 10 16 10s14-4 16-10c-2 9-7 11-16 11s-14-2-16-11z"/><ellipse class="c-copper2 o" cy="-33" rx="18.4" ry="4.2"/><ellipse cy="-33" rx="15.6" ry="3" fill="${inside}"/><path d="M-13-27c4 1.4 10 1.8 13 1.8" stroke="#e0a26a" stroke-width=".7" fill="none"/></g>`;

const SKIN = '#c97a4a';
const HATS: Record<string, string> = {
  hair: '<path fill="#2a1c12" d="M-4.4-37c0-6 8.8-6 8.8 0-1.6-1.6-3-2-4.4-2s-2.8.4-4.4 2z"/>',
  bun: '<circle cx="-4" cy="-39" r="2.4" fill="#4a2f1c"/><path fill="#4a2f1c" d="M-4.6-34.6c-1-7 10-8.600 9.200-1.6-2-2-4-2.800-6-2.400-1.400.6-2.600 2-3.200 4z"/>',
  cap: '<path fill="#6b5a48" d="M-4.8-37c0-5.600 9.600-5.600 9.600 0zM1-37.600h6.600v1.500H1z"/>',
  straw: '<path class="c-straw o" d="M-4.600-37.400c0-5.400 9.200-5.400 9.200 0zM-8.600-37.600h17.200l-1 1.600H-7.600z"/>',
  scarf: '<path fill="#b8321f" d="M-4.800-34c-1.200-8 10.800-8 9.600 0l-1-2.400c-2-2.200-5.600-2.200-7.600 0zM-4.600-34.600l-3 3.600 4-1.400z"/>',
  cook: '<path class="c-white o" d="M-4.600-37.600c-3-6 3-9 4.600-7 1.600-2 7.600 1 4.600 7zM-4.600-37.800h9.200v1.600h-9.200z"/>',
};
export interface Look { top: string; legs?: string; skirt?: boolean; hat: keyof typeof HATS & string; apron?: boolean; arms?: number[][]; f?: number }
/** Człowiek, ok. 41 wysokości. `arms`: ramiona [łokieć x, y, dłoń x, y] od barku (barki w (±5, −29)). */
export const man = (O: string, x: number, y: number, s: number, { top, legs = '#3a2c22', skirt, hat, apron, arms = [], f = 1 }: Look) => `<g ${O} ${at(x, y, s, f)}>${skirt ? `<path fill="${legs}" d="M-5.400-18h10.800l4 18h-18.800z"/>` : `<path fill="${legs}" d="M-5 0l1-18h8l1 18h-3l-2-13-2 13z"/>`}
  <path fill="${top}" d="M-6-16l.6-14.600c1-2.800 9.800-2.800 10.800 0l.6 14.600z"/>${apron ? '<path class="c-white o" d="M-3.800-27h7.600l1.400 20H-5.200z"/>' : ''}<path fill="${SKIN}" d="M-1.600-34h3.200v3h-3.200z"/><circle fill="${SKIN}" cy="-36" r="4.200"/>${HATS[hat]}
  ${arms.map(([ex, ey, hx, hy]) => `<path d="M${ex < 0 ? -4.4 : 4.4}-28.600Q${ex} ${ey} ${hx} ${hy}" stroke="${top}" stroke-width="3.200" stroke-linecap="round" fill="none"/><circle cx="${hx}" cy="${hy}" r="1.700" fill="${SKIN}"/>`).join('')}</g>`;

/** Owca (jak w gavoi.ts): biała wełna, jasny pysk; głowa skubie trawę. */
export const sheep = (O: string, x: number, y: number, s: number, f = 1, d = 0) => `<g ${at(x, y, s, f)}><g ${O}><path class="c-stone3 o" d="M-7.600-6h1.500v6h-1.500zM-3.800-6h1.500v6h-1.500zM4.200-6h1.500v6h-1.500zM7.400-6h1.500v6h-1.500z"/><path class="c-sheep o" d="M-10-8.500c-1.600-3.400.6-7 4-7 1.600-2 5.400-2.400 7.200-.6 2.400-1.200 5.800 0 6.400 2.800 2.600.8 3 4 1.200 5.800-.6 2.200-3 3.400-5.200 2.600-2 1.400-5.600 1.400-7.400 0-2.600.8-5.600-.6-6.200-3.600z"/></g>
  <g class="a-graze" style="animation-delay:${d}s"><path class="c-stone o" d="M8.400-13.600c2-2.200 5.800-2.600 7.800-.6l2.800 4.200c.8 1.400-.2 2.800-1.800 2.400l-3.800-1.200c-2 0-3.800-1.200-5-2.800z"/><path class="c-stone o" d="M11.600-13.200l-3.800 2.200.6 1.200 3.600-1.600z"/><circle class="c-dark" cx="14.600" cy="-11.800" r=".55"/></g></g>`;
/** Krowa, ok. 55 długości: `c` sierść, `sh` cień sierści, `patch` łaty, `horn` długie rogi (podolica). */
export const cow = (O: string, x: number, y: number, s: number, f = 1, d = 0, { c = '#efe6d4', sh = '#d8cbb2', patch = '', horn = false } = {}) => `<g ${at(x, y, s, f)}><g ${O}><path fill="${sh}" d="M-11-14h3.600v14h-3zM9-14h3.600l-.4 14h-3z"/><path fill="${c}" d="M-17-15h4.400l-.6 15h-3.200zM13.400-15h4.400l-.8 15h-3.200z"/>
  <path fill="${c}" d="M-20-22c0-6 3-9 8-9 8 1 15 1 22-1 6-1 10 1 11 6 0 6-2 11-6 13-9 3-21 3-28 1-5-1-7-5-7-10z"/>${patch ? `<path fill="${patch}" d="M-15-30c4-1 9 0 11 2 0 5-3 9-7 9-3-2-5-6-4-11zM3-31c3-1 6-1 8 0 1 5-1 10-5 11-3-2-4-7-3-11z"/>` : ''}<path fill="#dfa595" d="M-9-12.500h7c0 3-1.500 4.500-3.500 4.500s-3.500-1.500-3.500-4.500z"/><path d="M-19.600-25c-4 3-3.600 9-3.600 14" stroke="${sh}" stroke-width="1.500" fill="none"/><path fill="#2a1c12" d="M-24.600-12h2.600l-.8 5h-1.400z"/></g>
  <g class="a-graze" style="animation-delay:${d}s"><path fill="${c}" d="M15-31l9-3 6 7-7 11-9-1z"/><path fill="${sh}" d="M22-34l-7-.6 1.400 3.200 5.600.6z"/><path fill="${c}" d="M22-36c3-2 7-1.600 9 1l5 9c1 3-1 5-4 4.200l-8-3c-4-2-5-8-2-11.200z"/><path fill="#3b3431" d="M31.600-25.400c2-1.400 4-1 4.600.4.8 2.400-.8 4.200-3.200 3.600z"/><circle cx="27.600" cy="-31" r=".9" fill="#2a1c12"/>
  <path d="${horn ? 'M23-36c-3-6-1-12 4-15M28-36.400c1-6 6-10 11-10' : 'M23-36c-1-3 0-5 2-6M28-36.400c1-3 3-4 5-4'}" stroke="#6e5a48" stroke-width="1.500" stroke-linecap="round" fill="none"/></g></g>`;
/** Świnia, ok. 36 długości. */
export const pig = (O: string, x: number, y: number, s: number, f = 1, d = 0) => `<g ${at(x, y, s, f)}><g ${O}><path fill="#cf9482" d="M-7-6h3v6h-2.600zM6-6h3v6H6.400z"/><path class="c-pig o" d="M-12-7h3.200v7h-2.800zM10-7h3.200v7h-2.800z"/><path class="c-pig o" d="M-15-11c0-7 7-11 15-11s15 4 15 10-6 9.500-15 9.500-15-2.500-15-8.500z"/><path d="M-15-13c-3-1-4-4-1.600-4.600 2-.4 2 2 .2 2" stroke="#cf9482" stroke-width="1.100" fill="none"/></g>
  <g class="a-graze" style="animation-delay:${d}s"><path class="c-pig o" d="M8-19c5-2.500 11 0 12.500 4l3.500 2.500v5l-5 1c-6 .6-11-2-12-6z"/><path fill="#cf9482" d="M22.600-12.800h1.800v5.200h-1.800zM10-19l6-4 .6 7z"/><circle cx="17.600" cy="-14" r=".8" fill="#2a1c12"/></g></g>`;
/** Para caciocavallo na sznurku przewieszonym przez żerdź w (x, y); `c` skórka, `s` skala. */
export const cacioPair = (x: number, y: number, s = 1, c = '#e9d18e', d = 0) => `<g ${at(x, y, s)}><g class="a-swing" style="animation-delay:${d}s"><path d="M-4.500 6Q0-3 4.500 6" stroke="#8a6a3a" stroke-width="1" fill="none"/>${[-4.5, 4.5].map((a) => `<path fill="${c}" d="M${a} 5c-1.800 0-2.600 1.600-2 3.400.4 1.600-1.800 3-1.800 6 0 3 1.700 4.600 3.800 4.600s3.800-1.600 3.800-4.600c0-3-2.200-4.400-1.800-6 .6-1.800-.2-3.400-2-3.400z"/><path d="M${a - 1.8} 8.600h3.600" stroke="#8a6a3a" stroke-width=".9"/><path d="M${a - 2} 12c-.6 1.400-.6 3 0 4.400" stroke="#fff6d6" stroke-width=".9" opacity=".7" fill="none"/>`).join('')}</g></g>`;

/** Zmarszczki na wodzie. */
export const waves = (y: number, xs: number[], c = '#e6f1ee') => `<path class="a-ripple" stroke="${c}" stroke-width="1" stroke-linecap="round" fill="none" d="${xs.map((x, i) => `M${x} ${y + (i % 3) * 3.400}h${8 + (i % 2) * 5}`).join('')}"/>`;
/** Żaglówka w oddali. */
export const sail = (x: number, y: number, s = 1) => `<g ${at(x, y, s)}><path fill="#fbf4e4" d="M-1-1l0-15-9 15zM1-1v-18l10 18z"/><path fill="#8f5d28" d="M-12 0h24l-3 3.600H-9z"/></g>`;
/** Łódź rybacka z wiosłami, ok. 56 długości. */
export const boat = (O: string, x: number, y: number, s: number, hull: string, stripe: string, d = 0, f = 1) => `<g ${at(x, y, s, f)}><g class="a-bob" style="animation-delay:${d}s"><g ${O}><path fill="${hull}" d="M-28-10c8 3 46 3 58-3-2 8-7 14-13 14h-32c-6 0-11-4-13-11z"/><path fill="${stripe}" d="M-28-10c8 3 46 3 58-3l-1.200 3.600c-12 5-46 5-55.800 2.400z"/><path d="M-14-6l-16 9M8-6l17 8" stroke="#8f5d28" stroke-width="1.500" stroke-linecap="round"/></g></g></g>`;
/** Beczka leżąca, dnem do widza, środek w (x, y), promień r. */
export const cask = (x: number, y: number, r: number) => `<circle fill="#6e4a1e" cx="${x}" cy="${y}" r="${r}"/><circle fill="#a9763c" cx="${x}" cy="${y}" r="${r * 0.86}"/><path d="${[-0.5, -0.17, 0.17, 0.5].map((k) => `M${(x + r * k).toFixed(1)} ${(y - r * 0.86 * Math.sqrt(1 - k * k)).toFixed(1)}V${(y + r * 0.86 * Math.sqrt(1 - k * k)).toFixed(1)}`).join('')}" stroke="#7a5530" stroke-width=".7"/><path fill="#8f5d28" d="M${x - r * 0.8} ${y - r * 0.12}h${r * 1.6}v${r * 0.24}h-${r * 1.6}z"/><circle fill="#e0c698" cx="${x}" cy="${y + r * 0.5}" r="${r * 0.1}"/>`;
/** Markiza w pasy, od (x, y) na szerokość w. */
export const stripes = (x: number, y: number, w: number, a: string, b = '#fbf4e4', h = 13) => { const n = Math.max(3, Math.round(w / 18)) * 2 - 1, t = w / n; return `<path fill="${a}" d="M${x} ${y}h${w}l5 ${h}H${x - 5}z"/>${Array.from({ length: n }, (_, i) => (i % 2 ? `<path fill="${b}" d="M${(x + i * t).toFixed(1)} ${y}h${t.toFixed(1)}L${(x - 5 + ((i + 1) * (w + 10)) / n).toFixed(1)} ${y + h}H${(x - 5 + (i * (w + 10)) / n).toFixed(1)}z"/>` : '')).join('')}`; };
/** Skrzynka z owocami: `item(x, y)` rysuje jeden owoc; lewy dolny róg w (x, y). */
export const crate = (O: string, x: number, y: number, w: number, step: number, item: (x: number, y: number, i: number) => string) => { const n = Math.floor((w - 4) / step); const row = (k: number, yy: number, off: number) => Array.from({ length: k }, (_, i) => item(x + off + step / 2 + i * step + (w - n * step) / 2 - 0, yy, i)).join(''); return `<g ${O}>${row(n - 1, y - 14 - step * 0.62, step / 2)}${row(n, y - 14, 0)}<path class="c-wood o" d="M${x} ${y}v-13h${w}v13z"/><path d="M${x} ${y - 6.500}h${w}M${x + w / 3} ${y - 13}v13M${x + (w * 2) / 3} ${y - 13}v13" stroke="#6e4a1e" stroke-width=".9"/></g>`; };
/** Kulka owocu z odblaskiem. */
export const ball = (c: string, r = 3.600) => (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * 0.5} ${y - r * 0.4}q${r * 0.3}-${r * 0.4} ${r * 0.7}-${r * 0.3}" stroke="#fff" stroke-width=".8" opacity=".5" fill="none"/>`;
/** Ryba, ok. 14 długości, środek w (x, y). */
export const fish = (x: number, y: number, a = 0, c = '#b9c4c2', s = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path fill="${c}" d="M-8 0c3-4 9-4 12 0l4-3v6L4 0c-3 4-9 4-12 0z"/><path d="M-3-2.400q1.400 2.400 0 4.800" stroke="#2a1c12" stroke-width=".5" opacity=".5" fill="none"/><circle cx="-5.400" cy="-.6" r=".7" fill="#2a1c12"/></g>`;
/** Palma daktylowa. */
export const palm = (x: number, y: number, s: number, d = 0) => `<g ${at(x, y, s)}><path fill="#8f6d48" d="M-1.600 0c1-12 1-24 0-36h2.800c1 12 1 24 .6 36z"/><path d="M-.8-6h2M-.6-13h2M-.6-20h2M-.8-27h2" stroke="#6e5236" stroke-width=".7"/><g class="a-sway" style="animation-delay:${d}s"><path class="c-green2 o" d="M0-36c-8-6-17-3-20 4 6-3 12-3 17-2-8 1-13 6-14 13 4-5 9-8 14-10 0 6-1 10-3 14 5-3 7-9 6.500-14 5 3 8 7 9.500 12 1.500-6-1-11-6-14 6 0 12 1 16 5C18-37 9-42 0-36z"/></g></g>`;
/** Stara oliwka: kręcony pień i srebrzysta korona w kępach; `f`: kolor oliwek na gałęziach. */
export const olive = (x: number, y: number, s: number, d = 0, f = '#6f8a2c') => `<g ${at(x, y, s)}><path fill="#8a745a" d="M-5 0c3-4 0-8-2-12l3-2c2 3 3 5 3.500 7 .5-4 2-7 5-10l2.500 2c-3 4-3 9 0 15z"/><path d="M-2 0c1-4 0-7-1-10M3 0c-1-4 0-8 2-12" stroke="#6b5843" stroke-width=".7" fill="none"/><g class="a-sway" style="animation-delay:${d}s"><path fill="#7d8d5c" d="M-19-14c-5-5-1-12 5-11 1-7 10-9 14-5 4-5 13-3 14 3 6-1 9 7 5 12-4 4-12 3-17 2-6 3-16 3-21-1z"/><path fill="#a3b07e" d="M-14-19c1-4 6-5 9-3 3-4 9-3 10 1 4-2 8 0 7 3-7 3-20 3-26-1z"/>${[[-13, -14], [-6, -12.500], [1, -14], [8, -13], [14, -16], [-9, -22], [4, -23]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="1.300" ry="1.700" fill="${f}"/>`).join('')}</g></g>`;
/** Rząd winorośli na drutach od x na szerokość w, podstawa y, skala s; `g`: kolor gron. */
export const vines = (x: number, y: number, w: number, s: number, g = '#5a2d4a') => { const n = Math.floor(w / (13 * s)); return `<path d="M${x} ${y - 9 * s}h${w}M${x} ${y - 14 * s}h${w}" stroke="#8a6a3a" stroke-width="${0.7 * s}"/>${Array.from({ length: n }, (_, i) => `<g ${at(x + 6 * s + i * 13 * s, y, s)}><path fill="#6b4a30" d="M-.9 0c.4-5-.6-7 .2-11h1.600c-.4 4 .4 6 .2 11z"/><path class="${i % 2 ? 'c-vine' : 'c-green2'} o" d="M-7-9c-2-4 1-8 4-7 2-3 7-2 7 1 3 0 5 4 3 7-3 2-11 2-14-1z"/><path fill="${g}" d="M-3-9c0-1.500 3.600-1.500 3.600 0 0 2-1 3.600-1.800 4.600C-2-5.400-3-7-3-9zM2.400-9.600c0-1.300 3-1.300 3 0 0 1.700-.8 3-1.500 3.800-.7-.8-1.500-2.100-1.500-3.800z"/></g>`).join('')}`; };
/** Mur z kamienia na sucho wzdłuż y od x na szerokość w. */
export const wall = (O: string, x: number, y: number, w: number, h = 7) => `<g ${O}><path class="c-stone3 o" d="M${x} ${y}v-${h}h${w}v${h}z"/>${Array.from({ length: Math.floor(h / 3.400) }, (_, r) => Array.from({ length: Math.floor((w - 2) / 8) }, (_, i) => `<rect fill="${(i + r) % 3 ? '#ddd2c2' : '#b9ab98'}" x="${x + 1 + i * 8 + (r % 2) * 2}" y="${y - h + 0.4 + r * 3.400}" width="${6.400 - (i % 3) * 0.6}" height="2.800" rx="1.200"/>`).join('')).join('')}</g>`;
/** Arkusz lądu z łagodną falą od wysokości y. */
export const land = (L: string, fill: string, y: number, a = 4) => `<path ${L} fill="${fill}" d="M0 ${y}C60 ${y - a} 120 ${y - a * 0.4} 180 ${y}S280 ${y - a} 320 ${y - a * 0.5}V200H0z"/>`;
/** Grzbiet wzgórz: `p` wysokości co 40 px (9 punktów), gładka linia. */
export const ridge = (L: string, fill: string, p: number[]) => `<path ${L} fill="${fill}" d="M0 ${p[0]}${p.slice(1).map((y, i) => `C${i * 40 + 16} ${p[i]} ${i * 40 + 24} ${y} ${i * 40 + 40} ${y}`).join('')}V200H0z"/>`;
/** Skalne szczyty: łamana linia [x, y…], śnieg na wierzchołkach z listy `snow`. */
export const peaks = (L: string, fill: string, pts: number[][], snow: number[][] = [], shade = '#00000018') => `<path ${L} fill="${fill}" d="M${pts.map(([x, y]) => `${x} ${y}`).join('L')}V200H${pts[0][0]}z"/>${snow.map(([x, y, w, h]) => `<path fill="#f8f8f4" d="M${x} ${y}l${w} ${h}-${w * 0.45}-${h * 0.22}-${w * 0.4} ${h * 0.36}-${w * 0.35}-${h * 0.3}-${w * 0.35} ${h * 0.3}-${w * 0.45}-${h * 0.14}z"/><path fill="${shade}" d="M${x} ${y}l${w * 1.500} ${h * 1.500}-${w * 0.5} ${h * 0.9}-${w * 0.5}-${h}z"/>`).join('')}`;
/** Dom z kamienia: lewy dolny róg (x, y), szerokość, wysokość; dach z dachówek, okna, drzwi z łukiem w `door` (przesunięcie x). */
export const casa = (O: string, x: number, y: number, w: number, h: number, { fill = '', roof = 'c-roof', line = '#9a4c2c', wins = [] as number[], door = -1, shut = 'c-green2', rh = 16, wy = 14 } = {}) => `<g ${O}>${fill ? `<path fill="${fill}" d="M${x} ${y}v-${h}h${w}v${h}z"/><path fill="#00000014" d="M${x} ${y}v-6h${w}v6z"/>` : `<path class="c-stone o" d="M${x} ${y}v-${h}h${w}v${h}z"/>${stones(x, y - h + 2, w, h - 3)}`}${tiles(x - 6, y - h + 2, w + 12, rh, roof, line)}${wins.map((a) => win(x + a, y - h + wy, 9, 12, shut)).join('')}${door >= 0 ? `<path class="c-stone2 o" d="M${x + door - 2.500} ${y}v-26c0-13 21-13 21 0v26z"/><path class="c-dark o" d="M${x + door} ${y}v-25c0-10 16-10 16 0v25z"/>` : ''}</g>`;
/** Bochen chleba z nacięciami. */
export const loaf = (x: number, y: number, r = 10) => `<path class="c-bread o" d="M${x - r} ${y}c0-${r * 1.150} ${r * 2}-${r * 1.150} ${r * 2} 0z"/><path d="M${x - r * 0.4} ${y - r * 0.6}l${r * 0.3} ${r * 0.3}M${x + r * 0.1} ${y - r * 0.66}l${r * 0.3} ${r * 0.3}" stroke="#c59a52" stroke-width=".9"/>`;
/** Butelka wina i kieliszek: podstawa w (x, y). */
export const bottle = (x: number, y: number, c = '#33402a', label = '#fbf4e4') => `<path fill="${c}" d="M${x - 4.500} ${y}v-14c0-3 2.500-4 2.500-7v-5h4v5c0 3 2.500 4 2.500 7v14z"/><path fill="${label}" d="M${x - 4.500} ${y - 12}h9v7h-9z"/>`;
export const goblet = (x: number, y: number, c = '#8e2c3a') => `<path fill="#eef6f5" d="M${x - 4} ${y - 13}h8c0 6-1 8-3 8.500v3h2.500v1.500h-7v-1.500h2.500v-3c-2-.5-3-2.500-3-8.500z"/><path fill="${c}" d="M${x - 3.600} ${y - 10}h7.200c-.3 3.500-1.500 4.800-3.600 4.800s-3.300-1.300-3.600-4.800z"/>`;
/** Talerz: elipsa, środek w (x, y). */
export const plate = (x: number, y: number, r: number, c = '#fbf4e4') => `<ellipse fill="${c}" cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.24}"/><ellipse fill="#00000012" cx="${x}" cy="${y - 0.3}" rx="${r * 0.7}" ry="${r * 0.14}"/>`;
/** Krąg sera z boku: lewy dolny róg w (x, y). */
export const wheel = (x: number, y: number, w = 20, h = 9, c = '#e9d18e', top = '#f3e2b0') => `<path fill="${c}" d="M${x} ${y - 2}v-${h - 3}h${w}v${h - 3}c0 2-${w * 0.2} 3-${w / 2} 3s-${w / 2}-1-${w / 2}-3z"/><ellipse fill="${top}" cx="${x + w / 2}" cy="${y - h + 1}" rx="${w / 2}" ry="${w * 0.13}"/>`;
/** Cyprys. */
export const cypress = (x: number, y: number, s = 1, d = 0) => `<g ${at(x, y, s)}><path class="c-wood" d="M-1 0v-5h2v5z"/><g class="a-sway" style="animation-delay:${d}s"><path class="c-cypress o" d="M0-46c4 8 6 22 5.500 34-.3 6-2.500 9-5.500 9s-5.200-3-5.500-9C-6-24-4-38 0-46z"/><path class="c-green2" opacity=".5" d="M-1-40c-2 9-3 20-2.500 30 1 2 2.500 2 3 0 .5-10 .5-20-.5-30z"/></g></g>`;
/** Szynka na kości wisząca od (x, y). */
export const ham = (x: number, y: number, s = 1, d = 0, c = '#a8553a') => `<g ${at(x, y, s)}><g class="a-swing" style="animation-delay:${d}s"><path d="M0-3v5" stroke="#d9c49a" stroke-width="1.300"/><path fill="#f3e9d2" d="M-1.600 0h3.200v5h-3.200z"/><path fill="${c}" d="M-2.500 4h5c1 6 9 11 9 20 0 7-5 11-11.500 11S-11.500 31-11.500 24c0-9 8-14 9-20z"/><path fill="#f0d6bc" d="M-10 26c1 6 5 8 10 8s9-2 10-8c-3 3-6 4-10 4s-7-1-10-4z"/><path d="M-5 12c-2 3-3 6-3 9" stroke="#d98a6a" stroke-width="1.300" fill="none"/></g></g>`;
/** Salami wiszące od (x, y), długość `n`. */
export const salame = (x: number, y: number, n = 24, d = 0, c = '#9c3a2e', w = 3.6) => `<g class="a-swing" style="animation-delay:${d}s"><path d="M${x} ${y - 2}v4" stroke="#d9c49a" stroke-width="1"/><rect x="${x - w}" y="${y + 1}" width="${w * 2}" height="${n}" rx="${w}" fill="${c}"/><path d="M${x - w} ${y + 1 + n * 0.3}h${w * 2}M${x - w} ${y + 1 + n * 0.65}h${w * 2}M${x} ${y + 1}v${n}" stroke="#e8d3b0" stroke-width=".7"/></g>`;
/** Tylna ściana miasta: rząd kamienic od x, podstawa y: [szerokość, wysokość, kolor]. */
export const street = (x: number, y: number, hs: [number, number, string][], shut = 'c-green2') => { let a = x; return hs.map(([w, h, c]) => { const x0 = a; a += w + 0.6; const n = Math.max(1, Math.floor(w / 15)); return `<path fill="${c}" d="M${x0} ${y}v-${h}h${w}v${h}z"/><path class="c-roof o" d="M${x0 - 1.5} ${y - h + 0.6}l3-5h${w - 3}l3 5z"/>${Array.from({ length: Math.max(1, Math.floor((h - 10) / 17)) }, (_, r) => Array.from({ length: n }, (_, i) => win(x0 + (w / n) * (i + 0.5) - 2.600, y - h + 7 + r * 17, 5.200, 8, shut).replace(/M(-?[\d.]+) (-?[\d.]+)h4\.2v/g, 'M$1 $2h4.2v')).join('')).join('')}`; }).join(''); };
/** Biała bryłka albo listek: kępka liści bazylii, szałwii itp. */
export const herb = (x: number, y: number, s = 1, c = '#5f8a34', b = '#86aa4c') => `<g ${at(x, y, s)}><path fill="${c}" d="M0 0c-7 0-10-4-9-8 4-1 7 1 9 4 2-3 5-5 9-4 1 4-2 8-9 8z"/><path fill="${b}" d="M0-3c-4-2-5-6-3-9 3 0 4 2 4 5 1-2 3-4 5-3 1 4-2 7-6 7z"/></g>`;
