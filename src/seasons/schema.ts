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
