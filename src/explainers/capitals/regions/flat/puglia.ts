// Apulia jako mapa z papieru (regions/flat), jak Sardynia i Kalabria: noc 12/13 grudnia 2026, Szymon poprosił o kolejne
// regiony jako alternatywę do obecnych widoków (wtedy tylko ?region na planszy Bari). Od B-103 (D-035) domyślna plansza Bari
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS
// w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z planszy). Tagi i treści z planszy Bari (cities/bari.ts),
// punkty miejsc z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/puglia.flat.json (scripts/flat-map/build.mjs: kafle Tilezen,
// granica ISTAT jako maska, jeziora Lesina i Varano z Natural Earth), miasta z OpenStreetMap.
// Umowne: kolory, rysunki, przesunięcia naklejek i pieczątki czterech miejsc Bari w morzu. Rysunki idą za opisami tagów:
// bazylika i mur nad morzem w Bari, masseria z mleczarnią, kadzią i krowami pod ośmiokątnym zamkiem w Andrii, kamienna
// piekarnia z piecem, drewnem i pszenicą w Altamurze, trulle z murkami i oliwkami na czerwonej ziemi oraz rzeźnik
// z fornello w Valle d’Itria, fasada kościoła z miodowego kamienia i kawiarnia w Lecce.
import GEO from '../data/puglia.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { boat, cow, dryWall, flatHouse, loaf, lonlat, olive, oven, ripples, sea, smoke, table, trullo, wheat } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Puglia as a paper map, north at the top: the long heel of Italy cut from stacked sheets of paper, darker where the land rises (the Gargano spur, the Monti Dauni and the Murge), with its neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are. Bari’s own places are four stamps in the Adriatic beside the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Puglia with north at the top, the Adriatic Sea to the north-east and the Ionian Sea to the south; Molise, Campania and Basilicata are pale. Darker sheets mark the Gargano, the Monti Dauni and the Murge; the lagoons of Lesina and Varano lie on the Gargano coast. Paper stickers mark the food places: Bari’s white basilica above its sea wall, with four dish stamps in the sea; a white masseria with a dairy, a steaming vat, burrate and cows under an eight-sided castle at Andria; a stone bakery with a wood oven, loaves, firewood and wheat at Altamura; trulli with grey cone roofs, dry-stone walls, olive trees on red earth and a butcher’s oven with upright spits in the Valle d’Itria; and a honey-coloured church front with a café table of pasticciotti at Lecce.';

/** burrata: biała sakiewka zawiązana u góry */
const burrata = (x: number, y: number) => `<path class="c-mozz o" d="M${x - 3} ${y}c-1-3 0-5 2-6l1-1.4 1 1.4c2 1 3 3 2 6z"/><path class="c-leaf o" d="M${x - 1.6} ${y - 7.2}l1.6-1 1.6 1-1.6.6z"/>`;
/** pasticciotto: owalne ciastko z kruchego ciasta */
const pasticciotto = (x: number, y: number) => `<ellipse class="c-ochre o" cx="${x}" cy="${y}" rx="3" ry="1.8"/><path class="c-honey o" d="M${x - 2.2} ${y - 0.6}c1-1.4 3.4-1.4 4.4 0-1.4.6-3 .6-4.4 0z"/>`;

const VIG: Record<string, string> = {
  // Bari: bazylika św. Mikołaja (biała fasada romańska z dwiema wieżami), mur nad morzem, łódka
  bari: `
    ${sea(60)}${ripples([[6, 68], [26, 74, 9], [72, 70], [86, 76]])}
    <path class="c-stone2 o" d="M14 80V58h74v22z"/><path class="l" d="M14 64h74M22 58v6M34 64v6M46 58v6M58 64v6M70 58v6M82 64v6"/>
    ${flatHouse(16, 58, 12, 12, 'c-honey')}${flatHouse(76, 58, 12, 14, 'c-lime')}
    <path class="c-lime o" d="M30 58V30h12v28zM60 58V30h12v28z"/><path class="c-lime o" d="M42 58V34l9-8 9 8v24z"/>
    <path class="c-stone o" d="M29 30h14v-2H29zM59 30h14v-2H59z"/><path class="l" d="M33 36v4M39 36v4M63 36v4M69 36v4M45 40h12"/>
    <circle class="c-stone2 o" cx="51" cy="38" r="3.4"/><path class="c-dark o" d="M47 58v-9a4 4 0 018 0v9z"/>
    ${boat(10, 72, 0.8, 1, 'c-blue', 'c-white', 0)}`,
  // Andria: biała masseria z mleczarnią otwartą na podwórze, kadź z parą, stół z burratami, krowy, Castel del Monte na wzgórzu
  andria: `
    <path class="c-green o" d="M0 50c14-8 30-12 44-12s34 6 56 14v28H0z"/>
    <path class="c-stone o" d="M36 40v-9l3-2 3 2v9zM46 40v-11h10v11z"/><path class="c-honey o" d="M39 40v-10h14v10z"/><path class="c-stone o" d="M44 40v-13h4v13z"/><path class="l" d="M39 34h14"/>
    <path class="c-wheat o" d="M0 80V64c20-4 44-6 60-4v20z"/>
    <path class="c-lime o" d="M50 72V50h40v22z"/><path class="c-stone2 o" d="M49 50h42v2H49z"/><path class="c-dark o" d="M56 72V60a5 5 0 0110 0v12z"/><path class="c-dark o" d="M76 58h4v4h-4z"/>
    <path class="c-copper o" d="M58 72v-6h6v6z"/>${smoke(61, 62, 1.8)}
    ${table(68, 80, 22)}${burrata(73, 70.4)}${burrata(79, 70.4)}${burrata(85, 70.4)}
    ${cow(16, 75.5, 0.85, 1, 0)}${cow(36, 76, 0.75, -1, -2.2)}`,
  // Altamura: kamienna piekarnia z piecem opalanym drewnem, bochny na deskach, stos drewna, pole pszenicy
  altamura: `
    <path class="c-wheat o" d="M0 80V56c20-6 40-6 56-2v26z"/>${wheat(4, 70, 30, 9, 0)}${wheat(10, 78, 34, 9, -1.4)}
    <path class="c-stone o" d="M48 72V44h44v28z"/><path class="c-stone2 o" d="M46 45l24-12 24 12z"/><path class="l" d="M48 52h44M48 60h44"/>
    ${oven(54, 72, 22, 14, 'c-stone2')}<path class="c-stone3 o" d="M80 44V30h5v14z"/>${smoke(82.5, 27)}
    <path class="c-wood o" d="M78 72h14v-1.4H78z"/>${loaf(81, 70.6, 5)}${loaf(87, 70.6, 5)}<path class="c-bread o" d="M80 66c0-3 2-5 4-5s4 2 4 5z"/>
    ${[0, 1, 2].map((r) => [0, 1, 2, 3].map((i) => `<circle class="c-wood o" cx="${36 + i * 3.2 + (r % 2) * 1.6}" cy="${77 - r * 2.8}" r="1.5"/>`).join('')).join('')}`,
  // Valle d’Itria: trulle, murki z kamienia, oliwki na czerwonej ziemi, piec w murze z pionowym rożnem i stoliki
  itria: `
    <path class="c-redearth o" d="M0 80V58c20-6 46-8 70-6 12 1 22 3 30 6v22z"/>
    ${olive(8, 64, 1, 0)}${olive(92, 62, 0.9, -1.4)}${trullo(30, 60, 1)}${trullo(46, 58, 0.85)}${trullo(62, 62, 1.1)}
    <path class="c-lime o" d="M24 60h44v2H24z"/>${dryWall(0, 74, 40, 3.6)}
    <path class="c-lime o" d="M66 76V60h22v16z"/><path class="c-dark o" d="M70 70v-5a3 3 0 016 0v5z"/><g class="a-flame"><path class="c-fire o" d="M71 70c0-2 1-3 2-4 1 1 2 2 2 4z"/></g>
    <path class="l" d="M80 70v-8"/>${[0, 1, 2].map((i) => `<circle class="c-pork o" cx="80" cy="${63.6 + i * 2.2}" r="1.3"/>`).join('')}${smoke(78, 58, 1.8)}
    ${table(48, 80, 14, 'c-white', 6)}${table(84, 80, 14, 'c-white', 6)}`,
  // Lecce: fasada kościoła z miodowego kamienia (barok), kawiarnia ze stolikiem i pasticciotti
  lecce: `
    <path class="c-stone o" d="M0 80V70h100v10z"/>
    <path class="c-honey o" d="M22 70V30h50v40z"/><path class="c-honey o" d="M30 30v-8l17-8 17 8v8z"/><path class="c-ochre o" d="M44 14h6v-4h-6z"/>
    <path class="c-ochre o" d="M24 70V34h4v36zM66 70V34h4v36zM34 70V34h3v36zM57 70V34h3v36z"/><path class="c-ochre o" d="M21 36h52v-3H21zM21 52h52v-2.4H21z"/>
    <circle class="c-ochre o" cx="47" cy="42" r="5"/><circle class="c-honey o" cx="47" cy="42" r="3"/><path class="l" d="M47 39v6M44 42h6"/>
    <path class="c-dark o" d="M42 70V60a5 5 0 0110 0v10z"/><path class="l" d="M30 26q17-6 34 0"/>
    <path class="c-white o" d="M76 70V52h22v18z"/><path class="c-glass o" d="M79 66v-8h7v8z"/>
    <path class="c-red o" d="M74 52h26l-2 5H76z"/><path class="c-white o" d="M79 52h4l-.4 5h-3.4zM88 52h4l.4 5h-4z"/>
    ${table(4, 80, 16, 'c-white', 7)}${pasticciotto(8, 72)}${pasticciotto(15, 72)}<path class="c-white o" d="M11 71.6h2.4v-2.4H11z"/>${smoke(12, 67, 4.2)}`,
};

const { poly } = lonlat(GEO.center);

export const REGION: FlatRegion = {
  city: 'bari', code: '16', name: 'Puglia',
  geo: GEO,
  bands: ['100', '250', '400', '600', '850'],
  vig: VIG,
  vigW: 30, ui: 1.25,
  spots: {
    andria: { vig: 'andria', off: [-30, -12] },
    altamura: { vig: 'altamura', off: [-34, 30] },
    itria: { vig: 'itria', off: [16, 26], name: 'Valle d’Itria' },
    lecce: { vig: 'lecce', off: [22, -26] },
    orecchiette: { stamp: [30, -10], short: 'Orecchiette' },
    panificio: { stamp: [50, -2], short: 'Bakery' },
    friggitoria: { stamp: [70, 6], short: 'Fry shop' },
    trattoria: { stamp: [90, 14], short: 'Trattoria' },
  },
  cityVig: 'bari', cityOff: [6, -30],
  areas: ['Gargano', 'Tavoliere', 'Monti Dauni', 'Murge', 'Salento'],
  towns: { foggia: 'Foggia', barletta: 'Barletta', taranto: 'Taranto', brindisi: 'Brindisi', matera: 'Matera' },
  townsLeft: ['matera', 'taranto'],
  outAreas: ['Molise', 'Campania', 'Basilicata'], seas: ['Mare Adriatico', 'Mar Ionio'],
  decor: `<g color="#fbf4e4">${compass(150, -120, 1.25)}</g>${scaleBar(120, 140, '#fbf4e4')}<g filter="url(#fm-stickC)">${mapBoat(40, -90, 0.4)}${mapBoat(150, 60, 0.36)}</g>`,
  frame: [-170, -150, 185, 150],
  frames: ['luminarie', 'grottaglie'].map((f) => `fm-crest fm-frame-pumo fm-frame-${f}`),
  // granica lądowa z Molise, Kampanią i Basilicatą: od ujścia Fortore przez Monti Dauni i Murge do ujścia Bradano
  borderClip: poly([[14.7, 42.1], [15.22, 41.98], [15.35, 41.8], [15.7, 41.25], [16.2, 41.0], [16.45, 40.8], [16.8, 40.6], [16.95, 40.48], [16.9, 40.3], [16.5, 40.3], [15.5, 40.7], [14.7, 41.0]]),
};
