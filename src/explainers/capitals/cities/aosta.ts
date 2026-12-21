// Aosta: stolica bez planszy 3×3 (B-126, docs/PLAN-MAPY-PAPIER.md § 7c, sposób 1). Wpis niesie tylko tagi z B-125
// (regions/flat/four-regions.ts, przepisane bez zmian) dla mapy z papieru regionu i adresów miejsc; `build` nie
// istnieje, bo planszy 3×3 tej stolicy nie ma i nie będzie (D-001, B-038 „później”): BOARDLESS w members.ts.
import type { City } from '../engine';
import { VALLE_D_AOSTA } from '../regions/flat/four-regions';

export const AOSTA: City = {
  id: 'aosta', name: 'Aosta', label: 'AOSTA',
  lede: 'Aosta, the Aosta Valley: a map of alpine pastures with fontina, Arnad lard and mocetta.',
  alt: 'Paper-cut map of Aosta\'s region; there is no isometric board for this capital.',
  dishes: ['fontina', 'fonduta-valdostana', 'lardo-di-arnad', 'carbonade-valdostana', 'seupa-valpellinentze', 'jambon-de-bosses', 'fromadzo', 'mocetta', 'tegole-valdostane', 'polenta-concia'],
  tags: VALLE_D_AOSTA.tags,
  build() { throw new Error('Aosta has no 3x3 board: its map is the paper map of the region'); },
};
