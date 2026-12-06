// Rysunki planszy „Inside a cantina”: sześć stanowisk w równych polach (120 × 258) i małe ikony naczyń.
// Bez napisów w SVG: podpisy stanowisk stoją w HTML pod rysunkiem (czytelne także na telefonie).
// Kolor płynu to zmienna CSS --ct-liquid na <svg>, więc suwak maceracji nie przerysowuje sceny.
import type { Station } from './data';

export const SLOT = 120;
export const STATIONS: { id: Station; label: string }[] = [
  { id: 'grapes', label: 'Grapes' },
  { id: 'crusher', label: 'Crusher' },
  { id: 'tank', label: 'Tank' },
  { id: 'press', label: 'Press' },
  { id: 'cellar', label: 'Cellar' },
  { id: 'bottle', label: 'Bottle' },
];

const TANK_IN = 'M31 64 Q31 38 60 38 Q89 38 89 64 V198 Q89 203 84 203 H36 Q31 203 31 198 Z';
const BOTTLE_IN = 'M56 122 C55 140 39 143 39 164 V223 Q39 227 43 227 H77 Q81 227 81 223 V164 C81 143 65 140 64 122 Z';

const barrel = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="25" class="ct-wood"/><circle cx="${x}" cy="${y}" r="17.5" class="ct-head-ring"/>
  <path d="M${x - 16} ${y - 7} H${x + 16} M${x - 16} ${y + 7} H${x + 16}" class="ct-thin"/><circle cx="${x}" cy="${y}" r="2.6" class="ct-dot"/>`;

// Każde stanowisko rysowane wokół x = 60, podłoga na y = 232.
const DRAW: Record<Station, string> = {
  grapes: `<path d="M61 160 q1 -12 9 -14" class="ct-ink"/><path d="M68 148 q12 -15 25 -7 q-3 14 -19 15 z" class="ct-leaf"/>
    ${[[50, 160], [63, 159], [75, 161], [41, 172], [55, 171], [69, 171], [82, 172], [34, 184], [48, 183], [62, 183], [76, 183], [88, 184]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8.5" class="ct-grape"/>`).join('')}
    <path d="M20 190 H100 L95 232 H25 Z" class="ct-wood"/><path d="M22 204 H98 M23.5 218 H96.5" class="ct-thin"/>`,
  crusher: `<path d="M36 176 V232 M84 176 V232 M29 232 H43 M77 232 H91" class="ct-leg"/>
    ${[[50, 84], [63, 78], [72, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" class="ct-grape"/>`).join('')}
    <path d="M22 94 H98 L85 132 H35 Z" class="ct-metal"/><rect x="29" y="132" width="62" height="44" rx="3" class="ct-metal"/>
    <circle cx="48" cy="154" r="11.5" class="ct-dark"/><circle cx="72" cy="154" r="11.5" class="ct-dark"/>
    <path d="M48 146 V162 M40 154 H56 M72 146 V162 M64 154 H80" class="ct-thin"/>
    <path d="M91 154 H104 M104 142 V166" class="ct-ink"/><circle cx="104" cy="142" r="3.5" class="ct-dot"/>
    <path d="M16 148 l-9 7 M18 160 l-11 3 M17 171 l-8 -1" class="ct-stem"/>
    <path d="M46 176 H74 L70 192 H50 Z" class="ct-metal"/>
    <path d="M40 204 H80 L77 226 H43 Z" class="ct-metal"/><path d="M41 206 H79 L78 213 H42 Z" class="ct-must"/><path d="M40 204 H80 L77 226 H43 Z" class="ct-outline"/>`,
  tank: `<path d="M33 206 V232 M87 206 V232 M26 232 H40 M80 232 H94" class="ct-leg"/>
    <rect x="50" y="21" width="20" height="11" rx="2" class="ct-dark"/><rect x="96" y="184" width="11" height="8" rx="1.5" class="ct-dark"/>
    <path d="M24 62 Q24 30 60 30 Q96 30 96 62 V200 Q96 210 86 210 H34 Q24 210 24 200 Z" class="ct-metal"/>
    <path d="${TANK_IN}" class="ct-air"/>
    <g clip-path="url(#ct-tcav)"><rect x="24" y="82" width="72" height="130" class="ct-liquid"/>
      ${[[40, 186, 0, 2.6], [52, 170, -1.1, 3.1], [63, 192, -2, 2.2], [72, 176, -0.6, 2.8], [80, 190, -1.6, 2.4], [46, 150, -2.4, 3.4]].map(([x, y, d, t]) => `<circle cx="${x}" cy="${y}" r="3" class="ct-bubble" style="--d:${d}s;--t:${t}s"/>`).join('')}
      <path d="M24 84 q6 -9 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 V98 H24 Z" class="ct-cap"/></g>
    <path d="${TANK_IN}" class="ct-outline"/>`,
  press: `<path d="M22 96 V232 M98 96 V232" class="ct-leg"/><path d="M39 60 H81" class="ct-leg"/><path d="M60 60 V136" class="ct-screw"/>
    <path d="M55 70 l10 5 M55 82 l10 5 M55 106 l10 5 M55 118 l10 5" class="ct-thin"/>
    <rect x="14" y="88" width="92" height="12" rx="2" class="ct-wood"/>
    <rect x="30" y="140" width="60" height="74" class="ct-wood"/><path d="M40 140 V214 M50 140 V214 M60 140 V214 M70 140 V214 M80 140 V214" class="ct-thin"/>
    <path d="M30 156 H90 M30 198 H90" class="ct-hoop"/><rect x="33" y="132" width="54" height="9" rx="1.5" class="ct-dark"/>
    <rect x="16" y="214" width="88" height="10" rx="2" class="ct-wood"/><path d="M104 219 h8 v4" class="ct-ink"/><path d="M112 226 q-3.5 5 0 6 q3.5 -1 0 -6 z" class="ct-liquid ct-drop"/>`,
  cellar: `<path d="M5 232 l9 -11 v11 z M115 232 l-9 -11 v11 z" class="ct-dark"/>${barrel(34, 206)}${barrel(86, 206)}${barrel(60, 162)}`,
  bottle: `<rect x="53" y="56" width="14" height="16" rx="2" class="ct-cork"/>
    <path d="M52 70 H68 V112 C68 134 86 138 86 162 V224 Q86 232 78 232 H42 Q34 232 34 224 V162 C34 138 52 134 52 112 Z" class="ct-glass"/>
    <path d="${BOTTLE_IN}" class="ct-liquid"/>
    <path d="M52 70 H68 V112 C68 134 86 138 86 162 V224 Q86 232 78 232 H42 Q34 232 34 224 V162 C34 138 52 134 52 112 Z" class="ct-outline"/>
    <rect x="42" y="176" width="36" height="30" class="ct-label"/><path d="M48 186 H72 M52 195 H68" class="ct-thin"/>`,
};

/** Scena: stanowiska stoją w kolejności tablicy; index.ts przesuwa je stylem transform, gdy zmienia się ścieżka. */
export function sceneSvg() {
  const n = STATIONS.length;
  return `<svg class="ct-svg" viewBox="0 0 ${n * SLOT} 258" aria-hidden="true" focusable="false">
    <defs><clipPath id="ct-tcav"><path d="${TANK_IN}"/></clipPath></defs>
    <path d="M6 232 H${n * SLOT - 6}" class="ct-floor"/>
    ${STATIONS.map((s) => `<g class="ct-st" data-st="${s.id}"><rect x="5" y="8" width="${SLOT - 10}" height="232" rx="4" class="ct-hit"/>${DRAW[s.id]}</g>`).join('')}
    ${STATIONS.slice(1).map((_, i) => `<path d="M${(i + 1) * SLOT - 11} 249 h20 m-6 -5 l6 5 l-6 5" class="ct-arrow"/>`).join('')}</svg>`;
}

const icon = (body: string) => `<svg class="ct-vicon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;
/** Ikony naczyń, po nazwie z VESSELS. */
export const VESSEL_ICONS: Record<string, string> = {
  Terracotta: icon(`<path d="M18 6 H30 M20 6 V12 C8 18 10 34 21 43 H27 C38 34 40 18 28 12 V6" class="ct-clay"/><path d="M15 22 H33" class="ct-thin"/>`),
  Wood: icon(`<path d="M8 12 Q24 6 40 12 Q44 24 40 36 Q24 42 8 36 Q4 24 8 12 Z" class="ct-wood"/><path d="M15 10 Q12 24 15 38 M33 10 Q36 24 33 38" class="ct-hoop"/><circle cx="24" cy="24" r="2.2" class="ct-dot"/>`),
  Concrete: icon(`<path d="M7 12 H41 V42 H7 Z" class="ct-concrete"/><rect x="18" y="6" width="12" height="6" class="ct-dark"/><rect x="19" y="28" width="10" height="9" rx="1.5" class="ct-dark"/><path d="M7 20 H41" class="ct-thin"/>`),
  'Stainless steel': icon(`<path d="M13 38 V44 M35 38 V44" class="ct-leg"/><path d="M11 14 Q11 5 24 5 Q37 5 37 14 V34 L27 40 H21 L11 34 Z" class="ct-metal"/><path d="M11 18 H37 M11 28 H37" class="ct-thin"/>`),
};
