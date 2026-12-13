# Plan: z „Wine” na „Drinks” (wino i inne napoje)

*6 grudnia 2026. Rozszerzenie `PLAN-WINA.md`: zakładka obejmuje nie tylko wino, ale też napoje spirytusowe z oznaczeniem geograficznym (grappa, vermouth, likiery) i klasyczne włoskie marki (np. Campari, Aperol). Kroki 0–4 z `PLAN-WINA.md` są zrobione i zostają. Ten plik dokłada kroki N1–N4 przed krokiem 5 i opisuje, co zmienia się w krokach 5–10. Odhaczaj kroki i dopisuj „Stan”, tak jak w innych planach.*

## Decyzje

**Zatwierdzone przez Szymona 6 grudnia 2026, w wariantach rekomendowanych.**

1. **Zakres.** Wino (bez zmian), napoje spirytusowe z oznaczeniem geograficznym (IG) oraz aperitivi i amari marek z historią regionalną. Koktajle (Spritz, Negroni, Bellini) i piwo są w „Później”, bo wymagają innego modelu danych (przepisy, brak oznaczeń).
2. **Nazwa i adres.** Zakładka nazywa się „Drinks”, adres to `/drinks/`. Stary `/wine/` zostaje jako strona przekierowania (z zachowaniem `#…`), bo krok 1 był już na produkcji. Klucze localStorage: `flavours-of-italy:drinks-marks:v1` i `flavours-of-italy:drinks-visited:v1` (wcześniejsze klucze `wine-*` nigdy nie były używane, więc nie ma czego przenosić).
3. **Model danych.** Wina zostają w `data/wines/` z obecnym schematem. Pozostałe napoje dostają osobne pliki `data/spirits/NN-region.json` i własny schemat, bo nie mają szczepów ani DOP. Wspólne pole `kind` (np. `wine`, `grappa`, `liqueur`, `vermouth`, `bitter`, `amaro`) łączy je w jeden typ wpisu dla mapy, karty, listy i wyszukiwarki.
4. **Źródła i status.** Trzy rodzaje wpisów:
   - wino DOP: lista MASAF (jak dotąd);
   - napój IG: oficjalna lista oznaczeń napojów spirytusowych (eAmbrosia albo MASAF), przepisana do repo tak jak lista win i sprawdzana przez walidator;
   - marka: `status: "brand"`, co najmniej jedno źródło (it.wikipedia, strona producenta). Miejsce na mapie to miasto, w którym napój powstał według źródła. **Bez logo, etykiet i wyglądu marki**: tylko ogólne ikony rodzaju (np. butelka bittera).
5. **Kanon.** 5 pozycji na region łącznie ze wszystkich rodzajów. Na liście i mapie jest filtr rodzaju.

Decyzje 2–4 i 6 z `PLAN-WINA.md` (alsoIn, osobny postęp, osobna wyszukiwarka, „Enjoy responsibly”) obowiązują dalej dla wszystkich napojów.

## Zasady pracy

Jak w `PLAN-WINA.md`: jeden krok to jeden commit, `npm run build` po każdym kroku, stage'ujemy tylko swoje pliki, UI po angielsku, dokumentacja po polsku, **niczego nie zmyślamy**.

---

## Krok N1. „Wine” → „Drinks”

- `drinks/index.html` zamiast `wine/index.html`; wejście `drinks` w `vite.config.ts`.
- `wine/index.html` zostaje jako mała strona przekierowania na `../drinks/` z zachowanym `#…`.
- Przełącznik w nagłówku obu stron: „Food | Drinks”. Tytuł strony i podtytuł mówią o napojach.
- Panel startowy: zapowiedź napojów, legenda stylów win bez zmian (legenda rodzajów dochodzi w N2).
- Kod zostaje w `src/wine/` (później może dostać nazwę `src/drinks/`, gdy dojdą napoje spirytusowe; nie mieszamy przenosin z treścią).

**Gotowe, gdy:** `/drinks/` działa, `/wine/` i `/wine/#coś` przenoszą na `/drinks/` (i `#coś`), zrzuty strony dań różnią się tylko napisem w przełączniku.

**Stan (6 grudnia 2026): zrobione.**

- `drinks/index.html` (przeniesiony `wine/index.html`), wejścia `main`, `drinks` i `wine` w `vite.config.ts`. Przełącznik „Food | Drinks” na obu stronach, panel startowy „Drinks are coming”.
- `wine/index.html` przenosi przez `location.replace` z zachowaniem `#…`, a bez JS przez `meta refresh`. `<link rel="canonical">` wypadł, bo Vite próbował wczytać katalog `drinks/` jako plik.
- Sprawdzone na serwerze deweloperskim (desktop i telefon): `/wine/#wine/barolo` → `/drinks/#wine/barolo`, Food → Drinks → Food bez błędów. Zrzuty dań: różnica tylko w przełączniku (szerszy napis przesuwa pole wyszukiwania o kilka pikseli) i znany szum dolnej karty na telefonie.
- Zrzuty: `docs/ux-handoff/screens/drinks/n1-{d,m}-start.png`.

---

## Krok N2. Model innych napojów, rodzaje, kolory i ikony

- `src/wine/schema.ts`: `SpiritSchema` (id, name, `kind`, `status: "IG" | "brand"`, `ig?` (nazwa z oficjalnej listy, gdy inna niż `name.it`), `base` (z czego powstaje, ze źródła), `botanicals?`, `producer?` i `founded?` dla marek, provinces/coords/place/alsoIn, featured, canon, pairs, description, sources, icon).
- `src/wine/styles.ts`: rodzaje napojów z nazwami w UI; kolory w `src/tokens.css` i ikony w `src/wine/icons/`, ze sprawdzeniem kontrastu i daltonizmu jak w kroku 3.
- `src/wine/data.ts`: wspólny typ wpisu (`DrinkEntry`), wina i napoje spirytusowe w jednej liście.
- `scripts/check-wines.ts`: czyta też `data/spirits/`, wspólna unikalność id, kanon liczony łącznie, marka bez źródła to błąd.

**Gotowe, gdy:** walidator przechodzi z jednym przykładowym napojem IG i jedną marką; legenda rodzajów na stronie startowej.

**Stan (6 grudnia 2026): zrobione, z jednym odstępstwem.**

- Rodzaje: grappa, liqueur, vermouth, aperitivo („Aperitivo bitter”), amaro (`SPIRIT_KINDS`, `DRINK_KINDS` w `src/wine/styles.ts`). Rodzaj `bitter` z planu nazywa się `aperitivo`, bo tak opisują Campari i Aperol ich artykuły.
- `SpiritSchema` i `SpiritFileSchema` w `src/wine/schema.ts`; `drinks`, `drinkKind`, `drinkLook`, `drinksByRegion` w `src/wine/data.ts`; `wineStamp` i `wineVars` przyjmują styl wina albo rodzaj napoju.
- Kolory `--drink-*` i ikony rodzajów: tabela w `docs/STYL.md`. Zrzut legendy: `docs/ux-handoff/screens/drinks/n2-kinds.png`.
- Walidator: wspólne sprawdzenia dla win i innych napojów (unikalne id, alsoIn, prowincje, pary, ikona), kanon liczony łącznie na region, marka bez `producer`, `founded` albo `place` to błąd. Testy negatywne (kolizja id z winem, brak roku marki, prowincja spoza regionu, kanon 6) dają błędy.
- Pierwsze marki, tylko z faktów z it.wikipedia: Campari (Novara 1860, Gaspare Campari; `data/spirits/01-piemonte.json`) i Aperol (Padwa 1919, bracia Barbieri; `data/spirits/05-veneto.json`).
- Odstępstwo: przykładowego napoju IG jeszcze nie ma, bo jego nazwę trzeba najpierw sprawdzić z listą urzędową z kroku N3. Ścieżkę IG sprawdziłem tymczasowym wpisem testowym (daje ostrzeżenie „lista jeszcze nie w repo”).

---

## Krok N3. Oficjalna lista oznaczeń napojów spirytusowych

- Znaleźć oficjalne źródło listy włoskich IG napojów spirytusowych (eAmbrosia, rozporządzenie UE 2019/787 i jego załączniki, strona MASAF) i przepisać je do `data/spirit-ig.json` z adresem źródła i datą pobrania, tak jak `data/wine-dop-masaf.json`.
- Walidator sprawdza dla `status: "IG"`: nazwa jest na liście, regiony się zgadzają.

**Gotowe, gdy:** lista w repo ze źródłem; próba wpisania nazwy spoza listy kończy się błędem.

**Stan (6 grudnia 2026): zrobione.**

- Źródło: publiczne API rejestru UE eAmbrosia (`https://webgate.ec.europa.eu/eambrosia-api/api/geographical-indications`, cały rejestr w JSON). To lepsze niż PDF: każde oznaczenie ma stały adres `…/api/v2/geographical-indications/<id>`, który działa jako źródło urzędowe wpisu i odpowiada na HEAD z `--links`.
- `data/spirit-ig-eambrosia.json`: 36 włoskich oznaczeń napojów spirytusowych ze statusem `registered` oraz Vermut di Torino (wino aromatyzowane; API zalicza je do `FOOD`). Pominięty Kirsch Veneto (wniosek wycofany).
- Rejestr nie podaje regionów. `regions` pochodzi z samej chronionej nazwy (np. „Grappa trentina” → 04, „Liquore di limone di Sorrento” → 15, „Ratafia Ciociara” → 12). Grappa, Brandy italiano i Génépi des Alpes (Francja i Włochy) mają `regions: null`, więc walidator nie sprawdza ich regionu.
- Walidator dla `status: "IG"`: nazwa (`ig` albo `name.it`) na liście, region główny i `alsoIn` zgodne z regionem z nazwy, źródło urzędowe obowiązkowe. Testy negatywne: nazwa spoza listy, zły region, brak źródła urzędowego dają błędy; poprawne wpisy (Grappa piemontese, Grappa) przechodzą.
- `webgate.ec.europa.eu` dopisane do `OFFICIAL_SOURCE_HOSTS`.
- Na wino warto później przejść z PDF MASAF na to samo API (wina też w nim są); zapisane tutaj, bez zmian w kroku N3.

---

## Krok N4. Treść startowa napojów

- Napoje IG z listy z N3, po kilka tam, gdzie się da, z opisem i miejscem ze źródeł.
- Marki: Campari i Aperol na start, potem inne klasyczne aperitivi i amari, gdy źródła podają miejsce i rok powstania.
- `pairs` tylko wtedy, gdy źródło wymienia danie z bazy.

**Gotowe, gdy:** `npm run check:wines -- --links` przechodzi, każdy wpis ma źródło, marki mają miasto i rok ze źródła.

**Stan (6 grudnia 2026): zrobione.**

- 30 napojów w 14 plikach `data/spirits/NN-region.json`: 15 z oznaczeniem geograficznym (IG) i 15 marek.
- IG (źródło urzędowe: adres oznaczenia w API eAmbrosii, opis z it.wikipedia): Vermut di Torino, Genepì del Piemonte, Genepì della Valle d'Aosta, Nocino di Modena, limoncello z Sorrento i z Wybrzeża Amalfitańskiego, Mirto di Sardegna i grappy regionalne (Piemont, Valle d'Aosta, Lombardia, Trentino, Alto Adige, Veneto, Friuli, Sycylia).
- Marki (miasto, rok i producent z artykułu it.wikipedia): Campari, Aperol, Punt e Mes, Fernet-Branca, Bràulio, Amaro Ramazzotti, Select, Cynar, Amaro Montenegro, Galliano, Varnelli, Aurum, Strega, Amaro Lucano, Amaro Averna.
- Pominięte, bo artykuł nie daje miejsca i roku albo opisuje firmę, a nie napój: Vecchio Amaro del Capo (brak roku), Martini i Cinzano (artykuły o firmach), sambuca (napój ogólny), Ratafia Ciociara (artykuł nie opisuje odmiany z Ciociarii). Liguria, Umbria, Lazio, Molise i Apulia nie mają jeszcze innych napojów.
- `pairs` nie ma przy żadnym napoju: artykuły nie wymieniają dań z bazy. Wpisy z kodem z wikitekstu, a nie ze streszczeń.
- Linki: wszystkie adresy z `data/spirits/` zwracają 200 (curl).

---

## Zmiany w krokach 5–10 z `PLAN-WINA.md`

- **Krok 5 (mapa i karta):** pieczątki i filtry obejmują rodzaj napoju. Karta napoju spirytusowego zamiast szczepów pokazuje „Made from” (`base`, `botanicals`), a dla marki także producenta i rok. Adres `#drink/<id>` (stary `#wine/<id>` też działa).
- **Krok 6 (lista i wyszukiwarka):** grupowanie także po rodzaju; indeks obejmuje napoje spirytusowe. *Zrobione 6 grudnia 2026 (stan w `PLAN-WINA.md`).*
- **Krok 7 (most z daniami):** sekcja w karcie dania nazywa się „Drink with it” i obejmuje wszystkie napoje z `pairs`. *Zrobione 6 grudnia 2026.*
- **Krok 8 (Cellar book):** liczy wszystkie napoje z kanonu. *Zrobione 6 grudnia 2026.*
- **Krok 11 (karta: „Goes well with” i profil smaku, dopisany 6 grudnia 2026; dla win zrobiony tego samego dnia, inne napoje czekają):** inne napoje mają własne osie sześciokąta (`sweetness`, `bitterness`, `herbal`, `citrus-fruit`, `alcohol`, `body`); „Goes well with” tylko tam, gdzie źródło mówi, do czego się je pije (np. aperitivo, digestivo, do deserów).
- **Krok 10 (plansze):** dochodzą kandydaci „Grappa: od wytłoczyn do destylatu” i „Aperitivo: bitter, vermouth i godzina aperitivo”.

### Plansza „Grappa” (`src/wine/explainers/grappa/`)

**Stan (7 grudnia 2026): zrobione, w commicie 50bd9da.**

- Adres `#explainer/grappa` (menu Explore) i `#explainer/grappa/<napój>` („Go deeper” przy 8 grappach z mapy; `members.ts` bierze każdy napój rodzaju `grappa`). To pierwsza plansza zakładki Drinks, która nie jest o winie.
- Forma jak „Inside a cantina”: sześć stanowisk (wytłoczyny, kadź, alembik, woda, odpoczynek, butelka) i trzy rodzaje wytłoczyn (po winie czerwonym, po rosé albo słodkim, po białym). Suwak miesięcy w drewnie zmienia kolor destylatu i pokazuje słowo, które wolno dać na etykietę: giovane, brak słowa poniżej 12 miesięcy, vecchia/invecchiata od 12, riserva/stravecchia od 18, oraz połowę tego czasu w beczce, żeby wolno było ją nazwać (barrique, caratello, tonneau).
- Pod spodem: grappa a acquavite d'uva i brandy, pochodzenie słowa i podawanie, dopiski na etykiecie (szczep, dwa szczepy, nazwa wina, alembik, zioła i owoce, czas starzenia), mapa 9 nazw regionalnych z rejestru plus „Grappa” dla całych Włoch. Trentino i Alto Adige (ten sam region 04) rysowane z prowincji napoju. Grappa di Barolo jest w rejestrze, ale nie ma jej w `data/spirits`, więc stoi na liście bez karty i bez kształtu na mapie (obejmuje tylko część Piemontu).
- Źródła: **karta techniczna oznaczenia „Grappa”** (załącznik do dekretu Mipaaf z 28 stycznia 2016, GU nr 31 z 8 lutego 2016, `https://www.gazzettaufficiale.it/eli/id/2016/02/08/16A00865/sg`) dla destylacji (para albo woda w alembiku, tryb ciągły i okresowy, poniżej 86%, do 25 kg osadów winnych na 100 kg wytłoczyn, bez dodatku alkoholu), rozcieńczania (minimum 37,5%), cukru (20 g/l), karmelu, starzenia i dopisków; it.wikipedia „Grappa” dla trzech rodzajów wytłoczyn, pestek i szypułek, porównania z brandy, „giovane” i „aromatica” (oznaczone gwiazdką na planszy), pochodzenia słowa i temperatur; `data/spirit-ig-eambrosia.json` dla nazw.
- Pominięte celowo: frakcje destylacji (głowa, serce, ogon; nie ma ich w źródłach), historia i nazwy destylarni (akapity artykułu bez przypisów, jedno zdanie z „senza fonte”), „Grappa di Marsala” (artykuł i dekret ją wymieniają, w naszej kopii rejestru eAmbrosia z 6 grudnia 2026 jej nie ma), wzmianka o Szwajcarii (artykuł sam sobie przeczy), typowa moc 40–60% (bez przypisu), nazwy destylatów z wytłoczyn w innych krajach (lista z błędem). Artykuł daje „invecchiata” przy 12 i przy 18 miesiącach; plansza idzie za kartą techniczną.
- Sprawdzone na serwerze deweloperskim (1280 i 390 px): bez błędów w konsoli, bez przewijania w poziomie, „Go deeper” z karty Grappa trentina otwiera planszę z zaznaczoną nazwą, klik w nazwę otwiera kartę napoju, karta wina (Barolo) nie dostaje tej planszy. `npm run build` przechodzi.
- Zrzuty: `docs/ux-handoff/screens/drinks/grappa-d-aged.png`, `grappa-m.png`.
- Następna z tej listy: Aperitivo, najlepiej razem z amari (12 wpisów zamiast 5).

## Później

- Koktajle (Spritz, Negroni, Bellini, Americano): przepisy z napojów z bazy, miejsce powstania ze źródeł.
- Piwo rzemieślnicze i inne napoje bez oznaczeń.
