// Wyszukiwarka w nagłówku: dania (nazwy it/en/pl, miejscowość, region, kategoria, oznaczenia, opis) i regiony.
// Działa bez akcentów i apostrofów: „ragu” znajduje „ragù”, „nduja” znajduje „'nduja”.
import { CATEGORIES } from './categories';
import { dishes, regionsMeta, iconFor, catVars, type DishEntry } from './data';
import { regionName } from './strings';
import { dishStamp } from './stamp';
import { ALIASES } from './search-aliases';

const MAX_RESULTS = 8;

/** Normalizacja znak po znaku, więc indeksy w tekście znormalizowanym i oryginalnym się zgadzają (do podświetlania). */
const norm = (s: string) =>
  [...s].map((c) => {
    const n = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()[0] ?? ' ';
    return /[a-z0-9]/.test(n) ? n : ' ';
  }).join('');
const words = (s: string) => s.split(' ').filter(Boolean);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

interface Entry { dish: DishEntry; names: string[]; aliases: { raw: string; n: string }[]; place: string; region: string; cat: string; desc: string }
const index: Entry[] = dishes.map((d) => {
  const meta = regionsMeta.get(d.region);
  return {
    dish: d,
    names: [d.name.it, d.name.en, d.name.pl].filter((x): x is string => !!x).map(norm),
    aliases: (ALIASES[d.id] ?? []).map((raw) => ({ raw, n: norm(raw) })),
    place: norm(d.place ?? ''),
    region: norm([regionName(d.region), meta?.name.it, meta?.name.pl].filter(Boolean).join(' ')),
    cat: norm(`${CATEGORIES[d.category]} ${(d.tags ?? []).join(' ')}`),
    desc: norm(d.description.en ?? d.description.pl ?? ''),
  };
});
const regionIndex = [...regionsMeta.values()].map((m) => ({
  code: m.region,
  text: norm([regionName(m.region), m.name.it, m.name.pl].filter(Boolean).join(' ')),
  count: dishes.filter((d) => d.region === m.region).length,
}));

/** Punkty za jedno słowo zapytania; 0 = brak dopasowania. */
function tokenScore(e: Entry, tok: string): number {
  let best = 0;
  for (const n of e.names) {
    if (n.startsWith(tok)) best = Math.max(best, 100);
    else if (words(n).some((w) => w.startsWith(tok))) best = Math.max(best, 70);
    else if (tok.length > 2 && n.includes(tok)) best = Math.max(best, 40);
  }
  if (best) return best;
  for (const a of e.aliases) {
    if (a.n.startsWith(tok)) best = Math.max(best, 90);
    else if (words(a.n).some((w) => w.startsWith(tok))) best = Math.max(best, 60);
  }
  if (best) return best;
  if (words(e.place).some((w) => w.startsWith(tok))) return 30;
  if (words(e.region).some((w) => w.startsWith(tok))) return 25;
  if (words(e.cat).some((w) => w.startsWith(tok))) return 15;
  if (tok.length > 2 && words(e.desc).some((w) => w.startsWith(tok))) return 8;
  return 0;
}

type Result = { kind: 'dish'; dish: DishEntry; score: number; alias?: string } | { kind: 'region'; code: string; count: number; score: number };

export function search(query: string): Result[] {
  const toks = words(norm(query));
  if (!toks.length) return [];
  const out: Result[] = [];
  for (const e of index) {
    let score = 0;
    for (const t of toks) { const s = tokenScore(e, t); if (!s) { score = 0; break; } score += s; }
    if (!score) continue;
    if ([...e.names, ...e.aliases.map((a) => a.n)].some((n) => n.trim() === toks.join(' '))) score += 50;
    if (e.dish.featured) score += 5;
    const byName = toks.every((t) => e.names.some((n) => words(n).some((w) => w.startsWith(t))));
    const alias = byName ? undefined : e.aliases.find((a) => toks.every((t) => words(a.n).some((w) => w.startsWith(t))))?.raw;
    out.push({ kind: 'dish', dish: e.dish, score, alias });
  }
  const q = toks.join(' ');
  for (const r of regionIndex) {
    // region pasujący od początku słowa idzie przed dania (np. „tusc” → Tuscany przed „Tuscan almond biscuits”)
    if (words(r.text).some((w) => w.startsWith(q))) out.push({ kind: 'region', code: r.code, count: r.count, score: 200 });
    else if (q.length > 2 && r.text.includes(q)) out.push({ kind: 'region', code: r.code, count: r.count, score: 60 });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, MAX_RESULTS);
}

/** Pierwsze wystąpienie słów zapytania w nazwie, opakowane w <mark>. */
function highlight(text: string, query: string) {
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

export interface SearchHandlers { onDish: (d: DishEntry) => void; onRegion: (code: string) => void }

export function initSearch(root: HTMLElement, h: SearchHandlers) {
  const input = root.querySelector<HTMLInputElement>('input')!;
  const list = root.querySelector<HTMLUListElement>('ul')!;
  let results: Result[] = [];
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
    results = search(q);
    if (!q.trim()) { close(); return; }
    list.innerHTML = results.length
      ? results.map((r, i) => r.kind === 'dish'
        ? `<li role="option" id="sr-${i}" aria-selected="false" data-i="${i}">
            ${dishStamp(r.dish)}
            <span class="sr-text"><strong>${highlight(r.dish.name.it, q)}</strong>${r.alias ? ` <span class="sr-alias">also: ${highlight(r.alias, q)}</span>` : ''}
            <small>${esc(CATEGORIES[r.dish.category].split(' (')[0])} · ${esc(r.dish.place ?? regionName(r.dish.region))}</small></span></li>`
        : `<li role="option" id="sr-${i}" aria-selected="false" data-i="${i}" class="sr-region">
            <span class="sr-pin" aria-hidden="true">◉</span>
            <span class="sr-text"><strong>${highlight(regionName(r.code), q)}</strong><small>Region · ${r.count} dishes</small></span></li>`).join('')
      : `<li class="sr-empty">No dishes match “${esc(q.trim())}”</li>`;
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
    if (r.kind === 'dish') h.onDish(r.dish); else h.onRegion(r.code);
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
