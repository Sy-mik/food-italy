// Makiety regionów (pilot): cały region w uproszczeniu zamiast kafla miasta z działkami 3×3. Włącza je ?region w adresie
// planszy stolicy; moduł ładuje się dopiero wtedy (dane wysokości mają kilkaset kB). Tagi makiety są te same co na planszy
// miasta, więc panel z miejscami i daniami działa bez zmian.
import { engine, engineFor, type City } from '../engine';
import { CITIES } from '../cities';
import { PLOT_WHERE } from '../plot-geo';
import { SARDEGNA, SARDEGNA_GEO } from './sardegna';

export interface RegionModel { city: City; make: ReturnType<typeof engine>; credit: string }
const TERRAIN = 'Elevation: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>; SRTM data courtesy of the U.S. Geological Survey; ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration; Europe terrain data produced using Copernicus data and information funded by the European Union, EU-DEM layers.';
const cache = new Map<string, RegionModel>();
const DEFS: Record<string, () => RegionModel> = {
  cagliari: () => ({ city: SARDEGNA, make: engine(SARDEGNA_GEO), credit: TERRAIN }),
};
/** makieta regionu dla stolicy albo undefined, gdy region jeszcze jej nie ma */
export function regionModel(cityId: string) {
  if (!DEFS[cityId]) return undefined;
  if (!cache.has(cityId)) cache.set(cityId, DEFS[cityId]());
  return cache.get(cityId);
}

/* ---------- zbliżenia: miejsce z makiety otwarte w szczegółowej wersji z planszy miasta ---------- */
const scenes = new Map<string, ReturnType<ReturnType<typeof engine>['renderScene']>>();
/** Obrazek miejsca `tagId` z planszy miasta (budowanej raz, w tle przy pierwszym zbliżeniu). Działka poza miastem: sama
 *  działka, bez sąsiadów. Miejsce w mieście albo na działce innego miejsca: wycinek z otoczeniem, reszta przygaszona. */
export function closeup(cityId: string, tagId: string, night: boolean): HTMLCanvasElement | null {
  const city = (CITIES as Record<string, City>)[cityId];
  if (!city) return null;
  let sc = scenes.get(cityId);
  if (!sc) { sc = engineFor(city).renderScene(city); scenes.set(cityId, sc); }
  const tag = sc.TAGS.findIndex((t) => t?.id === tagId);
  if (tag <= 0) return null;
  const { w, h, tags } = sc, buf = night ? sc.night : sc.day;
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (tags[y * w + x] === tag) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  // działka z własnym miejscem na mapie (plot-geo.ts) stoi sama; miejsce w mieście albo na cudzej działce: z otoczeniem
  const solid = !!PLOT_WHERE[cityId]?.[tagId] && n / ((x1 - x0 + 1) * (y1 - y0 + 1)) > 0.3, m = solid ? 4 : 44;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d')!, im = g.createImageData(cw, ch), dst = new Uint32Array(im.data.buffer);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = (y0 + y) * w + x0 + x, v = buf[i];
    if (!v) continue;
    if (tags[i] === tag) dst[y * cw + x] = v;
    else if (!solid) dst[y * cw + x] = (((v >>> 1) & 0x7f7f7f) + ((v >>> 3) & 0x1f1f1f)) | 0xff000000;
  }
  g.putImageData(im, 0, 0);
  return cv;
}
