// Plansza „Drying the grapes” (PLAN-WINA krok 10.4). Zasada i sposoby suszenia streszczone z it.wikipedia „Vino passito”
// (sprawdzone 6 grudnia 2026). Wina i czasy suszenia tylko z opisów win w data/wines (każde ma swoje źródła)
// albo z artykułu „Vino passito” (Amarone: co najmniej 100 dni); gdzie źródło nie podaje czasu, wina nie ma na osi.

export const PASSITO_SRC = 'https://it.wikipedia.org/wiki/Vino_passito';

/** Wina, które w całości powstają z suszonych winogron (opis wina to mówi). */
export const DRIED = [
  'amarone-della-valpolicella', 'recioto-della-valpolicella', 'recioto-di-soave', 'recioto-di-gambellara', 'sforzato-di-valtellina',
  'moscato-di-scanzo', 'cinque-terre-sciacchetra', 'vin-santo-del-chianti-classico', 'elba-aleatico-passito', 'greco-di-bianco',
  'pantelleria', 'ramandolo', 'colli-orientali-del-friuli-picolit',
];
/** Wina z częścią suszonych winogron. */
export const PARTLY = [
  { id: 'malanotte-del-piave', note: '15 to 30% of the grapes dried' },
  { id: 'cannellino-di-frascati', note: 'grapes may be partly dried' },
  { id: 'chianti', note: 'governo all’uso toscano: slightly dried grapes start a second fermentation' },
];
/** Denominacje, które obok zwykłego wina mają też wersję passito. */
export const ALSO = [
  'erbaluce-di-caluso', 'brachetto-d-acqui', 'bagnoli-friularo', 'colli-euganei-fior-d-arancio', 'romagna-albana', 'montefalco-sagrantino',
  'verdicchio-dei-castelli-di-jesi', 'terre-tollesi', 'falanghina-del-sannio', 'malvasia-delle-lipari', 'cannonau-di-sardegna', 'carignano-del-sulcis',
];

/** Oś czasu suszenia: tylko czasy podane w źródłach. `days`: minimum albo przybliżenie, jak w źródle. */
export const DRYING_DAYS: { id: string; days: number; short: string; label: string; src?: string }[] = [
  { id: 'elba-aleatico-passito', days: 10, short: 'Elba Aleatico', label: 'at least 10 days' },
  { id: 'moscato-di-scanzo', days: 21, short: 'Moscato di Scanzo', label: 'at least 21 days' },
  { id: 'amarone-della-valpolicella', days: 100, short: 'Amarone', label: 'at least 100 days, on bamboo racks (arele) or wooden trays', src: PASSITO_SRC },
  { id: 'erbaluce-di-caluso', days: 150, short: 'Erbaluce passito', label: 'about five months, for the passito version' },
];

/** Sposoby suszenia (z „Vino passito”) i wina z mapy, których opis wymienia dany sposób. */
export const WAYS: { title: string; where: string; how: string[]; wines: string[] }[] = [
  {
    title: 'On the vine', where: 'Before picking',
    how: ['Late harvest: the grapes stay on the plant and lose water as they over-ripen.', 'Twisting the stalk of the bunch.', 'Noble rot (Botrytis cinerea), a mould that attacks the berries.'],
    wines: ['ramandolo', 'colli-orientali-del-friuli-picolit'],
  },
  {
    title: 'On racks, mats or hung up', where: 'After picking',
    how: ['Bunches laid on mats or racks, or hung up, in the open air or under a roof.'],
    // Sforzato i Moscato di Scanzo: graticci według „Vino passito”; reszta według opisu wina
    wines: ['amarone-della-valpolicella', 'sforzato-di-valtellina', 'moscato-di-scanzo', 'recioto-di-soave', 'greco-di-bianco', 'colli-orientali-del-friuli-picolit'],
  },
  {
    title: 'In drying rooms', where: 'After picking',
    how: ['Indoors, in rooms kept at a set temperature and humidity.'],
    wines: ['ramandolo'],
  },
];
