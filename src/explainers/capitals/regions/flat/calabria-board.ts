// Kalabria na planszy: mapa z calabria.ts razem ze scenami i znacznikami dużej karty. Osobny plik od B-095 (15 grudnia
// 2026), jak sardegna-board.ts od B-091: płynne przybliżanie mapy Włoch (src/map/seamless.ts) czyta tylko mapę
// (CALABRIA_MAP), więc sceny trafiają do kawałka planszy i nie wczytują się przy przybliżaniu mapy kraju.
import { CALABRIA_MAP } from './calabria';
import { sceneOsteria } from './scenes/osteria';
import { sceneSalumeria } from './scenes/salumeria';
import { sceneForno } from './scenes/forno';
import type { FlatRegion } from './region';

export const CALABRIA: FlatRegion = {
  ...CALABRIA_MAP,
  // własne sceny dużej karty (B-036, 14 grudnia 2026): miejsca Catanzaro, które bez sceny pokazywały winietę samego miasta
  scenes: { osteria: sceneOsteria, salumeria: sceneSalumeria, forno: sceneForno },
  /** znaczniki na scenach karty: punkty sceny 320 × 200 z kodu scen (przesunięty element = nowy punkt) */
  hotspots: {
    osteria: { 'In bread': [240, 157], 'Morning snack': [280, 150], 'The name': [64, 162] },
    salumeria: { 'The meat': [104, 139], Pressed: [42, 131] },
    forno: { 'On paper': [152, 119], When: [243, 109] },
  },
};
