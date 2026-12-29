// Lacjum jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-104 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Rzymu (cities/roma.ts), punkty miejsc z plot-geo.ts;
// Ariccia stoi w swoim prawdziwym miejscu (12,67° E), nie w odsuniętym z plot-geo.
//
// Z danych: wybrzeże, jeziora wulkaniczne i arkusze wysokości z regions/data/lazio.flat.json (scripts/flat-map/build.mjs),
// miasta i Monte Terminillo (2217 m, tag ele) z OpenStreetMap. Umowne: kolory, rysunki, przesunięcia naklejek i rząd
// sześciu pieczątek miasta wychodzący z Rzymu na morze. Rysunki idą za opisami tagów i planszy: Koloseum i kopuła
// św. Piotra w Rzymie; miasteczko za wysokim mostem nad zalesioną doliną i fraschetta z całą porchettą, chlebem
// i winem w Ariccii; owce pod łukami starego akweduktu i pecorino w Campagna Romana; pola karczochów nad morzem
// w Ladispoli; miasteczko pod Monti della Laga, owce i guanciale schnące na zimnym powietrzu w Amatrice.
import GEO from '../data/lazio.flat.json';
import { compass, scaleBar } from './art';
import { dome, house, mountain, ripples, sea, sheep, table, tree, wheel, smoke } from './kit';
import type { FlatRegion } from './region';

const PHONE = typeof matchMedia === 'function' && matchMedia('(max-width: 800px)').matches;
const DIO = typeof location === 'object' && new URLSearchParams(location.search).get('dio') !== 'off';

export const LEDE = 'All of Lazio as a paper map, north at the top: the land cut from stacked sheets of paper, darker on the Apennines toward Abruzzo, with the round volcanic lakes of the north cut out in blue, the Tyrrhenian to the west and the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are; Rome has six places of its own, and their stamps run from the city out to sea. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Lazio with north at the top: the volcanic lakes of Bolsena and Bracciano in the north, Rome on the Tiber near the coast, the Apennines darker in the east with Monte Terminillo marked, and the Tyrrhenian to the west; Tuscany, Umbria, Marche, Abruzzo and Campania are pale. Paper stickers mark the food places: Rome with the Colosseum and the dome of St Peter’s, and a row of six dish stamps running from the city out to sea; a hill town behind a high bridge and a fraschetta with a whole roast pig at Ariccia; sheep under the arches of an ancient aqueduct in the Campagna Romana; artichoke fields by the sea at Ladispoli; and a mountain town under the Monti della Laga with sheep and guanciale curing in the cold air at Amatrice.';

/** karczoch romanesco: okrągła główka na łodydze */
const artichoke = (x: number, y: number) => `<path class="c-green2 o" d="M${x - 0.4} ${y}v-4h.8v4z"/><path class="c-leaf o" d="M${x - 3} ${y - 4}c-1-2 0-3 1-3M${x + 3} ${y - 4}c1-2 0-3-1-3"/><circle class="c-olive o" cx="${x}" cy="${y - 6.4}" r="2.6"/><path class="c-purple o" d="M${x - 1.4} ${y - 7.4}l1.4-1.4 1.4 1.4z"/>`;
/** guanciale: trójkątny płat policzka na sznurku */
const guanciale = (x: number, y: number) => `<path class="l" d="M${x} ${y}v2"/><path class="c-fat o" d="M${x - 3} ${y + 2}h6l-1 8c-.4 2-3.6 2-4 0z"/><path class="c-ham o" d="M${x - 2.2} ${y + 4}h4.4l-.6 3.4h-3.2z"/>`;

const VIG: Record<string, string> = {
  // Rzym: Koloseum z trzema rzędami łuków, ukruszone z jednej strony, i kopuła św. Piotra za nim
  roma: `
    <path class="c-stone o" d="M0 80V70h100v10z"/>
    ${dome(78, 44, 13, 'c-stone2', 'c-grey')}<path class="c-stone2 o" d="M62 70V44h32v26z"/><path class="c-stone2 o" d="M76 31V27h4v4z"/><path class="c-stone3 o" d="M77.4 27l.6-4 .6 4z"/>
    <path class="c-ochre o" d="M4 70V40c14-4 40-4 56-1v31z"/><path class="c-ochre o" d="M60 39c-2 4-2 8 0 12-4 3-4 8-2 12v7"/>
    ${[0, 1, 2].map((r) => Array.from({ length: 7 }, (_, i) => `<path class="c-dark o" d="M${7.6 + i * 7.2} ${68 - r * 9.4}v-5a2.4 2.4 0 014.8 0v5z"/>`).join('')).join('')}
    <path class="l" d="M4 60h56M4 50.6h56"/>
    ${tree(96, 72, 0.6, 'c-pine', 0)}`,
  // Ariccia: wysoki most nad zalesioną doliną, miasteczko na wzgórzu, fraschetta z całą porchettą na ladzie
  ariccia: `
    <path class="c-green2 o" d="M0 40c10-4 20-4 26 0v40H0zM74 40c10-4 20-4 26 0v40H74z"/><path class="c-green o" d="M26 80V60c8-8 40-8 48 0v20z"/>
    ${tree(34, 64, 0.8, 'c-green2', 0)}${tree(50, 66, 0.9, 'c-green2', -1)}${tree(66, 64, 0.8, 'c-green2', -2)}
    <path class="c-stone2 o" d="M0 40h100v4H0z"/>${[14, 30, 46, 62, 78].map((x) => `<path class="c-stone2 o" d="M${x} 44h8v${x > 20 && x < 70 ? 18 : 6}h-8z"/>`).join('')}
    ${house(2, 40, 14, 12, 'c-cream', 'c-roof')}${dome(86, 40, 7, 'c-cream', 'c-grey')}
    <path class="c-wood o" d="M2 80V66h40v14z"/>${awningLite(0, 66, 44)}<path class="c-white o" d="M4 66h36v-2H4z"/>
    <path class="c-pork o" d="M8 64c0-3 4-5 12-5s14 2 14 5z"/><path class="c-ham o" d="M30 64c1-2 3-3 5-2l-1 2z"/><path class="l" d="M14 61v3M20 60v4M26 60.4v3.6"/>
    <path class="c-green2 o" d="M84 80v-8c0-1 1-2 2-2s2 1 2 2v8z"/><path class="c-bread o" d="M70 80c0-3 3-4 6-4s6 1 6 4z"/>${smoke(20, 58, 3)}`,
  // Campagna Romana: owce pod łukami starego akweduktu, krąg pecorino
  campagna: `
    <path class="c-green o" d="M0 80V52h100v28z"/>
    <path class="c-brick o" d="M0 38h70v6H0z"/>${[0, 1, 2, 3, 4].map((i) => `<path class="c-brick o" d="M${2 + i * 14} 44v20h4V50a4 4 0 016 0v14h4V44z"/>`).join('')}
    <path class="c-brick o" d="M72 64V48l4-4 2 6v14z"/><path class="c-brick o" d="M86 64v-8l3-3 1 11z"/>
    ${sheep(16, 74, 0.85, 1, 0)}${sheep(34, 72, 0.8, -1, -1.4)}${sheep(50, 76, 0.9, 1, -2.6)}${sheep(66, 74, 0.75, -1, -3.4)}
    ${wheel(84, 78, 12, 5, 'c-cream')}`,
  // Ladispoli: rzędy karczochów romanesco nad brzegiem, morze za polem
  ladispoli: `
    ${sea(40)}${ripples([[8, 46], [40, 44, 8], [76, 48]])}<path class="c-sand o" d="M0 56c30-3 70-3 100 0v-4c-30-3-70-3-100 0z"/>
    <path class="c-green o" d="M0 80V56c30-3 70-3 100 0v24z"/>
    ${[0, 1, 2].map((r) => `<g${r ? ` class="a-bob" style="animation-delay:${-r * 1.3}s"` : ''}>${Array.from({ length: 8 }, (_, i) => artichoke(6 + i * 12.4 + (r % 2) * 6, 66 + r * 7)).join('')}</g>`).join('')}`,
  // Amatrice: miasteczko pod Monti della Laga, owce, guanciale na drążku pod daszkiem na zimnym powietrzu
  amatrice: `
    ${mountain(0, 52, 56, 40, 'c-rockg', true)}${mountain(40, 52, 60, 44, 'c-rockg', true)}
    <path class="c-green o" d="M0 80V50c30-6 70-6 100 0v30z"/>
    ${house(4, 60, 14, 12, 'c-stone2', 'c-roof')}${house(18, 60, 12, 16, 'c-cream', 'c-roof')}${house(30, 60, 12, 12, 'c-stone2', 'c-roof')}
    <path class="c-wood o" d="M52 70V48h1.4v22zM94 70V48h1.4v22z"/><path class="c-roof o" d="M50 49l23-6 23 6z"/><path class="c-wood o" d="M52 52h44v1.4H52z"/>
    ${[58, 66, 74, 82, 90].map((x) => guanciale(x, 53.4)).join('')}
    ${sheep(16, 74, 0.85, 1, 0)}${sheep(34, 76, 0.8, -1, -2)}${sheep(66, 77, 0.8, 1, -3)}`,
};
/** prosty daszek fraschetty (pas płótna) */
function awningLite(x: number, y: number, w: number) { return `<path class="c-red o" d="M${x} ${y}h${w}l-2 -5H${x + 2}z"/>`; }

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };
const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  const P = (lon: number, lat: number): [number, number] => [+((lon - c1) * kx).toFixed(1), +(-(lat - c0) * 110.99).toFixed(1)];
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => P(lon, lat).join(' ')).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'roma', code: '12', name: 'Lazio',
  geo: GEO,
  bands: ['100', '400', '800', '1300', '1800'],
  vig: VIG,
  vigW: 30, ui: 1.2,
  spots: {
    ariccia: { vig: 'ariccia', off: [30, -1], at: [12.67, 41.72] },
    campagna: { vig: 'campagna', off: [6, 32], name: 'Campagna Romana' },
    ladispoli: { vig: 'ladispoli', off: [-34, -16] },
    amatrice: { vig: 'amatrice', off: [-32, -14] },
    trattoria: { stamp: [-16, 14], short: 'Trattoria' },
    suppli: { stamp: [-31, 28], short: 'Supplì' },
    ghetto: { stamp: [-46, 42], short: 'Ghetto' },
    campo: { stamp: [-61, 56], short: 'Campo' },
    pasticceria: { stamp: [-76, 70], short: 'Maritozzi' },
    testaccio: { stamp: [-93, 88], short: 'Testaccio' },
  },
  cityVig: 'roma', cityOff: [12, -28],
  // PROTOTYP lupy Rzymu (21 grudnia 2026): sześć miejsc miasta na planie centrum zamiast łańcuszka w morzu
  inset: {
    // na komputerze wyżej: w lewym dolnym rogu ramy stoi karczoch (region-plant.ts)
    ...(PHONE || !DIO ? { off: [-74, 60], r: 42 } : { off: [-76, 48], r: 40 }), center: [12.4765, 41.8890], span: 2.25, title: 'Roma · centro',
    // punkty lekko rozsunięte względem prawdziwych (cztery miejsca leżą w promieniu 1 km), kierunki zachowane
    at: {
      trattoria: [12.4618, 41.8935], // Trastevere
      suppli: [12.4690, 41.8842], // Trastevere, okolice San Francesco a Ripa
      ghetto: [12.4818, 41.8930], // Portico d’Ottavia
      campo: [12.4735, 41.8990], // Campo de’ Fiori
      pasticceria: [12.4935, 41.8968], // Esquilino / Monti
      testaccio: [12.4775, 41.8752], // Monte dei Cocci
    },
    river: [[12.4700, 41.9200], [12.4735, 41.9105], [12.4742, 41.9052], [12.4705, 41.9032], [12.4665, 41.9015], [12.4658, 41.8985], [12.4688, 41.8940], [12.4712, 41.8920],
      [12.4770, 41.8905], [12.4795, 41.8888], [12.4780, 41.8840], [12.4745, 41.8805], [12.4705, 41.8762], [12.4655, 41.8700]],
    labels: [['TRASTEVERE', 12.4625, 41.8815], ['CENTRO', 12.4800, 41.9035], ['TESTACCIO', 12.4850, 41.8775], ['MONTI', 12.4920, 41.9020]],
  },
  areas: ['Tuscia', 'Ciociaria'],
  towns: { viterbo: 'Viterbo', rieti: 'Rieti', latina: 'Latina', frosinone: 'Frosinone' },
  outAreas: ['Toscana', 'Umbria', 'Abruzzo', 'Campania', 'Marche'], seas: ['Mar Tirreno'],
  decor: peak('terminillo', 'Monte Terminillo 2217 m', 2.4, 1.2)
    + `<g color="#fbf4e4">${compass(-120, 114, 1.05)}</g>${scaleBar(40, 125, '#fbf4e4')}`,
  frame: [-145, -135, 145, 135],
  frames: ['mosaic', 'purple', 'terracotta'].map((f) => `fm-frame-wolf fm-frame-${f}`),
  // granica lądowa z Toskanią, Umbrią, Marche, Abruzzo, Molise i Kampanią: bez wybrzeża i wysp Pontyjskich
  borderClip: poly([[11.48, 42.44], [11.2, 42.5], [11.2, 43.2], [14.3, 43.2], [14.3, 41.0], [13.75, 41.22], [13.5, 41.3], [13.1, 41.33], [12.95, 41.45], [12.6, 41.5],
    [12.42, 41.72], [12.25, 41.86], [12.05, 42.02], [11.82, 42.17], [11.62, 42.36]]),
};
