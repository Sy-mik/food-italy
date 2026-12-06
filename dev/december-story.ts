// Story „December in season” (moduł Seasons, krok S8): okładka z produktami grudnia i slajdy seasonSlide().
// Dane z data/seasons/produce.json, te same co na stronie /seasons/#month/12.
import '../src/tokens.css';
import './story.css';
import { KINDS, PRODUCE } from '../src/explainers/seasons/data';
import { GLYPH } from '../src/explainers/seasons/glyphs';
import { renderStory, seasonSlide } from './story-kit';

const M = 12;
const inSeason = PRODUCE.filter((p) => p.months.includes(M));
// najpierw produkty w szczycie, potem te, które dopiero się zaczynają albo kończą
const sorted = [...inSeason].sort((a, b) => +b.peak.includes(M) - +a.peak.includes(M));
const cover = `<p class="kicker">Flavours of Italy · Seasons</p>
  <h1>December <em>in season</em></h1>
  <p class="lead">${inSeason.length} products from the Seasons calendar, and how four of them change through the winter.</p>
  <ul class="s-cover">${sorted.map((p) => `<li><svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5" fill="${KINDS[p.kind].hex}"/>${GLYPH[p.glyph] ?? ''}</svg>${p.name}<small>${p.peak.includes(M) ? 'At its best' : p.months.at(-1) === M ? 'Last weeks' : 'In season'}</small></li>`).join('')}</ul>`;

// produkty z wariantem sezonowym (S4) plus bergamotka w szczycie
const picks = ['radicchio', 'blood-orange', 'cavolo-nero', 'new-oil', 'bergamot'];
for (const id of picks) if (!inSeason.some((p) => p.id === id)) throw new Error(`${id} nie jest w sezonie w grudniu`);

renderStory(null, [cover, ...picks.map((id) => seasonSlide(id, M))]);
