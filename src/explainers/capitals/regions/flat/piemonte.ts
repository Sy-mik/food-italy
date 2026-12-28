// Piemont jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-105 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Turynu (cities/torino.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: arkusze wysokości i jeziora z regions/data/piemonte.flat.json (scripts/flat-map/build.mjs), miasta
// i Monviso (3841 m, tag ele) z OpenStreetMap. Region nie ma morza, więc przerywana granica biegnie dookoła.
// Umowne: kolory, rysunki, przesunięcia naklejek i rząd czterech pieczątek miasta na zachód od Turynu (Vermouth
// to rysunek, bo bar nie ma dania). Rysunki idą za opisami tagów i planszy: domy z arkadami przy Piazza Castello
// i Mole Antonelliana za nimi; winnice Nebbiolo, leszczyny i dęby z kopaczem trufli w Langhe; letnie pastwisko,
// kamienna chata i krążki Castelmagno na półkach w Valle Grana; winnice Barbery, pole garbatych kardów i infernot
// wykuty pod domem w Monferrato; białe krowy piemonckie, namiot jarmarku i kocioł bollito w Carrù.
import GEO from '../data/piemonte.flat.json';
import { compass, scaleBar } from './art';
import { cauldron, cheeseShelf, cow, house, mountain, person, tree, vines, flag } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Piedmont as a paper map, north at the top: the land cut from stacked sheets of paper, darkest on the Alps that ring it on three sides, from Monviso to the Ossola, and pale on the plain and the hills of the Langhe and the Monferrato, with the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, and Turin’s own places are four stamps west of the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Piedmont with north at the top: the Alps in a dark arc on the west and north, with Monviso marked, Lake Maggiore in blue in the north-east, and the plain and hills in the middle and south; France, the Aosta Valley, Switzerland, Lombardy and Liguria are pale. Paper stickers mark the food places: Turin with arcaded houses and the tall spire of the Mole Antonelliana, and four stamps beside it, one a vermouth bottle; Nebbiolo vineyards under a hill village, with a white truffle and hazelnuts, in the Langhe; snowy peaks, a stone hut and a cut wheel of Castelmagno in the Valle Grana; Barbera vines, bent cardoons, a pot of bagna càuda and a cellar cut into the rock under a farmhouse in the Monferrato; and a white ox, a fair tent and a steaming pot of bollito at Carrù.';

/** pieczątka baru: butelka vermouthu i kieliszek z plasterkiem pomarańczy (bar nie ma dania) */
const VERMOUTH = '<path class="c-red o" d="M5 18v-9c0-1.4 1-2.4 1.6-3V3h2.8v3c.6.6 1.6 1.6 1.6 3v9z"/><path class="c-cream o" d="M5.6 11h4.8v3.6H5.6z"/><path class="c-glass o" d="M12.4 9h5l-1 5h-3z"/><path class="c-red o" d="M12.8 11h4.2l-.6 3h-3z"/><path class="l" d="M14.9 14v3.4M13 17.6h3.8"/><circle class="c-orange o" cx="17.4" cy="9" r="1.4"/>';
/** kard garbaty: blada łodyga wygięta w łuk */
const cardoon = (x: number, y: number) => `<path class="c-cream o" d="M${x} ${y}c0-5 2-8 6-9l.6 1.4c-3 1-4.4 3.6-4.4 7.6z"/><path class="c-leaf o" d="M${x + 5} ${y - 9}c2-2 4-2 5 0-2 .6-3.6.6-5 0z"/>`;
/** leszczyna: niska okrągła korona */
const hazel = (x: number, y: number, d = 0) => tree(x, y, 0.75, 'c-olive', d);

const VIG: Record<string, string> = {
  // Turyn: domy z arkadami przy Piazza Castello, za nimi Mole Antonelliana z kopułą i iglicą
  torino: `
    <path class="c-stone o" d="M0 80V72h100v8z"/>
    <path class="c-stone2 o" d="M36 62V34h28v28z"/><path class="l" d="M42 40v8M50 40v8M58 40v8"/><path class="c-stone3 o" d="M34 34h32v-2.4H34z"/>
    <path class="c-stone3 o" d="M38 31.6l12-18 12 18z"/><path class="l" d="M44 31.6l6-12M56 31.6l-6-12"/>
    <path class="c-stone2 o" d="M46.4 14V9h7.2v5z"/><path class="c-stone3 o" d="M48.8 9L50 0l1.2 9z"/>
    <path class="c-ochre o" d="M0 72V58h100v14z"/><path class="c-roof o" d="M-2 58h104v-2.6H-2z"/>
    ${Array.from({ length: 10 }, (_, i) => `<path class="c-dark o" d="M${3 + i * 10} 72v-6a3.6 3.6 0 017.2 0v6z"/>`).join('')}<path class="l" d="M0 62h100"/><g transform="translate(14 55.4) scale(2)">${flag(0, 0, 'c-blue', 'c-yellow', 'c-blue')}</g><g transform="translate(78 55.4) scale(2)">${flag(0, 0, 'c-blue', 'c-yellow', 'c-blue')}</g>`,
  // Langhe: winnice Nebbiolo na wzgórzu, leszczyny, dęby i człowiek wykopujący białą truflę
  langhe: `
    <path class="c-green o" d="M0 50c14-10 32-14 50-10 20-8 38-6 50 2v38H0z"/>
    ${vines(4, 52, 50, 7)}${vines(6, 58, 48, 7)}${vines(8, 64, 46, 6)}
    ${hazel(66, 56, 0)}${hazel(78, 54, -1)}${hazel(90, 56, -2)}
    <path class="c-green2 o" d="M0 80V68h100v12z"/>
    ${tree(14, 76, 1.05, 'c-green2', 0)}${tree(84, 78, 1.1, 'c-green2', -1.4)}
    <g class="a-bob">${person(48, 78, 0.9, 'c-brown', 'down', 'c-dark')}<path class="c-wood o" d="M52 70l6 8-.8.6-6-8z"/></g><circle class="c-cream o" cx="60" cy="78" r="1.6"/>`,
  // Valle Grana: letnie pastwisko pod szczytami, kamienna chata, krążki Castelmagno na półkach, krowy
  castelmagno: `
    ${mountain(0, 50, 56, 40, 'c-rockg', true)}${mountain(40, 50, 60, 44, 'c-rockg', true)}
    <path class="c-green o" d="M0 80V48c30-6 70-6 100 0v32z"/>
    ${house(54, 72, 34, 18, 'c-stone2', 'c-rockg', false)}<path class="c-dark o" d="M58 72V58h20v14z"/>${cheeseShelf(59.4, 70, 2, 3, 8, 3.4, 'c-cream')}
    ${cow(20, 70, 0.9, 1, 0, 'c-cow', true)}${cow(40, 76, 0.8, -1, -2, 'c-white', false)}`,
  // Monferrato: winnice Barbery, pole garbatych kardów, dom z infernotem wykutym w skale pod spodem
  monferrato: `
    <path class="c-green o" d="M0 46c20-8 40-10 60-6 18-4 30-2 40 2v38H0z"/>
    ${vines(4, 48, 44, 6, 'c-vine')}${vines(6, 54, 42, 6, 'c-vine')}
    <path class="c-redearth o" d="M0 80V60h48v20z"/>${[4, 12, 20, 28, 36].map((x, i) => `<g class="a-sway" style="animation-delay:${-i * 0.6}s">${cardoon(x, 76)}</g>`).join('')}${[8, 16, 24, 32, 40].map((x, i) => `${cardoon(x, 68)}`).join('')}
    <path class="c-sand o" d="M52 80V58h48v22z"/>${house(56, 58, 38, 16, 'c-cream', 'c-roof')}
    <path class="c-dark o" d="M62 80V67c0-3 4-5 12-5s12 2 12 5v13z"/>${[66, 70, 74, 78, 82].map((x) => `<path class="c-green2 o" d="M${x} 78v-6h2v6z"/>`).join('')}<path class="c-wood o" d="M64 72h20v1H64z"/>`,
  // Carrù: białe krowy rasy piemonckiej na jarmarku, namiot z kotłem bollito
  carru: `
    <path class="c-stone3 o" d="M0 80V56h100v24z"/><path class="l" d="M6 62h12M30 66h18M66 60h14"/>
    <path class="c-white o" d="M52 66V42h46v24z"/><path class="c-red o" d="M48 44l27-14 27 14z"/><path class="l" d="M75 30v36"/>
    ${cauldron(66, 66, 0.8)}${cauldron(84, 66, 0.7)}
    ${cow(18, 74, 1.05, 1, 0, 'c-white', false)}${cow(42, 75, 0.95, -1, -2, 'c-white', false)}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number, anchor = 'start') => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" text-anchor="${anchor}" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'torino', code: '01', name: 'Piemonte',
  // nazwa jeziora przy wodzie, na wschód od niej (w fokusie na mapie kraju nie widać jej, bo granica regionu ją przycina); sąsiedzi bliżej granicy, w węższym kadrze
  geo: { ...GEO, areas: { ...GEO.areas, 'Lago Maggiore': [85, -48], 'France': [-95, 55], 'Lombardia': [88, -6], 'Switzerland': [-24, -119], 'Valle d’Aosta': [-52, -64] } },
  lakes: [-400, -400, 800, 392], // same jeziora na północy: na południu kadru jest Morze Liguryjskie
  bands: ['200', '500', '1000', '2000', '3000'],
  vig: VIG,
  vigW: 36, ui: 1.3,
  spots: {
    langhe: { vig: 'langhe', off: [36, 4] },
    castelmagno: { vig: 'castelmagno', off: [-26, 16], name: 'Valle Grana' },
    monferrato: { vig: 'monferrato', off: [38, -14] },
    carru: { vig: 'carru', off: [34, 32], name: 'Carrù' },
    cioccolateria: { stamp: [-24, -17], short: 'Chocolate' },
    vermouth: { stamp: [-46, -17], short: 'Vermouth', glyph: VERMOUTH },
    piola: { stamp: [-24, 5], short: 'Piola' },
    grissini: { stamp: [-46, 5], short: 'Grissini' },
  },
  cityVig: 'torino', cityOff: [6, -32],
  areas: ['Roero', 'Valsesia', 'Ossola', 'Lago Maggiore'],
  towns: { cuneo: 'Cuneo', novara: 'Novara', biella: 'Biella', verbania: 'Verbania' },
  townsLeft: ['verbania'],
  outAreas: ['France', 'Valle d’Aosta', 'Switzerland', 'Lombardia'], seas: [],
  decor: peak('monviso', 'Monviso 3841 m', -2.4, 1.2, 'end')
    + `<g color="#3b2a1c">${compass(92, 28, 1.05)}</g>${scaleBar(60, -140, '#3b2a1c')}`,
  // wąski kadr jak w Lombardii: na telefonie skalę wyznacza szerokość, a region ma ok. 200 km
  frame: [-108, -138, 108, 138],
  frames: ['fm-frame-croce fm-frame-bandera', 'fm-frame-toro fm-frame-nocciola'],
  // granica ze wszystkich stron: region nie ma wybrzeża
  borderBox: [-400, -400, 400, 400],
};
