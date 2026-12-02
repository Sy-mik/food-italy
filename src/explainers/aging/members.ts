// Lekki indeks: które danie otwiera oś dojrzewania i na jakim produkcie (przycisk „Aging” w karcie dania).
// Wartość to id produktu z aging/data.ts. Cała oś ładuje się dopiero po kliknięciu.
// npm run check pilnuje, żeby danie było w bazie, a produkt w data.ts.
export const AGING_OF: Record<string, string> = {
  'parmigiano-reggiano': 'parmigiano',
  'montasio': 'montasio',
  'pecorino-romano': 'pecorino',
  'prosciutto-di-parma': 'parma',
  'aceto-balsamico-tradizionale': 'balsamico',
};
