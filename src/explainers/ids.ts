/** Identyfikatory dostępnych objaśnień. Danie wskazuje je polem "explainer". */
export const EXPLAINER_IDS = ['parmigiano-reggiano', 'roman-pasta', 'families', 'pasta-shapes', 'seasons', 'aging', 'borders', 'passport', 'strange-pizzas', 'capitals', 'areas'] as const;
export type ExplainerId = (typeof EXPLAINER_IDS)[number];
export const isExplainerId = (v: unknown): v is ExplainerId => EXPLAINER_IDS.includes(v as ExplainerId);

/** Teksty przycisku w karcie dania i nakładki. Dwa typy objaśnień: „jak powstaje” i „z czego się składa”. */
export const EXPLAINER_META: Record<ExplainerId, { label: string; sub: string; glyph: string; loading: string; slide?: boolean }> = {
  // Paszport z pieczątkami (src/passport) korzysta z tej samej nakładki, ale nie jest diagramem i nie ma go w menu.
  passport: { label: 'Food passport', sub: 'Your stamps and badges', glyph: '✦', loading: 'Opening your passport…' },
  'parmigiano-reggiano': { label: "How it's made", sub: 'Interactive 3D model, step by step', glyph: '▶', loading: 'Loading the 3D model…' },
  'roman-pasta': { label: "What's in it", sub: 'Interactive anatomy of the Roman pastas', glyph: '◎', loading: 'Loading the diagram…' },
  // „Family” nie jest wpisywane w pole explainer dania: przycisk pokazuje się sam dla dań z families/members.ts.
  families: { label: 'Family', sub: 'Its relatives on a timeline, and how sure we are', glyph: '⋔', loading: 'Loading the family…' },
  // „Pasta shape” też nie jest w polu explainer: przycisk pokazuje się dla dań z pasta-atlas/members.ts.
  'pasta-shapes': { label: 'Pasta shape', sub: 'Where the shape comes from, and why this sauce', glyph: '∿', loading: 'Loading the pasta atlas…' },
  // „In season” też nie jest w polu explainer: przycisk pokazuje się dla dań z seasons/members.ts.
  // „Aging” też nie jest w polu explainer: przycisk pokazuje się dla dań z aging/members.ts.
  aging: { label: 'Aging', sub: 'How it changes over months and years', glyph: '⧗', loading: 'Loading the aging timeline…' },
  // „Taste border” też nie jest w polu explainer: przycisk pokazuje się dla dań z borders/members.ts.
  borders: { label: 'Taste border', sub: 'Where this tradition fades into the next one', glyph: '≈', loading: 'Loading the taste borders…' },
  'strange-pizzas': { label: 'Strange pizzas', sub: 'Pizzas that shock visitors and bore Italians', glyph: '✦', loading: 'Warming up the oven…' },
  // `slide`: nakładka wjeżdża z lewej strony i tam wraca przy zamykaniu (src/explainers/explainer.css).
  // „Food capital” też nie jest w polu explainer: przycisk pokazuje się dla dań i regionów z capitals/members.ts.
  capitals: { label: 'Food capital', sub: 'The city in isometric pixels, and where its food comes from', glyph: '▦', loading: 'Building the city…', slide: true },
  // plansza okolicy warstwy Places (docs/PLAN-MIEJSCA.md): przycisk w karcie okolicy i miejsca, nie w karcie dania ani w menu
  areas: { label: 'Area board', sub: 'The area in isometric pixels, with every place on it', glyph: '▦', loading: 'Building the area…' },
  seasons: { label: 'In season', sub: 'When it is at its best, and the festivals for it', glyph: '◷', loading: 'Loading the calendar…' },
};
