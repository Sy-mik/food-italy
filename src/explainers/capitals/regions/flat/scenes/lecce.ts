// Scena dużej karty dla miejsca Lecce (regions/flat, tag lecce w cities/bari.ts): plac w Salento z fasadą kościoła z miodowego
// kamienia (barok) i kawiarnią, na ladzie pasticciotti (owalne kruche ciastka z kremem), B-208 (21 grudnia 2026). Styl jak
// sceny Kampanii (./vesuvio.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami c-*; wprost wpisane są kolory,
// których w palecie nie ma (pasy nieba, słońce, bruk placu) i drobne kreski.
// Ruch klasami a-*: chmury (a-ripple), słońce (a-glow).
// Treść wyłącznie z tagu lecce: plac, fasada kościoła z miodowego kamienia, kawiarnia, pasticciotti na ladzie; fakty:
// For breakfast (znacznik na kawiarni) i Lecce and Galatina (znacznik na dwóch ciastkach: złote z Lecce i bursztynowe,
// wysoko wyrośnięte z Galatiny). Umowne: ornamenty fasady, wygląd kawiarni, kolory.
import { cloud, fx, shell } from './shell';
import { table } from '../kit';

export function sceneLecce(u: string): string {
  const { L, O, S } = fx(u);
  const sky = `<rect width="320" height="200" fill="#8cc0d8"/>
  <path ${S} fill="#a8d0de" d="M0 34c60-4 120 2 180 0s100-3 140 0v166H0z"/><path ${S} fill="#c8e0e0" d="M0 62c60-3 120 2 180 0s100-2 140 0v138H0z"/>
  <circle class="a-glow" cx="270" cy="28" r="26" fill="#fff6d6" opacity=".4"/><circle cx="270" cy="28" r="9" fill="#fff6d6"/>${cloud(80, 22, 1, 0)}${cloud(200, 12, 0.7, -4)}`;
  const church = `<g ${L}><path class="c-honey o" d="M30 170V70h134v100z"/><path class="c-honey o" d="M50 70V52l47-22 47 22v18z"/><path class="c-ochre o" d="M86 30h22v-10H86z"/></g>
  <g ${O}><path class="c-ochre o" d="M34 170V76h9v94zM151 170V76h9v94zM58 170V76h7v94zM129 170V76h7v94z"/><path class="c-ochre o" d="M30 78h134v-5H30zM30 124h134v-5H30z"/>
    <circle class="c-ochre o" cx="97" cy="96" r="14"/><circle class="c-honey o" cx="97" cy="96" r="9"/><path class="l" d="M97 88v16M89 96h16M91 90l12 12M103 90L91 102"/>
    <path class="c-dark o" d="M84 170v-28a13 13 0 0126 0v28z"/><path class="l" d="M52 62q45-16 90 0"/></g>`;
  const cafe = `<g ${O}><path class="c-white o" d="M196 178V120h108v58z"/><path class="c-glass o" d="M208 170v-30h46v30z"/><path class="c-dark o" d="M268 178v-34h20v34z"/>
    <path class="c-red o" d="M190 120h120l-6 16H196z"/><path class="c-white o" d="M204 120h14l-1.4 16h-11.2zM232 120h14l-1.4 16h-11.2zM260 120h14l-1.4 16h-11.2zM288 120h14l-1.4 16h-11.2z"/></g>`;
  const ground = `<path ${L} class="c-stone" d="M0 178h320v22H0z"/><path d="M20 186h24M80 192h30M150 186h26M220 192h30M280 186h26" stroke="#b09a74" stroke-width="1" fill="none"/>`;
  // dwa ciastka na stole: złote z Lecce (niskie) i bursztynowe z Galatiny (wysoka kopuła)
  const pastry = `<g ${O}>${table(196, 196, 100, 'c-white', 18)}</g>
  <g transform="translate(228 178) scale(4)"><ellipse class="c-honey o" cx="0" cy="0" rx="4" ry="1.8"/><path class="c-honey o" d="M-3 -.6c1-1.6 4-1.6 6 0z"/></g>
  <g transform="translate(262 178) scale(4)"><ellipse class="c-ochre o" cx="0" cy="0" rx="4" ry="1.8"/><path class="c-ochre o" d="M-3.2-.4c0-3 1.4-4.4 3.2-4.4s3.2 1.4 3.2 4.4z"/></g>`;
  return shell(u, 'Paper-cut scene: a square in Lecce in the Salento with a baroque church front of honey-coloured stone, a café with a striped awning, and a table with two oval pasticciotti pastries', [sky, church, cafe, ground, pastry]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu lecce. */
export const HS_LECCE: Record<string, [number, number]> = { 'For breakfast': [230, 156], 'Lecce and Galatina': [246, 168] };
