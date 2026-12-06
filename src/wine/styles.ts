/** Style win i ich nazwy w interfejsie (po angielsku), odpowiednik kategorii dań (src/categories.ts).
 *  Kolory i ikony stylów dochodzą w kroku 3 (docs/PLAN-WINA.md). Czysty plik danych: czyta go też walidator. */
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

/** Poziomy oznaczenia pochodzenia, od najwęższego. */
export const DENOMINATIONS = ['DOCG', 'DOC', 'IGT'] as const;
export type Denomination = (typeof DENOMINATIONS)[number];

/** Domeny źródeł urzędowych dla oznaczenia (rejestr UE eAmbrosia, ministerstwo rolnictwa MASAF). */
export const OFFICIAL_SOURCE_HOSTS = ['ec.europa.eu', 'masaf.gov.it', 'www.masaf.gov.it', 'politicheagricole.it', 'www.politicheagricole.it'];
