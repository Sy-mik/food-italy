// Odznaki żywieniowe liczone z wartości na 100 g (moduł Seasons, krok S5). Bez DOM, żeby testował je npm run check.
// Progi z rozporządzenia 1924/2006 (załącznik) i wartości referencyjne z rozporządzenia 1169/2011 (załącznik XIII),
// oba odczytane z EUR-Lex 2026-12-06. Żadnego tekstu o zdrowiu nie zapisujemy w danych: odznaki są zawsze liczone.
//  - „Source of” witaminy/minerału: co najmniej 15% wartości referencyjnej w 100 g (produkty inne niż napoje);
//    „High in”: co najmniej dwa razy tyle (30%).
//  - Błonnik: 3 g / 6 g na 100 g. Rozporządzenie pozwala też liczyć 1,5 g / 3 g na 100 kcal; tej drogi nie używamy
//    (plan), bo prawie każde niskokaloryczne warzywo byłoby wtedy „High fibre”.
//  - Białko: co najmniej 12% / 20% energii z białka (4 kcal/g).
import type { MicroKey, Nutrition } from './schema';

/** Wartości referencyjne (NRV) z 1169/2011, w jednostkach pól MICRO_KEYS. */
export const NRV: Record<MicroKey, number> = { vitC_mg: 80, vitA_ug: 800, folate_ug: 200, vitE_mg: 12, K_mg: 2000, Ca_mg: 800, Fe_mg: 14, Mg_mg: 375 };
export const MICRO_LABEL: Record<MicroKey, string> = {
  vitC_mg: 'vitamin C', vitA_ug: 'vitamin A', folate_ug: 'folate', vitE_mg: 'vitamin E', K_mg: 'potassium', Ca_mg: 'calcium', Fe_mg: 'iron', Mg_mg: 'magnesium',
};
export const MICRO_UNIT: Record<MicroKey, string> = { vitC_mg: 'mg', vitA_ug: 'µg', folate_ug: 'µg', vitE_mg: 'mg', K_mg: 'mg', Ca_mg: 'mg', Fe_mg: 'mg', Mg_mg: 'mg' };

export interface Badge { key: string; level: 'source' | 'high'; label: string }

export function badges(n: Nutrition): Badge[] {
  const out: Badge[] = [];
  const add = (key: string, level: Badge['level'], what: string) =>
    out.push({ key, level, label: level === 'high' ? (key === 'fibre' || key === 'protein' ? `High ${what}` : `High in ${what}`) : `Source of ${what}` });
  if (n.fibre_g !== undefined) {
    if (n.fibre_g >= 6) add('fibre', 'high', 'fibre');
    else if (n.fibre_g >= 3) add('fibre', 'source', 'fibre');
  }
  if (n.kcal > 0) {
    const share = (n.protein_g * 4) / n.kcal;
    if (share >= 0.2) add('protein', 'high', 'protein');
    else if (share >= 0.12) add('protein', 'source', 'protein');
  }
  for (const [k, v] of Object.entries(n.micro ?? {}) as [MicroKey, number][]) {
    const pct = v / NRV[k];
    if (pct >= 0.3) add(k, 'high', MICRO_LABEL[k]);
    else if (pct >= 0.15) add(k, 'source', MICRO_LABEL[k]);
  }
  return out;
}

/** Procent wartości referencyjnej w 100 g, zaokrąglony (do tabeli w karcie). */
export const pctNrv = (k: MicroKey, v: number) => Math.round((v / NRV[k]) * 100);

/** Zdania o zdrowiu: dosłownie z załącznika rozporządzenia 432/2012 (tekst skonsolidowany z 17.05.2021, EUR-Lex,
 *  odczyt 2026-12-07), po jednym na składnik. Warunek użycia każdego z nich: żywność jest co najmniej „źródłem”
 *  składnika według 1924/2006, czyli ma odznakę „Source of” albo „High in”. Bez błonnika i białka (inne warunki). */
export const HEALTH_CLAIM: Record<MicroKey, string> = {
  vitC_mg: 'Vitamin C contributes to the normal function of the immune system',
  vitA_ug: 'Vitamin A contributes to the maintenance of normal vision',
  folate_ug: 'Folate contributes to normal blood formation',
  vitE_mg: 'Vitamin E contributes to the protection of cells from oxidative stress',
  K_mg: 'Potassium contributes to normal muscle function',
  Ca_mg: 'Calcium is needed for the maintenance of normal bones',
  Fe_mg: 'Iron contributes to normal oxygen transport in the body',
  Mg_mg: 'Magnesium contributes to normal muscle function',
};
export const HEALTH_CLAIM_SOURCE = 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02012R0432-20210517';
/** Zdania dozwolone dla tej żywności: tylko składniki z odznaką (co najmniej 15% wartości referencyjnej w 100 g). */
export const healthClaims = (n: Nutrition) => badges(n).filter((b) => b.key in HEALTH_CLAIM).map((b) => HEALTH_CLAIM[b.key as MicroKey]);
