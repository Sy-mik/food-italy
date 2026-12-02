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
  /** Pokazywane już na widoku całych Włoch. */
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
