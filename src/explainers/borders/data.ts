// „Taste borders”: dane soczewek. Strefy przypisane per prowincja (akronim ISTAT) albo domyślnie per region,
// 'a+b' = wspólny teren dwóch tradycji (a prowadzi), '?' = nie wiemy. Brak wpisu = nie dotyczy tego pytania.
// Każde twierdzenie ma tag pewności. Prototyp: prototypes/taste-borders.html.

export type Tag = 'src' | 'gen' | 'simp' | 'unchk';
export type SourceKey = keyof typeof S;
export interface Cat { label: string; color: string; sprite: string }
export interface Pin { at: [number, number]; cat: string; name: string; text: string; tag: Tag; s?: SourceKey }
export interface Lens {
  id: string; tab: string; sprites: string[]; title: string; sub: string; intro: string; tagline: Tag;
  /** zdanie z intro o strefie „nie wiemy” ('?'), osobno dla slajdu „In between” karuzeli (dev/borders-carousel.ts) */
  unknown?: string;
  /** kody regionów ISTAT, na które przybliżyć mapę */
  zoom?: string[];
  cats: Record<string, Cat>;
  byRegion: Record<string, string>;
  prov: Record<string, string>;
  notes: Record<string, string>;
  pins: Pin[];
  evidence: { tag: Tag; text: string; s?: SourceKey }[];
}

export const S = {
  geopop:  { label: 'Geopop, summarising the Accademia della Crusca', url: 'https://www.geopop.it/si-dice-arancino-o-arancina-ecco-la-risposta-dellaccademia-della-crusca/' },
  dissapore:{ label: 'Dissapore, 2016, on the Crusca answer', url: 'https://www.dissapore.com/cucina/arancino-o-arancina-accademia-della-crusca' },
  erbread: { label: 'Visit Emilia-Romagna, “More than just bread”', url: 'https://www.visitemiliaromagna.com/en/things-to-do/food-and-wine/more-than-just-bread' },
  agi:     { label: 'AGI, 17 Sep 2022, on Italian rice', url: 'https://www.agi.it/cronaca/news/2022-09-17/crollo-produzione-riso-italia-18109352/' },
  oil:     { label: 'Città dell’Olio, list of olive oil DOP/IGP (2019)', url: 'https://cittadellolio.it/2019/07/23/olio-dop-e-igp-in-italia/' },
  wikiprot:{ label: 'Wikipedia, Italian products with protected status', url: 'https://en.wikipedia.org/wiki/List_of_Italian_food_and_drink_products_with_protected_status' },
  wikignocco:{ label: 'Wikipedia, Gnocco fritto', url: 'https://en.wikipedia.org/wiki/Gnocco_fritto' }
};
const ARANCINA_UNKNOWN = 'In the middle of the island we do not know who says what.';
export const TAGTXT: Record<Tag, string> = { src: 'Source', gen: 'General knowledge', simp: 'Simplified', unchk: 'Not checked' };

export const LENSES: Lens[] = [
  {
    id: 'fat', tab: 'Butter or oil', sprites: ['butter', 'lard', 'oil'],
    title: 'Where butter gives way to olive oil', sub: 'The traditional cooking fat',
    intro: 'The Alps and the Po plain cooked with butter, the olive-growing centre and south with oil, and Emilia and Romagna sit in a lard belt between them. The change happens over the Apennines, not at a line, and olive trees reach far north around the big lakes.',
    tagline: 'simp',
    cats: { butter: { label: 'Butter', color: '#e2a91b', sprite: 'butter' }, lard: { label: 'Lard (strutto)', color: '#c97b84', sprite: 'lard' }, oil: { label: 'Olive oil', color: '#6b8a22', sprite: 'oil' } },
    byRegion: { '01': 'butter', '02': 'butter', '03': 'butter', '04': 'butter', '05': 'butter', '06': 'butter', '07': 'oil', '08': 'butter+lard',
      '09': 'oil', '10': 'oil', '11': 'oil', '12': 'oil', '13': 'oil', '14': 'oil', '15': 'oil', '16': 'oil', '17': 'oil', '18': 'oil', '19': 'oil', '20': 'oil' },
    prov: { RA: 'lard+oil', FC: 'lard+oil', RN: 'lard+oil' },
    notes: {
      '08': 'Butter and Parmigiano on the plain, lard (strutto) in the breads: gnocco fritto is traditionally fried in lard.',
      RA: 'Romagna: lard-based flatbreads, but also olive groves in the hills (Brisighella DOP).', FC: 'Romagna: lard-based flatbreads, olive oil from the hills (Colline di Romagna DOP).', RN: 'Romagna: lard-based flatbreads, olive oil from the hills (Colline di Romagna DOP).',
      NA: 'Olive oil country, but classic Neapolitan pastry (sfogliatella, pastiera) is traditionally made with lard.',
      BS: 'Butter country with an olive pocket on Lake Garda and Lake Iseo.', VR: 'Butter country with olive groves along Lake Garda.', TS: 'Butter in the north-east, yet Trieste has its own olive oil DOP (Tergeste).',
      '07': 'Liguria is the northern exception: an olive-oil coast squeezed between butter regions.'
    },
    pins: [
      { at: [8.2, 43.93], cat: 'oil', name: 'Riviera Ligure DOP', text: 'Protected olive oil of the Ligurian coast.', tag: 'src', s: 'oil' },
      { at: [10.70, 45.62], cat: 'oil', name: 'Garda DOP', text: 'Olive oil from the shores of Lake Garda, one of the most northern olive areas in Europe.', tag: 'src', s: 'oil' },
      { at: [10.07, 45.72], cat: 'oil', name: 'Laghi Lombardi DOP', text: 'Olive oil from Lake Iseo (Sebino) and Lake Como (Lario).', tag: 'src', s: 'oil' },
      { at: [13.80, 45.66], cat: 'oil', name: 'Tergeste DOP', text: 'Olive oil from the Trieste hills.', tag: 'src', s: 'oil' },
      { at: [11.77, 44.22], cat: 'oil', name: 'Brisighella DOP', text: 'Olive oil from the Romagna Apennine foothills: oil reaching into a lard region.', tag: 'src', s: 'oil' },
      { at: [10.93, 44.62], cat: 'lard', name: 'Gnocco fritto', text: 'Fried dough of Modena and Reggio Emilia, traditionally fried in lard.', tag: 'src', s: 'erbread' },
      { at: [14.25, 40.85], cat: 'lard', name: 'Neapolitan pastry', text: 'Sfogliatella and pastiera traditionally use lard, deep in olive-oil country.', tag: 'gen' }
    ],
    evidence: [
      { tag: 'simp', text: 'The three zones themselves. There is no survey of household cooking fats by province; this is the textbook north/centre/south picture, drawn per region.' },
      { tag: 'src', text: 'Olive oil DOPs north of the Apennines: Garda, Laghi Lombardi, Tergeste, Brisighella, Colline di Romagna, Riviera Ligure.', s: 'oil' },
      { tag: 'src', text: 'Gnocco fritto is traditionally fried in lard.', s: 'erbread' },
      { tag: 'gen', text: 'Before the 1950s lard was the everyday fat of poorer households in much of Italy, olive oil included: the zones describe signature dishes, not all kitchens.' },
      { tag: 'gen', text: 'Neapolitan sfogliatella and pastiera traditionally made with lard.' }
    ]
  },
  {
    id: 'starch', tab: 'Rice, polenta or pasta', sprites: ['rice', 'polenta', 'pasta'],
    title: 'Where rice and polenta replace pasta', sub: 'The traditional everyday starch',
    intro: 'Pasta rules from Emilia down, but the north had two other answers: rice in the irrigated paddies of the western Po plain, and polenta in the Alpine valleys and the north-east. Most northern provinces share two of the three.',
    tagline: 'simp',
    cats: { rice: { label: 'Rice', color: '#3d8fb0', sprite: 'rice' }, polenta: { label: 'Polenta', color: '#d99a14', sprite: 'polenta' }, pasta: { label: 'Pasta', color: '#b8321f', sprite: 'pasta' } },
    byRegion: { '01': 'pasta+rice', '02': 'polenta', '03': 'polenta+rice', '04': 'polenta', '05': 'polenta+rice', '06': 'polenta', '07': 'pasta', '08': 'pasta',
      '09': 'pasta', '10': 'pasta', '11': 'pasta', '12': 'pasta', '13': 'pasta', '14': 'pasta', '15': 'pasta', '16': 'pasta', '17': 'pasta', '18': 'pasta', '19': 'pasta', '20': 'pasta' },
    prov: { VC: 'rice', NO: 'rice', BI: 'rice', VB: 'polenta', TO: 'pasta+polenta', CN: 'pasta+polenta', AL: 'rice+pasta',
      MI: 'rice', MB: 'rice+polenta', PV: 'rice', LO: 'rice', VA: 'rice+polenta', CR: 'pasta+rice', MN: 'rice+pasta', SO: 'polenta', BG: 'polenta', BS: 'polenta', CO: 'polenta', LC: 'polenta',
      VR: 'rice+polenta', RO: 'rice+pasta', VE: 'rice+polenta', PD: 'polenta+rice', FE: 'pasta+rice' },
    notes: {
      VC: 'Heart of the rice paddies (Riso di Baraggia DOP).', BI: 'Riso di Baraggia Biellese e Vercellese DOP.', PV: 'Lomellina rice paddies: Lombardy grows about half of Italy’s rice.',
      MI: 'Risotto alla milanese.', MN: 'Rice (risotto alla pilota) and egg pasta (tortelli di zucca) side by side.', VR: 'Vialone Nano rice (IGP) on the plain, polenta in the hills.',
      RO: 'Po delta rice (IGP).', FE: 'Egg pasta country, with Po delta rice (IGP) on the coast.', BZ: 'Polenta, and above all bread dumplings (canederli / Knödel).', TN: 'Polenta, and bread dumplings (canederli).',
      SO: 'Polenta taragna, and buckwheat pizzoccheri.', '20': 'Pasta land, though rice is grown around Oristano.'
    },
    pins: [
      { at: [8.28, 45.52], cat: 'rice', name: 'Riso di Baraggia DOP', text: 'Protected rice of Biella and Vercelli.', tag: 'src', s: 'wikiprot' },
      { at: [8.85, 45.18], cat: 'rice', name: 'Lomellina', text: 'Lombardy grows about half of Italy’s rice; 9 in 10 paddies are in Lombardy and Piedmont.', tag: 'src', s: 'agi' },
      { at: [11.05, 45.25], cat: 'rice', name: 'Riso Nano Vialone Veronese IGP', text: 'Protected rice of the Verona plain.', tag: 'src', s: 'wikiprot' },
      { at: [12.25, 44.95], cat: 'rice', name: 'Riso del Delta del Po IGP', text: 'Protected rice of Rovigo and Ferrara.', tag: 'src', s: 'wikiprot' },
      { at: [8.60, 39.90], cat: 'rice', name: 'Oristano', text: 'Rice grown on the Sardinian plain, in pasta country.', tag: 'unchk' },
      { at: [9.67, 45.70], cat: 'polenta', name: 'Polenta belt', text: 'Bergamo, Brescia and the Valtellina: polenta as the daily starch.', tag: 'gen' }
    ],
    evidence: [
      { tag: 'src', text: 'Rice-growing belt: Lombardy grows about half of Italy’s rice and 9 in 10 paddies are in Lombardy and Piedmont.', s: 'agi' },
      { tag: 'src', text: 'Protected rices: Riso di Baraggia Biellese e Vercellese DOP, Riso Nano Vialone Veronese IGP, Riso del Delta del Po IGP.', s: 'wikiprot' },
      { tag: 'simp', text: 'Polenta zone and the rice/pasta mixes per province. Where people grow rice is measurable; what they ate every day is our generalisation.' },
      { tag: 'gen', text: 'The old northern nickname “polentoni” reflects how strongly polenta marked the north.' },
      { tag: 'unchk', text: 'Rice farming around Oristano in Sardinia.' }
    ]
  },
  {
    id: 'dough', tab: 'Egg or semolina', sprites: ['egg', 'flour', 'semola'],
    title: 'Where egg pasta meets semolina pasta', sub: 'What homemade pasta is made of',
    intro: 'In the north, fresh pasta is soft wheat and egg, rolled thin. In the south it is durum-wheat semolina and water, shaped by hand. Between them, central Italy (and Liguria and Romagna) has a third habit: plain flour and water, no egg.',
    tagline: 'simp',
    cats: { egg: { label: 'Soft wheat and egg', color: '#e0a91a', sprite: 'egg' }, flour: { label: 'Flour and water', color: '#8ba7b8', sprite: 'flour' }, semola: { label: 'Semolina and water', color: '#9c5a2c', sprite: 'semola' } },
    byRegion: { '01': 'egg', '03': 'egg', '05': 'egg', '07': 'flour', '08': 'egg', '09': 'flour+egg', '10': 'flour+egg', '11': 'egg', '12': 'egg+semola',
      '13': 'egg+semola', '14': 'semola', '15': 'semola', '16': 'semola', '17': 'semola', '18': 'semola', '19': 'semola', '20': 'semola' },
    prov: { RA: 'egg+flour', FC: 'egg+flour', RN: 'egg+flour', SO: 'flour' },
    notes: {
      '02': 'Not a pasta land: polenta, rice and bread soups.', '04': 'Not a pasta land: dumplings (canederli) and polenta.', '06': 'Not a pasta land: polenta, gnocchi and filled cjarsons.',
      '07': 'Trofie and trenette: soft wheat and water, no egg.', '09': 'Pici (flour and water) next to egg pappardelle.', '10': 'Strangozzi and umbricelli: flour and water.',
      RA: 'Romagna: egg pasta, plus strozzapreti made without egg.', FC: 'Romagna: egg pasta, plus strozzapreti made without egg.', RN: 'Romagna: egg pasta, plus strozzapreti made without egg.',
      '13': 'Egg pasta alla chitarra, and the home of big dried-pasta makers.', SO: 'Pizzoccheri: buckwheat and wheat flour, no egg.',
      '16': 'Orecchiette and cavatelli: semolina and water.', '20': 'Malloreddus and fregola: semolina.', '12': 'Egg fettuccine next to semolina pasta.'
    },
    pins: [
      { at: [11.34, 44.49], cat: 'egg', name: 'Bologna', text: 'The sfoglia: egg pasta rolled by hand for tagliatelle and tortellini.', tag: 'gen' },
      { at: [13.82, 43.08], cat: 'egg', name: 'Campofilone', text: 'Maccheroncini di Campofilone, very thin egg pasta with a protected name.', tag: 'unchk' },
      { at: [14.52, 40.69], cat: 'semola', name: 'Gragnano', text: 'Pasta di Gragnano IGP: dried durum-wheat pasta.', tag: 'unchk' },
      { at: [14.21, 42.09], cat: 'semola', name: 'Fara San Martino', text: 'Small Abruzzo town home to large dried-pasta makers.', tag: 'gen' },
      { at: [17.0, 40.9], cat: 'semola', name: 'Orecchiette', text: 'Pressed by thumb from semolina and water.', tag: 'gen' }
    ],
    evidence: [
      { tag: 'simp', text: 'The three dough zones are a common generalisation about fresh, homemade pasta. Dried pasta is eaten everywhere and is not shown.' },
      { tag: 'gen', text: 'Typical shapes used as markers: tagliatelle and tortellini (egg), pici, trofie, strangozzi, strozzapreti (flour and water), orecchiette, cavatelli, malloreddus (semolina).' },
      { tag: 'unchk', text: 'Protected status of Pasta di Gragnano IGP and Maccheroncini di Campofilone IGP. Our page read cut off before them.' },
      { tag: 'simp', text: 'Aosta Valley, Trentino-Alto Adige and Friuli are left blank: pasta is not their traditional starch.' }
    ]
  },
  {
    id: 'arancina', tab: 'Arancina or arancino', sprites: ['ball', 'cone'],
    title: 'Arancina or arancino?', sub: 'Same rice ball, two words, two shapes', zoom: ['19'],
    intro: `Palermo and the west say arancina and make it round. Catania and the east say arancino, often shaped like a cone, perhaps after Etna. The Accademia della Crusca accepts both. ${ARANCINA_UNKNOWN}`,
    unknown: ARANCINA_UNKNOWN,
    tagline: 'src',
    cats: { arancina: { label: 'Arancina (round)', color: '#b3437a', sprite: 'ball' }, arancino: { label: 'Arancino (often a cone)', color: '#2f7ca3', sprite: 'cone' } },
    byRegion: {},
    prov: { PA: 'arancina', TP: 'arancina', CT: 'arancino', ME: 'arancino', SR: 'arancino', RG: 'arancino', AG: '?', CL: '?', EN: '?' },
    notes: { AG: 'Somewhere between west and east. We found no source for this province.', CL: 'Somewhere between west and east. We found no source for this province.', EN: 'Somewhere between west and east. We found no source for this province.',
      PA: 'Arancina, round. Classic fillings: ragù (“accarne”) or butter, ham and cheese (“abburro”).', CT: 'Arancino, often conical, perhaps to look like Etna.' },
    pins: [
      { at: [13.36, 38.12], cat: 'arancina', name: 'Palermo', text: '“A Palermo e nella Sicilia occidentale si tende a usare arancina”, almost always round.', tag: 'src', s: 'geopop' },
      { at: [15.09, 37.50], cat: 'arancino', name: 'Catania', text: '“A Catania e nella Sicilia orientale è più diffuso arancino”, often conical, perhaps after Etna.', tag: 'src', s: 'geopop' }
    ],
    evidence: [
      { tag: 'src', text: 'West (Palermo) tends to say arancina, east (Catania) arancino; western ones round, eastern often conical.', s: 'geopop' },
      { tag: 'src', text: 'The Crusca answer (Stefania Iannizzotto, with dialectologists Roberto Sottile and Salvatore Trovato) accepts both forms.', s: 'dissapore' },
      { tag: 'simp', text: 'Assigning Trapani to the west and Messina, Siracusa and Ragusa to the east is our reading of “western” and “eastern Sicily”.' },
      { tag: 'gen', text: 'The “accarne” and “abburro” fillings in Palermo.' }
    ]
  },
  {
    id: 'fried', tab: 'Gnocco fritto & co.', sprites: ['fried'],
    title: 'One fried dough, five names', sub: 'Emilia, province by province', zoom: ['08'],
    intro: 'The same puffed, fried dough, eaten with salumi, changes its name every 50 km along the Via Emilia. Here the border really is close to the province line, because the names follow the old city territories.',
    tagline: 'src',
    cats: { chisolino: { label: 'Chisolino (chisulén)', color: '#b3437a', sprite: 'fried' }, torta: { label: 'Torta fritta', color: '#2f6b58', sprite: 'fried' }, gnocco: { label: 'Gnocco fritto', color: '#cf3b22', sprite: 'fried' },
      crescentina: { label: 'Crescentina', color: '#d99a14', sprite: 'fried' }, pinzino: { label: 'Pinzino', color: '#2f7ca3', sprite: 'fried' } },
    byRegion: {},
    prov: { PC: 'chisolino', PR: 'torta', RE: 'gnocco', MO: 'gnocco', BO: 'crescentina', FE: 'pinzino' },
    notes: { PC: 'Chisolino, chisulén in dialect. Not in our checked source.', PR: 'Torta fritta.', RE: 'Gnocco fritto.', MO: 'Gnocco fritto. In the Modena hills “crescentina” means a different thing: the flat disc cooked between hot stones, also called tigella.',
      BO: 'Crescentina (fritta).', FE: 'Pinzino.', RA: 'Romagna: piadina country, the fried dough is not a local name here.', FC: 'Romagna: piadina country.', RN: 'Romagna: piadina country.' },
    pins: [
      { at: [10.33, 44.80], cat: 'torta', name: 'Parma', text: '“Its name becomes Torta fritta in Parma.”', tag: 'src', s: 'erbread' },
      { at: [10.93, 44.65], cat: 'gnocco', name: 'Modena', text: 'Gnocco fritto, fried in lard.', tag: 'src', s: 'erbread' },
      { at: [11.34, 44.49], cat: 'crescentina', name: 'Bologna', text: '“Fried crescentina in Bologna.”', tag: 'src', s: 'erbread' },
      { at: [11.62, 44.84], cat: 'pinzino', name: 'Ferrara', text: '“Pinzino in Ferrara.”', tag: 'src', s: 'erbread' },
      { at: [9.69, 45.05], cat: 'chisolino', name: 'Piacenza', text: 'Chisolino (chisulén).', tag: 'gen' }
    ],
    evidence: [
      { tag: 'src', text: 'Torta fritta in Parma, pinzino in Ferrara, crescentina in Bologna, gnocco fritto in Reggio Emilia and Modena.', s: 'erbread' },
      { tag: 'src', text: 'In the Modena Apennines “crescentina” is a griddled bread cooked with lard, not fried.', s: 'wikignocco' },
      { tag: 'gen', text: 'Chisolino in Piacenza. Repeated by recipe sites; our checked sources do not mention it.' },
      { tag: 'simp', text: 'Colouring whole provinces. Naming follows towns and habits, and neighbours overlap at the edges.' }
    ]
  }
];
