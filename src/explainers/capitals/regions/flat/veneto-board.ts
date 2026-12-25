// Wenecja Euganejska na planszy: mapa z veneto.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca, także trzy w Wenecji.
import { REGION as MAP, LEDE, ALT } from './veneto';
import { SCENES, PINS } from './scenes/veneto';
import CLIP from '../../../../map/clip/veneto.json';
import type { FlatRegion } from './region';
import { venezia } from './scenes/stolice-2';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: venezia, scenes: SCENES, hotspots: PINS, mask: CLIP, titleAt: [-108, -108] };
