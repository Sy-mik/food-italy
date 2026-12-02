// Rodziny dań: graf rodowodu na osi czasu. Treść po angielsku, komentarze po polsku.
// Zasady uczciwości: krawędź „doc” tylko z datowanym źródłem (przepis, rejestr, ustawa),
// „told” dla opowieści bez dowodu, „kin” dla samego podobieństwa składników lub techniki.
// Węzeł „dish” ma id dania z bazy (npm run check sprawdza, czy istnieje i czy jest w members.ts).

export type FamilyKey = 'ragu' | 'rice' | 'pizza' | 'roman';
export type Evidence = 'doc' | 'told' | 'kin';

export interface Fact { t: Evidence; text: string; src?: string }

export interface FamilyNode {
  /** Dla kind "dish": id dania z data/regions. */
  id: string;
  /** dish: danie z mapy · ghost: prawdziwe danie, którego nie ma jeszcze w bazie · idea: technika, korzeń lub legenda · jump: link do innej rodziny. */
  kind: 'dish' | 'ghost' | 'idea' | 'jump';
  /** Krótka nazwa na grafie. */
  name: string;
  /** Podpis pod nazwą. Dla dań z bazy domyślnie nazwa regionu. */
  sub?: string;
  /** Pełna nazwa włoska w panelu. */
  it?: string;
  /** Rok pierwszego datowanego zapisu (pozycja na osi). */
  at: number;
  /** Przedział, w którym danie mogło powstać (półprzezroczysty pasek). */
  range?: [number, number];
  /** Brak datowanego zapisu: `at` to tylko szacunek. */
  undated?: boolean;
  /** Wiersz na grafie, od 0. */
  lane: number;
  note: string;
  facts?: Fact[];
  /** Dla kind "jump": rodzina, do której prowadzi. */
  jump?: FamilyKey;
}

export interface FamilyEdge {
  from: string;
  to: string;
  t: Evidence;
  /** Co się zmienia między krewnymi, krótko (podpis na linii). */
  label: string;
  why: string;
  /** Pozycja podpisu na krzywej (0–1), gdy domyślna 0.5 nachodzi na inny. */
  lt?: number;
}

export interface Family {
  tab: string;
  sub: string;
  title: string;
  intro: string;
  lanes: number;
  nodes: FamilyNode[];
  edges: FamilyEdge[];
  /** Objaśnienie „What's in it” dla tej rodziny. */
  anatomy?: 'roman-pasta';
  also?: { fam: FamilyKey; label: string }[];
}

const WP = 'https://en.wikipedia.org/wiki/';

export const FAMILIES: Record<FamilyKey, Family> = {
  ragu: {
    tab: 'Ragù', sub: 'slow meat sauces',
    title: 'The ragù family',
    intro: 'Two great branches that share a name and a long simmer, but little else: Bologna minces the meat, Naples cooks it whole.',
    lanes: 7,
    nodes: [
      { id: 'genovese', kind: 'ghost', name: 'Genovese', sub: 'Naples, onion ragù', at: 1837, range: [1500, 1837], lane: 0,
        note: 'Beef cooked down with a mountain of onions until they melt. Neapolitan, not from Genoa.',
        facts: [
          { t: 'doc', text: 'Earliest known recipe: Ippolito Cavalcanti, 1837. It does not look much like today’s.', src: WP + 'Genovese_sauce' },
          { t: 'told', text: 'Came to Naples in the 15th or 16th century, before tomatoes did.', src: WP + 'Genovese_sauce' },
          { t: 'told', text: 'Why it’s called “Genoese” nobody knows. Theories point to Genoese cooks in Naples or to an inventor’s name.', src: WP + 'Genovese_sauce' },
        ] },
      { id: 'scrippelle-mbusse', kind: 'dish', name: 'Scrippelle ’mbusse', at: 1910, range: [1820, 1930], undated: true, lane: 0,
        note: 'Thin crêpes rolled with pecorino and served in chicken broth, from Teramo.' },
      { id: 'ragu-napoletano', kind: 'dish', name: 'Ragù napoletano', at: 1807, lane: 1,
        note: 'Whole cuts of beef and pork, braciole and sausage, simmered for hours in tomato. The sauce dresses the pasta, the meat is the second course.',
        facts: [{ t: 'doc', text: 'Around 1807 a new edition of “L’Apicio moderno” updates its “Maccaroni alla napolitana” to include tomatoes.', src: WP + 'Neapolitan_rag%C3%B9' }] },
      { id: 'timballo-teramano', kind: 'dish', name: 'Timballo teramano', at: 1920, range: [1870, 1960], undated: true, lane: 1,
        note: 'Scrippelle layered like lasagne sheets with a ragù of tiny meatballs, cheese and vegetables. Two parents from two different families.' },
      { id: 'ragout', kind: 'idea', name: 'Ragoût', sub: 'French stew', at: 1680, lane: 2,
        note: 'A French dish of meat stewed in its own sauce. Italian borrowed the word.',
        facts: [
          { t: 'doc', text: 'Antonio Latini prints a Neapolitan “raù” in 1692, with no tomato.', src: WP + 'Neapolitan_rag%C3%B9' },
          { t: 'doc', text: '“Ragù” for a meat sauce on pasta first appears in 1804, in “La cucina casereccia”.', src: WP + 'Neapolitan_rag%C3%B9' },
        ] },
      { id: 'bolognese', kind: 'ghost', name: 'Ragù bolognese', sub: 'the sauce', at: 1891, range: [1790, 1891], lane: 2,
        note: 'Minced beef and pork, soffritto, a little tomato, wine and milk, cooked for hours.',
        facts: [
          { t: 'doc', text: 'Earliest known ragù served with pasta: Alberto Alvisi, cook to the Bishop of Imola, late 18th century.', src: WP + 'Bolognese_sauce' },
          { t: 'doc', text: 'Pellegrino Artusi prints “Maccheroni alla bolognese” in 1891.', src: WP + 'Bolognese_sauce' },
          { t: 'doc', text: 'The Accademia Italiana della Cucina deposited a reference recipe in Bologna in 1982.', src: WP + 'Bolognese_sauce' },
        ] },
      { id: 'tagliatelle-al-ragu', kind: 'dish', name: 'Tagliatelle al ragù', at: 1975, range: [1891, 1980], undated: true, lane: 3,
        note: 'The way Bologna actually eats its ragù: on fresh egg tagliatelle, never spaghetti.',
        facts: [{ t: 'doc', text: 'A golden tagliatella kept at Bologna’s Chamber of Commerce fixes the cooked width at 8 mm.', src: WP + 'Tagliatelle' }] },
      { id: 'bechamel', kind: 'idea', name: 'Béchamel', sub: 'white sauce', at: 1690, lane: 4,
        note: 'Milk thickened with butter and flour. Called “besciamella” in Italy. Who invented it is itself disputed.' },
      { id: 'lasagne-alla-bolognese', kind: 'dish', name: 'Lasagne bolognese', it: 'Lasagne alla bolognese', at: 1935, range: [1891, 1960], undated: true, lane: 4,
        note: 'Green spinach pasta, ragù, béchamel and Parmigiano, baked in layers. Three parents, which is why a simple family tree can’t draw it.' },
      { id: 'lasagne-old', kind: 'idea', name: 'Lasagne', sub: 'layered sheets, medieval', at: 1450, lane: 5,
        note: 'Sheets of pasta layered with cheese appear in Italian cookbooks of the Middle Ages, long before tomato or ragù.' },
      { id: 'vincisgrassi', kind: 'dish', name: 'Vincisgrassi', at: 1779, lane: 6,
        note: 'A rich baked lasagne from the Marche, with a ragù that traditionally includes chicken giblets.',
        facts: [
          { t: 'doc', text: 'Antonio Nebbia’s cookbook “Il cuoco maceratese” (1779) has a rich lasagne called “princisgrass”.', src: WP + 'Vincisgrassi' },
          { t: 'told', text: 'Named after the Austrian general Windisch-Graetz, who besieged Ancona in 1799. The 1779 recipe is 20 years older than the siege.', src: WP + 'Vincisgrassi' },
        ] },
    ],
    edges: [
      { from: 'ragout', to: 'bolognese', t: 'doc', label: 'the name', why: '“Ragù” is borrowed from French “ragoût”. The cooking itself grew up in Italy.' },
      { from: 'ragout', to: 'ragu-napoletano', t: 'doc', label: 'the name', why: 'Neapolitans say “rraù”. Same borrowed word, a very different dish.' },
      { from: 'bolognese', to: 'tagliatelle-al-ragu', t: 'doc', label: '+ fresh egg tagliatelle', why: 'Bologna’s own pairing, on record with the Accademia.' },
      { from: 'bolognese', to: 'lasagne-alla-bolognese', t: 'doc', label: '+ layered & baked', why: 'The ragù is the filling.' },
      { from: 'bechamel', to: 'lasagne-alla-bolognese', t: 'doc', label: '+ béchamel', why: 'The second sauce between the layers.' },
      { from: 'lasagne-old', to: 'lasagne-alla-bolognese', t: 'told', label: 'the layering', why: 'The idea of layered sheets is old, but there is no paper trail linking a medieval recipe to Bologna’s.' },
      { from: 'lasagne-old', to: 'vincisgrassi', t: 'doc', label: '+ rich ragù, baked', why: 'Nebbia’s 1779 recipe is a layered, baked pasta.' },
      { from: 'vincisgrassi', to: 'lasagne-alla-bolognese', t: 'kin', label: 'cousins', why: 'Both are baked layers of pasta and ragù. Neither is known to come from the other.' },
      { from: 'bolognese', to: 'ragu-napoletano', t: 'kin', label: 'minced vs whole cuts', why: 'Same name and long cooking. Different meat, different method, different role in the meal.' },
      { from: 'genovese', to: 'ragu-napoletano', t: 'kin', label: 'onions instead of tomato', why: 'The same pot and the same hours. Neapolitans hold genovese up as the older one, from before tomatoes; the first recipes for both are 19th-century.' },
      { from: 'ragu-napoletano', to: 'timballo-teramano', t: 'kin', label: 'a southern ragù', why: 'Teramo’s ragù uses tiny meatballs. It belongs to the southern, whole-meat school, not to Bologna’s.' },
      { from: 'scrippelle-mbusse', to: 'timballo-teramano', t: 'kin', label: 'crêpes as pasta sheets', why: 'The same crêpes, layered instead of rolled in broth.' },
    ],
    also: [{ fam: 'rice', label: 'Arancine and supplì use ragù too → Rice family' }],
  },

  rice: {
    tab: 'Rice', sub: 'risotto & rice balls',
    title: 'The rice family',
    intro: 'Rice came to Italy late and stayed in two places: the wet plains of the north, and Sicily. The two branches look alike in the pan and share almost no history.',
    lanes: 7,
    nodes: [
      { id: 'ossobuco', kind: 'dish', name: 'Ossobuco', it: 'Ossobuco alla milanese', at: 1880, range: [1800, 1900], undated: true, lane: 0,
        note: 'Braised veal shank with gremolata. Not a relative, a partner: the one main course traditionally served with a risotto.' },
      { id: 'saffron-legend', kind: 'idea', name: 'The glazier’s saffron', sub: 'legend, 1574', at: 1574, lane: 1,
        note: 'A glass-painter working on Milan Cathedral colours a wedding rice with saffron, the story goes.' },
      { id: 'risotto-alla-milanese', kind: 'dish', name: 'Risotto milanese', it: 'Risotto alla milanese', at: 1809, lane: 1,
        note: 'Saffron, beef marrow, butter and Grana. The yellow risotto.',
        facts: [
          { t: 'doc', text: '“Riso giallo in padella” first appears in a cookbook in 1809.', src: 'https://italymagazine.com/news/history-risotto-alla-milanese' },
          { t: 'doc', text: 'The name “risotto alla milanese giallo” is given by the Milanese chef Felice Luraschi in 1929.', src: 'https://italymagazine.com/news/history-risotto-alla-milanese' },
        ] },
      { id: 'risotto-method', kind: 'idea', name: 'Risotto method', sub: 'toast, then feed broth', at: 1745, range: [1700, 1809], undated: true, lane: 2,
        note: 'Rice toasted in fat, then cooked by adding hot broth a ladle at a time and stirring the starch out.' },
      { id: 'po-rice', kind: 'idea', name: 'Rice in the Po plain', sub: 'Lombardy & Piedmont', at: 1475, lane: 3,
        note: 'Rice was grown on a large scale in the Po valley from the 15th century.',
        facts: [{ t: 'doc', text: 'A 1475 letter of Galeazzo Maria Sforza, Duke of Milan, promises sacks of rice seed to the Duke of Ferrara.' }] },
      { id: 'risi-e-bisi', kind: 'dish', name: 'Risi e bisi', at: 1850, range: [1700, 1900], undated: true, lane: 3,
        note: 'Rice and young peas, so loose it is eaten with a spoon. Venice says it is a soup, not a risotto.',
        facts: [{ t: 'told', text: 'Served to the Doge on St Mark’s Day, 25 April, when the first peas arrive.' }] },
      { id: 'riso-patate-e-cozze', kind: 'dish', name: 'Riso, patate e cozze', it: 'Tiella barese', at: 1850, range: [1700, 1920], undated: true, lane: 4,
        note: 'Raw rice, potatoes and mussels layered in a dish and baked. No stirring, no broth.',
        facts: [{ t: 'told', text: 'A relative of Spanish paella, from the centuries of Spanish rule in the south.' }] },
      { id: 'arancine', kind: 'dish', name: 'Arancine', it: 'Arancine / arancini', at: 1780, range: [1700, 1900], undated: true, lane: 5,
        note: 'Saffron rice balls, stuffed, breaded and fried. Palermo says arancina, Catania arancino.',
        facts: [
          { t: 'told', text: 'Born in 10th-century Sicily under Arab rule, which brought rice and saffron.', src: WP + 'Arancini' },
          { t: 'told', text: 'The food historian Annette Condello places the origin in 18th-century southern Italy instead.', src: WP + 'Arancini' },
        ] },
      { id: 'jump-ragu', kind: 'jump', name: 'Ragù family →', at: 1700, lane: 6, jump: 'ragu',
        note: 'Both rice balls are filled with, or cooked in, a meat ragù.' },
      { id: 'suppli', kind: 'dish', name: 'Supplì', it: 'Supplì al telefono', at: 1850, range: [1800, 1900], lane: 6,
        note: 'Rome’s rice croquette: rice cooked in a tomato ragù, a core of mozzarella that pulls into “telephone wires”.',
        facts: [
          { t: 'doc', text: 'The name is first recorded in the 19th century, an Italianised French “surprise”.', src: WP + 'Suppl%C3%AC' },
          { t: 'doc', text: 'Early supplì were filled with chicken giblets, minced meat or provatura cheese.', src: WP + 'Suppl%C3%AC' },
          { t: 'told', text: 'They came to Rome as French croquettes with Napoleon’s troops.', src: WP + 'Suppl%C3%AC' },
        ] },
    ],
    edges: [
      { from: 'po-rice', to: 'risotto-method', t: 'kin', label: 'northern rice', why: 'The method grew up where the rice was grown, but no single first recipe is known.' },
      { from: 'risotto-method', to: 'risotto-alla-milanese', t: 'doc', label: '+ saffron, marrow', why: 'The 1809 “riso giallo in padella” is cooked in a pan, the risotto way.' },
      { from: 'saffron-legend', to: 'risotto-alla-milanese', t: 'told', label: 'the yellow', why: 'A lovely story (8 September 1574) with no mention of the dish again until the 1800s.' },
      { from: 'risotto-alla-milanese', to: 'ossobuco', t: 'kin', label: 'served together', why: 'Not descent: the two are simply eaten together in Milan.' },
      { from: 'risotto-method', to: 'risi-e-bisi', t: 'kin', label: 'looser, + peas', why: 'Venetian rice is cooked “all’onda”, almost a soup.' },
      { from: 'po-rice', to: 'riso-patate-e-cozze', t: 'kin', label: 'baked, not stirred', why: 'Rice, but none of the risotto technique.' },
      { from: 'risotto-alla-milanese', to: 'arancine', t: 'kin', label: 'saffron rice', why: 'Yellow rice in both, but no known link between Milan and Palermo. A classic false relative.' },
      { from: 'arancine', to: 'suppli', t: 'kin', label: 'Roman cousin', why: 'Both are fried rice balls with a hidden centre. Rome’s grew up separately.' },
      { from: 'jump-ragu', to: 'arancine', t: 'kin', label: 'ragù filling', why: 'The meat-ragù filling is one of several, and probably not the oldest.' },
      { from: 'jump-ragu', to: 'suppli', t: 'kin', label: 'rice cooked in ragù', why: 'Older Roman recipes used giblets in the ragù.' },
    ],
  },

  pizza: {
    tab: 'Pizza & flatbreads', sub: 'focaccia to al taglio',
    title: 'The flatbread family',
    intro: 'Pizza is one branch of a very old tree of flat breads baked hot. Some relatives share only a name, or an oven.',
    lanes: 6,
    nodes: [
      { id: 'farinata', kind: 'dish', name: 'Farinata', it: 'Farinata di ceci', at: 1600, range: [1400, 1900], undated: true, lane: 0,
        note: 'A thin pancake of chickpea flour, water and oil, baked in a wood oven. No wheat and no yeast.' },
      { id: 'focaccia-di-recco', kind: 'dish', name: 'Focaccia di Recco', it: 'Focaccia di Recco col formaggio', at: 2015, range: [1900, 2015], lane: 0,
        note: 'Two paper-thin sheets of unleavened dough with fresh cheese in between.',
        facts: [{ t: 'doc', text: 'Registered as an EU Protected Geographical Indication in 2015.', src: 'https://eur-lex.europa.eu/eli/reg_impl/2015/39/oj/eng' }] },
      { id: 'focaccia-genovese', kind: 'dish', name: 'Focaccia genovese', it: 'Fugassa', at: 1750, range: [1600, 1900], undated: true, lane: 1,
        note: 'Soft, dimpled, glossy with oil and brine. Eaten for breakfast dipped in caffè latte.' },
      { id: 'sardenaira', kind: 'dish', name: 'Sardenaira', it: 'Sardenaira / pizza all’Andrea', at: 1880, range: [1800, 1950], undated: true, lane: 1,
        note: 'Thick Ligurian bread with tomato, anchovies, olives and garlic. A neighbour of Nice’s pissaladière.' },
      { id: 'pizza-romana', kind: 'ghost', name: 'Pizza romana', sub: 'Rome, round & thin', at: 1960, range: [1945, 1975], undated: true, lane: 1,
        note: 'Rolled thin with a pin, oil in the dough, baked until it cracks (“scrocchiarella”).' },
      { id: 'focaccia', kind: 'idea', name: 'Focaccia', sub: 'flat bread, ancient', at: 1450, lane: 2,
        note: 'From Latin “panis focacius”, bread baked on the hearth (focus). Flat, oiled, often topped.' },
      { id: 'pizza-napoletana', kind: 'dish', name: 'Pizza napoletana', at: 1830, range: [1730, 1889], undated: true, lane: 2,
        note: 'Soft, thin centre, puffy charred rim, two minutes in a wood oven.',
        facts: [
          { t: 'doc', text: 'EU Traditional Speciality Guaranteed (STG) since 2010.', src: 'https://eur-lex.europa.eu/eli/reg/2010/97/oj' },
          { t: 'doc', text: 'The art of the Neapolitan pizzaiuolo is on UNESCO’s intangible heritage list since 2017.', src: 'https://ich.unesco.org/en/RL/art-of-neapolitan-pizzaiuolo-00722' },
          { t: 'told', text: 'The Margherita was created for Queen Margherita in 1889. The letter that backs the story is disputed.' },
        ] },
      { id: 'sfincione', kind: 'ghost', name: 'Sfincione', sub: 'Palermo', at: 1800, range: [1600, 1870], undated: true, lane: 3,
        note: 'Thick and spongy (the name is related to “sponge”), topped with tomato, onion, anchovy and breadcrumbs.',
        facts: [
          { t: 'told', text: 'First baked by the nuns of San Vito in Palermo for Christmas.' },
          { t: 'doc', text: 'Sicilian pizza of this kind was popular in western Sicily by the mid-19th century.', src: WP + 'Sicilian_pizza' },
        ] },
      { id: 'pizza-al-taglio', kind: 'ghost', name: 'Pizza al taglio', sub: 'Rome, by the slice', at: 1975, range: [1950, 1990], undated: true, lane: 3,
        note: 'Baked in long trays, cut with scissors and sold by weight.' },
      { id: 'pizza-fritta', kind: 'dish', name: 'Pizza fritta', at: 1930, range: [1880, 1950], undated: true, lane: 4,
        note: 'Folded pizza dough stuffed with ricotta, ciccioli and tomato, fried instead of baked.' },
      { id: 'focaccia-barese', kind: 'dish', name: 'Focaccia barese', at: 1840, range: [1780, 1950], undated: true, lane: 5,
        note: 'Potato in the dough, cherry tomatoes and olives pressed into the top, baked in a round oiled pan.' },
      { id: 'panzerotti', kind: 'dish', name: 'Panzerotti', at: 1930, range: [1880, 1960], undated: true, lane: 5,
        note: 'Half-moons of dough filled with mozzarella and tomato, fried.' },
    ],
    edges: [
      { from: 'focaccia', to: 'focaccia-genovese', t: 'kin', label: 'the Ligurian form', why: 'A local focaccia. How old its exact form is, nobody has dated.' },
      { from: 'focaccia-genovese', to: 'farinata', t: 'kin', label: 'same bakeries, no wheat', why: 'Sold side by side in Ligurian bakeries. A completely different batter.' },
      { from: 'focaccia-genovese', to: 'focaccia-di-recco', t: 'kin', label: 'same name, no yeast', why: 'Called focaccia, but unleavened. A name-only relative.' },
      { from: 'focaccia-genovese', to: 'sardenaira', t: 'kin', label: '+ tomato, anchovy', why: 'A thicker Ligurian bread with a topping. Cousin of the pissaladière across the French border.' },
      { from: 'focaccia', to: 'sfincione', t: 'kin', label: 'thick & spongy', why: 'A focaccia-style bread with a topping. Older than Neapolitan pizza by some accounts.' },
      { from: 'focaccia', to: 'pizza-napoletana', t: 'told', label: '+ tomato, hot oven', why: 'A topped flatbread becomes pizza when tomato arrives in Naples (18th–19th century). The general story is safe, the details are not.' },
      { from: 'focaccia', to: 'focaccia-barese', t: 'kin', label: '+ potato in the dough', why: 'Apulian focaccia. Nothing ties it to Naples.' },
      { from: 'pizza-napoletana', to: 'pizza-fritta', t: 'told', lt: 0.78, label: 'fried, not baked', why: 'The same dough, fried. Cheap street food in Naples, especially in hard times.' },
      { from: 'pizza-fritta', to: 'panzerotti', t: 'kin', label: 'folded, filled, fried', why: 'Same idea in Apulia. No known line between them.' },
      { from: 'pizza-napoletana', to: 'pizza-romana', t: 'kin', label: 'thinner, crisper', why: 'Rome’s answer to the round pizza. A different dough and method.' },
      { from: 'pizza-napoletana', to: 'pizza-al-taglio', t: 'kin', label: 'the toppings', why: 'Pizza toppings on a tray-baked bread.' },
      { from: 'sfincione', to: 'pizza-al-taglio', t: 'kin', lt: 0.18, label: 'baked in a tray', why: 'Tray-baked, thick, sold in squares. A likeness, not a lineage.' },
    ],
  },

  roman: {
    tab: 'Roman pastas', sub: 'cacio e pepe to carbonara',
    title: 'The Roman pastas',
    intro: 'The “What’s in it” diagram tells this family as a recipe: add guanciale, add egg, add tomato. On a timeline the order holds, but almost none of it is written down.',
    lanes: 3,
    anatomy: 'roman-pasta',
    nodes: [
      { id: 'carbonara', kind: 'dish', name: 'Carbonara', it: 'Spaghetti alla carbonara', at: 1952, lane: 0,
        note: 'Gricia with egg. The youngest of the four.',
        facts: [
          { t: 'doc', text: 'First appears in print in the early 1950s.' },
          { t: 'told', text: 'Invented by charcoal burners, or for American soldiers in 1944. Neither is proven.' },
        ] },
      { id: 'cacio-e-pepe', kind: 'dish', name: 'Cacio e pepe', it: 'Tonnarelli cacio e pepe', at: 1650, range: [1400, 1900], undated: true, lane: 1,
        note: 'Pecorino, pepper and pasta water. Shepherds’ food, with no recorded beginning.' },
      { id: 'gricia', kind: 'ghost', name: 'Gricia', sub: 'Lazio', at: 1800, range: [1700, 1900], undated: true, lane: 1,
        note: 'Cacio e pepe with guanciale. In the “What’s in it” diagram, not yet on the map.' },
      { id: 'amatriciana', kind: 'dish', name: 'Amatriciana', it: 'Bucatini all’amatriciana', at: 1870, range: [1790, 1900], undated: true, lane: 2,
        note: 'Gricia with tomato and a splash of white wine, from Amatrice.',
        facts: [{ t: 'doc', text: '“Amatriciana tradizionale” is an EU Traditional Speciality Guaranteed since 2020.' }] },
    ],
    edges: [
      { from: 'cacio-e-pepe', to: 'gricia', t: 'told', label: '+ guanciale', why: 'The usual story. It is the logic of the recipe, not a recorded event.' },
      { from: 'gricia', to: 'carbonara', t: 'told', label: '+ egg', why: 'The recipe logic is clear, the history is not.' },
      { from: 'gricia', to: 'amatriciana', t: 'told', label: '+ tomato, white wine', why: 'Tomato reached the mountain kitchens of Amatrice in the 18th–19th century.' },
    ],
  },
};
