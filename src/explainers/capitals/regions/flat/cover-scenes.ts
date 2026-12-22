// Scena dużej karty miejsca jako obraz w stylu okładek książeczek (docs/STYL.md, „Styl okładek”).
// Obrazy: src/illustrations/cover-places/<id-miejsca>-<wariant>.webp, 1600 × 1000, z docs/druk/ksiazeczka-sycylia/plansze-<id-miejsca>.
// Czyta to card.ts, nie *-board.ts: pliki plansz wczytuje też Node (scripts/build-pages.ts), a on nie zna .webp ani adresu strony.
import { SCENES_COVER } from '../../../../demo-flags';

const files = import.meta.glob<string>('../../../../illustrations/cover-places/*.webp', { eager: true, query: '?url', import: 'default' });
const ALT: Record<string, string> = {
  'bronte-b': 'Poster-style drawing: Etna as a giant pistachio splitting open, a picker on a ladder against the shell, pistachio trees and pickers on black lava',
  'bronte-c': 'Poster-style drawing: a branch heavy with pink and cream pistachios in front of snow-capped Etna, with pickers among the trees on black lava',
};
/** Warianty na zmianę: każde otwarcie karty pokazuje następny. */
const ROTATE: Record<string, string[]> = { bronte: ['b', 'c'] };
// osobny licznik na miejsce: przy wspólnym dwa miejsca otwierane na przemian pokazywałyby ciągle ten sam wariant;
// losowy początek, żeby po przeładowaniu strony nie wracał zawsze pierwszy
const turn: Record<string, number> = {};
const file = (key: string) => files[`../../../../illustrations/cover-places/${key}.webp`];

/** Obraz miejsca: wariant z adresu (?scenes=), a bez niego kolejny z ROTATE; undefined, gdy miejsce go nie ma. */
export function coverScene(id: string): string | undefined {
  const own = ROTATE[id];
  let key = `${id}-${SCENES_COVER}`;
  if (!file(key) && own) {
    turn[id] = (turn[id] ?? Math.floor(Math.random() * own.length)) + 1;
    key = `${id}-${own[turn[id] % own.length]}`;
  }
  const url = file(key);
  return url && `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${ALT[key] ?? ''}"><image href="${url}" width="320" height="200"/></svg>`;
}
