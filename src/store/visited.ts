// Magazyn odwiedzonych wpisów (karta otwarta choć raz) pod jednym kluczem localStorage.
// Bez wiedzy o daniach: dania mają swój klucz (src/visited.ts), wina dostaną osobny (docs/PLAN-WINA.md, decyzja 3).

interface Stored { v: 1; ids: string[] }

/** `known`: dozwolone id (wpisy usunięte z danych wypadają z zapisu).
 *  `legacy`: id z dawnego zapisu, czytane tylko wtedy, gdy klucza jeszcze nie ma. */
export function createVisited(key: string, known: Set<string>, legacy?: () => unknown) {
  function load(): Set<string> {
    try {
      const raw = localStorage.getItem(key);
      const data = raw ? (JSON.parse(raw) as Stored) : null;
      if (data?.v === 1 && Array.isArray(data.ids)) return new Set(data.ids.filter((id) => known.has(id)));
      if (!raw && legacy) {
        const old = legacy();
        if (Array.isArray(old)) return new Set((old as string[]).filter((id) => known.has(id)));
      }
    } catch { /* prywatny tryb albo uszkodzony zapis: zaczynamy od zera */ }
    return new Set();
  }

  let visited = load();
  const listeners = new Set<() => void>();

  window.addEventListener('storage', (e) => { if (e.key === key) { visited = load(); listeners.forEach((f) => f()); } });

  return {
    isVisited: (id: string) => visited.has(id),
    /** Zapisuje otwarcie karty. Bez powiadomienia: karta i tak rysuje się od nowa, a słuchacze są dla zmian z innej karty. */
    markVisited(id: string) {
      if (visited.has(id) || !known.has(id)) return;
      visited.add(id);
      try { localStorage.setItem(key, JSON.stringify({ v: 1, ids: [...visited] } satisfies Stored)); } catch { /* bez zapisu: do końca sesji */ }
    },
    onChange(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  };
}
