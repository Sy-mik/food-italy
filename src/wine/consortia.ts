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

export const consortiumOf = (url: string): string | undefined => {
  try {
    return CONSORTIA[new URL(url).hostname.replace(/^www\./, '')];
  } catch {
    return undefined;
  }
};
