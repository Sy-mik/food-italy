import { iconFor, catVars, type DishEntry } from './data';
import { illustrationFor } from './illustrations';

/** Danie poza mapą (karta, listy, wyszukiwarka): papierowa figurka (src/illustrations), a gdy danie nie ma ilustracji,
 *  pieczątka z pierścieniem w kolorze kategorii i ikoną. */
export function dishStamp(d: DishEntry, size?: number, cls = '') {
  const illo = illustrationFor(d.id);
  const inner = illo
    ? `<img src="${illo}" alt="" loading="lazy" decoding="async">`
    : `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-${iconFor(d)}"/></svg>`;
  const dims = size ? `;width:${size}px;height:${size}px` : '';
  return `<span class="dish-icon${illo ? ' has-illo' : ''}${cls ? ` ${cls}` : ''}" style="${catVars(d.category)}${dims}"><span>${inner}</span></span>`;
}

export const hasIllustration = (d: DishEntry) => !!illustrationFor(d.id);
