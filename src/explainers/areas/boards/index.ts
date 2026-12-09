// Plansze okolic warstwy Places. Plik bez DOM, więc importuje go też walidator (npm run check: pole `board` w data/areas).
import type { City, TagInfo } from '../../capitals/engine';
import type { Area } from '../../../schema';
import type { AreaBoard } from './types';
import { mondelloOsm } from './mondello-osm';
import { mondelloBorgo } from './mondello-borgo';
import { mondelloPlay } from './mondello-play';
import { mondelloMonti } from './mondello-monti';

export type { AreaBoard };
// mondello-monti: duża plansza okolicy wskazana w data/areas (od 9 grudnia 2026; wersja 1 `mondello` usunięta).
// Borgo „na wesoło” w skali 2×, Monte Gallo i Monte Pellegrino z modelu wysokości, zachód do Isola delle Femmine.
// Piloty do porównania (?board=<id>):
// mondello-osm: pilot z danych OSM (?board=mondello-osm)
// mondello-borgo: pilot zbliżenia w skali 2,5 m na voxel (?board=mondello-borgo)
// mondello-play: borgo „na wesoło”, mała plansza z przerysowanymi budowlami; OSM tylko jako wzór (?board=mondello-play)
export const BOARDS: Record<string, AreaBoard> = { 'mondello-osm': mondelloOsm, 'mondello-borgo': mondelloBorgo, 'mondello-play': mondelloPlay, 'mondello-monti': mondelloMonti };

/** Krótki podpis źródła: „Wikipedia (IT) · Mondello” albo nazwa strony. */
export function sourceName(url: string) {
  try {
    const u = new URL(url), wiki = u.hostname.match(/^(\w+)\.wikipedia\.org$/);
    const page = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '').replace(/_/g, ' ');
    const site = wiki ? `Wikipedia (${wiki[1].toUpperCase()})` : u.hostname.replace(/^www\./, '');
    return page ? `${site} · ${page}` : site;
  } catch { return url; }
}

/** Plansza jako „miasto” dla silnika: tagi z danych okolicy (nazwa, opis, fakty i źródła miejsca). */
export function areaCity(area: Area, b: AreaBoard): City {
  const tags: TagInfo[] = b.spots.flatMap((id) => {
    const s = area.spots.find((x) => x.id === id);
    if (!s) return [];
    return [{ id: s.id, name: s.name.en, text: s.text.en, more: s.facts.length ? s.facts.map((f) => [f.label.en, f.value.en] as [string, string]) : undefined, src: s.sources.map((u) => [sourceName(u), u] as [string, string]) }];
  });
  return { id: b.id, name: area.name.en, label: area.name.en, lede: area.lede.en, alt: b.alt, dishes: [], tags, north: b.north, build: b.build };
}
