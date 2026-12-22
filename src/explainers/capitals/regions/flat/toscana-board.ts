// Toskania na planszy: mapa z toscana.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca, także cztery we Florencji.
import { REGION as MAP, LEDE, ALT } from './toscana';
import { SCENES, PINS } from './scenes/toscana';
import CLIP from '../../../../map/clip/toscana.json';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, scenes: SCENES, hotspots: PINS, mask: CLIP, titleAt: [48, -116] };
