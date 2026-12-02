// Postęp gracza: dania „spróbowane” i „chcę spróbować”. Zapis tylko w przeglądarce (localStorage), bez kont.
// Jedno danie ma najwyżej jeden znacznik: oznaczenie „tried” zdejmuje „want” i odwrotnie.
import type { DishEntry } from './data';

export type Mark = 'tried' | 'want';
const KEY = 'flavours-of-italy:progress:v1';

/** `at`: kiedy danie oznaczono jako spróbowane (ms od 1970), dla dat na pieczątkach w paszporcie.
 *  Pole opcjonalne: starsze zapisy go nie mają i wtedy pieczątka jest bez daty. */
interface Stored { v: 1; marks: Record<string, Mark>; at?: Record<string, number> }

function load(): { marks: Map<string, Mark>; at: Map<string, number> } {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? (JSON.parse(raw) as Stored) : null;
    if (data?.v === 1 && data.marks) {
      const marks = new Map(Object.entries(data.marks).filter(([, m]) => m === 'tried' || m === 'want'));
      const at = new Map(Object.entries(data.at ?? {}).filter(([id, t]) => marks.get(id) === 'tried' && Number.isFinite(t)));
      return { marks, at };
    }
  } catch { /* prywatny tryb albo uszkodzony zapis: zaczynamy od zera */ }
  return { marks: new Map(), at: new Map() };
}

let { marks, at } = load();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, marks: Object.fromEntries(marks), at: Object.fromEntries(at) } satisfies Stored)); } catch { /* brak miejsca lub zapisu: postęp zostaje do końca sesji */ }
}

export const markOf = (id: string): Mark | undefined => marks.get(id);
/** Data oznaczenia „tried” (gdy znana). */
export const triedAt = (id: string): number | undefined => at.get(id);

/** Ustawia znacznik; ten sam znacznik drugi raz go zdejmuje. */
export function toggleMark(id: string, mark: Mark) {
  if (marks.get(id) === mark) marks.delete(id); else marks.set(id, mark);
  if (marks.get(id) === 'tried') at.set(id, Date.now()); else at.delete(id);
  save();
  notify();
}

export function tally(list: DishEntry[]) {
  let tried = 0, want = 0;
  for (const d of list) { const m = marks.get(d.id); if (m === 'tried') tried++; else if (m === 'want') want++; }
  return { tried, want, total: list.length };
}

export const wanted = (list: DishEntry[]) => list.filter((d) => marks.get(d.id) === 'want');

/** Zwraca funkcję, która wypisuje słuchacza (np. przy zamknięciu paszportu). */
export function onProgressChange(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }

// zmiana w innej karcie przeglądarki
window.addEventListener('storage', (e) => { if (e.key === KEY) { ({ marks, at } = load()); notify(); } });
