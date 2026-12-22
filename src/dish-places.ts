// „Place and story” w karcie dania i na stronie dania (scripts/build-pages.ts): miejsca z planszy stolicy regionu, w których
// podaje się albo robi danie, i ciekawostki o nim. Jedno miejsce bywa przypisane do kilku dań (Sauris: szynka i cjarsons),
// więc „PGI since 2010” o szynce nie może trafić do karty cjarsons: przy wspólnym miejscu zostają tylko fakty o tym daniu.
import type { TagInfo } from './explainers/capitals/engine';
import { norm } from './search-core';

export interface DishPlace { id: string; name: string; text: string; facts: [string, string][] }

/** Rdzenie słów nazwy (od 4 liter, dłuższe bez ostatniej: „tagliatelle” = „tagliatella”). */
const stems = (name: string) => norm(name).split(/[^a-z]+/).filter((w) => w.length >= 4 && !/^(all|dell|dall)[aeio]?$|^degli$/.test(w)).map((w) => w.slice(0, Math.max(5, w.length - 1)));

/** Bez dopisków w nawiasie o szczególe rysunku planszy: nic nie mówią bez tego rysunku. */
export const noDrawing = (s: string) => s.replace(/ \((?:cutaway: |the shed in )[^)]*\)/, '');

/** Miejsca dania, najbliższe daniu pierwsze. `nameOf`: włoska nazwa dania po id. */
export function dishPlaces(id: string, tags: TagInfo[], nameOf: (id: string) => string): DishPlace[] {
  const mine = stems(nameOf(id));
  return tags.filter((t) => t.chip !== false && t.dishes?.includes(id)).map((t) => {
    const others = t.dishes!.filter((x) => x !== id).flatMap((x) => stems(nameOf(x))).filter((w) => !mine.includes(w));
    const says = (s: string, ws: string[]) => { const n = norm(s); return ws.some((w) => n.includes(w)); };
    const own = !others.length || (says(t.name, mine) && !says(t.name, others));
    const about = (f: [string, string]) => says(f.join(' '), mine) && !(says(f[0], others) && !says(f[0], mine));
    let kept = true;
    const facts = (t.more ?? []).filter((f) => {
      // „They are served with…” mówi o poprzednim fakcie: odpada razem z nim
      if (!kept && /^(They|It|Its|Their) /.test(f[1]) && !about(f)) return false;
      return kept = about(f) || (own && !says(f.join(' '), others));
    })
      .map(([k, v]): [string, string] => [k, noDrawing(v)]);
    const score = (says(t.name, mine) ? 4 : 0) + (says(t.text, mine) ? 2 : 0) + (own ? 1 : 0) + Math.min(facts.length, 3);
    return { id: t.id, name: t.name, text: t.text, facts, score };
  }).sort((a, b) => b.score - a.score);
}
