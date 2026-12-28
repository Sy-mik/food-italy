// Kalabria jako mapa z papieru (regions/flat), jak Sardynia: rozmowa 12 grudnia 2026, Szymon wybrał Kalabrię na kolejny
// region i po makiecie (prototypes/calabria-2d.html) poprosił o przeniesienie do aplikacji. Tagi i treści z planszy
// Catanzaro (cities/catanzaro.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/calabria.flat.json (calabria.relief.json, Tilezen Terrain Tiles;
// generator prototypes/calabria-2d-src/: gen.mjs, potem flat.mjs), granica regionu z ISTAT (openpolis/geojson-italy,
// CC-BY) tylko jako maska kolorowych arkuszy: sąsiedzi (Basilicata, Cilento, czubek Sycylii) zostają bladym arkuszem.
// Umowne: kolory, rysunki, przesunięcia naklejek (Pizzo, Tropea i Spilinga leżą w promieniu 25 km, więc naklejki stoją
// w morzu z linią do kropki) i położenie winiet trzech miejsc Catanzaro (osteria, salumeria, forno) w Zatoce Squillace. Wysokości szczytów z OpenStreetMap (tag ele, ODbL): Serra
// Dolcedorme 2267 m, Montalto 1956 m. Dodane do rysunków, spoza tekstów miejsc (znaki według docs/NAKLEJKI.md): most, katedra z kopułą (z opisu planszy)
// i dzwonnica w winiecie Catanzaro, zamek Murata w Pizzo, sanktuarium Santa Maria dell’Isola na skale w Tropei, Etna za
// cieśniną w Reggio, pergola zamiast ścian wędzarni w Spilinga.
import GEO from '../data/calabria.flat.json';
import { compass, scaleBar, boat } from './art';
import { REGION_CAPITALS } from '../../../../region-capitals';
import type { FlatRegion } from './region';

/** miejsca na placu w Catanzaro (osteria, salumeria, forno) mają punkt w mieście, bez własnego w PLOT_WHERE (to punkty wiosek mapy kraju) */
const CATANZARO_PT = REGION_CAPITALS['18'].coords as [number, number];

export const CALABRIA_FLAT_LEDE = 'All of Calabria as a paper map, north at the top: the region is cut from stacked sheets, one for each band of height (Pollino, Sila, Serre and Aspromonte), and its neighbours stay one pale sheet. The pictures of the places are drawn much larger than they really are; Pizzo, Tropea and Spilinga are close together, so their pictures stand out at sea with a line to the real spot. Catanzaro is near the Ionian coast. Pick a place to open its big card.';
export const CALABRIA_FLAT_ALT = 'Paper-cut map of Calabria with north at the top, the Tyrrhenian Sea to the west and the Ionian Sea to the east; Basilicata and the tip of Sicily are pale. The region is cut from stacked sheets of coloured paper, darker green on the Pollino, the Sila, the Serre and the Aspromonte. Paper stickers mark the food places: Catanzaro on its ridge with a concrete arch bridge, a domed cathedral and a bell tower, and, in the Gulf of Squillace, an osteria with a copper pot of stew over a fire, a salumeria with salami and chilli strings under a striped awning and a bakery with a wood oven and a big round pitta; tall pines over a lake and a rack with a pair of caciocavallo cheeses on the Sila; a brick liquorice works with a smoking chimney, a bundle of roots and a pot of black paste at Rossano; a giant tartufo, a café umbrella and a yellow castle at Pizzo; a white church on a rock above the beach, tall houses on the cliff and red onions at Tropea; a pergola hung with ’nduja and chillies beside a smoking stone hut at Spilinga; and Etna across the Strait, palms, a crate of bergamots and a copper still at Reggio.';

const puff = (x: number, y: number, r: number, d: number) => `<circle class="a-smoke" style="animation-delay:${d}s" cx="${x}" cy="${y}" r="${r}" fill="#ddd5c6"/>`;
/** Sosna kalabryjska (laricio): prosty wysoki pień, korona tylko u góry. */
const pine = (x: number, y: number, s = 1, d = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-1 0l.4-26h1.2L1 0z"/><g class="a-sway" style="animation-delay:${d}s"><path class="c-pine o" d="M-8-22c0-5 4-8 8-9 4 1 8 4 8 9-4 2-12 2-16 0z"/><path class="c-green2 o" d="M-6-28c1-4 3-6 6-7 3 1 5 3 6 7-3 1.5-9 1.5-12 0z"/></g></g>`;
/** Krowa z łatami, f = -1 obraca. */
const cow = (x: number, y: number, s = 1, f = 1, d = 0) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><g class="a-graze" style="animation-delay:${d}s"><path class="c-cow o" d="M-9-9h14c2 0 3 1 3 3v4c0 1-1 2-2 2H-8c-2 0-3-1-3-3v-3c0-2 1-3 2-3z"/>
  <path class="c-dark o" d="M-6-9h4l-1 4h-4zM2-6l3 1-1 3-3-1z"/><path class="c-cow o" d="M8-8l5 1 1 5-2 1-5-1z"/><path class="c-dark o" d="M12.5-2.5l1.6.2v1.4l-1.8-.2z"/><path class="l" d="M-8 0v4M-4 0v4M3 0v4M6 0v4"/></g></g>`;
const palm = (x: number, y: number, s = 1, d = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-wood o" d="M-1 0q1-12-1-24h2q2 12 1 24z"/><g class="a-sway" style="animation-delay:${d}s"><path class="c-green2 o" d="M0-24c-5-2-10 0-12 3 4-2 8-2 11-2-5 1-8 4-9 8 3-3 6-5 9-6 0 4-1 7-2 9 3-2 4-6 4-9 3 2 5 5 6 8 1-4-1-7-4-9 4 0 8 1 10 3-2-4-7-6-13-5z"/></g></g>`;
/** caciocavallo: gruszka z główką, w skali s */
const cacio = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-cheese o" d="M0 0c-1.8 0-2.6 1.6-2.2 3.4.4 1.6-1.2 2.6-1.2 4.6 0 2.4 1.6 3.6 3.4 3.6s3.4-1.2 3.4-3.6c0-2-1.6-3-1.2-4.6.4-1.8-.4-3.4-2.2-3.4z"/><path class="c-straw o" d="M-3.4 8.4c.2 2 1.7 3.2 3.4 3.2s3.2-1.2 3.4-3.2c-1.4 1-5.4 1-6.8 0z"/><path class="l" d="M-1.4 2.4h2.8"/></g>`;

export const VIG_CALABRIA: Record<string, string> = {
  // Catanzaro: znak to łuk wiaduktu nad wąwozem; miasto na grzbiecie, katedra z szarą kopułą, dzwonnica z flagą
  catanzaro: `
    <path class="c-green2 o" d="M0 80V48h6c1 10 3 22 4 32z"/><path class="c-water o" d="M8 80c4-3 16-3 22 0z"/>
    <path class="c-green o" d="M28 80c2-10 6-24 14-30 12-6 28-8 40-4 8 3 14 10 18 18v16z"/>
    <path class="c-concrete o" d="M5 77Q19 28 33 75h-4.6Q19 39 9.6 77z"/><path class="c-concrete o" d="M0 45.6h40v4H0z"/><path class="c-concrete2 o" d="M0 48.6h40v1H0z"/>
    <path class="c-concrete2 o" d="M11.8 49.6h1.6v9h-1.6zM15 49.6h1.6v4.6H15zM22.4 49.6H24v4.6h-1.6zM25.6 49.6h1.6v9h-1.6z"/><path class="l" d="M2 45.6v-2M8 45.6v-2M14 45.6v-2M20 45.6v-2M26 45.6v-2M32 45.6v-2M38 45.6v-2M0 43.6h40"/>
    <path class="c-stone o" d="M38 60h10v-12h-10zM48 58h9V44h-9zM88 62h8V50h-8z"/><path class="c-cream o" d="M57 56h9V40h-9z"/>
    <path class="c-roof o" d="M37 48l6-4 6 4zM47 44l5.5-4 5.5 4zM56 40l5.5-4 5.5 4zM87 50l5-3.5 5 3.5z"/>
    <path class="c-white o" d="M76 60V44h12v16z"/><path class="c-concrete2 o" d="M76.6 44a5.4 5.4 0 0 1 10.8 0z"/><path class="c-concrete2 o" d="M81.2 38.6v-3h1.6v3z"/><path class="c-dark o" d="M80.4 60v-5a1.6 1.6 0 0 1 3.2 0v5z"/><circle class="c-dark o" cx="82" cy="49" r="1.3"/>
    <path class="c-stone2 o" d="M66 58V22h10v36z"/><path class="c-stone o" d="M65 22l6-8 6 8z"/><path class="l" d="M71 14V6"/><path class="c-red o a-flag" d="M71.5 5h15l-4 4 4 4h-15z"/>
    <path class="c-dark o" d="M69 30a2 2 0 014 0v4h-4zM69 42a2 2 0 014 0v4h-4z"/>
    <path class="l" d="M40 52h2M44 52h2M40 56h2M44 56h2M50 48h2M54 48h2M50 52h2M54 52h2M59 44h2M63 44h2M59 49h2M63 49h2M90 54h1.6M93 54h1.6"/>
    <path class="c-stone o" d="M36 66h56v4H36z"/><path class="c-stone2 o" d="M40 70h48v6H40z"/><path class="l" d="M46 70v6M54 70v6M62 70v6M70 70v6M78 70v6"/>`,
  // Sila: znak to wysokie sosny laricio nad jeziorem; z przodu stojak z parą caciocavallo, krowa na pastwisku
  sila: `
    <path class="c-water o" d="M38 60c12-4 42-5 62-2v16H38z"/><path class="lw a-ripple" d="M50 65h8M74 63h9M88 68h6"/>
    <path class="c-green o" d="M0 80V66c18-5 36-6 52-4 20 2 36 4 48 8v10z"/>
    ${pine(8, 68, 1.35, 0)}${pine(20, 64, 1.6, -1.2)}${pine(32, 67, 1.25, -0.6)}${pine(84, 60, 1.25, -1.6)}${pine(94, 62, 1.1, -2)}
    ${cow(80, 75.5, 0.85, -1, -2.4)}
    <path class="c-wood o" d="M42 78V42h1.8v36zM66 78V42h1.8v36zM40.6 42h28.6v2.2H40.6z"/>
    <g class="a-swing"><path class="l" d="M49 44.2l5.8 3.4 5.8-3.4"/>${cacio(49, 47, 2.2)}${cacio(60.6, 47, 2.2)}</g>`,
  // Rossano: znak to concio z ceglanym kominem; rzędy lukrecji, z przodu wiązka korzeni i kocioł czarnej pasty, morze Jońskie
  rossano: `
    <path class="c-water o" d="M70 62c10-2 20-2 30 0v18H66z"/><path class="lw a-ripple" d="M76 68h7M88 72h8"/>
    <path class="c-straw o" d="M0 80V62c20-4 50-4 74 0l-4 18z"/>
    ${[0, 1].map((r) => [0, 1, 2, 3, 4, 5, 6].map((i) => `<path class="c-leaf o" d="M${2 + i * 9 + r * 4} ${68 - r * 4}c-1-4 1-6 3-6 1-2 4-2 5 0 2 0 3 3 2 6z"/>`).join('')).join('')}
    <path class="c-brick o" d="M24 60V40h34v20z"/><path class="c-brick2 o" d="M22 41l19-9 19 9z"/><path class="l" d="M24 50h34"/>
    <path class="c-dark o" d="M37 60v-7a4 4 0 018 0v7zM27 48v-3a2 2 0 014 0v3zM51 48v-3a2 2 0 014 0v3zM27 58v-3a2 2 0 014 0v3zM51 58v-3a2 2 0 014 0v3z"/>
    <path class="c-brick2 o" d="M56 42V8h6v34z"/><path class="c-brick o" d="M55 8h8v3h-8z"/><path class="l" d="M56 16h6M56 24h6M56 32h6"/>
    ${puff(59, 5, 2.6, 0)}${puff(59, 5, 2.6, -1.8)}
    <g transform="translate(18 76) scale(1.7)"><path class="c-root o" d="M-8 0l16-3 .6 2.2-16 3zM-8-3.2l16 0v2.2h-16zM-7-6l15 3-.5 2.2-15-3z"/><path class="c-straw o" d="M-1.4-7h2.2v9h-2.2z"/></g>
    <path class="c-stone3 o" d="M56 79c-4 0-6-4-6-9h18c0 5-2 9-6 9z"/><ellipse class="c-dark o" cx="59" cy="70" rx="9" ry="2"/><path class="c-wood o" d="M60 70l6-12 1.2.6-5.6 11.4z"/>
`,
  // Pizzo: znak to zamek Murata; z przodu wielkie tartufo na talerzyku, parasol i stolik na placu nad morzem
  pizzo: `
    <path class="c-water o" d="M56 66h44v14H56z"/><path class="lw a-ripple" d="M62 72h7M80 76h8M90 70h6"/><g transform="translate(70 70)"><g class="a-bob"><path class="c-wood o" d="M-8 0h16l-3 3.4H-5z"/><path class="c-red o" d="M-8 0h16v1H-8z"/></g></g>
    <path class="c-cliff o" d="M0 80V64h66c-3 4-4 8-6 16z"/><path class="c-cliff2 o" d="M8 80l2-12h3l-1 12zM30 80l1-10h3v10zM50 80l1-12h3l-1 12z"/>
    <path class="c-stone2 o" d="M0 64v-4h70v4z"/><path class="l" d="M6 62h6M18 62h6M30 62h6M42 62h6"/>
    <path class="c-cheese o" d="M66 66V36h20v30z"/><path class="c-straw o" d="M82 66V36h4v30z"/>
    <path class="c-cheese o" d="M84 66V30c0-3 14-3 14 0v36z"/><path class="c-straw o" d="M93 66V29.4c3 .4 5 .9 5 .6v36z"/>
    <path class="c-cheese o" d="M84 30v-4h2.6v2.6h2.4V26h2.6v2.6h2.4V26h2.6v2.6h1.4V30zM66 36v-3.4h2.6v2h2.4v-2h2.6v2h2.4v-2h2.6v2h2.4v-2h2.6V36z"/>
    <path class="c-dark o" d="M72 66v-7c0-3 6-3 6 0v7z"/><path class="c-dark o" d="M89 44h2.4v4H89zM70 44h2v3h-2zM78 44h2v3h-2zM89 54h2.4v4H89z"/>
    <path class="l" d="M84 40h14M66 52h18"/>
    <path class="c-wood o" d="M44.6 60V38h1.4v22z"/><g class="a-sway"><path class="c-red o" d="M34 39c3-5 8-7 11.3-7s8.3 2 11.3 7z"/><path class="c-white o" d="M41 39c1-4 3-6 4.3-7 1.3 1 3.3 3 4.3 7z"/></g>
    <path class="c-white o" d="M38 52h15v1.6H38z"/><path class="l" d="M40 53.6V60M51 53.6V60"/>
    <path class="c-wood o" d="M54 60v-9h1.4v4h4V60h-1.4v-3.6h-2.6V60z"/>
    <ellipse class="c-white o" cx="18" cy="61" rx="17" ry="3.6"/>
    <circle class="c-root o" cx="18" cy="46" r="14"/><path class="c-wood o" d="M18 60a14 14 0 0 1-14-14c3 7 9 10 14 10s9-2 12-6a14 14 0 0 1-12 10z" opacity=".7"/>
    <path class="c-cliff o" d="M18 46V32a14 14 0 0 1 14 14z"/><path class="c-choc o" d="M18 46h7a7 7 0 0 0-7-7z"/>
    <path class="c-cream o" d="M9 39c1-2 3-4 5-4.6l.4 1.4c-2 .6-3.4 2-4.2 3.8z"/>
    <path class="lw" d="M8 44l.6.4M11 51l.6.4M7 49l.6.4M14 41l.6.4M22 55l.6.4M15 55l.6.4M27 52l.6.4"/>
    <path class="c-stone o" d="M30 60l8-6 .8 1-7.4 6z"/>`,
  // Tropea: znak to Santa Maria dell’Isola na skale nad plażą; wysokie domy na klifie, pole czerwonej cebuli i warkocz
  tropea: `
    <path class="c-water o" d="M0 54h62v26H0z"/><path class="lw a-ripple" d="M4 60h8M46 60h7M4 74h6"/><g transform="translate(52 66)"><g class="a-bob"><path class="c-wood o" d="M-8 0h16l-3 3.4H-5z"/><path class="c-red o" d="M-8 0h16v1H-8z"/></g></g>
    <path class="c-sand o" d="M30 80c4-6 12-10 26-11 8 0 12 1 16 4v7z"/>
    <path class="c-cliff o" d="M6 70c0-10 2-24 5-32 3-6 15-6 18 0 3 8 4 22 4 32z"/><path class="c-cliff2 o" d="M24 70c0-10-1-22-3-30 3 1 5 2 6 4 2 8 3 18 3 26z"/>
    <path class="c-sand o" d="M4 72c2-3 8-4 16-4s12 1 14 4l-2 3H6z"/>
    <path class="l" d="M12 66l3-3-3-3 3-3-3-3 3-3"/>
    <path class="c-white o" d="M8 40V27l8-7 8 7v13z"/><path class="c-stone2 o" d="M7 27.4l9-8 9 8-1.4 1.2L16 22l-7.6 6.6z"/>
    <path class="c-white o" d="M23 40V16h7v24z"/><path class="c-roof o" d="M22.4 16.4c0-4.6 8.2-4.6 8.2 0z"/><path class="c-white o" d="M26.1 11.8v-2.4h.8v2.4z"/>
    <path class="c-dark o" d="M25 19.4h3v4h-3zM13.8 40v-6c0-3 4.4-3 4.4 0v6z"/><circle class="c-dark o" cx="16" cy="28.4" r="1.6"/>
    <path class="c-cliff o" d="M62 80V44h38v36z"/><path class="c-cliff2 o" d="M64 80c0-12 1-24 3-34h4c-2 10-3 22-3 34z"/>
    <path class="c-stone o" d="M64 44V26h9v18z"/><path class="c-cream o" d="M73 44V20h8v24z"/><path class="c-straw o" d="M81 44V24h9v20z"/><path class="c-stone2 o" d="M90 44V28h9v16z"/>
    <path class="c-roof o" d="M63.4 26h10v2h-10zM72.6 20h9v2h-9zM80.6 24h10v2h-10zM89.6 28h10v2h-10z"/>
    <path class="l" d="M66 31h1.6M70 31h1.6M66 37h1.6M70 37h1.6M75 26h1.6M78 26h1.6M75 32h1.6M78 32h1.6M75 38h1.6M78 38h1.6M83 30h1.6M87 30h1.6M83 36h1.6M87 36h1.6M92 33h1.6M96 33h1.6M92 39h1.6M96 39h1.6"/>
    <path class="c-green o" d="M60 80c2-6 4-9 8-10h32v10z"/>
    <g transform="translate(66 77)"><path class="c-leaf o" d="M-.6 -3l-1.6-7 1.4.2 .8 6.8zM.6-3l1.8-7-1.4.2-.8 6.8z"/><ellipse class="c-onion o" cx="0" cy="-1.6" rx="2.6" ry="2.2"/></g><g transform="translate(73 77)"><path class="c-leaf o" d="M-.6 -3l-1.6-7 1.4.2 .8 6.8zM.6-3l1.8-7-1.4.2-.8 6.8z"/><ellipse class="c-onion o" cx="0" cy="-1.6" rx="2.6" ry="2.2"/></g><g transform="translate(80 77)"><path class="c-leaf o" d="M-.6 -3l-1.6-7 1.4.2 .8 6.8zM.6-3l1.8-7-1.4.2-.8 6.8z"/><ellipse class="c-onion o" cx="0" cy="-1.6" rx="2.6" ry="2.2"/></g><g transform="translate(87 77)"><path class="c-leaf o" d="M-.6 -3l-1.6-7 1.4.2 .8 6.8zM.6-3l1.8-7-1.4.2-.8 6.8z"/><ellipse class="c-onion o" cx="0" cy="-1.6" rx="2.6" ry="2.2"/></g><g transform="translate(94 77)"><path class="c-leaf o" d="M-.6 -3l-1.6-7 1.4.2 .8 6.8zM.6-3l1.8-7-1.4.2-.8 6.8z"/><ellipse class="c-onion o" cx="0" cy="-1.6" rx="2.6" ry="2.2"/></g>
    <path class="c-wood o" d="M84 70V52h1.4v18zM96 70V52h1.4v18zM84 52h13.4v1.4H84z"/>
    <g class="a-swing"><path class="c-straw o" d="M90.2 53.4h1.2v3h-1.2z"/><ellipse class="c-onion o" cx="89.2" cy="58" rx="2.4" ry="2"/><ellipse class="c-onion2 o" cx="92.39999999999999" cy="61" rx="2.4" ry="2"/><ellipse class="c-onion o" cx="89.2" cy="64" rx="2.4" ry="2"/><ellipse class="c-onion2 o" cx="92.39999999999999" cy="67" rx="2.4" ry="2"/></g>`,
  // Spilinga: znak to pergola z ’nduja i sznurami papryczek; kamienna wędzarnia z dymem, stół z fileja, płaskowyż Poro
  spilinga: `
    <path class="c-green o" d="M0 80V60c18-6 44-8 64-6 16 2 30 4 36 8v18z"/>
    <path class="c-green2 o" d="M84 60c-2-6 2-10 6-10s8 4 6 10z"/><path class="c-wood o" d="M89.4 60v4h1.4v-4z"/>
    <path class="c-stone2 o" d="M4 68V50h20v18z"/><path class="c-stone3 o" d="M2 51l12-7 12 7z"/><path class="c-stone3 o" d="M18 46v-8h4v10z"/>
    ${puff(20, 35, 2.4, 0)}${puff(20, 35, 2.4, -1.8)}
    <path class="l" d="M4 56h20M4 62h20M10 50v6M18 56v6M12 62v6"/><path class="c-dark o" d="M8 68v-7h5v7z"/>
    <path class="c-wood o" d="M30 72V34h1.8v38zM92 72V34h1.8v38zM28.6 34h66.6v2.2H28.6z"/>
    ${[35, 39, 84, 88].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.5}s"><path class="l" d="M${x} 36.2v26"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path class="c-chili o" d="M${x} ${38 + k * 3.6}c1.6.4 2 1.6 1 3.4l-1 1.4-1-1.4c-1-1.8-.6-3 1-3.4z"/>`).join('')}</g>`).join('')}
    ${[52, 61.5, 71].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.7}s"><path class="l" d="M${x} 36.2v2.4"/><path class="c-nduja o" d="M${x} 38.6c-2.6 0-4 2-4 5.4v10c0 4 1.4 7 4 7s4-3 4-7V44c0-3.4-1.4-5.4-4-5.4z"/><path class="c-chili o" d="M${x - 2.6} 45c0-2.6.6-4 1.6-4.6-.2 2-.4 6-.2 12l-1.4.4z" opacity=".8"/><path class="l" d="M${x - 4} 44.4h8M${x - 4} 50h8M${x - 4} 55.6h8"/></g>`).join('')}
    <path class="c-wood o" d="M36 72h52v2.4H36zM39 74.4h2V80h-2zM83 74.4h2V80h-2z"/><ellipse class="c-white o" cx="50" cy="71.4" rx="10" ry="1.8"/>
    ${[0, 1, 2, 3].map((i) => `<path class="c-pasta o" d="M${43 + i * 4} 70.4c1-2.4 2.4-2.4 3.4 0s-1.2 2.4 0 2.4-2.4 0-3.4-2.4z"/>`).join('')}
    <path class="c-nduja o" d="M66 72c0-3 2-5 6-5h8c3 0 4 2 4 5z"/><path class="c-chili o" d="M80 67c3 0 4 2 4 5h-4z"/><path class="l" d="M72 67v5M77 67v5"/>`,
  // Catanzaro, miejsca na placu (B-102): osteria z garnkiem morzello na ogniu i chlebem „a ruota di carro”, salumeria z szyną
  // soppressat i sznurami papryczek pod markizą, piekarnia z piecem i wielką pitta ’mpigliata na ladzie (treść z cities/catanzaro.ts)
  osteria: `
    <path class="c-green2 o" d="M0 52c20-10 40-12 62-6 16-4 28-2 38 4v30H0z"/>
    <path class="c-stone o" d="M0 80V66h100v14z"/>
    <path class="c-cream o" d="M8 68V30h58v38z"/><path class="c-roof o" d="M4 30l33-15 33 15z"/>
    <path class="c-dark o" d="M20 68V50a7 7 0 0114 0v18z"/><path class="c-dark o" d="M44 38h9v10h-9z"/><path class="c-wood o" d="M43 48h11v2H43z"/>
    <path class="c-wood o" d="M36 40h1.2v12H36z"/><path class="c-chili o" d="M37.2 41c2 .6 2.4 2 1.2 4l-1.2 1.6zM37.2 47c2 .6 2.4 2 1.2 4l-1.2 1.6z"/>
    ${puff(78, 33, 3, 0)}${puff(78, 33, 3, -1.8)}
    <g class="a-flame"><path class="c-fire o" d="M66 80c-1-6 2-10 5-12 0 3 2 4 3 5 1-3 3-6 6-8 0 5 3 7 2 11 1-1 2-2 2-4 2 4 1 7-1 8z"/></g><g class="a-flame2"><path class="c-flame o" d="M72 80c0-4 2-6 4-7 0 2 2 3 2 5l1 2z"/></g>
    <path class="c-wood o" d="M62 79l14 1v2H62zM82 79l12-1v2H82z"/>
    <path class="c-copper o" d="M60 58c0-7 7-10 16-10s16 3 16 10c0 7-7 11-16 11s-16-4-16-11z"/><path class="c-copper2 o" d="M58.6 50.4a17.4 4 0 0 1 34.8 0 17.4 4 0 0 1-34.8 0z"/><ellipse class="c-red o" cx="76" cy="50.4" rx="14" ry="2.6"/>
    <path class="c-copper2 o" d="M56 54h-3v3h3zM96 54h3v3h-3z"/><path class="l" d="M64 60c3 2 8 3 12 3"/>
    <ellipse class="c-bread o" cx="22" cy="76" rx="14" ry="5"/><path class="l" d="M12 76c4 2 12 2 20 0M22 71.4v9.2"/>`,
  salumeria: `
    <path class="c-stone o" d="M0 80V68h100v12z"/>
    <path class="c-cream o" d="M6 70V30h88v40z"/>
    <path class="c-dark o" d="M72 70V46h14v24z"/><path class="c-glass o" d="M74.4 48h9.2v8h-9.2z"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path class="${i % 2 ? 'c-white' : 'c-red'} o" d="M${4 + i * 13.14} 22h13.14l-1.6 14H${5.6 + i * 13.14}z"/>`).join('')}
    <path class="c-wood o" d="M12 42h56v2.2H12z"/><path class="c-wood o" d="M12 42v28h2.2V42zM66 42v28h2.2V42z"/>
    ${[18, 30, 42].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.6}s"><path class="l" d="M${x} 44.2v3"/><path class="c-salame o" d="M${x - 3.4} 47.2h6.8v14c0 3.4-1.6 4.6-3.4 4.6s-3.4-1.2-3.4-4.6z"/><path class="l" d="M${x - 3.4} 52h6.8M${x - 3.4} 58h6.8"/></g>`).join('')}
    ${[24, 36, 54, 62].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.5}s"><path class="l" d="M${x} 44.2v1.6"/>${[0, 1, 2, 3, 4].map((k) => `<path class="c-chili o" d="M${x} ${46 + k * 4}c1.6.4 2 1.6 1 3.4l-1 1.4-1-1.4c-1-1.8-.6-3 1-3.4z"/>`).join('')}</g>`).join('')}
    <path class="c-wood o" d="M10 78v-9h50v9z"/><path class="c-wood o" d="M8 68.4h54v2.2H8z"/>
    <path class="c-salame o" d="M16 62h32a4 4 0 010 7.6H16a4 4 0 010-7.6z"/><path class="l" d="M22 62v7.6M30 62v7.6M38 62v7.6"/>
    <path class="c-salame o" d="M42 55.4h22a3.8 3.8 0 010 7.2H42a3.8 3.8 0 010-7.2z"/><path class="l" d="M48 55.4v7.2M56 55.4v7.2"/>`,
  forno: `
    <path class="c-green2 o" d="M0 46c20-10 44-12 66-6 14-4 26-2 34 4v36H0z"/>
    <path class="c-stone o" d="M0 80V70h100v10z"/>
    <path class="c-cream o" d="M6 72V30h88v42z"/><path class="c-roof o" d="M2 30l48-18 48 18z"/>
    <path class="c-brick o" d="M72 28V8h8v20z"/><path class="c-brick2 o" d="M71 8h10v3H71z"/>
    ${puff(76, 5, 2.6, 0)}${puff(76, 5, 2.6, -1.8)}
    <path class="c-brick2 o" d="M14 72V47a15 15 0 0130 0v25z"/><path class="c-dark o" d="M19 72V50a10 10 0 0120 0v22z"/>
    <g class="a-flame"><path class="c-fire o" d="M22 72c-1-7 2-11 5-14 0 3 2 4 3 5 1-3 3-5 5-7 0 5 3 8 2 12z"/></g><g class="a-flame2"><path class="c-flame o" d="M26 72c0-4 1-6 3-8 0 2 2 4 1 8z"/></g>
    <path class="c-dark o" d="M52 44h12v14H52z"/><path class="c-wood o" d="M50 58h16v2H50z"/>
    <path class="c-wood o" d="M4 80V66h92v14z"/><path class="c-wood o" d="M2 64h96v3H2z"/>
    <ellipse class="c-white o" cx="58" cy="63" rx="26" ry="4.4"/>
    <path class="c-bread o" d="M36 60c0-7 10-10 22-10s22 3 22 10c0 3-10 5-22 5s-22-2-22-5z"/>
    ${[[44, 57], [52, 54.6], [60, 54], [68, 55.4], [74, 58.4], [50, 60.6], [66, 60.8]].map(([x, y]) => `<circle class="c-straw o" cx="${x}" cy="${y}" r="2.4"/>`).join('')}
    <ellipse class="c-wood o" cx="56" cy="57" rx="2.2" ry="1.7"/><ellipse class="c-wood o" cx="64" cy="57.6" rx="2.2" ry="1.7"/><ellipse class="c-wood o" cx="46" cy="61" rx="1.8" ry="1.4"/>
    <circle class="c-dark" cx="50" cy="57.6" r=".9"/><circle class="c-dark" cx="70" cy="60.2" r=".9"/><circle class="c-dark" cx="58" cy="61.4" r=".9"/><circle class="c-dark" cx="42" cy="58.4" r=".9"/>`,
  // Reggio: znak to Etna za Cieśniną Mesyńską; nabrzeże z balustradą i palmami, z przodu skrzynka bergamotek i alembik
  reggio: `
    <path class="c-water o" d="M0 46h100v34H0z"/>
    <path class="c-sicily o" d="M0 52c8-2 16-3 22-4l14-21c1.6-1 3-1 4.6 0L56 46c10 0 20 2 28 5l-2 3H0z"/><path class="c-white o" d="M33.4 30.6l2.6-3.6c1.6-1 3-1 4.6 0l2.6 3.6-2 1.4-2-1.6-2 1.6-2-1.6z"/>
    ${puff(38.6, 22, 2, 0)}
    <path class="lw a-ripple" d="M8 58h8M44 57h9M70 58h8"/>
    <path class="c-stone o" d="M0 80V64h100v16z"/><path class="c-white o" d="M0 62h100v2H0z"/><path class="l" d="M4 64v4M10 64v4M16 64v4M22 64v4M28 64v4M34 64v4M40 64v4M46 64v4M52 64v4M58 64v4M64 64v4M70 64v4M76 64v4M82 64v4M88 64v4M94 64v4M0 68h100"/>
    ${palm(6, 64, 1.3, 0)}${palm(94, 64, 1.4, -1.5)}
    <path class="c-wood o" d="M12 80v-9h28v9z"/><path class="l" d="M12 75.4h28M19 71v9M26 71v9M33 71v9"/>
    <path class="c-leaf o" d="M16 68c-2-4 0-8 6-8-2 3-3 6-6 8zM34 62c4-2 8 0 8 4-3-1-5-2-8-4zM26 60c0-4 2-6 6-7-1 3-2 5-6 7z"/>
    <circle class="c-berg o" cx="20" cy="68" r="4.6"/><circle class="c-berg o" cx="30" cy="69" r="4.4"/><circle class="c-berg o" cx="25.6" cy="63" r="4.2"/><path class="lw" d="M18.4 66.4l.8-.8M28.4 67.4l.8-.8M24 61.4l.8-.8"/>
    <ellipse class="c-copper o" cx="66" cy="72" rx="8" ry="6.6"/><path class="c-copper2 o" d="M58.4 74c1 2.6 4 4 7.6 4s6.6-1.4 7.6-4z"/><path class="c-copper2 o" d="M63.4 66v-5h5.2v5z"/><path class="c-copper o" d="M62 61.4c0-3 8-3 8 0z"/>
    <path class="c-copper2 o" d="M69 59.4c6 0 10 2 12 7.4l-1.4.6c-2-4.6-5.4-6.4-10.6-6.4z"/><path class="c-glass o" d="M78 80v-6l2-4h2l2 4v6z"/><circle class="c-berg a-drip" cx="81" cy="69" r=".9"/>
    <path class="c-wood o" d="M56 80v-1.6h20V80z"/>`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.4} ${y + 0.8}l1.4-2.4 1.4 2.4z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

/** Sama mapa SVG: bez scen i znaczników dużej karty (calabria-board.ts), bo płynne przybliżanie mapy Włoch
 *  (src/map/seamless.ts, B-095) bierze stąd tylko geometrię, miejsca i winiety, jak SARDEGNA_MAP. Plansza: CALABRIA. */
export const CALABRIA_MAP: FlatRegion = {
  city: 'catanzaro', code: '18', name: 'Calabria',
  geo: GEO,
  bands: ['200', '500', '900', '1300', '1700'],
  vig: VIG_CALABRIA,
  vigW: 24,
  spots: {
    sila: { vig: 'sila', off: [11, -15] },
    rossano: { vig: 'rossano', off: [25, -12] },
    pizzo: { vig: 'pizzo', off: [-26, -30] },
    tropea: { vig: 'tropea', off: [-32, -14] },
    spilinga: { vig: 'spilinga', off: [-30, 8] },
    reggio: { vig: 'reggio', off: [16, 20] },
    osteria: { vig: 'osteria', at: CATANZARO_PT, off: [30, 14] },
    salumeria: { vig: 'salumeria', at: CATANZARO_PT, off: [6, 48] },
    forno: { vig: 'forno', at: CATANZARO_PT, off: [40, 68] },
  },
  cityVig: 'catanzaro', cityOff: [24, -14],
  areas: ['Pollino', 'Serre', 'Aspromonte', 'Piana di Sibari', 'Marchesato', 'Locride', 'Poro'],
  towns: { cosenza: 'Cosenza', crotone: 'Crotone', vibo: 'Vibo Valentia', lamezia: 'Lamezia Terme', locri: 'Locri', castrovillari: 'Castrovillari', messina: 'Messina' },
  townsLeft: ['cosenza', 'messina'],
  outAreas: ['Basilicata', 'Sicilia'], seas: ['Mar Tirreno', 'Mar Ionio'],
  decor: peak('dolcedorme', 'Serra Dolcedorme 2267 m', 2, -2) + peak('montalto', 'Montalto 1956 m', 2, 1)
    + `<g color="#fbf4e4">${compass(98, -112, 1)}</g>${scaleBar(80, 118, '#fbf4e4')}<g filter="url(#fm-stickC)">${boat(-80, 70, 0.34)}${boat(96, 40, 0.3)}</g>`,
  frame: [-84, -132, 76, 140],
  frames: ['longobucco', 'bergamotto'].map((f) => `fm-crest fm-frame-pino fm-frame-${f}`),
  // granica z Basilicatą biegnie przez Pollino, na północ od 39,85° (y < -96 km)
  borderBox: [-200, -200, 200, -96],
};
