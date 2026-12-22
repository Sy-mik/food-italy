// Molise na planszy: mapa z molise.ts razem ze scenami i znacznikami dużej karty (B-234, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
import { REGION as MAP, LEDE, ALT } from './molise';
import { sceneAgnone, HS_AGNONE } from './scenes/agnone';
import { sceneCapracotta, HS_CAPRACOTTA } from './scenes/capracotta';
import { sceneTartufo, HS_TARTUFO } from './scenes/tartufo';
import { sceneTermoli, HS_TERMOLI } from './scenes/termoli';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = {
  ...MAP,
  // własne sceny czterech miejsc; Conca Casale, Montenero, San Martino i cztery pieczątki Campobasso zostają przy winiecie
  scenes: { agnone: sceneAgnone, capracotta: sceneCapracotta, tartufo: sceneTartufo, termoli: sceneTermoli },
  hotspots: { agnone: HS_AGNONE, capracotta: HS_CAPRACOTTA, tartufo: HS_TARTUFO, termoli: HS_TERMOLI },
};
