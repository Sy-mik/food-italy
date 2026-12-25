// Duża karta miejsca nad mapą kraju w fokusie regionu (B-137, D-054): naklejka miejsca albo wiersz listy miejsc w panelu
// fokusu otwiera samą kartę z planszy stolicy (regions/flat/card.ts: scena, fakty, dania, paszport, ← →), bez planszy;
// fokus i kamera zostają pod spodem. Moduł i jego dane wczytuje main.ts leniwie (import()), dopiero w fokusie: mapa
// z papieru regionu w wersji planszy (regiony z własnymi scenami i znacznikami mają je w pliku regions/flat/<region>-board.ts;
// reszta to ta sama mapa co spód płynnego przybliżania) i tagi planszy stolicy (nazwy, opisy, dania)
// z pliku samego miasta (cities/<miasto>.ts), bez kawałka wszystkich miast. Wpis w historii i adres karty prowadzi
// main.ts (FocusCardOps), bo zna router i fokus.
import type { TagInfo } from '../explainers/capitals/engine';
import type { FlatRegion } from '../explainers/capitals/regions/flat/region';
import { stillVig } from '../panel';
import { DIORAMA } from '../demo-flags';
import { REGION_CAPITALS } from '../region-capitals';
import { PLOT_WHERE } from '../explainers/capitals/plot-geo';
import { createFlatCard, type FlatCard } from '../explainers/capitals/regions/flat/card';

/** Mapa z papieru planszy i tagi stolicy dla regionów z fokusem (SEAMLESS_REGIONS w main.ts). */
const CARD_DATA: Record<string, () => Promise<[FlatRegion, TagInfo[]]>> = {
  '20': () => Promise.all([import('../explainers/capitals/regions/flat/sardegna-board').then((m) => m.SARDEGNA_FLAT), import('../explainers/capitals/cities/cagliari').then((m) => m.CAGLIARI.tags)]),
  '18': () => Promise.all([import('../explainers/capitals/regions/flat/calabria-board').then((m) => m.CALABRIA), import('../explainers/capitals/cities/catanzaro').then((m) => m.CATANZARO.tags)]),
  '17': () => Promise.all([import('../explainers/capitals/regions/flat/basilicata-board').then((m) => m.REGION), import('../explainers/capitals/cities/matera').then((m) => m.MATERA.tags)]),
  '16': () => Promise.all([import('../explainers/capitals/regions/flat/puglia-board').then((m) => m.REGION), import('../explainers/capitals/cities/bari').then((m) => m.BARI.tags)]),
  '15': () => Promise.all([import('../explainers/capitals/regions/flat/campania-board').then((m) => m.REGION), import('../explainers/capitals/cities/napoli').then((m) => m.NAPOLI.tags)]),
  '14': () => Promise.all([import('../explainers/capitals/regions/flat/molise-board').then((m) => m.REGION), import('../explainers/capitals/cities/campobasso').then((m) => m.CAMPOBASSO.tags)]),
  '12': () => Promise.all([import('../explainers/capitals/regions/flat/lazio-board').then((m) => m.REGION), import('../explainers/capitals/cities/roma').then((m) => m.ROMA.tags)]),
  '13': () => Promise.all([import('../explainers/capitals/regions/flat/abruzzo-board').then((m) => m.REGION), import('../explainers/capitals/cities/laquila').then((m) => m.LAQUILA.tags)]),
  '10': () => Promise.all([import('../explainers/capitals/regions/flat/umbria-board').then((m) => m.REGION), import('../explainers/capitals/cities/perugia').then((m) => m.PERUGIA.tags)]),
  '09': () => Promise.all([import('../explainers/capitals/regions/flat/toscana-board').then((m) => m.REGION), import('../explainers/capitals/cities/firenze').then((m) => m.FIRENZE.tags)]),
  '07': () => Promise.all([import('../explainers/capitals/regions/flat/liguria-board').then((m) => m.REGION), import('../explainers/capitals/cities/genova').then((m) => m.GENOVA.tags)]),
  '01': () => Promise.all([import('../explainers/capitals/regions/flat/piemonte-board').then((m) => m.REGION), import('../explainers/capitals/cities/torino').then((m) => m.TORINO.tags)]),
  '03': () => Promise.all([import('../explainers/capitals/regions/flat/lombardia-board').then((m) => m.REGION), import('../explainers/capitals/cities/milano').then((m) => m.MILANO.tags)]),
  '08': () => Promise.all([import('../explainers/capitals/regions/flat/emilia-board').then((m) => m.REGION), import('../explainers/capitals/cities/bologna').then((m) => m.BOLOGNA.tags)]),
  '05': () => Promise.all([import('../explainers/capitals/regions/flat/veneto-board').then((m) => m.REGION), import('../explainers/capitals/cities/venezia').then((m) => m.VENEZIA.tags)]),
  '02': () => Promise.all([import('../explainers/capitals/regions/flat/aosta-board').then((m) => m.REGION), import('../explainers/capitals/cities/aosta').then((m) => m.AOSTA.tags)]),
  '04': () => Promise.all([import('../explainers/capitals/regions/flat/trentino-board').then((m) => m.REGION), import('../explainers/capitals/cities/trento').then((m) => m.TRENTO.tags)]),
  '06': () => Promise.all([import('../explainers/capitals/regions/flat/friuli-board').then((m) => m.REGION), import('../explainers/capitals/cities/trieste').then((m) => m.TRIESTE.tags)]),
  '11': () => Promise.all([import('../explainers/capitals/regions/flat/marche-board').then((m) => m.REGION), import('../explainers/capitals/cities/ancona').then((m) => m.ANCONA.tags)]),
  '19': () => Promise.all([import('../explainers/capitals/regions/flat/sicilia-board').then((m) => m.REGION), import('../explainers/capitals/cities/palermo').then((m) => m.PALERMO.tags)]),
};

/** Co karta mówi gospodarzowi w main.ts: wpis w historii i jego adres, danie z karty. */
export interface FocusCardOps {
  /** karta otwarta: wpis karty w historii (nowy albo przejęty po przeładowaniu i „dalej”) */
  opened(id: string): void;
  /** przejście strzałkami do innego miejsca: ten sam wpis, nowy adres */
  paged(id: string): void;
  /** zamknięcie przez użytkownika: true, gdy gospodarz zdejmuje wpis karty i sam wywoła `then` */
  userClose(then?: () => void): boolean;
  hasEntry(): boolean;
  /** danie z karty (po zdjęciu wpisu karty) */
  openDish(id: string): void;
  /** telefon: karta na cały ekran, z gestami palca jak w pasku kart planszy */
  phone(): boolean;
}

interface Loaded { R: FlatRegion; TAGS: (TagInfo | null)[]; card: FlatCard }
const loaded = new Map<string, Promise<Loaded | null>>();
let ops: FocusCardOps | null = null;
/** karta ostatnio otwarta (najwyżej jedna naraz) */
let cur: Loaded | null = null;

function load(code: string): Promise<Loaded | null> {
  let p = loaded.get(code);
  if (!p) {
    p = (CARD_DATA[code]?.() ?? Promise.resolve(null)).then(async (d) => {
      if (!d) return null;
      const R = DIORAMA ? await (await import('../explainers/capitals/regions/flat/dio-vigs')).withDio(d[0]) : d[0], tags = d[1], TAGS: (TagInfo | null)[] = [null, ...tags];
      const card = createFlatCard(R, TAGS, {
        // nad całą stroną (także nad panelem i kartą od dołu na telefonie): fm-card-over w flat.css
        place: () => ({ parent: document.body, phone: !!ops?.phone(), cls: 'fm-card-over' }),
        opened: (tag) => ops?.opened(TAGS[tag]!.id),
        userClose: (then) => !!ops?.userClose(then),
        hasEntry: () => !!ops?.hasEntry(),
      });
      return { R, TAGS, card };
    }, (e) => { console.warn('focus-card: place card failed to load for region', code, e); loaded.delete(code); return null; });
    loaded.set(code, p);
  }
  return p;
}

/** Wczytanie danych karty z wyprzedzeniem (wejście w fokus), żeby pierwsze kliknięcie nie czekało na sieć. */
export function prefetch(code: string) { void load(code); }

/** Miejsca z listy w panelu fokusu (`ids`: naklejki regionu, seamless.places) z nazwą karty, drugą częścią nazwy tagu
 *  („tomatoes on the volcano”) i daniami; miejsca bez karty pomija. `map`: nazwa i winieta z mapy, a dla miejsca w stolicy
 *  (`in`) nazwa i winieta stolicy (placeGroupsHtml w panel.ts). */
export async function placeRows(code: string, ids: string[]) {
  const l = await load(code);
  if (!l) return [];
  const { R } = l, vigs = { ...R.vig, ...R.dio?.vig };
  return ids.flatMap((id) => {
    const t = l.TAGS.find((x) => x?.id === id);
    if (!t || !l.R.spots[id]) return [];
    const [name, ...rest] = t.name.split(' · ');
    const s = R.spots[id], map = s.stamp ? { in: true, name: REGION_CAPITALS[code].name, vig: vigs[R.cityVig] } : { in: false, name: s.name ?? name, vig: vigs[s.vig ?? R.cityVig] };
    return [{ id, name, about: rest.join(' · ') || undefined, dishes: t.dishes ?? [], glyph: s.glyph, map }];
  });
}

export { dishBody, dropDishCard, showDishCard } from './dish-card';
export interface DishPlaceRow { id: string; name: string; town?: string; vig: string; at?: [number, number] }
/** Miejsca regionu, przy których stoi danie: nazwa, winieta i punkt; miejsce w stolicy ma jej winietę i punkt (`town`). */
export async function dishPlaces(code: string, dish: string): Promise<DishPlaceRow[]> {
  const l = await load(code);
  if (!l) return [];
  const where = PLOT_WHERE[l.R.city] ?? {}, rows = await placeRows(code, l.TAGS.flatMap((t) => (t && t.chip !== false && t.dishes?.includes(dish) ? [t.id] : [])));
  return rows.map(({ id, name, map }) => {
    const s = l.R.spots[id], at = map.in ? REGION_CAPITALS[code].coords : s.at ?? where[id] ?? where[s.near ?? ''];
    return { id, name: map.in ? name : map.name, town: map.in ? map.name : undefined, vig: stillVig(map.vig), at: at as [number, number] | undefined };
  });
}

/** Czy miejsce `id` regionu `code` ma dużą kartę (adres z miejscem: inaczej np. danie miasta, które otwiera planszę). */
export async function hasPlace(code: string, id: string) {
  const l = await load(code);
  return !!l && !!l.R.spots[id] && l.TAGS.some((x) => x?.id === id);
}

/** Karta miejsca `id` regionu `code`; false, gdy takiej karty nie ma (miejsce bez tagu planszy). */
export async function openPlace(code: string, id: string, o: FocusCardOps): Promise<boolean> {
  const l = await load(code);
  const tag = l ? l.TAGS.findIndex((x) => x?.id === id) : -1;
  if (!l || tag < 1 || !l.R.spots[id]) return false;
  if (cur && cur !== l) cur.card.drop();
  ops = o; cur = l;
  const go = (t: number) => { const nid = l.TAGS[t]?.id; if (!nid) return; l.card.open(t, o.openDish, go); o.paged(nid); };
  l.card.open(tag, o.openDish, go);
  return true;
}

/** Zdjęcie karty z ekranu bez historii („wstecz”, wyjście z fokusu, inny wybór). */
export function closePlace() { cur?.card.drop(); }

/** Książka stolicy regionu `code` (city-book.ts, B-237); false, gdy nie ma z czego jej złożyć. */
export async function openCapital(code: string) {
  const [l, m] = await Promise.all([load(code), import('./city-book')]);
  return !!l && m.openCityBook(l.R, l.TAGS);
}

/** Karta jest na ekranie. */
export function isOpen() { return !!cur?.card.isOpen(); }
