// Dania na slajdach karuzel stolic (dev/city-carousel.ts) i map z papieru (dev/region-carousel.ts), B-113: pieczątka dania,
// nazwa i opis z bazy (data/regions, pola `en`) oraz źródło. Nic nie dopisujemy: danie bez opisu po angielsku przerywa
// eksport. Pieczątka jak w karcie dania (src/stamp.ts): pierścień w kolorze kategorii, w środku ilustracja talerza
// (src/illustrations) albo ikona dania; tutaj z ikoną wpisaną wprost, bo strony w dev/ nie mają arkusza symboli ikon.
import { dishes, ICONS, iconFor, type DishEntry } from '../src/data';
import { illustrationFor } from '../src/illustrations';
import { esc } from './module-carousel';

export type DishEn = DishEntry & { description: { en: string } };

/** Danie z bazy po id; brak dania albo jego opisu po angielsku przerywa eksport. */
export function dishOf(id: string): DishEn {
  const d = dishes.find((x) => x.id === id);
  if (!d) throw new Error(`Nie ma dania ${id} w data/regions`);
  if (!d.description.en?.trim()) throw new Error(`Danie ${id} nie ma opisu po angielsku (description.en): nie ma czego dać na slajd`);
  return d as DishEn;
}

/** Pieczątka dania o średnicy `size` px. */
export function stampHtml(d: DishEntry, size = 120) {
  const illo = illustrationFor(d.id);
  const inner = illo ? `<img src="${illo}" alt="">` : `<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(iconFor(d)) ?? ''}</svg>`;
  return `<span class="dst" style="--c:var(--cat-${d.category});--s:${size}px"><span>${inner}</span></span>`;
}

/** Nazwa dania po włosku i, gdy jest w danych i jest inna, po angielsku. */
const nameHtml = (d: DishEntry) => `${esc(d.name.it)}${d.name.en && d.name.en !== d.name.it ? `<small>${esc(d.name.en)}</small>` : ''}`;

/** Danie pod rysunkiem: pieczątka, nazwa i opis. */
export const dishBlock = (d: DishEn) =>
  `<div class="dish-b">${stampHtml(d)}<div><p class="dish-n">${nameHtml(d)}</p><p class="dish-d">${esc(d.description.en)}</p></div></div>`;

/** Lista dań w dwóch kolumnach: pieczątka i nazwa. */
export const dishGrid = (ds: DishEntry[], size = 104) =>
  `<ol class="dish-grid">${ds.map((d) => `<li>${stampHtml(d, size)}<span>${nameHtml(d)}</span></li>`).join('')}</ol>`;

/** Źródło jako krótki napis: „Wikipedia (it): Risotto alla milanese” albo sama domena. */
export function sourceLabel(url: string) {
  const u = new URL(url), host = u.hostname.replace(/^www\./, ''), wiki = /^(\w+)\.wikipedia\.org$/.exec(host);
  if (wiki && u.pathname.startsWith('/wiki/')) return `Wikipedia (${wiki[1]}): ${decodeURIComponent(u.pathname.slice(6)).replace(/_/g, ' ')}`;
  return host;
}

/** Źródła opisów dań (pole `sources` każdego dania, bez powtórzeń). */
export function sourceLine(ds: DishEntry[]) {
  const all = [...new Set(ds.flatMap((d) => d.sources.map(sourceLabel)))];
  return `<p class="credit">${all.length > 1 ? 'Sources' : 'Source'}: ${all.map(esc).join('; ')}.</p>`;
}
