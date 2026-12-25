// Liguria na planszy: mapa z liguria.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i cztery miejsca Genui (scenes/genova.ts).
import { REGION as MAP, LEDE, ALT } from './liguria';
import { SCENES, PINS } from './scenes/liguria';
import * as city from './scenes/genova';
import type { FlatRegion } from './region';
import { genova } from './scenes/stolice-4';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: genova, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
