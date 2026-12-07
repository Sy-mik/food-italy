// Plansza „Grappa” (PLAN-NAPOJE, plansze do kroku 10). Skąd są fakty (sprawdzone 7 grudnia 2026):
// - `decree`: karta techniczna oznaczenia „Grappa”, załącznik do dekretu Mipaaf z 28 stycznia 2016 (GU nr 31 z 8 lutego 2016):
//   destylacja, 86%, osady winne, 37,5%, cukier, karmel, starzenie 12 i 18 miesięcy, dopiski na etykiecie;
// - `wiki`: it.wikipedia „Grappa”: trzy rodzaje wytłoczyn, pestki i szypułki, grappa a brandy i acquavite d'uva,
//   „giovane” i „aromatica”, pochodzenie słowa, temperatury podawania;
// - lista oznaczeń: data/spirit-ig-eambrosia.json (rejestr UE). Artykuł wymienia też „Grappa di Marsala”,
//   której w naszej kopii rejestru (stan z pola `retrieved`) nie ma, więc tu jej nie ma.
// Pominięte celowo: frakcje destylacji (głowa, serce, ogon), historia i nazwy destylarni (akapity bez przypisów).
import register from '../../../../data/spirit-ig-eambrosia.json';
import { spirits, type SpiritEntry } from '../../data';

export const SRC = {
  decree: 'https://www.gazzettaufficiale.it/eli/id/2016/02/08/16A00865/sg',
  wiki: 'https://it.wikipedia.org/wiki/Grappa',
  register: register.source,
};

/** Dzień pobrania listy z rejestru, do podpisu pod liczbą nazw. */
export const REGISTER_DATE = new Date(`${register.retrieved}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export type Pomace = 'red' | 'rose' | 'white';
export type Station = 'pomace' | 'vat' | 'still' | 'water' | 'rest' | 'bottle';
export interface Step { station: Station; title: string; text: string[]; skip?: boolean }

const STALKS = 'The stalks have usually been taken out at the winery already: they would make the spirit bitter. For fine grappa the seeds are separated too.';
const STILL: Step = { station: 'still', title: 'Distilling', text: [
  'The solid pomace itself goes into the still (alambicco). It is heated directly with steam, or water is added to the pomace in the still.',
  'A still works in batches (discontinuo) or without stopping (continuo). The alcohol vapour is separated in a column, then cooled until it condenses.',
  'The spirit must come off the still at less than 86% alcohol, and no alcohol from any other source may be added.',
  'Up to 25 kg of liquid wine lees may go in with every 100 kg of pomace.',
] };
const WATER: Step = { station: 'water', title: 'Water, cold and a filter', text: [
  'The spirit straight from the still (a tutto grado) is not ready to drink. It is diluted with water to its final strength: at least 37.5% alcohol.',
  'It is then chilled, filtered, or both, to take out unwanted oily compounds.',
  'Up to 20 g of sugar per litre may be added.',
] };
const REST: Step = { station: 'rest', title: 'Rest, or wood', text: [
  'Young grappa (giovane) waits in vessels that give it nothing, such as glass or steel, and stays clear.',
  'Aged grappa spends at least 12 months in bare wooden casks or vats, under tax supervision. The wood turns it amber.',
  'Only grappa aged 12 months or more may be coloured with caramel.',
] };
const BOTTLE: Step = { station: 'bottle', title: 'Bottle', text: ['The label may say more than “Grappa”: the grape, the wine the pomace came from, the still, the months in wood. Each word has a rule: see below.'] };

export const PATHS: Record<Pomace, { label: string; lead: string; steps: Step[] }> = {
  red: {
    label: 'From red wine', lead: 'Red wine ferments with its skins, so the pomace arrives already fermented.',
    steps: [
      { station: 'pomace', title: 'Fermented pomace', text: ['Pomace (vinacce) is what is left when the wine is drawn off: skins and seeds. This pomace fermented together with the red wine, so it already holds alcohol.', STALKS] },
      { station: 'vat', title: 'No waiting', skip: true, text: ['Nothing to do here: this pomace is already fermented and can go to the still.'] },
      STILL, WATER, REST, BOTTLE,
    ],
  },
  rose: {
    label: 'From rosé or sweet wine', lead: 'These skins left the juice early, so the pomace is only half fermented.',
    steps: [
      { station: 'pomace', title: 'Half-fermented pomace', text: ['Pomace from rosé (semi-vergine) stayed in the fermenting juice for a short time, so it holds some alcohol. Pomace from sweet wines is the same: their fermentation is stopped to keep the sugar.', STALKS] },
      { station: 'vat', title: 'Fermenting', text: ['The pomace goes on fermenting before it is distilled. The rules allow fermented or half-fermented pomace in the still.'] },
      STILL, WATER, REST, BOTTLE,
    ],
  },
  white: {
    label: 'From white wine', lead: 'White wine ferments without its skins, so this pomace has sugar but no alcohol yet.',
    steps: [
      { station: 'pomace', title: 'Virgin pomace', text: ['For white wine the juice is drained off the skins before it ferments. This pomace (vinacce vergini) has not fermented at all.', STALKS] },
      { station: 'vat', title: 'Fermenting', text: ['Virgin pomace has to ferment before it is distilled: there is no alcohol in it yet.'] },
      STILL, WATER, REST, BOTTLE,
    ],
  },
};

/** Co trafia do alembiku i jak nazywa się destylat (it.wikipedia, wstęp). */
export const SPIRITS_COMPARED = [
  { from: 'Pomace', it: 'vinacce', what: 'The skins and seeds left after winemaking', name: 'Grappa', on: true },
  { from: 'Grape must', it: 'mosto', what: 'The juice of the grapes', name: 'Acquavite d’uva' },
  { from: 'Wine', it: 'vino', what: 'The finished wine', name: 'Brandy, once aged in wood' },
];

export const MAX_MONTHS = 36;
/** Słowa o starzeniu, które wolno umieścić na etykiecie, według miesięcy w drewnie (karta techniczna, lit. g). */
export const AGEING: { from: number; to: number; word: string; label: string; note: string; wiki?: boolean }[] = [
  { from: 0, to: 0, word: 'Giovane', wiki: true, label: 'No wood: young grappa, clear', note: 'Kept in glass or steel until it is sold.' },
  { from: 1, to: 11, word: 'No ageing word', label: 'Under 12 months in wood', note: 'Too short to be called vecchia, invecchiata, riserva or stravecchia.' },
  { from: 12, to: 17, word: 'Vecchia or invecchiata', label: '12 months or more', note: 'To name the cask (barrique, caratello, tonneau) it must have spent at least 6 months in that kind of cask.' },
  { from: 18, to: MAX_MONTHS, word: 'Riserva or stravecchia', label: '18 months or more', note: 'To name the cask (barrique, caratello, tonneau) it must have spent at least 9 months in that kind of cask.' },
];

/** Dopiski do słowa „Grappa” (karta techniczna, lit. g); dwa ostatnie z it.wikipedia. */
export const LABEL_WORDS: { word: string; text: string; wiki?: boolean }[] = [
  { word: 'One grape', text: 'A grape may be named if the pomace came from wine made of it. Up to 15% by weight of other grapes is tolerated.' },
  { word: 'Two grapes', text: 'No more than two, heaviest first, and the pomace must come entirely from them. A grape under 15% may not be named.' },
  { word: 'A wine’s name', text: 'Allowed if the pomace came from grapes used for that DOC, DOCG or IGT wine. The letters DOC, DOCG and IGT themselves may not appear.' },
  { word: 'The still', text: 'The label may say whether the still worked in batches or continuously, and what kind of still it was.' },
  { word: 'Herbs or fruit', text: 'Aromatic plants and fruit are the only flavourings allowed, and they must be named in the sales name.' },
  { word: 'Months or years', text: 'The length of ageing may be given, in months or in years and months.' },
  { word: 'Aromatica', text: 'Made from aromatic grapes such as Brachetto, Malvasia, Moscato and Traminer aromatico.', wiki: true },
  { word: 'Giovane', text: 'Kept in glass, steel or another inert vessel until sale. A grappa can be both giovane and aromatica.', wiki: true },
];

/** Podawanie (it.wikipedia, sekcja „Degustazione”). */
export const SERVING = [
  { kind: 'Young', temp: '8 to 10 °C' },
  { kind: 'Medium-aged', temp: 'about 15 °C' },
  { kind: 'Long-aged', temp: 'about 18 °C' },
];

export interface GrappaIg { id: string; names: string[]; url: string; region: string | null; provinces?: string[]; drink?: SpiritEntry }
/** Oznaczenia z rejestru, których chroniona nazwa zawiera „Grappa”; napój z mapy dopasowany po adresie oznaczenia w źródłach. */
export const IGS: GrappaIg[] = (register.ig as { id: string; url: string; names: string[]; regions: string[] | null }[])
  .filter((g) => g.names.some((n) => /\bgrappa\b/i.test(n)))
  .map((g) => {
    const drink = spirits.find((s) => s.sources.includes(g.url));
    return { id: g.id, names: g.names, url: g.url, region: g.regions?.[0] ?? null, provinces: drink?.provinces, drink };
  })
  .sort((a, b) => Number(!!a.region) - Number(!!b.region) || (a.region ?? '').localeCompare(b.region ?? '') || Number(!a.drink) - Number(!b.drink) || a.names[0].localeCompare(b.names[0]));
