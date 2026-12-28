// Liguria jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-105 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Genui (cities/genova.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/liguria.flat.json (scripts/flat-map/build.mjs), miasta
// i Monte Saccarello (2200 m, tag ele, szczyt na granicy z Francją) z OpenStreetMap. Umowne: kolory, rysunki,
// przesunięcia naklejek, winieta Genui i szklarnie Pra’ postawione na morzu przed brzegiem, Recco w górach nad
// wybrzeżem i rząd czterech pieczątek miasta wychodzący z Genui w morze. Rysunki idą za opisami tagów i planszy:
// latarnia Lanterna, port, tarasy domów i pasiasta katedra San Lorenzo w Genui; szklarnie z bazylią na tarasach nad
// morzem i torami, domy obok w Pra’; focacceria na nabrzeżu, pastelowe domy i łodzie na kamykach w Recco.
import GEO from '../data/liguria.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { boat, flatHouse, house, ripples, sea, tower } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Liguria as a paper map, north at the top: a narrow arc of land cut from stacked sheets of paper, its mountains rising straight from the sea, with the Ligurian Sea below and the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, and since the coast is so narrow most of them stand in the sea in front of it, with Genoa’s own places as four stamps in a row out to sea. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Liguria with north at the top: a thin arc of coast and mountains from France to Tuscany, with Monte Saccarello marked on the French border and the Ligurian Sea below; Piedmont, Emilia-Romagna, Tuscany and France are pale. Paper stickers mark the food places: Genoa with the Lanterna lighthouse, the port, terraced houses and the striped cathedral, and a row of four dish stamps out to sea; basil greenhouses on terraces above the sea and the railway at Pra’; and a seafront focacceria with pastel houses and boats on the pebbles at Recco.';

/** szklarnia: szklany daszek i rzędy bazylii w środku */
const greenhouse = (x: number, y: number, w: number) => `<path class="c-glassg o" d="M${x} ${y}v-8l${w / 2}-4 ${w / 2} 4v8z"/><path class="l" d="M${x + w / 4} ${y}v-10M${x + w / 2} ${y}v-12M${x + (3 * w) / 4} ${y}v-10"/>${Array.from({ length: Math.floor(w / 4) }, (_, i) => `<circle class="c-leaf" cx="${x + 2 + i * 4}" cy="${y - 1.6}" r="1.3"/>`).join('')}`;

const VIG: Record<string, string> = {
  // Genua: Lanterna nad portem, tarasy kolorowych domów na zboczu, pasiasta fasada katedry San Lorenzo
  genova: `
    <path class="c-green2 o" d="M0 50c14-14 34-22 56-22s34 8 44 18v34H0z"/>
    ${flatHouse(30, 52, 10, 14, 'c-yellow')}${flatHouse(40, 50, 10, 16, 'c-pink')}${flatHouse(50, 52, 10, 13, 'c-ochre')}${flatHouse(60, 50, 12, 17, 'c-red')}${flatHouse(46, 38, 10, 12, 'c-cream')}${flatHouse(58, 36, 10, 12, 'c-yellow')}
    <path class="c-white o" d="M74 62V42l9-6 9 6v20z"/>${[0, 1, 2, 3, 4].map((i) => `<path class="c-dark o" d="M74 ${44 + i * 4}h18v1.6H74z"/>`).join('')}<path class="c-dark o" d="M80 62v-7a3 3 0 016 0v7z"/>
    ${sea(62)}${ripples([[30, 70, 8], [56, 74], [84, 72, 6]])}<path class="c-stone o" d="M0 62h100v3H0z"/>
    <path class="c-stone2 o" d="M6 66V58h14v8z"/>${tower(9, 58, 8, 24, 'c-white', 'flat')}<path class="c-stone2 o" d="M10 34V29h6v5z"/><path class="c-yellow o" d="M11 33v-3h4v3z"/><path class="c-dark o" d="M9.4 29l3.6-3 3.6 3z"/>
    ${boat(40, 74, 0.8, 1, 'c-white', 'c-blue', 0)}`,
  // Pra’: szklarnie z bazylią na tarasach nad torami i morzem, domy tuż obok
  basilico: `
    <path class="c-green2 o" d="M0 30c20-4 40-6 60-4 20 2 30 6 40 10v44H0z"/>
    ${[38, 50, 62].map((y, i) => `<path class="c-stone2 o" d="M0 ${y}h${100 - i * 6}v2H0z"/>`).join('')}
    ${greenhouse(4, 38, 24)}${greenhouse(32, 38, 24)}${greenhouse(8, 50, 26)}${greenhouse(40, 50, 22)}${greenhouse(4, 62, 22)}${greenhouse(30, 62, 26)}
    ${house(70, 50, 14, 14, 'c-pink', 'c-roof')}${house(84, 50, 12, 10, 'c-yellow', 'c-roof')}${house(66, 62, 12, 12, 'c-ochre', 'c-roof')}
    <path class="c-stone3 o" d="M0 64h100v2.4H0z"/><path class="l" d="M0 65.2h100"/>
    ${sea(68)}${ripples([[10, 74], [50, 76, 8], [84, 74]])}`,
  // Recco: focacceria na nabrzeżu, pastelowe domy, łodzie wyciągnięte na kamyki
  recco: `
    <path class="c-green2 o" d="M0 46c16-12 34-16 50-12 20-6 36-2 50 6v40H0z"/>
    ${flatHouse(4, 62, 12, 22, 'c-pink')}${flatHouse(16, 62, 12, 18, 'c-yellow')}${flatHouse(28, 62, 12, 24, 'c-ochre')}${flatHouse(68, 62, 12, 20, 'c-lime')}${flatHouse(80, 62, 14, 18, 'c-pink')}
    <path class="c-cream o" d="M42 62V44h24v18z"/><path class="c-red o" d="M40 46h28l-2 4H42z"/><path class="c-dark o" d="M46 62v-8h6v8z"/><path class="c-bread o" d="M55 56h8v-2h-8z"/>
    <path class="c-stone2 o" d="M0 62h100v8H0z"/>${Array.from({ length: 16 }, (_, i) => `<circle class="c-stone3" cx="${3 + i * 6.2}" cy="${66 + (i % 3)}" r=".9"/>`).join('')}
    ${boat(18, 68, 0.75, 1, 'c-blue', 'c-white', 0)}${boat(70, 68, 0.7, -1, 'c-white', 'c-red', -1)}
    ${sea(70)}${ripples([[10, 76], [44, 74, 8], [80, 77]])}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };
const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'genova', code: '07', name: 'Liguria',
  geo: GEO,
  bands: ['200', '500', '900', '1300', '1700'],
  vig: VIG,
  vigW: 26, ui: 1,
  spots: {
    basilico: { vig: 'basilico', off: [-30, 32], name: 'Pra’' },
    recco: { vig: 'recco', off: [30, -24] },
    focacceria: { stamp: [14, 22], short: 'Focacceria' },
    sciamadda: { stamp: [30, 29], short: 'Farinata' },
    trattoria: { stamp: [46, 36], short: 'Trattoria' },
    pasticceria: { stamp: [62, 43], short: 'Pandolce' },
  },
  cityVig: 'genova', cityOff: [-10, 34],
  areas: ['Riviera di Ponente'],
  towns: { imperia: 'Imperia', savona: 'Savona', spezia: 'La Spezia', nice: 'Nice' },
  outAreas: ['Piemonte', 'Emilia-Romagna', 'Toscana', 'France'], seas: ['Mar Ligure'],
  decor: peak('saccarello', 'Monte Saccarello 2200 m', 2.4, 1.2)
    + `<g color="#fbf4e4">${compass(100, 70, 1.1)}</g>${scaleBar(-120, 88, '#fbf4e4')}<g filter="url(#fm-stickC)">${mapBoat(-90, 70, 0.34)}</g>`,
  frame: [-133, -90, 133, 100],
  frames: ['laggioni', 'albisola'].map((f) => `fm-crest fm-frame-croce-ge fm-frame-${f}`),
  // granica lądowa z Francją, Piemontem, Emilią i Toskanią: wszystko na północ od linii biegnącej tuż w głębi lądu
  borderClip: poly([[7.0, 43.6], [7.0, 45.2], [10.6, 45.2], [10.6, 43.9], [10.0, 44.08], [9.83, 44.14], [9.62, 44.21], [9.42, 44.3], [9.3, 44.36], [9.14, 44.39],
    [8.93, 44.44], [8.75, 44.44], [8.6, 44.4], [8.46, 44.33], [8.3, 44.19], [8.17, 44.05], [8.03, 43.93], [7.78, 43.86], [7.5, 43.82]]),
};
