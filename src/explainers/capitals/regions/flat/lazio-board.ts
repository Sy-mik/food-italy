// Lacjum na planszy: mapa z lazio.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i sześć miejsc Rzymu (scenes/roma.ts).
import { REGION as MAP, LEDE, ALT } from './lazio';
import { SCENES, PINS } from './scenes/lazio';
import * as city from './scenes/roma';
import { roma } from './scenes/stolice';
import CLIP from '../../../../map/clip/lazio.json';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, scenes: { ...SCENES, ...city.SCENES }, cityScene: roma, hotspots: { ...PINS, ...city.PINS }, mask: CLIP, titleAt: [94, 0] };
