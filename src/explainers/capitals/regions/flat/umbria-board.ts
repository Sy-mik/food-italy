// Umbria na planszy: mapa z umbria.ts razem ze scenami i znacznikami dużej karty (B-236, 22 grudnia 2026). Osobny plik
// jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko mapę, bez scen.
// Własne sceny mają wszystkie miejsca z winietą na mapie i trzy miejsca Perugii (scenes/perugia.ts).
import { REGION as MAP, LEDE, ALT } from './umbria';
import { SCENES, PINS } from './scenes/umbria';
import * as city from './scenes/perugia';
import type { FlatRegion } from './region';
import { perugia } from './scenes/stolice-5';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: perugia, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS } };
