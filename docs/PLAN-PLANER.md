# Planer wyjazdu (B-083)

*15 grudnia 2026. Pozycja B-083 z backlogu produktu (decyzja D-028): MVP planera dla regionów z lokalami. Bez analityki.*

## „My trip”: papierowa mapa i plan każdego regionu (30 grudnia 2026)

Odkrywanie (mapa, plansze) i podróż (co i gdzie zjem) to dwie osobne drogi; ta sekcja ma pierwszeństwo przed opisem MVP niżej.

- **Wejście:** „My trip” w dolnym pasku telefonu (Map · Dishes · My trip · More) i w nagłówku na komputerze. Paszport na telefonie przeszedł do More. Na telefonie pasek zostaje widoczny nad planem; inna karta zamyka plan.
- **Każdy z 20 regionów** ma plan. Region z lokalami układa się wokół nich, a region bez lokali z miejsc na planszy stolicy: miejscowość, scena, dania i zdanie „We have not checked a place in … yet. Ask for these by name.”.
- **Mapa regionu** (`paper.ts`, dane z `board.ts`): płaski papier, bez ramy i dioramy, z naklejkami z planszy. Naklejka jest przyciskiem: dodaje dzień w tym miejscu albo go zabiera. To samo robią przyciski „Add a day in”, bo podpis naklejki bez wolnego miejsca znika.
- **Adres:** miejsca wybrane na mapie po `+`, np. `#plan/lazio:3+roma+ariccia`. `#plan/+12` dopisuje region (kod ISTAT) do własnej podróży; tak prowadzi karta regionu.
- **Zapis:** podróż zostaje w przeglądarce (`flavours-of-italy:trip:v1`) po każdej zmianie trasy. Plan spoza niej (z cudzego linku) ma tytuł „A shared trip” i jej nie nadpisuje, dopóki ktoś nie kliknie „Replace my trip with this one”.
- **Trasa z samej listy** ma najwyżej trzy regiony, te z największą liczbą dań.
- **Dzień:** scena miejsca, dania z listy, dwa lokale; reszta dań i lokali jest zwinięta, a na wydruku rozwinięta.
- **Kolejność dni** w regionie: od pierwszej miejscowości zawsze do najbliższej w linii prostej. To nie jest czas dojazdu.

Nie ma jeszcze: dodawania do podróży z planszy regionu ani z kartki miejsca, planu dla jednego miasta poza stolicą bez regionu, miesiąca wyjazdu ani sezonów w planie.

Test: `node scripts/check-plan.mjs <adres serwera>`.

## Co robi MVP

- **Adres:** `#plan`, a z trasą `#plan/liguria:2,emilia-romagna:3` (krótka nazwa regionu z nazwy pliku w `data/places/`, po dwukropku liczba dni). Takim linkiem można podzielić się planem; po przeładowaniu plan wraca. Nieznane regiony i powtórzenia są pomijane, dni przycinane do 1–7, a brak liczby (`#plan/lazio`) to 2 dni.
- **Wejście:** link „Plan a food trip” w panelu startowym (pod powitaniem) i „Plan a food trip in <region>” w karcie regionu, ale tylko w regionie z lokalami (otwiera `#plan/<region>:2`). Układ mapy się nie zmienia.
- **Wybór:** regiony z lokalami (dziś Liguria, Emilia-Romagna, Lazio, Campania, Sicilia; nowy plik w `data/places/` od razu dodaje region), dni w każdym (1–7), kolejność strzałkami ↑ ↓, usuwanie ✕. Każda zmiana od razu przelicza wynik i podmienia adres (bez nowego wpisu w historii).
- **Dania z listy** (30 grudnia 2026): plan układa się wokół dań oznaczonych „Want to try”. `#plan` bez regionów zaczyna od regionów, w których są dla nich lokale, po 2 dni. Karta dania po oznaczeniu pokazuje „Plan a trip with N dishes from your list” (liczą się tylko dania z lokalem).
- **Dania w adresie:** `#plan/lazio:2/carbonara,suppli`. „Copy link to this plan” dopisuje je, bo odbiorca nie ma naszej listy. Taki plan nie rusza jego listy, dopóki nie wybierze „Add these dishes to my list”. Strona dania z lokalem prowadzi pod `#plan//<danie>` (bez regionu: trasa bierze się z dania).
- **Wynik dzień po dniu:** dla każdego dnia miasto, „Try today” (dania serwowane w lokalach tego dnia, z linkiem do karty dania) i „Where to eat” (lokale z `data/places/`: nazwa, rodzaj, adres i gmina, polecenia, dania z notatkami, „Open in Maps”, źródła i „Checked <miesiąc rok>” z `verifiedAt`). Pod regionem: miasta, na które zabrakło dni, i „Also worth trying” (dania z kanonu regionu, których nie serwuje żaden lokal z planu).
- **Mapa trasy:** granice regionów ISTAT w projekcji mapy głównej, kadr na wybrane regiony, miasta w kolejności dni połączone przerywaną linią, w kółku numer pierwszego dnia w mieście. Bez kafli i zewnętrznych map. Kółko, które zachodziłoby na wcześniejsze (Genova i Recco na mapie całych Włoch), jest odsunięte o 22–40 px i połączone cienką linią z kropką w prawdziwym miejscu, więc każdy numer dnia jest widoczny. Podpis miasta, który zachodziłby na inny, jest pomijany (nazwa jest na liście dni).
- **Wydruk:** przycisk „Print / Save as PDF” (`window.print()`). Na wydruku tylko planer: mała mapa trasy, trasa w jednej linii, lista dzień po dniu z adresami; bez przycisków, linków i linków partnerskich.
- **Linki partnerskie:** jeden link GetYourGuide na miasto planu, pod regionem, przez `gygHref` z `src/monetize.ts` i z tym samym oznaczeniem co w B-082 („Affiliate link · we may earn a commission”, `rel="sponsored noopener"`). Przy pustym `gygPartnerId` linków nie ma. Stopka planera ma wtedy to samo wyjaśnienie co stopka panelu startowego.
- **Treść:** tylko dane z repo. Bez godzin otwarcia, cen, czasów dojazdu i odległości.

Kod: `src/planner/` (`plan.ts` adres i reguła dni, `map.ts` mapa trasy, `index.ts` widok, `planner.css`), wejście w `src/panel.ts`, router w `src/main.ts`, regiony z lokalami w `src/places.ts` (`placeRegions`). Moduł ładuje się dopiero przy wejściu na `#plan` (`import()`), więc paczka startowa rośnie tylko o link w panelu i obsługę adresu.

## Reguła dzielenia na dni

Lokale regionu grupujemy po gminie (`comune`). Kolejność miast: stolica regionu, potem miasta z największą liczbą lokali, przy remisie kolejność z pliku.

1. **Dni mniej niż miast:** po jednym dniu w pierwszych miastach. Pozostałe miasta są wypisane pod regionem („Not on this plan: …”).
2. **Dni więcej niż miast:** każde miasto dostaje dzień, a każdy kolejny dzień idzie do miasta, w którym na jeden dzień przypada najwięcej lokali (przy remisie wcześniejsze). Miasto nie dostaje więcej dni niż ma lokali. Gdy wszystkie są pełne, zostaje dzień bez nowych lokali („A free day”). Przy dzisiejszych danych to się nie zdarza: najmniejszy region (Campania) ma 7 lokali.
3. **Lokale w mieście z kilkoma dniami** idą na zmianę: pierwszy na dzień 1, drugi na dzień 2 itd., w kolejności z pliku, żeby dni miały różne dania.

4. **Dania „Want to try”** (30 grudnia 2026) idą przed tą kolejnością: pierwsze są miasta, a w mieście lokale, które serwują ich najwięcej. Każde takie danie stoi w jednym dniu („☆ From your list”): w tym, który je serwuje i ma ich dotąd najmniej. Danie, które się nie zmieściło, ma na liście powód: brak regionu na trasie, za mało dni albo brak lokalu w `data/places/`.

Dni jednego miasta stoją obok siebie, regiony w kolejności wybranej przez użytkownika, numeracja dni ciągła przez całą trasę. Nie ma podziału na posiłki: dzień to lista lokali do wyboru.

## Miejsce miasta na mapie

Lokale mają `coords` (B-092, 19 grudnia 2026): [lon, lat] z OpenStreetMap (Nominatim, najwyżej 1 zapytanie na sekundę, wyniki zapisane w repo; dane © współtwórcy OpenStreetMap, ODbL). Adres lokalu albo jego nazwa z gminą. Pole `coordsApprox: true` oznacza punkt przybliżony: środek ulicy (OSM nie ma numeru) albo środek miasta (Trattoria Casalinga da Aldo, brak adresu). Miasto stawiamy po kolei:

1. w środku dokładnych `coords` otwartych lokali tej gminy (bez `coordsApprox`);
2. w punkcie miejsca z planszy, a potem w stolicy regionu (`src/region-capitals.ts`), gdy gmina nią jest;
3. w miejscu dania z tego regionu, które ma `place` równe gminie i `coords`;
4. w punkcie najgłębiej wewnątrz prowincji lokalu (granice prowincji ISTAT). To przybliżenie, a podpis pod mapą o tym mówi; przy dzisiejszych danych każde miasto ma lokal z dokładnym punktem, więc krok 4 się nie zdarza.

Podpis miasta ma 24 miejsca do wyboru (po bokach, nad, pod i na ukos, w trzech odległościach) i jest pomijany dopiero, gdy żadne nie jest wolne.

## Próg

**≥ 10% sesji otwiera planer → dopisujemy lokale dla kolejnych regionów.** Mierzy właściciel: strona nie ma analityki i B-083 jej nie dodaje. Planer ma własny adres (`#plan`), ale część znaku `#` nie trafia do serwera, więc statystyki hostingu jej nie zobaczą; źródło liczby ustala właściciel (jak w `docs/PLAN-ZARABIANIE.md`).

## Co dalej

- Lokale dla kolejnych regionów (po progu), a z nimi nowe regiony w planerze bez zmian w kodzie.
- Pinezki samych lokali na mapie trasy (B-030); `coords` już są.
- Ewentualnie podział dnia na posiłki albo kolejność lokali w mieście według dzielnic, gdy będą dane, które to uzasadniają.
