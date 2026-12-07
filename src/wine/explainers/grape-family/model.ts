// Rodowody szczepów jako graf (PLAN-WINA krok 10.5). Dane: data/grape-family.json, wyłącznie z katalogu VIVC.
// Rodzeństwa nie zapisujemy: wynika ze wspólnych rodziców. Związku „rodzic albo dziecko” (kin) nie zamieniamy na kierunek.
import familyFile from '../../../../data/grape-family.json';
import type { GrapeFamily } from '../../schema';
import { grapes } from '../../data';

export const FAMILY = familyFile as GrapeFamily;

export interface FamilyNode { id: string; name: string; colour?: 'red' | 'white'; ours: boolean; source?: string }
const outside = new Map(FAMILY.outside.map((o) => [o.id, o]));
export function nodeOf(id: string): FamilyNode {
  const g = grapes.get(id);
  if (g) return { id, name: g.name, colour: g.colour, ours: true };
  const o = outside.get(id);
  return { id, name: o?.name ?? id, colour: o?.colour, ours: false, source: o?.source };
}

const pedigree = new Map(FAMILY.pedigrees.map((p) => [p.child, p]));
export const pedigreeOf = (id: string) => pedigree.get(id);
export const childrenOf = (id: string) => FAMILY.pedigrees.filter((p) => p.parents.includes(id)).map((p) => p.child);
export const mutationOf = (id: string) => FAMILY.mutations.find((m) => m.grape === id);
export const mutantsOf = (id: string) => FAMILY.mutations.filter((m) => m.of === id).map((m) => m.grape);
const other = (l: { a: string; b: string; source: string }[], id: string) =>
  l.filter((k) => k.a === id || k.b === id).map((k) => ({ id: k.a === id ? k.b : k.a, source: k.source }));
export const kinOf = (id: string) => other(FAMILY.kin, id);
export const sameAs = (id: string) => other(FAMILY.same, id);
export const disputedOf = (id: string) => FAMILY.disputed.find((d) => d.grape === id);

/** Rodzeństwo: inne dzieci tych samych rodziców. `full` tylko wtedy, gdy oboje rodzice są znani i wspólni. */
export function siblingsOf(id: string) {
  const p = pedigree.get(id);
  if (!p) return [];
  const out = new Map<string, { id: string; shared: string[]; full: boolean }>();
  for (const parent of p.parents) for (const c of childrenOf(parent)) {
    if (c === id) continue;
    const e = out.get(c) ?? { id: c, shared: [], full: false };
    e.shared.push(parent);
    e.full = p.parents.length === 2 && e.shared.length === 2;
    out.set(c, e);
  }
  return [...out.values()];
}

export const hasFamily = (id: string) =>
  !!(pedigree.get(id) || mutationOf(id) || disputedOf(id) || childrenOf(id).length || mutantsOf(id).length || kinOf(id).length || sameAs(id).length);

/** Szczepy z naszej bazy, które mają choć jednego krewnego w danych, alfabetycznie. */
export const FAMILY_GRAPES = [...grapes.values()].filter((g) => hasFamily(g.id)).sort((a, b) => a.name.localeCompare(b.name));
