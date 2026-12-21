// Scena dużej karty dla miejsca Andria (regions/flat, tag andria w cities/bari.ts): biała masseria z mleczarnią otwartą
// na podwórze, kadź z gorącą wodą, stół z burratami, krowy na łące i ośmioboczny zamek na wzgórzu, B-208 (21 grudnia 2026).
// Styl jak sceny Kampanii (./vesuvio.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami c-*; wprost wpisane są
// kolory, których w palecie nie ma (pasy nieba, słońce, dalekie wzgórza) i drobne kreski.
// Ruch klasami a-*: chmury (a-ripple), krowy skubią (a-graze w klocku cow z ../kit.ts), para nad kadzią (a-smoke), ogień pod kadzią.
// Treść wyłącznie z tagu andria: masseria z mleczarnią otwartą na podwórze, kadź z gorącą wodą, stół z burratami, krowy
// przed domem, ośmioboczny zamek na wzgórzu; fakty: Inside (znacznik na burratach) i The story (znacznik na ścianie masserii).
// Umowne: wygląd budynków i zamku, układ podwórza, kolory.
import { cloud, fx, shell } from './shell';
import { cauldron, cow, smoke, table } from '../kit';

/** Burrata (sakiewka zawiązana u góry) w skali `s`, środek podstawy w (x, y). */
const burrata = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-mozz o" d="M-3 0c-1-3 0-5 2-6l1-1.4 1 1.4c2 1 3 3 2 6z"/><path class="c-leaf o" d="M-1.6-7.2l1.6-1 1.6 1-1.6.6z"/></g>`;

export function sceneAndria(u: string): string {
  const { L, O, S } = fx(u);
  const sky = `<rect width="320" height="200" fill="#8cc0d8"/>
  <path ${S} fill="#a8d0de" d="M0 34c60-4 120 2 180 0s100-3 140 0v166H0z"/><path ${S} fill="#c8e0e0" d="M0 62c60-3 120 2 180 0s100-2 140 0v138H0z"/>
  <circle class="a-glow" cx="54" cy="30" r="26" fill="#fff6d6" opacity=".4"/><circle cx="54" cy="30" r="9" fill="#fff6d6"/>${cloud(140, 30, 1, 0)}${cloud(216, 14, 0.7, -4)}${cloud(300, 44, 0.7, -7)}`;
  // ośmioboczny zamek: z przodu trzy ściany i dwie wieżyczki narożne, płaski dach
  const far = `<path ${L} fill="#a7b98f" d="M0 112C50 102 100 108 150 102S260 100 320 106V200H0z"/>
  <path ${L} class="c-green" d="M150 134C186 112 214 96 250 96s52 18 70 38V200H150z"/>
  <g ${O}><path class="c-stone o" d="M226 96V72h44v24z"/><path class="c-stone3 o" d="M222 96V62h11v34zM263 96V62h11v34z"/><path class="c-stone2 o" d="M221 62h13v-3h-13zM262 62h13v-3h-13z"/>
    <path class="c-stone2 o" d="M236 96V80h24v16z"/><path class="c-dark o" d="M243 96v-9a5 5 0 0110 0v9z"/><path class="l" d="M226 72h44M234 66v3M264 66v3"/></g>`;
  const field = `<path ${L} class="c-wheat" d="M0 140C60 134 140 138 200 135S290 136 320 138V200H0z"/>
  <path d="M0 150h320M0 158h320" stroke="#c9a85a" stroke-width=".8" fill="none" opacity=".8"/>`;
  const farm = `<g ${O}><path class="c-lime o" d="M16 176V122h134v54z"/><path class="c-stone2 o" d="M12 122h142v5H12z"/><path class="c-stone o" d="M96 122V108h14v14z"/>
    <path class="c-dark o" d="M30 176V146a18 18 0 0136 0v30z"/><path class="c-glass o" d="M88 140h14v14H88zM116 140h14v14h-14z"/>
    <path class="c-stone2 o" d="M12 176h142v4H12z"/></g>
  ${cauldron(48, 178, 1.7)}${smoke(48, 148, 3.2)}
  <g ${O}>${table(172, 186, 130, 'c-white', 20)}</g>
  ${[190, 218, 246, 274].map((x) => burrata(x, 168, 3.6)).join('')}
  ${cow(70, 190, 2.2, 1, 0)}${cow(128, 194, 1.9, -1, -2.2)}`;
  const front = `<path ${L} class="c-green2" d="M0 192C60 188 120 190 180 191S280 188 320 190V200H0z"/>
  <path d="M10 197l1-6 1 6M16 196l1-5 1 5M150 198l1-6 1 6M300 197l1-6 1 6" stroke="#3f4d20" stroke-width="1" fill="none"/>`;
  return shell(u, 'Paper-cut scene: a white masseria at Andria with a dairy open to the yard, a vat of hot water, a table of burrate and cows grazing in front, and an eight-sided castle on the hill behind', [sky, far, field, farm, front]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu andria. */
export const HS_ANDRIA: Record<string, [number, number]> = { Inside: [232, 158], 'The story': [124, 132] };
