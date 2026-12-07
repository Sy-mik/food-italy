// Typy plansz strony napojów (docs/PLAN-WINA.md krok 10). Osobno od src/explainers/index.ts,
// żeby strona napojów nie wciągała rejestru plansz dań (tam ładowarki sięgają po dane dań).

/** Skąd otwarto planszę. `drinkId`: karta napoju, z której przyszło „Go deeper” (plansza może od razu go pokazać). */
export interface BoardCtx {
  drinkId?: string;
  /** Szczep, od którego plansza ma zacząć (przejście między atlasem szczepów a rodzinami). */
  grapeId?: string;
  /** Otwiera inną planszę w miejscu tej, opcjonalnie na wskazanym szczepie. */
  openBoard?: (id: string, grapeId?: string) => void;
  /** Otwiera kartę napoju na stronie (plansza się zamyka). */
  openDrink?: (id: string) => void;
}

/** Montuje planszę w `root` i zwraca funkcję sprzątającą. Ta sama umowa co MountExplainer po stronie dań. */
export type MountBoard = (root: HTMLElement, close: () => void, ctx: BoardCtx) => () => void;
