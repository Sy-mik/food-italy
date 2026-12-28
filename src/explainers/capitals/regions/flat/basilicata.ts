// Basilicata jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-103 (D-035) domyślna plansza Matery
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`). Tagi i treści z planszy Matery (cities/matera.ts), punkty miejsc z plot-geo.ts
// (pastwiska bez konkretnej wsi: punkt przybliżony, jak w plot-geo).
//
// Z danych: oba wybrzeża i arkusze wysokości z regions/data/basilicata.flat.json (scripts/flat-map/build.mjs), miasta
// i Monte Pollino (2248 m, tag ele, szczyt tuż za granicą z Kalabrią) z OpenStreetMap. Umowne: kolory, rysunki,
// przesunięcia naklejek (Sarconi i Moliterno leżą 2 km od siebie, więc winiety rozchodzą się na dwie strony) i rząd
// trzech pieczątek miasta na południowy wschód od Matery. Rysunki idą za opisami tagów i planszy: Sassi wykute
// w skale nad Gravina z Civitą i katedrą w Materze; krowy podolica wśród dębów i kamienna chata z caciocavallo
// parami; wieś, stojaki z lucaniką w kształcie U, zagroda świń i stół ze strascinati w Picerno; fasola pnąca się
// po tyczkach i łuskana fasola na płachcie w Sarconi; owce i kozy na pastwisku i stół z canestrato w Moliterno;
// dom obwieszony sertami czerwonych papryk w Senise; pole czerwonych okrągłych bakłażanów pod Pollino w Rotondzie.
import GEO from '../data/basilicata.flat.json';
import { compass, scaleBar } from './art';
import { caciocavallo, cow, goat, house, mountain, pig, sheep, table, tower, tree, smoke } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Basilicata as a paper map, north at the top: the land cut from stacked sheets of paper, darker on the Lucanian Apennines and the Pollino massif, pale on the Murgia around Matera and on the plain by the Ionian Sea, with a short stretch of Tyrrhenian coast at Maratea and the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, and Matera’s own places are three stamps south-east of the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Basilicata with north at the top: the Apennines dark in the west and the south, with Monte Pollino marked on the Calabrian border, the pale Murgia around Matera, the Ionian Sea in the south-east and a short Tyrrhenian coast in the south-west; Puglia, Campania and Calabria are pale. Paper stickers mark the food places: Matera with the Sassi cut into the rock above the gorge, and three dish stamps beside it; grey Podolica cows among oaks and caciocavallo hung in pairs; racks of U-shaped lucanica, a pig pen and a table of strascinati at Picerno; beans climbing poles at Sarconi; sheep, goats and a table of canestrato cheeses at Moliterno; a house hung with strings of red peppers at Senise; and a field of round red aubergines under the Pollino at Rotonda.';

/** lucanica wygięta w U, wisząca na drążku */
const lucanica = (x: number, y: number) => `<path class="c-salame o" d="M${x - 2.4} ${y}v7a2.4 2.4 0 004.8 0v-7h-1.4v7a1 1 0 01-2 0v-7z"/>`;
/** serta: długi sznur suszonych czerwonych papryk */
const serta = (x: number, y: number, n = 7) => `<path class="l" d="M${x} ${y}v${n * 3.2}"/>${Array.from({ length: n }, (_, i) => `<path class="c-red o" d="M${x - 1.4} ${y + 1 + i * 3.2}h2.8l-1.4 3.4z"/>`).join('')}`;
/** bakłażan z Rotondy: okrągły, czerwony jak pomidor, z zielonym kielichem */
const redAubergine = (x: number, y: number) => `<path class="c-green2 o" d="M${x - 0.4} ${y - 5}v-3h.8v3z"/><circle class="c-tomato o" cx="${x}" cy="${y - 2.6}" r="2.6"/><path class="c-leaf o" d="M${x - 1.6} ${y - 5}l1.6-1 1.6 1z"/>`;

const VIG: Record<string, string> = {
  // Matera: Sassi wykute w skale, domy jeden nad drugim, Civita z katedrą na grzbiecie, wąwóz Gravina pod spodem
  matera: `
    <path class="c-stone2 o" d="M0 70V40c20-14 40-20 56-18 20 2 34 10 44 20v28z"/>
    ${[[6, 60], [16, 56], [26, 52], [36, 48], [12, 66], [22, 62], [32, 58], [42, 54], [56, 52], [66, 56], [76, 60], [86, 64], [62, 62], [72, 66]].map(([x, y]) => `<path class="c-stone o" d="M${x} ${y}h9v-6h-9z"/><path class="c-dark o" d="M${x + 3} ${y}v-3a1.4 1.4 0 012.8 0v3z"/>`).join('')}
    ${tower(46, 40, 6, 20, 'c-stone', 'pyr')}<path class="c-stone o" d="M38 40V30h20v10z"/><circle class="c-white o" cx="48" cy="34" r="2"/>
    <path class="c-cliff o" d="M0 80V70c20 0 30 4 40 10zM100 80V70c-20 0-34 4-44 10z"/><path class="c-water o" d="M40 80c4-4 12-4 16 0z"/>${smoke(21, 44, 3)}${smoke(72, 46, 3)}`,
  // pastwiska na zachód od Matery: szare krowy podolica wśród dębów, kamienna chata, caciocavallo parami
  pascoli: `
    <path class="c-green o" d="M0 80V48c30-8 70-8 100 0v32z"/>
    ${tree(8, 56, 1, 'c-green2', 0)}${tree(26, 52, 0.9, 'c-olive', -1)}${tree(92, 56, 1, 'c-green2', -2)}
    ${house(54, 62, 30, 14, 'c-stone2', 'c-rockg', false)}<path class="c-dark o" d="M58 62V52h14v10z"/><path class="c-wood o" d="M58 53h14v1H58z"/>${[61, 68].map((x) => caciocavallo(x, 54)).join('')}
    ${cow(20, 72, 0.95, 1, 0, 'c-grey', false)}${cow(42, 75.5, 0.85, -1, -2, 'c-grey', false)}${cow(80, 75.5, 0.85, 1, -3.4, 'c-grey', false)}`,
  // Picerno: wieś na wzgórzu, stojak z lucaniką w kształcie U, zagroda ze świniami, stół ze strascinati
  picerno: `
    <path class="c-green2 o" d="M0 52c14-14 30-20 44-18s28 8 36 18l20 2v26H0z"/>
    ${house(18, 44, 12, 10, 'c-stone2', 'c-roof')}${house(30, 40, 12, 14, 'c-cream', 'c-roof')}${tower(42, 40, 6, 14, 'c-stone', 'pyr')}
    <path class="c-green o" d="M0 80V56h100v24z"/>
    <path class="c-wood o" d="M4 74V54h1.4v20zM38 74V54h1.4v20zM4 56h36v1.4H4z"/>${[10, 16, 22, 28, 34].map((x, i) => `<g${i % 2 ? '' : ` class="a-swing" style="animation-delay:${-i * 0.6}s"`}>${lucanica(x, 57.4)}</g>`).join('')}
    <path class="c-wood o" d="M48 78h30v-1.4H48zM48 72h30v-1.4H48zM48 78V68h1.4v10zM76.6 78V68H78v10z"/>${pig(58, 76, 0.7, 1, 0)}${pig(70, 77, 0.6, -1, -1.4)}
    ${table(80, 80, 18)}${[83, 87, 91, 95].map((x) => `<path class="c-pasta o" d="M${x} 71.6c0-1 1-1.6 1.6-1.6s1.6.6 1.6 1.6z"/>`).join('')}`,
  // Sarconi: fasola pnąca się po tyczkach, łuskana fasola rozłożona na płachcie
  sarconi: `
    ${mountain(0, 46, 100, 26, 'c-green2', false)}
    <path class="c-green o" d="M0 80V46h100v34z"/>
    ${[8, 20, 32, 44, 56, 68].map((x, i) => `<g${i % 2 ? '' : ` class="a-sway" style="animation-delay:${-i * 0.6}s"`}><path class="c-wood o" d="M${x} 70V40l2-2v32z"/><path class="c-leaf o" d="M${x - 2} 66c2-2 4-2 4 0zM${x + 2} 60c2-2 4-2 4 0zM${x - 2} 54c2-2 4-2 4 0zM${x + 2} 48c2-2 4-2 4 0z"/></g>`).join('')}
    <path class="c-white o" d="M66 80l4-8h30v8z"/>${Array.from({ length: 16 }, (_, i) => `<ellipse class="${i % 2 ? 'c-cream' : 'c-red'} o" cx="${72 + (i % 8) * 3.4}" cy="${75 + Math.floor(i / 8) * 2.6}" rx="1.3" ry=".9"/>`).join('')}`,
  // Moliterno: owce i kozy na pastwisku, stół z serami canestrato (ślady koszyka na skórce)
  moliterno: `
    ${mountain(0, 46, 60, 30, 'c-rockg', false)}${mountain(46, 46, 54, 26, 'c-rockg', false)}
    <path class="c-green o" d="M0 80V46h100v34z"/>
    ${sheep(14, 64, 0.8, 1, 0)}${goat(30, 62, 0.8, -1, -1)}${sheep(46, 66, 0.75, 1, -2)}${goat(62, 64, 0.75, 1, -3)}
    ${table(30, 80, 50)}${[38, 50, 62].map((x) => `<path class="c-straw o" d="M${x - 5} 71.6v-6h10v6z"/><path class="l" d="M${x - 5} 67.6h10M${x - 3} 65.6v6M${x} 65.6v6M${x + 3} 65.6v6"/>`).join('')}`,
  // Senise: dom obwieszony sertami, długimi sznurami suszonych czerwonych papryk
  senise: `
    <path class="c-green o" d="M0 80V56h100v24z"/>
    <path class="c-cream o" d="M18 76V30h64v46z"/><path class="c-roof o" d="M14 31l36-14 36 14z"/><path class="c-dark o" d="M44 76V58h12v18z"/>
    <path class="c-wood o" d="M18 34h64v1.4H18z"/>${[24, 30, 36, 64, 70, 76].map((x, i) => `<g${i % 2 ? '' : ` class="a-swing" style="animation-delay:${-i * 0.5}s"`}>${serta(x, 35.4, 7)}</g>`).join('')}
    <path class="c-glass o" d="M44 40h12v10H44z"/>`,
  // Rotonda: pole czerwonych okrągłych bakłażanów pod masywem Pollino
  rotonda: `
    ${mountain(0, 48, 64, 40, 'c-rockg', true)}${mountain(44, 48, 56, 34, 'c-rockg', true)}
    <path class="c-green o" d="M0 80V48h100v32z"/>
    ${[0, 1, 2].map((r) => `<g${r ? ` class="a-bob" style="animation-delay:${-r * 1.3}s"` : ''}>${Array.from({ length: 8 }, (_, i) => `<path class="c-leaf o" d="M${6 + i * 12.4 + (r % 2) * 6 - 4} ${62 + r * 7}c2-3 6-3 8 0z"/>${redAubergine(6 + i * 12.4 + (r % 2) * 6, 62 + r * 7)}`).join('')}</g>`).join('')}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number, end = false) => { const [x, y] = M[k];
  return `<path d="M${x - 1.3} ${y + 0.8}l1.3-2.3 1.3 2.3z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}"${end ? ' text-anchor="end"' : ''}>${label}</text>`; };
const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'matera', code: '17', name: 'Basilicata',
  geo: GEO,
  bands: ['300', '600', '1000', '1400', '1900'],
  vig: VIG,
  vigW: 22, ui: 0.85,
  spots: {
    pascoli: { vig: 'pascoli', off: [6, -28], name: 'Podolica pastures' },
    picerno: { vig: 'picerno', off: [-28, -8] },
    sarconi: { vig: 'sarconi', off: [-30, -6] },
    moliterno: { vig: 'moliterno', off: [-26, 18] },
    senise: { vig: 'senise', off: [28, 6] },
    rotonda: { vig: 'rotonda', off: [26, 8] },
    forno: { stamp: [6, 16], short: 'Bread oven' },
    crapiata: { stamp: [18, 28], short: 'Crapiata' },
    osteria: { stamp: [30, 40], short: 'Lagane e ceci' },
  },
  cityVig: 'matera', cityOff: [14, -28],
  areas: ['Murgia', 'Vulture', 'Val d’Agri', 'Dolomiti Lucane'],
  towns: { potenza: 'Potenza', taranto: 'Taranto' },
  outAreas: ['Puglia', 'Campania', 'Calabria'], seas: ['Mar Tirreno', 'Mar Ionio'],
  decor: peak('pollino', 'Monte Pollino 2248 m', -2, 0.9, true)
    + `<g color="#3b2a1c">${compass(85, -70, 0.8)}</g>${scaleBar(-60, -85, '#3b2a1c')}`,
  frame: [-105, -95, 105, 96],
  frames: ['timbri', 'cruschi'].map((f) => `fm-crest fm-frame-cuccu fm-frame-${f}`),
  // granica lądowa z Apulią, Kampanią i Kalabrią: bez wybrzeża jońskiego i krótkiego tyrreńskiego przy Maratei
  borderClip: poly([[15.0, 41.4], [17.3, 41.4], [17.3, 40.55], [16.84, 40.5], [16.78, 40.4], [16.72, 40.3], [16.62, 40.2], [16.56, 40.12], [16.4, 39.8], [15.95, 39.7],
    [15.8, 39.92], [15.75, 40.0], [15.7, 40.07], [15.0, 40.1]]),
};
