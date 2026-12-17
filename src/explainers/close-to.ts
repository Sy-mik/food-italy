// Bez importów i efektów ubocznych: korzysta z tego także strona Seasons (src/seasons/main.ts montuje kalendarz).
/** Zamyka objaśnienie i przechodzi pod adres w aplikacji (karta dania, miejsce, inne objaśnienie) jako nowy wpis
 *  w historii po wpisie objaśnienia, więc „wstecz” wraca do objaśnienia (B-142). Bez wyjazdu w lewo (wszystkie objaśnienia
 *  poza stolicami, a stolice przy ograniczonym ruchu) close() kończy się od razu, a onClose w main.ts (syncHash) wpisałby
 *  w wpis objaśnienia adres panelu spod niego: wpis wraca więc do adresu i stanu sprzed zamknięcia. Przy wyjeździe onClose
 *  przychodzi później i adres objaśnienia jest jeszcze nietknięty (B-098). */
export function closeTo(close: () => void, hash: string) {
  const h = location.hash, st = history.state;
  close();
  if (location.hash !== h) history.replaceState(st, '', h || location.pathname + location.search);
  location.hash = hash;
  // Nowy wpis z innym objaśnieniem (B-161): znacznik fmXp każe routerowi przejąć ten wpis. Bez niego openDish z adresu
  // objaśnienia z daniem (syncHash) nadpisałby adres wpisu kartą dania i „wstecz” z drugiego objaśnienia szłoby przez nią.
  // Plansza stolicy ma własny znacznik (fmBoard), więc jej nie ruszamy.
  if (/^#explainer\/(?!capitals)/.test(hash)) history.replaceState({ ...history.state, fmXp: 1 }, '');
}
