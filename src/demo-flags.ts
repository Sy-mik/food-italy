// Prezentacja działek plansz stolic: miniatury, szlaki na mapie i mini-mapka są włączone domyślnie.
// Adres może to zmienić: ?demo=thumbs,routes (tylko wybrane), ?demo=blocks (dorzuca stare klocki na mapie), ?demo=off (wszystko wyłączone).
// ?demo=areas dorzuca okolice warstwy Places w stanie draft (docs/PLAN-MIEJSCA.md).
// ?demo=seamless albo krócej ?seamless (B-079): pilot płynnego przybliżania, spód mapy z papieru Sardynii w kamerze mapy
// Włoch (src/map/seamless.ts, docs/WIDOK-PLANSZY.md); ?seamless=img rysuje go bitmapą zamiast ścieżek SVG (do porównania).
export type DemoFlag = 'thumbs' | 'routes' | 'minimap' | 'blocks' | 'areas' | 'seamless';
const DEFAULT: DemoFlag[] = ['thumbs', 'routes', 'minimap'];
const q = new URLSearchParams(location.search), raw = q.get('demo');
const ADDS = ['blocks', 'areas', 'seamless'];
const on = new Set<string>(raw === null || raw === '' ? DEFAULT : raw === 'off' ? [] : ADDS.includes(raw) ? [...DEFAULT, raw] : raw.split(','));
if (q.has('seamless')) on.add('seamless');
export const demo = (f: DemoFlag) => on.has(f);
