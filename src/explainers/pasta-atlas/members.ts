// Lekki indeks: które danie z bazy otwiera który kształt w atlasie makaronu (przycisk „Pasta shape” w karcie dania).
// Cały atlas (rysunki i treść) ładuje się dopiero po kliknięciu. npm run check pilnuje, żeby danie było
// w bazie i na liście `canon` tego kształtu w shapes.ts.
import type { ShapeId } from './shapes';

export const SHAPE_OF: Record<string, ShapeId> = {
  'spaghetti-alle-vongole': 'spaghetti', 'cacio-e-pepe': 'spaghetti', 'spaghetti-alla-chitarra': 'spaghetti',
  amatriciana: 'bucatini', carbonara: 'rigatoni', pici: 'pici', 'tagliatelle-al-ragu': 'tagliatelle',
  'pesto-genovese': 'trofie', 'ragu-napoletano': 'paccheri', 'orecchiette-cime-di-rapa': 'orecchiette',
  malloreddus: 'malloreddus', tortellini: 'tortellini', 'agnolotti-del-plin': 'agnolotti',
};
