// Trieste: stolica bez planszy 3×3 (B-126, docs/PLAN-MAPY-PAPIER.md § 7c, sposób 1). Wpis niesie tylko tagi z B-125
// (regions/flat/four-regions.ts, przepisane bez zmian) dla mapy z papieru regionu i adresów miejsc; `build` nie
// istnieje, bo planszy 3×3 tej stolicy nie ma i nie będzie (D-001, B-038 „później”): BOARDLESS w members.ts.
import type { City } from '../engine';
import { FRIULI_VENEZIA_GIULIA } from '../regions/flat/four-regions';

export const TRIESTE: City = {
  id: 'trieste', name: 'Trieste', label: 'TRIESTE',
  lede: 'Trieste, Friuli-Venezia Giulia: a map of the land of hams, from San Daniele to smoked Sauris, with montasio and frico.',
  alt: 'Paper-cut map of Trieste\'s region; there is no isometric board for this capital.',
  dishes: ['frico', 'prosciutto-san-daniele', 'jota', 'montasio', 'cjarsons', 'gubana', 'prosciutto-di-sauris', 'brovada-e-muset', 'presnitz', 'pitina'],
  tags: FRIULI_VENEZIA_GIULIA.tags,
  build() { throw new Error('Trieste has no 3x3 board: its map is the paper map of the region'); },
};
