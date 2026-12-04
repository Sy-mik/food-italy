import type { City } from '../engine';
import type { CapitalId } from '../members';
import { MILANO } from './milano';
import { NAPOLI } from './napoli';
import { FIRENZE } from './firenze';

/** Wszystkie zbudowane stolice. Nowe miasto: plik obok, wpis tutaj i w ../members.ts. */
export const CITIES: Record<CapitalId, City> = { milano: MILANO, napoli: NAPOLI, firenze: FIRENZE };
