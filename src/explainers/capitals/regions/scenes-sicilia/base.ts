// Wspólne dla szczegółowych scen Sycylii (zbliżenia z makiety, regions/sicilia.ts): scena to kafel N × N z kit.ts w skali
// dwa razy drobniejszej niż makieta, w tych samych osiach co wyspa (północ to [1, -1]: w prawo ekranu, widz na wschodzie).
// Teren sceny bierzemy z makiety: obrys brzegu i wysokość pól wokół środka sceny, dwa pola sceny na pole makiety, więc
// miejsca stoją w scenie w tej samej odległości od siebie co ich winietki na wyspie, a brzeg ma prawdziwy kształt.
import { h3 } from '../../materials';
import type { City, CityActors, Mat, World } from '../../engine';
import { PALERMO } from '../../cities/palermo';
import { N } from '../scenes/kit';
import { sicilia } from '../sicilia';

/** wycinek wyspy pod sceną: środek (cx, cy) w polach makiety; współrzędne sceny (u, v) → pole makiety */
export function islandPatch(cx: number, cy: number) {
  const { info } = sicilia();
  const ix = (u: number) => cx - N / 4 + u / 2, iy = (v: number) => cy - N / 4 + v / 2;
  /** ląd pod polem sceny; brzeg rozmyty o pół pola makiety, żeby nie był schodkowy */
  const land = (u: number, v: number) => { const j = h3(u, v, 77) < 0.5 ? 0 : h3(u, v, 78) < 0.5 ? -1 : 1, k = h3(u, v, 79) < 0.5 ? 0 : h3(u, v, 80) < 0.5 ? -1 : 1; return info.isLand(Math.floor(ix(u + j)), Math.floor(iy(v + k))); };
  /** wysokość pola makiety interpolowana dwuliniowo (morze = 0) */
  const hIsl = (u: number, v: number) => {
    const x = ix(u) - 0.5, y = iy(v) - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), a = x - x0, b = y - y0;
    const g = (p: number, q: number) => Math.max(0, info.hAt(p, q));
    return g(x0, y0) * (1 - a) * (1 - b) + g(x0 + 1, y0) * a * (1 - b) + g(x0, y0 + 1) * (1 - a) * b + g(x0 + 1, y0 + 1) * a * b;
  };
  /** środek winietki miejsca we współrzędnych sceny */
  const at = (id: string): [number, number] => { const c = info.vig(id).c; return [(c[0] - cx) * 2 + N / 2, (c[1] - cy) * 2 + N / 2]; };
  /** pole morza na tej głębokości: płycizna przy brzegu, dalej ciemniej */
  const water = (u: number, v: number, nearShore: boolean): Mat => (nearShore ? (h3(u, v, 2) < 0.6 ? 'seaS' : 'siTurq') : h3(u, v, 3) < 0.5 ? 'sea1' : 'sea3');
  /** usuwa wodę sceny tam, gdzie makieta nie ma już morza (poza pasem przy brzegu) */
  const clip = (S: (u: number, v: number, z: number, m: Mat | 0) => void) => {
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { const x = Math.floor(ix(u)), y = Math.floor(iy(v)); if (!info.isLand(x, y) && !info.isSea(x, y)) { S(u, v, -1, 0); S(u, v, -2, 0); } }
  };
  /** scena jako cienki płat: pod polem lądu zostaje ziemia tylko do wysokości najniższego sąsiada (na brzegu sceny
   *  o dwa voxele w dół), więc wysokie zbocze przy krawędzi nie stoi na grubej ścianie widocznej po obrocie */
  const thin = (S: (u: number, v: number, z: number, m: Mat | 0) => void, hgt: (u: number, v: number) => number) => {
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
      const h = hgt(u, v); if (h < 0) continue;
      const nb = (a: number, b: number) => (a < 0 || b < 0 || a >= N || b >= N ? h - 2 : Math.max(0, hgt(a, b)));
      const low = Math.min(nb(u + 1, v), nb(u - 1, v), nb(u, v + 1), nb(u, v - 1), h - 1);
      for (let z = -1; z < low; z++) S(u, v, z, 0);
    }
  };
  return { info, land, hIsl, at, water, clip, thin };
}

/** miasto-scena z tagami miejsc z planszy Palermo (te same opisy i dania co w panelu) */
export function siciliaScene(o: { id: string; name: string; tags: string[]; alt: string }, build: (w: World) => CityActors): City {
  const tags = o.tags.map((id) => PALERMO.tags.find((t) => t.id === id)!);
  return { id: o.id, name: o.name, label: o.name.toUpperCase(), lede: tags[0].text, alt: o.alt, dishes: [], tags, north: [1, -1], build };
}
