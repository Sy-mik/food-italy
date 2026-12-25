// Kalabria na planszy: mapa z calabria.ts razem ze scenami i znacznikami dużej karty. Osobny plik od B-095 (15 grudnia
// 2026), jak sardegna-board.ts od B-091: płynne przybliżanie mapy Włoch (src/map/seamless.ts) czyta tylko mapę
// (CALABRIA_MAP), więc sceny trafiają do kawałka planszy i nie wczytują się przy przybliżaniu mapy kraju.
import { CALABRIA_MAP } from './calabria';
import { sceneOsteria } from './scenes/osteria';
import { sceneSalumeria } from './scenes/salumeria';
import { sceneForno } from './scenes/forno';
import { sceneSila, HS_SILA } from './scenes/sila';
import { sceneRossano, HS_ROSSANO } from './scenes/rossano';
import { scenePizzo, HS_PIZZO } from './scenes/pizzo';
import { sceneTropea, HS_TROPEA } from './scenes/tropea';
import { sceneSpilinga, HS_SPILINGA } from './scenes/spilinga';
import { sceneReggio, HS_REGGIO } from './scenes/reggio';
import type { FlatRegion } from './region';
import { catanzaro } from './scenes/stolice-7';

export const CALABRIA: FlatRegion = {
  ...CALABRIA_MAP,
  cityScene: catanzaro,
  // własne sceny dużej karty (B-036, 14 grudnia 2026): miejsca Catanzaro, które bez sceny pokazywały winietę samego miasta;
  // sześć miejsc regionu od B-235 (22 grudnia 2026)
  scenes: { osteria: sceneOsteria, salumeria: sceneSalumeria, forno: sceneForno, sila: sceneSila, rossano: sceneRossano, pizzo: scenePizzo, tropea: sceneTropea, spilinga: sceneSpilinga, reggio: sceneReggio },
  /** znaczniki na scenach karty: punkty sceny 320 × 200 z kodu scen (przesunięty element = nowy punkt) */
  hotspots: {
    osteria: { 'In bread': [240, 157], 'Morning snack': [280, 150], 'The name': [64, 162] },
    salumeria: { 'The meat': [104, 139], Pressed: [42, 131] },
    forno: { 'On paper': [152, 119], When: [243, 109] },
    sila: HS_SILA, rossano: HS_ROSSANO, pizzo: HS_PIZZO, tropea: HS_TROPEA, spilinga: HS_SPILINGA, reggio: HS_REGGIO,
  },
};
