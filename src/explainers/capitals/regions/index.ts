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
import { flatBoard, openFlatCard, syncFlatCard, SARDEGNA_FLAT, SARDEGNA_FLAT_LEDE, SARDEGNA_FLAT_ALT, CALABRIA, CALABRIA_FLAT_LEDE, CALABRIA_FLAT_ALT } from './flat';
import { CAGLIARI } from '../cities/cagliari';
import { CATANZARO } from '../cities/catanzaro';
import { CITIES } from '../cities';
import type { FlatRegion } from './flat/region';

/** map2d: płaska mapa (Sycylia pixel-art, sicilia-2d.ts; Sardynia i Kalabria z papieru, flat/) zamiast makiety 3D: bez obrotu.
 *  card: kliknięte miejsce otwiera dużą kartę nad mapą (Sardynia, flat/); `openDish` otwiera danie z karty, `go` przechodzi
 *  do innego miejsca (strzałki w karcie) tak jak kliknięcie na mapie, a ono otwiera jego kartę.
 *  syncCard: wskazano miejsce (0 = cały region); karta innego miejsca się zamyka. */
export interface RegionModel { city: City; make: ReturnType<typeof engine>; credit: string; map2d?: boolean; card?: (tag: number, openDish: (id: string) => void, go?: (tag: number) => void) => void; syncCard?: (tag: number) => void }
const TERRAIN = 'Elevation: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>; SRTM data courtesy of the U.S. Geological Survey; ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration; Europe terrain data produced using Copernicus data and information funded by the European Union, EU-DEM layers.';
const cache = new Map<string, RegionModel>();
const DEFS: Record<string, () => RegionModel> = {
  // Sardynia: domyślnie mapa z papieru (flat/, 11 grudnia 2026); ?island3d: makieta 3D; ?render=canvas: ta sama mapa
  // narysowana na Canvas w stylu dioramy (flat/canvas.ts, B-056)
  cagliari: () => (island2d()
    ? { city: { ...CAGLIARI, label: 'SARDEGNA', lede: SARDEGNA_FLAT_LEDE, alt: SARDEGNA_FLAT_ALT }, make: { ...engineFor(CAGLIARI), createBoard: flatBoard(SARDEGNA_FLAT, canvasMap()) }, credit: TERRAIN, map2d: true, card: openFlatCard, syncCard: syncFlatCard }
    : { city: SARDEGNA, make: engine(SARDEGNA_GEO), credit: TERRAIN }),
  // Kalabria: mapa z papieru jak Sardynia (flat/calabria.ts, 12 grudnia 2026); ?board3x3 przywraca planszę Catanzaro
  catanzaro: () => ({ city: { ...CATANZARO, label: 'CALABRIA', lede: CALABRIA_FLAT_LEDE, alt: CALABRIA_FLAT_ALT }, make: { ...engineFor(CATANZARO), createBoard: flatBoard(CALABRIA) }, credit: TERRAIN, map2d: true, card: openFlatCard, syncCard: syncFlatCard }),
  // Sycylia: domyślnie płaska mapa 2D (sicilia-2d.ts, 11 grudnia 2026); ?island3d albo ?hd: makieta 3D, liczona dopiero tutaj
  palermo: () => {
    if (sicily2d()) return { city: { ...PALERMO, label: 'SICILIA', lede: SICILIA_2D_LEDE, alt: SICILIA_2D_ALT }, make: { ...engineFor(PALERMO), createBoard: createBoard2d }, credit: `${TERRAIN} ${OSM_CREDIT}`, map2d: true };
    const m = sicilia(); return { city: m.city, make: engine(m.geo), credit: TERRAIN };
  },
};
/* Mapy z papieru kolejnych regionów (noc 12/13 grudnia 2026, Szymon: „alternatywa do obecnych widoków”): pod ?region,
   a regiony z płynnym przybliżaniem mapy Włoch domyślnie (D-035; od B-103 Basilicata, Apulia, Kampania i Molise, lista
   REGION_CITIES w capitals/index.ts); ?board3x3 przywraca planszę 3×3. Każda ładuje się osobno (dane ok. 250 kB), ten sam
   kawałek co przy płynnym przybliżaniu (SEAMLESS_REGIONS w main.ts): capitals/index.ts woła prepare() przed regionModel(). */
interface FlatMod { REGION: FlatRegion; LEDE: string; ALT: string }
const FLAT_LAZY: Record<string, () => Promise<FlatMod>> = {
  bari: () => import('./flat/puglia-board'),
  napoli: () => import('./flat/campania-board'),
  firenze: () => import('./flat/toscana'),
  milano: () => import('./flat/lombardia'),
  torino: () => import('./flat/piemonte'),
  bologna: () => import('./flat/emilia'),
  venezia: () => import('./flat/veneto'),
  roma: () => import('./flat/lazio'),
  genova: () => import('./flat/liguria'),
  laquila: () => import('./flat/abruzzo'),
  campobasso: () => import('./flat/molise'),
  perugia: () => import('./flat/umbria'),
  matera: () => import('./flat/basilicata'),
};
const FLAT_CREDIT = 'Region borders: ISTAT via openpolis/geojson-italy (CC BY). Lakes: Natural Earth. Towns and peaks: © OpenStreetMap contributors (ODbL).';
const flatLoaded = new Map<string, FlatMod | null>();
/** dane regionu są gotowe (albo region ich nie potrzebuje) */
export const ready = (cityId: string) => !FLAT_LAZY[cityId] || flatLoaded.has(cityId);
/** ładuje mapę z papieru regionu stolicy; po błędzie zostaje zwykła plansza */
export async function prepare(cityId: string) {
  if (ready(cityId)) return;
  try { flatLoaded.set(cityId, await FLAT_LAZY[cityId]()); } catch (e) { console.warn('regions: paper map failed to load for', cityId, e); flatLoaded.set(cityId, null); }
}
function lazyFlat(cityId: string): RegionModel | undefined {
  const f = flatLoaded.get(cityId), base = (CITIES as Record<string, City>)[cityId];
  if (!f || !base) return undefined;
  return { city: { ...base, label: f.REGION.name.toUpperCase(), lede: f.LEDE, alt: f.ALT }, make: { ...engineFor(base), createBoard: flatBoard(f.REGION) }, credit: `${TERRAIN} ${FLAT_CREDIT}`, map2d: true, card: openFlatCard, syncCard: syncFlatCard };
}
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
/** ?render=canvas: mapa z papieru Sardynii na Canvas (flat/canvas.ts, B-056, D-012); domyślnie zostaje SVG */
const canvasMap = () => new URLSearchParams(location.search).get('render') === 'canvas';
/** ?hd włączone: sceny Sycylii (?scenes) są pisane dla makiety podstawowej, więc przy niej zostają zbliżenia z dawnej planszy */
let hdOn = false;
/** makieta regionu dla stolicy albo undefined, gdy region jeszcze jej nie ma */
export function regionModel(cityId: string) {
  if (!DEFS[cityId]) { if (!cache.has(cityId)) { const m = lazyFlat(cityId); if (m) cache.set(cityId, m); } return cache.get(cityId); }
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
