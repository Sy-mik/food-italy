import type { Dish } from './schema';
import { dishes, type DishEntry } from './data';
import { search } from './search';

type Taste = NonNullable<Dish['taste']>;
type Axis = keyof Taste;

/** Osie sześciokąta, zgodnie z ruchem wskazówek zegara od góry. Ostrość (heat) jest osobno. */
const AXES = ['sweet', 'sour', 'bitter', 'salty', 'umami', 'rich'] as const;
const ALL: Axis[] = [...AXES, 'heat'];
const LABEL: Record<Axis, string> = {
  sweet: 'Sweet', sour: 'Sour', bitter: 'Bitter', salty: 'Salty', umami: 'Umami', rich: 'Richness', heat: 'Heat',
};
/** Do zdań o różnicach: „Carbonara is richer”. */
const MORE: Record<Axis, string> = {
  sweet: 'sweeter', sour: 'more sour', bitter: 'more bitter', salty: 'saltier', umami: 'more savoury', rich: 'richer', heat: 'hotter',
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const byId = (id?: string | null) => (id ? dishes.find((d) => d.id === id && d.taste) : undefined);

/** Dania o najbliższym profilu (odległość na 7 osiach; inna kategoria trochę dalej, żeby podpowiedzi były „z tej samej półki”). */
export function similarDishes(d: Dish, n = 3): DishEntry[] {
  const t = d.taste;
  if (!t) return [];
  return dishes
    .filter((x) => x.id !== d.id && x.taste)
    .map((x) => ({ x, dist: Math.hypot(...ALL.map((k) => x.taste![k] - t[k])) + (x.category === d.category ? 0 : 1) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, n)
    .map((r) => r.x);
}

/** Jedno–dwa zdania o największych różnicach. Różnica o 1 punkt to szum szacunku, więc liczą się dopiero 2 i więcej. */
function diffText(a: Dish, b: Dish): string {
  const big = ALL.map((k) => ({ k, d: a.taste![k] - b.taste![k] })).filter((x) => Math.abs(x.d) >= 2)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  if (!big.length) return 'Very close profiles: differences of one point are within the estimate.';
  const side = (dish: Dish, sign: number) => {
    const ks = big.filter((x) => Math.sign(x.d) === sign).slice(0, 3).map((x) => MORE[x.k]);
    return ks.length ? `<b>${esc(dish.name.it)}</b> is ${ks.join(', ')}.` : '';
  };
  return [side(a, 1), side(b, -1)].filter(Boolean).join(' ');
}

export function hexSvg(t: Taste, vs?: Taste, label = ''): string {
  const size = 300, c = size / 2, R = 92, ex = 46;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
    return [c + (Math.cos(a) * R * v) / 5, c + (Math.sin(a) * R * v) / 5];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
  const shape = (x: Taste, cls: string) => `<polygon class="${cls}" points="${poly(AXES.map((a) => Math.max(x[a], 0.25)))}"/>`
    + AXES.map((a, i) => { const [px, py] = pt(i, Math.max(x[a], 0.25)); return `<circle cx="${px}" cy="${py}" r="3.5" class="dot ${cls}-dot"/>`; }).join('');

  let svg = `<svg class="taste-hex" viewBox="${-ex} 0 ${size + 2 * ex} ${size}" role="img" aria-label="${esc(label)}">`;
  for (let k = 5; k >= 1; k--) svg += `<polygon points="${poly(AXES.map(() => k))}" class="${k === 5 ? 'grid outer' : 'grid'}"/>`;
  AXES.forEach((_, i) => { const [x, y] = pt(i, 5); svg += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" class="grid"/>`; });
  svg += shape(t, 'val');
  if (vs) svg += shape(vs, 'val2');
  AXES.forEach((a, i) => {
    const [x, y] = pt(i, 6.2);
    const anchor = Math.abs(x - c) < 2 ? 'middle' : x > c ? 'start' : 'end';
    svg += `<text x="${x}" y="${y + 5}" text-anchor="${anchor}">${LABEL[a]}<tspan class="num"> ${t[a]}</tspan>${vs ? `<tspan class="num2">·${vs[a]}</tspan>` : ''}</text>`;
  });
  return svg + '</svg>';
}

const heatRow = (heat: number, cls = '', name = '') =>
  `<div class="taste-heat ${cls}" aria-hidden="true"><span>${name ? `${esc(name)} · ` : ''}Heat · ${heat}</span><span class="dots">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= heat ? 'on' : ''}"></i>`).join('')}</span></div>`;

const describe = (d: Dish) => `${d.name.it}: ` + ALL.map((k) => `${LABEL[k]} ${d.taste![k]} of 5`).join(', ');

/** Profil smaku: sześciokąt (0–5 na osi) i kropkowa skala ostrości, a pod nim podobne dania i porównanie.
 *  `vsId`: drugie danie nałożone na wykres. Pusty string, gdy danie nie ma pola taste. */
export function tasteHtml(d: Dish, vsId?: string | null): string {
  const t = d.taste;
  if (!t) return '';
  const vs = byId(vsId);
  const sim = similarDishes(d);
  const label = 'Estimated taste profile. ' + describe(d) + (vs ? `. Compared with ${describe(vs)}` : '');
  return `<section class="taste${vs ? ' comparing' : ''}" data-taste="${esc(d.id)}">
    <h3>Taste profile <small>Estimated · 0 to 5</small></h3>
    ${vs ? `<p class="taste-legend"><span class="lg"><span class="sw sw-a"></span><span class="lg-n">${esc(d.name.it)}</span></span><span class="lg"><span class="sw sw-b"></span><span class="lg-n">${esc(vs.name.it)}</span></span>
      <button type="button" class="taste-clear" data-vs="" aria-label="Stop comparing">✕</button></p>` : ''}
    ${hexSvg(t, vs?.taste, label)}
    ${heatRow(t.heat, '', vs ? d.name.it : '')}
    ${vs ? heatRow(vs.taste!.heat, 'heat-b', vs.name.it) : ''}
    ${vs ? `<p class="taste-diff">${diffText(d, vs)}</p>` : ''}
    <div class="taste-compare">
      <span class="taste-sim-label">Similar taste:</span>
      ${sim.map((x) => `<button type="button" class="taste-chip" data-vs="${esc(x.id)}" aria-pressed="${x.id === vs?.id}">${esc(x.name.it)}</button>`).join('')}
      <details class="taste-pick"><summary class="taste-chip">Compare with…</summary>
        <input type="search" class="taste-q" placeholder="Any dish" autocomplete="off" spellcheck="false" aria-label="Compare with dish" />
        <div class="taste-results" role="listbox" aria-label="Dishes to compare"></div>
      </details>
    </div>
  </section>`;
}

/** Podpina przyciski porównania w sekcji smaku. Przerysowuje tylko tę sekcję; `onVs` aktualizuje stan i adres. */
export function wireTaste(root: HTMLElement, d: Dish, onVs: (id: string | null) => void) {
  const sec = root.querySelector<HTMLElement>(`section.taste[data-taste="${CSS.escape(d.id)}"]`);
  if (!sec) return;
  const set = (id: string | null, focusSel?: string) => {
    const next = document.createElement('div');
    next.innerHTML = tasteHtml(d, id);
    const fresh = next.firstElementChild as HTMLElement;
    sec.replaceWith(fresh);
    onVs(id);
    wireTaste(root, d, onVs);
    if (focusSel) root.querySelector<HTMLElement>(focusSel)?.focus();
  };
  sec.querySelectorAll<HTMLButtonElement>('button[data-vs]').forEach((b) => (b.onclick = () => {
    const id = b.dataset.vs || null;
    set(b.getAttribute('aria-pressed') === 'true' ? null : id, id ? undefined : 'section.taste .taste-chip');
  }));
  const q = sec.querySelector<HTMLInputElement>('.taste-q')!;
  const out = sec.querySelector<HTMLElement>('.taste-results')!;
  const pick = sec.querySelector<HTMLDetailsElement>('.taste-pick')!;
  pick.addEventListener('toggle', () => { if (pick.open) q.focus(); });
  q.oninput = () => {
    const hits = search(q.value).flatMap((r) => (r.kind === 'dish' && r.dish.id !== d.id && r.dish.taste ? [r.dish] : [])).slice(0, 6);
    out.innerHTML = q.value.trim()
      ? hits.length ? hits.map((x) => `<button type="button" role="option" class="taste-hit" data-id="${esc(x.id)}">${esc(x.name.it)}</button>`).join('') : `<p class="muted">No match</p>`
      : '';
    out.querySelectorAll<HTMLButtonElement>('[data-id]').forEach((b) => (b.onclick = () => set(b.dataset.id!)));
  };
  q.onkeydown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); out.querySelector<HTMLButtonElement>('[data-id]')?.click(); }
    if (e.key === 'Escape') { e.stopPropagation(); pick.open = false; }
  };
}
