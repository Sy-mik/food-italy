// Trento: stolica bez planszy 3×3 (B-126, docs/PLAN-MAPY-PAPIER.md § 7c, sposób 1). Wpis niesie tylko tagi z B-125
// (regions/flat/four-regions.ts, przepisane bez zmian) dla mapy z papieru regionu i adresów miejsc; `build` nie
// istnieje, bo planszy 3×3 tej stolicy nie ma i nie będzie (D-001, B-038 „później”): BOARDLESS w members.ts.
import type { City } from '../engine';
import { TRENTINO_ALTO_ADIGE } from '../regions/flat/four-regions';

export const TRENTO: City = {
  id: 'trento', name: 'Trento', label: 'TRENTO',
  lede: 'Trento, Trentino-Alto Adige: a map of Tyrolean valleys under the Dolomites, with speck, canederli and Schüttelbrot.',
  alt: 'Paper-cut map of Trento\'s region; there is no isometric board for this capital.',
  dishes: ['canederli', 'speck-alto-adige', 'strudel-di-mele', 'schuttelbrot', 'spatzle', 'strangolapreti', 'puzzone-di-moena', 'kaiserschmarrn', 'zelten', 'carne-salada'],
  tags: TRENTINO_ALTO_ADIGE.tags,
  build() { throw new Error('Trento has no 3x3 board: its map is the paper map of the region'); },
};
