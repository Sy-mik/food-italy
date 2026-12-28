// Friuli-Wenecja Julijska jako mapa z papieru (regions/flat), B-126 (D-049, D-050): pierwsza mapa tego regionu i domyślna
// plansza stolicy bez planszy 3×3 (cities/trieste.ts; ?board3x3 jej nie przywraca) oraz spód płynnego przybliżania mapy
// Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z tagu).
// Tagi i treści z B-125 (four-regions.ts, FRIULI_VENEZIA_GIULIA), punkty miejsc z `at` tamtego pliku (it.wikipedia i OSM, `atSrc`).
//
// Z danych: wybrzeże, laguna Marano i Grado (strefa ≤ 0,3 m w build.mjs), arkusze wysokości z regions/data/friuli.flat.json
// (scripts/flat-map/build.mjs), granica regionu z ISTAT, Udine i Gorycja z OpenStreetMap. Przerywana granica
// biegnie tylko po lądzie (Wenecja Euganejska, Austria, Słowenia), nie po wybrzeżu. Umowne: kolory, rysunki, przesunięcia
// naklejek, dwie pieczątki w Trieście. Rysunki idą za opisami tagów (`draw` w four-regions.ts to podpowiedź, nie fakt):
// miasteczko na wzgórzu i szynki z racicą na belce (San Daniele); wieś nad jeziorem, wędzarnia z dymem i talerz cjarsons
// (Sauris); płaskowyż z malgą, krowy pod ścianą Jôf di Montasio, kręgi sera i patelnia z frico (Montasio); wieś w dolinie
// nad rzeką i gubana w kształcie ślimaka (doliny Natisone); kamienny dom z paleniskiem i kulki pitiny w mące kukurydzianej
// (Val Tramontina). Ratusz nad nabrzeżem w winiecie stolicy nie jest z tagów (dodany, jak gondola w Wenecji).
import GEO from '../data/friuli.flat.json';
import { compass, scaleBar } from './art';
import { cow, fir, ham, house, mountain, ripples, sailboat, sea, smoke, table, tower, wheel } from './kit';
import { FRIULI_VENEZIA_GIULIA as P } from './four-regions';
import type { FlatRegion } from './region';

export const LEDE = 'All of Friuli-Venezia Giulia as a paper map, north at the top: the land cut from stacked sheets of paper, pale on the plain and along the Gulf of Trieste and darker up the Carnic and Julian Alps, with the Marano lagoon on the coast and the Veneto, Austria and Slovenia left as one pale sheet. The pictures of the places are drawn much larger than the places themselves.';
export const ALT = 'Paper-cut map of Friuli-Venezia Giulia with north at the top: the Alps dark in the north, the plain in the middle and south, the lagoon of Marano and Grado on the Adriatic coast and the Gulf of Trieste in the south-east; the Veneto, Austria and Slovenia are pale. Paper stickers mark the food places: Trieste on the harbour, San Daniele on a hill with hams, Sauris by its lake with a smokehouse, the Montasio plateau with cheese and frico, the Natisone valleys with a gubana cake and the Val Tramontina with a hearth of smoked pitina.';

const VIG: Record<string, string> = {
  // Triest: ratusz z wieżą zegarową nad nabrzeżem, żaglówka na zatoce
  trieste: `
    ${sea(58)}${ripples([[8, 70], [36, 74, 8], [72, 72]])}${sailboat(80, 66, 0.9, 1, 0)}
    <path class="c-stone o" d="M0 58h100v4H0z"/>
    <path class="c-cream o" d="M8 58V36h84v22z"/><path class="c-stone3 o" d="M6 36h88v-3H6z"/>
    ${[14, 22, 30, 62, 70, 78, 86].map((x) => `<path class="c-dark o" d="M${x} 58v-10a2.6 2.6 0 015.2 0v10z"/>`).join('')}
    ${tower(42, 58, 16, 46, 'c-cream', 'pyr', 'c-roof')}<path class="c-white o" d="M46 26h8v6h-8z"/><circle class="c-white o" cx="50" cy="22" r="0"/>`,
  // San Daniele: miasteczko na szczycie wzgórza z dzwonnicą, szynki z racicą wiszące na belce
  sandaniele: `
    <path class="c-green2 o" d="M0 80V52c20-24 60-24 100 0v28z"/>
    ${house(30, 48, 12, 10, 'c-cream', 'c-roof')}${house(44, 46, 12, 12, 'c-stone2', 'c-roof')}${tower(58, 46, 7, 22, 'c-pink', 'pyr')}${house(68, 50, 10, 9, 'c-cream', 'c-roof')}
    <path class="c-wood o" d="M6 78V50h1.6v28zM74 78V50h1.6v28zM6 50h70v1.6H6z"/>
    ${[18, 34, 50, 64].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.6}s"><path class="l" d="M${x} 51.6v2"/>${ham(x, 54, 0.7)}</g>`).join('')}`,
  // Sauris: wieś w górach nad sztucznym jeziorem, wędzarnia z dymem bukowym, talerz cjarsons z masłem
  sauris: `
    ${mountain(0, 42, 60, 36, 'c-rockg', true)}${mountain(46, 42, 54, 30, 'c-rock', false)}
    <path class="c-green o" d="M0 80V46c30-6 70-6 100 0v34z"/>
    <path class="c-water o" d="M0 58h40c8 0 10 4 6 8H0z"/>${ripples([[6, 62, 8], [24, 63, 8]])}
    ${fir(56, 60, 0.9)}${fir(66, 58, 0.8, 1)}${fir(88, 60, 0.9, 2)}
    <path class="c-wood o" d="M64 76V56h22v20z"/><path class="c-roof o" d="M60 57l15-9 15 9z"/><path class="c-dark o" d="M68 76V62h14v14z"/>${smoke(80, 46)}
    ${ham(72, 63, 0.4)}${ham(78, 63, 0.4)}
    <path class="c-white o" d="M8 80c0-6 8-8 18-8s18 2 18 8z"/>
    ${[14, 22, 30, 38].map((x) => `<path class="c-pasta o" d="M${x} 77c0-4 3-6 6-6s5 2 5 6z"/>`).join('')}<path class="c-honey o" d="M12 78h30v1.4H12z"/>`,
  // płaskowyż Montasio: malga i krowy pod skalną ścianą Jôf di Montasio, krąg sera i patelnia z frico
  montasio: `
    <path class="c-cliff2 o" d="M0 56l14-34 10 10 12-24 14 26 10-12 12 14 10-6 18 26z"/><path class="c-snow o" d="M36 8l4 8-3-2-3 2z"/>
    <path class="c-green o" d="M0 80V54c30-6 70-6 100 0v26z"/>
    ${house(8, 62, 16, 11, 'c-wood', 'c-roof')}${cow(36, 70, 0.8, 1, 0)}${cow(52, 74, 0.8, -1, -2)}
    ${wheel(66, 78, 12, 5)}${wheel(66, 72, 12, 5)}
    <path class="c-dark o" d="M80 78c0-3 4-4 8-4s8 1 8 4z"/><path class="c-cheese o" d="M81 76.6c0-2 3-3 7-3s7 1 7 3z"/><path class="l" d="M96 75l6-2"/>`,
  // doliny Natisone: wieś z kościołem w zielonej dolinie nad rzeką, gubana w kształcie ślimaka na stole
  natisone: `
    <path class="c-green2 o" d="M0 80V40c14-6 28-4 36 4l8 36z"/><path class="c-green o" d="M100 80V44c-12-6-26-4-34 4l-8 32z"/>
    <path class="c-water o" d="M44 80c4-12 8-20 6-34h4c2 14-2 22-6 34z"/>
    ${house(6, 58, 12, 10, 'c-cream', 'c-roof')}${tower(20, 58, 6, 16, 'c-stone2', 'pyr')}${house(72, 58, 12, 10, 'c-stone2', 'c-roof')}${fir(90, 58, 0.8)}
    ${table(54, 80, 44, 'c-white', 8)}
    <path class="c-bread o" d="M62 71c0-5 6-8 12-8s12 3 12 8c0 4-4 6-8 6-6 0-10-3-10-7 0-3 2-5 6-5 3 0 5 2 5 4"/><path class="l" d="M68 68c2-2 8-2 10 1M70 72c2 2 8 2 10 0"/>${smoke(74, 61, 3)}`,
  // Val Tramontina: kamienny dom w górskiej dolinie, palenisko z półką, kulki pitiny w mące kukurydzianej
  tramontina: `
    ${mountain(0, 44, 56, 34, 'c-rockg', false)}${mountain(46, 44, 54, 30, 'c-rock', false)}
    <path class="c-green o" d="M0 80V48c30-6 70-6 100 0v32z"/>
    <path class="c-stone2 o" d="M4 66V48h30v18z"/><path class="c-roof o" d="M0 49l19-10 19 10z"/><path class="c-dark o" d="M12 66V54h10v12z"/>${fir(44, 62, 0.8)}
    <path class="c-stone o" d="M56 80V44h40v36z"/><path class="c-dark o" d="M62 80V58h28v22z"/><path class="c-wood o" d="M60 62h32v2H60z"/>
    ${[66, 72, 78, 84].map((x) => `<circle class="c-wheat o" cx="${x}" cy="60" r="2.2"/>`).join('')}
    <path class="c-fire o" d="M68 80c0-6 3-8 6-8s6 2 6 8z"/><path class="c-flame a-flame" d="M71 80c0-4 1.5-6 3-6s3 2 3 6z"/>${smoke(74, 45, 3)}`,
};

const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'trieste', code: '06', name: 'Friuli-Venezia Giulia',
  geo: GEO,
  bands: ['60', '250', '700', '1300'],
  vig: VIG,
  vigW: 24, ui: 1,
  spots: {
    sandaniele: { vig: 'sandaniele', at: P.at.sandaniele, off: [-38, 14], name: 'San Daniele' },
    sauris: { vig: 'sauris', at: P.at.sauris, off: [-30, -14], name: 'Sauris' },
    montasio: { vig: 'montasio', at: P.at.montasio, off: [8, -26], name: 'Montasio' },
    natisone: { vig: 'natisone', at: P.at.natisone, off: [44, -14], name: 'Natisone valleys' },
    tramontina: { vig: 'tramontina', at: P.at.tramontina, off: [-50, -6], name: 'Val Tramontina' },
    osteria: { stamp: [-18, -8], short: 'Jota' },
    pasticceria: { stamp: [-18, 6], short: 'Presnitz' },
  },
  cityVig: 'trieste', cityOff: [-4, 20],
  areas: ['Carnia', 'Carso', 'Bassa Friulana'],
  towns: { udine: 'Udine', gorizia: 'Gorizia' },
  outAreas: ['Veneto', 'Austria', 'Slovenia'], seas: ['Mare Adriatico'],
  decor: `<g color="#3b2a1c">${compass(-98, 62, 1)}</g>${scaleBar(-112, 86, '#3b2a1c')}`,
  frame: [-130, -96, 110, 104],
  frames: ['nodo', 'rombi'].map((f) => `fm-crest fm-frame-aquila fm-frame-${f}`),
  // granica lądowa z Wenecją Euganejską, Austrią i Słowenią: bez wybrzeża i laguny
  borderClip: poly([[12.0, 45.9], [12.0, 47.0], [14.3, 47.0], [14.3, 45.55], [13.9, 45.55], [13.86, 45.62], [13.7, 45.8], [13.5, 45.9], [13.3, 45.9], [13.05, 45.85], [13.0, 45.85]]),
};
