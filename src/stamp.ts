import { iconFor, catVars, type DishEntry } from './data';
import { illustrationFor } from './illustrations';

/** Pieczątka dania poza mapą (karta, listy, wyszukiwarka): pierścień w kolorze kategorii, a w środku ilustracja
 *  talerza (src/illustrations), gdy danie ją ma, albo ikona. Na mapie zostają ikony: ilustracja w 30 px to plama. */
export function dishStamp(d: DishEntry, size?: number, cls = '') {
  const illo = illustrationFor(d.id);
  const inner = illo
    ? `<img src="${illo}" alt="" loading="lazy" decoding="async">`
    : `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#ic-${iconFor(d)}"/></svg>`;
  const dims = size ? `;width:${size}px;height:${size}px` : '';
  return `<span class="dish-icon${illo ? ' has-illo' : ''}${cls ? ` ${cls}` : ''}" style="${catVars(d.category)}${dims}"><span>${inner}</span></span>`;
}

export const hasIllustration = (d: DishEntry) => !!illustrationFor(d.id);
