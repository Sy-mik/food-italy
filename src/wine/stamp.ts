// Pieczątka wina: pierścień w kolorze stylu (--wine-*), jasny środek, ikona stylu (src/wine/icons), tak jak
// pieczątka dania (src/stamp.ts, klasa .dish-icon). Ikony są małe, więc wstawiamy je wprost, bez <symbol>.
import { WINE_STYLES, type WineStyle } from './styles';

const files = import.meta.glob<string>('./icons/*.svg', { eager: true, query: '?raw', import: 'default' });
const ICONS = new Map<string, string>();
for (const [path, raw] of Object.entries(files)) ICONS.set(path.split('/').pop()!.replace('.svg', ''), raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''));

/** Kolor stylu i tekstu na nim jako zmienne CSS (--c, --on) do atrybutu style. */
export const wineVars = (s: WineStyle) => `--c:var(--wine-${s});--on:var(--wine-${s}-on)`;

/** `icon`: własna ikona wina z src/wine/icons; bez niej ikona stylu. */
export function wineStamp(style: WineStyle, size?: number, icon?: string, cls = '') {
  const name = icon && ICONS.has(icon) ? icon : style;
  const dims = size ? `;width:${size}px;height:${size}px` : '';
  return `<span class="dish-icon wine-icon${cls ? ` ${cls}` : ''}" style="${wineVars(style)}${dims}"><span><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(name) ?? ''}</svg></span></span>`;
}

export const styleName = (s: WineStyle) => WINE_STYLES[s];
