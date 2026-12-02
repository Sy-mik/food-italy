/** Kategorie dań — każda ma własną ikonę SVG i kolor (src/icons.ts). */
export const CATEGORIES = {
  antipasto: 'Przystawka',
  primo: 'Primo (makaron, risotto, zupa)',
  secondo: 'Secondo (danie główne)',
  pizza: 'Pizza i wypieki',
  street: 'Street food',
  dolce: 'Deser',
  formaggio: 'Ser',
  salume: 'Wędlina',
  pane: 'Pieczywo',
  prodotto: 'Produkt regionalny',
} as const;
export type Category = keyof typeof CATEGORIES;

/** Oznaczenia jakości (UE / Włochy). */
export const TAGS = ['DOP', 'IGP', 'STG', 'PAT', 'Slow Food'] as const;
