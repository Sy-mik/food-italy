// Lombardia jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-105 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Mediolanu (cities/milano.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: arkusze wysokości i jeziora (Natural Earth + płaskie tafle z DEM) z regions/data/lombardia.flat.json
// (scripts/flat-map/build.mjs), miasta i Monte Adamello (3539 m, tag ele) z OpenStreetMap. Region nie ma morza,
// więc przerywana granica biegnie dookoła. Umowne: kolory, rysunki, przesunięcia naklejek i trzy pieczątki miasta.
// Rysunki idą za opisami tagów: trzy pola ryżowe (zalane i obsiane, rośliny w wodzie, osuszone po żniwach) z kanałem;
// tarasy winnic na murkach, pasy gryki (biało-różowy i rdzawy) i bresaola w Valtellinie; zagony marcite z kanałem
// na grzbiecie, fontanile, krowy i opactwo Chiaravalle; kapusta w szronie, świnia i garnek cassoeula w Brianzy;
// piwnica z gorgonzolą, długa igła i przekrój krążka z żyłkami w Novarze; stos dyń, topole, dwór (corte) i drzewa
// owocowe pod Mantuą; Città Alta w murach na wzgórzu i casoncelli z szałwią w Bergamo. Iglice i złota figurka
// na Duomo w winiecie Mediolanu oraz wieże Città Alta nie są z tekstów tagów (dodane do rysunku).
import GEO from '../data/lombardia.flat.json';
import { compass, scaleBar } from './art';
import { beam, cauldron, cheeseShelf, cow, fruitTree, house, mountain, person, pig, poplar, ripples, tower, vines, smoke, bird } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Lombardy as a paper map, north at the top: the land cut from stacked sheets of paper, flat and pale on the Po plain and darker up through the Prealps to the Alps on the Swiss border, with the great lakes cut out in blue and the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, and the gorgonzola cellar stands just across the Ticino, in Piedmont. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Lombardy with north at the top: the Alps along the Swiss border in the north, Lakes Maggiore, Como, Iseo and Garda in blue, and the Po plain in the south; Piedmont, Switzerland, Trentino, Veneto and Emilia-Romagna are pale. Paper stickers mark the food places: Milan with its white cathedral, and three stamps beside it, a plate of yellow risotto, a Christmas tree and a panettone; three rice paddies, flooded, green and harvested, in the Lomellina; terraced vineyards, buckwheat strips and hanging bresaola in the Valtellina; water meadows with cows and the tower of Chiaravalle in the Bassa; frosted savoy cabbages, a pig and a pot of cassoeula in the Brianza; a gorgonzola cellar with a long needle at Novara; piled pumpkins, poplars and a farm courtyard near Mantua; and the walled upper town of Bergamo above a plate of casoncelli.';

/** stamp jarmarku: choinka z gwiazdą i budka (pieczątka zamiast dania, bo panettone ma już własną) */
const XMAS = '<path class="c-green2 o" d="M10 3l5 7h-2.4l3.4 5H4l3.4-5H5z"/><path class="c-wood o" d="M9 15h2v3H9z"/><path class="c-yellow o" d="M10 1.4l.8 1.6-1.6 0z"/><circle class="c-red o" cx="8" cy="10" r=".9"/><circle class="c-red o" cx="12.4" cy="12.6" r=".9"/>';
/** kapusta włoska: zielona kula z żyłkami */
const cabbage = (x: number, y: number, r = 3.2) => `<circle class="c-leaf o" cx="${x}" cy="${y}" r="${r}"/><path class="l" d="M${x} ${y - r}v${r * 2}M${x - r * 0.7} ${y - r * 0.4}l${r * 0.7} ${r * 0.6} ${r * 0.7}-${r * 0.6}"/>`;
/** dynia */
const pumpkin = (x: number, y: number, r = 3) => `<ellipse class="c-pumpkin o" cx="${x}" cy="${y}" rx="${r * 1.2}" ry="${r}"/><path class="l" d="M${x} ${y - r}v${r * 2}"/><path class="c-green2 o" d="M${x - 0.5} ${y - r}v-1.6h1v1.6z"/>`;

const VIG: Record<string, string> = {
  // Mediolan: biała fasada Duomo z iglicami nad placem, złota figurka na najwyższej
  milano: `
    <path class="c-stone o" d="M0 80V70h100v10z"/><path class="l" d="M10 74h16M40 77h20M74 74h16"/>
    ${house(2, 70, 16, 18, 'c-ochre', 'c-roof')}${house(82, 70, 16, 16, 'c-yellow', 'c-roof')}
    <path class="c-marble o" d="M18 70V42l32-14 32 14v28z"/>
    ${[20, 30, 40, 58, 68, 78].map((x) => `<path class="c-marble o" d="M${x} 70V38h3v32z"/><path class="c-marble o" d="M${x} 38l1.5-8 1.5 8z"/>`).join('')}
    <path class="c-marble o" d="M48.6 28V10h2.8v18z"/><path class="c-marble o" d="M48.6 10l1.4-5 1.4 5z"/><path class="c-yellow o" d="M49 5l1-3 1 3z"/>
    <path class="c-dark o" d="M45 70V58a5 5 0 0110 0v12zM26 70v-8a2.6 2.6 0 015.2 0v8zM69 70v-8a2.6 2.6 0 015.2 0v8z"/>
    <path class="l" d="M18 50h64M38 46l12-5 12 5"/><circle class="c-glass o" cx="50" cy="48" r="3"/>${bird(35, 62, 1.7, 'c-rockg')}${bird(65, 57, 1.5, 'c-rockg')}`,
  // Lomellina: szachownica pól ryżowych, z lewej zalane i obsiane, z przodu rośliny w wodzie, z prawej osuszone po żniwach
  risaia: `
    <path class="c-green o" d="M0 46h100v34H0z"/>
    <path class="c-water o" d="M2 48h46l-4 12H0z"/>${ripples([[10, 52, 6], [28, 55, 7]])}${[8, 16, 24, 32, 40].map((x) => `<circle class="c-leaf" cx="${x}" cy="57" r=".7"/>`).join('')}
    <path class="c-straw o" d="M52 48h46v12H56z"/><path class="l" d="M60 51h4M70 54h6M84 51h4M64 57h6M88 56h4"/>
    <path class="c-water o" d="M0 64h100v16H0z"/>${Array.from({ length: 13 }, (_, i) => `<path class="c-leaf o${i % 3 ? '' : ' a-sway'}" style="animation-delay:${-i * 0.4}s" d="M${4 + i * 7.6} 76c0-3 1-5 2-7 .4 2 .2 4-.4 7z"/>`).join('')}
    <path class="c-sand o" d="M0 60h100v4H0zM48 48h4v12h-4z"/>
    <path class="c-water o" d="M0 44h100v2.4H0z"/>
    ${house(64, 44, 24, 10, 'c-cream', 'c-roof')}`,
  // Valtellina: tarasy winnic na murkach, pasy gryki (biało-różowy z tyłu, rdzawy z przodu), bresaola na drążku
  valtellina: `
    ${mountain(0, 46, 60, 40, 'c-rockg', true)}${mountain(40, 46, 60, 36, 'c-rockg', true)}
    <path class="c-green o" d="M0 80V40h70l30 10v30z"/>
    ${[44, 52, 60].map((y, i) => `<path class="c-stone2 o" d="M0 ${y}h${64 - i * 6}v2.4H0z"/>`).join('')}${vines(4, 43.6, 54, 7)}${vines(4, 51.6, 50, 7)}${vines(4, 59.6, 44, 6)}
    <path class="c-pink o" d="M0 64h62v5H0z"/><path class="c-white o" d="M3 65h6v1.4H3zM16 66h6v1.4h-6zM30 65h6v1.4h-6zM44 66h6v1.4h-6z"/>
    <path class="c-redearth o" d="M0 69h62v6H0z"/><path class="c-water o" d="M0 75h100v5H0z"/>
    ${house(70, 64, 16, 14, 'c-stone2', 'c-rockg')}
    <path class="c-wood o" d="M70 64V50h1.4v14zM96 64V50h1.4v14zM70 50h28v1.6H70z"/>
    ${[74, 80, 86, 92].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.6}s"><path class="c-salame o" d="M${x} 51.6h3.4v9c0 .8-.6 1.4-1.7 1.4s-1.7-.6-1.7-1.4z"/></g>`).join('')}${ripples([[6, 78, 9], [40, 78, 9], [76, 78, 9]])}`,
  // Bassa: zagony marcite z kanałem na grzbiecie i wodą spływającą na obie strony, fontanile, krowy, wieża Chiaravalle
  marcite: `
    <path class="c-green o" d="M0 48h100v32H0z"/>
    <ellipse class="c-water o" cx="14" cy="52" rx="12" ry="3.4"/>
    ${tower(78, 50, 10, 30, 'c-brick', 'pyr', 'c-brick2')}${house(60, 50, 20, 10, 'c-brick', 'c-roof')}
    ${[60, 68, 76].map((y) => `<path class="c-green2 o" d="M0 ${y}l50-3 50 3v4H0z"/><path class="c-water o" d="M0 ${y - 0.4}l50-3 50 3v1.2l-50-3-50 3z"/><path class="c-water o" d="M0 ${y + 4}h100v1.4H0z"/>`).join('')}
    ${cow(30, 58, 0.75, 1, 0)}${cow(46, 57.4, 0.7, -1, -2)}`,
  // Brianza: kapusta włoska w szronie, świnia, dom w zimie, garnek cassoeula na ogniu
  brianza: `
    <path class="c-green2 o" d="M0 48c16-8 32-10 50-6 18-6 36-6 50 2v36H0z"/>
    <path class="c-snow o" d="M0 80V58c30-4 60-4 100 0v22z"/>
    ${[[8, 66], [20, 64], [32, 66], [14, 74], [26, 73], [38, 75]].map(([x, y]) => cabbage(x, y)).join('')}<path class="l" d="M4 62l2-1M24 61l2 1M40 63l2-1"/>
    ${house(54, 60, 28, 16, 'c-cream', 'c-roof')}${pig(70, 74, 0.9, -1, 0)}
    ${cauldron(90, 76, 0.7)}`,
  // Novara: piwnica z gorgonzolą na półkach, serowar z długą igłą, przekrój krążka z niebieskozielonymi żyłkami
  novara: `
    <path class="c-stone3 o" d="M0 80V40c0-12 22-20 50-20s50 8 50 20v40z"/><path class="c-dark o" d="M4 80V42c0-10 20-17 46-17s46 7 46 17v38z"/>
    ${cheeseShelf(8, 50, 3, 3, 10, 4.4, 'c-cream')}
    <g class="a-ripple">${person(64, 80, 1, 'c-white', 'out')}<path class="c-stone o" d="M68 66l20-6 .3 1-20 6z"/></g>
    <path class="c-cream o" d="M76 80v-8h18v8z"/><path class="c-teal" d="M79 74.4l2 2 2-1.6M85 77l2-2 2 1.4M80 78.6l3-1M89 73.6l2 2.4" stroke="#3b8a86" stroke-width="1" fill="none"/>`,
  // pod Mantuą: stos dyń na podwórzu dworu (corte), rząd topoli, jabłonie i grusze za polem
  mantova: `
    <path class="c-green o" d="M0 48h100v32H0z"/>
    ${[6, 16, 26, 36, 46, 56, 66, 76, 86, 96].map((x, i) => poplar(x, 48, 0.62, -i * 0.3)).join('')}
    ${house(52, 66, 44, 14, 'c-ochre', 'c-roof')}<path class="c-dark o" d="M68 66v-8a6 6 0 0112 0v8z"/>
    ${fruitTree(10, 62, 0.7, 'c-red', 0)}${fruitTree(24, 62, 0.7, 'c-yellow', -1)}${fruitTree(38, 62, 0.7, 'c-red', -2)}
    <path class="c-sand o" d="M0 80V68h100v12z"/>
    ${[[12, 76], [20, 76], [28, 76], [16, 71], [24, 71], [20, 66.4], [40, 76], [48, 76], [44, 71]].map(([x, y]) => pumpkin(x, y)).join('')}`,
  // Bergamo: Città Alta na wzgórzu w murach weneckich, wieże, talerz casoncelli z szałwią na stole
  bergamo: `
    <path class="c-green o" d="M0 80V56c14-14 30-22 50-22s36 8 50 22v24z"/>
    <path class="c-stone2 o" d="M14 58l8-12h56l8 12z"/><path class="c-stone3 o" d="M14 58h72v2H14z"/>
    ${house(22, 46, 12, 10, 'c-cream', 'c-roof')}${house(34, 46, 10, 12, 'c-ochre', 'c-roof')}${house(60, 46, 12, 10, 'c-cream', 'c-roof')}
    ${tower(46, 46, 8, 26, 'c-stone', 'flat')}${tower(72, 46, 6, 18, 'c-brick', 'pyr')}
    <path class="c-white o" d="M20 80v-5h60v5z"/><ellipse class="c-white o" cx="50" cy="72" rx="20" ry="4.4"/><ellipse class="c-cream o" cx="50" cy="71.4" rx="15" ry="2.8"/>
    ${[40, 46, 52, 58].map((x, i) => `<path class="c-pasta o" d="M${x} ${71.6 - (i % 2)}a3 2.4 0 016 0z"/>`).join('')}<path class="c-leaf o" d="M44 69l2-1.4 1 1.6zM54 68.6l2-1 .6 1.6z"/>${smoke(50, 67, 3.6)}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'milano', code: '03', name: 'Lombardia',
  // dwie krainy przesunięte z punktów generatora: karteczka Mantui i granica regionu zasłaniały ich nazwy
  // nazwy jezior stoją na lądzie regionu, bo w fokusie na mapie kraju granica przycina wszystko poza nim
  geo: { ...GEO, areas: { ...GEO.areas, 'Valcamonica': [14, -34], 'Pianura Padana': [2, 47], 'Piemonte': [-118, -50], 'Lago Maggiore': [-88, -8], 'Lago di Como': [-25, -41], 'Lago d’Iseo': [28, -17], 'Lago di Garda': [29, 4] } },
  lakes: true,
  bands: ['100', '300', '1000', '2000', '3000'],
  vig: VIG,
  vigW: 28, ui: 1.15,
  spots: {
    risaia: { vig: 'risaia', off: [-28, 24] },
    valtellina: { vig: 'valtellina', off: [-24, -26] },
    marcite: { vig: 'marcite', off: [-4, 40] },
    brianza: { vig: 'brianza', off: [16, 22] },
    novara: { vig: 'novara', off: [-30, -12] },
    mantova: { vig: 'mantova', off: [6, -36] },
    bergamo: { vig: 'bergamo', off: [30, 18] },
    'trattoria-milanese': { stamp: [-22, 14], short: 'Trattoria' },
    xmas: { stamp: [-22, -2], short: 'Christmas market', glyph: XMAS },
    panettone: { stamp: [-6, -18], short: 'Panettone' },
  },
  cityVig: 'milano', cityOff: [20, 24],
  areas: ['Valcamonica', 'Pianura Padana', 'Lago Maggiore', 'Lago di Como', 'Lago d’Iseo', 'Lago di Garda'],
  towns: { como: 'Como', varese: 'Varese', brescia: 'Brescia', pavia: 'Pavia', cremona: 'Cremona' }, // bez Lecco: jego punkt zasłania obrazek Brianzy
  townsLeft: ['varese', 'como'],
  outAreas: ['Switzerland', 'Piemonte', 'Emilia-Romagna', 'Veneto', 'Trentino-Alto Adige'], seas: [],
  decor: peak('adamello', 'Adamello 3539 m', 2.4, 1.2)
    + `<g color="#3b2a1c">${compass(114, 106, 1.1)}</g>${scaleBar(-95, 125, '#3b2a1c')}`,
  // wąski kadr: na telefonie skalę wyznacza szerokość, a region ma 228 km
  frame: [-120, -130, 120, 135],
  frames: ['duomo', 'rice'].map((f) => `fm-frame-biscione fm-frame-${f}`),
  // granica ze wszystkich stron: region nie ma wybrzeża
  borderBox: [-400, -400, 400, 400],
};
