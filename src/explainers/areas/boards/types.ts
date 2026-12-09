import type { City } from '../../capitals/engine';

/** Podpisy źródeł wymagane przez licencje: OSM (ODbL 1.0, link do strony z prawami) i kafle wysokości Tilezen Terrain Tiles
 *  (wymagane podpisy z tilezen/joerd docs/attribution.md: na lądzie we Włoszech SRTM, morze ETOPO1, EU-DEM w Europie). */
export const CREDIT_OSM = 'osm', CREDIT_TERRAIN = 'osm+terrain';
export type Credit = typeof CREDIT_OSM | typeof CREDIT_TERRAIN;

/** Plansza okolicy warstwy Places (docs/PLAN-MIEJSCA.md, krok 3). Tylko geometria i lista miejsc: nazwy, opisy, fakty
 *  i źródła tagów biorą się z data/areas (areaCity w boards/index.ts), więc nie piszemy ich drugi raz w pliku planszy. */
export interface AreaBoard {
  id: string;
  /** okolica z data/areas, którą plansza pokazuje */
  area: string;
  /** id miejsc z tej okolicy, które mają tag na planszy (kolejność = kolejność w legendzie) */
  spots: string[];
  /** opis planszy dla czytników ekranu */
  alt: string;
  build: City['build'];
  north?: City['north'];
  /** własny świat zamiast standardowej planszy z działkami: kwadrat o boku `side` voxeli, bez działek (engine() w capitals/engine.ts);
   *  `origin`: voxel świata, w którym stoi pole (0, 0) planszy (siatka może sięgać w ujemne pola); `top`: margines nad tylnym rogiem w pikselach; `zmax`: sufit świata w voxelach (domyślnie 84), wyższy dla gór.
   *  Obrys planszy nie musi być kwadratem: pola świata, w których nic nie stoi, zostają puste */
  world?: { side: number; sideY?: number; origin?: number | [number, number]; top?: number; zmax?: number };
  // sideY: świat prostokątny (side wzdłuż x, sideY wzdłuż y); origin jako para: osobny początek kafla wzdłuż x i y
  /** miejsca zasłonięte w widoku startowym: id miejsca → obrót 0–3 (liczba obrotów przyciskiem ROTATE od startu), w którym
   *  je widać. Wybór takiego miejsca (adres, przycisk pod planszą, nagłówek karty na telefonie) najpierw obraca planszę */
  views?: Record<string, number>;
  /** plansza zbudowana z danych OSM (`osm`) albo z OSM i kafli wysokości (`osm+terrain`): pod planszą pojawia się podpis źródeł */
  credit?: Credit;
}
