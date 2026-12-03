// Lekki indeks: które danie otwiera mapę granic smaku i na której zakładce (przycisk „Taste border” w karcie dania).
// Wartość to id soczewki z borders/data.ts. Cała mapa ładuje się dopiero po kliknięciu.
// npm run check pilnuje, żeby danie było w bazie, a soczewka w data.ts.
export const BORDER_OF: Record<string, string> = {
  // masło, smalec czy oliwa
  'piadina-romagnola': 'fat',
  'sfogliatella': 'fat',
  'pastiera': 'fat',
  'focaccia-genovese': 'fat',
  // ryż, polenta czy makaron
  'risotto-alla-milanese': 'starch',
  'risi-e-bisi': 'starch',
  'polenta-concia': 'starch',
  'canederli': 'starch',
  // jajko, mąka z wodą czy semolina
  'tortellini': 'dough',
  'tagliatelle-al-ragu': 'dough',
  'tajarin': 'dough',
  'maccheroncini-di-campofilone': 'dough',
  'pici': 'dough',
  'strangozzi-al-tartufo': 'dough',
  'spaghetti-alla-chitarra': 'dough',
  'orecchiette-cime-di-rapa': 'dough',
  'cavatelli': 'dough',
  'malloreddus': 'dough',
  // arancina czy arancino
  'arancine': 'arancina',
};
