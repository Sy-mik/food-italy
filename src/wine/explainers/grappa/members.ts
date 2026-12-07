// „Go deeper” w karcie napoju: każda grappa z mapy (rodzaj `grappa` w data/spirits).
import { spirits } from '../../data';

export const MEMBERS: string[] = spirits.filter((s) => s.kind === 'grappa').map((s) => s.id);
