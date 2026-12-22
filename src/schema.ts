import { z } from 'zod';
import { CATEGORIES, TAGS, type Category } from './categories';
import { EXPLAINER_IDS } from './explainers/ids';
import { SCENE_IDS } from './pixel/ids';

const Level = z.number().int().min(0).max(5);
/** Profil smaku 0–5 (szacunek z typowego przepisu, w karcie podpisany „Estimated”). */
export const TasteSchema = z.object({
  sweet: Level, salty: Level, sour: Level, bitter: Level, umami: Level,
  /** Tłustość i „ciało”: masło, smalec, żółtko, śmietana, oliwa, smażenie. */
  rich: Level,
  /** Ostrość: chili i czarny pieprz. */
  heat: Level,
});

const LonLat = z.tuple([z.number().min(6).max(19), z.number().min(35).max(48)]);

export const DishSchema = z.object({
  /** Unikalny identyfikator (kebab-case), np. "pesto-genovese". */
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Nazwa włoska i opcjonalnie angielska (en) i polska (pl). */
  name: z.object({ it: z.string(), en: z.string().optional(), pl: z.string().optional() }),
  category: z.enum(Object.keys(CATEGORIES) as [Category, ...Category[]]),
  /** Sigle prowincji (np. ["GE"]). Brak = danie ogólnoregionalne. */
  provinces: z.array(z.string().regex(/^[A-Z]{2}$/)).optional(),
  /** Dokładne miejsce pochodzenia [lon, lat] — ma pierwszeństwo przed prowincją. */
  coords: LonLat.optional(),
  /** Nazwa miejscowości, z której pochodzi danie (opcjonalnie). */
  place: z.string().optional(),
  /** Podbija danie w wyszukiwarce (search.ts) i na arkuszu ikon (sheet/icons.ts); nie na mapie kraju (od a6275db). */
  featured: z.boolean().optional(),
  /** Nazwa ikony z src/icons (bez .svg). Domyślnie ikona kategorii. */
  icon: z.string().optional(),
  tags: z.array(z.enum(TAGS)).optional(),
  /** Objaśnienie „How it's made” z src/explainers (np. "parmigiano-reggiano"). */
  explainer: z.enum(EXPLAINER_IDS).optional(),
  /** Scena 8-bit na górze karty dania (src/pixel). Brak = scena zapasowa z ikoną dania. */
  scene: z.enum(SCENE_IDS).optional(),
  /** Profil smaku pokazywany w karcie dania jako sześciokąt (src/taste.ts). */
  taste: TasteSchema.optional(),
  /** „Kanon 200”: 10 dań na region, które tworzą listę do gry „spróbuj je wszystkie”. */
  canon: z.boolean().optional(),
  /** Opis po angielsku (en) i/lub polsku (pl). Nowe treści piszemy po angielsku. */
  description: z
    .object({ en: z.string().min(10).optional(), pl: z.string().min(10).optional() })
    .refine((o) => o.en || o.pl, 'opis wymaga co najmniej jednego języka'),
  /** Przewodnik po daniu, po angielsku (B-244). Każde pole opcjonalne: bez wiarygodnego źródła zostaje puste. Źródła idą do `sources`. */
  guide: z.object({
    /** Główne składniki małą literą, najważniejsze pierwsze; szuka po nich wyszukiwarka. */
    ingredients: z.array(z.string().min(2)).min(1).max(8).optional(),
    /** 2–3 zdania historii; legendy i spory nazwane wprost. */
    history: z.string().min(40).max(420).optional(),
    /** Jak zamówić i z czym jeść. */
    order: z.string().min(40).max(320).optional(),
    /** Po czym poznać dobrą wersję. */
    good: z.string().min(40).max(320).optional(),
  }).strict().optional(),
  sources: z.array(z.string().url()).min(1),
});
export type Dish = z.infer<typeof DishSchema>;

/* ---------- „Gdzie zjeść”: miejsca (docs/PLAN-ROZWOJU.md, sekcja 2, model danych miejsc) ---------- */
export const PLACE_TYPES = ['trattoria', 'osteria', 'ristorante', 'pizzeria', 'pasticceria', 'friggitoria', 'rosticceria', 'forno', 'focacceria', 'gelateria', 'caseificio', 'salumeria', 'mercato', 'bar', 'street stall'] as const;

export const PlaceSchema = z.object({
  /** Unikalny identyfikator (kebab-case), np. "da-michele-napoli". */
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  type: z.enum(PLACE_TYPES),
  /** Gmina (miejscowość) i sigla prowincji. */
  comune: z.string(),
  province: z.string().regex(/^[A-Z]{2}$/),
  /** Adres do linku „Open in Maps” (bez kodu pocztowego). */
  address: z.string().optional(),
  /** [lon, lat] na przyszłe pinezki na mapie (sekcja 2, etap 3). */
  coords: LonLat.optional(),
  /** true: coords to środek ulicy albo miasta, nie sam lokal (OSM nie ma numeru albo lokalu). Bez pola: punkt lokalu. */
  coordsApprox: z.boolean().optional(),
  website: z.string().url().optional(),
  /** Dania z bazy i krótka notatka własnymi słowami (po angielsku). */
  dishes: z.array(z.object({ dish: z.string(), note: z.string().optional() })).min(1),
  /** Kto poleca: tylko gdy jedno ze źródeł wpisu to potwierdza (lista stowarzyszenia, przewodnik). */
  recommendedBy: z.array(z.string()).optional(),
  /** Skąd wiemy, że miejsce istnieje i działa (strona lokalu, lista stowarzyszenia, przewodnik). */
  sources: z.array(z.string().url()).min(1),
  /** Data ostatniego sprawdzenia, RRRR-MM-DD. Walidator ostrzega po 12 miesiącach. */
  verifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['open', 'closed']),
});
export type Place = z.infer<typeof PlaceSchema>;

export const PlacesFileSchema = z.object({
  /** Kod ISTAT regionu, np. "15". */
  region: z.string().regex(/^\d{2}$/),
  places: z.array(PlaceSchema),
});
export type PlacesFile = z.infer<typeof PlacesFileSchema>;

/* ---------- Warstwa Places: okolice i miejsca z postów kanału (docs/PLAN-MIEJSCA.md) ---------- */
/** Tekst po angielsku (strona) i po polsku (slajdy na kanał). Puste `pl` walidator tylko ostrzega. */
const EnPl = z.object({ en: z.string().min(1), pl: z.string() });
/** Rodzaje miejsc. Nowy dopisujemy dopiero, gdy potrzebuje go post. */
export const SPOT_KINDS = ['beach', 'town', 'nature', 'sight', 'market'] as const;
const Id = z.string().regex(/^[a-z0-9-]+$/);
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const SpotSchema = z.object({
  id: Id,
  name: EnPl,
  kind: z.enum(SPOT_KINDS),
  coords: LonLat,
  /** Opis ze źródłami, 1–3 zdania. */
  text: EnPl,
  /** Uwaga mieszkańca od Szymona, bez źródła, w karcie podpisana jako uwaga autora. Claude jej nie wypełnia. */
  tip: EnPl.optional(),
  /** Tylko fakty trwałe (bez cen i godzin), każdy pokryty przez `sources`. */
  facts: z.array(z.object({ label: EnPl, value: EnPl })),
  /** Id dań z data/regions, które warto zjeść w pobliżu. */
  dishes: z.array(z.string()),
  /** Id lokali z data/places. */
  eat: z.array(z.string()),
  sources: z.array(z.string().url()).min(1),
});
export type Spot = z.infer<typeof SpotSchema>;

export const AreaSchema = z.object({
  id: Id,
  name: EnPl,
  /** Sigla prowincji, w której leży okolica. */
  province: z.string().regex(/^[A-Z]{2}$/),
  coords: LonLat,
  lede: EnPl,
  /** draft: widać tylko z flagą demo; live: wymaga co najmniej jednego posta. */
  status: z.enum(['draft', 'live']),
  /** Id planszy okolicy (krok 4). Bez pola: sama karta i pinezki. */
  board: z.string().optional(),
  /** Opublikowane posty, które uzasadniają obecność okolicy na mapie. */
  posts: z.array(z.object({ url: z.string().url(), title: z.string(), date: Day })),
  /** Data ostatniego sprawdzenia faktów, RRRR-MM-DD. Walidator ostrzega po 12 miesiącach. */
  verifiedAt: Day,
  spots: z.array(SpotSchema).min(1),
});
export type Area = z.infer<typeof AreaSchema>;

export const AreasFileSchema = z.object({
  /** Kod ISTAT regionu, np. "19". */
  region: z.string().regex(/^\d{2}$/),
  areas: z.array(AreaSchema),
});
export type AreasFile = z.infer<typeof AreasFileSchema>;

/* ---------- Profil kuchni regionu: produkty i krótki opis (docs/PLAN-PROFIL.md) ---------- */
/** Jak pewne jest twierdzenie, te same znaczenia co TAGTXT w src/explainers/borders/data.ts. */
export const CLAIM_TAGS = ['src', 'gen', 'simp', 'unchk'] as const;
/** `src` wymaga adresu źródła. */
const sourced = <T extends { tag: string; source?: string }>(x: T) => x.tag !== 'src' || !!x.source;
const SOURCE_MSG = { message: 'tag "src" wymaga pola "source"' };

export const CuisineStapleSchema = z.object({
  name: EnPl,
  /** `dish:<id>` (karta dania) albo `produce:<id>` (produkt w Seasons); null: zwykły tekst. */
  link: z.string().regex(/^(dish|produce):[a-z0-9-]+$/).nullable(),
  tag: z.enum(CLAIM_TAGS),
  source: z.string().url().optional(),
}).refine(sourced, SOURCE_MSG);
export type CuisineStaple = z.infer<typeof CuisineStapleSchema>;

export const CuisineSentenceSchema = z.object({
  en: z.string().min(1),
  pl: z.string(),
  tag: z.enum(CLAIM_TAGS),
  source: z.string().url().optional(),
}).refine(sourced, SOURCE_MSG);

export const CuisineFileSchema = z.object({
  /** Kod ISTAT regionu, np. "03". */
  region: z.string().regex(/^\d{2}$/),
  /** 5–8 podstawowych produktów kuchni regionu. */
  staples: z.array(CuisineStapleSchema).min(5).max(8),
  /** 2–3 zdania o tym, na czym polega ta kuchnia. */
  summary: z.array(CuisineSentenceSchema).min(2).max(3),
  /** Data sprawdzenia źródeł, RRRR-MM-DD. */
  verifiedAt: Day,
});
export type CuisineFile = z.infer<typeof CuisineFileSchema>;

export const RegionFileSchema = z.object({
  /** Kod ISTAT regionu, np. "07". */
  region: z.string().regex(/^\d{2}$/),
  name: z.object({ it: z.string(), pl: z.string() }),
  /** Opcjonalny punkt, wokół którego układają się ikony na widoku krajowym. */
  anchor: LonLat.optional(),
  dishes: z.array(DishSchema),
});
export type RegionFile = z.infer<typeof RegionFileSchema>;
