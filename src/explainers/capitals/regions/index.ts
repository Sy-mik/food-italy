// Makiety regionów (pilot): cały region w uproszczeniu zamiast kafla miasta z działkami 3×3. Włącza je ?region w adresie
// planszy stolicy; moduł ładuje się dopiero wtedy (dane wysokości mają kilkaset kB). Tagi makiety są te same co na planszy
// miasta, więc panel z miejscami i daniami działa bez zmian.
import { engine, type City } from '../engine';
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
