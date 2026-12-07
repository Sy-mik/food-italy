// Plansza „A year in the vineyard” (PLAN-WINA, „Następne plansze” pkt 3). Czas liczony w dekadach (1–10, 11–20, 21–koniec
// miesiąca), bo tak podają źródła: 36 dekad w roku, indeks 0 = 1. dekada stycznia. Bez importów z CSS i z danych dań:
// plik czyta też walidator (scripts/check-wines.ts).
// Zasady (sprawdzone 7 grudnia 2026):
// - Fazy krzewu z miesiącami: tylko z it.wikipedia „Vitis vinifera” (sekcje „Ciclo vegetativo” i „Ciclo riproduttivo”).
//   Fazy bez miesiąca w źródle (płacz, dojrzewanie barwne, opadanie liści, spoczynek) są opisane względem innych faz,
//   bez pasa na osi.
// - Prace w winnicy: tylko z kartą fazy, do której źródło je przypina (Regione Abruzzo „La potatura verde del vigneto”,
//   it.wikipedia „Potatura”). Artykuły „Viticoltura” i „Vendemmia” mają baner o braku przypisów, więc z nich nic.
// - Pory zbioru: tylko szczepy, których artykuł it.wikipedia podaje miesiąc albo dekadę; czas należy do szczepu, nie do wina.
//   Bez dat (tylko epoka albo „wcześnie/późno”) albo ze strony rodziny szczepów: na osi ich nie ma.

export const VV_SRC = 'https://it.wikipedia.org/wiki/Vitis_vinifera';
export const ABRUZZO_SRC = 'https://agroambiente.regione.abruzzo.it/sites/default/files/La%20potatura%20verde%20nel%20vigneto_0.pdf';
export const PRUNING_SRC = 'https://it.wikipedia.org/wiki/Potatura';
export const SEASONS_PRODUCT = 'grape-harvest';

/** Indeks dekady: miesiąc 1–12, dekada 1–3. */
export const dec = (month: number, third: 1 | 2 | 3) => (month - 1) * 3 + (third - 1);
export const DECADES = 36;

export interface Job { title: string; text: string; src: string[] }
export interface Phase {
  id: string; title: string; it: string;
  /** Krótka etykieta wiersza na wąskim ekranie. */
  short: string;
  /** Pas na osi (dekady włącznie). Kilka pasów, gdy źródło podaje osobno Północ i Południe. */
  bands: { from: number; to: number; label?: string }[];
  text: string; src: string;
  jobs?: Job[];
}

const SPOLLONATURA: Job = { title: 'Removing suckers', text: 'Shoots from the trunk and the rootstock are taken off. It can start at budbreak; in Abruzzo, on traditional grapes, it can wait until the first ten days of May, to save going over the same vines twice.', src: [ABRUZZO_SRC] };
const SCACCHIATURA: Job = { title: 'Thinning double shoots', text: 'Where a bud gave two shoots, one goes. It is easiest while the shoots are tender, 20 to 40 cm long. Once it is clear how many small bunches there are, a few more crowded or badly placed shoots may go.', src: [ABRUZZO_SRC] };
const LEAVES_EARLY: Job = { title: 'Pulling leaves before flowering', text: 'Taking off the 4 to 6 lowest leaves before flowering gives looser bunches, less prone to grey mould, and berries that cope better with sun later on.', src: [ABRUZZO_SRC] };
const LEAVES_LATE: Job = { title: 'Pulling leaves around the bunch', text: 'Before the bunch closes up, possibly only on the shadier side, so air and sprays reach the grapes. Doing it at veraison is the fallback when there is no time earlier.', src: [ABRUZZO_SRC] };

export const PHASES: Phase[] = [
  { id: 'budbreak', title: 'Budbreak', short: 'Budbreak', it: 'germogliamento',
    bands: [{ from: dec(3, 1), to: dec(5, 1) }],
    text: 'The buds open. From early March in the warmest regions with early grapes, to early May in the north with late grapes. A few weeks before, sap may drip from the pruning cuts: the vine “weeps” (pianto), 2 to 4 weeks before budbreak.',
    src: VV_SRC, jobs: [SPOLLONATURA] },
  { id: 'shoots', title: 'Shoots grow fastest', short: 'Shoots', it: 'accrescimento dei germogli',
    bands: [{ from: dec(5, 1), to: dec(6, 3) }],
    text: 'Shoots grow fastest just before flowering, in May or June depending on the region. They stop growing in length between July and August, depending on water.',
    src: VV_SRC, jobs: [SCACCHIATURA, LEAVES_EARLY] },
  { id: 'flowering', title: 'Flowering', short: 'Flowers', it: 'fioritura',
    bands: [{ from: dec(5, 1), to: dec(6, 1), label: 'South' }, { from: dec(5, 3), to: dec(6, 3), label: 'North, plains' }],
    text: 'Tiny green flowers, easy to miss. In southern Italy from early May to early June; on the northern plains from the last ten days of May to the last ten days of June. In one place, late grapes flower 30 to 35 days after early ones.',
    src: VV_SRC },
  { id: 'fruit-set', title: 'Fruit set', short: 'Fruit set', it: 'allegagione',
    bands: [{ from: dec(5, 3), to: dec(6, 2) }],
    text: 'Flowers that were fertilised become small green berries; the rest drop. Usually from the end of May to mid-June.',
    src: VV_SRC },
  { id: 'green', title: 'Green phase ends', short: 'Green ends', it: 'fase erbacea',
    bands: [{ from: dec(7, 1), to: dec(8, 2) }],
    text: 'Hard green berries grow and stay sour. This green phase ends between the first half of July and the first half of August. Then comes veraison (invaiatura): the berries soften, lose their green and gather sugar; red grapes take their colour.',
    src: VV_SRC, jobs: [LEAVES_LATE] },
  { id: 'wood', title: 'Shoots turn to wood', short: 'Wood', it: 'agostamento',
    bands: [{ from: dec(8, 1), to: dec(8, 3) }],
    text: 'The green shoots harden into brown canes, usually in August: the Italian name comes from agosto. The buds on these canes will give next year’s shoots and bunches.',
    src: VV_SRC },
];

/** Opis „spoczynku”: pokazywany, gdy żadna faza nie trwa, a nie trwa też zbiór (listopad–luty). Źródło nie podaje miesięcy. */
export const REST = {
  title: 'Winter rest', it: 'riposo vegetativo',
  text: 'The vine drops its leaves in autumn, once they lose their chlorophyll, and rests through the cold season.',
  src: VV_SRC,
  /** Pokazywane w rysunku płaczu (koniec lutego); źródło podaje tylko „2–4 tygodnie przed pąkowaniem”. */
  weep: 'Near the end of the rest the vine may “weep” (pianto): sap drips from the pruning cuts, 2 to 4 weeks before budbreak.',
  job: { title: 'Winter pruning', text: 'Dry or winter pruning is done during the rest, shortly before growth starts again. It decides how many buds the vine keeps: this year’s shoots and bunches grow from buds that formed last year.', src: [PRUNING_SRC, ABRUZZO_SRC] } as Job,
};

/** Epoki dojrzewania (it.wikipedia „Vitis vinifera”). */
export const EPOCHS = {
  text: 'Grapes are sorted into very early, early, and 1st, 2nd and 3rd epoch, by how much sooner or later they ripen than a reference grape. The 1st epoch is when the reference ripens.',
  refWhite: 'Trebbiano toscano, Pinot bianco', refRed: 'Barbera, Merlot, Sangiovese',
  src: VV_SRC,
};

export interface GrapeTime {
  grape: string;
  /** Zbiór (dekady włącznie). `soft`: wcześniejszy, warunkowy zbiór z tego samego źródła (rysowany przerywaną linią). */
  from: number; to: number;
  soft?: { from: number; to: number; note: string };
  /** Źródło podaje tylko szeroki przedział (np. „wrzesień–październik”): pas przerywany, bez „picked now”. */
  broad?: boolean;
  /** Jak podaje źródło, po angielsku. */
  says: string;
  /** Dojrzewanie barwne, gdy źródło je podaje. */
  veraison?: { at: number; says: string };
  src: string;
}

const W = (t: string) => `https://it.wikipedia.org/wiki/${t}`;
export const GRAPE_TIMES: GrapeTime[] = [
  { grape: 'chardonnay', from: dec(9, 1), to: dec(9, 1), says: 'fairly early: the first ten days of September',
    soft: { from: dec(8, 1), to: dec(8, 3), note: 'even in August in some hill areas, for traditional-method sparkling wine such as Franciacorta' }, src: W('Chardonnay') },
  { grape: 'ansonica', from: dec(9, 1), to: dec(9, 2), says: 'early: around the first fifteen days of September', src: W('Ansonica') },
  { grape: 'dolcetto', from: dec(9, 2), to: dec(9, 3), says: 'medium-early: the second half of September', src: W('Dolcetto_(vitigno)') },
  { grape: 'schiava', from: dec(9, 3), to: dec(9, 3), says: 'picked at the end of September', src: W('Schiava_(vitigno)') },
  { grape: 'grechetto-gentile', from: dec(9, 3), to: dec(9, 3), says: 'end of September (the Grechetto di Todi, or Pignoletto, clone)', src: W('Grechetto') },
  { grape: 'grechetto', from: dec(9, 3), to: dec(10, 1), says: 'end of September to early October (the Grechetto di Orvieto clone)', src: W('Grechetto') },
  { grape: 'fiano', from: dec(9, 1), to: dec(10, 3), broad: true, says: 'ripens between September and October', src: W('Fiano_(vitigno)') },
  { grape: 'corvina', from: dec(9, 3), to: dec(10, 1), says: 'medium-late: end of September to early October', src: W('Corvina_(vitigno)') },
  { grape: 'negroamaro', from: dec(9, 3), to: dec(10, 1), says: 'medium: end of September to early October', src: W('Negroamaro') },
  { grape: 'montepulciano', from: dec(10, 1), to: dec(10, 2), says: 'late: usually the first weeks of October', src: W('Montepulciano_(vitigno)') },
  { grape: 'cabernet-sauvignon', from: dec(10, 1), to: dec(10, 2), says: 'medium-late: the first half of October', src: W('Cabernet_sauvignon') },
  { grape: 'garganega', from: dec(10, 1), to: dec(10, 3), says: 'a long season: it ripens in October', src: W('Garganega') },
  { grape: 'greco', from: dec(10, 1), to: dec(10, 3), says: 'late: generally in October', src: W('Greco_(vitigno)') },
  { grape: 'aglianico', from: dec(10, 1), to: dec(10, 3), says: 'medium or late: October', src: W('Aglianico') },
  { grape: 'sangiovese', from: dec(10, 2), to: dec(10, 3), says: 'today often mid to late October',
    soft: { from: dec(10, 1), to: dec(10, 1), note: 'traditionally, picking began after 29 September' }, src: W('Sangiovese') },
  { grape: 'nebbiolo', from: dec(10, 2), to: dec(10, 3), says: 'the second to third ten days of October',
    veraison: { at: dec(8, 2), says: 'veraison in the second ten days of August' }, src: W('Nebbiolo') },
  { grape: 'nerello-mascalese', from: dec(10, 1), to: dec(10, 2), says: 'very late: between the second and third week of October', src: W('Nerello_mascalese') },
];

/** Szczep jest główny w winie, gdy nie ma przy nim dopisku „max.” (jak w trasach i rodzinach szczepów). */
export const isMain = (note?: string) => !note || !/^max/i.test(note.trim());
