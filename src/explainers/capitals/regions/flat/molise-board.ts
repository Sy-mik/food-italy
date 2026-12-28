// Molise na planszy: mapa z molise.ts razem ze scenami i znacznikami dużej karty (B-234, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
import { REGION as MAP, LEDE, ALT } from './molise';
import * as city from './scenes/campobasso';
import { sceneAgnone, HS_AGNONE } from './scenes/agnone';
import { sceneCapracotta, HS_CAPRACOTTA } from './scenes/capracotta';
import { sceneTartufo, HS_TARTUFO } from './scenes/tartufo';
import { sceneTermoli, HS_TERMOLI } from './scenes/termoli';
import { sceneConca, sceneMontenero, sceneSanMartino, HS_CONCA, HS_MONTENERO, HS_SANMARTINO } from './scenes/molise-2';
import type { FlatRegion } from './region';
import { campobasso } from './scenes/stolice-7';

export { LEDE, ALT };
export const REGION: FlatRegion = {
  ...MAP,
  cityScene: campobasso,
  // własne sceny wszystkich miejsc z winietą na mapie i cztery miejsca Campobasso (scenes/campobasso.ts)
  scenes: { agnone: sceneAgnone, capracotta: sceneCapracotta, tartufo: sceneTartufo, termoli: sceneTermoli, conca: sceneConca, montenero: sceneMontenero, sanmartino: sceneSanMartino, ...city.SCENES },
  hotspots: { agnone: HS_AGNONE, capracotta: HS_CAPRACOTTA, tartufo: HS_TARTUFO, termoli: HS_TERMOLI, conca: HS_CONCA, montenero: HS_MONTENERO, sanmartino: HS_SANMARTINO, ...city.PINS },
};
