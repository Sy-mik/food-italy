// Postęp w napojach: „spróbowane” i „chcę spróbować” (docs/PLAN-WINA.md krok 8, PLAN-NAPOJE.md decyzja 2).
// Osobny klucz od dań (src/progress.ts), więc znaczniki napojów nie zmieniają paszportu dań i odwrotnie.
import { createMarks } from '../store/marks';
import { drinks, type DrinkEntry } from './data';

const store = createMarks('flavours-of-italy:drinks-marks:v1');
export const { markOf, triedAt, toggleMark, tally } = store;
export const onProgressChange = store.onChange;

/** Kanon regionu: 5 napojów (albo wszystkie, gdy jest ich mniej), liczony po regionie głównym, jak w walidatorze. */
export const canonOf = (code: string): DrinkEntry[] => drinks.filter((d) => d.canon && d.region === code);
export const canonAll = () => drinks.filter((d) => d.canon);
export const regionCodes = () => [...new Set(drinks.map((d) => d.region))].sort();
/** Licznik do nagłówka i dolnego paska: spróbowane z kanonu. */
export const cellarCount = () => { const t = tally(canonAll()); return `${t.tried}/${t.total}`; };
