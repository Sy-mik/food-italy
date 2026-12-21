// Scena dużej karty dla miejsca Gragnano (regions/flat, tag gragnano w cities/napoli.ts): ulica miasteczka w górach
// Lattari około 1900, na której długi makaron schnie na trzcinach w słońcu i na wietrze, B-202 (21 grudnia 2026). Styl jak
// sceny Sardynii (./gavoi.ts, ./shell.ts): pole 320 × 200, pięć arkuszy, kolory klasami c-*; wprost wpisane są kolory,
// których w palecie nie ma (pasy nieba, góry Lattari w mgle, ruina młyna) i drobne kreski (bruk, ślady wiatru).
// Ruch klasami a-*: chmury i smugi wiatru (a-ripple), makaron kołysze się na trzcinach (a-swing).
// Treść wyłącznie z tagu gragnano i faktów: długi makaron wiszący na trzcinach na głównej ulicy (Via Roma) w słońcu i
// wietrze, góry Lattari za miastem; fakty: PGI (znacznik na makaronie), wiatr w ulicach (Wind, smugi powietrza między
// domami) i Valle dei Mulini (ruina młyna na zboczu nad miastem). Umowne: wygląd domów, ruiny i ram z trzcin, kolory.
import { cloud, fx, shell } from './shell';
import { house } from '../kit';

export function sceneGragnano(u: string): string {
  const { L, O, S } = fx(u);
  // rama z trzciny: poprzeczka od x na szerokość w, z niej długi makaron (pasma o różnej długości, kołyszą się osobno)
  const cane = (x: number, y: number, w: number, d: number) => `<path class="c-wood o" d="M${x} ${y}h${w}v2h-${w}z"/>
    ${Array.from({ length: Math.floor(w / 4.6) }, (_, i) => `<g class="a-swing" style="animation-delay:${-(d + i * 0.35)}s"><path class="c-pasta o" d="M${x + 1.6 + i * 4.6} ${y + 2}h2.4v${22 + (i % 3) * 2}h-2.4z"/></g>`).join('')}`;
  const sky = `<rect width="320" height="200" fill="#86b9d4"/>
  <path ${S} fill="#a3cbdc" d="M0 30c60-4 120 2 180 0s100-3 140 0v170H0z"/><path ${S} fill="#c3dde0" d="M0 56c60-3 120 2 180 0s100-2 140 0v144H0z"/>
  <circle class="a-glow" cx="262" cy="26" r="26" fill="#fff6d6" opacity=".45"/><circle cx="262" cy="26" r="9" fill="#fff6d6"/>${cloud(70, 24, 1, 0)}${cloud(160, 40, 0.7, -4)}`;
  const mountains = `<path ${L} fill="#8da0aa" d="M0 96L40 66 78 74 118 46 160 70 204 50 250 76 290 58 320 74V200H0z"/>
  <path ${L} fill="#7d9a8a" d="M0 112C40 96 80 100 120 90S200 82 250 94 300 98 320 94V200H0z"/>
  <path ${O} fill="#e6dcc2" d="M100 100V84l6-3 4 4 6-6 5 3 8-2 3 5v15z"/><path fill="#a89878" d="M116 100V82l5 3 8-2 3 5v12z"/><path fill="#3b3226" d="M106 100v-8h5v8z"/><path stroke="#7d6c52" stroke-width=".8" fill="none" d="M100 92h6M122 90h12M126 96h8"/>`;
  const town = `<path ${L} class="c-green2" d="M0 122C60 112 120 116 160 112s120 6 160 10V200H0z"/>
  ${house(120, 150, 20, 26, 'c-yellow')}${house(144, 150, 18, 22, 'c-pink')}${house(166, 150, 22, 28, 'c-ochre')}${house(192, 150, 18, 24, 'c-lime')}`;
  const street = `<path ${L} class="c-stone" d="M0 152h320v48H0z"/><path d="M60 160h24M130 166h30M210 160h26M260 172h30M20 176h26M170 182h28" stroke="#b09a74" stroke-width="1" fill="none"/>
  <g ${O}>${house(0, 164, 80, 90, 'c-ochre', 'c-roof')}${house(250, 164, 70, 94, 'c-yellow', 'c-roof')}</g>
  <path class="c-dark o" d="M14 164v-30h16v30zM272 164v-30h16v30z"/>
  <g ${O}><path class="c-wood o" d="M98 166V98h2.4v68zM232 166V98h2.4v68z"/>${cane(100, 100, 132, 0)}${cane(100, 128, 132, 1.6)}</g>
  <path class="lw a-ripple" d="M150 90h26M184 94h30M214 88h14" stroke-width="1.4"/>`;
  const front = `<path ${L} class="c-stone2" d="M0 188C60 184 120 186 180 187S280 184 320 186V200H0z"/>
  <path d="M14 194h22M70 192h18M140 196h26M220 193h20M280 195h24" stroke="#a98f66" stroke-width="1" fill="none"/>`;
  return shell(u, 'Paper-cut scene: a street in Gragnano in the Lattari mountains with long pasta hanging to dry on canes in the sun and wind, houses on both sides, and the ruin of an old mill on the slope above the town', [sky, mountains, town, street, front]);
}

/** Znaczniki faktów na scenie (punkty pola 320 × 200): klucze jak w `more` tagu gragnano. */
export const HS_GRAGNANO: Record<string, [number, number]> = { 'The PGI': [166, 122], Wind: [184, 84], 'Valle dei Mulini': [118, 74] };
