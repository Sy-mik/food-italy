# Planer wyjazdu (B-083)

*15 grudnia 2026. Pozycja B-083 z backlogu produktu (decyzja D-028): MVP planera dla regionów z lokalami. Bez analityki.*

## Co robi MVP

- **Adres:** `#plan`, a z trasą `#plan/liguria:2,emilia-romagna:3` (krótka nazwa regionu z nazwy pliku w `data/places/`, po dwukropku liczba dni). Takim linkiem można podzielić się planem; po przeładowaniu plan wraca. Nieznane regiony i powtórzenia są pomijane, dni przycinane do 1–7, a brak liczby (`#plan/lazio`) to 2 dni.
- **Wejście:** link „Plan a food trip” w panelu startowym (pod powitaniem) i „Plan a food trip in <region>” w karcie regionu, ale tylko w regionie z lokalami (otwiera `#plan/<region>:2`). Układ mapy się nie zmienia.
- **Wybór:** regiony z lokalami (dziś Liguria, Emilia-Romagna, Lazio, Campania, Sicilia; nowy plik w `data/places/` od razu dodaje region), dni w każdym (1–7), kolejność strzałkami ↑ ↓, usuwanie ✕. Każda zmiana od razu przelicza wynik i podmienia adres (bez nowego wpisu w historii).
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

Dni jednego miasta stoją obok siebie, regiony w kolejności wybranej przez użytkownika, numeracja dni ciągła przez całą trasę. Nie ma podziału na posiłki: dzień to lista lokali do wyboru.

## Miejsce miasta na mapie

Lokale nie mają współrzędnych (`coords` jest puste we wszystkich 66 wpisach), więc miasto stawiamy po kolei:

1. w stolicy regionu (`src/region-capitals.ts`), gdy gmina nią jest;
2. w miejscu dania z tego regionu, które ma `place` równe gminie i `coords` (dziś tylko Recco);
3. w punkcie najgłębiej wewnątrz prowincji lokalu (granice prowincji ISTAT). To przybliżenie (Ferrara, Rimini, Catania, Trapani, Noto, Taormina), a podpis pod mapą o tym mówi.

Gdy lokale dostaną `coords`, wystarczy dodać je jako pierwszy krok w `townCoords` (`src/planner/map.ts`).

## Próg

**≥ 10% sesji otwiera planer → dopisujemy lokale dla kolejnych regionów.** Mierzy właściciel: strona nie ma analityki i B-083 jej nie dodaje. Planer ma własny adres (`#plan`), ale część znaku `#` nie trafia do serwera, więc statystyki hostingu jej nie zobaczą; źródło liczby ustala właściciel (jak w `docs/PLAN-ZARABIANIE.md`).

## Co dalej

- Lokale dla kolejnych regionów (po progu), a z nimi nowe regiony w planerze bez zmian w kodzie.
- `coords` lokali (ze źródłem), żeby miasta i lokale stały na mapie dokładnie.
- Ewentualnie podział dnia na posiłki albo kolejność lokali w mieście według dzielnic, gdy będą dane, które to uzasadniają.
