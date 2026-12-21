import type { City } from '../engine';
import type { CapitalId } from '../members';
import { MILANO } from './milano';
import { NAPOLI } from './napoli';
import { FIRENZE } from './firenze';
import { TORINO } from './torino';
import { BOLOGNA } from './bologna';
import { GENOVA } from './genova';
import { ROMA } from './roma';
import { VENEZIA } from './venezia';
import { PALERMO } from './palermo';
import { CATANZARO } from './catanzaro';
import { BARI } from './bari';
import { MATERA } from './matera';
import { CAGLIARI } from './cagliari';
import { CAMPOBASSO } from './campobasso';
import { LAQUILA } from './laquila';
import { PERUGIA } from './perugia';
import { AOSTA } from './aosta';
import { TRENTO } from './trento';
import { TRIESTE } from './trieste';
import { ANCONA } from './ancona';

/** Wszystkie zbudowane stolice. Nowe miasto: plik obok, wpis tutaj i w ../members.ts. */
export const CITIES: Record<CapitalId, City> = { milano: MILANO, napoli: NAPOLI, firenze: FIRENZE, torino: TORINO, bologna: BOLOGNA, genova: GENOVA, roma: ROMA, venezia: VENEZIA, palermo: PALERMO, catanzaro: CATANZARO, bari: BARI, matera: MATERA, cagliari: CAGLIARI, campobasso: CAMPOBASSO, laquila: LAQUILA, perugia: PERUGIA, aosta: AOSTA, trento: TRENTO, trieste: TRIESTE, ancona: ANCONA };
