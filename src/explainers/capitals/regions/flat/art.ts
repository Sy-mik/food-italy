// Rysunki mapy z papieru (regions/flat): winiety miejsc na mapie, ozdoby i sceny dużej karty. Ręcznie rysowane SVG,
// przeniesione z prototypu prototypes/sardegna-2d.html (styl C). Kolory to klasy c-* z flat.css; ruch (płomień, dym,
// łódź, owce, flaga) to klasy a-*; rożen obraca pętla spin() w index.ts według data-spit="cx cy kąt okres faza".
// Winiety w stylu dioramy (mapa na Canvas) są w art-dio.ts, a ognisko pasterzy w scenes/pastori.ts (od B-091: pilot
// ?seamless wczytuje ten plik dla naklejek, a tamte rysunki są tylko na planszy).

/* ---------- winiety: pole 100 × 80, podstawa w (50, 80) ---------- */
export const sheep = (x: number, y: number, s = 1, f = 1, d = 0) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><g class="a-graze" style="animation-delay:${d}s"><path class="c-sheep o" d="M-6 -3c-1-4 3-6 5-5 2-3 6-2 7 1 3 0 4 4 2 6-1 2-3 2-4 1-2 2-5 2-7 0-2 1-4 0-3-3z"/><path class="c-dark o" d="M5 -5c2-1 4 0 4 2s-2 3-3 2z"/><path class="l" d="M-3 0v3M3 0v3"/></g></g>`;
const tree = (x: number, y: number, s = 1, c = 'c-green', sway = false) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-1 0v-6h2v6z"/><path class="${c} o${sway ? ' a-sway' : ''}" d="M-7 -6c-2-5 2-9 6-8 2-4 8-3 9 1 3 1 3 6 0 7-2 2-12 2-15 0z"/></g>`;
const puff = (x: number, y: number, r: number, d: number) => `<circle class="a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}" fill="#ddd5c6"/>`;
/** Prosię rozcięte wzdłuż na rożnie, w osi x, środek w (0, 0): strona skóry (spit-a) i strona mięsa (spit-b). */
export const PIG = `<g class="spit-a"><path fill="#93461b" d="M-18-9l-6-8 4-1 7 8zM-18 9l-6 8 4 1 7-8zM12-9l6-8 4 1-6 8zM12 9l6 8 4-1-6-8z"/>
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

/** dym, a z kit.ts także płatki (flakes) i błysk (glint) */
const PUFF_RE = /<(?:circle class="(?:a-smoke|[\w-]+ a-fall)"|path class="d-fire3 a-glint")[^>]*\/>/g;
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

/* ---------- diorama ---------- */
/** Dwa paski taśmy w górnych rogach karteczki (NAKLEJKI.md, zasada 7), przekrzywione w przeciwne strony. */
export const tapeSvg = (left: number, top: number, w: number, k: number) => [[left + 0.8 * k, -28], [left + w - 0.8 * k, 26]].map(([x, a]) => `<g transform="translate(${x.toFixed(2)} ${(top + 0.5 * k).toFixed(2)}) rotate(${a}) scale(${k})"><path fill="#e8ce96" fill-opacity=".85" d="M-2.3-.85h4.6v1.7h-4.6z"/><path fill="#b8553a" fill-opacity=".35" d="M-1.9-.85h.4v1.7h-.4zM-.9-.85h.4v1.7h-.4zM.1-.85h.4v1.7h-.4zM1.1-.85h.4v1.7h-.4z"/></g>`).join('');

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
/** łódź rybacka z boku: kadłub, kabina, maszt i sieć za rufą (ozdoba morza, B-183) */
export const fishBoat = (x: number, y: number, s: number, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})" class="vig"><path class="lw" d="M-11 2q-6 3-12 1" opacity=".8"/><path class="c-wood o" d="M-11 0h22l-3 4.4H-8z"/><path class="c-red o" d="M-11 0h22v1.2h-22z"/><path class="c-white o" d="M-5 0v-5h6v5z"/><path class="l" d="M4 0v-9"/></g>`;
/** tonnara z góry: schematycznie cztery komory z sieci na pływakach, „ogon” sieci ku brzegowi (wschód) i łódź rais; ozdoba morza, B-183 */
export const tonnara = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" class="vig"><path class="lw" d="M-30-9h36v18h-36zM-18-9v18M-6-9v18M6 0l24 7M6-4l22 4"/>
  <g class="c-white o"><circle cx="-30" cy="-9" r="1.3"/><circle cx="-30" cy="9" r="1.3"/><circle cx="-18" cy="-9" r="1.3"/><circle cx="-18" cy="9" r="1.3"/><circle cx="-6" cy="-9" r="1.3"/><circle cx="-6" cy="9" r="1.3"/><circle cx="6" cy="-9" r="1.3"/><circle cx="6" cy="9" r="1.3"/><circle cx="18" cy="3.5" r="1.3"/><circle cx="30" cy="7" r="1.3"/></g>
  <path class="c-wood o" d="M-40 -3c3-3 9-3 12 0l-2 5h-8z"/></g>`;
export const nuraghe = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" class="vig"><path class="c-stone2 o" d="M-8 0l2-14h12l2 14z"/><path class="c-stone o" d="M-7-14h14v-3H-7z"/><path class="l" d="M-7.4-4h14.8M-6.8-9h13.6"/><path class="c-dark o" d="M-1.6 0v-4h3.2v4z"/>
  <path class="c-stone2 o" d="M-16 0l1-7h6l1 7zM8 0l1-7h6l1 7z"/></g>`;

/* ---------- sceny dużej karty: 320 × 200 (własne sceny miejsc: scenes/, ognisko pasterzy w scenes/pastori.ts) ---------- */
/** Miejsce bez własnej sceny: jego winieta z mapy, powiększona, na papierowym tle. */
export function sceneVignette(vig: string, label: string, u: string) {
  const tr = 'translate(70 14) scale(1.8)';
  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}: the picture from the map, enlarged">
    <defs><filter id="fm-sv-${u}" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
      <feDropShadow in="edge" dx="1" dy="1.6" stdDeviation="1.2" flood-color="#1d1208" flood-opacity=".45" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <rect width="320" height="200" fill="#e9dcc0"/><path fill="#dcd59c" d="M0 150c60-8 120-6 180-4s100-6 140-2v56H0z"/>
    ${sticker(vig, tr, `fm-sv-${u}`)}</svg>`;
}
