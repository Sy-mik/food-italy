// Roślina regionu w lewym dolnym rogu ramy dioramy (prototyp): papierowa figurka, a po kliknięciu karteczka z sezonem i linkiem
// do Seasons (w Piemoncie trufla przy korzeniach dębu). <details>, więc działa z klawiatury bez skryptu. Bez wpisu w PLANTS ramka zostaje pusta.
// shortcut: teksty przepisane z data/seasons/produce.json; przy większej liczbie regionów brać je z danych.
import './region-plant.css';

const G = '#6d9a4b', G2 = '#4f7a3a', G3 = '#86b060', CREAM = '#f6efcf';
/** człon opuncji: środek, promienie, obrót i kąty owoców na górnym brzegu */
type Pad = [x: number, y: number, rx: number, ry: number, rot: number, fruit?: number[]];
const PADS: Pad[] = [
  [80, 96, 21, 29, -4, [-20, 24]],
  [46, 114, 21, 30, -38], [116, 110, 22, 31, 34],
  [24, 74, 18, 25, -16, [-48, -8, 34]], [56, 62, 17, 24, 10, [-26, 18]],
  [140, 70, 18, 25, 18, [-30, 8, 48]], [106, 58, 17, 24, -8, [-22, 22]],
  [80, 154, 27, 38, 0],
];
const at = ([x, y, , , rot]: Pad) => `transform="translate(${x} ${y}) rotate(${rot})"`;
const fruitAt = ([, , rx, ry]: Pad, a: number) => { const t = (a * Math.PI) / 180; return `translate(${(rx * Math.sin(t)).toFixed(1)} ${(-ry * Math.cos(t) - 4).toFixed(1)}) rotate(${a})`; };
const ROCKS = 'M22 190c2-12 12-18 24-17 6-8 22-9 30-2 9-6 24-5 31 3 13-2 25 5 28 16z';
const cactus = () => {
  // biały brzeg wycięcia (NAKLEJKI.md, zasada 6): ta sama sylwetka z grubą kreską pod spodem
  const edge = PADS.map((p) => `<g ${at(p)}><ellipse rx="${p[2]}" ry="${p[3]}"/>${(p[5] ?? []).map((a) => `<ellipse rx="5" ry="7.5" transform="${fruitAt(p, a)}"/>`).join('')}</g>`).join('');
  const pads = PADS.map((p, i) => {
    const [, , rx, ry] = p, dots = [[-0.45, -0.45], [0.1, -0.6], [-0.1, -0.12], [0.42, -0.2], [-0.52, 0.12], [0.2, 0.3], [-0.2, 0.55]];
    return `<g ${at(p)}><ellipse rx="${rx}" ry="${ry}" fill="${i % 3 ? G : G3}"/><path d="M${rx * 0.35} ${-ry * 0.937}A${rx} ${ry} 0 0 1 ${rx * 0.35} ${ry * 0.937}A${rx * 1.5} ${ry * 1.3} 0 0 0 ${rx * 0.35} ${-ry * 0.937}z" fill="${G2}"/>
      ${dots.map(([u, v]) => `<path d="M${(u * rx).toFixed(1)} ${(v * ry).toFixed(1)}l-1.8-2.6M${(u * rx).toFixed(1)} ${(v * ry).toFixed(1)}l1.8-2.6" stroke="${CREAM}" stroke-width="1" stroke-linecap="round"/>`).join('')}
      ${(p[5] ?? []).map((a, j) => `<g transform="${fruitAt(p, a)}"><ellipse rx="5" ry="7.500" fill="${['#c2452f', '#e08a2c', '#a8324a'][(i + j) % 3]}"/><ellipse cx="-1.600" cy="-1" rx="1.200" ry="3.400" fill="#fff" opacity=".35"/><ellipse cy="-6.400" rx="2.800" ry="1.100" fill="#7c2a24"/></g>`).join('')}</g>`;
  }).join('');
  return `<svg viewBox="0 0 164 190" aria-hidden="true"><g fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round">${edge}<path d="${ROCKS}"/></g>${pads}
    <path d="${ROCKS}" fill="#5a5048"/><path d="M46 173c6-8 22-9 30-2-4 4-5 10-4 19H50c-5-6-6-12-4-17z" fill="#6d6259"/><path d="M107 174c13-2 25 5 28 16h-20c0-7-3-12-8-16z" fill="#453c36"/></svg>`;
};

/** dynia: środek, promienie; żebra to coraz węższe elipsy */
const squash = (x: number, y: number, rx: number, ry: number, [dark, mid, light]: string[]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${dark}"/>
  ${[[-0.6, 0.38, mid], [0.6, 0.38, dark], [-0.3, 0.36, light], [0.32, 0.36, mid], [0, 0.32, light]].map(([dx, w, col]) => `<ellipse cx="${x + rx * +dx}" cy="${y}" rx="${rx * +w}" ry="${ry * (1.02 - Math.abs(+dx) * 0.2)}" fill="${col}" stroke="${dark}" stroke-width="1.4"/>`).join('')}
  <path d="M${x - 4} ${y - ry + 4}c0-8-3-12-8-16l7-4c6 4 9 11 10 20z" fill="#6f7f3e"/><path d="M${x} ${y - ry + 3}c0-7-2-12-6-17l2-1.400c6 4 8 11 9 18.400z" fill="#4f5f2c"/>`;
const pumpkins = () => {
  const LEAF = 'M0 0c-16-2-26-12-27-25 7 1 10 0 14-4 1-10 7-16 15-18 5 8 11 10 19 9 2 9-1 15-7 19 3 5 3 9 0 14-5-1-9 0-14 5z';
  const leaves = [[40, 118, -22, 1.05], [128, 112, 24, 1.1], [84, 84, 2, 1]].map(([x, y, a, s]) => `translate(${x} ${y}) rotate(${a}) scale(${s})`);
  const VINE = 'M28 150C10 120 24 86 52 92M132 132c22-12 26-38 8-48-10-5-17 5-10 11M60 110C62 98 72 92 84 84', GROUND = 'M6 190c4-10 16-14 30-12 28-6 62-6 92 0 14-2 26 2 30 12z';
  return `<svg viewBox="0 0 164 190" aria-hidden="true"><g fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${leaves.map((t) => `<path d="${LEAF}" transform="${t}"/>`).join('')}<path d="${VINE}" fill="none" stroke-width="10"/><ellipse cx="62" cy="142" rx="47" ry="36"/><ellipse cx="122" cy="160" rx="31" ry="23"/><path d="M58 110l-8-20 8-4 10 22zM118 140l-7-15 7-3 8 17z"/><path d="${GROUND}"/></g>
    <path d="${VINE}" fill="none" stroke="${G2}" stroke-width="3.400" stroke-linecap="round"/>${leaves.map((t, i) => `<g transform="${t}"><path d="${LEAF}" fill="${[G, G3, G][i]}"/><path d="M0 0C-2-14 0-28 2-40M-2-14l-15-8M-1-18l15-10" fill="none" stroke="${G2}" stroke-width="1.800" stroke-linecap="round"/></g>`).join('')}
    <path d="${GROUND}" fill="#8a6a45"/><path d="M60 190c6-8 40-9 98 0z" fill="#6f5436"/>${squash(62, 142, 47, 36, ['#4f6b52', '#6f8a68', '#8ea583'])}${squash(122, 160, 31, 23, ['#b4571d', '#d9772b', '#ea9440'])}</svg>`;
};

/** głowa radicchio tardivo: długie, zawinięte u góry liście z białą żyłką, korzeń na dole; podstawa w (x, y).
 *  Także w winiecie Treviso (veneto-dio.ts); stoi tu, żeby główna paczka nie ciągnęła wszystkich winiet regionu */
export const radicchio = (x: number, y: number, s: number, c = ['d-shirt2', 'd-wool']) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="${c[1]}" d="M-2.600-4h5.200L1 5h-2z"/>
  ${[[-34, 0.86], [34, 0.86], [-18, 1], [18, 1], [0, 1.08]].map(([a, k]) => `<g transform="rotate(${a}) scale(${k})"><path class="${c[0]}" d="M-1.600 0C-6-9-7-20-4-28c1-4 5-6 8-3-2 0-3 2-2 4C5-19 4-8 1.600 0z"/><path class="${c[1]}" d="M-1.200 0C-3-9-3.600-18-1.800-26-1-18 0-8 1.200 0z"/></g>`).join('')}</g>`;
/** radicchio tardivo wyrwane z korzeniem, trzy głowy na ziemi */
const tardivo = () => {
  const heads = [[45, 158, 2.4], [119, 158, 2.4], [82, 166, 3.6]], GROUND = 'M6 190c4-14 18-20 34-18 26-8 58-8 84 0 16-2 30 4 34 18z';
  const all = (c: string[]) => heads.map(([x, y, s]) => radicchio(x, y, s, c)).join('');
  return `<svg viewBox="0 0 164 190" aria-hidden="true"><style>.rp-e{fill:#fffaf0;stroke:#fffaf0;stroke-width:2.200;stroke-linejoin:round}.rp-l{fill:#8c2440}.rp-w{fill:#fbf3ea}</style>
    ${all(['rp-e', 'rp-e'])}<path d="${GROUND}" fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round"/><path d="${GROUND}" fill="#7a5a3a"/>${all(['rp-l', 'rp-w'])}<path d="M14 190c10-12 40-14 68-13 30-1 58 3 68 13z" fill="#5f4329"/></svg>`;
};

/** cavolo nero: kępa długich, ciemnych, pomarszczonych liści z jasnym nerwem, zewnętrzne przewieszone */
const kale = () => {
  const UP = 'M-2.500 0C-9-14-13-40-10-64-8-78-3-86 2-88 9-84 13-68 11-48 9-28 6-12 2.500 0z', BENT = 'M-2.500 0C-10-16-12-38-4-56 4-72 20-80 34-72 42-66 42-54 36-46 32-54 24-56 17-50 9-42 8-20 2.500 0z';
  const V_UP = 'M0-2C-2-30-1-56 1-80', V_BENT = 'M0-2C-3-24 0-44 10-56 18-64 28-66 35-56', GROUND = 'M6 190c4-14 18-20 34-18 26-8 58-8 84 0 16-2 30 4 34 18z';
  // [obrót, skala, przewieszony, w lewo]
  const leaves: [number, number, boolean, boolean][] = [[-7, 1.620, false, false], [9, 1.580, false, false], [-18, 1.440, false, false], [20, 1.420, false, false], [-24, 1.180, true, true], [24, 1.180, true, false], [1, 1.280, false, false], [-42, 0.960, true, true], [42, 0.960, true, false], [-15, 1, false, false], [17, 0.960, false, false]];
  const at = ([a, s, , l]: (typeof leaves)[number]) => `translate(82 168) rotate(${a}) scale(${l ? -s : s} ${s})`;
  const bumps = (bent: boolean) => (bent ? [[-6, -26], [-4, -44], [6, -58], [18, -68], [30, -66], [3, -30]] : [[-6, -26], [-7, -44], [-5, -62], [6, -30], [7, -48], [6, -66]]).map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.600" ry="4"/>`).join('');
  return `<svg viewBox="0 0 164 190" aria-hidden="true"><g fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round">${leaves.map((l) => `<path d="${l[2] ? BENT : UP}" transform="${at(l)}"/>`).join('')}<path d="${GROUND}"/></g>
    <path d="M74 186l3-26h10l3 26z" fill="#a9b98a"/>${leaves.map((l, i) => `<g transform="${at(l)}"><path d="${l[2] ? BENT : UP}" fill="${['#2f4f43', '#38594b', '#456a59'][i % 3]}"/><g fill="#5f8571" opacity=".75">${bumps(l[2])}</g><path d="${l[2] ? V_BENT : V_UP}" fill="none" stroke="#c3d1ac" stroke-width="2.200" stroke-linecap="round"/></g>`).join('')}
    <path d="${GROUND}" fill="#8a6a45"/><path d="M14 190c10-12 40-14 68-13 30-1 58 3 68 13z" fill="#6f5436"/></svg>`;
};

/** San Marzano przy palikach: podłużne pomidory w gronach, po prawej jedno jeszcze zielone */
const tomatoes = () => {
  const LEAF = 'M0 0c-6-3-9-8-8-14-5-1-8-5-8-10 5-1 8 0 11 3 0-6 2-10 6-14 4 4 5 9 4 14 4-2 7-2 11 0-1 5-4 8-9 9 1 5-1 9-7 12z', FRUIT = 'M0-16C6-17 8.500-11 8-3 7.600 5 8 12 4.500 17 2.500 19.500-2.500 19.500-4.500 17-8 12-7.600 5-8-3-8.500-11-6-17 0-16z';
  const VINE = 'M80 178C70 150 92 128 80 100 72 76 90 54 82 22M80 122C62 118 50 108 46 92M81 98C100 94 112 84 116 68M80 104C94 98 108 96 118 104M78 126C64 118 52 116 42 118M80 62C66 58 58 48 58 36', GROUND = 'M6 190c4-14 18-20 34-18 26-8 58-8 84 0 16-2 30 4 34 18z', STAKES = 'M58 180l5-168M106 180l-5-168M54 60h56M52 122h60';
  const leaves = [[46, 96, -34, 1.150], [118, 72, 30, 1.150], [58, 40, -28, 1], [84, 46, 6, 1.150], [104, 40, 40, 0.900], [30, 124, -60, 0.950], [122, 108, 58, 0.900], [80, 78, 4, 0.950], [56, 154, -50, 1], [112, 152, 48, 1]].map(([x, y, a, s]) => `translate(${x} ${y}) rotate(${a}) scale(${s})`);
  const fruits = [[36, 130, 8], [52, 134, -6], [44, 152, 2], [100, 112, 8], [116, 118, -8], [108, 136, 2], [66, 84, 6], [80, 90, -6], [128, 140, -14], [80, 128, 3]].map(([x, y, a]) => `translate(${x} ${y}) rotate(${a})`);
  return `<svg viewBox="0 0 164 190" aria-hidden="true"><g fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${leaves.map((t) => `<path d="${LEAF}" transform="${t}"/>`).join('')}${fruits.map((t) => `<path d="${FRUIT}" transform="${t}"/>`).join('')}<path d="${VINE}${STAKES}" fill="none" stroke-width="11"/><path d="${GROUND}"/></g>
    <path d="${STAKES}" stroke="#a9763f" stroke-width="4" stroke-linecap="round"/><path d="${VINE}" fill="none" stroke="${G2}" stroke-width="3.600" stroke-linecap="round"/>${leaves.map((t, i) => `<g transform="${t}"><path d="${LEAF}" fill="${[G, G3, G2][i % 3]}"/><path d="M0-1C-1-10 0-20 1-30" fill="none" stroke="${CREAM}" stroke-width="1.200" stroke-linecap="round" opacity=".6"/></g>`).join('')}
    ${fruits.map((t, i) => { const [c, c2] = i === 8 ? [G3, G] : [['#d9502f', '#c2452f'][i % 2], '#a53322']; return `<g transform="${t}"><path d="${FRUIT}" fill="${c}"/><path d="M3-16C7-15 8.400-10 8-3 7.600 5 8 12 4.500 17 3.500 18.300 2 18.900.5 18.900 5 10 5-4 3-16z" fill="${c2}"/><ellipse cx="-4" cy="-5" rx="1.400" ry="5" fill="#fff" opacity=".4"/><path d="M-8-15l6-1 2-6 2 6 6 1-6 2.600L0-9l-2-3.400z" fill="${G2}"/></g>`; }).join('')}
    <path d="${GROUND}" fill="#6b5a50"/><path d="M14 190c10-12 40-14 68-13 30-1 58 3 68 13z" fill="#4c4240"/></svg>`;
};

/** białe trufle przy korzeniach młodego dębu (przekrój ziemi), z przodu jedna przekrojona */
const truffles = () => {
  const OAK = 'M0 0C-3-3-9-1-10-7c-1-3 1-4 0-6-4-1-6-5-4-9 1-2 3-2 3-4-3-3-3-8 1-10 2-1 4 0 5-2 1-3 3-4 5-4s4 1 5 4c1 2 3 1 5 2 4 2 4 7 1 10 0 2 2 2 3 4 2 4 0 8-4 9-1 2 1 3 0 6C9-1 3-3 0 0z', BLOB = 'M-24 8c-4-10 2-20 11-20 4-8 16-9 21-2 9-2 17 5 15 14 4 8-2 17-11 16-6 6-16 6-21 1-7 1-13-3-15-9z';
  const GROUND = 'M4 190c-1-24 4-44 18-50 18-8 38-4 58-8 22 4 42 0 60 8 14 6 20 26 19 50z', TREE = 'M80 142C78 120 84 100 80 66M81 112C70 104 60 98 50 96M81 96C94 90 104 84 114 82', ROOTS = 'M80 136c-4 12-20 12-30 24M80 136c2 14 0 20 6 30M80 136c8 10 24 10 34 20';
  const leaves = [[80, 74, 0, 1.100], [52, 98, -62, 1], [112, 84, 58, 1], [66, 84, -34, 0.950], [98, 74, 32, 0.950], [92, 106, 72, 0.850], [66, 116, -78, 0.800]].map(([x, y, a, s]) => `translate(${x} ${y}) rotate(${a}) scale(${s})`);
  const blobs = [[38, 160, 0.900, 0], [124, 158, 0.820, 24]].map(([x, y, s, a]) => `translate(${x} ${y}) scale(${s}) rotate(${a})`), ACORN = 'M-5-3h10c1 6-1 11-5 14-4-3-6-8-5-14z', CAP = 'M-6.500-2c0-5 3-7 6.500-7s6.500 2 6.500 7z';
  const acorns = ['translate(120 104) rotate(-8)', 'translate(40 116) rotate(10)'];
  return `<svg viewBox="0 0 164 190" aria-hidden="true"><g fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${leaves.map((t) => `<path d="${OAK}" transform="${t}"/>`).join('')}${acorns.map((t) => `<path d="${ACORN}${CAP}" transform="${t}"/>`).join('')}<path d="${TREE}M114 82l6 14M50 96l-9 12" fill="none" stroke-width="11"/><path d="${GROUND}"/></g>
    <path d="${TREE}M114 82l6 14M50 96l-9 12" fill="none" stroke="#7a5a3a" stroke-width="3.600" stroke-linecap="round"/>${leaves.map((t, i) => `<g transform="${t}"><path d="${OAK}" fill="${[G, G3, G, G2][i % 4]}"/><path d="M0-1V-36M0-12l-6-5M0-12l6-5M0-23l-6-5M0-23l6-5" fill="none" stroke="${CREAM}" stroke-width="1.200" stroke-linecap="round" opacity=".6"/></g>`).join('')}
    ${acorns.map((t) => `<g transform="${t}"><path d="${ACORN}" fill="#c9944a"/><path d="M1-3h4c1 6-1 11-5 14 2-4 2-9 1-14z" fill="#a9763f"/><path d="${CAP}" fill="#7a5a3a"/></g>`).join('')}
    <path d="${GROUND}" fill="#7a5a3a"/><path d="M4 190c0-9 0-17 2-24 20 4 40-4 72 0 34 4 56-4 80 2 1 7 1 14 1 22z" fill="#5f4329"/><path d="M22 140c18-8 38-4 58-8 22 4 42 0 60 8 3 2 6 4 8 8-20-6-44-4-68-6-24 2-46 0-66 6 2-4 5-6 8-8z" fill="${G2}"/><path d="${ROOTS}" fill="none" stroke="#a9763f" stroke-width="3" stroke-linecap="round"/>
    ${blobs.map((t) => `<g transform="${t}"><path d="${BLOB}" fill="#d9bb86"/><path d="M8-14c9-2 17 5 15 14 4 8-2 17-11 16-6 6-16 6-21 1C4 14 12 2 8-14z" fill="#b8955c"/><ellipse cx="-11" cy="-3" rx="4" ry="2.400" fill="#f3e6c2" transform="rotate(-30 -11 -3)"/></g>`).join('')}
    <g transform="translate(82 168) scale(1.150)"><path d="${BLOB}" fill="#d9bb86"/><ellipse cx="1" cy="3" rx="18" ry="14.500" fill="#f3e6c2"/><ellipse cx="1" cy="3" rx="16" ry="12.500" fill="#b98357"/><path d="M-13 0c6 1 8-2 9-7M-9 9c1-5 5-7 9-6s8-1 9-8M-1 14c0-4 3-6 7-6s6-2 7-5M8-7c1 3 4 4 7 3" fill="none" stroke="#f3e6c2" stroke-width="1.700" stroke-linecap="round"/></g></svg>`;
};

const PLANTS: Record<string, { art: () => string; id: string; name: string; it: string; season: string; text: string }> = {
  '01': { art: truffles, id: 'white-truffle', name: 'White truffle', it: 'Tartufo bianco', season: 'October to December, best in November',
    text: 'The most prized truffle, found only wild under oaks, poplars and willows. It is shaved raw over buttered tajarin or fried eggs, never cooked.' },
  '03': { art: pumpkins, id: 'pumpkin', name: 'Mantua pumpkins', it: 'Zucca mantovana', season: 'September to November, best in October',
    text: 'Dense, sweet squash, roasted for the filling of tortelli di zucca.' },
  '05': { art: tardivo, id: 'radicchio', name: 'Late red radicchio', it: 'Radicchio rosso di Treviso tardivo', season: 'November to March, best in December and January',
    text: 'Harvested after the first frosts, then forced in cold running water until the leaves turn white and crimson.' },
  '09': { art: kale, id: 'cavolo-nero', name: 'Tuscan kale', it: 'Cavolo nero', season: 'November to February, best in January and February',
    text: 'Tuscan cooks say it is only good after the first frost. It is the backbone of ribollita.' },
  '15': { art: tomatoes, id: 'tomato', name: 'San Marzano tomatoes', it: 'Pomodoro San Marzano DOP', season: 'July to September, best in August',
    text: 'Long, thick-fleshed plum tomatoes. Families still bottle a year of passata in August.' },
  '19': { art: cactus, id: 'prickly-pear', name: 'Prickly pears', it: 'Ficodindia dell’Etna DOP', season: 'August to November, best in October',
    text: 'Removing the first flowers in spring gives a second, larger crop in autumn, the bastardoni.' },
};
export function regionPlant(code: string | null | undefined) {
  const p = code ? PLANTS[code] : undefined;
  return p ? `<details class="region-plant"><summary aria-label="${p.name}: about this product" title="${p.name}">${p.art()}</summary>
    <div class="region-plant-note"><b>${p.name}</b><i>${p.it}</i><p><strong>In season:</strong> ${p.season}.</p><p>${p.text}</p><a href="${import.meta.env.BASE_URL}seasons/#product/${p.id}">See it in Seasons →</a></div></details>` : '';
}
