// Umbria jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-104 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy Perugii (cities/perugia.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: arkusze wysokości i Trasimeno (płaska tafla z DEM) z regions/data/umbria.flat.json
// (scripts/flat-map/build.mjs), miasta i Monte Vettore (2476 m, tag ele, szczyt już w Marche) z OpenStreetMap.
// Region nie ma morza, więc przerywana granica biegnie dookoła. Umowne: kolory, rysunki, przesunięcia naklejek
// i kolumna trzech pieczątek miasta na południe od Perugii. Rysunki idą za opisami tagów i planszy: Fontana
// Maggiore i Palazzo dei Priori ze schodami w Perugii; jezioro z wyspą i pięcioboczna Rocca del Leone na cyplu
// w Castiglione del Lago, fagiolina na płótnie; bazylika św. Franciszka na zboczu Subasio i rocciata w Asyżu;
// Rocca na wzgórzu, Ponte delle Torri nad wąwozem i gołąb na rożnie nad brytfanną w Spoleto; miasto w murach
// i norcineria z szynkami i czarną truflą w Norcii; wieś na wzgórzu nad kwitnącą równiną i Vettore w Castelluccio.
import GEO from '../data/umbria.flat.json';
import { compass, scaleBar } from './art';
import { ham, house, mountain, ripples, table, tower, smoke, flakes, flag, sailboat } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Umbria as a paper map, north at the top: the land cut from stacked sheets of paper, pale in the valleys of the Tiber and around Lake Trasimeno and darker up the Apennines to the Sibillini in the east, with the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, and Perugia’s own places are three stamps south of the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Umbria with north at the top: Lake Trasimeno in blue on the west, the Tiber valley in the middle and the Apennines darker in the east, with Monte Vettore marked just over the border; Tuscany, Marche and Lazio are pale. Paper stickers mark the food places: Perugia with the Fontana Maggiore and the Palazzo dei Priori, and three dish stamps south of it; the lake, an island and the five-sided fortress of Castiglione del Lago with a cloth of small beans; the Basilica of San Francesco on the slope of Monte Subasio and a spiral rocciata at Assisi; the hilltop fortress and the Ponte delle Torri across the gorge at Spoleto, with a pigeon on the spit; the walled town and a butcher’s with hams and a black truffle at Norcia; and a hill village above a plain in flower under Monte Vettore at Castelluccio.';

const VIG: Record<string, string> = {
  // Perugia: Fontana Maggiore (dwie wielokątne misy pod brązową czaszą) i Palazzo dei Priori ze schodami w wachlarz
  perugia: `
    <path class="c-stone o" d="M0 80V66h100v14z"/>
    <path class="c-stone2 o" d="M44 66V24h52v42z"/><path class="c-stone3 o" d="M44 24h52v-3H44z"/>${[50, 60, 70, 80, 88].map((x) => `<path class="c-dark o" d="M${x} 36v-6a2.4 2.4 0 014.8 0v6zM${x} 50v-6a2.4 2.4 0 014.8 0v6z"/>`).join('')}
    <path class="c-stone2 o" d="M52 66l8-10h12l8 10z"/><path class="l" d="M56 62h20M54 64h24"/><path class="c-dark o" d="M62 56v-4a4 4 0 018 0v4z"/>
    <path class="c-pink o" d="M4 66v-6h32v6z"/><path class="c-white o" d="M8 60v-5h24v5z"/><path class="c-copper2 o" d="M16 55v-4h8v4z"/><path class="c-copper2 o" d="M14 51c0-3 3-4 6-4s6 1 6 4z"/>
    <path class="c-water" d="M10 58h20" stroke="#5c9db2" stroke-width="1.2"/><g transform="translate(70 21) scale(1.8)">${flag(0, 0, 'c-red', 'c-white', 'c-red')}</g>${flakes([[13, 50], [18, 52], [23, 50], [27, 52]], 'c-water', 1.3)}`,
  // Trasimeno: jezioro z wyspą, Castiglione del Lago na cyplu z pięcioboczną Rocca del Leone, fagiolina na płótnie
  trasimeno: `
    <path class="c-green o" d="M0 80V40h100v40z"/>
    <path class="c-water o" d="M0 46h70c8 0 12 4 12 10s-4 10-12 10H0z"/>${ripples([[8, 52, 8], [30, 60, 6], [52, 54, 7]])}${sailboat(22, 62, 0.9)}
    <path class="c-green2 o" d="M36 52c2-3 10-3 12 0z"/>
    <path class="c-cliff o" d="M66 66V46h34v20z"/><path class="c-stone2 o" d="M70 48l10-8 12 3 2 5-4 4H72z"/>${tower(72, 46, 6, 14, 'c-stone2', 'flat')}${tower(88, 46, 6, 18, 'c-stone2', 'flat')}
    ${house(70, 64, 10, 10, 'c-cream', 'c-roof')}${house(82, 64, 12, 12, 'c-stone2', 'c-roof')}
    <path class="c-white o" d="M4 80v-8h40v8z"/>${Array.from({ length: 14 }, (_, i) => `<ellipse class="${i % 3 ? 'c-cream' : 'c-brown'} o" cx="${8 + (i % 7) * 5}" cy="${74.4 + Math.floor(i / 7) * 3}" rx="1.4" ry="1"/>`).join('')}`,
  // Asyż: bazylika św. Franciszka z arkadami na zboczu Subasio, piekarnia z rocciatą (spiralna rolada)
  assisi: `
    ${mountain(30, 46, 70, 30, 'c-green2', false)}
    <path class="c-green o" d="M0 80V52c30-10 70-10 100 0v28z"/>
    <path class="c-pink o" d="M8 60V40l16-8 16 8v20z"/>${tower(40, 60, 8, 32, 'c-pink', 'pyr')}<path class="c-pink o" d="M48 64V54h40v10z"/>${[50, 58, 66, 74, 82].map((x) => `<path class="c-dark o" d="M${x} 64v-6a2.4 2.4 0 014.8 0v6z"/>`).join('')}
    <circle class="c-white o" cx="24" cy="44" r="3"/><path class="c-dark o" d="M20 60v-7a4 4 0 018 0v7z"/>
    ${table(12, 80, 40)}<path class="c-bread o" d="M18 71.6c0-4 6-6 14-6s14 2 14 6z"/><path class="l" d="M22 70c3-2 9-3 14-2 4 1 4 3 0 3s-8-1-10 0"/>${smoke(32, 64, 3.4)}`,
  // Spoleto: Rocca z wieżami na wzgórzu, Ponte delle Torri z łukami nad wąwozem, gołąb na rożnie nad brytfanną
  spoleto: `
    <path class="c-green2 o" d="M0 80V40c10-8 22-10 30-4v44zM70 36c10-4 20-2 30 4v40H70z"/><path class="c-green o" d="M30 80V60c12-6 28-6 40 0v20z"/>
    <path class="c-stone2 o" d="M2 40V28h24v12z"/>${tower(2, 28, 6, 10, 'c-stone2', 'flat')}${tower(20, 28, 6, 12, 'c-stone2', 'flat')}
    <path class="c-stone2 o" d="M26 40h48v4H26z"/>${[30, 40, 50, 60].map((x) => `<path class="c-stone2 o" d="M${x} 44h6v${x === 40 || x === 50 ? 22 : 16}h-6z"/>`).join('')}
    <path class="c-dark o" d="M72 80v-4h24v4z"/><g class="a-flame"><path class="c-fire o" d="M74 76c0-3 2-3 3-5 1 2 2 2 3 3 1-2 2-3 4-4 1 2 2 3 3 4 1-1 2-1 3-3 1 2 4 2 4 5z"/></g><path class="c-wood o" d="M70 70h28v1.2H70z"/><path class="c-brown o" d="M80 70c0-3 2-4 4-4s4 1 4 4z"/>
    <path class="c-copper o" d="M76 80h16v-2H76z"/>${smoke(84, 65, 3.2)}`,
  // Norcia: miasto w murach, norcineria z szynkami na belce i czarną truflą na ladzie
  norcia: `
    ${mountain(0, 46, 60, 26, 'c-rockg', false)}${mountain(40, 46, 60, 24, 'c-rockg', false)}
    <path class="c-green o" d="M0 80V46h100v34z"/>
    <path class="c-stone2 o" d="M0 58h100v4H0z"/>${house(6, 58, 12, 10, 'c-stone2', 'c-roof')}${tower(20, 58, 8, 22, 'c-stone', 'pyr')}${house(30, 58, 12, 12, 'c-cream', 'c-roof')}
    <path class="c-cream o" d="M50 80V50h46v30z"/><path class="c-red o" d="M48 52h50l-3-5H51z"/><path class="c-dark o" d="M54 80V56h38v24z"/>
    <path class="c-wood o" d="M56 58h34v1.2H56z"/>${[62, 72, 82].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.7}s">${ham(x, 59.2, 0.55)}</g>`).join('')}
    <path class="c-wood o" d="M54 76h38v4H54z"/><circle class="c-dark o" cx="68" cy="74.4" r="2.2"/><circle class="c-dark o" cx="76" cy="74.8" r="1.8"/>`,
  // Castelluccio: wieś na wzgórzu nad równiną kwitnącą makami, chabrami i stokrotkami, Monte Vettore na wschodzie
  castelluccio: `
    ${mountain(40, 44, 60, 40, 'c-rockg', true)}${mountain(0, 44, 50, 26, 'c-green2', false)}
    <path class="c-green o" d="M0 80V44h100v36z"/>
    <path class="c-green2 o" d="M10 56c6-12 14-16 20-16s14 4 20 16z"/>${house(18, 48, 8, 8, 'c-stone2', 'c-roof')}${house(26, 46, 8, 10, 'c-cream', 'c-roof')}${tower(34, 46, 5, 10, 'c-stone', 'pyr')}
    <path class="c-straw o" d="M0 62h40l-6 18H0z"/><path class="c-wheat o" d="M40 62h60v18H34z"/>
    ${['c-red', 'c-blue', 'c-white'].map((c, k) => `<g class="a-ripple" style="animation-delay:${-k * 1.3}s">${Array.from({ length: 10 }, (_, n) => n * 3 + k).map((i) => `<circle class="${c}" cx="${(i * 37) % 100}" cy="${64 + ((i * 13) % 15)}" r="1.4"/>`).join('')}</g>`).join('')}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.3} ${y + 0.8}l1.3-2.3 1.3 2.3z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'perugia', code: '10', name: 'Umbria',
  geo: GEO,
  bands: ['300', '500', '800', '1200', '1700'],
  vig: VIG,
  vigW: 22, ui: 0.85,
  spots: {
    trasimeno: { vig: 'trasimeno', off: [-24, -6] },
    assisi: { vig: 'assisi', off: [24, -10] },
    spoleto: { vig: 'spoleto', off: [24, 12] },
    norcia: { vig: 'norcia', off: [24, -22] },
    castelluccio: { vig: 'castelluccio', off: [31, 36] },
    forno: { stamp: [0, 16], short: 'Torcolo' },
    testo: { stamp: [0, 31], short: 'Torta al testo' },
    porchetta: { stamp: [0, 46], short: 'Porchetta' },
  },
  cityVig: 'perugia', cityOff: [-14, -24],
  areas: [],
  towns: { terni: 'Terni', foligno: 'Foligno', gubbio: 'Gubbio', orvieto: 'Orvieto', castello: 'Città di Castello' },
  outAreas: ['Toscana', 'Marche', 'Lazio'], seas: [],
  decor: peak('vettore', 'Monte Vettore 2476 m', 2, 0.9)
    + `<g color="#3b2a1c">${compass(-75, 70, 0.8)}</g>${scaleBar(40, 82, '#3b2a1c')}`,
  frame: [-93, -90, 96, 94],
  frames: ['perugine', 'deruta'].map((f) => `fm-crest fm-frame-ceri fm-frame-${f}`),
  // granica ze wszystkich stron: region nie ma wybrzeża
  borderBox: [-400, -400, 400, 400],
};
