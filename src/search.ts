// Wyszukiwarka w nagłówku: dania (nazwy it/en/pl, miejscowość, region, kategoria, oznaczenia, opis), regiony
// oraz okolice i miejsca warstwy Places (te, które widać na mapie: live, draft tylko z ?demo=areas).
// Normalizacja, punkty za nazwy i lista podpowiedzi: src/search-core.ts (wspólne z winami).
import { CATEGORIES } from './categories';
import { dishes, regionsMeta, iconFor, catVars, type DishEntry } from './data';
import { regionName, cityName } from './strings';
import { REGION_CAPITALS } from './region-capitals';
import { dishStamp } from './stamp';
import { ALIASES } from './search-aliases';
import { aliasScore, esc, highlight, initCombobox, nameScore, norm, words } from './search-core';
import { visibleAreas, KIND_LABEL } from './areas';

const MAX_RESULTS = 8;

interface Entry { dish: DishEntry; names: string[]; aliases: { raw: string; n: string }[]; place: string; region: string; cat: string; made: string; desc: string }
const index: Entry[] = dishes.map((d) => {
  const meta = regionsMeta.get(d.region);
  return {
    dish: d,
    names: [d.name.it, d.name.en, d.name.pl].filter((x): x is string => !!x).map(norm),
    aliases: (ALIASES[d.id] ?? []).map((raw) => ({ raw, n: norm(raw) })),
    place: norm(d.place ?? ''),
    region: norm([regionName(d.region), meta?.name.it, meta?.name.pl].filter(Boolean).join(' ')),
    cat: norm(`${CATEGORIES[d.category]} ${(d.tags ?? []).join(' ')}`),
    made: norm((d.guide?.ingredients ?? []).join(' ')),
    desc: norm(d.description.en ?? d.description.pl ?? ''),
  };
});
const regionIndex = [...regionsMeta.values()].map((m) => ({
  code: m.region,
  text: norm([regionName(m.region), m.name.it, m.name.pl].filter(Boolean).join(' ')),
  capital: [REGION_CAPITALS[m.region].name, cityName(REGION_CAPITALS[m.region].name)].map(norm),
  count: dishes.filter((d) => d.region === m.region).length,
}));

// okolice i miejsca: tylko nazwy (en, pl); nazwa okolicy przy miejscu daje mniej punktów
const placeIndex = visibleAreas().flatMap((a) => [
  { kind: 'area' as const, id: a.id, label: a.name.en, sub: `Places · ${a.spots.length} places`, names: [a.name.en, a.name.pl].map(norm), parent: [] as string[] },
  ...a.spots.map((s) => ({ kind: 'spot' as const, id: s.id, label: s.name.en, sub: `${KIND_LABEL[s.kind]} · ${a.name.en}`, names: [s.name.en, s.name.pl].map(norm), parent: [a.name.en].map(norm) })),
]);

/** Punkty za jedno słowo zapytania; 0 = brak dopasowania. */
function tokenScore(e: Entry, tok: string): number {
  let best = nameScore(e.names, tok);
  if (best) return best;
  best = aliasScore(e.aliases, tok);
  if (best) return best;
  if (words(e.place).some((w) => w.startsWith(tok))) return 30;
  if (words(e.region).some((w) => w.startsWith(tok))) return 25;
  if (words(e.cat).some((w) => w.startsWith(tok))) return 15;
  if (tok.length > 2 && words(e.made).some((w) => w.startsWith(tok))) return 12;
  if (tok.length > 2 && words(e.desc).some((w) => w.startsWith(tok))) return 8;
  return 0;
}

type Result = { kind: 'dish'; dish: DishEntry; score: number; alias?: string } | { kind: 'region'; code: string; count: number; score: number; capital?: boolean }
  | { kind: 'area'; id: string; label: string; sub: string; score: number } | { kind: 'spot'; id: string; label: string; sub: string; score: number };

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
    // stolica przed regionem z podobną nazwą („roma” → Roma przed Emilia-Romagna); wybór otwiera jej region
    if (nameScore(r.capital, q) >= 70) { out.push({ kind: 'region', code: r.code, count: r.count, score: 210, capital: true }); continue; }
    // region pasujący od początku słowa idzie przed dania (np. „tusc” → Tuscany przed „Tuscan almond biscuits”)
    if (words(r.text).some((w) => w.startsWith(q))) out.push({ kind: 'region', code: r.code, count: r.count, score: 200 });
    else if (q.length > 2 && r.text.includes(q)) out.push({ kind: 'region', code: r.code, count: r.count, score: 60 });
  }
  for (const e of placeIndex) {
    let score = 0;
    for (const t of toks) { const s = nameScore(e.names, t) || (words(e.parent.join(' ')).some((w) => w.startsWith(t)) ? 20 : 0); if (!s) { score = 0; break; } score += s; }
    if (score) out.push(e.kind === 'area' ? { kind: 'area', id: e.id, label: e.label, sub: e.sub, score } : { kind: 'spot', id: e.id, label: e.label, sub: e.sub, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, MAX_RESULTS);
}

export interface SearchHandlers { onDish: (d: DishEntry) => void; onRegion: (code: string) => void; onArea: (id: string) => void; onSpot: (id: string) => void }

export function initSearch(root: HTMLElement, h: SearchHandlers) {
  initCombobox<Result>(root, {
    search,
    item: (r, q) => r.kind === 'dish'
      ? { html: `
            ${dishStamp(r.dish)}
            <span class="sr-text"><strong>${highlight(r.dish.name.it, q)}</strong>${r.alias ? ` <span class="sr-alias">also: ${highlight(r.alias, q)}</span>` : ''}
            <small>${esc(CATEGORIES[r.dish.category].split(' (')[0])} · ${esc(r.dish.place ?? regionName(r.dish.region))}</small></span>` }
      : r.kind === 'area' || r.kind === 'spot' ? { cls: 'sr-region', html: `
            <span class="sr-pin" aria-hidden="true">⚑</span>
            <span class="sr-text"><strong>${highlight(r.label, q)}</strong><small>${esc(r.sub)}</small></span>` }
      : r.capital ? { cls: 'sr-region', html: `
            <span class="sr-pin" aria-hidden="true">◉</span>
            <span class="sr-text"><strong>${highlight(cityName(REGION_CAPITALS[r.code].name), q)}</strong><small>City · ${esc(regionName(r.code))} · ${r.count} dishes</small></span>` }
      : { cls: 'sr-region', html: `
            <span class="sr-pin" aria-hidden="true">◉</span>
            <span class="sr-text"><strong>${highlight(regionName(r.code), q)}</strong><small>Region · ${r.count} dishes</small></span>` },
    empty: (q) => `No dishes match “${esc(q.trim())}”`,
    onChoose: (r) => { if (r.kind === 'dish') h.onDish(r.dish); else if (r.kind === 'area') h.onArea(r.id); else if (r.kind === 'spot') h.onSpot(r.id); else h.onRegion(r.code); },
  });
}
