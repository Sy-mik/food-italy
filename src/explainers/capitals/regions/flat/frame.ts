import type { FlatRegion } from './region';

let held: { code: string; cls: string } | null = null;
/** Rama dioramy (R.frames) losowana przy wejściu na region. Fokus na mapie kraju trzyma swoją (`hold`), a plansza otwarta
 *  z tego fokusu bierze tę samą, żeby rama nie zmieniała się w połowie drogi. */
export function pickFrame(R: FlatRegion, hold = false): string {
  if (held?.code === R.code) return held.cls;
  const cls = R.frames?.[Math.floor(Math.random() * R.frames.length)] ?? '';
  if (hold) held = { code: R.code, cls };
  return cls;
}
export function dropFrame() { held = null; }
