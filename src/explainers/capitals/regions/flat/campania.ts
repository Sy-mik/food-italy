// Kampania jako mapa z papieru (regions/flat): noc 12/13 grudnia 2026, od B-103 (D-035) domyślna plansza Neapolu
// (?board3x3 przywraca planszę 3×3) i spód płynnego przybliżania mapy Włoch (src/map/seamless.ts, SEAMLESS_REGIONS w main.ts;
// naklejki dostają miejsca z `vig`, `name` to podpis z planszy). Tagi i treści z planszy Neapolu (cities/napoli.ts), punkty
// miejsc z plot-geo.ts.
//
// Z danych: wybrzeże i arkusze wysokości z regions/data/campania.flat.json (scripts/flat-map/build.mjs), miasta i Monte
// Cervati (1899 m, tag ele) z OpenStreetMap. Umowne: kolory, rysunki i przesunięcia naklejek: pięć miejsc leży w promieniu
// 30 km od Neapolu, więc naklejki stoją wokół zatoki z liniami do kropek, a trzy miejsca miasta to pieczątki w zatoce.
// Rysunki idą za opisami tagów: Wezuwiusz z grzbietem Sommy po lewej, tarasy pomidorów i kiście piennolo pod gankiem;
// bawoły w błotnistym stawie i mleczarnia; pergole z żerdzi z matami słomy nad cytrynami na urwisku Sorrento; makaron
// na trzcinach na ulicy Gragnano; łodzie, trzy kolumny Macellum i liny z omułkami na bojach w Pozzuoli. Zamek w winiecie
// Neapolu (Castel Nuovo z okrągłymi wieżami nad nabrzeżem) nie jest z tekstów tagów (dodany do rysunku).
import GEO from '../data/campania.flat.json';
import { compass, scaleBar, boat as mapBoat } from './art';
import { boat, buffalo, flatHouse, fruitTree, house, lonlat, ripples, sea, smoke, table } from './kit';
import type { FlatRegion } from './region';

export const LEDE = 'All of Campania as a paper map, north at the top: the land cut from stacked sheets of paper, darker on the Apennines of the Sannio, the Irpinia and the Cilento, with Vesuvius rising beside the Gulf of Naples and the neighbours left as one pale sheet. Five of the places lie within 30 km of Naples, so their pictures stand around the gulf with a line to the real spot, and the city’s own places are three stamps in the water. Pick a place to open its big card.';
export const ALT = 'Paper-cut map of Campania with north at the top and the Tyrrhenian Sea to the west; Lazio, Molise, Puglia and Basilicata are pale. Darker sheets mark the Apennines and the Cilento; Capri and Ischia lie in the gulf. Paper stickers mark the food places: Naples with a round-towered castle on the waterfront, and three dish stamps in the gulf; Vesuvius with the ridge of Monte Somma, tomato terraces and bunches of piennolo under a porch; water buffalo in a mud pond beside a dairy at Castel Volturno; lemon trees under pergolas of poles and straw mats on the cliffs of Sorrento; long pasta drying on canes in the street at Gragnano; and fishing boats, three marble columns and mussel lines on buoys at Pozzuoli.';

/** kiść pomidorków piennolo na sznurku */
const piennolo = (x: number, y: number) => `<path class="l" d="M${x} ${y}v2"/>${[[0, 3], [-1.4, 4.6], [1.4, 4.6], [0, 6.2], [-1, 7.8], [1, 7.8]].map(([a, b]) => `<circle class="c-tomato o" cx="${x + a}" cy="${y + b}" r="1.2"/>`).join('')}`;
/** długi makaron na trzcinie: pęk nitek przewieszony przez żerdź */
const pastaCane = (x: number, y: number, w: number) => `<path class="c-wood o" d="M${x} ${y}h${w}v1h-${w}z"/>${Array.from({ length: Math.floor(w / 2.4) }, (_, i) => `<path class="c-pasta o" d="M${x + 1 + i * 2.4} ${y + 1}h1.4v${11 + (i % 3)}h-1.4z"/>`).join('')}`;

const VIG: Record<string, string> = {
  // Neapol: Castel Nuovo z okrągłymi wieżami nad nabrzeżem, kolorowe domy na zboczu, łódka w zatoce
  napoli: `
    <path class="c-green o" d="M0 50c20-12 46-18 70-14 14 2 24 8 30 14v30H0z"/>
    ${flatHouse(6, 56, 10, 14, 'c-yellow')}${flatHouse(16, 54, 9, 16, 'c-pink')}${flatHouse(72, 54, 10, 16, 'c-ochre')}${flatHouse(82, 56, 12, 12, 'c-lime')}
    ${sea(66)}${ripples([[6, 72], [24, 76, 9], [78, 74], [60, 78, 6]])}
    <path class="c-stone2 o" d="M26 68V44h44v24z"/><path class="c-stone2 o" d="M22 68V40a6 6 0 0112 0v28zM62 68V40a6 6 0 0112 0v28zM40 68V38a6 6 0 0112 0v30z"/>
    <path class="c-stone3 o" d="M21 40h14v-2.4H21zM61 40h14v-2.4H61zM39 38h14v-2.4H39z"/><path class="c-white o" d="M42 68V56h8v12z"/><path class="c-dark o" d="M43.4 68v-8a2.6 2.6 0 015.2 0v8z"/>
    <path class="l" d="M26 52h44M28 46h4M64 46h4M44 44h4"/>
    ${boat(14, 74, 0.8, 1, 'c-blue', 'c-white', 0)}`,
  // Wezuwiusz: grzbiet Sommy po lewej, stożek z kraterem po prawej, tarasy pomidorów i kiście piennolo pod gankiem
  vesuvio: `
    <path class="c-lava o" d="M0 62c8-14 16-26 26-30 6-2 10 0 14 4 4-14 10-24 18-24h6c10 4 18 22 36 46v22H0z"/>
    <path class="c-dark o" d="M56 13c2-1.4 6-1.4 8 0l-1 2.4h-6z"/>${smoke(60, 9, 2)}
    <path class="c-green o" d="M0 80V64c16-4 30-5 46-4l-2 20z"/>
    <path class="l" d="M2 70h36M4 75h38M6 66h30"/>${[0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5].map((i) => `<circle class="c-tomato o" cx="${6 + i * 6 + r * 2}" cy="${69 - r * 4.4 + 5}" r="1.2"/>`).join('')).join('')}
    <path class="c-lime o" d="M52 80V60h40v20z"/><path class="c-roof o" d="M50 61l22-8 22 8z"/><path class="c-wood o" d="M54 64h36v1.4H54zM56 65.4h1.4V80H56zM87 65.4h1.4V80H87z"/>
    ${[62, 68, 74, 80].map((x, i) => `<g class="a-swing" style="animation-delay:${-i * 0.6}s">${piennolo(x, 65.4)}</g>`).join('')}<path class="c-dark o" d="M68 80v-6h8v6z"/>`,
  // Castel Volturno: bawoły w błotnistym stawie, mleczarnia, kadź z gorącą wodą i kulki mozzarelli na stole
  bufala: `
    <path class="c-green o" d="M0 80V54c20-6 50-8 100-2v28z"/>
    <path class="c-mud o" d="M2 76c4-8 18-10 30-9 10 1 16 4 16 8 0 3-6 5-20 5H6c-3 0-5-1-4-4z"/>${ripples([[10, 74, 6], [26, 77, 7]])}
    ${buffalo(16, 72, 0.9, 1, 0)}${buffalo(34, 76, 0.8, -1, -2)}
    <path class="c-lime o" d="M52 74V46h42v28z"/><path class="c-roof o" d="M49 47l24-10 24 10z"/><path class="c-dark o" d="M58 74V62h8v12z"/><path class="c-glass o" d="M74 52h6v6h-6zM84 52h6v6h-6z"/>
    <path class="c-copper o" d="M70 74v-7h9v7z"/>${smoke(74.5, 64, 1.8)}
    ${table(80, 80, 16)}${[84, 88, 92].map((x) => `<circle class="c-mozz o" cx="${x}" cy="${70.4}" r="1.9"/>`).join('')}`,
  // Sorrento: urwisko nad morzem, pergola z żerdzi i mat słomy (pagliarelle) nad drzewami cytrynowymi
  limoni: `
    ${sea(54)}${ripples([[4, 62], [18, 70, 8], [6, 76]])}
    <path class="c-cliff o" d="M20 80c2-10 2-18 6-26 2-6 6-10 10-12h64v38z"/><path class="c-cliff2 o" d="M24 80c1-8 2-14 5-20l3 1c-2 6-3 12-4 19z"/>
    <path class="c-green o" d="M34 42h66v4H34z"/>
    ${fruitTree(44, 42, 1.05, 'c-lemon', 0)}${fruitTree(60, 42, 1.1, 'c-lemon', -1)}${fruitTree(76, 42, 1, 'c-lemon', -2)}${fruitTree(92, 42, 1.05, 'c-lemon', -0.5)}
    <path class="c-wood o" d="M36 42V22h1.4v20zM52 42V22h1.4v20zM68 42V22h1.4v20zM84 42V22h1.4v20zM98 42V22h1.4v20z"/>
    <path class="c-straw o" d="M34 22h66v-3H34z"/><path class="l" d="M38 20.4h4M48 20.4h6M62 20.4h4M74 20.4h6M88 20.4h4"/>
    <path class="c-stone o" d="M40 62h20v-2H40z"/><path class="c-stone2 o" d="M40 60V52h20v8z"/><path class="c-roof o" d="M38 52.4l12-5 12 5z"/>
    ${boat(10, 66, 0.7, 1, 'c-white', 'c-blue', -1)}`,
  // Gragnano: ulica z makaronem na trzcinach w słońcu, domy, góry Lattari w tle
  gragnano: `
    <path class="c-green2 o" d="M0 46c10-10 24-16 36-12 10-10 30-12 44-2 8-2 16 0 20 4v44H0z"/>
    ${house(4, 70, 18, 26, 'c-ochre', 'c-roof')}${house(78, 70, 18, 28, 'c-yellow', 'c-roof')}
    <path class="c-stone o" d="M0 80V70h100v10z"/><path class="l" d="M10 74h12M40 76h20M70 74h14"/>
    <g class="a-swing" style="animation-delay:-0.6s">${pastaCane(26, 44, 22)}</g><g class="a-swing" style="animation-delay:-1.2s">${pastaCane(52, 44, 22)}</g><g class="a-swing" style="animation-delay:-1.8s">${pastaCane(30, 58, 16)}</g><g class="a-swing" style="animation-delay:-2.4s">${pastaCane(54, 58, 18)}</g>
    <path class="c-wood o" d="M25 70V43h1.4v27zM74 70V43h1.4v27zM49.4 70V43h1.4v27z"/>`,
  // Pozzuoli: port z łodziami, trzy marmurowe kolumny Macellum, liny z omułkami na bojach w zatoce
  pozzuoli: `
    ${sea(50)}${ripples([[6, 58], [56, 56, 9], [80, 62], [40, 64]])}
    ${[[12, 54], [24, 52], [36, 55]].map(([x, y], i) => `<g class="a-bob" style="animation-delay:${-i * 0.8}s"><circle class="c-orange o" cx="${x}" cy="${y}" r="1.6"/></g><path class="lw" d="M${x} ${y + 2}v8"/>`).join('')}
    <path class="c-stone o" d="M0 80V68h100v12z"/><path class="c-stone2 o" d="M0 68h100v2H0z"/>
    <path class="c-stone2 o" d="M56 68V64h40v4z"/>${[62, 74, 86].map((x) => `<path class="c-marble o" d="M${x} 64V36h4v28z"/><path class="c-marble o" d="M${x - 1} 36h6v-2h-6z"/><path class="c-stone3 o" d="M${x} 50h4v2h-4z"/>`).join('')}
    ${boat(16, 66, 0.9, 1, 'c-blue', 'c-white', 0)}${boat(40, 67, 0.8, -1, 'c-white', 'c-red', -1.5)}
    <path class="c-white o" d="M4 80v-6h20v6z"/><path class="c-fish o" d="M8 74c1-2 4-2 5 0-1 1-4 1-5 0zM15 74c1-2 4-2 5 0-1 1-4 1-5 0z"/>`,
};

/** próg jak isPhone() w bottom-sheet.ts; tamtego nie można tu wczytać, bo ten plik czyta też Node (scripts/build-pages.ts) */
const PHONE = typeof matchMedia === 'function' && matchMedia('(max-width: 800px)').matches;
/** oprawa dioramy (domyślna, bez ?dio=off): lupa i ozdoby morza ustawione pod ramę i roślinę (DECOR w demo-flags.ts; tamtego Node nie wczyta) */
const DIO = typeof location === 'object' && new URLSearchParams(location.search).get('dio') !== 'off';
const { poly } = lonlat(GEO.center);
const M = GEO.marks as Record<string, number[]>;
const peak = (k: string, label: string, dx: number, dy: number) => { const [x, y] = M[k];
  return `<path d="M${x - 1.4} ${y + 0.8}l1.4-2.4 1.4 2.4z" fill="#2a1c12"/><text class="peak" x="${x + dx}" y="${y + dy}">${label}</text>`; };

export const REGION: FlatRegion = {
  city: 'napoli', code: '15', name: 'Campania',
  geo: GEO,
  bands: ['100', '400', '800', '1200', '1600'],
  vig: VIG,
  vigW: 24, ui: 1.05,
  spots: {
    vesuvio: { vig: 'vesuvio', off: [30, -18] },
    bufala: { vig: 'bufala', off: [-26, -34], name: 'Castel Volturno' },
    limoni: { vig: 'limoni', off: [-10, 30], name: 'Sorrento' },
    gragnano: { vig: 'gragnano', off: [30, 14] },
    pozzuoli: { vig: 'pozzuoli', off: [-30, 4] },
    pizzeria: { stamp: [-8, 10], short: 'Pizzeria' },
    gambrinus: { stamp: [8, 16], short: 'Gambrinus' },
    sea: { stamp: [-12, 31], short: 'The gulf' },
  },
  cityVig: 'napoli', cityOff: [13, -30],
  // lupa miasta na morzu, bo wokół Neapolu nie ma miejsca (Pozzuoli, Wezuwiusz, Sorrento). Diorama na komputerze: zatoka
  // Salerno, bo w lewym dolnym rogu ramy stoi roślina (region-plant.ts)
  inset: {
    ...(PHONE || !DIO ? { off: [-41, 64], r: 30 } : { off: [19, 65], r: 25 }), center: [14.2520, 40.8405], span: 1.9, title: 'Napoli · centro',
    // punkty z OpenStreetMap. Pizzeria nie ma w opisie adresu: stoi przy Via dei Tribunali, ulicy pizzerii
    at: {
      pizzeria: [14.2590, 40.8515], // Via dei Tribunali
      gambrinus: [14.2485, 40.8367], // Via Chiaia 1, przy Piazza del Plebiscito
      sea: [14.2605, 40.8309], // zatoka na wschód od Castel dell'Ovo
    },
    sea: [[14.2187, 40.8233], [14.2210, 40.8279], [14.2252, 40.8305], [14.2345, 40.8320], [14.2408, 40.8314], [14.2436, 40.8311], [14.2452, 40.8299], [14.2470, 40.8297], [14.2474, 40.8283], [14.2487, 40.8269], [14.2489, 40.8276], [14.2480, 40.8297],
      [14.2500, 40.8297], [14.2514, 40.8320], [14.2524, 40.8336], [14.2545, 40.8349], [14.2553, 40.8372], [14.2572, 40.8384], [14.2601, 40.8377], [14.2590, 40.8405], [14.2640, 40.8440], [14.2800, 40.8480], [14.2900, 40.8480], [14.2900, 40.8150], [14.2187, 40.8150]],
    // Via Toledo, Via dei Tribunali, Corso Umberto I
    streets: [[[14.2484, 40.8376], [14.2487, 40.8415], [14.2490, 40.8439], [14.2494, 40.8472]], [[14.2535, 40.8497], [14.2585, 40.8514], [14.2634, 40.8530]], [[14.2560, 40.8441], [14.2610, 40.8471], [14.2679, 40.8516]]],
    labels: [['CENTRO', 14.2445, 40.8500], ['QUARTIERI', 14.2425, 40.8425], ['CHIAIA', 14.2365, 40.8362]],
  },
  areas: ['Cilento', 'Irpinia', 'Sannio'],
  towns: { benevento: 'Benevento', salerno: 'Salerno' },
  outAreas: ['Lazio', 'Molise', 'Puglia', 'Basilicata'], seas: ['Mar Tirreno'],
  decor: peak('cervati', 'Monte Cervati 1899 m', 2, 1)
    + (DIO ? `<g color="#fbf4e4">${compass(-52, 90, 0.9)}</g>${scaleBar(-30, 101, '#fbf4e4')}<g filter="url(#fm-stickC)">${mapBoat(-100, 52, 0.32)}${mapBoat(30, 92, 0.3)}</g>`
      : `<g color="#fbf4e4">${compass(-26, 74, 0.9)}</g>${scaleBar(-28, 104, '#fbf4e4')}<g filter="url(#fm-stickC)">${mapBoat(-110, 98, 0.32)}${mapBoat(8, 78, 0.3)}</g>`),
  frame: [-120, -120, 120, 120],
  frames: ['fm-frame-ciuccio fm-frame-vietri', 'fm-frame-amalfi fm-frame-seta'],
  // granica lądowa z Lazio, Molise, Apulią i Basilicatą: północ i wschód, bez wybrzeża
  borderClip: poly([[13.6, 41.35], [13.75, 41.15], [14.2, 41.1], [14.5, 41.0], [15.2, 40.75], [15.5, 40.4], [15.65, 40.05], [15.9, 39.95], [16.4, 40.6], [16.0, 41.6], [13.6, 41.7]]),
};
