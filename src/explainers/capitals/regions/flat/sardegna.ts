// Sardynia jako mapa z papieru (regions/flat): ustawienia regionu, przeniesione z index.ts, gdy doszła Kalabria
// (12 grudnia 2026). Z danych: wybrzeże i pasy wysokości z regions/data/sardegna.flat.json (z sardegna.relief.json,
// Tilezen Terrain Tiles, generator w prototypes/sardegna-2d-src/: gen.mjs, potem flat.mjs), punkty miejsc z plot-geo.ts,
// Cagliari z region-capitals.ts, treści miejsc z tagów planszy Cagliari (cities/cagliari.ts). Umowne: kolory arkuszy,
// rysunki, przesunięcia winiet od punktów, położenie ogniska pasterzy (obok Gavoi) i trzech pieczątek w zatoce Cagliari.
//
// Winiety w stylu dioramy (art.ts, VIG_DIO; B-013, docs/NAKLEJKI.md, zasada 9). Znak i produkt idą za tekstem miejsc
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
import { VIG, VIG_DIO, compass, scaleBar, boat, nuraghe, scenePastori } from './art';
import { sceneCabras } from './scenes/cabras';
import { sceneGavoi } from './scenes/gavoi';
import { sceneBarbagia } from './scenes/barbagia';
import { sceneOgliastra } from './scenes/ogliastra';
import { sceneGallura } from './scenes/gallura';
import { sceneMercato } from './scenes/mercato';
import { sceneTrattoria } from './scenes/trattoria';
import { scenePasticceria } from './scenes/pasticceria';
import type { FlatRegion } from './region';

export const SARDEGNA_FLAT_LEDE = 'All of Sardinia as a paper map, north at the top: the island is cut from stacked sheets, one for each band of height, and the pictures of the places are drawn much larger than they really are. Cagliari is on the southern coast. The places in the countryside stand where they really are; the shepherds’ fire and the three places inside Cagliari are placed by eye. Pick a place to open its big card.';
export const SARDEGNA_FLAT_ALT = 'Paper-cut map of Sardinia with north at the top and the sea around it. The island is cut from stacked sheets of coloured paper, one for each band of height, greener and darker towards the mountains in the centre and east. Paper stickers mark the food places: Cagliari’s walled hill and tower on the southern coast with three dish stamps in its gulf, a reed boat on the Cabras lagoon in the west, a bakery with stacks of flat bread near Nuoro, a stone hut with sheep and cheeses at Gavoi, a fire with a suckling pig on a turning spit beside it, a stone tower above the sea in Ogliastra and a granite farmhouse with cork oaks in Gallura.';

const M = GEO.marks as Record<string, number[]>;

export const SARDEGNA_FLAT: FlatRegion = {
  city: 'cagliari', code: '20', name: 'Sardegna',
  geo: GEO,
  bands: ['200', '450', '750', '1100'],
  vig: VIG,
  spots: {
    gallura: { vig: 'gallura', off: [2, -2] },
    barbagia: { vig: 'carasau', off: [11, -11], sub: 'Nuoro' },
    gavoi: { vig: 'gavoi', off: [-1, 8] },
    ogliastra: { vig: 'ogliastra', off: [13, 9], sub: 'Lanusei' },
    cabras: { vig: 'cabras', off: [-11, 0] },
    pastori: { vig: 'pastori', near: 'gavoi', off: [-35, -13] },
    mercato: { stamp: [-12, 14], short: 'Market' },
    trattoria: { stamp: [0, 19], short: 'Trattoria' },
    pasticceria: { stamp: [12, 14], short: 'Pastry shop' },
  },
  cityVig: 'castello', cityOff: [-2, -17],
  areas: ['Nurra', 'Logudoro', 'Anglona', 'Baronia', 'Planargia', 'Marmilla', 'Campidano', 'Sulcis', 'Iglesiente', 'Sarrabus', 'Trexenta'],
  towns: { sassari: 'Sassari', olbia: 'Olbia', oristano: 'Oristano', alghero: 'Alghero', iglesias: 'Iglesias' },
  townsLeft: ['olbia'],
  decor: `<g filter="url(#fm-stickC)">${nuraghe(M.barumini[0], M.barumini[1], 0.32)}</g>
  <g color="#fbf4e4">${compass(-96, 112, 1)}</g>${scaleBar(60, 136, '#fbf4e4')}
  <g filter="url(#fm-stickC)">${boat(-90, 70, 0.34)}</g>`,
  frame: [-92, -140, 88, 142],
  // własne sceny: ognisko pasterzy (art.ts), laguna Cabras i Gavoi (scenes/, sesja food-italy-35, 12 grudnia 2026);
  // Barbagia, Ogliastra, Gallura i trzy pieczątki w Cagliari (scenes/ z 90ca666, podpięte w B-067, 15 grudnia 2026),
  // które dotąd pokazywały winietę z mapy, a pieczątki winietę samego miasta
  scenes: {
    pastori: scenePastori, cabras: sceneCabras, gavoi: sceneGavoi,
    barbagia: sceneBarbagia, ogliastra: sceneOgliastra, gallura: sceneGallura,
    mercato: sceneMercato, trattoria: sceneTrattoria, pasticceria: scenePasticceria,
  },
  /** mapa na Canvas (?render=canvas, canvas.ts): te same ozdoby co w `decor` (nuraghe w Barumini, kompas, podziałka, łódź) */
  dio: {
    compass: [-96, 112], bar: [60, 136], boats: [[-90, 70]],
    props: [{ svg: nuraghe(M.barumini[0], M.barumini[1], 0.32), box: [M.barumini[0] - 6, M.barumini[1] - 6.5, 12, 7.5] }],
    // winiety w stylu dioramy (B-013); mapa SVG zostaje przy VIG, a duża karta ma własne sceny wszystkich miejsc (B-067)
    vig: VIG_DIO,
  },
  /** Znaczniki na scenach karty (punkt 7 listy ulepszeń, 12 grudnia 2026): tylko tam, gdzie na rysunku jest coś, na co
   *  da się wskazać; ognisko odczytane z siatki nałożonej na scenę, Cabras i Gavoi z kodu scen od food-italy-35
   *  (przesunięty element = nowy punkt). */
  hotspots: {
    pastori: { 'The pig': [110, 136], 'The salt': [225, 134], Flavours: [24, 178], 'Other ways': [206, 178] },
    cabras: { 'What it is': [252, 160], 'The lagoon': [62, 125], 'At the table': [299, 177] },
    gavoi: { 'The villages': [250, 95], 'The name': [154, 165], 'The cheese': [214, 177], History: [203, 143] },
  },
};
