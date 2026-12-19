// Scena dużej karty dla miejsca Salumeria (regions/flat, tag salumeria w cities/catanzaro.ts): sklep z wędlinami na placu
// w Catanzaro w południe, z widokiem na zbocze i Morze Jońskie, B-036 (14 grudnia 2026). Ten sam papierowy styl co
// sceny Sardynii (../art.ts, ./cabras.ts, ./gavoi.ts) i ./osteria.ts: pole 320 × 200, warstwy papieru z cieniem
// (fm-lay), przedmioty z cieniem (fm-obj), kolory klasami c-* z flat.css tam, gdzie paleta je ma. Wprost wpisane są
// kolory, których w palecie nie ma: pasy nieba w południe, słońce, pasy morza, tarasy zbocza, fasada sklepu i domy
// na Lido, bruk, wnętrze sklepu za szybą, a także drobne kreski (sznurki wędlin, spoiny, deski) i cienie.
// Ruch wyłącznie klasami a-* (bez animacji budowania, scena stoi gotowa): soppressate i sznury papryczek kołyszą się
// na drążku (a-swing), sprzedawca kroi (a-graze), pies macha ogonem (a-sway), morze się marszczy (a-ripple), żaglówka
// i mewy kołyszą się (a-bob). Ruchome elementy stoją poza filtrami cienia; a-* nigdy na elemencie z własnym
// transform, zawsze w grupie z przesunięciem.
// Treść z tagu salumeria i opisu dania: sklep z wędlinami na placu, soppressate wiszą na drążku przed sklepem między
// sznurami suszonych papryczek (tekst tagu); soppressata spłaszczona w lekki owal (opis dania i fakt „Pressed”: na
// północy regionu kładzie się je pod ciężarami, stąd płaski kształt, więc na ladzie prasa z desek z kamieniami);
// najlepsze części szynki wieprzowej, mielone, z solą i ostrą czerwoną papryczką, na południu z solą i czarnym pieprzem
// (fakt „The meat”: pokrojona soppressata z drobinami tłuszczu i papryczki na desce, obok miseczki soli, płatków papryczki
// i czarnego pieprzu). Fakt „The label” (ChNP od 1998) nie ma na rysunku czego wskazać. Tło z opisu planszy Catanzaro:
// zbocze schodzi tarasami z oliwkami do Lido nad Morzem Jońskim, po zboczu jeździ czerwony wagonik kolejki, na dole
// rząd pastelowych domów, promenada z palmami i plaża. Umowne: prasa na ladzie (fakt „Pressed” mówi o północy regionu,
// nie o Catanzaro; stoi tu, żeby pokazać, skąd płaski kształt), widok z placu na południe, wygląd sklepu, markiza,
// szyld w kształcie świni, sprzedawca, klientka z koszykiem, pies, żaglówka, mewy, liczba wędlin i papryczek.

/** Soppressata wisząca na sznurku: płaski owal, sznurek oplata ją w poprzek; środek góry w (0, 0), wysokość ~18. */
const SOPP = `<path d="M0 0v2.4" stroke="#6e4a1e" stroke-width=".7"/><ellipse class="c-salame o" cx="0" cy="11" rx="4.6" ry="8.6"/>
  <ellipse fill="#b8574a" cx="-1.4" cy="9" rx="1.2" ry="5" opacity=".7"/><path d="M-4.4 7.4h8.8M-4.6 11.6h9.2M-4 15.8h8" stroke="#f0e2c4" stroke-width=".5"/><path d="M-1.6 2.4h3.2v1.4h-3.2z" fill="#6e4a1e"/>`;
/** Plaster soppressaty: czerwone mięso, białe drobinki tłuszczu i ciemniejsze płatki papryczki. */
const slice = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})"><ellipse class="c-salame o" rx="${r}" ry="${r * 0.42}"/><ellipse fill="#c0564a" rx="${r * 0.82}" ry="${r * 0.32}"/>
  <path d="M${-r * 0.5}-.2h.7M${r * 0.1} .4h.7M${r * 0.4}-.4h.6M${-r * 0.2}-${r * 0.16}h.6" stroke="#f4e7dc" stroke-width=".6"/><path d="M${-r * 0.3} .3h.5M${r * 0.3} .1h.5" stroke="#7a1d14" stroke-width=".6"/></g>`;

export function sceneSalumeria(u: string): string {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`, S = `filter="url(#fm-sky-${u})"`;
  const gull = (x: number, y: number, s: number, d: number) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="a-bob" style="animation-delay:${d}s"><path class="l" d="M-5 0q2.5-3 5 0 2.5-3 5 0"/></g></g>`;
  const olive = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-.8 0l.3-4h1l.3 4z"/><path class="c-olive o" d="M-6-4c-2-3 1-6 4-5 1-2 5-2 6 0 3 0 4 3 2 5-2 1.4-10 1.4-12 0z"/></g>`;
  const palm = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-.6 0q.6-6-.6-12h1.2q1.2 6 .6 12z"/><path class="c-green2 o" d="M0-12c-3-1-6 0-7 2 2-1 5-1 6-1-3 .6-5 2.4-5 4.6 2-2 3.4-3 5-3.4 0 2.4-.6 4-1.2 5.4 2-1.2 2.6-3.6 2.4-5.4 1.8 1.2 3 3 3.6 4.8.6-2.4-.6-4.2-2.4-5.4 2.4 0 4.8.6 6 1.8-1.2-2.4-4.2-3.6-7.8-3z"/></g>`;
  // drążek z wędlinami: na zmianę sznur papryczek i dwie soppressate; każda rzecz kołysze się od haka (a-swing, oś u góry)
  const chilli = (x: number, y: number, d: number) => `<g class="a-swing" style="animation-delay:${d}s"><path class="l" d="M${x} ${y}v26"/>${Array.from({ length: 7 }, (_, k) => `<path class="c-chili o" d="M${x} ${y + 1.4 + k * 3.6}c1.6.4 2 1.6 1 3.4l-1 1.4-1-1.4c-1-1.8-.6-3 1-3.4z"/>`).join('')}</g>`;
  const sopp = (x: number, y: number, d: number) => `<g transform="translate(${x} ${y})"><g class="a-swing" style="animation-delay:${d}s">${SOPP}</g></g>`;
  const rail = [[96, 'c'], [103, 's'], [113, 's'], [121, 'c'], [128, 's'], [138, 's'], [146, 'c']] as const;

  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: noon outside a cured-meat shop on a square in Catanzaro; flattened soppressate hang on a rail under the awning between strings of dried red chilli; on the counter a press of boards and stones flattens more salami beside a sliced soppressata and dishes of salt, chilli flakes and black pepper; a customer with a basket and a hopeful dog; behind, the terraced slope with olive trees and a red funicular car runs down to the Lido and the Ionian Sea">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".45"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".6" dy=".9" stdDeviation=".7" flood-color="#10140a" flood-opacity=".45"/></filter>
    <filter id="fm-sky-${u}" x="-5%" y="-30%" width="110%" height="160%"><feDropShadow dx="0" dy="-.5" stdDeviation="1.2" flood-color="#2a4050" flood-opacity=".18"/></filter>
    <radialGradient id="fm-sun-${u}"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff6d8" stop-opacity=".4"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <g data-layer="0">
  <rect width="320" height="200" fill="#5f9fc6"/>
  <path ${S} fill="#78b1d2" d="M0 20c40-3 80 2 120 0s80-4 120-1 60 3 80 0v180H0z"/>
  <path ${S} fill="#98c4dc" d="M0 38c30-3 70 2 110-1s90-3 130 0 60 3 80 0v162H0z"/>
  <path ${S} fill="#bcd9e3" d="M0 56c40-2 80 2 120 0s80-3 120 0 60 2 80-1v144H0z"/>
  <circle class="a-glow" cx="270" cy="20" r="36" fill="url(#fm-sun-${u})"/><circle cx="270" cy="20" r="7.4" fill="#fffbea"/>
  ${gull(206, 40, 0.9, 0)}${gull(224, 32, 0.7, -1.4)}${gull(300, 52, 0.6, -2.4)}
  </g><g data-layer="1">
  <path ${L} fill="#3f86a6" d="M140 70h180v130H140z"/>
  <path ${L} class="c-water" d="M140 82c40-1 80 1 120 0s40-1 60 0v118H140z"/>
  <path ${L} fill="#79b6c4" d="M140 94c40-1 80 1 120 0s40-1 60 0v106H140z"/>
  <path class="lw a-ripple" d="M168 76h10M232 78h8M290 75h9"/><path class="lw a-ripple" style="animation-delay:-1.6s" d="M156 88h8M206 86h12M268 89h9"/>
  <g transform="translate(250 80) scale(.7)"><g class="a-bob" style="animation-delay:-.8s"><path class="c-wood o" d="M-10 0h20l-4 4H-6z"/><path class="c-white o" d="M-1 0V-18L11-1z"/><path class="c-white o" d="M-2-1l-8-12 8-4z"/></g></g>
  </g><g data-layer="2">
  <path ${L} class="c-sand" d="M140 101c40-2 90-3 180-2v8H140z"/>
  ${[[180, 100.4, 'c-red'], [196, 100, 'c-yellow'], [262, 99.6, 'c-red'], [292, 99.4, 'c-blue']].map(([x, y, c]) => `<path class="${c} o" d="M${+x - 4} ${y}c1-2.4 7-2.4 8 0z"/><path d="M${x} ${y}v2.4" stroke="#2a1c12" stroke-width=".5"/>`).join('')}
  <g ${O}><path class="c-stone2 o" d="M140 106h180v2.6H140z"/>
    ${([[150, 10, '#efe0b8'], [161, 12, '#e7a993'], [174, 9, '#e4c07a'], [184, 11, '#cfe0d6'], [214, 12, '#efe0b8'], [227, 9, '#e7a993'], [237, 12, '#e4c07a'], [272, 10, '#cfe0d6'], [283, 12, '#efe0b8'], [296, 10, '#e7a993'], [307, 13, '#e4c07a']] as const).map(([x, w, f], i) => `<path fill="${f}" d="M${x} 114v-${7 + (i % 3) * 2}h${w}v${7 + (i % 3) * 2}z"/><path class="c-roof o" d="M${x - 0.4} ${114 - 7 - (i % 3) * 2}h${w + 0.8}v1.4h-${w + 0.8}z"/>`).join('')}</g>
  ${[156, 180, 210, 246, 268, 302].map((x) => palm(x, 108.6, 0.62)).join('')}
  </g><g data-layer="3">
  <path ${L} fill="#a5ad6b" d="M140 112c30-1 70 0 110-.6S300 111 320 111v89H140z"/>
  <path ${L} fill="#94a05e" d="M140 117c40-1 80 0 120-.4S300 116 320 116v84H140z"/>
  <path ${L} fill="#839355" d="M140 122c40-.6 80 0 120-.2S300 121 320 121v79H140z"/>
  <path d="M140 116.6c40-1 80 0 120-.4S300 115.6 320 115.6M140 121.6c40-.6 80 0 120-.2S300 120.6 320 120.6" stroke="#cdb48a" stroke-width=".9" fill="none"/>
  ${([[150, 115.4], [168, 115.2], [190, 115.4], [222, 115], [252, 115], [280, 114.8], [306, 114.8], [160, 120.4], [180, 120.2], [206, 120.2], [238, 120], [268, 119.8], [296, 119.8]] as const).map(([x, y], i) => olive(x, y, 0.55 + (i % 3) * 0.06)).join('')}
  <path d="M152 125.6L236 107" stroke="#6b5a48" stroke-width="1.6"/><path d="M152 127.4L236 108.8" stroke="#6b5a48" stroke-width=".6"/>
  <g transform="translate(206 113.6) rotate(-12.4)"><path class="c-red o" d="M-7-6h14l1.6 6H-8.6z"/><path class="c-white o" d="M-5.4-4.6h3.6v2.6h-3.6zM-.6-4.6H3v2.6H-.6z"/><path class="c-dark o" d="M-6 0h2v1.4h-2zM4 0h2v1.4H4z"/></g>
  <path ${L} class="c-stone2" d="M130 124h190v12H130z"/>
  <path class="c-stone o" d="M128 121h192v4H128z"/>
  <path fill="#d6c3a0" d="M130 136h190v16H130z"/>
  <path d="M130 130h190${Array.from({ length: 20 }, (_, i) => `M${130 + i * 10 + (i % 2) * 5} 125v5M${135 + i * 10 - (i % 2) * 5} 130v6`).join('')}" stroke="#b89b6e" stroke-width=".55"/>
  <g ${O}>
    <path fill="#e9d3b3" d="M0 154V46h152v108z"/><path class="c-roof o" d="M-2 48l2-6h152l2 6z"/>
    <path d="M0 66h152" stroke="#d6bb94" stroke-width=".7"/>
    <path class="c-green2 o" d="M18 52h4v12h-4zM40 52h4v12h-4zM96 52h4v12h-4zM118 52h4v12h-4z"/><path class="c-dark o" opacity=".6" d="M22 52h18v12H22zM100 52h18v12h-18z"/>
    <path class="c-dark o" d="M64 70h28v84H64z"/><path class="c-stone2 o" d="M62 154V70h32v84h-2V72H64v82z"/>
    ${[67, 71, 75, 79, 83, 87].map((x, i) => `<path d="M${x + 1} 72v40" stroke="${['#b8321f', '#d9b45a', '#fbf4e4'][i % 3]}" stroke-width="1" stroke-dasharray="1.6 1.2"/>`).join('')}
    <path fill="#5a4a3c" d="M8 100h48v40H8z"/><path class="c-wood o" d="M6 98h52v2.4H6zM6 140h52v3H6z"/>
    ${[14, 22, 30, 38, 46].map((x, i) => `<path d="M${x} 100v4" stroke="#3a2c20" stroke-width=".6"/><ellipse fill="${i % 2 ? '#7a3329' : '#8e3b2e'}" cx="${x}" cy="${110 + (i % 2) * 2}" rx="2.6" ry="6"/>`).join('')}
    <path fill="#efe1c6" opacity=".7" d="M10 136h44v4H10z"/><path d="M14 132c4-2 8-2 12 0M30 133c4-2 8-2 12 0" stroke="#c9a253" stroke-width=".6" fill="none"/>
    <path fill="#fbf4e4" opacity=".22" d="M12 100l14 0-18 30v-12z"/>
  </g>
  <g ${O}>
    <path class="c-cork o" d="M-2 76h156l4 12H-6z"/>
    <path class="c-cork o" d="M-6 88h164v3${'c-2.73 2.6-5.47 2.6-8.2 0'.repeat(20)}z"/>
    <path d="M-6 88h164" stroke="#8e3c1e" stroke-width=".8"/>
    <path class="c-wood o" d="M152 60h14v1.6h-14z"/><path d="M156 61.6v3M163 61.6v3" stroke="#2a1c12" stroke-width=".5"/>
  </g>
  <g transform="translate(159.6 64.6)"><g class="a-swing" style="animation-duration:3.6s"><path class="c-pig o" d="M-6 1c0-3 3-4 6-4 2 0 3 .4 4 1.2L6.2-3l.6 3c.8.8 1.2 1.8 1.2 3 0 3-3 4.6-7 4.6S-6 6-6 3z"/><path class="c-pig o" d="M-6.2 1.4l-1.6-.4v2l1.6-.2z"/>
    <path class="c-dark o" d="M-3.6 7h1.2v2h-1.2zM2.4 7h1.2v2H2.4z"/><circle class="c-dark" cx="4.4" cy="0" r=".5"/></g></g>
  <path class="c-dark o" d="M92 92h58v1.6H92z"/><path d="M92 92v-4M150 92v-4" stroke="#2a1c12" stroke-width=".9"/>
  ${rail.map(([x, k], i) => (k === 'c' ? chilli(x, 93.6, -i * 0.45) : sopp(x, 93.6, -i * 0.45))).join('')}
  </g><g data-layer="4">
  <path ${L} fill="#d6c3a0" d="M0 152h320v48H0z"/>
  <path d="M0 158h320M0 166h320M0 176h320M0 189h320${Array.from({ length: 19 }, (_, i) => { const xb = -120 + i * 31; return `M${(160 + (xb - 160) * 0.5).toFixed(1)} 152L${xb} 200`; }).join('')}" stroke="#c2ad86" stroke-width=".6"/>
  <g ${O} transform="translate(80 152)"><path class="c-white o" d="M-8 0l.8-21c1.2-3.4 12.4-3.4 13.6 0l.8 21z"/><path class="c-stone2 o" d="M-7-14l1-6c1-2 3-2.4 5-2.4v8.4z"/><path class="c-stone2 o" d="M7-14l-1-6c-1-2-3-2.4-5-2.4v8.4z"/>
    <path class="c-white o" d="M-5.4 0v-16h10.8v16z"/><circle class="c-pork o" cy="-27.6" r="5.8"/><path class="c-dark o" d="M-5.8-28.4c-.6-5 2-8 5.8-8s6.4 3 5.8 8c-1.2-2.4-3.2-3.4-5.8-3.4s-4.6 1-5.8 3.4z"/>
    <path class="c-dark o" d="M-3.4-23.4c2 1.2 4.8 1.2 6.8 0l-.2 1c-2 1.2-4.4 1.2-6.4 0z"/></g>
  <g transform="translate(80 152)"><path class="c-stone2 o" d="M-5.6-19.6l-2.6-.2-3 12.4 2.6.6z"/><circle class="c-pork o" cx="-10" cy="-6.8" r="1.7"/></g>
  <g ${O}>
    <path class="c-wood o" d="M10 150h122l4 6H6z"/><path fill="#a9763c" d="M6 156h130v14H6z"/><path d="M6 163h130" stroke="#8a5c2a" stroke-width=".8"/>
    <path class="c-wood o" d="M10 170h3.4v20H10zM129 170h3.4v20H129z"/>
    <path class="c-wood o" d="M22 151h40v2.6H22z"/>
    ${[27.4, 41.4, 55.4].map((x) => `<ellipse class="c-salame o" cx="${x}" cy="149.6" rx="6.6" ry="2.2"/><path d="M${x - 2} 148v3M${x + 2} 148v3" stroke="#f0e2c4" stroke-width=".45"/>`).join('')}
    <path class="c-wood o" d="M20 145h44v2.8H20z"/>
    <ellipse class="c-stone3 o" cx="30" cy="141.6" rx="7" ry="4"/><ellipse class="c-granite2 o" cx="44" cy="142" rx="6" ry="3.4"/><ellipse class="c-stone3 o" cx="56" cy="142.4" rx="5" ry="3"/><ellipse class="c-granite2 o" cx="37" cy="136.8" rx="4.6" ry="2.8"/>
    <path fill="#b88b52" d="M88 151h30v2.4H88z"/><path class="c-bread o" d="M88 148.6h30v2.6H88z"/>
    <path class="c-salame o" d="M108 146c0-1.8 1.6-2.6 4-2.6h4.4c1.6 0 2.4 1 2.4 2.6s-.8 2.6-2.4 2.6H112c-2.4 0-4-.8-4-2.6z"/><ellipse fill="#c0564a" cx="108.4" cy="146" rx="1.2" ry="2.4"/>
    ${slice(92.6, 147.6, 3.4)}${slice(99.4, 147.4, 3.4)}${slice(95.8, 145.2, 3.2)}${slice(103, 145.4, 3.2)}
    <path class="c-granite o" d="M86 146.6l-10 2.4-.4-1.4 10-2.2z"/>
    <ellipse class="c-white o" cx="20" cy="149.6" rx="4.6" ry="1.6"/><path class="c-white o" d="M16 149c.6-1.4 2.2-2 4-2s3.4.6 4 2z"/>
    <ellipse class="c-white o" cx="68.4" cy="150.4" rx="4" ry="1.4"/><path class="c-chili o" d="M65 149.8c.6-1.4 2-1.8 3.4-1.8s2.8.4 3.4 1.8z"/>
    <ellipse class="c-white o" cx="126" cy="150.4" rx="4" ry="1.4"/><path class="c-dark o" d="M122.6 149.8c.6-1.4 2-1.8 3.4-1.8s2.8.4 3.4 1.8z"/>
    ${[[64.6, 149], [66.8, 148.4], [69.4, 148.6], [71, 149.2]].map(([x, y]) => `<rect fill="#7a1d14" x="${x}" y="${y}" width=".8" height=".6"/>`).join('')}
  </g>
  <g transform="translate(80 152)"><g class="a-graze" style="animation-duration:2s"><path class="c-stone2 o" d="M5.4-19.6l2.6-.4 8 12.6-2.2 1.4z"/><circle class="c-pork o" cx="15.4" cy="-6.8" r="1.7"/>
    <path class="c-granite o" d="M14-6l10 1.4-.2 1.4-10-1z"/><path class="c-wood o" d="M10.6-7.2l4 .6-.2 1.4-4-.6z"/></g></g>
  <g ${O} transform="translate(226 190)">
    <path class="c-dark o" d="M-4 0l.6-12h2.8L-.4 0zM1 0l.6-12h2.8L3.6 0z"/>
    <path class="c-water o" d="M-9 -9l3-20c1-3 11-3 12 0l3 20z"/><path class="c-water o" d="M-6-30c.6-4 11.4-4 12 0l1 6H-7z"/>
    <path class="c-water o" d="M-5.6-28l-6 12 2.4 1.2 5.8-11.4z"/><circle class="c-pork o" cx="-10" cy="-15" r="1.6"/>
    <circle class="c-pork o" cy="-36" r="4.6"/><path class="c-dark o" d="M-4.8-36.6c-.4-4 2-6.4 4.8-6.4s5.2 2.4 4.8 6.4c-1.4-2-3-3-4.8-3s-3.4 1-4.8 3z"/><circle class="c-dark o" cx="1" cy="-43" r="2.4"/>
    <path class="c-straw o" d="M-16-16h12l-1.6 9h-8.8z"/><path d="M-15-12.4h10M-14.4-9.6h9" stroke="#b08a3a" stroke-width=".5"/><path d="M-14.6-16c0-5 9.2-5 9.2 0" stroke="#8a6532" stroke-width=".9" fill="none"/>
    <path class="c-bread o" d="M-12.4-16.6c0-2.4 2-3.4 4-3.4s3.4 1.4 3.4 3.4z"/>
  </g>
  <g ${O} transform="translate(176 190)">
    <path class="c-stone2 o" d="M-8 0c-1-4 0-8 3-10 2-1.4 6-1.4 8 0l1 10z"/><path class="c-stone2 o" d="M-7-8c-2-3-1-7 2-8.4 2-1 4.4 0 5 2l1.4 4z"/>
    <path class="c-stone3 o" d="M-6.6-16.4c-1-2-.4-4 1-4.6l1 3.6zM-1.6-16c.6-2 2-3 3.4-2.6l-1.6 3.6z"/><circle class="c-dark" cx="-4.2" cy="-13" r=".6"/><circle class="c-dark" cx="-8" cy="-11.4" r=".9"/>
    <path class="c-stone3 o" d="M-6-1h3v1h-3zM1-1h3v1H1z"/>
  </g>
  <g transform="translate(180 189)"><g class="a-sway" style="animation-duration:1.4s"><path class="c-stone2 o" d="M0 0c3-1 6-4 6-8l1.4.4c0 4.6-3 8-6.4 9z"/></g></g>
  </g>
  </g></svg>`;
}
