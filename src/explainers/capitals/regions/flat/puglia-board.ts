// Apulia na planszy: mapa z puglia.ts razem ze scenami i znacznikami dużej karty (B-202/B-208, od nowa w B-236, 22 grudnia
// 2026). Osobny plik jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko
// mapę, bez scen. Własne sceny mają wszystkie miejsca z winietą na mapie; Bari i cztery pieczątki dań w morzu zostają przy winiecie miasta.
import { REGION as MAP, LEDE, ALT } from './puglia';
import { SCENES, PINS } from './scenes/puglia';
import type { FlatRegion } from './region';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, scenes: SCENES, hotspots: PINS };
