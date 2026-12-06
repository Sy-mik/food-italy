// Trasy napojów (docs/PLAN-WINA.md krok 9, warstwa „Route”): jeden szczep przez kilka regionów, w kształcie nitek dań
// (src/threads-data.ts). Wino jest na trasie tylko wtedy, gdy ten szczep jest jego głównym szczepem w danych (`grapes`);
// walidator (scripts/check-wines.ts) to sprawdza. Kolejność: w przybliżeniu z zachodu na wschód i z północy na południe.
// Czysty plik danych: bez importów z przeglądarki.

export interface Route {
  id: string;
  title: string;
  /** Jedno zdanie: dokąd prowadzi trasa. */
  sub: string;
  /** Szczep z data/grapes.json, wspólny dla wszystkich win trasy. */
  grape: string;
  /** Wina w podpowiadanej kolejności (id z data/wines). */
  wines: string[];
}

export const ROUTES: Route[] = [
  {
    id: 'nebbiolo', title: 'Nebbiolo, three regions', grape: 'nebbiolo',
    sub: 'The same grape in the Langhe hills, at the foot of the Alps in Valle d\'Aosta and on the terraces of Valtellina.',
    wines: ['barolo', 'barbaresco', 'valle-d-aosta-donnas', 'valtellina-superiore', 'sforzato-di-valtellina'],
  },
  {
    id: 'sangiovese', title: 'Sangiovese in central Italy', grape: 'sangiovese',
    sub: 'From the Chianti hills south to Montalcino and Montepulciano, then over into Umbria.',
    wines: ['chianti-classico', 'brunello-di-montalcino', 'vino-nobile-di-montepulciano', 'torgiano-rosso-riserva'],
  },
  {
    id: 'montepulciano', title: 'Montepulciano along the Adriatic', grape: 'montepulciano',
    sub: 'The grape, not the Tuscan town: from Monte Conero down the Adriatic side to Molise, red and rosé.',
    wines: ['conero', 'colline-teramane-montepulciano-d-abruzzo', 'montepulciano-d-abruzzo', 'cerasuolo-d-abruzzo', 'biferno'],
  },
  {
    id: 'aglianico', title: 'Aglianico in the south', grape: 'aglianico',
    sub: 'From the hills of Irpinia to the slopes of the extinct volcano Monte Vulture.',
    wines: ['taurasi', 'aglianico-del-vulture', 'aglianico-del-vulture-superiore'],
  },
  {
    id: 'vermentino', title: 'Vermentino by the sea', grape: 'vermentino',
    sub: 'Coastal whites from the Ligurian cliffs to Sardinia.',
    wines: ['colli-di-luni', 'cinque-terre', 'vermentino-di-gallura', 'vermentino-di-sardegna'],
  },
];
