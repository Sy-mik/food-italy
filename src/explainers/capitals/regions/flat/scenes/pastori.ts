// Scena dużej karty dla ogniska pasterzy (tag pastori w cities/cagliari.ts), przeniesiona z ../art.ts w B-091: pilot
// ?seamless wczytuje art.ts dla naklejek, a sceny są tylko na planszy.
import { sheep, PIG } from '../art';

/** Ognisko pasterzy: warstwy papieru od nieba do pierwszego planu, ognisko, dwa rożna, pasterze. `u`: przyrostek id filtrów. */
export function scenePastori(u: string) {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`;
  const star = (x: number, y: number, i: number) => `<path class="a-twinkle" style="animation-delay:${-i * 0.7}s" fill="#f6ead2" d="M${x} ${y - 2.2}l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>`;
  const oak = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#5a4630" d="M-1 0v-7h2v7z"/><path class="a-sway" fill="#4c5b2a" d="M-9-6c-3-6 2-11 7-10 2-5 10-5 12 0 5 0 7 6 4 10-3 3-19 3-23 0z"/></g>`;
  const myrtle = (d: string, berries: [number, number][]) => `<path ${O} fill="#3f5a2e" d="${d}"/>${berries.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#2b2140"/><circle cx="${x + 0.4}" cy="${y - 0.4}" r=".35" fill="#8d86a8"/>`).join('')}`;
  const spark = (x: number, y: number, d: number, dx: number) => `<circle class="a-spark" style="animation-delay:${d}s;--dx:${dx}px" cx="${x}" cy="${y}" r=".9" fill="#f6c94e"/>`;
  const smoke = (d: number) => `<path class="a-smoke-big" style="animation-delay:${d}s" fill="#d6cebf" d="M146 129c-3 0-4-4-1-5 0-3 4-4 6-2 2-2 6-1 6 2 3 0 3 4 0 5z"/>`;
  const shepherd = (x: number, y: number, armD: string) => `<g ${O} transform="translate(${x} ${y})"><path fill="#2a1c12" d="M-5 0l1-18h8l1 18h-3l-2-14-2 14z"/><path fill="#3b2a20" d="M-7-17l1-15c1-3 11-3 12 0l1 15z"/>
    <path fill="#f6ead2" d="M-3-33l3 5 3-5z"/><path fill="#3b2a20" d="${armD}"/><circle cy="-38" r="4" fill="#c98a5e"/><path fill="#2a1c12" d="M-3-36c1 4 5 4 6 0z"/><path fill="#2a1c12" d="M-4.4-40c0-5 8.8-5 8.8 0 2-2 5-4 6.6 0l-3 2z"/></g>`;
  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: shepherds roasting suckling pigs on spits beside a fire at dusk, with myrtle bushes, oaks, sheep and a nuraghe on a far hill">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".5"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".6" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <radialGradient id="fm-glow-${u}"><stop offset="0" stop-color="#f8cf5a" stop-opacity=".95"/><stop offset=".55" stop-color="#f2a03c" stop-opacity=".35"/><stop offset="1" stop-color="#f2a03c" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#22435a"/>
  <circle cx="262" cy="30" r="17" fill="#f4e6c4" opacity=".12"/><circle cx="262" cy="30" r="10" fill="#f4e6c4"/><circle cx="259" cy="27" r="2" fill="#e6d4ad"/><circle cx="265" cy="33" r="1.4" fill="#e6d4ad"/>
  ${([[30, 18], [58, 34], [96, 14], [132, 30], [176, 12], [204, 36], [300, 56], [232, 18], [150, 44], [12, 40]] as const).map(([x, y], i) => star(x, y, i)).join('')}
  </g><g data-layer="1">
  <path ${L} fill="#2f5a6e" d="M0 50c40-8 70 6 110 0s70-10 110-2 70 8 100-2v154H0z"/>
  <path ${L} fill="#4f7d88" d="M0 78c30-6 60 4 100-2s70-10 110-2 70 8 110-2v128H0z"/>
  <path ${L} fill="#e1b07a" d="M0 102c40-6 80 4 120-2s80-8 120-1 60 5 80-1v102H0z"/>
  </g><g data-layer="2">
  <path ${L} fill="#4d6b74" d="M0 114l14-12 8 4 12-18 8 6 10-12 8 8 12-4 12 12 16-6 16 8 14-10 12 6 16-12 12 8 14-4 14 10 16-6 16-12 10 8 12-4 12 10 16-4 16 10 14-6 10 4v104H0z"/>
  <path ${L} fill="#62806a" d="M0 124c20-10 40-16 62-12 14-10 28-12 42-4 20 6 36-2 56 2s40-8 62-10 40 8 60 6 28 4 38 2v92H0z"/>
  <path fill="#56725e" d="M83 104l2-14h12l2 14z"/><path fill="#56725e" d="M84 90h14v-2.4H84z"/><path d="M84 98h15M85 94h13" stroke="#4a6452" stroke-width=".6"/><path fill="#3c5242" d="M89.6 104v-4h2.8v4z"/>
  </g><g data-layer="3">
  <path ${L} fill="#7f8e52" d="M0 138c30-10 60-12 90-8s60-4 90 2 60-8 90-4 40 2 50 2v70H0z"/>
  ${oak(30, 131, 0.9)}${oak(52, 128, 0.7)}${oak(214, 128, 0.8)}${oak(244, 125, 1)}${oak(296, 129, 0.8)}
  <path d="M114 134c22-4 50-3 72-4" stroke="#c7bba5" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="2.2 1"/>
  ${sheep(134, 131, 0.5, 1, 0)}${sheep(150, 130, 0.45, -1, -1.6)}${sheep(170, 131, 0.5, 1, -3)}
  </g><g data-layer="4">
  <path ${L} fill="#9ca566" d="M0 152c40-8 80-6 120-4s80-8 120-4 60-4 80-2v58H0z"/>
  <path ${L} fill="#c9c48a" d="M0 168c40-8 90-10 140-8s90-4 130 0 40 2 50 2v38H0z"/>
  <ellipse class="a-glow" cx="150" cy="170" rx="80" ry="30" fill="url(#fm-glow-${u})"/>
  <g ${O}><path fill="#8f5d28" d="M97 187l26-86 2.4.8-26 86z"/></g>
  <g data-spit="112 140 -73 7 .3"><g transform="scale(.82)">${PIG}</g></g>
  ${smoke(0)}${smoke(-1.6)}${smoke(-3.2)}
  <g ${O}>${[132, 138, 144, 150, 156, 162, 168].map((x, i) => `<ellipse cx="${x}" cy="${177 + (i % 2)}" rx="4" ry="2.6" fill="${i % 2 ? '#a3968a' : '#8c7f72'}"/>`).join('')}
    <path fill="#6e4422" d="M134 172l32-6 1 3-32 6zM136 166l30 7-1 3-30-7z"/></g>
  ${([[142, 172], [150, 174], [158, 171], [146, 169], [155, 168]] as const).map(([x, y], i) => `<circle class="a-ember" style="animation-delay:${-i * 0.3}s" cx="${x}" cy="${y}" r="1.3" fill="#f2892c"/>`).join('')}
  <path class="a-flame" fill="#d9532b" d="M134 172c-4-12 4-22 8-32 1 8 5 10 6 12 1-12 6-22 12-28-2 12 5 18 6 28 2-4 4-6 5-10 3 10 1 22-5 30z"/>
  <path class="a-flame2" fill="#ef8a2f" d="M139 172c-3-10 3-17 6-24 2 6 4 8 6 9 1-9 5-16 9-20-1 9 4 14 4 21 2-2 3-4 4-7 2 9 0 16-5 21z"/>
  <path class="a-flame3" fill="#f6c94e" d="M144 172c-2-7 2-12 4-16 2 4 4 5 5 6 1-5 3-9 5-11 0 6 3 9 3 14 1-2 2-3 2-4 1 5-1 9-3 11z"/>
  ${spark(150, 140, 0, 4)}${spark(156, 136, -0.6, -3)}${spark(144, 146, -1.2, 6)}${spark(160, 142, -1.8, -5)}${spark(148, 132, -0.9, 2)}
  <g ${O}><path fill="#8f5d28" d="M190 174l2-40h2.4l-1 40zM262 174l-2-40h-2.4l1 40z"/><path fill="#8f5d28" d="M188 136l4-4 1 2-3 3zM264 136l-4-4-1 2 3 3z"/></g>
  <path d="M182 136h90" stroke="#5a3a1c" stroke-width="1.6"/>
  <g data-spit="226 136 0 4 0">${PIG}</g>
  <g class="a-crank"><path d="M272 136v-7" stroke="#5a3a1c" stroke-width="1.6" stroke-linecap="round"/><circle cx="272" cy="129" r="1.4" fill="#5a3a1c"/></g>
  ${shepherd(286, 176, 'M-5-31l-10-7 2-3 10 7z')}
  <g ${O} transform="translate(56 181)"><ellipse cy="-3" rx="9" ry="5" fill="#a3968a"/><path fill="#2a1c12" d="M-2-7l12-1 1 8h-3l-1-4-9 1z"/><path fill="#3b2a20" d="M-5-6l1-18c1-3 9-3 10 0l-1 17z"/>
    <path fill="#f6ead2" d="M-1-25l2 4 2-4z"/><path d="M11-38l2 38" stroke="#8f5d28" stroke-width="1.4" stroke-linecap="round"/><path fill="#3b2a20" d="M4-20l7-4 1 2-7 4z"/><circle cx="1" cy="-29" r="4" fill="#c98a5e"/><path fill="#2a1c12" d="M-2-27c1 4 5 4 6 0z"/><path fill="#2a1c12" d="M-3.4-31c0-5 8.8-5 8.8 0-2-1-5-1-8.8 0z"/></g>
  <g ${O} transform="translate(30 184)"><path fill="#4a3626" d="M-10 0c0-5 4-7 10-7 4 0 6 2 8 2l3-3 2 2-2 3c0 2-1 3-3 3z"/><path fill="#2a1c12" d="M9-8l2-3 1 4z"/></g>
  <g ${O} transform="translate(206 186)"><path fill="#b48a4c" d="M-9-6h18l-2 8h-14z"/><path d="M-8-3h16M-7 0h14" stroke="#8a6532" stroke-width=".6"/><path fill="#3f5a2e" d="M-6-6c-2-5 2-8 5-6 1-4 7-4 7 1 3-1 5 3 3 5z"/></g>
  ${myrtle('M0 200v-26c6-8 16-8 20-2 6-8 18-6 20 4 6-2 10 6 8 24z', [[10, 180], [20, 186], [30, 182], [38, 190], [14, 192]])}
  ${myrtle('M280 200c-2-14 4-22 12-20 4-8 16-8 20 0 6-2 10 4 8 20z', [[290, 186], [300, 182], [310, 188], [296, 194]])}
  <path ${O} fill="#dcd59c" d="M0 192c60-4 120 2 180-2s100 4 140-2v12H0z"/>
  <path d="M66 192l1-4 1 4M70 191l1-3 1 3M240 190l1-4 1 4M246 191l1-3 1 3M120 194l1-3 1 3" stroke="#7f8e52" stroke-width=".8" fill="none"/>
  </g>
  </g></svg>`;
}
