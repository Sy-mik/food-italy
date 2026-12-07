import type { CuisineFile } from './schema';

/** Profil kuchni regionu (docs/PLAN-PROFIL.md): pliki data/cuisine/NN-region.json wczytywane automatycznie. */
const files = import.meta.glob<CuisineFile>('../data/cuisine/*.json', { eager: true, import: 'default' });

const byRegion = new Map(Object.values(files).map((f) => [f.region, f]));

/** Profil kuchni regionu po kodzie ISTAT („03”), undefined, gdy jeszcze go nie ma. */
export const cuisineOf = (region: string | undefined) => (region ? byRegion.get(region) : undefined);
