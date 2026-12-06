// Plansza „Inside a cantina” (PLAN-WINA krok 10, ogólna winiarnia bez nazw producentów). Kroki, temperatury, czasy maceracji
// i naczynia streszczone z it.wikipedia „Vinificazione”, a dwa sposoby na rosé z „Vino” (sprawdzone 7 grudnia 2026).
// Czasy dojrzewania win tylko z opisów w data/wines (każdy ma swoje źródła): minimum z disciplinare.

export const SRC = {
  vinif: 'https://it.wikipedia.org/wiki/Vinificazione',
  vino: 'https://it.wikipedia.org/wiki/Vino',
};

export type Path = 'red' | 'white' | 'rose';
export type Station = 'grapes' | 'crusher' | 'tank' | 'press' | 'cellar' | 'bottle';

export interface Step { station: Station; title: string; text: string[] }

const PICK: Step = { station: 'grapes', title: 'Harvest', text: ['Yeasts living on the grape skins will turn the sugar in the juice into alcohol: alcoholic fermentation.'] };
const CRUSH: Step = { station: 'crusher', title: 'Crushing and destemming', text: ['The grapes are crushed and, almost always, taken off their stalks. Red and white wines share this step.'] };

export const PATHS: Record<Path, { label: string; lead: string; steps: Step[] }> = {
  red: {
    label: 'Red', lead: 'Red wine ferments together with the skins. That contact gives it colour and tannin.',
    steps: [
      PICK, CRUSH,
      { station: 'tank', title: 'Maceration and fermentation', text: [
        'The juice ferments with the skins in it, usually at 26 to 30 °C. Alcohol and warmth draw colour (anthocyanins) and tannins out of the skins.',
        'This usually takes 6 to 10 days. Some fine wines macerate much longer, up to 40 days.',
      ] },
      { station: 'press', title: 'Drawing off and pressing', text: ['The wine is drawn off the solids (svinatura). The skins left behind are pressed to recover the wine still in them.'] },
      { station: 'cellar', title: 'Ageing', text: ['The wine goes into casks, barriques, stainless steel or other vessels to mature.'] },
      { station: 'bottle', title: 'Bottle', text: ['Many denominations set a minimum age before sale, often part of it in wood: see the chart below.'] },
    ],
  },
  white: {
    label: 'White', lead: 'White wine ferments without the skins. It can even be made from black grapes, once the skins are taken away.',
    steps: [
      PICK, CRUSH,
      { station: 'press', title: 'Separating and pressing', text: [
        'The juice is drained off the crushed grapes straight away (sgrondatura), and the skins go to the press. For quality wines whole bunches are often pressed directly instead.',
        'The juice is settled, filtered and clarified. It must be kept away from air, or it oxidises and turns the colour of chestnut broth.',
      ] },
      { station: 'tank', title: 'Fermentation', text: ['The clear juice ferments at 18 to 22 °C, usually in insulated double-walled tanks.'] },
      { station: 'cellar', title: 'Short rest', text: ['Most white wines are fresh and fragrant, made to drink young; a few are made for ageing.'] },
      { station: 'bottle', title: 'Bottle', text: [] },
    ],
  },
  rose: {
    label: 'Rosé', lead: 'Rosé gets only a little colour from the skins.',
    steps: [
      PICK, CRUSH,
      { station: 'tank', title: 'A short maceration', text: [
        'Juice and skins stay together for less than a day, then they are separated.',
        'Another way is the salasso: part of the juice is drawn off a red-wine tank while the skins are in it, and fermented like a white.',
      ] },
      { station: 'press', title: 'Pressing', text: ['From here on the wine is made like a white.'] },
      { station: 'cellar', title: 'Short rest', text: [] },
      { station: 'bottle', title: 'Bottle', text: [] },
    ],
  },
};

/** Długość maceracji i to, co zwykle z niej wychodzi (Vinificazione). */
export const MACERATION = [
  { from: 0, to: 1, label: 'Less than a day: usually a rosé' },
  { from: 3, to: 5, label: '3 to 5 days: usually a young wine, to drink soon' },
  { from: 7, to: 21, label: '7 to 21 days: usually a wine for long ageing' },
  { from: 22, to: 40, label: 'Up to 40 days: some fine wines' },
];

export const VESSELS = [
  { name: 'Terracotta', text: 'Clay amphorae are among the oldest wine vessels; some are still used in Georgia, where they are called kvevri.' },
  { name: 'Wood', text: 'Casks give aromas suited to wines for ageing. They are costly, need careful upkeep and are hard to cool.' },
  { name: 'Concrete', text: 'Cheap fixed vats in any shape. The inside must be lined, they are hard to clean and hard to cool.' },
  { name: 'Stainless steel', text: 'Light and easy to look after, it gives nothing to the wine and is easy to keep at a set temperature.' },
];

/** Minimalne dojrzewanie: razem i w drewnie, w miesiącach (z opisów win). */
export const AGEING: { id: string; total: number; wood: number }[] = [
  { id: 'brunello-di-montalcino', total: 60, wood: 24 },
  { id: 'barolo', total: 38, wood: 18 },
  { id: 'malanotte-del-piave', total: 36, wood: 12 },
  { id: 'taurasi', total: 36, wood: 12 },
  { id: 'ciro-classico', total: 36, wood: 6 },
  { id: 'gattinara', total: 35, wood: 24 },
  { id: 'ghemme', total: 34, wood: 18 },
  { id: 'montefalco-sagrantino', total: 33, wood: 12 },
  { id: 'barbaresco', total: 26, wood: 9 },
  { id: 'valtellina-superiore', total: 24, wood: 12 },
  { id: 'valle-d-aosta-donnas', total: 24, wood: 10 },
  { id: 'roero', total: 20, wood: 6 },
  { id: 'nizza', total: 18, wood: 6 },
  { id: 'barbera-del-monferrato-superiore', total: 14, wood: 6 },
];
