// Karuzela mapy z papieru regionu (B-113, M12 w Q-003): jedna strona dla każdej mapy z papieru (regions/flat), wybór
// z adresu ?of=<region>, który składa scripts/export-carousel.mjs z nazwy region-<region>:
// npm run export:carousel -- region-sardegna (albo region-calabria; inne regiony: nazwa pliku z regions/flat, np. puglia).
//  - slajd 1: cała mapa (kadr `frame` regionu z zapasem, w poziomie do szerokości slajdu) narysowana tym samym kodem co plansza w aplikacji (flatBoard), z podpisami
//    na mapie i źródłami danych mapy;
//  - po slajdzie na miejsce w kolejności dużej karty (tagi stolicy z miejscem na mapie): scena dużej karty (R.scenes),
//    a bez niej winieta z mapy w powiększeniu (sceneVignette), tak jak karta w aplikacji; nazwa miejsca, jedno danie
//    (pieczątka miejsca: `dish` albo pierwsze danie tagu; winieta: pierwsze danie tagu) z nazwą i opisem z bazy, źródło;
//  - ostatni slajd: pytanie do odbiorców i dania z karuzeli.
// Tylko import i użycie rysunków z src/explainers/capitals/regions/flat (tam nic się nie zmienia). Mapa z papieru jest
// wektorowa (SVG), więc skala jej okna nie musi być całkowita. Animacje winiet i scen stoją w przypadkowej fazie zrzutu,
// a rożen ognia pasterzy stoi stroną skóry, jak przy ograniczonym ruchu. Dopisane są tylko tytuły slajdów i pytanie.
import '../src/tokens.css';
import './carousel.css';
import './module-carousel.css';
import { CITIES } from '../src/explainers/capitals/cities';
import type { City, TagInfo } from '../src/explainers/capitals/engine';
import { CALABRIA, SARDEGNA_FLAT, flatBoard, type FlatRegion } from '../src/explainers/capitals/regions/flat';
import { sceneVignette } from '../src/explainers/capitals/regions/flat/art';
import { unfilter } from '../src/explainers/capitals/regions/flat/unfilter';
import { REGION_CAPITALS } from '../src/region-capitals';
import { regionName } from '../src/strings';
import { RATIOS } from './carousel-kit';
import { esc, renderModuleCarousel } from './module-carousel';
import { dishBlock, dishGrid, dishOf, sourceLine, type DishEn } from './dish-slide';

/** Sardynia i Kalabria z planszy (sceny dużej karty); pozostałe regiony z plików regions/flat/<region>.ts (eksport REGION). */
const BOARDS: Record<string, FlatRegion> = { sardegna: SARDEGNA_FLAT, calabria: CALABRIA };
const FILES = import.meta.glob<{ REGION?: FlatRegion }>('../src/explainers/capitals/regions/flat/*.ts');
const fileOf = (name: string) => `../src/explainers/capitals/regions/flat/${name}.ts`;
// Źródła danych map, jak pod planszą w aplikacji (TERRAIN i FLAT_CREDIT w regions/index.ts): Sardynia i Kalabria mają
// tylko wysokości, pozostałe mapy także granice ISTAT, jeziora i miasta z OpenStreetMap.
const TERRAIN = 'Elevation: Terrain Tiles; SRTM data courtesy of the U.S. Geological Survey; ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration; Europe terrain data produced using Copernicus data and information funded by the European Union, EU-DEM layers.';
const FLAT_CREDIT = 'Region borders: ISTAT via openpolis/geojson-italy (CC BY). Lakes: Natural Earth. Towns and peaks: © OpenStreetMap contributors (ODbL).';

/** wysokość okna mapy na slajdzie 1 przy 3:4 (px slajdu; 4:5 odejmuje różnicę wysokości), szerokość jak plansze */
const MAP_W = 936, MAP_H = 860;
/** zapas wokół kadru `frame` regionu (km): pieczątki, kompas i podziałka stoją przy samym jego brzegu */
const FRAME_PAD = 8;
const shortName = (t: TagInfo) => t.name.split(' · ')[0];
/** Okno mapy na slajdzie 1 (km mapy) i skala k (px slajdu na km): kadr `frame` z zapasem FRAME_PAD w całości, a w poziomie
 *  poszerzony przy tej samej skali do dostępnej szerokości, najwyżej do całej mapy (viewBox). Wąska mapa (Kalabria) bez
 *  tego ucinała przy brzegu podziałkę i podpisy (Crotone, Mar Tirreno). */
function mapWindow(R: FlatRegion, mapH: number) {
  const [VX, , VW] = R.geo.viewBox, [x0, y0, x1, y1] = [R.frame[0] - FRAME_PAD, R.frame[1] - FRAME_PAD, R.frame[2] + FRAME_PAD, R.frame[3] + FRAME_PAD];
  const k = Math.min(MAP_W / (x1 - x0), mapH / (y1 - y0)), w = Math.max(x1 - x0, Math.min(MAP_W / k, VW));
  const wx0 = Math.max(Math.min(VX, x0), Math.min((x0 + x1 - w) / 2, Math.max(x1, VX + VW) - w));
  return { box: [wx0, y0, wx0 + w, y1], k };
}

async function load(name: string): Promise<{ R: FlatRegion; credit: string }> {
  if (BOARDS[name]) return { R: BOARDS[name], credit: TERRAIN };
  const R = FILES[fileOf(name)] && (await FILES[fileOf(name)]()).REGION;
  if (!R) throw new Error(`Nie ma mapy z papieru ${name}: podaj sardegna, calabria albo nazwę pliku regions/flat/<region>.ts z eksportem REGION (np. puglia)`);
  return { R, credit: `${TERRAIN} ${FLAT_CREDIT}` };
}

/** Ustawia mapę z papieru w oknie `fig` tak, że widać w nim okno mapy [x0, y0, x1, y1] km (mapWindow). Czeka na obraz spodu mapy. */
async function mountMap(fig: HTMLElement, R: FlatRegion, city: City, [x0, y0, x1]: number[]) {
  const [VX, VY, VW, VH] = R.geo.viewBox;
  const s = fig.clientWidth / (x1 - x0);
  const stage = document.createElement('div');
  stage.className = 'rc-stage';
  const cv = document.createElement('canvas');
  cv.style.width = `${VW * s}px`; cv.style.height = `${VH * s}px`;
  cv.style.left = `${-(x0 - VX) * s}px`; cv.style.top = `${-(y0 - VY) * s}px`;
  stage.append(cv); fig.append(stage);
  flatBoard(R)(cv, city);
  // spód mapy (morze i arkusze) rysuje się do obrazu w tle (regions/flat/base.ts): najpierw cała mapa, a po 300 ms bez
  // zmian ostry wycinek okna; gdy obraz się nie uda, spód zostaje w SVG, tak jak w aplikacji
  const t0 = performance.now();
  while (fig.querySelector<SVGGElement>('.fm-base')?.style.display !== 'none' && performance.now() - t0 < 15_000) await new Promise((ok) => setTimeout(ok, 100));
  await new Promise((ok) => setTimeout(ok, 1500));
}

renderModuleCarousel(async () => {
  const name = new URLSearchParams(location.search).get('of') ?? '';
  if (!name) throw new Error('Podaj region: npm run export:carousel -- region-<region>, np. region-sardegna albo region-calabria');
  const { R, credit } = await load(name);
  const city = (CITIES as Record<string, City>)[R.city];
  if (!city) throw new Error(`Mapa ${name} wskazuje stolicę ${R.city}, której nie ma w CITIES`);
  const region = regionName(R.code), capital = REGION_CAPITALS[R.code].name;
  const cut = RATIOS['3:4'] - (document.body.dataset.ratio === '3x4' ? RATIOS['3:4'] : RATIOS['4:5']);

  // miejsca jak w dużej karcie (openCard w regions/flat/index.ts): tagi bez chip: false, które mają miejsce na mapie
  const places = city.tags.filter((t) => t.chip !== false && R.spots[t.id]);
  if (!places.length) throw new Error(`Mapa ${name} nie ma miejsc`);
  const picks: DishEn[] = places.map((t) => {
    const id = R.spots[t.id].dish ?? t.dishes?.[0];
    if (!id) throw new Error(`Miejsce ${t.id} na mapie ${name} nie ma dania`);
    return dishOf(id);
  });
  const n = places.length;
  const { box: win, k } = mapWindow(R, MAP_H - cut), [x0, y0, x1, y1] = win;
  const mapW = Math.floor((x1 - x0) * k), mapHpx = Math.floor((y1 - y0) * k);

  const cover = `<p class="kicker">Paper map · ${n} places</p>
    <h1>${esc(region)}</h1>
    <figure class="rc-map" data-map style="width:${mapW}px;height:${mapHpx}px"></figure>
    <p class="credit">${esc(credit)}</p>`;

  const spots = places.map((t, i) => {
    const s = R.spots[t.id], label = s.name ?? shortName(t), u = `rc${i}`;
    const own = R.scenes?.[t.id];
    const scene = own ? own(u) : sceneVignette(R.vig[s.vig ?? R.cityVig], esc(label), u);
    // nadtytuł jak w dużej karcie: obok którego miejsca, w stolicy albo miasto i region
    const where = s.near ? `Beside ${shortName(city.tags.find((x) => x.id === s.near) ?? t)}` : s.stamp ? `In ${capital}` : `${s.sub ? `${s.sub} · ` : ''}${region}`;
    return `<p class="kicker">${esc(where)} · ${i + 1} of ${n}</p>
      <h1>${esc(label)}</h1>
      <figure class="fm-card rc-scene"><div class="fm-card-scene">${scene}<div class="fm-grain"></div></div></figure>
      ${dishBlock(picks[i])}
      ${sourceLine([picks[i]])}`;
  });

  const all = [...new Map(picks.map((d) => [d.id, d])).values()];
  const ask = `<p class="kicker">${esc(region)} · ${all.length} dishes</p>
    <h1>Which one would you <em>try first?</em></h1>
    ${dishGrid(all, all.length > 8 ? 92 : 104)}`;

  return {
    slides: [cover, ...spots, ask],
    async after(box: HTMLElement) {
      await mountMap(box.querySelector<HTMLElement>('[data-map]')!, R, city, win);
      // sceny jak w dużej karcie: filtry naklejek jako rysunek (unfilter), ziarno papieru z mapy, rożen w położeniu
      // startowym (w aplikacji obraca go pętla spin() w regions/flat/index.ts; tu stoi jak przy ograniczonym ruchu)
      const grain = box.querySelector<HTMLElement>('[data-map] .fm-grain')?.style.backgroundImage ?? '';
      box.querySelectorAll<HTMLElement>('.rc-scene .fm-card-scene').forEach((el) => {
        unfilter(el);
        el.querySelector<HTMLElement>('.fm-grain')!.style.backgroundImage = grain;
        el.querySelectorAll<SVGGElement>('[data-spit]').forEach((g) => {
          const [cx, cy, a] = g.dataset.spit!.split(' ').map(Number);
          g.setAttribute('transform', `translate(${cx} ${cy}) rotate(${a}) scale(1 1)`);
        });
      });
    },
  };
});
