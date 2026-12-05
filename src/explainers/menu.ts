import { isExplainerId } from './ids';

/** Lista interaktywnych diagramów w filtrach (telefon), w pasku skrótów (desktop) i w panelu startowym.
 *  Nowy diagram: dopisz pozycję tutaj. Pokaże się dopiero, gdy jego id jest w EXPLAINER_IDS (ids.ts),
 *  więc wpis może czekać na diagram w budowie. `dish`: karta dania otwarta pod diagramem.
 *  `hidden`: na razie poza menu (objaśnienie dalej działa z karty dania i pod swoim linkiem). */
const MENU: { id: string; title: string; sub: string; glyph: string; dish?: string; hidden?: boolean }[] = [
  { id: 'seasons', title: 'Seasons and sagre', sub: 'What is in season this month, and the food festivals', glyph: '◷' },
  { id: 'roman-pasta', title: 'Roman pastas', sub: 'What goes into gricia, carbonara, cacio e pepe and amatriciana', glyph: '◎' },
  { id: 'families', title: 'Dish families', sub: 'Who descends from whom, on a timeline', glyph: '⋔' },
  { id: 'pasta-shapes', title: 'Pasta shapes', sub: 'Twenty shapes: where they come from and which sauce', glyph: '∿' },
  { id: 'aging', title: 'Aging timeline', sub: 'Cheese, ham and balsamic over months and years', glyph: '⧗' },
  { id: 'borders', title: 'Taste borders', sub: 'Butter or oil, rice or pasta, arancina or arancino', glyph: '≈' },
  { id: 'capitals', title: 'Food capitals', sub: 'Cities in isometric pixels, and where their food comes from', glyph: '▦' },
  // post za pieniążki: w menu z ceną, przed zakupem kłódka
  { id: 'strange-pizzas', title: 'Strange pizzas', sub: 'A confused tourist’s pizza menu', glyph: '✦' },
  { id: 'parmigiano-reggiano', title: 'Parmigiano Reggiano', sub: 'How it is made: a 3D tour of the dairy', glyph: '▶', dish: 'parmigiano-reggiano', hidden: true },
];

export const diagrams = () =>
  MENU.filter((m) => !m.hidden && isExplainerId(m.id)).map((m) => ({ ...m, href: `#explainer/${m.id}${m.dish ? `/${encodeURIComponent(m.dish)}` : ''}` }));
