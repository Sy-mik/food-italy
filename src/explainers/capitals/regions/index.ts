// Mapy regionów: cały region w uproszczeniu zamiast kafla miasta z działkami 3×3. Stolica z mapą (REGION_CITIES
// w capitals/index.ts) otwiera ją domyślnie, ?board3x3 przywraca dawną planszę; moduł ładuje się dopiero wtedy.
// Makiety 3D wysp (Sycylia, Sardynia) usunięto w B-108 (D-040); pixel-art Sycylii jest od B-124 za flagą ?pixel. Tagi mapy są te same co na planszy
// miasta, więc panel z miejscami i daniami działa bez zmian.
import { engine, engineFor, type City } from '../engine';
import { createBoard as createBoard2d, closeup2d, SICILIA_2D_LEDE, SICILIA_2D_ALT, OSM_CREDIT } from './sicilia-2d';
import { PALERMO } from '../cities/palermo';
import { flatBoard, loadCanvasMap, openFlatCard, syncFlatCard, SARDEGNA_FLAT, SARDEGNA_FLAT_LEDE, SARDEGNA_FLAT_ALT, CALABRIA, CALABRIA_FLAT_LEDE, CALABRIA_FLAT_ALT } from './flat';
import { CAGLIARI } from '../cities/cagliari';
import { CATANZARO } from '../cities/catanzaro';
import { CITIES } from '../cities';
import type { FlatRegion } from './flat/region';
import { DECOR, DIO_REGIONS, DIORAMA, PIXEL } from '../../../demo-flags';

/** map2d: płaska mapa (Sycylia pixel-art, sicilia-2d.ts; Sardynia i Kalabria z papieru, flat/) zamiast makiety 3D: bez obrotu.
 *  card: kliknięte miejsce otwiera dużą kartę nad mapą (Sardynia, flat/); `openDish` otwiera danie z karty, `go` przechodzi
 *  do innego miejsca (strzałki w karcie) tak jak kliknięcie na mapie, a ono otwiera jego kartę.
 *  syncCard: wskazano miejsce (0 = cały region); karta innego miejsca się zamyka. */
export interface RegionModel { /** rysunki miejsc bez dania (id miejsca → SVG 20 × 20) na listę miejsc */ glyphs?: Record<string, string | undefined>; city: City; make: ReturnType<typeof engine>; credit: string; map2d?: boolean; card?: (tag: number, openDish: (id: string) => void, go?: (tag: number) => void) => void; syncCard?: (tag: number) => void }
const TERRAIN = 'Elevation: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Terrain Tiles</a>; SRTM data courtesy of the U.S. Geological Survey; ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration; Europe terrain data produced using Copernicus data and information funded by the European Union, EU-DEM layers.';
const cache = new Map<string, RegionModel>();
const DEFS: Record<string, () => RegionModel> = {
  // Sardynia: mapa z papieru (flat/, 11 grudnia 2026); ?render=canvas: ta sama mapa
  // narysowana na Canvas w stylu dioramy (flat/canvas.ts, B-056)
  cagliari: () => ({ city: { ...CAGLIARI, label: 'SARDEGNA', lede: SARDEGNA_FLAT_LEDE, alt: SARDEGNA_FLAT_ALT }, make: { ...engineFor(CAGLIARI), createBoard: flatBoard(sardegna ?? SARDEGNA_FLAT, canvasMap(), DIORAMA, DECOR) }, credit: TERRAIN, map2d: true, card: openFlatCard, syncCard: syncFlatCard }),
  // Kalabria: mapa z papieru jak Sardynia (flat/calabria.ts, 12 grudnia 2026); ?board3x3 przywraca planszę Catanzaro
  catanzaro: () => ({ city: { ...CATANZARO, label: 'CALABRIA', lede: CALABRIA_FLAT_LEDE, alt: CALABRIA_FLAT_ALT }, make: { ...engineFor(CATANZARO), createBoard: flatBoard(calabria ?? CALABRIA, false, false, DECOR) }, credit: TERRAIN, map2d: true, card: openFlatCard, syncCard: syncFlatCard }),
  // Sycylia w pixel-arcie (sicilia-2d.ts, 11 grudnia 2026): tylko za flagą ?pixel (B-124, D-050); domyślnie mapa z papieru (FLAT_LAZY)
  ...(PIXEL ? { palermo: () => ({ city: { ...PALERMO, label: 'SICILIA', lede: SICILIA_2D_LEDE, alt: SICILIA_2D_ALT }, make: { ...engineFor(PALERMO), createBoard: createBoard2d }, credit: `${TERRAIN} ${OSM_CREDIT}`, map2d: true }) } : {}),
};
/* Mapy z papieru kolejnych regionów (noc 12/13 grudnia 2026, Szymon: „alternatywa do obecnych widoków”): pod ?region,
   a regiony z płynnym przybliżaniem mapy Włoch domyślnie (D-035; od B-103 Basilicata, Apulia, Kampania i Molise, od B-104 Lacjum, Abruzja, Umbria i Toskania, od B-105 Liguria, Piemont i Lombardia, od B-106 Emilia-Romania i Wenecja Euganejska, od B-126 Dolina Aosty, Trydent-Górna Adyga i Friuli-Wenecja Julijska, od B-124 Sycylia, od B-127 Marche; lista
   REGION_CITIES w capitals/index.ts); ?board3x3 przywraca planszę 3×3. Każda ładuje się osobno (dane ok. 250 kB), ten sam
   kawałek co przy płynnym przybliżaniu (SEAMLESS_REGIONS w main.ts): capitals/index.ts woła prepare() przed regionModel(). */
interface FlatMod { REGION: FlatRegion; LEDE: string; ALT: string }
const FLAT_LAZY: Record<string, () => Promise<FlatMod>> = {
  bari: () => import('./flat/puglia-board'),
  napoli: () => import('./flat/campania-board'),
  firenze: () => import('./flat/toscana-board'),
  milano: () => import('./flat/lombardia-board'),
  torino: () => import('./flat/piemonte-board'),
  bologna: () => import('./flat/emilia-board'),
  venezia: () => import('./flat/veneto-board'),
  roma: () => import('./flat/lazio-board'),
  genova: () => import('./flat/liguria-board'),
  laquila: () => import('./flat/abruzzo-board'),
  campobasso: () => import('./flat/molise-board'),
  perugia: () => import('./flat/umbria-board'),
  matera: () => import('./flat/basilicata-board'),
  aosta: () => import('./flat/aosta-board'),
  trento: () => import('./flat/trentino-board'),
  trieste: () => import('./flat/friuli-board'),
  ancona: () => import('./flat/marche-board'),
  palermo: () => import('./flat/sicilia-board'),
};
const FLAT_CREDIT = 'Region borders: ISTAT via openpolis/geojson-italy (CC BY). Lakes: Natural Earth. Towns and peaks: © OpenStreetMap contributors (ODbL).';
const flatLoaded = new Map<string, FlatMod | null>();
/** dane regionu są gotowe (albo region ich nie potrzebuje) */
export const ready = (cityId: string) => (cityId === 'cagliari' && (DECOR || canvasMap()) ? !!sardegna : cityId === 'catanzaro' && DECOR ? !!calabria : !FLAT_LAZY[cityId] || !!DEFS[cityId] || flatLoaded.has(cityId));
/** Sardynia (domyślnie i z ?render=canvas) i Kalabria z winietami dioramy */
let sardegna: FlatRegion | undefined, calabria: FlatRegion | undefined;
const dio = () => import('./flat/dio-vigs');
/** ładuje mapę z papieru regionu stolicy; po błędzie zostaje zwykła plansza */
export async function prepare(cityId: string) {
  if (ready(cityId)) return;
  if (cityId === 'cagliari') {
    try { if (canvasMap()) await loadCanvasMap(); sardegna = await (await dio()).withDio(SARDEGNA_FLAT); } catch (e) { console.warn('regions: diorama pictures failed to load', e); sardegna = SARDEGNA_FLAT; }
    return;
  }
  if (cityId === 'catanzaro') {
    calabria = await dio().then((d) => d.withDio(CALABRIA)).catch((e) => { console.warn('regions: diorama pictures failed to load', e); return CALABRIA; });
    return;
  }
  try { const m = await FLAT_LAZY[cityId](); flatLoaded.set(cityId, DECOR ? { ...m, REGION: await dio().then((d) => d.withDio(m.REGION)).catch(() => m.REGION) } : m); } catch (e) { console.warn('regions: paper map failed to load for', cityId, e); flatLoaded.set(cityId, null); }
}
function lazyFlat(cityId: string): RegionModel | undefined {
  const f = flatLoaded.get(cityId), base = (CITIES as Record<string, City>)[cityId];
  if (!f || !base) return undefined;
  return { city: { ...base, label: f.REGION.name.toUpperCase(), lede: f.LEDE, alt: f.ALT }, make: { ...engineFor(base), createBoard: flatBoard(f.REGION, false, DIORAMA && DIO_REGIONS.includes(f.REGION.code), DECOR) }, credit: `${TERRAIN} ${FLAT_CREDIT}`, map2d: true, card: openFlatCard, syncCard: syncFlatCard,
    glyphs: Object.fromEntries(Object.entries(f.REGION.spots).map(([id, s]) => [id, s.glyph])) };
}
/** ?render=canvas: mapa z papieru Sardynii na Canvas (flat/canvas.ts, B-056, D-012); domyślnie zostaje SVG */
const canvasMap = () => new URLSearchParams(location.search).get('render') === 'canvas';
/** mapa regionu dla stolicy albo undefined, gdy region jeszcze jej nie ma */
export function regionModel(cityId: string) {
  if (!DEFS[cityId]) { if (!cache.has(cityId)) { const m = lazyFlat(cityId); if (m) cache.set(cityId, m); } return cache.get(cityId); }
  if (!cache.has(cityId)) cache.set(cityId, DEFS[cityId]());
  return cache.get(cityId);
}

/* ---------- zbliżenia: szczegółowa scena miejsca, kładziona na makiecie w miejscu jego winiety ---------- */
export interface Closeup {
  key: string; city: City; make: ReturnType<typeof engine>;
  /** zbliżenie z planszy miejsca (Sycylia 2D): które pola świata planszy zostają (createBoard `only`) */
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
/** Zbliżenie miejsca `tagId` albo null, gdy go nie ma (wtedy zostaje samo przybliżenie kamery na mapie). Zbliżenia ma
 *  tylko mapa 2D Sycylii; mapy z papieru nie kładą zbliżeń: kliknięte miejsce otwiera dużą kartę (RegionModel.card). */
export function closeup(cityId: string, tagId: string): Closeup | null {
  return cityId === 'palermo' && PIXEL ? closeup2d(tagId) : null;
}
