// Marche jako mapa z papieru (regions/flat), B-127 (D-049, D-050): pierwsza mapa tego regionu i domyślna plansza stolicy
// bez planszy 3×3 (cities/ancona.ts; ?board3x3 jej nie przywraca) oraz spód płynnego przybliżania mapy Włoch
// (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z tagu).
// Tagi i treści z B-125 (four-regions.ts, MARCHE), punkty miejsc z `at` tamtego pliku (it.wikipedia i OSM, `atSrc`).
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/marche.flat.json (scripts/flat-map/build.mjs), granica regionu
// z ISTAT, Pesaro i Monte Vettore (2476 m, tag ele) z OpenStreetMap. Przerywana granica biegnie tylko po lądzie, nie po
// wybrzeżu. Umowne: kolory, rysunki, przesunięcia naklejek, dwie pieczątki w Ankonie. Rysunki idą za opisami tagów
// (`draw` w four-regions.ts to podpowiedź, nie fakt): plac z travertynu z arkadami, stragan ze smażonymi oliwkami
// i frustingo (Ascoli Piceno); miasteczko na wzgórzu nad morzem i makaron suszony na ramie (Campofilone); pałac nad
// miastem, owce i krąg casciotty (Urbino); łuk Sferisterio i brytfanna vincisgrassi (Macerata); kamienne miasteczko pod
// górami i chleb z ciauscolo (Visso). Wzgórze z kościołem nad portem i kutrami w winiecie stolicy nie jest z tagów
// (dodane, jak gondola w Wenecji).
import GEO from '../data/marche.flat.json';
import { compass, scaleBar } from './art';
import { boat, house, mountain, ripples, sea, sheep, table, tower, wheel, smoke } from './kit';
import { MARCHE as P } from './four-regions';
import type { FlatRegion } from './region';

export const LEDE = 'All of Marche as a paper map, north at the top: the land cut from stacked sheets of paper, pale along the Adriatic coast and darker up the Apennines and the Sibillini, with Emilia-Romagna, San Marino, Tuscany, Umbria, Lazio and Abruzzo left as one pale sheet. The pictures of the places are drawn much larger than the places themselves.';
export const ALT = 'Paper-cut map of Marche with north at the top: the Adriatic coast runs from north-west to south-east, the Apennines are dark in the west and south with Monte Vettore marked; the neighbouring lands are pale. Paper stickers mark the food places: Ancona on its harbour, Urbino with sheep and a round cheese, Macerata with a tray of baked pasta, Campofilone with pasta drying above the sea, Ascoli Piceno with fried olives under arcades and Visso with a soft salami spread on bread.';

const VIG: Record<string, string> = {
  // Ancona: wzgórze z kościołem nad portem, domy przy nabrzeżu, kutry na wodzie
  ancona: `
    <path class="c-green2 o" d="M0 60c8-26 26-34 44-30 10 4 18 16 22 30z"/>
    ${tower(34, 30, 7, 16, 'c-stone2', 'pyr')}<path class="c-cream o" d="M18 34V22h16v12z"/><path class="c-roof o" d="M16 22l10-7 10 7z"/>
    ${house(10, 58, 12, 11, 'c-cream', 'c-roof')}${house(24, 58, 12, 13, 'c-pink', 'c-roof')}${house(38, 58, 11, 10, 'c-ochre', 'c-roof')}
    ${sea(58)}${ripples([[6, 72], [44, 76, 8], [78, 66]])}
    <path class="c-stone o" d="M0 58h66v4H0z"/>
    ${boat(30, 70, 1.3, 1, 'c-wood', 'c-red', 0)}${boat(72, 68, 1.5, -1, 'c-blue', 'c-white', -1)}`,
  // Ascoli Piceno: arkady z travertynu, stragan z miską smażonych oliwek, obok frustingo
  ascoli: `
    <path class="c-marble o" d="M4 58V16h92v42z"/><path class="c-stone2 o" d="M2 16h96v-4H2zM4 34h92v-2.4H4z"/>
    ${[12, 29, 46, 63, 80].map((x) => `<path class="c-stone3 o" d="M${x} 58V44a5 5 0 0110 0v14z"/><path class="c-stone2 o" d="M${x + 2} 28v-6a3 3 0 016 0v6z"/>`).join('')}
    <path class="c-stone o" d="M0 80V58h100v22z"/>
    ${table(6, 80, 88, 'c-red', 7)}
    ${[[22, 62], [32, 62], [42, 62], [52, 62], [27, 55], [37, 55], [47, 55], [37, 49]].map(([x, y], i) => `<g${i > 3 ? ` class="a-bob" style="animation-delay:${-i * 0.7}s"` : ''}><ellipse class="c-mustard o" cx="${x}" cy="${y + 3}" rx="5" ry="4.2"/></g>`).join('')}
    <path class="c-white o" d="M12 65h50c-3 6-13 7-25 7s-22-1-25-7z"/>
    <path class="c-choc o" d="M66 71c0-8 6-11 13-11s13 3 13 11z"/>${[73, 79, 85].map((x) => `<ellipse class="c-cream" cx="${x}" cy="65" rx="1.7" ry="1.1"/>`).join('')}`,
  // Campofilone: miasteczko na wzgórzu, morze po prawej, nici makaronu na ramie
  campofilone: `
    <path class="c-water o" d="M52 80V40h48v40z"/>${ripples([[72, 48], [82, 58, 8]])}
    <path class="c-green o" d="M0 80V44c10-18 40-20 52-4 8 10 14 24 18 40z"/>
    ${house(10, 38, 11, 10, 'c-cream', 'c-roof')}${house(22, 36, 11, 12, 'c-stone2', 'c-roof')}${tower(34, 36, 6, 18, 'c-pink', 'pyr')}${house(41, 40, 10, 9, 'c-cream', 'c-roof')}
    <path class="c-wood o" d="M22 80V52h2.4v28zM86 80V52h2.4v28zM22 52h66.4v2.6H22z"/>
    ${[28, 36, 44, 52, 60, 68, 76].map((x, i) => `<g${i % 2 ? '' : ` class="a-swing" style="animation-delay:${-i * 0.5}s"`}><path class="c-pasta o" d="M${x} 54.6h5.6c0 8-1 14-.4 19h-4.8c.6-5-.4-11-.4-19z"/><path class="l" d="M${x + 2.8} 56v15"/></g>`).join('')}`,
  // Urbino: ceglany pałac z dwiema smukłymi wieżyczkami nad miastem, owce i krąg casciotty
  urbino: `
    <path class="c-green2 o" d="M0 80V50c24-16 76-16 100 0v30z"/>
    <path class="c-brick o" d="M18 46V26h58v20z"/>${tower(30, 46, 8, 34, 'c-brick', 'pyr', 'c-brick2')}${tower(48, 46, 8, 34, 'c-brick', 'pyr', 'c-brick2')}
    <path class="c-brick2 o" d="M38 30h10v16H38z"/>${[22, 60, 68].map((x) => `<path class="c-dark o" d="M${x} 38v-6h4v6z"/>`).join('')}
    ${house(10, 56, 11, 9, 'c-cream', 'c-roof')}${house(72, 56, 12, 10, 'c-cream', 'c-roof')}
    ${sheep(18, 70, 1.4, 1, 0)}${sheep(36, 66, 1, -1, -2)}
    ${wheel(58, 79, 30, 14, 'c-cheese')}`,
  // Macerata: łuk Sferisterio z kolumnami w tle, brytfanna vincisgrassi z warstwami
  macerata: `
    <path class="c-ochre o" d="M2 58V40C14 4 86 4 98 40v18z"/>
    <path class="c-cream o" d="M10 58V42c12-28 68-28 80 0v16z"/>
    ${[18, 30, 42, 54, 66, 78].map((x) => `<path class="c-ochre o" d="M${x} 58V36h4v22z"/>`).join('')}
    <path class="c-green o" d="M0 80V58h100v22z"/>
    <path class="c-grey o" d="M14 62h72l-6 18H20z"/>
    <path class="c-pasta o" d="M18 62c0-6 10-8 32-8s32 2 32 8z"/><path class="c-tomato o" d="M24 58c4-3 12-3 18-1s14-1 22 0l8 3c-10 1-38 1-48-2z"/>
    <path class="c-pasta o" d="M19 64h62l-.8 2.6H19.8z"/><path class="c-tomato o" d="M20 68h60l-.6 2H20.6z"/><path class="c-pasta o" d="M21 72h58l-.8 2.4H21.8z"/>${smoke(40, 52, 4)}${smoke(62, 50, 4)}`,
  // Visso: kamienne miasteczko w dolinie pod Sibillinami, kromka chleba z rozsmarowanym ciauscolo i kiełbasa
  visso: `
    ${mountain(0, 50, 58, 44, 'c-rock', true)}${mountain(40, 50, 60, 36, 'c-rockg', false)}
    <path class="c-green o" d="M0 80V46c30-6 70-6 100 0v34z"/>
    ${house(14, 58, 13, 11, 'c-stone2', 'c-roof')}${tower(30, 58, 7, 22, 'c-stone', 'flat')}${house(40, 58, 12, 10, 'c-stone2', 'c-roof')}${house(56, 58, 14, 12, 'c-stone', 'c-roof')}
    <path class="c-wood o" d="M6 80v-8h88v8z"/>
    <path class="c-bread o" d="M12 74c-2-10 8-12 20-12s22 2 20 12z"/><path class="c-pork o" d="M17 70c3-5 22-7 30-1-8 3-22 3-30 1z"/>
    <path class="c-pork o" d="M58 66h26c5 0 5 8 0 8H58c-5 0-5-8 0-8z"/><ellipse class="c-salame o" cx="58" cy="70" rx="3.4" ry="4"/><ellipse class="c-fat" cx="57.4" cy="69" rx="1" ry="1.2"/>${smoke(46, 45, 3)}${smoke(64, 43, 3)}`,
};

const M = GEO.marks as Record<string, number[]>;
const [vx, vy] = M.vettore;
const VETTORE = `<path d="M${vx - 1.5} ${vy + 0.9}l1.5-2.6 1.5 2.6z" fill="#2a1c12"/><text class="peak" x="${vx - 2.4}" y="${vy + 1.2}" text-anchor="end">Monte Vettore 2476 m</text>`;

const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'ancona', code: '11', name: 'Marche',
  geo: GEO,
  bands: ['100', '300', '600', '1000', '1500'],
  vig: VIG,
  vigW: 24, ui: 1,
  spots: {
    urbino: { vig: 'urbino', at: P.at.urbino, off: [-24, 24], name: 'Urbino' },
    macerata: { vig: 'macerata', at: P.at.macerata, off: [-30, -4], name: 'Macerata' },
    campofilone: { vig: 'campofilone', at: P.at.campofilone, off: [18, -11], name: 'Campofilone' },
    ascoli: { vig: 'ascoli', at: P.at.ascoli, off: [28, 12], name: 'Ascoli Piceno' },
    visso: { vig: 'visso', at: P.at.visso, off: [-32, 8], name: 'Visso' },
    osteria: { stamp: [-16, 4], short: 'Stoccafisso' },
    porto: { stamp: [2, 12], short: 'Brodetto' },
  },
  cityVig: 'ancona', cityOff: [16, -20],
  areas: ['Montefeltro', 'Sibillini'],
  towns: { pesaro: 'Pesaro' },
  outAreas: ['Emilia-Romagna', 'San Marino', 'Toscana', 'Umbria', 'Lazio', 'Abruzzo'], seas: ['Mare Adriatico'],
  decor: VETTORE + `<g color="#3b2a1c">${compass(-52, 76, 1)}</g>${scaleBar(58, -86, '#fbf4e4')}`,
  frame: [-112, -96, 122, 98],
  frames: ['offida', 'cerquate'].map((f) => `fm-crest fm-frame-picchio fm-frame-${f}`),
  // granica lądowa z Emilią-Romanią, San Marino, Toskanią, Umbrią, Lazio i Abruzją: bez wybrzeża Adriatyku
  borderClip: poly([[11.9, 42.5], [11.9, 44.2], [12.7, 44.2], [12.74, 43.95], [12.9, 43.88], [13.2, 43.69], [13.35, 43.6], [13.5, 43.56], [13.57, 43.45],
    [13.69, 43.25], [13.74, 43.12], [13.83, 42.98], [13.87, 42.92], [13.91, 42.9], [13.93, 42.5]]),
};
