// Sycylia jako mapa z papieru (regions/flat), B-124 (D-049, D-050): domyślna plansza Palermo i spód płynnego przybliżania
// mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Pixel-art (regions/sicilia-2d.ts) zostaje za flagą ?pixel, plansza 3×3 pod ?board3x3.
// Tagi i treści z planszy Palermo (cities/palermo.ts), punkty z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/sicilia.flat.json (scripts/flat-map/build.mjs: Tilezen Terrain
// Tiles, granice ISTAT z openpolis/geojson-italy CC BY), miasta i Etna z OpenStreetMap (ODbL). W kadrze są Wyspy Liparyjskie,
// Ustica, Egady i Pantelleria; Wyspy Pelagie (Lampedusa, Linosa, Lampione) leżą poza nim (`keep` w regions.mjs). Czubek
// Kalabrii to blady arkusz. Umowne: kolory, rysunki, przesunięcia naklejek i rząd pięciu pieczątek miejsc Palermo na morzu
// na wschód od miasta (miejsca w samym Palermo nie mają własnych punktów). Rysunki idą za opisami tagów: pałac
// i kopuły Palermo (San Cataldo, katedra z czterema wieżami) są dodane do winiety miasta; czarny kamień Katanii pod
// dymiącą Etną, bakłażany i targ rybny; kiosk z granitą i brioche; baseny solne z wiatrakiem i pryzmami soli pod
// dachówką, miska kuskusu; pistacje na czarnej lawie; baglio z beczkami i winnicą; gaj oliwny z Nocellarą; tonnara
// z czarnymi łodziami i kotwicami w zatoczce ze skałami; tarasy z kaparami na Salinie i dymiący Stromboli; Mondello pod
// Monte Pellegrino z budką na palach i ośmiornicą z cytryną; Modica pnąca się po zboczu z tabliczką czekolady; krowy
// między murami z kamienia na sucho i bloki Ragusano zawieszone parami na belce.
import GEO from '../data/sicilia.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { boat, cow, crate, dome, dryWall, house, mountain, olive, palm, ripples, sea, smoke, table, tower, tree, vines, awning, flakes } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Sicily as a paper map, north at the top: the island is cut from stacked sheets of paper, pale on the coast and darker up the Peloritani, the Nebrodi and the Madonie to Etna, with the Aeolian Islands in the north-east and the tip of Calabria left as one pale sheet. The pictures of the places are drawn much larger than they really are, and the five places inside Palermo are stamps in the sea east of the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Sicily with north at the top: the Madonie, the Nebrodi and the Peloritani are dark green in the north, Etna rises on the east coast and the Iblei plateau fills the south-east; the Aeolian Islands lie off the north-east coast and the tip of Calabria is pale beyond the Strait of Messina. Paper stickers mark the food places: Palermo with a cathedral with four towers and three red domes, and five dish stamps in the sea; black lava houses, aubergine crates and a fish stall under smoking Etna at Catania; a granita kiosk with brioche on the Etna coast; salt pans with a windmill and heaps of salt under roof tiles at Trapani; pistachio trees on black lava at Bronte; a walled baglio with casks and vines at Marsala; an olive grove in the Belice valley; the tuna fishery of Scopello on a cove with rock stacks; caper terraces on Salina with Stromboli smoking behind; the beach stalls of Mondello under Monte Pellegrino; the baroque town of Modica with a bar of chocolate; and cows between dry-stone walls with Ragusano cheese hanging in pairs on the Ragusa plateau.';

/** bakłażan: fioletowy owoc z zielonym kielichem */
const aubergine = (x: number, y: number) => `<path class="c-purple o" d="M${x - 2.6} ${y}c-1.4-2.6 0-5 2.6-5.4 2.4 0 4 2.4 2.8 5.4-1.2 1.4-4.2 1.4-5.4 0z"/><path class="c-green2 o" d="M${x - 2.6} ${y - 4.4}l2.6-1.4 2.6 1.4-2.6 1z"/>`;
/** ośmiornica z cytryną na talerzu */
const octopus = (x: number, y: number) => `<ellipse class="c-white o" cx="${x}" cy="${y}" rx="11" ry="3"/><path class="c-pink o" d="M${x - 6} ${y - 1}c0-5 3-7 6-7s6 2 6 7c1 1 3 1 4 0 0 2-2 3-4 3-2 0-3-1-3-2l-1 2-1-2-1 2-1-2-1 2-1-2c0 1-1 2-3 2-2 0-4-1-4-3 1 1 3 1 4 0z"/><circle class="c-dark" cx="${x - 2}" cy="${y - 5}" r=".7"/><circle class="c-dark" cx="${x + 2}" cy="${y - 5}" r=".7"/><circle class="c-lemon o" cx="${x + 11}" cy="${y - 1}" r="3"/><path class="l" d="M${x + 11} ${y - 4}v6M${x + 8} ${y - 1}h6"/>`;
/** pryzma soli pod dachówką: biała kopa i dach na słupkach */
const saltHeap = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="c-white o" d="M-8 0c1-6 4-8 8-8s7 2 8 8z"/><path class="c-wood o" d="M-8-9h1v9h-1zM7-9h1v9H7z"/><path class="c-roof o" d="M-10-9l10-5 10 5z"/></g>`;
/** krzew kaparowy na tarasie: zielony kopczyk z białymi kwiatami i pączkami */
const caper = (x: number, y: number) => `<path class="c-green2 o" d="M${x - 6} ${y}c-1-4 1-6 3-6 1-2 5-2 6 0 2 0 4 2 3 6z"/><path class="l" d="M${x - 2} ${y}v-4M${x + 2} ${y}v-3"/><path class="c-pink o" d="M${x - 3} ${y - 6.400}h2.200v1.800h-2.200zM${x + 2} ${y - 5}h2.200v1.800h-2.200z"/>`;
/** wiatrak solny: wieża i cztery żagle, które się obracają */
const windmill = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${tower(0, 0, 8, 18, 'c-white', 'dome', 'c-roof')}<g transform="translate(4 -17)"><g class="a-turn">${[0, 90, 180, 270].map((r) => `<path class="c-cream o" transform="rotate(${r})" d="M-.5 0v-12h4v9H.5v3z"/><path class="l" transform="rotate(${r})" d="M0 0v-12"/>`).join('')}</g></g></g>`;
/** czarna łódź tonnary: długa, z dziobem */
const tunaBoat = (x: number, y: number, s = 1, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><g class="a-bob"><path class="c-dark o" d="M-16 0h30l4-4-2 7H-13z"/><path class="c-red o" d="M-16 0h30v1.2h-30z"/><path class="c-wood o" d="M-4 0v-6h6v6z"/></g></g>`;
const anchor = (x: number, y: number) => `<path class="l" d="M${x} ${y}v10M${x - 3} ${y + 3}h6M${x - 4} ${y + 8}c1 3 3 4 4 4s3-1 4-4"/><circle class="c-dark" cx="${x}" cy="${y - 1}" r="1.2"/>`;

const VIG: Record<string, string> = {
  // Palermo: katedra z czterema wieżami, trzy czerwone kopuły (San Cataldo), palmy na nabrzeżu
  palermo: `
    <path class="c-stone o" d="M0 80V70h100v10z"/>
    <path class="c-ochre o" d="M10 70V42h46v28z"/>
    ${tower(4, 70, 8, 46, 'c-ochre', 'flat')}${tower(54, 70, 8, 46, 'c-ochre', 'flat')}${dome(33, 42, 8, 'c-ochre', 'c-copper2')}
    <path class="c-dark o" d="M28 70V58a5 5 0 0110 0v12zM16 62v-7a2.4 2.4 0 014.8 0v7zM46 62v-7a2.4 2.4 0 014.8 0v7z"/>
    <path class="c-cream o" d="M66 70V56h30v14z"/>${dome(72, 56, 4.4, 'c-cream', 'c-red')}${dome(81, 56, 4.4, 'c-cream', 'c-red')}${dome(90, 56, 4.4, 'c-cream', 'c-red')}
    <path class="c-dark o" d="M71 70v-6a2 2 0 014 0v6zM85 70v-6a2 2 0 014 0v6z"/>
    ${palm(61, 72, 0.9, 0)}${palm(99, 72, 0.8, -1.4)}`,
  // Catania: czarny kamień lawy pod dymiącą Etną, skrzynki bakłażanów i stragan z rybą przed targiem
  catania: `
    ${mountain(6, 52, 88, 44, 'c-rockg')}${smoke(50, 4, 3)}
    <path class="c-dark o" d="M0 80V52c20-4 44-4 66-1 14 2 26 2 34 0v29z"/>
    ${house(8, 62, 18, 14, 'c-stone3', 'c-roof')}${house(30, 60, 16, 17, 'c-stone3', 'c-brick2')}${house(50, 62, 20, 15, 'c-stone3', 'c-roof')}
    <path class="c-stone o" d="M0 80V74h100v6z"/>
    ${crate(6, 80, 12, 'c-purple')}${aubergine(9, 73)}${aubergine(13, 72)}${aubergine(16, 73)}${crate(22, 80, 12, 'c-purple')}${aubergine(25, 73)}${aubergine(29, 72)}
    ${table(48, 80, 44, 'c-white')}<path class="c-fish o" d="M54 70c3-3 8-3 11 0-3 3-8 3-11 0zM70 70c3-3 8-3 11 0-3 3-8 3-11 0z"/><path class="c-fish o" d="M62 66c3-3 8-3 11 0-3 3-8 3-11 0z"/><path class="c-white o" d="M84 69c2-2 5-2 7 0-2 2-5 2-7 0z"/>`,
  // pas wybrzeża pod Etną: kiosk z markizą, szklanka granity i brioche na ladzie, morze za nim
  granita: `
    ${sea(40)}${ripples([[4, 46], [30, 50, 8], [74, 46]])}
    ${mountain(52, 40, 46, 22, 'c-rockg', false)}
    <path class="c-sand o" d="M0 80V56h100v24z"/>
    <path class="c-cream o" d="M10 62V34h40v28z"/>${awning(7, 30, 46, 'c-lemon', 'c-white')}
    <path class="c-dark o" d="M16 62V44h14v18zM34 62V44h12v18z"/>
    <path class="c-wood o" d="M6 66h48v3H6z"/><path class="c-wood o" d="M8 69h2v11H8zM50 69h2v11h-2z"/>
    <path class="c-glassg o" d="M64 76l2-12h14l2 12z"/><path class="c-lemon o" d="M65.4 70h15.2l.6 6H64.8z"/><path class="l" d="M72 64v-6"/>
    <path class="c-bread o" d="M84 76c0-5 3-7 7-7s7 2 7 7z"/><path class="c-bread o" d="M88.5 69c0-2 1-3 2.5-3s2.500 1 2.500 3z"/>`,
  // Trapani: baseny solne (różowa i biała woda), pryzmy soli pod dachówką, wiatrak, miska kuskusu z rybą
  trapani: `
    ${sea(18)}${ripples([[6, 24], [60, 26, 8]])}
    <path class="c-sand o" d="M0 80V30h100v50z"/>
    <path class="c-pink o" d="M4 34h40l-3 12H8z"/><path class="c-water o" d="M48 34h46l-2 12H51z"/>
    <path class="c-pink o" d="M2 50h34l-2 10H6z"/><path class="c-water o" d="M40 50h54l-2 10H44z"/>
    <path class="l" d="M8 40h30M52 40h38M6 55h26M44 55h46"/>
    ${windmill(14, 48, 1.6)}
    ${saltHeap(56, 33, 0.9)}${saltHeap(76, 33, 0.8)}${saltHeap(22, 66, 1)}
    <ellipse class="c-white o" cx="70" cy="72" rx="16" ry="4"/><path class="c-cream o" d="M56 72c0-8 6-12 14-12s14 4 14 12z"/><path class="c-straw o" d="M60 66c2-2 6-3 10-3s8 1 10 3z"/><path class="c-fish o" d="M72 60c2-2 5-2 7 0-2 2-5 2-7 0z"/>`,
  // Bronte: drzewa pistacji na czarnej lawie, stok Etny z dymem, zielone orzechy w kiściach
  bronte: `
    ${mountain(0, 40, 100, 34, 'c-rockg')}${smoke(50, 4, 3)}
    <path class="c-dark o" d="M0 80V44c20-3 50-3 100 0v36z"/>
    <path class="c-lava o" d="M0 80V68c20-4 60-4 100 0v12z"/>
    ${tree(14, 62, 1.7, 'c-leaf', 0)}${tree(40, 66, 2, 'c-leaf', -1)}${tree(68, 62, 1.8, 'c-leaf', -2)}${tree(90, 68, 1.5, 'c-leaf', -0.5)}
    ${[[10, 52], [14, 54], [18, 52], [36, 55], [41, 58], [45, 55], [64, 51], [69, 53], [73, 51]].map(([x, y]) => `<circle class="c-lime o" cx="${x}" cy="${y}" r="1.7"/>`).join('')}`,
  // Marsala: baglio, czyli obwarowana farma z dziedzińcem, beczki pod dachem i niskie winnice przed nią
  marsala: `
    <path class="c-wheat o" d="M0 80V52h100v28z"/>
    <path class="c-ochre o" d="M8 62V30h84v32z"/><path class="c-roof o" d="M4 31l46-14 46 14z"/>
    <path class="c-dark o" d="M40 62V44a10 10 0 0120 0v18z"/>
    <path class="c-wood o" d="M42 62V52a8 8 0 0116 0v10z"/>
    <g class="a-bob"><ellipse class="c-wood o" cx="48" cy="58" rx="4.6" ry="4"/><ellipse class="c-brown o" cx="55" cy="58" rx="4.6" ry="4"/><path class="l" d="M45 54v8M52 54v8"/></g>
    <path class="c-dark o" d="M16 46h8v7h-8zM76 46h8v7h-8z"/>
    ${[[4, 74, 44, 8], [52, 74, 44, 8], [2, 79, 46, 7], [52, 79, 46, 7]].map(([x, y, w, n], i) => `<g class="a-sway" style="animation-delay:${-i * 0.7}s">${vines(x, y, w, n)}</g>`).join('')}`,
  // dolina Belice: gaj oliwny, zielone duże oliwki Nocellara w misce i butelka oliwy
  belice: `
    <path class="c-wheat o" d="M0 80V46c30-5 70-5 100 0v34z"/>
    ${olive(14, 64, 1.9, 0)}${olive(42, 60, 1.6, -1)}${olive(72, 64, 2, -2)}${olive(92, 58, 1.4, -0.5)}
    <path class="c-redearth o" d="M0 80V70c30-3 70-3 100 0v10z"/>
    <path class="c-white o" d="M22 80c0-6 5-9 14-9s14 3 14 9z"/>${[[28, 73], [33, 71.4], [38, 72], [43, 73], [31, 74.6], [37, 75], [41, 75]].map(([x, y]) => `<ellipse class="c-leaf o" cx="${x}" cy="${y}" rx="2.4" ry="1.8"/>`).join('')}
    <path class="c-glassg o" d="M66 80V66h6v14zM67.600 66v-5h2.800v5z"/><path class="c-olive o" d="M66 76V68h6v8z"/>`,
  // Scopello: dawna tonnara w zatoczce, skalne iglice w wodzie, czarne łodzie i kotwice na nabrzeżu
  tonnara: `
    ${sea(30)}${ripples([[4, 44], [36, 50, 8], [66, 56], [80, 44, 8]])}
    <path class="c-cliff o" d="M62 56l5-22 6 3 4-10 6 12 4-3 6 20z"/><path class="c-cliff2 o" d="M82 56l4-14 5 2 4-8 4 22z"/>
    <path class="c-sand o" d="M0 80V52c10-2 28-2 38 0l4 28z"/>
    <path class="c-stone o" d="M4 56V36h34v20z"/><path class="c-roof o" d="M1 37l20-12 20 12z"/><path class="c-brick o" d="M30 40V22h6v18z"/><path class="c-brick2 o" d="M29 22h8v2.600h-8z"/>
    <path class="c-dark o" d="M10 56V44a4 4 0 018 0v12zM22 56V46h8v10z"/>
    ${anchor(8, 62)}${anchor(18, 64)}${tunaBoat(56, 70, 1, 1)}${tunaBoat(80, 74, 0.9, -1)}`,
  // Salina: tarasy z kamienia na sucho z krzewami kaparów, Stromboli dymiący za wodą, łódź
  eolie: `
    ${sea(46)}${ripples([[4, 66], [30, 70, 8], [74, 68]])}
    <path class="c-rockg o" d="M54 46l12-26 12 26z"/>${smoke(66, 18, 2.6)}
    <path class="c-green o" d="M0 80V40c14-12 36-14 52-4 8 4 12 8 14 12v32z"/>
    <path class="c-stone2 o" d="M6 58c12-3 30-3 46 0v2c-16-3-34-3-46 0zM12 68c12-3 28-3 40 0v2c-12-3-28-3-40 0z"/>
    ${caper(14, 56)}${caper(28, 55)}${caper(42, 56)}${caper(20, 66)}${caper(36, 66)}
    ${boat(80, 72, 1, 1, 'c-wood', 'c-blue', 0)}`,
  // Mondello: Monte Pellegrino nad plażą, budka na palach w morzu, stragan z ośmiornicą i cytryną
  mondello: `
    ${mountain(0, 46, 80, 40, 'c-rockg', false)}
    ${sea(46, 50)}${ripples([[58, 54], [76, 58, 8]])}
    <path class="c-sand o" d="M0 80V52c20-4 48-4 100 0v28z"/>
    <path class="c-wood o" d="M62 54v10h1.6V54zM78 54v10h1.6V54zM86 54v10h1.600V54z"/>
    <path class="c-white o" d="M58 54V40h32v14z"/><path class="c-blue o" d="M56 40h36l-4-6H60z"/><path class="c-glass o" d="M62 44h6v6h-6zM72 44h6v6h-6z"/>
    ${table(6, 80, 52, 'c-white')}${awning(4, 52, 56, 'c-blue', 'c-white')}<path class="c-wood o" d="M6 52h1.600v28H6zM58 52h1.600v28H58z"/><g class="a-bob">${octopus(32, 71)}</g>`,
  // Modica: barokowe miasto na zboczu, kopuły i dzwonnica, tabliczka czekolady z ziarnistym cukrem na pierwszym planie
  modica: `
    <path class="c-green o" d="M0 80V30c24-8 58-6 100 8v42z"/>
    ${house(60, 38, 14, 12, 'c-ochre', 'c-roof')}${house(76, 34, 12, 12, 'c-cream', 'c-roof')}${house(46, 46, 16, 12, 'c-cream', 'c-roof')}
    ${house(28, 54, 18, 14, 'c-ochre', 'c-roof')}${house(8, 60, 16, 14, 'c-cream', 'c-roof')}${house(66, 52, 18, 14, 'c-ochre', 'c-brick2')}
    ${tower(86, 50, 8, 28, 'c-cream', 'pyr', 'c-copper2')}${dome(52, 46, 6, 'c-cream', 'c-copper2')}
    <path class="c-stone o" d="M0 80V70h100v10z"/>
    <path class="c-choc o" d="M24 79l4-12h44l4 12z"/><path class="l" d="M36 67l-2 12M48 67v12M60 67l2 12M26 73h48"/>
    <circle class="c-sand" cx="32" cy="70" r=".8"/><circle class="c-sand" cx="44" cy="74" r=".8"/><circle class="c-sand" cx="56" cy="71" r=".8"/><circle class="c-sand" cx="66" cy="75" r=".8"/>${flakes([[32, 50], [44, 46], [56, 50], [68, 46]], 'c-sand', 1.7)}`,
  // płaskowyż Ragusy: krowy między murami z kamienia na sucho, bloki Ragusano zawieszone parami na belce
  ragusano: `
    <path class="c-green o" d="M0 80V40c30-6 70-6 100 0v40z"/>
    ${dryWall(0, 52, 100, 4)}${dryWall(0, 64, 58, 4)}
    ${cow(20, 50, 0.9, 1, 0, 'c-cow')}${cow(44, 49, 0.85, -1, -2, 'c-brown', false)}${cow(78, 50, 0.8, 1, -1)}
    <path class="c-wood o" d="M60 80V50h1.600v30zM96 80V50h1.600v30zM60 50h37.600v1.600H60z"/>
    ${[66, 76, 86].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.6}s"><path class="l" d="M${x} 51.600v3M${x + 4} 51.600v3"/><path class="c-cheese o" d="M${x - 2.400} 54.600h5.600v14h-5.600z"/><path class="c-cheese o" d="M${x + 1.800} 54.600h5.600v14h-5.600z"/><path class="l" d="M${x - 2.400} 60h9.800"/></g>`).join('')}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.6} ${y + 1}l1.6-2.8 1.6 2.8z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'palermo', code: '19', name: 'Sicilia',
  // nazwa cieśniny niżej: na telefonie zasłaniała ją karteczka Castelvetrano
  geo: { ...GEO, areas: { ...GEO.areas, 'Canale di Sicilia': [-52, 118] } },
  bands: ['150', '400', '800', '1300', '2200'],
  vig: VIG,
  vigW: 34, ui: 1.4,
  spots: {
    catania: { vig: 'catania', off: [66, 26], name: 'Catania' },
    granita: { vig: 'granita', off: [60, -14], name: 'Acireale' },
    trapani: { vig: 'trapani', off: [-40, -4], name: 'Trapani' },
    bronte: { vig: 'bronte', off: [-4, -36], name: 'Bronte' },
    marsala: { vig: 'marsala', off: [-34, 14], name: 'Marsala' },
    belice: { vig: 'belice', off: [4, 34], name: 'Castelvetrano' },
    tonnara: { vig: 'tonnara', off: [-30, -34], name: 'Scopello' },
    eolie: { vig: 'eolie', off: [14, -32], name: 'Salina' },
    mondello: { vig: 'mondello', off: [-30, -44], name: 'Mondello' },
    modica: { vig: 'modica', off: [40, 24], name: 'Modica' },
    ragusano: { vig: 'ragusano', off: [-32, 30], name: 'Ragusa' },
    ballaro: { stamp: [34, -26], short: 'Ballarò' },
    meusa: { stamp: [54, -26], short: 'Meusa' },
    friggitoria: { stamp: [74, -26], short: 'Friggitoria' },
    cala: { stamp: [94, -26], short: 'La Cala' },
    pasticceria: { stamp: [114, -26], short: 'Pasticceria' },
  },
  cityVig: 'palermo', cityOff: [4, -46],
  // lupa starego miasta na morzu nad Palermo; miejsce na nią na mapie kraju robi FOCUS_FRAME w src/main.ts
  inset: {
    off: [-6, -101], r: 48, center: [13.3620, 38.1163], span: 1.05, title: 'Palermo · centro',
    // punkty z OpenStreetMap, lekko rozsunięte. Kiosk z meusą i friggitoria nie mają w opisie adresu: stoją tam, gdzie to
    // danie sprzedają (Antica Focacceria San Francesco, targ Capo)
    at: {
      ballaro: [13.3598, 38.1109], // Piazza Ballarò
      meusa: [13.3678, 38.1158], // przy San Francesco
      friggitoria: [13.3545, 38.1190], // Mercato del Capo
      cala: [13.3662, 38.1192], // nabrzeże La Cala
      pasticceria: [13.3626, 38.1147], // Piazza Bellini
    },
    sea: [[13.3694, 38.1300], [13.3693, 38.1233], [13.3689, 38.1223], [13.3680, 38.1213], [13.3671, 38.1203], [13.3669, 38.1198], [13.3674, 38.1191], [13.3683, 38.1191], [13.3693, 38.1201],
      [13.3713, 38.1206], [13.3741, 38.1190], [13.3761, 38.1172], [13.3775, 38.1158], [13.3900, 38.1158], [13.3900, 38.1300]],
    // Cassaro (Porta Nuova – Porta Felice) i Via Maqueda, przecięte na Quattro Canti
    streets: [[[13.3527, 38.1121], [13.3614, 38.1157], [13.3713, 38.1196]], [[13.3575, 38.1199], [13.3614, 38.1157], [13.3660, 38.1106]]],
    labels: [['IL CAPO', 13.3560, 38.1152], ['VUCCIRIA', 13.3622, 38.1206], ['ALBERGHERIA', 13.3560, 38.1130], ['KALSA', 13.3692, 38.1118]],
  },
  areas: ['Madonie', 'Nebrodi', 'Iblei', 'Peloritani'],
  towns: { messina: 'Messina', siracusa: 'Siracusa', agrigento: 'Agrigento', enna: 'Enna', caltanissetta: 'Caltanissetta' },
  outAreas: ['Calabria'], seas: ['Mar Tirreno', 'Mar Ionio', 'Canale di Sicilia'],
  decor: peak('etna', 'Etna', 2.4, 1.2)
    + `<g color="#3b2a1c">${compass(-186, 58, 1.2)}</g>${scaleBar(40, 138, '#3b2a1c')}<g filter="url(#fm-stickC)">${mapBoat(150, 100, 0.4)}${mapBoat(26, 112, 0.36)}</g>`,
  titleAt: [22, -150], // nad Liparami: na telefonie róg kadru jest ucięty
  frames: ['fm-frame-maiolica', 'fm-frame-maiolica fm-frame-lemon'],
  frame: [-205, -216, 215, 165],
};
