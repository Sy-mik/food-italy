// Makiety regionów: cały region w uproszczeniu zamiast kafla miasta z działkami 3×3. Stolica z makietą (REGION_CITIES
// w capitals/index.ts) otwiera ją domyślnie, ?board3x3 przywraca dawną planszę; moduł ładuje się dopiero wtedy (dane
// wysokości mają kilkaset kB). Tagi makiety są te same co na planszy
// miasta, więc panel z miejscami i daniami działa bez zmian.
import { engine, engineFor, type City } from '../engine';
import { oldPlot } from './old-plots';
import { CABRAS_SCENE, CABRAS_GEO } from './scenes/cabras';
import { SCENE_GEO } from './scenes/kit';
import { BARBAGIA_SCENE } from './scenes/barbagia';
import { GAVOI_SCENE } from './scenes/gavoi';
import { OGLIASTRA_SCENE } from './scenes/ogliastra';
import { GALLURA_SCENE } from './scenes/gallura';
import { CAGLIARI_SCENE } from './scenes/cagliari';
import { SARDEGNA, SARDEGNA_GEO } from './sardegna';
import { sicilia, useSiciliaHd, type Relief } from './sicilia';
import { CATANIA_SCENE } from './scenes-sicilia/catania';
import { PALERMO_SCENE } from './scenes-sicilia/palermo';
import { MODICA_SCENE } from './scenes-sicilia/modica';
import { createBoard as createBoard2d, closeup2d, SICILIA_2D_LEDE, SICILIA_2D_ALT, OSM_CREDIT } from './sicilia-2d';
import { PALERMO } from '../cities/palermo';
import { createFlatBoard, openFlatCard, syncFlatCard, SARDEGNA_FLAT_LEDE, SARDEGNA_FLAT_ALT } from './flat';
import { CAGLIARI } from '../cities/cagliari';

/** map2d: płaska mapa (Sycylia pixel-art, sicilia-2d.ts; Sardynia z papieru, flat/) zamiast makiety 3D: bez obrotu.
 *  card: kliknięte miejsce otwiera dużą kartę nad mapą (Sardynia, flat/); `openDish` otwiera danie z karty, `go` przechodzi
 *  do innego miejsca (strzałki w karcie) tak jak kliknięcie na mapie, a ono otwiera jego kartę.
 *  syncCard: wskazano miejsce (0 = cały region); karta innego miejsca się zamyka. */
export interface RegionModel { city: City; make: ReturnType<typeof engine>; credit: string; map2d?: boolean; card?: (tag: number, openDish: (id: string) => void, go?: (tag: number) => void) => void; syncCard?: (tag: number) => void }
const TERRAIN = 'Elevation: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>; SRTM data courtesy of the U.S. Geological Survey; ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration; Europe terrain data produced using Copernicus data and information funded by the European Union, EU-DEM layers.';
const cache = new Map<string, RegionModel>();
const DEFS: Record<string, () => RegionModel> = {
  // Sardynia: domyślnie mapa z papieru (flat/, 11 grudnia 2026); ?island3d: makieta 3D
  cagliari: () => (island2d()
    ? { city: { ...CAGLIARI, label: 'SARDEGNA', lede: SARDEGNA_FLAT_LEDE, alt: SARDEGNA_FLAT_ALT }, make: { ...engineFor(CAGLIARI), createBoard: createFlatBoard }, credit: TERRAIN, map2d: true, card: openFlatCard, syncCard: syncFlatCard }
    : { city: SARDEGNA, make: engine(SARDEGNA_GEO), credit: TERRAIN }),
  // Sycylia: domyślnie płaska mapa 2D (sicilia-2d.ts, 11 grudnia 2026); ?island3d albo ?hd: makieta 3D, liczona dopiero tutaj
  palermo: () => {
    if (sicily2d()) return { city: { ...PALERMO, label: 'SICILIA', lede: SICILIA_2D_LEDE, alt: SICILIA_2D_ALT }, make: { ...engineFor(PALERMO), createBoard: createBoard2d }, credit: `${TERRAIN} ${OSM_CREDIT}`, map2d: true };
    const m = sicilia(); return { city: m.city, make: engine(m.geo), credit: TERRAIN };
  },
};
/** ?hd: Sycylia dwa razy gęściej (2,4 pola na km, docs/PLAN-SYCYLIA.md), próbnie. Dane (1,8 MB) ładują się osobno, tylko
 *  z tą flagą; wołać przed pierwszym regionModel('palermo'). */
export async function loadHd() {
  const r = (await import('./data/sicilia2.relief.json')).default as Relief;
  useSiciliaHd(r);
  cache.delete('palermo');
  hdOn = true;
}
/** Sycylia jako mapa 2D: domyślnie; ?island3d (albo ?hd, gęstsza makieta 3D) przywraca makietę 3D */
const sicily2d = () => { const q = new URLSearchParams(location.search); return !q.has('island3d') && !q.has('hd'); };
/** Sardynia jako mapa z papieru: domyślnie; ?island3d przywraca makietę 3D */
const island2d = () => !new URLSearchParams(location.search).has('island3d');
/** ?hd włączone: sceny Sycylii (?scenes) są pisane dla makiety podstawowej, więc przy niej zostają zbliżenia z dawnej planszy */
let hdOn = false;
/** makieta regionu dla stolicy albo undefined, gdy region jeszcze jej nie ma */
export function regionModel(cityId: string) {
  if (!DEFS[cityId]) return undefined;
  if (!cache.has(cityId)) cache.set(cityId, DEFS[cityId]());
  return cache.get(cityId);
}

/* ---------- zbliżenia: szczegółowa scena miejsca, kładziona na makiecie w miejscu jego winiety ---------- */
export interface Closeup {
  key: string; city: City; make: ReturnType<typeof engine>;
  /** zbliżenie z dawnej planszy 3×3 (old-plots.ts): które pola świata planszy zostają (createBoard `only`) */
  only?: (x: number, y: number) => boolean;
  /** przypięcie do makiety co do pola: punkt wyspy i punkt zbliżenia (współrzędne ciągłe świata); znane po zbudowaniu
   *  planszy zbliżenia. Bez niego zbliżenie zaczepia się środkiem swoich miejsc, a brzeg ma rozmyty w teren. */
  pin?: () => { isl: [number, number, number]; scn: [number, number, number] } | null;
  /** voxele makiety na voxel zbliżenia (domyślnie 0.5) */
  scale?: number;
  /** true: kamera kadruje wskazane miejsce w zbliżeniu (miasto z kilkoma miejscami), nie całe zbliżenie */
  byTag?: boolean;
  /** największe przybliżenie kamery na to zbliżenie jako krotność skali całej makiety (domyślnie 4,5 przy skali < 1, inaczej 3) */
  zoomMax?: number;
  /** miejsca makiety, których winietki zbliżenie zastępuje: makieta je chowa, dopóki zbliżenie jest otwarte (Board.hide) */
  hide?: string[];
}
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
/** regiony, których zbliżenia pochodzą z dawnej planszy 3×3 (old-plots.ts) zamiast ze scen; ?scenes przywraca sceny */
const OLD_PLOTS: Record<string, typeof oldPlot> = { palermo: oldPlot };
const scenes = new Map<string, Closeup>();
/** Zbliżenie miejsca `tagId` albo null, gdy go nie ma (wtedy zostaje samo przybliżenie kamery na makiecie).
 *  `scenesOnly`: także tam, gdzie zbliżenia są z dawnej planszy, weź scenę (porównanie, ?scenes). */
export function closeup(cityId: string, tagId: string, scenesOnly = false): Closeup | null {
  if (cityId === 'palermo' && sicily2d()) return closeup2d(tagId);
  // mapa z papieru nie kładzie zbliżeń: kliknięte miejsce otwiera dużą kartę (RegionModel.card)
  if (cityId === 'cagliari' && island2d()) return null;
  if ((!scenesOnly || hdOn) && OLD_PLOTS[cityId]) return OLD_PLOTS[cityId](tagId);
  const key = SCENE_OF[cityId]?.[tagId];
  if (!key) return null;
  if (!scenes.has(key)) { const city = SCENE_DEFS[key](); scenes.set(key, { key, city, make: engine(key === 'cabras' ? CABRAS_GEO : SCENE_GEO) }); }
  return scenes.get(key)!;
}
