// Treść planszy „How bubbles are made” (PLAN-WINA krok 10.3). Tekst osobno od rysunku.
// Każda liczba pochodzi z artykułów w SOURCES (stan na 6 grudnia 2026); czego źródło nie podaje, tego tu nie ma
// (np. ciśnienia w autoklawie).

export interface Side { text: string; facts: string[] }
export interface Step { title: string; bottle: Side; tank: Side }

export const STEPS: Step[] = [
  {
    title: 'A still base wine',
    bottle: {
      text: 'Both methods start the same way. Grapes are picked early and pressed gently, and a first fermentation of about 10 to 15 days gives a dry, still wine. Wines from different vineyards and years are then blended into the cuvée.',
      facts: ['10–15 days', '9–12% alcohol', 'no bubbles yet'],
    },
    tank: {
      text: 'The same start: a still base wine is blended, clarified and filtered. So far nothing separates the two methods. What matters is where the second fermentation happens.',
      facts: ['same base wine', 'no bubbles yet'],
    },
  },
  {
    title: 'Sugar and yeast',
    bottle: {
      text: 'The wine is bottled together with the liqueur de tirage: wine, sugar and selected yeasts. About 24 g of sugar per litre is usual. The bottle is closed with a crown cap, like a beer bottle.',
      facts: ['≈ 24 g/l sugar', 'selected yeasts', 'crown cap'],
    },
    tank: {
      text: 'The whole batch goes into an autoclave, a sealed steel tank built to hold pressure, with sugar syrup and activated yeast.',
      facts: ['sugar syrup', 'activated yeast', 'sealed autoclave'],
    },
  },
  {
    title: 'The second fermentation',
    bottle: {
      text: 'The bottles lie flat in a dark cellar. Within about two weeks the yeast eats the sugar and gives off carbon dioxide. The gas cannot escape, so it dissolves in the wine. As a rule of thumb 4 g of sugar gives one atmosphere, so 24 g gives about six.',
      facts: ['≈ 2 weeks', '≈ 6 atm from 24 g/l', 'each bottle on its own'],
    },
    tank: {
      text: 'The same fermentation runs once, for the whole batch, usually in 15 to 20 days. The tank is sealed, so the gas stays in the wine here too.',
      facts: ['15–20 days', 'one tank, one batch'],
    },
  },
  {
    title: 'Resting on the lees',
    bottle: {
      text: 'The spent yeast, the lees, stays in the bottle. After about 90 days the cells begin to break down and slowly change the wine. Each denomination sets its own minimum: 15 months for Trento, 18 for Franciacorta, 30 for Alta Langa.',
      facts: ['Trento 15 months', 'Franciacorta 18', 'Alta Langa 30'],
    },
    tank: {
      text: 'Tank wines stay with their lees for a much shorter time: 90 days for a quality sparkling wine, or 6 to 12 months for a “Charmat lungo”. The method is used above all for aromatic grapes such as Moscato, Glera, Malvasia and Brachetto.',
      facts: ['90 days', 'Charmat lungo 6–12 months'],
    },
  },
  {
    title: 'Getting the yeast out',
    bottle: {
      text: 'Remuage: the bottles sit neck-down in racks and get an eighth of a turn a day, so in one to two months the lees slide into the neck. Sboccatura: the neck is frozen at −25 to −30 °C, the cap comes off and the pressure pushes out a plug of ice and lees.',
      facts: ['⅛ turn a day', '1–2 months', 'neck frozen at −25/−30 °C'],
    },
    tank: {
      text: 'The wine is filtered into a second tank at the same pressure and chilled to stabilise it. The lees stay behind in the filter and the gas stays in the wine.',
      facts: ['filtered', 'chilled', 'constant pressure'],
    },
  },
  {
    title: 'Dosage and cork',
    bottle: {
      text: 'The bottle is topped up with the liqueur d’expédition, wine with sugar. How much sugar goes in decides whether the label says brut or dolce. Then come the mushroom cork and its wire cage.',
      facts: ['liqueur d’expédition', 'mushroom cork', 'wire cage'],
    },
    tank: {
      text: 'The dosage is added in the tank. The wine is filtered once more and bottled under pressure, so the bubbles arrive in the bottle already dissolved in the wine.',
      facts: ['dosage in the tank', 'bottled under pressure'],
    },
  },
];

/** Skala słodyczy na etykiecie wina musującego, g cukru na litr (tabela z artykułu „Metodo Martinotti”, wg rozp. 607/2009). */
export const SWEETNESS: { label: string; range: string }[] = [
  { label: 'Brut nature', range: 'under 3' },
  { label: 'Extra brut', range: 'up to 6' },
  { label: 'Brut', range: 'under 12' },
  { label: 'Extra dry', range: '12–17' },
  { label: 'Dry', range: '17–32' },
  { label: 'Demi-sec', range: '32–50' },
  { label: 'Dolce', range: 'over 50' },
];

/** Nadciśnienie w butelce w 20 °C (artykuły „Vino frizzante” i „Spumante”, które powołują się na przepisy UE). */
export const PRESSURE: { label: string; it: string; range: string; from: number; to: number }[] = [
  { label: 'Lightly sparkling', it: 'frizzante', range: '1 to 2.5 bar', from: 1, to: 2.5 },
  { label: 'Sparkling', it: 'spumante', range: 'at least 3 bar', from: 3, to: 6.5 },
];

/** Notka przy winie z bazy: tylko to, co podaje jego artykuł. */
export const WINE_NOTES: Record<string, string> = {
  franciacorta: 'At least 18 months on the lees, 30 for a millesimato, 60 for a riserva. Filtering is not allowed: the lees leave only by disgorgement.',
  trento: 'At least 15 months on the lees, 36 for a riserva.',
  'alta-langa': 'At least 30 months on the lees, 36 for a riserva.',
  'oltrepo-pavese-metodo-classico': 'The method is in the name.',
  prosecco: 'The spumante may only be made by natural fermentation in an autoclave. The frizzante may also referment in the bottle.',
  asti: 'Natural fermentation in an autoclave, for at least a month. Since 2011 there is also a metodo classico version, at least nine months.',
};

export const SOURCES: { label: string; url: string }[] = [
  { label: 'Wikipedia (IT) · Metodo classico', url: 'https://it.wikipedia.org/wiki/Metodo_classico' },
  { label: 'Wikipedia (IT) · Metodo Martinotti', url: 'https://it.wikipedia.org/wiki/Metodo_Martinotti' },
  { label: 'Wikipedia (IT) · Franciacorta', url: 'https://it.wikipedia.org/wiki/Franciacorta_(vino)' },
  { label: 'Wikipedia (IT) · Trento', url: 'https://it.wikipedia.org/wiki/Trento_(vino)' },
  { label: 'Wikipedia (IT) · Alta Langa', url: 'https://it.wikipedia.org/wiki/Alta_Langa_(vino)' },
  { label: 'Wikipedia (IT) · Prosecco', url: 'https://it.wikipedia.org/wiki/Prosecco_(vino)' },
  { label: 'Wikipedia (IT) · Asti', url: 'https://it.wikipedia.org/wiki/Asti_(vino)' },
  { label: 'Wikipedia (IT) · Vino frizzante', url: 'https://it.wikipedia.org/wiki/Vino_frizzante' },
  { label: 'Wikipedia (IT) · Spumante', url: 'https://it.wikipedia.org/wiki/Spumante' },
];
