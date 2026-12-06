// Pieczątka wina: pierścień w kolorze stylu (--wine-*), jasny środek, ikona stylu (src/wine/icons), tak jak
// pieczątka dania (src/stamp.ts, klasa .dish-icon). Ikony są małe, więc wstawiamy je wprost, bez <symbol>.
import { DRINK_KINDS, SPIRIT_KINDS, WINE_STYLES, type DrinkLook, type WineStyle } from './styles';

const files = import.meta.glob<string>('./icons/*.svg', { eager: true, query: '?raw', import: 'default' });
/** Wnętrza ikon (bez <svg>) według nazwy pliku: do pieczątek HTML i do <symbol> na mapie. */
export const ICONS = new Map<string, string>();
for (const [path, raw] of Object.entries(files)) ICONS.set(path.split('/').pop()!.replace('.svg', ''), raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''));

const token = (l: DrinkLook) => (l in SPIRIT_KINDS ? `--drink-${l}` : `--wine-${l}`);
/** Kolor stylu wina albo rodzaju napoju i tekstu na nim jako zmienne CSS (--c, --on) do atrybutu style. */
export const wineVars = (l: DrinkLook) => `--c:var(${token(l)});--on:var(${token(l)}-on)`;

/** `style`: styl wina albo rodzaj napoju. `icon`: własna ikona z src/wine/icons; bez niej ikona stylu/rodzaju. */
export function wineStamp(style: DrinkLook, size?: number, icon?: string, cls = '') {
  const name = icon && ICONS.has(icon) ? icon : style;
  const dims = size ? `;width:${size}px;height:${size}px` : '';
  return `<span class="dish-icon wine-icon${cls ? ` ${cls}` : ''}" style="${wineVars(style)}${dims}"><span><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS.get(name) ?? ''}</svg></span></span>`;
}

/** Nazwa ikony pieczątki: własna ikona napoju albo ikona stylu/rodzaju. */
export const iconName = (look: DrinkLook, icon?: string) => (icon && ICONS.has(icon) ? icon : look);

export const styleName = (s: WineStyle) => WINE_STYLES[s];
/** Nazwa stylu wina albo rodzaju napoju. */
export const lookName = (l: DrinkLook): string => (l in SPIRIT_KINDS ? DRINK_KINDS[l as keyof typeof DRINK_KINDS] : WINE_STYLES[l as WineStyle]);
