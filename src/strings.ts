/** Nazwy regionów w interfejsie (po angielsku), według kodu ISTAT. */
export const REGION_EN: Record<string, string> = {
  '01': 'Piedmont', '02': 'Aosta Valley', '03': 'Lombardy', '04': 'Trentino-Alto Adige', '05': 'Veneto',
  '06': 'Friuli-Venezia Giulia', '07': 'Liguria', '08': 'Emilia-Romagna', '09': 'Tuscany', '10': 'Umbria',
  '11': 'Marche', '12': 'Lazio', '13': 'Abruzzo', '14': 'Molise', '15': 'Campania', '16': 'Apulia',
  '17': 'Basilicata', '18': 'Calabria', '19': 'Sicily', '20': 'Sardinia',
};
export const regionName = (code: string) => REGION_EN[code] ?? code;
/** Adres strony regionu (region/<slug>/): strony robi scripts/build-pages.ts, linkuje do nich src/share.ts. */
export const regionSlug = (code: string) => regionName(code).toLowerCase().replace(/[^a-z]+/g, '-');

/** Angielskie nazwy miast tam, gdzie turysta zna miasto pod inną nazwą (B-090: podpisy lokali i link GetYourGuide).
 *  Klucz to nazwa gminy z danych (`comune`, po włosku); miasta bez angielskiej nazwy zostają po włosku. */
export const CITY_EN: Record<string, string> = {
  Roma: 'Rome', Napoli: 'Naples', Firenze: 'Florence', Milano: 'Milan', Venezia: 'Venice', Torino: 'Turin',
  Genova: 'Genoa', Padova: 'Padua', Mantova: 'Mantua', Siracusa: 'Syracuse',
};
export const cityName = (comune: string) => CITY_EN[comune] ?? comune;
