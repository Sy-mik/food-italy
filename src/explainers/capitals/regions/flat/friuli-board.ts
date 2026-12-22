// Friuli-Wenecja Julijska na planszy: mapa z friuli.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i dwa miejsca Triestu (scenes/trieste.ts).
import { REGION as MAP, LEDE, ALT } from './friuli';
import { SCENES, PINS } from './scenes/friuli';
import * as city from './scenes/trieste';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
