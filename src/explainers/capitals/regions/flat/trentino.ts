// Trydent-Górna Adyga jako mapa z papieru (regions/flat), B-126 (D-049, D-050): pierwsza mapa tego regionu i domyślna
// plansza stolicy bez planszy 3×3 (cities/trento.ts; ?board3x3 jej nie przywraca) oraz spód płynnego przybliżania mapy
// Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z tagu).
// Tagi i treści z B-125 (four-regions.ts, TRENTINO_ALTO_ADIGE), punkty miejsc z `at` tamtego pliku (it.wikipedia i OSM, `atSrc`).
//
// Z danych: arkusze wysokości i Garda (jezioro z Natural Earth) z regions/data/trentino.flat.json (scripts/flat-map/build.mjs),
// granica regionu z ISTAT, Bolzano z OpenStreetMap, Merano, Bressanone i Ortles jako punkty [długość, szerokość]
// w regions.mjs (bez wysokości w podpisie). Region nie ma morza, więc przerywana granica biegnie dookoła. Umowne: kolory,
// rysunki, przesunięcia naklejek, dwie pieczątki w Trydencie. Rysunki idą za opisami tagów (`draw` w four-regions.ts to
// podpowiedź, nie fakt): wieś pod Dolomitami z kręgiem sera o ceglastej skórce i strudlem (Moena); turnie Odle nad łąką,
// kościółek, wędzarnia z szynkami speck i krążki Schüttelbrot (Val di Funes); zamek na skale nad doliną Adygi i miska
// canederli w rosole (Castel d’Appiano); jezioro z miasteczkiem i plastry carne salada z fasolą (Riva del Garda).
// Zamek w winiecie stolicy nie jest z tagów (dodany, jak gondola w Wenecji).
import GEO from '../data/trentino.flat.json';
import { compass, scaleBar } from './art';
import { fir, house, mountain, ripples, sailboat, sea, table, tower, vines, smoke, flag } from './kit';
import { TRENTINO_ALTO_ADIGE as P } from './four-regions';
import type { FlatRegion } from './region';

export const LEDE = 'All of Trentino-Alto Adige as a paper map, north at the top: the land cut from stacked sheets of paper, pale in the valley of the Adige and darker up the Dolomites and the Ortles, with Lake Garda at the south-western tip and Switzerland, Austria, Lombardy and the Veneto left as one pale sheet. The pictures of the places are drawn much larger than the places themselves.';
export const ALT = 'Paper-cut map of Trentino-Alto Adige with north at the top: the Adige valley runs from north to south between dark mountain sheets, the Ortles is marked in the west, Lake Garda is blue at the south-western tip; Switzerland, Austria, Lombardy and the Veneto are pale. Paper stickers mark the food places: Trento with a castle, Moena under the Dolomites with a red-rinded cheese, Val di Funes with a smokehouse of speck, Castel d’Appiano on a rock with a bowl of dumplings and Riva del Garda on the lake with sliced cured beef.';

const VIG: Record<string, string> = {
  // Trento: zamek z okrągłą wieżą i murem z blankami na tle jasnych turni, winnica pod murem
  trento: `
    ${mountain(0, 56, 50, 44, 'c-cliff2', false)}${mountain(40, 56, 60, 36, 'c-cliff', false)}
    <path class="c-green o" d="M0 80V62c30-6 70-6 100 0v18z"/>
    <path class="c-stone2 o" d="M16 66V44h60v22z"/><path class="c-stone2 o" d="M14 44v-3h4v2h4v-2h4v2h4v-2h4v2h4v-2h4v2h4v-2h4v2h4v-2h4v2h4v-2h4v2h4v-3h2v5z"/>
    ${tower(56, 66, 20, 44, 'c-stone2', 'flat')}${tower(16, 66, 12, 28, 'c-stone3', 'pyr')}
    <path class="c-dark o" d="M36 66V56a5 5 0 0110 0v10z"/>
    ${vines(4, 78, 40, 8)}<g transform="translate(66 20) scale(1.7)">${flag(0, 0, 'c-white', 'c-red', 'c-white')}</g>`,
  // Moena: dolina pod różowymi turniami, kościół z dzwonnicą, krąg sera o ceglastej skórce i strudel na stole
  moena: `
    ${mountain(0, 48, 50, 44, 'c-pink', false)}${mountain(36, 48, 64, 40, 'c-pink', false)}
    <path class="c-green o" d="M0 80V52c30-6 70-6 100 0v28z"/>
    ${house(6, 58, 12, 10, 'c-cream', 'c-roof')}${house(20, 58, 12, 11, 'c-wood', 'c-roof')}${tower(34, 58, 7, 18, 'c-stone2', 'pyr')}${fir(48, 60, 0.7)}
    ${table(8, 80, 84, 'c-white', 8)}
    <path class="c-redearth o" d="M20 70c0-2 8-3 14-3s14 1 14 3v3c0 2-8 3-14 3s-14-1-14-3z"/><path class="c-cheese o" d="M20 70c0-2 8-3 14-3s14 1 14 3c0 2-8 3-14 3s-14-1-14-3z"/><path class="l" d="M26 70h16"/>
    <path class="c-white o" d="M60 73c0-2 6-3 14-3s14 1 14 3-6 3-14 3-14-1-14-3z"/><path class="c-bread o" d="M62 71c2-3 8-4 14-3 4 1 8 2 8 3-2 2-8 3-12 3s-8-1-10-3z"/><path class="l" d="M66 70l3 3M72 69l3 3M78 69l3 3"/>${smoke(74, 68, 3.4)}`,
  // Val di Funes: postrzępione turnie Odle nad łąką, kościółek, wędzarnia z szynkami speck, krążki Schüttelbrot na półce
  funes: `
    <path class="c-cliff2 o" d="M0 54l10-26 6 8 8-24 8 22 8-18 8 24 8-12 6 14 10-8 6 20z"/><path class="c-snow o" d="M24 12l3 8-3-2-3 2zM40 22l2 6-2-1-2 1z"/>
    <path class="c-green o" d="M0 80V54c30-6 70-6 100 0v26z"/>
    ${house(4, 64, 10, 8, 'c-cream', 'c-roof')}${tower(16, 64, 6, 14, 'c-stone2', 'pyr')}${fir(28, 62, 0.7)}${fir(34, 64, 0.6, 1)}
    <path class="c-wood o" d="M46 78V52h42v26z"/><path class="c-roof o" d="M42 53l25-12 25 12z"/><path class="c-dark o" d="M50 78V56h34v22z"/>
    ${[56, 66, 76].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.7}s"><path class="c-ham o" d="M${x - 2.6} 58h5.2c2 2 3 5 3 8 0 3-2 4-5.6 4s-5.6-1-5.6-4c0-3 1-6 3-8z"/></g>`).join('')}
    <path class="c-wood o" d="M52 76h30v-1.4H52z"/>${[58, 66, 74].map((x) => `<ellipse class="c-bread o" cx="${x}" cy="73" rx="3.6" ry="1.4"/>`).join('')}${smoke(74, 43, 3)}`,
  // Castel d’Appiano: zamek z kaplicą na stromej skale nad doliną Adygi, winorośl w dolinie, miska canederli w rosole
  appiano: `
    ${mountain(0, 60, 40, 24, 'c-rockg', false)}
    <path class="c-green o" d="M0 80V64c30-6 70-6 100 0v16z"/>
    <path class="c-cliff o" d="M28 68c2-10 4-20 6-26h30c2 8 4 16 6 26z"/>
    <path class="c-stone2 o" d="M34 42V30h30v12z"/>${tower(34, 30, 8, 16, 'c-stone2', 'flat')}${tower(56, 30, 8, 12, 'c-stone2', 'pyr')}<path class="c-cream o" d="M46 42V34h8v8z"/><path class="c-dark o" d="M47.6 38.6V36a2.4 2.4 0 014.8 0v2.6z"/>
    ${vines(2, 74, 20, 4)}${vines(76, 74, 20, 4)}
    <path class="c-white o" d="M32 80c0-8 8-12 18-12s18 4 18 12z"/><ellipse class="c-honey o" cx="50" cy="69" rx="14" ry="2.6"/>
    ${[42, 50, 58].map((x, i) => `<circle class="c-bread o" cx="${x}" cy="${67.6 - (i === 1 ? 2 : 0)}" r="4.4"/>`).join('')}<path class="l" d="M40 67l3 1M48 65l3 1M56 67l3 1"/>${smoke(50, 61, 3.6)}`,
  // Riva del Garda: jezioro z żaglówkami, miasteczko z wieżą nad brzegiem, plastry carne salada z fasolą na talerzu
  riva: `
    ${mountain(30, 46, 70, 28, 'c-rockg', false)}
    ${sea(46)}${ripples([[8, 52], [34, 56, 8], [60, 50]])}
    ${sailboat(24, 50, 0.9, 1, 0)}${sailboat(48, 54, 0.7, -1, -1)}
    <path class="c-stone o" d="M60 56h40v6H60z"/>${house(64, 56, 10, 9, 'c-cream', 'c-roof')}${house(76, 56, 8, 8, 'c-pink', 'c-roof')}${tower(86, 56, 7, 20, 'c-stone2', 'flat')}
    <path class="c-white o" d="M6 80c0-6 8-10 22-10s22 4 22 10z"/>
    <path class="c-pork o" d="M14 76c4-4 10-5 16-3l-2 4c-5-1-9 0-12 3z"/><path class="c-ham o" d="M24 76c4-3 9-3 14-1l-2 3c-4-1-8-1-10 2z"/><path class="c-fat o" d="M16 77l8-2"/>
    ${[36, 40, 38].map((x, i) => `<ellipse class="c-cream o" cx="${x}" cy="${76 + i}" rx="2.4" ry="1.6"/>`).join('')}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.5} ${y + 0.9}l1.5-2.6 1.5 2.6z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'trento', code: '04', name: 'Trentino-Alto Adige',
  geo: GEO,
  bands: ['200', '700', '1300', '2000', '2700'],
  vig: VIG,
  vigW: 24, ui: 1,
  spots: {
    moena: { vig: 'moena', at: P.at.moena, off: [34, 14], name: 'Moena' },
    funes: { vig: 'funes', at: P.at.funes, off: [40, -8], name: 'Val di Funes' },
    appiano: { vig: 'appiano', at: P.at.appiano, off: [-34, 8], name: 'Castel d’Appiano' },
    riva: { vig: 'riva', at: P.at.riva, off: [16, 10], name: 'Riva del Garda' },
    trattoria: { stamp: [12, 6], short: 'Strangolapreti' },
    pasticceria: { stamp: [28, 6], short: 'Zelten' },
  },
  cityVig: 'trento', cityOff: [-28, -2],
  areas: ['Dolomiti', 'Val Venosta'],
  towns: { bolzano: 'Bolzano', merano: 'Merano', bressanone: 'Bressanone' }, townsLeft: ['merano'],
  outAreas: ['Switzerland', 'Austria', 'Lombardia', 'Veneto'], seas: ['Lago di Garda'],
  decor: peak('ortles', 'Ortles', 2, -2)
    + `<g color="#3b2a1c">${compass(96, 70, 1)}</g>${scaleBar(-112, 98, '#3b2a1c')}`,
  frame: [-118, -100, 120, 102],
  frames: ['federkiel', 'mele'].map((f) => `fm-crest fm-frame-aquile fm-frame-${f}`),
  // granica ze wszystkich stron: region nie ma wybrzeża
  borderBox: [-400, -400, 400, 400],
};
