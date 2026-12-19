// Scena dużej karty dla miejsca Gavoi (regions/flat, tag gavoi w cities/cagliari.ts): szałas pasterza w Barbagii
// di Ollolai, przed południem. Ten sam papierowy styl co scenePastori (./pastori.ts) i sceneCabras (./cabras.ts): pole
// 320 × 200, warstwy papieru z cieniem (fm-lay), przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam,
// gdzie paleta je ma. Wprost wpisane są kolory, których w palecie nie ma: pasy nieba, słońce, góry i wzgórza w błękitnej
// mgle, daleka wieś i dalekie dęby, pasy pastwiska, żar paleniska, ciemnobrązowa skórka najstarszych serów (RIND_OLD),
// a także drobne kreski (żerdzie dachu, słoje drewna, kwiat na serze) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): owce skubią trawę (a-graze na samej głowie),
// dęby chwieją się (a-sway), z wierzchołka szałasu idzie dym (a-smoke, jak na winiecie), chmury dryfują (a-ripple), krąży ptak (a-bob), w drzwiach
// żarzy się palenisko (a-glow, a-ember). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie z własnym
// transform, zawsze w środku grupy z przesunięciem.
// Treść jak w tagu gavoi: szałas pasterza (pinnetta: okrągły mur z kamienia pod stożkiem z żerdzi i gałęzi, jak na planszy
// Cagliari, buildBarbagia), owce rasy sarda (wzorzec ASSONAPA: skóra bez wełny różowawobiała, uszy poziomo lub lekko
// opadające, rogi to wada; owce na winiecie mapy mają ciemne głowy, tu zostają jasne) i półki z kręgami fiore sardo
// (boki wypukłe „a schiena di mulo”, skórka od żółtej po ciemnobrązową: młode u góry, najstarsze na dole); obok drewniana
// forma i świeży krąg z kwiatem odciśniętym przez rzeźbione dno formy (fakt „The name”).

/** Owca rasy sarda głową w prawo, nogi w (0, 0): biała wełna, jasny pysk bez wełny, uszy na boki; głowa skubie trawę. */
const SHEEP_LEGS = 'M-7.6-6h1.5v6h-1.5zM-3.8-6h1.5v6h-1.5zM4.2-6h1.5v6h-1.5zM7.4-6h1.5v6h-1.5z';
const SHEEP_BODY = 'M-10-8.5c-1.6-3.4.6-7 4-7 1.6-2 5.4-2.4 7.2-.6 2.4-1.2 5.8 0 6.4 2.8 2.6.8 3 4 1.2 5.8-.6 2.2-3 3.4-5.2 2.6-2 1.4-5.6 1.4-7.4 0-2.6.8-5.6-.6-6.2-3.6z';
const SHEEP_HEAD = '<path class="c-stone o" d="M8.4-13.6c2-2.2 5.8-2.6 7.8-.6l2.8 4.2c.8 1.4-.2 2.8-1.8 2.4l-3.8-1.2c-2 0-3.8-1.2-5-2.8z"/><path class="c-stone o" d="M11.6-13.2l-3.8 2.2.6 1.2 3.6-1.6z"/><circle class="c-dark" cx="14.6" cy="-11.8" r=".55"/>';

/** Krąg fiore sardo z boku: wypukłe boki („schiena di mulo”), podstawa w (0, 0), szerokość 10. */
const WHEEL = 'M-5-.8c-.7-1.5-.7-3.3 0-4.8 1.6-.9 8.4-.9 10 0 .7 1.5.7 3.3 0 4.8-1.6.9-8.4.9-10 0z';
/** Ciemnobrązowa skórka najstarszych kręgów; w palecie c-* takiego koloru nie ma (c-stone3 to kamienie muru). */
const RIND_OLD = '#94643a';

export function sceneGavoi(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const sheep = (x: number, y: number, s: number, f: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})">
    <g ${O}><path class="c-stone3 o" d="${SHEEP_LEGS}"/><path class="c-sheep o" d="${SHEEP_BODY}"/></g><g class="a-graze" style="animation-delay:${d}s">${SHEEP_HEAD}</g></g>`;
  // dąb (leccio) na pastwisku: pień i ciemna korona, która chwieje się od podstawy
  const oak = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-1.4 0l.5-9h1.8l.5 9z"/>
    <path class="c-green2 o a-sway" style="animation-delay:${d}s" d="M-12-8c-4-6 0-13 6-12 2-6 12-6 14 0 6-1 9 6 6 11-3 4-23 5-26 1z"/></g>`;
  // dalekie dęby na zboczach: bez ruchu
  const far = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#4f6a45" d="M-6-2c-2-4 1-7 4-6 1-3 6-3 7 0 3 0 4 4 2 6-2 2-11 2-13 0z"/></g>`;
  const wheel = (x: number, y: number, c: string) => `<g transform="translate(${x} ${y})"><path ${c.startsWith('#') ? `fill="${c}"` : `class="${c} o"`} d="${WHEEL}"/><ellipse class="c-white" opacity=".35" cx="0" cy="-5.5" rx="4.4" ry=".8"/></g>`;
  const cloud = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-ripple" style="animation-delay:${d}s;animation-duration:9s">
    <path fill="#a9c3cf" transform="translate(.8 1)" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/><path class="c-white" d="M-20 0c0-4 4-6 8-5 2-5 9-6 13-2 3-3 9-2 10 2 4-1 9 2 9 5z"/></g></g>`;
  const puff = (d: number) => `<circle class="c-granite a-smoke" style="animation-delay:${d}s" cx="92" cy="76" r="3.2"/>`;
  // mur szałasu z kamieni: rzędy nieregularnych kamieni na zmianę w trzech odcieniach, w obrysie bębna
  const stones = [141, 147, 153, 159, 165].map((y, r) => {
    const out: string[] = [];
    for (let x = 59 + (r % 2) * 3, i = 0; x < 124; i++) {
      const w = 5 + ((i * 7 + r * 3) % 4);
      if (x + w > 125) break;
      if (!(x + w > 83 && x < 101 && y > 139)) out.push(`<rect class="${['c-granite', 'c-stone3', 'c-granite2'][(i + r) % 3]} o" x="${x}" y="${y - 2.4}" width="${w - 0.8}" height="4.4" rx="1.6"/>`);
      x += w;
    }
    return out.join('');
  }).join('');
  // świeży krąg postawiony na boku: pełna twarz z kwiatem odciśniętym przez rzeźbione dno formy
  const petals = [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-3" rx="1.1" ry="2.6" transform="rotate(${a})"/>`).join('');

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: a shepherd's round stone hut with a cone roof in the hills of Barbagia near Gavoi, white Sarda sheep grazing, and a shepherd with wheels of Fiore Sardo on wooden shelves, beside a wooden mould and a fresh cheese marked with a flower">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".45"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".6" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a4050" flood-opacity=".18"/></filter>
    <radialGradient id="fm-sun-${u}"><stop offset="0" stop-color="#fffbe6" stop-opacity=".95"/><stop offset=".35" stop-color="#fff1c0" stop-opacity=".45"/><stop offset="1" stop-color="#fff1c0" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#78a9c6"/>
  <path ${S} fill="#8fb9d0" d="M0 24c40-3 80 2 120 0s80-4 120-1 60 3 80 0v177H0z"/>
  <path ${S} fill="#a8c8d7" d="M0 42c30-3 70 2 110-1s90-3 130 0 60 3 80 0v159H0z"/>
  <path ${S} fill="#c2d7dc" d="M0 58c40-2 80 2 120 0s80-3 120 0 60 2 80-1v143H0z"/>
  <path ${S} fill="#dbe4da" d="M0 70c40-2 80 1 120 0s80-2 120 0 60 1 80 0v130H0z"/>
  <circle class="a-glow" cx="58" cy="26" r="44" fill="url(#fm-sun-${u})"/><circle cx="58" cy="26" r="10" fill="#fff6d6"/>
  ${cloud(150, 30, 1, 0)}${cloud(250, 46, 0.8, -3)}${cloud(104, 56, 0.6, -6)}
  <g transform="translate(206 40)"><g class="a-bob" style="animation-delay:-1.2s"><path class="l" d="M-6 0q3-3.4 6 0 3-3.4 6 0"/></g></g>
  </g><g data-layer="1">
  <path ${L} fill="#a7b8c6" d="M0 86C14 78 28 70 44 70S70 76 86 72 112 58 128 58 150 66 168 64 194 54 212 52 240 60 258 62 290 56 320 62V200H0z"/>
  <path ${L} fill="#8ea3b3" d="M0 98C20 92 40 86 60 88S96 96 116 92 150 80 172 82 206 92 226 90 262 82 282 84 314 92 320 92V200H0z"/>
  <path ${L} fill="#7f9a6c" d="M0 108C30 102 60 98 90 102S140 110 170 106 220 96 250 98 300 106 320 104V200H0z"/>
  ${([[14, 106], [34, 103], [104, 106], [124, 109], [150, 108], [196, 102], [214, 100], [300, 106], [312, 105]] as const).map(([x, y]) => far(x, y, 0.8)).join('')}
  <g fill="#e2d6bc"><path d="M232 102v-5h7v5zM240 102v-7h8v7zM250 102v-4h6v4zM262 102v-6h7v6zM270 102v-4h8v4z"/><path d="M256 102V87h4v15z"/></g>
  <g fill="#b47258"><path d="M231 97l4.5-3 4.5 3zM239 95l5-3 5 3zM249 98l4-2.4 4 2.4zM261 96l4.5-3 4.5 3zM269 98l5-2.6 5 2.6zM255.4 87l2.6-3.4 2.6 3.4z"/></g>
  <path fill="#6e7f62" d="M243.4 102v-3h2v3zM265 102v-2.6h1.6v2.6zM257.4 92h1.2v1.6h-1.2z"/>
  </g><g data-layer="2">
  <path ${L} fill="#b2b57c" d="M0 118C40 112 80 114 120 116S200 110 240 112 300 116 320 114V200H0z"/>
  ${sheep(268, 118, 0.3, 1, -0.4)}${sheep(286, 120, 0.28, -1, -2.2)}${sheep(214, 117, 0.3, 1, -3.6)}
  <path ${L} fill="#9ca566" d="M0 132C40 126 90 128 140 130S230 124 270 126 320 128 320 128V200H0z"/>
  <g ${O}><path class="c-granite2 o" d="M134 141c40-3 100-6 186-8v-6c-90 2-146 5-186 8z"/>
    ${[136, 146, 156, 166, 176, 186, 196, 206, 216, 226, 236, 246, 256, 266, 276, 286, 296, 306, 316].map((x, i) => `<rect class="${i % 3 ? 'c-granite' : 'c-stone3'} o" x="${x}" y="${134.6 - (x - 134) * 0.035 - (i % 2) * 0.8}" width="${8.6 - (i % 3)}" height="4" rx="1.6"/>`).join('')}</g>
  ${sheep(152, 128, 0.5, 1, 0)}${sheep(178, 124, 0.45, -1, -1.7)}${sheep(198, 131, 0.55, 1, -3.1)}${sheep(286, 128, 0.5, -1, -2.4)}${sheep(308, 133, 0.55, -1, -0.9)}
  ${oak(238, 126, 0.9, -0.7)}
  </g><g data-layer="3">
  <path ${L} fill="#8b9a58" d="M0 156C50 150 100 152 150 154S250 148 320 152V200H0z"/>
  <g ${O}><path class="c-granite o" d="M138 152c-2-10 3-18 11-19 6-4 15-2 18 5 6 2 8 9 6 14z"/><path class="c-granite2 o" d="M146 142c1.6-2.4 4.6-2.4 5.4 0s-1.6 4-3.2 4-3-1.6-2.2-4zM160 140c1.4-1.4 3.6-.8 3.6 1s-2.2 3-3.6 2.2zM164 148c.8-.8 2.2-.6 2.2.6s-1.4 1.6-2.2.8z"/></g>
  ${oak(304, 152, 1.4, -2)}
  <ellipse ${O} class="c-stone2" cx="104" cy="174" rx="58" ry="7"/>
  <g ${O}>
    <path class="c-stone2 o" d="M58 168v-30c0-3 15-5 34-5s34 2 34 5v30c-8 2-20 3-34 3s-26-1-34-3z"/>${stones}
    <path class="c-dark o" d="M85 168v-21c0-4 3-6.4 7-6.4s7 2.4 7 6.4v21z"/><path class="c-granite o" d="M81.4 138.4h21.2v3.6H81.4z"/>
    <path class="c-straw o" d="M51 141L92 84l41 57c-10 3-24 4.4-41 4.4S61 144 51 141z"/>
    <path d="M92 86L62 142M92 86L74 144M92 86L86 145M92 86L98 145M92 86L110 144M92 86L122 142" stroke="#a8843a" stroke-width=".9"/>
    <path d="M70 122c8 2.4 26 3 42 0M62 133c12 3 38 3.6 60 0" stroke="#8f6d2c" stroke-width=".7" fill="none"/>
    <path d="M87 77l5 9M97 77l-5 9M92 75v11" stroke="#6e4a1e" stroke-width="1.7" stroke-linecap="round"/>
  </g>
  <ellipse class="a-glow" cx="92" cy="166" rx="5.4" ry="2.6" fill="#f2a03c"/>
  ${([[89, 166.6], [92.4, 167.2], [95, 166.4]] as const).map(([x, y], i) => `<circle class="a-ember" style="animation-delay:${-i * 0.4}s" cx="${x}" cy="${y}" r=".9" fill="#f2892c"/>`).join('')}
  ${puff(0)}${puff(-1.2)}${puff(-2.4)}
  <g ${O}>
    <path class="c-wood o" d="M167 173l.6-52h2.4l.6 52zM235 173l.6-52h2.4l.6 52z"/>
    <path class="c-wood o" d="M163 136h79v2.2h-79zM163 150h79v2.2h-79zM163 164h79v2.2h-79z"/>
    <path class="c-straw o" d="M158 123c12-7 30-11 45-11s30 4 42 11v3.4H158z"/><path d="M168 119l-4 6M186 114l-2 10M204 112v12M222 114l2 10M238 119l4 6" stroke="#a8843a" stroke-width=".8"/>
    ${[173, 185, 197, 209, 221, 233].map((x) => wheel(x, 136, 'c-cheese')).join('')}
    ${[173, 185, 197, 209, 221, 233].map((x, i) => wheel(x, 150, i === 4 ? 'c-cheese' : 'c-straw')).join('')}
    ${[173, 185, 197, 209, 221, 233].map((x, i) => wheel(x, 164, i === 1 ? 'c-straw' : RIND_OLD)).join('')}
  </g>
  <g ${O} transform="translate(256 178)">
    <path class="c-dark o" d="M-5 0l1-17h8l1 17h-3l-2-13-2 13z"/><path class="c-dark o" d="M-6.4-16l.8-15c1-2.6 9.2-2.6 10.2 0l.8 15z"/>
    <path class="c-white" d="M-2.6-31.6l2.6 4.4 2.6-4.4z"/>
    <path class="c-white o" d="M-1.8-31.4l3.2 1-5 8.8-3-1.2z"/>
    ${wheel(-11, -19.6, 'c-straw')}<circle class="c-pork o" cx="-16" cy="-22.6" r="1.5"/><circle class="c-pork o" cx="-5.6" cy="-22.4" r="1.5"/>
    <circle class="c-pork o" cy="-35" r="4"/><path class="c-dark o" d="M-3-33c1 4 5 4 6 0z"/><path class="c-dark o" d="M-4.4-37c0-5 8.8-5 8.8 0 2-2 5-4 6.6 0l-3 2z"/>
  </g>
  <g ${O}>
    <path class="c-wood o" d="M124 172h44v3h-44zM127 175h2.4v9H127zM161 175h2.4v9H161z"/>
    <path class="c-wood o" d="M129 172v-8c0-1.2 3-2 7-2s7 .8 7 2v8c0 1.2-3 2-7 2s-7-.8-7-2z"/><ellipse class="c-dark" cx="136" cy="164" rx="6.2" ry="1.6"/>
    <path d="M131.6 166v7M135 166.4v7.4M138.6 166.4v7.4M141.6 166v7" stroke="#6e4a1e" stroke-width=".5"/>
    <g transform="translate(154 165)"><circle class="c-stone o" r="7.2"/><circle class="c-sheep o" r="6"/><g fill="none" stroke="#b9a77a" stroke-width=".55">${petals}<circle r="1"/></g></g>
    <path class="c-wood o" d="M105 184l-1.2-9h13.4l-1.2 9z"/><path d="M104.4 177.6h12.2M105 181.4h11" stroke="#2a1c12" stroke-width=".6"/><ellipse class="c-white" cx="110.5" cy="175" rx="6.6" ry="1.4"/>
  </g>
  <g transform="translate(14 182)"><path class="c-wood o" d="M-2 0c2-12 2-30-2-46h8c-2 16-1 32 2 46zM2-30l10-12 2 2-9 12z"/></g>
  <g class="a-sway" style="animation-delay:-1s"><path class="c-green2 o" d="M-4 128c-8-8-4-22 8-22 2-12 20-16 30-6 12-4 22 6 18 18 8 6 4 18-6 18-4 6-18 8-26 2-10 4-24 0-24-10z"/>
    <path class="c-green o" opacity=".55" d="M6 112c2-6 10-8 14-4 4-4 12-2 12 4-4 2-10 2-14 1-4 1-9 1-12-1z"/></g>
  </g><g data-layer="4">
  <path ${L} class="c-green" d="M0 188C60 184 120 186 180 187S280 184 320 186V200H0z"/>
  ${sheep(40, 187, 1.25, 1, -0.5)}${sheep(214, 187, 1.3, -1, -2.6)}${sheep(296, 186, 1.1, -1, -4)}
  <path d="M70 192l1-4 1 4M76 191l1-3 1 3M150 194l1-4 1 4M156 193l1-3 1 3M250 193l1-4 1 4M266 192l1-3 1 3" stroke="#55632a" stroke-width=".9" fill="none"/>
  ${([[84, 190], [96, 193], [176, 191], [244, 190]] as const).map(([x, y]) => `<path d="M${x} ${y}v-6" stroke="#55632a" stroke-width=".7"/><circle class="c-white" cx="${x}" cy="${y - 6.4}" r="1.1"/><circle class="c-white" cx="${x + 1.2}" cy="${y - 4.6}" r=".9"/>`).join('')}
  </g>
  </g></svg>`;
}
