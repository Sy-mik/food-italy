// Arkusz przeglądu szkiców profilu smaku: każdy szkic jako sześciokąt z uzasadnieniem, obok wzorce skali.
import '../src/tokens.css';
import '../src/style.css';
import { dishes } from '../src/data';
import { regionName } from '../src/strings';
import { tasteHtml } from '../src/taste';
import { hexSvg } from '../src/hex';
import { PRODUCE } from '../src/explainers/seasons/data';
import type { Dish } from '../src/schema';

type Draft = { batch: string; order: (keyof NonNullable<Dish['taste']>)[]; dishes: Record<string, { v: number[]; why: string }> };
type ProduceDraft = { batch: string; note: string; order: string[];
  produce: Record<string, { v?: number[]; why: string; aroma?: string; skip?: boolean; sameAs?: string; axes?: Record<string, string> }> };
const raw = import.meta.glob<Draft & ProduceDraft>('../data/taste-drafts/*.json', { eager: true, import: 'default' });
// szkice dań mają klucz `dishes`; szkic produktów sezonowych (`produce`) ma osobną sekcję na dole
const files = Object.fromEntries(Object.entries(raw).filter(([, f]) => f.dishes)) as Record<string, Draft>;
const produceDrafts = Object.values(raw).filter((f) => f.produce) as ProduceDraft[];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const card = (d: Dish & { region: string }, why?: string) => `<article class="tcard">
  <h3>${esc(d.name.it)} <small>${esc(regionName(d.region))} · <code>${d.id}</code></small></h3>
  ${tasteHtml(d)}
  ${why ? `<p class="why">${esc(why)}</p>` : ''}
</article>`;

// wzorce skali: 15 pierwszych dań z profilem (nie ma ich w szkicach)
const drafted = new Set(Object.values(files).flatMap((f) => Object.keys(f.dishes)));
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
// produkty sezonowe: sześciokąt (bez ostrości, ta jest liczbą), uzasadnienie osi, aromat albo pominięcie
const HEX = (['sweet', 'sour', 'bitter', 'salty', 'umami', 'rich'] as const).map((key) => ({ key, label: key[0].toUpperCase() + key.slice(1) }));
for (const f of produceDrafts) {
  nav += `<a href="#b-produce">produce (${Object.keys(f.produce).length})</a> `;
  const cards = PRODUCE.map((p) => {
    const x = f.produce[p.id];
    if (!x) return `<article class="tcard"><h3>${esc(p.name)} <small><code>${p.id}</code></small></h3><p class="why">brak w szkicu</p></article>`;
    const t = x.v ? Object.fromEntries(f.order.map((k, i) => [k, x.v![i]])) : null;
    return `<article class="tcard"><h3>${esc(p.name)} <small>${esc(p.it)} · <code>${p.id}</code>${x.sameAs ? ` · = ${esc(x.sameAs)}` : ''}</small></h3>
      ${t ? hexSvg(t, HEX, undefined, p.name) + `<p class="why"><b>Heat ${t.heat}</b> · ${f.order.map((k, i) => `${k} ${x.v![i]}`).join(', ')}</p>` : ''}
      ${x.aroma ? `<p class="why"><b>Aroma:</b> ${esc(x.aroma)}</p>` : ''}${x.skip ? '<p class="why"><b>Pominięty</b></p>' : ''}
      <p class="why">${esc(x.why)}</p>
      ${x.axes ? `<ul class="axes">${Object.entries(x.axes).map(([k, w]) => `<li><b>${k}</b> ${esc(w)}</li>`).join('')}</ul>` : ''}</article>`;
  }).join('');
  html += `<section id="b-produce"><h2>${esc(f.batch)}</h2><p class="why">${esc(f.note)}</p><div class="tgrid">${cards}</div></section>`;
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
  .why { margin: 4px 0 0; font-size: 12.5px; line-height: 1.4; color: var(--ink-muted); }
  .axes { margin: 4px 0 0; padding-left: 16px; font-size: 12px; line-height: 1.35; color: var(--ink-muted); }
  .tcard > .taste-hex { width: 100%; max-width: 240px; display: block; margin: 0 auto; }`;
document.head.append(st);
