// Makiety regionów: cały region w uproszczeniu zamiast kafla miasta z działkami 3×3. Stolica z makietą (REGION_CITIES
// w capitals/index.ts) otwiera ją domyślnie, ?board3x3 przywraca dawną planszę; moduł ładuje się dopiero wtedy (dane
// wysokości mają kilkaset kB). Tagi makiety są te same co na planszy
// miasta, więc panel z miejscami i daniami działa bez zmian.
import { engine, type City } from '../engine';
import { CABRAS_SCENE, CABRAS_GEO } from './scenes/cabras';
import { SCENE_GEO } from './scenes/kit';
import { BARBAGIA_SCENE } from './scenes/barbagia';
import { GAVOI_SCENE } from './scenes/gavoi';
import { OGLIASTRA_SCENE } from './scenes/ogliastra';
import { GALLURA_SCENE } from './scenes/gallura';
import { CAGLIARI_SCENE } from './scenes/cagliari';
import { SARDEGNA, SARDEGNA_GEO } from './sardegna';
import { sicilia } from './sicilia';
import { CATANIA_SCENE } from './scenes-sicilia/catania';
import { PALERMO_SCENE } from './scenes-sicilia/palermo';
import { MODICA_SCENE } from './scenes-sicilia/modica';

export interface RegionModel { city: City; make: ReturnType<typeof engine>; credit: string }
const TERRAIN = 'Elevation: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>; SRTM data courtesy of the U.S. Geological Survey; ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration; Europe terrain data produced using Copernicus data and information funded by the European Union, EU-DEM layers.';
const cache = new Map<string, RegionModel>();
const DEFS: Record<string, () => RegionModel> = {
  cagliari: () => ({ city: SARDEGNA, make: engine(SARDEGNA_GEO), credit: TERRAIN }),
  // Sycylia (próbna, tylko z ?region): model liczy się dopiero tutaj, przy pierwszym otwarciu
  palermo: () => { const m = sicilia(); return { city: m.city, make: engine(m.geo), credit: TERRAIN }; },
};
/** makieta regionu dla stolicy albo undefined, gdy region jeszcze jej nie ma */
export function regionModel(cityId: string) {
  if (!DEFS[cityId]) return undefined;
  if (!cache.has(cityId)) cache.set(cityId, DEFS[cityId]());
  return cache.get(cityId);
}

/* ---------- zbliżenia: szczegółowa scena miejsca, kładziona na makiecie w miejscu jego winiety ---------- */
export interface Closeup { key: string; city: City; make: ReturnType<typeof engine> }
/** sceny według klucza; jedna scena może mieć kilka miejsc (Gavoi z ogniskiem pasterzy, trzy miejsca w Cagliari) */
const SCENE_DEFS: Record<string, () => City> = {
  cabras: () => CABRAS_SCENE, barbagia: () => BARBAGIA_SCENE, gavoi: () => GAVOI_SCENE,
  ogliastra: () => OGLIASTRA_SCENE, gallura: () => GALLURA_SCENE, casteddu: () => CAGLIARI_SCENE,
  // Sycylia (scenes-sicilia): klucze z przedrostkiem sic-
  'sic-catania': () => CATANIA_SCENE, 'sic-palermo': () => PALERMO_SCENE, 'sic-modica': () => MODICA_SCENE,
};
const SCENE_OF: Record<string, Record<string, string>> = {
  cagliari: { cabras: 'cabras', barbagia: 'barbagia', gavoi: 'gavoi', pastori: 'gavoi', ogliastra: 'ogliastra', gallura: 'gallura', mercato: 'casteddu', trattoria: 'casteddu', pasticceria: 'casteddu' },
  palermo: {
    catania: 'sic-catania', granita: 'sic-catania', modica: 'sic-modica', ragusano: 'sic-modica',
    ballaro: 'sic-palermo', meusa: 'sic-palermo', friggitoria: 'sic-palermo', cala: 'sic-palermo', pasticceria: 'sic-palermo', mondello: 'sic-palermo',
  },
};
const scenes = new Map<string, Closeup>();
/** Scena miejsca `tagId` albo null, gdy jeszcze jej nie ma (wtedy zostaje samo przybliżenie kamery na makiecie). */
export function closeup(cityId: string, tagId: string): Closeup | null {
  const key = SCENE_OF[cityId]?.[tagId];
  if (!key) return null;
  if (!scenes.has(key)) { const city = SCENE_DEFS[key](); scenes.set(key, { key, city, make: engine(key === 'cabras' ? CABRAS_GEO : SCENE_GEO) }); }
  return scenes.get(key)!;
}
