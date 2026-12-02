/** Identyfikatory dostępnych objaśnień. Danie wskazuje je polem "explainer". */
export const EXPLAINER_IDS = ['parmigiano-reggiano', 'roman-pasta'] as const;
export type ExplainerId = (typeof EXPLAINER_IDS)[number];
export const isExplainerId = (v: unknown): v is ExplainerId => EXPLAINER_IDS.includes(v as ExplainerId);

/** Teksty przycisku w karcie dania i nakładki. Dwa typy objaśnień: „jak powstaje” i „z czego się składa”. */
export const EXPLAINER_META: Record<ExplainerId, { label: string; sub: string; glyph: string; loading: string }> = {
  'parmigiano-reggiano': { label: "How it's made", sub: 'Interactive 3D model, step by step', glyph: '▶', loading: 'Loading the 3D model…' },
  'roman-pasta': { label: "What's in it", sub: 'Interactive anatomy of the Roman pastas', glyph: '◎', loading: 'Loading the diagram…' },
};
