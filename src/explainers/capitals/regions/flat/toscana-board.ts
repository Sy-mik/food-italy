// Toskania na planszy: mapa z toscana.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i cztery miejsca Florencji (scenes/firenze.ts).
import { REGION as MAP, LEDE, ALT } from './toscana';
import { SCENES, PINS } from './scenes/toscana';
import * as city from './scenes/firenze';
import CLIP from '../../../../map/clip/toscana.json';
import type { FlatRegion } from './region';
import { firenze } from './scenes/stolice-2';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: firenze, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS }, mask: CLIP, titleAt: [48, -116] };
