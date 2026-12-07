// Profil kuchni regionu (docs/PLAN-PROFIL.md): podstawowe produkty i 2–3 zdania o tym, na czym polega ta kuchnia.
// Ten sam blok w panelu regionu i na planszy miasta (desktop i telefon). Dane: data/cuisine/NN-region.json.
import './cuisine.css';
import type { CuisineFile } from './schema';
import { regionName } from './strings';

const files = import.meta.glob<CuisineFile>('../data/cuisine/*.json', { eager: true, import: 'default' });
const byRegion = new Map(Object.values(files).map((f) => [f.region, f]));

/** Profil kuchni regionu po kodzie ISTAT („03”), undefined, gdy jeszcze go nie ma. */
export const cuisineOf = (region: string | undefined) => (region ? byRegion.get(region) : undefined);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
/** Twierdzenia bez źródła dostają dopisek, jak w granicach smaku (TAGTXT w explainers/borders/data.ts). */
const NOTE: Record<string, string> = { gen: 'general knowledge', simp: 'simplified', unchk: 'not checked' };
/** Podpis źródła z adresu: „it.wikipedia · Cucina lombarda”. */
function srcLabel(u: string) {
  try {
    const url = new URL(u), page = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() ?? '').replace(/_/g, ' ');
    return `${url.hostname.replace(/^www\./, '').replace(/\.org$|\.it$|\.com$/, '')}${page ? ` · ${page}` : ''}`;
  } catch { return u; }
}

/** Blok „Cuisine profile”. `city`: nagłówek dla planszy miasta, które pokazuje profil swojego regionu (decyzja D1). */
export function cuisineHtml(region: string | undefined, opts: { city?: boolean } = {}) {
  const c = cuisineOf(region);
  if (!c) return '';
  const staple = (s: CuisineFile['staples'][number]) => {
    const [kind, id] = (s.link ?? ':').split(':'), name = esc(s.name.en), note = NOTE[s.tag] ? ` title="${NOTE[s.tag]}"` : '';
    if (kind === 'dish') return `<li><button type="button" class="cuisine-chip is-link" data-cuisine-dish="${esc(id)}"${note}>${name}</button></li>`;
    if (kind === 'produce') return `<li><a class="cuisine-chip is-link" href="${import.meta.env.BASE_URL}seasons/#product/${encodeURIComponent(id)}"${note}>${name}</a></li>`;
    return `<li><span class="cuisine-chip"${note}>${name}</span></li>`;
  };
  const sentence = (t: CuisineFile['summary'][number]) => `${esc(t.en)}${NOTE[t.tag] ? ` <small class="cuisine-note">(${NOTE[t.tag]})</small>` : ''}`;
  const sources = [...new Set([...c.staples, ...c.summary].flatMap((x) => (x.source ? [x.source] : [])))];
  return `<section class="cuisine" aria-label="Cuisine profile">
    <h3 class="cuisine-h">${opts.city ? `The cuisine of ${esc(regionName(c.region))}` : 'Cuisine profile'}</h3>
    <p class="cuisine-k">Built on</p>
    <ul class="cuisine-staples">${c.staples.map(staple).join('')}</ul>
    <p class="cuisine-about">${c.summary.map(sentence).join(' ')}</p>
    ${sources.length ? `<p class="cuisine-src">Source${sources.length > 1 ? 's' : ''}: ${sources.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(srcLabel(u))}</a>`).join(', ')}</p>` : ''}
  </section>`;
}

/** Kliknięcie produktu z kartą dania: każde miejsce otwiera danie po swojemu (panel mapy, plansza miasta). */
export function wireCuisine(root: ParentNode, openDish: (id: string) => void) {
  root.querySelectorAll<HTMLButtonElement>('[data-cuisine-dish]').forEach((b) => (b.onclick = () => openDish(b.dataset.cuisineDish!)));
}
