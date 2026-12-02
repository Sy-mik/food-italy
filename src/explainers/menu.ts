import { isExplainerId } from './ids';

/** Lista interaktywnych diagramów w filtrach (telefon), w pasku skrótów (desktop) i w panelu startowym.
 *  Nowy diagram: dopisz pozycję tutaj. Pokaże się dopiero, gdy jego id jest w EXPLAINER_IDS (ids.ts),
 *  więc wpis może czekać na diagram w budowie. `dish`: karta dania otwarta pod diagramem. */
const MENU: { id: string; title: string; sub: string; glyph: string; dish?: string }[] = [
  { id: 'seasons', title: 'Seasons and sagre', sub: 'What is in season this month, and the food festivals', glyph: '◷' },
  { id: 'roman-pasta', title: 'Roman pastas', sub: 'What goes into gricia, carbonara, cacio e pepe and amatriciana', glyph: '◎' },
  { id: 'families', title: 'Dish families', sub: 'Who descends from whom, on a timeline', glyph: '⋔' },
  { id: 'pasta-shapes', title: 'Pasta shapes', sub: 'Twenty shapes: where they come from and which sauce', glyph: '∿' },
  { id: 'aging', title: 'Aging timeline', sub: 'Cheese, ham and balsamic over months and years', glyph: '⧗' },
  { id: 'parmigiano-reggiano', title: 'Parmigiano Reggiano', sub: 'How it is made: a 3D tour of the dairy', glyph: '▶', dish: 'parmigiano-reggiano' },
];

export const diagrams = () =>
  MENU.filter((m) => isExplainerId(m.id)).map((m) => ({ ...m, href: `#explainer/${m.id}${m.dish ? `/${encodeURIComponent(m.dish)}` : ''}` }));
