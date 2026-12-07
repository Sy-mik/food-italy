// „Go deeper”: wina, których główny szczep (bez dopisku „max.”) ma krewnych w data/grape-family.json.
import { wines } from '../../data';
import { hasFamily } from './model';

const isMain = (note?: string) => !note || !/^max/i.test(note.trim());
export const MEMBERS: string[] = wines.filter((w) => w.grapes.some((g) => isMain(g.note) && hasFamily(g.grape))).map((w) => w.id);
