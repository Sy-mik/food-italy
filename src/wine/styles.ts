/** Style win i rodzaje innych napojów z nazwami w interfejsie (po angielsku), odpowiednik kategorii dań (src/categories.ts).
 *  Kolory: tokeny --wine-<styl> i --drink-<rodzaj> w src/tokens.css; ikony w src/wine/icons/<styl|rodzaj>.svg.
 *  Czysty plik danych: czyta go też walidator. */
export const WINE_STYLES = {
  red: 'Red',
  white: 'White',
  rosato: 'Rosé',
  sparkling: 'Sparkling',
  frizzante: 'Lightly sparkling',
  sweet: 'Sweet (passito, late harvest)',
  fortified: 'Fortified',
} as const;
export type WineStyle = keyof typeof WINE_STYLES;

/** Rodzaje napojów innych niż wino (docs/PLAN-NAPOJE.md, krok N2). Vermouth to formalnie wino aromatyzowane,
 *  ale w danych stoi obok napojów spirytusowych, bo nie ma szczepów ani DOP. */
export const SPIRIT_KINDS = {
  grappa: 'Grappa',
  liqueur: 'Liqueur',
  vermouth: 'Vermouth',
  aperitivo: 'Aperitivo bitter',
  amaro: 'Amaro',
} as const;
export type SpiritKind = keyof typeof SPIRIT_KINDS;

/** Rodzaj napoju do filtrów i list: wino i rodzaje z SPIRIT_KINDS. */
export const DRINK_KINDS = { wine: 'Wine', ...SPIRIT_KINDS } as const;
export type DrinkKind = keyof typeof DRINK_KINDS;

/** Wygląd pieczątki: styl wina albo rodzaj innego napoju. */
export type DrinkLook = WineStyle | SpiritKind;

/** Status napoju spoza wina: oznaczenie geograficzne (IG, lista urzędowa, krok N3) albo marka (źródła opisowe). */
export const SPIRIT_STATUS = ['IG', 'brand'] as const;

/** Poziomy oznaczenia pochodzenia, od najwęższego. */
export const DENOMINATIONS = ['DOCG', 'DOC', 'IGT'] as const;
export type Denomination = (typeof DENOMINATIONS)[number];

/** Domeny źródeł urzędowych dla oznaczenia (rejestr UE eAmbrosia i jego API, ministerstwo rolnictwa MASAF). */
export const OFFICIAL_SOURCE_HOSTS = ['ec.europa.eu', 'webgate.ec.europa.eu', 'masaf.gov.it', 'www.masaf.gov.it', 'politicheagricole.it', 'www.politicheagricole.it'];

/** Grupy jedzenia do tabeli „Goes well with” (docs/PLAN-WINA.md krok 11). `cat`: kategoria dań z mapy, gdy przypisanie jest jednoznaczne. */
export const FOOD_GROUPS = {
  'red-meat': { label: 'Red meat' },
  game: { label: 'Game' },
  'white-meat': { label: 'White meat & poultry' },
  'cured-meats': { label: 'Cured meats', cat: 'salume' },
  fish: { label: 'Fish' },
  shellfish: { label: 'Shellfish' },
  'pasta-rich': { label: 'Pasta with meat sauces' },
  'pasta-light': { label: 'Light pasta & risotto' },
  soups: { label: 'Soups' },
  vegetables: { label: 'Vegetables' },
  'truffles-mushrooms': { label: 'Truffles & mushrooms' },
  'aged-cheese': { label: 'Aged cheese', cat: 'formaggio' },
  'fresh-cheese': { label: 'Fresh cheese', cat: 'formaggio' },
  'blue-cheese': { label: 'Blue cheese', cat: 'formaggio' },
  desserts: { label: 'Desserts', cat: 'dolce' },
  aperitivo: { label: 'Aperitivo & antipasti' },
  meditation: { label: 'On its own, after dinner' },
} as const;
export type FoodGroup = keyof typeof FOOD_GROUPS;
