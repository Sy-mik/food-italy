# Plan: model okolicy z OpenStreetMap (ciągła mapa i zbliżenia)

Zapisany 8 grudnia 2026 po pilocie na gałęzi `osm-pilot`. Uzupełnia `docs/PLAN-MIEJSCA.md`: zmienia sposób budowania plansz okolic (kroki 3–4 tamtego planu), nie zmienia danych miejsc, warstwy Places ani kart.

## Po co

Plansza „Mondello” w wersji 1 powstała ręcznie: brzeg, góry i domy były zgadywane, a miejsca poza kaflem stały na działkach pokazujących tylko kierunek. Każda nowa okolica oznaczałaby tę samą ręczną pracę od zera.

Nowy sposób: teren, brzeg, drogi i zabudowa generują się z OpenStreetMap i modelu wysokości, a ręcznie stawiamy tylko budowle i tagi miejsc. Model okolicy rośnie przez dokładanie kolejnych klocków, zamiast powstawać jako osobne małe plansze.

## Dwa poziomy

| Poziom | Skala | Co pokazuje | Co jest umowne |
|---|---|---|---|
| Mapa okolicy | ok. 45 m na voxel (22 voxele na km) | brzeg, góry, lasy, główne drogi, strefy zabudowy, pozycje budowli | domy (klocek z dachem na pole), plaża poszerzona do 3 pól, budowle większe niż w skali, góry przewyższone ok. 2,5 raza |
| Zbliżenie miejsca | 2,5 m na voxel (400 voxeli na km) | obrysy budynków z liczbą kondygnacji, wszystkie ulice, mola, plaża w prawdziwej szerokości, drzewa | kondygnacja 2 voxele (5 m), kolory ścian i rodzaj dachu losowane na budynek, parasole i łodzie dosypane regułą, ruch (pływacy, spacerowicze, autobusy, kuter, żaglówka) jako scenografia |

Gęstsza siatka dla całej okolicy nie ma sensu: przy 2,5 m obszar Mondello–Arenella miałby kilkaset razy więcej pól, a model wysokości ma i tak rozdzielczość ok. 30 m.

## Co już jest (gałąź `osm-pilot`, bez pusha)

- **Skrypt `scripts/build-area-osm.mjs`** (`npm run area:osm -- <plansza>`, `--refresh` pobiera dane od nowa). Pobiera OSM przez Overpass i kafle wysokości, rasteryzuje do `src/explainers/areas/boards/data/<plansza>.osm.json`. Odpowiedzi leżą w `.geo-cache`.
  - Tryb zwykły: brzeg, pokrycie terenu, główne drogi, liczba budynków na pole, wysokość, szczyty, pola budowli.
  - Tryb szczegółowy (`detail`): dodatkowo numer budynku i liczba kondygnacji na pole, ulice z szerokością, mola, drzewa, budynki z nazwą.
  - Samokontrola: projekcja sprawdzana na pięciu punktach z nagłówka wersji 1 (różnica do 1,2 pola), wysokości na szczytach z OSM.
- **Silnik** (`capitals/engine.ts`): geometria należy do instancji (`engine({ side, origin, plots })`). Plansze stolic używają instancji standardowej i renderują się identycznie jak przed zmianą (porównane skróty list renderowania Mediolanu, Neapolu, Florencji i Mondello v1 w czterech obrotach).
- **Plansza `mondello-osm`**: mapa okolicy 144 × 232 pola, od Capo Gallo po Arenellę, z całym Monte Pellegrino. Budowle: Torre della Tonnara, Antico Stabilimento Balneare, latarnia na Capo Gallo, sanktuarium Santa Rosalia, Castello Utveggio, pięć wejść do jaskiń, stara droga pielgrzymów. Tagi: plaża Mondello, Addaura, Capo Gallo.
- **Plansza `mondello-borgo`**: zbliżenie 260 × 260 pól (kwadrat 650 m): port, plac z wieżą, ulice borgo, plaża z parasolami, zakład kąpielowy na palach. Ruch: pływacy na płyciźnie, spacerowicze przy wodzie, dwa autobusy na głównej ulicy (bez numeru linii, kolory umowne), kuter z portu i żaglówka w zatoce; trasy liczone z danych OSM przy budowie planszy.
- **Plansza `mondello-play`** (próba z 8 grudnia 2026): borgo „na wesoło”, 120 × 120 pól, duże przerysowane budowle i postacie jak na planszach stolic. OSM jest tu tylko wzorem układu (zatoka, plaża, port, plac z wieżą, zakład kąpielowy); brzeg to gładka krzywa, domy stoją na regularnych działkach, a promenada, kabiny, parasole, budka ratownika, kiosk, stragan i cały ruch to scenografia. Jeśli ten kierunek zostaje, zbliżenia przestają być generowane 1:1 z OSM (zmienia wiersz „Zbliżenie miejsca” i krok 4).
- **Podgląd:** `?demo=areas&board=mondello-osm` `&board=mondello-borgo` albo `&board=mondello-play` przy `#explainer/areas/mondello-capo-gallo`. Dane okolicy nadal wskazują planszę wersji 1.
- **Plansza `mondello-monti`** (próba z 8 grudnia 2026, kierunek przyjęty przez Szymona): borgo „na wesoło” z całą plażą i dwiema dużymi górami. Kafel ma 120 × 190 pól (`makeBuild` w `mondello-play.ts` przyjmuje długość planszy i linię brzegu; `mondello-play` zostaje 120 × 120): łuk plaży biegnie od portu do Valdesi. Za borgo stoi Monte Gallo, za końcem plaży Monte Pellegrino z pasem Addaury. Sprawdza dwie rzeczy: sufit świata ustawiany dla planszy (`world.zmax`, tu 128 zamiast 84; szczyty mają 94 i 101 voxeli, w proporcji 562 m do 606 m) oraz obrys, który nie jest kwadratem (świat o boku 292). Kształt gór, ich odległość od borgo, przebieg plaży za polem 119 oraz droga i domy Addaury są umowne. Koszt: w widoku całej planszy postacie są ok. 2,4 raza mniejsze niż na `mondello-play`; góry zasłaniają część planszy w niektórych obrotach (przyjęte: zasłanianiem nie przejmujemy się tak jak na planszach stolic). Niesprawdzone: telefon, tryb nocny, czas budowy.
- **Duża plansza Wezuwiusza** (8 grudnia 2026, `src/explainers/closeups/`): nowe objaśnienie `closeups` (`#explainer/closeups/vesuvio`) na duże plansze pojedynczych miejsc z plansz stolic. Tag na planszy stolicy dostaje pole `closeup` (w `TagInfo`), a w jego opisie pojawia się przycisk „SEE IT UP CLOSE”; z dużej planszy wraca przycisk „BACK TO NAPOLI”. Wezuwiusz stoi na okrągłej planszy (koło o promieniu 114 pól, świat o boku 232, sufit 150): Gran Cono z kraterem i dymem ma 135 voxeli, grzbiet Monte Somma 119 (proporcja 1281 m do 1132 m). Cztery tagi: krater, Monte Somma, pola pomidorów (tekst i dania z tagu `vesuvio` Neapolu), Pompeje; fakty z en.wikipedia (Mount Vesuvius). Umowne: kształt stożka i położenie grzbietu (od północnego zachodu, żeby było go widać obok stożka), jęzor lawy, ścieżka z turystami, obserwatorium, lasy, winnice, sady, miasteczko i pociąg nad zatoką, ruiny Pompejów. Działka `vesuvio` na planszy Neapolu zostaje bez zmian. Przy okazji silnik trzyma wysokość voxela w 16 bitach (wcześniej 8, więc powyżej z = 127 wysokości by się zawijały). Sprawdzone: wejście z nakładki miasta, z miasta w miejscu mapy (panel boczny) i z kart na telefonie, powrót do Neapolu. Niesprawdzone: tryb nocny. Słaby punkt: na telefonie okno 1:1 pokazuje środek zbocza, a nie cały wulkan.
- **Neapol z Wezuwiuszem w tle** (próba z 8 grudnia 2026, zmiana silnika stolic): wulkan zszedł z kafla głównego na własne okrągłe pole o promieniu 50 na wschód od kafla, poza siatką 3×3 (`buildVolcano` w `cities/napoli.ts`). Gran Cono ma ok. 93 voxele, grzbiet Sommy 82. Zwolniony wschodni brzeg kafla zajęły przedmieścia, pola i miasteczka (te same reguły dzielnic co wcześniej). Nowe w silniku: `World.field(x0, y0, wx, wy, tag, top, fn)` (pole dowolnej wielkości; `top` zwraca 0 tam, gdzie pola nie ma, więc obrys jest dowolny; `plot()` to teraz `field()` na slocie), `City.world = { pad, zmax, top }` (dopłata pól przed układem 3×3, sufit, margines płótna) i `engineFor(city)` (silnik dla miasta; używa go plansza miasta i klocki `?plots` na mapie). Pozostałe miasta korzystają ze standardowego silnika bez zmian. Do zrobienia, jeśli próba zostaje: usunąć z `napoli.ts` martwe gałęzie zboczy na kaflu, poprawić `lede` i `alt` (piszą o wulkanie nad zatoką, co dalej jest prawdą, ale nie o polu), rozróżnić dwa podpisy „Vesuvio” (pole wulkanu i działka z pomidorami), dopracować zwolnioną część kafla. Na telefonie okno pokazuje kafel główny, więc wulkan widać dopiero po przesunięciu albo na karcie.
- **Wezuwiusz „na wesoło”** (8 grudnia 2026, po uwagach Szymona): obie wersje (pole w tle Neapolu i duża plansza) mają teraz sylwetkę szerszą niż wyższą, z dwoma garbami obok siebie: Gran Cono z prawej, garb Sommy z lewej, na tej samej przekątnej, z siodłem między nimi. Duża plansza: 98 i 87 voxeli; pole w Neapolu: około 65 i 58 (wcześniejsze liczby w tym pliku, 135/119 i 93/82, są nieaktualne). Doszły: kłąb dymu nad kraterem (rosnące obłoczki znoszone wiatrem), ptaki nad kraterem, pinie parasolowate u podnóża, a na dużej planszy kozy na zaroślach. Wszystko to scenografia, nie dane; dziś z krateru unoszą się tylko słabe opary.
- **Wezuwiusz w Neapolu jako szeroki masyw za miastem** (8 grudnia 2026, według zdjęcia z zatoki od Szymona): pole wulkanu to teraz elipsa 190 × 64 pola wyciągnięta wzdłuż przekątnej planszy, więc na ekranie leży poziomo za kaflem głównym i jest od niego szersza. Dwa łagodne szczyty daleko od siebie (około 59 i 52 voxele), płytkie siodło, miasteczka z małych domów u podnóża, jęzor lawy, dym, ptaki, pinie. Pole stoi za tylnym rogiem kafla, czyli na północnym wschodzie: położenie jest umowne (naprawdę wulkan leży na wschód i południowy wschód od miasta). Świat Neapolu ma dopłatę 48 pól od północy i wschodu. Wulkan dostał własny tag `vulcano` („Vesuvio · the volcano”, z przyciskiem dużej planszy), a działka z pomidorami nazywa się teraz „Slopes of Vesuvio · tomato fields”, więc podpisy się nie powtarzają. Silnik: pole leżące na kilku slotach dostaje jeden podpis. Duża plansza wulkanu (`closeups/vesuvio.ts`) została przy poprzednim kształcie.
- **Neapol: pola według kierunków świata** (8 grudnia 2026, decyzja Szymona): wulkan wrócił na wschód od kafla (elipsa 160 × 64 pola, środek w polu świata (120, −24)), a trzy działki wyszły ze slotów siatki: pola pomidorów stoją u południowego podnóża wulkanu, Gragnano dalej na południowy wschód, Sorrento na południe z odchyleniem na wschód. Pozzuoli i Castel Volturno zostały w slotach, bo te wypadają we właściwych kierunkach. Wpis wyżej o położeniu wulkanu za tylnym rogiem kafla jest nieaktualny. Świat Neapolu ma dopłatę 88 pól od wschodu (bok 312), więc w widoku całości miasto jest około 28% mniejsze niż na standardowej planszy. Silnik: podpisy liczą się z prostokątów zbudowanych działek i pól (`regions`), a nie z ośmiu slotów, więc pole w dowolnym miejscu dostaje podpis.
- **Wezuwiusz razem z pomidorami, bez osobnej planszy** (8 grudnia 2026 wieczorem, decyzja Szymona): działka z polem pomidorów i duża plansza Wezuwiusza (`closeups`) usunięte. Tarasy pomidorów z murkami z lawy, dom z pękami piennolo pod portykiem i rolnik są teraz na południowym podnóżu pola wulkanu, a z dużej planszy przeszły obserwatorium na zachodnim zboczu i ścieżka zakosami na krater z turystami. Jeden tag `vesuvio` łączy wulkan i pomidory (wysokość, ostatnia erupcja, piennolo, San Marzano). Szczyty: 66 i 56 voxeli; sufit świata Neapolu 112. Wpisy powyżej o dużej planszy są historyczne.
- **Zasady po 8 grudnia 2026 (decyzja Szymona):** spisane w `docs/ZASADY-PLANSZ.md` (rozmiar i obrys plansz, góry i wulkany, zasłanianie, osobne duże plansze, kontrola przed oddaniem).

## Decyzje

1. **Projekcja jest stała.** Punkt 38.2015 N, 13.3273 E leży w polu (60.5, 60.6), 22 voxele na km, północ = [1, −1]. Siatka rośnie przez zmianę `x0`, `y0`, `nx`, `ny`; pola wpisane w plikach plansz zostają ważne.
2. **Świat mapy okolicy jest kwadratem bez działek.** Miejsca, które w wersji 1 stały na działkach „w kierunku” (Sferracavallo, Barcarello, Isola delle Femmine), wejdą jako zwykłe klocki na zachód. To zmienia ustalenie z kroku 4 w `PLAN-MIEJSCA.md`.
3. **Wersja 1 zostaje planszą wskazaną w danych**, dopóki mapa okolicy nie ma wszystkich sześciu miejsc.
4. **Budowle ręczne stoją w polach wyliczonych z OSM** (lista `points` w skrypcie), a ich bryła jest celowo większa niż w skali.
5. **Zbliżenia mają własną projekcję** (własny punkt odniesienia i skalę), ten sam kierunek północy co mapa okolicy.

## Kolejne kroki

Każdy krok to osobny commit; po każdym przegląd.

1. **Klocki na zachód.** Rozszerzyć siatkę mapy okolicy o Sferracavallo z Barcarello i Isola delle Femmine z wysepką (cały obszar to ok. 180 × 305 pól, świat o boku ok. 330). Dodać tagi trzech brakujących miejsc. Gotowe, gdy plansza ma wszystkie sześć miejsc z danych.
   **Zrobione 8 grudnia 2026, ale na planszy `mondello-monti`, nie na mapie z OSM** (wybór Szymona). Za Monte Gallo i na lewo od niego doszedł klocek z zatoką Sferracavallo i portem, skałami Barcarello pod tylną ścianą góry i brzegiem do Isola delle Femmine z wysepką i ruiną wieży. Kierunki są z OSM, odległości jak na reszcie planszy, a wszystkie sześć miejsc ma tag. Commit 2c54e49. Ocena Szymona: Mondello i Capo Gallo „wyglądają wstępnie ok”.
   **Na przyszłość (życzenie Szymona):** lepsze odwzorowanie gór (Monte Gallo i Monte Pellegrino są dziś umowne: ściana, płaskowyż, garby) i, być może, dodatkowo Capo Gallo widziane od strony Mondello.
2. **Podmiana planszy w danych.** Pole `board` okolicy wskazuje `mondello-monti` (po kroku 1 to ona ma wszystkie miejsca, nie mapa z OSM); wersja 1 i `backPlots` znikają. Gotowe, gdy `npm run check` i `npm run build` przechodzą, a link `#explainer/areas/mondello-capo-gallo/<miejsce>` działa dla każdego miejsca.
3. **Przejście do zbliżenia.** Miejsce na mapie okolicy, które ma zbliżenie, otwiera je (pole w danych miejsca albo w pliku planszy; do ustalenia). Pierwsze: plaża Mondello → `mondello-borgo`.
4. **Wygląd zbliżenia borgo** na podstawie zdjęć: kolory domów, zakład kąpielowy, plac z wieżą, duże szare bloki przy placu (sprawdzić, czy to jeden budynek, czy rząd domów).
5. **Zabudowa na mapie okolicy.** Zamiast klocka na każde pole z budynkami: domy stawiane regułą w strefach zabudowy, jak wille w wersji 1.
6. **Drugie zbliżenie:** sanktuarium Santa Rosalia (fasada przy skale, grota). Wymaga zdjęć fasady i placu.
7. **Telefon.** Okno planszy pokazuje dziś wycinek mapy okolicy w skali 1:1; ustalić kadr startowy dla dużego świata.
8. **Podpisy źródeł na stronie.** „© OpenStreetMap contributors” oraz źródła wysokości. Warunek wyjścia okolicy ze stanu draft.

## Otwarte sprawy

- **Licencja wysokości.** Kafle Tilezen Terrain Tiles wymagają podpisu źródeł (EU-DEM z danych Copernicus, SRTM z USGS). Warunków użycia komercyjnego nie potwierdziłem; sprawdzić przed publikacją.
- **Wysokości na szczytach.** Model zaniża szczyty o 10–35 m (wygładzenie). Dwa punkty szczytów w OSM leżą obok grzbietu (Pizzo Sella, Monte Santa Margherita), a Pizzo Grattarola wypada w polu, które model ma na poziomie morza; linia brzegowa z OSM i model wysokości zgadzają się ze sobą.
- **Klify** od strony morza wychodzą zbyt łagodnie, a wejścia do jaskiń na mapie okolicy wyglądają jak małe wieżyczki. Do poprawy po zdjęciach.
- **Budowle bez źródła.** Sanktuarium, Castello Utveggio i jaskinie postawiłem z ogólnej wiedzy; nie mają tagów miejsc ani wpisów w danych. Zasada z `PLAN-MIEJSCA.md` („budowle tylko te, które opisują źródła miejsc”) wymaga decyzji: dopisać miejsca do danych ze źródłami albo zostawić jako scenografię.
- **Overpass.** Publiczny serwer bywa przeciążony (kody 502); skrypt ponawia do ok. 10 minut. Publiczne kopie nie działały 8 grudnia 2026.
- **Wielkość świata.** Bok do ok. 400–500 pól mieści się w obecnym silniku; czasu budowy nie mierzyłem. Większy obszar wymaga ładowania klockami.
- **Scalenie z `main`.** Inne sesje mają niezacommitowane zmiany w `src/explainers/capitals/` (bez `engine.ts` i `board-view.ts` w chwili rozpoczęcia pilota). Przed scaleniem sprawdzić `git status` na `main`.

## Zasady pracy

- Dane z OSM i wysokości zmieniamy tylko przez skrypt; pliku `*.osm.json` nie poprawiamy ręcznie.
- Po każdej zmianie silnika: skróty list renderowania stolic muszą zostać identyczne.
- Po każdej zmianie planszy: zrzuty czterech obrotów i jednego linku do miejsca, `npm run check`, `npm run build`.
- Claude nie wypełnia pola `tip` i nie dopisuje faktów o miejscach bez źródła.
