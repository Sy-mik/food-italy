// Scena dużej karty dla miejsca Mercato di San Benedetto (regions/flat, tag mercato w cities/cagliari.ts): hala targowa
// rano, stragan z rybami, skrzynki arselle i fregola toczona w misie z terakoty. Ten sam papierowy styl co pozostałe sceny
// (../art.ts, ./cabras.ts i dalsze): pole 320 × 200, przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam,
// gdzie paleta je ma. Wprost wpisane są kolory, których w palecie nie ma: ściany i kafle hali, okna, lód, mokra posadzka,
// barwy ryb poza srebrną (c-fish): barwena, makrela, muszle arselle, a także drobne kreski (szprosy, fugi, paski muszli) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): lampy kołyszą się na kablach (a-sway w grupie
// odwróconej, oś u góry), lód połyskuje (a-twinkle), sprzedawca podnosi rybę (a-graze), ręce toczą fregolę w misie
// (a-ripple). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie
// z własnym transform.
// Treść jak w tagu mercato: na straganach ryby i arselle, małże do frègula cun còciula, obok w dużej misie z terakoty toczy
// się fregolę; z faktów karty: fregolę toczy się z semoliny w szerokiej misie, a potem praży w piecu (blacha złotych
// grudek 2–6 mm), arselle do tego dania to Venerupis decussata (owalne muszle w kratkę), nie trójkątne Donax.

/** Postać za ladą, twarzą do widza, środek talii w (0, 0): tułów (klasa), fartuch, głowa, nakrycie (ścieżka). */
const bust = (body: string, apron: string, head: string) => `<path class="${body} o" d="M-8 14l.8-35c1.2-3.4 12.4-3.4 13.6 0l.8 35z"/><path class="${apron} o" d="M-5.6 14v-26h11.2v26z"/>
  <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/>${head}`;

export function sceneMercato(u: string): string {
  const O = `filter="url(#fm-obj-${u})"`;
  // ryby na lodzie: ogon w (0, 0), głową w prawo; kolor boku i grzbietu
  const fish = (x: number, y: number, s: number, side: string, back: string, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path ${side.startsWith('#') ? `fill="${side}"` : `class="${side}"`} d="M15 0c-2.6-3-8-4-12-1.4L-.4-4v7l3.4-2.4c4 2.8 9.4 2 12-.6z"/>
    <path d="M13.6-1.4c-3-2-7-2.4-10.4-.8" stroke="${back}" stroke-width="1.1" fill="none" stroke-linecap="round"/><circle class="c-dark" cx="12.4" cy="-.7" r=".7"/></g>`;
  // arsella (Venerupis decussata): owalna muszla w kratkę
  const clam = (x: number, y: number, r: number, c: string) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse fill="${c}" stroke="#8a6e50" stroke-width=".3" rx="3" ry="2.2"/><path d="M-1.8.4c1-.6 2.6-.6 3.6 0M-1 -1.6l-.3 3M1-1.6l.3 3" stroke="#9c8262" stroke-width=".3" fill="none" opacity=".7"/></g>`;
  const crate = (x: number, y: number, seed: number) => `<g ${O} transform="translate(${x} ${y})"><path class="c-wood o" d="M-18 0v-14h36V0z"/><path d="M-18-7h36" stroke="#6e4a1e" stroke-width=".6"/>
    ${Array.from({ length: 16 }, (_, i) => clam(-14 + (i % 8) * 4 + ((i >> 3) % 2) * 2, -15 - (i >> 3) * 2.4, (i * 37 + seed) % 60 - 30, ['#d9c7a8', '#c4a982', '#b08f6a', '#e3d6bd'][(i + seed) % 4])).join('')}</g>`;
  // lampa emaliowana na kablu: kołysze się od sufitu
  const lamp = (x: number, d: number) => `<g transform="translate(${x} 8) scale(1 -1)"><g class="a-sway" style="animation-delay:${d}s"><path d="M0 0v-30" stroke="#2a1c12" stroke-width=".7"/>
    <path class="c-green2 o" d="M-8-38c0-5 4-8 8-8s8 3 8 8z"/><ellipse fill="#fff6d0" cx="0" cy="-38" rx="3" ry="1"/></g></g>`;
  const glint = (x: number, y: number, i: number) => `<path class="a-twinkle" style="animation-delay:${-i * 0.6}s" fill="#ffffff" d="M${x} ${y - 2}l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z"/>`;
  // grudki fregoli: nieregularne kulki, złote po prażeniu
  const fregola = (x0: number, y0: number, w: number, h: number, n: number, c: string[]) => Array.from({ length: n }, (_, i) => {
    const x = x0 + ((i * 47) % 100) / 100 * w, y = y0 + ((i * 71) % 100) / 100 * h;
    return `<circle fill="${c[i % c.length]}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + (i % 3) * 0.25).toFixed(2)}"/>`;
  }).join('');

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: morning in the San Benedetto market hall in Cagliari, a fishmonger holding up a fish over a stall of fish on ice, crates of arselle clams, and a woman rolling fregola in a big terracotta bowl beside a tray of toasted fregola">
  <defs>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".8" stdDeviation=".8" flood-color="#10140a" flood-opacity=".4"/></filter>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#d6e2d2"/>
  <g ${O}>${[[24, 92], [124, 196], [224, 296]].map(([a, b]) => `<path fill="#b9cbc0" d="M${a - 3} 76V30c0-12 ${(b - a) / 2 - 9} -20 ${(b - a) / 2 + 3} -20s${(b - a) / 2 + 3} 8 ${(b - a) / 2 + 3} 20v46z"/><path fill="#eef6f6" d="M${a} 74V30c0-10 ${(b - a) / 2 - 6} -17 ${(b - a) / 2} -17s${(b - a) / 2} 7 ${(b - a) / 2} 17v44z"/>
    <path d="M${(a + b) / 2} 13v61M${a} 34h${b - a}M${a} 54h${b - a}M${a + (b - a) / 4} 20v54M${a + (3 * (b - a)) / 4} 20v54" stroke="#9fb4a8" stroke-width="1.2"/>`).join('')}</g>
  </g><g data-layer="1">
  <path class="c-stone o" ${O} d="M0 0h320v8H0z"/>
  <path fill="#bcd2c4" d="M0 80h320v60H0z"/><path d="${Array.from({ length: 33 }, (_, i) => `M${i * 10} 80v60`).join('')}${Array.from({ length: 6 }, (_, i) => `M0 ${80 + i * 10}h320`).join('')}" stroke="#a6bfb1" stroke-width=".6"/>
  ${lamp(60, 0)}${lamp(160, -1.3)}${lamp(260, -2.4)}
  </g><g data-layer="2">
  <g ${O}><path class="c-white o" d="M22 66h96v16H22z"/><g transform="translate(58 75) scale(1.2)"><path class="c-water o" d="M15 0c-2.6-3-8-4-12-1.4L-.4-4v7l3.4-2.4c4 2.8 9.4 2 12-.6z"/></g><path class="c-water o" d="M82 72h28v2H82zM82 77h20v2H82z"/></g>
  <g ${O} transform="translate(72 122)">${bust('c-water', 'c-white', '<path class="c-white o" d="M-6.4-30c0-5 3-7.4 6.4-7.4s6.4 2.4 6.4 7.4z"/>')}</g>
  </g><g data-layer="3">
  <g ${O}>
    <path fill="#e6f0f2" d="M10 122h132l8 20H2z"/>
    <path class="c-white o" d="M2 142h148v34H2z"/><path d="M2 150h148M2 152h148" stroke="#5c9db2" stroke-width="1.4"/><path d="M2 164h148M38 152v24M76 152v24M114 152v24" stroke="#dcd2c0" stroke-width=".7"/>
    ${fish(14, 132, 1.1, 'c-fish', '#6b787e', -6)}${fish(32, 129, 1.1, 'c-fish', '#6b787e', -6)}${fish(50, 126, 1.1, 'c-fish', '#6b787e', -6)}
    ${fish(20, 140, 0.9, '#d0705a', '#a2433a', -4)}${fish(36, 138, 0.9, '#d0705a', '#a2433a', -4)}${fish(52, 136, 0.9, '#d0705a', '#a2433a', -4)}
    ${fish(86, 128, 1.2, '#8fa9a6', '#3f6b6e', -8)}${fish(104, 126, 1.2, '#8fa9a6', '#3f6b6e', -8)}${fish(94, 138, 1.1, '#8fa9a6', '#3f6b6e', -6)}${fish(112, 136, 1.1, '#8fa9a6', '#3f6b6e', -6)}
    ${[[126, 130], [132, 133], [138, 129], [128, 138], [136, 139]].map(([x, y]) => `<ellipse class="c-flame o" cx="${x}" cy="${y}" rx="3" ry="2.2"/>`).join('')}
    ${[[70, 132], [74, 139], [66, 140]].map(([x, y]) => `<path class="c-green2 o" d="M${x} ${y}c2-3 5-3 6-2-2 1-4 1.6-6 2z"/>`).join('')}
  </g>
  ${glint(26, 125, 0)}${glint(60, 134, 1)}${glint(82, 140, 2)}${glint(120, 126, 3)}${glint(140, 138, 4)}
  <g transform="translate(72 122)"><g class="a-graze" style="animation-delay:-.8s"><path class="c-water o" d="M4.4-19.6l2.6-.4 6 10.4-2.4 1.2z"/><circle class="c-pork o" cx="11.8" cy="-9.6" r="1.8"/>
    ${fish(10, -8, 1.5, 'c-fish', '#6b787e', 70)}</g></g>
  </g><g data-layer="4">
  <path fill="#9aa8a6" d="M0 176h320v24H0z"/><path d="M0 186h320M40 176v24M100 176v24M160 176v24M220 176v24M280 176v24" stroke="#8a9896" stroke-width=".7"/>
  <path fill="#c9d4d4" opacity=".6" d="M20 182h30v1.4H20zM120 190h40v1.4h-40zM230 184h24v1.4h-24z"/>
  ${crate(168, 172, 0)}${crate(200, 176, 3)}${crate(184, 158, 5)}
  <g ${O}><path class="c-granite2 o" d="M206 154l8-2 2 6-7 2z"/></g>
  <g ${O} transform="translate(266 128)">${bust('c-white', 'c-red', '<path class="c-dark o" d="M-6.8-27.4c-.4-6.2 3-10 7.2-10 4.8 0 7.2 3.4 6.8 8l-.6.8c-.8-2.8-3.2-4.6-6.2-4.6-2.8 0-4.8 2.2-5.2 5l.6 10.2-4.4 2z"/>')}</g>
  <g ${O}>
    <path class="c-wood o" d="M218 140h100v4H218z"/><path fill="#a9763c" d="M220 144h96v32h-96z"/><path d="M220 160h96" stroke="#8a5c2a" stroke-width=".8"/>
    <path class="c-roof o" d="M236 132c2 8 14 11 30 11s28-3 30-11z"/><ellipse class="c-roof o" cx="266" cy="132" rx="30" ry="5"/><ellipse class="c-straw o" cx="266" cy="132" rx="26.4" ry="3.6"/>
    <ellipse class="c-bread o" cx="266" cy="132.4" rx="20" ry="2.4"/>
    ${fregola(250, 130.6, 32, 3.2, 40, ['#e8c27a', '#d9ae62', '#f0d496'])}
    <path class="c-stone o" d="M222 140c0-3 3-5 7-5s7 2 7 5z"/><ellipse fill="#cfe3ea" cx="229" cy="135.6" rx="5" ry="1.2"/>
    <path class="c-granite2 o" d="M298 140l1-3h18l1 3z"/><path fill="#b8763a" d="M299.4 137.4h17.2v.8h-17.2z"/>
    ${fregola(300, 134.6, 16, 2.4, 26, ['#b8763a', '#cf9450', '#a5642e', '#d9a862'])}
  </g>
  <g transform="translate(266 128)"><g class="a-ripple" style="animation-duration:1.4s">
    <path class="c-white o" d="M-7.4-18.6l2.6-1 2.4 22.6-2.6.6zM3.6-20l2.6.6-2 22-2.6-.4z"/><circle class="c-pork o" cx="-3.6" cy="3" r="2"/><circle class="c-pork o" cx="2.6" cy="3.2" r="2"/></g></g>
  <g ${O} transform="translate(300 192)"><path class="c-stone o" d="M-10 0c-2-8-1-16 2-20l3-2h10l3 2c3 4 4 12 2 20z"/><path d="M-5-22c2 2 8 2 10 0" stroke="#c4b49a" stroke-width=".8" fill="none"/><ellipse class="c-bread o" cx="0" cy="-21" rx="6" ry="1.4"/></g>
  <g ${O} transform="translate(212 196) scale(-1.15 1.15)">
    <path class="c-dark o" d="M-12 0c1-12 2-24 3-34h15c2 10 3 22 4 34z"/>
    <g transform="translate(0 -40)"><path class="c-white o" d="M-8 6l.8-27c1.2-3.4 12.4-3.4 13.6 0l.8 27z"/><path class="c-green o" d="M-7.6 6l.6-14h13.2l.6 14z"/>
      <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/><path class="c-dark o" d="M-5-29c0-5 2-7.6 5-7.6s6 2.4 6 7c-1.4-1.8-3-2.6-5-2.6s-4 1.2-6 3.2z"/></g>
    <path class="c-white o" d="M-2-60l2.6-.4 2 15-2.6.6z"/><circle class="c-pork o" cx="1.4" cy="-44.6" r="1.7"/>
    <path class="c-straw o" d="M-6-44h14l-2 10H-4z"/><path d="M-1-44c0-6 8-6 8 0" stroke="#a8843a" stroke-width="1" fill="none"/><path d="M-5-40h12M-4.6-37h11" stroke="#a8843a" stroke-width=".6"/>
  </g>
  </g>
  </g></svg>`;
}
