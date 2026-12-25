// Emilia-Romania na planszy: mapa z emilia.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i cztery miejsca Bolonii (scenes/bologna.ts).
import { REGION as MAP, LEDE, ALT } from './emilia';
import { SCENES, PINS } from './scenes/emilia';
import * as city from './scenes/bologna';
import type { FlatRegion } from './region';
import { bologna } from './scenes/stolice-3';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: bologna, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
