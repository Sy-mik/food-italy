// Wartości odżywcze produktów sezonowych z tabel CREA (moduł Seasons, krok S5): node scripts/fetch-crea.mjs
// Pobiera stronę każdej pozycji z alimentinutrizione.it i zapisuje data/nutrition.json (na 100 g części jadalnej).
// Warunki CREA: dane wolno używać w każdym celu, z podaniem źródła (stopka strony i strona tabel, odczyt 2026-12-06).
// Bierzemy wyłącznie pola ze schematu; brak wartości na stronie = brak pola (nigdy 0). „tr” (ślad) = 0.
// Produkty bez własnej pozycji w CREA nie dostają wartości ani zamiennika (np. cavolo nero ≠ kapusta włoska).
import { writeFile } from 'node:fs/promises';

/** produkt → kod CREA. `exact`: ta sama żywność (odmiana/IGP albo ten sam zwykły produkt); `generic`: produkt to konkretna odmiana lub pochodzenie, CREA podaje zwykły produkt. */
const MAP = {
  'black-truffle': ['006200', 'exact'],   // Tuber melanosporum, jak tartufo nero pregiato z Norcii
  chestnuts: ['008520', 'exact'],         // surowe; pieczone (008521) to inna pozycja
  porcini: ['006030', 'exact'],           // Boletus edulis, surowe
  'new-oil': ['009210', 'generic'],       // oliwa extra vergine, nie osobno świeżo tłoczona
  radicchio: ['005442', 'exact'],         // Radicchio rosso di Treviso IGP tardivo
  'cime-di-rapa': ['005090', 'exact'],    // Brassica rapa var. esculenta, broccoletti di rapa
  artichoke: ['005131', 'exact'],         // Carciofo Romanesco IGP
  fave: ['004400', 'exact'],
  peas: ['004700', 'exact'],
  cherries: ['007710', 'generic'],        // czereśnie, nie osobno z Vignoli
  onion: ['005300', 'generic'],           // cebula, nie osobno czerwona z Tropei
  tomato: ['006620', 'exact'],            // San Marzano, świeże
  aubergine: ['005500', 'exact'],
  chilli: ['006830', 'exact'],            // świeże ostre papryczki
  pistachio: ['008605', 'exact'],         // Pistacchio di Bronte DOP
  'prickly-pear': ['007080', 'generic'],  // opuncja, nie osobno z Etny
  pumpkin: ['005720', 'exact'],           // Cucurbita maxima
  'blood-orange': ['008004', 'exact'],    // arance rosse (96 próbek); Tarocco 008007 i Moro 008005 to odmiany
  'ciaculli-mandarin': ['008060', 'generic'], // mandaryny, nie osobno tardivo di Ciaculli
  'siracusa-lemon': ['008030', 'generic'],    // cytryny, nie osobno femminello z Syrakuz
};
// Bez pozycji w CREA: white-truffle, saffron, grape-harvest, cavolo-nero, puntarelle, swordfish, moeche, bergamot,
// asparagus (CREA ma „szparagi uprawne”, bez rozróżnienia białe/zielone, a białe z Bassano mają inne witaminy).

/** Sery i wędliny z mapy dań (klucz `dish:<id>`). Tylko pozycje, w których CREA podaje tę samą denominację.
 *  Bez wartości: pecorino toscano i fiore sardo (CREA ma ogólne „pecorino”), trzy caciocavallo (ogólne „caciocavallo”),
 *  lardo di Colonnata i di Arnad (191010 to smalec do smarowania, nie dojrzewający lardo) i reszta bez pozycji. */
const DISH_MAP = {
  fontina: ['162020', 'exact'],
  gorgonzola: ['162400', 'exact'],
  'mozzarella-di-bufala': ['164811', 'exact'], // Mozzarella di bufala campana DOP
  'parmigiano-reggiano': ['166000', 'exact'],
  'pecorino-romano': ['166060', 'exact'],
  'bresaola-valtellina': ['110020', 'exact'],
  'mortadella-bologna': ['110200', 'exact'],
  'prosciutto-di-parma': ['110510', 'exact'],
  'prosciutto-san-daniele': ['110520', 'exact'],
  'speck-alto-adige': ['110800', 'exact'],
  'soppressata-di-calabria': ['110740', 'exact'],
};

/** Notatki o tym, jak wartości zmieniają się z porą roku (pole `seasonalNote`). Tylko z podlinkowanym, przeczytanym badaniem
 *  (abstrakty przez Europe PMC i DOAJ, 2026-12-07). Pomarańcza czerwona pominięta: Habibi i in. 2020 mierzyli przechowywanie
 *  w chłodni, nie porę roku, a abstrakt nie mówi jasno, w którą stronę zmienia się witamina C. */
const NOTES = {
  'produce:radicchio': {
    text: 'Forcing in running water, which gives the late radicchio its white ribs and mild taste, also lowers its vitamin C and phenols: a study in Veneto measured both falling over 20 days of forcing (Nicoletto and Pimpini, 2010). The authors still call the forced radicchio a healthy vegetable.',
    sources: ['https://doi.org/10.4081/ija.2010.43'],
  },
  'produce:new-oil': {
    text: 'The main phenols behind the bitterness and peppery bite of new oil (secoiridoids) break down during storage: in an 18-month study of four virgin olive oils they broke down much faster at 25 °C than at 15 °C (Krichene and others, 2015). The table does not list phenols.',
    sources: ['https://doi.org/10.1021/acs.jafc.5b02187'],
  },
};

const FIELDS = { kcal: 'Energia (kcal)', protein_g: 'Proteine (g)', fat_g: 'Lipidi (g)', carbs_g: 'Carboidrati disponibili (g)', fibre_g: 'Fibra totale (g)' };
const MICRO = {
  vitC_mg: 'Vitamina C (mg)', vitA_ug: 'Vitamina A retinolo equivalente (μg)', folate_ug: 'Folati (μg)', vitE_mg: 'Vitamina E (mg)',
  K_mg: 'Potassio (mg)', Ca_mg: 'Calcio (mg)', Fe_mg: 'Ferro (mg)', Mg_mg: 'Magnesio (mg)',
};

const ent = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (m, e) => ent[e] ?? m).replace(/\s+/g, ' ').trim();
function parse(page) {
  const rows = [...page.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
    .map((r) => [...r[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => text(c[1])));
  const info = {}, nut = {};
  for (const r of rows) {
    if (r.length === 2) info[r[0]] = r[1];
    else if (r.length >= 3 && r[0].includes('(') && r[0] !== 'Descrizione Nutriente') {
      const v = r[2].replace(',', '.');
      if (v === 'tr') nut[r[0]] = 0;
      else if (/^-?\d+(\.\d+)?$/.test(v)) nut[r[0]] = Number(v);
    }
  }
  return { info, nut };
}

const items = {};
const jobs = [...Object.entries(MAP).map(([id, v]) => [`produce:${id}`, ...v]), ...Object.entries(DISH_MAP).map(([id, v]) => [`dish:${id}`, ...v])];
for (const [key, code, match] of jobs) {
  const id = key;
  const url = `https://www.alimentinutrizione.it/tabelle-nutrizionali/${code}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`${id}: ${url} → ${res.status}`);
  const { info, nut } = parse(await res.text());
  if (info['Codice Alimento'] !== code) throw new Error(`${id}: strona nie ma kodu ${code}`);
  const o = { per: '100g' };
  for (const [k, label] of Object.entries(FIELDS)) {
    if (nut[label] !== undefined) o[k] = nut[label];
    else if (k !== 'fibre_g') throw new Error(`${id}: brak „${label}” na ${url}`);
  }
  const micro = Object.fromEntries(Object.entries(MICRO).filter(([, l]) => nut[l] !== undefined).map(([k, l]) => [k, nut[l]]));
  if (Object.keys(micro).length) o.micro = micro;
  // Kwasy tłuszczowe: CREA podaje je jako % wszystkich kwasów tłuszczowych (nie gramy, bez współczynnika przeliczenia),
  // więc zapisujemy procenty tak, jak są. Bierzemy wszystkie trzy albo żaden. Suma bywa poniżej 100 (reszta niezidentyfikowana).
  const FA = { sat_pct: 'Acidi grassi Saturi (%)', mono_pct: 'Acidi grassi Monoinsaturi (%)', poly_pct: 'Acidi grassi Polinsaturi (%)' };
  if (Object.values(FA).every((l) => nut[l] !== undefined)) o.fattyAcids = Object.fromEntries(Object.entries(FA).map(([k, l]) => [k, nut[l]]));
  // sód z CREA; w karcie jako sól = sód × 2,5 (rozporządzenie 1169/2011, załącznik I)
  if (nut['Sodio (mg)'] !== undefined) o.sodium_mg = nut['Sodio (mg)'];
  o.source = { db: 'CREA', code, url, name: info['English Name'].replace(/^"\|?|\|?"$/g, '').replace(/""/g, '"') };
  if (info['Nome Scientifico']) o.source.latin = info['Nome Scientifico'];
  o.match = match;
  if (NOTES[key]) o.seasonalNote = NOTES[key];
  items[key] = o;
  console.log(id.padEnd(32), code, o.kcal, 'kcal', Object.keys(micro).join(' '), o.fattyAcids ? 'FA ' + Object.values(o.fattyAcids).join('/') : '');
  await new Promise((r) => setTimeout(r, 1500));
}

const out = {
  source: 'Tabelle di composizione degli alimenti, Aggiornamento 2019. Website a cura di L. Marletta e E. Camilli. CREA Centro di ricerca Alimenti e Nutrizione',
  urls: ['https://www.crea.gov.it/alimenti-e-nutrizione', 'https://www.alimentinutrizione.it'],
  read: '2026-12-07',
  items,
};
const lines = Object.entries(out.items).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
await writeFile('data/nutrition.json', `{\n  "source": ${JSON.stringify(out.source)},\n  "urls": ${JSON.stringify(out.urls)},\n  "read": ${JSON.stringify(out.read)},\n  "items": {\n${lines.join(',\n')}\n  }\n}\n`);
console.log(`data/nutrition.json: ${lines.length} pozycji`);
