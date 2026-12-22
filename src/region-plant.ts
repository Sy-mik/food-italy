// Roślina regionu w lewym dolnym rogu ramy dioramy (prototyp): papierowa figurka, a po kliknięciu karteczka z sezonem i linkiem
// do Seasons. <details>, więc działa z klawiatury bez skryptu. Bez wpisu w PLANTS ramka zostaje pusta.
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

const PLANTS: Record<string, { art: () => string; id: string; name: string; it: string; season: string; text: string }> = {
  '19': { art: cactus, id: 'prickly-pear', name: 'Prickly pears', it: 'Ficodindia dell’Etna DOP', season: 'August to November, best in October',
    text: 'Removing the first flowers in spring gives a second, larger crop in autumn, the bastardoni.' },
};
export function regionPlant(code: string | null | undefined) {
  const p = code ? PLANTS[code] : undefined;
  return p ? `<details class="region-plant"><summary aria-label="${p.name}: about this plant" title="${p.name}">${p.art()}</summary>
    <div class="region-plant-note"><b>${p.name}</b><i>${p.it}</i><p><strong>In season:</strong> ${p.season}.</p><p>${p.text}</p><a href="${import.meta.env.BASE_URL}seasons/#product/${p.id}">See it in Seasons →</a></div></details>` : '';
}
