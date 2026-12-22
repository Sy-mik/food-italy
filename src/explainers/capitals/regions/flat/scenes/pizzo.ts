// Scena dużej karty dla miejsca Pizzo (regions/flat, tag pizzo w cities/catanzaro.ts), B-235 (22 grudnia 2026).
// Treść z tagu: plac na klifie nad Morzem Tyrreńskim, lodziarnia i stoliki, tartufo: kula lodów orzechowych z sercem
// z płynnej czekolady, w kakao; fakt Who (cukiernik przy lodziarni). Zamek na skraju klifu jak w winiecie calabria.ts.
// Umowne: wygląd lodziarni i domów, ludzie i ubrania, tartufo większe niż naprawdę, parasole, łodzie, kolory.
import { fx, shell } from './shell';
import { birds, clouds, man, sky, tiles, WARM, win } from './figures';

/** Tartufo na talerzyku, przekrojone: orzechowe lody i serce z czekolady; środek podstawy w (x, y), promień 13. */
const cut = (O: string, x: number, y: number, s: number) => `<g ${O} transform="translate(${x} ${y}) scale(${s})"><ellipse class="c-white o" rx="21" ry="4.600"/><ellipse fill="#e4d9c4" rx="15" ry="2.800"/><path fill="#5a3420" d="M-13-11a13 13 0 0126 0c0 6-4 10-8 11.500H-5c-4-1.500-8-5.500-8-11.500z"/><path fill="#c79a66" d="M-1-23.600a13 13 0 0114 12.600c0 6-4 10-8 11.500h-6z"/><path fill="#2f170d" d="M-1-17a6.500 6.500 0 016 11.500c-1 1.500-1 4 .6 5.500h-6.600z"/><path d="M2-15c2 .6 3 2 3.200 3.600" stroke="#7a4a30" stroke-width="1" fill="none"/>${[[-8, -14], [-5, -19], [-9, -8], [-4, -5], [-6, -11]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r=".8" fill="#8a5a3a"/>`).join('')}</g>`;
const whole = (O: string, x: number, y: number, s: number) => `<g ${O} transform="translate(${x} ${y}) scale(${s})"><ellipse class="c-white o" rx="18" ry="4"/><circle fill="#5a3420" cy="-10" r="11.500"/><path d="M-6-16c2-3 5-4 8-4" stroke="#8a5a3a" stroke-width="1.400" fill="none"/>${[[-4, -10], [3, -14], [5, -6], [-2, -5], [0, -18]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r=".8" fill="#8a5a3a"/>`).join('')}</g>`;
/** Parasol nad stolikiem: podstawa w (x, y). */
const umbrella = (O: string, x: number, y: number, s: number, c: string, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-1 0v-56h2V0z"/><g class="a-sway" style="animation-delay:${d}s"><g ${O}><path fill="${c}" d="M-32-44c6-12 20-18 32-18s26 6 32 18z"/><path class="c-white o" d="M-18-44c3-10 10-17 18-18-4 5-6 11-6 18zM18-44c-3-10-10-17-18-18 4 5 6 11 6 18z"/></g></g></g>`;

export function scenePizzo(u: string): string {
  const { L, O, S } = fx(u);
  const back = `<path ${L} fill="#6faabd" d="M0 96h320v104H0z"/><path class="a-ripple" d="M96 102h14M130 106h12M166 101h16M110 112h12M150 116h14M190 110h10" stroke="#e6f1ee" stroke-width="1" stroke-linecap="round"/><path fill="#9db0b4" d="M118 96c10-6 24-8 36-5 10-4 24-2 34 5z"/><path fill="#fbf4e4" d="M136 104l7-14v14zM144 104V88l9 16z"/><path fill="#b8321f" d="M133 104h22l-3 3.400h-16z"/>
  <path ${L} fill="#8f9f74" d="M200 92C230 78 270 72 320 76V200H200z"/>`;
  const castle = `<g ${O}><path class="c-cliff o" d="M0 200V124h86c8 10 12 40 14 76z"/><path class="c-cliff2" opacity=".55" d="M20 156l3-26h5l-2 26zM52 160l2-28h5l-1 28zM78 160l-1-24h5l3 24z"/>
    <path class="c-cheese o" d="M20 126V78h48v48z"/><path class="c-straw o" d="M56 126V78h12v48z"/><path class="c-cheese o" d="M0 126V66h26v60zM60 126V68h28v58z"/><path class="c-straw o" d="M18 126V66h8v60zM78 126V68h10v58z"/>
    <path class="c-cheese o" d="M-2 67v-6h5v3h4v-3h5v3h4v-3h5v3h3v-3h4v6zM58 69v-6h5v3h4v-3h5v3h4v-3h5v3h4v-3h5v6zM26 79v-5h5v2.600h4v-2.600h5v2.600h4v-2.600h5v2.600h4v-2.600h5v5z"/><path class="c-dark o" d="M36 126v-14c0-8 13-8 13 0v14zM8 84h4v8H8zM70 86h4v8h-4zM40 90h4v7h-4zM8 104h4v7H8zM70 106h4v7h-4z"/><path d="M0 98h26M60 100h28" stroke="#b08a3a" stroke-width=".8"/></g>
  <path d="M13 61V44" stroke="#6e5a48"/><path class="a-flag" fill="#b8321f" d="M13.500 45h13l-3.500 4 3.500 4h-13z"/>`;
  const shop = `<path ${L} class="c-stone o" d="M0 132C60 130 130 134 180 134H320V200H0z"/><g ${O}><path class="c-stone2 o" d="M88 137v-15h108v15z"/><path class="c-stone o" d="M86 123h112v-3.400H86z"/></g><path d="M98 124v13M110 124v13M122 124v13M134 124v13M146 124v13M158 124v13M170 124v13M182 124v13" stroke="#b39869" stroke-width="1"/>
  <path d="M0 144h200M0 153h200M0 165h320M0 180h320${Array.from({ length: 13 }, (_, i) => `M${i * 28 - 10} 200L${(160 + (i * 28 - 170) * 0.55).toFixed(1)} 137`).join('')}" stroke="#cdb48a" stroke-width=".8"/>
  <g ${O}><path fill="#e8b48c" d="M190 160V46h136v114z"/><path fill="#d79c74" d="M190 160v-7h136v7z"/>${tiles(184, 48, 146, 15)}${win(206, 58, 12, 17, 'c-teal')}${win(250, 58, 12, 17, 'c-teal')}${win(294, 58, 12, 17, 'c-teal')}
    <path fill="#4a2f22" d="M198 153V104h62v49z"/><path class="c-glass o" opacity=".85" d="M202 108h54v20h-54z"/><path class="c-wood o" d="M198 130h62v23h-62z"/><path fill="#a9763c" d="M196 128h66v4h-66z"/><path class="c-dark o" d="M276 160v-52h28v52z"/><path class="c-glass o" opacity=".7" d="M279 112h22v24h-22z"/></g>
  ${[208, 222, 236, 250].map((x, i) => `<g ${O}><path class="c-white o" d="M${x - 6} 128v-3h12v3z"/><path fill="${['#c79a66', '#5a3420', '#fbf4e4', '#e39a93'][i]}" d="M${x - 6} 125c0-7 12-7 12 0z"/></g>`).join('')}
  <g ${O}><path fill="#fbf4e4" d="M192 94h118l6 14H188z"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path fill="#b8321f" d="M${192 + i * 20} 94h10l${(-1 + i * 0.4).toFixed(1)} 14h-11z"/>`).join('')}<path fill="#7a5530" d="M205 78.500h86v11h-86z"/></g><text x="248" y="87.400" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="1.500" fill="#fbf4e4" font-family="Georgia, serif">GELATERIA</text>
  ${man(O, 268, 170, 1.180, { top: '#fbf4e4', legs: '#2f3f4a', hat: 'cook', apron: true, arms: [[-12, -27, -17, -25], [10, -22, 8, -14]] })}${whole(O, 246.500, 141, 0.420)}
  ${umbrella(O, 128, 172, 0.9, '#6fa38f', -1)}${man(O, 106, 176, 0.98, { top: '#e9b949', legs: '#5a6b78', skirt: true, hat: 'bun', arms: [[11, -24, 15, -21]] })}${man(O, 152, 176, 0.98, { top: '#5f8fb8', legs: '#4a3a2a', hat: 'hair', f: -1, arms: [[11, -24, 15, -21]] })}
  <g ${O}><path class="c-wood o" d="M127 176v-20h2.400v20z"/><path class="c-white o" d="M112 154h33v3h-33z"/></g>${whole(O, 122, 153.500, 0.4)}${whole(O, 136, 153.500, 0.4)}`;
  const front = `<path ${L} fill="#dcc79c" d="M0 178C60 176 130 178 190 179S280 177 320 178V200H0z"/>
  <g ${O}><path class="c-wood o" d="M12 200v-12h4v12zM94 200v-12h4v12z"/><path fill="#fbf4e4" d="M2 178h106l5 9H-3z"/><path fill="#e4d9c4" d="M-3 187h116v3.400H-3z"/></g>${cut(O, 38, 182, 1.850)}${whole(O, 86, 182.500, 1.150)}<g ${O}><path class="c-granite o" d="M60 185.500l12-2.400.5 1.400-12 2.600z"/><ellipse class="c-granite o" cx="58.500" cy="186.600" rx="3.600" ry="1.500"/></g>
  <g ${O}><path fill="#b5643f" d="M300 194h18l3-15h-24z"/><path class="c-green2 o" d="M297 180c-3-9 3-15 8-13 3-6 11-4 11 2 6 0 7 7 4 11z"/>${[[303, 173], [310, 168], [315, 175], [308, 176]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.800" fill="#d23f2a"/>`).join('')}</g>`;
  return shell(u, 'Paper-cut scene: the cliff-top square of Pizzo above the Tyrrhenian Sea with a yellow castle and an ice-cream shop, a pastry cook at its counter, people at a café table, and in front a tartufo cut open to show hazelnut ice cream and a dark chocolate heart', [sky(u, S, WARM, 168, 28) + clouds([116, 38, 0.9], [60, 24, 0.7], [250, 22, 0.8]) + birds([132, 62, 0.8], [146, 56, 0.6]), back, castle, shop, front]);
}

/** Znaczniki faktów (punkty pola 320 × 200): klucze jak w `more` tagu pizzo. */
export const HS_PIZZO: Record<string, [number, number]> = { Who: [290, 148] };
