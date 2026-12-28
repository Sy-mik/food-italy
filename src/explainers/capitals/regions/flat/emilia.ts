// Emilia-Romania jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-106 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Bolonii (cities/bologna.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/emilia.flat.json (scripts/flat-map/build.mjs), miasta i Monte
// Cimone (2165 m, tag ele) z OpenStreetMap. Umowne: kolory, rysunki, przesunięcia naklejek, rząd czterech pieczątek
// miasta na wschód od Bolonii (Osteria del Sole to dzbanek, bo nie ma kuchni ani dania) i kiosk z piadiną postawiony
// na morzu obok Rimini. Rysunki idą za opisami tagów i planszy: dwie wieże (Asinelli i pochylona Garisenda),
// niedokończona fasada San Petronio i portyki w Bolonii; mleczarnia z miedzianymi kadziami w kształcie dzwonu, krowy
// i magazyn z kręgami do dachu; strych z baterią beczek coraz mniejszych; pasiasty kiosk z piadiną nad morzem;
// ceglany dom za wałem Padu, mgła i piwnica z culatello w siatce sznurka; przecięty dom z szynkami na stojakach
// piętro nad piętrem pod Langhirano; zamek Estów z fosą, pole dyń i stół z cappellacci w Ferrarze.
import GEO from '../data/emilia.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { awning, barrel, cheeseShelf, cow, ham, house, person, ripples, sea, table, tower, smoke, flag } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Emilia-Romagna as a paper map, north at the top: the land cut from stacked sheets of paper, pale and flat on the Po plain and darker up the Apennines to Monte Cimone, with the Adriatic to the east and the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are; Bologna’s own places are four stamps east of the city, and the piadina kiosk stands in the sea off Rimini. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Emilia-Romagna with north at the top: the Po plain in the north, the Apennines in a dark band along the south with Monte Cimone marked, and the Adriatic to the east; Lombardy, Veneto, Tuscany, Liguria and Marche are pale. Paper stickers mark the food places: Bologna with its two towers and porticoes, and four stamps beside it, one a wine jug for the osteria; a dairy with copper vats, cows and wheels of Parmigiano on shelves to the roof between Modena and Reggio; a battery of barrels in a farmhouse attic at Modena; a striped piadina kiosk on the sea off Rimini; a brick farmhouse behind the Po levee with culatello hanging in the cellar at Zibello; a curing house cut open with hams on racks at Langhirano; and the moated Este castle beside a pumpkin field and a table of cappellacci at Ferrara.';

/** pieczątka osterii: dzbanek wina i szklanka (osteria nie ma kuchni ani dania) */
const JUG = '<path class="c-white o" d="M4 18v-8c0-2 1-3 2-4V4h4v2c1 1 2 2 2 4v8z"/><path class="l" d="M12 9c2 0 3 1 3 3s-1 3-3 3"/><path class="c-red o" d="M5 12h6v5H5z"/><path class="c-glass o" d="M14.4 12h3.4l-.4 6h-2.6z"/><path class="c-red o" d="M14.7 14.6h2.8l-.2 3h-2.4z"/>';
/** miedziana kadź w kształcie dzwonu */
const vat = (x: number, y: number) => `<path class="c-copper o" d="M${x - 6} ${y - 9}h12c0 5-2 9-6 9s-6-4-6-9z"/><path class="c-copper2 o" d="M${x - 6.6} ${y - 10}h13.2v1.4H${x - 6.6}z"/>`;
/** culatello w siatce sznurka */
const culatello = (x: number, y: number) => `<path class="l" d="M${x} ${y}v2"/><path class="c-ham o" d="M${x - 3} ${y + 5}c0-2 1-3 3-3s3 1 3 3v4c0 2-1 3-3 3s-3-1-3-3z"/><path class="l" d="M${x - 3} ${y + 6}l6 3M${x + 3} ${y + 6}l-6 3M${x - 2.6} ${y + 10}l5-2"/>`;
/** dynia */
const pumpkin = (x: number, y: number, r = 2.8) => `<ellipse class="c-pumpkin o" cx="${x}" cy="${y}" rx="${r * 1.2}" ry="${r}"/><path class="l" d="M${x} ${y - r}v${r * 2}"/>`;

const VIG: Record<string, string> = {
  // Bolonia: wieża Asinelli i pochylona Garisenda, niedokończona fasada San Petronio (dół z marmuru, góra z cegły), portyki
  bologna: `
    <path class="c-stone o" d="M0 80V72h100v8z"/>
    <path class="c-brick o" d="M6 72V46l20-10 20 10v26z"/><path class="c-marble o" d="M6 72V58h40v14z"/><path class="c-dark o" d="M22 72v-9a4 4 0 018 0v9z"/><path class="l" d="M14 58v14M38 58v14"/>
    ${tower(58, 72, 8, 66, 'c-brick', 'flat')}<g transform="rotate(5 74 72)">${tower(70, 72, 8, 40, 'c-brick2', 'flat')}</g>
    <path class="c-ochre o" d="M80 72V54h20v18z"/><path class="c-roof o" d="M78 54h24v-2.4H78z"/>${[82, 88, 94].map((x) => `<path class="c-dark o" d="M${x} 72v-7a2.6 2.6 0 015.2 0v7z"/>`).join('')}<g transform="translate(26 37) scale(2)">${flag(0, 0, 'c-red', 'c-white', 'c-red')}</g>`,
  // między Modeną a Reggio: mleczarnia z kadziami w kształcie dzwonu, krowy na pastwisku, magazyn z kręgami do dachu
  parmigiano: `
    <path class="c-green o" d="M0 80V56h100v24z"/>
    <path class="c-cream o" d="M2 66V40h44v26z"/><path class="c-roof o" d="M0 41l24-10 24 10z"/>${vat(12, 64)}${vat(26, 64)}${vat(40, 64)}
    <path class="c-stone2 o" d="M54 66V30h44v36z"/><path class="c-roof o" d="M52 31l24-10 24 10z"/>${cheeseShelf(57, 63, 3, 5, 12, 5, 'c-cheese')}
    ${cow(20, 75.5, 0.85, 1, 0)}${cow(46, 76, 0.8, -1, -2)}${cow(80, 76, 0.8, 1, -3.4)}`,
  // Modena: strych domu otwarty, w nim bateria beczek od największej do najmniejszej
  acetaia: `
    <path class="c-green o" d="M0 80V66h100v14z"/>
    <path class="c-ochre o" d="M10 80V46h80v34z"/><path class="c-roof o" d="M4 47l46-24 46 24z"/>
    <path class="c-dark o" d="M16 46l34-18 34 18z"/><path class="c-wood o" d="M18 45h64v1.4H18z"/>
    ${barrel(30, 40, 5.4)}${barrel(43, 40.6, 4.6)}${barrel(54, 41.2, 4)}${barrel(64, 41.8, 3.4)}${barrel(72, 42.4, 2.8)}
    <path class="c-dark o" d="M44 80V66h12v14z"/><path class="c-glass o" d="M20 54h10v8H20zM70 54h10v8H70z"/>${smoke(36, 33, 3)}${smoke(60, 34, 3)}`,
  // Rimini: pasiasty kiosk z piadiną na nabrzeżu nad morzem, piada na blasze
  piadina: `
    ${sea(46)}${ripples([[6, 54], [24, 60, 8], [70, 52], [86, 58, 6]])}
    <path class="c-sand o" d="M0 80V64c30-3 70-3 100 0v16z"/>
    <path class="c-white o" d="M30 78V50h40v28z"/>${[0, 1, 2, 3, 4].map((i) => i % 2 ? '' : `<path class="c-teal o" d="M${30 + i * 8} 78V50h8v28z"/>`).join('')}
    ${awning(26, 50, 48, 'c-teal', 'c-white')}<path class="c-wood o" d="M28 64h44v2H28z"/>
    <ellipse class="c-bread o" cx="42" cy="63" rx="5" ry="1.4"/><ellipse class="c-bread o" cx="56" cy="63" rx="5" ry="1.4"/>
    ${person(80, 78, 0.85, 'c-red', 'down')}`,
  // Zibello: ceglany dom za wałem Padu we mgle, piwnica pod spodem z culatello w siatce sznurka
  culatello: `
    <path class="c-green o" d="M0 50h100v30H0z"/>
    <path class="c-green2 o" d="M0 50c10-6 20-8 30-8h40c10 0 20 2 30 8z"/>
    ${house(30, 58, 40, 16, 'c-brick', 'c-roof')}
    <path class="c-white a-ripple" d="M8 51h30M56 50h34M14 55h22" stroke="#f6efe2" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
    <path class="c-stone3 o" d="M0 80V60h100v20z"/><path class="c-dark o" d="M8 80V63h84v17z"/>
    <path class="c-wood o" d="M10 64h80v1.4H10z"/>${[18, 30, 42, 54, 66, 78].map((x, i) => `<g${i % 2 ? '' : ` class="a-swing" style="animation-delay:${-i * 0.5}s"`}>${culatello(x, 65.4)}</g>`).join('')}`,
  // Langhirano: dom do suszenia przecięty, szynki na stojakach piętro nad piętrem, wzgórza
  prosciutto: `
    <path class="c-green2 o" d="M0 52c16-10 34-12 50-6 18-8 36-6 50 2v32H0z"/>
    <path class="c-cream o" d="M20 80V30h60v50z"/><path class="c-roof o" d="M16 31l34-14 34 14z"/>
    <path class="c-dark o" d="M24 46V34h52v12zM24 62V50h52v12zM24 78V66h52v12z"/>
    ${[34, 50, 66].map((y) => [30, 46, 62].map((x, i) => `<g${y === 50 ? ` class="a-swing" style="animation-delay:${-i * 0.8}s"` : ''}>${ham(x, y + 1, 0.5)}${ham(x + 8, y + 1, 0.5)}</g>`).join('')).join('')}
    <path class="c-wood o" d="M24 35h52v1H24zM24 51h52v1H24zM24 67h52v1H24z"/>`,
  // Ferrara: zamek Estów z czterema wieżami i fosą, pole dyń, stół z cappellacci
  cappellacci: `
    <path class="c-green o" d="M0 80V50h100v30z"/>
    <path class="c-water o" d="M14 62h56v6H14z"/>
    <path class="c-brick o" d="M22 62V38h40v24z"/>${tower(16, 62, 10, 32, 'c-brick', 'flat')}${tower(58, 62, 10, 32, 'c-brick', 'flat')}${tower(36, 38, 12, 10, 'c-brick2', 'flat')}
    <path class="c-dark o" d="M38 62v-8a4 4 0 018 0v8z"/>
    ${[[76, 58], [84, 60], [92, 58], [80, 64], [90, 65]].map(([x, y]) => pumpkin(x, y)).join('')}
    ${table(18, 80, 40)}${[0, 1, 2, 3, 4].map((i) => `<path class="c-pasta o" d="M${23 + i * 7} 71.6c0-2 2-3 3-3s3 1 3 3c-1 .6-5 .6-6 0z"/>`).join('')}${smoke(40, 67, 3.4)}`,
};

const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();
const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number, end = false) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}"${end ? ' text-anchor="end"' : ''}>${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'bologna', code: '08', name: 'Emilia-Romagna',
  geo: GEO,
  bands: ['60', '200', '600', '1000', '1500'],
  vig: VIG,
  vigW: 30, ui: 1.2,
  spots: {
    parmigiano: { vig: 'parmigiano', off: [4, -37], name: 'Parmigiano' },
    acetaia: { vig: 'acetaia', off: [0, 30] },
    piadina: { vig: 'piadina', off: [22, -10], name: 'Rimini' },
    culatello: { vig: 'culatello', off: [8, -27], name: 'Zibello' },
    prosciutto: { vig: 'prosciutto', off: [-30, 6], name: 'Langhirano' },
    cappellacci: { vig: 'cappellacci', off: [10, -38], name: 'Ferrara' },
    salumeria: { stamp: [20, -14], short: 'Salumeria' },
    osteria: { stamp: [40, -14], short: 'Osteria', glyph: JUG },
    sfoglina: { stamp: [60, -14], short: 'Sfoglina' },
    trattoria: { stamp: [80, -14], short: 'Trattoria' },
  },
  cityVig: 'bologna', cityOff: [10, 30],
  // lupa centrum na pustej Toskanii pod Apeninami, na lewo od herbu Florencji na mapie kraju i od koguta na ramie
  inset: {
    off: [-64, 86], r: 36, center: [11.3403, 44.4946], span: 0.8, title: 'Bologna · centro',
    // punkty z OpenStreetMap; wędliny i osteria stoją naprawdę 60 m od siebie, więc są rozsunięte. Sfoglina i trattoria nie
    // mają w opisie adresu: stoją przy targu Mercato delle Erbe i przy Via del Pratello, ulicy lokali
    at: {
      salumeria: [11.3464, 44.4926], // Quadrilatero
      osteria: [11.3432, 44.4958], // Osteria del Sole, Vicolo Ranocchi
      sfoglina: [11.3383, 44.4974], // Mercato delle Erbe
      trattoria: [11.3345, 44.4948], // Via del Pratello
    },
    // Via San Felice – Ugo Bassi – Rizzoli – Strada Maggiore, Via dell'Indipendenza, D'Azeglio, Zamboni, Santo Stefano
    streets: [[[11.3278, 44.4990], [11.3322, 44.4975], [11.3370, 44.4958], [11.3426, 44.4949], [11.3465, 44.4942], [11.3505, 44.4931], [11.3565, 44.4905]],
      [[11.3426, 44.4949], [11.3434, 44.4976], [11.3451, 44.5034]], [[11.3426, 44.4949], [11.3423, 44.4936], [11.3411, 44.4900], [11.3396, 44.4867]],
      [[11.3467, 44.4943], [11.3507, 44.4963], [11.3560, 44.4982]], [[11.3467, 44.4938], [11.3505, 44.4898], [11.3561, 44.4848]]],
    labels: [['PRATELLO', 11.3352, 44.4915], ['SARAGOZZA', 11.3365, 44.4892]],
  },
  areas: ['Appennino', 'Romagna', 'Delta del Po'],
  towns: { piacenza: 'Piacenza', parma: 'Parma', reggio: 'Reggio Emilia', ravenna: 'Ravenna', forli: 'Forlì', cesena: 'Cesena' },
  townsLeft: ['piacenza'],
  outAreas: ['Lombardia', 'Veneto', 'Toscana', 'Liguria', 'Marche'], seas: [],
  decor: peak('cimone', 'Monte Cimone 2165 m', -2.4, 1.2, true)
    + `<g color="#3b2a1c">${compass(95, 92, 1.05)}</g>${scaleBar(-160, 95, '#3b2a1c')}<g filter="url(#fm-stickC)">${mapBoat(160, 55, 0.34)}</g>`,
  frame: [-170, -115, 180, 108],
  frames: ['ruggine', 'garofano'].map((f) => `fm-crest fm-frame-gallo fm-frame-${f}`),
  // granica lądowa z Lombardią, Wenetem, Toskanią, Ligurią i Marche: wszystko poza wybrzeżem Adriatyku
  borderClip: poly([[9.0, 43.5], [9.0, 45.5], [12.45, 45.5], [12.45, 44.95], [12.2, 44.85], [12.15, 44.6], [12.2, 44.35], [12.35, 44.15], [12.62, 43.98], [12.85, 43.5]]),
};
