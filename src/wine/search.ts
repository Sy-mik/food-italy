// Wyszukiwarka strony napojów (docs/PLAN-WINA.md krok 6) na wspólnym rdzeniu src/search-core.ts.
// Indeks: napoje (nazwy, miejsce, producent, składniki), szczepy z synonimami (nazwa lokalna znajduje szczep i jego wina),
// regiony i rodzaje napojów. Bez akcentów i apostrofów, jak na stronie dań.
import { regionName } from '../strings';
import { aliasScore, esc, highlight, initCombobox, nameScore, norm, words } from '../search-core';
import { drinks, drinkLook, drinksByRegion, grapes, type DrinkEntry } from './data';
import { lookName } from './stamp';
import { stampOf } from './panel';

const MAX_RESULTS = 8;

interface Entry { d: DrinkEntry; names: string[]; place: string; region: string; extra: string; desc: string }
const index: Entry[] = drinks.map((d) => ({
  d,
  names: [d.name.it, d.name.en].filter((x): x is string => !!x).map(norm),
  place: norm(d.place ?? ''),
  region: norm([d.region, ...(d.alsoIn ?? [])].map(regionName).join(' ')),
  // rodzaj albo styl, oznaczenie, producent, składniki i szczepy
  extra: norm([lookName(drinkLook(d)), d.type === 'wine' ? d.denomination : d.status, d.type === 'spirit' ? `${d.producer ?? ''} ${(d.botanicals ?? []).join(' ')} ${d.base}` : d.grapes.map((g) => grapes.get(g.grape)?.name ?? '').join(' ')].join(' ')),
  desc: norm(d.description.en),
}));
const grapeIndex = [...grapes.values()].map((g) => ({
  g,
  names: [norm(g.name)],
  aliases: (g.synonyms ?? []).map((raw) => ({ raw, n: norm(raw) })),
  count: drinks.filter((d) => d.type === 'wine' && d.grapes.some((x) => x.grape === g.id)).length,
})).filter((x) => x.count);
const regionCodes = [...new Set(drinks.flatMap((d) => [d.region, ...(d.alsoIn ?? [])]))];
const regionIndex = regionCodes.map((code) => ({ code, text: norm(regionName(code)), count: drinksByRegion(code).length }));

function tokenScore(e: Entry, tok: string): number {
  const n = nameScore(e.names, tok);
  if (n) return n;
  if (words(e.place).some((w) => w.startsWith(tok))) return 30;
  if (words(e.region).some((w) => w.startsWith(tok))) return 25;
  if (words(e.extra).some((w) => w.startsWith(tok))) return 15;
  if (tok.length > 2 && words(e.desc).some((w) => w.startsWith(tok))) return 8;
  return 0;
}

export type Result =
  | { kind: 'drink'; d: DrinkEntry; score: number }
  | { kind: 'grape'; id: string; name: string; alias?: string; count: number; score: number }
  | { kind: 'region'; code: string; count: number; score: number };

export function search(query: string): Result[] {
  const toks = words(norm(query));
  if (!toks.length) return [];
  const out: Result[] = [];
  for (const e of index) {
    let sum = 0;
    for (const t of toks) { const s = tokenScore(e, t); if (!s) { sum = 0; break; } sum += s; }
    if (sum) out.push({ kind: 'drink', d: e.d, score: sum });
  }
  for (const g of grapeIndex) {
    let sum = 0, alias: string | undefined;
    for (const t of toks) {
      let s = nameScore(g.names, t);
      if (!s) { s = aliasScore(g.aliases, t); if (s) alias = g.aliases.find((a) => a.n.startsWith(t) || words(a.n).some((w) => w.startsWith(t)))?.raw; }
      if (!s) { sum = 0; break; }
      sum += s;
    }
    // szczep nad winami o tej samej nazwie (Nebbiolo przed winami „z nebbiolo” w opisie)
    if (sum) out.push({ kind: 'grape', id: g.g.id, name: g.g.name, alias, count: g.count, score: sum + 5 });
  }
  for (const r of regionIndex) {
    if (toks.every((t) => words(r.text).some((w) => w.startsWith(t)))) out.push({ kind: 'region', code: r.code, count: r.count, score: 95 * toks.length });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, MAX_RESULTS);
}

export interface SearchHandlers { onDrink: (d: DrinkEntry) => void; onGrape: (id: string) => void; onRegion: (code: string) => void }

export function initSearch(h: SearchHandlers) {
  const root = document.getElementById('search');
  if (!root) return;
  initCombobox<Result>(root, {
    search,
    item: (r, q) => {
      if (r.kind === 'drink') return { html: `${stampOf(r.d, 34)}<span class="sr-text"><strong>${highlight(r.d.name.it, q)}</strong>
        <small>${esc(lookName(drinkLook(r.d)))} · ${esc(r.d.place ?? regionName(r.d.region))}</small></span>` };
      if (r.kind === 'grape') return { cls: 'sr-region', html: `<span class="sr-pin" aria-hidden="true">❦</span><span class="sr-text"><strong>${highlight(r.name, q)}</strong>${r.alias ? ` <span class="sr-alias">also: ${highlight(r.alias, q)}</span>` : ''}
        <small>Grape · ${r.count} ${r.count === 1 ? 'wine' : 'wines'}</small></span>` };
      return { cls: 'sr-region', html: `<span class="sr-pin" aria-hidden="true">◉</span><span class="sr-text"><strong>${highlight(regionName(r.code), q)}</strong><small>Region · ${r.count} drinks</small></span>` };
    },
    empty: (q) => `No drinks match “${esc(q.trim())}”`,
    onChoose: (r) => (r.kind === 'drink' ? h.onDrink(r.d) : r.kind === 'grape' ? h.onGrape(r.id) : h.onRegion(r.code)),
  });
}
