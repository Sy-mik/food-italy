/** Danie z adresu kartki miejsca (#explainer/capitals/<miasto>/<miejsce>/<danie>, B-255) jako „<miasto>/<miejsce>/<danie>”:
 *  router (main.ts) je zapisuje, a karta tego miejsca (regions/flat/card.ts) odbiera przy otwarciu. */
export const cardDish = {
  want: '',
  /** Ustawia main.ts (B-238): objaśnienie z dania na kartce miejsca albo w książce stolicy otwiera się nad ich wpisami w historii,
   *  więc „wstecz”, ✕ i Esc wracają do tego dania. False: adres nie jest objaśnieniem albo to plansza stolicy. */
  explain: (_hash: string): boolean => false,
};
