// Treść atlasu kształtów makaronu (tylko po angielsku, jak cała aplikacja). Fakty sprawdzone na Wikipedii
// 2 grudnia 2026. Każdy fakt ma etykietę pewności; „why” to rozumowanie kuchenne, nie historia.
// `canon`: dania z bazy (Kanon 200) z tym kształtem; pierwsze danie z listy w members.ts otwiera ten kształt.

export type SauceKey = 'ragu' | 'butter' | 'oil' | 'pesto' | 'sea' | 'tomato' | 'pecorino' | 'broth';
export type FamKey = 'strands' | 'ribbons' | 'tubes' | 'twists' | 'cups' | 'pinched' | 'filled';
export type Evidence = 'doc' | 'rep' | 'trad' | 'theory' | 'legend';
export const SHAPE_IDS = ['spaghetti', 'bucatini', 'linguine', 'pici', 'tagliatelle', 'pappardelle', 'penne', 'rigatoni', 'paccheri', 'garganelli',
  'fusilli', 'busiate', 'trofie', 'orecchiette', 'conchiglie', 'malloreddus', 'farfalle', 'corzetti', 'tortellini', 'agnolotti'] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];

export interface Shape {
  id: ShapeId; fam: FamKey; name: string; means: string;
  /** Miejsce pochodzenia słowami, kody regionów ISTAT do podświetlenia, pinezka [lon, lat] i pieczątka na mapie (x, y w układzie 520×600). */
  region: string; reg: string[]; pin: [number, number]; stamp: [number, number]; claim?: boolean;
  dough: string; size: string; sauces: SauceKey[]; pairs: string[]; why: string;
  /** [pewność, rok lub '', tekst (może zawierać <i>), źródło lub ''] */
  facts: [Evidence, string, string, string][];
  canon: string[];
}

/** Miejsca pinezek: [długość, szerokość geograficzna]. */
const PIN = {
  genova: [8.93, 44.41], sori: [9.1, 44.37], bologna: [11.34, 44.49], imola: [11.71, 44.35], siena: [11.33, 43.32],
  roma: [12.5, 41.9], napoli: [14.27, 40.85], bari: [16.87, 41.12], trapani: [12.51, 38.02], campidano: [8.85, 39.45],
  langhe: [8.0, 44.6], milano: [9.19, 45.46], modena: [10.93, 44.65], firenze: [11.25, 43.77], avellino: [14.79, 40.91],
} satisfies Record<string, [number, number]>;

export const SAUCES: Record<SauceKey, { label: string; note: string }> = {
  ragu:    { label: 'Slow meat ragù', note: 'Wide egg ribbons, ridged tubes and deep cups. Big surfaces and hollows hold the pieces; egg dough soaks up the fat.' },
  butter:  { label: 'Butter, sage & cheese', note: 'Egg pasta and filled pasta. When the sauce is this simple, the pasta (or its filling) is the flavour.' },
  oil:     { label: 'Oil, garlic & greens', note: 'Smooth strands that take a thin, even film, and rough cups that catch small bits of greens and garlic.' },
  pesto:   { label: 'Pesto & nut sauces', note: 'A paste, not a liquid: it needs twists, grooves or a flat surface to hang on to.' },
  sea:     { label: 'Seafood', note: 'Thin juices want long strands; whole mussels and squid rings want big open tubes.' },
  tomato:  { label: 'Tomato', note: 'A fluid sauce runs into tubes and coats strands. Ridges and cut ends hold more of it.' },
  pecorino:{ label: 'Pecorino & pork', note: 'The Roman sauces: guanciale fat and grated cheese. Ridges grip the cheese, thick strands stand up to the fat.' },
  broth:   { label: 'Broth', note: 'Small filled pasta. The broth carries the filling and doesn\'t hide it.' },
};
const W = 'https://en.wikipedia.org/wiki/';
export const SHAPES: Shape[] = [
  // strands
  { id: 'spaghetti', fam: 'strands', name: 'Spaghetti', means: '“Little strings”, from spago, string', region: 'Naples, Campania', reg: ['15'], pin: PIN.napoli, stamp: [300, 412], claim: true, dough: 'Durum wheat semolina and water, dried', size: 'Long, solid, round', sauces: ['oil', 'sea', 'tomato', 'pecorino'], pairs: ['alle vongole', 'aglio, olio e peperoncino', 'al pomodoro', 'cacio e pepe'],
    why: 'A smooth, solid, round strand. Sauces that are mostly liquid or an emulsion (olive oil and clam juice, a quick tomato sauce, pecorino whisked with pasta water) coat it in a thin, even film. Chunky sauces slide off and pool on the plate.',
    facts: [['doc', '1824', 'The word “spaghetti” is first recorded in 1824, in Antonio Viviani’s poem <i>Li maccheroni di Napoli</i>.', 'https://www.wikiwand.com/simple/articles/Spaghetti'],
            ['rep', '', 'Long dried pasta is older than the name, and its first home is not settled: Wikipedia’s list of pastas gives Sicily, the article itself gives no region. The pin marks Naples, where the word appears.', W + 'List_of_pasta']],
    canon: ['spaghetti-alle-vongole', 'cacio-e-pepe', 'spaghetti-alla-chitarra'] },
  { id: 'bucatini', fam: 'strands', name: 'Bucatini', means: 'From buco, “hole”. In Naples: perciatelli, “pierced”', region: 'Lazio, especially Rome', reg: ['12'], pin: PIN.roma, stamp: [205, 335], dough: 'Durum wheat semolina and water, dried', size: '25–30 cm long, about 3 mm thick, hollow', sauces: ['pecorino', 'tomato'], pairs: ['all’amatriciana', 'alla gricia'],
    why: 'Thicker than spaghetti but hollow, so it cooks through evenly and stays springy. It is sturdy enough for rendered guanciale fat and tomato, and some of the sauce runs into the hole.',
    facts: [['rep', '', 'Common throughout Lazio, particularly Rome. No dated origin is given.', W + 'Bucatini'],
            ['trad', '', 'In Rome amatriciana is very often served with bucatini, while the town of Amatrice itself makes it with spaghetti.', '']],
    canon: ['amatriciana'] },
  { id: 'linguine', fam: 'strands', name: 'Linguine', means: '“Little tongues”, from lingua', region: 'Genoa, Liguria', reg: ['07'], pin: PIN.genova, stamp: [40, 205], dough: 'Durum wheat semolina and water, dried', size: 'Oval section, about 4 mm wide', sauces: ['pesto', 'sea'], pairs: ['al pesto, with potatoes and green beans', 'with clams', 'with seafood'],
    why: 'The section is an oval, not a circle, so there is more flat surface for a thin layer of pesto or seafood juices to cling to, and the strand still twirls like spaghetti.',
    facts: [['rep', '1700s', 'Described as “initially documented in the 1700s in Genoa” by the writer Giulio Giacchero, served with green beans, potatoes and pesto. No exact year or original document is cited.', W + 'Linguine'],
            ['rep', '', 'Neapolitans prefer it for seafood.', W + 'Linguine']],
    canon: ['pesto-genovese'] },
  { id: 'pici', fam: 'strands', name: 'Pici', means: 'From appiciare, “to stick”', region: 'Tuscany, around Siena', reg: ['09'], pin: PIN.siena, stamp: [180, 296], dough: 'Flour and water, rolled by hand', size: 'Very thick, irregular, long', sauces: ['pecorino', 'tomato', 'oil'], pairs: ['all’aglione (garlic and tomato)', 'cacio e pepe', 'with fried breadcrumbs'],
    why: 'Hand-rolled, thick and chewy, with an uneven surface. Simple sauces that cling, like garlic and tomato or cheese and pepper, suit it better than anything liquid.',
    facts: [['rep', '', 'Listed for Tuscany: “very thick, irregular and long, hand-rolled pasta”. No dated origin.', W + 'List_of_pasta'],
            ['trad', '', 'Around Siena and the Val d’Orcia it comes all’aglione, cacio e pepe or with fried breadcrumbs, a poor cook’s cheese.', '']],
    canon: ['pici'] },
  // ribbons
  { id: 'tagliatelle', fam: 'ribbons', name: 'Tagliatelle', means: 'From tagliare, “to cut”', region: 'Emilia-Romagna and Marche', reg: ['08', '11'], pin: PIN.bologna, stamp: [300, 138], dough: 'Egg and soft wheat flour, rolled by hand', size: 'About 8 mm wide once cooked', sauces: ['ragu', 'butter'], pairs: ['al ragù (Bolognese)', 'with butter and Parmigiano', 'with walnuts and breadcrumbs'],
    why: 'Egg dough rolled with a pin stays slightly rough and porous. A wide, flat ribbon gives a slow meat ragù a big surface to grip, and the egg takes up the fat. That is why Bologna serves ragù with tagliatelle and not with smooth, round spaghetti.',
    facts: [['doc', '1549', 'First written record in Cristoforo di Messisbugo’s banqueting book, Ferrara, 1549. Mentioned again by Tommaso Garzoni in 1593.', W + 'Tagliatelle'],
            ['doc', '', 'A gold replica kept by the Bologna Chamber of Commerce fixes the correct cooked width at 8 mm.', W + 'Tagliatelle'],
            ['legend', '', 'Said to be inspired by Lucrezia Borgia’s golden hair. A popular story with no early source.', '']],
    canon: ['tagliatelle-al-ragu'] },
  { id: 'pappardelle', fam: 'ribbons', name: 'Pappardelle', means: 'From pappare, “to gobble up”', region: 'Tuscany', reg: ['09'], pin: PIN.firenze, stamp: [150, 210], dough: 'Egg and soft wheat flour', size: 'The widest ribbon', sauces: ['ragu'], pairs: ['al cinghiale (wild boar)', 'alla lepre (hare)', 'with porcini'],
    why: 'The widest ribbon carries the heaviest sauces: long-braised game with big pieces. A thin noodle would break or disappear under it.',
    facts: [['rep', '', 'Tuscany. No date or early document is given.', W + 'Pappardelle'],
            ['trad', '', 'Wild boar, hare and porcini are the Tuscan partners.', '']],
    canon: [] },
  // tubes
  { id: 'penne', fam: 'tubes', name: 'Penne', means: '“Quills”: the slanted cut looks like a pen nib', region: 'Not documented. First dated trace near Genoa', reg: ['07'], pin: PIN.genova, stamp: [140, 268], claim: true, dough: 'Durum wheat semolina and water, dried', size: 'Medium tube, ends cut on the diagonal', sauces: ['tomato', 'pesto'], pairs: ['all’arrabbiata', 'with tomato', 'with pesto'],
    why: 'The slanted cut works like a scoop: a fluid tomato sauce runs inside the tube. Ridged penne (rigate) also hold sauce on the outside, smooth penne (lisce) less.',
    facts: [['doc', '1865', 'Giovanni Battista Capurro of San Martino d’Albaro, Genoa, obtained a patent for a machine that cut pasta on the diagonal.', W + 'Penne'],
            ['rep', '', 'Where the shape itself first appeared is not documented.', W + 'Penne']],
    canon: [] },
  { id: 'rigatoni', fam: 'tubes', name: 'Rigatoni', means: 'From rigato, “ridged, lined”', region: 'Lazio; central and southern Italy', reg: ['12'], pin: PIN.roma, stamp: [242, 372], dough: 'Durum wheat semolina and water, dried', size: 'Wide tube, square-cut ends, always ridged', sauces: ['pecorino', 'ragu', 'tomato'], pairs: ['con la pajata', 'alla carbonara', 'alla gricia', 'with ragù'],
    why: 'A wide ridged tube does two jobs. The hollow fills with chunky sauce, and the ridges hold grated cheese and sauce that slide off smooth ziti.',
    facts: [['rep', '', 'Ridges help sauce and grated cheese cling better than on smooth ziti.', W + 'Rigatoni'],
            ['rep', '', 'The sources disagree on a home: the list of pastas says Lazio, the article says central and southern Italy, especially Sicily.', W + 'List_of_pasta']],
    canon: ['carbonara'] },
  { id: 'paccheri', fam: 'tubes', name: 'Paccheri', means: 'From Neapolitan paccharia, “slaps”', region: 'Naples, Campania', reg: ['15'], pin: PIN.napoli, stamp: [348, 448], dough: 'Durum wheat semolina and water, dried', size: 'Large, short, smooth tubes', sauces: ['sea', 'ragu', 'tomato'], pairs: ['with seafood', 'with Neapolitan ragù', 'stuffed and baked'],
    why: 'Big, smooth and open, so they hold whole pieces: mussels, squid rings, chunks of slow-cooked meat. They often slump while cooking, which folds sauce inside.',
    facts: [['rep', '', 'Naples. “Large tube pasta often topped with sauce or stuffed.” The name may come from paccharia, slaps, or from the slapping sound.', W + 'List_of_pasta']],
    canon: ['ragu-napoletano'] },
  { id: 'garganelli', fam: 'tubes', name: 'Garganelli', means: 'Often linked to garganel, a chicken’s gullet in dialect (unconfirmed)', region: 'Romagna, around Imola', reg: ['08'], pin: PIN.imola, stamp: [330, 186], dough: 'Egg and soft wheat flour', size: 'Egg-pasta squares rolled corner to corner on a ridged comb', sauces: ['ragu', 'butter'], pairs: ['with ragù', 'with peas and prosciutto', 'with duck ragù'],
    why: 'Rolled on a ridged comb (pettine): the ridges run around the tube and the corners overlap in a seam. Egg dough, ridges and a hollow together grip a meat ragù or butter with peas and ham.',
    facts: [['rep', '', 'Emilia-Romagna. The Wikipedia article is short, relies on one source and dates nothing.', W + 'Garganelli'],
            ['legend', '', 'In Imola they say a cardinal’s cook invented them in the 18th century, when a cat ate the filling for her cappelletti and she rolled the empty squares instead. A local story, no document.', '']],
    canon: [] },
  // twists
  { id: 'fusilli', fam: 'twists', name: 'Fusilli', means: '“Little spindles”, from fuso', region: 'Southern Italy, Campania', reg: ['15'], pin: PIN.avellino, stamp: [388, 254], claim: true, dough: 'Durum wheat semolina and water', size: 'Short spiral, wound round a thin rod', sauces: ['ragu', 'tomato', 'pesto'], pairs: ['with Neapolitan genovese (onion and meat)', 'with ragù', 'with beans'],
    why: 'A spiral is a set of grooves. Thick sauces and small pieces collect between the turns and come up with every forkful.',
    facts: [['rep', '', 'Southern Italy. Made by hand by wrapping dough round a thin rod; in Campania served with genovese sauce or beans.', W + 'Fusilli'],
            ['theory', '', 'Believed to be of Arab derivation, linked to busiata and the Arabic bus, “thin reed”. Stated as a belief, not shown.', W + 'Fusilli']],
    canon: [] },
  { id: 'busiate', fam: 'twists', name: 'Busiate', means: 'From busa, the stem of a grass the dough is wound around', region: 'Trapani, Sicily', reg: ['19'], pin: PIN.trapani, stamp: [214, 522], dough: 'Durum wheat semolina and water', size: 'Long open corkscrew', sauces: ['pesto', 'tomato'], pairs: ['pesto alla trapanese (almonds, tomato, garlic, basil)'],
    why: 'Wound diagonally round a thin stem, the corkscrew keeps open channels. They catch a grainy, raw sauce of crushed almonds and tomato that would slide off a smooth strand.',
    facts: [['rep', '', 'Province of Trapani; also made in Calabria. Coiled diagonally round a twig of Ampelodesmos grass (busa).', W + 'Busiate']],
    canon: [] },
  { id: 'trofie', fam: 'twists', name: 'Trofie', means: 'Uncertain: maybe Ligurian strufuggiâ, “to rub”, or Greek for “to twist”', region: 'Sori and the Golfo Paradiso, Liguria', reg: ['07'], pin: PIN.sori, stamp: [88, 245], dough: 'Flour and water, rubbed by hand', size: '2–3 cm long, about 4 mm thick, tapered ends', sauces: ['pesto'], pairs: ['al pesto, often with potatoes and green beans'],
    why: 'Each piece is rubbed and twisted into a tight coil with pointed ends. Pesto is a paste, not a liquid, and it gets caught in the twists.',
    facts: [['doc', '2019', '“Trofie di Sori” received De.Co. status, a municipal designation of origin.', W + 'Trofie'],
            ['trad', '', 'Believed to have originated in Sori. Not common in Genoa until the mid-20th century.', W + 'Trofie']],
    canon: ['pesto-genovese'] },
  // cups
  { id: 'orecchiette', fam: 'cups', name: 'Orecchiette', means: '“Little ears”', region: 'Puglia, around Bari', reg: ['16'], pin: PIN.bari, stamp: [470, 280], dough: 'Durum wheat semolina and water', size: 'About 2.5 cm, thin centre, thick rough rim', sauces: ['oil', 'tomato', 'ragu'], pairs: ['alle cime di rapa (turnip tops)', 'al sugo', 'with rabbit ragù (Cisternino)'],
    why: 'Dragged across the board with a knife, then turned over the thumb: smooth inside, rough outside. The cup catches bits of turnip tops, anchovy and garlic; the rough back holds the oil.',
    facts: [['rep', '16th c.', 'A 16th-century manuscript at the Church of San Nicola in Bari is reported to mention them. In Apulia from at least the 12th–13th century.', W + 'Orecchiette'],
            ['theory', '', 'Another view: brought from Provence by the Angevins in the 13th century. Still debated.', W + 'Orecchiette'],
            ['trad', '', 'In Bari’s old town, women still make them by hand in the street.', W + 'Orecchiette']],
    canon: ['orecchiette-cime-di-rapa'] },
  { id: 'conchiglie', fam: 'cups', name: 'Conchiglie', means: '“Seashells”', region: 'Southern Italy (a claim)', reg: [], pin: PIN.napoli, stamp: [256, 424], claim: true, dough: 'Durum wheat semolina and water, dried', size: 'Shells, from small conchigliette to large conchiglioni', sauces: ['ragu', 'tomato'], pairs: ['with meat sauce and peas', 'with sausage', 'stuffed (conchiglioni)'],
    why: 'A shell is a spoon. The opening scoops peas, crumbled sausage and thick sauce, and the ridges on the back hold the rest.',
    facts: [['theory', '', 'Origin “claimed to have been traced back to southern Italy”. No place or date.', W + 'Conchiglie'],
            ['doc', '2021', 'A pasta maker apologised for reviving “abissine”, a Fascist-era name for the shell, and dropped it.', W + 'Conchiglie']],
    canon: [] },
  { id: 'malloreddus', fam: 'cups', name: 'Malloreddus', means: 'Maybe Latin mallolus, “a lump of dough”, or Sardinian malloru, “bull”: little calves', region: 'Medio Campidano, Sardinia', reg: ['20'], pin: PIN.campidano, stamp: [62, 446], dough: 'Durum wheat semolina and water, often with saffron', size: 'About 2 cm, ribbed shells', sauces: ['ragu', 'tomato', 'pecorino'], pairs: ['alla campidanese (sausage ragù, saffron, pecorino sardo)', 'with butter and pecorino'],
    why: 'Each piece is pressed across a straw basket (su ciuliri), which gives fine ribs and a curl. The curl holds crumbs of sausage, the ribs hold the saffron tomato sauce and grated pecorino.',
    facts: [['rep', '', 'Typical of Medio Campidano. Pressed on a straw basket or a ridged wooden board.', W + 'Malloreddus'],
            ['theory', '', 'Two possible origins for the name, neither proven.', W + 'Malloreddus']],
    canon: ['malloreddus'] },
  // pinched & stamped
  { id: 'farfalle', fam: 'pinched', name: 'Farfalle', means: '“Butterflies”; strichetti in Emilia-Romagna', region: 'Lombardy and Emilia-Romagna', reg: ['03', '08'], pin: PIN.milano, stamp: [96, 50], dough: 'Durum wheat semolina, or egg dough for strichetti', size: 'Rectangle, crimped edges, pinched centre', sauces: ['butter', 'tomato'], pairs: ['with butter and peas', 'with light tomato', 'in summer salads'],
    why: 'The pinched centre stays firmer than the thin wings, so each piece has two textures. Light, smooth sauces suit it, and the folds hold peas and small dice.',
    facts: [['rep', '16th c.', 'Said to date back to the 16th century in Lombardy and Emilia-Romagna. No document is cited.', W + 'Farfalle']],
    canon: [] },
  { id: 'corzetti', fam: 'pinched', name: 'Corzetti', means: 'After the corzetto, a 14th-century Genoese coin', region: 'Liguria, and around Novi Ligure', reg: ['07'], pin: PIN.genova, stamp: [36, 266], dough: 'Flour, water or egg; stamped with a carved wooden die', size: 'Flat discs stamped on both sides', sauces: ['pesto', 'ragu', 'butter'], pairs: ['with walnut sauce', 'with marjoram and pine nuts', 'with tocco de funzi (mushroom sauce)'],
    why: 'A flat disc exists to show its stamp, so it gets sauces that coat without hiding it: walnut sauce, pine nuts and marjoram, or a light mushroom or meat tocco.',
    facts: [['rep', 'Middle Ages', 'Originated in Liguria in the Middle Ages; no exact date.', W + 'Corzetti'],
            ['trad', '', 'Old stamps were carved with family arms, crosses and flowers, like a coin’s two faces.', '']],
    canon: [] },
  // filled
  { id: 'tortellini', fam: 'filled', name: 'Tortellini', means: 'Little tortelli, from torta, “pie”', region: 'Bologna and Modena (disputed)', reg: ['08'], pin: PIN.modena, stamp: [176, 60], dough: 'Egg and soft wheat flour', size: 'Tiny rings, folded round a fingertip', sauces: ['broth', 'butter'], pairs: ['in brodo (capon broth)', 'with butter and sage (tortelloni)'],
    why: 'Tiny, with a rich meat filling. A clear capon broth carries the filling without hiding it, and every ring brings up a sip of broth. In Bologna the answer is broth.',
    facts: [['doc', '1570', 'Bartolomeo Scappi publishes a recipe for “tortelletti”.', W + 'Tortellini'],
            ['doc', '1974', 'An official recipe is registered at the Bologna Chamber of Commerce.', W + 'Tortellini'],
            ['legend', '', 'An innkeeper in Castelfranco Emilia spied Venus through a keyhole and shaped the pasta after her navel. A 19th-century legend.', W + 'Tortellini']],
    canon: ['tortellini'] },
  { id: 'agnolotti', fam: 'filled', name: 'Agnolotti del plin', means: 'Plin is Piedmontese for “pinch”', region: 'Piedmont, Langhe and Monferrato', reg: ['01'], pin: PIN.langhe, stamp: [40, 148], dough: 'Egg and soft wheat flour', size: 'Thumbnail-sized pillows, pinched and cut with a fluted wheel', sauces: ['butter', 'ragu'], pairs: ['with butter and sage', 'with roast juices (sugo d’arrosto)', 'al tovagliolo: plain, in a napkin'],
    why: 'Small and full of roast meat, so the best sauces are the roast’s own juices or melted butter and sage. Nothing that competes with the filling.',
    facts: [['rep', '', 'Agnolotti are listed for Piedmont; the del plin version is not described.', W + 'List_of_pasta'],
            ['trad', '', 'Filled with leftover roast meat and greens, pinched between the fillings and cut with a fluted wheel.', '']],
    canon: ['agnolotti-del-plin'] },
];
export const FAMS: Record<FamKey, [string, string]> = {
  strands: ['Strands', 'for sauces that coat'],
  ribbons: ['Ribbons', 'egg dough for ragù and butter'],
  tubes: ['Tubes', 'hollows for chunky sauces'],
  twists: ['Twists', 'grooves for pastes and bits'],
  cups: ['Cups & shells', 'scoops for small pieces'],
  pinched: ['Pinched & stamped', 'two textures, or a picture'],
  filled: ['Filled', 'the filling is the point'],
};
export const TAGS: Record<Evidence, string> = { doc: 'Documented', rep: 'Reported', trad: 'Tradition', theory: 'Theory', legend: 'Legend' };

