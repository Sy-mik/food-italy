// Abruzja na planszy: mapa z abruzzo.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i dwa miejsca L’Aquili (scenes/laquila.ts).
import { REGION as MAP, LEDE, ALT } from './abruzzo';
import { SCENES, PINS } from './scenes/abruzzo';
import * as city from './scenes/laquila';
import type { FlatRegion } from './region';
import { laquila } from './scenes/stolice-7';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: laquila, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
