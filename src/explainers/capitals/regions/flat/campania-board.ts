// Kampania na planszy: mapa z campania.ts razem ze scenami i znacznikami dużej karty (B-202/B-208, od nowa w B-236, 22 grudnia
// 2026). Osobny plik jak basilicata-board.ts: płynne przybliżanie mapy Włoch (main.ts, SEAMLESS_REGIONS) czyta tylko
// mapę, bez scen. Własne sceny mają wszystkie miejsca z winietą na mapie i miejsca Neapolu (scenes/napoli.ts).
import { REGION as MAP, LEDE, ALT } from './campania';
import { SCENES, PINS } from './scenes/campania';
import * as city from './scenes/napoli';
import CLIP from '../../../../map/clip/campania.json';
import type { FlatRegion } from './region';
import { napoli } from './scenes/stolice-2';

export { LEDE, ALT };
export const REGION: FlatRegion = { ...MAP, cityScene: napoli, scenes: { ...SCENES, ...city.SCENES }, hotspots: { ...PINS, ...city.PINS }, mask: CLIP, titleAt: [32, -85] };
