// Wenecja Euganejska na planszy: mapa z veneto.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie; Wenecja z trzema pieczątkami zostaje przy winiecie miasta.
import { REGION as MAP, LEDE, ALT } from './veneto';
import { SCENES, PINS } from './scenes/veneto';
import CLIP from '../../../../map/clip/veneto.json';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, scenes: SCENES, hotspots: PINS, mask: CLIP, titleAt: [-108, -108] };
