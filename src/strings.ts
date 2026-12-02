/** Nazwy regionów w interfejsie (po angielsku), według kodu ISTAT. */
export const REGION_EN: Record<string, string> = {
  '01': 'Piedmont', '02': 'Aosta Valley', '03': 'Lombardy', '04': 'Trentino-Alto Adige', '05': 'Veneto',
  '06': 'Friuli-Venezia Giulia', '07': 'Liguria', '08': 'Emilia-Romagna', '09': 'Tuscany', '10': 'Umbria',
  '11': 'Marche', '12': 'Lazio', '13': 'Abruzzo', '14': 'Molise', '15': 'Campania', '16': 'Apulia',
  '17': 'Basilicata', '18': 'Calabria', '19': 'Sicily', '20': 'Sardinia',
};
export const regionName = (code: string) => REGION_EN[code] ?? code;
