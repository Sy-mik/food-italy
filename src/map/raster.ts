// Próba ?hq: spód regionu w mapie kraju jako obraz zamiast ścieżek SVG (src/map/seamless.ts), z miękkimi cieniami jak na planszy
// (regions/flat/base.ts). Cały region rysuje się raz w niższej rozdzielczości, a po zatrzymaniu kamery ostry wycinek tego, co
// widać, tylko dla regionu na środku ekranu. Rysuje w pikselach mapy przy k = 1 z tych samych punktów co ścieżki SVG,
// więc granice z sąsiadami schodzą się dokładnie (dopasowanie jedną macierzą myli się do 0,9 km). Maska jest już w obrazie.
import type { GeoProjection } from 'd3-geo';
import { zoomTransform } from 'd3-zoom';
import { ctx2d, free, grain, textures } from '../explainers/capitals/regions/flat/dio-paint';

const NS = 'http://www.w3.org/2000/svg';
/** najwięcej pikseli obrazu całego regionu i ostrego wycinka (4 bajty na piksel); Safari na iOS: bok 4096, 16,7 Mpx */
const LOW_PX = 4e6, HIGH_PX = 8e6, MAX_SIDE = 4096;
/** po ilu ms bez ruchu kamery rysuje się ostry wycinek; dopiero gdy obrazowi brakuje więcej niż 10% rozdzielczości ekranu */
const SETTLE = 220, ENOUGH = 0.9;
type Box = [number, number, number, number];

export interface RasterShapes {
  /** ścieżki SVG w pikselach mapy przy k = 1: maska regionu, wybrzeże, arkusze od najniższego */
  clip: string; coast: string; bands: string[];
  /** prostokąt maski [x, y, szerokość, wysokość] */
  box: Box;
  /** piksele mapy przy k = 1 na km */
  km: number;
  colors: { shallow: string; sheets: string[]; shallowKm: number };
}

export function createRaster(g: SVGGElement, s: RasterShapes, projection: GeoProjection) {
  const clip = new Path2D(s.clip), coast = new Path2D(s.coast), bands = s.bands.map((d) => new Path2D(d));
  const layer = document.createElementNS(NS, 'g');
  g.append(layer);
  let seq = 0, timer = 0, high: { el: SVGImageElement; box: Box; ppu: number } | null = null, lowPpu = 0;

  async function shot(box: Box, want: number, maxPx: number, live = () => true) {
    const [x, y, w, h] = box, t0 = performance.now();
    const ppu = Math.min(want, MAX_SIDE / Math.max(w, h), Math.sqrt(maxPx / (w * h)));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * ppu)); cv.height = Math.max(1, Math.round(h * ppu));
    const c = ctx2d(cv), km = s.km * ppu;
    c.setTransform(cv.width / w, 0, 0, cv.height / h, (-x * cv.width) / w, (-y * cv.height) / h);
    c.clip(clip, 'evenodd');
    // cień jak filtr fm-paper na planszy; przesunięcie i rozmycie cienia liczą się w pikselach płótna
    c.shadowColor = 'rgba(29, 18, 8, 0.45)'; c.shadowOffsetX = 0.35 * km; c.shadowOffsetY = 0.55 * km; c.shadowBlur = 0.9 * km;
    c.strokeStyle = s.colors.shallow; c.lineWidth = s.colors.shallowKm * s.km; c.lineJoin = 'round';
    c.stroke(coast);
    [coast, ...bands].forEach((p, i) => { c.fillStyle = s.colors.sheets[i] ?? s.colors.sheets.at(-1)!; c.fill(p); });
    c.shadowColor = 'transparent';
    c.clip(coast);
    grain(c, textures().noise, ppu, 0.22, 'overlay');
    const t1 = performance.now();
    const blob = await new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('toBlob')))));
    const px = [cv.width, cv.height];
    free(cv);
    if (!live()) return null;
    const url = URL.createObjectURL(blob), img = new Image();
    img.src = url;
    try { await img.decode(); } catch (e) { URL.revokeObjectURL(url); throw e; }
    if (!live()) { URL.revokeObjectURL(url); return null; }
    const el = document.createElementNS(NS, 'image');
    for (const [k, v] of Object.entries({ href: url, x, y, width: w, height: h, preserveAspectRatio: 'none' })) el.setAttribute(k, String(v));
    // pomiar próby: ile stoi główny wątek (rysowanie) i ile trwa całość
    console.debug(`hq ${g.dataset.seamless} ${px.join('×')} paint ${Math.round(t1 - t0)} ms, total ${Math.round(performance.now() - t0)} ms`);
    return { el, box, ppu };
  }
  const drop = () => { if (high) { URL.revokeObjectURL(high.el.getAttribute('href')!); high.el.remove(); high = null; } };

  // nowy rzut (zmiana okna) różni się od pierwszego tylko skalą i przesunięciem, więc obrazów nie trzeba rysować od nowa
  const [s0, [tx0, ty0]] = [projection.scale(), projection.translate()];
  let m = [1, 0, 0];
  const reproject = () => {
    const a = projection.scale() / s0, [tx, ty] = projection.translate();
    m = [a, tx - a * tx0, ty - a * ty0];
    layer.setAttribute('transform', `translate(${m[1]} ${m[2]}) scale(${a})`);
  };

  /** Widoczna część regionu w pikselach obrazu; null, gdy środek ekranu leży poza prostokątem regionu. */
  function visible() {
    const svg = g.ownerSVGElement!, t = zoomTransform(svg);
    const k = t.k * m[0], w = svg.clientWidth / k, h = svg.clientHeight / k;
    const x = (-t.x / t.k - m[1]) / m[0], y = (-t.y / t.k - m[2]) / m[0], [bx, by, bw, bh] = s.box;
    if (x + w / 2 < bx || x + w / 2 > bx + bw || y + h / 2 < by || y + h / 2 > by + bh) return null;
    const cut = (pad: number): Box => {
      const x0 = Math.max(bx, x - w * pad), y0 = Math.max(by, y - h * pad);
      return [x0, y0, Math.min(bx + bw, x + w * (1 + pad)) - x0, Math.min(by + bh, y + h * (1 + pad)) - y0];
    };
    return { view: cut(0), box: cut(0.1), ppu: k * Math.min(3, devicePixelRatio || 1) };
  }
  async function sharpen() {
    const v = visible(), my = ++seq;
    if (!v) { drop(); return; }
    const need = Math.min(v.ppu, MAX_SIDE / Math.max(v.box[2], v.box[3]), Math.sqrt(HIGH_PX / (v.box[2] * v.box[3]))) * ENOUGH;
    if (lowPpu >= need) { drop(); return; }
    const [x, y, w, h] = v.view, b = high?.box, e = 0.01;
    if (b && high!.ppu >= need && x >= b[0] - e && y >= b[1] - e && x + w <= b[0] + b[2] + e && y + h <= b[1] + b[3] + e) return;
    try {
      const next = await shot(v.box, v.ppu, HIGH_PX, () => my === seq);
      if (!next) return;
      layer.append(next.el); drop(); high = next;
    } catch (err) { console.warn('hq: sharp image failed', err); }
  }
  return {
    reproject,
    ready: shot(s.box, Infinity, LOW_PX).then((low) => { lowPpu = low!.ppu; layer.prepend(low!.el); }),
    /** krok kamery; `on`: region widać w pełnym kryciu, inaczej ostry wycinek jest zbędny */
    moved(on: boolean) {
      clearTimeout(timer); seq++;
      if (on) timer = window.setTimeout(sharpen, SETTLE); else drop();
    },
  };
}
