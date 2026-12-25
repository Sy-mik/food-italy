// Treść map z papieru dla czterech regionów bez planszy stolicy (B-125, docs/PLAN-MAPY-PAPIER.md § 7b):
// Dolina Aosty, Trydent-Górna Adyga, Friuli-Wenecja Julijska i Marche. Plik zbiera miejsca w kształcie tagów planszy
// (TagInfo z engine.ts) z punktami [długość, szerokość]. Od B-126 (Marche od B-127) importują go cities/aosta.ts, trento.ts,
// trieste.ts i ancona.ts (tagi bez zmian, wejście sposobem 1: wpis miasta bez planszy) oraz regions/flat/aosta.ts,
// trentino.ts, friuli.ts i marche.ts (punkty jako `at` w FlatSpot, winiety narysowane według `draw`).
//
// STATUS: propozycja, czeka na akceptację Szymona. Przed rysowaniem Szymon akceptuje motywy i miejsca (lista niżej).
//
// DO AKCEPTACJI
// 1. Motywy (PLAN-ROZWOJU § 21, zasada 3: jeden motyw na region, bez powtórzeń):
//    - Dolina Aosty: alpejskie hale z fontiną, lardo z Arnad, mocetta (z § 21).
//    - Trydent-Górna Adyga (propozycja): tyrolskie doliny pod Dolomitami: speck, canederli i Schüttelbrot.
//    - Friuli-Wenecja Julijska (propozycja): kraina szynek: San Daniele na wzgórzu, wędzone Sauris w Karnii, montasio i frico.
//    - Marche: Ancona, oliwki z Ascoli, makaron z Campofilone (z § 21).
// 2. Miejsca (P = pieczątka w stolicy, jak trzy miejsca Catanzaro; reszta to winiety z punktem):
//    - Dolina Aosty (5): Aosta P: tegole, carbonade; Arnad (lardo); Valpelline (fontina, seupa); Saint-Rhémy-en-Bosses
//      (jambon, mocetta).
//    - Trydent-Górna Adyga (6): Trento P: strangolapreti, zelten; Moena (puzzone, strudel); Val di Funes (speck,
//      Schüttelbrot); Castel d’Appiano (canederli); Riva del Garda (carne salada).
//    - Friuli-Wenecja Julijska (7): Triest P: jota, presnitz; San Daniele (prosciutto); Sauris (prosciutto, cjarsons);
//      płaskowyż Montasio (montasio, frico); Valli del Natisone (gubana); Val Tramontina (pitina).
//    - Marche (7): Ancona P: stoccafisso, brodetto; Ascoli Piceno (oliwki, frustingo); Campofilone (maccheroncini);
//      Urbino (casciotta); Macerata (vincisgrassi); Visso (ciauscolo).
//
// Dlaczego motywy dwóch regionów bez wpisu w § 21:
// - Trydent-Górna Adyga: większość dań z bazy to kuchnia tyrolska i środkowoeuropejska (canederli, speck, Schüttelbrot,
//   zelten, strudel, Kaiserschmarrn, Spätzle), a źródła wiążą miejsca z dolinami Dolomitów (Speckfest pod Odle w Val di
//   Funes, puzzone w ladyńskiej Val di Fassa). Motyw to wędzenie, chleb i knedle, nie hale z serem jak w Dolinie Aosty.
// - Friuli-Wenecja Julijska: jedyny region z dwiema szynkami z nazwą miejsca (San Daniele DOP, Sauris IGP); do tego
//   pitina, montasio i frico. Pięć z dziesięciu dań to wędliny i sery z konkretnych miejsc.
//
// Zasady treści: teksty po angielsku jak w tagach plansz; dania tylko z data/regions (02, 04, 06, 11); każdy fakt
// w `text` i `more` stoi w którymś ze źródeł `src` (otwarte hasła it.wikipedia, sprawdzone 16 grudnia 2026).
// Punkty: współrzędne z haseł it.wikipedia (gmina, zamek, płaskowyż) albo z scripts/flat-map/osm-places.json (`atSrc`).
// Pieczątki w stolicy dostają punkt stolicy. Każdy punkt leży w swoim regionie według public/data/regions.topo.json.
// `draw` to podpowiedź do winiety (B-126, B-127), nie fakt ze źródła: znak miejsca i produkt mają się zgadzać z tekstem
// (NAKLEJKI.md, zasada 9), a szczegóły rysunku (krajobraz, naczynia) są umowne.
import type { TagInfo } from '../../engine';

export interface RegionPlaces {
  /** kod regionu ISTAT (data/regions, REGION_CAPITALS) */
  code: string;
  /** nazwa regionu po włosku, jak w data/regions */
  name: string;
  /** stolica regionu (REGION_CAPITALS), proponowany id miasta, jeśli B-126 wybierze wpis miasta bez planszy */
  capital: string;
  /** motyw mapy (PLAN-ROZWOJU § 21, zasada 3) */
  theme: string;
  tags: TagInfo[];
  /** miejsca w stolicy: pieczątki (FlatSpot.stamp) z krótkim podpisem (FlatSpot.short); punkt to punkt stolicy */
  stamps: Record<string, string>;
  /** punkt miejsca [długość, szerokość]; dla pieczątek punkt stolicy */
  at: Record<string, [number, number]>;
  /** skąd punkt */
  atSrc: Record<string, string>;
  /** podpowiedź do winiety albo pieczątki */
  draw: Record<string, string>;
}

const WIKI = 'https://it.wikipedia.org/wiki/';
const OSM = 'scripts/flat-map/osm-places.json';

export const VALLE_D_AOSTA: RegionPlaces = {
  code: '02',
  name: "Valle d'Aosta",
  capital: 'aosta',
  theme: 'Alpejskie hale z fontiną, lardo z Arnad, mocetta',
  tags: [
    { id: 'forno', name: 'Pasticceria · tegole', text: 'A pastry shop in Aosta with tegole, biscuits of sugar, almonds, hazelnuts, flour, butter and eggs. In French they are tuiles valdôtaines.', dishes: ['tegole-valdostane'], more: [
      ['Who and when', 'The Boch pastry cooks of Aosta introduced them in 1930.'],
      ['From Normandy', 'They came after a trip to Normandy, whose cooking inspired the recipe.']],
      src: [['Wikipedia (it): Tegola dolce', WIKI + 'Tegola_dolce']] },
    { id: 'trattoria', name: 'Trattoria · carbonade', text: 'Carbonade, a beef stew typical of the Aosta Valley: the meat and the onions, equal in weight, are stewed slowly under a robust red wine. It usually comes with polenta.', dishes: ['carbonade-valdostana'], more: [
      ['Salted', 'Originally it was made with meat preserved in brine.']],
      src: [['Wikipedia (it): Carbonada', WIKI + 'Carbonada']] },
    { id: 'arnad', name: 'Arnad · lard', text: 'In Arnad, in the lower Aosta Valley, pork fat from the back and shoulder is cured in water boiled with salt and herbs such as pepper, rosemary, bay and sage.', dishes: ['lardo-di-arnad'], more: [
      ['The tubs', 'It cures in wooden tubs called doils. The PDO rules allow chestnut, oak or larch.'],
      ['Time', 'Curing takes at least 90 days and can last up to a year.'],
      ['The festival', 'The Fêhta dou lar, the lard festival, is held on the last weekend of August.'],
      ['The label', 'A PDO since 1996 (Regulation (EC) No 1263/96).']],
      src: [['PDO specification: Valle d’Aosta Lard d’Arnad', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F7%252F8%252FD.fc1c0b8e8cc3805edead/P/BLOB%3AID%3D3339/E/pdf?mode=download'], ['Wikipedia (it): Valle d’Aosta Lard d’Arnad', WIKI + 'Valle_d%27Aosta_Lard_d%27Arnad'], ['Wikipedia (it): Arnad', WIKI + 'Arnad']] },
    { id: 'valpelline', name: 'Valpelline · fontina', text: 'In Valpelline, the fontina visitor centre and its ageing store are in the old copper mines of the hamlet of Frissonière. Fontina is made only in the Aosta Valley, from the whole milk of Valdostana cows, raw or only gently heated.', dishes: ['fontina', 'seupa-valpellinentze'], more: [
      ['One milking', 'Each cheese is made from the milk of a single milking and aged for at least 80 days.'],
      ['In the huts', 'Traditionally the arpian, the shepherds of the summer pastures, make fontina in their mountain huts.'],
      ['The name', 'It may come from a summer pasture called Fontin; other versions link it to the village of Fontinaz.'],
      ['Seupa', 'Seupa à la vapelenentse, typical above all of the Valpelline: stale bread, Savoy-cabbage broth, fontina and butter, with cinnamon in the melted butter. Valpelline holds its festival in late July.'],
      ['The label', 'Fontina has been a PDO since 1996.']],
      src: [['PDO specification: Fontina', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F3%252F2%252FD.aa02f9cdb69a4d9a993c/P/BLOB%3AID%3D3340/E/pdf?mode=download'], ['Wikipedia (it): Fontina', WIKI + 'Fontina'], ['Wikipedia (it): Valpelline (comune)', WIKI + 'Valpelline_(comune)'], ['Wikipedia (it): Seupa à la vapelenentse', WIKI + 'Seupa_%C3%A0_la_vapelenentse']] },
    { id: 'bosses', name: 'Saint-Rhémy · jambon', text: 'Saint-Rhémy-en-Bosses, at about 1,600 m, is the only place where Jambon de Bosses is made. The ham is cured with salt, garlic, sage, rosemary, coarse pepper and local berries.', dishes: ['jambon-de-bosses', 'mocetta'], more: [
      ['On hay', 'It matures for 12 to 30 months on a bed of hay that is changed regularly.'],
      ['In August', 'On 13 August the village holds the Percorso in rosso, a food and wine trail around the ham, with other local products such as mocetta.'],
      ['Mocetta', 'Lean cured meat, from beef or from sheep, goat, pork or game, flavoured with garlic, bay, rosemary, sage and mountain herbs, dried hanging in an airy room and sliced very thin.'],
      ['The pass', 'In the 11th century the Counts of Savoy gave the people of the village the sole right to guide travellers and their goods from Aosta to the Great St Bernard pass.'],
      ['The label', 'A PDO since 1996 (Regulation (EC) No 1263/96).']],
      src: [['PDO specification: Valle d’Aosta Jambon de Bosses', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/0%252Fe%252F7%252FD.d6b97751d7dbc9ff86af/P/BLOB%3AID%3D3339/E/pdf?mode=download'], ['Wikipedia (it): Valle d’Aosta Jambon de Bosses', WIKI + 'Valle_d%27Aosta_Jambon_de_Bosses'], ['Wikipedia (it): Saint-Rhémy-en-Bosses', WIKI + 'Saint-Rh%C3%A9my-en-Bosses'], ['Wikipedia (it): Motsetta', WIKI + 'Motsetta']] },
  ],
  stamps: { forno: 'Pastry shop', trattoria: 'Trattoria' },
  at: {
    forno: [7.3204, 45.7373],
    trattoria: [7.3204, 45.7373],
    arnad: [7.7222, 45.6443],
    valpelline: [7.3333, 45.8333],
    bosses: [7.1822, 45.8237],
  },
  atSrc: {
    forno: OSM + ' (Aosta)', trattoria: OSM + ' (Aosta)',
    arnad: 'Wikipedia (it): Arnad, 45°38′39.48″N 7°43′19.92″E',
    valpelline: 'Wikipedia (it): Valpelline (comune), 45°50′N 7°20′E',
    bosses: 'Wikipedia (it): Saint-Rhémy-en-Bosses, 45°49′25.48″N 7°10′55.88″E (Saint-Léonard)',
  },
  draw: {
    forno: 'pieczątka: tegole na talerzyku',
    trattoria: 'pieczątka: garnek carbonade z polentą',
    arnad: 'pojemnik z płatami słoniny i ziołami (szałwia, rozmaryn, liść laurowy), wieś w dolinie',
    valpelline: 'wejście do starej kopalni z regałem dojrzewających kręgów fontiny, krowy rasy valdostana na hali, garnek seupy',
    bosses: 'szynka na posłaniu z siana, wieś wysoko w górach przy drodze na przełęcz Wielki Świętego Bernarda, deska z mocettą',
  },
};

export const TRENTINO_ALTO_ADIGE: RegionPlaces = {
  code: '04',
  name: 'Trentino-Alto Adige',
  capital: 'trento',
  theme: 'Tyrolskie doliny pod Dolomitami: speck, canederli i Schüttelbrot',
  tags: [
    { id: 'trattoria', name: 'Trattoria · strangolapreti', text: 'Strangolapreti, a poor dish of stale bread, spinach, eggs and grana, usually dressed with melted butter and sage. It is common above all in Trentino-Alto Adige and in Lombardy.', dishes: ['strangolapreti'],
      src: [['Wikipedia (it): Strangolapreti', WIKI + 'Strangolapreti']] },
    { id: 'pasticceria', name: 'Pasticceria · zelten', text: 'Zelten, a Christmas cake of the historic Tyrol region, rich in dried figs, almonds, pine nuts and sultanas.', dishes: ['zelten'], more: [
      ['The name', 'It may come from the German selten, “rarely”.'],
      ['Old', 'The recipe was already known in the 1700s.']],
      src: [['Wikipedia (it): Zelten', WIKI + 'Zelten']] },
    { id: 'moena', name: 'Moena · puzzone', text: 'Moena lies in the Val di Fassa, on the border with the Val di Fiemme. Its cheese, made from raw cow’s milk, has a washed, brick-red rind and a strong smell.', dishes: ['puzzone-di-moena', 'strudel-di-mele'], more: [
      ['The name', 'It was jokingly called Puzzone di Moena, the big stinker, because of its smell.'],
      ['Ladin', 'Moena’s dialect belongs to Dolomitic Ladin, and Ladin is an official language there along with Italian.'],
      ['Time', 'It matures for at least three months.'],
      ['The label', 'A PDO since March 2013.'],
      ['Strudel', 'Apples, pine nuts, raisins and cinnamon rolled in thin strudel pastry. In Italy it is traditionally made in Alto Adige, Trentino, Veneto and Friuli-Venezia Giulia, and Moena counts it among its local foods.']],
      src: [['Wikipedia (it): Puzzone di Moena', WIKI + 'Puzzone_di_Moena'], ['Wikipedia (it): Moena', WIKI + 'Moena'], ['Wikipedia (it): Strudel', WIKI + 'Strudel']] },
    { id: 'funes', name: 'Val di Funes · speck', text: 'Every autumn the Speckfest is held at Santa Maddalena in the Val di Funes, at the foot of the Odle. Speck Alto Adige is a boned pork leg, dry-salted with spices for three weeks, lightly smoked at under 20 °C and matured for at least 20 weeks, longer for bigger pieces.', dishes: ['speck-alto-adige', 'schuttelbrot'], more: [
      ['The rule', '“Little salt, little smoke and plenty of fresh air.”'],
      ['The label', 'A PGI since 1997.'],
      ['Schüttelbrot', 'A crisp, long-keeping rye bread of the Valle Isarco, where Funes is one of the communes. The name means “shaken bread”: the dough is shaken to flatten it.']],
      src: [['PGI specification: Speck Alto Adige', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F0%252Fa%252FD.db486de7a0268ffb9f75/P/BLOB%3AID%3D3339/E/pdf?mode=download'], ['Wikipedia (it): Speck Alto Adige', WIKI + 'Speck_Alto_Adige'], ['Wikipedia (it): Funes', WIKI + 'Funes_(Italia)'], ['Wikipedia (it): Schüttelbrot', WIKI + 'Sch%C3%BCttelbrot']] },
    { id: 'appiano', name: 'Castel d’Appiano · canederli', text: 'Castel d’Appiano stands on a steep rock above Missiano, looking over the Adige valley. A fresco in its chapel, from around 1180, is an early picture of canederli.', dishes: ['canederli'], more: [
      ['The dumplings', 'Cubes of stale bread with milk, eggs and flour, cooked in broth or salted water and served in the broth or dry.'],
      ['The name', 'Canederli is a borrowing from German; in German they are Semmelknödel.'],
      ['The chapel', 'It dates from 1131, older than the castle around it.']],
      src: [['Wikipedia (it): Canederli', WIKI + 'Canederli'], ['Wikipedia (it): Castel d’Appiano', WIKI + 'Castel_d%27Appiano']] },
    { id: 'riva', name: 'Riva del Garda · carne salada', text: 'Riva del Garda looks out over Lake Garda. A copy of De arte coquinaria by Maestro Martino da Como found here describes a “carbonata di carne salata”.', dishes: ['carne-salada'], more: [
      ['The cure', 'The meat is cured with salt, black pepper and garlic for at least 15 days; injecting brine is not allowed.'],
      ['How it is eaten', 'Raw in thin slices or cooked, traditionally with beans.'],
      ['The label', 'A PGI, made in the whole province of Trento except three communes of the Tesino.']],
      src: [['Wikipedia (it): Carne salada del Trentino', WIKI + 'Carne_salada_del_Trentino'], ['Wikipedia (it): Riva del Garda', WIKI + 'Riva_del_Garda']] },
  ],
  stamps: { trattoria: 'Trattoria', pasticceria: 'Pastry shop' },
  at: {
    trattoria: [11.1258, 46.0664],
    pasticceria: [11.1258, 46.0664],
    moena: [11.6594, 46.3768],
    funes: [11.6814, 46.6429],
    appiano: [11.2422, 46.4927],
    riva: [10.85, 45.8833],
  },
  atSrc: {
    trattoria: OSM + ' (Trento)', pasticceria: OSM + ' (Trento)',
    moena: 'Wikipedia (it): Moena, 46°22′36.57″N 11°39′33.66″E',
    funes: 'Wikipedia (it): Funes, 46°38′34.31″N 11°40′52.95″E (gmina; Santa Maddalena leży dalej w głąb doliny, bez współrzędnych w haśle)',
    appiano: 'Wikipedia (it): Castel d’Appiano, 46°29′33.55″N 11°14′31.98″E',
    riva: 'Wikipedia (it): Riva del Garda, 45°53′N 10°51′E',
  },
  draw: {
    trattoria: 'pieczątka: zielone strangolapreti z masłem i szałwią',
    pasticceria: 'pieczątka: zelten z figami i migdałami',
    moena: 'wieś w dolinie pod Dolomitami, ser z ceglastoczerwoną skórką, strudel na stole',
    funes: 'turnie Odle nad łąką, kościółek Santa Maddalena, szynki speck w wędzarni, krążki Schüttelbrot na półce',
    appiano: 'zamek na skale nad doliną Adygi, kaplica z freskiem, miska canederli w rosole',
    riva: 'brzeg jeziora Garda z miasteczkiem, plastry carne salada z fasolą',
  },
};

export const FRIULI_VENEZIA_GIULIA: RegionPlaces = {
  code: '06',
  name: 'Friuli-Venezia Giulia',
  capital: 'trieste',
  theme: 'Kraina szynek: San Daniele na wzgórzu, wędzone Sauris w Karnii, montasio i frico',
  tags: [
    { id: 'osteria', name: 'Osteria · jota', text: 'Jota in its best-known Trieste version: sour cabbage (capuzi garbi), beans and potatoes, flavoured with pork ribs or rind, cumin seeds and bay leaves.', dishes: ['jota'], more: [
      ['Across the border', 'It is common under the same name in the Slovene Littoral, especially on the Karst, and in Istria.'],
      ['On paper', 'The first record of jota is a document from Cividale.']],
      src: [['Wikipedia (it): Jota (gastronomia)', WIKI + 'Jota_(gastronomia)']] },
    { id: 'pasticceria', name: 'Pasticceria · presnitz', text: 'Presnitz, an Easter cake of Trieste and Gorizia: pastry rolled around walnuts, almonds, pine nuts and figs and closed into a ring.', dishes: ['presnitz'], more: [
      ['The name', 'It comes from “Preis Prinzessin”, which the people of Trieste later bent into presnitz.'],
      ['Not Sissi’s', 'Calling it “Sissi’s cake” is a mistake of dates: it seems to have been first made in 1832, five years before the empress was born.']],
      src: [['Wikipedia (it): Presnitz', WIKI + 'Presnitz']] },
    { id: 'sandaniele', name: 'San Daniele · prosciutto', text: 'San Daniele del Friuli sits on top of a hill at 252 m. Its ham is made only from the legs of Italian pigs and sea salt, with no preservatives.', dishes: ['prosciutto-san-daniele'], more: [
      ['The trotter', 'The ham keeps its “zampino”, the trotter.'],
      ['Time', 'Production takes at least 13 months.'],
      ['The label', 'Protected by Italian law since 1970 and a PDO since 1996.'],
      ['The library', 'The Guarneriana, founded in 1466, is one of the oldest public libraries in Italy.']],
      src: [['Wikipedia (it): Prosciutto di San Daniele', WIKI + 'Prosciutto_di_San_Daniele'], ['Wikipedia (it): San Daniele del Friuli', WIKI + 'San_Daniele_del_Friuli']] },
    { id: 'sauris', name: 'Sauris · prosciutto', text: 'Sauris, at 1,212 m in the Val Lumiei in Carnia, is a German-speaking island with its own dialect. Its ham is cured only with salt, pepper and garlic and lightly smoked over beech wood.', dishes: ['prosciutto-di-sauris', 'cjarsons'], more: [
      ['Time', 'At least 10 months, 8 of them maturing naturally.'],
      ['The festival', 'The Festa del prosciutto is held on the second and third weekends of July.'],
      ['The lake', 'The Lago di Sauris is an artificial lake, made by damming the Lumiei stream.'],
      ['The label', 'A PGI since 2010 (Regulation (EU) No 320/2010).'],
      ['Cjarsons', 'Pasta parcels of the Alpine Carnia, sweet and savoury at once: the filling can hold raisins, dark chocolate or cocoa, cinnamon, spinach, chives, ricotta or jam. They are dressed with melted butter and smoked ricotta.']],
      src: [['Wikipedia (it): Prosciutto di Sauris', WIKI + 'Prosciutto_di_Sauris'], ['Wikipedia (it): Sauris', WIKI + 'Sauris'], ['Wikipedia (it): Cjarsons', WIKI + 'Cjarsons']] },
    { id: 'montasio', name: 'Montasio · cheese', text: 'On the Montasio plateau, 1,600 to 1,800 m up on the southern side of the Jôf di Montasio in the Julian Alps, summer pastures and malghe make the cheese named after it.', dishes: ['montasio', 'frico'], more: [
      ['How old', 'Tradition says that the monks of the abbey of San Gallo in Moggio Udinese made it in the 1200s, but the consortium of its makers speaks of the 1600s.'],
      ['Ages', 'It is sold as fresco from 60 days, mezzano from 120 days, stagionato from 10 months and stravecchio from 18 months.'],
      ['The label', 'A PDO since 1996.'],
      ['Frico', 'The most typical dish of Friulian cooking, from cheese aged 6 to 12 months such as montasio: thin and crisp, of cheese alone, or soft with potatoes and onion and served with polenta.'],
      ['On paper', 'Frico was first described, as “caso in patellecte”, in De Arte Coquinaria in the mid-15th century.']],
      src: [['PDO specification: Montasio', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/2%252F1%252F1%252FD.9b346d960115c74d8ae6/P/BLOB%3AID%3D3340/E/pdf?mode=download'], ['Montasio consortium', 'https://www.montasio.com/'], ['Wikipedia (it): Altopiano del Montasio', WIKI + 'Altopiano_del_Montasio'], ['Wikipedia (it): Montasio', WIKI + 'Montasio'], ['Wikipedia (it): Frico', WIKI + 'Frico']] },
    { id: 'natisone', name: 'Natisone valleys · gubana', text: 'Gubana, a typical cake of the Natisone valleys: a snail-shaped spiral filled with walnuts, raisins, pine nuts, sugar, grappa and grated lemon zest. San Pietro al Natisone is commonly considered the main town of the valleys.', dishes: ['gubana'], more: [
      ['When', 'It is made for big feasts, at Christmas and Easter.'],
      ['Old', 'It has been known since the late 16th century.'],
      ['The name', 'Probably from a word common to all the Slavic languages.']],
      src: [['Wikipedia (it): Gubana', WIKI + 'Gubana'], ['Wikipedia (it): San Pietro al Natisone', WIKI + 'San_Pietro_al_Natisone']] },
    { id: 'tramontina', name: 'Val Tramontina · pitina', text: 'Pitina comes from the Val Tramontina, in the Carnic Prealps: small balls of minced meat rolled in maize flour and smoked.', dishes: ['pitina'], more: [
      ['The meat', 'Originally only sheep or goat, or game from the high mountains.'],
      ['The smoke', 'The balls were smoked on the shelf over the hearth, burning mostly mountain pine.'],
      ['The label', 'Today it is a PGI.'],
      ['The park', 'Tramonti di Sopra lies in the upper Val Tramontina, inside the Friulian Dolomites nature park.']],
      src: [['Wikipedia (it): Pitina', WIKI + 'Pitina'], ['Wikipedia (it): Tramonti di Sopra', WIKI + 'Tramonti_di_Sopra']] },
  ],
  stamps: { osteria: 'Osteria', pasticceria: 'Pastry shop' },
  at: {
    osteria: [13.7773, 45.6496],
    pasticceria: [13.7773, 45.6496],
    sandaniele: [13.0167, 46.15],
    sauris: [12.7087, 46.4654],
    montasio: [13.4466, 46.4145],
    natisone: [13.4872, 46.13],
    tramontina: [12.8, 46.3167],
  },
  atSrc: {
    osteria: OSM + ' (Trieste)', pasticceria: OSM + ' (Trieste)',
    sandaniele: 'Wikipedia (it): San Daniele del Friuli, 46°09′N 13°01′E',
    sauris: 'Wikipedia (it): Sauris, 46°27′55.32″N 12°42′31.38″E',
    montasio: 'Wikipedia (it): Altopiano del Montasio, 46°24′52.26″N 13°26′47.65″E',
    natisone: 'Wikipedia (it): San Pietro al Natisone, 46°07′48″N 13°29′14″E',
    tramontina: 'Wikipedia (it): Tramonti di Sopra, 46°19′N 12°48′E',
  },
  draw: {
    osteria: 'pieczątka: miska joty z fasolą i kapustą',
    pasticceria: 'pieczątka: presnitz zwinięty w pierścień',
    sandaniele: 'miasteczko na szczycie wzgórza, szynki z racicą na belce',
    sauris: 'wieś w górach nad jeziorem, wędzarnia z dymem bukowym i szynkami, talerz cjarsons z masłem',
    montasio: 'płaskowyż z malgą i krowami pod skalną ścianą Jôf di Montasio, kręgi sera, patelnia z frico',
    natisone: 'wieś w zielonej dolinie nad rzeką, gubana w kształcie ślimaka na stole',
    tramontina: 'kamienny dom w górskiej dolinie, palenisko z półką i kulkami pitiny w mące kukurydzianej',
  },
};

export const MARCHE: RegionPlaces = {
  code: '11',
  name: 'Marche',
  capital: 'ancona',
  theme: 'Ancona, oliwki z Ascoli, makaron z Campofilone',
  tags: [
    { id: 'osteria', name: 'Osteria · stoccafisso', text: 'Stoccafisso all’anconitana, a typical dish of Ancona: stockfish cooked with potatoes, tomatoes, anchovies and Verdicchio white wine, on a rack so that it does not touch the bottom of the pot.', dishes: ['stoccafisso-anconetana'], more: [
      ['Slow', 'After about twenty minutes over a lively flame it cooks on the lowest heat for about three hours.'],
      ['From the north', 'Stockfish spread in Italy from Venice in the 1400s; today a Norwegian archipelago is the largest producer in the world.'],
      ['The academy', 'In 1997 the Accademia dello stoccafisso all’anconitana was founded at Portonovo to protect the tradition.']],
      src: [['Wikipedia (it): Stoccafisso all’anconitana', WIKI + 'Stoccafisso_all%27anconitana']] },
    { id: 'porto', name: 'Porto · brodetto', text: 'Brodetto, a fish soup made with many kinds of fish, at least nine or ten, which change with the season, poured over slices of toasted bread. Every port of the central and northern Adriatic has its own recipe, and brodetto all’anconetana is one of the most important.', dishes: ['brodetto'], more: [
      ['Along the coast', 'In Porto Recanati it has saffron; in San Benedetto del Tronto no tomato, but peppers and vinegar; in Fano tomato paste and vinegar.']],
      src: [['Wikipedia (it): Brodetto', WIKI + 'Brodetto']] },
    { id: 'ascoli', name: 'Ascoli Piceno · olives', text: 'In Ascoli Piceno, green olives of the Ascolana Tenera variety are stuffed with pork and beef, nutmeg, egg yolk and grated Parmigiano Reggiano, then floured, dipped in egg, breaded and fried.', dishes: ['olive-ascolane', 'frustingo'], more: [
      ['Since 1800', 'The stuffed, fried olive dates from 1800, made by the cooks who served the local noble families.'],
      ['Cured first', 'The monks of the Olivetan Congregation in the Piceno were the first to cure the olives.'],
      ['The label', 'A PDO since 2005, as olive ascolane del Piceno.'],
      ['Frustingo', 'A Christmas sweet of the provinces of Ascoli Piceno, Fermo and Macerata, made in a broth of dried figs and cooked must, with almonds, cocoa, chocolate and coffee. In Ascoli dialect it is frëštìnghë.'],
      ['The town', 'The old centre is built mostly of travertine, around the Renaissance Piazza del Popolo.']],
      src: [['Wikipedia (it): Olive ascolane', WIKI + 'Olive_ascolane'], ['Wikipedia (it): Frustingo', WIKI + 'Frustingo'], ['Wikipedia (it): Ascoli Piceno', WIKI + 'Ascoli_Piceno']] },
    { id: 'campofilone', name: 'Campofilone · maccheroncini', text: 'Campofilone, on a hill 3 km from the Adriatic, makes maccheroncini: egg pasta 0.8 to 1.2 mm wide and 0.3 to 0.7 mm thick, made without water.', dishes: ['maccheroncini-di-campofilone'], more: [
      ['Eggs', 'At least a third of the dough is egg.'],
      ['Drying', 'It dries at 28 to 40 °C for 24 to 36 hours.'],
      ['Old', 'It was already known in the 15th century.'],
      ['The label', 'A PGI pasta: it may only be made in the commune of Campofilone.']],
      src: [['Wikipedia (it): Maccheroncini di Campofilone', WIKI + 'Maccheroncini_di_Campofilone'], ['Wikipedia (it): Campofilone', WIKI + 'Campofilone']] },
    { id: 'urbino', name: 'Urbino · casciotta', text: 'Casciotta d’Urbino is made only in the province of Pesaro e Urbino, from 70 to 80% sheep’s milk and the rest cow’s milk, and matures for 15 to 30 days.', dishes: ['casciotta-urbino'], more: [
      ['Fans', 'It was the favourite cheese of Michelangelo and of Pope Clement XIV.'],
      ['The label', 'A designation of origin since 1982 and a PDO since 1996.'],
      ['The town', 'Urbino reached its height under Duke Federico da Montefeltro.']],
      src: [['PDO specification: Casciotta d’Urbino', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/3%252Fb%252F6%252FD.20a6c508c0cfdeb81477/P/BLOB%3AID%3D3340/E/pdf?mode=download'], ['Wikipedia (it): Casciotta d’Urbino', WIKI + 'Casciotta_d%27Urbino'], ['Wikipedia (it): Urbino', WIKI + 'Urbino']] },
    { id: 'macerata', name: 'Macerata · vincisgrassi', text: 'Vincisgrassi alla maceratese, also called “svinci”, are the typical dish of Macerata: baked pasta like lasagne, in the traditional recipes with chicken giblets.', dishes: ['vincisgrassi'], more: [
      ['In 1779', 'Il cuoco maceratese by Antonio Nebbia, from its first editions in 1779, has a “lasagna in princisgrass”, with prosciutto and truffles but no béchamel or giblets.'],
      ['The Sferisterio', 'An open-air theatre in the historic centre of Macerata.']],
      src: [['Wikipedia (it): Vincisgrassi', WIKI + 'Vincisgrassi'], ['Wikipedia (it): Macerata', WIKI + 'Macerata']] },
    { id: 'visso', name: 'Visso · ciauscolo', text: 'Ciauscolo has its origin in Visso, seat of the Monti Sibillini National Park: a pork salami so soft that it spreads like pâté, seasoned with white wine, garlic and pepper.', dishes: ['ciauscolo'], more: [
      ['The meat', 'Mostly pork belly and shoulder, with trimmings of leg and loin.'],
      ['The label', 'A PGI since 2009, for ciauscolo made in the provinces of Ancona, Macerata, Fermo and Ascoli Piceno.'],
      ['The name', 'Uncertain; most likely from the Latin ci(a)busculum, “small food”, a snack.']],
      src: [['PGI specification', 'https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F7%252Fe%252FD.61916854a9e329929f3f/P/BLOB%3AID%3D3339/E/pdf?mode=download'], ['Wikipedia (it): Ciauscolo', WIKI + 'Ciauscolo'], ['Wikipedia (it): Visso', WIKI + 'Visso']] },
  ],
  stamps: { osteria: 'Osteria', porto: 'Harbour' },
  at: {
    osteria: [13.5171, 43.617],
    porto: [13.5171, 43.617],
    ascoli: [13.5755, 42.8546],
    campofilone: [13.8145, 43.0792],
    urbino: [12.6372, 43.7252],
    macerata: [13.4533, 43.3003],
    visso: [13.0885, 42.9309],
  },
  atSrc: {
    osteria: OSM + ' (Ancona)', porto: OSM + ' (Ancona)',
    ascoli: OSM + ' (Ascoli Piceno)',
    campofilone: 'Wikipedia (it): Campofilone, 43°04′45.01″N 13°48′52.31″E',
    urbino: 'Wikipedia (it): Urbino, 43°43′30.86″N 12°38′13.92″E',
    macerata: 'Wikipedia (it): Macerata, 43°18′01″N 13°27′12″E',
    visso: 'Wikipedia (it): Visso, 42°55′51.17″N 13°05′18.42″E',
  },
  draw: {
    osteria: 'pieczątka: garnek stoccafisso z ziemniakami',
    porto: 'pieczątka: talerz brodetto na grzance',
    ascoli: 'plac z travertynu z arkadami, stragan z miską smażonych oliwek, frustingo obok',
    campofilone: 'miasteczko na wzgórzu z widokiem na morze, nici makaronu suszone na ramach',
    urbino: 'Palazzo Ducale nad miastem, owce, krąg casciotty',
    macerata: 'zapiekane vincisgrassi w brytfannie, łuk Sferisterio w tle',
    visso: 'kamienne miasteczko w dolinie pod Sibillinami, kiełbasa ciauscolo rozsmarowana na chlebie',
  },
};

/** Wszystkie cztery regiony po kodzie ISTAT. */
export const FOUR_REGIONS: Record<string, RegionPlaces> = {
  '02': VALLE_D_AOSTA,
  '04': TRENTINO_ALTO_ADIGE,
  '06': FRIULI_VENEZIA_GIULIA,
  '11': MARCHE,
};
