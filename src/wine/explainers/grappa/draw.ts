// Rysunki planszy „Grappa”: sześć stanowisk w równych polach (120 × 258), jak w „Inside a cantina”.
// Bez napisów w SVG. Kolory zmienne: --gr-pomace (wytłoczyny według wina) i --gr-spirit (destylat według miesięcy w drewnie).
// Stanowisko „rest” ma dwa rysunki: szklany balon (bez drewna) i beczkę; pokazuje je CSS według data-wood na planszy.
import type { Station } from './data';

export const SLOT = 120;
export const STATIONS: { id: Station; label: string }[] = [
  { id: 'pomace', label: 'Pomace' },
  { id: 'vat', label: 'Vat' },
  { id: 'still', label: 'Still' },
  { id: 'water', label: 'Water' },
  { id: 'rest', label: 'Rest' },
  { id: 'bottle', label: 'Bottle' },
];

const BOTTLE = 'M52 70 H68 V112 C68 134 86 138 86 162 V224 Q86 232 78 232 H42 Q34 232 34 224 V162 C34 138 52 134 52 112 Z';
const BOTTLE_IN = 'M56 122 C55 140 39 143 39 164 V223 Q39 227 43 227 H77 Q81 227 81 223 V164 C81 143 65 140 64 122 Z';
const skins = (pts: number[][]) => pts.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.62}" transform="rotate(${(x * 7) % 50 - 25} ${x} ${y})" class="gr-skin"/>`).join('');

// Każde stanowisko rysowane wokół x = 60, podłoga na y = 232.
const DRAW: Record<Station, string> = {
  pomace: `${skins([[38, 176, 10], [56, 168, 11], [74, 172, 10], [88, 180, 9], [46, 184, 10], [64, 182, 11], [80, 186, 9], [32, 188, 8], [60, 158, 9]])}
    <path d="M18 190 H102 L96 232 H24 Z" class="gr-wood"/><path d="M20 204 H100 M22 218 H98" class="gr-thin"/>
    <circle cx="30" cy="162" r="2.2" class="gr-seed"/><circle cx="92" cy="166" r="2.2" class="gr-seed"/><circle cx="70" cy="152" r="2.2" class="gr-seed"/>`,
  vat: `<path d="M24 120 H96 L90 232 H30 Z" class="gr-wood"/><path d="M26 150 H94 M28 200 H92" class="gr-hoop"/>
    <path d="M27 128 q8 -9 16 0 t16 0 t16 0 t16 0 L92 142 H28 Z" class="gr-mash"/>
    ${[[42, 116, 0, 2.6], [58, 112, -1.2, 3], [74, 117, -2, 2.3]].map(([x, y, d, t]) => `<circle cx="${x}" cy="${y}" r="3" class="gr-bubble" style="--d:${d}s;--t:${t}s"/>`).join('')}
    <path d="M24 120 H96" class="gr-ink"/>`,
  still: `<path d="M22 226 H74 V232 H22 Z" class="gr-dark"/><path d="M30 214 q4 -10 8 0 q4 -12 8 0 q4 -10 8 0 q4 -12 8 0" class="gr-flame"/>
    <path d="M20 168 Q20 140 48 140 Q76 140 76 168 V204 Q76 214 66 214 H30 Q20 214 20 204 Z" class="gr-copper"/>
    <path d="M36 142 Q36 112 48 108 Q60 112 60 142" class="gr-copper"/><path d="M26 178 H70" class="gr-thin"/>
    <path d="M48 108 Q50 78 78 78 H96" class="gr-pipe"/><path d="M48 108 Q50 78 78 78 H96" class="gr-pipe-in"/>
    <rect x="86" y="88" width="24" height="112" rx="4" class="gr-metal"/>
    <path d="M98 78 V96 q-8 5 0 10 q8 5 0 10 q-8 5 0 10 q8 5 0 10 q-8 5 0 10 q8 5 0 10 q-8 5 0 10 q8 5 0 10 V206" class="gr-coil"/>
    <path d="M90 216 H106 L104 232 H92 Z" class="gr-metal"/><path d="M98 208 q-3 5 0 6 q3 -1 0 -6 z" class="gr-clear gr-drop"/>`,
  water: `<path d="M33 206 V232 M87 206 V232 M26 232 H40 M80 232 H94" class="gr-leg"/>
    <path d="M24 96 Q24 78 60 78 Q96 78 96 96 V200 Q96 210 86 210 H34 Q24 210 24 200 Z" class="gr-metal"/>
    <path d="M31 122 H89 V198 Q89 203 84 203 H36 Q31 203 31 198 Z" class="gr-clear gr-edge"/>
    <path d="M60 30 q-12 17 0 22 q12 -5 0 -22 z" class="gr-waterdrop"/><path d="M60 58 V70 M54 64 l6 7 l6 -7" class="gr-ink"/>
    <path d="M96 150 H108 V166" class="gr-ink"/><circle cx="108" cy="140" r="9" class="gr-dial"/><path d="M108 140 l4 -5" class="gr-thin"/>`,
  rest: `<g class="gr-glassjar"><path d="M52 96 H68 V112 C92 120 98 150 98 176 C98 214 82 232 60 232 C38 232 22 214 22 176 C22 150 28 120 52 112 Z" class="gr-glass"/>
      <path d="M29 160 C28 205 42 226 60 226 C78 226 92 205 91 160 Z" class="gr-spirit"/>
      <path d="M52 96 H68 V112 C92 120 98 150 98 176 C98 214 82 232 60 232 C38 232 22 214 22 176 C22 150 28 120 52 112 Z" class="gr-outline"/><rect x="50" y="84" width="20" height="13" rx="2" class="gr-cork"/></g>
    <g class="gr-cask"><path d="M12 232 l10 -12 v12 z M108 232 l-10 -12 v12 z" class="gr-dark"/>
      <circle cx="60" cy="178" r="46" class="gr-wood"/><circle cx="60" cy="178" r="34" class="gr-ring"/>
      <path d="M30 164 H90 M30 192 H90" class="gr-thin"/><circle cx="60" cy="178" r="4" class="gr-dot"/>
      <path d="M60 206 v8 h8" class="gr-ink"/><path d="M68 216 q-3 5 0 6 q3 -1 0 -6 z" class="gr-spirit gr-drop"/></g>`,
  bottle: `<rect x="53" y="56" width="14" height="16" rx="2" class="gr-cork"/>
    <path d="${BOTTLE}" class="gr-glass"/><path d="${BOTTLE_IN}" class="gr-spirit"/><path d="${BOTTLE}" class="gr-outline"/>
    <rect x="42" y="176" width="36" height="30" class="gr-label"/><path d="M48 186 H72 M52 195 H68" class="gr-thin"/>`,
};

export function sceneSvg() {
  const n = STATIONS.length;
  return `<svg class="gr-svg" viewBox="0 0 ${n * SLOT} 258" aria-hidden="true" focusable="false">
    <path d="M6 232 H${n * SLOT - 6}" class="gr-floor"/>
    ${STATIONS.map((s, i) => `<g class="gr-st" data-st="${s.id}" transform="translate(${i * SLOT} 0)"><rect x="5" y="8" width="${SLOT - 10}" height="232" rx="4" class="gr-hit"/>${DRAW[s.id]}</g>`).join('')}
    ${STATIONS.slice(1).map((_, i) => `<path d="M${(i + 1) * SLOT - 11} 249 h20 m-6 -5 l6 5 l-6 5" class="gr-arrow"/>`).join('')}</svg>`;
}
