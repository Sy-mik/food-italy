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
  /** maska dioramy (dio-paint.ts) dla regionu z sąsiadami na lądzie: jego ląd z morzem przybrzeżnym, src/map/clip/<region>.json */
  mask?: { rings: number[][] };
  /** duże jeziora zamiast morza: dioramie wraca jasna woda w wąskich jeziorach, które inaczej toną w cieniu arkuszy (dio-paint.ts);
   *  [x, y, w, h] km: tylko jeziora w tym prostokącie, gdy region ma też morze (Garda w Wenecji Euganejskiej) */
  lakes?: true | number[];
  /** skala podpisów, pieczątek i kropek na większych mapach (domyślnie 1, jak Sardynia i Kalabria) */
  ui?: number;
  /** miejsca w stolicy jako pieczątki na karteczkach z podpisem (jak miejsca na mapie), nie jako pieczątki z drobnym podpisem pod spodem */
  stampCards?: boolean;
  /** PROTOTYP „lupa miasta”: miejsca stolicy na planie miasta w okrągłym wycinku (zamiast łańcuszka pieczątek).
   *  `off`: środek wycinka względem punktu miasta (km mapy); `r`: promień (km mapy); `center` [lon, lat] i `span` (km
   *  prawdziwe od środka do krawędzi) ustalają skalę; `at`: prawdziwe punkty miejsc; `river`: bieg rzeki, `sea`: obrys morza, `streets`: ulice [lon, lat];
   *  `labels`: nazwy dzielnic [tekst, lon, lat]. */
  inset?: { off: number[]; r: number; center: number[]; span: number; at: Record<string, number[]>; river?: number[][]; sea?: number[][]; streets?: number[][][]; labels: [string, number, number][]; title: string };
  /** początek tytułu z wyciętych liter (km mapy), gdy lewy górny róg kadru jest zajęty */
  titleAt?: [number, number];
  /** własne ramy dioramy (klasy z flat.css), jedna losowana przy każdym wejściu na region (frame.ts); bez tego wspólny motyw tkacki */
  frames?: string[];
  /** szerokość winiety w km (domyślnie 26) */
  vigW?: number;
  /** własne sceny dużej karty według id tagu (pozostałe miejsca pokazują winietę w powiększeniu) */
  scenes?: Record<string, (u: string) => string>;
  /** scena całej stolicy na spis w jej książce (src/map/city-book.ts); bez niej winieta stolicy na pustym tle */
  cityScene?: (u: string) => string;
  /** znaczniki na własnych scenach: ciekawostka (klucz z `more`) → punkt sceny 320 × 200 */
  hotspots?: Record<string, Record<string, [number, number]>>;
  /** ozdoby mapy rysowanej na Canvas (canvas.ts, ?render=canvas); bez tego pola sam tytuł z nazwy regionu */
  dio?: FlatDio;
}

/** Ozdoby dioramy na Canvas (canvas.ts) zamiast `decor` (SVG): punkty w km mapy. */
export interface FlatDio {
  /** kompas i podziałka 30 km, lewy koniec podziałki */
  compass?: number[]; bar?: number[];
  /** łodzie na morzu: kołyszą się i dryfują w prawo o kilka km */
  boats?: number[][];
  /** małe rysunki z art.ts (SVG w km mapy, np. nuraghe()) i ich prostokąt [x, y, w, h] km: wypalane raz do warstwy podpisów */
  props?: { svg: string; box: number[]; alpha?: number }[];
  /** winiety w stylu dioramy (pole 100 × 80, kolory d-* z flat.css) zamiast `vig`, według klucza `vig`; brakujące z `vig`.
   *  Duża karta (sceneVignette) i mapa SVG zostają przy `vig`. */
  vig?: Record<string, string>;
}

/** Rozkład miejsc na mapie w km (index.ts, layoutOf): ten sam dla SVG i dla Canvas. */
export interface SpotLayout {
  tag: number; id: string; vig: string;
  /** prawdziwy punkt miejsca (kropka i linia do winiety); null, gdy miejsce stoi umownie obok innego (`near`) */
  pt: [number, number] | null;
  /** środek winiety: pole 100 × 80 o szerokości VIG_W km */
  at: [number, number];
  name: string; sub?: string; dishes: string[];
}
/** Miejsce w stolicy: pieczątka dania (albo rysunek `glyph`) z krótkim podpisem pod nią. */
export interface StampLayout { tag: number; id: string; at: [number, number]; dish?: string; glyph?: string; short: string }
export interface FlatLayout {
  spots: SpotLayout[]; stamps: StampLayout[];
  /** winieta stolicy (bez tagu): środek, punkt miasta, nazwa */
  city: { vig: string; at: [number, number]; pt: [number, number]; name: string };
}
