// Lekki indeks: które danie prowadzi do której „stolicy jedzenia” (przycisk „Food capital” w karcie dania)
// i który region ma swoją stolicę (przycisk w panelu regionu). Wartość to id miasta z cities/.
// Plansza z voxelami ładuje się dopiero po kliknięciu. npm run check pilnuje, żeby dania i miasta istniały.
export const CAPITAL_IDS = ['milano', 'napoli', 'firenze', 'torino', 'bologna'] as const;
export type CapitalId = (typeof CAPITAL_IDS)[number];
export const CAPITAL_NAMES: Record<CapitalId, string> = { milano: 'Milano', napoli: 'Napoli', firenze: 'Firenze', torino: 'Torino', bologna: 'Bologna' };

export const CAPITAL_OF: Record<string, CapitalId> = {
  'risotto-alla-milanese': 'milano',
  'cotoletta-alla-milanese': 'milano',
  'ossobuco': 'milano',
  'cassoeula': 'milano',
  'panettone': 'milano',
  'pizzoccheri': 'milano',
  'bresaola-valtellina': 'milano',
  'gorgonzola': 'milano',
  'tortelli-di-zucca': 'milano',
  'casoncelli': 'milano',
  'pizza-napoletana': 'napoli',
  'pizza-fritta': 'napoli',
  'ragu-napoletano': 'napoli',
  'spaghetti-alle-vongole': 'napoli',
  'sfogliatella': 'napoli',
  'baba': 'napoli',
  'pastiera': 'napoli',
  'pomodoro-san-marzano': 'napoli',
  'mozzarella-di-bufala': 'napoli',
  'limone-di-sorrento': 'napoli',
  'bistecca-fiorentina': 'firenze',
  'lampredotto': 'firenze',
  'ribollita': 'firenze',
  'pappa-al-pomodoro': 'firenze',
  'lardo-di-colonnata': 'firenze',
  'cacciucco': 'firenze',
  'pici': 'firenze',
  'panforte': 'firenze',
  'pecorino-toscano': 'firenze',
  'vitello-tonnato': 'torino',
  'bagna-cauda': 'torino',
  'agnolotti-del-plin': 'torino',
  'tartufo-bianco-alba': 'torino',
  'tajarin': 'torino',
  'brasato-al-barolo': 'torino',
  'bollito-misto-piemontese': 'torino',
  'castelmagno': 'torino',
  'gianduiotto': 'torino',
  'grissini-torinesi': 'torino',
  'tortellini': 'bologna',
  'tagliatelle-al-ragu': 'bologna',
  'lasagne-alla-bolognese': 'bologna',
  'mortadella-bologna': 'bologna',
  'parmigiano-reggiano': 'bologna',
  'aceto-balsamico-tradizionale': 'bologna',
  'piadina-romagnola': 'bologna',
};
/** kod regionu (ISTAT) → stolica */
export const CAPITAL_OF_REGION: Record<string, CapitalId> = { '03': 'milano', '15': 'napoli', '09': 'firenze', '01': 'torino', '08': 'bologna' };
