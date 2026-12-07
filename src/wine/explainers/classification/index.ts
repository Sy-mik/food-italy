// Plansza „DOCG, DOC, IGT” (PLAN-WINA krok 10.1): piramida oznaczeń, co gwarantuje każdy poziom, ile ich jest
// (MASAF, eAmbrosia, z datą) i które wina z mapy na nim stoją. Kliknięcie stopnia zmienia kartę obok.
import './classification.css';
import type { MountBoard } from '../types';
import { regionName } from '../../../strings';
import { wines } from '../../data';
import { IGT_EXAMPLES, TIERS, dopOf, perRegion, type Tier, type TierId } from './data';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// Geometria piramidy: stopnie od góry, szerokość rośnie liniowo; czubek (podstrefy) to trójkąt.
const W = 560, H = 430, TOP = 28, BASE = 404, X0 = 60;
const ROWS: { id: TierId; h: number }[] = [{ id: 'mga', h: 66 }, { id: 'DOCG', h: 70 }, { id: 'DOC', h: 86 }, { id: 'IGT', h: 82 }, { id: 'vino', h: 72 }];
const halfAt = (y: number) => ((y - TOP) / (BASE - TOP)) * 200;

function pyramidSvg() {
  let y = TOP, s = '';
  const cx = X0 + 200;
  for (const r of ROWS) {
    const t = TIERS.find((x) => x.id === r.id)!;
    const y2 = y + r.h, a = halfAt(y), b = halfAt(y2);
    const pts = a < 1 ? `${cx},${y} ${cx + b},${y2} ${cx - b},${y2}` : `${cx - a},${y} ${cx + a},${y} ${cx + b},${y2} ${cx - b},${y2}`;
    const tip = a < 1, mid = tip ? y2 - 12 : y + r.h / 2 + 4;
    s += `<g class="cl-tier" data-tier="${t.id}" tabindex="0" role="button" aria-label="${esc(t.label)}${t.count ? `: ${t.count}` : ''}">
      <polygon points="${pts}" class="cl-shape"/>
      <text x="${cx}" y="${mid}" class="cl-name${tip ? ' cl-small' : ''}" text-anchor="middle">${esc(t.label)}</text>
      ${t.count ? `<text x="${cx}" y="${mid + 20}" class="cl-count" text-anchor="middle">${t.count}</text>` : ''}
    </g>`;
    y = y2;
  }
  // klamry UE po prawej: DOP obejmuje DOCG i DOC, IGP obejmuje IGT
  const yOf = (id: TierId) => { let yy = TOP; for (const r of ROWS) { if (r.id === id) return [yy, yy + r.h]; yy += r.h; } return [0, 0]; };
  const brace = (from: TierId, to: TierId, label: string) => {
    const [y1] = yOf(from), [, y2] = yOf(to), x = X0 + 200 + halfAt(y2) + 22;
    return `<path d="M${x - 6},${y1 + 4} h6 v${y2 - y1 - 8} h-6" class="cl-brace"/><text x="${x + 10}" y="${(y1 + y2) / 2 + 5}" class="cl-eu">${label}</text>`;
  };
  s += brace('DOCG', 'DOC', 'EU: DOP') + brace('IGT', 'IGT', 'EU: IGP');
  return `<svg class="cl-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Pyramid of Italian wine designations">${s}</svg>`;
}

const chip = (w: (typeof wines)[number], focus?: string) =>
  `<li><button type="button" data-drink="${esc(w.id)}" class="${w.id === focus ? 'is-focus' : ''}">${esc(w.name.it)}</button></li>`;

/** Ile denominacji z listy MASAF ma wpis na mapie i które mają więcej niż jeden. */
function coverageHtml(level: 'DOCG' | 'DOC', total: number) {
  const per = new Map<string, string[]>();
  for (const w of wines) if (w.denomination === level) { const d = dopOf(w); if (d) per.set(d.names[0], [...(per.get(d.names[0]) ?? []), w.name.it]); }
  const entries = [...per.values()].reduce((n, a) => n + a.length, 0);
  const multi = [...per].filter(([, a]) => a.length > 1);
  const more = !multi.length ? '' : multi.length === 1
    ? ` ${multi.map(([n, a]) => `${esc(n)} has ${a.length} entries (${a.map(esc).join(', ')})`).join('; ')}.`
    : ` ${multi.length} of them have more than one entry (for example a red and a white), so there are ${entries} entries.`;
  return `<p class="cl-cover"><b>On our map: ${per.size === total ? `all ${total}` : `${per.size} of ${total}`} ${level}.</b>${more}</p>`;
}

/** Regiony według liczby denominacji (lista MASAF), pod każdym wina z mapy. */
function regionsHtml(level: 'DOCG' | 'DOC', focus?: string) {
  const rows = perRegion(level), max = Math.max(...rows.map(([, n]) => n));
  const here = (r: string) => wines.filter((w) => w.denomination === level && (w.region === r || w.alsoIn?.includes(r))).sort((a, b) => a.name.it.localeCompare(b.name.it));
  return `<h3 class="cl-h3">${level} by region</h3>
    <ol class="cl-regs">${rows.map(([r, n]) => `<li><div class="cl-reg"><span>${esc(regionName(r))}</span><b style="--w:${(n / max) * 100}%"><i>${n}</i></b></div>
      <ul class="cl-chips">${here(r).map((w) => chip(w, focus)).join('')}</ul></li>`).join('')}</ol>
    <p class="cl-note">The bar counts denominations on the MASAF list. A denomination shared by two regions counts in each of them.</p>`;
}

function cardHtml(t: Tier, focus?: string) {
  const level = t.id === 'DOCG' || t.id === 'DOC' ? t.id : undefined;
  return `<p class="cl-kick">${t.eu ? `Part of the EU category ${t.eu} since 2010` : t.id === 'mga' ? 'The tip' : 'The base'}</p>
    <h2 class="cl-title">${esc(t.label)}${t.count ? ` <span class="cl-n">${t.count}</span>` : ''}</h2>
    <p class="cl-full"><i>${esc(t.full)}</i>${t.it ? `, ${esc(t.it)}` : ''}</p>
    ${t.count ? `<p class="cl-cnote">${t.count} ${esc(t.countNote ?? '')}</p>` : ''}
    <ul class="cl-points">${t.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
    ${level && t.count ? coverageHtml(level, t.count) + regionsHtml(level, focus) : ''}
    ${t.id === 'IGT' ? `<h3 class="cl-h3">A few from the register</h3><p>${IGT_EXAMPLES.map(esc).join(' · ')}</p><p class="cl-note">Our map has no IGT wines yet.</p>` : ''}
    <h3 class="cl-h3">Sources</h3><ul class="cl-src">${t.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join('')}</ul>`;
}

export const mount: MountBoard = (root, close, ctx) => {
  const focusWine = ctx.drinkId ? wines.find((w) => w.id === ctx.drinkId) : undefined;
  let tier: TierId = focusWine?.denomination ?? 'DOCG';
  root.innerHTML = `<div class="cl">
    <header class="xp-bar cl-head"><div><p class="xp-kicker">Drinks</p><h1 class="xp-h1">DOCG, DOC, IGT</h1>
      <p class="cl-lead">Italian wine law sorts wines into steps. The higher the step, the smaller the area and the stricter the rules. Tap a step to see what it promises.${focusWine ? ` <b>${esc(focusWine.name.it)}</b> is a ${focusWine.denomination}.` : ''}</p></div>
      <button type="button" class="xp-x" aria-label="Close">✕<span> Close</span></button></header>
    <div class="cl-main"><section class="cl-stage">${pyramidSvg()}<p class="cl-cap">A wider step means a larger area and looser rules, not more wines. The numbers count the denominations on each step.</p></section><aside class="cl-card" aria-live="polite"></aside></div></div>`;
  const card = root.querySelector<HTMLElement>('.cl-card')!;
  const render = () => {
    root.querySelectorAll<SVGGElement>('.cl-tier').forEach((g) => { g.classList.toggle('is-on', g.dataset.tier === tier); g.setAttribute('aria-pressed', String(g.dataset.tier === tier)); });
    card.innerHTML = cardHtml(TIERS.find((t) => t.id === tier)!, focusWine?.id);
    card.scrollTop = 0;
    card.querySelectorAll<HTMLButtonElement>('[data-drink]').forEach((b) => (b.onclick = () => ctx.openDrink?.(b.dataset.drink!)));
  };
  root.querySelectorAll<SVGGElement>('.cl-tier').forEach((g) => {
    const pick = () => { tier = g.dataset.tier as TierId; render(); };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  root.querySelector<HTMLButtonElement>('.xp-x')!.onclick = close;
  render();
  return () => {};
};
