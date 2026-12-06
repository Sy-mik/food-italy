// Odwiedzone dania: karta dania otwarta choć raz. Z tego liczy się postęp nitek (src/threads.ts) i pierwszeństwo
// w „Keep exploring”. Osobno od „Tried it” (src/progress.ts): nitki są do odkrywania w aplikacji, paszport do jedzenia.
// Magazyn wspólny z winami: src/store/visited.ts.
import { dishes } from './data';
import { createVisited } from './store/visited';

/** Dawny zapis pieniążków (wycofane 5 grudnia 2026, docs/PLAN-UX.md, krok 0). Czytamy go tylko raz, przy pierwszym
 *  starcie z nowym kluczem: danie z wykopanym pieniążkiem było otwarte, więc postęp nitek się nie cofa. Nie kasujemy go. */
const OLD_COINS_KEY = 'flavours-of-italy:coins:v1';

const store = createVisited('flavours-of-italy:visited:v1', new Set(dishes.map((d) => d.id)), () =>
  (JSON.parse(localStorage.getItem(OLD_COINS_KEY) ?? 'null') as { mined?: unknown } | null)?.mined);

export const { isVisited, markVisited } = store;
export const onVisitedChange = store.onChange;
