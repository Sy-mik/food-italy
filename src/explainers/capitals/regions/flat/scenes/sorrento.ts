// Scena dużej karty dla miejsca Sorrento (regions/flat, tag limoni w cities/napoli.ts): cytryny na urwisku półwyspu
// Sorrento, drzewa pod pergolami z drewnianych żerdzi, na których leżą maty ze słomy, B-202 (21 grudnia 2026). Styl jak
// sceny Sardynii (./gavoi.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami c-*; wprost wpisane są kolory,
// których w palecie nie ma (pasy nieba, morze w mgle, dalekie wybrzeże) i drobne kreski (splot mat).
// Ruch klasami a-*: chmury i fale (a-ripple), korony drzew (a-sway w klocku fruitTree z ../kit.ts), łódź (a-bob).
// Treść wyłącznie z tagu limoni: gaje cytrynowe na urwisku, drzewa pod pergolami z drewnianych żerdzi, maty ze słomy
// na wierzchu, w dali zatoka; fakty: dwa PGI (znacznik na cytrynach) i pagliarelle (znacznik na matach). Umowne: wygląd
// urwiska i dalekiego wybrzeża, łódź na zatoce, ułożenie żerdzi, kolory.
import { cloud, fx, shell } from './shell';
import { fruitTree } from '../kit';

export function sceneLimoni(u: string): string {
  const { L, O, S } = fx(u);
  const sky = `<rect width="320" height="200" fill="#8cc0d8"/>
  <path ${S} fill="#a8d0de" d="M0 30c60-4 120 2 180 0s100-3 140 0v170H0z"/><path ${S} fill="#c6e0e2" d="M0 52c60-3 120 2 180 0s100-2 140 0v148H0z"/>
  <circle class="a-glow" cx="266" cy="26" r="26" fill="#fff6d6" opacity=".4"/><circle cx="266" cy="26" r="9" fill="#fff6d6"/>${cloud(60, 26, 1, 0)}${cloud(150, 44, 0.7, -4)}`;
  const sea = `<path ${L} class="c-water" d="M0 70h320v130H0z"/><path ${L} fill="#6aaec0" d="M0 96h320v104H0z"/>
  <path class="lw a-ripple" d="M14 80h16M80 88h20M150 76h14M214 84h18M280 90h16M40 106h18M120 102h22M260 108h20"/>
  <path ${L} fill="#a9b4bf" d="M0 72c40-6 80-10 130-8 40 2 80 6 120 4s50-4 70-2v8H0z"/>
  <g class="a-bob"><g transform="translate(36 96)"><path class="c-white o" d="M-11 0h22l-3 4.4H-8z"/><path class="c-blue o" d="M-9.6 1.4h19.2l-.6 1.4H-9z"/><path class="c-white o" d="M-1 0V-12l7 10z"/></g></g>`;
  const cliff = `<path ${L} class="c-cliff" d="M0 200V122c20-6 50-8 80-8 90-2 180 0 240 2v84z"/><path ${L} class="c-cliff2" d="M0 200V150c10-3 24-4 36-2 4 12 2 36 0 52z"/>
  <path class="l" d="M10 160c4 6 6 14 6 24M24 156c4 8 6 18 5 34" stroke="#6c4a2a" fill="none"/>
  <path ${L} class="c-green" d="M60 118c60-4 160-4 260 0v46H60z"/>`;
  const grove = [80, 160, 240].map((x, i) => fruitTree(x, 168, 4.6, 'c-lemon', -i * 0.9)).join('');
  const poles = [44, 120, 200, 280].map((x) => `<path class="c-wood o" d="M${x - 1.2} 172V84h2.4v88z"/>`).join('');
  // maty ze słomy na wierzchu pergoli: pas z pionowym splotem
  const weave = Array.from({ length: 30 }, (_, i) => `M${40 + i * 8.4} 76v10`).join('');
  const grove3 = `<g ${O}><path class="c-green2 o" d="M30 172h260v6H30z"/>${poles}</g>${grove}
  <g ${O}><path class="c-straw o" d="M36 76h256l-6 10H42z"/><path d="${weave}" stroke="#a8843a" stroke-width=".7" fill="none"/><path d="M42 84h244" stroke="#8f6d2c" stroke-width=".8"/>
    <path class="c-wood o" d="M36 86h256v2.6H36z"/></g>`;
  const front = `<path ${L} class="c-green" d="M0 188C60 184 120 186 180 187S280 184 320 186V200H0z"/>
  <path class="c-green2 o" d="M0 200V176c10-4 22-2 28 6 4 6 2 12-4 18zM320 200V172c-10-4-22 0-28 8-4 6-2 14 4 20z"/>
  ${[[10, 184], [18, 192], [306, 182], [298, 192]].map(([x, y]) => `<ellipse class="c-lemon o" cx="${x}" cy="${y}" rx="3.6" ry="4.6" transform="rotate(20 ${x} ${y})"/>`).join('')}`;
  return shell(u, 'Paper-cut scene: lemon trees growing under a pergola of wooden poles topped with straw mats, on a cliff above the sea on the Sorrento peninsula', [sky, sea, cliff, grove3, front]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu limoni. */
export const HS_LIMONI: Record<string, [number, number]> = { 'Two PGIs': [162, 128], Pagliarelle: [170, 80] };
