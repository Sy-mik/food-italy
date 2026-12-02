// Lekki indeks: które danie z bazy należy do której rodziny. Karta dania czyta go od razu,
// a cały graf (data.ts + index.ts) ładuje się dopiero po kliknięciu „Family”.
// npm run check pilnuje, żeby zgadzał się z węzłami „dish” w data.ts.
import type { FamilyKey } from './data';

export const FAMILY_OF: Record<string, FamilyKey> = {
  'ragu-napoletano': 'ragu', 'scrippelle-mbusse': 'ragu', 'timballo-teramano': 'ragu',
  'tagliatelle-al-ragu': 'ragu', 'lasagne-alla-bolognese': 'ragu', vincisgrassi: 'ragu',

  'risotto-alla-milanese': 'rice', ossobuco: 'rice', 'risi-e-bisi': 'rice',
  'riso-patate-e-cozze': 'rice', arancine: 'rice', suppli: 'rice',

  farinata: 'pizza', 'focaccia-di-recco': 'pizza', 'focaccia-genovese': 'pizza', sardenaira: 'pizza',
  'pizza-napoletana': 'pizza', 'pizza-fritta': 'pizza', 'focaccia-barese': 'pizza', panzerotti: 'pizza',

  'cacio-e-pepe': 'roman', carbonara: 'roman', amatriciana: 'roman',
};
