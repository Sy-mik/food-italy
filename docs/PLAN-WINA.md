# Plan: zakładka „Wine” (do realizacji w Claude Code)

> **Zakres rozszerzony 6 grudnia 2026:** zakładka obejmuje teraz wino i inne napoje i nazywa się „Drinks” (`/drinks/`). Kroki N1–N4 i zmiany w krokach 5–10 opisuje `PLAN-NAPOJE.md`.

*6 grudnia 2026. Osobna zakładka z winami włoskimi, zbudowana tak jak część z jedzeniem: mapa regionów → prowincji → miejscowości, karta wina, lista, wyszukiwarka, „Tried / Want”, warstwy mapy i plansze objaśnień. Ten plik jest listą zadań. Odhaczaj kroki i dopisuj „Stan” pod sekcją, tak jak w `PLAN-UX.md`.*

## Decyzje, na których stoi plan

**Wszystkie sześć zatwierdzone przez Szymona 6 grudnia 2026, w wariantach rekomendowanych.**

1. **Architektura: druga strona Vite, a nie tryb w tej samej aplikacji.**
   - Decyzja: `wine/index.html` + `src/wine/main.ts`, czyli adres `/food-italy/wine/`. Przełącznik „Food | Wine” w nagłówku to zwykłe linki, a zmiana zakładki przeładowuje stronę.
   - Dlaczego: 29 modułów importuje dania wprost z `src/data.ts` (`main.ts`, `panel.ts`, `search.ts`, `listview.ts`, `map-layers.ts`, `map-plots.ts`, `progress.ts`, `visited.ts`, paszport, objaśnienia…). Tryb w jednej aplikacji wymagałby przepisania ich wszystkich na typ ogólny („wpis”) i ryzykowałby regresje w działającej części z jedzeniem.
   - Druga strona korzysta tylko z modułów, które nie wiedzą nic o daniach: tokeny i style, geodane i projekcja, bottom sheet, punktacja wyszukiwarki, rama objaśnień, magazyn „Tried / Want”. Te moduły najpierw wydzielamy (krok 0).
   - Alternatywa: tryb w tej samej aplikacji, gdzie mapa zostaje na miejscu, a zmienia się tylko treść. To płynniejsze przejście, ale wymaga refaktoru o skali całego `PLAN-UX`. Można do tego wrócić, gdy wino się sprawdzi.
2. **Wino może należeć do kilku regionów.** Dania mają jeden region (ograniczenie z `ZALOZENIA.md` §6), ale strefy win często przekraczają granice regionów. Plik jest jeden na region główny, a pole `alsoIn: string[]` dopisuje kolejne regiony. Wino pokazuje się w każdym z nich. Model dań się nie zmienia.
3. **Postęp osobno od dań.** Używamy osobnych kluczy w localStorage (`flavours-of-italy:wine-marks:v1`, `flavours-of-italy:wine-visited:v1`), więc licznik paszportu dań `0/20` się nie zmienia. Wino ma własną „Cellar book” w tej samej konwencji (krok 8). **Bez nowych mechanik gry**: tylko „Tried / Want” i pieczątki, zgodnie z regułą z `PLAN-UX.md`.
4. **Wyszukiwarka osobno na każdej stronie.** Na stronie win szukamy win, szczepów (z synonimami), miejscowości i regionów. Na stronie dań przybywa najwyżej podpowiedź „Also in Wine: …” (krok 7).
5. **Wielkość kanonu.** Propozycja: 5 win na region, razem 100, a na start 3–6 win na region, podobnie jak 71 dań na początku części z jedzeniem.
6. **Alkohol.** Strona ma charakter informacyjny, więc nie dajemy bramki wieku, tylko jedno zdanie „Enjoy responsibly” w stopce panelu startowego.

## Zasady pracy

- Jeden krok to jeden commit, kroki w kolejności. Inne sesje edytują repo równolegle: stage'ujemy tylko wskazane pliki.
- Po każdym kroku `npm run build`, które obejmuje też walidator win od kroku 2.
- Sprawdzenie wzrokowe tak jak w `PLAN-UX.md`: `node docs/ux-handoff/shoot.mjs`, desktop 1440×900 i telefon 390×844. Zrzuty strony win zapisujemy w `docs/ux-handoff/screens/wine/`.
- **Część z jedzeniem nie może się zmienić**, poza nagłówkiem (krok 1) i mostem do wina (krok 7). Przy krokach 0, 1 i 7 porównujemy zrzuty dań przed zmianą i po niej.
- UI i treści po angielsku, komentarze i dokumentacja po polsku.
- **Niczego nie zmyślamy.** Każde wino ma co najmniej jedno źródło. Liczb (ile DOCG, które strefy przekraczają granice) nie wpisujemy z pamięci, tylko sprawdzamy w źródłach:
  - rejestr UE eAmbrosia (oficjalne nazwy i status DOP/IGP),
  - lista denominacji i *disciplinari* na stronie MASAF (ministerstwo rolnictwa),
  - strony konsorcjów,
  - it.wikipedia jako źródło uzupełniające.

---

## Krok 0. Wydzielenie wspólnych modułów (bez zmian w zachowaniu)

Do wydzielenia są tylko rzeczy niezależne od dań:
- `src/map/geo.ts`: projekcja (`geoConicConformal`, parametry z `main.ts`), `loadTopo`, `mainland`, `interior` (polylabel z cache), typy `RegionProps` i `ProvProps`.
- `src/taste.ts`: `hexSvg` przyjmuje listę osi (klucz, etykieta). Dania dalej przekazują swoje osie, a wino dostaje własne w kroku 2. (W realizacji: osobny `src/hex.ts`, patrz „Stan”.)
- `src/progress.ts` i `src/visited.ts`: fabryka `createMarks(key)` i `createVisited(key)`. Dotychczasowe eksporty zostają jako instancje dla dań, z tymi samymi kluczami.
- `src/search.ts`: część z punktacją (`tokenScore`, normalizacja, podświetlanie) do `src/search-core.ts`. Indeks dań zostaje w `search.ts`.
- `src/bottom-sheet.ts` i `tokens.css` są już niezależne od dań, więc nic w nich nie robimy.

**Gotowe, gdy:** build przechodzi; zrzuty dań (start, region, karta tagliatelle, lista, paszport) na desktopie i telefonie wyglądają jak przed zmianą; zawartość localStorage starego profilu dalej działa.

**Stan (6 grudnia 2026): zrobione.**
- `src/map/geo.ts`: `createProjection`, `loadTopo`, `loadRegions` (regiony, siatka granic, odcienie lądu), `loadProvinces`, `mainland`, `createInterior` (z `clear()` po zmianie projekcji). `main.ts` już ich nie definiuje.
- Wykres profilu trafił do osobnego `src/hex.ts` (`hexSvg(wartości, osie, vs?, etykieta)`), a nie do `taste.ts` jak w planie. Powód: `taste.ts` importuje dania i wyszukiwarkę dań, więc strona win wciągnęłaby całą bazę dań.
- `src/store/marks.ts` (`createMarks(klucz)`) i `src/store/visited.ts` (`createVisited(klucz, znane id, dawny zapis?)`). `progress.ts` i `visited.ts` to instancje dla dań z tymi samymi kluczami i tymi samymi eksportami, więc reszta kodu się nie zmieniła.
- `src/search-core.ts`: `norm`, `words`, `esc`, `nameScore`, `aliasScore`, `highlight` i `initCombobox` (strzałki, Enter, Esc, mysz, skrót „/”). W `search.ts` zostały indeks dań, punktacja pól dań i wygląd wyników.
- Sprawdzenie: zrzuty przed i po (26 ekranów, desktop i telefon, z zapisanym postępem w localStorage) porównane piksel po pikselu. Desktop bez różnic poza animacją sceny 8-bit. Na telefonie różnice to przesunięcie sheetu o ok. 1 px, takie samo jak między dwoma zrzutami wersji sprzed zmian. Test klikania („Tried it” zapisuje znacznik i odwiedziny, licznik paszportu `1/20`, „/” i Enter w wyszukiwarce) daje ten sam wynik przed zmianą i po niej.

---

## Krok 1. Szkielet strony win i przełącznik Food | Wine

- `wine/index.html` z tym samym układem co `index.html`: nagłówek, mapa, pasek nad mapą, sheet, dolny pasek na telefonie. Do tego `src/wine/main.ts`.
- `vite.config.ts`: `build.rollupOptions.input` = `{ main: 'index.html', wine: 'wine/index.html' }`.
- Przełącznik **Food | Wine** w nagłówku obu stron, obok logo, jako segmentowany przycisk (`aria-current` na bieżącej zakładce). Linki budujemy z `import.meta.env.BASE_URL`, żeby działały lokalnie i pod `/food-italy/`. Na telefonie przełącznik stoi w nagłówku obok lupy, a dolny pasek zostaje bez zmian.
- Strona win na razie rysuje samą mapę regionów (z modułów z kroku 0) i panel startowy „Wine is coming”.
- Sprawdzić, czy przeładowanie po wdrożeniu przy nieaktualnych nazwach plików (commit `d62f875`) obejmuje też drugą stronę.

**Gotowe, gdy:** na produkcji działają `/food-italy/` i `/food-italy/wine/`, a przełącznik prowadzi w obie strony na desktopie i telefonie; zrzuty dań różnią się tylko przełącznikiem w nagłówku.

**Stan (6 grudnia 2026): zrobione i sprawdzone na produkcji** (przejście Food → Wine → Food pod `sy-mik.github.io/food-italy/` na desktopie i telefonie).
- `wine/index.html` (klasa `wine` na `<body>`), `src/wine/main.ts`, `src/wine/wine.css`. Strona rysuje mapę regionów (morze, cień, odcienie lądu, granice, nazwy regionów, dymek z nazwą) z `src/map/geo.ts` i pokazuje panel „Wine is coming”. Na razie bez zoomu, wyszukiwarki, filtrów i dolnego paska (na telefonie `--tabbar-h: 0`, więc karta sięga do dołu ekranu).
- Pakiet strony win ma 2,4 kB JS i nie wczytuje danych dań. Style bazowe (`tokens.css`, `style.css`) Vite wydziela do wspólnego pliku obu stron.
- Przełącznik `.domain-switch` stoi za logo na obu stronach. Linki to `%BASE_URL%` i `%BASE_URL%wine/` (Vite podstawia ścieżkę w HTML). Na telefonie stoi między logo a lupą i „Flavours of Italy” dalej mieści się w całości na 390 px.
- Sprawdzone na buildzie z `BASE_PATH=/food-italy/` (`vite preview`): przejście Food → Wine → Food na desktopie i telefonie, bez błędów w konsoli. Zrzuty: `docs/ux-handoff/screens/wine/step1-*.png`.
- Przeładowanie przy nieaktualnych nazwach plików (`vite:preloadError` w `src/explainers/index.ts`) na stronie win na razie nie jest potrzebne, bo nie ma ona plików wczytywanych później. Gdy dojdą plansze win (krok 10), trzeba je podpiąć także tutaj.

---

## Krok 2. Model danych i walidator

**Pliki:**
- `data/wines/NN-region.json`, jeden plik na region główny, z tymi samymi kodami ISTAT co `data/regions`.
- `data/grapes.json` ze szczepami.
- `src/wine/schema.ts` ze schematami zod.
- `src/wine/data.ts`: wczytywanie przez `import.meta.glob`, tak jak w `src/data.ts`.

**`WineSchema`:**

| Pole | Opis |
|---|---|
| `id` | kebab-case, unikalne także względem `id` dań, bo linki między zakładkami są po `id` |
| `name` | `{ it, en? }` |
| `denomination` | `DOCG` · `DOC` · `IGT` |
| `style` | `red` · `white` · `rosato` · `sparkling` · `frizzante` · `sweet` (passito, vendemmia tardiva) · `fortified`. Pełni rolę kategorii dania: ma kolor i ikonę |
| `grapes` | `{ grape: id z grapes.json, note? }[]`, np. „min. 85%” tylko wtedy, gdy podaje to *disciplinare* |
| `provinces` / `coords` / `place` | ta sama kolejność pierwszeństwa co u dań (`ZALOZENIA.md` §4) |
| `alsoIn` | dodatkowe regiony (decyzja 2) |
| `featured`, `canon` | jak u dań |
| `taste` | profil 0–5 na 6 osiach: `sweetness`, `acidity`, `tannin`, `body`, `alcohol`, `aroma`; w karcie z podpisem „Estimated”, jak u dań |
| `pairs` | `id` dań z `data/regions` (most do części z jedzeniem) |
| `description.en` | zwięźle i bez ocen |
| `sources` | co najmniej jedno, a przy `denomination` jedno źródło urzędowe (eAmbrosia albo MASAF) |
| `icon`, `explainer`, `scene` | opcjonalne, jak u dań |

**`GrapeSchema`:** `id`, `name`, `colour` (`red` | `white`), `synonyms` (np. lokalne nazwy tego samego szczepu, ze źródłem), `sources`.

**Walidator** `scripts/check-wines.ts`, dopięty do `npm run build` (w realizacji `npm run check:wines`, patrz „Stan”):
- schemat i unikalność `id`, także względem dań,
- prowincje leżą w regionie głównym albo w jednym z `alsoIn`,
- szczepy istnieją,
- `pairs` wskazują istniejące dania,
- kanon ma najwyżej 5 win na region,
- `--links` sprawdza źródła.

**Gotowe, gdy:** walidator przechodzi na 2–3 próbnych winach i odrzuca celowo zepsuty plik (zła prowincja, nieznany szczep, nieznane danie w `pairs`).

**Stan (6 grudnia 2026): zrobione.**
- Pliki: `src/wine/styles.ts` (style, poziomy oznaczeń, domeny źródeł urzędowych), `src/wine/schema.ts` (`WineSchema`, `WineFileSchema`, `GrapeSchema`), `src/wine/data.ts` (`wines`, `grapes`, `winesByRegion` z uwzględnieniem `alsoIn`), `data/grapes.json`, `data/wines/NN-region.json`.
- Walidator to osobny skrypt `npm run check:wines` (z `--links`), dopięty do `npm run build` zaraz po `npm run check`. Nie jest częścią `npm run check`, bo `npm run check -- --links` przekazałby flagę tylko ostatniemu skryptowi.
- Trzy próbne wina, fakty z it.wikipedia (sprawdzone 6 grudnia 2026): Barolo (DOCG, Nebbiolo 100%, CN), Chianti Classico (DOCG, Sangiovese min. 80%, FI i SI), Prosecco (DOC, Glera min. 85%, 9 prowincji Veneto i Friuli-Wenecji Julijskiej, `alsoIn: ["06"]`). `pairs` tylko do dań, które pasują do potraw wymienionych w źródle (np. brasato al Barolo, sarde in saor i moeche do Prosecco jako ryby i skorupiaki).
- Kontrola na zepsutym pliku: walidator zgłosił nieznany styl, region główny powtórzony w `alsoIn`, prowincję spoza regionów wina, nieznaną prowincję, `alsoIn` bez prowincji w tym regionie, nieznany szczep, nieznane i powtórzone danie w `pairs`, id zajęte przez danie i zduplikowane id.
- Odstępstwo: brak źródła urzędowego (eAmbrosia albo MASAF) to na razie **ostrzeżenie**, a nie błąd. Strony eAmbrosii to aplikacja, której adresy trzeba znaleźć ręcznie; uzupełniamy je przy treści w kroku 4 i wtedy zmieniamy ostrzeżenie na błąd.
- Profil smaku (`taste`) w próbnych winach pominięty: pole jest opcjonalne, a szacunki dochodzą razem z treścią.

---

## Krok 3. Style win: tokeny i ikony

- `src/wine/styles.ts`: nazwy stylów w UI (po angielsku), tak jak `src/categories.ts`.
- Tokeny `--wine-<styl>` i `--wine-<styl>-on` w `src/tokens.css` oraz tabela w `docs/STYL.md`. Kolory muszą się różnić odcieniem i jasnością, także przy daltonizmie. Tekst na nich ma mieć kontrast co najmniej 4,5:1. Czerwone, różowe i słodkie wina łatwo zlewają się w jeden bordo, więc przed wpisaniem do tokenów trzeba je rozsunąć i sprawdzić w symulacji daltonizmu.
- Ikony `src/wine/icons/*.svg` w systemie ikon dań: viewBox 64×64, kontur `#3b2a1e`. Po jednej na styl (sylwetki butelek i kieliszków), a pieczątka wina to krążek w kolorze stylu, tak jak pieczątka dania. `check:icons` obejmuje nowy katalog.
- Język graficzny: plakat/ricettario (reguła trzech języków z `PLAN-UX.md`), bez fontu pikselowego.

**Gotowe, gdy:** strona próbna (albo panel startowy win) pokazuje wszystkie style obok siebie; kontrasty są wpisane w `STYL.md`; `check:icons` przechodzi.

**Stan (6 grudnia 2026): zrobione.**
- Tokeny `--wine-<styl>` i `--wine-<styl>-on` w `src/tokens.css`, tabela z kontrastami w `docs/STYL.md`. Kolory wybrane skryptem: kontrast tekstu (WCAG) i ΔE w symulacji trzech rodzajów daltonizmu. Najmniejszy kontrast to 4,8:1 (sweet), najbliższa para ma ΔE 14 (rosato/sweet w tritanopii). Wcześniejsza wersja sparkling (`#3b7ea1`) miała 4,48:1, więc ją przyciemniłem.
- 7 ikon w `src/wine/icons`: kieliszek czerwonego, różowego i (węższy) białego, flet z bąbelkami (sparkling), butelka z korkiem na sznurku (frizzante), mały kieliszek i grono (sweet), karafka z kieliszkiem (fortified). Paleta: `WINE_ICON_PALETTE` (paleta dań i 7 kolorów wina, szkła i butelki). `check:icons` sprawdza oba katalogi.
- `src/wine/stamp.ts`: `wineStamp(styl, rozmiar?, ikona?)` na klasie `.dish-icon`, więc wygląda jak pieczątka dania, i `wineVars(styl)`.
- Panel startowy strony win pokazuje legendę „Wine styles” (pieczątka i nazwa na kolorze stylu). Zrzut: `docs/ux-handoff/screens/wine/step3-styles.png`.

---

## Krok 4. Treść startowa

- 3–6 win na region, w każdym regionie co najmniej jedno DOCG, jeśli region je ma. Kanon (`canon`) wybieramy dopiero przy kroku 8, gdy treści jest więcej.
- Kolejność pracy: najpierw lista denominacji regionu z eAmbrosii albo MASAF, potem wybór, potem opis i szczepy z *disciplinare*, a na końcu `pairs` tylko do dań, które już są w bazie.
- Opisy po angielsku, krótkie, bez not degustacyjnych z przewodników (prawa autorskie i oceny).
- Wina z kilku regionów: `alsoIn` wpisujemy tylko wtedy, gdy źródło urzędowe to potwierdza.

**Gotowe, gdy:** każdy region ma 3–6 win; `npm run check -- --links` przechodzi; co najmniej połowa win ma `pairs`.

**Stan (6 grudnia 2026): zrobione, z dwoma odstępstwami.**

- 76 win w 20 plikach (`data/wines/NN-region.json`) i 62 szczepy w `data/grapes.json`. W każdym regionie, który według listy MASAF ma DOCG, jest co najmniej jedno DOCG.
- Źródła: przy każdym winie lista MASAF (poziom i regiony sprawdza walidator, część 1 kroku, `data/wine-dop-masaf.json`) i artykuł it.wikipedia (szczepy z procentami z *disciplinare*, prowincje, wersje, potrawy). Kolor szczepu („bacca bianca / nera”) jest wzięty z artykułu o szczepie. Gdy szczep nie ma własnego artykułu (Cortese, Petit Rouge, Carignano), źródłem jest artykuł o winie, które go wymienia.
- Valle d'Aosta ma jedno DOC, więc cztery wina to jego podstrefy (Donnas, Torrette, Enfer d'Arvier, Blanc de Morgex et de La Salle) z polem `dop: "Valle d'Aosta"`. Tak samo Cinque Terre Sciacchetrà.
- `alsoIn` tam, gdzie lista MASAF podaje kilka regionów: Lugana (03, 05), Colli di Luni (07, 09), Orvieto (10, 12), Prosecco (05, 06).
- `pairs` tylko wtedy, gdy artykuł wymienia potrawę lub jej rodzaj, który pasuje do dania z bazy (np. Soave i bigoli, Lambrusco di Sorbara i tortellini, Vin Santo i cantuccini, Moscato di Pantelleria i cannolo).
- Odstępstwo 1: `pairs` ma 14 z 76 win, a nie połowa. Większość artykułów podaje tylko ogólniki („carni rosse, formaggi stagionati”) albo ma puste sekcje, a dopisywanie par bez źródła łamie regułę „nic zmyślonego”. Pary dojdą z kolejnymi źródłami (np. strony konsorcjów).
- Odstępstwo 2: Molise ma 2 wina, a Friuli-Venezia Giulia 2 własne i Prosecco z `alsoIn`. Artykuły o Molise DOC, Collio i Friuli Isonzo nie podają szczepów z udziałem, więc ich nie dodaliśmy.
- `npm run check:wines -- --links`: 23 linki do Wikipedii skończyły się błędem sieci w `fetch` (prawdopodobnie ograniczenie liczby zapytań). Wszystkie 23 sprawdzone ponownie przez curl zwracają 200.

---

## Krok 5. Mapa i karta wina

**Mapa**, według zasady „Capitals, not pins”:
- Na widoku kraju są **obszary winiarskie**, nie pinezki: krótka lista nazwanych miejsc w `src/wine/areas.ts` (np. jedna znana miejscowość lub obszar na region, wybór z treści z kroku 4), rysowana tak jak stolice. Kliknięcie przybliża region.
- Po przybliżeniu regionu pojawiają się pieczątki win w miejscu `coords`, potem w prowincji, a na końcu w regionie. Grupowanie blisko leżących pieczątek działa tak jak u dań.
- Otwarte wino wyróżnia swój region (i regiony z `alsoIn`) oraz prowincje, w tych samych tokenach co w kroku 2 `PLAN-UX` (`--map-selected-stroke`, `--map-dim`).
- Filtry na pasku nad mapą: styl i denominacja.

**Panel** (`src/wine/panel.ts`): start → region → prowincja → karta wina. Karta w kolejności karty dania (krok 4 `PLAN-UX`):
1. ← powrót
2. pieczątka, nazwa, druga nazwa
3. styl i plakietka DOCG/DOC/IGT
4. ✓ Tried it / ☆ Want to try i linia „Piedmont · 0 of 5 tried”
5. opis
6. szczepy (chipy, kliknięcie pokazuje inne wina z tego szczepu)
7. profil smaku (sześciokąt z kroku 0, osie wina)
8. **Pairs with**: pieczątki dań, link do `../#dish/<id>`
9. Go deeper (od kroku 10)
10. Keep exploring: to samo DOCG, ten sam szczep, sąsiedni region
11. Region / From i Sources

**Adresy:** `#wine/<id>`, `#region/<kod>`, `#map/<warstwa>`. Na osobnej stronie nie kolidują z `#dish/…`.

**Gotowe, gdy:** zrzuty strony win (start, region, karta wina) na desktopie i telefonie; widok kraju bez pinezek; link „Pairs with” otwiera właściwe danie na stronie dań.

**Stan (6 grudnia 2026): zrobione dla win i innych napojów (`PLAN-NAPOJE.md`), z odstępstwami.**

- `src/wine/main.ts`: mapa z przybliżaniem (d3-zoom, jak strona dań), prowincje po przybliżeniu, kliknięcie regionu przybliża go i otwiera listę, przycisk ⌂ wraca do Włoch. Kod mapy jest skopiowany i uproszczony w `src/wine/`, bez zmian we wspólnych plikach, więc strona dań się nie zmieniła.
- **Widok kraju bez pinezek**: tylko regiony i nazwy. Pieczątki napojów (wspólna klasa `.marker`) pojawiają się dopiero po przybliżeniu.
- `src/wine/place.ts`: miejsce pieczątki bez wymyślonych współrzędnych: `coords` (na razie nikt ich nie ma), potem środek prowincji z `provinces` w danym regionie (średnia, gdy jest ich kilka), a na końcu punkt wewnątrz regionu. Napój z `alsoIn` ma pieczątkę w każdym regionie. Punkty bliżej niż 14 jednostek mapy łączą się w jedną siatkę (np. Valle d'Aosta: sześć napojów w jednym miejscu).
- `src/wine/panel.ts`: start (liczby, regiony, legenda rodzajów, „Enjoy responsibly”, źródła granic) → region (wina i inne napoje osobno) → prowincja → karta. Karta: pieczątka, nazwa, styl lub rodzaj, plakietka (DOCG/DOC, IG albo Brand), opis, szczepy lub „Made from”, „Pairs with”, „Keep exploring” (ten sam szczep albo rodzaj, następny w regionie), fakty (regiony, skąd, producent i rok marki, oznaczenie) i źródła z czytelnymi podpisami (MASAF, eAmbrosia, Wikipedia).
- **„Pairs with”** wczytuje dania dopiero przy otwarciu karty z parami (`import('../data')`); w buildzie strona napojów nie ładuje paczki dań na starcie. Link prowadzi do `…/#dish/<id>` na stronie dań (sprawdzone: Soave → Bigoli in salsa).
- Adresy: `#drink/<id>`, stary `#wine/<id>` (np. `/wine/#wine/barolo` po przekierowaniu otwiera Barolo) i `#region/<kod>`.
- Filtr nad mapą: rodzaje napojów (Wine, Grappa, Liqueur, Vermouth, Aperitivo bitter, Amaro). Pierwsze kliknięcie pokazuje tylko wybrany rodzaj, kolejne przełączają.
- Odstępstwa:
  - brak `src/wine/areas.ts` (nazwane obszary na widoku kraju): w repo nie ma źródłowych współrzędnych miejscowości; widok kraju ma same regiony, co spełnia warunek „bez pinezek”;
  - filtr tylko według rodzaju, bez denominacji;
  - na karcie nie ma profilu smaku (żaden wpis nie ma `taste`), „Tried / Want” z licznikiem (krok 8) ani „Go deeper” (krok 10);
  - siatka nie usuwa wszystkich nakładań przy bardzo dużym i bardzo małym zoomie; wystarcza w widoku regionu.
- Zrzuty: `docs/ux-handoff/screens/drinks/s5-*.png` (start, region, karta Barolo, Campari, pary Soave, Valle d'Aosta; desktop i telefon).

---

## Krok 6. Lista i wyszukiwarka

- Lista win (`src/wine/listview.ts`): grupowanie po regionie, stylu, szczepie i „Mine”.
- Wyszukiwarka na `search-core.ts` z kroku 0. Indeks obejmuje wina, szczepy z synonimami (wpisanie nazwy lokalnej znajduje szczep i jego wina), miejscowości i regiony.

**Gotowe, gdy:** wpisanie synonimu szczepu ze `grapes.json` zwraca szczep i jego wina; lista na telefonie otwiera kartę jako osobną stronę, tak jak u dań.

**Stan (6 grudnia 2026): zrobione, z jednym odstępstwem.**

- `data/grapes.json`: 17 szczepów ma `synonyms`, wyłącznie z pola „sinonimi” w infoboksie artykułu it.wikipedia, który już był ich źródłem. Wziąłem nazwy używane we Włoszech albo powszechnie znane (np. Spanna i Chiavennasca → Nebbiolo, Zinfandel → Primitivo, Granaccia → Cannonau, Calabrese → Nero d'Avola), a pominąłem długie listy rzadkich nazw.
- `src/wine/search.ts` na `search-core.ts`: napoje (nazwy, miejsce, regiony, styl lub rodzaj, oznaczenie, producent, składniki, szczepy, opis), szczepy z synonimami i regiony. „spanna” i „chiavennasca” zwracają Nebbiolo (z dopiskiem „also: …”), a pod nim jego wina; „novara” zwraca Campari, „rhubarb” Aperol.
- Nowy widok w panelu: **strona szczepu** (`#grape/<id>`): kolor, inne nazwy, wszystkie wina z tym szczepem i źródło; na mapie podświetlone regiony tych win. Szczepy na karcie wina są przyciskami do tej strony.
- `src/wine/listview.ts`: lista z grupowaniem po regionie (napój z `alsoIn` w każdym swoim regionie), rodzaju (w kolejności legendy) i szczepie (napoje spoza winogron na końcu), skok do sekcji, filtr rodzajów w nagłówku listy. Ustawienia widoku: `flavours-of-italy:drinks-view:v1`, osobno od strony dań.
- Telefon: karta otwarta z listy jest osobną stroną (te same klasy `view-list` / `dish-page` co u dań), przycisk „← List” wraca do listy. Przełącznik Map | List jest widoczny na telefonie, bo dolnego paska jeszcze nie ma.
- Odstępstwo: brak grupowania „Mine”; dojdzie razem z postępem w kroku 8. Miejscowości w indeksie to pola `place`; osobnej bazy miejscowości nie ma.
- Zrzuty: `docs/ux-handoff/screens/drinks/s6-*.png`.

---

## Krok 7. Most Food ↔ Wine

- Lekki moduł `src/wine/pairs-index.ts` czyta tylko `data/wines/*.json` i buduje indeks odwrotny: danie → wina, które je wskazują w `pairs`. Strona dań importuje tylko ten moduł, bez reszty kodu win.
- W karcie dania przybywa sekcja **„Wine with it”** (pieczątki win, link do `wine/#wine/<id>`), przed „Keep exploring”. Bez par sekcja się nie pokazuje.
- Opcjonalnie: wyszukiwarka dań pokazuje na końcu „Also in Wine: …” dla trafień w nazwy win.
- To spełnia punkt „wino do dania” z `ZALOZENIA.md` §7.

**Gotowe, gdy:** karta dania z parą ma sekcję i link działa na produkcji; karta dania bez pary wygląda jak przed zmianą; rozmiar głównego pakietu dań urósł tylko o indeks par.

**Stan (6 grudnia 2026): zrobione, z odstępstwem na korzyść rozmiaru.**

- `src/wine/pairs-index.ts`: indeks odwrotny danie → napoje (wina i inne napoje, `PLAN-NAPOJE.md`) z pól `pairs`. Sekcja nazywa się **„Drink with it”**, stoi przed „Keep exploring”, pieczątki w kolorze stylu lub rodzaju, link do `drinks/#drink/<id>`.
- Odstępstwo: zamiast importu statycznego `src/panel.ts` wczytuje indeks przez `import()` dopiero przy otwarciu karty dania (osobny kawałek ok. 2,6 kB plus dane napojów). Główny pakiet dań urósł o kilkadziesiąt bajtów, a nie o cały indeks. Sekcja pojawia się chwilę po karcie; bez par zostaje ukryta, więc karta bez pary wygląda jak wcześniej.
- `a.dish-row` w `src/style.css`: wiersz-link wygląda jak wiersz-przycisk (wspólna reguła dla obu stron).
- Sprawdzone lokalnie: Brasato al Barolo → Barolo, Bigoli in salsa → Soave, Carbonara bez sekcji. **Na produkcji** (6 grudnia 2026) link z karty Brasato al Barolo otwiera kartę Barolo na stronie napojów. Porównanie zrzutów strony dań przed krokami 7–8 i po nich: zmienia się tylko karta z parą (nowa sekcja przesuwa treść niżej); reszta różnic to szum, taki sam jak przy porównaniu tej samej wersji ze sobą. Par jest na razie 14 (tylko wina); więcej przybędzie razem z danymi.
- Wyszukiwarka dań bez „Also in Drinks” (punkt opcjonalny, pominięty).
- Zrzuty: `docs/ux-handoff/screens/drinks/s7-*.png`.

---

## Krok 8. Tried / Want i „Cellar book”

- „Tried / Want” na `createMarks('flavours-of-italy:wine-marks:v1')` z kroku 0. Postęp regionu liczony z kanonu win.
- Wybór kanonu: 5 win na region (decyzja 5), wpisany do danych, pilnowany przez walidator.
- **Cellar book**: wariant paszportu w ramie objaśnień (krok 5 `PLAN-UX`), ze stroną na region, pieczątkami i licznikiem w dolnym pasku i nagłówku strony win. Paszport dań jest związany z daniami (`passport/rules.ts`), więc najpierw sprawdzić, czy da się sparametryzować reguły listą wpisów i magazynem znaczników. Jeśli to za dużo, Cellar book dostaje własne, krótsze reguły w `src/wine/cellar/`.
- Bez odznak i rang na start. Bez nowych mechanik.

**Gotowe, gdy:** oznaczenie wina nie zmienia licznika paszportu dań i odwrotnie; Cellar book otwiera się jednym dotknięciem z dolnego paska na telefonie.

**Stan (6 grudnia 2026): zrobione dla wszystkich napojów (`PLAN-NAPOJE.md`).**

- Klucz znaczników to `flavours-of-italy:drinks-marks:v1` (decyzja 2 z `PLAN-NAPOJE.md`), a nie `wine-marks:v1` z pierwszej wersji tego kroku. `src/wine/progress.ts` na wspólnym `createMarks`.
- **Kanon: 86 pozycji** (`canon: true` w danych), według stałej reguły zamiast ręcznego wyboru: w każdym regionie najwyżej 3 wina (DOCG przed DOC przed IGT, w kolejności pliku), potem najwyżej 2 inne napoje (IG przed markami), a gdy zostaje miejsce, dopełnienie z reszty w tej samej kolejności. Region z mniej niż 5 napojami ma w kanonie wszystkie (Friuli 3, Umbria 3, Apulia 3, Molise 2, Liguria, Marche, Lazio, Basilicata, Calabria po 4). Liczone po regionie głównym, tak jak w walidatorze (`alsoIn` się nie liczy).
- Walidator: region musi mieć pełny kanon (5 albo wszystkie napoje), więc żadna strona Cellar book nie ma 0/0. Test negatywny (Molise bez jednego `canon`) daje błąd.
- Karta napoju: „Tried it / Want to try” (klasy `.mark-row` z kart dań) i licznik regionu „x of 5 in the cellar book”; nazwa regionu otwiera jego stronę w Cellar book. Napój spoza kanonu ma dopisek „not in the canon”.
- **Cellar book** (`src/wine/cellar.ts`): własne, krótkie reguły zamiast parametryzacji `src/passport/` (ten jest związany z daniami i wspólny z innymi sesjami). Rama plansz (`.xp-overlay`, `.xp-bar`, `.xp-x`), zakładki regionów z licznikami, strona regionu z pieczątkami kanonu (spróbowane w kolorze z datą, reszta szara), osobno oznaczone spoza kanonu, link do regionu na mapie, zdanie o regule kanonu. Adres `#cellar/<kod>`, Esc zamyka. Bez odznak i rang.
- Licznik „Cellar book x/86” w nagłówku (desktop) i w nowym **dolnym pasku** na telefonie: Map · List · Cellar book. Zdjęte tymczasowe wyjątki z kroków 1 i 6 (brak paska, wymuszony przełącznik Map | List).
- Lista: grupowanie „Your list” (Want to try, Tried, Not tried yet) i licznik w nagłówku listy.
- Sprawdzone testem: oznaczenie napoju nie zmienia `flavours-of-italy:progress:v1` ani licznika paszportu dań, a oznaczenie dania nie zmienia znaczników napojów; Cellar book otwiera się jednym dotknięciem z dolnego paska; kliknięcie pieczątki otwiera kartę.
- Zrzuty: `docs/ux-handoff/screens/drinks/s8-*.png`.

---

## Krok 9. Warstwy mapy win

Według wzoru `src/map-layers.ts`, ale we własnym module `src/wine/layers.ts`, bo `map-layers.ts` importuje dania:
- **Areas** (domyślna): mapa z kroku 5.
- **Harvest**: kalendarz winobrania i święta wina na bieżący miesiąc, w strukturze `src/explainers/seasons/` (data + `now`). Daty tylko ze źródeł (konsorcja, gminy, organizatorzy).
- **Cellar**: wypełnienie regionu według postępu, jak warstwa „Your passport”.
- **Route**: nitki win (np. jeden szczep przez kilka regionów, metody wina musującego), w kształcie `src/threads-data.ts`, z numerkami i linią.
- Adres `#map/harvest` itd.

**Gotowe, gdy:** każda warstwa działa na desktopie i telefonie, a mapa bez warstwy wygląda jak w kroku 5.

**Stan (6 grudnia 2026): Areas, Cellar i Route zrobione; Harvest odłożony.**

- `src/wine/layers.ts` według wzoru `src/map-layers.ts`, z klasami CSS warstw strony dań (`layer-passport`, `layer-chip`, `layer-thread-line`, `layer-step`). Przełącznik **Areas · Cellar · Routes** w pasku nad mapą (także na telefonie).
- **Cellar**: region wypełniony według postępu w kanonie (krok 8), etykieta „✦ x/5” w regionach z czymś spróbowanym; kliknięcie otwiera stronę regionu w Cellar book. Adres `#map/cellar`.
- **Route**: `src/wine/routes.ts`, 5 tras jednego szczepu przez kilka regionów: Nebbiolo (Piemont, Valle d'Aosta, Valtellina), Sangiovese (Toskania, Umbria), Montepulciano (Marche, Abruzzo, Molise), Aglianico (Kampania, Basilicata), Vermentino (Liguria, Sardynia). Wino jest na trasie tylko wtedy, gdy szczep jest w jego `grapes` jako główny (nie „max.”); walidator to sprawdza. Panel „Routes” z listą, panel trasy z numerowanymi winami (udział szczepu z danych, licznik spróbowanych), na mapie numerki i linia; dwa wina w jednym punkcie (Barolo i Barbaresco w CN) stoją obok siebie. Adresy `#routes` i `#route/<id>`.
- **Harvest** odłożony: wymaga dat winobrania i świąt wina ze źródeł (konsorcja, gminy, organizatorzy) na każdy miesiąc; to osobne zbieranie danych.
- Areas bez zmian względem kroku 5.
- Zrzuty: `docs/ux-handoff/screens/drinks/s9-*.png`.

---

## Krok 10. Plansze objaśnień win

Plansze stoją we wspólnej ramie (`.xp-bar`, „✕ Close”) i w języku ryciny/infografiki. Na każdą planszę jeden commit, a ich lista trafia do menu Explore strony win. Kandydaci, od najprostszego:
1. **Piramida klasyfikacji**: DOCG / DOC / IGT / vino, co gwarantuje każdy poziom, z liczbami z eAmbrosii albo MASAF z datą stanu.
2. **Atlas szczepów**: szczep → regiony i lokalne nazwy (dane z `grapes.json`), na wzór atlasu makaronów.
3. **Jak powstają bąbelki**: metoda klasyczna i metoda Martinotti, z przykładami win z bazy.
4. **Suszenie winogron (appassimento)**: wina z suszonych winogron z bazy.

**Gotowe, gdy:** każda plansza ma źródła, otwiera się z menu Explore i z „Go deeper” w karcie wina.

**Stan (7 grudnia 2026): zrobione, 5 plansz.**

- **Rejestr** `src/wine/explainers/`: `menu.ts` (lista plansz; plansza pokazuje się, gdy istnieje jej `<id>/index.ts`, wykrywane przez `import.meta.glob`; „Go deeper” z `<id>/members.ts` z `MEMBERS: string[]` albo z `forAll`), `index.ts` (`openBoard`, uproszczona kopia `openExplainer` z tą samą ramą `.xp-*` i jednorazowym przeładowaniem przy nieaktualnych plikach), `types.ts` (`MountBoard`, `BoardCtx` z `drinkId` i `openDrink`). Rejestru plansz dań nie importujemy, bo jego ładowarki sięgają po dane dań.
- Adres `#explainer/<id>` albo `#explainer/<id>/<napój>` (karta napoju zostaje pod planszą; zamknięcie przywraca adres panelu). Sekcja **Explore** w panelu startowym i **Go deeper** w karcie napoju.
- **10.1 `classification`, „DOCG, DOC, IGT”:** piramida (podstrefy, DOCG 79, DOC 332, IGT 111, vino) z klamrami DOP/IGP; karta stopnia: co gwarantuje (it.wikipedia DOCG/DOC/IGT), liczba z datą, wina z mapy na tym stopniu, DOCG i DOC według regionów z listy MASAF. Liczba IGT z rejestru eAmbrosia: `data/wine-igp-eambrosia.json` (111 zarejestrowanych, bez 8 unieważnionych; ten sam rejestr ma 411 DOP, tyle co lista MASAF). Go deeper przy każdym winie.
  - Poprawki z 7 grudnia 2026: staż DOC przed DOCG to 7 lat (ustawa 238/2016, art. 33, tekst obowiązujący w Normattiva; it.wikipedia podaje jeszcze 10); podstrefy są także w DOC (art. 29); podpis pod piramidą, że szerokość stopnia to obszar i luźniejsze zasady, a nie liczba win; w karcie wina z mapy pogrupowane według regionów pod słupkiem z listy MASAF i zdanie o pokryciu (wszystkie 79 DOCG i tyle DOC, ile jest na mapie; plansza liczy to na bieżąco z danych, więc liczba rośnie z każdą paczką DOC).
- **10.2 `grape-atlas`:** lista szczepów z filtrem koloru i wyszukiwaniem po synonimach, mapa regionów, w których szczep jest główny (bez „max.”), karta z innymi nazwami i winami. Tylko dane z repo. Go deeper przy każdym winie.
- **10.3 `bubbles`** (inna sesja): 6 wspólnych kroków, przekrój butelki (metoda klasyczna) obok autoklawu (Martinotti), skale ciśnienia i słodyczy; MEMBERS: Franciacorta, Trento, Alta Langa, Oltrepò Pavese Metodo Classico, Prosecco, Asti (tylko wina, których metodę podaje artykuł it.wikipedia, stan 6 grudnia 2026); ciśnienia w autoklawie źródła nie podają, więc go nie ma.
- **10.4 `appassimento`, „Drying the grapes”:** grono na suwaku dni suszenia z pinezkami tylko tam, gdzie źródło podaje czas (Elba Aleatico 10 dni, Moscato di Scanzo 21, Amarone 100 z „Vino passito”, Erbaluce passito ok. 5 miesięcy), trzy sposoby suszenia z it.wikipedia „Vino passito” z winami, których opis je wymienia, Amarone i Recioto (to samo grono, 4–6 g/l i ponad 50 g/l cukru), lista: 13 win z suszonych winogron, 3 z częściowo suszonych, 12 z wersją passito. Go deeper przy 16 winach.
- **Dodatkowa `cantina`, „Inside a cantina”** (ogólna winiarnia bez nazw producentów, zamiast plansz pojedynczych winiarni): przekrój z sześcioma stanowiskami w kolejności ścieżki czerwonej, białej lub rosé, suwak dni maceracji (poniżej doby rosé, 3–5 dni wino młode, 7–21 dni do długiego dojrzewania, do 40 dni), naczynia (terakota, drewno, beton, stal), wykres minimalnego dojrzewania 14 win (razem i w drewnie, z opisów win). Źródła: it.wikipedia „Vinificazione” i „Vino” (rosé). Go deeper przy 14 winach z wykresu.
- Pominięte celowo: fermentacja malolaktyczna (brak w źródle). Kandydaci z `PLAN-NAPOJE.md` (grappa, aperitivo) czekają.

**Następne plansze (pomysły z 7 grudnia 2026, kolejność proponowana):**

1. **10.5 `grape-family`, drzewo genealogiczne szczepów** (pierwsza w kolejce). Rodowody z badań DNA, np. Sangiovese = Ciliegiolo × Calabrese di Montenuovo; Primitivo = Zinfandel = Tribidrag (Crljenak Kaštelanski); Garganega w relacji rodzic–dziecko z wieloma szczepami Południa (Catarratto, Malvasia Bianca di Candia i inne); Nebbiolo z krewnymi z Piemontu i Valtelliny (Freisa, Vespolina); rodzina Moscato.
   - Dane: `data/grapes.json` (94 szczepy) ma dziś tylko nazwę, kolor, synonimy i źródło. Trzeba dodać pole `parents` ze źródłem przy każdej parze (VIVC, it.wikipedia, prace z badań DNA). Część związków to „rodzic albo dziecko” bez znanego kierunku, więc schemat i plansza muszą to rozróżniać, bez dopowiadania kierunku.
   - Forma: graf rodziny z wybranym szczepem w środku (rodzice, dzieci, rodzeństwo), kolor węzła według regionu, klik prowadzi do karty w `grape-atlas`. Go deeper przy winach, których główny szczep ma znanych krewnych.
   - **Stan (7 grudnia 2026): zrobione.** Plansza „Grape families” (`src/wine/explainers/grape-family/`), adres `#explainer/grape-family` albo `#explainer/grape-family/<szczep lub napój>`.
     - Dane w osobnym pliku `data/grape-family.json` (nie w `grapes.json`, bo krewni bywają spoza naszych 94 szczepów): 40 rodowodów (34 naszych szczepów i 6 ich rodziców spoza mapy, np. Muscat rouge de Madère = Moscato bianco × Sciaccarello), 3 mutacje (Pinot bianco, grigio i meunier z Pinot nero), 5 związków „rodzic albo dziecko” bez kierunku, 1 para prowadzona jako jedna odmiana (Turbiana i Verdicchio), 24 krewnych spoza mapy (np. Mantonico bianco, Coccalona nera). Jedyne źródło to katalog VIVC (paszport odmiany, pole „Pedigree confirmed by markers”, oraz lista „Parent - offspring relationship”), stan z 7 grudnia 2026; każdy związek ma adres strony VIVC. it.wikipedia odrzucona: podaje mało i miejscami sprzecznie.
     - Sangiovese: VIVC podaje „different propositions”, więc plansza pisze „Parents: disputed” i nie rysuje rodziców (przykład Ciliegiolo × Calabrese di Montenuovo z pomysłu nie wszedł; w VIVC Ciliegiolo jest dzieckiem Sangiovese). Primitivo = Zinfandel to synonim, nie pokrewieństwo, więc nie ma go w grafie. Nebbiolo ma dwoje dzieci: Freisa i Vespolina.
     - Bez dopasowania do VIVC zostały wpisy niejednoznaczne (Schiava, Greco, Falanghina, Malvasia bianca, Nerello cappuccio, Vernaccia nera, Rossese); związków bez kierunku z krewnymi spoza naszej bazy nie zbieraliśmy.
     - Widok: szczep w środku, rodzice nad nim (z „?” dla nieznanego), rodzeństwo obok (wyliczane ze wspólnych rodziców: pełne albo „shares a parent”), dzieci pod nim, związki bez kierunku łukiem w tym samym rzędzie. Węzeł spoza mapy ma przerywaną ramkę i też daje się wybrać. Karta z opisem słownym i źródłami.
     - Odstępstwo od pomysłu: kolor węzła to barwa jagody (jak w atlasie), a regiony są w podpisie węzła; 20 kolorów regionów byłoby nieczytelne.
     - Przejścia: przycisk „See its wines in the grape atlas” i w atlasie „Its parents and relatives” (`BoardCtx.grapeId`, `BoardCtx.openBoard`). Go deeper („The family of its grape”) przy winach, których główny szczep ma krewnych (`members.ts` liczy to z danych).
     - Walidator (`check:wines`): znane węzły, źródło przy każdym związku, brak pętli, duplikatów i par zapisanych na dwa sposoby, nieużyte węzły spoza mapy.
2. **Grappa** i **Aperitivo**: kandydaci z `PLAN-NAPOJE.md`, poszerzają plansze na całą zakładkę Drinks.
3. **Rok w winnicy**: kalendarz prac od przycinania po winobranie, z możliwym powiązaniem z modułem sezonów.
   - **Stan (7 grudnia 2026): zrobione jako plansza; warstwa mapy Harvest dalej odłożona** (decyzja Szymona: najpierw plansza). Plansza „A year in the vineyard” (`src/wine/explainers/vineyard-year/`), adres `#explainer/vineyard-year[/<napój>]`.
     - Czas w dekadach (36 w roku), bo tak podają źródła. Krzew na drutach rysowany na bieżąco dla wybranej dekady: gołe pędy zimą, przycięty łuk, płacz, pąki, liście, kwiatostany i kwitnienie, zielone jagody, dojrzewanie barwne (kolor według szczepu), skrzynka w czasie zbioru, jesienne liście. Pod rysunkiem pasy faz i suwak; obok karta „teraz” z fazami i pracami, pasek pór zbioru 14 szczepów i wina z mapy z wybranym szczepem jako głównym.
     - Fazy z miesiącami tylko z it.wikipedia „Vitis vinifera”: pąkowanie (od początku marca na ciepłym Południu z wczesnymi szczepami do początku maja na Północy z późnymi), najszybszy wzrost pędów (maj–czerwiec), kwitnienie osobno Południe i równiny Północy, zawiązywanie (koniec maja – połowa czerwca), koniec fazy zielonej (1. połowa lipca – 1. połowa sierpnia), drewnienie pędów (sierpień). Płacz, dojrzewanie barwne, opadanie liści i spoczynek bez miesiąca w źródle, więc tylko w tekście, względem innych faz.
     - Prace w winnicy przypięte do faz, nie do miesięcy: usuwanie odrostów, wyłamywanie podwójnych pędów, odlistnianie przed kwitnieniem i przed zamknięciem grona (Regione Abruzzo, „La potatura verde del vigneto”, PDF), cięcie zimowe (it.wikipedia „Potatura”, artykuł ogólny o cięciu drzew owocowych, nie tylko winorośli). Artykuły „Viticoltura” i „Vendemmia” mają baner o braku przypisów (cięcie raz „zimą”, raz „wczesną wiosną”), więc z nich nic. Prac w piwnicy po miesiącach nie znaleźliśmy w źródle: zamiast nich przycisk do planszy „Inside a cantina”.
     - Pory zbioru z artykułów it.wikipedia szczepów, które podają miesiąc albo dekadę: Chardonnay (z przerywanym sierpniem dla metody klasycznej), Dolcetto, Schiava, Fiano, Corvina, Negroamaro, Montepulciano, Cabernet Sauvignon, Garganega, Greco, Aglianico, Sangiovese (z przerywanym tradycyjnym startem po 29 września), Nebbiolo (z dojrzewaniem barwnym w 2. dekadzie sierpnia), Nerello mascalese (2.–3. tydzień października, czyli 1.–2. dekada). Dodane 7 grudnia 2026: Ansonica („attorno ai primi quindici giorni di settembre”, pierwszy wczesny biały poza Chardonnay), Grechetto gentile (klon Grechetto di Todi/Pignoletto: koniec września) i Grechetto (klon Grechetto di Orvieto: koniec września – początek października), oba z artykułu „Grechetto”. Sprawdzone i bez miesiąca: Pecorino („precoce”), Catarratto („media”), Friulano („medio-precoce”), Durella (2. dekada października, późny), Glera, Pinot bianco, Ribolla gialla, Traminer aromatico, Müller-Thurgau, Falanghina, Arneis, Cortese, Trebbiano. Fiano ma w źródle tylko „wrzesień–październik”, więc blady pas i nie wchodzi do listy „picked now”. Wino z kilku szczepów otwiera planszę na pierwszym głównym szczepie z porą zbioru, w kolejności z danych (np. Monferrato: Dolcetto). Pominięte: Moscato (tylko strona rodziny), Primitivo (anegdota z XVIII wieku), Verdicchio (tylko „III lub IV epoka”), szczepy z samym „wcześnie/późno” (Refosco, Friulano, Pinot grigio, Gaglioppo, Catarratto) i szczepy bez czasu w artykule (m.in. Glera, Barbera, Nero d'Avola, Vermentino, Cannonau). Pasek „Harvest” na osi to rozpiętość tych pór.
     - Przejścia: z karty napoju „When its grapes are picked” (`members.ts`: wina, których główny szczep, bez „max.”, ma porę zbioru); plansza otwiera się wtedy na zbiorze tego szczepu. Z Explore: bieżąca dekada. Link do produktu `grape-harvest` na stronie Seasons (zwykły adres, bez importu modułów dań).
     - Walidator (`check:wines`): znane szczepy, każdy raz, zakresy dekad, dojrzewanie barwne przed zbiorem, źródło z it.wikipedia przy każdej porze.
     - Wygląd (poprawka z 7 grudnia 2026, bez zmian w danych i tekstach): język jak „Inside a cantina” i „Grappa”, czyli ramki tuszem z twardym cieniem, Libre Franklin, nic poniżej 13 px. Rysunek to rząd krzewów (sąsiednie są kopiami środkowego) z konturem tuszem, na tle wzgórz; wypełnia ramkę przy każdej proporcji. Oś czasu jest w tej samej ramce co rysunek: trwająca faza ma pełny kolor i kropkę przy nazwie, pozostałe pasy są blade; obok daty przyciski ← → o jedną dekadę. Karta „teraz” ma datę jako mały nagłówek i fazy jako tytuły. Legenda paska zbioru to próbki zamiast zdania, a opis wybranego szczepu z winami rozwija się pod jego wierszem. Na telefonie rysunek z plakietką daty jest przypięty u góry, a przy wejściu z karty wina nagłówek pokazuje tylko zdanie o tym winie.
     - Zrzuty: `docs/ux-handoff/screens/drinks/vineyard-year-d.png`, `vineyard-year-m.png`.
     - Link zwrotny (7 grudnia 2026): karta `grape-harvest` na stronie Seasons ma odnośnik „A year in the vineyard →” (`DRINK_BOARDS` w `src/seasons/main.ts`).
     - Otwarte: więcej wczesnych białych szczepów wymaga innego źródła niż it.wikipedia (artykuły szczepów zwykle podają tylko „precoce/tardiva”); warstwa Harvest z datami świąt wina.
4. **Wina wulkaniczne** (Etna, Vulture, Soave, Campi Flegrei i inne): mapa gleb wulkanicznych z winami z bazy.
   - **Stan (7 grudnia 2026): pierwsza wersja zrobiona.** Plansza „Volcanic wines” (`src/wine/explainers/volcanic/`), adres `#explainer/volcanic[/<napój>]`, wpis w Explore i „Go deeper” („The volcanic ground under its vines”) przy 34 winach.
     - Reguła wejścia: wino jest na planszy tylko wtedy, gdy jego urzędowa specyfikacja (disciplinare, art. 9 „Legame con l'ambiente geografico”, PDF z katalogu MASAF/CREA `catalogoviti.politicheagricole.it/scheda_denom.php?t=dsc&q=<kod>`) mówi wprost o glebie albo skale wulkanicznej w strefie. Każde wino ma w `data.ts` własne zdanie i adres źródła. Jedyny wyjątek: Colli Euganei stoi na artykule it.wikipedia o winie (PDF specyfikacji nie chciał się pobrać).
     - 11 obszarów, od północy: Soave i Lessini (7 win), Colli Euganei (1), Pitigliano i Sorano (2), Vulsini / jezioro Bolsena (4), Vulcano Laziale / Colli Albani (12), Zatoka Neapolitańska (0, znacznik przerywany: Campi Flegrei, Vesuvio i Ischia nie mają jeszcze wpisów w `data/wines`), Irpinia (3), Monte Vulture (2), Wyspy Liparyjskie (1), Etna (1), Pantelleria (1).
     - Trzy stopnie według słów specyfikacji: „Volcanic ground”, „Mostly volcanic” („prevalentemente”, Etna: 80% winnic) i „Partly volcanic” (Orvieto, Rosso Orvietano, Castelli Romani, Zagarolo, Olevano Romano, Genazzano, Greco di Tufo, Fiano di Avellino, Taurasi).
     - Mapa pokazuje znaczniki, a nie zasięg gleb: nie mamy geometrii gleb ze źródła, więc nic nie malujemy. Znacznik stoi w punkcie wulkanu albo miejscowości; współrzędne z pola współrzędnych artykułu it.wikipedia (adres w `at.src`). Dym tylko tam, gdzie specyfikacja mówi o czynnym wulkanie (Etna, Stromboli i Vulcano na Liparach).
     - Pominięte celowo: dopasowanie po słowie „tufo” (w Apulii i Materze to wapień, Tufo to nazwa miejscowości), zdania o smaku („mineralność”), Lago di Corbara (specyfikacja wspomina tylko skałę tufową pod Orvieto), Cesanese di Affile (brak wzmianki), przypisanie tufów Pitigliano do Monti Vulsini (specyfikacja nie nazywa wulkanu).
     - Otwarte: Colli Euganei Fior d'Arancio i Tuscia (PDF-y specyfikacji 1027, 2086, 2085 nie pobrały się, spróbować ponownie); kandydaci ze specyfikacją mówiącą o wulkanitach, ale bez obszaru na planszy: Breganze (bazalty w części północno-zachodniej), Vignanello (Monti Cimini), Cerveteri (Sabatini), Roma (Sabatini i Vulcano Laziale), Cori (popioły „vulcanismo albano”), Aglianico del Taburno i Falanghina del Sannio (osady piroklastyczne), Bianco Capena i Tarquinia (też Sabatini, razem z Cerveteri i Romą to gotowy obszar „Sabatini”), Gattinara („sottosuolo di origine vulcanica”, porfiry), Bramaterra (gleby porfirowe), Lago di Caldaro (wokół Caldaro gleba „prevalentemente di origine vulcanica”, czerwony porfir), Colli Berici (mniejsza część bazaltów), Arcole (tylko namuły z bazaltów) i Boca (porfir tylko jako otoczaki w morenie); wina z Zatoki Neapolitańskiej do `data/wines` (paczki DOC prowadzi inna sesja). Bez wzmianki o wulkanitach: Faro, Mamertino. Zrzutów w `docs/ux-handoff/screens/drinks/` jeszcze nie ma.

---

## Krok 11. Karta napoju: „Goes well with” i profil smaku

*Dopisane 6 grudnia 2026 na prośbę użytkownika. Kolejność względem kroków 9–10 do ustalenia; ten krok nie zależy od warstw ani plansz.*

Dwie nowe sekcje na karcie każdego napoju (wina i, gdzie da się to uczciwie opisać, innych napojów z `PLAN-NAPOJE.md`).

### a) „Goes well with”: z czym pasuje ogólnie

- Różni się od `pairs`: `pairs` wskazuje konkretne dania z mapy, a ta tabela mówi ogólnie, do jakiego jedzenia napój pasuje (np. Barolo: pieczone i duszone czerwone mięso, dziczyzna, potrawy z truflami, dojrzałe twarde sery; „vino da meditazione”).
- Nowe pole `goesWith: { group, note? }[]` ze stałego słownika grup, żeby tabela była spójna między napojami i dało się po niej filtrować. Propozycja słownika (nazwy po angielsku w interfejsie):
  - `red-meat` (arrosti, brasati, carne rossa), `game` (selvaggina, cacciagione), `white-meat` (carni bianche, pollame), `cured-meats` (salumi),
  - `fish` (pesce), `shellfish` (crostacei, frutti di mare), `pasta-rich` (primi con ragù, sughi di carne), `pasta-light` (primi leggeri, risotti), `soups`, `vegetables`,
  - `truffles-mushrooms`, `aged-cheese` (formaggi stagionati, a pasta dura), `fresh-cheese`, `blue-cheese` (erborinati),
  - `desserts` (dolci, pasticceria secca), `aperitivo` (antipasti, stuzzichini), `meditation` (vino da meditazione, digestivo, „on its own”).
- **Źródła, bez wymyślania:** sekcje „Abbinamenti consigliati / gastronomici” w artykułach it.wikipedia (są np. przy Barolo i Soave), strony konsorcjów, a dla marek strona producenta lub jej opis w źródle. Każda grupa musi mieć pokrycie w źródle wpisu; walidator sprawdza tylko słownik, więc przy dopisywaniu danych notujemy źródło tak jak przy opisach. Napój bez takiego źródła nie dostaje sekcji.
- Widok: tabela (albo lista na telefonie) z ikoną grupy, nazwą i krótką notką; pod spodem „From: …” ze źródłem.
- Most do dań (opcjonalnie): przy grupie link do dań z mapy w pasującej kategorii (`formaggio`, `salume`, `dolce`, `secondo`…) tylko tam, gdzie przypisanie jest jednoznaczne, np. `aged-cheese` → sery, `desserts` → desery. Reszta grup bez linków.

### b) Profil smaku: sześciokąt jak u dań

- Wspólny wykres `src/hex.ts` z kroku 0 (ten sam, co sześciokąt dań), z podpisem „Estimated”, jak u dań.
- **Wina:** pole `taste` z kroku 2, 0–5 na osiach `sweetness`, `acidity`, `tannin`, `body`, `alcohol`, `aroma`. Tam, gdzie się da, punkt zaczepienia w danych urzędowych lub w źródle: minimalny `titolo alcolometrico` i `acidità totale minima` z *disciplinare* (często w infoboksie it.wikipedia), rodzaj (secco / amabile / dolce) i opis smaku w źródle. Pozostałe osie to szacunek, opisany w `STYL.md` jak skala dań.
- **Inne napoje:** własne osie, bo taniny i kwasowość nie mają sensu przy amaro: propozycja `sweetness`, `bitterness`, `herbal`, `citrus-fruit`, `alcohol`, `body`. Pole `taste` w `SpiritSchema` z osobnym typem.
- „Closest in taste” w „Keep exploring”: najbliższy profil w obrębie tego samego typu (wino do wina, napój do napoju), jak `similarDishes` u dań.
- Porównanie dwóch profili (jak „vs” u dań) dopiero później, jeśli będzie potrzebne.

**Gotowe, gdy:** każde wino z kanonu (krok 8) ma `goesWith` ze źródłem i `taste`; karta pokazuje tabelę i sześciokąt na desktopie i telefonie; walidator pilnuje słownika grup i zakresu 0–5 na każdej osi; napój bez danych wygląda jak dziś (bez pustych sekcji).

**Stan (6 grudnia 2026): zrobione dla win; „Goes well with” nie dla wszystkich, bo nie dla wszystkich jest źródło.**

- **Profil smaku: 64 z 64 win z kanonu.** Szacunek według zasad w `STYL.md` (alkohol zaczepiony w minimalnym `titolo alcolometrico` z *disciplinare*, tam gdzie źródło go podaje). Walidator: wino z kanonu bez `taste` to błąd.
- **„Goes well with”: 37 z 64 win z kanonu.** Pole `goesWith` (grupa ze słownika `FOOD_GROUPS` w `src/wine/styles.ts`, krótka notka) i `goesWithSource`: akapit „Abbinamenti consigliati / gastronomici” artykułu it.wikipedia, który już był źródłem wina; przy artykułach o kilku winach (Valle d'Aosta, Biferno, Matera, Aglianico…) tylko podrozdział danego wina. Walidator: `goesWith` bez źródła, źródło spoza `sources` albo powtórzona grupa to błąd.
- Pominięte celowo: fragmenty oznaczone w Wikipedii `{{cn}}` (citazione necessaria): Conegliano Valdobbiadene, Ramandolo, Colli di Luni, Cirò, Cerasuolo di Vittoria, Vernaccia di San Gimignano, Vermentino di Gallura, Primitivo dolce naturale, Franciacorta; akapity zbyt ogólne (Primitivo di Manduria: „kuchnia lokalna”) albo nie o tym winie (Cannellino: cytat o Frascati ogólnie). Bez akapitu w artykule: Barbera d'Asti, Trento, Lago di Caldaro, Picolit, Cinque Terre (oba), Pignoletto, Montefalco Sagrantino, Torgiano, Frascati Superiore, Cesanese, Est! Est!! Est!!!, Cirò Classico, Marsala, Cannonau, Carignano. **Brakujące 27 to praca na później:** strony konsorcjów i *disciplinari*.
- Karta: „Taste profile” (wspólny `src/hex.ts`, klasy `.taste` z kart dań) i tabela „Goes well with” z linkiem do źródła, między szczepami a „Pairs with”. W „Keep exploring” pierwsza pozycja to „Closest in taste” (najbliższy profil wśród win).
- Odstępstwa: inne napoje bez profilu i tabeli (osie w schemacie i `STYL.md` czekają na dane); linki z grup do kategorii dań pominięte, bo strona dań nie ma adresu dla samej kategorii.
- Zrzuty: `docs/ux-handoff/screens/drinks/s11-*.png`.

---

## Później (poza krokami 0–10)

- **Strefy produkcji jako kształty.** Granice regionów i prowincji nie pokrywają się ze strefami win, które *disciplinari* definiują listą gmin. To osobne zadanie z danymi:
  - granice gmin ISTAT w `npm run geo`,
  - lista gmin dla każdej denominacji (z *disciplinare*),
  - złączenie kształtów (mapshaper `-dissolve`) w TopoJSON wczytywany po przybliżeniu.

  To też trzeci poziom mapy (gminy) z celu projektu.
- **Gdzie spróbować**: `PlaceSchema` z nowymi typami `cantina` i `enoteca`, zasady jak w „Where to eat” (źródło, `verifiedAt`, `status`).
- **Plansze miast winiarskich** (voxel, jak plansze stolic) i **sceny 8-bit** (winobranie, tłoczenie, beczki), dopiero gdy treść i mapa są gotowe.
- Ewentualne połączenie obu zakładek w jedną aplikację (decyzja 1, wariant alternatywny).

## Poza zakresem

- Zmiany w części z jedzeniem poza przełącznikiem w nagłówku i sekcją „Wine with it”.
- Oceny, punkty z przewodników, ceny, sklepy i linki afiliacyjne.
- Nowe mechaniki gry.

## Uzupełnianie DOCG (po kroku 11)

Cel: wszystkie 79 DOCG z listy MASAF na mapie (było 34; wcześniejsze „80” liczyło Lison dwa razy, bo leży w dwóch regionach). Paczki po regionach, jeden commit na paczkę. Każde wino: wpis MASAF i artykuł it.wikipedia jako źródła, szczepy z udziałami z *disciplinare*, prowincje, szacowany sześciokąt według `docs/STYL.md`, „Goes well with” tylko z akapitu „Abbinamenti” bez `{{cn}}`. Kanon (5 na region) się nie zmienia.

1. **Piemont (6 grudnia 2026, zrobione):** 14 DOCG, 15 wpisów (Roero osobno czerwone i Arneis): Alta Langa, Barbera del Monferrato Superiore, Brachetto d'Acqui, Canelli, Dogliani, Dolcetto di Diano d'Alba, Dolcetto di Ovada Superiore, Erbaluce di Caluso, Gattinara, Ghemme, Nizza, Roero, Roero Arneis, Ruchè di Castagnole Monferrato, Terre Alfieri. 7 nowych szczepów (Dolcetto, Brachetto, Erbaluce, Arneis, Ruchè, Vespolina, Uva Rara). „Goes well with” dla 7 win; Ghemme i Ruchè mają w źródle tylko akapit z `{{cn}}`, więc bez tabeli.
2. **Wenecja Euganejska i Friuli (6 grudnia 2026, zrobione):** 13 DOCG (Lison liczony raz, z `alsoIn` Friuli): Asolo Prosecco, Bagnoli Friularo, Bardolino Superiore, Colli di Conegliano (wpis dla wersji czerwonej, w opisie biała, Refrontolo i Torchiato), Colli Euganei Fior d'Arancio, Lison, Malanotte del Piave, Montello Rosso, Recioto della Valpolicella, Recioto di Gambellara, Recioto di Soave, Soave Superiore, Rosazzo. 7 nowych szczepów (Raboso Piave, Raboso Veronese, Corvinone, Moscato giallo, Friulano, Sauvignon, Marzemino). „Goes well with” dla 8 win; Lison i Rosazzo mają w źródle tylko `{{cn}}`. Friuli miało mniej niż 5 napojów, więc z reguły kanonu Rosazzo wchodzi do kanonu jako trzecie wino regionu: kanon ma teraz 87 pozycji.
3. **Toskania, Lombardia, Marche (6 grudnia 2026, zrobione):** 12 DOCG: Carmignano, Chianti (szczepy z artykułu „Chianti DOCG”), Elba Aleatico Passito (punkt na wyspie przez `coords`), Montecucco Sangiovese, Morellino di Scansano, Suvereto, Val di Cornia Rosso; Moscato di Scanzo, Oltrepò Pavese Metodo Classico; Castelli di Jesi Verdicchio Riserva, Offida (wpis dla Pecorino, w opisie Passerina i czerwone), Verdicchio di Matelica Riserva. 5 nowych szczepów (Canaiolo nero, Aleatico, Moscato di Scanzo, Pecorino, Pinot grigio). „Goes well with” dla 4 win. Marche miało 4 napoje, wszystkie w kanonie; reguła kanonu dokłada teraz Castelli di Jesi Verdicchio Riserva i nikogo nie usuwa: kanon ma 88 pozycji.
4. **Abruzzo, Kampania, Apulia (6 grudnia 2026, zrobione):** Terre di Casauria (DOCG od listopada 2025; szczep i dojrzewanie z artykułu „Montepulciano d'Abruzzo”, gdzie opisana jest dawna podstrefa), Terre Tollesi (wpis dla czerwonego), Aglianico del Taburno, Castel del Monte Bombino Nero, Castel del Monte Nero di Troia Riserva, Castel del Monte Rosso Riserva. 2 nowe szczepy (Bombino nero, Nero di Troia). Żadne z sześciu nie ma w źródle akapitu „Abbinamenti” bez `{{cn}}`, więc bez tabel.

**Wynik:** 79 z 79 DOCG na mapie, 122 wina, 83 szczepy. Kanon nie jest przeliczany od nowa, żeby nie zmieniać postępu w Cellar book: gdy region ma mniej niż 5 pozycji, dochodzą pierwsze nowe DOCG w kolejności pliku, a nikt nie wypada (Friuli: Rosazzo; Marche: Castelli di Jesi Verdicchio Riserva; Apulia: Castel del Monte Bombino Nero i Nero di Troia Riserva). Kanon ma 90 pozycji.

## Uzupełnianie DOC (po DOCG)

Na liście MASAF brakuje 294 DOC (Piemont 41, Toskania 38, Apulia 26, Lacjum 25, Lombardia i Wenecja Euganejska po 20). Żeby mapa się nie zapchała, napoje mają dwa plany (`isKeyDrink` w `src/wine/data.ts`): na pierwszym inne napoje, DOCG, kanon i wyróżnione, na drugim pozostałe DOC/IGT.

**D0. Interfejs (6 grudnia 2026, zrobione):**
- Mapa: pieczątki tylko dla pierwszego planu; DOC z drugiego planu jako plakietka „+N DOC” w środku każdej swojej prowincji (wino bez prowincji: plakietka regionu), pod siatką pieczątek. Kliknięcie otwiera stronę prowincji z pełną listą.
- Przycisk „All DOC wines” w pasku filtrów: pieczątki dla wszystkich DOC zamiast plakietek; zapamiętany w `flavours-of-italy:drinks-view:v1`. Zamiast trzech przycisków DOCG/DOC/IGT jeden, bo IGT prawie nie mamy.
- Strona regionu i lista pogrupowana po regionie: pierwszy plan na górze, reszta w zwiniętej sekcji „N more DOC wines”.
- Nowe grupowanie listy „Level”: DOCG, DOC, IGT, napoje spirytusowe z IG, marki.
- 10 dotychczasowych DOC spoza kanonu (np. Lugana, Soave, Bardolino, Bolgheri) przeszło na drugi plan według tej samej reguły.

**D1. Piemont (7 grudnia 2026, zrobione):** 41 DOC, Piemont ma teraz 66 napojów. Karty bez sześciokąta; „Goes well with” dla 7 DOC (Canavese, Colli Tortonesi, Coste della Sesia, Dolcetto d'Alba, Gabiano, Rubino di Cantavenna, Verduno Pelaverga). DOC z wieloma typami (Langhe, Monferrato, Canavese, Colli Tortonesi, Piemonte i in.) mają jeden wpis ze stylem typu podstawowego, pozostałe typy w opisie. „Piemonte” nie ma prowincji, więc ma plakietkę regionu. Bramaterra: prowincje BI i VC z listy gmin w źródle (wstęp artykułu błędnie podaje Novarę). 8 nowych szczepów (Freisa, Grignolino, Gamba Rossa, Malvasia di Casorzo, Malvasia di Schierano, Pelaverga piccolo, Avanà, Timorasso). Plakietki stoją pod najbliższą siatką pieczątek; przy małym przybliżeniu (telefon) te, które zasłoniłyby pieczątkę albo inną plakietkę, chowają się do czasu przybliżenia.

Pierwotny opis pilotażu: Karty DOC skromniejsze: źródła, szczepy, prowincje, opis; sześciokąt i „Goes well with” tylko, gdy źródło na to pozwala. Wielkie DOC regionalne (np. „Piemonte”) jako jeden wpis bez rozbijania na typy. Kanon bez zmian.

**D1a. Przycisk „All DOC wines” (7 grudnia 2026, zrobione):** w widoku całych Włoch pieczątek nie widać, więc kliknięcie wyglądało na puste. Teraz przycisk rozwija też sekcje DOC w panelu regionu i na liście, a w widoku Włoch pokazuje krótką podpowiedź „Pick a region to see them”.

**D2. Toskania (7 grudnia 2026, zrobione):** 38 DOC, Toskania ma teraz 53 napoje (łącznie 201 win, 94 szczepy). Nowe szczepy: Ansonica, Ciliegiolo, Syrah. Kilka artykułów it.wikipedia to zalążki bez szczepów; wtedy szczepy z artykułów o typach (San Gimignano rosso, Parrina rosso, Montescudaio rosso/bianco, Monteregio rosso/bianco), z listy typów w infoboksie (Grance Senesi, Orcia, San Torpè, Terre di Casole, Val d'Arbia, Sant'Antimo), z kategorii artykułu (Bianco dell'Empolese) albo, dla Maremma toscana, z urzędowej specyfikacji MASAF (catalogoviti), bo artykuły it/en nie podają nic. Rosso di Montepulciano bez procentów (infoboks podaje stary skład). „Goes well with” dla 16 DOC z niecytowanych akapitów „Abbinamenti”. Elba DOC ma współrzędne wyspy, ale liczy się do plakietki prowincji Livorno.

**D3. Apulia (7 grudnia 2026, zrobione):** 26 DOC, Apulia ma teraz 32 napoje (łącznie 227 win, 102 szczepy). Nowe szczepy: Verdeca, Bianco d'Alessano, Susumaniello, Malvasia nera di Brindisi, Pampanuto, Impigno, Francavilla, Ottavianello (dla Impigno i Francavilla brak artykułu o szczepie, źródłem jest artykuł „Ostuni bianco”). Wiele artykułów it.wikipedia to zalążki; szczepy i obszar dla Castel del Monte, Copertino, Gravina, Moscato di Trani, Ostuni, Squinzano, San Severo, Cacc'e mmitte di Lucera i Gioia del Colle z urzędowych specyfikacji MASAF (catalogoviti), a Terra d'Otranto nie ma artykułu i stoi tylko na specyfikacji. Aleatico di Puglia obejmuje cały region, więc bez prowincji (plakietka regionu). Prowincje według dzisiejszego podziału (BT dla Barletty, Andrii, Trani, Spinazzoli, Trinitapoli). Styl wpisu według typu podstawowego albo najbardziej znanego (Castel del Monte czerwone, Gravina, Ostuni, San Severo i Colline Joniche Tarantine białe). „Goes well with” dla 10 DOC; Castel del Monte bez tabeli, bo w artykule akapit stoi pod „Bianco” przy opisie czerwonego.

**D4. Lacjum (7 grudnia 2026, zrobione):** 25 DOC, Lacjum ma teraz 30 napojów (łącznie 252 wina, 108 szczepów). Nowe szczepy: Bellone, Nero buono, Malvasia del Lazio (Malvasia puntinata), Trebbiano giallo, Sémillon, Moscato di Terracina; Nero buono, Malvasia del Lazio, Trebbiano giallo i Moscato di Terracina nie mają artykułu o szczepie, źródłem jest artykuł o winie. Szczepy i obszar z urzędowej specyfikacji MASAF (catalogoviti) dla zalążków: Aprilia, Atina, Bianco Capena, Cerveteri, Aleatico di Gradoli. Colli Albani, Colli Lanuvini, Zagarolo i Marino mają tylko stary infoboks (szczepy z it.wikipedia bez sprawdzenia w specyfikacji). Tarquinia: wstęp artykułu podaje prowincje Latina i Roma, ale lista gmin to Roma i Viterbo, więc RM i VT. Montecompatri pod nazwą z listy MASAF (artykuł: Montecompatri-Colonna). Est! Est!! Est!!! już był. „Goes well with” dla 6 DOC; przy Aleatico di Gradoli źródło podaje też bucatini all'amatriciana i carbonarę, czego przy słodkim winie nie wzięliśmy (tylko desery). Kanon: Lacjum miało 4 pozycje bez innych napojów, więc według reguły z DOCG dochodzi pierwsze nowe wino w kolejności pliku, Aleatico di Gradoli (z profilem smaku: alkohol 9,5% svolto ze specyfikacji → 1). Kanon ma 91 pozycji.

**D5. Lombardia (7 grudnia 2026, zrobione):** 19 DOC, Lombardia ma teraz 25 win (łącznie 271 win, 112 szczepów). Garda (głównie prowincja Werona) idzie do pliku Wenecji z `alsoIn` Lombardii; San Martino della Battaglia, jak Lugana, w pliku Lombardii z `alsoIn` 05. Nowe szczepy: Riesling (renano), Riesling italico (źródło: artykuł „Oltrepò Pavese”), Groppello, Lambrusco Maestri. Szczepy ze specyfikacji MASAF dla zalążków: Capriano del Colle, Curtefranca, Garda Colli Mantovani, San Colombano al Lambro, Pinot nero dell'Oltrepò Pavese; San Martino della Battaglia (brak specyfikacji w katalogu) ma Tocai friulano z kategorii artykułu, bez procentów. Styl: Riviera del Garda Classico jako różowe (Chiaretto), Terre del Colleoni i Garda Colli Mantovani białe, Valcalepio czerwone. „Goes well with” dla 7 DOC; Bonarda bez tabeli, bo akapit ma `{{cn}}`. Nowe pary: Lambrusco Mantovano → Tortelli di zucca, San Martino della Battaglia → Vitello tonnato (oba wprost w akapicie o potrawach).

**D6. Wenecja Euganejska (7 grudnia 2026, zrobione):** 24 DOC, w tym 23 w pliku Wenecji (Wenecja ma teraz 47 napojów) i Valdadige w pliku Trentino-Alto Adige z `alsoIn` 05 (większość obszaru w prowincjach TN i BZ). Wspólne DOC: Garda (VR, MN) w pliku Wenecji z `alsoIn` 03; delle Venezie bez prowincji, z `alsoIn` 04 i 06 (plakietka „regional DOC” w trzech regionach); Lison-Pramaggiore z `alsoIn` 06; Valdadige Terradeiforti w pliku Wenecji z `alsoIn` 04. Łącznie 295 win, 116 szczepów. Nowe szczepy: Durella, Vespaiola (źródło: specyfikacja Breganze), Enantio, Casetta (źródło: artykuł Valdadige Terradeiforti). Szczepy ze specyfikacji MASAF dla zalążków: Arcole, Breganze, Colli Berici, Venezia, Lessini Durello, Terradeiforti. Lison-Pramaggiore: specyfikacja w katalogu się nie ładuje, a artykuł to zalążek, więc szczepy tylko z listy typów w infoboksie, bez procentów. Asolo Montello pod nazwą z listy MASAF (artykuł: Montello e Colli Asolani). „Goes well with” dla 6 DOC; nowe pary: Breganze → Gubana (Torcolato), Custoza → Tortellini, Gambellara → Baccalà alla vicentina.

**D7. Sycylia (7 grudnia 2026, zrobione):** 19 DOC, Sycylia ma teraz 26 napojów (łącznie 314 win, 119 szczepów). Nowe szczepy: Grecanico dorato, Perricone (Pignatello), Nocera (źródło: artykuł Faro). Większość artykułów to listy typów bez szczepów, więc blendy ze specyfikacji MASAF dla 11 DOC (Alcamo, Contessa Entellina, Eloro, Mamertino, Monreale, Noto, Riesi, Sambuca di Sicilia, Sciacca, Sicilia, Siracusa); Contea di Sclafani i Santa Margherita di Belice (brak specyfikacji w katalogu) mają szczepy z listy typów, bez procentów. „Sicilia” obejmuje cały region, więc bez prowincji (plakietka regionu). Eloro: artykuł podaje błędnie „provincia di Trapani” przy Noto i Pachino, więc SR i RG. Noto i Siracusa jako słodkie (Moscato). „Goes well with” dla Faro i Salaparuty. Na mapie regionu plakietki SR, RG i regionalna chowają się przy małym przybliżeniu (kolizja z pieczątkami) i wracają po przybliżeniu.

**D8. Emilia-Romania (7 grudnia 2026, zrobione):** 17 DOC, Emilia-Romania ma teraz 23 napoje (łącznie 331 win, 130 szczepów). Nowe szczepy: Lambrusco Grasparossa (źródło: artykuł „Lambrusco”), Trebbiano romagnolo (artykuł „Trebbiano”), Malvasia di Candia aromatica, Ortrugo, Fortana (Uva d'oro), Montù (Montuni), Spergola, Biancame, Malbo gentile, Ancellotta, Terrano (źródło: artykuł Romagna). Szczepy ze specyfikacji MASAF dla zalążków i list typów: Colli di Scandiano e di Canossa, Lambrusco Grasparossa i Salamino, Modena, Ortrugo, Reggiano, Reno, Romagna, Rimini; Colli d'Imola i Emilia-Romagna (brak specyfikacji w katalogu) tylko z artykułu. „Rimini” pod nazwą z listy MASAF; specyfikacja (kod 2083) i artykuł to „Colli di Rimini”. „Emilia-Romagna” według artykułu to DOC dla Pignoletto (BO, MO, RA, podstrefy Colli d'Imola, Modena, Reno), nie DOC całego regionu, więc z prowincjami. Style: Lambrusca, Modena, Reggiano i Emilia-Romagna jako lekko musujące; Colli Piacentini i Colli di Scandiano białe (Malvasia, Sauvignon). „Goes well with” dla 6 DOC; nowe pary: Colli Piacentini → Tortelli di zucca, Baccalà alla vicentina; Lambrusco Salamino → Tortellini, Mortadella Bologna; Reggiano → Parmigiano Reggiano (wszystkie wprost w akapicie o potrawach). Na mapie plakietki PC i PR są odsunięte poza region, a BO chowa się przy małym przybliżeniu (kolizja z pieczątkami).

**D9. Marche (7 grudnia 2026, zrobione):** 14 DOC, Marche mają teraz 20 win (łącznie 345 win, 133 szczepy). Nowe szczepy: Maceratino (Ribona), Passerina, Lacrima. Szczepy i strefy ze specyfikacji MASAF dla 13 DOC; Verdicchio di Matelica (brak specyfikacji w katalogu) tylko z artykułu, który nazywa ją DOCG (DOCG to riserva, już w danych). Rosso Piceno także jako „Piceno” (lista MASAF). Style: Colli Pesaresi i Colli Maceratesi białe (pierwszy typ w specyfikacji), Terre di Offida słodkie (passito i Vino santo z Passeriny). „Goes well with” dla 9 DOC; nowe pary: Falerio → Olive all'ascolana; I Terreni di Sanseverino → Ciauscolo; Lacrima di Morro d'Alba → Maccheroncini di Campofilone, Stoccafisso all'anconetana, Brodetto; Rosso Cònero → Tortellini, Stoccafisso all'anconetana; San Ginesio → Vincisgrassi, Ciauscolo (wszystkie wprost w akapicie o potrawach).

**D10. Umbria (7 grudnia 2026, zrobione):** 12 DOC, Umbria ma teraz 15 win (łącznie 357 win, 135 szczepów). Nowe szczepy: Trebbiano spoletino (brak artykułu o szczepie, źródło: artykuł Spoleto), Gamay. Szczepy i strefy ze specyfikacji MASAF dla 11 DOC; Colli del Trasimeno (brak specyfikacji w katalogu, artykuł bez szczepów) ma szczepy z listy typów w infoboksie, bez procentów. Style: przy DOC z wieloma typami pierwszy typ ze specyfikacji (Amelia, Assisi, Colli Altotiberini, Colli Perugini, Torgiano białe; Colli Martani czerwone); Colli del Trasimeno czerwone, Lago di Corbara czerwone (artykuł: DOC powstała w uznaniu czerwonych win). „Goes well with” dla Montefalco i Todi. Kanon: Umbria miała 3 pozycje (wszystkie), więc według reguły dochodzą pierwsze nowe wina w kolejności pliku, Amelia i Assisi (profile smaku: Bianco, alkohol 11% ze specyfikacji → 2). Kanon ma 93 pozycje.

---

## Kolejne kroki: pomysły z przeglądu (7 grudnia 2026)

*Przegląd zakładki Drinks na świeżych zrzutach (1280 px i 390 px). Bez błędów w konsoli i bez przewijania w poziomie, ale interfejs powstał dla 76 win, a ma ich 227. To lista pomysłów, jeszcze nie zatwierdzony plan: decyzje na końcu sekcji czekają na Szymona.*

### Stan

- Kroki 0–11 i N1–N4 zrobione, sześć plansz.
- Na mapie 79 z 79 DOCG i 143 z 332 DOC (policzone z `data/wine-dop-masaf.json`), 30 innych napojów, 0 IGT.
- Brakuje 189 DOC: Lacjum 25, Wenecja Euganejska 20, Lombardia 20, Sycylia 19, Emilia-Romania 17, Marche 14, Kampania 14, Sardynia 14, Umbria 12, Friuli 9, Kalabria 6, Trentino-Alto Adige 6, Liguria 5, Abruzzo 4, Molise 2, Basilicata 2.
- Rozkład nierówny: Piemont 66, Toskania 53, Apulia 32, a 13 regionów ma po 2–8 napojów.

### U. Poprawki UX/UI

- **U1. „All DOC wines” na mapie.** W Piemoncie na telefonie 66 pieczątek zlewa się w stos i wychodzi poza region; na desktopie też się nakładają. Będzie gorzej z każdą paczką DOC. Propozycja: na mapie zostają plakietki, pełna lista otwiera się w panelu; alternatywa to pieczątki dopiero po przybliżeniu do prowincji.
- **U2. Plakietki „+N DOC”.** Stoją jedna pod drugą bez nazwy prowincji (np. „+12 DOC” i „+11 DOC” w Piemoncie, „+5” i „+6” w Apulii). Dodać nazwę albo skrót prowincji.
- **U3. Filtr po stylu wina.** 227 z 257 napojów jest pod jednym przyciskiem „Wine”. Styl jest w danych (135 czerwonych, 51 białych, 25 słodkich, 10 musujących, 3 frizzante, 2 rosato, 1 wzmacniane).
- **U4. Pasek nad mapą.** Na desktopie (1280 px) łamie się na dwa rzędy; na telefonie „All DOC wines” jest schowane na końcu przewijanego rzędu.
- **U5. Karta napoju.** Ramka „Go deeper” (3–4 plansze) stoi przed szczepami i profilem smaku i spycha je pod zgięcie. Przenieść niżej albo zwinąć do jednego wiersza.
- **U6. Telefon.** Pieczątki mają 28 px (za mało na palec), część tekstu 10,4–10,5 px. Nakładające się nazwy regionów na starcie to otwarty punkt z `PLAN-UX.md`, wspólny z częścią Food.
- **U7. Drobne.** Lista „Level” pokazuje „DOCG 80”, plansza 79 (Roero ma dwa wpisy). Notka w kroku 10.1 mówi „117 z 332 DOC”, a plansza liczy już 143.

### T. Treść

- **T1. Dokończenie DOC (D4 i dalej):** Lacjum, Wenecja Euganejska, Lombardia, Sycylia, potem reszta. Dopiero po U1–U2.
- **T2. Słabe regiony.** Siedem regionów ma w Cellar book mniej niż 5 pozycji (Molise 2, Umbria 3, po 4: Friuli, Liguria, Lacjum, Basilicata, Kalabria). Paczki DOC to naprawią.
- **T3. IGT.** Kilka znanych (np. Toscana IGT), żeby stopień z piramidy i z grupowania „Level” nie był pusty.
- **T4. Pary z daniami.** Tylko 19 napojów ma „Pairs with”, a to jedyny most Food ↔ Drinks. Potrzebne nowe źródła (konsorcja, *disciplinari*); it.wikipedia się wyczerpała.
- **T5. Inne napoje:** profil smaku i „Goes well with” (osie są już w schemacie).
- **T6. Plansze z kolejki:** Aperitivo razem z amari; „Rok w winnicy” (do spięcia z modułem Seasons, który ma rodzaj `harvest`; tu też wraca odłożona warstwa Harvest z kroku 9); wina wulkaniczne (pierwsza wersja zrobiona 7 grudnia 2026, zob. krok 10, pomysł 4).
- **T7. Większe tematy z „Później”:** strefy produkcji jako kształty gmin, „Gdzie spróbować” (cantine, enoteche), koktajle.

### Proponowana kolejność

1. Paczka UX: U1–U5 i U7 (warunek dalszego dokładania DOC).
2. DOC D4–D7: Lacjum, Wenecja Euganejska, Lombardia, Sycylia, potem reszta.
3. Plansza Aperitivo z profilem smaku dla innych napojów (T5, T6).
4. Pary z daniami z nowych źródeł (T4).
5. Strefy produkcji albo „Gdzie spróbować” jako następny duży etap (T7).

### Decyzje (7 grudnia 2026)

- Kolejność: najpierw paczka UX, potem DOC (decyzja Szymona). Paczka D4 (Lacjum) powstała równolegle w innej sesji.
- U1: plakietki z prowincją i pełna lista w panelu (decyzja Szymona).
- Duży etap po DOC: strefy produkcji czy „Gdzie spróbować”? Jeszcze otwarte.

### Paczka UX (7 grudnia 2026, zrobione: U1–U5, U7)

- **U1.** Przycisk „All DOC wines” usunięty razem z ustawieniem w `localStorage`. Na mapie stoją tylko pieczątki pierwszego planu (`isKeyDrink`) i plakietki; pozostałe DOC są w panelu prowincji (kliknięcie plakietki prowincji) albo w zwiniętej sekcji panelu regionu (plakietka win z całego regionu otwiera ten panel z rozwiniętą sekcją). Wyjątek: otwarte wino spoza pierwszego planu dostaje pieczątkę, póki jego karta jest otwarta, a plakietka jego prowincji liczy o jedno mniej.
- **U2.** Napis plakietki ze skrótem prowincji: „+12 DOC · AT”, „+11 DOC · AL”; bez prowincji „+1 regional DOC”. Jedna funkcja na napis i szerokość (ramka i chowanie przy kolizjach liczą to samo).
- **U3.** Filtr po stylu wina: siedem stylów i pięć rodzajów innych napojów, z liczbą przy każdym, skróty „Only wine” i „Only these”, „Show all”. Plakietki „+N DOC” liczą tylko wina w wybranych stylach. Filtr nie jest zapisywany (jak wcześniej).
- **U4.** Rodzaje i style przeniesione do okienka „Filters”, jak na stronie dań (na telefonie szuflada na całą szerokość, także w widoku listy); na przycisku liczba widocznych napojów, gdy filtr jest włączony. Pasek nad mapą ma jeden rząd przy 1280 px.
- **U5.** „Go deeper” przeniesione za szczepy, profil smaku, „Goes well with” i „Pairs with”, przed „Keep exploring”. Ramka zostaje taka sama.
- **U7.** W grupowaniu „Level” przy DOCG/DOC/IGT liczba win i oznaczeń, gdy się różnią („80 wines · 79 designations”: Roero i Roero Arneis to jedno DOCG, pole `dop`). Notka w kroku 10.1 bez sztywnej liczby DOC.
- **U6, telefon (7 grudnia 2026, zrobione częściowo):** pieczątki i plakietki mają niewidoczne pola dotyku: komórka siatki 30×30 px zamiast koła 26 px i pełny krok między plakietkami (22 px zamiast 18). Wygląd bez zmian, na desktopie też. Sprawdzone Playwrightem z dotykiem: tapnięcie w róg komórki, ok. 20 px od środka, otwiera właściwe wino. Wypróbowane i odrzucone: większe pieczątki na ekranach dotykowych (28 i 30 px, rozstaw 33 i 36 px): siatki zachodzą na siebie, a przy domyślnym przybliżeniu Piemontu chowają się plakietki BI i NO. Pełne 44 px wymaga innej interakcji (np. tapnięcie w siatkę otwiera jej listę w panelu); to otwarte. Drobny tekst: plakietki zostają 11 px (12 px poszerzało je i chowało kolejne), licznik w dolnym pasku 10,5 px jest wspólny z częścią Food, a pasek przy 390 px jest ciasny, więc bez zmian.
- (Pierwotnie) **U6** (telefon: pieczątki 28 px, drobny tekst) nie wchodził do paczki. Na telefonie przy przybliżeniu regionu część plakietek (np. AT i AL w Piemoncie) chowa się przy kolizjach i wraca po przybliżeniu, tak jak przed zmianą.

### T4. Pary z daniami, etap 1: artykuły o daniach (7 grudnia 2026, zrobione)

Odwrócony kierunek: zamiast szukać dań w artykułach o winach (to się wyczerpało) przejrzeliśmy artykuły it.wikipedia wszystkich 202 dań, które już są źródłem dania. Skan dopasował linki `[[…]]` (z przekierowaniami) do artykułów, które są źródłem naszych win; każdy trafiony akapit przeczytany w całości.

- **25 nowych par, 52 wina mają teraz „Pairs with”** (było 32; 71 par, 39 dań). Asiago 9 win (akapit „Abbinamenti enogastronomici”: Valpolicella, Vernaccia di San Gimignano, Biferno, Franciacorta, Colli Berici, Colli del Trasimeno, Piave, Bardolino Superiore, Merlara); Agnolotti 4 (Dolcetto di Ovada, Dolcetto d'Alba, Barbera d'Asti, Barbera del Monferrato; lista dotyczy agnolotti piemontesi, w tym del plin); Gorgonzola 3 (Barolo, Moscato di Scanzo, Marsala; przypis do strony konsorcjum); Mocetta 3 (Valle d'Aosta Torrette, Canavese, Valli Ossolane); Seadas 2 (Vermentino di Gallura, Vermentino di Sardegna); po jednej: Bagna càuda → Barbaresco, Baccalà alla vicentina → Breganze (Vespaiolo), Prosciutto di Parma → Prosecco, Bistecca alla fiorentina → Chianti Classico.
- **Schemat:** `pairs` bez zmian (indeks dla strony dań od niego zależy); nowe opcjonalne `pairsSources` (danie → adres), gdy para pochodzi ze źródła dania, a nie wina. Walidator: klucz musi być w `pairs`, adres w `sources` wina albo tego dania. Karta napoju pokazuje pod „Pairs with” linię „Pairing from …”.
- **Zasady odrzucania:** wino jako składnik (Marsala w tiramisù, cannolo, lasagne, vincisgrassi, pandolce; Frascati w abbacchio; grappa w cjarsons i gubanie; limoncello i Strega w pastierze i babie; vermouth w pitta 'mpigliata); sam szczep zamiast oznaczenia (Barbera, Nebbiolo, Dolcetto, Grignolino przy bollito, lambrusco i malvasia przy prosciutto, Fumin przy fontinie); artykuły zbiorcze o kuchni regionu (Umbria: palomba, pasta alla norcina, fagiolina; Basilicata: lagane); akapity pod `{{cn}}`, `{{senza fonte}}`, `{{chiarire}}` (w trafionych artykułach znaczniki stały gdzie indziej). Fontina → Petite Arvine: nie mamy osobnego wpisu dla tego typu, więc bez pary.
- **Czeka na paczkę Sardynii:** Seadas → Malvasia di Bosa, Vernaccia di Oristano, Moscato di Sardegna (tych DOC jeszcze nie ma na mapie). Asiago → Solopaca czeka na Kampanię.
- **Poprawka przy okazji:** pieczątki dań bez ilustracji (np. Asiago, ikona `forma`) były puste w „Pairs with” na stronie napojów, bo strona nie ma symboli `#ic-*`; teraz rysunek ikony jest wstawiany wprost.
- **Etap 2:** zob. niżej.

### T4. Pary z daniami, etap 2: strony konsorcjów (7 grudnia 2026, zrobione)

Przejrzane mapy witryn (`sitemap.xml`) konsorcjów ok. 20 serów i wędlin DOP/IGP z mapy oraz ok. 35 konsorcjów win; pobrane strony o „abbinamenti” i przepisy, w tekście szukane nazwy naszych win (strony serów) albo nazwy naszych dań (strony win).

- **14 nowych par, 61 win ma teraz „Pairs with”** (85 par, 42 dania).
  - Consorzio Gorgonzola DOP, artykuł „Tempo di vendemmia: quale vino abbinare al Gorgonzola DOP?” (25 października 2022): dolce z białymi Orvieto (Classico), Frascati Superiore, Gavi; piccante z czerwonymi Barbaresco, Carema, Gattinara, Ghemme, Chianti Classico (Riserva), Amarone. Barolo i Marsala już były z Wikipedii. Gorgonzola ma teraz 12 win w „Drink with it”.
  - Consorzio Montasio (sommelier F.I.S., 7 grudnia 2018): Montasio stagionato z Picolit (Colli Orientali del Friuli Picolit).
  - Consorzio Franciacorta: Canederli allo speck in brodo z Franciacorta Brut (przepis z abbinamento), Spaghetti alle vongole z Extra Dry (strona „Tipologie e abbinamenti”).
  - Consorzio Prosecco DOC: Frico („Abbinamento: Prosecco DOC”).
  - Istituto Trentodoc: Spaghetti alle vongole („si abbina egregiamente con lo spumante Trentodoc”).
  - Consorzio Parmigiano Reggiano, „Wine and Parmigiano Reggiano” (strona wczytywana skryptem, odczytana w przeglądarce): 12 miesięcy z Lambrusco di Sorbara, 24 miesiące z Lambrusco Reggiano (już było) i Lambrusco Mantovano, ponad 60 miesięcy z Marsala Superiore. Spergola, Pignoletto i Malvasia są tam podane jako szczepy, więc bez par. Razem w etapie 2: **17 par, 88 par przy 61 winach**.
- **Schemat i kod:** lista uznanych stron konsorcjów w `src/wine/consortia.ts` (host → podpis). Adres w `pairsSources` może pochodzić z tej listy, nawet gdy nie ma go w `sources` wina ani dania; inne adresy walidator odrzuca. Linia pod „Pairs with” ma teraz postać „danie: źródło”, gdy par ze źródłem jest kilka.
- **Odrzucone:** sam szczep zamiast oznaczenia (Montasio: Merlot, Pinot nero, Cabernet Franc, Refosco, Schioppettino; Gorgonzola: Riesling, Pinot bianco, Malvasia, Cabernet; Fontina: Petite Arvine, Fumin, Sauvignon); nazwy niejednoznaczne (Gorgonzola: „Recioto” bez nazwy strefy, „Chiaretto del Garda”: Bardolino czy Riviera del Garda); Lagrein Kretzer (DOC Alto Adige jeszcze nie ma na mapie); wydarzenia i degustacje zamiast zaleceń (Mozzarella di Bufala na Vinitaly, SalumiAmo z Chianti Classico i Prosecco, Pecorino Toscano na Chianti Classico Collection); strony winiarni zamiast konsorcjum (montepulcianodabruzzo.it); przepisy z winem jako składnikiem (Prosecco: finto tiramisù, risotto z Montasio).
- **Długie listy:** „Drink with it” i „Pairs with” pokazują 5 pozycji (w „Drink with it” najpierw DOCG), reszta w zwiniętym „N more drinks / dishes” (klasa `.list-more` w `style.css`).
- **Bez wyniku:** strony konsorcjów Bresaoli („białe wina”, bez nazw), Pecorino Toscano (tylko jedzenie: miód, gruszki, orzechy…), Pecorino Romano, Prosciutto di Parma, San Daniele, Mortadelli, Speck, Mozzarelli, Castelmagno i Caciocavallo Silano (także po wyrenderowaniu w przeglądarce: brak stron o winach) oraz Fontiny (tylko ogólne grupy albo treść wczytywana skryptem), Chianti Classico („Pillole di degustazione e abbinamenti” bez dań). Bez mapy witryny albo bez strony: Mortadella Bologna, Castelmagno, Culatello, Fiore Sardo, Lardo di Colonnata, Puzzone di Moena i wiele konsorcjów win (Orvieto, Brunello, Asti, Lugana, Etna, Vulture, Cannonau i inne).
- **Dalej:** po paczkach DOC Kampanii, Sardynii i Trentino-Alto Adige wrócić do odłożonych par (Seadas, Asiago → Solopaca, Gorgonzola → Lagrein Kretzer).

### „Goes well with” z portali turystycznych regionów (7 grudnia 2026, częściowo)

33 wina z kanonu nie miały tabeli „Goes well with”. Decyzja użytkownika: źródłem może być oficjalny portal turystyczny regionu (stopka wskazuje Regione albo jej agencję), i to tylko akapit o tym winie. Przewodniki, media, sklepy i winiarnie się nie liczą.

- **Zrobione: 14 win.** Cannonau di Sardegna i Vermentino di Gallura (sardegnaturismo.it), Vernaccia di San Gimignano (visittuscany.com), Cirò (calabriastraordinaria.it, sardella), Cinque Terre (lamialiguria.it), Cesanese del Piglio i Est! Est!! Est!!! (visitlazio.com), Colli Bolognesi Pignoletto (emiliaromagnaturismo.it), Colli Orientali del Friuli Picolit i Ramandolo (turismofvg.it, strony przepisów „il vino perfetto che la accompagna”), Franciacorta (in-lombardia.it, Aria S.p.A.), Trento (visittrentino.info, Trentino Marketing: Provincia autonoma, nie Regione), Montefalco Sagrantino (umbriatourism.it, tylko sanguinaccio do Sagrantino Passito), Marsala (visitsicily.info, słodycze z Erice do Marsali Riserva Superiore). Przy okazji para Picolit → Gubana (ta sama strona).
- **Grupy tylko z tekstu:** „formaggi” bez rodzaju nie daje grupy serów (Vermentino di Gallura, Trento).
- **Kod:** `REGIONAL_PORTALS` i `publisherOf` w `src/wine/consortia.ts`; karta pisze „From Regione Sardegna · sardegnaturismo.it”.
- **Odrzucone:** Carignano del Sulcis („vino da pasto”), Primitivo („complex Mediterranean dishes”), Barbera d'Asti (sagra: „vini locali”), Torgiano (portal mówi o Rosso di Torgiano DOC, nie o Riserva DOCG), Frascati Superiore i Cannellino (akapit o Frascati DOC; Cannellino bez potraw), Cirò Classico (od 2023 osobna DOCG, akapit o Cirò DOC), Colli di Luni (akapit o czerwonym, u nas biały), Verdicchio (portal Marche tylko ogólnie o „21 vini”).
- **Bez wyniku na portalach:** Lago di Caldaro, Conegliano Valdobbiadene, Rosazzo, Cinque Terre Sciacchetrà, Amelia, Assisi, Castel del Monte (Bombino nero, Nero di Troia Riserva), Primitivo di Manduria Dolce Naturale, Cerasuolo di Vittoria.

### T5. Barwniki skórki: antocyjany szczepów (7 grudnia 2026, zrobione)

Pytanie: czy dodać związki fenolowe do win. Per wino (DOC/DOCG) nie ma rzetelnego źródła: ilość fenoli zależy od rocznika, producenta i maceracji, a disciplinari jej nie podają. Mattivi 2006 (J. Agric. Food Chem., 91 odmian) jest płatny i niedostępny, a Phenol-Explorer nie dał się odczytać (błąd certyfikatu). Liczb znanych tylko z wyników wyszukiwania nie wpisujemy.

- **Źródło:** Mattivi, Scienza, Failla, Villa, Anzani, Tedesco, Gianazza, Righetti (1990), „Vitis vinifera – a chemotaxonomic approach: Anthocyanins in the skin”, Vitis 29 (Special Issue): 119–133, doi:10.5073/vitis.1990.29.special-issue.119-133, CC BY 4.0. Około 500 próbek z ok. 120 odmian (głównie z kolekcji północnych Włoch), podział na grupy według udziałów pięciu antocyjanów i estrów (tab. 1), średnie grup w tab. 5.
- **Dane:** `data/grape-anthocyanins.json`: średni profil każdej grupy (% pól pików przy 520 nm) i przynależność 27 naszych czerwonych szczepów, z nazwą wydrukowaną w tab. 1. Bez łącznej zawartości (SD prawie równe średniej) i bez opisów barwy wina, których autorzy nie podają. Walidacja w `scripts/check-wines.ts` (znany szczep, tylko czerwony, raz, znana grupa, udziały ~100%).
- **Widok:** sekcja „Skin pigments” na karcie szczepu w panelu i w Grape atlas (`src/wine/anthocyanins.ts`): pasek udziałów, dominujący barwnik, udział estrów, wyraźnie jako średnia grupy, z pełną atrybucją. Nie na karcie wina.
- **Pominięte celowo:** Fortana (w tab. 1 „Fortana” w grupie 1-a, a jej synonim „Uva d'oro” w grupie 3), Schiava, Groppello i Bombino (kilka odmian o tej nazwie w różnych grupach), Enantio („Foglia frastagliata”: synonimu nie potwierdzają nasze źródła), Pinot grigio (grupa 0, ale u nas biały). Nie użyto Cook Papini i in. 2010 (Vitis 49) dla Nebbiolo: „Nebbiolo di Dronero” to prawdopodobnie inna odmiana.
- **Brak w artykule:** Montepulciano (na s. 128 „Montepulciano” to lokalna nazwa Sangiovese), Nero d'Avola, Primitivo, Negroamaro, Cannonau, Dolcetto, Sagrantino i inne południowe szczepy. Taniny, resweratrol i szczepy białe: poza zakresem źródła.
