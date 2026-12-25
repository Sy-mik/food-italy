// Piemont na planszy: mapa z piemonte.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i cztery miejsca Turynu (scenes/torino.ts).
import { REGION as MAP, LEDE, ALT } from './piemonte';
import { SCENES, PINS } from './scenes/piemonte';
import * as city from './scenes/torino';
import CLIP from '../../../../map/clip/piemonte.json';
import type { FlatRegion } from './region';
import { torino } from './scenes/stolice-3';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: torino, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS }, mask: CLIP, titleAt: [-98, -92] };
