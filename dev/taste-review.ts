// Arkusz przeglądu szkiców profilu smaku: każdy szkic jako sześciokąt z uzasadnieniem, obok wzorce skali.
import '../src/tokens.css';
import '../src/style.css';
import { dishes } from '../src/data';
import { regionName } from '../src/strings';
import { tasteHtml } from '../src/taste';
import type { Dish } from '../src/schema';

type Draft = { batch: string; order: (keyof NonNullable<Dish['taste']>)[]; dishes: Record<string, { v: number[]; why: string }> };
const files = import.meta.glob<Draft>('../data/taste-drafts/*.json', { eager: true, import: 'default' });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const card = (d: Dish & { region: string }, why?: string) => `<article class="tcard">
  <h3>${esc(d.name.it)} <small>${esc(regionName(d.region))} · <code>${d.id}</code></small></h3>
  ${tasteHtml(d)}
  ${why ? `<p class="why">${esc(why)}</p>` : ''}
</article>`;

// wzorce skali: 15 pierwszych dań z profilem (nie ma ich w szkicach)
const drafted = new Set(Object.values(import.meta.glob<{ dishes: Record<string, unknown> }>('../data/taste-drafts/*.json', { eager: true, import: 'default' })).flatMap((f) => Object.keys(f.dishes)));
document.getElementById('anchors')!.innerHTML = dishes.filter((d) => d.taste && !drafted.has(d.id)).map((d) => card(d)).join('');

let html = '', nav = '';
for (const [path, f] of Object.entries(files)) {
  const name = path.split('/').pop()!.replace('.json', '');
  nav += `<a href="#b-${name}">${esc(name)} (${Object.keys(f.dishes).length})</a> `;
  const byRegion = new Map<string, string[]>();
  for (const d of dishes) {
    const x = f.dishes[d.id];
    if (!x) continue;
    const taste = Object.fromEntries(f.order.map((k, i) => [k, x.v[i]])) as NonNullable<Dish['taste']>;
    byRegion.set(d.region, [...(byRegion.get(d.region) ?? []), card({ ...d, taste }, x.why)]);
  }
  html += `<section id="b-${name}"><h2>${esc(f.batch)}</h2>${[...byRegion].map(([r, cs]) => `<h3 class="reg">${esc(regionName(r))}</h3><div class="tgrid">${cs.join('')}</div>`).join('')}</section>`;
}
document.getElementById('drafts')!.innerHTML = html;
document.getElementById('batches')!.innerHTML = nav;

const st = document.createElement('style');
st.textContent = `
  html, body { height: auto; } body { display: block; overflow: visible; background: var(--paper); }
  .review { max-width: 1400px; margin: 0 auto; padding: 24px; font-family: var(--font-ui); color: var(--ink); }
  .review h1 { font: italic 700 34px var(--font-display); margin: 0 0 6px; }
  .review h2 { font: 700 24px var(--font-display); margin: 28px 0 8px; border-bottom: var(--line-strong); padding-bottom: 6px; }
  .reg { font: italic 700 19px var(--font-display); margin: 18px 0 8px; }
  .tgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
  .tcard { background: var(--paper-light); border: var(--line); border-radius: var(--radius); padding: 10px 12px; }
  .tcard h3 { margin: 0; font: 700 16px var(--font-display); }
  .tcard h3 small { display: block; font: 11px var(--font-ui); color: var(--ink-muted); }
  .tcard .taste { margin: 4px 0 0; padding: 0; border: 0; background: none; box-shadow: none; }
  .tcard .taste h3 { display: none; }
  .why { margin: 4px 0 0; font-size: 12.5px; line-height: 1.4; color: var(--ink-muted); }`;
document.head.append(st);
