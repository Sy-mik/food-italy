// Nitki (Threads): krótkie tematyczne ciągi dań do przejścia w aplikacji (docs/PLAN-ROZWOJU.md, sekcja 12).
// Nitka jest ukończona, gdy z każdego jej dania wykopano pieniążek; nagroda to złoty pieniążek-joker.
// Treść pochodzi z istniejących objaśnień (rodziny, atlas makaronu, granice smaku). npm run check
// pilnuje, żeby dania istniały, nie powtarzały się w nitce i żeby nitka miała 4–6 dań.
// Czysty plik danych: bez importów z przeglądarki, bo czyta go też scripts/check-data.ts.

export interface Thread {
  id: string;
  title: string;
  /** Jedno zdanie: czego się dowiesz, idąc po kolei. */
  sub: string;
  /** Dania w podpowiadanej kolejności (id z data/regions). */
  dishes: string[];
}

export const THREADS: Thread[] = [
  {
    id: 'ragu',
    title: 'Ragù, two ways',
    sub: 'Bologna minces the meat, Naples cooks it whole. Follow both branches of the family.',
    dishes: ['tagliatelle-al-ragu', 'lasagne-alla-bolognese', 'vincisgrassi', 'ragu-napoletano', 'timballo-teramano'],
  },
  {
    id: 'shapes',
    title: 'Pasta shapes, north to south',
    sub: 'From egg-rich pasta in Piedmont and Emilia to flour-and-water and semolina further south.',
    dishes: ['agnolotti-del-plin', 'tortellini', 'pici', 'amatriciana', 'orecchiette-cime-di-rapa', 'malloreddus'],
  },
  {
    id: 'fat',
    title: 'Butter, lard or olive oil',
    sub: 'Which fat goes into the dough changes from one region to the next.',
    dishes: ['focaccia-genovese', 'piadina-romagnola', 'sfogliatella', 'pastiera'],
  },
];
