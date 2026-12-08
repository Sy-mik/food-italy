// Wspólne klocki szczegółowych scen miejsc (zbliżenia z makiety regionu, capitals/regions): kafel N × N w skali dwa razy
// drobniejszej niż makieta, ludzie po 5 voxeli. Układ jak na makiecie: północ u góry ekranu (małe u + v), zachód po lewej
// (małe u − v), południe z przodu; widać ściany od strony +u i +v, więc drzwi i witryny stoją tam.
// Scena leży na wyspie w miejscu swojej winiety: to cienki płat terenu bez głębokich boków.
import { M, h3 } from '../../materials';
import type { City, CityActors, Mat, World } from '../../engine';
import { CAGLIARI } from '../../cities/cagliari';

/** bok kafla sceny i margines świata dookoła */
export const N = 88, O = 6;
/** świat sceny: kafel z marginesem; zmax z zapasem na mury Castello i wzgórza */
export const SCENE_GEO = { side: N + 2 * O, origin: 0, plots: false, top: 50, zmax: 34 };
export const WARM = [1, 0.8, 0.45];
const COATS = ['cWhite', 'cBlue', 'cRed', 'cYel', 'cGrey', 'cGreen'];

/** wzgórek: wysokość h w środku (cu, cv), promień r, łagodne zbocza */
export const bump = (u: number, v: number, cu: number, cv: number, r: number, h: number) => { const d = Math.hypot(u - cu, v - cv) / r; return d >= 1 ? 0 : h * (1 - d * d) * (1 - d * d); };

/** wiejska mozaika jak na makiecie dookoła (pszenica, ugór, oliwki, łąka, makia), łaty dwa razy mniejsze */
export function fields(u: number, v: number, salt = 7): Mat {
  const f = h3(u >> 3, v >> 3, salt), k = h3(u, v, 2);
  return f < 0.25 ? (k < 0.5 ? 'baWheat' : 'baWheat2') : f < 0.36 ? 'soil2' : f < 0.56 ? (k < 0.5 ? 'olive1' : 'grass2') : f < 0.8 ? (k < 0.45 ? 'grass2' : k < 0.75 ? 'scrub1' : 'grass3') : k < 0.97 ? (k < 0.5 ? 'grass1' : 'grass2') : 'flowW';
}
/** łąka i makia gór (Barbagia, Gallura): więcej krzewów i kamieni */
export function upland(u: number, v: number, salt = 9): Mat {
  const f = h3(u >> 2, v >> 2, salt), k = h3(u, v, 3);
  return k < 0.03 ? 'broom' : f < 0.3 ? (k < 0.5 ? 'scrub1' : 'mtScrub') : f < 0.5 ? 'scrub2' : k < 0.07 ? 'stoneG' : k < 0.5 ? 'grass2' : k < 0.85 ? 'grass3' : k < 0.97 ? 'grass1' : 'flowW';
}

export interface HouseOpts {
  u: number; v: number; wu: number; wv: number; h: number; wall: Mat;
  /** kalenica wzdłuż u (domyślnie) albo v */
  along?: 'u' | 'v';
  roof?: 'tile' | 'flat'; shutter?: Mat; trim?: Mat;
  /** drzwi na ścianie +v (domyślnie) albo +u, w tej odległości od rogu */
  door?: ['u' | 'v', number];
  z?: number;
}

export function kit(w: World, seed: number) {
  const { set, light } = w;
  w.seed(seed);
  const rnd = () => w.rnd();
  const inW = (u: number, v: number) => u >= -O && v >= -O && u < N + O && v < N + O;
  const S = (u: number, v: number, z: number, m: Mat | 0) => { if (inW(u, v)) set(u + O, v + O, z, m); };
  const H = new Int16Array(N * N);
  const hgt = (u: number, v: number) => (u < 0 || v < 0 || u >= N || v >= N ? 0 : H[v * N + u]);

  /** teren: woda (powierzchnia z = −1) albo ląd do wysokości h, pod spodem ziemia do z = −1 */
  function terrain(top: (u: number, v: number, h: number) => Mat, h: (u: number, v: number) => number = () => 0, water?: (u: number, v: number) => Mat | null) {
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
      const wm = water?.(u, v);
      if (wm) { H[v * N + u] = -1; S(u, v, -1, wm); S(u, v, -2, 'mud2'); continue; }
      const z = Math.max(0, Math.round(h(u, v)));
      H[v * N + u] = z;
      S(u, v, z, top(u, v, z));
      // pod spodem tylko cienka warstwa: scena leży na wyspie, więc jej boki mają być ledwie widoczne
      for (let k = z - 1; k >= -1; k--) S(u, v, k, z - k > 3 && h3(u, v, k) < 0.6 ? 'rock' : 'soil');
    }
  }

  /** dom: ściany z oknami i okiennicami, drzwi od strony widza, dach dwuspadowy z dachówki albo płaski taras z murkiem */
  function house(o: HouseOpts) {
    const along = o.along ?? 'u', A = along === 'u' ? o.wu : o.wv, Bw = along === 'u' ? o.wv : o.wu;
    const z0 = o.z ?? hgt(o.u, o.v) + 1, top = z0 + o.h - 1, half = (Bw - 1) / 2, sh = o.shutter ?? 'shutG', trim = o.trim ?? o.wall;
    const at = (a: number, b: number): [number, number] => (along === 'u' ? [o.u + a, o.v + b] : [o.u + b, o.v + a]);
    const [dside, dpos] = o.door ?? ['v', 2];
    for (let b = 0; b < Bw; b++) for (let a = 0; a < A; a++) {
      const [u, v] = at(a, b), eu = u === o.u || u === o.u + o.wu - 1, ev = v === o.v || v === o.v + o.wv - 1;
      for (let z = z0 - 1; z <= top; z++) {
        let m: Mat = o.wall;
        if (z < z0 + 1) m = 'stoneS';
        if (eu !== ev || (eu && ev)) {
          // na ścianach: co trzecie pole okno z okiennicami na każdym piętrze, drzwi na parterze
          const along2 = ev ? u - o.u : v - o.v, facePlusV = v === o.v + o.wv - 1 && !eu, facePlusU = u === o.u + o.wu - 1 && !ev;
          const lvl = (z - z0) % 4;
          const isDoor = ((dside === 'v' && facePlusV && u - o.u === dpos) || (dside === 'u' && facePlusU && v - o.v === dpos)) && z - z0 <= 2 && z > z0 - 1;
          if (isDoor) m = 'door';
          else if (!(eu && ev) && z >= z0 + 1 && (lvl === 1 || lvl === 2)) {
            const p = along2 % 3;
            if (p === 1) m = lvl === 1 ? 'winD' : 'winL';
            else if (p === 0 || p === 2) m = lvl === 1 ? sh : m;
          }
        }
        if (z === top && (eu || ev)) m = trim;
        S(u, v, z, m);
      }
      if (o.roof === 'flat') {
        S(u, v, top + 1, eu || ev ? trim : (u + v) % 2 ? 'stoneL' : 'paveL');
        if (eu || ev) S(u, v, top + 2, trim);
      } else {
        const r = Math.round(half - Math.abs(b - half));
        for (let k = 0; k <= r; k++) {
          const gable = a === 0 || a === A - 1;
          S(u, v, top + 1 + k, k === r ? ((u + v) & 1 ? 'terra' : 'terra2') : gable ? o.wall : 0);
        }
        if (a > 0 && a < A - 1) S(u, v, top + 1 + r, (u + v) & 1 ? 'terra' : 'terra2');
      }
    }
    return top;
  }

  /** człowiek 5 voxeli: buty, spodnie, kurtka, głowa */
  function man(u: number, v: number, coat?: Mat, z?: number) {
    const c = coat ?? (COATS[(rnd() * COATS.length) | 0] as Mat), b = z ?? hgt(u, v) + 1;
    S(u, v, b, 'pInk'); S(u, v, b + 1, rnd() < 0.5 ? 'jeans' : 'pInk'); S(u, v, b + 2, c); S(u, v, b + 3, c); S(u, v, b + 4, rnd() < 0.8 ? 'skin' : 'skin2');
  }
  /** drzewo: pień i korona (kula), kolory podane */
  function tree(u: number, v: number, trunk: Mat, crown: [Mat, Mat], hh = 4, r = 2.6) {
    const b = hgt(u, v) + 1;
    for (let z = b; z < b + hh; z++) S(u, v, z, trunk);
    const cz = b + hh + 1;
    for (let dz = -2; dz <= 2; dz++) for (let dv = -3; dv <= 3; dv++) for (let du = -3; du <= 3; du++) {
      const d = Math.hypot(du, dv, dz * 1.3);
      if (d <= r && h3(u + du, v + dv, cz + dz) < 0.92) S(u + du, v + dv, cz + dz, h3(u + du, v + dv, dz + 9) < 0.55 ? crown[0] : crown[1]);
    }
  }
  /** głaz: zaokrąglona bryła o promieniu r i wysokości ok. 1,6 r */
  function boulder(u: number, v: number, r: number, mats: [Mat, Mat]) {
    const b = hgt(u, v);
    for (let dv = -Math.ceil(r); dv <= r; dv++) for (let du = -Math.ceil(r); du <= r; du++) {
      const d = Math.hypot(du, dv); if (d > r) continue;
      const hh = Math.round((r - d) * 1.6 + 1 + h3(u + du, v + dv, 5));
      for (let z = 1; z <= hh; z++) S(u + du, v + dv, b + z, h3(u + du, v + dv, z) < 0.5 ? mats[0] : mats[1]);
    }
  }
  /** murek z kamienia (tanca) po odcinku, wysokość 2 */
  function wall(u0: number, v0: number, u1: number, v1: number, mats: [Mat, Mat] = ['cbCa', 'cbCa2'], gap?: [number, number]) {
    const n = Math.max(Math.abs(u1 - u0), Math.abs(v1 - v0));
    for (let i = 0; i <= n; i++) {
      const u = Math.round(u0 + ((u1 - u0) * i) / n), v = Math.round(v0 + ((v1 - v0) * i) / n);
      if (gap && Math.hypot(u - gap[0], v - gap[1]) < 2) continue;
      const b = hgt(u, v);
      S(u, v, b + 1, h3(u, v, 1) < 0.5 ? mats[0] : mats[1]); if (h3(u, v, 2) < 0.8) S(u, v, b + 2, h3(u, v, 3) < 0.5 ? mats[1] : mats[0]);
    }
  }
  /** owca rasy sardyńskiej: dwa voxele runa, głowa */
  function sheep(u: number, v: number, m: Mat = 'mtSheep') { const b = hgt(u, v) + 1; S(u, v, b, m); S(u + 1, v, b, m); S(u + 1, v, b + 1, m); S(u, v, b + 1, m); S(u + 2, v, b + 1, 'iron'); }
  const lamp = (u: number, v: number, z: number, r: number, p = 0.9, c = WARM) => light({ x: u + O, y: v + O, z, r, c, p });
  const smoke = (u: number, v: number, z: number) => w.chimney(u + O, v + O, z, true);
  const tag = (id: string) => w.tag(w.T[id] ?? 0);
  return { w, rnd, S, hgt, terrain, house, man, tree, boulder, wall, sheep, lamp, smoke, tag };
}

/* ---------- ruch ---------- */
/** voxel aktora we współrzędnych sceny */
export const act = (a: number[], u: number, v: number, z: number, m: number) => a.push(Math.round(u) + O, Math.round(v) + O, z, m);
/** człowiek chodzący tam i z powrotem po odcinku; z = poziom stóp */
export function walker(a: number[], t: number, p: [number, number, number, number], speed: number, z: number, coat: number, carry?: number) {
  const len = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1, s = (t * speed) % (len * 2), k = (s < len ? s : len * 2 - s) / len;
  const u = Math.round(p[0] + (p[2] - p[0]) * k), v = Math.round(p[1] + (p[3] - p[1]) * k);
  act(a, u, v, z, M.pInk); act(a, u, v, z + 1, M.jeans); act(a, u, v, z + 2, coat); act(a, u, v, z + 3, coat); act(a, u, v, z + 4, M.skin);
  if (carry) act(a, u + 1, v, z + 2, carry);
}

/** miasto-scena z tagami miejsc wziętymi z planszy Cagliari (te same opisy i dania co w panelu) */
export function sceneCity(o: { id: string; name: string; tags: string[]; alt: string }, build: (w: World) => CityActors): City {
  const tags = o.tags.map((id) => CAGLIARI.tags.find((t) => t.id === id)!);
  return { id: o.id, name: o.name, label: o.name.toUpperCase(), lede: tags[0].text, alt: o.alt, dishes: [], tags, north: [-1, -1], build };
}
