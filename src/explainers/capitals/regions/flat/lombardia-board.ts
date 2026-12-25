// Lombardia na planszy: mapa z lombardia.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i trzy miejsca Mediolanu (scenes/milano.ts).
import { REGION as MAP, LEDE, ALT } from './lombardia';
import { SCENES, PINS } from './scenes/lombardia';
import * as city from './scenes/milano';
import { milano } from './scenes/stolice';
import CLIP from '../../../../map/clip/lombardia.json';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, scenes: { ...SCENES, ...city.SCENES }, cityScene: milano, hotspots: { ...PINS, ...city.PINS }, mask: CLIP, titleAt: [62, -112] };
