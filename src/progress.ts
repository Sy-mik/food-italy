// Postęp gracza w daniach: „spróbowane” i „chcę spróbować”. Magazyn wspólny z winami: src/store/marks.ts.
import { createMarks } from './store/marks';

export type { Mark } from './store/marks';

const store = createMarks('flavours-of-italy:progress:v1');

export const { markOf, triedAt, toggleMark, tally, wanted } = store;
export const onProgressChange = store.onChange;
