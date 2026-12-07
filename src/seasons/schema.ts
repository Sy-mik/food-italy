// Schemat danych modułu Seasons (plan: docs/"Flavours of Italy — Seasons module plan.md").
// Produkty sezonowe leżą w data/seasons/produce.json; npm run check waliduje je tym schematem.
import { z } from 'zod';
import { TAGS } from '../categories';
import { TasteSchema } from '../schema';

export const KIND_KEYS = ['veg', 'fruit', 'forest', 'sea', 'harvest'] as const;
export const Month = z.number().int().min(1).max(12);
/** Kod ISTAT regionu, jak w nazwach plików data/regions ("01"–"20"). */
const RegionCode = z.string().regex(/^(0[1-9]|1[0-9]|20)$/);
const LonLat = z.tuple([z.number().min(6).max(19), z.number().min(35).max(48)]);

/** Drugi profil smaku tego samego produktu w innej porze (krok S4). `taste` produktu to profil odniesienia.
 *  Szacunek jak w szkicach smaku: `why` mówi, co się zmienia i dlaczego, `sources` to strony, które tę zmianę opisują. */
export const SeasonVariantSchema = z.object({
  /** Podpis drugiego profilu, np. „Early Moro (December)”. */
  label: z.string(),
  /** Podpis profilu odniesienia, np. „Tarocco at its peak (January–February)”. */
  baseLabel: z.string(),
  months: z.array(Month).optional(),
  taste: TasteSchema,
  why: z.string().min(20),
  sources: z.array(z.string().url()).min(1),
});

export const ProduceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Nazwa angielska (UI) i włoska. */
  name: z.string(),
  it: z.string(),
  kind: z.enum(KIND_KEYS),
  /** Piktogram z src/explainers/seasons/glyphs.ts. */
  glyph: z.string(),
  /** Punkt na mapie kalendarza [lon, lat]. */
  at: LonLat,
  place: z.string(),
  /** Regiony do filtra w widoku miesiąca. */
  regions: z.array(RegionCode).min(1),
  /** Typowy sezon i miesiące szczytu (szczyt: ocena redakcyjna w granicach sezonu). */
  months: z.array(Month).min(1),
  peak: z.array(Month).min(1),
  text: z.string(),
  /** Id dań z data/regions. */
  dishes: z.array(z.string()),
  tags: z.array(z.enum(TAGS)).optional(),
  /** Profil smaku produktu w szczycie (0–5, jak w daniach, w karcie „Estimated”). Szkic: data/taste-drafts/produce.json. */
  taste: TasteSchema.optional(),
  /** Produkty, w których liczy się zapach (trufle, szafran): zdanie o aromacie zamiast albo obok profilu. */
  aroma: z.string().min(20).optional(),
  /** Ten sam produkt w innej porze; wymaga `taste` (sprawdza npm run check). */
  variant: SeasonVariantSchema.optional(),
  /** Strony, które podają miesiące wprost (it.wikipedia, disciplinare, konsorcjum, Slow Food). */
  sources: z.array(z.string().url()).min(1),
});

export const ProduceFileSchema = z.array(ProduceSchema);
export type Produce = z.infer<typeof ProduceSchema>;
export type KindKey = (typeof KIND_KEYS)[number];
export type SeasonVariant = z.infer<typeof SeasonVariantSchema>;

// ---------- wartości odżywcze (krok S5): data/nutrition.json, z tabel CREA 2019 (scripts/fetch-crea.mjs) ----------
export const MICRO_KEYS = ['vitC_mg', 'vitA_ug', 'folate_ug', 'vitE_mg', 'K_mg', 'Ca_mg', 'Fe_mg', 'Mg_mg'] as const;
/** Na 100 g części jadalnej. Brak składnika na stronie CREA = brak pola, nigdy 0. Odznaki liczy src/seasons/claims.ts. */
export const NutritionSchema = z.object({
  per: z.literal('100g'),
  kcal: z.number(), protein_g: z.number(), fat_g: z.number(), carbs_g: z.number(),
  fibre_g: z.number().optional(),
  /** Sód z CREA (mg); karta pokazuje sól = sód × 2,5 (1169/2011). Bez odznak. */
  sodium_mg: z.number().optional(),
  micro: z.partialRecord(z.enum(MICRO_KEYS), z.number()).optional(),
  /** Kwasy tłuszczowe jako % wszystkich kwasów tłuszczowych, tak jak podaje CREA (nie gramy). Suma bywa poniżej 100. */
  fattyAcids: z.object({ sat_pct: z.number().min(0).max(100), mono_pct: z.number().min(0).max(100), poly_pct: z.number().min(0).max(100) }).optional(),
  /** Pozycja CREA: kod, strona, angielska nazwa i nazwa naukowa (pokazywane w karcie jako „Values for”). */
  source: z.object({ db: z.literal('CREA'), code: z.string(), url: z.string().url(), name: z.string(), latin: z.string().optional() }),
  /** exact: ta sama żywność; generic: produkt to odmiana/pochodzenie, a CREA podaje zwykły produkt. */
  match: z.enum(['exact', 'generic']),
  /** Notatka o zmianie wartości z porą roku: tylko z podlinkowanym badaniem. */
  seasonalNote: z.object({ text: z.string(), sources: z.array(z.string().url()).min(1) }).optional(),
});
export const NutritionFileSchema = z.object({
  source: z.string(), urls: z.array(z.string().url()).min(1), read: z.string(),
  /** produce:<id> z produce.json albo dish:<id> (ser lub wędlina z data/regions). */
  items: z.record(z.string().regex(/^(produce|dish):[a-z0-9-]+$/), NutritionSchema),
});
export type Nutrition = z.infer<typeof NutritionSchema>;
export type MicroKey = (typeof MICRO_KEYS)[number];

// ---------- sery: kiedy się je robi albo otwiera (data/seasons/cheese.json) ----------
// Plan przewidywał pole `season` w Dish; dane leżą osobno, żeby nie ruszać data/regions (edytują je inne sesje).
// Bez drugiego profilu smaku: źródła opisują kolor, konsystencję i aromat, a tych osi sześciokąt nie ma.
/** made: miesiące produkcji podane w źródle (nie miesiące jedzenia: ser najpierw dojrzewa);
 *  opened: dzień lub miesiąc, w którym ser wychodzi z dojrzewania (formaggio di fossa). */
export const CHEESE_EVENTS = ['made', 'filled', 'opened'] as const;
export const CheeseSeasonSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Id sera z data/regions (kategoria formaggio). */
  dish: z.string(),
  event: z.enum(CHEESE_EVENTS),
  months: z.array(Month).min(1),
  /** Krótki podpis w widoku miesiąca, np. „Alpeggio wheels made on the summer pastures”. */
  label: z.string(),
  /** Jedno-dwa zdania ze źródła, własnymi słowami. */
  text: z.string().min(20),
  /** Zwyczaj opisany w źródle czasem przeszłym: podpis „traditionally”. */
  traditional: z.boolean().optional(),
  /** Minimalne dojrzewanie z disciplinare: kiedy ser zrobiony w tych miesiącach może trafić do sprzedaży. */
  minAgeDays: z.number().int().positive().optional(),
  /** Różnica ze źródła (kolor, konsystencja, aromat), np. Fontina Alpeggio i ta z całego roku. */
  contrast: z.array(z.object({ label: z.string(), text: z.string() })).length(2).optional(),
  sources: z.array(z.string().url()).min(1),
});
export const CheeseFileSchema = z.array(CheeseSeasonSchema);
export type CheeseSeason = z.infer<typeof CheeseSeasonSchema>;
