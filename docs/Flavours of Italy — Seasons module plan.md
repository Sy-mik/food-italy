# Flavours of Italy — Seasons module plan

> **Zamknięty 13 grudnia 2026** (zastąpiony przez `PLAN-SEZONY.md`). Closed on 13 December 2026, superseded by `PLAN-SEZONY.md`, which tracks the step status, decisions and open questions.

Dec 6, 2026 · @Szymon

## Summary and decisions

Build a **Seasons** module at `/seasons/`, a third page next to Food and Drinks. It grows out of "This month in Italy" and the seasons explainer, and it only uses items already in the database: 28 seasonal products, 202 dishes and 76 wines. It adds two data layers: a second taste profile for items whose taste really changes with the season, and nutrition per 100 g for single foods.

Work rules are the same as in `PLAN-WINA.md` and `PLAN-NAPOJE.md`: one step per commit, `npm run build` after every step, UI in English, nothing invented, and every value has a source or the "Estimated" label.

| # | Decision | Recommended | Alternative |
| --- | --- | --- | --- |
| 1 | Where it lives | New page `/seasons/` with a Food \| Drinks \| Seasons switch. "This month" stays as the teaser that links into it | Only enlarge the `#explainer/seasons` overlay |
| 2 | Which items are seasonal | The 28 products in `seasons/data.ts`, plus cheeses, salumi and products from `data/regions` that have a real season. Dishes show up through links | Give every dish its own season |
| 3 | Taste between seasons | At most two profiles per item (peak vs off-season, or summer milk vs winter milk), on the existing 7-axis hexagon, labelled "Estimated" | A monthly curve per axis (false precision) |
| 4 | Wine | Fill the empty wine `taste` first. Seasonality comes from pairings with seasonal dishes and from the harvest. "Young vs aged" is the wine's time axis | A seasonal taste profile per wine |
| 5 | Nutrition | Per 100 g for single foods only (produce, cheese, salumi), from the BDA/CREA tables. Nothing for dishes or wines in v1 | Estimate dishes from recipes |
| 6 | Health wording | Badges computed from the EU thresholds ("Source of vitamin C"). No free-text health claims | Hand-written benefit texts |
| 7 | Regions | All of Italy, with a region filter. The Sicily view stays thin until produce is added | Sicily only |

## What the database has today

The database covers months well but has no seasonal taste, no nutrition and no wine profiles. Counts below are from the repo on 6 December 2026 (commit `97af709`).

| Data | Where | Items | Season fields | Taste | Nutrition |
| --- | --- | --- | --- | --- | --- |
| Seasonal products | `src/explainers/seasons/data.ts` (`PRODUCE`) | 28 | `months`, `peak`, linked `dishes` | none | none |
| Feast days | same file (`FEASTS`) | 12 | `months`, `dishes` | – | – |
| Sagre | same file (`SAGRE`) | 31 | `months`, confirmed 2026 dates | – | – |
| Dishes | `data/regions/*.json` | 202 (19 cheeses, 23 salumi, 17 products) | none. 43 dishes link to the calendar through `SEASON_OF` in `members.ts` | 200 have the 7-axis `taste` | none |
| Wines | `data/wines/*.json` | 76 | none | `WineTasteSchema` exists, 0 filled | none |
| Wine–dish pairs | `pairs` on wines | 19 links | – | – | – |

Gaps that block the module:

- **Products have no sources.** The header of `data.ts` says seasons come from general knowledge, with no source per product. That breaks the project rule that every item has a source, and it must be fixed before nutrition or taste is added on top.
- **Wines have no taste values**, so no wine hexagon exists to compare.
- **Few pairings.** 19 wine–dish links are not enough for "wines for this month's food".
- **Sicily is thin.** 4 products are Sicilian (blood orange, Bronte pistachio, prickly pear, aubergine). In December the Sicily view shows only the blood orange.

## What "seasonal taste" means for each kind of item

Taste really changes with the season only for produce and some cheeses. Dishes and wines get their seasonality through links, never through an invented second profile.

| Kind | What changes with the season | What the module shows | Examples already in the database |
| --- | --- | --- | --- |
| Produce | Picked ripe in season, or early, from a greenhouse, imported or stored. This shifts sweetness, acidity and bitterness | Peak profile vs off-season profile on one hexagon, plus early / peak / late on the calendar bar | San Marzano tomato (August vs January greenhouse), blood orange (December start vs January–February peak), late radicchio and cavolo nero (before vs after frost), new olive oil (green and peppery in November, milder months later) |
| Cheese | Pasture milk in summer vs hay milk in winter. Some cheeses have a fixed time for making or opening | "Summer milk vs winter milk" overlay, only where a source describes the difference. Otherwise the best months only | Candidates to check: Fontina, Castelmagno, Asiago, Montasio, Parmigiano Reggiano, Formaggio di fossa, Pecorino Romano, Pecorino Toscano, Fiore Sardo |
| Salumi | Made in the cold months, eaten after curing. No documented taste change by season | Making season where a source gives it. No second profile | Ventricina, ciauscolo, lardo di Colonnata (check each) |
| Dishes | The recipe sets the profile. In-season ingredients change quality, not the recipe | Best months, worked out from linked products (`SEASON_OF`, `Produce.dishes`), with a link to that product's comparison. No second dish profile | Pasta alla Norma and caponata via aubergine; ribollita via cavolo nero |
| Wine | Within a year it doesn't change with the season. It changes with age | Fixed profile. "Drink this month" comes from pairings with in-season dishes. The harvest stays in the calendar. Later: young vs aged, using `prototypes/aging-timeline.html` | Marsala, Barolo, Brunello: wines whose rules set an ageing step |

Every second profile is an estimate, written the same way as `data/taste-drafts/`: values 0–5 anchored to the existing scale, plus one sentence explaining why each axis moves. The comparison only reports differences of 2 points or more, the same rule `diffText` in `src/taste.ts` already uses.

## Data model changes

Three changes: products move to validated JSON, produce and cheese get an optional seasonal variant, and nutrition goes in one separate file. Wines need no schema change, only data.

1. **Products to JSON.** Move `PRODUCE` to `data/seasons/produce.json`, with a zod `ProduceSchema` in `src/seasons/schema.ts`. `seasons/data.ts` becomes a loader, so the explainer, `now.ts` and `now-ui.ts` keep working unchanged. New fields:
   - `sources` (at least one URL)
   - `regions` (ISTAT codes, for the region filter; today only `place` text and `at` coordinates exist)
   - `tags` (DOP, IGP, Slow Food)
2. **One variant shape for produce and cheese.** The item's existing `taste` is the reference profile (peak for produce, the usual milk for cheese). A `variant` adds the second profile:

```ts
const SeasonVariantSchema = z.object({
  label: z.string(),               // "Off-season (greenhouse)", "Winter milk"
  baseLabel: z.string(),           // "Peak (August)", "Summer milk"
  months: z.array(Month).optional(),
  taste: TasteSchema,              // same 7 axes, 0–5
  why: z.string().min(20),         // one sentence: what moves and why
  sources: z.array(z.string().url()).min(1),
});
// Produce: taste?: TasteSchema, variant?: SeasonVariantSchema
// Dish (formaggio, salume, prodotto only): season?: { months, peak?, variant? , sources }
```

3. **Nutrition in `data/nutrition.json`**, keyed by `produce:<id>` or `dish:<id>`, so the region files stay lean:

```ts
const NutritionSchema = z.object({
  per: z.literal('100g'),
  kcal: z.number(), protein_g: z.number(), fat_g: z.number(), carbs_g: z.number(), fibre_g: z.number(),
  micro: z.record(z.enum(['vitC_mg','vitA_ug','folate_ug','vitE_mg','K_mg','Ca_mg','Fe_mg','Mg_mg']), z.number()).optional(),
  source: z.object({ db: z.enum(['BDA','CREA']), code: z.string(), url: z.string().url() }),
  seasonalNote: z.object({ text: z.string(), sources: z.array(z.string().url()).min(1) }).optional(),
});
```

4. **Wines:** fill `taste` (the schema is ready) and add `pairs`, keeping the existing rule that a pair needs a source.

New checks in `npm run check`:

- every product has a source
- `peak` is inside `months`
- a `variant` always carries `why` and a source
- every nutrition key points to an existing item
- kcal roughly matches 4 kcal/g protein, 9 kcal/g fat and 4 kcal/g carbohydrate (warn beyond ±15%)
- no health text is stored anywhere: badges are always computed

## Nutrition sources and health wording

Nutrition values come from one Italian database, and the badges are worked out from EU thresholds, never written by hand.

**Source of values.** Use the [BDA database (IEO)](https://bda.ieo.it/), which is built mainly on the CREA tables. It has 1,109 foods online, per 100 g and per portion. Store only the fields from the schema, with the BDA code and URL on each item. Before copying any values into a public repo, check BDA's terms of reuse (open question). Use another database only when an item is missing, and flag it.

**Badges.** Computed in `src/seasons/claims.ts` from the per-100 g values. The rules are those of Regulation 1924/2006, using the reference intakes of Regulation 1169/2011:

| Badge | Condition per 100 g |
| --- | --- |
| Source of \[vitamin or mineral\] | at least 15% of the reference intake (vitamin C 80 mg, vitamin A 800 µg, folate 200 µg, vitamin E 12 mg, potassium 2,000 mg, calcium 800 mg, iron 14 mg, magnesium 375 mg) |
| High in \[vitamin or mineral\] | at least 30% of the reference intake |
| Source of fibre / High fibre | 3 g / 6 g |
| Source of protein / High protein | 12% / 20% of energy from protein |

**Health sentences.** Only authorised wording from the EU Register, kept in a short whitelist and shown only when the matching badge applies. Example: vitamin C "contributes to the normal function of the immune system". Never write "detox", "purifies", "boosts immunity" or anything about disease.

**Seasonal nutrition notes.** Allowed only with a linked study, and labelled as typical values. Database averages hide real variation with season, variety and storage. For example, one study found winter spinach had more than twice the vitamin C of summer spinach (436 vs 180 mg/kg). Notes like this go on the product card, not in the badges.

The site itself is editorial. Instagram posts made with a partner or a sponsor count as commercial communication, and the same rules apply there. This is not legal advice: check before any sponsorship.

## Views and what they reuse

The module has four views. Most of the drawing and ranking code already exists, so the new work is mainly data and layout.

| View | Address | What it shows | Reuses |
| --- | --- | --- | --- |
| Month (start page) | `/seasons/#month/12`, region filter `#month/12/19` | In season now (peak first), cheese at its best, "Cook this month" (dishes from linked products), "Drink this month" (wines paired with those dishes), feast days and sagre, previous/next month | `seasonNow()` in `now.ts`, rows and discs from `now-ui.ts`, `KINDS` colours |
| Product card | `#product/blood-orange` | Calendar bar with early / peak / late. Hexagon with the peak profile and the variant on top, the `why` sentence, nutrition per 100 g with badges, seasonal note, linked dishes and wines, a link to its place on the food map | `hexSvg` overlay from src/hex.ts, `diffText` from `taste.ts`, the bar from the seasons explainer |
| Compare | `#compare/blood-orange/bergamot`, `#product/<id>/vs/season` | Two products, or one product in two seasons: both hexagons and nutrition side by side | The `#dish/<id>/vs/<id>` pattern and the "Compare with…" picker |
| Calendar | `#calendar` | The full-year calendar that today lives in `#explainer/seasons`. The old address redirects here | `explainers/seasons/index.ts` moved into the module |

Entry points from the other pages:

- "This month in Italy" stays in the start panel, the Explore menu and the mobile list bar. Its "See the whole calendar" link opens `/seasons/#month/<m>`.
- The "In season" button on a dish card (driven by `SEASON_OF`) opens the product card, not the explainer.
- A wine card gets one line: "Good with this month's …", built from `pairs`.
- The Food | Drinks switch becomes Food | Drinks | Seasons.

Instagram: add a `seasonSlide(productId)` to `dev/story-kit.ts` (two-season hexagon plus badges), so `npm run export` produces the 1080×1920 slides from the same data as the site.

## Implementation steps

Steps S0–S2 give a working module with no new data. S3–S6 add the new value, and S7–S8 connect it to the rest of the site and to Instagram. Each step is one commit, ending with "Done when".

1. **S0. Sources for the 28 products.** Add at least one source per product (it.wikipedia, the consortium or the *disciplinare*) and correct any month the source contradicts. Done when `npm run check` fails on a product without a source.
2. **S1. Products to JSON.** `data/seasons/produce.json`, `ProduceSchema` and `regions`, with `data.ts` as a loader. Done when the explainer and "This month" look exactly as before.
3. **S2. `/seasons/` page.** Add an entry in `vite.config.ts`, the Food | Drinks | Seasons switch, routes, the Month view built on `seasonNow()`, and the calendar moved over with a redirect from `#explainer/seasons`. Done when `?today=2026-12-06` and `?today=2027-08-01` show the right month on desktop and phone.
4. **S3. Produce taste.** Reference profiles for the 28 products in `data/taste-drafts/produce.json`, each axis with a one-line reason, anchored to the dish scale. Review on `dev/taste-review.html`, then apply. Aroma-led products (truffles, saffron, bergamot) get an aroma note instead of a forced profile. Done when every product with a profile shows a hexagon on its card.
5. **S4. Seasonal variants and the compare view.** Start with the produce where the change is documented (tomato, blood orange, late radicchio, cavolo nero, new olive oil), then cheeses that have a source on summer vs winter milk. Product card and `#compare`. Done when each variant has `why` and a source, and the compare URL can be shared.
6. **S5. Nutrition.** `data/nutrition.json` for the 28 products, then cheeses and salumi, plus `claims.ts`, the badges and nutrition in the compare view. Done when the badges match a hand check on 5 items and the BDA reuse terms are confirmed.
7. **S6. Wine.** Fill `taste` for the 76 wines (the content step of `PLAN-WINA.md`, in drafts like the dishes), add sourced `pairs`, and build "Drink this month". Done when every month view shows at least 3 wines with a reason.
8. **S7. Entry points.** The "This month" link, the dish card "In season" button, the wine card line, the header switch. Done when every route into the old explainer lands in the module.
9. **S8. Instagram slide and first series.** `seasonSlide()` in `story-kit.ts`, then a December test series exported with `npm run export`. Done when `npm run build` and `npm run check -- --links` pass and slides export without errors.

## Later, out of scope, risks

**Later (outside S0–S8):**

- New products that would fill the Sicily view, for example the late Ciaculli mandarin, Sicilian avocado, Tarocco and Navelina as separate varieties, and winter cauliflower and broccoli. This breaks the "existing items only" rule, so it waits for a separate decision.
- Fish of the month (the `sea` kind exists, with 2 items).
- The cheese specialist reviewing the cheese variants and sensory notes, with credit on the card.

**Out of scope:** nutrition for dishes and wines, monthly taste curves, prices, user accounts.

**Risks:**

| Risk | Mitigation |
| --- | --- |
| Estimated profiles read as measurements | "Estimated" label, the `why` sentence, and only differences of 2+ points reported |
| BDA terms may not allow reuse in a public repo | Confirm before S5; fall back to the CREA tables with a citation per item |
| S6 is large (76 wine profiles plus pairings) | Do it region by region, like the dish drafts; the month view works without wines |
| Regional views look empty | Show the national list under a thin regional one, and note how many items there are |

**Open questions:**

- [x] Do the BDA terms allow copying values with a citation? No for commercial use without written permission, so S5 uses the CREA tables (2019 update) with the source cited instead (3d4d1fe).
- [ ] Should the Mediterranean-diet partner review nutrition texts before S8?
- [x] Should this plan also go into the repo as `docs/PLAN-SEZONY.md`, in Polish like the other plans? Yes: `PLAN-SEZONY.md` holds the step status and decisions (ea81751).
- [x] Should new Sicilian products be added before the first Instagram series? Yes: the Ciaculli mandarin and the Siracusa lemon were added on 7 December 2026 (634d0cf).

## Sources

- [Flavours of Italy repository](https://github.com/sy-mik/food-italy), commit `97af709`, read 6 December 2026
- [BDA – Banca Dati di Composizione degli Alimenti (IEO)](https://bda.ieo.it/)
- [European Commission: nutrition and health claims](https://food.ec.europa.eu/safety/labelling-and-nutrition/nutrition-and-health-claims) (Regulation 1924/2006 and the EU Register)
- [Seasonal variation of vitamin C in fresh produce (J Sci Food Agric, 2018)](https://www.pubmed.gov/29406576/)
- [Vitamin C in organic, conventional and seasonally grown broccoli (Int J Food Sci Nutr, 2008)](https://pubmed.ncbi.nlm.nih.gov/17852499/)
