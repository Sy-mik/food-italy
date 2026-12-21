// Apulia na planszy: mapa z puglia.ts razem ze scenami i znacznikami dużej karty (B-208, 21 grudnia 2026). Osobny plik jak
// campania-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę (puglia.ts), więc sceny
// trafiają do kawałka planszy i nie wczytują się przy przybliżaniu mapy kraju.
import { REGION as MAP, LEDE, ALT } from './puglia';
import { sceneAndria, HS_ANDRIA } from './scenes/andria';
import { sceneAltamura, HS_ALTAMURA } from './scenes/altamura';
import { sceneItria, HS_ITRIA } from './scenes/itria';
import { sceneLecce, HS_LECCE } from './scenes/lecce';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = {
  ...MAP,
  // własne sceny dużej karty czterech miejsc; Bari i cztery pieczątki dań w morzu zostają przy winiecie
  scenes: { andria: sceneAndria, altamura: sceneAltamura, itria: sceneItria, lecce: sceneLecce },
  hotspots: { andria: HS_ANDRIA, altamura: HS_ALTAMURA, itria: HS_ITRIA, lecce: HS_LECCE },
};
