// Pikselowe herby stolic (12×14 pikseli, rysowane jako SVG z prostokątów, więc ostre w każdym rozmiarze).
// To uproszczone tarcze z samymi barwami i godłem, nie urzędowe herby z koroną i ozdobami: ilustracja, nie znak gminy.
// Lekki plik: korzysta z niego plansza (karta z nazwą miasta) i mapa (znak stolicy z planszą). Nowe miasto: wpis w SHIELDS.
import type { CapitalId } from './members';

/** Wół z herbu Matery i litera M (10×10 pikseli od lewego górnego rogu pola). */
const BUE = [
  '..........',
  '...Y...Y..',
  '...YY.YY..',
  '...Y.Y.Y..',
  '..........',
  '.......WWY',
  '.WWWWWWWW.',
  '.WWWWWWW..',
  '.W.W..W.W.',
  '.W.W..W.W.',
];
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

/** Byk Turynu (toro rampante) w polu tarczy, uproszczony do 10×11 pikseli. */
const TORO = [
  '......Y.Y.',
  '......YYY.',
  '.....YYYY.',
  '....YYYY..',
  '..YYYYY...',
  '.YYYYYY...',
  'YYYYYYYY..',
  'Y.YYYY.Y..',
  '..Y..Y..Y.',
  '..Y..Y....',
  '.YY..YY...',
];

/** Lew św. Marka ze skrzydłem i księgą, uproszczony do 10×11 pikseli. */
const LEONE = [
  '..........',
  '...YY.....',
  '..YYY..YY.',
  '.YYYY.YYYY',
  '.YYYYYYYY.',
  'YYYYYYYY..',
  '.YYYYYYY..',
  '.Y.YY.YY..',
  '.Y.Y..Y.Y.',
  'YY.Y..YYYY',
  '..........',
];

/** Orzeł Palermo z rozpostartymi skrzydłami, uproszczony do 10×11 pikseli. */
const AQUILA = [
  '....YY....',
  '...YYY....',
  'Y...YY...Y',
  'YY.YYYY.YY',
  'YYYYYYYYYY',
  'YYYYYYYYYY',
  '.YYYYYYYY.',
  '..YYYYYY..',
  '...YYYY...',
  '..YY..YY..',
  '.YY....YY.',
];

/** Bolonia: tarcza czwarta. Pola 1 i 4 srebrne z czerwonym krzyżem, pola 2 i 3 błękitne ze złotym LIBERTAS
 *  (tu ukośna złota kreska, bo napis biegnie w skos), u góry błękitna głowica ze złotymi liliami i czerwonym lambrekinem. */
function bologna(x: number, y: number) {
  const W = '#f4efe4', R = '#c0392b', B = '#2f5aa8', G = '#e0a21a';
  if (y <= 2) return y === 2 && (x === 2 || x === 5 || x === 6 || x === 9) ? G : y === 1 && x >= 2 && x <= 9 && x % 2 === 0 ? R : B;
  const left = x <= 5, top = y <= 7;
  if (left === top) { const cx = left ? 3 : 8, cy = top ? 5 : 10; return x === cx || y === cy ? R : W; }
  const u = left ? x : x - 5, v = top ? y - 2 : y - 7;   // 1..5 w obu osiach
  return u + v === 6 ? G : B;
}

/** Cagliari: tarcza czwarta, w polach 1 i 4 srebrny krzyż na czerwieni, w polach 2 i 3 zamek o trzech wieżach na skale wychodzącej z morza. */
const CASTEDDU = ['..C..', 'C.C.C', 'CCCCC', '.KKK.', 'SSSSS', 'SSSSS'];
function cagliari(x: number, y: number) {
  const W = '#f4efe4', left = x <= 5, top = y <= 6;
  if (left === top) { const cx = left ? 3 : 8, cy = top ? 3 : 9; return x === cx || y === cy ? W : '#b8321f'; }
  const c = CASTEDDU[(top ? y : y - 6) - 1]?.[(left ? x : x - 5) - 1];
  return c === 'C' ? '#b79d76' : c === 'K' ? '#8a7a5c' : c === 'S' ? '#2f5aa8' : W;
}

/** Campobasso: na czerwieni sześć srebrnych wież w dwóch rzędach po trzy, nad nimi złota korona (10×9 pikseli od góry pola). */
const TORRI = ['.Y..YY..Y.', '.YYYYYYYY.', '..........', '.WW.WW.WW.', '.WW.WW.WW.', '.WW.WW.WW.', '..........', '.WW.WW.WW.', '.WW.WW.WW.'];

/** L'Aquila: czarny orzeł ze skrzydłami opuszczonymi, złota korona, dziób i szpony (10×11 pikseli od góry pola). */
const AQUILA_AQ = [
  '....YY....',
  '....KK....',
  '...KKY....',
  '.K.KKK..K.',
  'KK.KKKK.KK',
  'KKKKKKKKKK',
  'KK.KKKK.KK',
  'K..KKKK..K',
  '....KK....',
  '...KKKK...',
  '...Y..Y...',
];

/** Perugia: srebrny gryf (głowa i skrzydła orła, ciało lwa) wspięty w lewo heraldycznie, w złotej koronie (10×11 pikseli od góry pola). */
const GRIFO = [
  '..YY......',
  '..WW......',
  '.WWW.W....',
  'YWWW.WW...',
  '..WWWWW...',
  '..WWWW....',
  '.WWWWW....',
  'W.WWWW....',
  '..WWWWW..W',
  '..W..WW.W.',
  '.W....WW..',
];

/** Herby stolic; `field`: kolor pola w pikselu (x, y) tarczy, x 1..10, y 1..12. Stolice bez planszy 3×3 (BOARDLESS
 *  w members.ts) herbu nie mają: na mapie Włoch stoi przy nich kropka. */
const SHIELDS: Partial<Record<CapitalId, { alt: string; field: (x: number, y: number) => string }>> = {
  // srebrne pole, czerwony krzyż (krzyż św. Ambrożego)
  milano: { alt: 'Coat of arms of Milano: a red cross on white', field: (x, y) => (x === 5 || x === 6 || y === 5 || y === 6 ? '#c0392b' : '#f4efe4') },
  // tarcza dzielona w pionie: złoto i czerwień
  napoli: { alt: 'Coat of arms of Napoli: gold and red halves', field: (x) => (x <= 5 ? '#e0a21a' : '#b8321f') },
  // srebrne pole, czerwona lilia (giglio)
  firenze: { alt: 'Coat of arms of Firenze: a red lily on white', field: (x, y) => (GIGLIO[y - 1]?.[x - 1] === 'R' ? '#c0392b' : '#f4efe4') },
  // błękitne pole, złoty byk
  torino: { alt: 'Coat of arms of Torino: a gold bull on blue', field: (x, y) => (TORO[y - 1]?.[x - 1] === 'Y' ? '#e0a21a' : '#2f5aa8') },
  // tarcza czwarta: czerwone krzyże na srebrze i złote LIBERTAS na błękicie, głowica z liliami
  bologna: { alt: 'Coat of arms of Bologna: red crosses on white and gold on blue, quartered', field: bologna },
  // srebrne pole, czerwony krzyż św. Jerzego; złota korona w głowicy odróżnia herb od Mediolanu
  genova: { alt: 'Coat of arms of Genova: a red cross on white under a gold crown', field: (x, y) => (y === 1 ? (x === 2 || x === 5 || x === 6 || x === 9 ? '#e0a21a' : '#f4efe4') : y === 2 ? (x >= 2 && x <= 9 ? '#e0a21a' : '#f4efe4') : x === 5 || x === 6 || y === 6 || y === 7 ? '#c0392b' : '#f4efe4') },
  // purpurowe pole, złoty krzyż grecki i ukośny rząd złotych znaków (S.P.Q.R.)
  // czerwone pole, złoty lew św. Marka (barwy sztandaru; czerwień odróżnia tarczę od błękitnego Turynu)
  venezia: { alt: 'Emblem of Venezia: the gold lion of Saint Mark on red', field: (x, y) => (LEONE[y - 1]?.[x - 1] === 'Y' ? '#e0a21a' : '#a3282a') },
  // czerwone pole, złoty orzeł z rozpostartymi skrzydłami
  // czerwone pole, trzy zielone wzgórza pod złotą koroną (godło z tarczy na piersi orła; samego orła i wstęgi z dewizą nie rysujemy)
  catanzaro: { alt: 'Emblem of Catanzaro: three hills under a gold crown on red', field: (x, y) => (y === 2 && (x === 3 || x === 5 || x === 6 || x === 8) ? '#e0a21a' : y === 3 && x >= 3 && x <= 8 ? '#e0a21a' : y >= 6 + Math.floor(Math.abs(x - 5.5)) || y >= 9 + Math.floor(Math.abs(x - 2.5)) || y >= 9 + Math.floor(Math.abs(x - 8.5)) ? '#3f7a3a' : '#b8321f') },
  // tarcza dzielona w pionie: srebro i czerwień
  bari: { alt: 'Coat of arms of Bari: white and red halves', field: (x) => (x <= 5 ? '#f4efe4' : '#b8321f') },
  // błękitne pole, srebrny wół z kłosami w pysku, w głowicy złota litera M (herb z 1939 r.; korony na rogach i dewizy nie rysujemy)
  matera: { alt: 'Coat of arms of Matera: a silver ox under a gold letter M on blue', field: (x, y) => { const c = BUE[y - 1]?.[x - 1]; return c === 'Y' ? '#e0a21a' : c === 'W' ? '#f4efe4' : '#2f5aa8'; } },
  // tarcza czwarta: krzyż św. Jana Chrzciciela i zamek na skale nad morzem (bez palm, trytonów i korony markiza)
  cagliari: { alt: 'Coat of arms of Cagliari: white crosses on red and a castle on a rock in the sea, quartered', field: cagliari },
  // sześć blankowanych srebrnych wież (trzy i trzy) na czerwieni, w głowicy złota korona; bez korony nad tarczą
  campobasso: { alt: 'Coat of arms of Campobasso: six silver towers on red under a gold crown', field: (x, y) => { const c = TORRI[y - 1]?.[x - 1]; return c === 'Y' ? '#e0a21a' : c === 'W' ? '#f4efe4' : '#b8321f'; } },
  // srebrne pole, czarny orzeł ze skrzydłami opuszczonymi, w złotej koronie (bez liter P.H.S. i dewizy IMMOTA MANET: za małe na 10 pikseli)
  // czerwone pole, srebrny gryf w złotej koronie (blazon z it.wikipedia: „Di rosso, al grifone d'argento, coronato d'oro”)
  perugia: { alt: 'Coat of arms of Perugia: a silver crowned griffin on red', field: (x, y) => { const c = GRIFO[y - 1]?.[x - 1]; return c === 'Y' ? '#e0a21a' : c === 'W' ? '#f4efe4' : '#b8321f'; } },
  laquila: { alt: "Coat of arms of L'Aquila: a black crowned eagle on silver", field: (x, y) => { const c = AQUILA_AQ[y - 1]?.[x - 1]; return c === 'Y' ? '#e0a21a' : c === 'K' ? '#2a2420' : '#f4efe4'; } },
  palermo: { alt: 'Coat of arms of Palermo: a gold eagle on red', field: (x, y) => (AQUILA[y - 1]?.[x - 1] === 'Y' ? '#e0a21a' : '#b8321f') },
  roma: { alt: 'Coat of arms of Roma: a gold cross and the letters SPQR on dark red', field: (x, y) => ((x === 3 && y >= 2 && y <= 4) || (y === 3 && x >= 2 && x <= 4) || (x === y - 1 && y >= 6 && y <= 9) ? '#e0a21a' : '#8e1b2f') },
};

export const hasShield = (id: string): id is CapitalId => id in SHIELDS;

/** Piksele herbu jako prostokąty SVG w jednostkach tarczy (12×14), do wstawienia we własne SVG (mapa). */
export function shieldRects(id: CapitalId) {
  const s = SHIELDS[id]!;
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
export const shieldAlt = (id: CapitalId) => SHIELDS[id]!.alt;

/** Herb jako SVG o szerokości `px` (wysokość z proporcji 12:14). */
export function shieldSvg(id: CapitalId, px = 36, cls = 'shield') {
  return `<svg class="${cls}" viewBox="0 0 12 14" width="${px}" height="${(px * 14) / 12}" shape-rendering="crispEdges" role="img" aria-label="${shieldAlt(id)}">${shieldRects(id)}</svg>`;
}
