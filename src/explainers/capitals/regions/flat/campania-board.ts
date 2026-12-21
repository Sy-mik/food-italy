// Kampania na planszy: mapa z campania.ts razem ze scenami i znacznikami dużej karty (B-202, 21 grudnia 2026). Osobny
// plik jak sardegna-board.ts i calabria-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko
// mapę (campania.ts), więc sceny trafiają do kawałka planszy i nie wczytują się przy przybliżaniu mapy kraju.
import { REGION as MAP, LEDE, ALT } from './campania';
import { sceneVesuvio, HS_VESUVIO } from './scenes/vesuvio';
import { sceneBufala, HS_BUFALA } from './scenes/castel-volturno';
import { sceneLimoni, HS_LIMONI } from './scenes/sorrento';
import { sceneGragnano, HS_GRAGNANO } from './scenes/gragnano';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = {
  ...MAP,
  // własne sceny dużej karty czterech miejsc na wsi; Neapol, Pozzuoli i trzy pieczątki w zatoce zostają przy winiecie
  scenes: { vesuvio: sceneVesuvio, bufala: sceneBufala, limoni: sceneLimoni, gragnano: sceneGragnano },
  hotspots: { vesuvio: HS_VESUVIO, bufala: HS_BUFALA, limoni: HS_LIMONI, gragnano: HS_GRAGNANO },
};
