// Pikselowe herby stolic (12×14 pikseli, rysowane jako SVG z prostokątów, więc ostre w każdym rozmiarze).
// To uproszczone tarcze z samymi barwami i godłem, nie urzędowe herby z koroną i ozdobami: ilustracja, nie znak gminy.
// Lekki plik: korzysta z niego plansza (karta z nazwą miasta) i mapa (znak stolicy z planszą). Nowe miasto: wpis w SHIELDS.
import type { CapitalId } from './members';

/** Kształt tarczy: „o” obrys, „.” pole, spacja poza tarczą. */
const SHAPE = [
  'oooooooooooo',
  'o..........o',
  'o..........o',
  'o..........o',
  'o..........o',
  'o..........o',
  'o..........o',
  'o..........o',
  'o..........o',
  ' o........o ',
  ' o........o ',
  '  o......o  ',
  '   oo..oo   ',
  '     oo     ',
];
const INK = '#2a1c12';

/** Lilia florencka w polu tarczy (10×11 pikseli od lewego górnego rogu pola). */
const GIGLIO = [
  '....RR....',
  '....RR....',
  '.R.RRRR.R.',
  'RRR.RR.RRR',
  'R.R.RR.R.R',
  '..RRRRRR..',
  '...RRRR...',
  '..RRRRRR..',
  '..R.RR.R..',
  '....RR....',
  '....RR....',
];

/** Kolor pola w pikselu (x, y) tarczy; x 1..10, y 1..12. */
const SHIELDS: Record<CapitalId, { alt: string; field: (x: number, y: number) => string }> = {
  // srebrne pole, czerwony krzyż (krzyż św. Ambrożego)
  milano: { alt: 'Coat of arms of Milano: a red cross on white', field: (x, y) => (x === 5 || x === 6 || y === 5 || y === 6 ? '#c0392b' : '#f4efe4') },
  // tarcza dzielona w pionie: złoto i czerwień
  napoli: { alt: 'Coat of arms of Napoli: gold and red halves', field: (x) => (x <= 5 ? '#e0a21a' : '#b8321f') },
  // srebrne pole, czerwona lilia (giglio)
  firenze: { alt: 'Coat of arms of Firenze: a red lily on white', field: (x, y) => (GIGLIO[y - 1]?.[x - 1] === 'R' ? '#c0392b' : '#f4efe4') },
};

export const hasShield = (id: string): id is CapitalId => id in SHIELDS;

/** Piksele herbu jako prostokąty SVG w jednostkach tarczy (12×14), do wstawienia we własne SVG (mapa). */
export function shieldRects(id: CapitalId) {
  const s = SHIELDS[id];
  let rects = '';
  SHAPE.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === ' ') return;
    let fill = c === 'o' ? INK : s.field(x, y);
    // blask w lewym górnym rogu pola
    if (c === '.' && x === 1 && y >= 1 && y <= 3) fill = `color-mix(in srgb, ${fill} 70%, #fff)`;
    rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${fill}"/>`;
  }));
  return rects;
}
export const shieldAlt = (id: CapitalId) => SHIELDS[id].alt;

/** Herb jako SVG o szerokości `px` (wysokość z proporcji 12:14). */
export function shieldSvg(id: CapitalId, px = 36, cls = 'shield') {
  return `<svg class="${cls}" viewBox="0 0 12 14" width="${px}" height="${(px * 14) / 12}" shape-rendering="crispEdges" role="img" aria-label="${shieldAlt(id)}">${shieldRects(id)}</svg>`;
}
