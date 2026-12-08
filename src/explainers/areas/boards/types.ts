import type { City } from '../../capitals/engine';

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
  world?: { side: number; origin?: number; top?: number; zmax?: number };
}
