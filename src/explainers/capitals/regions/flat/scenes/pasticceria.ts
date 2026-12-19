// Scena dużej karty dla miejsca Pasticceria (regions/flat, tag pasticceria w cities/cagliari.ts): cukiernia w Cagliari
// przed Wielkanocą, pardulas prosto z pieca. Ten sam papierowy styl co pozostałe sceny (../art.ts, ./cabras.ts i dalsze):
// pole 320 × 200, przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam, gdzie paleta je ma. Wprost wpisane
// są kolory, których w palecie nie ma: ściana i kafle, cegła pieca, szkło witryny, niebo i dom za oknem, przyrumienione
// plamy na nadzieniu, płomienie i węgle, światło lampy, a także drobne kreski (fugi, cegły, ramy) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): ogień w piecu (a-flame*, a-glow, a-ember),
// para nad blachą prosto z pieca (a-smoke), lampa kołysze się (a-sway w grupie odwróconej, oś u góry), ręce cukierniczki
// zaciskają brzeg pardula (a-graze), palma za oknem chwieje się (a-sway), za oknem przelatuje ptak
// (a-bob). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie z własnym transform.
// Treść jak w tagu pasticceria: cukiernia z blachami pardulas (małe babeczki z nadzieniem z ricotty albo sera, na
// Wielkanoc): krążek ciasta z brzegiem zaciśniętym w ząbki wokół nadzienia, które w wersji z Campidano rośnie wysoko
// i jest żółte od szafranu (fakt „Campidano style”); na stole surowe pardulas z bladym nadzieniem i misa ricotty;
// w witrynie blachy upieczonych, na ladzie cytryny i pomarańcza (fakt „Sweet or savoury”: aromat skórki cytrusów),
// miseczka nitek szafranu i koszyczek jajek na Wielkanoc (bez kwiatów krokusa: kwitnie jesienią, a pardulas są na Wielkanoc); na ścianie plecione koszyki
// z asfodelu (sardyńskie, z wzorem), na podłodze skrzynka ricotty w plecionych fiscelle.

/** Postać za stołem, twarzą do widza, środek talii w (0, 0), ramiona na y = −21: tułów (klasa), fartuch, głowa, nakrycie (ścieżka). */
const bust = (body: string, apron: string, head: string) => `<path class="${body} o" d="M-8 14l.8-35c1.2-3.4 12.4-3.4 13.6 0l.8 35z"/><path class="${apron} o" d="M-5.6 14v-26h11.2v26z"/>
  <circle class="c-pork o" cx="0" cy="-27.6" r="5.8"/>${head}`;
const CAP = '<path class="c-dark o" d="M-5.8-28c-.4-5 2.4-8 5.8-8s6.2 3 5.8 8c-1.4-2-3.4-3-5.8-3s-4.4 1-5.8 3z"/><path class="c-white o" d="M-6.4-31.4c0-4.4 2.8-6.8 6.4-6.8s6.4 2.4 6.4 6.8z"/>';

/** brzeg pardula: krążek ciasta zaciśnięty w ząbki (gwiazda wokół elipsy), środek w (0, 0), widok z ukosa */
const RIM = (() => {
  const p = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8, r = i % 2 ? 5.6 : 7.2; return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a) * 0.42).toFixed(2)}`; });
  return `M${p.join('L')}z`;
})();

export function scenePasticceria(u: string): string {
  const O = `filter="url(#fm-obj-${u})"`;
  /** pardula: `baked` – złoty, nadzienie wyrośnięte i żółte od szafranu; inaczej surowy, blade nadzienie */
  const pardula = (x: number, y: number, s: number, baked: boolean, spot = 0) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path class="${baked ? 'c-bread' : 'c-stone'} o" d="M-6 0v1.8c0 1.4 2.7 2.4 6 2.4s6-1 6-2.4V0z"/><path class="${baked ? 'c-bread' : 'c-stone'} o" d="${RIM}"/>
    ${baked ? `<path class="c-flame o" d="M-4.6-.2c.2-2.6 2-4 4.6-4s4.4 1.4 4.6 4c-1.2.8-2.8 1.2-4.6 1.2s-3.4-.4-4.6-1.2z"/><ellipse fill="#d39a3e" cx="${-1 + spot}" cy="-2.6" rx="1.6" ry=".7"/><ellipse fill="#e2ac4c" cx="${1.6 - spot}" cy="-1.4" rx="1.1" ry=".5"/>`
      : `<ellipse class="c-cheese o" cx="0" cy="-.6" rx="4.4" ry="1.7"/>`}</g>`;
  const lamp = (x: number, d: number) => `<g transform="translate(${x} 8) scale(1 -1)"><g class="a-sway" style="animation-delay:${d}s"><path d="M0 0v-22" stroke="#2a1c12" stroke-width=".7"/>
    <path class="c-white o" d="M-7-30c0-5 3-8 7-8s7 3 7 8z"/><ellipse fill="#fff2c4" cx="0" cy="-30" rx="3" ry="1"/></g></g>`;
  const ember = (x: number, y: number, i: number) => `<circle class="a-ember" style="animation-delay:${-i * 0.35}s" cx="${x}" cy="${y}" r="1.1" fill="#f2892c"/>`;
  const puff = (x: number, y: number, d: number) => `<circle class="c-white a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="2" opacity=".85"/>`;
  // blacha z rzędami pardulas (w witrynie, w perspektywie: tylny rząd mniejszy)
  const tray = (x: number, y: number, w: number) => {
    const n = Math.floor(w / 15);
    return `<path class="c-granite2 o" d="M${x} ${y}h${w}l2 3h-${w + 4}z"/>${[0, 1].map((r) => Array.from({ length: n - r }, (_, i) => pardula(x + 8 + i * 15 + r * 7.5, y - 1 - (1 - r) * 3.4, 0.95 + r * 0.1, true, (i + r) % 2)).join('')).join('')}`;
  };

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: a pastry shop in Cagliari before Easter, a pastry cook pinching the edges of pardulas around their ricotta filling at a table with a bowl of filling, a tray of golden pardulas fresh from the wood-fired oven steaming beside her, and a glass counter full of trays of pardulas under a shop window, with lemons, an orange, a dish of saffron threads and a basket of eggs on top">
  <defs>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".8" stdDeviation=".8" flood-color="#10140a" flood-opacity=".42"/></filter>
    <radialGradient id="fm-glow-${u}"><stop offset="0" stop-color="#f6a442" stop-opacity=".55"/><stop offset="1" stop-color="#f6a442" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#ecdcbc"/>
  <path fill="#e3d1ad" d="M0 108h320v42H0z"/>
  <path d="${Array.from({ length: 41 }, (_, i) => `M${i * 8} 108v42`).join('')}${[116, 124, 132, 140].map((y) => `M0 ${y}h320`).join('')}" stroke="#d2bd94" stroke-width=".6"/>
  <path class="c-water" opacity=".55" d="${Array.from({ length: 20 }, (_, i) => `M${i * 16 + 8} 109l3.4 3.4-3.4 3.4-3.4-3.4z`).join('')}"/>
  </g><g data-layer="1">
  <path class="c-wood o" ${O} d="M0 0h320v9H0z"/>
  <ellipse class="a-glow" cx="54" cy="128" rx="80" ry="60" fill="url(#fm-glow-${u})"/>
  <g ${O}>
    <path fill="#e9eef0" d="M220 106V30h88v76z"/><path fill="#a9cde0" d="M224 102V34h80v68z"/>
    <path fill="#e7a993" d="M262 102V58h42v44z"/><path class="c-roof o" d="M260 60l2-4h42v4z"/>${[270, 284, 296].map((x) => `<path class="c-green2" d="M${x} 66h4v8h-4zM${x} 82h4v8h-4z"/>`).join('')}
  </g>
  <g transform="translate(244 102)"><path class="c-wood o" d="M-1.6 0l.8-36h1.6l.8 36z"/></g>
  <g transform="translate(244 68)"><g class="a-sway" style="animation-delay:-.8s;animation-duration:4s"><path class="c-green2 o" d="M0 0c-6-4-14-4-20 0 6-2 13-1 20 2zM0 0c6-4 14-4 20 0-6-2-13-1-20 2zM0 0c-4-6-12-10-18-8 6 1 12 4 18 10zM0 0c4-6 12-10 18-8-6 1-12 4-18 10zM0 0c-1-6 1-12 4-14-1 5-2 9-2 14z"/></g></g>
  <g transform="translate(232 44) scale(.8)"><g class="a-bob" style="animation-delay:-1s"><path class="l" d="M-5 0q2.5-3 5 0 2.5-3 5 0"/></g></g>
  <g ${O}><path class="c-white o" d="M218 106V28h92v78h-4V32h-84v74z"/><path class="c-white o" d="M262 32h4v74h-4zM222 66h84v3h-84z"/><path class="c-white o" d="M216 106h96v4h-96z"/></g>
  </g><g data-layer="2">
  <g ${O}>
    <path class="c-wood o" d="M8 60h96v3H8z"/>
    ${[[16, 'c-cheese'], [30, 'c-flame'], [44, 'c-white'], [76, 'c-cheese'], [90, 'c-red']].map(([x, c]) => `<path fill="#e9eef0" opacity=".9" d="M${x} 60v-12c0-1.4 1-2 2-2h6c1 0 2 .6 2 2v12z"/><path class="${c}" d="M${Number(x) + 1.2} 59v-7h7.6v7z"/><path class="c-wood o" d="M${Number(x) + 1} 46v-2h8v2z"/>`).join('')}
    <path class="c-roof o" d="M56 60c-2-3-2-7 0-9h10c2 2 2 6 0 9z"/>
  </g>
  </g><g data-layer="3">
  <g ${O}>
    <path fill="#b9654a" d="M6 152V84c0-10 22-18 50-18s50 8 50 18v68z"/>
    <path d="${[92, 100, 108, 116, 124, 132, 140, 148].map((y) => `M6 ${y}h100`).join('')}${[92, 100, 108, 116, 124, 132, 140, 148].map((y, r) => Array.from({ length: 9 }, (_, i) => 6 + i * 12 + (r % 2) * 6).filter((x) => x > 6 && x < 106).map((x) => `M${x} ${y - 8}v8`).join('')).join('')}" stroke="#9c5038" stroke-width=".6"/>
    <path class="c-stone2 o" d="M2 152h108v-5H2z"/>
    <path class="c-dark o" d="M28 147v-26c0-10 12-16 28-16s28 6 28 16v26z"/>
    <path fill="#9c5038" d="M24 147v-26c0-12 14-19 32-19s32 7 32 19v26h-4v-26c0-9-12-15-28-15s-28 6-28 15v26z"/>
  </g>
  <ellipse class="a-glow" cx="58" cy="140" rx="26" ry="10" fill="url(#fm-glow-${u})"/>
  <path class="a-flame" fill="#d9532b" d="M64 146c-2-6 2-11 4-16 1 4 3 5 3 6 1-6 3-11 6-14-1 6 3 9 3 14 1-2 2-3 3-5 2 5 1 11-3 15z"/>
  <path class="a-flame2" fill="#f6c94e" d="M70 146c-1-4 1-7 2.4-9.4 1 2.4 2 3 2 3.6.6-3 1.8-5.4 3.6-6.8-.4 3.4 1.8 5 1.8 7.6.6-1 1.2-1.6 1.2-2.6 1.2 2.6.4 5.6-1.8 7.6z"/>
  ${([[62, 146], [68, 146.4], [74, 145.8], [80, 146.2]] as const).map(([x, y], i) => ember(x, y, i)).join('')}
  <g ${O}><path class="c-granite2 o" d="M30 140h28l1.4 2H28.6z"/>${pardula(36, 139, 0.9, true, 0)}${pardula(50, 139, 0.9, true, 1)}</g>
  <g ${O}>${([[122, 52, 12, 'c-red'], [186, 46, 15, 'c-green2'], [207, 80, 8, 'c-dark']] as const).map(([x, y, r, c]) => `<path d="M${x} ${y - r}v-${30 - r}" stroke="#8a6e4a" stroke-width=".6"/><circle class="c-straw o" cx="${x}" cy="${y}" r="${r}"/>
    <circle fill="none" stroke="#b08a3a" stroke-width=".5" cx="${x}" cy="${y}" r="${r * 0.82}"/><circle fill="none" stroke="#b08a3a" stroke-width=".5" cx="${x}" cy="${y}" r="${r * 0.3}"/>
    <path class="${c}" d="${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, b = a + Math.PI / 8, r1 = r * 0.36, r2 = r * 0.76; return `M${(x + r1 * Math.cos(a)).toFixed(1)} ${(y + r1 * Math.sin(a)).toFixed(1)}L${(x + r2 * Math.cos(b)).toFixed(1)} ${(y + r2 * Math.sin(b)).toFixed(1)}L${(x + r1 * Math.cos(a + Math.PI / 4)).toFixed(1)} ${(y + r1 * Math.sin(a + Math.PI / 4)).toFixed(1)}z`; }).join('')}"/>`).join('')}</g>
  ${lamp(152, 0)}
  </g><g data-layer="4">
  <path fill="#c8b48e" d="M0 150h320v50H0z"/><path d="${Array.from({ length: 21 }, (_, i) => { const xb = -160 + i * 32; return `M${(160 + (xb - 160) * 0.5).toFixed(1)} 150L${xb} 200`; }).join('')}M0 156h320M0 165h320M0 178h320M0 195h320" stroke="#b39f78" stroke-width=".6"/>
  <g ${O} transform="translate(150 151) scale(1.3)">${bust('c-red', 'c-white', CAP)}</g>
  <g ${O}>
    <path class="c-wood o" d="M104 148h96l6 12H98z"/><path fill="#a9763c" d="M98 160h108v30H98z"/><path d="M98 174h108" stroke="#8a5c2a" stroke-width=".8"/>
    <path class="c-wood o" d="M102 190h4v8h-4zM198 190h4v8h-4z"/>
    <path class="c-roof o" d="M104 154c1 4 5 6 11 6s10-2 11-6z"/><ellipse class="c-roof o" cx="115" cy="154" rx="11" ry="2.6"/><ellipse class="c-cheese o" cx="115" cy="153.8" rx="9.4" ry="1.9"/>
    ${[[110, 153.6], [114, 153], [119, 153.8], [116, 154.6]].map(([x, y]) => `<circle class="c-flame" cx="${x}" cy="${y}" r=".6"/>`).join('')}
    <path class="c-granite o" d="M124 151l6-6 .8.8-6 6z"/>
    <path class="c-white o" opacity=".75" d="M128 153h44l2.4 6h-49z"/>
    ${[[134, 157, 1.1], [166, 156.6, 1]].map(([x, y, s]) => `<ellipse class="c-stone o" cx="${x}" cy="${y}" rx="${6.2 * s}" ry="${2.2 * s}"/>`).join('')}
    ${pardula(143, 156, 1.4, false)}${pardula(158, 157, 1.4, false)}
    <path class="c-granite2 o" d="M174 155h28l2.4 3.4h-32.8z"/>${pardula(180, 154, 1.05, true, 0)}${pardula(192, 154, 1.05, true, 1)}${pardula(186, 157, 1.1, true, 1)}${pardula(198, 157.4, 1.05, true, 0)}
  </g>
  <g ${O} transform="translate(44 184)"><path class="c-wood o" d="M-22 0v-12h44V0z"/><path d="M-22-6h44" stroke="#6e4a1e" stroke-width=".6"/>
    ${[-14, -2, 10].map((x) => `<path class="c-straw o" d="M${x - 5} -12l1-6h8l1 6z"/><path d="M${x - 4} -15h8M${x - 4.4} -13.4h8.8" stroke="#a8843a" stroke-width=".4"/><path class="c-sheep o" d="M${x - 4.4} -18c.4-3 2-4.4 4.4-4.4s4 1.4 4.4 4.4z"/>`).join('')}</g>
  ${puff(182, 150, 0)}${puff(190, 150, -1)}${puff(196, 151, -2)}
  <g transform="translate(150 151) scale(1.3)"><g class="a-graze" style="animation-duration:1.3s">
    <path class="c-red o" d="M-5.6-19.4l-2.6-.4-3 23 2.6.4z"/><path class="c-red o" d="M5.6-19.4l2.6-.4.6 23-2.6.2z"/>
    <circle class="c-pork o" cx="-7.6" cy="3.6" r="1.7"/><circle class="c-pork o" cx="6.8" cy="3.6" r="1.7"/></g></g>
  <g ${O}>
    <path fill="#c7dbe0" opacity=".55" d="M214 118h102v-4H214z"/>
    <path class="c-white o" d="M210 120h108v4H210z"/>
    <path fill="#dfecee" opacity=".5" d="M212 124h104v40H212z"/>
    <path class="c-wood o" d="M208 164h112v28H208z"/><path d="M208 172h112M236 164v28M264 164v28M292 164v28" stroke="#6e4a1e" stroke-width=".7"/>
    <path class="c-white o" d="M208 124h3v40h-3zM317 124h3v40h-3zM210 143h108v2H210z"/>
    ${tray(216, 140, 96)}${tray(216, 161, 96)}
    <path d="M214 126l12 14M240 126l6 8" stroke="#fbf4e4" stroke-width="1.2" opacity=".6"/>
    <path class="c-straw o" d="M224 120c0-4 4-6 10-6s10 2 10 6z"/><path d="M226 115c2-6 14-6 16 0" stroke="#a8843a" stroke-width="1" fill="none"/>
    ${[[229, 115.6], [234, 114.6], [239, 115.8], [231.6, 117], [236.6, 117]].map(([x, y]) => `<ellipse class="c-white o" cx="${x}" cy="${y}" rx="2" ry="2.6"/>`).join('')}
    <ellipse class="c-white o" cx="262" cy="119.4" rx="10" ry="2"/><circle class="c-flame o" cx="257" cy="116.4" r="3.4"/><path class="c-flame o" d="M260 115.4l2.4-1 .4 2.4z"/>
    <circle class="c-fire o" cx="265" cy="116" r="3.6"/><path class="c-green2 o" d="M265 112.4c1-1.4 3-1.6 4-1-1 .8-2.4 1.2-4 1z"/><path class="c-flame o" d="M267.6 119a3 3 0 0 1 6 0z"/><path class="c-white" d="M268.4 119a2.2 2.2 0 0 1 4.4 0z"/>
    <ellipse class="c-white o" cx="284" cy="119" rx="5" ry="1.6"/>${[[281.6, 118.6], [283.4, 119.2], [285.2, 118.4], [286.6, 119]].map(([x, y]) => `<path d="M${x} ${y}l1.4.6" stroke="#b8321f" stroke-width=".5"/>`).join('')}
  </g>
  </g>
  </g></svg>`;
}
