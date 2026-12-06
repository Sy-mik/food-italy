// Wyszukiwarka w nagłówku: dania (nazwy it/en/pl, miejscowość, region, kategoria, oznaczenia, opis) i regiony.
// Normalizacja, punkty za nazwy i lista podpowiedzi: src/search-core.ts (wspólne z winami).
import { CATEGORIES } from './categories';
import { dishes, regionsMeta, iconFor, catVars, type DishEntry } from './data';
import { regionName } from './strings';
import { dishStamp } from './stamp';
import { ALIASES } from './search-aliases';
import { aliasScore, esc, highlight, initCombobox, nameScore, norm, words } from './search-core';

const MAX_RESULTS = 8;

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
  let best = nameScore(e.names, tok);
  if (best) return best;
  best = aliasScore(e.aliases, tok);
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

export interface SearchHandlers { onDish: (d: DishEntry) => void; onRegion: (code: string) => void }

export function initSearch(root: HTMLElement, h: SearchHandlers) {
  initCombobox<Result>(root, {
    search,
    item: (r, q) => r.kind === 'dish'
      ? { html: `
            ${dishStamp(r.dish)}
            <span class="sr-text"><strong>${highlight(r.dish.name.it, q)}</strong>${r.alias ? ` <span class="sr-alias">also: ${highlight(r.alias, q)}</span>` : ''}
            <small>${esc(CATEGORIES[r.dish.category].split(' (')[0])} · ${esc(r.dish.place ?? regionName(r.dish.region))}</small></span>` }
      : { cls: 'sr-region', html: `
            <span class="sr-pin" aria-hidden="true">◉</span>
            <span class="sr-text"><strong>${highlight(regionName(r.code), q)}</strong><small>Region · ${r.count} dishes</small></span>` },
    empty: (q) => `No dishes match “${esc(q.trim())}”`,
    onChoose: (r) => { if (r.kind === 'dish') h.onDish(r.dish); else h.onRegion(r.code); },
  });
}
