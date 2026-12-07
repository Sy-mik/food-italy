// Lekki indeks: które danie otwiera kalendarz sezonów i na czym (przycisk „In season” w karcie dania).
// Klucz pozycji: 'produce:<id>' | 'sagra:<id>' | 'feast:<id>' z seasons/data.ts albo 'cheese:<id sera>' z data/seasons/cheese.json
// (przycisk prowadzi wtedy do widoku miesiąca z sekcją „Cheese”). Cały kalendarz ładuje się po kliknięciu.
// npm run check pilnuje, żeby danie było w bazie, a pozycja w data.ts.
export const SEASON_OF: Record<string, string> = {
  'tartufo-bianco-alba': 'produce:white-truffle', 'tajarin': 'produce:white-truffle', 'strangozzi-al-tartufo': 'produce:black-truffle',
  'zafferano-dell-aquila': 'produce:saffron', 'risotto-alla-milanese': 'produce:saffron', 'ribollita': 'produce:cavolo-nero',
  'radicchio-di-treviso': 'produce:radicchio', 'orecchiette-cime-di-rapa': 'produce:cime-di-rapa', 'carciofi-alla-giudia': 'produce:artichoke',
  'risi-e-bisi': 'produce:peas', 'cipolla-tropea': 'produce:onion', 'moeche': 'produce:moeche',
  'pomodoro-san-marzano': 'produce:tomato', 'ragu-napoletano': 'produce:tomato', 'pasta-alla-norma': 'produce:aubergine',
  'parmigiana-di-melanzane': 'produce:aubergine', 'caponata': 'produce:aubergine', 'melanzana-rossa-di-rotonda': 'produce:aubergine',
  'nduja': 'produce:chilli', 'peperoni-cruschi': 'produce:chilli', 'tortelli-di-zucca': 'produce:pumpkin',
  'cappellacci-di-zucca': 'produce:pumpkin', 'bergamotto': 'produce:bergamot', 'porchetta-di-ariccia': 'sagra:ariccia',
  'pizzoccheri': 'sagra:teglio', 'bistecca-fiorentina': 'sagra:cortona', 'prosciutto-di-parma': 'sagra:langhirano',
  'cuscus-trapanese': 'sagra:san-vito', 'bagna-cauda': 'sagra:bagna-cauda', 'panettone': 'feast:christmas',
  'pandoro': 'feast:christmas', 'panforte': 'feast:christmas', 'zelten': 'feast:christmas',
  'gubana': 'feast:christmas', 'pandolce-genovese': 'feast:christmas', 'parrozzo': 'feast:christmas',
  'arancine': 'feast:santa-lucia', 'lenticchie-castelluccio': 'feast:new-year', 'pastiera': 'feast:easter',
  'torta-pasqualina': 'feast:easter', 'cassata': 'feast:easter', 'abbacchio': 'feast:easter',
  'sarde-in-saor': 'feast:redentore',
  'fontina': 'cheese:fontina', 'castelmagno': 'cheese:castelmagno', 'formaggio-di-fossa': 'cheese:formaggio-di-fossa',
  'pecorino-romano': 'cheese:pecorino-romano',
};
