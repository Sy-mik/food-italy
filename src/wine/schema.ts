// Model danych win, szczepów (docs/PLAN-WINA.md, krok 2) i innych napojów (docs/PLAN-NAPOJE.md, krok N2). Wzorem jest DishSchema w src/schema.ts.
// Czysty plik: bez importów z przeglądarki, bo czyta go też scripts/check-wines.ts.
import { z } from 'zod';
import { DENOMINATIONS, FOOD_GROUPS, SPIRIT_KINDS, SPIRIT_STATUS, WINE_STYLES, type FoodGroup, type SpiritKind, type WineStyle } from './styles';

const Level = z.number().int().min(0).max(5);
/** Profil wina 0–5 (szacunek, w karcie podpisany „Estimated”), 6 osi na sześciokąt z src/hex.ts. */
export const WineTasteSchema = z.object({
  sweetness: Level, acidity: Level, tannin: Level, body: Level, alcohol: Level,
  /** Intensywność aromatu. */
  aroma: Level,
});

/** „Goes well with” (krok 11): grupa ze słownika FOOD_GROUPS i krótka notka ze źródła. */
const GoesWith = z.array(z.object({
  group: z.enum(Object.keys(FOOD_GROUPS) as [FoodGroup, ...FoodGroup[]]),
  note: z.string().optional(),
})).min(1);

const LonLat = z.tuple([z.number().min(6).max(19), z.number().min(35).max(48)]);
const Id = z.string().regex(/^[a-z0-9-]+$/);
const Region = z.string().regex(/^\d{2}$/);

export const WineSchema = z.object({
  /** Unikalny identyfikator (kebab-case), unikalny także względem id dań (linki między zakładkami). */
  id: Id,
  /** Nazwa oznaczenia po włosku i opcjonalnie opis po angielsku. */
  name: z.object({ it: z.string(), en: z.string().optional() }),
  denomination: z.enum(DENOMINATIONS),
  /** Nazwa oznaczenia z oficjalnej listy MASAF (data/wine-dop-masaf.json), gdy `name.it` jest inna,
   *  np. podstrefa albo wersja wina („Valle d'Aosta Donnas” → „Valle d'Aosta”). Domyślnie `name.it`. */
  dop: z.string().optional(),
  /** Główny styl wina; inne wersje z tego samego oznaczenia (np. frizzante obok spumante) opisuje description. */
  style: z.enum(Object.keys(WINE_STYLES) as [WineStyle, ...WineStyle[]]),
  /** Szczepy z data/grapes.json; `note` tylko wtedy, gdy podaje ją disciplinare (np. „min. 85%”). */
  grapes: z.array(z.object({ grape: Id, note: z.string().optional() })).min(1),
  /** Sigle prowincji strefy produkcji, także z regionów z `alsoIn`. Brak = cały region. */
  provinces: z.array(z.string().regex(/^[A-Z]{2}$/)).optional(),
  /** Miejscowość, od której wino ma nazwę albo która jest sercem strefy [lon, lat]; ma pierwszeństwo przed prowincją. */
  coords: LonLat.optional(),
  place: z.string().optional(),
  /** Dodatkowe regiony strefy (region główny wynika z pliku). Tylko gdy źródło urzędowe to potwierdza. */
  alsoIn: z.array(Region).optional(),
  featured: z.boolean().optional(),
  /** Kanon: najwyżej 5 win na region (docs/PLAN-WINA.md, decyzja 5). */
  canon: z.boolean().optional(),
  taste: WineTasteSchema.optional(),
  goesWith: GoesWith.optional(),
  /** Źródło tabeli „Goes well with” (jedno z `sources`), np. akapit „Abbinamenti consigliati” artykułu it.wikipedia. */
  goesWithSource: z.string().url().optional(),
  /** Dania z data/regions, które wino uzupełnia. Tylko pary, które podaje jedno ze źródeł (wina albo dania, zob. `pairsSources`). */
  pairs: z.array(Id).optional(),
  /** Źródło pary spoza `sources` wina: danie z `pairs` → adres z `sources` tego dania (zwykle artykuł it.wikipedia
   *  o daniu z akapitem o winach) albo strona konsorcjum z src/wine/consortia.ts (docs/PLAN-WINA.md, T4). */
  pairsSources: z.record(Id, z.string().url()).optional(),
  description: z.object({ en: z.string().min(10) }),
  sources: z.array(z.string().url()).min(1),
  icon: z.string().optional(),
});
export type Wine = z.infer<typeof WineSchema>;

export const WineFileSchema = z.object({
  /** Kod ISTAT regionu głównego, np. "01". */
  region: Region,
  wines: z.array(WineSchema),
});
export type WineFile = z.infer<typeof WineFileSchema>;

export const GrapeSchema = z.object({
  id: Id,
  name: z.string(),
  colour: z.enum(['red', 'white']),
  /** Inne nazwy tego samego szczepu (np. lokalne), każda potwierdzona w źródłach (pole „sinonimi” artykułu z `sources`). */
  synonyms: z.array(z.string()).optional(),
  sources: z.array(z.string().url()).min(1),
});
export type Grape = z.infer<typeof GrapeSchema>;

export const GrapesFileSchema = z.object({ grapes: z.array(GrapeSchema) });

/** Rodowody szczepów (data/grape-family.json, docs/PLAN-WINA.md krok 10.5). Wyłącznie z katalogu VIVC; każdy związek ma adres źródła. */
const Src = z.string().url();
export const GrapeFamilySchema = z.object({
  /** Stan katalogu VIVC w dniu pobrania. */
  asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: Src,
  /** Krewni spoza data/grapes.json: tylko nazwa (prime name z VIVC), bez karty w atlasie. */
  outside: z.array(z.object({ id: Id, name: z.string(), colour: z.enum(['red', 'white']).optional(), source: Src })),
  /** „Pedigree confirmed by markers”: 1–2 znanych rodziców; `unknownParent`, gdy VIVC podaje drugiego jako „?”. */
  pedigrees: z.array(z.object({ child: Id, parents: z.array(Id).min(1).max(2), unknownParent: z.boolean().optional(), note: z.string().optional(), source: Src })),
  /** Mutacja (ten sam genotyp, inna barwa lub pokrój), np. Pinot grigio z Pinot nero. To nie rodzic i dziecko. */
  mutations: z.array(z.object({ grape: Id, of: Id, source: Src })),
  /** Związek rodzic–dziecko bez znanego kierunku. Kierunku nie dopowiadamy. */
  kin: z.array(z.object({ a: Id, b: Id, source: Src })),
  /** Dwa wpisy z grapes.json, które VIVC prowadzi jako jedną odmianę. */
  same: z.array(z.object({ a: Id, b: Id, source: Src })),
  /** Szczepy, dla których VIVC podaje sprzeczne propozycje rodziców: plansza mówi o tym zamiast rysować rodziców. */
  disputed: z.array(z.object({ grape: Id, note: z.string(), source: Src })),
});
export type GrapeFamily = z.infer<typeof GrapeFamilySchema>;

/** Antocyjany w skórce (data/grape-anthocyanins.json): grupy z Mattivi i in. 1990, Vitis 29, tab. 1 (skład grup) i tab. 5 (średnie).
 *  Liczby to średnie GRUPY (% pola pików przy 520 nm), nie wartości szczepu. Tylko szczepy czerwone. `printed`: nazwa jak w tab. 1. */
const Pct = z.number().min(0).max(100);
export const GrapeAnthocyaninsSchema = z.object({
  asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.object({ authors: z.string(), title: z.string(), journal: z.string(), year: z.number().int(), pages: z.string(), url: Src, licence: z.string(), licenceUrl: Src }),
  groups: z.array(z.object({ id: z.string(), n: z.number().int().positive(), dp: Pct, cy: Pct, pt: Pct, pn: Pct, mv: Pct, acetyl: Pct, coumaroyl: Pct })).min(1),
  members: z.array(z.object({ grape: Id, group: z.string(), printed: z.string() })).min(1),
});
export type GrapeAnthocyanins = z.infer<typeof GrapeAnthocyaninsSchema>;

/** Napój inny niż wino: grappa, likier, vermouth, aperitivo, amaro (docs/PLAN-NAPOJE.md, krok N2). */
export const SpiritSchema = z.object({
  /** Unikalny identyfikator, unikalny także względem win i dań. */
  id: Id,
  name: z.object({ it: z.string(), en: z.string().optional() }),
  kind: z.enum(Object.keys(SPIRIT_KINDS) as [SpiritKind, ...SpiritKind[]]),
  /** IG: oznaczenie geograficzne z listy urzędowej (krok N3); brand: marka, opisana ze źródeł. */
  status: z.enum(SPIRIT_STATUS),
  /** Nazwa z listy urzędowej IG, gdy `name.it` jest inna. Domyślnie `name.it`. */
  ig: z.string().optional(),
  /** Z czego powstaje (alkohol bazowy, wytłoki, wino), tak jak podaje źródło, po angielsku. */
  base: z.string().min(3),
  /** Zioła, owoce i inne składniki aromatyczne podane w źródle. */
  botanicals: z.array(z.string()).optional(),
  /** Marka: producent i rok powstania, tylko ze źródła. */
  producer: z.string().optional(),
  founded: z.number().int().min(1000).max(2100).optional(),
  provinces: z.array(z.string().regex(/^[A-Z]{2}$/)).optional(),
  coords: LonLat.optional(),
  /** Marka: miasto, w którym napój powstał według źródła. */
  place: z.string().optional(),
  alsoIn: z.array(Region).optional(),
  featured: z.boolean().optional(),
  canon: z.boolean().optional(),
  goesWith: GoesWith.optional(),
  goesWithSource: z.string().url().optional(),
  pairs: z.array(Id).optional(),
  pairsSources: z.record(Id, z.string().url()).optional(),
  description: z.object({ en: z.string().min(10) }),
  sources: z.array(z.string().url()).min(1),
  icon: z.string().optional(),
});
export type Spirit = z.infer<typeof SpiritSchema>;

export const SpiritFileSchema = z.object({
  region: Region,
  spirits: z.array(SpiritSchema),
});
export type SpiritFile = z.infer<typeof SpiritFileSchema>;
