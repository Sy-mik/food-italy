// Prezentacja działek plansz stolic: miniatury, szlaki na mapie i mini-mapka są włączone domyślnie.
// Adres może to zmienić: ?demo=thumbs,routes (tylko wybrane), ?demo=blocks (dorzuca stare klocki na mapie), ?demo=off (wszystko wyłączone).
// `thumbs` i `minimap` działają na planszy miasta (explainers/capitals), w każdym stylu mapy. `routes` i `blocks` są
// na mapie Włoch, więc działają tylko w stylu `voxel` (mapDesign() niżej); domyślnie na mapie nie ma wiosek ani szlaków.
// ?demo=areas dorzuca okolice warstwy Places w stanie draft (docs/PLAN-MIEJSCA.md).
// `seamless` (B-079): pilot płynnego przybliżania, spód mapy z papieru Sardynii, Kalabrii (od B-095) i kolejnych
// regionów (od B-103 południe; lista SEAMLESS_REGIONS w src/main.ts) w kamerze mapy Włoch (src/map/seamless.ts,
// docs/WIDOK-PLANSZY.md). Od B-094 (D-033) włączony bez parametrów, niezależnie od listy w ?demo=…; wyłącza go
// ?seamless=off, a ?demo=off tylko wtedy, gdy w adresie nie ma też ?seamless. ?seamless=img rysuje spód bitmapą zamiast
// ścieżek SVG (do porównania); ?seamless i ?demo=seamless działają jak dotąd.
export type DemoFlag = 'thumbs' | 'routes' | 'minimap' | 'blocks' | 'areas' | 'seamless';
const DEFAULT: DemoFlag[] = ['thumbs', 'routes', 'minimap'];
const q = new URLSearchParams(location.search), raw = q.get('demo');
const ADDS = ['blocks', 'areas', 'seamless'];
const on = new Set<string>(raw === null || raw === '' ? DEFAULT : raw === 'off' ? [] : ADDS.includes(raw) ? [...DEFAULT, raw] : raw.split(','));
const seamlessQ = q.get('seamless');
if (seamlessQ === 'off') on.delete('seamless'); else if (seamlessQ !== null || raw !== 'off') on.add('seamless');
export const demo = (f: DemoFlag) => on.has(f);

// Styl mapy Włoch (B-093, docs/WIDOK-PLANSZY.md, „Styl mapy”):
// - 'plain' (domyślny): herby stolic, nazwy, warstwy i mapy z papieru, bez voxelowych ikon na mapie;
// - 'voxel' (?design=voxel): jak przed B-093, wokół stolic ich wioski (obrazki działek z pieczątkami i nazwami,
//   src/map-plots.ts), szlaki do nich i klocki z ?demo=blocks.
// Plansze miast po kliknięciu stolicy są w obu stylach takie same. Wybór stylu w interfejsie podepnie się tutaj.
export type MapDesign = 'plain' | 'voxel';
const DESIGN: MapDesign = q.get('design') === 'voxel' ? 'voxel' : 'plain';
export const mapDesign = (): MapDesign => DESIGN;

// Małe ikony miejsc na prawdziwych punktach i pieczątki dań na mapie regionu i na planszy (src/map/place-icons.ts); domyślne,
// ?icons=off przywraca dawne naklejki (do porównania)
export const SMALL_ICONS = q.get('icons') !== 'off';

// ?scenes=a, b, c…: jeden stały obraz w stylu okładek na dużej karcie miejsca (regions/flat/cover-scenes.ts), do porównania
// (Bronte b i c, Modica od a do e, Marsala a i b, Castelvetrano (id belice) od a do c, Ragusa (id ragusano) a i b, Catania od a do c). Bez tego Bronte pokazuje na zmianę b i c, Modica c i d, Marsala a i b, Castelvetrano a, b i c, Ragusa a i b, a Catania zawsze c.
// Cukiernia Santa Caterina w Palermo, Scopello (id tonnara) i Acireale (id granita) mają po jednym obrazie (b), Trapani też (c), Salina (id eolie) też (a), a trattoria w Mediolanie (id trattoria-milanese) b, zawsze ten sam.
export const SCENES_COVER = q.get('scenes');

// ?hq (próba): przybliżanie mapy kraju w jakości planszy. Spody regionów jako obrazy z miękkimi cieniami, doostrzane po
// zatrzymaniu (src/map/raster.ts), a w Kampanii także nazwy, dania i ozdoby planszy bez klikania regionu (src/map/seamless.ts)
export const HQ = q.has('hq');

// ?pixel (B-124, D-050): Sycylia w pixel-arcie (regions/sicilia-2d.ts) zamiast mapy z papieru (regions/flat/sicilia.ts); bez
// płynnego przybliżania Sycylii (SEAMLESS_REGIONS w src/main.ts); jej fokus jest wtedy wektorowy.
export const PIXEL = q.has('pixel');

// Diorama z papieru (docs/NAKLEJKI.md, D-114): domyślny wygląd mapy Sardynii i Sycylii na planszy i w płynnym przybliżaniu;
// ?dio=off przywraca dawne naklejki (do porównania).
export const DIORAMA = q.get('dio') !== 'off';

// Danie kliknięte w dużej kartce miejsca rozkłada się na niej jak złożona kartka papieru (B-255, openSheet
// w explainers/capitals/regions/flat/card.ts); domyślne, ?dishcard=off zamyka kartkę i otwiera panel, jak dawniej (do porównania).
export const DISH_CARD = q.get('dishcard') !== 'off';

// ?fun (próba, B-250): żywe morze na mapie kraju — płynące fale, płycizna z pianą, statki i dym nad Etną (src/map/fun.ts).
// ?fun=paper (B-252): do tego ląd i pasy morza namalowane jak dioramy regionów (scripts/build-country-paper.mjs).
export const FUN = q.has('fun'), FUN_PAPER = q.get('fun') === 'paper';

// ?heat (próba): suwak temperatury sosu w carbonarze (explainers/roman-pasta): surowy, kremowy albo ścięty.
export const HEAT = q.has('heat');

// Mapa startowa na telefonie (B-240): większa mapa (panel zwinięty do tytułu) z daniami. Domyślnie b: znane dania ze
// „Start with a dish”, w pozostałych regionach herby. Do porównania: ?home=c danie flagowe każdego regionu, bez herbów;
// ?home=off mała mapa z samymi herbami, jak dawniej.
const homeQ = q.get('home');
export const HOME = homeQ === 'off' ? undefined : homeQ === 'c' ? 'c' : 'b';

// ?pop (próba, B-268): po dolocie do regionu winiety wstają z mapy jak w książce pop-up (src/map/place-icons.ts)
export const POP = q.has('pop');
