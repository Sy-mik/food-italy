/** Identyfikatory dostępnych objaśnień „How it's made”. Danie wskazuje je polem "explainer". */
export const EXPLAINER_IDS = ['parmigiano-reggiano'] as const;
export type ExplainerId = (typeof EXPLAINER_IDS)[number];
export const isExplainerId = (v: unknown): v is ExplainerId => EXPLAINER_IDS.includes(v as ExplainerId);
