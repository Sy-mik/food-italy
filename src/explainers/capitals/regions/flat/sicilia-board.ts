// Sycylia na planszy: mapa z sicilia.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
import { REGION as MAP, LEDE, ALT } from './sicilia';
import * as s from './scenes/sicilia';
import * as city from './scenes/palermo';
import type { FlatRegion } from './region';
import { palermo } from './scenes/stolice-3';

export { LEDE, ALT };
export const REGION: FlatRegion = {
  ...MAP,
  cityScene: palermo,
  // wszystkie miejsca z winietą na mapie i pięć miejsc Palermo (scenes/palermo.ts)
  scenes: {
    ...city.SCENES,
    catania: s.sceneCatania, granita: s.sceneGranita, trapani: s.sceneTrapani, bronte: s.sceneBronte, marsala: s.sceneMarsala, belice: s.sceneBelice,
    tonnara: s.sceneTonnara, eolie: s.sceneEolie, mondello: s.sceneMondello, modica: s.sceneModica, ragusano: s.sceneRagusano,
  },
  hotspots: { trapani: s.HS_TRAPANI, bronte: s.HS_BRONTE, marsala: s.HS_MARSALA, tonnara: s.HS_TONNARA, eolie: s.HS_EOLIE, modica: s.HS_MODICA, ...city.PINS },
};
