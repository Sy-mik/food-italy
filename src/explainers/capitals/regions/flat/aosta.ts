// Dolina Aosty jako mapa z papieru (regions/flat), B-126 (D-049, D-050): pierwsza mapa tego regionu i domyślna plansza
// stolicy bez planszy 3×3 (cities/aosta.ts; ?board3x3 jej nie przywraca) oraz spód płynnego przybliżania mapy Włoch
// (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts; naklejki dostają miejsca z `vig`, `name` to podpis z tagu).
// Tagi i treści z B-125 (four-regions.ts, VALLE_D_AOSTA), punkty miejsc z `at` tamtego pliku (it.wikipedia i OSM, `atSrc`).
//
// Z danych: arkusze wysokości z regions/data/aosta.flat.json (scripts/flat-map/build.mjs, kafle Tilezen), granica regionu
// z ISTAT, szczyty (Monte Bianco, Cervino, Gran Paradiso) jako punkty [długość, szerokość] w regions.mjs
// (bez wysokości w podpisach). Region nie ma morza, więc przerywana granica biegnie dookoła. Umowne: kolory, rysunki,
// przesunięcia naklejek, dwie pieczątki w Aoście. Rysunki idą za opisami tagów (`draw` w four-regions.ts to podpowiedź,
// nie fakt): kręgi fontiny w dawnej kopalni Frissonière i krowy valdostana na hali, seupa w garnku (Valpelline); beczka
// z płatami słoniny i ziołami nad wsią w dolinie (Arnad); szynka na posłaniu z siana i deska z mocettą w górskiej wsi
// (Saint-Rhémy-en-Bosses). Arco di Augusto w winiecie stolicy nie jest z tagów (dodany, jak gondola w Wenecji).
import GEO from '../data/aosta.flat.json';
import { compass, scaleBar } from './art';
import { barrel, cheeseShelf, cow, fir, ham, house, mountain, tower, smoke } from './kit';
import { VALLE_D_AOSTA as P } from './four-regions';
import type { FlatRegion } from './region';

export const LEDE = 'All of the Aosta Valley as a paper map, north at the top: the land cut from stacked sheets of paper, pale along the Dora Baltea and darker up the side valleys to the Mont Blanc, the Matterhorn and the Gran Paradiso, with France, Switzerland and Piedmont left as one pale sheet. The pictures of the places are drawn much larger than the places themselves.';
export const ALT = 'Paper-cut map of the Aosta Valley with north at the top: the main valley runs east to west and the highest sheets lie dark around it, with the Mont Blanc on the western border, the Matterhorn in the north and the Gran Paradiso in the south marked; France, Switzerland and Piedmont are pale. Paper stickers mark the food places: Aosta with the Arch of Augustus, Valpelline with a cheese store in an old mine, Arnad with a tub of cured lard and Saint-Rhémy-en-Bosses with a ham on hay.';

const VIG: Record<string, string> = {
  // Aosta: Arco di Augusto (jeden łuk, attyka, schody) pod ośnieżonymi górami, dwa świerki
  aosta: `
    ${mountain(0, 52, 56, 34, 'c-rockg', true)}${mountain(40, 52, 60, 28, 'c-rock', true)}
    <path class="c-green o" d="M0 80V58c30-6 70-6 100 0v22z"/>
    ${fir(10, 70, 0.9)}${fir(90, 70, 0.9, 1)}
    <path class="c-stone o" d="M26 74h48v4H26z"/><path class="c-stone2 o" d="M30 74V40h40v34z"/>
    <path class="c-stone3 o" d="M28 40h44v-4H28z"/><path class="c-stone2 o" d="M33 36V28h34v8z"/><path class="c-stone3 o" d="M31 28h38v-3H31z"/>
    <path class="c-dark o" d="M42 74V56a8 8 0 0116 0v18z"/>${[34, 62].map((x) => `<path class="c-stone3 o" d="M${x} 74V46h4v28z"/>`).join('')}
    <path class="l" d="M36 32h28"/>`,
  // Arnad: wieś w dolinie pod zielonym zboczem, drewniana kadź z płatami słoniny i ziołami, szałwia i rozmaryn
  arnad: `
    <path class="c-green2 o" d="M0 80V34c18-8 34-8 52 0v46z"/><path class="c-green o" d="M30 80V50c24-12 50-12 70 0v30z"/>
    ${house(54, 56, 12, 10, 'c-stone2', 'c-roof')}${house(68, 54, 10, 9, 'c-cream', 'c-roof')}${tower(82, 56, 6, 14, 'c-stone', 'pyr')}
    ${fir(8, 54, 0.8)}${fir(20, 50, 0.7, 1)}
    <ellipse class="c-wood o" cx="30" cy="70" rx="24" ry="8"/><path class="c-wood o" d="M6 70v8c0 4 10 6 24 6s24-2 24-6v-8c0 4-10 6-24 6S6 74 6 70z"/>
    <path class="c-fat o" d="M12 68c4-5 12-7 18-7s14 2 18 7c-4 5-12 7-18 7s-14-2-18-7z"/><path class="c-white o" d="M16 66c4-3 9-4 14-4s10 1 14 4c-4 3-9 4-14 4s-10-1-14-4z"/>
    <path class="l" d="M20 66h8M32 65h10M24 69h10"/>
    <path class="c-green o" d="M8 64c-3-4-2-8 1-10 2 3 2 7-1 10zM14 62c-2-5-1-9 2-11 1 4 1 8-2 11z"/><path class="c-leaf o" d="M48 62c3-3 8-3 10-1-2 3-7 4-10 1z"/>${smoke(60, 44, 3)}`,
  // Valpelline: wejście do starej kopalni w zboczu, regał z kręgami fontiny w środku, krowy valdostana na hali, garnek seupy
  valpelline: `
    ${mountain(30, 46, 70, 38, 'c-rockg', true)}
    <path class="c-green o" d="M0 80V46c14-6 30-6 44 0v34z"/><path class="c-green2 o" d="M44 80V52c20-6 40-6 56 0v28z"/>
    <path class="c-cliff o" d="M6 80V44c0-10 10-16 20-16s20 6 20 16v36z"/><path class="c-dark o" d="M14 80V46c0-6 5-10 12-10s12 4 12 10v34z"/>
    ${cheeseShelf(17, 76, 2, 3, 8, 3.6)}
    <path class="c-stone3 o" d="M2 80h48v-2H2z"/>
    ${cow(62, 72, 0.9, 1, 0)}${cow(82, 78, 0.85, -1, -2)}
    <path class="c-copper o" d="M88 80c-1-4 2-7 6-7s6 3 5 7z"/><path class="c-cream o" d="M89 73.6h9v1.2h-9z"/>`,
  // Saint-Rhémy-en-Bosses: wieś wysoko pod śnieżnymi szczytami, kościół, szynka na posłaniu z siana, deska z cienkimi plastrami mocetty
  bosses: `
    ${mountain(0, 46, 60, 40, 'c-rockg', true)}${mountain(44, 46, 56, 32, 'c-rock', true)}
    <path class="c-green o" d="M0 80V50c30-8 70-8 100 0v30z"/>
    ${house(6, 58, 12, 10, 'c-stone2', 'c-roof')}${tower(20, 58, 6, 16, 'c-stone', 'pyr')}${house(28, 58, 10, 9, 'c-cream', 'c-roof')}${fir(46, 60, 0.8)}
    <path class="c-straw o" d="M4 80c0-6 10-9 24-9s24 3 24 9z"/><path class="l" d="M10 76l6-2M20 74l8-2M32 76l8-2M24 78l6-1"/>
    ${ham(22, 54, 0.8)}${ham(36, 56, 0.7)}
    <path class="c-wood o" d="M58 80v-4h38v4z"/><path class="c-wood o" d="M60 76c0-3 4-5 8-5h20c4 0 8 2 8 5z"/>
    ${[64, 72, 80, 88].map((x) => `<path class="c-ham o" d="M${x} 74c0-3 2-4 4-4s4 1 4 4z"/>`).join('')}<path class="l" d="M66 73h4M74 73h4M82 73h4"/>${smoke(33, 47, 3)}`,
};

const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.2} ${y + 0.8}l1.2-2.1 1.2 2.1z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'aosta', code: '02', name: "Valle d'Aosta",
  geo: GEO,
  bands: ['600', '1300', '2000', '2800', '3600'],
  vig: VIG,
  vigW: 20, ui: 0.7,
  spots: {
    arnad: { vig: 'arnad', at: P.at.arnad, off: [8, 18], name: 'Arnad' },
    valpelline: { vig: 'valpelline', at: P.at.valpelline, off: [-6, -28], name: 'Valpelline' },
    bosses: { vig: 'bosses', at: P.at.bosses, off: [-24, -18], name: 'Saint-Rhémy' },
    forno: { stamp: [12, 8], short: 'Tegole' },
    trattoria: { stamp: [26, 8], short: 'Carbonade' },
  },
  cityVig: 'aosta', cityOff: [-22, 18],
  areas: ['Bassa Valle', 'Monte Rosa'],
  towns: {},
  outAreas: ['France', 'Switzerland', 'Piemonte'], seas: [],
  decor: peak('biancoMonte', 'Monte Bianco', 1.6, 4) + peak('cervino', 'Cervino', 2.2, 3.6) + peak('granParadiso', 'Gran Paradiso', 1.8, 2.2)
    + `<g color="#3b2a1c">${compass(60, 46, 0.8)}</g>${scaleBar(-62, 48, '#3b2a1c')}`,
  frame: [-66, -62, 66, 58],
  frames: ['cogne', 'rosone'].map((f) => `fm-crest fm-frame-leone-ao fm-frame-${f}`),
  // granica ze wszystkich stron: region nie ma wybrzeża
  borderBox: [-400, -400, 400, 400],
};
