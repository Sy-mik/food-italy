// Próba „duże góry, nieregularny obrys”: borgo Mondello „na wesoło” (mondello-play, bez zmian) z dwiema górami,
// które zamykają zatokę: Monte Gallo za borgo (y < 0) i Monte Pellegrino za końcem plaży (y ≥ 190), z pasem Addaury u stóp.
// Plaża jest cała: kafel ma 120 × 190 pól (makeBuild z mondello-play), łuk plaży biegnie od portu do Valdesi pod Pellegrino.
// Plansza nie jest kwadratem: kafel 120 × 190, za nim węższy klocek Monte Gallo, z boku klocek Pellegrino z ukośnie
// uciętym pasem morza. Świat ma sufit 128 voxeli zamiast 84 (pole `zmax`), więc szczyty mają 94 i 101 voxeli.
// Umowne: kształt obu gór (ściana od strony zatoki, płaskowyż, kilka garbów), ich odległość od borgo (ściśnięta),
// droga i domy Addaury. Proporcja wysokości szczytów jest z danych (Monte Gallo 562 m, Monte Pellegrino 606 m); mnożniki w funkcjach wysokości są dobrane tak, żeby wyszła.
// Zachód (8 grudnia 2026, wieczorem): za Monte Gallo i na lewo od niego klocek z zatoką Sferracavallo (port z falochronem),
// skałami Barcarello pod tylną ścianą góry i brzegiem do Isola delle Femmine z wysepką i ruiną wieży. Kierunki z OSM,
// odległości jak na reszcie planszy, szczegóły przy stałych WX0 i wcoast niżej. Z tym klockiem plansza ma tagi wszystkich sześciu miejsc.
// Do obejrzenia: #explainer/areas/mondello-capo-gallo z ?board=mondello-monti.
import { M, h3 } from '../../capitals/materials';
import type { CityActors, Mat, World } from '../../capitals/engine';
import type { AreaBoard } from './types';
import { makeBuild, xsPlay } from './mondello-play';

const N = 120, NY = 190, BACK = 50, SIDE = 52, ORIGIN = 122;
/** linia brzegu całej zatoki: do pola 119 jak na mondello-play, dalej plaża ciągnie się łukiem i przy Valdesi skręca ku morzu */
const xs = (y: number) => { if (y <= 119) return xsPlay(y); const u = (y - 119) / (NY - 1 - 119); return 34 - 10 * u * (1 - u) + 28 * Math.pow(u, 2.5); };
const buildPlay = makeBuild(NY, xs);
const ss = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
/** garby na płaskowyżu: 0..1 */
const bumps = (x: number, y: number, k: number) => 0.5 + 0.25 * Math.sin(x * 0.11 + k) + 0.25 * Math.sin(y * 0.17 + k * 2.3 + x * 0.05);

/** żleby: pionowe bruzdy w ścianie, płytsze im dalej od jej czoła */
const gully = (along: number, depth: number) => 1 - 0.13 * Math.pow(Math.abs(Math.sin(along * 0.29 + Math.sin(along * 0.07) * 2)), 3) * (1 - 0.6 * ss((depth - 18) / 20));

/* Monte Gallo: klocek x 14..119, y -50..-1. Ściana od strony borgo, niżej ku równinie (małe x), tył ścięty krawędzią planszy. */
const GX0 = 14;
const inGallo = (x: number, y: number) => y < 0 && y >= -BACK && x >= GX0 && x < N;
function gallo(x: number, y: number) {
  if (!inGallo(x, y)) return 0;
  const d = -y;
  // ściana w dwóch stopniach z półką pośrodku, żleby wzdłuż ściany; ku przylądkowi (duże x) i ku tyłowi góra opada
  const wall = 0.55 * ss((d - 5) / 9) + 0.45 * ss((d - 17) / 11), west = ss((x - GX0 - 2) / 46), back = 1 - 0.5 * ss((d - 32) / 18), east = 1 - 0.55 * ss((x - 84) / 36);
  const h = 96 * wall * west * back * east * (0.8 + 0.2 * bumps(x, y, 1)) * gully(x, d);
  return Math.max(d <= 5 ? 1 : 2, Math.round(h));
}

/* Monte Pellegrino: klocek y 120..171. Brzeg wysuwa się ku morzu, u stóp taras z drogą Addaury, dalej ściana i płaskowyż. */
const PY1 = NY + SIDE;
const coast = (y: number) => xs(NY - 1) + Math.min(26, (y - NY) * 0.7);
const inPell = (x: number, y: number) => y >= NY && y < PY1 && x >= 0 && x <= coast(y) + 26;
const pellSea = (x: number, y: number) => x > coast(y);
function pell(x: number, y: number) {
  if (!inPell(x, y) || pellSea(x, y)) return 0;
  const e = coast(y) - x;
  if (e < 3) return 1;
  const rise = ss((y - NY - 6) / 20);
  const wall = 0.5 * ss((e - 13) / 9) + 0.5 * ss((e - 24) / 12), west = 0.72 + 0.28 * ss(x / 30), far = 1 - 0.6 * ss((y - PY1 + 20) / 20);
  const h = 110 * wall * rise * west * far * (0.82 + 0.18 * bumps(x, y, 4)) * gully(y, e);
  return Math.max(2, Math.round(h));
}

/* Zachód: klocek za Monte Gallo i na lewo od niego. Zatoka Sferracavallo z portem, skały Barcarello pod tylną ścianą
   Monte Gallo, dalej brzeg do Isola delle Femmine z wysepką. Pola z OSM (8 grudnia 2026) w projekcji wersji 1 (mondello.ts),
   przesunięte o (+30, -33), żeby plac z wieżą (38.2076, 13.3264) trafił w (99, 15) jak tutaj; latarnia (38.2235, 13.3166)
   wypada wtedy w (114, -25), na końcu cypla tej planszy. Z danych: Barcarello (38.2112, 13.2812) → (44, -52),
   Porto di Sferracavallo (38.2006, 13.2751) → (18, -42), Sferracavallo (38.1985, 13.2772) → (17, -35),
   Isola delle Femmine (38.1983, 13.2473) → (-24, -76), Punta dell'Isola (38.2074, 13.2379) → (-21, -104).
   Wioska i port są przesunięte o kilka pól na zachód, bo w (17, -35) stoi podnóże Monte Gallo; wysepka jest bliżej brzegu
   niż w danych (ściśnięta odległość). Umowne: kształt brzegu (prosta z zębami), zabudowa, falochron, ruina wieży, łodzie. */
const WX0 = -44, SEA_W = 28;
/** brzeg na zachodzie: pole y, od którego (w stronę +y) zaczyna się ląd; za Monte Gallo brzegiem jest jego tylna ściana */
const wcoast = (x: number) => (x >= GX0 ? -BACK : Math.round(-BACK + (x - GX0) * 0.7 + 1.6 * Math.sin(x * 0.55) + (h3(x, 0, 21) < 0.3 ? 1 : 0)));
/** ląd zachodu: pas o głębokości ok. 30 pól od brzegu; przy Sferracavallo sięga do kafla (y = -1), żeby klocek się z nim łączył */
const inWest = (x: number, y: number) => x >= WX0 && x < GX0 && y < 0 && y >= wcoast(x) && (x >= -6 || y - wcoast(x) <= 30 + Math.round(3 * Math.sin(x * 0.3)));
const inWSea = (x: number, y: number) => x >= WX0 && x < N && y < wcoast(x) && y >= wcoast(x) - SEA_W;
/** wysepka Isola delle Femmine */
const IX = -13, IY = -90;
const isletR = (x: number, y: number) => Math.hypot((x - IX) / 7, (y - IY) / 5);
const islet = (x: number, y: number) => isletR(x, y) <= 1 + 0.2 * (h3(x, y, 22) - 0.5);
/** port Sferracavallo: molo wzdłuż końca Monte Gallo i ramię zamykające basen */
const mole = (x: number, y: number) => ((x === 14 || x === 15) && y <= -51 && y >= -65) || ((y === -64 || y === -65) && x >= 4 && x <= 15);
/** skały Barcarello: półka w wodzie pod tylną ścianą Monte Gallo */
const shelf = (x: number, y: number) => x >= 17 && x <= 72 && y <= -51 && y >= -51 - (1 + Math.round(2.5 * h3(x, 0, 23) + (x > 50 ? 1.5 : 0)));

function build(w: World): CityActors {
  const acts = buildPlay(w);
  const { T, tag, set, get, B, strata, grass, person, palazzo } = w;
  const WALLS = ['palT1', 'palP', 'palO', 'napW', 'siTurq', 'napO'];

  const rock = (x: number, y: number, z: number): Mat => (z % 9 === 0 || (z % 9 === 1 && h3(x, y, z) < 0.5) ? 'siRock2' : h3(x, y, z) < 0.5 ? 'siRock' : 'siRock2');
  /** słup skały z wierzchem: zarośla tam, gdzie łagodnie, goła skała na ścianach */
  function column(x: number, y: number, h: number, hf: (x: number, y: number) => number) {
    const steep = Math.max(Math.abs(h - hf(x + 1, y)), Math.abs(h - hf(x - 1, y)), Math.abs(h - hf(x, y + 1)), Math.abs(h - hf(x, y - 1)));
    // pod spodem wystarczy tyle skały, ile odsłaniają niższe sąsiednie pola
    const low = Math.max(1, Math.min(hf(x + 1, y) || 1, hf(x - 1, y) || 1, hf(x, y + 1) || 1, hf(x, y - 1) || 1, h) - 1);
    const edge = x === N - 1 || x === 0 || y === -BACK || y === PY1 - 1 || x === GX0;
    for (let z = edge ? 1 : low; z < h; z++) set(x, y, z, rock(x, y, z));
    const k = h3(x, y, 5);
    set(x, y, h, steep >= 3 ? rock(x, y, h) : k < 0.42 ? 'scrub1' : k < 0.8 ? 'scrub2' : k < 0.87 ? 'broom' : 'siRock');
    return steep;
  }
  function pine(x: number, y: number, g: number) {
    set(x, y, g + 1, 'trunk'); set(x, y, g + 2, 'trunk');
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, g + 3, (dx + dy) & 1 ? 'pine2' : 'pine1');
    set(x, y, g + 4, 'pine1');
  }

  /* ---------- Monte Gallo ---------- */
  for (let y = -BACK; y < 0; y++) for (let x = GX0; x < N; x++) {
    const h = gallo(x, y);
    tag(h > 6 ? T['capo-gallo'] : 0);
    set(x, y, 0, 'siRock'); strata(x, y);
    const steep = column(x, y, h, gallo);
    if (h <= 14 && steep < 2 && h3(x, y, 11) < 0.1 && x > GX0 + 1 && x < N - 2) pine(x, y, h);
  }

  /* ---------- Monte Pellegrino i Addaura ---------- */
  for (let y = NY; y < PY1; y++) for (let x = 0; x <= coast(y) + 26 && x < N; x++) {
    if (pellSea(x, y)) {
      tag(0);
      const near = x - coast(y) <= 3, k = h3(x, y, 0);
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      continue;
    }
    const h = pell(x, y), e = coast(y) - x, terrace = e >= 3 && e <= 13 && h <= 2;
    tag(e <= 14 ? T.addaura : 0);
    set(x, y, 0, 'siRock'); strata(x, y);
    if (terrace) {
      set(x, y, 1, 'siRock2');
      set(x, y, 2, e >= 5 && e <= 7 ? (e === 6 ? 'side1' : 'kerb') : h3(x, y, 5) < 0.5 ? 'scrub2' : 'grass2');
    } else {
      const steep = column(x, y, h, pell);
      if (h <= 16 && h > 2 && steep < 2 && h3(x, y, 12) < 0.12 && x > 1) pine(x, y, h);
    }
  }
  // domy Addaury między drogą a ścianą: niskie, z płaskim dachem
  tag(T.addaura);
  for (let y = NY + 14, i = 0; y < PY1 - 6; y += 9, i++) {
    const x1 = Math.round(coast(y)) - 9, x0 = x1 - 3;
    if (pell(x0, y) > 2 || pell(x0, y + 4) > 2) continue;
    for (let yy = y; yy <= y + 4; yy++) for (let xx = x0; xx <= x1; xx++) {
      const wallCell = xx === x0 || xx === x1 || yy === y || yy === y + 4;
      for (let z = 3; z <= 5 + (i & 1); z++) if (wallCell) set(xx, yy, z, z === 4 && (xx + yy) % 2 === 0 ? 'winD' : WALLS[i % WALLS.length]);
      set(xx, yy, 6 + (i & 1), 'stoneL');
    }
  }
  /* ---------- zachód: ląd ---------- */
  const SFE = T.sferracavallo, BAR = T.barcarello, IDF = T['isola-delle-femmine'];
  const townOf = (x: number) => (x >= -6 ? SFE : x <= -14 ? IDF : 0);
  for (let y = -BACK - 2 * SEA_W - 20; y < 0; y++) for (let x = WX0; x < GX0; x++) {
    if (!inWest(x, y)) continue;
    const c = y - wcoast(x), k = h3(x, y, 31);
    tag(c <= 26 ? townOf(x) : 0);
    // brzeg niski i skalisty, dalej ulice co 8 pól w miasteczkach, pola i zarośla na zapleczu
    const street = c > 2 && c <= 26 && townOf(x) && ((x + 64) % 6 === 0 || c % 6 === 2);
    set(x, y, 0, c <= 2 ? (k < 0.5 ? 'siRock' : 'siRock2') : street ? 'cobble' : c <= 26 && townOf(x) ? 'side1' : k < 0.06 ? 'scrub1' : k < 0.1 ? 'flowY' : grass(x, y));
    strata(x, y);
    if (c <= 1 && k < 0.35) set(x, y, 1, 'siRock2');
  }
  // domy: niskie, kolorowe, dachy płaskie albo z dachówki
  w.seed(21);
  for (let gx = -64; gx < GX0; gx += 6) for (let c0 = 3; c0 <= 21; c0 += 6) {
    const t = townOf(gx + 3); if (!t || (c0 > 15 && h3(gx, c0, 6) < 0.5)) continue;
    const x0 = gx + 1, x1 = gx + 4 + ((h3(gx, c0, 2) * 2) | 0);
    const y0 = Math.max(wcoast(x0), wcoast(x1)) + c0, y1 = y0 + 3 + ((h3(gx, c0, 3) * 2) | 0);
    let ok = h3(gx, c0, 4) > 0.08;
    for (let y = y0; y <= y1 && ok; y++) for (let x = x0; x <= x1; x++) if (!inWest(x, y)) { ok = false; break; }
    if (!ok) continue;
    const k = h3(gx, c0, 5);
    palazzo({ x0, x1, y0, y1, h: k < 0.6 ? 6 : 11, wall: WALLS[(h3(gx, c0, 7) * WALLS.length) | 0], trim: 'trimW', per: 3, R: 2, chim: k < 0.3 ? 1 : 0, shut: k < 0.5 ? 'shutG' : 'shutB', tag: t, roof: k < 0.45 ? ['stoneL', 'stoneL'] : undefined, shops: c0 === 4 && k > 0.7 });
  }
  // oliwki i pinie na zapleczu
  tag(0);
  for (let y = -110; y < -1; y += 3) for (let x = WX0 + 1; x < GX0 - 1; x += 3) {
    if (!inWest(x, y) || (townOf(x) && y - wcoast(x) <= 27) || h3(x, y, 33) > 0.4 || get(x, y, 1)) continue;
    if (h3(x, y, 34) < 0.3) pine(x, y, 0);
    else { set(x, y, 1, 'trunk'); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y + dy, 2, 'scrub2'); set(x, y, 3, 'scrub1'); }
  }

  /* ---------- zachód: morze, port, skały Barcarello, wysepka ---------- */
  for (let x = WX0; x < N; x++) for (let y = wcoast(x) - SEA_W; y < wcoast(x); y++) {
    if (!inWSea(x, y)) continue;
    const k = h3(x, y, 0);
    if (islet(x, y)) {
      tag(IDF);
      const r = isletR(x, y), h = r > 0.8 ? 1 : r > 0.5 ? 2 : 3;
      set(x, y, 0, 'siRock'); strata(x, y);
      for (let z = 1; z < h; z++) set(x, y, z, k < 0.5 ? 'siRock' : 'siRock2');
      set(x, y, h, r > 0.85 ? 'siRock2' : k < 0.45 ? 'scrub1' : k < 0.8 ? 'scrub2' : 'grass2');
      continue;
    }
    tag(shelf(x, y) || mole(x, y) || (x >= 2 && x <= 15 && y >= -65) ? BAR : 0);
    const near = y >= wcoast(x) - 3;
    for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (near ? 'seaS' : k < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
    if (mole(x, y)) { set(x, y, 0, k < 0.5 ? 'siRock' : 'siRock2'); set(x, y, 1, 'stoneL'); }
    else if (shelf(x, y)) { set(x, y, 0, k < 0.5 ? 'siRock' : 'siRock2'); if (h3(x, y, 24) < 0.4) set(x, y, 1, 'siRock2'); }
  }
  // ruina wieży strażniczej na wysepce: kwadrat z wyszczerbionym wierzchem
  tag(IDF);
  for (let z = 4; z <= 13; z++) for (let y = IY - 2; y <= IY + 2; y++) for (let x = IX - 2; x <= IX + 2; x++) {
    const wall = x === IX - 2 || x === IX + 2 || y === IY - 2 || y === IY + 2;
    if (!wall && z > 4) continue;
    if (z > 9 + Math.round(4 * h3(x, y, 25)) - (x + y < IX + IY ? 0 : 3)) continue;
    set(x, y, z, h3(x, y, z) < 0.3 ? 'siRock2' : 'stoneL');
  }
  // łodzie: w porcie Sferracavallo i przed Isola delle Femmine
  const HULLS = ['boatB', 'boatR', 'boatG', 'boatW'];
  const boat = (x0: number, y: number, i: number, t: number) => {
    for (let x = x0; x <= x0 + 3; x++) for (const yy of [y, y + 1]) if (!inWSea(x, yy) || mole(x, yy) || shelf(x, yy) || islet(x, yy)) return;
    tag(t);
    B(x0, x0 + 3, y, y + 1, 0, 0, (x) => (x === x0 || x === x0 + 3 ? 'boatW' : HULLS[i % HULLS.length]));
    if (i % 2 === 0) B(x0 + 1, x0 + 2, y, y, 1, 1, 'cWhite'); else set(x0 + 2, y + 1, 1, 'wood');
  };
  [[8, -58], [6, -61], [9, -62], [-28, -82], [-36, -88], [-20, -80]].forEach(([x, y], i) => boat(x, y, i, x > 0 ? BAR : IDF));
  person(14, -55, 2, 'cYel');
  // kąpiący się na skałach Barcarello
  [[30, -52], [47, -53], [61, -54]].forEach(([x, y], i) => { const z = w.topZ(x, y) + 1; if (z > 0) person(x, y, z, ['cRed', 'cBlue', 'cTeal'][i]); });
  tag(0);

  // łódź rybacka: płynie z portu Sferracavallo do Isola delle Femmine i z powrotem
  const base = acts.actors;
  const HULL = M.boatB, BW = M.boatW, MAN = M.cYel;
  acts.actors = (t: number) => {
    const o = base ? base(t) : [];
    const u = (Math.sin(t * 0.06) + 1) / 2, x = Math.round(4 - 36 * u), y = Math.round(-70 - 16 * u);
    for (let dx = 0; dx <= 3; dx++) for (let dy = 0; dy <= 1; dy++) o.push(x + dx, y + dy, 0, dx === 0 || dx === 3 ? BW : HULL);
    o.push(x + 2, y, 1, MAN);
    return o;
  };
  return acts;
}

export const mondelloMonti: AreaBoard = {
  id: 'mondello-monti', credit: 'osm',
  area: 'mondello-capo-gallo',
  spots: ['mondello-beach', 'addaura', 'capo-gallo', 'barcarello', 'sferracavallo', 'isola-delle-femmine'],
  alt: 'Playful isometric model of the bay of Mondello seen from the sea, closed by two tall limestone mountains. In the middle, a curved sandy beach with striped cabins and umbrellas, a bathing house on piles, a small harbour and a village square with a round tower. Behind the village rises Monte Gallo, a sheer pale cliff with scrub on its flat top. To the left, past the end of the beach, Monte Pellegrino stands even higher, with a narrow coast road and a few low houses of Addaura at its foot. Behind Monte Gallo, on its far side, the rocks of Barcarello drop into the sea, followed by the small harbour and houses of Sferracavallo and, further along the coast, the town of Isola delle Femmine with its islet and a ruined tower.',
  north: [1, -1],
  // kafel stoi w voxelu (ORIGIN, ORIGIN); świat to kwadrat, w którym mieści się cały nieregularny obrys
  world: { side: NY + SIDE + ORIGIN, origin: ORIGIN, top: 150, zmax: 128 },
  build,
};
