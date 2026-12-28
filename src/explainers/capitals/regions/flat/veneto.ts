// Wenecja Euganejska jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-106 (D-035) domyślna plansza
// stolicy (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS
// w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Wenecji (cities/venezia.ts), punkty z plot-geo.ts.
//
// Z danych: wybrzeże, laguna (strefa ≤ 0,3 m w build.mjs), jeziora i arkusze wysokości z regions/data/veneto.flat.json
// (scripts/flat-map/build.mjs), miasta i Marmolada (Punta Penia 3343 m, tag ele) z OpenStreetMap. Umowne: kolory,
// rysunki, przesunięcia naklejek, trzy pieczątki miasta na morzu na wschód od Wenecji i tiramisù jako naklejka obok
// Treviso (tag nie ma własnego punktu). Rysunki idą za opisami tagów i planszy: kampanila, kopuły bazyliki i Pałac
// Dożów nad basenem w Wenecji; szopa z pęczkami radicchio w zbiornikach wody w Treviso; taca tiramisù pod portykiem;
// Arena i piekarnia z gwiaździstymi formami pandoro w Weronie; malga z miedzianym kotłem i krążkami Asiago, krowy na
// płaskowyżu; zielony dach Bazyliki Palladia, sztokfisz suchy jak drewno i gliniany garnek w Vicenzy; kolorowe domy
// Burano, łódź rybacka i fioletowe karczochy Sant’Erasmo. Gondola w winiecie Wenecji nie jest z tekstów (dodana).
import GEO from '../data/veneto.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { boat, cauldron, cheeseShelf, cow, dome, flatHouse, house, mountain, ripples, sea, table, tower, flakes, smoke } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of the Veneto as a paper map, north at the top: the land cut from stacked sheets of paper, pale on the plain and darker up the Prealps and the Dolomites to the Marmolada, with Venice in its lagoon, Lake Garda on the west and the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, and the city’s own places are three stamps in the sea east of the lagoon. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of the Veneto with north at the top: the Dolomites dark in the north with the Marmolada marked, the plain in the middle and south, Lake Garda on the west and the Venetian lagoon and the Po delta on the Adriatic; Trentino, Friuli, Lombardy, Emilia-Romagna and Austria are pale. Paper stickers mark the food places: Venice with the bell tower, the domes of the basilica and the Doge’s Palace on the water, and three dish stamps in the sea; bunches of radicchio standing in tanks in a dark shed at Treviso, with a tray of tiramisù under a portico beside it; the Roman Arena and a bakery with star-shaped pandoro moulds at Verona; a summer dairy with a copper cauldron, wheels of Asiago and cows on the plateau; Palladio’s green-roofed Basilica, hanging stockfish and a clay pan at Vicenza; and the bright houses of Burano with a fishing boat and violet artichokes on Sant’Erasmo.';

/** pęczek radicchio tardivo: długie czerwone liście z białą żyłką */
const radicchio = (x: number, y: number) => `<path class="c-purple o" d="M${x - 2} ${y}c-1-4-1-8 0-10 1 2 1.4 6 1 10zM${x} ${y}c0-5 .4-9 1-11 .8 2 .6 7-.2 11zM${x + 2} ${y}c.6-4 1.6-7 2.6-9 .2 3-.6 6-1.6 9z"/><path class="l" d="M${x - 1.6} ${y - 7}v6M${x + 0.6} ${y - 8}v7"/>`;
/** gwiaździsta forma pandoro (ośmioramienna u podstawy, ścięta piramida) */
const pandoro = (x: number, y: number, s = 1) => `<path class="c-honey o" d="M${x - 5 * s} ${y}l1.4-${3 * s}-1-${1.4 * s} ${2.4 * s}-${1 * s} ${1.6 * s}-${4 * s} ${1.6 * s} ${4 * s} ${2.4 * s} ${1 * s}-1 ${1.4 * s} 1.4 ${3 * s}z"/><path class="c-white o" d="M${x - 2.4 * s} ${y - 8 * s}l${2.4 * s}-${1.4 * s} ${2.4 * s} ${1.4 * s}z"/>`;
/** karczoch fioletowy */
const artichoke = (x: number, y: number) => `<path class="c-green2 o" d="M${x - 0.4} ${y}v-4h.8v4z"/><path class="c-purple o" d="M${x} ${y - 9}c2 1 3 3 2.4 5H${x - 2.4}c-.6-2 .4-4 2.4-5z"/>`;

const VIG: Record<string, string> = {
  // Wenecja: kampanila, kopuły bazyliki i Pałac Dożów nad basenem, gondola na wodzie
  venezia: `
    ${sea(64)}${ripples([[6, 70], [30, 74, 8], [70, 72], [86, 76, 6]])}
    <path class="c-stone o" d="M0 64h100v3H0z"/>
    <path class="c-pink o" d="M50 64V44h46v20z"/><path class="c-white o" d="M50 52h46v1.6H50z"/>${[54, 60, 66, 72, 78, 84, 90].map((x) => `<path class="c-dark o" d="M${x} 64v-6a2 2 0 014 0v6z"/>`).join('')}
    <path class="c-marble o" d="M18 64V46h30v18z"/>${dome(24, 46, 5, 'c-marble', 'c-copper2')}${dome(33, 46, 6, 'c-marble', 'c-copper2')}${dome(42, 46, 5, 'c-marble', 'c-copper2')}
    <path class="c-dark o" d="M28 64v-8a5 5 0 0110 0v8z"/>
    ${tower(4, 64, 9, 52, 'c-brick', 'pyr', 'c-copper2')}
    <path class="c-dark o" d="M58 77c6 2 22 2 30-1l-1 2c-8 2-22 2-28 0z"/><path class="l" d="M86 76l4-6"/>`,
  // Treviso: ciemna szopa, pęczki radicchio z korzeniem w zbiornikach wody, pole po przymrozkach
  radicchio: `
    <path class="c-green o" d="M0 80V60h100v20z"/><path class="c-white" d="M2 66h14M30 70h10M70 66h12" stroke="#f6efe2" stroke-width="1.4" stroke-linecap="round"/>
    <path class="c-wood o" d="M14 70V34h72v36z"/><path class="c-roof o" d="M10 35l40-16 40 16z"/><path class="c-dark o" d="M20 70V40h60v30z"/>
    <path class="c-water o" d="M24 70v-8h22v8zM54 70v-8h22v8z"/>
    ${[28, 34, 40, 58, 64, 70].map((x, i) => `<g${i % 2 ? '' : ` class="a-sway" style="animation-delay:${-i * 0.6}s"`}>${radicchio(x, 64)}</g>`).join('')}${ripples([[26, 67], [57, 67]])}`,
  // Treviso: osteria pod portykiem, taca tiramisù na stole
  tiramisu: `
    <path class="c-stone o" d="M0 80V70h100v10z"/>
    <path class="c-ochre o" d="M0 70V36h100v34z"/><path class="c-roof o" d="M-2 36h104v-3H-2z"/>
    ${[4, 28, 52, 76].map((x) => `<path class="c-cream o" d="M${x} 70V48a10 10 0 0120 0v22z"/>`).join('')}<path class="c-glass o" d="M8 40h6v5H8zM32 40h6v5h-6zM56 40h6v5h-6zM80 40h6v5h-6z"/>
    ${table(26, 80, 48)}<path class="c-white o" d="M32 71.6h36v-6H32z"/><path class="c-cream o" d="M33 66h34v-3H33z"/><path class="c-choc o" d="M33 63h34v-1.6H33z"/>${flakes([[37, 46], [45, 42], [53, 46], [61, 42]], 'c-choc', 1.8)}`,
  // Werona: łuki Areny, piekarnia z wysokimi gwiaździstymi formami, pandoro pod cukrem na ladzie
  pandoro: `
    <path class="c-stone o" d="M0 80V70h100v10z"/>
    <path class="c-pink o" d="M0 70V38c14-4 30-6 48-6v38z"/><path class="c-stone2 o" d="M0 50c14-3 30-4 48-4v2c-18 0-34 1-48 4z"/>
    ${[4, 14, 24, 34].map((x) => `<path class="c-dark o" d="M${x} 70v-10a3.6 3.6 0 017.2 0v10zM${x} 44v-3a3 3 0 016 0v3z"/>`).join('')}
    <path class="c-cream o" d="M52 70V40h46v30z"/><path class="c-roof o" d="M50 41l25-10 25 10z"/><path class="c-dark o" d="M56 70V48h18v22z"/><g class="a-flame"><path class="c-fire o" d="M58 70c-1-6 2-9 4-14 1 3 2 4 3 6 1-3 2-5 4-7 0 5 4 9 3 15z"/></g>
    <path class="c-wood o" d="M76 70v-10h20v10z"/>${pandoro(81, 60, 0.9)}${pandoro(91, 60, 0.9)}
    ${[60, 66, 72].map((x) => `<path class="c-copper o" d="M${x - 2.6} 66l1-8h3.2l1 8z"/>`).join('')}${flakes([[78, 36], [84, 34], [90, 36], [95, 38]], 'c-white', 1.8)}${smoke(68, 31, 3.4)}`,
  // Asiago: malga na płaskowyżu, miedziany kocioł, krążki na półkach, krowy na łące
  asiago: `
    ${mountain(0, 50, 50, 26, 'c-rockg', false)}${mountain(46, 50, 54, 22, 'c-rockg', false)}
    <path class="c-green o" d="M0 80V48c30-4 70-4 100 0v32z"/>
    ${house(48, 70, 46, 18, 'c-stone2', 'c-wood')}<path class="c-dark o" d="M52 70V56h22v14z"/>${cheeseShelf(53, 68, 2, 3, 9, 3.4)}
    ${cauldron(84, 70, 0.75)}
    ${cow(16, 70, 0.85, 1, 0)}${cow(34, 76, 0.8, -1, -2)}`,
  // Vicenza: Bazylika Palladia z zielonym miedzianym dachem, sklep z twardym sztokfiszem, gliniany garnek na stole
  baccala: `
    <path class="c-stone o" d="M0 80V68h100v12z"/>
    <path class="c-marble o" d="M4 68V40h56v28z"/><path class="c-teal o" d="M2 40c6-12 18-18 30-18s24 6 30 18z"/>
    ${[8, 20, 32, 44].map((x) => `<path class="c-dark o" d="M${x} 68v-10a4 4 0 018 0v10zM${x + 1} 52v-6a3 3 0 016 0v6z"/>`).join('')}
    <path class="c-cream o" d="M64 68V44h34v24z"/><path class="c-wood o" d="M64 48h34v1.4H64z"/>
    ${[69, 76, 83, 90].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.6}s"><path class="c-straw o" d="M${x} 49.4h4l-.6 12-1.4 2-1.4-2z"/></g>`).join('')}
    <path class="c-redearth o" d="M30 80c0-4 4-6 10-6s10 2 10 6z"/><path class="c-white o" d="M32 74.6h16v1.4H32z"/>`,
  // laguna: kolorowe domy Burano z krzywą dzwonnicą, łódź rybaka, fioletowe karczochy Sant’Erasmo
  laguna: `
    ${sea(54)}${ripples([[4, 60], [40, 62, 8], [80, 60]])}
    <path class="c-stone o" d="M0 56h62v4H0z"/>
    ${flatHouse(2, 56, 10, 16, 'c-red')}${flatHouse(12, 56, 10, 14, 'c-yellow')}${flatHouse(22, 56, 10, 17, 'c-blue')}${flatHouse(32, 56, 10, 13, 'c-lime')}${flatHouse(42, 56, 10, 15, 'c-pink')}
    <g transform="rotate(5 56 56)">${tower(52, 56, 6, 30, 'c-cream', 'pyr')}</g>
    ${boat(26, 68, 0.9, 1, 'c-white', 'c-green2', 0)}
    <path class="c-green o" d="M60 80V70c14-3 26-3 40 0v10z"/>${[66, 72, 78, 84, 90, 96].map((x, i) => artichoke(x, 78 - (i % 2))).join('')}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };
const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'venezia', code: '05', name: 'Veneto',
  geo: GEO,
  lakes: [-112, -20, 40, 62],
  bands: ['60', '300', '1000', '1800', '2600'],
  vig: VIG,
  vigW: 30, ui: 1.2,
  spots: {
    radicchio: { vig: 'radicchio', off: [16, -22], name: 'Treviso' },
    tiramisu: { vig: 'tiramisu', near: 'radicchio', off: [-30, -6], name: 'Tiramisù' },
    pandoro: { vig: 'pandoro', off: [-14, 30], name: 'Verona' },
    asiago: { vig: 'asiago', off: [-14, -30] },
    baccala: { vig: 'baccala', off: [-10, 30], name: 'Vicenza' },
    laguna: { vig: 'laguna', off: [34, -14], name: 'Lagoon' },
    rialto: { stamp: [30, 10], short: 'Rialto' },
    bacaro: { stamp: [48, 14], short: 'Bàcaro' },
    trattoria: { stamp: [66, 18], short: 'Trattoria' },
  },
  cityVig: 'venezia', cityOff: [-2, 40],
  areas: ['Dolomiti', 'Polesine'], // bez Valpolicelli: jej punkt zasłania karteczka Werony
  towns: { padova: 'Padova', rovigo: 'Rovigo', belluno: 'Belluno' },
  outAreas: ['Trentino-Alto Adige', 'Friuli-Venezia Giulia', 'Lombardia', 'Emilia-Romagna', 'Austria'], seas: ['Mare Adriatico'],
  decor: peak('marmolada', 'Marmolada 3343 m', 2.4, 1.2)
    + `<g color="#3b2a1c">${compass(-106, -30, 1.1)}</g>${scaleBar(-100, 120, '#3b2a1c')}<g filter="url(#fm-stickC)">${mapBoat(120, 110, 0.34)}</g>`,
  frame: [-135, -128, 140, 130],
  frames: ['lace', 'murrine'].map((f) => `fm-frame-marco fm-frame-${f}`),
  // granica lądowa z Trydentem, Friulem, Lombardią i Emilią: bez wybrzeża, laguny i delty Padu
  borderClip: poly([[10.4, 44.6], [10.4, 46.9], [13.25, 46.9], [13.12, 45.7], [12.85, 45.62], [12.55, 45.55], [12.33, 45.52], [12.2, 45.45], [12.13, 45.3],
    [12.2, 45.15], [12.25, 45.0], [12.3, 44.85], [12.3, 44.6]]),
};
