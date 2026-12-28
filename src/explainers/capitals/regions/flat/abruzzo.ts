// Abruzja jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-104 (D-035) domyślna plansza stolicy
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy).
// Tagi i treści z planszy L’Aquili (cities/laquila.ts), punkty miejsc z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/abruzzo.flat.json (scripts/flat-map/build.mjs), miasta,
// Corno Grande (2912 m) i Monte Amaro (2793 m, tagi ele) z OpenStreetMap. Jezioro Campotosto nie wychodzi z DEM
// (zapora, tafla zbyt mała na tę rozdzielczość), więc jest tylko w winiecie. Umowne: kolory, rysunki, przesunięcia
// naklejek, dwie pieczątki miasta na południowy zachód od L’Aquili (tratturo to fasada Collemaggio, bo nie ma dania).
// Rysunki idą za opisami tagów i planszy: miasto na wzgórzu nad Aterno pod Gran Sasso; zapora i jezioro, wieś
// i przekrojona mortadella z białą słoniną w Campotosto; miasto między dwiema rzekami i scrippelle na talerzu
// w Teramo; płaskowyż pod Gran Sasso, stada i kiosk z rynienką żaru i arrosticini; ujście rzeki, piaszczyste plaże
// i parrozzo w Pescarze; stare miasto na cyplu, trabocco na palach z siecią i ventricina w Vasto; wieś na zboczu,
// fioletowe krokusy i sito nad żarem w Navelli; miasto pod Maiellą i Morrone, kolorowe confetti w miedzianym kotle w Sulmonie.
import GEO from '../data/abruzzo.flat.json';
import { compass, scaleBar } from './art';
import { house, mountain, ripples, salame, sea, sheep, smoke, table, tower, flakes, bird, sailboat } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Abruzzo as a paper map, north at the top: the land cut from stacked sheets of paper, darkest on the Gran Sasso and the Maiella, the highest mountains of the Apennines, and pale on the hills that fall to the Adriatic, with the neighbours left as one pale sheet. The pictures of the places are drawn much larger than they really are, and L’Aquila’s own places are two stamps beside the city. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Abruzzo with north at the top: the dark massifs of the Gran Sasso and the Maiella with Corno Grande and Monte Amaro marked, and green hills falling to the Adriatic on the east; Lazio, Marche and Molise are pale. Paper stickers mark the food places: L’Aquila on its hill under the Gran Sasso, with two stamps beside it, one the red-and-white front of Collemaggio for the tratturo; a dam and lake with a cut mortadella at Campotosto; Teramo between its rivers with a plate of scrippelle; flocks and a kiosk grilling arrosticini on Campo Imperatore; a sandy river mouth and a parrozzo at Pescara; a trabocco on piles below the old town and a ventricina at Vasto; purple saffron flowers and a sieve over embers at Navelli; and a copper pan of coloured confetti under the mountains at Sulmona.';

/** pieczątka tratturo: fasada Collemaggio w biało-czerwone pasy, rozeta nad portalem (miejsce bez dania) */
const COLLEMAGGIO = '<path class="c-white o" d="M2 18V6h16v12z"/>' + [0, 1, 2, 3, 4, 5].map((i) => `<path class="c-pink o" d="M${2 + (i % 2) * 8} ${6 + Math.floor(i / 2) * 4}h8v2h-8z"/>`).join('') + '<circle class="c-white o" cx="10" cy="9.4" r="2.4"/><path class="c-dark o" d="M8 18v-4a2 2 0 014 0v4z"/>';
/** krokus szafranowy: sześć fioletowych płatków i czerwone znamiona */
const crocus = (x: number, y: number) => `<path class="c-green2 o" d="M${x - 0.3} ${y}v-3h.6v3z"/><path class="c-purple o" d="M${x} ${y - 6}c1.6 0 2.4 1.4 2 3h-4c-.4-1.6.4-3 2-3z"/><path class="c-red" d="M${x - 0.6} ${y - 6}l.6-1.4.6 1.4" stroke="#b83b2a" stroke-width=".7" fill="none"/>`;
/** cukierek confetti (migdał w lukrze) */
const confetto = (x: number, y: number, c: string) => `<ellipse class="${c} o" cx="${x}" cy="${y}" rx="1.6" ry="1.1"/>`;

const VIG: Record<string, string> = {
  // L’Aquila: miasto na wzgórzu w kotlinie nad Aterno, Gran Sasso ze śniegiem w tle
  laquila: `
    ${mountain(0, 50, 60, 42, 'c-rockg', true)}${mountain(36, 50, 64, 46, 'c-rockg', true)}
    <path class="c-green o" d="M0 80V50h100v30z"/>
    <path class="c-green2 o" d="M10 70c8-12 22-18 40-18s32 6 40 18z"/>
    ${house(22, 62, 12, 10, 'c-stone2', 'c-roof')}${house(34, 58, 12, 14, 'c-cream', 'c-roof')}${house(56, 58, 12, 12, 'c-stone2', 'c-roof')}${house(68, 62, 12, 10, 'c-cream', 'c-roof')}
    ${tower(47, 58, 8, 22, 'c-stone', 'pyr')}<path class="c-stone3 o" d="M16 70h68v-3H16z"/>
    <path class="c-water o" d="M0 76c20-3 40 2 60-1s30-1 40 1v4H0z"/>${bird(50, 26, 2)}${ripples([[8, 78], [44, 78, 9], [78, 78, 9]])}`,
  // Campotosto: zapora i jezioro między górami, wieś, przekrojona mortadella z białą słoniną
  campotosto: `
    ${mountain(0, 46, 52, 30, 'c-rockg', true)}${mountain(44, 46, 56, 34, 'c-rockg', false)}
    <path class="c-water o" d="M0 58V44h100v14z"/>${ripples([[14, 50, 8], [60, 52, 6]])}<path class="c-concrete o" d="M70 58V46h30v12z"/><path class="l" d="M70 50h30M70 54h30"/>
    <path class="c-green o" d="M0 80V58h100v22z"/>
    ${house(4, 70, 14, 10, 'c-stone2', 'c-roof')}${house(18, 70, 12, 12, 'c-cream', 'c-roof')}
    ${table(40, 80, 50)}<ellipse class="c-pink o" cx="56" cy="69" rx="10" ry="4"/><path class="c-white o" d="M53 66.6h6v4.8h-6z"/><path class="c-salame o" d="M72 70c0-3 3-5 7-5s7 2 7 5-3 3-7 3-7 0-7-3z"/>${smoke(24, 57, 3)}`,
  // Teramo: stare miasto między dwiema rzekami, scrippelle na głębokim talerzu z pecorino
  teramo: `
    <path class="c-green o" d="M0 80V46h100v34z"/>
    <path class="c-water o" d="M0 50c20 6 30 14 40 30h-6C26 66 16 58 0 54zM100 52c-20 6-34 14-44 28h6c10-12 22-20 38-24z"/>
    ${house(32, 58, 12, 12, 'c-stone2', 'c-roof')}${house(44, 56, 12, 14, 'c-cream', 'c-roof')}${house(56, 58, 10, 12, 'c-stone2', 'c-roof')}${tower(48, 46, 6, 16, 'c-stone', 'pyr')}
    ${table(26, 80, 48)}<ellipse class="c-white o" cx="50" cy="71" rx="14" ry="3"/><ellipse class="c-cream o" cx="50" cy="70" rx="10" ry="2"/><path class="l" d="M42 70.4c3-1 13-1 16 0M44 69.4c3-.6 9-.6 12 0"/>${smoke(50, 67, 3.4)}`,
  // Campo Imperatore: płaski płaskowyż pod Gran Sasso, owce, kiosk z rynienką żaru i szaszłykami
  imperatore: `
    ${mountain(0, 46, 70, 40, 'c-rockg', true)}${mountain(50, 46, 50, 30, 'c-rockg', true)}
    <path class="c-straw o" d="M0 80V46h100v34z"/><path class="l" d="M10 54h20M50 58h24M6 64h14"/>
    ${sheep(14, 62, 0.7, 1, 0)}${sheep(26, 60, 0.6, -1, -1)}${sheep(36, 63, 0.65, 1, -2)}${sheep(46, 61, 0.6, -1, -3)}
    <path class="c-wood o" d="M58 76V58h36v18z"/><path class="c-red o" d="M56 58h40l-3-5H59z"/>
    <path class="c-dark o" d="M8 76h44v3H8z"/><path class="c-fire o" d="M10 76h40v-1.4H10z"/>${[12, 16, 20, 24, 28, 32, 36, 40, 44, 48].map((x) => `<path class="c-wood o" d="M${x} 74.6l2-6 .6.2-2 6z"/><path class="c-ham o" d="M${x + 1} 71.4h1.6v-2.4h-1.6z"/>`).join('')}${smoke(30, 66, 2)}`,
  // Pescara: ujście rzeki do morza, niskie piaszczyste plaże, parrozzo (półkula, żółte z czekoladą) na stole
  pescara: `
    ${sea(40)}${ripples([[8, 46], [44, 44, 8], [80, 48]])}${sailboat(72, 45, 0.8)}
    <path class="c-sand o" d="M0 58c30-4 70-4 100 0V50c-30-4-70-4-100 0z"/><path class="c-water o" d="M42 80V52h12v28z"/>
    <path class="c-green o" d="M0 80V58c14-1 28-1 42 0v22zM54 80V58c16-1 32-1 46 0v22z"/>
    ${house(4, 68, 14, 12, 'c-cream', 'c-roof')}${house(80, 68, 14, 14, 'c-yellow', 'c-roof')}
    ${table(58, 80, 22)}<path class="c-choc o" d="M62 72c0-5 3-7 7-7s7 2 7 7z"/><path class="c-yellow o" d="M63.4 72c0-.8 2-1.2 5.6-1.2s5.6.4 5.6 1.2z"/>`,
  // Vasto: stare miasto na cyplu nad morzem, trabocco na palach z ramionami i siecią, kładka do brzegu, ventricina
  vasto: `
    ${sea(52)}${ripples([[6, 60], [30, 64, 7], [86, 66]])}
    <path class="c-cliff o" d="M48 80V48c10-8 30-10 52-8v40z"/>${house(56, 48, 12, 12, 'c-cream', 'c-roof')}${house(68, 46, 12, 14, 'c-stone2', 'c-roof')}${tower(82, 46, 8, 20, 'c-stone', 'pyr')}
    <path class="c-wood o" d="M8 62h28v2H8z"/>${[10, 18, 26, 34].map((x) => `<path class="c-wood o" d="M${x} 64h1.2v12H${x}z"/>`).join('')}<path class="c-wood o" d="M36 62.6h14v1.2H36z"/>
    <path class="l" d="M12 62L2 48M30 62l12-14M2 48h40"/><g class="a-bob"><path class="c-white" d="M4 50h36v4c-4 4-28 4-36 0z" opacity=".55"/></g>
    ${salame(60, 64, 'c-salame', 12)}`,
  // Navelli: wieś na południowym zboczu wzgórza, pole fioletowych krokusów, sito ze znamionami nad żarem
  navelli: `
    <path class="c-green2 o" d="M0 56c16-18 40-28 60-26 20 2 34 12 40 22v28H0z"/>
    ${house(26, 46, 10, 10, 'c-stone2', 'c-roof')}${house(36, 42, 10, 14, 'c-cream', 'c-roof')}${house(46, 40, 10, 12, 'c-stone2', 'c-roof')}${tower(56, 38, 6, 16, 'c-stone', 'pyr')}
    <path class="c-green o" d="M0 80V58c30-4 70-4 100 0v22z"/>
    ${[0, 1, 2].map((r) => `<g${r ? ` class="a-bob" style="animation-delay:${-r * 1.3}s"` : ''}>${Array.from({ length: 9 }, (_, i) => crocus(4 + i * 8 + (r % 2) * 4, 66 + r * 6)).join('')}</g>`).join('')}
    <path class="c-dark o" d="M80 80v-4h16v4z"/><path class="c-fire o" d="M82 76h12v-1.4H82z"/><path class="c-wood o" d="M80 73h16v1.4H80z"/><path class="c-red o" d="M84 72.4h8v.8h-8z"/>${smoke(88, 70, 3)}`,
  // Sulmona: miasto pod Maiellą i Morrone, miedziany kocioł z kolorowymi confetti
  sulmona: `
    ${mountain(0, 50, 54, 40, 'c-rockg', true)}${mountain(40, 50, 60, 44, 'c-rockg', true)}
    <path class="c-green o" d="M0 80V50h100v30z"/>
    ${house(4, 64, 12, 12, 'c-stone2', 'c-roof')}${house(16, 64, 12, 16, 'c-cream', 'c-roof')}${tower(30, 64, 8, 24, 'c-stone', 'pyr')}${house(40, 64, 12, 12, 'c-stone2', 'c-roof')}
    <path class="c-copper o" d="M60 80c0-8 6-14 16-14s16 6 16 14z"/><path class="c-copper2 o" d="M58 66h36v2H58z"/>
    ${[[66, 70, 'c-white'], [70, 72, 'c-pink'], [74, 70, 'c-sky'], [78, 72, 'c-red'], [82, 70, 'c-white'], [86, 72, 'c-pink'], [72, 75, 'c-sky'], [80, 75, 'c-white']].map(([x, y, c]) => confetto(+x, +y, `${c}`)).join('')}
    ${table(4, 80, 40)}${[10, 16, 22, 28, 34].map((x, i) => confetto(x, 70.4, ['c-white', 'c-pink', 'c-sky', 'c-red', 'c-white'][i])).join('')}${flakes([[66, 46], [74, 42], [82, 46]], 'c-white', 1.9)}${flakes([[70, 41], [78, 46], [87, 42]], 'c-pink', 1.9)}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number, end = false) => { const [x, y] = M[k];
  return `<path d="M${x - 1.4} ${y + 0.9}l1.4-2.5 1.4 2.5z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}"${end ? ' text-anchor="end"' : ''}>${label}</text>`; };
const { poly } = (() => { const [c0, c1] = GEO.center; const kx = 111.32 * Math.cos((c0 * Math.PI) / 180);
  return { poly: (pts: number[][]) => `M${pts.map(([lon, lat]) => `${((lon - c1) * kx).toFixed(1)} ${(-(lat - c0) * 110.99).toFixed(1)}`).join('L')}Z` }; })();

export const REGION: FlatRegion = {
  city: 'laquila', code: '13', name: 'Abruzzo',
  geo: GEO,
  bands: ['300', '800', '1300', '1800', '2400'],
  vig: VIG,
  vigW: 26, ui: 1,
  spots: {
    campotosto: { vig: 'campotosto', off: [-26, -26] },
    teramo: { vig: 'teramo', off: [16, -26] },
    imperatore: { vig: 'imperatore', off: [30, -14], name: 'Campo Imperatore' },
    pescara: { vig: 'pescara', off: [26, -8] },
    vasto: { vig: 'vasto', off: [26, 4] },
    navelli: { vig: 'navelli', off: [-2, 34] },
    sulmona: { vig: 'sulmona', off: [30, 22] },
    trattoria: { stamp: [-20, 20], short: 'Chitarra' },
    tratturo: { stamp: [0, 26], short: 'Tratturo', glyph: COLLEMAGGIO },
  },
  cityVig: 'laquila', cityOff: [-36, -8],
  areas: ['Maiella'],
  towns: { chieti: 'Chieti' },
  outAreas: ['Lazio', 'Marche', 'Molise'], seas: ['Mare Adriatico'],
  decor: peak('cornogrande', 'Corno Grande 2912 m', -2.4, 1, true) + peak('amaro', 'Monte Amaro 2793 m', 2.2, 1)
    + `<g color="#3b2a1c">${compass(-95, 75, 1)}</g>${scaleBar(60, -90, '#fbf4e4')}`,
  frame: [-113, -98, 123, 98],
  frames: ['castelli', 'presentosa'].map((f) => `fm-crest fm-frame-cuori fm-frame-${f}`),
  // granica lądowa z Marche, Lazio i Molise: bez wybrzeża Adriatyku
  borderClip: poly([[12.8, 41.5], [12.8, 43.2], [13.85, 43.2], [13.88, 42.88], [13.98, 42.7], [14.1, 42.53], [14.2, 42.45], [14.38, 42.35], [14.5, 42.23], [14.68, 42.12],
    [14.75, 42.03], [15.2, 41.7], [15.2, 41.5]]),
};
