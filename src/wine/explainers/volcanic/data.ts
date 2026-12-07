// Plansza „Volcanic wines” (PLAN-WINA krok 10, pomysł 4). Wino jest na planszy tylko wtedy, gdy jego urzędowa
// specyfikacja (disciplinare, art. 9 „Legame con l'ambiente geografico”, katalog MASAF/CREA catalogoviti) albo, w jednym
// przypadku, artykuł it.wikipedia mówi wprost o glebie lub skale wulkanicznej w strefie. Sprawdzone 7 grudnia 2026.
// Zasady: bez dopasowania po słowie „tufo” (w Apulii i Materze to wapień, a Tufo to nazwa miejscowości), bez zdań
// o smaku, bez malowanych obszarów gleb (nie mamy geometrii ze źródła): znacznik stoi w punkcie wulkanu albo miejscowości.
// Współrzędne znaczników: pole współrzędnych artykułu it.wikipedia podanego w `at.src`.

const DISC = (q: number) => `http://catalogoviti.politicheagricole.it/scheda_denom.php?t=dsc&q=${q}`;
const WIKI = (t: string) => `https://it.wikipedia.org/wiki/${t}`;

/** Jak specyfikacja opisuje strefę: cała na gruncie wulkanicznym, „prevalentemente”, albo tylko część. */
export type Share = 'all' | 'mostly' | 'partly';
export const SHARE_LABEL: Record<Share, string> = { all: 'Volcanic ground', mostly: 'Mostly volcanic', partly: 'Partly volcanic' };

export interface VWine {
  id: string;
  share: Share;
  /** Jedno zdanie po angielsku, streszczenie tego, co mówi źródło. */
  note: string;
  src: string;
}

export interface District {
  id: string;
  /** Krótka nazwa na mapie i w przyciskach. */
  name: string;
  title: string;
  /** Rodzaj, słowami źródła (aktywny, wygasły…). */
  kind: string;
  /** Rysunek znacznika: dym tylko tam, gdzie źródło mówi o czynnym wulkanie. */
  active?: boolean;
  /** Region na mapie strony (kod ISTAT), do podpisu. */
  region: string;
  /** [lon, lat] i artykuł, z którego pochodzą. */
  at: { lonlat: [number, number]; of: string; src: string };
  /** Przesunięcie podpisu na mapie (układ, nie dane). */
  label: { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' };
  facts: string[];
  factsSrc: string[];
  wines: VWine[];
  /** Oznaczenia z tego obszaru, których nie ma jeszcze w data/wines (znacznik przerywany). */
  notYet?: string[];
}

const SACCO = 'In the upper Sacco valley: Quaternary volcanic rocks (scoria, pumice and ash from the Vulcano Laziale) lie over limestone, marl, clay and sandstone.';
const LAZIALE = 'The soils of the Alban Hills and their foothills come from the eruptions of the Vulcano Laziale: mostly ash and lapilli, in thick layers.';

export const DISTRICTS: District[] = [
  {
    id: 'lessini', name: 'Soave and Lessini', title: 'Lessini hills, Soave and Gambellara', kind: 'Ancient volcanic rock', region: '05',
    at: { lonlat: [11.24594, 45.41955], of: 'Soave', src: WIKI('Soave') }, label: { dx: -3, dy: -11, anchor: 'end' },
    facts: [
      'On the hillsides of the Val d’Alpone and the Val di Chiampo, as far as the Agno valley, basic volcanic rocks prevail. The volcanic activity here is ancient.',
      'At Soave most soils sit on decomposed basalt: dark, clayey loam that drains well but holds water for the vine through the year.',
      'At Gambellara the hills form two amphitheatres of volcanic origin; the Parco San Marco is known for its basalt columns.',
    ],
    factsSrc: [DISC(2203), DISC(2277), DISC(2141)],
    wines: [
      { id: 'soave', share: 'mostly', note: 'Soils mainly of volcanic origin, with outcrops of basalt and limestone; the rules set them apart from nearby Bardolino and Valpolicella.', src: DISC(2277) },
      { id: 'soave-superiore', share: 'mostly', note: 'In most cases the soils lie on decomposed basalt rock.', src: DISC(1063) },
      { id: 'recioto-di-soave', share: 'mostly', note: 'Soils mainly of volcanic origin; the basaltic tuff of the hills is described as ideal ground for Garganega.', src: DISC(1056) },
      { id: 'gambellara', share: 'mostly', note: 'The hills are dominated by ground of volcanic origin, with far less limestone on the tops; in places the basalt bedrock stops the roots.', src: DISC(2141) },
      { id: 'recioto-di-gambellara', share: 'mostly', note: 'Same hills as Gambellara: ground of volcanic origin, with basalt bedrock that roots cannot pass in places.', src: DISC(1055) },
      { id: 'lessini-durello', share: 'mostly', note: 'Basic volcanic rocks prevail on the vineyard hillsides; soils have a basalt skeleton that grows with depth.', src: DISC(2167) },
      { id: 'monti-lessini', share: 'mostly', note: 'Basic volcanic rocks prevail on the hillsides of the Val d’Alpone and Val di Chiampo.', src: DISC(2203) },
    ],
  },
  {
    id: 'euganei', name: 'Colli Euganei', title: 'Euganean Hills', kind: 'Hills of volcanic origin', region: '05',
    at: { lonlat: [11.689299, 45.313428], of: 'Monte Venda', src: WIKI('Monte_Venda') }, label: { dx: 8, dy: 5, anchor: 'start' },
    facts: ['Cone-shaped hills of volcanic origin that rise in a group from the Po plain, inside a regional park of almost 19,000 ha.'],
    factsSrc: [WIKI('Colli_Euganei_(vino)')],
    wines: [
      { id: 'colli-euganei', share: 'all', note: 'The wine’s article describes the Euganean Hills as hills of volcanic origin.', src: WIKI('Colli_Euganei_(vino)') },
    ],
  },
  {
    id: 'pitigliano', name: 'Pitigliano', title: 'Pitigliano and Sorano', kind: 'Tuff plateau', region: '09',
    at: { lonlat: [11.668333, 42.634444], of: 'Pitigliano', src: WIKI('Pitigliano') }, label: { dx: -8, dy: -3, anchor: 'end' },
    facts: [
      'Around Pitigliano and Sorano lie wide plateaus where tuff from past eruptions is so dominant that it shapes the look of the landscape.',
      'West of the river Fiora the ground changes to marl.',
    ],
    factsSrc: [DISC(2029), DISC(2278)],
    wines: [
      { id: 'bianco-di-pitigliano', share: 'mostly', note: 'Ground mainly on effusive and volcaniclastic rocks; marl west of the river Fiora.', src: DISC(2029) },
      { id: 'sovana', share: 'mostly', note: 'Almost all volcanic tuff around Pitigliano and Sorano, cut by deep gorges; marl west of the river Fiora.', src: DISC(2278) },
    ],
  },
  {
    id: 'vulsini', name: 'Lake Bolsena', title: 'Vulsini district, Lake Bolsena', kind: 'Volcanic district', region: '12',
    at: { lonlat: [12.03694444, 42.54027778], of: 'Montefiascone', src: WIKI('Montefiascone') }, label: { dx: 9, dy: 3, anchor: 'start' },
    facts: [
      'Volcanic activity began about 800,000 years ago with lava flows and scoria cones.',
      'A series of explosions made the caldera sink, leaving the wide basin that Lake Bolsena fills.',
      'The rocks of this complex are particularly rich in potassium.',
    ],
    factsSrc: [DISC(2122), DISC(2006)],
    wines: [
      { id: 'est-est-est-di-montefiascone', share: 'all', note: 'On the slopes of the Vulsini volcanic district; the soils are of volcanic origin, with the grey tuff called “di Montefiascone” to the east and south.', src: DISC(2122) },
      { id: 'aleatico-di-gradoli', share: 'all', note: 'On the northern slopes of the Vulsini district, above the lake; the soils are of volcanic origin.', src: DISC(2006) },
      { id: 'orvieto', share: 'partly', note: 'About fifteen rock formations in the zone: clays, and lava flows and layered tuff from the Vulsini volcanoes around Porano, Bardano and Sugano.', src: DISC(2222) },
      { id: 'rosso-orvietano', share: 'partly', note: 'Volcanic formations (lava flows, tuff) from the Vulsini volcanoes are one of the groups of rocks in the zone.', src: DISC(2252) },
    ],
  },
  {
    id: 'laziale', name: 'Alban Hills', title: 'Vulcano Laziale, the Alban Hills', kind: 'Volcano, last eruptions 29,000 to 25,000 years ago', region: '12',
    at: { lonlat: [12.7, 41.73], of: 'Colli Albani', src: WIKI('Colli_Albani') }, label: { dx: -9, dy: 10, anchor: 'end' },
    facts: [
      'Activity began about 600,000 years ago and built a central cone more than 2,000 m high, until the magma chamber collapsed into a caldera.',
      'Later explosions on the western side opened many craters. The oldest are filled in and farmed; the youngest hold the deep lakes of Albano and Nemi.',
      'The last eruptions were between 29,000 and 25,000 years ago.',
    ],
    factsSrc: [DISC(2129)],
    wines: [
      { id: 'frascati', share: 'all', note: 'Only vineyards on volcanic soils that are permeable and dry, but not arid, are allowed.', src: DISC(2129) },
      { id: 'frascati-superiore', share: 'all', note: 'Only vineyards on volcanic soils that are permeable and dry, but not arid, are allowed.', src: DISC(1038) },
      { id: 'cannellino-di-frascati', share: 'all', note: 'Only vineyards on volcanic soils that are permeable and dry, but not arid, are allowed.', src: DISC(1014) },
      { id: 'marino', share: 'all', note: 'The north-western slopes of the Alban Hills, at the foot of the Vulcano Laziale.', src: DISC(2182) },
      { id: 'colli-albani', share: 'all', note: LAZIALE, src: DISC(2072) },
      { id: 'colli-lanuvini', share: 'all', note: LAZIALE, src: DISC(2087) },
      { id: 'velletri', share: 'all', note: LAZIALE, src: DISC(2318) },
      { id: 'montecompatri', share: 'all', note: LAZIALE, src: DISC(2196) },
      { id: 'castelli-romani', share: 'partly', note: 'The soil is made largely of Mesozoic limestone and of volcanic material from the Quaternary eruptions of the Vulcano Laziale.', src: DISC(2061) },
      { id: 'zagarolo', share: 'partly', note: SACCO, src: DISC(2336) },
      { id: 'genazzano', share: 'partly', note: SACCO, src: DISC(2144) },
      { id: 'cesanese-di-olevano-romano', share: 'partly', note: SACCO, src: DISC(2066) },
    ],
  },
  {
    id: 'napoli', name: 'Bay of Naples', title: 'Campi Flegrei, Vesuvius and Ischia', kind: 'Volcanoes around Naples', region: '15',
    at: { lonlat: [14.139043, 40.827681], of: 'Campi Flegrei', src: WIKI('Campi_Flegrei') }, label: { dx: -9, dy: 9, anchor: 'end' },
    facts: [
      'Campi Flegrei, west of Naples, is a caldera in which more than sixty eruptive centres have been active in the last 39,000 years.',
      'On Vesuvius the vineyards run from the lowest slopes up to two thirds of the mountain’s height.',
      'Ischia is the peak of Monte Epomeo (788 m), the last part of a sunken volcano still above the sea; its last eruption was in 1301.',
    ],
    factsSrc: [DISC(2045), DISC(2325), DISC(2157)],
    wines: [],
    notYet: ['Campi Flegrei DOC', 'Vesuvio DOC', 'Ischia DOC'],
  },
  {
    id: 'irpinia', name: 'Irpinia', title: 'Irpinia, the hills of Avellino', kind: 'Volcanic ash and pumice in parts of the zones', region: '15',
    at: { lonlat: [14.81784, 41.01262], of: 'Tufo', src: WIKI('Tufo_(Italia)') }, label: { dx: 0, dy: -11, anchor: 'middle' },
    facts: [
      'In parts of these zones, ochre ash and layers of pumice from the “second Phlegraean period” lie over older clays, sandstones and conglomerates.',
      'The rules also name the Campanian Ignimbrite, the rock of an eruption tied to the collapse of the Campi Flegrei caldera.',
    ],
    factsSrc: [DISC(1042), DISC(2045)],
    wines: [
      { id: 'greco-di-tufo', share: 'partly', note: 'In the southern part (Tufo, Altavilla Irpina, Prata di Principato Ultra) the ground is ochre ash and pumice; the north is sandstone, marl and clay.', src: DISC(1042) },
      { id: 'fiano-di-avellino', share: 'partly', note: 'The wide central belt, from Grottolella to Aiello del Sabato, lies on the same ochre ash and pumice.', src: DISC(1036) },
      { id: 'taurasi', share: 'partly', note: 'Mostly clays, conglomerates and sandstones; around Taurasi they carry wide covers of ash and lapilli.', src: DISC(1065) },
    ],
  },
  {
    id: 'vulture', name: 'Monte Vulture', title: 'Monte Vulture', kind: 'Extinct volcano', region: '17',
    at: { lonlat: [15.635648, 40.948367], of: 'Monte Vulture', src: WIKI('Monte_Vulture') }, label: { dx: 8, dy: 9, anchor: 'start' },
    facts: [
      'An extinct volcano, active until the Upper Pleistocene; its highest peak is 1,327 m.',
      'Eruptions began about 800,000 years ago. Lava flows and pyroclastic deposits alternate with the beds of lakes that have since dried up.',
      'The volcanic tuff under the vines holds water through the dry summer months.',
    ],
    factsSrc: [DISC(2002)],
    wines: [
      { id: 'aglianico-del-vulture', share: 'mostly', note: 'Only hillside vineyards on ground of mainly volcanic origin, between 200 and 700 m.', src: DISC(2002) },
      { id: 'aglianico-del-vulture-superiore', share: 'mostly', note: 'Only hillside vineyards on ground of mainly volcanic origin, between 200 and 700 m.', src: DISC(1002) },
    ],
  },
  {
    id: 'eolie', name: 'Aeolian Islands', title: 'Aeolian Islands', kind: 'Volcanic islands, two active volcanoes', active: true, region: '19',
    at: { lonlat: [14.935833, 38.496667], of: 'Isole Eolie', src: WIKI('Isole_Eolie') }, label: { dx: -9, dy: -5, anchor: 'end' },
    facts: [
      'Seven islands, all of volcanic origin, about 40 km off the north coast of Sicily.',
      'Two volcanoes are active: Stromboli and Vulcano.',
      'Salina is made of twin volcanoes: Monte dei Porri (860 m) and the older Fossa delle Felci (962 m).',
    ],
    factsSrc: [DISC(2175)],
    wines: [
      { id: 'malvasia-delle-lipari', share: 'all', note: 'The vine grows mostly on Salina, and also on Lipari and Vulcano.', src: DISC(2175) },
    ],
  },
  {
    id: 'etna', name: 'Etna', title: 'Mount Etna', kind: 'Active volcano', active: true, region: '19',
    at: { lonlat: [14.99322, 37.750835], of: 'Etna', src: WIKI('Etna') }, label: { dx: 9, dy: 5, anchor: 'start' },
    facts: [
      'The highest active volcano in Europe, about 3,300 m, with a base some 180 km around.',
      'The wine zone is a half-ring around the mountain, open on the western side, across parts of 20 comuni.',
      'Vines grow mostly between 300 and 900 m, and as high as 1,100 m.',
    ],
    factsSrc: [DISC(2123)],
    wines: [
      { id: 'etna', share: 'mostly', note: '80% of the vineyards stand on soils of volcanic origin, built from ash, sand, lapilli and pumice; the other 20% on alluvial and clay soils.', src: DISC(2123) },
    ],
  },
  {
    id: 'pantelleria', name: 'Pantelleria', title: 'Pantelleria', kind: 'Volcanic island', region: '19',
    at: { lonlat: [11.9925, 36.7875], of: 'Pantelleria', src: WIKI('Pantelleria') }, label: { dx: 9, dy: 4, anchor: 'start' },
    facts: [
      'An island of volcanic origin; the rules name its soils as lithosols, regosols and andic brown soils.',
      'About 409 mm of rain a year, no rain for five summer months, and wind on 338 days a year.',
      'Each vine is set in a hollow dug in the lava soil, out of the wind, on terraces held by walls of lava stone.',
    ],
    factsSrc: [DISC(2224)],
    wines: [
      { id: 'pantelleria', share: 'all', note: 'The whole island is of volcanic origin; the vine grows in hollows dug in the lava soil.', src: DISC(2224) },
    ],
  },
];

/** Wszystkie wina planszy (do „Go deeper”). */
export const ALL_IDS = DISTRICTS.flatMap((d) => d.wines.map((w) => w.id));
