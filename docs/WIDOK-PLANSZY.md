# Widok planszy: przybliżanie, oddalanie i nachylenie

Szymon poprosił 9 grudnia 2026 (wieczorem), żeby sprawdzić przydatne funkcje widoku dla modelu plansz: przybliżanie, oddalanie i ewentualnie zmianę nachylenia. Prosił też o decyzję, co da się zrobić. Ten plik zapisuje, co powstało i dlaczego nachylenie zostaje na później.

## Przybliżanie i oddalanie: zrobione

Kod jest w `src/explainers/capitals/board-view.ts`, wspólnym dla plansz stolic, makiet regionów i plansz okolic.

| Gdzie | Gest | Co się dzieje |
| --- | --- | --- |
| Plansza w miejscu mapy (komputer) i pasek kart na telefonie (makiety regionów) | dwa palce | skala zmienia się płynnie, punkt między palcami zostaje na miejscu (wcześniej skok o jeden poziom po przekroczeniu progu) |
| to samo | kółko myszy, szczypanie i przewijanie na gładziku | przybliża i oddala wokół kursora, jak na mapie |
| to samo | dwa szybkie stuknięcia (telefon) | przybliżenie 2× wokół palca; przy największej skali powrót do całej planszy |
| plansza w miejscu mapy, szeroka nakładka | klawisze `+` i `−` | przybliżenie wokół środka widoku; nie działa w polach tekstowych ani z Ctrl/Cmd (to zoom przeglądarki) |
| szeroka nakładka (plansze okolic na komputerze) | Ctrl + kółko albo szczypanie na gładziku | jak wyżej; zwykłe kółko dalej przewija stronę z opisem pod planszą |
| duża plansza okolicy na telefonie | dwa palce | bez zmian (płynnie, jak dotąd) |

Zasady:

- **Granice:** od całej planszy do około 4 pikseli ekranu na piksel planszy w miejscu mapy (3 w pozostałych widokach). Przy 4 widać ludzi i łodzie w scenach makiet, bo voxel sceny to pół voxela wyspy.
- **Skala ustawiona ręcznie zostaje,** gdy zmienia się okno: na przykład po rozwinięciu karty w pasku albo po obrocie telefonu. Środek widoku zostaje w tym samym miejscu planszy.
- **Wybór miejsca dalej kadruje miejsce:** karta, stuknięcie miejsca albo przycisk z nazwą regionu wracają do skali wyliczonej dla miejsca.
- **Przycisk ZOOM IN / ZOOM OUT** po ręcznym przybliżeniu pokazuje ZOOM OUT i wraca do całej planszy.
- **Pasek kart na telefonie: szczypanie zawsze należy do mapy.** Nakładka ma `touch-action: pan-x pan-y` (`phone-strip.css`), więc przeglądarka nie przybliża ani nie oddala strony, także gdy jeden palec leży na pasku kart albo zaczął przesuwać mapę. Wcześniej taki gest szedł do przeglądarki, a w Safari na iPhonie ściśnięcie strony otwiera przegląd kart przeglądarki. To prawdopodobna przyczyna B-053, niesprawdzona na iPhonie.

Sprawdzone w emulacji na Mediolanie (komputer), na Sardynii w pasku kart (telefon) i na planszy okolicy Mondello (telefon i komputer). Gesty dotykowe symulowane przez Chrome DevTools; na prawdziwym telefonie jeszcze nie.

## Telefon: mapa regionu i pasek na dole (B-072)

Szymon poprosił o prostszy widok mapy regionu na telefonie: mniej paska na dole, więcej mapy, pełne informacje dopiero po stuknięciu miejsca. Dotyczy szerokości poniżej 700 px: Sardynii, Kalabrii, Sycylii i map z papieru spod `?region`. Kod jest w `capitals/phone-strip.ts` i `phone-strip.css`, a odmianę wybiera `?phone=` w adresie. Komputer się nie zmienia.

| Adres | Zwinięty pasek | Pełne informacje o miejscu |
| --- | --- | --- |
| domyślny | jedna niska linia z daniami i produktami bieżącego miejsca, przewijana w bok; przed wyborem miejsca dania całego regionu; bez nazw, opisów i profilu kuchni | stuknięcie miejsca na mapie otwiera dużą kartę (mapy z papieru), a na Sycylii rozwija pasek z kartą miejsca; stuknięcie linii, strzałka ▲ albo pociągnięcie w górę rozwija pasek |
| `?phone=bare` | brak, mapa na cały ekran | stuknięcie miejsca jak wyżej; rozwinięty pasek po zamknięciu znika |
| `?phone=strip` | dawny pasek kart przesuwanych w bok | jak dotąd |
| `?phone=cards` | dawne okno z kartami pod spodem | bez zmian |

Chip dania w linii otwiera danie. Rozwinięty pasek wygląda tak samo we wszystkich odmianach: karty przesuwane w bok, w tym karta regionu z profilem kuchni i źródłami oraz „More from…”. W `?phone=bare` na mapach z papieru (Sardynia, Kalabria, `?region`) paska nie da się rozwinąć, bo stuknięcie miejsca otwiera dużą kartę, więc karty regionu, „More from…” i źródeł danych tam nie widać. Między miejscami przechodzi się stuknięciem na mapie, strzałkami albo przesunięciem dużej karty i przesunięciem kart w rozwiniętym pasku. Bieżące miejsce dalej trafia do adresu, a link z miejscem otwiera mapę od razu na nim.

## Nachylenie: na razie nie

### Dlaczego to nie jest mała zmiana

Silnik rysuje każdy voxel stałym rzutem izometrycznym 2:1 (`engine.ts`, `buildList`):

- poziomo: `(x − y) · 2`;
- pionowo: `(x + y) − 2 · (z + 1)`.

Wierzch voxela to romb 4 × 2 piksele, boki mają po 2 piksele wysokości. Z tego rzutu korzystają:

- kolejność rysowania: klucz `(x + y + z) · 256 + z`;
- gotowe listy dla każdego obrotu;
- płynny obrót (`turntable`);
- 4-pikselowe postacie (`DYN`);
- szyldy, podpisy i kompas;
- trafianie w miejsca (`tagAt`, `tagBounds`);
- zbliżenia kładzione na makiecie (`placeInset` liczy skalę z tego samego rzutu).

Inne nachylenie to inny stosunek „krok po ziemi : krok w górę”. Każda z tych rzeczy musiałaby go dostać jako parametr.

### Możliwe drogi

1. **Płynne nachylenie (suwak).** Nie pasuje do pixel artu: przy ułamkowych krokach voxel nie ma stałego kształtu i krawędzie się rwą. Trzeba by przejść na renderer 3D (WebGL). To przepisanie silnika, odrzucam.
2. **Kilka stałych widoków o całkowitych krokach.** Na przykład:
   - dzisiejszy: krok po ziemi 1, w górę 2;
   - „z góry”: 2 i 2, wierzch voxela to romb 4 × 4;
   - „nisko”: 1 i 3.

   To da się zrobić w pixel arcie. Wymaga wydzielenia rzutu z `engine.ts` do jednej funkcji z parametrami i przeliczenia klucza głębi dla każdego widoku. Każdy widok to też osobne listy w pamięci: dziś są 4 na planszę (obroty), przy dwóch widokach byłoby 8, a duże makiety regionów już teraz zajmują dużo pamięci. Szacunek: 1–2 dni pracy na silniku plus sprawdzenie wszystkich plansz w każdym widoku.
3. **Przesadzona rzeźba terenu na makietach** (wysokości × 1,5 albo × 2). To nie jest nachylenie, ale daje podobne wrażenie „patrzenia z boku”. Dotyczy tylko danych makiety (`build-region-relief.mjs`, `unit`), silnik zostaje bez zmian.

### Decyzja (propozycja, do potwierdzenia przez Szymona)

Nachylenia teraz nie robimy:

- tej nocy nad `engine.ts` pracują dwie inne sesje: makieta Sycylii w wyższej rozdzielczości (układ pamięci dużych światów) i szybsze budowanie list;
- dodatkowe widoki podwajałyby pamięć, której te prace właśnie szukają.

Kiedy to wróci:

- **Wariant 2** (widok „z góry” jako drugi przycisk obok ROTATE) ma sens po zakończeniu tamtych prac. Pierwszy krok to wydzielenie rzutu do jednej funkcji, bez zmiany wyglądu.
- **Wariant 3** można wypróbować na Sycylii i Sardynii bez ruszania silnika, jeśli płaskie wyspy będą wyglądać za płasko.
