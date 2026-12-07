// Lista plansz strony napojów: menu Explore w panelu startowym i „Go deeper” w karcie napoju.
// Plansza pokazuje się dopiero, gdy istnieje jej katalog z index.ts (src/wine/explainers/<id>/index.ts),
// więc wpis może czekać na planszę w budowie. „Go deeper”: plik <id>/members.ts z `MEMBERS: string[]`
// (id napojów, o których plansza mówi, sprawdzone w źródłach) albo `forAll` dla każdego wina.
import type { DrinkEntry } from '../data';

export interface BoardMeta {
  id: string; title: string; sub: string; glyph: string; loading: string;
  /** Tekst przycisku w karcie napoju. */
  deeper: string;
  /** „Go deeper” przy każdym winie (np. piramida oznaczeń). */
  forAll?: (d: DrinkEntry) => boolean;
}

export const BOARDS: BoardMeta[] = [
  { id: 'classification', title: 'DOCG, DOC, IGT', sub: 'What each step of the label promises, and how many there are', glyph: '△', loading: 'Stacking the pyramid…',
    deeper: 'What “{level}” on the label means', forAll: (d) => d.type === 'wine' },
  { id: 'grape-atlas', title: 'Grape atlas', sub: 'Each grape, its local names and the regions that use it', glyph: '✿', loading: 'Opening the atlas…',
    deeper: 'Its grapes in the atlas', forAll: (d) => d.type === 'wine' },
  { id: 'grape-family', title: 'Grape families', sub: 'Which grape is whose parent, as DNA tests have shown', glyph: '⑂', loading: 'Tracing the family…', deeper: 'The family of its grape' },
  { id: 'cantina', title: 'Inside a cantina', sub: 'From grape to bottle: red, white and rosé side by side', glyph: '⌂', loading: 'Opening the cellar door…', deeper: 'How a wine like this is made' },
  { id: 'bubbles', title: 'How bubbles are made', sub: 'Second fermentation in the bottle or in a tank', glyph: '∘', loading: 'Uncorking…', deeper: 'How its bubbles are made' },
  { id: 'vineyard-year', title: 'A year in the vineyard', sub: 'From the bare winter vine to the harvest, and when each grape is picked', glyph: '❦', loading: 'Walking the rows…', deeper: 'When its grapes are picked' },
  { id: 'volcanic', title: 'Volcanic wines', sub: 'Etna, Vulture, Soave and other wines from ground that volcanoes made', glyph: '▲︎', loading: 'Climbing the slope…', deeper: 'The volcanic ground under its vines' },
  { id: 'appassimento', title: 'Drying the grapes', sub: 'Appassimento: wines from grapes left to shrivel', glyph: '◌', loading: 'Laying out the grapes…', deeper: 'Why its grapes are dried first' },
  { id: 'grappa', title: 'Grappa', sub: 'From pomace to spirit, and what the words on the label promise', glyph: '♨\uFE0E', loading: 'Lighting the still…', deeper: 'How grappa is made' },
];

const boardFiles = import.meta.glob('./*/index.ts');
const memberFiles = import.meta.glob<{ MEMBERS: string[] }>('./*/members.ts', { eager: true });
const dirOf = (path: string) => path.split('/')[1];
const ready = new Set(Object.keys(boardFiles).map(dirOf));
const members = new Map(Object.entries(memberFiles).map(([p, m]) => [dirOf(p), new Set(m.MEMBERS)]));

export const loaderOf = (id: string) => boardFiles[`./${id}/index.ts`] as (() => Promise<{ mount: import('./types').MountBoard }>) | undefined;
export const boards = () => BOARDS.filter((b) => ready.has(b.id));
export const boardMeta = (id: string) => boards().find((b) => b.id === id);

/** Plansze dla karty napoju: najpierw te, które mówią o nim wprost (members), potem ogólne (forAll). */
export function boardsFor(d: DrinkEntry) {
  const named = boards().filter((b) => members.get(b.id)?.has(d.id));
  const general = boards().filter((b) => !named.includes(b) && b.forAll?.(d));
  return [...named, ...general];
}
