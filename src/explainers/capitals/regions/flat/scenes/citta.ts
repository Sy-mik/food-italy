// Klocki scen miejsc w stolicach (22 grudnia 2026): lokal z szyldem, stół z przodu, talerze i podstawy dań.
// Dania mają być przede wszystkim łatwe do rozpoznania, więc z przodu stoją duże (talerz ma ok. 84 jednostki szerokości).
// Znaczniki faktów mieszczą się na telefonie, gdy x jest między 32 a 285.
import { bottle, goblet, man, steam, stripes, tiles } from './figures';

export const at = (x: number, y: number, s: number, g: string) => `<g transform="translate(${x} ${y}) scale(${s})">${g}</g>`;
/** Ostrołuk szerokości `w`, wysokości `h`, podstawa na `y`. */
export const ogive = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${(w * 0.7 - h).toFixed(1)}q0-${(w * 0.35).toFixed(1)} ${w / 2}-${(w * 0.7).toFixed(1)}q${w / 2} ${(w * 0.35).toFixed(1)} ${w / 2} ${(w * 0.7).toFixed(1)}v${(h - w * 0.7).toFixed(1)}z`;
/** Łuk pełny szerokości `w`, wysokości `h`, podstawa na `y`. */
export const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${(w / 2 - h).toFixed(1)}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${(h - w / 2).toFixed(1)}z`;
/** `n` punktów rozsypanych równo w elipsie rx × ry wokół (0, cy). */
export const bits = (n: number, rx: number, ry: number, cy: number, f: (x: number, y: number, i: number) => string) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / n); return f(+(Math.cos(a) * r * rx).toFixed(1), +(cy + Math.sin(a) * r * ry).toFixed(1), i); }).join('');
export const dot = (c: string, r: number, ry = r) => (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"/>`;
/** Listek (bazylia, szałwia, wawrzyn) od (x, y) pod kątem `a`. */
export const leaf = (x: number, y: number, a = 0, s = 1, c = '#4f8a34') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path fill="${c}" d="M0 0c2-5 9-5 12 0-3 5-10 5-12 0z"/><path d="M1 0h9" stroke="#fff" stroke-opacity=".35" stroke-width=".7"/></g>`;

/** Ziemia sceny od `y`: bruk z dwiema fugami. */
export const pave = (L: string, c = '#dccbac', y = 158, line = '#00000022') => `<path ${L} fill="${c}" d="M0 ${y}h320v${200 - y}H0z"/><path d="M0 ${y + 7}h320M0 ${y + 17}h320M40 ${y}l-10 17M120 ${y}l-4 17M200 ${y}l4 17M280 ${y}l10 17" stroke="${line}" stroke-width=".9" fill="none"/>`;
/** Szyld: środek w x, góra na y, najwyżej `max` szerokości. */
export const sign = (x: number, y: number, txt: string, c: string, max = 150) => { const k = Math.min(1, (max - 12) / (txt.length * 9.6)), w = txt.length * 9.6 * k + 14; return `<path fill="${c}" d="M${(x - w / 2).toFixed(1)} ${y}h${w.toFixed(1)}v15h-${w.toFixed(1)}z"/><text x="${x}" y="${(y + 7.6 + 3.6 * k).toFixed(1)}" text-anchor="middle" font-size="${(10.6 * k).toFixed(1)}" font-weight="700" letter-spacing="${(1.8 * k).toFixed(1)}" fill="#fbf0d8" font-family="Georgia, serif">${txt}</text>`; };
/** Kamienica z lokalem na parterze: lewy dolny róg (x, y). `inn` rysuje wnętrze we współrzędnych sceny, `awn` to kolor markizy. */
export const shop = (O: string, x: number, y: number, w: number, h: number, txt: string, { wall = '#e8b48c', sc = '#2f5a4a', awn = '', dark = '#3a241c', inn = '', roof = true } = {}) => { const t = y - h; return `<g ${O}><path fill="${wall}" d="M${x} ${y}V${t}h${w}V${y}z"/><path fill="#00000012" d="M${x} ${y}v-7h${w}v7zM${x} ${t + 30}h${w}v2h-${w}z"/>${roof ? tiles(x - 6, t + 2, w + 12, 13) : `<path fill="#fbf6ea" d="M${x - 3} ${t}h${w + 6}v-5h-${w + 6}z"/>`}<path fill="${dark}" d="M${x + 10} ${y}V${t + 36}h${w - 20}V${y}z"/></g>${sign(x + w / 2, t + 10, txt, sc, w - 8)}${inn}${awn ? `<g ${O}>${stripes(x + 5, t + 31, w - 10, awn, '#fbf4e4', 13)}</g>` : ''}`; };
/** Półka w lokalu od (x, y) na szerokość w z rzędem przedmiotów co `step`. */
export const shelf = (x: number, y: number, w: number, step: number, f: (x: number, y: number, i: number) => string) => `${Array.from({ length: Math.floor(w / step) }, (_, i) => f(x + step / 2 + i * step, y, i)).join('')}<path fill="#8f5d28" d="M${x} ${y}h${w}v2.600h-${w}z"/>`;
/** Dwie osoby przy stoliku z winem; środek stolika w x, stopy na y. */
export const duo = (O: string, x: number, y: number, s = 1, a = '#c98aa0', b = '#4f7a8c', c = '#fbf6ea') => `${man(O, x - 29 * s, y, s, { top: a, legs: '#5a4a6a', skirt: true, hat: 'bun', arms: [[11, -22, 14, -20]] })}${man(O, x + 29 * s, y, s, { top: b, hat: 'hair', arms: [[-11, -22, -14, -20]] })}${at(x, y, s, `<g ${O}><path fill="${c}" d="M-17-20h34l3 21h-40z"/><path fill="#fff" d="M-19-23h38v4h-38z"/></g>${bottle(0, -23)}${goblet(-10, -23)}${goblet(10, -23)}`)}`;
/** Sznur prania między oknami od (x, y) na szerokość w. */
export const washing = (x: number, y: number, w: number, cs: string[]) => `<path d="M${x} ${y}q${w / 2} 8 ${w} 0" stroke="#6e5a48" stroke-width=".8" fill="none"/><g class="a-swing">${cs.map((c, i) => { const n = cs.length, k = (i + 0.5) / n, xx = x + k * w - 5, yy = y + 16 * k * (1 - k); return `<path fill="${c}" d="M${xx.toFixed(1)} ${yy.toFixed(1)}h10l1 ${11 + (i % 2) * 4}h-12z"/>`; }).join('')}</g>`;

/** Przód sceny: stół z obrusem w kratę koloru `c`. */
export const cloth = (O: string, c = '#c7432f') => `<g ${O}><path fill="#fbf6ea" d="M-4 200v-26h328v26z"/></g><path fill="${c}" opacity=".18" d="${Array.from({ length: 11 }, (_, i) => `M${i * 32 - 8} 174h14v26h-14z`).join('')}M-4 180h328v6H-4zM-4 193h328v6H-4z"/>`;
/** Przód sceny: lada z desek (albo z marmuru, gdy podany kolor `c`). */
export const counter = (O: string, c = '#a9763c', d = '#8f5d28') => `<g ${O}><path fill="${c}" d="M-4 200v-26h328v26z"/></g><path fill="${d}" d="M-4 192h328v8H-4z"/><path d="M-4 181h328" stroke="${d}" stroke-width=".8" opacity=".5"/>`;
/** Talerz z daniem na stole z przodu; `food` rysuje się wokół (0, 0). */
export const dish = (O: string, x: number, food: string, { r = 42, y = 187, hot = true, c = '#fdfaf2' } = {}) => `<g ${O}><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.215}" fill="${c}"/><ellipse cx="${x}" cy="${y - 1}" rx="${r * 0.8}" ry="${r * 0.155}" fill="#00000014"/></g>${at(x, y, r / 42, food)}${hot ? steam(x, y - 31, 2.600) : ''}`;
/** Miska z zupą albo gulaszem, dno na y; `food` rysuje się na powierzchni wokół (0, 0). */
export const bowl = (O: string, x: number, c: string, food: string, { w = 38, y = 195, clay = '#b5643f', hot = true } = {}) => `<g ${O}><path fill="${clay}" d="M${x - w} ${y - 17}h${2 * w}c0 9-${w * 0.25} 17-${w * 0.5} 17h-${w}c-${w * 0.25} 0-${w * 0.5}-8-${w * 0.5}-17z"/><ellipse cx="${x}" cy="${y - 17}" rx="${w}" ry="${w * 0.2}" fill="${clay}"/><ellipse cx="${x}" cy="${y - 17}" rx="${w}" ry="${w * 0.2}" fill="#00000030"/><ellipse cx="${x}" cy="${y - 17}" rx="${w * 0.9}" ry="${w * 0.165}" fill="${c}"/></g>${at(x, y - 17, w / 38, food)}${hot ? steam(x, y - 38, 2.600) : ''}`;

/** Kopiec makaronu w nitkach: `c` cień, `h` nitki, `w` grubość nitki. */
export const pasta = (c: string, h: string, w = 3) => `<path fill="${c}" d="M-30-1c0-16 14-20 30-20s30 4 30 20c-12 6-48 6-60 0z"/><path d="M-28-3c8-15 26-20 40-14M-24 0c4-14 28-22 46-9M-18 2C-16-12 8-20 27-4M-26-8c12 12 36 14 52 4M-20-13C-10 0 12 4 27-6M-10-17c2 12 16 18 30 15M2-19c-14 4-22 12-20 20M14-17C0-14-8-4-6 2" stroke="${h}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
/** Kopiec bez nitek. */
export const mound = (c: string, w = 30, h = 18) => `<path fill="${c}" d="M-${w}-1c0-${h * 0.8} ${w * 0.45}-${h} ${w}-${h}s${w} ${h * 0.2} ${w} ${h}c-${w * 0.4} 6-${w * 1.6} 6-${w * 2} 0z"/>`;
/** Kostki guanciale albo pancetty na kopcu. */
export const cubes = (n: number, c = '#b8553a', h = '#e8a58a') => bits(n, 22, 7, -9, (x, y, i) => `<g transform="translate(${x} ${y}) rotate(${i * 37 % 60 - 30})"><path fill="${c}" d="M-3.500-2h7v4h-7z"/><path fill="${h}" d="M-3.500-.5h7v1.200h-7z"/></g>`);
/** Bochenek z przodu, mąka na skórce. */
export const bread = (x: number, y: number, w = 26, h = 20, c = '#c98a45') => `<path fill="${c}" d="M${x - w} ${y}c-3-${h * 1.1} ${w * 0.5}-${h} ${w}-${h}s${w + 3}-${h * 0.1} ${w} ${h}c-${w * 0.5} 3-${w * 1.5} 3-${w * 2} 0z"/><path d="M${x - w * 0.5} ${y - h * 0.72}l${w * 0.24} ${h * 0.4}M${x - w * 0.05} ${y - h * 0.84}l${w * 0.24} ${h * 0.42}M${x + w * 0.4} ${y - h * 0.76}l${w * 0.24} ${h * 0.4}" stroke="#f3dfb4" stroke-width="2.400" stroke-linecap="round"/>`;
/** Pinia: płaska korona na wysokim pniu. */
export const pine = (x: number, y: number, s = 1) => at(x, y, s, `<path fill="#7a5a3e" d="M-1.500 0l.6-34h1.800l.6 34zM0-24l9-10 1 1-9 11zM0-22l-9-11-1 1 9 12z"/><path fill="#4f6f42" d="M-22-32c-3-6 5-9 9-8 3-6 14-7 18-2 6-2 18 1 17 8-6 4-38 5-44 2z"/><path fill="#6a8a54" d="M-14-37c3-4 9-4 12-2 4-3 11-2 13 2-6 2-19 2-25 0z"/>`);
