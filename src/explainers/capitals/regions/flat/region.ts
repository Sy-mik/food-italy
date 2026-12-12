// Region mapy z papieru (regions/flat): wszystko, czym jedna mapa różni się od drugiej. index.ts rysuje z tego mapę
// i dużą kartę; każdy region ma własny plik (sardegna.ts, calabria.ts) z danymi z regions/data/<region>.flat.json.

/** Miejsce na mapie, według id tagu planszy stolicy: winieta `vig` przesunięta o `off` km od swojego punktu
 *  (PLOT_WHERE; `near`: punkt innego miejsca, bez kropki), `sub`: drugi wiersz podpisu. Miejsca w stolicy to pieczątki
 *  przesunięte o `stamp` km od miasta, z krótkim podpisem `short`. */
export interface FlatSpot {
  vig?: string; off?: number[]; near?: string; sub?: string; stamp?: number[]; short?: string;
  /** własny punkt [długość, szerokość] na tej mapie zamiast PLOT_WHERE (tam bywa celowo przesunięty dla innej mapy) */
  at?: [number, number];
  /** podpis zamiast pierwszej części nazwy tagu */
  name?: string;
  /** pieczątka: inne danie niż pierwsze z tagu; `glyph`: rysunek (SVG 20 × 20) dla miejsca bez dania */
  dish?: string; glyph?: string;
}

/** Geometria z generatora (prototypes/<region>-2d-src/flat.mjs): 1 jednostka = 1 km, północ u góry. */
export interface FlatGeo {
  viewBox: number[]; center: number[]; coast: string; bands: Record<string, string>;
  /** granica regionu (ISTAT): maska kolorowych arkuszy, gdy na mapie są sąsiedzi (blady arkusz pod spodem) */
  region?: string;
  marks: Record<string, number[]>; areas: Record<string, number[]>;
}

export interface FlatRegion {
  /** id stolicy: tagi planszy (cities/) i punkty miejsc (PLOT_WHERE) */
  city: string;
  /** kod regionu ISTAT stolicy (REGION_CAPITALS) */
  code: string;
  /** nazwa w nagłówku karty („Sardegna”) */
  name: string;
  geo: FlatGeo;
  /** progi arkuszy wysokości od najniższego (klucze geo.bands), kolory p1, p2, … */
  bands: string[];
  vig: Record<string, string>;
  spots: Record<string, FlatSpot>;
  /** winieta samej stolicy (bez tagu) i jej przesunięcie od miasta */
  cityVig: string; cityOff: number[];
  /** nazwy krain (klucze geo.areas) i miast (klucze geo.marks → podpis); `townsLeft`: podpis po lewej kropki */
  areas: string[]; towns: Record<string, string>; townsLeft?: string[];
  /** nazwy poza regionem (blade) i mórz, klucze geo.areas */
  outAreas?: string[]; seas?: string[];
  /** ozdoby między podpisami a miejscami: kompas, skala, łodzie, szczyty (SVG w jednostkach mapy) */
  decor: string;
  /** kadr całej mapy z winietami [x0, y0, x1, y1] km */
  frame: number[];
  /** gdzie widać przerywaną granicę regionu na lądzie [x0, y0, x1, y1] (tylko granica lądowa, nie wybrzeże ISTAT) */
  borderBox?: number[];
  /** to samo co borderBox, ale wielokątem (ścieżka SVG w km mapy), gdy granica lądowa i wybrzeże nie dają się rozdzielić prostokątem */
  borderClip?: string;
  /** skala podpisów, pieczątek i kropek na większych mapach (domyślnie 1, jak Sardynia i Kalabria) */
  ui?: number;
  /** szerokość winiety w km (domyślnie 26) */
  vigW?: number;
  /** własne sceny dużej karty według id tagu (pozostałe miejsca pokazują winietę w powiększeniu) */
  scenes?: Record<string, (u: string) => string>;
  /** znaczniki na własnych scenach: ciekawostka (klucz z `more`) → punkt sceny 320 × 200 */
  hotspots?: Record<string, Record<string, [number, number]>>;
}
