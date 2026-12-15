import type { Place, PlacesFile } from './schema';

/** „Gdzie zjeść”: pliki data/places/NN-region.json wczytywane automatycznie (docs/PLAN-ROZWOJU.md, sekcja 2). */
const files = import.meta.glob<PlacesFile>('../data/places/*.json', { eager: true, import: 'default' });

export const places: Place[] = Object.values(files).flatMap((f) => f.places);

/** Regiony z lokalami, w kolejności plików: kod ISTAT, krótka nazwa z nazwy pliku (do adresu planera #plan/liguria:2,
 *  docs/PLAN-PLANER.md) i otwarte lokale w kolejności z pliku. Nowy plik w data/places to od razu nowy region w planerze. */
export const placeRegions: { code: string; slug: string; places: Place[] }[] = Object.entries(files)
  .map(([path, f]) => ({ code: f.region, slug: path.split('/').pop()!.replace(/^\d+-|\.json$/g, ''), places: f.places.filter((p) => p.status === 'open') }))
  .filter((r) => r.places.length)
  .sort((a, b) => a.code.localeCompare(b.code));

/** Otwarte miejsca dla dania, z notatką do tego dania. */
export function placesFor(dishId: string): { place: Place; note?: string }[] {
  const out: { place: Place; note?: string }[] = [];
  for (const place of places) {
    if (place.status !== 'open') continue;
    const hit = place.dishes.find((x) => x.dish === dishId);
    if (hit) out.push({ place, note: hit.note });
  }
  return out;
}

/** Link „Open in Maps”: wyszukiwanie po nazwie i adresie, nic z Map Google nie przechowujemy. */
export function mapsHref(p: Place) {
  const q = [p.name, p.address, p.comune].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
