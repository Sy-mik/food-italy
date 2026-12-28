// Basilicata na planszy: mapa z basilicata.ts razem ze scenami i znacznikami dużej karty (B-233, 22 grudnia 2026). Osobny
// plik jak puglia-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
import { REGION as MAP, LEDE, ALT } from './basilicata';
import * as city from './scenes/matera';
import { scenePascoli, HS_PASCOLI } from './scenes/pascoli';
import { scenePicerno, HS_PICERNO } from './scenes/picerno';
import { sceneSarconi, HS_SARCONI } from './scenes/sarconi';
import { sceneSenise, HS_SENISE } from './scenes/senise';
import { sceneMoliterno, sceneRotonda, HS_MOLITERNO, HS_ROTONDA } from './scenes/basilicata-2';
import type { FlatRegion } from './region';
import { matera } from './scenes/stolice-5';

export { LEDE, ALT };
export const REGION: FlatRegion = {
  ...MAP,
  cityScene: matera,
  // własne sceny wszystkich miejsc z winietą na mapie i trzy miejsca Matery (scenes/matera.ts)
  scenes: { pascoli: scenePascoli, picerno: scenePicerno, sarconi: sceneSarconi, senise: sceneSenise, moliterno: sceneMoliterno, rotonda: sceneRotonda, ...city.SCENES },
  hotspots: { pascoli: HS_PASCOLI, picerno: HS_PICERNO, sarconi: HS_SARCONI, senise: HS_SENISE, moliterno: HS_MOLITERNO, rotonda: HS_ROTONDA, ...city.PINS },
};
