// „Go deeper” w karcie wina: wina z suszonych (w całości lub częściowo) winogron (data.ts).
import { DRIED, PARTLY } from './data';

export const MEMBERS: string[] = [...DRIED, ...PARTLY.map((p) => p.id)];
