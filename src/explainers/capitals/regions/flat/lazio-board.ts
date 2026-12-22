// Lacjum na planszy: mapa z lazio.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie; sześć pieczątek Rzymu zostaje przy winiecie miasta.
import { REGION as MAP, LEDE, ALT } from './lazio';
import { SCENES, PINS } from './scenes/lazio';
import CLIP from '../../../../map/clip/lazio.json';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = {
  ...MAP, scenes: SCENES, hotspots: PINS, mask: CLIP, titleAt: [108, 0],
  frames: ['mosaic', 'purple', 'terracotta'].map((f) => `fm-frame-wolf fm-frame-${f}`),
};
