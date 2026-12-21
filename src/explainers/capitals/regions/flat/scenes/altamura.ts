// Scena dużej karty dla miejsca Altamura (regions/flat, tag altamura w cities/bari.ts): kamienna piekarnia z piecem
// opalanym drewnem na Alta Murgia, bochny stygną na deskach, stos drewna i pole pszenicy durum, B-208 (21 grudnia 2026).
// Styl jak sceny Kampanii (./vesuvio.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami c-*; wprost wpisane są
// kolory, których w palecie nie ma (pasy nieba, słońce, dalekie wzgórza Murgii) i drobne kreski.
// Ruch klasami a-*: chmury (a-ripple), łan pszenicy (a-sway w klocku wheat z ../kit.ts), dym z komina (a-smoke), płomień w piecu.
// Treść wyłącznie z tagu altamura: kamienna piekarnia z piecem na drewno, bochny stygnące na deskach, stos drewna, pole
// pszenicy durum; fakty: The flour (znacznik na pszenicy), Two shapes (znacznik na dwóch bochnach: wysoki złożony „u sckuanète”
// i niski „a cappidde de prèvete”), Public ovens (znacznik na piecu). Umowne: wygląd budynku, układ, kolory.
import { cloud, fx, shell } from './shell';
import { oven, smoke, wheat } from '../kit';

export function sceneAltamura(u: string): string {
  const { L, O, S } = fx(u);
  const sky = `<rect width="320" height="200" fill="#8cc0d8"/>
  <path ${S} fill="#a8d0de" d="M0 34c60-4 120 2 180 0s100-3 140 0v166H0z"/><path ${S} fill="#c8e0e0" d="M0 62c60-3 120 2 180 0s100-2 140 0v138H0z"/>
  <circle class="a-glow" cx="58" cy="30" r="26" fill="#fff6d6" opacity=".4"/><circle cx="58" cy="30" r="9" fill="#fff6d6"/>${cloud(150, 28, 1, 0)}${cloud(230, 14, 0.7, -4)}`;
  const far = `<path ${L} fill="#b9bb88" d="M0 108C60 96 120 102 190 96S280 98 320 100V200H0z"/>
  <path ${L} fill="#cdb877" d="M0 122C60 116 120 120 190 116S280 118 320 118V200H0z"/>`;
  const fieldRows = [0, 1, 2].map((r) => `<g transform="scale(2.4)">${wheat(2 + r * 3, (150 + r * 16) / 2.4, 56, 12, -r * 0.8)}</g>`).join('');
  const field = `<path ${L} class="c-wheat" d="M0 138C50 134 100 138 150 135V200H0z"/>${fieldRows}`;
  const bakery = `<g ${O}><path class="c-stone o" d="M168 178V104h130v74z"/><path class="c-roof o" d="M160 106L233 70l73 36z"/><path class="l" d="M168 122h130M168 140h130M168 158h130"/>
    <path class="c-stone3 o" d="M268 100V72h10v28z"/><path class="c-stone2 o" d="M180 120h28v18h-28z"/></g>${smoke(273, 66, 3.2)}
  <g transform="scale(2.2)">${oven(96, 80.5, 22, 14, 'c-stone2')}</g>
  <g ${O}><path class="c-wood o" d="M150 186h150v-3H150z"/><path class="c-wood o" d="M156 186v-12h3v12zM292 186v-12h3v12z"/></g>
  <g transform="translate(268 183) scale(3.2)"><path class="c-bread o" d="M-4 0c-1-4 1-8 4-8s5 4 4 8z"/><path class="l" d="M-3 -3c1.4-.8 2.6-.8 4-.8M-2.6-5.4c1.2-.6 2.2-.6 3.4-.4"/></g>
  <g transform="translate(288 183) scale(3.2)"><path class="c-bread o" d="M-5 0c0-3 2-4 5-4s5 1 5 4z"/><path class="c-ochre o" d="M-6 0h12v1h-12z"/></g>
  <g ${O}>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((i) => `<circle class="c-wood o" cx="${180 + i * 7 + (r % 2) * 3.5}" cy="${175 - r * 6}" r="3.4"/>`).join('')).join('')}</g>`;
  const front = `<path ${L} class="c-green2" d="M0 192C60 188 120 190 180 191S280 188 320 190V200H0z"/>
  <path d="M10 197l1-6 1 6M16 196l1-5 1 5M150 198l1-6 1 6M300 197l1-6 1 6" stroke="#3f4d20" stroke-width="1" fill="none"/>`;
  return shell(u, 'Paper-cut scene: a stone bakery at Altamura with a wood-fired oven, loaves of bread on a board, a stack of firewood and a field of durum wheat in front', [sky, far, field, bakery, front]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu altamura. */
export const HS_ALTAMURA: Record<string, [number, number]> = { 'The flour': [60, 140], 'Two shapes': [279, 168], 'Public ovens': [236, 150] };
