// Scena dużej karty dla miejsca Osteria (regions/flat, tag osteria w cities/catanzaro.ts): osteria na placu
// w Catanzaro przed południem, B-036 (14 grudnia 2026). Pieczątki trzech miejsc stolicy nie mają własnej winiety,
// więc bez sceny karta pokazywała winietę samego Catanzaro (wiadukt i katedra), bez garnka i bez jedzenia.
// Ten sam papierowy styl co sceny Sardynii (../art.ts, ./cabras.ts, ./gavoi.ts): pole 320 × 200, warstwy papieru
// z cieniem (fm-lay), przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam, gdzie paleta je ma. Wprost
// wpisane są kolory, których w palecie nie ma: pasy porannego nieba, słońce, wzgórza za wąwozem we mgle, wąwóz
// i potok, fasady domów i osterii, bruk, gulasz w garnku i w chlebie (STEW), para, a także drobne kreski (spoiny
// muru, nacięcia chleba, słoje deski) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): ogień pod garnkiem migocze (a-flame), z garnka
// idzie para (a-smoke), kucharz miesza chochlą i robotnik niesie chleb do ust (a-graze), sznury papryczek i gałązka
// laurowa przy drzwiach kołyszą się (a-swing), nad wąwozem krążą ptaki (a-bob), żar się tli (a-ember). Ruchome
// elementy stoją poza filtrami cienia; a-* nigdy na elemencie z własnym transform, zawsze w grupie z przesunięciem.
// Treść z tagu osteria i opisu dania: osteria na placu z dużym garnkiem nad ogniem (tekst tagu); morzello to ostry
// gulasz z flaków i podrobów cielęcych z pomidorem, papryczką, oregano i liściem laurowym (skrzynka pomidorów,
// a obok garnka miska papryczek z pęczkiem oregano, gałązka lauru wisi przy drzwiach osterii); podany w pitcie,
// okrągłym chlebie „a ruota di carro” (fakt „In bread”:
// kosz okrągłych chlebów i chleb z gulaszem w ręku robotnika); przekąska robotników przed południem w latach ok.
// 1800–1970 (fakt „Morning snack”: dwaj robotnicy przy stole, kilof i łopata oparte o stół, więc pora przed
// południem); nazwa od „morzha morzha”, pokrojone na kawałeczki (fakt „The name”: deska z drobno pokrojonymi
// podrobami i nóż). Tło z opisu planszy Catanzaro: stare miasto na wysokim grzbiecie, betonowy wiadukt z jednym
// łukiem nad wąwozem na zachód od miasta. Umowne: plac na skraju grzbietu z widokiem na wiadukt, wygląd osterii,
// ludzi i ich ubrań, kształt chleba (okrągły płaski bochenek, tekst nie mówi więcej), trójnóg nad ogniem, kolor
// garnka (miedź jak na planszy Catanzaro), dzbanek wody, ptaki, słońce nad wschodnią stroną placu (po prawej,
// bo wiadukt na zachodzie jest po lewej).

/** Gulasz: czerwień pomidora z papryczką; w palecie c-* nie ma takiego koloru (c-tomato jest jaśniejszy, do surowych). */
const STEW = '#a8341f';

/** Postać za stołem, twarzą do widza, talia w (0, 0): tułów (klasa), głowa, włosy albo czapka (ścieżka). */
const bust = (body: string, head: string) => `<path class="${body} o" d="M-8 8l.8-29c1.2-3.4 12.4-3.4 13.6 0l.8 29z"/>
  <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/>${head}`;
const CAP = '<path class="c-stone3 o" d="M-6.4-29c-.4-5 2.6-8 6.4-8s6.8 3 6.4 8c-2-1.4-4-2-6.4-2s-4.4.6-6.4 2z"/><path class="c-stone3 o" d="M-7.4-29.6h10.4l1.6 1.6H-6z"/>';
const HAIR = '<path class="c-dark o" d="M-5.8-28.4c-.6-5 2-8 5.8-8s6.4 3 5.8 8c-1.2-2.4-3.2-3.4-5.8-3.4s-4.6 1-5.8 3.4z"/><path class="c-dark o" d="M-3-23.6c1.6 1.4 4.4 1.4 6 0l-.4 1.6c-1.6 1-3.6 1-5.2 0z"/>';
/** Okrągły płaski chleb (pitta) z boku, środek w (0, 0), szerokość 2r: wierzch, spód, nacięcia. */
const pitta = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})"><path class="c-bread o" d="M${-r} 0c0-${r * 0.5} ${r * 0.5}-${r * 0.36} ${r}-${r * 0.36}s${r}-${r * 0.14} ${r} ${r * 0.36}v${r * 0.14}c0 ${r * 0.22}-${r * 0.5} ${r * 0.3}-${r} ${r * 0.3}s${-r}-${r * 0.08}-${r}-${r * 0.3}z"/>
  <path d="M${-r * 0.5}-${r * 0.22}h${r}M${-r * 0.2}-${r * 0.32}l${r * 0.4} ${r * 0.2}" stroke="#c59a52" stroke-width=".6"/></g>`;

export function sceneOsteria(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const bird = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-bob" style="animation-delay:${d}s"><path class="l" d="M-5 0q2.5-3 5 0 2.5-3 5 0"/></g></g>`;
  const puff = (x: number, y: number, r: number, d: number) => `<circle class="a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}" fill="#f6f1e6"/>`;
  // dom na grzbiecie za osterią: fasada, dach, okna z okiennicami
  const house = (x: number, w: number, top: number, fill: string) => {
    const cols = Math.max(1, Math.floor(w / 11)), step = w / cols;
    const wins = Array.from({ length: cols }, (_, i) => {
      const cx = x + step * (i + 0.5);
      return [top + 7, top + 18].filter((y) => y < 92).map((y) => `<path class="c-green2" d="M${cx - 3} ${y}h1.4v5h-1.4zM${cx + 1.6} ${y}h1.4v5h-1.4z"/><path class="c-dark" opacity=".55" d="M${cx - 1.6} ${y}h3.2v5h-3.2z"/>`).join('');
    }).join('');
    return `<path fill="${fill}" d="M${x} 100V${top}h${w}V100z"/><path class="c-roof o" d="M${x - 1} ${top + 1}l1.4-3h${w - 0.8}l1.4 3z"/>${wins}`;
  };
  // wiadukt: łuk to krzywa Béziera P0 (28, 118), P1 (90, 34), P2 (152, 118); y(x) dla słupków między łukiem a jezdnią
  const archY = (x: number) => { const t = (x - 28) / 124; return 118 - 168 * t + 168 * t * t; };
  const struts = [40, 50, 60, 70, 110, 120, 130, 140].map((x) => `M${x - 1} 70h2V${archY(x).toFixed(1)}h-2z`).join('');
  // sznur suszonych papryczek przy drzwiach: kołysze się od haka (a-swing, oś u góry)
  const chilli = (x: number, y: number, n: number, d: number) => `<g class="a-swing" style="animation-delay:${d}s"><path class="l" d="M${x} ${y}v${n * 3.4 + 1}"/>${Array.from({ length: n }, (_, k) => `<path class="c-chili o" d="M${x} ${y + 1 + k * 3.4}c1.5.4 1.9 1.5 1 3.2l-1 1.3-1-1.3c-.9-1.7-.5-2.8 1-3.2z"/>`).join('')}</g>`;
  // drobno pokrojone podroby na desce
  const bits = ([[58, 165.6], [61.4, 166.4], [64.6, 165.4], [67.6, 166.6], [60, 167.8], [63.4, 168], [66.4, 168.2], [70.4, 167.4], [56.6, 167.8]] as const)
    .map(([x, y], i) => `<rect ${i % 3 ? 'class="c-pork"' : 'fill="#b9584a"'} x="${x}" y="${y}" width="2.2" height="1.7" rx=".5"/>`).join('');

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: mid-morning on a square at the edge of Catanzaro, with the concrete arch bridge over the gorge behind and the morning sun rising in the east, on the right; a cook stirs a big copper pot of red morzello over a fire, beside a board of offal cut into small pieces, tomatoes and a bowl of chillies with a bunch of oregano, a bay branch hanging by the osteria door; two labourers at a table outside the osteria eat it inside round pitta loaves, their pickaxe and shovel leaning on the table">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".45"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".7" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a4050" flood-opacity=".18"/></filter>
    <radialGradient id="fm-sun-${u}"><stop offset="0" stop-color="#fffbe6" stop-opacity=".95"/><stop offset=".35" stop-color="#fff1c0" stop-opacity=".45"/><stop offset="1" stop-color="#fff1c0" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#a9cad8"/>
  <path ${S} fill="#bcd6df" d="M0 20c40-3 80 2 120 0s80-4 120-1 60 3 80 0v180H0z"/>
  <path ${S} fill="#d2e2e0" d="M0 38c30-3 70 2 110-1s90-3 130 0 60 3 80 0v162H0z"/>
  <path ${S} fill="#e8e7d2" d="M0 54c40-2 80 2 120 0s80-3 120 0 60 2 80-1v146H0z"/>
  <path ${S} fill="#f4e4bf" d="M0 66c40-2 80 1 120 0s80-2 120 0 60 1 80 0v134H0z"/>
  <circle class="a-glow" cx="292" cy="16" r="40" fill="url(#fm-sun-${u})"/><circle cx="292" cy="16" r="9" fill="#fff6d6"/>
  ${bird(118, 40, 0.9, 0)}${bird(134, 34, 0.7, -1.3)}${bird(92, 52, 0.6, -2.5)}
  </g><g data-layer="1">
  <path ${L} fill="#a9b9b0" d="M0 76C16 70 32 64 50 66S80 74 98 72 126 62 146 62 172 70 200 68V200H0z"/>
  <path ${L} fill="#8fa48f" d="M0 88C20 82 40 80 58 84S88 96 96 104L120 110 132 98C150 88 170 86 200 86V200H0z"/>
  </g><g data-layer="2">
  <path ${L} fill="#6f8a5f" d="M0 96C24 92 50 94 70 102S92 118 96 124H0z"/>
  <path ${L} fill="#5f7a50" d="M200 92C176 94 158 98 146 106S126 120 122 124H200z"/>
  <path fill="#8fbcc6" d="M94 124c4-3 10-4 14-3s8 1 12 3z"/>
  <g ${O}>
    <path class="c-concrete o" d="M28 118Q90 34 152 118h-6.4Q90 46 34.4 118z"/>
    <path class="c-concrete2 o" d="${struts}"/>
    <path class="c-concrete2 o" d="M7 70h3v40H7zM166 70h3v28h-3z"/>
    <path class="c-concrete o" d="M-4 65h184v5H-4z"/><path class="c-concrete2 o" d="M-4 68.6h184v1.4H-4z"/>
  </g>
  <path d="M-4 63.6h184M2 65v-1.4M10 65v-1.4M18 65v-1.4M26 65v-1.4M34 65v-1.4M42 65v-1.4M50 65v-1.4M58 65v-1.4M66 65v-1.4M74 65v-1.4M82 65v-1.4M90 65v-1.4M98 65v-1.4M106 65v-1.4M114 65v-1.4M122 65v-1.4M130 65v-1.4M138 65v-1.4M146 65v-1.4M154 65v-1.4M162 65v-1.4M170 65v-1.4" stroke="#8f887b" stroke-width=".6"/>
  <g ${O}>${house(168, 30, 40, '#efe0b8')}${house(198, 26, 30, '#e4c07a')}${house(250, 36, 26, '#e7c9a0')}${house(286, 34, 36, '#efe0b8')}</g>
  <g ${O}>
    <path class="c-white o" d="M222 92V30h28v62z"/><path class="c-concrete2 o" d="M224.6 30a11.4 11.4 0 0 1 22.8 0z"/><path class="c-concrete2 o" d="M235.2 18.6v-4h1.6v4z"/>
    <path class="c-dark o" d="M233 92v-12a3 3 0 0 1 6 0v12zM234.4 44h3.2v7h-3.2z"/><circle class="c-dark o" cx="236" cy="62" r="2.4"/>
  </g>
  </g><g data-layer="3">
  <path ${L} class="c-stone2" d="M0 122h190v14H0z"/>
  <path class="c-stone o" d="M-2 119h192v4H-2z"/>
  <path d="M0 128h190M0 133h190${Array.from({ length: 19 }, (_, i) => `M${i * 10 + (i % 2) * 5} 123v5M${i * 10 + 5 - (i % 2) * 5} 128v5`).join('')}" stroke="#b89b6e" stroke-width=".55"/>
  <g ${O}>
    <path fill="#e7c9a0" d="M186 152V74h134v78z"/><path class="c-roof o" d="M183 76l3-6h134v6z"/>
    <path d="M186 98h134" stroke="#d2ad7e" stroke-width=".7"/>
    <path class="c-green2 o" d="M200 84h5v22h-5zM227 84h5v22h-5z"/><path class="c-dark o" opacity=".65" d="M205 84h22v22h-22z"/><path d="M216 84v22M205 95h22" stroke="#cdb48a" stroke-width=".8"/>
    <path class="c-stone2 o" d="M198 106h36v2.4h-36z"/>
    <path class="c-dark o" d="M268 152v-30c0-7 6-11 13-11s13 4 13 11v30z"/><path class="c-stone2 o" d="M266 152v-30c0-8 7-13 15-13s15 5 15 13v30h-2v-30c0-7-6-11-13-11s-13 4-13 11v30z"/>
    <path class="c-wood o" d="M244 84h18v2h-18zM246 86l1 4M260 86l-1 4"/><path class="c-wood o" d="M244 90h18v12h-18z"/>
    <g transform="translate(253 99)"><ellipse class="c-copper o" cx="0" cy="-3" rx="5" ry="3.6"/><path class="c-dark o" d="M-4.6-5.4h9.2v1.2h-9.2z"/></g>
  </g>
  <path class="c-wood o" d="M244 86h1.4v4H244zM260.6 86h1.4v4h-1.4z"/>
  <path class="c-wood o" d="M298 112h12v1.6h-12z"/>
  ${chilli(300.4, 113.6, 6, 0)}${chilli(304, 113.6, 7, -0.8)}${chilli(307.6, 113.6, 5, -1.5)}
  <g class="a-swing" style="animation-delay:-.4s"><path class="l" d="M262 111v3"/><path class="c-green2 o" d="M262 114c-3 2-4 6-3 10 2-3 3-6 3-10zM262 114c3 2 4 6 3 10-2-3-3-6-3-10zM262 118c-3 2-4 5-3 9 2-3 3-5 3-9zM262 118c3 2 4 5 3 9-2-3-3-5-3-9z"/></g>
  </g><g data-layer="4">
  <path ${L} fill="#c9b48e" d="M0 136h320v64H0z"/>
  <path d="M0 141h320M0 148h320M0 157h320M0 169h320M0 184h320${Array.from({ length: 19 }, (_, i) => { const xb = -120 + i * 31; return `M${(160 + (xb - 160) * 0.5).toFixed(1)} 136L${xb} 200`; }).join('')}" stroke="#b39d74" stroke-width=".6"/>
  <ellipse cx="140" cy="186" rx="34" ry="5" fill="#3a2a18" opacity=".2"/>
  <g ${O}>${[118, 126, 134, 142, 150, 158].map((x, i) => `<ellipse cx="${x + 2}" cy="${186 + (i % 2) * 0.8}" rx="4.4" ry="2.8" fill="${i % 2 ? '#a3968a' : '#8c7f72'}"/>`).join('')}
    <path class="c-wood o" d="M122 182l36-5 .6 2.6-36 5zM124 177l34 6.4-.6 2.6-34-6.4z"/></g>
  ${([[132, 181], [140, 183], [148, 180], [137, 178.6]] as const).map(([x, y], i) => `<circle class="a-ember" style="animation-delay:${-i * 0.35}s" cx="${x}" cy="${y}" r="1.2" fill="#f2892c"/>`).join('')}
  <path class="a-flame" fill="#d9532b" d="M120 181c-3-6 1-12 5-16 0 4 2 6 3 7 1-5 4-9 8-12-1 6 3 8 4 12 1-5 4-8 7-10 0 5 3 8 4 11 1-3 3-4 5-6 1 6-1 11-4 14z"/>
  <path class="a-flame2" fill="#ef8a2f" d="M125 181c-2-5 1-9 3-12 1 3 2 4 3 5 1-4 3-7 6-9 0 5 2 7 3 10 1-4 3-6 5-8 1 4 2 7 2 9 1-2 2-3 3-4 1 4 0 7-2 9z"/>
  <path class="a-flame3" fill="#f6c94e" d="M131 181c-1-4 1-6 2-8 1 2 2 3 2 4 1-3 2-5 4-6 0 3 1 5 2 7 1-2 2-3 3-4 1 3 0 5-1 7z"/>
  <g ${O}>
    <path class="c-dark o" d="M119 186l20-60h2.4l-19.4 60zM161 186l-20-60h-2.4l19.4 60z"/><path class="c-dark o" d="M139.4 126h1.2v20h-1.2z"/>
    <path d="M124.6 150c0-10 7-14 15.4-14s15.4 4 15.4 14" stroke="#2a1c12" stroke-width="1" fill="none"/>
    <path class="c-copper o" d="M122 150c-1 10 2 18 6 21 3 2 7 3 12 3s9-1 12-3c4-3 7-11 6-21z"/>
    <path class="c-copper2 o" d="M124 162c2 6 6 10 16 10s14-4 16-10c-2 9-7 12-16 12s-14-3-16-12z"/>
    <ellipse class="c-copper2 o" cx="140" cy="150" rx="18.4" ry="4.2"/><ellipse fill="${STEW}" cx="140" cy="150" rx="15.6" ry="3"/>
    <path d="M127 156c4 1.4 10 1.8 13 1.8M128 165c3 1.6 8 2 12 2" stroke="#e0a26a" stroke-width=".7" fill="none" opacity=".7"/>
    ${([[132, 149.4], [137, 150.6], [143, 149.2], [148, 150.4], [140, 148.4]] as const).map(([x, y], i) => (i === 2 ? `<path class="c-green2" d="M${x} ${y}c1.6-1 3.4-1 4.4 0-1.2.8-3 .8-4.4 0z"/>` : `<rect class="c-pork" x="${x}" y="${y}" width="2" height="1.3" rx=".4"/>`)).join('')}
  </g>
  ${puff(134, 144, 2.6, 0)}${puff(144, 143, 2.4, -1.2)}${puff(139, 145, 2.2, -2.4)}
  <g ${O} transform="translate(104 182)">
    <path class="c-dark o" d="M-5 0l1-18h8l1 18h-3l-2-14-2 14z"/><path class="c-water o" d="M-7-17l1-15c1-3 11-3 12 0l1 15z"/><path class="c-white o" d="M-5-26h10l1 22H-6z"/>
    <path class="c-water o" d="M-6.4-30l-3 14 2.6.6 3-13z"/>
    <circle class="c-pork o" cy="-38" r="4.2"/><path class="c-white o" d="M-4.6-40c-.6-4 1.6-6.6 4.6-6.6s5.2 2.6 4.6 6.6z"/><path class="c-white o" d="M-5-40.4h10v1.6H-5z"/>
  </g>
  <g transform="translate(104 182)"><g class="a-graze" style="animation-duration:2.4s"><path class="c-wood o" d="M10.4-42.6l1.2-.8 19.6 13-1.2 1z"/>
    <path class="c-water o" d="M4.6-30.6l1.6-2 9.2 .6-.4 2.6z"/><circle class="c-pork o" cx="15.4" cy="-35.6" r="1.6"/></g></g>
  <g ${O}>
    <path class="c-wood o" d="M42 172h40v3H42zM45 175h2.4v12H45zM77 175h2.4v12H77z"/>
    <path fill="#b88b52" d="M52 170h26v2.6H52z"/><path class="c-bread o" d="M52 167.2h26v3H52z"/><path d="M56 168.6h4M66 168.4h6" stroke="#c9a253" stroke-width=".4"/>
    <path class="c-granite o" d="M43 168l10-1 .4 1.6-10 1z"/><path class="c-wood o" d="M37 168.6l6-.6.2 1.6-6 .6z"/>
  </g>
  ${bits}
  <g ${O}>
    <path class="c-wood o" d="M10 186v-10h26v10z"/><path d="M10 181h26M18.6 176v10M27.4 176v10" stroke="#6e4a1e" stroke-width=".6"/>
    ${([[15, 174.4], [20.6, 173.6], [26, 174.6], [31, 174], [18, 171.4], [23.4, 171], [28.6, 171.6]] as const).map(([x, y]) => `<circle class="c-tomato o" cx="${x}" cy="${y}" r="2.8"/><path class="c-green2" d="M${x - 1.2} ${y - 2.6}h2.4l-1.2 1z"/>`).join('')}
    <path class="c-olive o" d="M88 186c-1-6 1-10 3-12 1 3 1 6 0 9 2-4 4-6 6-6-1 3-3 6-6 9z"/><path class="c-wood o" d="M89.6 186v-4h1v4z"/>
    <path class="c-white o" d="M84 186c-1-2 0-4 4-4h6c4 0 5 2 4 4z"/>
    ${[0, 1, 2, 3].map((k) => `<path class="c-chili o" transform="translate(${86.6 + k * 2.6} 181.6) rotate(${-20 + k * 14})" d="M0 0c.8-.2 1.2.4 1 1.4L0 4.4-.8 1.4C-1 .4-.8-.2 0 0z"/>`).join('')}
  </g>
  <g ${O} transform="translate(226 160)">${bust('c-water', CAP)}</g>
  <g ${O} transform="translate(268 160)">${bust('c-stone2', HAIR)}<path class="c-stone2 o" d="M5.4-19.6l2.6-.2 3 13-2.6.6z"/><circle class="c-pork o" cx="9.8" cy="-6.4" r="1.7"/></g>
  <g transform="translate(226 160)"><g class="a-graze" style="animation-duration:3.4s"><path class="c-water o" d="M-5.6-19.6l-2.6-.2-1.4 12 2.6.4z"/><circle class="c-pork o" cx="-8" cy="-7.4" r="1.7"/>
    <path class="c-bread o" d="M-14-10.6c0-3.6 3-5.4 6-5.4s6 1.8 6 5.4z"/><path fill="${STEW}" d="M-13.4-10.6c1.6-1.4 3.4-1.8 5.4-1.8s3.8.4 5.4 1.8z"/></g></g>
  <g ${O}>
    <path class="c-wood o" d="M194 158h108l4 6H190z"/><path fill="#a9763c" d="M190 164h116v4H190z"/>
    <path class="c-wood o" d="M195 168h3v24h-3zM298 168h3v24h-3z"/>
    <path class="c-straw o" d="M228 162c0-5 4-7 12-7s12 2 12 7z"/><path d="M230 158.6h20M232 156.4h16" stroke="#b08a3a" stroke-width=".6"/>
    ${pitta(236, 155, 6)}${pitta(245, 154.4, 5.4)}
    <ellipse class="c-white o" cx="208" cy="161.4" rx="8" ry="2.2"/><path fill="${STEW}" d="M202.6 161c1-1.6 3-2.2 5.4-2.2s4.4.6 5.4 2.2c-1.6.6-3.4.8-5.4.8s-3.8-.2-5.4-.8z"/>
    <ellipse class="c-white o" cx="284" cy="161.4" rx="8" ry="2.2"/>${pitta(284, 160.2, 5)}<path fill="${STEW}" d="M279.4 160.4h9.2c-.6 1-2.4 1.4-4.6 1.4s-4-.4-4.6-1.4z"/>
    <path class="c-glass o" opacity=".9" d="M258 161c-1-3 0-6 2-7v-3h3v3c2 1 3 4 2 7z"/>
  </g>
  <g ${O}>
    <path class="c-wood o" d="M300 192l13-62 1.6.4-12.6 61.8z"/><path class="c-granite2 o" d="M305 131c4-3 10-3 15 0l-.6 1.6c-4-2-9-2-13.4 0z"/>
    <path class="c-wood o" d="M309 180l-3-50h1.6l3 50z"/><path class="c-wood o" d="M304.4 130h5v1.4h-5z"/><path class="c-granite2 o" d="M305.4 179h8.4l.4 9c-2.4 2-6.6 2-9.2 0z"/>
  </g>
  </g>
  </g></svg>`;
}
