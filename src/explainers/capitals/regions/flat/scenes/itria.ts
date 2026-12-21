// Scena dużej karty dla miejsca Valle d’Itria (regions/flat, tag itria w cities/bari.ts): białe trulle z szarymi stożkami,
// kamienne murki i oliwki na czerwonej ziemi, rzeźnik z piecem w murze i pionowym rożnem (fornello), stoliki na zewnątrz,
// B-208 (21 grudnia 2026). Styl jak sceny Kampanii (./vesuvio.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami
// c-*; wprost wpisane są kolory, których w palecie nie ma (pasy nieba, słońce, dalekie wzgórza) i drobne kreski.
// Ruch klasami a-*: chmury (a-ripple), oliwki (a-sway w klocku olive z ../kit.ts), dym (a-smoke), płomień w piecu (a-flame).
// Treść wyłącznie z tagu itria: trulle, murki z kamienia na sucho, oliwki na czerwonej ziemi, rzeźnik z piecem w murze,
// pionowy rożen, stoliki na zewnątrz; fakty: What they are (znacznik na zawiniątkach z wieprzowiny na rożnie) i The fornello
// (znacznik na piecu z rożnem). Umowne: wygląd budynku rzeźnika, układ trulli, kolory.
import { cloud, fx, shell } from './shell';
import { dryWall, olive, smoke, table, trullo } from '../kit';

export function sceneItria(u: string): string {
  const { L, O, S } = fx(u);
  const sky = `<rect width="320" height="200" fill="#8cc0d8"/>
  <path ${S} fill="#a8d0de" d="M0 34c60-4 120 2 180 0s100-3 140 0v166H0z"/><path ${S} fill="#c8e0e0" d="M0 62c60-3 120 2 180 0s100-2 140 0v138H0z"/>
  <circle class="a-glow" cx="262" cy="30" r="26" fill="#fff6d6" opacity=".4"/><circle cx="262" cy="30" r="9" fill="#fff6d6"/>${cloud(70, 28, 1, 0)}${cloud(160, 14, 0.7, -4)}`;
  const far = `<path ${L} fill="#b4bd8c" d="M0 110C60 100 120 106 190 100S280 102 320 104V200H0z"/>
  <path ${L} class="c-green" d="M0 124C60 118 120 122 190 119S280 120 320 120V200H0z"/>`;
  const earth = `<path ${L} class="c-redearth" d="M0 136C60 130 120 134 190 131S280 132 320 132V200H0z"/>
  <path d="M0 150h320M0 164h320" stroke="#a0472c" stroke-width=".8" fill="none" opacity=".6"/>`;
  const trulli = `<g ${O}>${dryWall(0, 150, 200, 7)}</g>
  ${trullo(44, 150, 2.9)}${trullo(104, 146, 2.4)}${trullo(156, 152, 3)}
  ${olive(16, 178, 3, 0)}${olive(196, 186, 2.6, -1.4)}${olive(84, 190, 2.2, -0.7)}`;
  const butcher = `<g ${O}><path class="c-lime o" d="M216 178V114h96v64z"/><path class="c-stone2 o" d="M212 114h104v5H212z"/></g>
  <path class="c-dark o" d="M224 178v-28a14 14 0 0128 0v28z"/><g class="a-flame"><path class="c-fire o" d="M231 178c0-8 3-12 7-16 4 4 7 8 7 16z"/></g>
  <path class="l" d="M268 118v54" stroke-width="1.4"/>${[0, 1, 2, 3, 4].map((i) => `<circle class="c-pork o" cx="268" cy="${126 + i * 9}" r="5"/>`).join('')}
  <path class="c-glass o" d="M284 134h16v16h-16z"/>${smoke(268, 108, 3.4)}`;
  const front = `<path ${L} class="c-green2" d="M0 194C60 190 120 192 180 193S280 190 320 192V200H0z"/>
  <g ${O}>${table(130, 194, 52, 'c-white', 14)}${table(240, 194, 60, 'c-white', 14)}</g>`;
  return shell(u, 'Paper-cut scene: white trulli with grey cone roofs, dry-stone walls and olive trees on red earth in the Valle d’Itria, and a butcher with a wood oven in the wall and an upright spit of bombette, with tables outside', [sky, far, earth, trulli + butcher, front]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu itria. */
export const HS_ITRIA: Record<string, [number, number]> = { 'What they are': [268, 144], 'The fornello': [238, 156] };
