// Apulia na planszy: mapa z puglia.ts razem ze scenami i znacznikami dużej karty (B-202/B-208, od nowa w B-236, 22 grudnia
// 2026). Osobny plik jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko
// mapę, bez scen. Własne sceny mają wszystkie miejsca z winietą na mapie i cztery miejsca Bari (scenes/bari.ts).
import { REGION as MAP, LEDE, ALT } from './puglia';
import { SCENES, PINS } from './scenes/puglia';
import * as city from './scenes/bari';
import type { FlatRegion } from './region';
import { bari } from './scenes/stolice-4';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: bari, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
