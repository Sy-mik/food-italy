// Karuzela modułu „Pasta shapes” (M3, src/explainers/pasta-atlas): karta jednego kształtu z atlasu na kanał.
// Przykład: orecchiette. Slajd 1: rysunek kształtu i co znaczy nazwa; 2: skąd jest, z czego i dlaczego ten sos
// (odznaka „Kitchen logic” jak w module); 3: klasyczne połączenia i sosy z filtra atlasu; 4: „What we know”, fakty
// z etykietami pewności modułu (Documented, Reported, Tradition, Theory, Legend) i źródłem. Teksty z shapes.ts,
// rysunek z draw.ts (symbol pa-sym-<kształt>, ten sam co na planszy okazów); nic nie dopisujemy.
// Inny kształt: zmień SHAPE na id z SHAPE_IDS. Eksport: npm run export:carousel -- pasta-atlas.
import '../src/tokens.css';
import '../src/explainers/pasta-atlas/atlas.css';
import './carousel.css';
import './module-carousel.css';
import { atlasDefs } from '../src/explainers/pasta-atlas/draw';
import { FAMS, SAUCES, SHAPES, TAGS, type ShapeId } from '../src/explainers/pasta-atlas/shapes';
import { esc, renderModuleCarousel } from './module-carousel';

const SHAPE: ShapeId = 'orecchiette';
const s = SHAPES.find((x) => x.id === SHAPE)!;
// numer okazu jak na planszy atlasu: kolejno rodzinami (FAMS), w rodzinie w kolejności SHAPES
const no = (Object.keys(FAMS) as (keyof typeof FAMS)[]).flatMap((f) => SHAPES.filter((x) => x.fam === f)).indexOf(s) + 1;
const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
const logic = '<span class="pa-logic">Kitchen logic</span>';
const sym = (cls: string) => `<svg viewBox="0 0 200 150" class="${cls}" role="img" aria-label="${esc(s.name)}"><use href="#pa-sym-${s.id}"/></svg>`;
const kicker = `<p class="kicker">Pasta shapes · No. ${no} · ${esc(FAMS[s.fam][0])}</p>`;

const slides = [
  `${kicker}
   <h1>${esc(s.name)}</h1>
   ${sym('mc-pa-art')}
   <p class="m-lead">${esc(s.means)}</p>`,

  `${kicker}
   <h1 class="mc-pa-h">Why this shape, <em>with this sauce?</em></h1>
   <dl class="mc-pa-dl"><dt>From</dt><dd>${esc(s.region)}</dd><dt>Dough</dt><dd>${esc(s.dough)}</dd><dt>Shape</dt><dd>${esc(s.size)}</dd></dl>
   <div class="mc-sec"><p class="fact-k">Why this sauce ${logic}</p><p class="m-text">${esc(s.why)}</p></div>`,

  `${kicker}
   <h1 class="mc-pa-h">${esc(s.name)} <em>with…</em></h1>
   ${sym('mc-pa-art mc-pa-art-s')}
   <div class="mc-sec"><p class="fact-k">Classic pairings</p><ul class="mc-pa-list">${s.pairs.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
   <div class="mc-sec"><p class="fact-k">Good with ${logic}</p><ul class="mc-pa-list mc-pa-chips">${s.sauces.map((k) => `<li>${esc(SAUCES[k].label)}</li>`).join('')}</ul></div>`,

  `${kicker}
   <h1 class="mc-pa-h">What we <em>know</em></h1>
   <ul class="mc-pa-know">${s.facts.map(([t, yr, txt, src]) => `<li><span class="pa-tag ${t}">${TAGS[t]}</span>
     <p class="m-text">${yr ? `<b>${esc(yr.replace(/\.$/, ''))}.</b> ` : ''}${txt}${src ? ` <span class="mc-pa-src">Source: ${esc(host(src))}</span>` : ''}</p></li>`).join('')}</ul>`,
];

// symbole kształtów raz, w niewidocznym SVG poza slajdami (te same id co w atlasie)
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${atlasDefs([SHAPE])}</defs></svg>`);
renderModuleCarousel(() => ({ root: 'pa', slides }));
