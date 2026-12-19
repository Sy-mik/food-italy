// Scena dużej karty dla miejsca Trattoria (regions/flat, tag trattoria w cities/cagliari.ts): stoliki trattorii pod murami
// Castello w Cagliari, późnym popołudniem. Ten sam papierowy styl co pozostałe sceny (../art.ts, ./cabras.ts i dalsze):
// pole 320 × 200, warstwy papieru z cieniem (fm-lay), przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam,
// gdzie paleta je ma. Wprost wpisane są kolory, których w palecie nie ma: pasy nieba, pastelowe fasady domów na murach,
// bruk, sos (ragù), czerwone wino, światło latarni, a także drobne kreski (spoiny muru, krata bramy, plecionka ciuliri, prążki makaronu)
// i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): latarnie pod markizą kołyszą się (a-sway
// w grupie odwróconej, oś u góry), żarówki na sznurze migoczą (a-twinkle), gość niesie widelec do ust (a-graze), kucharka dociska kostki ciasta do ciuliri (a-graze), kot macha ogonem (a-sway), jaskółki
// krążą wokół wieży (a-bob), chmury dryfują (a-ripple). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie
// z własnym transform.
// Treść jak w tagu trattoria: trattoria pod murami Castello (nad nią wapienny mur z domami na szczycie i Torre
// dell'Elefante: kwadratowa wieża z 1307 r. z blankami (piętro z blankami dodane w 1852), brona w bramie i marmurowy
// słonik na wsporniku na ścianie od zewnątrz, od którego ma nazwę; wysokość słonika nad bramą rysowana z pamięci);
// na stole malloreddus alla campidanese: drobne prążkowane muszelki z semoliny w ragù z sardyńskiej kiełbasy, pomidorów
// i szafranu, posypane tartym pecorino; obok kucharka robi je ręcznie (fakt „By hand”): wałek ciasta krojony w kostki,
// każda dociśnięta kciukiem do plecionego koszyka su ciuliri, żeby dostała prążki; miseczka nitek szafranu (fakt
// „The saffron”).

/** Postać za stołem, twarzą do widza, środek talii w (0, 0), ramiona na y = −21: tułów (klasa), fartuch, głowa, włosy (ścieżka). */
const bust = (body: string, apron: string, head: string) => `<path class="${body} o" d="M-8 14l.8-35c1.2-3.4 12.4-3.4 13.6 0l.8 35z"/>${apron ? `<path class="${apron} o" d="M-5.6 14v-26h11.2v26z"/>` : ''}
  <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/>${head}`;
const HAIR_SHORT = '<path class="c-dark o" d="M-5.8-28.4c-.6-5 2-8 5.8-8s6.4 3 5.8 8c-1.2-2.4-3.2-3.4-5.8-3.4s-4.6 1-5.8 3.4z"/>';
const HAIR_LONG = '<path class="c-dark o" d="M-6.8-27.4c-.4-6.2 3-10 7.2-10 4.8 0 7.2 3.4 6.8 8l.6 9-3.6 1.4-.4-9.6c-.8-2.8-2.6-4-4-4-2.8 0-4.8 2.2-5.2 5l.6 8-3.4 1z"/>';
const HAIR_BUN = '<path class="c-dark o" d="M-5.8-28c-.4-5 2.4-8 5.8-8s6.2 3 5.8 8c-1.4-2-3.4-3-5.8-3s-4.4 1-5.8 3z"/><circle class="c-dark o" cx="0" cy="-36.4" r="2.6"/>';

export function sceneTrattoria(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const cloud = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-ripple" style="animation-delay:${d}s;animation-duration:10s">
    <path fill="#a9c3cf" transform="translate(.8 1)" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/><path class="c-white" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/></g></g>`;
  const bird = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-bob" style="animation-delay:${d}s"><path class="l" d="M-5 0q2.5-3 5 0 2.5-3 5 0"/></g></g>`;
  // dom na szczycie murów: fasada, dach, okna z zielonymi okiennicami
  const house = (x: number, w: number, top: number, fill: string) => {
    const cols = Math.max(1, Math.floor(w / 12)), step = w / cols;
    const wins = Array.from({ length: cols }, (_, i) => {
      const cx = x + step * (i + 0.5);
      return [top + 8, top + 20].filter((y) => y < 64).map((y) => `<path class="c-green2" d="M${cx - 3.4} ${y}h1.6v6h-1.6zM${cx + 1.8} ${y}h1.6v6h-1.6z"/><path class="c-dark" opacity=".55" d="M${cx - 1.8} ${y}h3.6v6h-3.6z"/>`).join('');
    }).join('');
    return `<path fill="${fill}" d="M${x} 72V${top}h${w}V72z"/><path class="c-roof o" d="M${x - 1} ${top + 1}l1.4-3h${w - 0.8}l1.4 3z"/>${wins}`;
  };
  // latarnia pod markizą: kołysze się od haka
  const lantern = (x: number, d: number) => `<g transform="translate(${x} 106) scale(1 -1)"><g class="a-sway" style="animation-delay:${d}s"><path d="M0 0v-5" stroke="#2a1c12" stroke-width=".6"/>
    <path class="c-dark o" d="M-3-5h6l-1 1.4h-4z"/><path fill="#f6d27a" d="M-2.4-6.4h4.8v-5.6h-4.8z"/><path d="M0-6.4v-5.6" stroke="#2a1c12" stroke-width=".5"/><path class="c-dark o" d="M-3-12h6l-3 2z"/></g></g>`;
  // talerz malloreddus: sos, prążkowane muszelki z szafranowego ciasta, tarte pecorino
  const plate = (x: number, y: number) => `<ellipse class="c-white o" cx="${x}" cy="${y}" rx="11" ry="3.4"/><ellipse fill="#e6dccb" cx="${x}" cy="${y - 0.2}" rx="7.6" ry="2"/>
    <path fill="#b0402a" d="M${x - 8} ${y}c1-3.4 4-5.6 8-5.6s7 2.2 8 5.6c-2.4 1-5 1.4-8 1.4s-5.6-.4-8-1.4z"/>
    ${([[-5, -1.2, -20], [-1.6, -3.2, 15], [2.4, -1.6, -35], [5.2, -.8, 25], [.4, -.6, 5], [-3, -3.8, 40], [3, -4, -10], [-6, -.4, 60]] as const).map(([dx, dy, r]) => `<g transform="translate(${x + dx} ${y + dy}) rotate(${r})"><ellipse class="c-flame" rx="1.7" ry="1"/><path d="M-.8-.7v1.4M0-.9v1.8M.8-.7v1.4" stroke="#c98d34" stroke-width=".3"/></g>`).join('')}
    ${([[-2, -4.4], [1, -4.8], [4, -3], [-4.4, -2.6], [.2, -2.4]] as const).map(([dx, dy]) => `<rect class="c-white" x="${x + dx}" y="${y + dy}" width=".9" height=".5"/>`).join('')}`;
  const glass = (x: number, y: number) => `<path class="c-white o" opacity=".9" d="M${x - 1.4} ${y}v-5h2.8v5z"/><path fill="#7a1f2b" d="M${x - 1.2} ${y - 0.2}v-2.4h2.4v2.4z"/>`;
  // świeży malloreddu z bliska: muszelka z prążkami
  const shell = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse class="c-cheese o" rx="2.4" ry="1.4"/><path d="M-1.2-1v2M0-1.3v2.6M1.2-1v2" stroke="#b99a4e" stroke-width=".35"/></g>`;
  // ciuliri: okrągły pleciony koszyk w perspektywie, plecionka liniami wewnątrz elipsy
  const cx = 256, cy = 159, rx = 14.4, ry = 3.6;
  const weave = [-3, -2, -1, 0, 1, 2, 3].map((k) => { const y = k * 0.9, h = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)); return `M${(cx - h).toFixed(1)} ${(cy + y).toFixed(1)}h${(2 * h).toFixed(1)}`; }).join('')
    + [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => { const x = k * 3.1, h = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); return `M${(cx + x).toFixed(1)} ${(cy - h).toFixed(1)}v${(2 * h).toFixed(1)}`; }).join('');
  // sznur żarówek: krzywa Béziera z punktem kontrolnym SAG; żarówki wiszą na tej samej krzywej
  const SAG = 116;
  const bulbs = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9, x = 124 + (208 - 124) * t, y = (1 - t) ** 2 * 98 + 2 * t * (1 - t) * SAG + t * t * 104;
    return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}v1" stroke="#2a1c12" stroke-width=".4"/><circle class="c-flame o a-twinkle" style="animation-delay:${-i * 0.37}s" cx="${x.toFixed(1)}" cy="${(y + 2).toFixed(1)}" r="1.3"/>`;
  }).join('');

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: a trattoria at the foot of the Castello walls in Cagliari, with houses on top of the walls and the Elephant Tower with its little marble elephant; two diners at a table with plates of malloreddus in a sausage and saffron ragù with grated pecorino and a carafe of red wine; a cook pressing cubes of dough against a straw ciuliri basket to ridge them, beside a rope of dough, a tray of fresh malloreddus and a dish of saffron threads">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".45"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".7" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a4050" flood-opacity=".18"/></filter>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#7aaecb"/>
  </g><g data-layer="1">
  <path ${S} fill="#9cc2d6" d="M0 22c40-3 80 2 120 0s80-4 120-1 60 3 80 0v178H0z"/>
  <path ${S} fill="#c2d8de" d="M0 40c30-3 70 2 110-1s90-3 130 0 60 3 80 0v160H0z"/>
  ${cloud(60, 22, 1, 0)}${cloud(150, 12, 0.7, -5)}
  <g ${O}>
    ${house(0, 30, 40, '#e4c07a')}${house(30, 38, 48, '#e7a993')}${house(68, 34, 34, '#efe0b8')}${house(102, 46, 44, '#dca868')}${house(148, 56, 50, '#e7a993')}${house(254, 36, 40, '#efe0b8')}${house(290, 30, 50, '#e4c07a')}
  </g>
  </g><g data-layer="2">
  <path ${L} class="c-stone" d="M0 70h320v130H0z"/>
  <path class="c-stone2 o" d="M0 70h320v3.4H0z"/>
  <path d="${[80, 89, 98, 107, 116, 125, 134, 143].map((y) => `M0 ${y}h320`).join('')}${[80, 89, 98, 107, 116, 125, 134, 143].map((y, r) => Array.from({ length: 16 }, (_, i) => `M${i * 21 + (r % 2) * 10} ${y - 9}v9`).join('')).join('')}" stroke="#d8c7a2" stroke-width=".6"/>
  <g ${O}>
    <path class="c-stone2 o" d="M206 152V22h44v130z"/>
    <path class="c-stone2 o" d="M204 22v-8h7v4h6v-4h7v4h6v-4h7v4h6v-4h7v8z"/>
    <path d="${[34, 46, 58, 70, 82, 94, 106, 118, 130, 142].map((y) => `M206 ${y}h44`).join('')}" stroke="#b89b6e" stroke-width=".6"/>
    <path class="c-dark o" d="M216 152v-22c0-6 5-10 12-10s12 4 12 10v22z"/><path d="M219.4 124v28M224 121v31M228 120v32M232 121v31M236.6 124v28M216 132h24M216 140h24M216 147h24" stroke="#8a6e4a" stroke-width=".8"/>
    <path class="c-dark o" d="M226 40h4v7h-4zM226 70h4v7h-4z"/>
    <path class="c-stone3 o" d="M217 104h22l-2.4 3.4h-17.2z"/>
    <g transform="translate(229 104) scale(1.3)"><path d="M6.2-5.6c1 1 1.2 2.4.8 3.6" stroke="#fbf4e4" stroke-width=".7" fill="none"/>
      <path class="c-white o" d="M-3.6 0v-3h1.6v3zM-1.2 0v-3h1.6v3zM2.4 0v-3H4v3zM4.6 0v-3h1.6v3z"/><ellipse class="c-white o" cx="1.2" cy="-5" rx="5.4" ry="3.4"/>
      <circle class="c-white o" cx="-4.6" cy="-6.6" r="2.8"/><path class="c-white o" d="M-6.8-5.6c-1.6 1-2 3-1.6 5.6h1.4c-.2-2.2.2-3.6 1.4-4.4z"/>
      <ellipse class="c-granite o" cx="-3" cy="-6.2" rx="1.6" ry="2.2"/><circle class="c-dark" cx="-5.4" cy="-7.2" r=".4"/><path d="M-6.4-4.8l-1.4 1" stroke="#ddd2c2" stroke-width=".6"/></g>
  </g>
  ${bird(258, 18, 0.8, 0)}${bird(196, 30, 0.7, -1.4)}${bird(272, 34, 0.6, -2.6)}
  </g><g data-layer="3">
  <g ${O}>
    <path class="c-bread o" d="M0 152V84h128v68z"/>
    <path class="c-wood o" d="M30 86h66v9H30z"/><circle class="c-white o" cx="63" cy="90.5" r="3.2"/><path d="M56 88v5M70 88v5M69 88v2" stroke="#fbf4e4" stroke-width=".8"/>
    <path class="c-green2 o" d="M12 112h6v22h-6zM42 112h6v22h-6z"/><path class="c-dark o" opacity=".7" d="M18 112h24v22H18z"/><path d="M30 112v22M18 123h24" stroke="#cdb48a" stroke-width=".8"/>
    <path class="c-roof o" d="M16 136c0-2 2-3 14-3s14 1 14 3v3H16z"/>
    ${[19, 24, 30, 36, 41].map((x, i) => `<circle class="${i % 2 ? 'c-red' : 'c-fire'} o" cx="${x}" cy="${131.6 - (i % 2)}" r="1.8"/>`).join('')}<path class="c-green2 o" d="M17 133c4-2 22-2 26 0z"/>
    <path class="c-dark o" d="M72 152v-36h22v36z"/>${[74.5, 78.5, 82.5, 86.5, 90.5].map((x, i) => `<path d="M${x} 117v34" stroke="${['#b8321f', '#d9b45a', '#fbf4e4'][i % 3]}" stroke-width="1.2" stroke-dasharray="2 1.4"/>`).join('')}
    <path class="c-stone2 o" d="M68 152h30v-2.6H68z"/>
    <path class="c-white o" d="M2 96h124l2 10H0z"/>${Array.from({ length: 8 }, (_, i) => `<path class="c-red" d="M${3 + i * 16} 96h8l1.4 10h-8.6z"/>`).join('')}
    <path class="c-white o" d="M0 106h128v2.6${'c-2.7 2.4-5.3 2.4-8 0'.repeat(16)}z"/>
  </g>
  ${lantern(46, 0)}${lantern(104, -1.4)}
  <path d="M124 98Q166 ${SAG} 208 104" stroke="#2a1c12" stroke-width=".5" fill="none"/>
  ${bulbs}
  </g><g data-layer="4">
  <path ${L} fill="#bba98a" d="M0 150h320v50H0z"/>
  <path d="M0 155h320M0 162h320M0 171h320M0 183h320M0 198h320${Array.from({ length: 19 }, (_, i) => { const xb = -120 + i * 31; return `M${(160 + (xb - 160) * 0.5).toFixed(1)} 150L${xb} 200`; }).join('')}" stroke="#a5946f" stroke-width=".6"/>
  <g ${O} transform="translate(124 152)">${bust('c-water', '', HAIR_SHORT)}</g>
  <g ${O} transform="translate(168 152)">${bust('c-red', '', HAIR_LONG)}<path class="c-white o" d="M-3.2-21.4l3.2 4 3.2-4z"/></g>
  <g transform="translate(168 152)"><path class="c-red o" d="M-5.4-19.6l-2.6-.4-3 12 2.6.8z"/><circle class="c-pork o" cx="-9.6" cy="-7" r="1.6"/>${glass(-9.6, -6.4)}</g>
  <g ${O}>
    <path class="c-white o" d="M96 150h96l8 14H88z"/>
    <path class="c-white o" d="M88 164h112v18H88z"/>
    <path class="c-red" opacity=".85" d="${Array.from({ length: 14 }, (_, i) => Array.from({ length: 3 }, (_, r) => ((i + r) % 2 ? '' : `M${88 + i * 8} ${164 + r * 6}h8v6h-8z`)).join('')).join('')}"/>
    <path class="c-red" opacity=".5" d="${Array.from({ length: 12 }, (_, i) => (i % 2 ? '' : `M${96 + i * 8} 150h8l1.2 3.4h-8.2z M${93.6 + i * 8.6} 157h8.6l1.6 3.6h-8.8z`)).join('')}"/>
    <path class="c-wood o" d="M94 196l1.2-14h2.4l-.6 14zM191 196l-1.2-14h-2.4l.6 14z"/>
    ${plate(124, 158)}${plate(168, 159)}
    <path class="c-white o" opacity=".85" d="M141 157c-.6-4 0-7 2-8.4V144h4v4.6c2 1.4 2.6 4.4 2 8.4z"/><path fill="#7a1f2b" d="M141.8 156.4c-.4-2.6 0-4.6 1.4-5.6h3.6c1.4 1 1.8 3 1.4 5.6z"/>
    ${glass(108, 157)}${glass(184, 157)}
    <ellipse class="c-white o" cx="146" cy="162.6" rx="5" ry="1.6"/><path class="c-cheese o" d="M141.6 162.4c.6-1.6 2.4-2.4 4.4-2.4s3.8.8 4.4 2.4z"/><path class="c-granite2 o" d="M148 161l4-3 .6.8-4 3z"/>
    <path class="c-bread o" d="M190 162c0-2 2-3 5-3s5 1 5 3z"/>
  </g>
  <g transform="translate(124 152)"><g class="a-graze" style="animation-delay:-.6s"><path class="c-water o" d="M4.4-19.6l2.6-.6 4 13-2.4 1z"/><circle class="c-pork o" cx="9.6" cy="-6.6" r="1.6"/>
    <path d="M9.6-6.6l-2.6 7" stroke="#8f969a" stroke-width=".7"/><ellipse class="c-flame" cx="6.8" cy="1" rx="1.2" ry=".7"/></g></g>
  <g ${O} transform="translate(270 152)">${bust('c-green', 'c-white', HAIR_BUN)}</g>
  <g ${O}>
    <path class="c-wood o" d="M222 154h88l6 10H216z"/><path fill="#a9763c" d="M216 164h100v26H216z"/><path d="M216 177h100" stroke="#8a5c2a" stroke-width=".8"/>
    <path class="c-wood o" d="M220 190h4v8h-4zM308 190h4v8h-4z"/>
    <ellipse class="c-wood o" cx="${cx}" cy="${cy}" rx="16" ry="4.4"/><ellipse class="c-straw" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/><path d="${weave}" stroke="#a8843a" stroke-width=".45"/>
    ${shell(250, 158, -10)}${shell(262, 160, 20)}
    <path class="c-white o" opacity=".8" d="M224 160h22l2 3h-26z"/>
    ${([[228, 160.4, -20], [233, 161.4, 10], [238, 160.2, 35], [243, 161.6, -5], [230, 162.2, 50], [240, 162.4, -30]] as const).map(([x, y, r]) => shell(x, y, r)).join('')}
    <path class="c-white o" opacity=".75" d="M276 158h30l2 4.4h-34z"/>
    <path class="c-cheese o" d="M282 159.6h18c1.2 0 1.8.6 1.8 1.4s-.6 1.4-1.8 1.4h-18c-1.2 0-1.8-.6-1.8-1.4s.6-1.4 1.8-1.4z"/>
    ${[276, 278.6].map((x) => `<rect class="c-cheese o" x="${x}" y="159.8" width="2" height="2.2" rx=".4"/>`).join('')}
    <path class="c-granite o" d="M286 157.4l12-3 .4 1.2-12 3z"/><path class="c-wood o" d="M298 154.4l5-1.2.4 1.4-5 1.2z"/>
    <ellipse class="c-white o" cx="308" cy="160.6" rx="4.4" ry="1.4"/>${[[306, 160], [307.6, 160.8], [309.4, 160.2], [308.4, 159.6]].map(([x, y]) => `<path d="M${x} ${y}l1.4.6" stroke="#b8321f" stroke-width=".5"/>`).join('')}
  </g>
  <g transform="translate(270 152)"><g class="a-graze" style="animation-duration:1.2s">
    <path class="c-green o" d="M-5.6-19.4l-2.6-.2-6 25.4 2.6.6z"/><circle class="c-pork o" cx="-13" cy="5.6" r="1.8"/></g></g>
  <g transform="translate(270 152)"><path class="c-green o" d="M5.4-19.6l2.6-.4 6 24.6-2.6.6z"/><circle class="c-pork o" cx="12.8" cy="5" r="1.8"/></g>
  <g ${O} transform="translate(46 192)"><path class="c-dark o" d="M-6 0c-1-5 0-9 3-11l-1-4 2 1.4c1-.4 2-.4 3 0l2-1.4-1 4c3 2 4 6 3 11z"/></g>
  <g transform="translate(51 191)"><g class="a-sway" style="animation-duration:2.6s"><path class="c-dark o" d="M0 0c3-2 5-6 4-11l1.4-.2c1.4 5-.6 9.6-4 12z"/></g></g>
  </g>
  </g></svg>`;
}
