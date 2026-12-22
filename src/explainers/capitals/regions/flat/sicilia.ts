// Sycylia jako mapa z papieru (regions/flat), B-124 (D-049, D-050): domyślna plansza Palermo i spód płynnego przybliżania
// mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Pixel-art (regions/sicilia-2d.ts) zostaje za flagą ?pixel, plansza 3×3 pod ?board3x3.
// Tagi i treści z planszy Palermo (cities/palermo.ts), punkty z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/sicilia.flat.json (scripts/flat-map/build.mjs: Tilezen Terrain
// Tiles, granice ISTAT z openpolis/geojson-italy CC BY), miasta i Etna z OpenStreetMap (ODbL). W kadrze są Wyspy Liparyjskie,
// Ustica, Egady i Pantelleria; Wyspy Pelagie (Lampedusa, Linosa, Lampione) leżą poza nim (`keep` w regions.mjs). Czubek
// Kalabrii to blady arkusz. Umowne: kolory, rysunki, przesunięcia naklejek i rząd pięciu pieczątek miejsc Palermo na morzu
// na wschód od miasta (miejsca w samym Palermo nie mają własnych punktów). Winiety miejsc: sicilia-vig.ts.
import GEO from '../data/sicilia.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { VIG } from './sicilia-vig';
import type { FlatRegion } from './region';

export const LEDE = 'All of Sicily as a paper map, north at the top: the island is cut from stacked sheets of paper, pale on the coast and darker up the Peloritani, the Nebrodi and the Madonie to Etna, with the Aeolian Islands in the north-east and the tip of Calabria left as one pale sheet. The pictures of the places are drawn much larger than they really are, and the five places inside Palermo are stamps in the sea east of the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Sicily with north at the top: the Madonie, the Nebrodi and the Peloritani are dark green in the north, Etna rises on the east coast and the Iblei plateau fills the south-east; the Aeolian Islands lie off the north-east coast and the tip of Calabria is pale beyond the Strait of Messina. Paper stickers mark the food places: Palermo as the church of San Cataldo with three arancine for domes, and five dish stamps in the sea; the black lava elephant of Catania with an aubergine on its back; a mountain of lemon granita in a glass with a man and his shovel on top at Acireale; a heap of couscous under roof tiles beside a windmill at Trapani; Etna as a pistachio splitting open at Bronte; the setting sun as the head of a cask pouring wine into the sea at Marsala; an olive branch over a ruined temple at Castelvetrano; an open tin of tuna as a bay with rock stacks and a boat at Scopello; two caper buds as the twin volcanoes of Salina; the yellow bathing house of Mondello on octopus legs; the town of Modica rising from a bar of chocolate; and two blocks of Ragusano cheese hanging over a cow at Ragusa.';

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'palermo', code: '19', name: 'Sicilia',
  geo: GEO,
  bands: ['150', '400', '800', '1300', '2200'],
  vig: VIG,
  vigW: 34, ui: 1.4,
  spots: {
    catania: { vig: 'catania', off: [66, 26], name: 'Catania' },
    granita: { vig: 'granita', off: [60, -14], name: 'Acireale' },
    trapani: { vig: 'trapani', off: [-40, -4], name: 'Trapani' },
    bronte: { vig: 'bronte', off: [-4, -36], name: 'Bronte' },
    marsala: { vig: 'marsala', off: [-34, 14], name: 'Marsala' },
    belice: { vig: 'belice', off: [4, 34], name: 'Castelvetrano' },
    tonnara: { vig: 'tonnara', off: [-30, -34], name: 'Scopello' },
    eolie: { vig: 'eolie', off: [14, -32], name: 'Salina' },
    mondello: { vig: 'mondello', off: [-30, -44], name: 'Mondello' },
    modica: { vig: 'modica', off: [40, 24], name: 'Modica' },
    ragusano: { vig: 'ragusano', off: [-32, 30], name: 'Ragusa' },
    ballaro: { stamp: [34, -26], short: 'Ballarò' },
    meusa: { stamp: [54, -26], short: 'Meusa' },
    friggitoria: { stamp: [74, -26], short: 'Friggitoria' },
    cala: { stamp: [94, -26], short: 'La Cala' },
    pasticceria: { stamp: [114, -26], short: 'Pasticceria' },
  },
  cityVig: 'palermo', cityOff: [4, -46],
  // lupa starego miasta na morzu nad Palermo; miejsce na nią na mapie kraju robi FOCUS_FRAME w src/main.ts
  inset: {
    off: [-6, -101], r: 48, center: [13.3620, 38.1163], span: 1.05, title: 'Palermo · centro',
    // punkty z OpenStreetMap, lekko rozsunięte. Kiosk z meusą i friggitoria nie mają w opisie adresu: stoją tam, gdzie to
    // danie sprzedają (Antica Focacceria San Francesco, targ Capo)
    at: {
      ballaro: [13.3598, 38.1109], // Piazza Ballarò
      meusa: [13.3678, 38.1158], // przy San Francesco
      friggitoria: [13.3545, 38.1190], // Mercato del Capo
      cala: [13.3662, 38.1192], // nabrzeże La Cala
      pasticceria: [13.3626, 38.1147], // Piazza Bellini
    },
    sea: [[13.3694, 38.1300], [13.3693, 38.1233], [13.3689, 38.1223], [13.3680, 38.1213], [13.3671, 38.1203], [13.3669, 38.1198], [13.3674, 38.1191], [13.3683, 38.1191], [13.3693, 38.1201],
      [13.3713, 38.1206], [13.3741, 38.1190], [13.3761, 38.1172], [13.3775, 38.1158], [13.3900, 38.1158], [13.3900, 38.1300]],
    // Cassaro (Porta Nuova – Porta Felice) i Via Maqueda, przecięte na Quattro Canti
    streets: [[[13.3527, 38.1121], [13.3614, 38.1157], [13.3713, 38.1196]], [[13.3575, 38.1199], [13.3614, 38.1157], [13.3660, 38.1106]]],
    labels: [['IL CAPO', 13.3560, 38.1152], ['VUCCIRIA', 13.3622, 38.1206], ['ALBERGHERIA', 13.3560, 38.1130], ['KALSA', 13.3692, 38.1118]],
  },
  areas: ['Madonie', 'Nebrodi', 'Iblei', 'Peloritani'],
  towns: { messina: 'Messina', siracusa: 'Siracusa', agrigento: 'Agrigento', enna: 'Enna', caltanissetta: 'Caltanissetta' },
  outAreas: ['Calabria'], seas: ['Mar Tirreno', 'Mar Ionio', 'Canale di Sicilia'],
  decor: peak('etna', 'Etna', 2.4, 1.2)
    + `<g color="#3b2a1c">${compass(-186, 58, 1.2)}</g>${scaleBar(40, 150, '#3b2a1c')}<g filter="url(#fm-stickC)">${mapBoat(150, 100, 0.4)}${mapBoat(26, 112, 0.36)}</g>`,
  titleAt: [22, -150], // nad Liparami: na telefonie róg kadru jest ucięty
  frames: ['fm-frame-maiolica', 'fm-frame-maiolica fm-frame-lemon'],
  frame: [-205, -216, 215, 165],
};
