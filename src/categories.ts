/** Kategorie dań i ich nazwy w interfejsie (po angielsku). Kolor: src/tokens.css (--cat-*), ikona: src/icons/<kategoria>.svg. */
export const CATEGORIES = {
  antipasto: 'Starters',
  primo: 'First courses (pasta, risotto, soup)',
  secondo: 'Mains',
  pizza: 'Pizza & bakes',
  street: 'Street food',
  dolce: 'Desserts',
  formaggio: 'Cheese',
  salume: 'Cured meats',
  pane: 'Bread',
  prodotto: 'Regional produce',
} as const;
export type Category = keyof typeof CATEGORIES;

/** Oznaczenia jakości (UE / Włochy). */
export const TAGS = ['DOP', 'IGP', 'STG', 'PAT', 'Slow Food'] as const;
