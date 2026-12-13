// Rysunki mapy z papieru (regions/flat): winiety miejsc na mapie, ozdoby i sceny dużej karty. Ręcznie rysowane SVG,
// przeniesione z prototypu prototypes/sardegna-2d.html (styl C). Kolory to klasy c-* z flat.css; ruch (płomień, dym,
// łódź, owce, flaga) to klasy a-*; rożen obraca pętla spin() w index.ts według data-spit="cx cy kąt okres faza".

/* ---------- winiety: pole 100 × 80, podstawa w (50, 80) ---------- */
export const sheep = (x: number, y: number, s = 1, f = 1, d = 0) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><g class="a-graze" style="animation-delay:${d}s"><path class="c-sheep o" d="M-6 -3c-1-4 3-6 5-5 2-3 6-2 7 1 3 0 4 4 2 6-1 2-3 2-4 1-2 2-5 2-7 0-2 1-4 0-3-3z"/><path class="c-dark o" d="M5 -5c2-1 4 0 4 2s-2 3-3 2z"/><path class="l" d="M-3 0v3M3 0v3"/></g></g>`;
const tree = (x: number, y: number, s = 1, c = 'c-green', sway = false) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-1 0v-6h2v6z"/><path class="${c} o${sway ? ' a-sway' : ''}" d="M-7 -6c-2-5 2-9 6-8 2-4 8-3 9 1 3 1 3 6 0 7-2 2-12 2-15 0z"/></g>`;
const puff = (x: number, y: number, r: number, d: number) => `<circle class="a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}" fill="#ddd5c6"/>`;
/** Prosię rozcięte wzdłuż na rożnie, w osi x, środek w (0, 0): strona skóry (spit-a) i strona mięsa (spit-b). */
const PIG = `<g class="spit-a"><path fill="#93461b" d="M-18-9l-6-8 4-1 7 8zM-18 9l-6 8 4 1 7-8zM12-9l6-8 4 1-6 8zM12 9l6 8 4-1-6-8z"/>
  <path fill="#ad5822" d="M-26 0c0-8 8-11 20-11l18 1c6 0 10 3 13 6l4 3v2l-4 3c-3 3-7 6-13 6l-18 1C-18 11-26 8-26 0z"/>
  <path fill="#8f4420" d="M19-7l4-5 1 6zM19 7l4 5 1-6z"/><path d="M-18-5H8M-21 0h31M-18 5H8" stroke="#e7a564" stroke-width="1.1" stroke-linecap="round" opacity=".7"/><circle cx="28" r="1.4" fill="#6e3218"/></g>
  <g class="spit-b" style="display:none"><path fill="#b56a3e" d="M-18-9l-6-8 4-1 7 8zM-18 9l-6 8 4 1 7-8zM12-9l6-8 4 1-6 8zM12 9l6 8 4-1-6-8z"/>
  <path fill="#cf8455" d="M-26 0c0-8 8-11 20-11l18 1c6 0 10 3 13 6l4 3v2l-4 3c-3 3-7 6-13 6l-18 1C-18 11-26 8-26 0z"/>
  <path d="M-14-9V9M-8-10v20M-2-10v20M4-10v20" stroke="#9e5530" stroke-width="1.2" stroke-linecap="round"/><path d="M-24 0h46" stroke="#8f4a28" stroke-width="1.6"/></g>`;
const FLAMES = `<g class="a-flame"><path class="c-fire o" d="M38 74c-2-8 2-14 6-18 0 5 3 6 4 8 1-5 4-9 8-12-1 6 3 9 3 14 1-2 3-3 4-5 2 5 1 10-2 13z"/></g><g class="a-flame2"><path class="c-flame o" d="M44 74c-1-5 1-8 3-10 1 3 2 4 3 5 1-2 2-4 4-5 0 4 2 6 1 10z"/></g>`;

export const VIG: Record<string, string> = {
  castello: `
    <path class="c-water o" d="M0 74q25-5 50 0t50 0v6H0z"/><path class="lw a-ripple" d="M8 77h7M30 76h9M60 77h8M82 76h8"/>
    <path class="c-stone2 o" d="M4 75c8-14 18-24 30-27l34-2c12 4 22 14 28 29z"/>
    <path class="c-stone o" d="M20 56h62v12H20z"/><path class="l" d="M26 68v-5a3 3 0 016 0v5M38 68v-5a3 3 0 016 0v5M50 68v-5a3 3 0 016 0v5M62 68v-5a3 3 0 016 0v5M74 68v-5a3 3 0 016 0v5"/>
    <path class="c-stone o" d="M22 56V44h12v12M70 56V40h10v16"/><path class="c-stone o" d="M44 56V16h12v40z"/>
    <path class="c-stone o" d="M43 16v-4h3v2h2v-2h4v2h2v-2h3v4z"/><path class="l" d="M47 26h6M47 36h6M50 22v2"/>
    <path class="l" d="M50 12V2"/><path class="c-red o a-flag" d="M50.5 2.5h8l-2.4 2.5 2.4 2.5h-8z"/>
    <path class="c-stone o" d="M69 40v-3h3v2h2v-2h3v2h2v-2h2v3z"/>
    <path class="c-roof o" d="M26 44a6 6 0 0112 0z" transform="translate(-4 0)"/><path class="l" d="M28 38v-5M26 35h4"/>
    <path class="c-white o" d="M84 66h10v-8h-10z"/><path class="c-roof o" d="M83 58l6-4 6 4z"/>
    <g transform="translate(12 64)"><path class="c-wood o" d="M0 0q1-8-1-14"/><path class="c-green o a-sway" d="M-1-14c-5-1-8 2-9 4 3-2 6-2 9-3-4 1-6 4-6 7 2-3 4-5 6-6 1 3 1 6 0 8 2-2 3-5 2-8 3 1 6 3 7 6 0-4-3-6-6-7 3-1 6 0 8 2-1-3-5-5-10-3z"/></g>`,
  cabras: `
    <path class="c-water o" d="M2 70c12-10 32-14 50-13s34 5 46 13c-14 8-32 11-50 10S12 78 2 70z"/><path class="lw a-ripple" d="M14 72h8M70 66h9M40 76h10M78 74h7"/>
    <path class="c-green2 o" d="M76 56c4-2 18-2 22 4-6 1-18 1-22-4z"/>
    <g class="l a-sway"><path d="M6 66c0-6-1-10-3-14M9 66c0-7 1-11 3-15M12 67c-1-5 0-9 2-12M16 67c0-5 2-8 4-10"/></g>
    <path class="c-straw o" d="M80 58l4-12h12l2 12z"/><path class="c-straw o" d="M78 47l12-9 10 9z"/><path class="l" d="M88 58v-6h4v6"/>
    <g class="a-bob"><path class="c-straw o" d="M22 66c10 4 34 4 46-1 3-1 6-4 6-7-2 3-6 4-9 4H30c-4 0-8 1-8 4z"/><path class="l" d="M30 64h34M34 62v4M44 62v4M54 62v4"/>
    <path class="c-dark o" d="M46 61c-1-6 0-10 2-12h3c2 2 2 6 1 12z"/><circle class="c-pork o" cx="49.5" cy="46" r="2.6"/><path class="l" d="M40 32l18 32"/></g>
    <g class="a-jump"><path class="c-fish o" d="M62 44c3-4 9-5 13-2l4-3v8l-4-2c-4 3-10 2-13-1z"/><circle class="c-dark" cx="65.5" cy="43.6" r=".8"/></g>`,
  carasau: `
    <path class="c-green o" d="M0 70c14-26 32-34 48-30 10-14 30-14 52 4v26z"/><path class="c-green2 o" d="M66 38l3-12 3 12z"/><path class="l" d="M69 26v-4M67 24h4"/>
    ${puff(64, 44, 2.6, 0)}${puff(64, 44, 2.6, -1.8)}
    <path class="c-stone2 o" d="M40 78c0-20 10-30 24-30s24 10 24 30z"/><path class="l" d="M46 64c6-2 30-2 36 0M48 56c6-3 26-3 32 0"/>
    <path class="c-dark o" d="M56 78v-8a8 8 0 0116 0v8z"/><path class="c-fire o a-flame" d="M58 78c0-4 2-6 4-8 1 3 3 3 3 6 1-2 2-3 3-3 1 2 1 4 0 5z"/>
    <path class="c-stone o" d="M2 80l3-6h86l3 6z"/>
    <g>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<ellipse class="c-bread o" cx="20" cy="${71 - i * 2.6}" rx="15" ry="3.2"/>`).join('')}</g>
    <path class="c-wood o" d="M9 72h22v2H9z" transform="translate(0 1)"/>
    <ellipse class="c-bread o" cx="34" cy="50" rx="9" ry="2.2" transform="rotate(-18 34 50)"/><path class="c-wood o" d="M40 52l14 12-1 1-14-12z"/>`,
  gavoi: `
    <path class="c-green o" d="M0 72c16-22 40-30 56-24 14-8 32-4 44 10v14z"/>${tree(80, 52, 0.9, 'c-green2', true)}${tree(90, 56, 0.7, 'c-green2', true)}
    ${puff(45, 26, 2.2, 0)}${puff(45, 26, 2.2, -1.9)}
    <path class="c-stone3 o" d="M2 80v-7h56v7z"/><path class="l" d="M8 73v7M16 73v3M24 73v7M32 73v3M40 73v7M48 73v3"/>
    <path class="c-stone2 o" d="M30 73V56h30v17z"/><path class="l" d="M30 64h30M36 56v8M46 56v8M40 64v9M52 64v9"/>
    <path class="c-straw o" d="M26 57L45 26l19 31z"/><path class="l" d="M36 41l-4 14M45 30v26M54 41l4 14"/><path class="c-dark o" d="M41 73v-9h8v9z"/>
    <g>${[0, 1, 2].map((i) => `<path class="c-cheese o" d="M64 ${74 - i * 5}v-4c0-1 3-2 7-2s7 1 7 2v4c0 1-3 2-7 2s-7-1-7-2z"/><path class="l" d="M64 ${70 - i * 5}c0 1 3 2 7 2s7-1 7-2"/>`).join('')}</g>
    ${sheep(14, 70, 1.05, 1, 0)}${sheep(86, 74, 1, -1, -2.1)}${sheep(22, 77, 0.85, 1, -3.4)}`,
  // ogień obok rożna, jak w opisie („beside a fire”); rożen obraca się
  pastori: `
    ${tree(8, 64, 0.9, 'c-green2', true)}
    <path class="c-green o" d="M0 80c6-8 18-10 30-8 14-4 30-4 40 0 12-2 24 0 30 8z"/>
    <ellipse class="a-glow" cx="28" cy="72" rx="22" ry="8" fill="#f6c94e"/>
    ${puff(30, 50, 2.6, 0)}${puff(30, 50, 2.6, -1.2)}${puff(30, 50, 2.6, -2.4)}
    <path class="c-stone2 o" d="M14 78c0-3 4-5 14-5s14 2 14 5z"/>
    <g transform="translate(-22 0)">${FLAMES}</g>
    <path class="c-wood o" d="M48 77l1.6-29h2.2l-1.4 29zM90 77l-1.6-29h-2.2l1.4 29z"/><path class="c-wood o" d="M45 47h50v2.2H45z"/>
    <g data-spit="70 48 0 3.4 0"><g transform="scale(.6)">${PIG}</g></g>
    <g transform="translate(98 77)"><path class="c-dark o" d="M-3 0v-12c0-3 6-3 6 0V0z"/><circle class="c-pork o" cx="0" cy="-15" r="3"/><path class="c-dark o" d="M-3.5-16h7l-1-3h-5z"/><path class="l" d="M-2-9l-4-2"/></g>`,
  ogliastra: `
    <path class="c-water o" d="M48 72c16-4 34-4 52-2v10H44z"/><path class="lw a-ripple" d="M60 76h8M82 75h9"/>
    <path class="c-stone2 o" d="M0 74c4-10 8-16 12-20l3-20h36l3 20c4 4 6 10 8 20z"/><path class="c-stone o" d="M15 34h36l-1 7H16z"/>
    <path class="l" d="M16 41h34M14 50h38M22 41v9M34 41v9M44 41v9M28 50v8M40 50v8"/>
    <path class="c-green o" d="M0 80c4-6 14-8 26-6 10-2 22-2 30 2l-2 4z"/>${tree(14, 74, 0.8, 'c-green2', true)}
    <path class="c-rock o" d="M56 74l4-14 5-3 4 6 3-9 6 4 2 16z"/><path class="c-rock o" d="M80 75l3-9 5 2 2 8z"/><path class="l" d="M62 64l3 6M72 60l2 8"/>
    <path class="c-white o" d="M88 60h8v-6h-8z"/><path class="c-roof o" d="M87 54l5-3 5 3z"/>`,
  gallura: `
    <path class="c-straw o" d="M0 78c10-8 30-12 50-12s40 4 50 12v2H0z"/>
    <path class="c-granite o" d="M48 70c-2-12 4-22 14-24 8-6 20-4 26 4 8 2 12 10 10 20z"/><path class="c-granite2 o" d="M60 58c2-3 6-3 7 0s-2 5-4 5-4-2-3-5zM78 52c2-2 5-1 5 1s-3 4-5 3zM86 62c1-1 3-1 3 1s-2 2-3 1z"/>
    <path class="c-granite o" d="M58 74c0-6 6-10 12-8 4-2 10 0 12 4l1 4z"/>
    <path class="c-cork o" d="M22 76c2-8 2-16 0-24h6c-1 8-1 16 1 24z"/><path class="c-wood o" d="M22.6 52c0-3 1-5 2-8h2c0 3 1 5 1.6 8z"/>
    <path class="c-green2 o a-sway" d="M6 46c-4-8 4-16 12-14 4-8 18-8 22 0 8-2 14 6 10 14-4 4-14 6-22 4-8 2-18 0-22-4z"/>
    ${puff(46, 52, 1.8, 0)}${puff(46, 52, 1.8, -2)}
    <path class="c-stone o" d="M32 76V62h18v14z"/><path class="c-roof o" d="M30 62l11-7 11 7z"/><path class="l" d="M46 58v-4"/><path class="c-dark o" d="M39 76v-7h4v7z"/><path class="l" d="M45 66h3"/>`,
};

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
    <path class="d-leaf2" d="M5 40c0 6 7 9 15 8 7 1 14-2 15-8z"/>
    <path class="d-leaf" d="M4.4 40a8 8 0 0116 0 8 8 0 01-16 0zM12 33a10 10 0 0120 0 10 10 0 01-20 0zM24 40a7 7 0 0114 0 7 7 0 01-14 0z"/>
    <path class="d-wood" d="M58 74h2.2v6H58zM86 74h2.2v6H86z"/><path class="d-wood" d="M54 71.6h38V74H54z"/>
    <path class="d-tin" d="M58 65h30l-1.6 6.6H59.6z"/><path class="d-stone2" d="M84 65h4l-1.6 6.6H83z"/>
    <path class="d-bread2" d="M57.6 62.4h30.8V66H57.6z"/><path class="d-bread" d="M60.6 63h6v2h-6zM70 63h7v2h-7zM80.4 63h5v2h-5z"/>`,
};

const PUFF_RE = /<circle class="a-smoke"[^>]*\/>/g;
/** Winieta jako naklejka w trzech warstwach:
 *  1. nieruchoma kopia z filtrem naklejki (biała obwódka i cień), bez animacji, żeby przeglądarka nie liczyła filtra co klatkę;
 *  2. ta sama winieta bez filtra, z ruchem, na wierzchu;
 *  3. dym osobno, poza naklejką (obwódka robiła z kłębków jasne kwadraty). */
export function sticker(vig: string, transform: string, filter: string) {
  const body = vig.replace(PUFF_RE, ''), puffs = (vig.match(PUFF_RE) ?? []).join('');
  // rożen w nieruchomej kopii stoi w położeniu startowym (strona skóry), bez data-spit, więc pętla go nie rusza
  const still = body.replace(/data-spit="(\S+) (\S+) (\S+)[^"]*"/g, 'transform="translate($1 $2) rotate($3)"');
  return `<g class="vig still" transform="${transform}" filter="url(#${filter})">${still}</g><g class="vig" transform="${transform}">${body}</g>${puffs ? `<g class="vig" transform="${transform}">${puffs}</g>` : ''}`;
}

/* ---------- ozdoby mapy ---------- */
export function compass(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><circle r="9" fill="none" stroke="currentColor" stroke-width=".5"/><circle r="7.4" fill="none" stroke="currentColor" stroke-width=".3"/>
    <path d="M0-12L2 0 0 12-2 0z" fill="currentColor"/><path d="M-12 0L0-2 12 0 0 2z" fill="currentColor" opacity=".55"/><path d="M0-12L2 0H-2z" fill="#b8321f"/>
    <text y="-13.5" text-anchor="middle" class="fm-cmp">N</text></g>`;
}
export function scaleBar(x: number, y: number, color: string) {
  return `<g transform="translate(${x} ${y})" fill="${color}" class="fm-bar"><rect width="10" height="1.2"/><rect x="10" width="10" height="1.2" fill="none" stroke="${color}" stroke-width=".3"/><rect x="20" width="10" height="1.2"/>
    <text y="-1.2">0</text><text x="30" y="-1.2" text-anchor="middle">30 km</text></g>`;
}
export const boat = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" class="vig"><g class="a-bob"><path class="c-wood o" d="M-10 0h20l-4 4H-6z"/><path class="c-white o" d="M-1 0V-18L11-1z"/><path class="c-white o" d="M-2-1l-8-12 8-4z" opacity=".95"/><path class="l" d="M-1 0v-18"/></g></g>`;
export const nuraghe = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" class="vig"><path class="c-stone2 o" d="M-8 0l2-14h12l2 14z"/><path class="c-stone o" d="M-7-14h14v-3H-7z"/><path class="l" d="M-7.4-4h14.8M-6.8-9h13.6"/><path class="c-dark o" d="M-1.6 0v-4h3.2v4z"/>
  <path class="c-stone2 o" d="M-16 0l1-7h6l1 7zM8 0l1-7h6l1 7z"/></g>`;

/* ---------- sceny dużej karty: 320 × 200 ---------- */
/** Ognisko pasterzy: warstwy papieru od nieba do pierwszego planu, ognisko, dwa rożna, pasterze. `u`: przyrostek id filtrów. */
export function scenePastori(u: string) {
  const L = `filter="url(#fm-lay-${u})"`, O = `filter="url(#fm-obj-${u})"`;
  const star = (x: number, y: number, i: number) => `<path class="a-twinkle" style="animation-delay:${-i * 0.7}s" fill="#f6ead2" d="M${x} ${y - 2.2}l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>`;
  const oak = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#5a4630" d="M-1 0v-7h2v7z"/><path class="a-sway" fill="#4c5b2a" d="M-9-6c-3-6 2-11 7-10 2-5 10-5 12 0 5 0 7 6 4 10-3 3-19 3-23 0z"/></g>`;
  const myrtle = (d: string, berries: [number, number][]) => `<path ${O} fill="#3f5a2e" d="${d}"/>${berries.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#2b2140"/><circle cx="${x + 0.4}" cy="${y - 0.4}" r=".35" fill="#8d86a8"/>`).join('')}`;
  const spark = (x: number, y: number, d: number, dx: number) => `<circle class="a-spark" style="animation-delay:${d}s;--dx:${dx}px" cx="${x}" cy="${y}" r=".9" fill="#f6c94e"/>`;
  const smoke = (d: number) => `<path class="a-smoke-big" style="animation-delay:${d}s" fill="#d6cebf" d="M146 129c-3 0-4-4-1-5 0-3 4-4 6-2 2-2 6-1 6 2 3 0 3 4 0 5z"/>`;
  const shepherd = (x: number, y: number, armD: string) => `<g ${O} transform="translate(${x} ${y})"><path fill="#2a1c12" d="M-5 0l1-18h8l1 18h-3l-2-14-2 14z"/><path fill="#3b2a20" d="M-7-17l1-15c1-3 11-3 12 0l1 15z"/>
    <path fill="#f6ead2" d="M-3-33l3 5 3-5z"/><path fill="#3b2a20" d="${armD}"/><circle cy="-38" r="4" fill="#c98a5e"/><path fill="#2a1c12" d="M-3-36c1 4 5 4 6 0z"/><path fill="#2a1c12" d="M-4.4-40c0-5 8.8-5 8.8 0 2-2 5-4 6.6 0l-3 2z"/></g>`;
  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Paper-cut scene: shepherds roasting suckling pigs on spits beside a fire at dusk, with myrtle bushes, oaks, sheep and a nuraghe on a far hill">
  <defs>
    <filter id="fm-lay-${u}" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation="1.3" flood-color="#0e1e28" flood-opacity=".5"/></filter>
    <filter id="fm-obj-${u}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".8" dy=".6" stdDeviation=".8" flood-color="#10140a" flood-opacity=".45"/></filter>
    <radialGradient id="fm-glow-${u}"><stop offset="0" stop-color="#f8cf5a" stop-opacity=".95"/><stop offset=".55" stop-color="#f2a03c" stop-opacity=".35"/><stop offset="1" stop-color="#f2a03c" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="vig scene">
  <rect width="320" height="200" fill="#22435a"/>
  <circle cx="262" cy="30" r="17" fill="#f4e6c4" opacity=".12"/><circle cx="262" cy="30" r="10" fill="#f4e6c4"/><circle cx="259" cy="27" r="2" fill="#e6d4ad"/><circle cx="265" cy="33" r="1.4" fill="#e6d4ad"/>
  ${([[30, 18], [58, 34], [96, 14], [132, 30], [176, 12], [204, 36], [300, 56], [232, 18], [150, 44], [12, 40]] as const).map(([x, y], i) => star(x, y, i)).join('')}
  <path ${L} fill="#2f5a6e" d="M0 50c40-8 70 6 110 0s70-10 110-2 70 8 100-2v154H0z"/>
  <path ${L} fill="#4f7d88" d="M0 78c30-6 60 4 100-2s70-10 110-2 70 8 110-2v128H0z"/>
  <path ${L} fill="#e1b07a" d="M0 102c40-6 80 4 120-2s80-8 120-1 60 5 80-1v102H0z"/>
  <path ${L} fill="#4d6b74" d="M0 114l14-12 8 4 12-18 8 6 10-12 8 8 12-4 12 12 16-6 16 8 14-10 12 6 16-12 12 8 14-4 14 10 16-6 16-12 10 8 12-4 12 10 16-4 16 10 14-6 10 4v104H0z"/>
  <path ${L} fill="#62806a" d="M0 124c20-10 40-16 62-12 14-10 28-12 42-4 20 6 36-2 56 2s40-8 62-10 40 8 60 6 28 4 38 2v92H0z"/>
  <path fill="#56725e" d="M83 104l2-14h12l2 14z"/><path fill="#56725e" d="M84 90h14v-2.4H84z"/><path d="M84 98h15M85 94h13" stroke="#4a6452" stroke-width=".6"/><path fill="#3c5242" d="M89.6 104v-4h2.8v4z"/>
  <path ${L} fill="#7f8e52" d="M0 138c30-10 60-12 90-8s60-4 90 2 60-8 90-4 40 2 50 2v70H0z"/>
  ${oak(30, 131, 0.9)}${oak(52, 128, 0.7)}${oak(214, 128, 0.8)}${oak(244, 125, 1)}${oak(296, 129, 0.8)}
  <path d="M114 134c22-4 50-3 72-4" stroke="#c7bba5" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="2.2 1"/>
  ${sheep(134, 131, 0.5, 1, 0)}${sheep(150, 130, 0.45, -1, -1.6)}${sheep(170, 131, 0.5, 1, -3)}
  <path ${L} fill="#9ca566" d="M0 152c40-8 80-6 120-4s80-8 120-4 60-4 80-2v58H0z"/>
  <path ${L} fill="#c9c48a" d="M0 168c40-8 90-10 140-8s90-4 130 0 40 2 50 2v38H0z"/>
  <ellipse class="a-glow" cx="150" cy="170" rx="80" ry="30" fill="url(#fm-glow-${u})"/>
  <g ${O}><path fill="#8f5d28" d="M97 187l26-86 2.4.8-26 86z"/></g>
  <g data-spit="112 140 -73 7 .3"><g transform="scale(.82)">${PIG}</g></g>
  ${smoke(0)}${smoke(-1.6)}${smoke(-3.2)}
  <g ${O}>${[132, 138, 144, 150, 156, 162, 168].map((x, i) => `<ellipse cx="${x}" cy="${177 + (i % 2)}" rx="4" ry="2.6" fill="${i % 2 ? '#a3968a' : '#8c7f72'}"/>`).join('')}
    <path fill="#6e4422" d="M134 172l32-6 1 3-32 6zM136 166l30 7-1 3-30-7z"/></g>
  ${([[142, 172], [150, 174], [158, 171], [146, 169], [155, 168]] as const).map(([x, y], i) => `<circle class="a-ember" style="animation-delay:${-i * 0.3}s" cx="${x}" cy="${y}" r="1.3" fill="#f2892c"/>`).join('')}
  <path class="a-flame" fill="#d9532b" d="M134 172c-4-12 4-22 8-32 1 8 5 10 6 12 1-12 6-22 12-28-2 12 5 18 6 28 2-4 4-6 5-10 3 10 1 22-5 30z"/>
  <path class="a-flame2" fill="#ef8a2f" d="M139 172c-3-10 3-17 6-24 2 6 4 8 6 9 1-9 5-16 9-20-1 9 4 14 4 21 2-2 3-4 4-7 2 9 0 16-5 21z"/>
  <path class="a-flame3" fill="#f6c94e" d="M144 172c-2-7 2-12 4-16 2 4 4 5 5 6 1-5 3-9 5-11 0 6 3 9 3 14 1-2 2-3 2-4 1 5-1 9-3 11z"/>
  ${spark(150, 140, 0, 4)}${spark(156, 136, -0.6, -3)}${spark(144, 146, -1.2, 6)}${spark(160, 142, -1.8, -5)}${spark(148, 132, -0.9, 2)}
  <g ${O}><path fill="#8f5d28" d="M190 174l2-40h2.4l-1 40zM262 174l-2-40h-2.4l1 40z"/><path fill="#8f5d28" d="M188 136l4-4 1 2-3 3zM264 136l-4-4-1 2 3 3z"/></g>
  <path d="M182 136h90" stroke="#5a3a1c" stroke-width="1.6"/>
  <g data-spit="226 136 0 4 0">${PIG}</g>
  <g class="a-crank"><path d="M272 136v-7" stroke="#5a3a1c" stroke-width="1.6" stroke-linecap="round"/><circle cx="272" cy="129" r="1.4" fill="#5a3a1c"/></g>
  ${shepherd(286, 176, 'M-5-31l-10-7 2-3 10 7z')}
  <g ${O} transform="translate(56 181)"><ellipse cy="-3" rx="9" ry="5" fill="#a3968a"/><path fill="#2a1c12" d="M-2-7l12-1 1 8h-3l-1-4-9 1z"/><path fill="#3b2a20" d="M-5-6l1-18c1-3 9-3 10 0l-1 17z"/>
    <path fill="#f6ead2" d="M-1-25l2 4 2-4z"/><path d="M11-38l2 38" stroke="#8f5d28" stroke-width="1.4" stroke-linecap="round"/><path fill="#3b2a20" d="M4-20l7-4 1 2-7 4z"/><circle cx="1" cy="-29" r="4" fill="#c98a5e"/><path fill="#2a1c12" d="M-2-27c1 4 5 4 6 0z"/><path fill="#2a1c12" d="M-3.4-31c0-5 8.8-5 8.8 0-2-1-5-1-8.8 0z"/></g>
  <g ${O} transform="translate(30 184)"><path fill="#4a3626" d="M-10 0c0-5 4-7 10-7 4 0 6 2 8 2l3-3 2 2-2 3c0 2-1 3-3 3z"/><path fill="#2a1c12" d="M9-8l2-3 1 4z"/></g>
  <g ${O} transform="translate(206 186)"><path fill="#b48a4c" d="M-9-6h18l-2 8h-14z"/><path d="M-8-3h16M-7 0h14" stroke="#8a6532" stroke-width=".6"/><path fill="#3f5a2e" d="M-6-6c-2-5 2-8 5-6 1-4 7-4 7 1 3-1 5 3 3 5z"/></g>
  ${myrtle('M0 200v-26c6-8 16-8 20-2 6-8 18-6 20 4 6-2 10 6 8 24z', [[10, 180], [20, 186], [30, 182], [38, 190], [14, 192]])}
  ${myrtle('M280 200c-2-14 4-22 12-20 4-8 16-8 20 0 6-2 10 4 8 20z', [[290, 186], [300, 182], [310, 188], [296, 194]])}
  <path ${O} fill="#dcd59c" d="M0 192c60-4 120 2 180-2s100 4 140-2v12H0z"/>
  <path d="M66 192l1-4 1 4M70 191l1-3 1 3M240 190l1-4 1 4M246 191l1-3 1 3M120 194l1-3 1 3" stroke="#7f8e52" stroke-width=".8" fill="none"/>
  </g></svg>`;
}
/** Miejsce bez własnej sceny: jego winieta z mapy, powiększona, na papierowym tle. */
export function sceneVignette(vig: string, label: string, u: string) {
  const tr = 'translate(70 14) scale(1.8)';
  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}: the picture from the map, enlarged">
    <defs><filter id="fm-sv-${u}" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
      <feDropShadow in="edge" dx="1" dy="1.6" stdDeviation="1.2" flood-color="#1d1208" flood-opacity=".45" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <rect width="320" height="200" fill="#e9dcc0"/><path fill="#dcd59c" d="M0 150c60-8 120-6 180-4s100-6 140-2v56H0z"/>
    ${sticker(vig, tr, `fm-sv-${u}`)}</svg>`;
}
