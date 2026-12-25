// Marche na planszy: mapa z marche.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i dwa miejsca Ankony (scenes/ancona.ts).
import { REGION as MAP, LEDE, ALT } from './marche';
import { SCENES, PINS } from './scenes/marche';
import * as city from './scenes/ancona';
import type { FlatRegion } from './region';
import { ancona } from './scenes/stolice-6';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: ancona, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
