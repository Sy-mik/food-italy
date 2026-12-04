// „Strange pizzas”: pizze, które dziwią turystów, a we włoskich pizzeriach są zwyczajne.
// Treść z prototypu prototypes/strange-pizza-menu.html (źródła sprawdzone przy prototypie).
// Każde zdanie ma oznaczenie: src (link), gen (wiedza ogólna), told (opowieść), unk (nie ustalono).

export type Mark = 'src' | 'gen' | 'told' | 'unk';
export type Tag = 'kids' | 'names' | 'fish' | 'regional' | 'sweet';
export type Topping = [string, number];
export interface Draw { sauce?: 'red' | 'white' | 'dough'; cheese?: 'mozz' | 'mozz-light' | 'provola' | 'none'; top?: Topping[] }
export interface Pizza {
  id: string; name: string; it: string; tags: Tag[]; shock: number; shrug: number;
  blurb: string; tourist: string; chef: string;
  /** Druga strona żartu: co dostaniesz, zamawiając po swojemu (przycisk pod pizzą). */
  expect?: { label: string; back: string; draw: Draw };
  where: [Mark, string];
  facts: ([Mark, string] | [Mark, string, keyof typeof SRC])[];
  draw: Draw; plate?: 'box'; shape?: 'fritta';
}

export const SRC = {
  sky:   { label: 'Sky TG24, 2023 (Deliveroo ranking)', url: 'https://tg24.sky.it/lifestyle/2023/01/17/giornata-mondiale-pizza-piu-amate-italia' },
  sdgW:  { label: 'Scatti di Gusto, 2021', url: 'https://www.scattidigusto.it/pizza-wurstel-patatine-pizzeria-pizza-napoletana' },
  sdgW2: { label: 'Scatti di Gusto, 2015', url: 'https://www.scattidigusto.it/migliore-pizza-wurstel-patatine' },
  lnk:   { label: 'Linkiesta, 2024', url: 'https://www.linkiesta.it/2024/11/per-ordinare-una-napoletana-serve-un-vocabolario/' },
  sdgK:  { label: 'Scatti di Gusto, 2021', url: 'https://www.scattidigusto.it/pizza-kebab-fatta-in-casa' },
  sdgT:  { label: 'Scatti di Gusto, 2023', url: 'https://www.scattidigusto.it/2023/05/31/pizza-tonno-e-cipolla-palazzo-petrucci-napoli/' },
};

export const PIZZAS: Pizza[] = [
  { id: 'wurstel', name: 'Würstel e patatine', it: 'frankfurters and french fries',
    tags: ['kids'], shock: 5, shrug: 3,
    blurb: 'Tomato, mozzarella, sliced frankfurters and a heap of fries, baked right on top. It is on almost every pizzeria menu, and children order it.',
    tourist: 'FRIES?! ON A PIZZA?!', chef: 'Seventh most ordered. Next!',
    where: ['src', 'All over Italy, as the standard kids\' pizza. It was 7th in Deliveroo\'s 2023 Italian delivery ranking.'],
    facts: [
      ['src', 'Deliveroo\'s 2023 Italian delivery ranking puts it 7th, "loved above all by children".', 'sky'],
      ['src', 'Called "a passe-partout needed on any menu to attract children, and their parents with them".', 'sdgW'],
      ['src', 'Not everyone shrugs: pizzaiolo Gino Sorbillo campaigned to take it off menus, calling it "pizza spazzatura" (junk pizza).', 'sdgW2'],
    ],
    draw: { sauce: 'red', cheese: 'mozz', top: [['wurstel', 10], ['fry', 20]] } },

  { id: 'tonno', name: 'Tonno e cipolla', it: 'tuna and onion',
    tags: ['fish'], shock: 4, shrug: 1,
    blurb: 'Canned tuna and sliced (often red) onion over tomato and mozzarella. Breaks the "no fish with cheese" rule visitors were told about, and nobody minds.',
    tourist: 'TUNA. FROM A CAN?', chef: 'Since forever, signore.',
    where: ['gen', 'Standard on menus across Italy, north and south. No ranking data found for it; it isn\'t in the 2023 delivery top ten.'],
    facts: [
      ['gen', 'A fixture of ordinary pizzeria menus, often with sweetcorn as "tonno e mais" too.'],
      ['src', 'A Naples pizzeria (Palazzo Petrucci) put a Tonno e cipolla on its 2023 menu, built on the Sicilian dish "tunnina ca\' cipuddata".', 'sdgT'],
      ['gen', 'The "never cheese with fish" rule is real for pasta, but pizzerias happily ignore it.'],
    ],
    draw: { sauce: 'red', cheese: 'mozz', top: [['tuna', 15], ['onion', 11]] } },

  { id: 'diavola', name: 'Diavola', it: '"the devil\'s one": spicy salami',
    tags: ['names'], shock: 3, shrug: 0,
    blurb: 'What visitors call a pepperoni pizza. Ask for "peperoni" in Italy and you get bell peppers, because that\'s what the word means. The spicy salami one is the Diavola.',
    tourist: 'I ORDERED PEPPERONI!', chef: 'And peperoni you got.',
    expect: { label: 'Show what "peperoni" gets you', back: 'Back to the Diavola',
      draw: { sauce: 'red', cheese: 'mozz', top: [['pepper', 16]] } },
    where: ['src', 'Everywhere. The Diavola was the 2nd most ordered delivery pizza in Italy in 2023, after the Margherita.'],
    facts: [
      ['src', 'Second only to the Margherita in Deliveroo\'s 2023 Italian ranking.', 'sky'],
      ['gen', 'Peperoni = bell peppers; peperoncino = chilli. "Pepperoni" with a double p isn\'t an Italian word.'],
      ['gen', 'The salami is usually salame piccante; in Naples, often spicy Neapolitan salami.'],
    ],
    draw: { sauce: 'red', cheese: 'mozz', top: [['salame', 13], ['chili', 30]] } },

  { id: 'napoletana', name: 'Napoletana', it: 'means something else in Naples',
    tags: ['names', 'fish'], shock: 3, shrug: 1,
    blurb: 'Outside Naples, a "Napoletana" is a Margherita with anchovies and oregano. In Naples, add capers and they call it a "Romana". In parts of the North, a "Romana" is tomato, garlic and olives with no mozzarella at all.',
    tourist: 'NAPOLETANA... IN NAPLES?', chef: 'Here? That\'s a Romana.',
    expect: { label: 'Show the Naples "Romana"', back: 'Back to the Napoletana',
      draw: { sauce: 'red', cheese: 'mozz', top: [['anchovy', 7], ['caper', 22], ['oregano', 40]] } },
    where: ['src', 'Rome and the North use "Napoletana" for the anchovy pizza. In Naples the same pizza, with capers, is a "Romana".'],
    facts: [
      ['src', '"A Napoletana is a Margherita with anchovies and oregano, which in Naples, with capers added, becomes a Romana."', 'lnk'],
      ['src', 'Pizzaiolo Peppe Starita: "in Naples the Napoletana doesn\'t exist". The local flagship is the Marinara.', 'lnk'],
      ['src', 'In the North a "Romana" can be red only, with garlic and olives and no mozzarella.', 'lnk'],
    ],
    draw: { sauce: 'red', cheese: 'mozz', top: [['anchovy', 7], ['oregano', 40]] } },

  { id: 'kebab', name: 'Pizza kebab', it: 'with kebab meat, sauce and fries',
    tags: ['kids'], shock: 5, shrug: 4, plate: 'box',
    blurb: 'Kebab meat on a pizza, often finished with mayonnaise, ketchup and fries. Italians argue about it too, which is why the shrug meter is high: here even locals raise an eyebrow.',
    tourist: 'IS THIS... ALLOWED?', chef: 'Allowed? It\'s trending.',
    where: ['unk', 'Not established. Sold by many pizzerias and pizza-kebab shops, but we found no data on where it\'s most common.'],
    facts: [
      ['src', 'Described in 2021 as "a trend, growing", "served in many pizzerias with mayonnaise, ketchup and fries".', 'sdgK'],
      ['src', 'The same article credits a Domino\'s "Beef Doner Kebab Pizza" (late 2020) with part of the boom.', 'sdgK'],
      ['gen', 'Pizza-and-kebab takeaways are a common sight in Italian towns.'],
    ],
    draw: { sauce: 'red', cheese: 'mozz', top: [['kebab', 18], ['fry', 8], ['drizzle', 1]] } },

  { id: 'patate', name: 'Patate e rosmarino', it: 'potato and rosemary, no tomato',
    tags: ['regional'], shock: 4, shrug: 0,
    blurb: 'Thin slices of potato, olive oil, salt and rosemary on a white base. Carbs on carbs, and one of the best things in a Roman pizza al taglio shop.',
    tourist: 'POTATOES ON BREAD??', chef: 'Best slice in the shop.',
    where: ['gen', 'Most at home in Rome\'s pizza al taglio (by-the-slice) shops; also common in bakeries elsewhere.'],
    facts: [
      ['gen', 'A classic of Roman pizza al taglio, sold by weight.'],
      ['gen', 'Usually a "pizza bianca": no tomato. Some versions add mozzarella.'],
    ],
    draw: { sauce: 'white', cheese: 'none', top: [['potato', 16], ['rosemary', 22]] } },

  { id: 'bismarck', name: 'Bismarck', it: 'ham and a whole egg',
    tags: [], shock: 3, shrug: 0,
    blurb: 'Tomato, mozzarella, cooked ham and an egg cracked on top before baking, so the yolk stays runny. Breakfast that wandered into dinner.',
    tourist: 'THERE\'S AN EGG LOOKING AT ME', chef: 'Break the yolk. Dip the crust.',
    where: ['unk', 'On many menus across Italy. We couldn\'t establish where it\'s most common.'],
    facts: [
      ['gen', 'Egg on pizza is a standard menu option in Italy; "Bismarck" is the usual name.'],
      ['told', 'The name is said to come from Otto von Bismarck\'s liking for fried eggs on everything. We found no source for this.'],
    ],
    draw: { sauce: 'red', cheese: 'mozz', top: [['ham', 6], ['egg', 1]] } },

  { id: 'friarielli', name: 'Salsiccia e friarielli', it: 'sausage and bitter greens',
    tags: ['regional'], shock: 2, shrug: 0,
    blurb: 'Crumbled sausage and friarielli, a bitter leafy green cooked with garlic and chilli, usually on a white base with smoked provola. Less "weird" than "why is my pizza green?".',
    tourist: 'WHY IS IT GREEN?', chef: 'Because it\'s Naples.',
    where: ['gen', 'Naples and Campania above all. Elsewhere you\'ll see it with "cime di rapa" (turnip tops).'],
    facts: [
      ['gen', 'Friarielli is the Neapolitan name for the young shoots of broccoli rabe.'],
      ['src', 'Sausage pizzas ("salsiccia") were 9th in Deliveroo\'s 2023 Italian ranking.', 'sky'],
    ],
    draw: { sauce: 'white', cheese: 'provola', top: [['leaf', 22], ['sausage', 14]] } },

  { id: 'pere', name: 'Pere e gorgonzola', it: 'pear, gorgonzola and walnuts',
    tags: ['sweet'], shock: 4, shrug: 1,
    blurb: 'Fruit on pizza is not banned in Italy. It just tends to be pear, with blue cheese and walnuts. The Italian saying "al contadino non far sapere quanto è buono il formaggio con le pere" is about exactly this pairing.',
    tourist: 'FRUIT?! BUT YOU SAID...', chef: 'Pineapple. I said pineapple.',
    where: ['unk', 'Common on menus with "gourmet" or white pizzas. We couldn\'t establish a region.'],
    facts: [
      ['gen', 'Pear with gorgonzola (or pecorino) is a classic Italian pairing; on pizza it\'s usually a white base.'],
      ['src', 'Even pineapple appears on some menus, filed under "American style" with ham or pancetta.', 'sky'],
    ],
    draw: { sauce: 'white', cheese: 'mozz-light', top: [['pear', 8], ['gorgo', 11], ['walnut', 8]] } },

  { id: 'fritta', name: 'Pizza fritta', it: 'deep-fried pizza',
    tags: ['regional'], shock: 3, shrug: 0, shape: 'fritta',
    blurb: 'A stuffed dough half-moon dropped in hot oil: ricotta, pork cracklings (cicoli), provola, a little tomato. Older than many baked pizzas you know.',
    tourist: 'THEY FRIED IT?!', chef: 'Who said pizza needs an oven?',
    where: ['gen', 'Naples, as street food from friggitorie and pizzerias.'],
    facts: [
      ['gen', 'A Neapolitan street-food classic, often sold folded in paper.'],
      ['gen', 'Typical filling: ricotta, cicoli, provola and tomato.'],
    ],
    draw: {} },

  { id: 'nutella', name: 'Pizza alla Nutella', it: 'pizza dough with hazelnut cream',
    tags: ['sweet', 'kids'], shock: 2, shrug: 0,
    blurb: 'Plain baked dough, spread with Nutella and dusted with sugar, or folded into a calzone. The pizzeria\'s answer to dessert.',
    tourist: 'DESSERT... PIZZA?', chef: 'Leave room.',
    where: ['gen', 'Dessert pizzas with Nutella are common across Italy.'],
    facts: [
      ['gen', 'Sold as a pizza or folded calzone with Nutella, sometimes with powdered sugar or fruit.'],
    ],
    draw: { sauce: 'dough', cheese: 'none', top: [['nutella', 1], ['sugar', 90]] } },
];

export const TAGNAMES: Record<Tag, string> = { kids: "Kids' table", names: 'Name trap', fish: 'Fish + cheese', regional: 'Regional', sweet: 'Fruit & sweet' };
export const BADGE: Record<Mark, [string, string]> = { src: ['src', 'Sourced'], gen: ['gen', 'General knowledge'], told: ['told', 'Told'], unk: ['unk', 'Not established'] };
