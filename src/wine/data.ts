// Wina i szczepy: pliki data/wines/NN-region.json i data/grapes.json wczytywane automatycznie (docs/PLAN-WINA.md, krok 2).
import type { Grape, Wine, WineFile } from './schema';
import grapesFile from '../../data/grapes.json';

const files = import.meta.glob<WineFile>('../../data/wines/*.json', { eager: true, import: 'default' });

export interface WineEntry extends Wine {
  /** Kod ISTAT regionu głównego (z pliku). */
  region: string;
}

export const wines: WineEntry[] = Object.values(files).flatMap((f) => f.wines.map((w) => ({ ...w, region: f.region })));
export const grapes = new Map<string, Grape>((grapesFile.grapes as Grape[]).map((g) => [g.id, g]));

/** Wina regionu, także te, które mają go w `alsoIn`. */
export const winesByRegion = (code: string) => wines.filter((w) => w.region === code || w.alsoIn?.includes(code));
