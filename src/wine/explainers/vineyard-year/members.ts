// „Go deeper”: wina, których główny szczep (bez dopisku „max.”) ma na planszy porę zbioru ze źródła.
import { wines } from '../../data';
import { GRAPE_TIMES, isMain } from './data';

const timed = new Set(GRAPE_TIMES.map((g) => g.grape));
export const MEMBERS: string[] = wines.filter((w) => w.grapes.some((g) => isMain(g.note) && timed.has(g.grape))).map((w) => w.id);
