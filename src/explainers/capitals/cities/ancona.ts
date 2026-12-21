// Ancona: stolica bez planszy 3×3 (B-127, docs/PLAN-MAPY-PAPIER.md § 7d, sposób 1 z § 7c). Wpis niesie tylko tagi z B-125
// (regions/flat/four-regions.ts, przepisane bez zmian) dla mapy z papieru regionu i adresów miejsc; `build` nie
// istnieje, bo planszy 3×3 tej stolicy nie ma i nie będzie (D-001, B-038 „później”): BOARDLESS w members.ts.
import type { City } from '../engine';
import { MARCHE } from '../regions/flat/four-regions';

export const ANCONA: City = {
  id: 'ancona', name: 'Ancona', label: 'ANCONA',
  lede: 'Ancona, Marche: a map of the city on the Adriatic, the fried olives of Ascoli and the maccheroncini of Campofilone.',
  alt: 'Paper-cut map of Ancona\'s region; there is no isometric board for this capital.',
  dishes: ['olive-ascolane', 'vincisgrassi', 'brodetto', 'ciauscolo', 'casciotta-urbino', 'maccheroncini-di-campofilone', 'stoccafisso-anconetana', 'formaggio-di-fossa', 'frustingo', 'lonzino-di-fico'],
  tags: MARCHE.tags,
  build() { throw new Error('Ancona has no 3x3 board: its map is the paper map of the region'); },
};
