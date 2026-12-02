// Szlaki: gotowe trasy do odhaczania w paszporcie (np. Via Emilia w weekend). Każdy przystanek to miasto
// z daniami z „Kanonu 200”. Postęp liczy się z tych samych znaczników „tried” co reszta paszportu.
import { dishes } from '../data';
import { markOf } from '../progress';

export interface Stop { town: string; at: [number, number]; dishes: string[] }
export interface Trail {
  id: string;
  /** Nazwa po włosku (na stronie) i po angielsku (podtytuł). */
  it: string; en: string;
  /** Ile czasu na trasę, krótko (napis 8-bit). */
  time: string;
  blurb: string;
  stops: Stop[];
}

export const TRAILS: Trail[] = [
  { id: 'via-emilia', it: 'Via Emilia', en: 'The Via Emilia in a weekend', time: 'WEEKEND',
    blurb: 'Follow the Roman road from the ham cellars of the Po to the beach kiosks of Romagna. Every town on the way has its own pasta.',
    stops: [
      { town: 'Zibello', at: [10.13, 45.02], dishes: ['culatello-di-zibello'] },
      { town: 'Parma', at: [10.33, 44.8], dishes: ['prosciutto-di-parma', 'parmigiano-reggiano'] },
      { town: 'Modena', at: [10.93, 44.65], dishes: ['aceto-balsamico-tradizionale', 'tortellini'] },
      { town: 'Bologna', at: [11.34, 44.49], dishes: ['tagliatelle-al-ragu', 'mortadella-bologna', 'lasagne-alla-bolognese'] },
      { town: 'Rimini', at: [12.57, 44.06], dishes: ['piadina-romagnola'] },
    ] },
  { id: 'palermo', it: 'Palermo di strada', en: 'Street food in Palermo', time: '1 DAY',
    blurb: 'The markets of Ballarò, the Vucciria and the Capo, from the first arancina in the morning to cannoli at night.',
    stops: [
      { town: 'Ballarò', at: [13.36, 38.11], dishes: ['arancine', 'pani-ca-meusa'] },
      { town: 'Vucciria', at: [13.365, 38.12], dishes: ['sarde-a-beccafico', 'pasta-con-le-sarde', 'caponata'] },
      { town: 'Capo', at: [13.355, 38.118], dishes: ['cannolo', 'cassata'] },
    ] },
  { id: 'roma', it: 'Roma in quattro primi', en: 'Rome: the four pastas and more', time: '1 DAY',
    blurb: 'Gricia’s family in one day: carbonara, cacio e pepe and amatriciana, with supplì and artichokes in between.',
    stops: [
      { town: 'Ghetto', at: [12.477, 41.892], dishes: ['carciofi-alla-giudia', 'saltimbocca'] },
      { town: 'Testaccio', at: [12.476, 41.877], dishes: ['carbonara', 'cacio-e-pepe', 'amatriciana', 'pecorino-romano'] },
      { town: 'Trastevere', at: [12.468, 41.889], dishes: ['suppli', 'maritozzo'] },
    ] },
  { id: 'napoli', it: 'Una giornata a Napoli', en: 'A day in Naples', time: '1 DAY',
    blurb: 'Pastry for breakfast, pizza at noon, the Sunday ragù and a babà to finish.',
    stops: [
      { town: 'Centro storico', at: [14.258, 40.851], dishes: ['sfogliatella', 'pizza-napoletana', 'pizza-fritta'] },
      { town: 'Chiaia', at: [14.24, 40.835], dishes: ['spaghetti-alle-vongole', 'ragu-napoletano'] },
      { town: 'Via Toledo', at: [14.249, 40.842], dishes: ['baba', 'pastiera'] },
      { town: 'Caserta', at: [14.33, 41.07], dishes: ['mozzarella-di-bufala'] },
    ] },
  { id: 'venezia', it: 'Bacari di Venezia', en: 'Venice and its lagoon', time: '2 DAYS',
    blurb: 'Cicchetti in the bacari, lagoon crabs in season, and tiramisù in Treviso, where it was born.',
    stops: [
      { town: 'Venezia', at: [12.335, 45.438], dishes: ['sarde-in-saor', 'bigoli-in-salsa', 'risi-e-bisi', 'fegato-alla-veneziana', 'moeche'] },
      { town: 'Treviso', at: [12.245, 45.667], dishes: ['radicchio-di-treviso', 'tiramisu'] },
    ] },
  { id: 'colline', it: 'Colline toscane e umbre', en: 'The Tuscan and Umbrian hills', time: '4 DAYS',
    blurb: 'Florence’s steak and tripe, Siena’s pici and panforte, then over to Umbria for porchetta and black truffle.',
    stops: [
      { town: 'Prato', at: [11.1, 43.88], dishes: ['cantucci'] },
      { town: 'Firenze', at: [11.255, 43.77], dishes: ['bistecca-fiorentina', 'lampredotto', 'pappa-al-pomodoro'] },
      { town: 'Siena', at: [11.33, 43.32], dishes: ['pici', 'panforte'] },
      { town: 'Perugia', at: [12.39, 43.11], dishes: ['porchetta-umbra', 'torta-al-testo'] },
      { town: 'Norcia', at: [13.093, 42.793], dishes: ['strangozzi-al-tartufo', 'prosciutto-di-norcia'] },
    ] },
  { id: 'puglia', it: 'Da Bari al Salento', en: 'Apulia from Bari to Salento', time: '3 DAYS',
    blurb: 'Orecchiette made in the alleys of Bari Vecchia, burrata from Andria, and a warm pasticciotto in Lecce.',
    stops: [
      { town: 'Andria', at: [16.292, 41.227], dishes: ['burrata'] },
      { town: 'Altamura', at: [16.553, 40.826], dishes: ['pane-di-altamura'] },
      { town: 'Bari', at: [16.87, 41.125], dishes: ['focaccia-barese', 'panzerotti', 'orecchiette-cime-di-rapa', 'riso-patate-e-cozze'] },
      { town: 'Valle d’Itria', at: [17.39, 40.73], dishes: ['bombette'] },
      { town: 'Lecce', at: [18.17, 40.35], dishes: ['pasticciotto'] },
    ] },
  { id: 'prosciutti', it: 'La via dei prosciutti', en: 'The ham trail', time: '1 WEEK',
    blurb: 'Seven cured hams and lards, from the Great St Bernard pass to the marble quarries of Carrara and the mountains of Norcia.',
    stops: [
      { town: 'Saint-Rhémy', at: [7.18, 45.82], dishes: ['jambon-de-bosses'] },
      { town: 'Alto Adige', at: [11.35, 46.5], dishes: ['speck-alto-adige'] },
      { town: 'Sauris', at: [12.71, 46.47], dishes: ['prosciutto-di-sauris'] },
      { town: 'San Daniele', at: [13.01, 46.158], dishes: ['prosciutto-san-daniele'] },
      { town: 'Parma', at: [10.33, 44.8], dishes: ['prosciutto-di-parma'] },
      { town: 'Colonnata', at: [10.15, 44.08], dishes: ['lardo-di-colonnata'] },
      { town: 'Norcia', at: [13.093, 42.793], dishes: ['prosciutto-di-norcia'] },
    ] },
  { id: 'formaggi-alpini', it: 'Formaggi delle Alpi', en: 'The Alpine cheese road', time: '1 WEEK',
    blurb: 'Mountain cheeses from west to east, each from its own valley and pasture.',
    stops: [
      { town: 'Castelmagno', at: [7.21, 44.41], dishes: ['castelmagno'] },
      { town: 'Aosta', at: [7.32, 45.74], dishes: ['fontina', 'fromadzo'] },
      { town: 'Moena', at: [11.66, 46.38], dishes: ['puzzone-di-moena'] },
      { town: 'Asiago', at: [11.51, 45.87], dishes: ['asiago'] },
      { town: 'Montasio', at: [13.43, 46.41], dishes: ['montasio'] },
    ] },
];

const known = new Set(dishes.map((d) => d.id));
for (const t of TRAILS) for (const s of t.stops) s.dishes = s.dishes.filter((id) => known.has(id));

export const trailDishes = (t: Trail) => t.stops.flatMap((s) => s.dishes.map((id) => dishes.find((d) => d.id === id)!));
export const trailTried = (t: Trail) => trailDishes(t).filter((d) => markOf(d.id) === 'tried').length;
export const trailDone = (t: Trail) => { const all = trailDishes(t); return all.length > 0 && trailTried(t) === all.length; };
export const doneTrails = () => TRAILS.filter(trailDone);
