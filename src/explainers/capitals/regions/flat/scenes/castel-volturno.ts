// Scena dużej karty dla miejsca Castel Volturno (regions/flat, tag bufala w cities/napoli.ts): bawoły w błotnistym stawie
// na równinie i mleczarnia obok, gdzie twaróg rozciąga się ręcznie w gorącej wodzie i szczypie w kulki, B-202 (21 grudnia
// 2026). Styl jak sceny Sardynii (./gavoi.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami c-*; wprost
// wpisane są kolory, których w palecie nie ma (pasy nieba, góry w mgle, pola) i drobne kreski.
// Ruch klasami a-*: chmury (a-ripple), bawoły skubią (a-graze w klocku buffalo z ../kit.ts), woda w stawie (a-ripple),
// para nad kadzią (a-smoke), płomień pod kadzią (a-flame), kołysanie topoli (a-sway).
// Treść wyłącznie z tagu bufala: bawoły w błotnistym stawie, mleczarnia obok, kadź z gorącą wodą, kulki mozzarelli
// ("mozzare" = odciąć); fakty: PDO (znacznik na kulkach) i ricotta z serwatki (znacznik na koszyku ricotty; koszyk wynika
// z faktu o ricotcie, nie z opisu tagu). Umowne: wygląd mleczarni, serowar przy kadzi, topole i pola w tle, kolory.
import { cloud, fx, shell } from './shell';
import { buffalo, cauldron, person, smoke, table } from '../kit';

export function sceneBufala(u: string): string {
  const { L, O, S } = fx(u);
  const poplar = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-.8 0v-6h1.6v6z"/><path class="c-green2 o a-sway" style="animation-delay:${d}s" d="M0-30c4 4 5.4 14 4.8 22-.6 4-2.6 6-4.8 6s-4.2-2-4.8-6C-5.4-16-4-26 0-30z"/></g>`;
  const sky = `<rect width="320" height="200" fill="#8cc0d8"/>
  <path ${S} fill="#a8d0de" d="M0 36c60-4 120 2 180 0s100-3 140 0v164H0z"/><path ${S} fill="#c8e0e0" d="M0 66c60-3 120 2 180 0s100-2 140 0v134H0z"/>
  <circle class="a-glow" cx="262" cy="30" r="26" fill="#fff6d6" opacity=".4"/><circle cx="262" cy="30" r="9" fill="#fff6d6"/>${cloud(70, 30, 1, 0)}${cloud(160, 48, 0.7, -4)}${cloud(290, 56, 0.6, -7)}`;
  const far = `<path ${L} fill="#a9b4bf" d="M0 100C40 90 80 96 130 88S220 94 270 86 310 92 320 90V200H0z"/>
  <path ${L} fill="#95a8a0" d="M0 112C50 106 100 110 160 106S260 108 320 104V200H0z"/>`;
  const plain = `<path ${L} fill="#b4bc6a" d="M0 124C60 120 120 124 190 121S280 122 320 120V200H0z"/>
  <path d="M0 132h320M0 140h320" stroke="#9aa458" stroke-width=".8" fill="none" opacity=".7"/>
  ${[24, 58, 92, 150, 200].map((x, i) => poplar(x, 124, 0.8, -i * 0.8)).join('')}
  <path ${L} class="c-green" d="M0 142C80 138 160 142 240 139S300 140 320 140V200H0z"/>`;
  const farm = `<path class="c-mud o" d="M4 178C6 160 34 150 76 151c28 1 44 8 44 18 0 8-16 12-52 12H12c-6 0-9-2-8-3z"/>
  <path class="lw a-ripple" d="M24 172h20M64 176h24M84 165h18"/>
  ${buffalo(34, 168, 2.3, 1, 0)}${buffalo(88, 175, 2, -1, -2)}${buffalo(122, 150, 1.5, -1, -3.5)}
  <g ${O}><path class="c-lime o" d="M170 180V118h132v62z"/><path class="c-roof o" d="M162 120L236 86l74 34z"/><path class="c-dark o" d="M176 180v-34h22v34z"/>
    <path class="c-glass o" d="M214 132h14v14h-14zM240 132h14v14h-14zM266 132h14v14h-14z"/><path class="c-stone2 o" d="M170 180h132v4H170z"/></g>
  ${cauldron(214, 182, 1.6)}${smoke(214, 140, 3.6)}
  <g ${O}>${table(236, 182, 64, 'c-white', 16)}</g>
  ${[246, 258, 270].map((x) => `<circle class="c-mozz o" cx="${x}" cy="162" r="4.6"/>`).join('')}
  <path class="c-wood o" d="M281 166c0-4 4-6 8-6s8 2 8 6z"/><path class="c-mozz o" d="M282 165c1-5 13-5 14 0z"/>
  ${person(196, 182, 1.6, 'c-red', 'out')}`;
  const front = `<path ${L} class="c-green2" d="M0 190C60 186 120 188 180 189S280 186 320 188V200H0z"/>
  <path d="M10 196l1-6 1 6M16 195l1-5 1 5M150 196l1-6 1 6M156 195l1-5 1 5M300 196l1-6 1 6" stroke="#3f4d20" stroke-width="1" fill="none"/>`;
  return shell(u, 'Paper-cut scene: water buffalo cooling off in a muddy pond on the plain near Castel Volturno, and a dairy beside it with a copper vat of hot water, a dairyman stretching curd, and white balls of buffalo mozzarella on a table', [sky, far, plain, farm, front]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu bufala. */
export const HS_BUFALA: Record<string, [number, number]> = { 'The PDO': [258, 150], Ricotta: [289, 156] };
