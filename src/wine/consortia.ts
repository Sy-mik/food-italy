// Strony konsorcjów ochrony (consorzi di tutela), z których wolno brać pary wino–danie (docs/PLAN-WINA.md, T4 etap 2).
// Adres w `pairsSources` może pochodzić z tej listy, nawet gdy nie ma go w `sources` wina ani dania.
// Klucz: host bez „www.”; wartość: podpis linku na karcie napoju.
export const CONSORTIA: Record<string, string> = {
  'gorgonzola.com': 'Consorzio Gorgonzola DOP',
  'montasio.com': 'Consorzio Formaggio Montasio DOP',
  'franciacorta.wine': 'Consorzio Franciacorta',
  'prosecco.wine': 'Consorzio Prosecco DOC',
  'trentodoc.com': 'Istituto Trentodoc',
  'parmigianoreggiano.com': 'Consorzio Parmigiano Reggiano',
};

/** Oficjalne portale turystyczne regionów (stopka: Regione albo jej agencja), źródło tabeli „Goes well with”
 *  (decyzja z 7 grudnia 2026; przewodniki i media się nie liczą). Klucz: host bez „www.”. */
export const REGIONAL_PORTALS: Record<string, string> = {
  'sardegnaturismo.it': 'Regione Sardegna',
  'visittuscany.com': 'Visit Tuscany, Regione Toscana',
  'calabriastraordinaria.it': 'Regione Calabria',
  'lamialiguria.it': 'In Liguria, Regione Liguria',
  'visitlazio.com': 'Visit Lazio, Regione Lazio',
  'emiliaromagnaturismo.it': 'Emilia-Romagna Tourism, Regione Emilia-Romagna',
  'turismofvg.it': 'PromoTurismoFVG, Regione Friuli Venezia Giulia',
  'in-lombardia.it': 'in-Lombardia, Regione Lombardia',
  'visittrentino.info': 'Visit Trentino, Provincia autonoma di Trento',
  'umbriatourism.it': 'Umbria Tourism, Regione Umbria',
  'visitsicily.info': 'Visit Sicily, Regione Siciliana',
};

export const consortiumOf = (url: string): string | undefined => {
  try {
    return CONSORTIA[new URL(url).hostname.replace(/^www\./, '')];
  } catch {
    return undefined;
  }
};

/** Podpis strony konsorcjum albo portalu regionu; undefined dla innych adresów. */
export const publisherOf = (url: string): string | undefined => {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    return CONSORTIA[h] ?? REGIONAL_PORTALS[h];
  } catch {
    return undefined;
  }
};
