// Prezentacja działek plansz stolic: miniatury, szlaki na mapie i mini-mapka są włączone domyślnie.
// Adres może to zmienić: ?demo=thumbs,routes (tylko wybrane), ?demo=blocks (dorzuca stare klocki na mapie), ?demo=off (wszystko wyłączone).
// ?demo=areas dorzuca okolice warstwy Places w stanie draft (docs/PLAN-MIEJSCA.md).
export type DemoFlag = 'thumbs' | 'routes' | 'minimap' | 'blocks' | 'areas';
const DEFAULT: DemoFlag[] = ['thumbs', 'routes', 'minimap'];
const raw = new URLSearchParams(location.search).get('demo');
const on = new Set<string>(raw === null || raw === '' ? DEFAULT : raw === 'off' ? [] : raw === 'blocks' || raw === 'areas' ? [...DEFAULT, raw] : raw.split(','));
export const demo = (f: DemoFlag) => on.has(f);
