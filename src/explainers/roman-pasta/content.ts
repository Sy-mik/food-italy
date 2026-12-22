// Treść diagramu „What's in it” dla past rzymskich. Sam tekst i dane: rysowanie jest w diagram.ts.

export const ORDER = ['cacio', 'gricia', 'carbonara', 'amatriciana'] as const;
export type DishKey = (typeof ORDER)[number];

/** Które danie z bazy otwiera którą planszę (gricia nie ma jeszcze własnego wpisu w danych). */
export const DISH_BY_ID: Record<string, DishKey> = {
  'cacio-e-pepe': 'cacio',
  gricia: 'gricia',
  carbonara: 'carbonara',
  amatriciana: 'amatriciana',
};

export interface DishInfo {
  name: string;
  it: string;
  tab: string;
  formula: string;
  lead: string;
  origin: string;
  method: string[];
  never: string[];
}

export const DISHES: Record<DishKey, DishInfo> = {
  cacio: {
    name: 'Cacio e pepe', it: 'Tonnarelli cacio e pepe', tab: 'Tab. I',
    formula: 'pecorino + pepper',
    lead: 'Two ingredients and one emulsion. The shepherds’ pasta, and the base the other three are built on.',
    origin: 'Food of the shepherds of the Roman countryside and the Apennines: aged pecorino and dried peppercorns kept for weeks on the move. “Cacio” is central-Italian dialect for cheese.',
    method: [
      'Toast crushed pepper in a dry pan, then loosen it with a ladle of pasta water.',
      'Cook the pasta in little water so it gets starchy, and drain it two minutes early.',
      'Finish the pasta in the pepper pan, then take the pan off the heat.',
      'Whisk pecorino with lukewarm pasta water into a paste and toss it through until creamy.',
    ],
    never: ['cream', 'butter', 'Parmigiano'],
  },
  gricia: {
    name: 'Gricia', it: 'Rigatoni alla gricia', tab: 'Tab. II',
    formula: 'cacio e pepe + guanciale',
    lead: 'Cacio e pepe with guanciale. Also called the “white amatriciana”: it is what amatriciana was before tomatoes reached the mountains.',
    origin: 'The name is usually traced to Grisciano, a village near Amatrice, or to the “gricio”, the keeper of an old Roman general store.',
    method: [
      'Render the guanciale slowly from a cold pan until the fat turns clear and the edges crisp.',
      'Finish the starchy pasta in the guanciale fat with a ladle of pasta water.',
      'Off the heat, add pecorino and pepper and toss until fat and cheese turn into a glossy sauce.',
    ],
    never: ['cream', 'garlic', 'onion'],
  },
  carbonara: {
    name: 'Carbonara', it: 'Spaghetti alla carbonara', tab: 'Tab. III',
    formula: 'gricia + egg',
    lead: 'Gricia with egg. The youngest of the four, and the one people argue about most.',
    origin: 'First appears in print in the early 1950s. Nobody knows its origin for sure: theories range from the charcoal burners (carbonari) of the Apennines to the egg and bacon rations of American soldiers in Rome.',
    method: [
      'Render the guanciale until crisp and keep the fat.',
      'Beat the yolks (one per person, plus one whole egg) with pecorino and plenty of pepper.',
      'Toss the pasta with the guanciale and its fat, then take the pan off the heat.',
      'Add the egg mixture with a splash of pasta water and keep tossing. It should turn into a cream, not scrambled egg.',
    ],
    never: ['cream', 'garlic', 'onion'],
  },
  amatriciana: {
    name: 'Amatriciana', it: 'Bucatini all’amatriciana', tab: 'Tab. IV',
    formula: 'gricia + tomato',
    lead: 'Gricia with tomato and a splash of white wine. Born in Amatrice, adopted by Rome.',
    origin: 'From Amatrice, a mountain town in the province of Rieti, which belonged to Abruzzo until 1927. Tomato joined the shepherds’ gricia in the 18th–19th century. Since 2020 “Amatriciana tradizionale” has been an EU Traditional Speciality Guaranteed.',
    method: [
      'Fry the guanciale in a little olive oil until golden, then deglaze with white wine.',
      'Lift the guanciale out so it stays crisp, add peeled tomatoes and simmer for about 15 minutes.',
      'Return the guanciale, toss in the pasta, and finish off the heat with pecorino.',
    ],
    never: ['garlic', 'onion', 'cream'],
  },
};

export type PartId = 'pepper' | 'pecorino' | 'guanciale' | 'wine' | 'sauce' | 'pasta' | 'water' | 'bowl';
/** Tekst wspólny dla wszystkich dań albo osobny dla każdego (`_` = domyślny). */
export type PerDish = string | Partial<Record<DishKey | '_', string>>;

export interface Part {
  id: PartId;
  /** Po której stronie planszy stoi podpis. */
  side: 'L' | 'R';
  /** Wysokość warstwy na rozłożonym widoku (jednostki viewBox). */
  y: number;
  in: readonly DishKey[];
  name: PerDish;
  it: PerDish;
  role: PerDish;
  qty: PerDish;
  why: PerDish;
  watch: PerDish;
  /** Wyjaśnienie, gdy części nie ma w oglądanym daniu. */
  absentNote?: PerDish;
}

/** Części od góry do dołu rozłożonego widoku. */
export const PARTS: Part[] = [
  { id: 'pepper', side: 'R', y: 88, in: ORDER,
    name: { _: 'Black pepper', amatriciana: 'Pepper or chilli' }, it: { _: 'Pepe nero', amatriciana: 'Pepe nero o peperoncino' },
    role: { _: 'Freshly crushed and generous: heat and aroma.', cacio: 'Half of the dish. Toasted and crushed coarse, it gives heat and aroma.', amatriciana: 'Black pepper or dried chilli: Amatrice’s own recipe allows either.' },
    qty: { _: 'To taste, generously', cacio: '≈ 2–3 g per person' },
    why: 'Peppercorns keep for months, which made them shepherd food. Toasting them in a dry pan wakes up the oils before any water goes in.',
    watch: 'Pre-ground pepper tastes of dust. Crush whole peppercorns just before cooking.' },
  { id: 'pecorino', side: 'L', y: 180, in: ORDER,
    name: 'Pecorino Romano', it: { _: 'Pecorino Romano DOP', amatriciana: 'Pecorino (di Amatrice)' },
    role: { _: 'Salt, tang and body. Melted into starchy water it becomes the sauce.', carbonara: 'Beaten into the eggs: it seasons them and thickens the cream.', amatriciana: 'Grated over at the end, so the tomato stays bright and the cheese stays sharp.' },
    qty: { _: '≈ 30–40 g per person', cacio: '≈ 50 g per person' },
    why: 'A hard sheep’s-milk cheese aged at least five months. Despite the name, most of it is now made in Sardinia; the DOP area also covers Lazio and the province of Grosseto.',
    watch: 'Above about 65 °C its proteins clump into strings. Mix it with lukewarm water first and add it off the heat.' },
  { id: 'guanciale', side: 'L', y: 272, in: ['gricia', 'carbonara', 'amatriciana'],
    name: 'Guanciale', it: 'Guanciale',
    role: 'Cured pork cheek. Its fat is the cooking fat, its crisp bits the crunch.',
    qty: '≈ 30–40 g per person',
    why: 'Salted, peppered and aged for about three months. Cheek fat melts sweeter and cleaner than belly fat, and the pieces stay crisp outside and tender inside.',
    watch: 'Pancetta or bacon is the usual substitute and the usual argument. Smoked bacon changes the dish completely.',
    absentNote: { cacio: 'Cacio e pepe has no meat at all. Add guanciale and you get gricia.' } },
  { id: 'wine', side: 'R', y: 272, in: ['amatriciana'],
    name: 'Dry white wine', it: 'Vino bianco secco',
    role: 'Deglazes the guanciale pan before the tomato goes in.',
    qty: 'A splash',
    why: 'Its acidity cuts through the pork fat and picks up the browned bits from the bottom of the pan.',
    watch: 'Let it evaporate completely, or the sauce tastes sharp.',
    absentNote: 'Only amatriciana uses wine, to deglaze the pan before the tomato.' },
  { id: 'sauce', side: 'R', y: 366, in: ORDER,
    name: { cacio: 'Cacio cream', gricia: 'Fat & pecorino glaze', carbonara: 'Egg & pecorino cream', amatriciana: 'Tomato sugo' },
    it: { cacio: 'Crema di cacio e pepe', gricia: 'Emulsione di grasso e pecorino', carbonara: 'Crema di uova e pecorino', amatriciana: 'Sugo di pomodoro' },
    role: { cacio: 'An emulsion of pecorino, pepper and starchy water. No butter, no cream.', gricia: 'Rendered guanciale fat bound with pecorino and pasta water.', carbonara: 'Yolks, pecorino and pepper, set gently by the heat of the pasta.', amatriciana: 'Peeled tomatoes cooked down in the guanciale fat.' },
    qty: { cacio: 'Made in the pan', gricia: 'Made in the pan', carbonara: '1 yolk per person + 1 whole egg', amatriciana: '≈ 100 g tomatoes per person' },
    why: { cacio: 'Starch from the pasta water coats the cheese proteins and stops them clumping, so the cheese stays a smooth, pourable cream.', gricia: 'The same emulsion as cacio e pepe, with pork fat in it: richer and glossier.', carbonara: 'Egg yolk thickens at about 65–70 °C. The heat of the pasta is just enough to turn it into a custard-like coating.', amatriciana: 'Tomato’s acidity balances the fat and the salty cheese. Plum tomatoes such as San Marzano are typical.' },
    watch: { cacio: 'Too hot and it splits into strings, too cold and it stays grainy. Work off the heat.', gricia: 'Too much fat in the pan makes it greasy. Pour some off before the cheese goes in.', carbonara: 'Cream is not part of the recipe. If the pan is still on the heat, the eggs scramble.', amatriciana: 'No onion and no garlic, according to Amatrice’s own recipe.' } },
  { id: 'pasta', side: 'L', y: 462, in: ORDER,
    name: { cacio: 'Tonnarelli', gricia: 'Rigatoni', carbonara: 'Spaghetti', amatriciana: 'Bucatini' },
    it: { _: 'Pasta secca', cacio: 'Pasta fresca all’uovo' },
    role: { cacio: 'Fresh egg pasta with a square cross-section, like spaghetti alla chitarra.', gricia: 'Wide ridged tubes of dried durum wheat.', carbonara: 'Long dried durum-wheat pasta. Rigatoni is the other Roman favourite.', amatriciana: 'Thick spaghetti with a hole through the middle, the Roman choice. Amatrice itself uses spaghetti.' },
    qty: { _: '≈ 100 g dried per person', cacio: '≈ 120 g fresh per person' },
    why: { cacio: 'The rough, porous surface holds the cream. Spaghetti is the everyday alternative.', gricia: 'The ridges and the hollow catch both the glaze and the bits of guanciale. Spaghetti is just as traditional.', carbonara: 'Bronze-cut spaghetti has a rough surface that the egg cream grips.', amatriciana: 'The hollow and the weight stand up to a tomato sauce.' },
    watch: { _: 'Drain it a minute or two early: it finishes cooking in the sauce.', amatriciana: 'Bucatini splash sauce when you twirl them. Wear something red.' } },
  { id: 'water', side: 'R', y: 558, in: ORDER,
    name: 'Pasta water', it: 'Acqua di cottura',
    role: 'The hidden ingredient. Its starch is what holds every one of these sauces together.',
    qty: 'A few ladles',
    why: 'Starch is an emulsifier: it lets fat, cheese and water mix into one smooth sauce. Cook the pasta in less water than usual and you get more of it.',
    watch: 'Salt the water lightly. Pecorino and guanciale are already salty.' },
  { id: 'bowl', side: 'L', y: 656, in: ORDER,
    name: 'Warm bowl', it: 'Piatto fondo caldo',
    role: 'Not an ingredient, but it changes the result.',
    qty: 'Warmed, one per person',
    why: 'These sauces tighten as they cool. Warm the bowls and eat at once.',
    watch: 'A Roman rule: the pasta does not wait for people, people wait for the pasta.' },
];

export const PART = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<PartId, Part>;

export const pick = (v: PerDish | undefined, dish: DishKey): string =>
  v == null ? '' : typeof v === 'string' ? v : (v[dish] ?? v._ ?? '');
/** Czy część ma w każdym daniu inną postać (sos, makaron). */
export const varies = (p: Part) => typeof p.name !== 'string' && !('_' in p.name);

/** Suwak temperatury sosu w carbonarze (próba, ?heat): strefy na skali 0–100, celowo bez stopni, bo dla samej carbonary
 *  nie mamy pomiaru. Liczby w dopisku są ze źródeł obok. */
export const HEAT_BANDS: { to: number; name: string; text: string }[] = [
  { to: 40, name: 'Too cool: thin and raw', text: 'The yolks have not thickened and the pecorino has not melted, so the sauce runs off the pasta.' },
  { to: 60, name: 'Just right: a silky cream', text: 'The yolks thicken and the pecorino melts into the starchy water. Off the heat, the hot pasta is enough.' },
  { to: 100, name: 'Too hot: scrambled', text: 'The yolks set into curds and the pecorino clumps. Take the pan off the heat before the eggs go in.' },
];
export const HEAT_SOURCES: { text: string; url: string }[] = [
  { text: 'pecorino in plain water clumps at about 65 °C, later with starch', url: 'https://arxiv.org/abs/2501.00536' },
  { text: 'yolks in a hollandaise curdle at about 70–77 °C', url: 'https://www.webexhibits.org/butter/sauces-egg.html' },
];

/** Wiersze tabeli porównawczej i część diagramu, do której prowadzą. */
export interface Row { label: string; part: PartId; in?: readonly DishKey[]; text?: (d: DishKey) => string }
export const ROWS: Row[] = [
  { label: 'Pecorino Romano', part: 'pecorino', in: ORDER },
  { label: 'Black pepper', part: 'pepper', in: ORDER },
  { label: 'Guanciale', part: 'guanciale', in: ['gricia', 'carbonara', 'amatriciana'] },
  { label: 'Egg', part: 'sauce', in: ['carbonara'] },
  { label: 'Tomato', part: 'sauce', in: ['amatriciana'] },
  { label: 'White wine', part: 'wine', in: ['amatriciana'] },
  { label: 'Starchy pasta water', part: 'water', in: ORDER },
  { label: 'Typical pasta', part: 'pasta', text: (d) => pick(PART.pasta.name, d) },
];

export const SOURCES: { label: string; url: string }[] = [
  { label: 'Carbonara', url: 'https://it.wikipedia.org/wiki/Pasta_alla_carbonara' },
  { label: 'Cacio e pepe', url: 'https://it.wikipedia.org/wiki/Pasta_cacio_e_pepe' },
  { label: 'Gricia', url: 'https://it.wikipedia.org/wiki/Pasta_alla_gricia' },
  { label: 'Amatriciana', url: 'https://it.wikipedia.org/wiki/Amatriciana' },
  { label: 'EU Regulation 2020/395', url: 'https://eur-lex.europa.eu/eli/reg_impl/2020/395/oj' },
];
