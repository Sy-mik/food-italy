// Scena dużej karty dla miejsca Barbagia (regions/flat, tag barbagia w cities/cagliari.ts): piekarnia pane carasau przed
// świtem, sa cotta. Ten sam papierowy styl co scenePastori (./pastori.ts), sceneCabras i sceneGavoi (./cabras.ts, ./gavoi.ts):
// pole 320 × 200, przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam, gdzie paleta je ma. Wprost wpisane są
// kolory, których w palecie nie ma: ściany, podłoga i belki w półmroku, łuna pieca, niebo przed świtem w oknie, a także
// drobne kreski (spoiny, plecionka koszy, słoje) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): ogień w piecu (a-flame*), łuna na ścianie
// i podłodze (a-glow), węgle (a-ember), iskry (a-spark), dym z pieca do komina (a-smoke), gwiazda w oknie (a-twinkle),
// kaganek kołysze się na łańcuszku (a-sway w grupie odwróconej, oś u góry), nóż rozcina kulę (a-graze), wałek jeździ po
// cieście (a-ripple). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie z własnym transform.
// Treść jak w tagu barbagia: piekarnia i stosy pane carasau; z faktów karty: w bardzo gorącym piecu krążek ciasta nadyma
// się w kulę, którą szybko rozcina się nożem na dwa arkusze („Baked twice”), pieczenie zaczynało się przed świtem i
// potrzebowało co najmniej trzech kobiet („Sa cotta”), gotowe arkusze leżą w stosach w koszach z asfodelu, przyciśnięte
// ciężarem („The stacks”). Kamienne ściany jak granitowa piekarnia na planszy Cagliari (buildBarbagia).

/** Kobieta w stroju z Barbagii, twarzą w prawo, środek talii w (0, 0), ramiona na y = −21: ciemna chusta, biała koszula,
 *  gorset w kolorze `bodice`; `ext` wydłuża tułów w dół (kobiety za stołem, żeby nie było przerwy nad blatem). */
const woman = (bodice: string, scarf = 'c-dark', ext = 0) => `<path class="c-white o" d="M-8 ${6 + ext}l.8-${27 + ext}c1.2-3.4 12.4-3.4 13.6 0l.8 ${27 + ext}z"/><path class="${bodice} o" d="M-7.6 ${6 + ext}l.6-${14 + ext}h13.2l.6 ${14 + ext}z"/>
  <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/><path class="${scarf} o" d="M-6.8-27.4c-.4-6.2 3-10 7.2-10 4.8 0 7.2 3.4 6.8 8l-.6.8c-.8-2.8-3.2-4.6-6.2-4.6-2.8 0-4.8 2.2-5.2 5l.6 10.2-4.4 2z"/>`;

export function sceneBarbagia(u: string): string {
  const O = `filter="url(#fm-obj-${u})"`;
  // kosz z asfodelu ze stosem arkuszy carasau, przyciśniętym deską i kamieniem; podstawa w (0, 0)
  const basket = (x: number, y: number, n: number, s: number) => `<g ${O} transform="translate(${x} ${y}) scale(${s})">
    ${Array.from({ length: n }, (_, i) => `<ellipse class="c-bread o" cx="${(i % 3) - 1}" cy="${-8 - i * 2.3}" rx="20" ry="3"/><path d="M${-12 + (i % 4) * 5} ${-8 - i * 2.3}h2M${4 + (i % 3) * 4} ${-7.4 - i * 2.3}h1.6" stroke="#c99a45" stroke-width=".8"/>`).join('')}
    <path class="c-wood o" d="M-18 ${-11 - n * 2.3}h36v3h-36z"/><path class="c-granite2 o" d="M-8 ${-11 - n * 2.3}c0-5 4-7 8-7s8 2 8 7z"/>
    <path class="c-straw o" d="M-25-10c0 6 3 10 25 10s25-4 25-10c-6 2-14 3-25 3s-19-1-25-3z"/>
    <path d="M-22-6c6 2 14 3 22 3s16-1 22-3M-17-9l-1 7M-9-8l-.6 7.6M0-7.6v7.6M9-8l.6 7.6M17-9l1 7" stroke="#a8843a" stroke-width=".7" fill="none"/></g>`;
  const ember = (x: number, y: number, i: number) => `<circle class="a-ember" style="animation-delay:${-i * 0.35}s" cx="${x}" cy="${y}" r="1.2" fill="#f2892c"/>`;
  const spark = (x: number, y: number, d: number, dx: number) => `<circle class="a-spark" style="animation-delay:${d}s;--dx:${dx}px" cx="${x}" cy="${y}" r=".8" fill="#f6c94e"/>`;
  const puff = (d: number) => `<circle class="c-granite a-smoke" style="animation-delay:${d}s" cx="230" cy="106" r="2.6"/>`;
  // ściana z granitu w półmroku: rzędy kamieni w dwóch odcieniach
  const wall = Array.from({ length: 9 }, (_, r) => {
    const y = 22 + r * 14, out: string[] = [];
    for (let x = -6 + (r % 2) * 9, i = 0; x < 320; i++) { const w = 14 + ((i * 5 + r * 7) % 9); out.push(`<rect x="${x}" y="${y}" width="${w - 1.6}" height="12" rx="3" fill="${(i + r) % 3 ? '#7a6049' : '#846952'}"/>`); x += w; }
    return out.join('');
  }).join('');

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: before dawn in a stone bakery in Barbagia, three women baking pane carasau: one slides a disc of dough into the wood-fired oven, where it puffs into a ball, one splits a puffed ball into two sheets with a knife, one rolls out dough, and the finished sheets lie stacked in asphodel baskets under a weight">
  <defs>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".8" stdDeviation=".9" flood-color="#140c06" flood-opacity=".55"/></filter>
    <radialGradient id="fm-glow-${u}"><stop offset="0" stop-color="#f8b45a" stop-opacity=".75"/><stop offset=".5" stop-color="#f29a3c" stop-opacity=".3"/><stop offset="1" stop-color="#f29a3c" stop-opacity="0"/></radialGradient>
    <linearGradient id="fm-sky-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2c4c"/><stop offset="1" stop-color="#55608e"/></linearGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#6e5541"/>
  ${wall}
  <ellipse class="a-glow" cx="230" cy="126" rx="150" ry="110" fill="url(#fm-glow-${u})"/>
  <path fill="#b08a54" d="M0 0h320v14H0z"/><path d="${Array.from({ length: 64 }, (_, i) => `M${i * 5 + 2.5} 0v14`).join('')}" stroke="#93703f" stroke-width=".8"/>
  <path class="c-wood o" ${O} d="M0 13h320v6H0z"/>
  </g><g data-layer="1">
  <g ${O}><path fill="#5a4230" d="M22 32h48v48H22z"/><path fill="url(#fm-sky-${u})" d="M28 38h36v38H28z"/>
    <path fill="#18213a" d="M28 66c6-6 12-8 18-5 6-4 12-3 18 1v14H28z"/><circle cx="54" cy="47" r="4" fill="#f4e6c4"/><circle cx="56" cy="45.6" r="3.6" fill="url(#fm-sky-${u})"/>
    <path class="c-wood o" d="M14 34l8-2v48l-8-2zM70 32l8 2v44l-8 2z"/><path class="c-stone3 o" d="M20 80h52v4H20z"/></g>
  <path class="a-twinkle" fill="#f6ead2" d="M38 42.8l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>
  <g ${O}><path class="c-wood o" d="M90 74h56v3H90z"/><path class="c-roof o" d="M96 74c-1-6 1-10 4-11v-3h4v3c3 1 5 5 4 11zM114 74c0-4 3-6 7-6s7 2 7 6zM132 74c-.6-5 .8-8 3.4-9v-2.4h3.2V65c2.6 1 4 4 3.4 9z"/></g>
  <g transform="translate(118 19) scale(1 -1)"><g class="a-sway" style="animation-delay:-.8s">
    <path d="M0 0v-22" stroke="#2a1c12" stroke-width=".8"/><path class="c-dark o" d="M-6-22h12l-2 4h-8z"/><path class="c-stone3 o" d="M-5-26c0-2 2-3 5-3s5 1 5 3l-1 4h-8z"/>
    <g transform="translate(0 -29) scale(1 -1)"><path class="c-flame o a-flame" d="M-1.4 0c-.6-2 .4-4 1.4-5.6 1 1.6 2 3.6 1.4 5.6z"/></g></g></g>
  </g><g data-layer="2">
  <path fill="#5c4434" d="M0 152h320v48H0z"/><path d="M0 164h320M0 180h320M20 152v12M70 152v12M120 152v12M180 152v12M240 152v12M300 152v12M0 164l0 16M45 164v16M100 164v16M160 164v16M215 164v16M275 164v16" stroke="#4c372a" stroke-width=".8"/>
  <ellipse class="a-glow" cx="232" cy="166" rx="70" ry="14" fill="url(#fm-glow-${u})"/>
  </g><g data-layer="3">
  <g ${O}>
    <path class="c-stone3 o" d="M214 70l5-51h22l5 51z"/>
    <path class="c-stone2 o" d="M168 150c0-48 28-86 64-86s64 38 64 86z"/>
    <path fill="#e2c99c" opacity=".55" d="M190 96c8-16 24-26 42-26 10 0 20 3 28 9-10-3-22-3-32 1-16 5-28 12-38 16z"/>
    <path d="M184 116c4 2 6 6 5 10M276 104c-3 4-3 8 0 12M250 80l-4 6" stroke="#a98f66" stroke-width=".8" fill="none"/>
    <path class="c-dark o" d="M206 150v-22c0-12 10-20 23-20s23 8 23 20v22z"/>
    <path class="c-granite2 o" d="M200 150v-22c0-16 13-26 29-26s29 10 29 26v22h-6v-22c0-12-10-20-23-20s-23 8-23 20v22z"/>
    <path class="c-stone3 o" d="M160 150h144v14H160z"/><path d="M160 157h144M184 150v7M214 150v7M246 150v7M278 150v7M170 157v7M200 157v7M232 157v7M262 157v7M292 157v7" stroke="#8a7254" stroke-width=".7"/>
    <path fill="#3a2a1e" d="M246 186v-14c0-5 6-8 13-8s13 3 13 8v14z"/>
    ${([[252, 182], [259, 182], [266, 182], [255.5, 176], [262.5, 176], [259, 170.4]] as const).map(([x, y]) => `<circle class="c-wood o" cx="${x}" cy="${y}" r="3.4"/><circle cx="${x}" cy="${y}" r="1.6" fill="#c9a26a"/>`).join('')}
  </g>
  <ellipse class="a-glow" cx="229" cy="146" rx="18" ry="6" fill="#f2a03c"/>
  <path class="a-flame" fill="#d9532b" d="M214 150c-2-6 2-11 4-16 1 4 3 5 3 6 1-6 3-11 6-14-1 6 3 9 3 14 1-2 2-3 3-5 2 5 1 11-3 15z"/>
  <path class="a-flame2" fill="#ef8a2f" d="M233 150c-2-5 1-9 3-12 1 3 2 4 3 4 0-4 2-8 4-10 0 4 2 7 2 10 1-1 1-2 2-3 1 4 0 8-3 11z"/>
  <path class="a-flame3" fill="#f6c94e" d="M222 150c-1-4 1-6 2-8 1 2 2 2.6 2.6 3 .4-2.4 1.4-4.4 2.6-5.4 0 3 1.4 4.4 1.4 7 .4-1 1-1.4 1-2 .6 2.4-.4 4.4-1.4 5.4z"/>
  ${([[214, 149], [220, 150], [227, 149.4], [236, 150], [243, 149]] as const).map(([x, y], i) => ember(x, y, i)).join('')}
  ${puff(0)}${puff(-1.2)}${puff(-2.4)}
  ${spark(229, 112, 0, 3)}${spark(224, 116, -0.8, -2)}${spark(234, 114, -1.6, 4)}
  <g ${O}><path class="c-wood o" d="M142 142.8l92-2.2.1 2.2-92 2.2z"/><ellipse class="c-wood o" cx="240" cy="141" rx="8" ry="2"/>
    <circle class="c-bread o" cx="240" cy="133" r="7.4"/><path fill="#fff3d4" opacity=".6" d="M235 130c1.4-3 5-4 7.4-2.6-2.6 0-5 1-7.4 2.6z"/></g>
  <g ${O} transform="translate(146 186)">
    <path class="c-dark o" d="M-12 0c1-12 2-24 3-34h15c2 10 3 22 4 34z"/><path class="c-red o" d="M1-32h6.4c1.6 10 2.6 20 3 30h-8.4z"/>
    <g transform="translate(0 -40)">${woman('c-dark')}</g>
    <path class="c-white o" d="M1.4-60.4l2.6-1 8.4 17-2.4 1.4zM-3.4-59.4l2.6-.8 4.6 16.4-2.6.8z"/><circle class="c-pork o" cx="10.6" cy="-43.4" r="1.7"/><circle class="c-pork o" cx="2.6" cy="-42.6" r="1.7"/>
  </g>
  <g ${O} transform="translate(74 136)">${woman('c-dark', 'c-dark', 8)}<path class="c-white o" d="M-2.6-20l2.6-.8 7 28-2.6.8z"/><circle class="c-pork o" cx="5.6" cy="7.8" r="1.6"/></g>
  <g ${O} transform="translate(122 136)">${woman('c-red', 'c-wood', 8)}</g>
  </g><g data-layer="4">
  <g ${O}>
    <path class="c-wood o" d="M48 146h100v4H48z"/><path class="c-wood o" d="M52 150h4v36h-4zM140 150h4v36h-4zM56 154h84v2.6H56z"/>
    <path class="c-white o" d="M52 146c0-2 2-3 8-3h10c4 0 6 1 6 3z"/>${[0, 1, 2, 3].map((i) => `<ellipse class="c-stone o" cx="64" cy="${144.6 - i * 1.6}" rx="10" ry="1.6"/>`).join('')}<path class="c-white o" d="M53 138.6c0-1.6 3-2.4 11-2.4s11 .8 11 2.4c-4 1.2-18 1.2-22 0z"/>
    <circle class="c-bread o" cx="95" cy="139" r="7"/><path d="M88.4 139.4c4 1.2 9 1.2 13.2 0" stroke="#c99a45" stroke-width=".7" fill="none"/>
    <ellipse class="c-stone o" cx="124" cy="145.4" rx="14" ry="2"/>
  </g>
  <g transform="translate(74 136)"><g class="a-graze" style="animation-delay:-.6s"><path class="c-white o" d="M1.8-20.6l2.6-.2 6.6 23-2.6.8z"/><circle class="c-pork o" cx="10" cy="3.2" r="1.7"/><path class="c-dark o" d="M10.2 2.6h3.4v1.2h-3.4z"/><path class="c-granite o" d="M13.6 2.4l6.4.6.2.8-6.6.4z"/></g></g>
  <g transform="translate(122 136)"><g class="a-ripple" style="animation-duration:1.6s">
    <path class="c-white o" d="M-6.4-19.8l2.6-.8 4 27.6-2.6.8zM3-20.6l2.6.4-.2 27.6-2.6-.2z"/><path class="c-wood o" d="M-11 6.6h24v2.6h-24z"/><path class="c-wood o" d="M-14 7.2h3v1.4h-3zM13 7.2h3v1.4h-3z"/>
    <circle class="c-pork o" cx="-1.4" cy="7.4" r="1.6"/><circle class="c-pork o" cx="4.8" cy="7.4" r="1.6"/></g></g>
  ${basket(286, 185, 18, 1)}${basket(30, 186, 11, 0.9)}
  </g>
  </g></svg>`;
}
