// Piramida oznaczeń wina (PLAN-WINA krok 10.1). Liczby z oficjalnych list (MASAF, eAmbrosia) z datą pobrania,
// opisy poziomów streszczone z artykułów it.wikipedia o DOCG, DOC i IGT (sprawdzone 6 grudnia 2026).
// Staż DOC przed DOCG (7 lat) i podstrefy (także w DOC) według ustawy 238/2016, art. 33 i 29, tekst obowiązujący
// w Normattiva, sprawdzony 7 grudnia 2026; it.wikipedia podaje tu jeszcze 10 lat.
import masaf from '../../../../data/wine-dop-masaf.json';
import igp from '../../../../data/wine-igp-eambrosia.json';

export type TierId = 'mga' | 'DOCG' | 'DOC' | 'IGT' | 'vino';

const WIKI = {
  docg: 'https://it.wikipedia.org/wiki/Denominazione_di_origine_controllata_e_garantita',
  doc: 'https://it.wikipedia.org/wiki/Denominazione_di_origine_controllata',
  igt: 'https://it.wikipedia.org/wiki/Indicazione_geografica_tipica',
};
const LAW = (art: number) => ({ label: `Law 238/2016, article ${art} (Normattiva, text in force)`, url: `https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-12-12;238~art${art}` });

export interface Dop { n: number; names: string[]; level: 'DOC' | 'DOCG'; regions: string[] }
const dop = masaf.dop as Dop[];
const key = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const byName = new Map(dop.flatMap((d) => d.names.map((n) => [key(n), d] as const)));
/** Denominacja z listy MASAF dla wina z mapy (pole `dop`, gdy nazwa wpisu jest inna). */
export const dopOf = (w: { dop?: string; name: { it: string } }) => byName.get(key(w.dop ?? w.name.it));
const count = (level: 'DOC' | 'DOCG') => dop.filter((d) => d.level === level).length;

/** Ile denominacji danego poziomu ma region (wspólna denominacja liczy się w każdym ze swoich regionów). */
export function perRegion(level: 'DOC' | 'DOCG') {
  const m = new Map<string, number>();
  for (const d of dop) if (d.level === level) for (const r of d.regions) m.set(r, (m.get(r) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export interface Tier {
  id: TierId; label: string; full: string; it?: string;
  count?: number; countNote?: string;
  /** Kategoria UE, do której należy poziom od 2010 roku. */
  eu?: 'DOP' | 'IGP';
  points: string[];
  sources: { label: string; url: string }[];
}

const MASAF_SRC = { label: `MASAF list of Italian DOP wines (retrieved ${masaf.retrieved})`, url: masaf.page };
const EAMB_SRC = { label: `EU register eAmbrosia (retrieved ${igp.retrieved})`, url: igp.source };

export const TIERS: Tier[] = [
  {
    id: 'mga', label: 'Subzones', full: 'Subzones and additional geographical mentions',
    points: [
      'A DOC or a DOCG may split its area further into subzones (a comune or part of one) or single vineyards, named as an additional geographical mention on the label.',
      'Only some denominations do this; Barolo is one of them.',
      'This is not a separate legal level. It sits inside a denomination, as its most exact address.',
    ],
    sources: [{ label: 'it.wikipedia: DOCG', url: WIKI.docg }, LAW(29)],
  },
  {
    id: 'DOCG', label: 'DOCG', full: 'Denominazione di origine controllata e garantita', it: 'controlled and guaranteed designation of origin',
    count: count('DOCG'), countNote: `on the MASAF list, ${masaf.retrieved}`, eu: 'DOP',
    points: [
      'Only for wines that have already been DOC for at least seven years and are known for their quality and reputation.',
      'Before sale the wine gets a chemical analysis and a tasting that check it against its production rules. The tasting is repeated batch by batch at bottling.',
      'A wine that fails cannot be sold under the DOCG name.',
    ],
    sources: [{ label: 'it.wikipedia: DOCG', url: WIKI.docg }, LAW(33), MASAF_SRC],
  },
  {
    id: 'DOC', label: 'DOC', full: 'Denominazione di origine controllata', it: 'controlled designation of origin',
    count: count('DOC'), countNote: `on the MASAF list, ${masaf.retrieved}`, eu: 'DOP',
    points: [
      'Created by a decree of 12 July 1963. Each DOC follows its own production rules (disciplinare), approved by ministerial decree.',
      'Before sale the wine gets a chemical analysis and a tasting. A wine that fails cannot carry the DOC name.',
    ],
    sources: [{ label: 'it.wikipedia: DOC', url: WIKI.doc }, MASAF_SRC],
  },
  {
    id: 'IGT', label: 'IGT', full: 'Indicazione geografica tipica', it: 'typical geographical indication',
    count: igp.igp.length, countNote: `registered in eAmbrosia, ${igp.retrieved}`, eu: 'IGP',
    points: [
      'At least 85% of the grapes must come from the named area, which is usually large: often a whole region.',
      'The label may name the grape or grapes and the vintage.',
      'The rules are looser than for a DOC. Some producers choose IGT on purpose, because their grapes or methods do not fit the local DOC rules.',
      'In Valle d’Aosta it may be called Vin de pays, and in the province of Bolzano Landwein.',
    ],
    sources: [{ label: 'it.wikipedia: IGT', url: WIKI.igt }, EAMB_SRC],
  },
  {
    id: 'vino', label: 'Vino', full: 'Wine without a geographical indication',
    points: [
      'The base of the pyramid: wine with no protected place name.',
      'A varietal wine may name its grape and the vintage. A generic wine names neither.',
    ],
    sources: [{ label: 'it.wikipedia: IGT (wine categories)', url: WIKI.igt }],
  },
];

/** Kilka przykładów IGT z rejestru (na mapie nie ma win IGT). */
export const IGT_EXAMPLES = ['Toscano', 'Terre Siciliane', 'Salento', 'Vigneti delle Dolomiti', 'Trevenezie', 'Isola dei Nuraghi']
  .filter((n) => igp.igp.some((x) => x.names.includes(n)));
