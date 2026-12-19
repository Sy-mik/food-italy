// Scena dużej karty dla miejsca Ogliastra (regions/flat, tag ogliastra w cities/cagliari.ts): taras nad morzem pod koniec
// lata, stół z culurgiones i patelnia z seadas. Ten sam papierowy styl co pozostałe sceny (../art.ts, ./cabras.ts,
// ./gavoi.ts, ./barbagia.ts): pole 320 × 200, warstwy papieru z cieniem (fm-lay), przedmioty z cieniem (fm-obj), kolory
// klasami c-* z flat.css tam, gdzie paleta je ma. Wprost wpisane są kolory, których w palecie nie ma: pasy nieba, daleki
// brzeg w mgle, morze w oddali, oświetlone ściany skał, winogrona, miód (HONEY), olej na patelni, a także drobne kreski
// (szew spighitta, plecionka, słoje) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): liście winorośli chwieją się (a-sway), morze
// się marszczy (a-ripple), żaglówka kołysze się (a-bob), ogień pod patelnią (a-flame*, a-ember), para z patelni (a-smoke),
// palce babci zaciskają szew (a-graze). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie z własnym
// transform.
// Treść jak w tagu ogliastra: stół, przy którym culurgiones nadziewa się ziemniakiem, pecorino, czosnkiem i miętą i zamyka
// ręcznie, oraz patelnia seadas z miodem; z faktów karty: szew sa spighitta wygląda jak kłos pszenicy i ma przynieść dobry
// rok pod koniec sierpnia (stąd kłosy w dzbanku i winogrona na pergoli), seadas to smażony krążek ciasta z semoliny
// z serem, polany ciepłym miodem. Wybrzeże jak na winiecie mapy: czerwone skały nad morzem i kamienna wieża.

/** Miód na seadas; w palecie c-* takiego koloru nie ma. */
const HONEY = '#d6922a';

/** Kobieta twarzą w prawo, środek talii w (0, 0), ramiona na y = −21; tułów sięga do y = `bottom` (za stołem: pod blat). */
const woman = (bodice: string, scarf = 'c-dark', bottom = 14) => `<path class="c-white o" d="M-8 ${bottom}l.8-${21 + bottom}c1.2-3.4 12.4-3.4 13.6 0l.8 ${21 + bottom}z"/><path class="${bodice} o" d="M-7.6 ${bottom}l.6-${8 + bottom}h13.2l.6 ${8 + bottom}z"/>
  <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/><path class="${scarf} o" d="M-6.8-27.4c-.4-6.2 3-10 7.2-10 4.8 0 7.2 3.4 6.8 8l-.6.8c-.8-2.8-3.2-4.6-6.2-4.6-2.8 0-4.8 2.2-5.2 5l.6 10.2-4.4 2z"/>`;

/** Culurgione z góry: kropla czubkiem do góry, środkiem szew spighitta jak kłos; środek podstawy w (0, 0). */
const CULURGIONE = `<path class="c-stone o" d="M0-11c3.4 2.4 5 5.6 5 8.4 0 2.8-2.2 4.6-5 4.6s-5-1.8-5-4.6c0-2.8 1.6-6 5-8.4z"/>
  <path d="M0-10.6V1.4M-1.6.6l1.6-1.2 1.6 1.2M-1.6-1.4l1.6-1.2 1.6 1.2M-1.5-3.4l1.5-1.2 1.5 1.2M-1.4-5.4l1.4-1.2 1.4 1.2M-1.1-7.4l1.1-1 1.1 1" stroke="#c4ab7c" stroke-width=".6" fill="none"/>`;

export function sceneOgliastra(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const cul = (x: number, y: number, s: number, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${CULURGIONE}</g>`;
  // seada: krążek z falbanką po radełku, złoty; `honey`: polana miodem
  const seada = (x: number, y: number, rx: number, honey: boolean) => `<g transform="translate(${x} ${y})"><ellipse class="c-straw o" rx="${rx}" ry="${rx * 0.34}"/><ellipse class="c-bread o" cy="-.6" rx="${rx - 1.4}" ry="${rx * 0.34 - 1}"/>
    ${honey ? `<path fill="${HONEY}" opacity=".85" d="M${-rx + 3} -.8c2-1.8 ${rx * 2 - 8} -1.8 ${rx * 2 - 6} 0 0 1.4-2 2-3 3.4l-.6-1.6c-${rx - 4} .8-${rx} .6-${rx * 2 - 8}-.4z"/><ellipse class="c-white" opacity=".55" cx="${-rx * 0.3}" cy="-1.4" rx="${rx * 0.25}" ry=".5"/>` : ''}</g>`;
  // kiść liści winorośli z pergoli: chwieje się od belki
  const leaves = (x: number, d: number, grapes: boolean, k = 1) => `<g transform="translate(${x} 20) scale(${k} ${-k})"><g class="a-sway" style="animation-delay:${d}s">
    <path class="c-green2 o" d="M-10-2c-4-4-2-10 3-10 0-5 6-7 9-3 3-4 10-2 9 3 5 1 6 7 2 10z"/><path class="c-green o" d="M-6-6c-2-3 0-6 3-6 1-3 5-3 6 0 3-1 5 2 4 5z"/>
    ${grapes ? `<g fill="#5d3b6b">${([[-2, -13], [1, -13], [-.5, -15.4], [2.5, -15.4], [1, -17.8], [-2, -15.6]] as const).map(([gx, gy]) => `<circle cx="${gx}" cy="${gy}" r="1.6"/>`).join('')}</g>` : ''}</g></g>`;
  const ember = (x: number, y: number, i: number) => `<circle class="a-ember" style="animation-delay:${-i * 0.35}s" cx="${x}" cy="${y}" r="1.2" fill="#f2892c"/>`;
  const puff = (x: number, d: number) => `<circle class="c-white a-smoke" style="animation-delay:${d}s" cx="${x}" cy="150" r="2.4" opacity=".8"/>`;

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: a terrace above the sea in Ogliastra at the end of summer, red rocks and a stone tower on the coast, a grandmother pinching culurgiones shut with a wheat-ear seam at a table with potato and pecorino filling, mint and garlic, and a woman frying seadas, with a plate of them in honey">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".45"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".7" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a4050" flood-opacity=".18"/></filter>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#7ba5c3"/>
  <path ${S} fill="#9cbad0" d="M0 30c40-3 80 2 120 0s80-4 120-1 60 3 80 0v170H0z"/>
  <path ${S} fill="#c3c6cc" d="M0 54c30-3 70 2 110-1s90-3 130 0 60 3 80 0v146H0z"/>
  <path ${S} fill="#e3c9bc" d="M0 72c40-2 80 2 120 0s80-3 120 0 60 2 80-1v128H0z"/>
  <path ${S} fill="#efd8bf" d="M0 86c40-2 80 1 120 0s80-2 120 0 60 1 80 0v114H0z"/>
  </g><g data-layer="1">
  <path ${L} fill="#a3a8bb" d="M0 98C14 90 30 82 48 84S76 92 92 90 116 82 132 86 156 96 170 98V120H0z"/>
  </g><g data-layer="2">
  <path ${L} fill="#4f8fa8" d="M0 98h320v40H0z"/>
  <path ${L} class="c-water" d="M0 108c40-2 80 1 120 0s80-2 120 0 60 1 80 0v32H0z"/>
  <path class="lw a-ripple" d="M20 104h10M70 102h12M120 105h9M160 101h10M40 114h12M100 118h10M150 113h12M24 124h10M80 128h12"/>
  <g transform="translate(120 99)"><g class="a-bob" style="animation-delay:-.6s"><path class="c-wood o" d="M-7 0h14l-3 3H-4z"/><path class="c-white o" d="M-.6 0v-13L8-1z"/><path class="c-white o" d="M-1.4-.6l-5.6-8.4 5.6-3z"/></g></g>
  </g><g data-layer="3">
  <g ${L}><path class="c-rock o" d="M196 140c2-14 6-24 12-30l4-14 10-8 6 6 10-14 12 4 6-10 10 6 8-4 12 10 14 2v52z"/>
    <path fill="#d4805b" d="M212 96l10-8 6 6-8 14zM238 80l12 4-4 16-10-6zM256 76l10 6-6 12-6-6zM274 78l12 10-10 6z"/>
    <path d="M214 112l6 10M232 100l2 14M262 96l-4 18M290 98l4 16" stroke="#8e3f28" stroke-width=".9" fill="none"/></g>
  <g ${O}><path class="c-stone2 o" d="M258 74l1.6-24h14l1.6 24z"/><path class="c-stone o" d="M257 50h18v-3h-3v2h-3v-2h-3v2h-3v-2h-3v2h-3z"/><path class="c-dark o" d="M264.6 74v-6a2 2 0 014 0v6zM265 58h2.6v4H265z"/></g>
  <path class="lw a-ripple" style="animation-delay:-1.4s" d="M192 138c4-1 8-1 12 0M300 136h10"/>
  </g><g data-layer="4">
  <path ${L} class="c-stone" d="M0 124h320v26H0z"/><path ${L} class="c-stone2" d="M0 122h320v5H0z"/>
  <path d="M40 127v23M110 127v23M180 127v23M250 127v23" stroke="#d9c9a6" stroke-width=".8"/>
  <g ${O}>${([[18, 'c-green2'], [214, 'c-green'], [300, 'c-green2']] as const).map(([x, c]) => `<path class="c-roof o" d="M${x - 6} 122l1.4-9h9.2l1.4 9z"/><path class="${c} o" d="M${x - 7} 113c0-4 3-6 7-6s7 2 7 6z"/><path class="${c} o" d="M${x - 2} 108c-1-3 0-5 2-6 2 1 3 3 2 6z"/>`).join('')}</g>
  <path ${L} class="c-stone2" d="M0 150h320v50H0z"/><path d="M0 166h320M0 184h320M30 150v16M90 150v16M150 150v16M210 150v16M270 150v16M60 166v18M120 166v18M180 166v18M240 166v18M300 166v18" stroke="#b49b70" stroke-width=".7"/>
  <g ${O}><path class="c-wood o" d="M6 18h6v104H6z"/><path class="c-wood o" d="M0 16h320v5H0z"/><path class="c-wood o" d="M60 14h4v6h-4zM150 14h4v6h-4zM240 14h4v6h-4z"/></g>
  ${leaves(22, 0, true, 1.1)}${leaves(44, -1.4, false, 0.8)}${leaves(70, -2.6, true, 1.25)}${leaves(98, -0.7, false, 0.9)}${leaves(134, -1.9, false, 0.7)}${leaves(196, -3.3, true, 1.15)}${leaves(222, -0.4, false, 0.85)}${leaves(256, -2.2, true, 1.3)}${leaves(288, -1.1, false, 0.9)}${leaves(312, -2.9, true, 1.05)}
  <g ${O} transform="translate(124 152) scale(1.2)">${woman('c-dark')}</g>
  <g ${O}>
    <path class="c-wood o" d="M248 150l-10 38h2.4l10-38zM262 150l10 38h-2.4l-10-38zM255 150v38h2.4v-38z"/>
    <path class="c-granite2 o" d="M236 190c2-4 8-6 20-6s18 2 20 6z"/>
  </g>
  <path class="a-flame" fill="#d9532b" d="M244 186c-2-5 1-9 3-12 1 3 2 4 3 5 1-4 3-8 6-10-1 5 2 7 2 11 1-1 2-2 2-4 2 4 1 8-2 10z"/>
  <path class="a-flame2" fill="#f6c94e" d="M249 186c-1-3 1-5 2-7 1 2 2 2.4 2.6 3 .4-2 1.4-3.6 2.6-4.4 0 2.4 1.4 3.6 1.4 5.6.4-.8 1-1.2 1-1.6.6 2-.4 3.6-1.4 4.4z"/>
  ${([[242, 186], [248, 187], [256, 186.4], [263, 187], [268, 186]] as const).map(([x, y], i) => ember(x, y, i)).join('')}
  <g ${O}><path class="c-dark o" d="M232 150c0 4 10 7 23 7s23-3 23-7z"/>
    <ellipse fill="#c98d34" cx="255" cy="150.4" rx="21" ry="3"/>${seada(245, 150.4, 7, false)}${seada(263, 150.6, 6.4, false)}</g>
  ${puff(246, 0)}${puff(258, -1.3)}${puff(266, -2.6)}
  <g ${O} transform="translate(298 192) scale(-1 1)">
    <path class="c-dark o" d="M-12 0c1-12 2-24 3-34h15c2 10 3 22 4 34z"/><path class="c-red o" d="M1-32h6.4c1.6 10 2.6 20 3 30h-8.4z"/>
    <g transform="translate(0 -40)">${woman('c-red', 'c-wood', 6)}</g>
    <path class="c-white o" d="M1.4-60.4l2.6-1 8.4 13-2.4 1.4z"/><circle class="c-pork o" cx="11" cy="-48" r="1.7"/>
    <path class="c-granite o" d="M11.6-49.4l20 5-.4 1.6-20-5z"/><ellipse class="c-granite2 o" cx="34" cy="-43.4" rx="4.2" ry="1.4"/>
  </g>
  <g ${O}>
    <path fill="#b98a52" d="M8 160h224l8 26H0z"/><path class="c-wood o" d="M0 186h240v5H0z"/><path class="c-wood o" d="M8 191h5v9H8zM226 191h5v9h-5z"/>
    <path d="M30 160l-4 26M80 160l-2 26M130 160v26M180 160l2 26" stroke="#a37744" stroke-width=".6"/>
    <path class="c-roof o" d="M16 168c-3-8-2-15 3-18v-5h7v5c5 3 6 10 3 18z"/>
    ${[-16, -7, 2, 11].map((r, i) => `<path d="M22.4 146l${r * 0.6} -22" stroke="#a8843a" stroke-width=".8"/><path class="c-straw o" d="M${22.4 + r * 0.6 - 1.7} ${124 - (i % 2) * 2}c0-5 .7-7.4 1.7-10 1 2.6 1.7 5 1.7 10-.7 1.6-2.7 1.6-3.4 0z"/>`).join('')}
    <path class="c-roof o" d="M40 169c0-8 8-12 19-12s19 4 19 12z"/><ellipse class="c-cheese o" cx="59" cy="157.4" rx="16.6" ry="3"/>
    ${([[50, 157], [55, 156.4], [61, 157.6], [66, 156.8], [70, 157.8], [57, 158.4], [64, 158.6]] as const).map(([x, y]) => `<circle class="c-green2" cx="${x}" cy="${y}" r=".9"/>`).join('')}
    <path class="c-wood o" d="M76 156.4l10-6 .8 1.2-10 6z"/>
    <g transform="translate(90 168)"><path class="c-sheep o" d="M-3 0c-3-1-4-4-3-7 1-2 4-4 6-5 2 1 5 3 6 5 1 3 0 6-3 7z"/><path d="M0-12v-3M-3-7c1 2 2 5 3 7M3-7c-1 2-2 5-3 7" stroke="#c9bfa8" stroke-width=".6" fill="none"/></g>
    <path class="c-green2 o" d="M98 168c2-6 8-8 12-6-3 1-6 3-8 6zM103 167c1-6 6-9 10-9-3 3-5 6-6 9zM108 168c3-4 7-4 10-3-3 1-6 2-7 3.6z"/>
    <path class="c-bread o" d="M14 172h96l3 12H10z"/>${([[22, 175], [40, 179], [64, 174], [88, 180], [100, 175]] as const).map(([x, y]) => `<path class="c-white" opacity=".75" d="M${x} ${y}h4v.8h-4z"/>`).join('')}
    <path class="c-stone o" d="M26 174h48l2 8H24z"/>${[34, 46, 58, 68].map((x) => `<ellipse fill="#d8c8a2" cx="${x}" cy="178" rx="4.4" ry="2.2"/>`).join('')}
    ${[86, 96].map((x) => `<ellipse class="c-stone o" cx="${x}" cy="179" rx="5" ry="2.4"/><ellipse class="c-cheese" cx="${x}" cy="178.6" rx="2" ry="1"/>`).join('')}
    <path class="c-wood o" d="M138 168h70l4 16h-78z"/>
    ${[146, 156, 166, 176, 186, 196].map((x, i) => cul(x, 174, 0.95, (i % 2) * 8 - 4)).join('')}
    ${[144, 154, 164, 174, 184, 194, 204].map((x, i) => cul(x, 183, 1.05, (i % 2) * 8 - 4)).join('')}
    <path class="c-white o" d="M210 170c0-3 6-4 12-4s12 1 12 4c-1 3-6 4-12 4s-11-1-12-4z"/>${seada(217, 168.4, 6.4, true)}${seada(227, 168, 6, true)}
    <path fill="${HONEY}" d="M216 160c0-4 1.4-7 3.6-8v-2.4h4.8v2.4c2.2 1 3.6 4 3.6 8z"/><path class="c-wood o" d="M221 150l3-10h1.2l-2.8 10z"/>
  </g>
  <g transform="translate(124 152) scale(1.2)"><g class="a-graze" style="animation-delay:-.4s">
    <path class="c-white o" d="M1.6-20.8l2.6-.6 4.4 15.4-2.6.8zM-2.6-20l2.6-.8 8.6 14.6-2.4 1.4z"/>
    <g transform="translate(9.4 -1) rotate(-8) scale(1.1)">${CULURGIONE}</g><circle class="c-pork o" cx="7.2" cy="-6" r="1.8"/><circle class="c-pork o" cx="11.8" cy="-5" r="1.8"/></g></g>
  </g>
  </g></svg>`;
}
