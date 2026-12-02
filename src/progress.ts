// Postęp gracza: dania „spróbowane” i „chcę spróbować”. Zapis tylko w przeglądarce (localStorage), bez kont.
// Jedno danie ma najwyżej jeden znacznik: oznaczenie „tried” zdejmuje „want” i odwrotnie.
import type { DishEntry } from './data';

export type Mark = 'tried' | 'want';
const KEY = 'flavours-of-italy:progress:v1';

interface Stored { v: 1; marks: Record<string, Mark> }

function load(): Map<string, Mark> {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? (JSON.parse(raw) as Stored) : null;
    if (data?.v === 1 && data.marks) return new Map(Object.entries(data.marks).filter(([, m]) => m === 'tried' || m === 'want'));
  } catch { /* prywatny tryb albo uszkodzony zapis: zaczynamy od zera */ }
  return new Map();
}

let marks = load();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, marks: Object.fromEntries(marks) } satisfies Stored)); } catch { /* brak miejsca lub zapisu: postęp zostaje do końca sesji */ }
}

export const markOf = (id: string): Mark | undefined => marks.get(id);

/** Ustawia znacznik; ten sam znacznik drugi raz go zdejmuje. */
export function toggleMark(id: string, mark: Mark) {
  if (marks.get(id) === mark) marks.delete(id); else marks.set(id, mark);
  save();
  notify();
}

export function tally(list: DishEntry[]) {
  let tried = 0, want = 0;
  for (const d of list) { const m = marks.get(d.id); if (m === 'tried') tried++; else if (m === 'want') want++; }
  return { tried, want, total: list.length };
}

export const wanted = (list: DishEntry[]) => list.filter((d) => marks.get(d.id) === 'want');

export function onProgressChange(f: () => void) { listeners.add(f); }

// zmiana w innej karcie przeglądarki
window.addEventListener('storage', (e) => { if (e.key === KEY) { marks = load(); notify(); } });
