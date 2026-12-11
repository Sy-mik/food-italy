// Zbliżenia Sycylii z dawnej planszy Palermo (cities/palermo.ts): zamiast osobnej sceny na wyspie kładziona jest działka
// 40 × 40 albo kafel główny miasta, zbudowane tym samym kodem co plansza 3×3, a potem osadzone w terenie makiety:
//  - działka jest przypięta do wyspy co do pola (voxel działki = pole makiety; kafel miasta w skali 0.5, dwa voxele na pole),
//    a jej położenie dobiera się tak, żeby woda działki leżała na morzu wyspy, a ląd na lądzie;
//  - głębokie morze działki znika, więc widać morze makiety, a łodzie i skały stoją na nim;
//  - pod działką zostaje tylko tyle ziemi, ile brakuje do terenu wyspy (bez grubej podstawy kafla);
//  - pola poza makietą i dublety tego, co wyspa ma już sama (stożek Etny, Stromboli), są wycinane.
// Osie planszy i wyspy są te same (północ [1, -1]), więc nic się nie obraca.
// Na gęstszej makiecie (?hd, K = 2: pole wyspy ok. 415 m) każde zbliżenie leży voxel w voxel (decyzja D1 w PLAN-SYCYLIA.md):
// kafel miasta i Mondello mają wtedy tę samą wielkość co przy K = 1, a działki wiejskie są o połowę mniejsze w km.

import { M } from '../materials';
import { engineFor, SLOT, SAT, MO, N, ZMIN, type City, type World } from '../engine';
import { PALERMO } from '../cities/palermo';
import { sicilia } from './sicilia';

interface Def {
  /** slot działki [i, j]; bez slotu: kafel główny miasta */
  slot?: [number, number];
  /** miejsca planszy, które otwierają to zbliżenie */
  tags: string[];
  /** winietki wyspy, na których środku staje punkt `ref` działki */
  at: string[];
  /** punkt działki (pola lokalne) kładziony na środku winietek; domyślnie środek działki */
  ref?: [number, number];
  /** pola makiety na voxel działki (1 = voxel za voxel) przy makiecie podstawowej; przy K = 2 zawsze 1 */
  scale?: number;
  /** pola działki do wycięcia: to, co wyspa pokazuje już sama */
  cut?: (u: number, v: number) => boolean;
  /** true: miasto z kilkoma miejscami; na telefonie kamera kadruje wskazane miejsce, nie cały kafel */
  byTag?: boolean;
  /** winietki wyspy, których działka nie powinna zakrywać (sąsiednie miejsce ma zostać widoczne obok) */
  avoid?: string[];
  /** o ile pól makiety podstawowej wolno przesunąć działkę przy dopasowaniu do brzegu (domyślnie 14) */
  fit?: number;
}
const DEFS: Record<string, Def> = {
  modica: { slot: [0, 2], tags: ['modica', 'ragusano'], at: ['modica', 'ragusano'] },
  // stożek Etny z działki (pola x ≤ 18) wycięty: prawdziwa Etna stoi na wyspie tuż obok
  catania: { slot: [1, 2], tags: ['catania', 'granita'], at: ['catania', 'granita'], ref: [28, 20], cut: (u) => u <= 18 },
  trapani: { slot: [0, 0], tags: ['trapani'], at: ['trapani'] },
  // Mondello leży 10 km na północ od Palermo: działka voxel za voxel przykryłaby miasto (przy dosuwaniu do brzegu lądowała
  // dokładnie na nim), więc jest w skali 0.5 jak kafel miasta i omija winietkę Palermo; staje tuż na północ od niego
  // plaża działki (pole 22, 20) stoi na winietce Mondello, a urwisko Monte Pellegrino (róg południowy) od strony miasta
  mondello: { slot: [2, 0], tags: ['mondello'], at: ['mondello'], ref: [22, 20], scale: 0.5, avoid: ['city'], fit: 8 },
  marsala: { slot: [0, 1], tags: ['marsala', 'belice'], at: ['marsala', 'belice'] },
  tonnara: { slot: [1, 0], tags: ['tonnara'], at: ['tonnara'] },
  // z działki zostaje sama Salina, położona na Salinie makiety; Stromboli wyspa ma własny
  eolie: { slot: [2, 2], tags: ['eolie'], at: ['eolie'], ref: [29, 14], cut: (u, v) => Math.hypot(u - 9, v - 29) <= 12 },
  centro: { tags: ['ballaro', 'meusa', 'friggitoria', 'cala', 'pasticceria'], at: ['city'], scale: 0.5, byTag: true },
};

export interface OldPlot {
  key: string; city: City; make: ReturnType<typeof engineFor>; scale: number; byTag: boolean; tags: string[];
  /** miejsca, których winietki wyspa chowa pod tym zbliżeniem (Board.hide): te same, które je otwierają; przy K = 2 winietki
   *  są w skali 2 i wystawałyby spod zbliżenia jako grubsze duble. Kafel miasta zakrywa całe miasto wyspy, więc nic nie chowa
   *  (wariant listy kosztowałby czas i pamięć bez widocznej różnicy). */
  hide: string[];
  /** największe przybliżenie kamery (krotność skali całej makiety): drobniejsze zbliżenia (miasto, Mondello) dostają więcej */
  zoomMax: number;
  /** pola świata planszy, które zostają (createBoard `only`) */
  only: (x: number, y: number) => boolean;
  /** przypięcie do makiety: punkt wyspy i punkt planszy (współrzędne ciągłe świata), znane po zbudowaniu planszy */
  pin(): { isl: [number, number, number]; scn: [number, number, number] } | null;
}

const made = new Map<string, OldPlot>();
/** gęstość makiety, dla której zbudowano zbliżenia w `made` */
let madeK = 0;
/** Zbliżenie z dawnej planszy dla miejsca `tagId` albo null, gdy miejsce go nie ma (Bronte: leży na działce Katanii, ale
 *  na wyspie stoi za Etną). */
export function oldPlot(tagId: string): OldPlot | null {
  const id = Object.keys(DEFS).find((k) => DEFS[k].tags.includes(tagId));
  if (!id) return null;
  const K = sicilia().info.k;
  if (K !== madeK) { made.clear(); madeK = K; }
  if (!made.has(id)) made.set(id, ground(id, DEFS[id]));
  return made.get(id)!;
}

function ground(id: string, d: Def): OldPlot {
  const K = sicilia().info.k, n = d.slot ? SAT : N, s = K === 1 ? d.scale ?? 1 : 1;
  // róg działki: w świecie planszy i we współrzędnych budowania (lokalnych dla kafla głównego)
  const wx0 = d.slot ? SLOT[d.slot[0]] : MO, wy0 = d.slot ? SLOT[d.slot[1]] : MO, lx0 = wx0 - MO, ly0 = wy0 - MO;
  /** 0 = pole wycięte, 1 = zostaje */
  const keep = new Uint8Array(n * n);
  let pin: { isl: [number, number, number]; scn: [number, number, number] } | null = null;

  function build(w: World) {
    const acts = PALERMO.build(w);
    keep.fill(0); pin = null;
    const { info } = sicilia();
    const DEEP = new Set([M.sea1, M.sea2, M.sea3]), SEA = new Set([M.sea1, M.sea2, M.sea3, M.seaS]);
    const g = (u: number, v: number, z: number) => w.get(lx0 + u, ly0 + v, z);
    const cut = (u: number, v: number) => !!d.cut?.(u, v);
    // poziom wody w polu: 0 na działkach (głębokie morze na poziomie gruntu), −1 na kaflu miasta (woda o voxel niżej niż
    // nabrzeże); null = ląd. Jasna płycizna działek (turkus) nie liczy się jako woda: zostaje jako część sceny.
    const water = (u: number, v: number) => (DEEP.has(g(u, v, 0)) ? 0 : SEA.has(g(u, v, -1)) ? -1 : null);
    // rodzaj pola działki: 0 = puste albo wycięte, 1 = ląd (albo coś stojącego na wodzie), 2 = otwarta woda
    const kind = new Uint8Array(n * n);
    let wl = 0;
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
      const q = water(u, v);
      if (q !== null) wl = q;
      kind[v * n + u] = cut(u, v) ? 0 : q !== null ? (g(u, v, q + 1) ? 1 : 2) : g(u, v, 0) ? 1 : 0;
    }
    // punkt wyjścia: `ref` działki na środku winietek
    const c = d.at.map((a) => info.vig(a).c), cx = c.reduce((q, p) => q + p[0], 0) / c.length, cy = c.reduce((q, p) => q + p[1], 0) / c.length;
    const ref = d.ref ?? [n / 2, n / 2], bx = Math.round(cx - ref[0] * s), by = Math.round(cy - ref[1] * s);
    const cell = (u: number, v: number, ox: number, oy: number): [number, number] => [ox + Math.floor(u * s), oy + Math.floor(v * s)];
    // dopasowanie do brzegu: przesunięcie o kilka pól, przy którym najmniej lądu działki wisi nad morzem (albo poza makietą)
    // i najmniej jej wody leży na lądzie; przy remisie wygrywa bliższe punktowi wyjścia
    const R = (d.fit ?? 14) * K, step = n > SAT ? 2 : 1;
    const shun = (d.avoid ?? []).map((a) => info.vig(a));
    let best = 1e9, ox = bx, oy = by;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      let cost = Math.hypot(dx, dy) * 1.5 * (n / SAT);
      for (let v = 0; v < n && cost < best; v += step) for (let u = 0; u < n; u += step) {
        const k = kind[v * n + u]; if (!k) continue;
        const [x, y] = cell(u, v, bx + dx, by + dy), land = info.isLand(x, y), sea = info.isSea(x, y);
        cost += k === 1 ? (land ? 0 : sea ? 1 : 3) : sea ? 0 : land ? 1 : 0.3;
        for (const q of shun) if (Math.hypot(x - q.c[0], y - q.c[1]) <= q.r) cost += 3;
      }
      if (cost < best) { best = cost; ox = bx + dx; oy = by + dy; }
    }
    // poziom działki na wyspie: z wodą tak, żeby jej woda leżała na morzu makiety (−1), bez wody wyższe pola terenu pod działką
    let wet = false; const hs: number[] = [];
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
      const k = kind[v * n + u], [x, y] = cell(u, v, ox, oy);
      if (k === 2 && info.isSea(x, y)) wet = true;
      if (k === 1 && info.isLand(x, y)) hs.push(info.hAt(x, y));
    }
    hs.sort((a, b) => a - b);
    const h0 = wet || !hs.length ? -1 - wl : hs[Math.floor(hs.length * 0.6)];
    // osadzenie w terenie pole po polu
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
      const k = kind[v * n + u], [x, y] = cell(u, v, ox, oy), land = info.isLand(x, y), sea = info.isSea(x, y);
      const col = (z0: number, z1: number) => { for (let z = z0; z <= z1; z++) w.set(lx0 + u, ly0 + v, z, 0); };
      if (!k || (!land && !sea)) { col(ZMIN, 80); continue; }
      keep[v * n + u] = 1;
      // woda działki: zostaje tylko to, co na niej stoi; pod spodem widać morze albo ląd makiety
      const q = water(u, v);
      if (q !== null) { col(ZMIN, q); continue; }
      // ziemia pod działką sięga tylko do terenu wyspy (zr: powierzchnia wyspy względem poziomu działki, w voxelach działki)
      const zr = Math.min(-1, Math.round(((land ? info.hAt(x, y) : -1) - h0) / s));
      col(ZMIN, zr);
      for (let z = -7; z > zr && z > ZMIN; z--) w.set(lx0 + u, ly0 + v, z, 'rock');
    }
    // przypięcie: powierzchnia pola (0, 0, poziom 0) działki = powierzchnia pola (ox, oy) wyspy na wysokości h0
    pin = { isl: [ox, oy, h0 + 1], scn: [wx0, wy0, 1] };
    return acts;
  }

  const city: City = { ...PALERMO, id: `sic-old-${id}`, build };
  return {
    key: `sic-old-${id}${K > 1 ? '-hd' : ''}`, city, make: engineFor(PALERMO), scale: s, byTag: !!d.byTag, tags: d.tags, hide: d.slot ? d.tags : [],
    // względem skali całej makiety; przy K = 2 płótno makiety jest dwa razy większe, a zbliżenie voxel w voxel, więc mnożnik
    // (skala przy K = 1) × K / s trzyma voxel zbliżenia na ekranie tej samej wielkości co przy K = 1
    zoomMax: (((d.scale ?? 1) < 1 ? 4.5 : 3) * (d.scale ?? 1) * K) / s,
    only: (x, y) => { const u = x - wx0, v = y - wy0; return u >= 0 && v >= 0 && u < n && v < n && keep[v * n + u] === 1; },
    pin: () => pin,
  };
}
