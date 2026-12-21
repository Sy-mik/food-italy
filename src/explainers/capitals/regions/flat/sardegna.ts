// Sardynia jako mapa z papieru (regions/flat): ustawienia regionu, przeniesione z index.ts, gdy doszła Kalabria
// (12 grudnia 2026). Z danych: wybrzeże i pasy wysokości z regions/data/sardegna.flat.json (z sardegna.relief.json,
// Tilezen Terrain Tiles, generator w prototypes/sardegna-2d-src/: gen.mjs, potem flat.mjs), punkty miejsc z plot-geo.ts,
// Cagliari z region-capitals.ts, treści miejsc z tagów planszy Cagliari (cities/cagliari.ts). Umowne: kolory arkuszy,
// rysunki, przesunięcia winiet od punktów, położenie ogniska pasterzy (obok Gavoi) i trzech pieczątek w zatoce Cagliari.
// Sceny i znaczniki dużej karty oraz ozdoby mapy na Canvas są w sardegna-board.ts (SARDEGNA_FLAT dla planszy), od B-091.
//
// Winiety w stylu dioramy (art-dio.ts, VIG_DIO; B-013, docs/NAKLEJKI.md, zasada 9). Znak i produkt idą za tekstem miejsc
// w cities/cagliari.ts: stosy pane carasau w piekarni, chata pasterza, owce sarda i krążki fiore sardo w Gavoi, prosię na
// rożnie przy ogniu i krzak mirtu, łowisko w lagunie Cabras i bottarga, culurgiones w Ogliastrze, stazzo wśród granitu
// i dębów korkowych oraz zuppa gallurese na weselnym stole w Gallurze. Spoza tekstu (umowne, scenografia):
//  - Cagliari: wzgórze Castello z murami i łukami, smukła wieża z flagą (w duchu wież Castello, bez wiernego kształtu),
//    kopuła, palma i dom przy morzu;
//  - Cabras: łódź z sitowia (fassone) z rybakiem na tyczce, chata rybaków z trzciny, skacząca cefal;
//  - Barbagia: piec z kopułą, ogień i dym, kobieta z łopatą przy piecu, wzgórze z kapliczką;
//  - Gavoi: kamienna chata ze stożkowym dachem (pinnetta) i dymem, wzgórze z dębami;
//  - ognisko pasterzy: kamienie i polana, rożen na dwóch słupach, pasterz z kijem, owca;
//  - Ogliastra: wapienny „tacco” w warstwach i czerwone porfirowe skały nad morzem (jak przy Arbatax), drzewo;
//  - Gallura: komin z dymem, forma z zapieczoną zupą na drewnianym stole.
import GEO from '../data/sardegna.flat.json';
import { VIG, compass, scaleBar, boat, nuraghe, fishBoat, tonnara } from './art';
import type { FlatRegion } from './region';

export const SARDEGNA_FLAT_LEDE = 'All of Sardinia as a paper map, north at the top: the island is cut from stacked sheets, one for each band of height, and the pictures of the places are drawn much larger than they really are. Cagliari is on the southern coast. The places in the countryside stand where they really are; the shepherds’ fire and the three places inside Cagliari are placed by eye. Pick a place to open its big card.';
export const SARDEGNA_FLAT_ALT = 'Paper-cut map of Sardinia with north at the top and the sea around it. The island is cut from stacked sheets of coloured paper, one for each band of height, greener and darker towards the mountains in the centre and east. Small paper figures mark the food places: Cagliari’s walled hill and tower on the southern coast with three dish stamps in its gulf, a reed boat on the Cabras lagoon in the west, a bakery with stacks of flat bread near Nuoro, a stone hut with sheep and cheeses at Gavoi, a fire with a suckling pig on a turning spit beside it, a flat-topped limestone hill and red rocks above the sea in Ogliastra and a granite farmhouse with cork oaks in Gallura.';

const M = GEO.marks as Record<string, number[]>;

/** Ozdoby pustego morza z kuchni regionu (B-183), bez podpisów, blade jak nuraghe. Wspólne dla SVG (decor) i Canvas
 *  (dio.props w sardegna-board.ts, SEA_PROPS). Położenia umowne, blisko miejsc, które rysunek ma przypominać, współrzędne: lon/lat
 *  przeliczone jak punkty miejsc (x = (lon − 9,03)·85, y = (40,09 − lat)·111 km):
 *  - tonnara na północny zachód od San Pietro / Carloforte (Sulcis; położenie umowne, ok. 12 km od wyspy): tonnara
 *    Carloforte działa od założenia miasta w 1738, https://girotonno.it/torna-il-girotonno-dal-30-maggio-al-2-giugno/ ;
 *    szczątki dużej tonnary stoją na Isola Piana, https://en.wikipedia.org/wiki/San_Pietro_Island (bez przypisu na stronie,
 *    dlatego tylko jako zgodność z pierwszym; rysunek nie stoi w miejscu tych szczątków);
 *  - łodzie w zatoce Oristano przy Cabras: laguna Cabras leży w północnej części zatoki Oristano, łowią w niej
 *    spółdzielnie rybaków (ok. 130 rybaków w dziesięciu), głównie cefale na bottargę (Presidio Slow Food),
 *    https://slowfish.slowfood.it/bottarga-muggine-cabras/ i https://www.slowfood.it/comunicati-stampa/da-cabras-oristano-un-nuovo-presidio-slow-food-tutela-la-bottarga-di-muggine-e-la-pesca-tradizionale-nello-stagno-di-cabras/ ;
 *  - łodzie w zatoce Cagliari: port Cagliari ma wśród funkcji „pesca”, https://it.wikipedia.org/wiki/Porto_di_Cagliari (infobox;
 *    tylko to jest potwierdzone, liczba i miejsce łodzi są umowne); targ ryb San Benedetto jest w tekście miejsca (cities/cagliari.ts). */
const seaBoat = (x: number, y: number, k: number, f = 1) => ({ svg: fishBoat(x, y, k, f), box: [x - 24 * k - 1, y - 10 * k - 1, 48 * k + 2, 15 * k + 2] });
export const SEA_PROPS = [
  { svg: tonnara(-71, 88, 0.42), box: [-89, 83, 32, 10] },
  seaBoat(-78, 22, 0.5), seaBoat(-75, 41, 0.46, -1), seaBoat(30, 133, 0.5), seaBoat(35, 125, 0.4, -1),
];
const SEA_DECOR = SEA_PROPS.map((p) => p.svg).join('');

/** Sama mapa SVG: bez scen i znaczników dużej karty i bez ozdób mapy na Canvas (sardegna-board.ts), bo pilot ?seamless
 *  (src/map/seamless.ts) bierze stąd tylko geometrię, miejsca i winiety (B-091). Plansza: SARDEGNA_FLAT. */
export const SARDEGNA_MAP: FlatRegion = {
  city: 'cagliari', code: '20', name: 'Sardegna',
  geo: GEO,
  bands: ['200', '450', '750', '1100'],
  vig: VIG,
  spots: {
    gallura: { vig: 'gallura', off: [2, -2] },
    barbagia: { vig: 'carasau', off: [17, -11], sub: 'Nuoro' },
    gavoi: { vig: 'gavoi', off: [-1, 8] },
    ogliastra: { vig: 'ogliastra', off: [-7, 9], sub: 'Lanusei' },
    cabras: { vig: 'cabras', off: [-11, 0] },
    // nazwa taka jak pierwsza część tagu (cities/cagliari.ts): bez niej naklejka pilota nie zna nazwy miejsca (B-087)
    pastori: { vig: 'pastori', near: 'gavoi', off: [-35, -13], name: 'Shepherds’ fire' },
    mercato: { stamp: [-27, 14], short: 'Market' },
    trattoria: { stamp: [0, 25], short: 'Trattoria' },
    pasticceria: { stamp: [27, 14], short: 'Pastry shop' },
  },
  stampCards: true,
  cityVig: 'castello', cityOff: [-2, -17],
  areas: ['Nurra', 'Logudoro', 'Anglona', 'Baronia', 'Planargia', 'Marmilla', 'Campidano', 'Sulcis', 'Iglesiente', 'Sarrabus', 'Trexenta'],
  towns: { sassari: 'Sassari', olbia: 'Olbia', oristano: 'Oristano', alghero: 'Alghero', iglesias: 'Iglesias' },
  townsLeft: ['olbia'],
  // nuraghe w Marmilli to tylko ozdoba: bez białego brzegu naklejki i blada, żeby nie wyglądała na miejsce do kliknięcia
  decor: `<g opacity=".5" pointer-events="none">${nuraghe(M.barumini[0], M.barumini[1], 0.32)}</g>
  <g color="#fbf4e4">${compass(-79, 112, 1)}</g>${scaleBar(48, 136, '#fbf4e4')}
  <g filter="url(#fm-stickC)">${boat(-90, 70, 0.34)}</g>
  <g opacity=".5" pointer-events="none">${SEA_DECOR}</g>`,
  frame: [-92, -140, 88, 142],
};
