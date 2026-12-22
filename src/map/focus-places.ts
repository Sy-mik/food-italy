// Lista miejsc w panelu fokusu regionu bez mapy z papieru (fokus wektorowy, B-153, D-058): miejsca z planszy stolicy
// (tagi z chipem, jak lista „On the board” obok planszy w capitals/index.ts, placesHtml), z pliku samego miasta
// (cities/<miasto>.ts), bez kawałka wszystkich miast (cities). Wczytuje się dopiero w fokusie regionu, a kliknięcie
// wiersza otwiera planszę na tym miejscu (main.ts), bo duża karta miejsca (regions/flat/card.ts) potrzebuje mapy z papieru.
// Regiony z mapą z papieru mają listę z naklejek i dużej karty (focus-card.ts).
import type { TagInfo } from '../explainers/capitals/engine';
import type { CapitalId } from '../explainers/capitals/members';

const TAGS: Record<CapitalId, () => Promise<TagInfo[]>> = {
  milano: () => import('../explainers/capitals/cities/milano').then((m) => m.MILANO.tags),
  napoli: () => import('../explainers/capitals/cities/napoli').then((m) => m.NAPOLI.tags),
  firenze: () => import('../explainers/capitals/cities/firenze').then((m) => m.FIRENZE.tags),
  torino: () => import('../explainers/capitals/cities/torino').then((m) => m.TORINO.tags),
  bologna: () => import('../explainers/capitals/cities/bologna').then((m) => m.BOLOGNA.tags),
  genova: () => import('../explainers/capitals/cities/genova').then((m) => m.GENOVA.tags),
  roma: () => import('../explainers/capitals/cities/roma').then((m) => m.ROMA.tags),
  venezia: () => import('../explainers/capitals/cities/venezia').then((m) => m.VENEZIA.tags),
  palermo: () => import('../explainers/capitals/cities/palermo').then((m) => m.PALERMO.tags),
  catanzaro: () => import('../explainers/capitals/cities/catanzaro').then((m) => m.CATANZARO.tags),
  bari: () => import('../explainers/capitals/cities/bari').then((m) => m.BARI.tags),
  matera: () => import('../explainers/capitals/cities/matera').then((m) => m.MATERA.tags),
  cagliari: () => import('../explainers/capitals/cities/cagliari').then((m) => m.CAGLIARI.tags),
  campobasso: () => import('../explainers/capitals/cities/campobasso').then((m) => m.CAMPOBASSO.tags),
  laquila: () => import('../explainers/capitals/cities/laquila').then((m) => m.LAQUILA.tags),
  perugia: () => import('../explainers/capitals/cities/perugia').then((m) => m.PERUGIA.tags),
  aosta: () => import('../explainers/capitals/cities/aosta').then((m) => m.AOSTA.tags),
  trento: () => import('../explainers/capitals/cities/trento').then((m) => m.TRENTO.tags),
  trieste: () => import('../explainers/capitals/cities/trieste').then((m) => m.TRIESTE.tags),
  ancona: () => import('../explainers/capitals/cities/ancona').then((m) => m.ANCONA.tags),
};

/** Tagi planszy stolicy z pliku samego miasta (też dla naklejek płynnego przybliżania, main.ts loadSeamless). */
export const cityTags = (city: CapitalId) => TAGS[city]();

/** Wiersze listy miejsc (jak placeRows w focus-card.ts): id tagu (adres planszy <miasto>/<id>), nazwa bez drugiej części
 *  („Siena · panforte” → „Siena”, „panforte”) i dania; ukryte miejsca (chip: false) pomija. */
export async function boardPlaces(city: CapitalId) {
  const tags = await TAGS[city]();
  return tags.filter((t) => t.chip !== false).map((t) => {
    const [name, ...rest] = t.name.split(' · ');
    return { id: t.id, name, about: rest.join(' · ') || undefined, dishes: t.dishes ?? [] };
  });
}
