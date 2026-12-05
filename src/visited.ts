// Odwiedzone dania: karta dania otwarta choć raz. Z tego liczy się postęp nitek (src/threads.ts) i pierwszeństwo
// w „Keep exploring”. Osobno od „Tried it” (src/progress.ts): nitki są do odkrywania w aplikacji, paszport do jedzenia.
// Zapis tylko w przeglądarce.
import { dishes } from './data';

const KEY = 'flavours-of-italy:visited:v1';
/** Dawny zapis pieniążków (wycofane 5 grudnia 2026, docs/PLAN-UX.md, krok 0). Czytamy go tylko raz, przy pierwszym
 *  starcie z nowym kluczem: danie z wykopanym pieniążkiem było otwarte, więc postęp nitek się nie cofa. Nie kasujemy go. */
const OLD_COINS_KEY = 'flavours-of-italy:coins:v1';

interface Stored { v: 1; ids: string[] }
const known = new Set(dishes.map((d) => d.id));

function load(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? (JSON.parse(raw) as Stored) : null;
    if (data?.v === 1 && Array.isArray(data.ids)) return new Set(data.ids.filter((id) => known.has(id)));
    if (!raw) {
      const old = JSON.parse(localStorage.getItem(OLD_COINS_KEY) ?? 'null') as { mined?: unknown } | null;
      if (Array.isArray(old?.mined)) return new Set((old.mined as string[]).filter((id) => known.has(id)));
    }
  } catch { /* prywatny tryb albo uszkodzony zapis: zaczynamy od zera */ }
  return new Set();
}

let visited = load();
const listeners = new Set<() => void>();

export const isVisited = (id: string) => visited.has(id);

/** Zapisuje otwarcie karty. Bez powiadomienia: karta i tak rysuje się od nowa, a słuchacze są dla zmian z innej karty. */
export function markVisited(id: string) {
  if (visited.has(id) || !known.has(id)) return;
  visited.add(id);
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ids: [...visited] } satisfies Stored)); } catch { /* bez zapisu: do końca sesji */ }
}

export function onVisitedChange(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }

window.addEventListener('storage', (e) => { if (e.key === KEY) { visited = load(); listeners.forEach((f) => f()); } });
