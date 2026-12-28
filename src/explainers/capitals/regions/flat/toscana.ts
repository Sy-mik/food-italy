// Toskania jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-104 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Florencji (cities/firenze.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: wybrzeże, wyspy i arkusze wysokości z regions/data/toscana.flat.json (scripts/flat-map/build.mjs), miasta
// i Monte Amiata (1738 m, tag ele) z OpenStreetMap. Umowne: kolory, rysunki, przesunięcia naklejek i pieczątki czterech
// miejsc Florencji na wschód od miasta. Rysunki idą za opisami tagów: białe krowy Chianina w Val di Chiana; wzgórza
// pszenicy, cyprysy przy białej drodze i stół z pici w Val d’Orcia; Campo pod Torre del Mangia i stragan z panforte
// w Sienie; łodzie, targ rybny na nabrzeżu i garnek cacciucco w Livorno; szare krowy maremmana z rogami w kształcie liry,
// buttero na koniu, owce i pecorino na półkach w Maremmie; marmurowa wieś w Alpach Apuańskich i marmurowe wanny
// z lardo w Colonnacie. Kopuła i dzwonnica w winiecie Florencji nie są z tekstów tagów (dodane do rysunku).
import GEO from '../data/toscana.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { boat, cauldron, cheeseShelf, cow, cypress, dome, house, lonlat, mountain, rider, ripples, sea, sheep, table, tower, wheat, flakes, flag } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Tuscany as a paper map, north at the top: the land cut from stacked sheets of paper, darker on the Apennines, the Apuan Alps and Monte Amiata, with Elba and the smaller islands off the coast and the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are. Florence’s own places are four stamps beside the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Tuscany with north at the top and the Tyrrhenian and Ligurian seas to the west; Liguria, Emilia-Romagna, Umbria, Lazio and Marche are pale. Darker sheets mark the Apennines, the Apuan Alps and Monte Amiata; Elba lies off the coast. Paper stickers mark the food places: Florence with its cathedral dome and bell tower, and four stamps beside it, one a wine window; white Chianina cattle in the Val di Chiana; wheat hills, cypresses on a white road and a table of pici in the Val d’Orcia; the Campo under the Torre del Mangia with a panforte stall in Siena; fishing boats, a fish market and a pot of cacciucco at Livorno; grey long-horned cattle, a mounted buttero, sheep and pecorino on shelves in the Maremma; and white marble quarries above the marble tubs of lard at Colonnata.';

/** okienko z winem: łukowe okienko w murze i fiasco w słomie (pieczątka miejsca bez dania) */
const WINE_WINDOW = '<path class="c-stone2 o" d="M3 19V8a7 7 0 0114 0v11z"/><path class="c-dark o" d="M6 19V9a4 4 0 018 0v10z"/><path class="c-straw o" d="M7.6 19v-4c0-1.6 1.1-2.6 2.4-2.6s2.4 1 2.4 2.6v4z"/><path class="c-green2 o" d="M9.3 12.6V9h1.4v3.6z"/>';
/** krowa maremmana: szara, rogi jak lira */
const maremmana = (x: number, y: number, s: number, f: number, d: number) => `<g transform="translate(${x} ${y})">${cow(0, 0, s, f, d, 'c-grey', false)}<path class="l" transform="scale(${s * f} ${s})" d="M10-8c-1-4 1-6 3-6M12-8c2-3 5-3 6-1"/></g>`;
/** krąg panforte: niski brązowy placek posypany cukrem */
const panforte = (x: number, y: number) => `<ellipse class="c-choc o" cx="${x}" cy="${y}" rx="4" ry="1.6"/><ellipse class="c-white o" cx="${x}" cy="${y - 0.6}" rx="3.2" ry="1"/>`;

const VIG: Record<string, string> = {
  // Florencja: kopuła katedry, dzwonnica Giotta, czerwone dachy
  firenze: `
    <path class="c-green o" d="M0 62c16-8 30-10 50-8s36 2 50 8v18H0z"/>
    ${house(4, 76, 14, 14, 'c-ochre', 'c-roof')}${house(18, 76, 12, 18, 'c-cream', 'c-roof')}${house(72, 76, 12, 16, 'c-yellow', 'c-roof')}${house(84, 76, 13, 12, 'c-cream', 'c-roof')}
    <path class="c-marble o" d="M30 76V50h40v26z"/><path class="c-green2 o" d="M30 56h40v1.4H30zM30 66h40v1.4H30zM40 50v26M60 50v26" /><path class="l" d="M40 50v26M60 50v26"/>
    ${dome(50, 50, 13, 'c-marble', 'c-roof')}<path class="l" d="M44 76v-6a6 6 0 0112 0v6"/>
    ${tower(64, 76, 8, 46, 'c-marble', 'flat')}<path class="c-pink o" d="M64 40h8v1.6h-8zM64 52h8v1.6h-8zM64 64h8v1.6h-8z"/><g transform="translate(68 28) scale(1.6)">${flag(0, 0, 'c-red', 'c-white', 'c-red')}</g>`,
  // Val di Chiana: białe wysokie krowy Chianina na pastwisku, dom z cegły, cyprysy
  chianina: `
    <path class="c-green o" d="M0 80V52c20-8 48-10 70-8 14 1 24 4 30 8v28z"/>
    ${house(60, 60, 22, 14, 'c-ochre', 'c-roof')}${cypress(88, 60, 0.8, 0)}${cypress(94, 62, 0.65, -1.2)}
    ${cow(20, 74, 1.15, 1, 0, 'c-white', false)}${cow(48, 74.5, 1.05, -1, -2.2, 'c-white', false)}${cow(78, 75, 0.9, 1, -3.6, 'c-white', false)}
    <path class="l" d="M0 64h40"/>`,
  // Val d’Orcia: wzgórza pszenicy, cyprysy wzdłuż białej drogi, stół z pici przed domem
  orcia: `
    <path class="c-wheat o" d="M0 52c16-8 30-10 46-6 14-8 34-8 54 2v32H0z"/><path class="c-straw o" d="M0 80V64c22-8 50-10 100-4v20z"/>
    <path class="c-cream o" d="M30 80c4-8 10-14 22-20 8-4 14-6 22-8l1 1.6c-8 2-14 4-21 8-11 6-17 12-20 18z"/>
    ${cypress(46, 62, 0.75, 0)}${cypress(56, 57, 0.68, -0.8)}${cypress(65, 54, 0.6, -1.6)}${cypress(73, 52, 0.52, -2.4)}
    ${house(74, 52, 20, 12, 'c-stone2', 'c-roof')}
    ${table(4, 80, 24)}${[0, 1, 2, 3].map((i) => `<path class="c-pasta o" d="M${7 + i * 5} 71.6c1-1 3 .6 4-.2.4.4.2.9-.4 1.2-1.2.6-2.6-.6-3.6.2z"/>`).join('')}
    ${wheat(84, 77, 14, 5, -1)}`,
  // Siena: Campo w kształcie muszli pod Torre del Mangia, Palazzo Pubblico, stragan z panforte
  siena: `
    <path class="c-redearth o" d="M0 80V66c20-4 60-4 100 0v14z"/><path class="l" d="M50 77L20 67M50 77l-14-10M50 77V66M50 77l14-10M50 77l30-10"/>
    <path class="c-brick o" d="M14 66V44h56v22z"/><path class="l" d="M14 52h56M22 46v4M30 46v4M38 46v4M46 46v4M54 46v4M62 46v4"/><path class="c-brick2 o" d="M14 44h56v-2H14z"/>
    <path class="c-dark o" d="M24 66v-6a3 3 0 016 0v6zM54 66v-6a3 3 0 016 0v6z"/>
    ${tower(68, 66, 8, 54, 'c-brick', 'flat')}<path class="c-stone o" d="M67 16h10v-4H67z"/><path class="c-stone o" d="M69 12V7h6v5z"/><path class="l" d="M72 7V3"/>
    <path class="c-wood o" d="M80 80V64h1.4v16zM96 80V64h1.4v16z"/><path class="c-red o" d="M78 64h22l-2 4H80z"/><path class="c-wood o" d="M80 72h17v2H80z"/>
    ${panforte(84.5, 71)}${panforte(92.5, 71)}<g transform="translate(24 43) scale(1.8)">${flag(0, 0, 'c-dark', 'c-white', 'c-dark')}</g><g transform="translate(48 43) scale(1.8)">${flag(0, 0, 'c-yellow', 'c-red', 'c-yellow')}</g>`,
  // Livorno: port z łodziami, targ rybny na nabrzeżu, osteria z garnkiem cacciucco
  livorno: `
    ${sea(56)}${ripples([[4, 64], [20, 72, 8], [48, 62], [64, 70]])}
    ${boat(14, 66, 0.9, 1, 'c-blue', 'c-white', 0)}${boat(42, 68, 0.85, -1, 'c-red', 'c-white', -1.4)}
    <path class="c-stone o" d="M0 80v-6h100v6z"/><path class="c-stone2 o" d="M0 74h100v1.6H0z"/>
    <path class="c-ochre o" d="M62 74V40h34v34z"/><path class="c-roof o" d="M60 41l19-8 19 8z"/><path class="c-dark o" d="M68 74V62h8v12z"/><path class="c-glass o" d="M82 48h8v8h-8z"/>
    ${cauldron(88, 74, 0.6)}
    <path class="c-white o" d="M30 80v-6h22v6z"/><path class="c-fish o" d="M33 74c1-2 4-2 5 0-1 1-4 1-5 0zM40 74c1-2 4-2 5 0-1 1-4 1-5 0z"/><path class="c-red o" d="M46 73.4c1.4-1.6 3.6-1 4 .6-1.4.6-2.6.4-4-.6z"/>`,
  // Maremma: szare krowy z rogami, buttero na koniu, owce, gospodarstwo z pecorino na półkach
  maremma: `
    <path class="c-green o" d="M0 80V54c24-6 60-8 100-2v28z"/>
    ${rider(18, 66, 0.95, 1)}${maremmana(40, 75, 0.95, -1, 0)}${maremmana(14, 75.5, 0.85, 1, -2)}
    ${sheep(56, 77, 0.8, 1, -1)}${sheep(64, 76, 0.7, -1, -3)}
    <path class="c-stone2 o" d="M66 66V46h30v20z"/><path class="c-roof o" d="M63 47l18-8 18 8z"/>${cheeseShelf(70, 64, 2, 2, 7, 3.4)}`,
  // Colonnata: marmurowe kamieniołomy w Alpach Apuańskich, wieś, piwnica z marmurowymi wannami z lardo
  colonnata: `
    ${mountain(0, 50, 54, 38, 'c-rockg', false)}${mountain(36, 50, 64, 46, 'c-rockg', false)}
    <path class="c-marble o" d="M24 34l8-8 10 8-6 6zM60 22l10-10 12 14-8 8z"/><path class="l" d="M26 34h12M64 24h12M66 28h10"/>
    <path class="c-green2 o" d="M0 50h100v30H0z"/>
    ${house(6, 64, 14, 12, 'c-marble', 'c-roof')}${house(20, 64, 12, 16, 'c-stone', 'c-roof')}${house(32, 64, 12, 12, 'c-marble', 'c-roof')}
    <path class="c-stone3 o" d="M48 80V58h50v22z"/><path class="c-dark o" d="M50 80V62h46v18z"/>
    ${[56, 72, 88].map((x) => `<path class="c-marble o" d="M${x - 6} 80v-8h12v8z"/><path class="c-fat o" d="M${x - 5} 72h10v-1.6h-10z"/><path class="c-leaf o" d="M${x - 2} 70.4l1-1.4 1 1.4z"/>`).join('')}${flakes([[34, 40], [40, 36], [68, 36], [76, 32], [82, 38]], 'c-white', 1.9)}`,
};

const { poly } = lonlat(GEO.center);
const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'firenze', code: '09', name: 'Toscana',
  // nazwy odsunięte od obrazków miejsc: Chianti na północ od Sieny, Garfagnana na wschód od Colonnaty, morze pod Pianosą
  geo: { ...GEO, areas: { ...GEO.areas, Chianti: [13, -33], Garfagnana: [-36, -78], 'Mar Tirreno': [-46, 98] } },
  bands: ['100', '300', '600', '1000', '1500'],
  vig: VIG,
  vigW: 30, ui: 1.25,
  spots: {
    chianina: { vig: 'chianina', off: [26, -6], name: 'Val di Chiana' },
    orcia: { vig: 'orcia', off: [18, 30], name: 'Val d’Orcia' },
    siena: { vig: 'siena', off: [-26, 2] },
    livorno: { vig: 'livorno', off: [-34, 6] },
    maremma: { vig: 'maremma', off: [-30, 18] },
    colonnata: { vig: 'colonnata', off: [-28, 10] },
    lampredotto: { stamp: [22, -12], short: 'Tripe cart' },
    trattoria: { stamp: [43, -4], short: 'Trattoria' },
    buchetta: { stamp: [64, 4], short: 'Wine window', glyph: WINE_WINDOW },
    forno: { stamp: [85, 12], short: 'Bakery' },
  },
  cityVig: 'firenze', cityOff: [-10, -32],
  areas: ['Chianti', 'Garfagnana', 'Valdarno'],
  towns: { pisa: 'Pisa', lucca: 'Lucca', arezzo: 'Arezzo' }, // bez Grosseto: jego punkt zasłania obrazek Maremmy
  outAreas: ['Liguria', 'Emilia-Romagna', 'Umbria', 'Lazio', 'Marche'], seas: ['Mar Tirreno'],
  decor: peak('amiata', 'Monte Amiata 1738 m', 2.4, 1.2)
    + `<g color="#fbf4e4">${compass(-92, 120, 1.1)}</g>${scaleBar(-52, 134, '#fbf4e4')}<g filter="url(#fm-stickC)">${mapBoat(-115, -10, 0.4)}${mapBoat(-30, 118, 0.36)}</g>`,
  frame: [-150, -140, 140, 145],
  frames: ['marbled', 'marble'].map((f) => `fm-frame-giglio fm-frame-${f}`),
  // granica lądowa z Ligurią, Emilią-Romanią, Marche, Umbrią i Lazio: od ujścia Magry na północy po ujście Chiarone na południu
  borderClip: poly([[9.95, 44.03], [9.7, 44.35], [10.3, 44.6], [11.5, 44.6], [12.5, 44.0], [12.6, 43.3], [12.3, 42.7], [11.9, 42.35], [11.5, 42.3],
    [11.55, 42.48], [11.72, 42.62], [11.8, 42.85], [11.85, 43.2], [11.95, 43.5], [11.7, 43.85], [11.0, 43.95], [10.4, 44.05], [10.07, 44.06]]),};
