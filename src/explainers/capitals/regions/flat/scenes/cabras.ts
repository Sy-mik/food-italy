// Scena dużej karty dla miejsca Cabras (regions/flat, tag cabras w cities/cagliari.ts): laguna Cabras o świcie.
// Ten sam papierowy styl co scenePastori w ./pastori.ts: pole 320 × 200, warstwy papieru z cieniem (fm-lay), przedmioty
// z cieniem (fm-obj), kolory klasami c-* z flat.css tam, gdzie paleta je ma. Wprost wpisane są kolory, których w palecie
// nie ma: pasy nieba o świcie, chmury, słońce i jego odblask, odległe wzgórza, miasteczko i cypel we mgle, pasy wody
// laguny, bursztyn bottargi (AMBER), a także drobne kreski (wiązki i sznury łodzi, oczka sieci, grzbiet cefala) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): łodzie i mewy kołyszą się (a-bob), cefale
// wyskakują z wody (a-jump), trzcina i pary bottargi chwieją się na wietrze (a-sway), woda, mgła i odblask słońca
// przesuwają się (a-ripple), z chaty idzie dym (a-smoke), gasną ostatnie gwiazdy (a-twinkle), poświata słońca
// pulsuje (a-glow). Ruchome elementy stoją poza filtrami cienia, żeby filtr nie liczył się co klatkę; a-* nigdy
// na elemencie z własnym transform (animacja by go zastąpiła), zawsze w środku grupy z przesunięciem.
// Treść jak w tagu cabras: laguna Cabras, rybacy łowią głównie cefale (muggine), ikra solona i suszona na bursztynową
// bottargę (pary płatów na żerdziach, jak na planszy Cagliari, buildCabras). Fassone: łódź z wiązek trzciny, z
// uniesionym dziobem, rybak odpycha się tyczką; chata rybaków z trzciny na cyplu. Cabras leży na zachodnim brzegu
// wyspy, więc słońce wschodzi nad wzgórzami po drugiej stronie laguny, nie nad morzem. Cefale są też narysowane na
// stałe (w koszu na łodzi i w skrzynce na brzegu), bo skaczące widać tylko przez chwilę, a przy ograniczonym ruchu wcale.

/** Bursztyn bottargi z cefala (tag: „amber bottarga”); w palecie c-* nie ma takiego koloru. */
const AMBER = '#d98d36';

/** Cefal (muggine) głową w prawo, ogon w (0, 0), długość ~15: srebrny bok, ciemny grzbiet, tępy łeb. */
const MULLET = `<path class="c-fish o" d="M15 0c-2.6-3-8-4-12-1.4L-.4-4v7l3.4-2.4c4 2.8 9.4 2 12-.6z"/><path class="c-fish o" d="M7-2.6l1.6-2.2 1.2 2.4z"/>
  <path d="M13.6-1.4c-3-2-7-2.4-10.4-.8" stroke="#6b787e" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M4.2.5h8.2" stroke="#8d9a9e" stroke-width=".4"/><circle class="c-dark" cx="12.4" cy="-.7" r=".65"/>`;

/** Kadłub fassone z wiązek trzciny: tępa, najgrubsza rufa po lewej, kadłub zwęża się w uniesiony szpic dziobu po prawej
 *  (opis w katalogu Sardegna Cultura: podstawa trójkątna, grubsza przy rufie, szpic dziobu uniesiony); linia wody y = 3. */
const HULL = 'M-46-7.4V.4C-46 2.4-44 3-41 3H18C34 3 44-6 50-17 46-10 38-6 26-5H-38z';
/** Rybak na fassone: stoi na pokładzie (y = −5), obie ręce na tyczce wbitej za rufą. */
const MAN = {
  legs: 'M-24-5l1.2-15h7.6l1.2 15h-3l-2-11-2 11z',
  shirt: 'M-25.4-19.4l.9-12.6c1-2.6 9.2-2.6 10.2 0l.9 12.6z',
  belt: 'M-25.3-21.4h10.6v2.4h-10.6z',
  armL: 'M-25-31.2l2.6-1.4 9 11.4-2.2 1.8z',
  armR: 'M-16.6-32.6l9.4.8-.2 3-9.2-.4z',
  cap: 'M-23.9-37c0-2.2 1.8-3.6 3.9-3.6s3.9 1.4 3.9 3.6z',
  pole: 'M21.4-70.5l1.2 1L-36.4 10.5l-1.2-1z',
};

export function sceneCabras(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const star = (x: number, y: number, i: number) => `<path class="a-twinkle" style="animation-delay:${-i * 0.7}s" fill="#f6ead2" d="M${x} ${y - 2.2}l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>`;
  const gull = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-bob" style="animation-delay:${d}s"><path class="l" d="M-5 0q2.5-3 5 0 2.5-3 5 0"/></g></g>`;
  const puff = (x: number, y: number, r: number, d: number) => `<circle class="c-granite a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}"/>`;
  // trzcina (canna palustre): łodyga, liść, wiecha; chwieje się od podstawy
  const reed = (x: number, y: number, h: number, lean: number, d: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-sway" style="animation-delay:${d}s">
    <path class="c-green2 o" d="M-.7 0Q${lean * 0.3} ${-h * 0.5} ${lean} ${-h}h1.4Q${lean * 0.3 + 1.4} ${-h * 0.5} .7 0z"/>
    <path class="c-green o" d="M${lean * 0.25} ${-h * 0.42}c4-3 8-6 13-7-4 2-8 5-12.4 8.6z"/><path class="c-green o" d="M${lean * 0.15} ${-h * 0.25}c-4-2-8-5-11-9 4 3 8 5 11.6 7.4z"/>
    <path class="c-stone3 o" d="M${lean + 0.7} ${-h + 1}c-2.6-2-3.4-7-.6-12 .8 2 2.6 4 3.6 6.6 1 3-.6 4.8-3 5.4z"/></g></g>`;
  // para płatów bottargi na sznurku; grupa odwrócona w pionie, żeby a-sway (oś w dole ramki) kołysał ją od żerdzi
  const pair = (x: number, y: number, d: number) => `<g transform="translate(${x} ${y}) scale(1 -1)"><g class="a-sway" style="animation-delay:${d}s">
    <path d="M0 0v-3.2" stroke="#6e4a1e" stroke-width=".7"/>
    <ellipse class="c-pork o" cx="-1.9" cy="-9.4" rx="1.8" ry="6.2" transform="rotate(4 -1.9 -9.4)"/><ellipse class="c-pork o" cx="1.9" cy="-9.4" rx="1.8" ry="6.2" transform="rotate(-4 1.9 -9.4)"/>
    <ellipse fill="${AMBER}" cx="-1.75" cy="-9.6" rx="1.3" ry="5.6" transform="rotate(4 -1.75 -9.6)"/><ellipse fill="${AMBER}" cx="1.75" cy="-9.6" rx="1.3" ry="5.6" transform="rotate(-4 1.75 -9.6)"/>
    <ellipse class="c-flame" opacity=".45" cx="-1.9" cy="-10.4" rx=".4" ry="2.8" transform="rotate(4 -1.9 -10.4)"/><ellipse class="c-flame" opacity=".45" cx="1.5" cy="-10.4" rx=".4" ry="2.8" transform="rotate(-4 1.5 -10.4)"/>
    <path class="c-wood o" d="M-2.2-3.4h4.4v1.4h-4.4z"/></g></g>`;
  // cefal wyskakuje z wody: a-jump jest liczony dla winiety 100 × 80, więc łuk w grupie powiększonej (s),
  // a sam cefal pomniejszony (f), żeby obok rybaka nie wyszedł za duży
  const jump = (x: number, y: number, s: number, f: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="lw a-ripple" style="animation-delay:${d}s" d="M-1 6.4h4M9 6.4h4"/>
    <g class="a-jump" style="animation-delay:${d}s"><g transform="translate(${7.5 * (1 - f)} 0) scale(${f})">${MULLET}</g></g></g>`;
  // fassone z rybakiem; sil: jeden kolor (daleka łódź we mgle)
  const fassone = (sil?: string) => {
    if (sil) return `<path fill="${sil}" d="${HULL}"/>${Object.values(MAN).map((d) => `<path fill="${sil}" d="${d}"/>`).join('')}<circle fill="${sil}" cx="-20" cy="-36" r="3.6"/>`;
    return `<path fill="#1e2c26" opacity=".3" transform="translate(.9 .7)" d="${HULL}"/><path class="c-straw o" d="${HULL}"/>
      <path d="M-46-3.4C-36-1-10 0 14-.5S40-5 47-13M-46 .2C-40 .8-30 .8-20 .8H16C28 .8 38-3 44-8" stroke="#b08a3a" stroke-width=".8" fill="none"/>
      <path d="M-41-6.8v9.6M-28-5.6v8.6M-12-5v8M2-5v8M18-5.2v8M32-6.4l1.6 7.2M42-10l2.6 5.4" stroke="#6e4a1e" stroke-width="1.3" stroke-linecap="round"/>
      <g transform="translate(6.4 -12.4) rotate(-28) scale(.55)">${MULLET}</g><g transform="translate(12.6 -14.4) rotate(-62) scale(.55)">${MULLET}</g>
      <path class="c-wood o" d="M3-5l1.6-7.4h13.6l1.6 7.4z"/><path d="M4.2-9.4h14.6M3.7-7.2h15.6" stroke="#6e4a1e" stroke-width=".6"/>
      <path class="c-granite2 o" d="M20.4-5c.6-4 3.4-6.6 6.4-6.6s5.6 2.6 6.2 6.6z"/><path d="M22.4-7.6l3 2.4M25-10l5 4.6M28.6-10.6l2.6 4M23-9.6l6-1.8" stroke="#8a7d6a" stroke-width=".5"/>
      <circle class="c-cork o" cx="24.4" cy="-10.4" r="1"/><circle class="c-cork o" cx="29.4" cy="-10.8" r="1"/>
      <path class="c-dark o" d="${MAN.legs}"/><path class="c-white o" d="${MAN.shirt}"/><path class="c-red o" d="${MAN.belt}"/><path class="c-stone o" d="${MAN.armL}"/>
      <circle class="c-pork o" cx="-20" cy="-36" r="3.6"/><path class="c-dark o" d="${MAN.cap}"/><path class="c-stone o" d="${MAN.armR}"/>
      <path class="c-wood o" d="${MAN.pole}"/><circle class="c-pork o" cx="-7.5" cy="-30" r="1.5"/><circle class="c-pork o" cx="-14.9" cy="-20" r="1.5"/>`;
  };
  const sunPath = ([[112, 9], [115, 7], [118.5, 11], [122, 6], [126, 9], [130.5, 5], [135, 8], [140, 4], [145.5, 6]] as const)
    .map(([y, w], i) => `<path class="a-ripple" style="animation-delay:${-i * 0.45}s" d="M${210 - w} ${y}h${2 * w}" stroke="#fbe3a0" stroke-width="1.5" stroke-linecap="round"/>`).join('');
  const net = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((i) => `M${35.5 + i * 2.5} 121.4v8.6`).join('');

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: dawn on the Cabras lagoon, a fisherman poling a fassone, a boat of bundled reeds, among leaping grey mullet, a reed hut on the shore and pairs of amber bottarga drying on a rack">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".5"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".6" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a2340" flood-opacity=".22"/></filter>
    <radialGradient id="fm-sun-${u}"><stop offset="0" stop-color="#fff1c4" stop-opacity=".95"/><stop offset=".3" stop-color="#f9d27c" stop-opacity=".5"/><stop offset="1" stop-color="#f2a03c" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#38406c"/>
  ${([[22, 12], [58, 24], [104, 8], [14, 34], [146, 18], [300, 14], [272, 30]] as const).map(([x, y], i) => star(x, y, i)).join('')}
  <path ${S} fill="#58548a" d="M0 30c40-4 80 3 120 0s80-5 120-1 60 4 80 0v170H0z"/>
  <path ${S} fill="#8a6c98" d="M0 50c30-3 70 2 110-1s90-4 130 0 60 3 80 0v150H0z"/>
  <path ${S} fill="#c08198" d="M0 66c40-3 80 2 120 0s80-4 120 0 60 2 80-1v135H0z"/>
  <path ${S} fill="#e59f92" d="M0 80c40-2 80 2 120 0s80-3 120 0 60 2 80 0v120H0z"/>
  <path ${S} fill="#f3bf8c" d="M0 92c40-2 80 1 120 0s80-2 120 0 60 1 80 0v108H0z"/>
  <circle class="a-glow" cx="210" cy="104" r="72" fill="url(#fm-sun-${u})"/>
  <circle cx="210" cy="106" r="15" fill="#fde7a8"/>
  <path ${O} fill="#f2b49a" d="M146 56c8-4 20-4 28 0 6-3 15-3 20 1 7 0 12 2 14 5h-68c1-3 3-5 6-6z"/>
  <path ${O} fill="#e8a19c" d="M18 74c7-3 16-3 22 0 5-2 11-2 15 1 5 0 9 2 11 4H13c1-3 3-4 5-5z"/>
  <path ${O} fill="#f6c99a" d="M258 72c7-3 16-2 20 1 6-2 13-1 17 3 4 0 8 2 10 4h-56c2-4 5-7 9-8z"/>
  ${gull(116, 46, 1, 0)}${gull(132, 40, 0.8, -1.4)}${gull(240, 60, 0.7, -2.3)}
  </g><g data-layer="1">
  <path ${L} fill="#a48aa9" d="M0 100C20 92 44 88 64 92S100 102 120 98 156 88 172 94 196 106 214 106 246 100 262 94 296 86 320 92V124H0z"/>
  <path ${L} fill="#7b6f93" d="M0 107C30 103 60 104 90 106S150 103 180 105 240 107 270 105 310 103 320 104V124H0z"/>
  <path fill="#7b6f93" d="M146 106v-4h5l3-2.4 3 2.4v4zM158 106v-6h7v6zM166 106v-3h3v-9.4l1.6-2.4 1.6 2.4V103h3v3zM177 106v-5l3.4-2.4 3.4 2.4v5zM185 106v-3h6v3z"/>
  <path fill="#edc6a0" d="M0 110h320v90H0z"/>
  </g><g data-layer="2">
  <path ${L} fill="#dfb2a2" d="M0 118c30-2 60 1 90 0s60-2 90 0 60 2 90 0 40-1 50 0v82H0z"/>
  <path ${L} fill="#b9a1b2" d="M0 131c40-3 70 1 110-1s70-2 110 1 70 1 100-1v70H0z"/>
  <path ${L} fill="#8f9fb6" d="M0 149c40-2 80 2 120 0s80-3 120 0 60 2 80 0v51H0z"/>
  </g><g data-layer="3">
  <path ${L} class="c-water" d="M0 171c40-3 80 1 120-1s80-2 120 1 60 1 80-1v30H0z"/>
  ${sunPath}
  <path class="c-white a-ripple" style="animation-delay:-1.3s;animation-duration:9s" opacity=".3" d="M-6 115c40-2 90-1 140 0s70 1 100 0v2.6c-40 1.6-90 1.2-130 0s-80-.6-110 0z"/>
  <path class="c-white a-ripple" style="animation-delay:-4s;animation-duration:11s" opacity=".25" d="M118 126c40-1 90-2 130 0s60 0 78-1v2.4c-30 1.4-70 1-110 0s-70 0-98 0z"/>
  <path d="${net}" stroke="#5e5470" stroke-width=".35" opacity=".8"/><path d="M34 121.4h56M34 125.2h56M34 128.4h56" stroke="#5e5470" stroke-width=".4"/>
  <path class="c-wood o" d="M33.4 133v-14h1.4v14zM51.4 133.4v-14.6h1.4v14.6zM70 133v-14.2h1.4V133zM88.6 133.4v-14.8H90v14.8z"/>
  ${[38, 43, 48, 56, 61, 66, 74, 79, 84].map((x) => `<circle class="c-cork o" cx="${x}" cy="121.6" r=".9"/>`).join('')}
  <path class="lw a-ripple" style="animation-delay:-.8s" d="M31 133.6h6M68 133.6h6"/>
  <g transform="translate(160 124) scale(.36)"><g class="a-bob" style="animation-delay:-1.1s">${fassone('#6c6487')}</g></g>
  <path class="lw a-ripple" style="animation-delay:-2s" d="M140 125.6h8M168 125.4h10"/>
  <path ${L} fill="#6d7449" d="M230 140c6-6 18-9 34-10 18-1 36-2 56-3v20H230z"/>
  ${reed(238, 139, 30, -1, -0.5, 0.5)}${reed(243, 138, 34, 1, -2, 0.5)}${reed(248, 137, 28, 0, -3.1, 0.5)}${reed(312, 132, 32, -1, -1.4, 0.5)}${reed(317, 131, 28, 1, -2.6, 0.5)}
  <g ${O} transform="translate(282 133) scale(.6)">
    <path class="c-bread o" d="M-30 0l2-24h56l2 24z"/><path d="M-24-1v-22M-19-1v-22M-14-1v-22M-9-1v-22M9-1v-22M14-1v-22M19-1v-22M24-1v-22" stroke="#c9a253" stroke-width=".9"/>
    <path class="c-dark o" d="M-5 0v-17h10v17z"/>
    <path class="c-straw o" d="M-38-20L0-62l38 42z"/><path d="M-30-28h60M-22-37h44M-14-46h28M-6-55h12" stroke="#b08a3a" stroke-width="1.1"/>
    <path d="M-4-67l8 9M4-67l-8 9" stroke="#6e4a1e" stroke-width="1.8" stroke-linecap="round"/>
  </g>
  ${puff(282, 93, 2.2, 0)}${puff(282, 93, 2.2, -1.2)}${puff(282, 93, 2.2, -2.4)}
  <path ${L} class="c-green2" d="M236 143c10-4 26-6 42-6 16 0 30-1 42-2v10H236z"/>
  <path class="lw a-ripple" style="animation-delay:-1.6s" d="M228 147h10M262 147.6h12M296 147h10"/>
  <path class="lw a-ripple" d="M104 168h9M150 164h10M128 186h10"/>
  <path class="lw a-ripple" style="animation-delay:-2.2s" d="M28 160h8M164 180h8"/>
  <ellipse cx="130" cy="157" rx="52" ry="4.2" fill="#2b4f63" opacity=".3"/>
  <path class="lw a-ripple" style="animation-delay:-.6s" d="M88 157.4c2 1 5 1 7 0M74 155h9M66 158.4h7"/>
  <g transform="translate(128 152)"><g class="a-bob">${fassone()}</g></g>
  ${jump(48, 156, 1.6, 0.55, 0)}${jump(192, 127, 1.2, 0.45, -2.1)}${jump(70, 178, 2, 0.6, -4.2)}
  </g><g data-layer="4">
  <path ${L} class="c-stone2" d="M178 200c4-10 14-18 30-22 24-6 52-10 80-12 12-1 24-2 32-2v36z"/>
  <g ${O}><path class="c-wood o" d="M213 194l1-46h2.6l1 46zM289 194l1-46h2.6l1 46z"/><path class="c-wood o" d="M208 149h90v2.4h-90zM208 166h90v2.2h-90z"/>
    <path d="M213.6 148.4l3.8 3.4M213.6 165.4l3.8 3.4M289.6 148.4l3.8 3.4M289.6 165.4l3.8 3.4" stroke="#6e4a1e" stroke-width="1"/></g>
  ${[222, 230.5, 239, 247.5, 256, 264.5, 273, 281.5].map((x, i) => pair(x, 151.4, -i * 0.55)).join('')}
  ${[226, 234.5, 243, 251.5, 260, 268.5, 277].map((x, i) => pair(x, 168.2, -i * 0.55 - 0.3)).join('')}
  <path ${L} class="c-green" d="M196 200c6-6 18-10 34-12 30-3 60-6 90-6v18z"/>
  <g ${O} transform="translate(204 191)">
    <g transform="translate(-10 -12) rotate(-8)">${MULLET}</g><g transform="translate(-3 -13.4) rotate(6)">${MULLET}</g><g transform="translate(-12 -9.6) rotate(4) scale(-1 1) translate(-22 0)">${MULLET}</g>
    <path class="c-wood o" d="M-13 0v-10h26v10z"/><path d="M-13-5h26M-6.4-10v10M6.4-10v10" stroke="#6e4a1e" stroke-width=".7"/>
  </g>
  <g ${O} transform="translate(302 188)">
    <path class="c-wood o" d="M-12 0v-8h1.8V0zM10.2 0v-8H12V0z"/><path class="c-wood o" d="M-14-9h28v2.2h-28zM-14-11.4h1.6V-9H-14zM12.4-11.4H14V-9h-1.6z"/>
    <path class="c-white o" d="M-12.4-9c1.6-3.6 6-5 10.4-5s9.6 1.4 12.4 5z"/>
    <ellipse class="c-pork o" cx="-3.4" cy="-11.4" rx="5.4" ry="1.8"/><ellipse fill="${AMBER}" cx="-3.4" cy="-11.8" rx="4.8" ry="1.3"/>
    <path class="c-white o" d="M-9.4-10.6c1.4-1 3-1.2 4.4-.8-1 .9-2.6 1.2-4.4.8zM-1-10.4c1.4-1.2 3.4-1.2 4.6-.6-1.2 1-3 1.1-4.6.6z"/>
    ${[[-10, -10], [-6, -12.6], [4, -12], [7, -10.4], [1, -13.2], [-1, -9.8]].map(([x, y]) => `<rect class="c-stone" x="${x}" y="${y}" width=".9" height=".9"/>`).join('')}
  </g>
  <path d="M232 192l1-4 1 4M240 190l1-3.4 1 3.4M262 191l1-4 1 4M278 189l1-3 1 3M196 197l1-3.4 1 3.4" stroke="#55632a" stroke-width=".9" fill="none"/>
  <path ${L} class="c-green2" d="M0 200v-12c10-5 22-6 34-4 10 2 16 8 20 16z"/>
  ${([[3, 72, -2, 0], [8, 84, 1, -1.1], [13, 66, -1, -2.3], [18, 90, 2, -0.6], [24, 76, 0, -1.8], [30, 70, 3, -3], [36, 58, 1, -0.3], [42, 64, 4, -2.6], [48, 48, 2, -1.4]] as const)
    .map(([x, h, lean, d]) => reed(x, 196, h, lean, d)).join('')}
  </g>
  </g></svg>`;
}
