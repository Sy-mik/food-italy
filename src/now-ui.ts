// „This month in Italy”: sekcja w panelu startowym i rozwijany skrót z nazwą miesiąca w nagłówku.
// Dane wybiera seasonNow (explainers/seasons/now.ts); pełny kalendarz to objaśnienie „seasons”.
import './now.css';
import { dishes } from './data';
import { KINDS } from './explainers/seasons/data';
import { GLYPH } from './explainers/seasons/glyphs';
import { seasonNow, today, type SagraPick } from './explainers/seasons/now';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SAGRA_RED = '#b8321f', FEAST_RED = '#6e2a22';
const byDish = new Map(dishes.map((d) => [d.id, d]));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const disc = (glyph: string, hex: string) =>
  `<svg class="now-disc" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5" fill="${hex}"/>${GLYPH[glyph] ?? ''}</svg>`;
/** Linki do dań z bazy (klasa ql-item: obsługuje je wireLinks w panelu i w nagłówku). */
function dishLinks(ids: (string | null | undefined)[], max = 3) {
  const on = [...new Set(ids)].filter((id): id is string => !!id && byDish.has(id));
  const links = on.slice(0, max).map((id) => {
    const d = byDish.get(id)!;
    return `<a class="ql-item now-dish" href="#dish/${encodeURIComponent(id)}">${esc(d.name.en ?? d.name.it)}</a>`;
  });
  return links.length ? `<span class="now-dishes">${links.join('')}${on.length > max ? `<span class="now-more">+${on.length - max}</span>` : ''}</span>` : '';
}
const shortDay = (iso: string) => `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1].slice(0, 3)}`;
function sagraWhen({ s, status }: SagraPick) {
  if (status === 'on') return `<span class="now-badge on">On now</span> until ${shortDay(s.end!)}${s.d2026 && /weekend|sunday/i.test(s.d2026) ? ', weekends' : ''}`;
  if (status === 'dated') return esc(s.d2026!);
  return `<span class="now-badge">usually</span> ${esc(s.usual.replace(/^Usually /, '').replace(/^\w/, (c) => c.toLowerCase()))}`;
}

/** `panel`: sekcja w panelu startowym. `menu`: rozwijany skrót w nagłówku (desktop).
 *  `list`: zwijany pasek nad widokiem listy na telefonie, gdzie panelu startowego nie widać. */
export function nowHtml(variant: 'panel' | 'menu' | 'list' = 'panel', open = false) {
  const compact = variant !== 'panel';
  const n = seasonNow(today(), { produce: compact ? 3 : 4, sagre: 3, knownDish: (id) => byDish.has(id) });
  const month = MONTHS[n.month - 1];
  const produce = n.produce.map((p) => `<li class="now-row">${disc(p.glyph, KINDS[p.kind].hex)}
      <span class="now-text"><b>${esc(p.name)}</b><small>${esc(p.place)}</small>${dishLinks(p.dishes, compact ? 2 : 3)}</span></li>`).join('');
  const feasts = n.feasts.map((f) => `<li class="now-row">${disc('star', FEAST_RED)}
      <span class="now-text"><b>${esc(f.name)}</b><small>${esc(f.when)}</small>${dishLinks(f.dishes, compact ? 3 : 4)}</span></li>`).join('');
  const sagre = n.sagre.map((p) => `<li class="now-row">${disc('flag', SAGRA_RED)}
      <span class="now-text"><b>${esc(p.s.name)}</b><small>${esc(p.s.town)} · ${sagraWhen(p)}</small>${dishLinks([p.s.dish], 2)}</span></li>`).join('');
  const sagreHead = n.sagreMonth === n.month ? 'Sagre' : `Sagre: nothing dated this month. In ${MONTHS[n.sagreMonth - 1]}`;
  const body = `
    ${produce ? `<h4>In season now</h4><ul class="now-list">${produce}</ul>` : ''}
    ${feasts ? `<h4>Feast days</h4><ul class="now-list">${feasts}</ul>` : ''}
    ${sagre ? `<h4>${esc(sagreHead)}</h4><ul class="now-list">${sagre}</ul>` : ''}
    <a class="ql-item now-all" href="#explainer/seasons">See the whole calendar →</a>`;
  if (variant === 'list')
    return `<details class="lv-now"${open ? ' open' : ''}><summary>◷ This month in Italy <small>${month}</small></summary><div class="lv-now-body">${body}</div></details>`;
  if (variant === 'menu')
    return `<details class="ql-menu now-menu"><summary class="ql ql-drop" title="What is in season this month">◷ <span class="now-m">${month}</span><span class="now-m-short">${month.slice(0, 3)}</span></summary>
      <div class="ql-pop now-pop"><p class="now-kicker">This month in Italy</p>${body}</div></details>`;
  return `<section class="intro-now" aria-label="This month in Italy"><h3>This month in Italy <small>${month}</small></h3>${body}</section>`;
}
