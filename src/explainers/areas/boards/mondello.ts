// Plansza okolicy „Mondello i Capo Gallo”: WERSJA TESTOWA z kroku 3 (docs/PLAN-MIEJSCA.md). Płaski kafel bez działek:
// morze, pas piasku z parasolami (tag mondello-beach) i skaliste wzgórze w rogu (tag capo-gallo). Służy tylko do sprawdzenia,
// że plansza okolicy otwiera się z adresu, a tag pokazuje kartę miejsca z data/areas. Prawdziwa plansza to krok 4.
import { h3 } from '../../capitals/materials';
import { N, type CityActors, type Mat, type World } from '../../capitals/engine';
import type { AreaBoard } from './types';

const SEA = 84, BEACH = 70;
/** wzgórze: stożek w rogu kafla */
const hill = (x: number, y: number) => { const d = Math.hypot(x - 64, y - 16) / 26; return d >= 1 ? 0 : Math.round(22 * Math.pow(1 - d, 1.2)); };

function build(w: World): CityActors {
  const { T, tag, set, B, strata, grass } = w;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (x >= SEA) {
      for (let z = -1; z >= -6; z--) set(x, y, z, z === -1 ? (x === SEA ? 'seaS' : h3(x, y, z) < 0.5 ? 'sea1' : 'sea3') : z >= -3 ? 'sea2' : 'sand2');
      continue;
    }
    const beach = x >= BEACH;
    tag(beach ? T['mondello-beach'] : 0);
    set(x, y, 0, beach ? (h3(x, y, 0) < 0.5 ? 'sand' : 'sand2') : grass(x, y));
    strata(x, y);
    const h = beach ? 0 : hill(x, y);
    if (h) { tag(T['capo-gallo']); B(x, x, y, y, 1, h, (_x, _y, z) => (z === h && h < 6 ? grass(x, y) : h3(x, y, z) < 0.5 ? 'rock' : 'rock2') as Mat); }
  }
  // parasole w dwóch rzędach na piasku
  tag(T['mondello-beach']);
  for (let y = 40; y < 110; y += 8) for (const x of [74, 79]) {
    B(x, x, y, y, 1, 3, 'wood');
    B(x - 1, x + 1, y - 1, y + 1, 4, 4, (xx, yy) => ((xx + yy) & 1 ? 'brickR' : 'mar1'));
  }
  tag(0);
  return {};
}

export const mondello: AreaBoard = {
  id: 'mondello',
  area: 'mondello-capo-gallo',
  spots: ['mondello-beach', 'capo-gallo'],
  alt: 'Test board: a flat tile with the sea, a sandy beach with umbrellas and a rocky hill in one corner.',
  build,
};
