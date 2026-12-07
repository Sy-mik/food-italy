import type { Area, AreasFile, Spot } from './schema';
import { demo } from './demo-flags';

/** Warstwa Places: pliki data/areas/NN-region.json wczytywane automatycznie (docs/PLAN-MIEJSCA.md). */
const files = import.meta.glob<AreasFile>('../data/areas/*.json', { eager: true, import: 'default' });

/** Okolica z kodem regionu z nagłówka pliku. */
export type AreaEntry = Area & { region: string };

export const areas: AreaEntry[] = Object.values(files).flatMap((f) => f.areas.map((a) => ({ ...a, region: f.region })));

/** Okolice na mapie i w wyszukiwarce: live zawsze, draft tylko z flagą ?demo=areas. */
export const visibleAreas = () => areas.filter((a) => a.status === 'live' || demo('areas'));

/** Okolica po id, także w stanie draft (link z posta zawsze się otwiera). */
export const areaById = (id: string) => areas.find((a) => a.id === id);

/** Miejsce po id razem z okolicą, do której należy. */
export function spotById(id: string): { area: AreaEntry; spot: Spot } | undefined {
  for (const area of areas) {
    const spot = area.spots.find((s) => s.id === id);
    if (spot) return { area, spot };
  }
}

/** Link „Open in Maps”: wyszukiwanie po współrzędnych, nic z Map Google nie przechowujemy. */
export function spotMapsHref(s: Spot) {
  return `https://www.google.com/maps/search/?api=1&query=${s.coords[1]},${s.coords[0]}`;
}

export const KIND_LABEL: Record<Spot['kind'], string> = { beach: 'Beach', town: 'Town', nature: 'Nature', sight: 'Sight', market: 'Market' };
