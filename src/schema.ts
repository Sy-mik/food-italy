import { z } from 'zod';
import { CATEGORIES, TAGS, type Category } from './categories';
import { EXPLAINER_IDS } from './explainers/ids';

const LonLat = z.tuple([z.number().min(6).max(19), z.number().min(35).max(48)]);

export const DishSchema = z.object({
  /** Unikalny identyfikator (kebab-case), np. "pesto-genovese". */
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.object({ it: z.string(), pl: z.string().optional() }),
  category: z.enum(Object.keys(CATEGORIES) as [Category, ...Category[]]),
  /** Sigle prowincji (np. ["GE"]). Brak = danie ogólnoregionalne. */
  provinces: z.array(z.string().regex(/^[A-Z]{2}$/)).optional(),
  /** Dokładne miejsce pochodzenia [lon, lat] — ma pierwszeństwo przed prowincją. */
  coords: LonLat.optional(),
  /** Nazwa miejscowości, z której pochodzi danie (opcjonalnie). */
  place: z.string().optional(),
  /** Pokazywane już na widoku całych Włoch. */
  featured: z.boolean().optional(),
  /** Nazwa ikony z src/icons (bez .svg). Domyślnie ikona kategorii. */
  icon: z.string().optional(),
  tags: z.array(z.enum(TAGS)).optional(),
  /** Objaśnienie „How it's made” z src/explainers (np. "parmigiano-reggiano"). */
  explainer: z.enum(EXPLAINER_IDS).optional(),
  description: z.object({ pl: z.string().min(10) }),
  sources: z.array(z.string().url()).min(1),
});
export type Dish = z.infer<typeof DishSchema>;

export const RegionFileSchema = z.object({
  /** Kod ISTAT regionu, np. "07". */
  region: z.string().regex(/^\d{2}$/),
  name: z.object({ it: z.string(), pl: z.string() }),
  /** Opcjonalny punkt, wokół którego układają się ikony na widoku krajowym. */
  anchor: LonLat.optional(),
  dishes: z.array(DishSchema),
});
export type RegionFile = z.infer<typeof RegionFileSchema>;
