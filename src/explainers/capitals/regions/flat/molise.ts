// Molise jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-103 (D-035) domyślna plansza Campobasso
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy). Tagi i treści z planszy Campobasso (cities/campobasso.ts),
// punkty z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/molise.flat.json (scripts/flat-map/build.mjs), Isernia i Monte
// Miletto (2050 m, tag ele) z OpenStreetMap. Umowne: kolory, rysunki, przesunięcia naklejek (trzy miejsca Alto Molise
// i trzy Basso Molise leżą po 15 km od siebie, więc winiety stoją wachlarzem), mniejsze winiety niż w innych regionach
// i rząd czterech pieczątek miasta na północ od Campobasso (tratturo to owce na trawiastym szlaku, bo nie ma dania).
// Rysunki idą za opisami tagów i planszy: miasto wachlarzem na zboczu pod Castello Monforte; mleczarnia, cynowany
// miedziany kocioł i caciocavallo wiszące parami w Agnone; kotły z gotowaną baraniną na łące Prato Gentile i owce
// w Capracotcie; las, wieś i biała trufla w San Pietro Avellana; belka z Signorą w kształcie ula pod Monte Corno
// w Conca Casale; miasteczko na wzgórzu nad morzem i ventricina w Montenero; stare miasto w murach na cyplu, port,
// trabucco i garnek brodetto w Termoli; wieś na wzgórzu i czerwona pampanella w glinianym naczyniu w San Martino.
import GEO from '../data/molise.flat.json';
import { compass, scaleBar } from './art';
import { boat, caciocavallo, cauldron, fir, house, mountain, person, ripples, salame, sea, sheep, smoke, table, tower, tree, flag } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Molise as a paper map, north at the top: the land cut from stacked sheets of paper, darkest on the Matese in the south-west and on the high pastures of the Alto Molise, and pale on the hills that fall to its short Adriatic coast, with the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, so where three villages lie close together their pictures fan out around them; Campobasso’s own places are four stamps north of the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Molise with north at the top: the Matese massif with Monte Miletto marked in the south-west, the high Alto Molise in the north-west and green hills down to the short Adriatic coast; Abruzzo, Lazio, Campania and Puglia are pale. Paper stickers mark the food places: Campobasso on its slope under the castle, with four stamps north of it, one a flock on a grassy drove road for the tratturo; a dairy with caciocavallo hung in pairs at Agnone; pots of boiling mutton and sheep on the meadow at Capracotta; a wood and a white truffle at San Pietro Avellana; a beam of beehive-shaped Signora salumi at Conca Casale; a hill town and a ventricina at Montenero; the walled old town, the port and a pot of brodetto at Termoli; and red pampanella in a clay dish at San Martino in Pensilis.';

/** pieczątka tratturo: szeroki trawiasty szlak i owce (miejsce bez dania) */
const TRATTURO = '<path class="c-green o" d="M0 20L7 4h6l7 16z"/><path class="c-straw o" d="M5 20l4-16h2l4 16z"/><path class="c-sheep o" d="M8 13a2 1.6 0 014 0 2 1.6 0 01-4 0zM9 8.6a1.4 1.1 0 012.8 0 1.4 1.1 0 01-2.8 0z"/>';
/** Signora: salceson w kształcie ula na sznurku */
const signora = (x: number, y: number) => `<path class="l" d="M${x} ${y}v2"/><path class="c-salame o" d="M${x - 3.4} ${y + 12}c0-6 1-10 3.4-10s3.4 4 3.4 10z"/><path class="l" d="M${x - 3} ${y + 5}h6M${x - 3.3} ${y + 8}h6.6"/>`;

const VIG: Record<string, string> = {
  // Campobasso: miasto wachlarzem na zboczu, na szczycie Castello Monforte z okrągłymi basztami
  campobasso: `
    <path class="c-green o" d="M0 80V60c20-24 40-34 50-34s30 10 50 34v20z"/>
    <path class="c-stone2 o" d="M40 34V24h20v10z"/><path class="c-stone2 o" d="M36 34V20h6v14zM58 34V20h6v14z"/><path class="c-stone3 o" d="M35 20h8v-2h-8zM57 20h8v-2h-8z"/>
    ${house(28, 46, 12, 10, 'c-cream', 'c-roof')}${house(42, 44, 12, 12, 'c-stone2', 'c-roof')}${house(56, 46, 12, 10, 'c-cream', 'c-roof')}
    ${house(16, 60, 12, 12, 'c-ochre', 'c-roof')}${house(30, 58, 12, 14, 'c-cream', 'c-roof')}${house(46, 58, 12, 12, 'c-yellow', 'c-roof')}${house(60, 60, 12, 12, 'c-cream', 'c-roof')}${house(74, 60, 12, 10, 'c-ochre', 'c-roof')}
    <path class="c-stone o" d="M0 80V72h100v8z"/><path class="l" d="M12 76h76M30 72v8M50 72v8M70 72v8"/><g transform="translate(50 24) scale(1.8)">${flag(0, 0, 'c-green', 'c-white', 'c-red')}</g>`,
  // Agnone: mleczarnia wśród łąk i lasów, cynowany miedziany kocioł, caciocavallo wiszące parami na drążku
  agnone: `
    <path class="c-green o" d="M0 80V52h100v28z"/>${tree(6, 54, 0.8, 'c-green2', 0)}${tree(94, 54, 0.8, 'c-green2', -1)}
    <path class="c-cream o" d="M14 76V42h72v34z"/><path class="c-roof o" d="M10 43l40-14 40 14z"/><path class="c-dark o" d="M20 76V48h60v28z"/>
    ${cauldron(34, 76, 0.75)}${smoke(34, 64, 1.8)}
    <path class="c-wood o" d="M48 52h30v1.4H48z"/>${[52, 58, 66, 72].map((x) => caciocavallo(x, 53.4)).join('')}`,
  // Capracotta: łąka Prato Gentile, jodły, kotły z gotowaną baraniną nad ogniem, owce
  capracotta: `
    ${mountain(0, 44, 60, 26, 'c-rockg', false)}${mountain(48, 44, 52, 22, 'c-rockg', false)}
    <path class="c-green o" d="M0 80V44h100v36z"/>${fir(10, 52, 0.8, 0)}${fir(20, 50, 0.7, -1)}${fir(88, 52, 0.8, -2)}
    ${cauldron(46, 74, 0.8)}${cauldron(66, 74, 0.8)}${smoke(46, 60, 2)}${smoke(66, 60, 2)}
    ${sheep(14, 74, 0.8, 1, 0)}${sheep(28, 76, 0.75, -1, -1.4)}${sheep(86, 76, 0.75, -1, -2.6)}`,
  // San Pietro Avellana: wieś w lesie bukowym i dębowym, kopacz i biała trufla
  tartufo: `
    <path class="c-green2 o" d="M0 80V48c20-8 40-10 60-6s30 4 40 8v30z"/>
    ${house(36, 52, 12, 10, 'c-stone2', 'c-roof')}${house(48, 50, 12, 12, 'c-cream', 'c-roof')}${tower(60, 50, 6, 14, 'c-stone', 'pyr')}
    ${tree(10, 70, 1.1, 'c-green2', 0)}${tree(26, 74, 1, 'c-olive', -1)}${tree(82, 72, 1.1, 'c-green2', -2)}${tree(94, 76, 0.9, 'c-olive', -1.4)}
    ${person(54, 78, 0.9, 'c-brown', 'down', 'c-dark')}<path class="c-wood o" d="M58 70l6 8-.8.6-6-8z"/><circle class="c-cream o" cx="66" cy="78" r="2"/>`,
  // Conca Casale: wieś w kotlinie pod Monte Corno, belka z Signorami w kształcie ula
  conca: `
    ${mountain(10, 46, 80, 40, 'c-rockg', false)}
    <path class="c-green o" d="M0 80V46c20 10 40 14 50 14s30-4 50-14v34z"/>
    ${house(36, 62, 12, 10, 'c-stone2', 'c-roof')}${house(50, 62, 12, 12, 'c-cream', 'c-roof')}
    <path class="c-wood o" d="M10 80V62h1.4v18zM88 80V62h1.4v18zM8 62h84v1.6H8z"/>${[20, 32, 68, 80].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.6}s">${signora(x, 63.6)}</g>`).join('')}`,
  // Montenero di Bisaccia: miasteczko na wzgórzu niedaleko morza i Trigno, ventricina na desce
  montenero: `
    ${sea(40, 70, 100)}<path class="c-green2 o" d="M0 80V52c14-16 30-24 46-24s28 8 40 22l14 2v28z"/>
    ${house(26, 40, 12, 10, 'c-stone2', 'c-roof')}${house(38, 36, 12, 14, 'c-cream', 'c-roof')}${house(50, 38, 12, 12, 'c-stone2', 'c-roof')}${tower(44, 30, 6, 14, 'c-stone', 'pyr')}
    <path class="c-water o" d="M0 70c20-2 40 4 60 2s30-2 40 0v4c-10-2-20-2-40 0s-40-4-60-2z"/>
    ${table(20, 80, 30)}<g transform="translate(40 68.6) rotate(90)">${salame(0, 0, 'c-salame', 14)}</g>${ripples([[6, 73], [58, 73, 9], [80, 72, 9]])}${smoke(32, 27, 3)}`,
  // Termoli: stare miasto w murach na cyplu, port z łodzią, trabucco i garnek brodetto na nabrzeżu
  termoli: `
    ${sea(46)}${ripples([[6, 54], [40, 58, 8], [82, 56]])}
    <path class="c-cliff o" d="M44 66V40c10-6 30-8 56-6v32z"/>${house(52, 40, 12, 12, 'c-cream', 'c-roof')}${tower(66, 40, 8, 20, 'c-stone', 'pyr')}${house(76, 38, 14, 12, 'c-stone2', 'c-roof')}
    <path class="c-stone2 o" d="M44 50h56v2H44z"/>
    <path class="c-wood o" d="M6 54h20v1.6H6z"/>${[8, 16, 24].map((x) => `<path class="c-wood o" d="M${x} 55.6h1v10H${x}z"/>`).join('')}<path class="l" d="M10 54L2 44M22 54l8-10M2 44h28"/>
    <path class="c-stone o" d="M0 80V66h100v14z"/>${boat(22, 68, 0.75, 1, 'c-blue', 'c-white', 0)}
    ${cauldron(70, 80, 0.7)}${smoke(70, 70, 1.6)}`,
  // San Martino in Pensilis: wieś na wzgórzu, piec, gliniane naczynie z czerwoną pampanellą na liściach winorośli
  sanmartino: `
    <path class="c-green o" d="M0 80V52c20-16 40-22 56-20s30 8 44 18v30z"/>
    ${house(30, 44, 12, 10, 'c-cream', 'c-roof')}${house(42, 40, 12, 14, 'c-stone2', 'c-roof')}${tower(56, 40, 6, 14, 'c-stone', 'pyr')}${house(62, 44, 12, 10, 'c-cream', 'c-roof')}
    ${table(20, 80, 60)}<path class="c-redearth o" d="M30 72c0-3 6-4 20-4s20 1 20 4c0 2-6 3-20 3s-20-1-20-3z"/>
    <path class="c-vine o" d="M34 70c2-2 5-2 6 0-2 1-4 1-6 0zM60 70c2-2 5-2 6 0-2 1-4 1-6 0z"/>${[40, 46, 52, 58].map((x) => `<path class="c-red o" d="M${x} 70.6c0-2 2-3 3-3s3 1 3 3z"/>`).join('')}${smoke(50, 65, 3.6)}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.2} ${y + 0.8}l1.2-2.2 1.2 2.2z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };
const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'campobasso', code: '14', name: 'Molise',
  geo: GEO,
  bands: ['300', '600', '900', '1200', '1600'],
  vig: VIG,
  vigW: 20, ui: 0.7,
  spots: {
    tartufo: { vig: 'tartufo', off: [-26, -6], name: 'San Pietro Avellana' },
    capracotta: { vig: 'capracotta', off: [-10, -26] },
    agnone: { vig: 'agnone', off: [14, -20] },
    conca: { vig: 'conca', off: [-18, 22], name: 'Conca Casale' },
    montenero: { vig: 'montenero', off: [4, -26] },
    termoli: { vig: 'termoli', off: [24, -14] },
    sanmartino: { vig: 'sanmartino', off: [26, 8], name: 'San Martino' },
    trattoria: { stamp: [-24, -16], short: 'Cavatelli' },
    forno: { stamp: [-10, -18], short: 'Fiadone' },
    sagra: { stamp: [4, -18], short: 'Torcinelli' },
    tratturo: { stamp: [18, -16], short: 'Tratturo', glyph: TRATTURO },
  },
  cityVig: 'campobasso', cityOff: [20, 20],
  areas: ['Matese'],
  towns: { isernia: 'Isernia' },
  townsLeft: ['isernia'],
  outAreas: ['Abruzzo', 'Puglia', 'Campania', 'Lazio'], seas: [],
  decor: peak('miletto', 'Monte Miletto 2050 m', 2, 0.9)
    + `<g color="#3b2a1c">${compass(85, 54, 0.65)}</g>${scaleBar(-40, -62, '#3b2a1c')}`,
  frame: [-91, -69, 101, 70],
  frames: ['isernia', 'grano'].map((f) => `fm-crest fm-frame-campana fm-frame-${f}`),
  // granica lądowa z Abruzzo, Lazio, Kampanią i Apulią: bez krótkiego wybrzeża
  borderClip: poly([[13.6, 41.2], [13.6, 42.3], [14.72, 42.3], [14.76, 42.04], [14.9, 42.0], [15.0, 41.98], [15.12, 41.9], [15.5, 41.8], [15.5, 41.2]]),
};
