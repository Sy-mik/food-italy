// Rdzeń wyszukiwarki bez wiedzy o daniach (docs/PLAN-WINA.md, krok 0): normalizacja tekstu, punkty za dopasowanie
// nazwy, podświetlanie i lista podpowiedzi pod polem (klawiatura, mysz, skrót „/”). Indeks dań: src/search.ts.
// Działa bez akcentów i apostrofów: „ragu” znajduje „ragù”, „nduja” znajduje „'nduja”.

/** Normalizacja znak po znaku, więc indeksy w tekście znormalizowanym i oryginalnym się zgadzają (do podświetlania). */
export const norm = (s: string) =>
  [...s].map((c) => {
    const n = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()[0] ?? ' ';
    return /[a-z0-9]/.test(n) ? n : ' ';
  }).join('');
export const words = (s: string) => s.split(' ').filter(Boolean);
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Punkty za słowo zapytania w znormalizowanych nazwach: od początku 100, od początku słowa 70, w środku 40. */
export function nameScore(names: string[], tok: string): number {
  let best = 0;
  for (const n of names) {
    if (n.startsWith(tok)) best = Math.max(best, 100);
    else if (words(n).some((w) => w.startsWith(tok))) best = Math.max(best, 70);
    else if (tok.length > 2 && n.includes(tok)) best = Math.max(best, 40);
  }
  return best;
}

/** Punkty za słowo zapytania w innych nazwach (aliasy, synonimy): od początku 90, od początku słowa 60. */
export function aliasScore(aliases: { n: string }[], tok: string): number {
  let best = 0;
  for (const a of aliases) {
    if (a.n.startsWith(tok)) best = Math.max(best, 90);
    else if (words(a.n).some((w) => w.startsWith(tok))) best = Math.max(best, 60);
  }
  return best;
}

/** Pierwsze wystąpienie słów zapytania w nazwie, opakowane w <mark>. */
export function highlight(text: string, query: string) {
  const n = norm(text);
  const ranges: [number, number][] = [];
  for (const t of words(norm(query))) {
    let i = n.startsWith(t) ? 0 : n.indexOf(' ' + t);
    if (i > 0) i += 1;
    if (i < 0 && t.length > 2) i = n.indexOf(t);
    if (i >= 0) ranges.push([i, i + t.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  let html = '', at = 0;
  for (const [a, b] of ranges) { if (a < at) continue; html += esc(text.slice(at, a)) + `<mark>${esc(text.slice(a, b))}</mark>`; at = b; }
  return html + esc(text.slice(at));
}

export interface ComboboxOpts<R> {
  search: (q: string) => R[];
  /** Wnętrze <li role="option"> (bez samego <li>). `cls`: dodatkowa klasa elementu. */
  item: (r: R, q: string) => { html: string; cls?: string };
  /** Tekst, gdy nic nie pasuje. */
  empty: (q: string) => string;
  onChoose: (r: R) => void;
}

/** Pole z listą podpowiedzi (`root` zawiera <input> i <ul>): strzałki, Enter, Esc, mysz i skrót „/”. */
export function initCombobox<R>(root: HTMLElement, o: ComboboxOpts<R>) {
  const input = root.querySelector<HTMLInputElement>('input')!;
  const list = root.querySelector<HTMLUListElement>('ul')!;
  let results: R[] = [];
  let active = -1;

  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  const setActive = (i: number) => {
    active = i;
    list.querySelectorAll('[role=option]').forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) { input.setAttribute('aria-activedescendant', `sr-${i}`); list.querySelector(`#sr-${i}`)?.scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  };
  const render = () => {
    const q = input.value;
    results = o.search(q);
    if (!q.trim()) { close(); return; }
    list.innerHTML = results.length
      ? results.map((r, i) => { const it = o.item(r, q); return `<li role="option" id="sr-${i}" aria-selected="false" data-i="${i}"${it.cls ? ` class="${it.cls}"` : ''}>${it.html}</li>`; }).join('')
      : `<li class="sr-empty">${o.empty(q)}</li>`;
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    setActive(results.length ? 0 : -1);
  };
  const choose = (i: number) => {
    const r = results[i];
    if (!r) return;
    input.value = '';
    close();
    input.blur();
    o.onChoose(r);
  };

  input.addEventListener('input', render);
  input.addEventListener('focus', () => { if (input.value.trim()) render(); });
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) render();
      const n = results.length;
      if (n) setActive(e.key === 'ArrowDown' ? (active + 1) % n : (active - 1 + n) % n);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(active >= 0 ? active : 0);
    } else if (e.key === 'Escape') {
      // Escape zostaje w wyszukiwarce i nie resetuje mapy
      e.stopPropagation();
      if (input.value) { input.value = ''; close(); } else input.blur();
    }
  });
  // mousedown zamiast click: pole nie traci fokusu, zanim wybór dotrze
  list.addEventListener('mousedown', (e) => {
    const li = (e.target as Element).closest<HTMLElement>('[data-i]');
    if (!li) return;
    e.preventDefault();
    choose(Number(li.dataset.i));
  });
  list.addEventListener('mousemove', (e) => {
    const li = (e.target as Element).closest<HTMLElement>('[data-i]');
    if (li && Number(li.dataset.i) !== active) setActive(Number(li.dataset.i));
  });
  // „/” z dowolnego miejsca strony przenosi do wyszukiwarki
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, [contenteditable]') || document.documentElement.classList.contains('xp-open')) return;
    e.preventDefault();
    input.focus();
  });
}
