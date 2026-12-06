/**
 * Paleta ikon dań (styl Vintage ricettario, docs/STYL.md).
 * Ikony w src/icons/ mogą używać tylko tych kolorów; pilnuje tego `npm run check:icons`.
 */
export const ICON_PALETTE = {
  ink: '#2a1c12', // kontur, ciemne detale
  cream: '#fbf4e4', // światła, mozzarella, krem
  plate: '#f1e2c2', // talerze i miski (ciemniejsze niż środek znacznika, żeby nie znikały)
  pasta: '#f9e3a1', // makaron, ciasto, jasny ser
  cheese: '#f6c945', // ser, szafran, żółtko
  crust: '#d89a4a', // skórka, smażone, pieczone
  'crust-dark': '#8c5422', // przypieczenia, czekolada, cienie wypieków
  wood: '#c9a77c', // drewno, deska, łyżka
  ham: '#f0cdb8', // szynka, jasne mięso
  tomato: '#d9472b', // pomidor, papryka
  meat: '#8a3a22', // wędliny, sosy mięsne, ciemne mięso
  basil: '#3f8f3a', // bazylia, zioła, oliwki
} as const;

export const ICON_COLORS = new Set<string>(Object.values(ICON_PALETTE));

/** Limity jakości ikon. */
export const ICON_RULES = { viewBox: '0 0 64 64', maxBytes: 2048 } as const;

/** Paleta ikon win i innych napojów (src/wine/icons, docs/PLAN-WINA.md krok 3, docs/PLAN-NAPOJE.md krok N2): paleta dań i kolory napojów oraz szkła. */
export const WINE_ICON_PALETTE = {
  ...ICON_PALETTE,
  glass: '#e4eef0', // szkło kieliszka i butelki
  'wine-red': '#6e1a28', // czerwone wino
  straw: '#efd77a', // białe wino, bąbelki w kieliszku
  rose: '#f2a7b5', // różowe wino
  amber: '#d08a2a', // wino słodkie (passito)
  tawny: '#9a4f22', // wino wzmacniane
  'bottle-green': '#3d5a3a', // szkło butelki
  'amaro-dark': '#3b2418', // amaro: ciemna butelka i napój (docs/PLAN-NAPOJE.md, krok N2)
} as const;

export const WINE_ICON_COLORS = new Set<string>(Object.values(WINE_ICON_PALETTE));
