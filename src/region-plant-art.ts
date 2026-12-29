// Rośliny dziesięciu regionów do region-plant.ts (B-277, grudzień 2026), pole 164 × 190, ziemia na dole.
// Biały brzeg wycięcia (NAKLEJKI.md, zasada 6) robi `sticker`: te same kształty z grubą kreską pod spodem.
const EDGE = '#fffaf0', G = '#6d9a4b', G2 = '#4f7a3a', G3 = '#86b060';
type Stem = [d: string, color: string, width: number];
const stemsOf = (stems: Stem[], extra = 0, color?: string) => stems.map(([d, c, w]) => `<path d="${d}" stroke="${color ?? c}" stroke-width="${w + extra}"/>`).join('');
/** `stems`: kreski pod kształtami; `shapes`: wypełnienia bez własnej kreski (dostają brzeg); `top`: detale bez brzegu */
const sticker = (stems: Stem[], shapes: string, top = '') => `<svg viewBox="0 0 164 190" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${stemsOf(stems, 7, EDGE)}</g>
  <g stroke="${EDGE}" stroke-width="7" stroke-linejoin="round">${shapes}</g><g fill="none" stroke-linecap="round" stroke-linejoin="round">${stemsOf(stems)}</g>${shapes}${top}</svg>`;
const path = (d: string, fill: string, t = '') => `<path d="${d}" fill="${fill}"${t ? ` transform="${t}"` : ''}/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const line = (d: string, color: string, w: number, t = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"${t ? ` transform="${t}"` : ''}/>`;
const put = (x: number, y: number, a = 0, s = 1) => `translate(${x} ${y}) rotate(${a}) scale(${s})`;
/** płatki wokół środka: `n` kopii kształtu wychodzącego z punktu 0,0 w górę */
const petals = (x: number, y: number, n: number, d: string, fill: string, from = 0, s = 1) => Array.from({ length: n }, (_, i) => path(d, fill, put(x, y, from + (i * 360) / n, s))).join('');
const MOUND = 'M6 190c4-14 18-20 34-18 26-8 58-8 84 0 16-2 30 4 34 18z', MOUND2 = 'M14 190c10-12 40-14 68-13 30-1 58 3 68 13z';
const ground = (a: string, b: string) => [path(MOUND, a), path(MOUND2, b)] as const;
const LEAF = 'M0 1C-9-4-12-15-8-26-6-33-3-37 0-42 3-37 6-33 8-26 12-15 9-4 0 1z', VEIN = 'M0-2V-34M0-12l-5-5M0-12l5-5M0-21l-4-5M0-21l4-5';

/** Dolina Aosty: górska łąka z koniczyną alpejską, goryczką i szarotką przy skale */
export const meadow = () => {
  const [soil, soil2] = ground('#6d9a4b', '#4f7a3a'), BLADE = 'M-3 0C-3-18-1-32 3-46 5-30 5-16 3 0z', PETAL = 'M0 0C-3.500-5-3.500-14 0-20 3.500-14 3.500-5 0 0z';
  const clover: [number, number][] = [[40, 92], [98, 66], [136, 108]], gentian: [number, number, number][] = [[66, 116, -8], [118, 128, 10], [24, 134, -14]], edel: [number, number][] = [[72, 72], [112, 98], [48, 138]];
  const blades = [[14, 176, -22, 0.900], [30, 176, -8, 1.200], [54, 176, 6, 1], [82, 174, -4, 1.500], [106, 174, 10, 1.200], [130, 176, 4, 1.100], [150, 178, 20, 0.900], [66, 176, -14, 1.300], [92, 176, 14, 1.100]];
  return sticker([...clover, ...edel].map(([x, y]): Stem => [`M${x} ${y}Q${x + 4} ${(y + 180) / 2} ${82 + (x - 82) * 0.8} 178`, G2, 2.600]),
    path('M92 180C94 156 104 146 118 142 134 138 150 150 154 180z', '#8d8f8c') + blades.map(([x, y, a, s], i) => path(BLADE, [G, G3, G2][i % 3], put(x, y, a, s))).join('')
    + clover.map(([x, y]) => petals(x, y, 9, PETAL, '#d9739b', -100, 0.950) + petals(x, y, 7, PETAL, '#eda3bd', -76, 0.650)).join('')
    + gentian.map(([x, y, a]) => path('M-6 30C-9 16-10 8-14 0L-6 3-4-7 0 1 4-7 6 3 14 0C10 8 9 16 6 30z', '#2f4fb0', put(x, y, a)) + path('M0 1L4-7 6 3 14 0C10 8 9 16 6 30H2C5 18 4 8 0 1z', '#1f3780', put(x, y, a))).join('')
    + edel.map(([x, y]) => petals(x, y, 7, PETAL, '#e9ebdf', 0, 0.950) + petals(x, y, 7, PETAL, '#ffffff', 26, 0.700)).join('') + soil,
    path('M118 142c16-4 32 8 36 38h-22c2-18-4-30-14-38z', '#6d706e') + gentian.map(([x, y, a]) => line('M-9 2L-5 8M9 2L5 8', '#8fa6e6', 1.300, put(x, y, a))).join('') + edel.map(([x, y]) => [[0, 0], [-3.500, -1], [3.500, -1], [0, -3.600], [0, 3.400]].map(([u, v]) => dot(x + u, y + v, 2.300, '#dfae3a')).join('')).join('') + soil2);
};

/** Trydent-Górna Adyga: niska jabłoń z czerwonymi i żółtymi jabłkami */
export const appleTree = () => {
  const [soil, soil2] = ground('#8a6a45', '#6f5436'), APPLE = 'M0-8C3-11 12-10 12 0 12 7 7 13 3.500 13 2 13 1 12.400 0 12.400S-2 13-3.500 13C-7 13-12 7-12 0-12-10-3-11 0-8z', SHADE = 'M5-9.500C9-9 12-6 12 0 12 7 7 13 3.500 13 2.500 13 1.500 12.700 1 12.500 8 9 10-2 5-9.500z';
  const crown = [[38, 92, 30], [126, 92, 30], [54, 56, 32], [112, 56, 32], [82, 42, 32], [82, 88, 36]], apples: [number, number, number][] = [[42, 76, 0], [70, 50, 1], [104, 44, 0], [126, 74, 1], [60, 104, 0], [92, 84, 0], [112, 108, 0], [32, 108, 1], [138, 106, 0]];
  const leaves = [[52, 60, -30], [88, 34, 10], [118, 54, 40], [30, 90, -60], [76, 78, -20], [104, 76, 30], [140, 88, 60], [80, 112, 0], [60, 36, -40], [98, 104, 20], [48, 120, -30], [126, 122, 24]];
  return sticker([['M82 176V112M82 140C72 128 62 122 54 108M82 134C94 124 102 118 110 106', '#7a4f38', 11]],
    crown.map(([x, y, r], i) => dot(x, y, r, i % 2 ? G2 : '#5b8a42')).join('') + soil,
    [[76, 34, 20], [50, 50, 18], [108, 48, 18], [36, 86, 17], [82, 78, 22], [122, 84, 16]].map(([x, y, r]) => dot(x, y, r, G)).join('') + line('M82 176V116', '#7a4f38', 11) + line('M85 176V120', '#5c3a29', 3)
    + leaves.map(([x, y, a], i) => path(LEAF, i % 2 ? '#a3c678' : G3, put(x, y, a, 0.420))).join('')
    + apples.map(([x, y, y2]) => path(APPLE, y2 ? '#e2b83c' : '#cf3b2e', put(x, y)) + path(SHADE, y2 ? '#b98a22' : '#97231b', put(x, y)) + line('M0-8C0-11 1-13 3-15', '#5c3a29', 1.800, put(x, y)) + `<ellipse cx="${x - 5}" cy="${y - 2}" rx="2" ry="3.400" fill="#fff" opacity=".55"/>`).join('') + soil2);
};

/** Friuli: rzepa z fioletowym kołnierzem, do połowy w ziemi */
export const turnips = () => {
  const [soil, soil2] = ground('#8a6a45', '#6f5436'), ROOT = 'M0-26C20-28 32-14 30 4 28 22 12 32 0 46-12 32-28 22-30 4-32-14-20-28 0-26z', COLLAR = 'M0-26C20-28 32-14 30 4 20-1 12 5 0 1-12 5-20-1-30 4-32-14-20-28 0-26z';
  const TOP = 'M0 0C-3-8-4-14-12-18-8-24-16-30-12-38-17-46-12-60 0-70 12-60 17-46 12-38 16-30 8-24 12-18 4-14 3-8 0 0z';
  const heads = [[36, 150, -8, 0.720], [130, 150, 8, 0.720], [82, 140, 0, 1.100]], tops = [[-14, -24, -44, 0.900], [14, -24, 44, 0.900], [-7, -24, -20, 1.100], [7, -24, 20, 1.100], [0, -24, 0, 1.200]];
  const all = (f: (t: string, i: number) => string) => heads.map(([x, y, a, s]) => `<g transform="${put(x, y, a, s)}">${tops.map(([u, v, b, k], i) => f(put(u, v, b, k), i)).join('')}</g>`).join('');
  return sticker([], all((t, i) => path(TOP, [G2, G2, G, G, G3][i], t)) + heads.map(([x, y, a, s]) => path(ROOT, '#f3ecdc', put(x, y, a, s))).join('') + soil,
    heads.map(([x, y, a, s]) => `<g transform="${put(x, y, a, s)}">${path(COLLAR, '#9a4a8c')}${path('M8-26C24-25 32-12 30 4 28 22 12 32 0 46 16 24 24-4 8-26z', '#5a2a52', '').replace('/>', ' opacity=".28"/>')}<ellipse cx="-15" cy="-8" rx="4" ry="8" fill="#fff" opacity=".4" transform="rotate(20 -15 -8)"/>${line('M-20 14h9M-14 20h8M12 12h8', '#cbbfa6', 1.600)}</g>`).join('')
    + all((t) => line('M0-2V-58M0-16l-6-5M0-16l6-5M0-32l-7-6M0-32l7-6', '#d3e6b0', 1.600, t)) + path(MOUND, '#8a6a45') + soil2);
};

/** Umbria: soczewica z Castelluccio w czasie kwitnienia, z makami i chabrami */
export const lentils = () => {
  const [soil, soil2] = ground('#8a6a45', '#6f5436'), LEAFLET = 'M0 0C-3-3-3.500-8 0-12 3.500-8 3-3 0 0z';
  const stalks: [number, number, number][] = [[36, 96, 60], [60, 70, 70], [92, 82, 84], [126, 92, 106]], poppies = [[34, 72, 1], [104, 44, 1.150], [140, 78, 0.900]], corn = [[70, 40, 1], [16, 104, 0.850], [124, 122, 0.850], [58, 124, 0.800]];
  const at = ([x, y, b]: [number, number, number], t: number) => [b + (x - b) * t + Math.sin(t * 3) * 3, 176 + (y - 176) * t];
  const leaflets = stalks.flatMap((s) => [0.250, 0.400, 0.550, 0.700, 0.850, 1].map((t, i) => ({ p: at(s, t), i })));
  return sticker([...stalks.map(([x, y, b]): Stem => [`M${b} 176L${x} ${y}`, G2, 2.600]), ...poppies.map(([x, y]): Stem => [`M${x} ${y}Q${x} 130 ${82 + (x - 82) * 0.600} 176`, '#5f8040', 2.200]), ...corn.map(([x, y]): Stem => [`M${x} ${y}Q${x + 2} 140 ${82 + (x - 82) * 0.700} 176`, '#6f8f5a', 2.200])],
    leaflets.map(({ p: [x, y], i }) => [-78, -44, 44, 78].map((a, j) => path(LEAFLET, (i + j) % 2 ? G : G3, put(x, y, a, 1.150))).join('')).join('')
    + poppies.map(([x, y, s]) => path('M0 4C-14 8-22-2-17-13-12-20-4-18 0-14 4-18 12-20 17-13 22-2 14 8 0 4z', '#d8352a', put(x, y, 0, s))).join('')
    + corn.map(([x, y, s]) => petals(x, y, 9, 'M0 0L-4.500-13-1.500-11.500 0-15 1.500-11.500 4.500-13z', '#3f63c8', 0, s)).join('') + soil,
    poppies.map(([x, y, s]) => `<g transform="${put(x, y, 0, s)}">${path('M0 4C-10 3-12-6-8-11-4-13 4-13 8-11 12-6 10 3 0 4z', '#b3221b')}${dot(0, -3, 3.600, '#2a1f24')}${line('M-14-10C-11-14-8-15-5-14', '#f58b7a', 1.500)}</g>`).join('')
    + corn.map(([x, y, s]) => dot(x, y, 4.200 * s, '#2a3f8f') + dot(x, y, 1.800 * s, '#8a5fb0')).join('')
    + [[46, 118], [74, 104], [96, 116], [114, 108], [84, 134]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6.500" ry="3.800" fill="#b9b45a" transform="rotate(24 ${x} ${y})"/>${dot(x - 1.600, y - 0.800, 1.500, '#8a8438')}${dot(x + 2.200, y + 0.900, 1.500, '#8a8438')}`).join('') + soil2);
};

/** Marche: młody figowiec z dojrzałymi figami */
export const figs = () => {
  const [soil, soil2] = ground('#a98a5f', '#86693f'), FIGLEAF = 'M0 0C-4-4-14-2-18-8-12-10-12-13-20-20-24-26-18-34-10-30-8-38-4-46 0-50 4-46 8-38 10-30 18-34 24-26 20-20 12-13 12-10 18-8 14-2 4-4 0 0z';
  const FIG = 'M0-13C2-9 4-7 7-3 13 4 10 15 0 15S-13 4-7-3C-4-7-2-9 0-13z', leaves = [[82, 58, 0, 1.050], [56, 72, -40, 1], [110, 70, 40, 1], [38, 104, -64, 0.950], [128, 102, 62, 0.950], [68, 96, -18, 0.900], [100, 98, 20, 0.900]], fruit = [[58, 90, -6], [104, 88, 8], [44, 122, -10], [122, 122, 10], [82, 84, 0], [76, 124, -4], [94, 130, 6]];
  return sticker([['M82 178C80 150 84 120 82 56M82 136C68 126 54 118 38 104M83 128C98 118 114 114 128 102M82 100C74 90 66 80 56 72M82 96C92 86 100 78 110 70', '#8b7a66', 6]],
    leaves.map(([x, y, a, s], i) => path(FIGLEAF, [G3, G, G2][i % 3], put(x, y, a, s))).join('') + fruit.map(([x, y, a]) => path(FIG, '#6b3a6e', put(x, y, a))).join('') + soil,
    leaves.map(([x, y, a, s]) => line('M0-2V-42M0-10L-14-22M0-10L14-22', '#dbe8b8', 1.500, put(x, y, a, s))).join('')
    + fruit.map(([x, y, a]) => `<g transform="${put(x, y, a)}">${path(FIG, '#6b3a6e')}${path('M2-9C4-7 5-5 7-3 13 4 10 15 0 15 7 9 7 0 2-9z', '#44204a')}${line('M-4-2C-8 3-8 8-5 12M0-6C-2 2-2 8 0 13', '#a874a6', 1.300)}${path('M-2.400-11.500C-2-15 2-15 2.400-11.500 1-10.400-1-10.400-2.400-11.500z', '#7d9a4b')}</g>`).join('') + soil2);
};

/** Abruzja: kwitnący krokus szafranu z czerwonymi znamionami */
export const saffron = () => {
  const [soil, soil2] = ground('#8a6a45', '#6f5436'), PETAL = 'M0 0C-12-10-15-30-6-48-4-52-2-54 0-56 2-54 4-52 6-48 15-30 12-10 0 0z';
  const flowers = [[34, 112, -14, 0.800], [132, 110, 14, 0.800], [82, 92, 0, 1.150], [60, 140, -6, 0.620], [108, 142, 8, 0.620]];
  const each = (f: (t: string) => string) => flowers.map(([x, y, a, s]) => `<g transform="${put(x, y, a, s)}">${f('')}</g>`).join('');
  const blades = ['M46 178C38 150 22 136 8 130', 'M58 178C56 150 46 120 44 92', 'M74 178C70 140 60 110 54 74', 'M92 178C96 140 104 108 112 72', 'M106 178C108 150 118 122 124 90', 'M118 178C126 152 142 138 156 132', 'M84 178C84 150 86 130 90 112'];
  return sticker([...blades.map((d, i): Stem => [d, [G2, G, G3][i % 3], 3.600]), ...flowers.map(([x, y]): Stem => [`M${x} ${y}Q${x} 150 ${82 + (x - 82) * 0.750} 178`, '#e6dcef', 5])],
    each(() => path(PETAL, '#7d52a8', 'rotate(-46)') + path(PETAL, '#7d52a8', 'rotate(46)') + path(PETAL, '#8f64bb', 'rotate(-23)') + path(PETAL, '#8f64bb', 'rotate(23)')) + soil,
    each(() => line('M0-4C-3-22-10-38-20-50M0-4C0-24 1-42 0-60M0-4C3-22 10-38 20-50', '#d8321f', 3.600) + line('M-3-6C-5-20-10-30-16-40', '#e9a52f', 2.200) + line('M3-6C5-20 10-30 16-40', '#e9a52f', 2.200)
      + path('M0 0C-14-6-20-20-17-38-8-34-2-26 0-16 2-26 8-34 17-38 20-20 14-6 0 0z', '#a57fce') + line('M-3-4C-8-12-12-22-14-32M3-4C8-12 12-22 14-32M0-3V-14', '#6a4193', 1.300)) + soil2);
};

/** Molise: kępa twardej pszenicy z ościami */
export const wheat = () => {
  const [soil, soil2] = ground('#a98a5f', '#86693f'), GRAIN = 'M0 0C-7-1-10-6-9-13-3-12 0-7 0 0z', GOLD = ['#e3b04b', '#c98f35', '#f0c867'];
  const ears: [number, number, number, number][] = [[22, 88, -24, 0.850], [44, 62, -14, 1], [68, 46, -5, 1.080], [98, 44, 5, 1.080], [122, 60, 14, 1], [144, 86, 24, 0.850], [56, 104, -10, 0.900], [110, 102, 10, 0.900], [82, 84, 0, 1.050]];
  const grains = [6, -3, -12, -21, -30].map((y, i) => path(GRAIN, GOLD[i % 2], `translate(0 ${y})`) + path(GRAIN, GOLD[1 - (i % 2)], `translate(0 ${y}) scale(-1 1)`)).join('') + path('M0-34C-4-38-4-45 0-50 4-45 4-38 0-34z', GOLD[2]);
  return sticker(ears.map(([x, y]): Stem => [`M${x} ${y}Q${82 + (x - 82) * 0.700} 130 ${82 + (x - 82) * 0.450} 178`, '#b9923f', 3]),
    [[40, 176, -26, 1.100], [122, 176, 26, 1.100], [66, 176, -10, 1.300], [98, 176, 12, 1.300]].map(([x, y, a, s]) => path('M-4 0C-4-22-2-38 4-52 6-36 6-20 4 0z', '#a9a24e', put(x, y, a, s))).join('') + ears.map(([x, y, a, s]) => `<g transform="${put(x, y, a, s)}">${grains}</g>`).join('') + soil,
    ears.map(([x, y, a, s]) => line('M-7-12L-15-42M7-12L15-42M-6-26L-9-58M6-26L9-58M0-46V-66', '#d9a441', 1.200, put(x, y, a, s)) + line('M0 6V-34', '#8f6420', 1.200, put(x, y, a, s))).join('') + soil2);
};

/** Basilicata: czerwona oberżyna z Rotondy, okrągła i pomarańczowoczerwona jak pomidor */
export const redAubergine = () => {
  const [soil, soil2] = ground('#8a6a45', '#6f5436'), BROAD = 'M0 1C-12-2-20-12-17-22-20-28-15-36-10-38-8-46-4-50 0-54 4-50 8-46 10-38 15-36 20-28 17-22 20-12 12-2 0 1z';
  const leaves = [[82, 62, 0, 1], [54, 74, -42, 1], [112, 72, 42, 1], [36, 112, -72, 0.950], [130, 110, 70, 0.950], [66, 100, -26, 0.850], [100, 98, 28, 0.850]], fruit = [[56, 108, 13], [108, 106, 14], [84, 88, 12], [38, 136, 13], [128, 136, 13], [82, 134, 15]];
  return sticker([['M82 178C80 150 84 110 82 60M82 140C68 132 52 124 38 114M83 132C98 124 114 120 128 112M82 104C74 92 64 82 54 74M82 100C92 88 102 80 112 72', '#5f7a34', 5]],
    leaves.map(([x, y, a, s], i) => path(BROAD, [G3, G, G2][i % 3], put(x, y, a, s))).join('') + fruit.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r + 1.500}" ry="${r}" fill="#dd4a26"/>`).join('') + soil,
    leaves.map(([x, y, a, s]) => line('M0-2V-46M0-12l-10-8M0-12l10-8M0-26l-8-7M0-26l8-7', '#dbe8b8', 1.400, put(x, y, a, s))).join('')
    + fruit.map(([x, y, r]) => `<g transform="${put(x, y, 0, r / 14)}"><ellipse rx="15.500" ry="14" fill="#dd4a26"/>${path('M4-13.500C12-12 15.500-6 15.500 0 15.500 8 9 14 0 14 10 8 11-5 4-13.500z', '#a82c17')}${line('M-3-12C-10-6-10 5-4 12M2-12C1-4 1 5 2 13', '#f2913f', 1.800)}<ellipse cx="-8" cy="-3" rx="2.200" ry="4" fill="#fff" opacity=".5"/>${path('M0-10L-9-9-5-13-7-18-1-15 1-21 4-15 9-17 6-12 10-8z', '#5b8a3c')}</g>`).join('') + soil2);
};

/** Lacjum: karczoch romanesco, okrągły i bez kolców, na grubych łodygach */
export const artichokes = () => {
  const [soil, soil2] = ground('#8a6a45', '#6f5436'), JAG = 'M0 0C-5-6-7-12-6-18L-16-22-8-28-18-38-9-42-15-54-6-55-7-66C-5-72-2-76 0-80 2-76 5-72 7-66L6-55 15-54 9-42 18-38 8-28 16-22 6-18C7-12 5-6 0 0z';
  const SCALE = 'M0 0C-10-2-13-12-9-20-6-25-3-27 0-29 3-27 6-25 9-20 13-12 10-2 0 0z', heads = [[82, 62, 0, 1.150], [36, 96, -14, 0.800], [130, 94, 14, 0.800]];
  // łuski od tyłu do przodu: x, y, obrót, skala, odcień
  const scales: [number, number, number, number, number][] = [[0, -16, 0, 1, 0], [-9, -13, -14, 1, 0], [9, -13, 14, 1, 0], [-17, -6, -28, 0.950, 1], [17, -6, 28, 0.950, 1], [-6, -4, -7, 1, 2], [6, -4, 7, 1, 2], [-20, 6, -44, 0.850, 0], [20, 6, 44, 0.850, 0], [-12, 7, -20, 0.950, 1], [12, 7, 20, 0.950, 1], [0, 9, 0, 1, 2], [-13, 16, -40, 0.750, 2], [13, 16, 40, 0.750, 2], [-5, 18, -12, 0.750, 1], [5, 18, 12, 0.750, 1]];
  const each = (f: (t: string, c: number) => string) => heads.map(([x, y, a, s]) => `<g transform="${put(x, y, a, s)}">${scales.map(([u, v, r, k, c]) => f(put(u, v, r, k), c)).join('')}</g>`).join('');
  const leaves = [[60, 176, -58, 0.950], [104, 176, 58, 0.950], [70, 176, -28, 1.050], [96, 176, 28, 1.050], [50, 178, -80, 0.700], [114, 178, 80, 0.700]];
  return sticker([['M82 178V78', '#7f9a68', 9], ['M76 178C70 150 52 130 40 108', '#7f9a68', 7], ['M88 178C94 150 114 130 126 106', '#7f9a68', 7]],
    leaves.map(([x, y, a, s], i) => path(JAG, ['#7d9a78', '#7d9a78', '#94b08c', '#94b08c', '#67855f', '#67855f'][i], put(x, y, a, s))).join('') + each((t, c) => path(SCALE, ['#6f8f52', '#87a765', '#9dbb78'][c], t)) + soil,
    leaves.map(([x, y, a, s]) => line('M0-4V-68M0-22l-8-6M0-22l8-6M0-40l-9-6M0-40l9-6', '#d5e0c4', 1.600, put(x, y, a, s))).join('')
    + heads.map(([x, y, a, s]) => `<g transform="${put(x, y, a, s)}">${scales.map(([u, v, r, k, c]) => path(SCALE, ['#6f8f52', '#87a765', '#9dbb78'][c], put(u, v, r, k)) + path('M-8.500-20.500C-6-25-3-27 0-29 3-27 6-25 8.500-20.500 4-17-4-17-8.500-20.500z', '#8a5a86', put(u, v, r, k)) + line('M-9-20C-13-12-10-2 0 0', '#4f6b3a', 0.900, put(u, v, r, k))).join('')}</g>`).join('') + soil2);
};

/** Sardynia: krzew mirtu z granatowymi jagodami */
export const myrtle = () => {
  const [soil, soil2] = ground('#b39468', '#8f7048'), SMALL = 'M0 0C-6-4-7-13 0-22 7-13 6-4 0 0z';
  const twigs: [number, number, number][] = [[82, 26, 82], [52, 40, 78], [114, 40, 86], [28, 72, 74], [138, 72, 90], [20, 112, 72], [146, 112, 92], [66, 74, 80], [100, 74, 84]];
  const at = ([x, y, b]: [number, number, number], t: number) => [b + (x - b) * t ** 1.300, 172 + (y - 172) * t];
  const leaf = twigs.flatMap((w, n) => [0.350, 0.470, 0.590, 0.710, 0.830, 0.950].flatMap((t, i) => { const [x, y] = at(w, t), lean = (Math.atan2(w[0] - w[2], 172 - w[1]) * 180) / Math.PI * 1.200; return [-52, 52].map((a, j) => ({ t: put(x, y, lean + a, 0.950), c: (i + j + n) % 3 })); })).concat(twigs.map((w, n) => ({ t: put(w[0], w[1] + 2, (Math.atan2(w[0] - w[2], 172 - w[1]) * 180) / Math.PI * 1.200, 1), c: n % 3 })));
  const berries = [[82, 48], [70, 60], [94, 58], [52, 62], [112, 62], [36, 88], [128, 88], [60, 90], [104, 92], [82, 84], [28, 118], [138, 118], [72, 112], [94, 114], [48, 112], [118, 114]];
  return sticker(twigs.map((w): Stem => [`M${w[2]} 174Q${w[2]} ${(174 + w[1]) / 2 + 14} ${w[0]} ${w[1]}`, '#7a5a40', 3.400]),
    leaf.map(({ t, c }) => path(SMALL, ['#3f7247', '#548a55', '#2f5c3c'][c], t)).join('') + berries.map(([x, y]) => dot(x, y, 6, '#2c2f5e')).join('') + soil,
    leaf.map(({ t }) => line('M0-2V-18', '#9cc295', 0.900, t)).join('') + berries.map(([x, y]) => dot(x, y, 6, '#2c2f5e') + `<path d="M${x + 1.500} ${y - 5.800}a6 6 0 0 1-3 11.600c5-1.500 6-7 3-11.600z" fill="#171936"/>` + dot(x - 2.200, y - 1.800, 1.500, '#8f94cf') + line(`M${x - 1.800} ${y + 4.600}l1.800 2.600 1.800-2.600`, '#6b4a5e', 1.300)).join('') + soil2);
};
