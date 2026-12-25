// Dolina Aosty na planszy: mapa z aosta.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i dwa miejsca Aosty (scenes/aosta-citta.ts).
import { REGION as MAP, LEDE, ALT } from './aosta';
import { SCENES, PINS } from './scenes/aosta';
import * as city from './scenes/aosta-citta';
import type { FlatRegion } from './region';
import { aosta } from './scenes/stolice-6';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: aosta, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
