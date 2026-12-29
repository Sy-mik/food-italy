// Winiety w stylu dioramy dla mapy na Canvas (canvas.ts, ?render=canvas), przeniesione z art.ts w B-091, żeby pilot
// ?seamless (src/map/seamless.ts), który z art.ts bierze winiety SVG i sticker(), ich nie wczytywał.

/* ---------- winiety w stylu dioramy (B-013, D-010): tylko mapa na Canvas (canvas.ts, ?render=canvas) ----------
   Te same miejsca i ta sama treść co VIG, narysowane według docs/NAKLEJKI.md, zasada 6: papierowe figurki bez konturów
   i kresek, szczegół z plam koloru (ciemniejszy odcień po stronie cienia, na wschodzie, bo słońce świeci od zachodu),
   smuklejsze postacie, produkt miejsca duży i z przodu, najwyżej dwie ruchome rzeczy. Kolory to klasy d-* z flat.css
   (paleta z NAKLEJKI.md, zasada 5). Biały brzeg, cień, pochylenie i wstawanie dokłada canvas.ts. Wzór: próba stylów
   poc/style-poc.html, zakładka „Diorama z papieru” (vignette w poc/src/template.html: cabras, pastori, gallura). Duża karta
   (sceneVignette) i mapa SVG zostają przy VIG. */
const dPuff = (x: number, y: number, r: number, d: number) => `<circle class="a-smoke d-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}"/>`;
/** owca sardyjska: biała wełna, ciemna głowa i nogi; `graze`: skubie trawę (ruch) */
const dSheep = (x: number, y: number, s = 1, f = 1, graze = false, d = 0) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><g${graze ? ` class="a-graze" style="animation-delay:${d}s"` : ''}>
  <path class="d-dark" d="M-4 -1h2v4.4h-2zM2.4 -1h2v4.4h-2z"/><path class="d-wool" d="M-6 -3c-1-4 3-6 5-5 2-3 6-2 7 1 3 0 4 4 2 6-1 2-3 2-4 1-2 2-5 2-7 0-2 1-4 0-3-3z"/>
  <path class="d-dark" d="M5 -5.4c2.4-1.2 4.6 0 4.6 2.2s-2.4 3.4-3.6 2.2z"/></g></g>`;
/** prosię rozcięte wzdłuż na rożnie, jak PIG, bez kresek: strona skóry (spit-a) i strona mięsa z żebrami z plam (spit-b) */
const PIG_D = `<g class="spit-a"><path class="d-wood" d="M-18-9l-6-8 4-1 7 8zM-18 9l-6 8 4 1 7-8zM12-9l6-8 4 1-6 8zM12 9l6 8 4-1-6-8z"/>
  <path class="d-boat" d="M-26 0c0-8 8-11 20-11l18 1c6 0 10 3 13 6l4 3v2l-4 3c-3 3-7 6-13 6l-18 1C-18 11-26 8-26 0z"/>
  <path class="d-meat" d="M-22-3c4-4 14-5 24-4.6l10 .6c4 .4 7 1.6 9 3.4l-1 2.4c-3-2-6-2.8-10-3l-10-.4c-9-.2-17 .6-21 3.6z"/><path class="d-wood" d="M19-7l4-5 1 6zM19 7l4 5 1-6z"/></g>
  <g class="spit-b" style="display:none"><path class="d-boat" d="M-18-9l-6-8 4-1 7 8zM-18 9l-6 8 4 1 7-8zM12-9l6-8 4 1-6 8zM12 9l6 8 4-1-6-8z"/>
  <path class="d-meat" d="M-26 0c0-8 8-11 20-11l18 1c6 0 10 3 13 6l4 3v2l-4 3c-3 3-7 6-13 6l-18 1C-18 11-26 8-26 0z"/>
  <path class="d-boat" d="M-15.4-9h2.6v18h-2.6zM-8.4-10h2.6v20h-2.6zM-1.4-10h2.6v20h-2.6zM5.6-10h2.6v20h-2.6z"/></g>`;
/** ogień w trzech plamach (a-flame*: migocze), podstawa na y = 0, środek w x = 0 */
const dFire = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path class="d-fire a-flame" d="M-11 0c-2-8 2-14 6-18 0 5 3 6 4 8 1-5 4-9 8-12-1 6 3 9 3 14 1-2 3-3 4-5 2 5 1 10-2 13z"/>
  <path class="d-fire2 a-flame2" d="M-7 0c-1-6 1-10 4-12 1 3 2 4 3 5 1-3 3-5 5-7 0 5 2 7 2 10 1-1 2-2 2-3 1 3 0 5-1 7z"/>
  <path class="d-fire3 a-flame3" d="M-3 0c-1-4 1-6 2-8 1 2 2 3 2 3 1-2 2-3 3-4 0 3 1 5 0 9z"/></g>`;

export const VIG_DIO: Record<string, string> = {
  // Cagliari: wzgórze Castello z murami i bastionem, smukła wieża z flagą, kopuła, palma i dom przy morzu
  castello: `
    <path class="d-water" d="M0 72q25-4 50 0t50 0v8H0z"/>
    <g class="a-ripple"><path class="d-water2" d="M8 75.4h8v2H8zM32 74.4h9v2h-9zM60 75.4h8v2h-8zM82 74.4h8v2h-8z"/></g>
    <path class="d-stone" d="M4 74c8-14 18-24 30-27l34-2c12 4 22 14 28 29z"/><path class="d-stone2" d="M70 45.4c12 4 20 14 26 28.6H82c-3-12-7-22-12-28.6z"/>
    <path class="d-wall" d="M22 56V44h12v12zM70 56V40h10v16z"/><path class="d-wall2" d="M77 40h3v16h-3z"/>
    <path class="d-wall" d="M21 44v-3h2.6v2h2.4v-2h2.4v2h2.4v-2h2.6v3zM69 40v-3h3v2h2v-2h3v2h3v3z"/>
    <path class="d-roof" d="M18 44a8 8 0 0116 0z"/>
    <path class="d-wall" d="M45 56V15h10v41z"/><path class="d-wall2" d="M52 15h3v41h-3z"/><path class="d-wall" d="M44 15v-4.4h3v2.2h2v-2.2h2v2.2h2v-2.2h3v4.4z"/>
    <path class="d-dark" d="M48.4 24h3v4.4h-3zM48.4 36h3v4.4h-3z"/>
    <path class="d-wood" d="M49.2 11V1.6h1.8V11z"/><path class="d-shirt a-flag" d="M51 2h8l-2.4 2.6L59 7.2h-8z"/>
    <path class="d-wall" d="M18 56h66v13H18z"/><path class="d-wall2" d="M78 56h6v13h-6z"/>
    <path class="d-wall2" d="M25 69v-5a3 3 0 016 0v5zM37 69v-5a3 3 0 016 0v5zM49 69v-5a3 3 0 016 0v5zM61 69v-5a3 3 0 016 0v5z"/>
    <path class="d-wall" d="M85 68h10v-9H85z"/><path class="d-roof" d="M84 59l6-4.4 6 4.4z"/><path class="d-dark" d="M88.6 68v-4.4h2.8V68z"/>
    <path class="d-wood" d="M10.6 76q2.4-8 .4-15h2.2q2.2 7 .2 15z"/>
    <path class="d-leaf" d="M12 61c-4-2-8-1-10 2 3-1 6-1 9-.4-3 1-5 3-6 6 2-2 5-4 7-4.6 1 3 1 5 0 8 2-2 3-5 2-8 3 1 5 3 6 5 0-3-2-5-5-6 3-.6 5 0 7 1.6-2-3-6-4-10-3.6z"/>`,
  // laguna Cabras: łódź z sitowia (fassone) z rybakiem na tyczce, chata rybaków z trzciny na brzegu, skacząca cefal;
  // z przodu na desce bottarga, płaskie, zwężone płaty suszonej ikry (produkt)
  cabras: `
    <path class="d-reed2" d="M2 73q-2-9 1-19l2.2.6q-2 9-.2 18.4zM6 73q-1-12 3-23l2.2.8q-3 11-2.2 22.2zM10 73q0-7 2.4-13l2 .8q-2 6-1.4 12.2z"/>
    <path class="d-reed2" d="M93 72q1-10-1-18l2.2-.4q2.2 9 1 18.4zM97 72q1-7 0-12l2-.2q1.2 6 .2 12.2z"/>
    <path class="d-water" d="M1 71c10-7 30-10 49-10s39 3 49 10c-10 6-30 9-49 9S11 77 1 71z"/>
    <path class="d-water2" d="M10 73h12v2H10zM38 77h10v2H38z"/>
    <path class="d-ground" d="M62 66.4c4-3.6 24-4 30 0z"/>
    <path class="d-reed" d="M67 60l10-23 10 23z"/><path class="d-reed3" d="M77 37l10 23h-6z"/>
    <path class="d-wall" d="M70 59h14v7.4H70z"/><path class="d-wall2" d="M80 59h4v7.4h-4z"/><path class="d-dark" d="M75 61h3v5.4h-3z"/>
    <g class="a-bob">
      <path class="d-dark" d="M35.8 30.6l1.9-.7 15 37.4-1.9.7z"/>
      <path class="d-reed" d="M8 63q22 9 46 0l-3.4 5.6q-19.6 7-39.4 0z"/><path class="d-reed3" d="M11.6 66.2q19 6.4 40.4 0l-.8 2q-19.6 6.4-38.8.2z"/>
      <path class="d-dark" d="M28.6 64.6l.4-9h2l.4 9zM31.6 64.6l.2-9h2l.4 9z"/>
      <path class="d-shirt" d="M28.4 46.6h6l-.6 9.4h-4.8z"/><path class="d-skin" d="M34 48l3.6-3.6 1.4 1.4-4.4 4.6z"/>
      <circle class="d-skin" cx="31.4" cy="43" r="2.6"/><path class="d-dark" d="M28.6 42.4c0-3 5.6-3 5.6 0z"/>
    </g>
    <g class="a-jump"><path class="d-fish" d="M58 44c3-4 9-5 13-2l4.4-3v8.4L71 45c-4 3-10 2-13-1z"/></g>
    <path class="d-wall2" d="M54 75.6h36l-2 4.4H56z"/>
    <path class="d-roe" d="M57 74.6c4-3 15-3.8 23-2.4 3 .6 4 1.6 3.2 2.4-.6.7-3 .9-6 .9H59c-2 0-2.6-.3-2-.9z"/>
    <path class="d-roe" d="M62 77.4c4-2.4 14-3 21-1.8 3 .5 4 1.3 3.2 2-.6.6-3 .8-6 .8H64c-2 0-2.6-.3-2-1z"/>
    <path class="d-roe2" d="M61 73.6c4-1.4 11-1.8 16-1.2l-.2 1.4c-5-.5-11-.2-15.6 1z"/>`,
  // Barbagia: piec z kopułą, z ogniem i dymem, kobieta z łopatą podaje do pieca placek; z przodu stos pane carasau na
  // desce (produkt); za nimi zielone wzgórze z kapliczką
  carasau: `
    <path class="d-ground" d="M0 70c14-26 32-34 48-30 10-14 30-14 52 4v26H0z"/>
    <path class="d-wall" d="M64 34h8v8h-8z"/><path class="d-roof" d="M62.6 34.4l5.4-4.4 5.4 4.4z"/>
    <path class="d-wall2" d="M0 80l2-6h96l2 6z"/>
    <path class="d-stone" d="M44 78c0-20 9-30 22-30s22 10 22 30z"/><path class="d-stone2" d="M66 48c13 0 22 10 22 30H77c0-14-4-24-11-30z"/>
    <path class="d-stone2" d="M64 49.4h4v-3.4h-4z"/>${dPuff(66, 42, 2.6, 0)}${dPuff(66, 42, 2.6, -1.8)}
    <path class="d-dark" d="M58 78v-8a8 8 0 0116 0v8z"/>
    <path class="d-fire2 a-flame" d="M60 78c0-4 2-6 4-8 1 3 3 3 3 6 1-2 2-3 3-3 1 2 1 4 0 5z"/>
    <path class="d-wood" d="M41.4 60.4l1.4-1.4 17 13-1.4 1.4z"/><ellipse class="d-wood" cx="59" cy="73.4" rx="5" ry="1.6"/>
    <path class="d-dark" d="M34.4 78l1.6-14.6h5.6L43 78z"/><path class="d-wool" d="M35.6 64l.8-7.4h4.6l.8 7.4z"/>
    <path class="d-skin" d="M40.6 58.6l2.4 1.6-1 1.4-2.6-1.6z"/><circle class="d-skin" cx="38.6" cy="53.4" r="2.4"/><path class="d-dark" d="M35.6 54c0-4.4 6-4.4 6 0l-1 1c0-2.4-4-2.4-4 0z"/>
    <path class="d-wood" d="M3 75h32v3H3z"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<ellipse class="d-bread2" cx="19" cy="${73 - i * 2.8}" rx="15" ry="3.2"/><ellipse class="d-bread" cx="19" cy="${72.2 - i * 2.8}" rx="15" ry="2.8"/>`).join('')}`,
  // Gavoi: okrągła kamienna chata pasterzy (pinnetta) ze stożkowym dachem i dymem, owce rasy sarda (jedna skubie trawę);
  // z przodu stos krążków fiore sardo (produkt); za nimi wzgórze z dębami
  gavoi: `
    <path class="d-leaf" d="M0 72c16-22 40-30 56-24 14-8 32-4 44 10v14z"/>
    <path class="d-wood" d="M80 56h2v-6h-2zM91 59h2v-5h-2z"/><path class="d-leaf2" d="M74 51c-2-5 2-9 6-8 2-4 8-3 9 1 3 1 3 6 0 7-2 2-12 2-15 0zM86 54c-1.6-4 1.6-7 5-6.4 1.6-3 6.4-2.4 7.2.8 2.4.8 2.4 4.8 0 5.6-1.6 1.6-9.6 1.6-12.2 0z"/>
    ${dPuff(45, 24, 2.2, 0)}${dPuff(45, 24, 2.2, -1.9)}
    <path class="d-stone" d="M30 74V57h29v17z"/><path class="d-stone2" d="M51 57h8v17h-8z"/>
    <path class="d-stone2" d="M32 62h7v2.4h-7zM41 67h7v2.4h-7zM33 70h5v2.4h-5z"/>
    <path class="d-reed" d="M26 58.6L44.5 26 63 58.6z"/><path class="d-reed3" d="M44.5 26L63 58.6h-7z"/><path class="d-dark" d="M40.6 74v-9h7v9z"/>
    <path class="d-ground2" d="M0 80c6-5 20-7 44-7s48 2 56 7z"/>
    ${dSheep(12, 70, 1.15, 1)}${dSheep(22, 76, 1, 1, true, 0)}
    ${[0, 1, 2].map((i) => `<path class="d-rind" d="M62 ${78 - i * 6}c0 1.6 5 2.6 12 2.6s12-1 12-2.6v-4.4H62z"/><path class="d-bread2" d="M80 ${76.6 - i * 6}c3.4-.4 6-1.2 6-2.2v-4.4h-6z"/><ellipse class="d-${i === 2 ? 'bread' : 'bread2'}" cx="74" cy="${73.6 - i * 6}" rx="12" ry="2.6"/>`).join('')}`,
  // ognisko pasterzy (obok Gavoi): ogień na kamieniach, prosię na obracającym się rożnie (produkt), pasterz z kijem,
  // krzak mirtu i owca
  pastori: `
    <path class="d-leaf2" d="M0 72c-1-8 4-13 9-12 2-5 9-5 11 0 4 0 6 5 4 10z"/><path class="d-dark" d="M6 63h2.2v2.2H6zM13 61.4h2.2v2.2H13zM17 65h2.2v2.2H17z"/>
    <path class="d-ground" d="M0 80c6-8 18-11 32-10 14-3 30-3 40 0 12-1 24 2 28 10z"/>
    <path class="d-wood" d="M47.6 77l1.6-30h2.4l-1.4 30zM90.4 77l-1.6-30h-2.4l1.4 30z"/>
    <g data-spit="70 48 0 3.4 0"><g transform="scale(.66)">${PIG_D}</g></g>
    <path class="d-wood" d="M45 46.6h50V49H45z"/>
    <path class="d-stone2" d="M12 78.4c0-3 4-5 14-5s14 2 14 5z"/><path class="d-wood" d="M14 76.4l22-4 .6 2-22 4zM16 72.6l20 5-.6 2-20-5z"/>
    ${dFire(27, 74, 1.1)}
    <path class="d-ground2" d="M0 80c10-3 30-4 50-4s40 1 50 4z"/>
    ${dSheep(8, 76, 0.95, 1)}
    <g transform="translate(96 77)"><path class="d-dark" d="M-2.6 0l.4-9h2l.4 4 .4-4h2l.2 9h-1.8l-.6-5-.6 5z"/><path class="d-wood" d="M-3.4-8.6l.4-11c.4-2 5.6-2 6 0l.4 11z"/>
      <circle class="d-skin" cx="0" cy="-22.6" r="2.6"/><path class="d-dark" d="M-3-23c0-3.6 6-3.6 6 0z"/><path class="d-wood" d="M-6.6 0l2-27h1.8l-1.8 27z"/></g>`,
  // Ogliastra: wapienny „tacco” z warstwami skały, czerwone porfirowe skały Arbatax w morzu; z przodu na desce
  // culurgiones z zakładką jak kłos (produkt)
  ogliastra: `
    <path class="d-stone" d="M2 74c3-8 7-14 10-18l3-22h37l3 22c3 4 6 10 7 18z"/><path class="d-stone2" d="M44 34h8l3 22c3 4 6 10 7 18H52c0-12-3-28-8-40z"/>
    <path class="d-wall2" d="M15.6 40h29v2.6h-29zM13.6 50h31v2.6h-31z"/>
    <path class="d-water" d="M46 72c16-4 34-4 54-2v10H42z"/>
    <path class="d-rock" d="M56 74l4-14 5-3 4 6 3-9 6 4 2 16z"/><path class="d-rock2" d="M72 54l6 4 2 16h-6c0-6-1-14-2-20zM65 57l4 6-2 11h-3z"/>
    <path class="d-rock" d="M80 75l3-9 5 2 2 8z"/><path class="d-rock2" d="M85 67l3 1 2 8h-4z"/>
    <g class="a-ripple"><path class="d-water2" d="M60 76.4h8v2h-8zM84 77h8v2h-8z"/></g>
    <path class="d-leaf" d="M0 80c4-7 14-9 26-7 10-2 20-2 26 3l-1 4z"/>
    <path class="d-wood" d="M10 72h2v-6h-2z"/><path class="d-leaf2" d="M5 67c-1.6-4 1.6-7 5-6.4 1.6-3 6.4-2.4 7.2.8 2.4.8 2.4 4.8 0 5.6-1.6 1.6-9.6 1.6-12.2 0z"/>
    <path class="d-wood" d="M17 75.4h34l-2 4.6H19z"/>
    ${[22.6, 32, 41.4].map((x) => `<path class="d-pasta" d="M${x} 76c-3.4 0-5-2-5-4.2s2.6-4.4 5-5.8c2.4 1.4 5 3.6 5 5.8S${x + 3.4} 76 ${x} 76z"/><path class="d-bread" d="M${x - 1} 67h2l.4 8.4h-2.8z"/>`).join('')}`,
  // Gallura: stazzo wśród granitowych głazów, dąb korkowy z ogołoconym pniem, dym z komina; z przodu forma
  // z zapieczoną zuppa gallurese (produkt)
  gallura: `
    <path class="d-ground" d="M2 80c4-7 20-10 48-10s44 3 48 10z"/>
    <path class="d-granite" d="M60 73c-1-12 6-20 16-20 6-6 16-4 20 4 3 3 4 9 3 16z"/><path class="d-granite2" d="M90 56c6 3 9 9 9 17h-8c0-6-.4-12-1-17z"/>
    <circle class="d-granite2" cx="71" cy="62" r="2.2"/><circle class="d-granite2" cx="83" cy="58.6" r="2"/>
    <path class="d-granite" d="M3 74c0-6 4-9 9-9s9 3 9 9z"/><path class="d-granite2" d="M15 65.6c3 1 6 4 6 8.4h-4c0-3.6-1-6.4-2-8.4z"/>
    ${dPuff(54, 46, 1.8, 0)}${dPuff(54, 46, 1.8, -2)}
    <path class="d-roof" d="M52.4 55.6V50h3v5.6z"/>
    <path class="d-wall" d="M33 74V58h25v16z"/><path class="d-wall2" d="M52 58h6v16h-6z"/><path class="d-roof" d="M30.6 59L45.5 49.6 60.4 59z"/>
    <path class="d-dark" d="M42.6 74v-8h5v8zM36 62.6h3.4V66H36z"/>
    <path class="d-cork" d="M17 76c2-8 2-16 0-24h5c-1 8-1 16 1 24z"/><path class="d-wood" d="M17.6 52c0-3 1-6 1.4-12h4c0 6 1 9 1.4 12z"/>
    <g class="a-sway"><path class="d-leaf2" d="M5 40c0 6 7 9 15 8 7 1 14-2 15-8z"/>
    <path class="d-leaf" d="M4.4 40a8 8 0 0116 0 8 8 0 01-16 0zM12 33a10 10 0 0120 0 10 10 0 01-20 0zM24 40a7 7 0 0114 0 7 7 0 01-14 0z"/></g>
    <path class="d-wood" d="M58 74h2.2v6H58zM86 74h2.2v6H86z"/><path class="d-wood" d="M54 71.6h38V74H54z"/>
    <path class="d-tin" d="M58 65h30l-1.6 6.6H59.6z"/><path class="d-stone2" d="M84 65h4l-1.6 6.6H83z"/>
    <path class="d-bread2" d="M57.6 62.4h30.8V66H57.6z"/><path class="d-bread" d="M60.6 63h6v2h-6zM70 63h7v2h-7zM80.4 63h5v2h-5z"/>`,
};
