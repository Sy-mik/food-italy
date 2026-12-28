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

Szymon poprosił o prostszy widok mapy regionu na telefonie: mniej paska na dole, więcej mapy, pełne informacje dopiero po stuknięciu miejsca. Dotyczy szerokości poniżej 700 px: Sardynii, Kalabrii, Sycylii i map z papieru spod `?region`. Kod jest w `capitals/phone-strip.ts` i `phone-strip.css`, a do B-109 odmianę wybierał `?phone=` w adresie. Komputer się nie zmienia.

| Adres | Zwinięty pasek | Pełne informacje o miejscu |
| --- | --- | --- |
| domyślny | jedna niska linia z daniami i produktami bieżącego miejsca, przewijana w bok; przed wyborem miejsca dania całego regionu; bez nazw, opisów i profilu kuchni | stuknięcie miejsca na mapie otwiera dużą kartę (mapy z papieru), a na Sycylii z `?pixel` rozwija pasek z kartą miejsca; stuknięcie linii, strzałka ▲ albo pociągnięcie w górę rozwija pasek |

**B-109 (D-040):** warianty `?phone=bare`, `?phone=strip` i `?phone=cards` usunięto, razem z `stripKind` w `capitals/index.ts` i parametrem `mode` w `createPhoneStrip`. Został domyślny pasek `min`. Plansze 3×3 (`?board3x3`) i stolice poza mapami regionów nadal mają na telefonie okno z kartami pod spodem, jak dotąd. Opis niżej to stan z B-072; odmiany `bare`, `strip` i `cards` istniały tylko do B-109.

Chip dania w linii otwiera danie. Rozwinięty pasek: karty przesuwane w bok, w tym karta regionu z profilem kuchni i źródłami oraz „More from…”. Między miejscami przechodzi się stuknięciem na mapie, strzałkami albo przesunięciem dużej karty i przesunięciem kart w rozwiniętym pasku. Bieżące miejsce dalej trafia do adresu, a link z miejscem otwiera mapę od razu na nim.

### Powrót z dużej karty do mapy (B-077)

Szymon zgłosił po B-072, że z dużej karty miejsca na Sardynii trudno wrócić do mapy, a przycisk w prawym górnym rogu nie działał. Przyczyna: „✕ Close” na mapie regionu (wyjście do mapy Włoch, ten sam róg co „✕ Back to the map” na karcie) nie łapał stuknięć w żadnej odmianie z paskiem (`min`, `bare`, `strip`), bo nagłówek nakładki ma `pointer-events: none`, a przycisk to dziedziczył; stuknięcie szło do mapy pod spodem. Reguła, która go odblokowywała, zniknęła 6 grudnia (krok 5 PLAN-UX), gdy na komputerze tego przycisku już nie było; od 9 grudnia telefon z paskiem używa tego samego układu z przyciskiem. Działał tylko w `?phone=cards`.

Na telefonie z karty do mapy regionu wraca się teraz na cztery sposoby:

- **„✕ Back to the map”** w prawym górnym rogu karty: stoi nad przewijaną treścią (widać go także po przewinięciu do końca), cel dotyku 44 px. Od B-091 we własnym pasku wysokim na 60 px nad sceną, a nie na scenie: zasłaniał prawą górną ćwierć rysunku (szczyt wieży w Trattorii, niebo w Cabras). Scena ma dalej 16:10 na całą szerokość, więc kadr jak na komputerze (scena nie była przycięta; `slice` przy tych proporcjach nic nie ucina);
- **„wstecz” przeglądarki albo gest wstecz na iPhonie:** otwarta karta ma jeden wpis w historii (przejście strzałkami do innej karty nie dodaje kolejnego), więc „wstecz” zamyka kartę i zostawia mapę regionu na bieżącym miejscu, a dopiero następne „wstecz” wychodzi z regionu. Zamknięcie przyciskiem albo przesunięciem zdejmuje ten wpis. Adres po zamknięciu pokazuje miejsce z ostatniej karty;
- **przesunięcie karty w dół**, gdy jej treść jest przewinięta na samą górę: karta jedzie za palcem i zamyka się po 110 px (albo po szybkim ruchu); krótszy ruch ją puszcza. Przy przewiniętej treści ruch w dół przewija ją jak dotąd;
- **Escape** (klawiatura), jak dotąd.

„✕ Close” na mapie regionu znów działa i ma 44 px. Komputer bez zmian (tam karta nie dodaje wpisu w historii). Sprawdzone w emulacji telefonu 390 × 844 w Chrome i WebKit (Sardynia, Kalabria, odmiany `min`, `bare`, `strip`); przesunięcie w dół tylko w Chrome, na prawdziwym iPhonie jeszcze nie.

### Przeładowanie, „dalej” i danie z karty (B-080)

Po B-077 zostawał pusty wpis w historii, gdy karta zniknęła z ekranu, a jej wpis został: po przeładowaniu strony z otwartą kartą (start strony czyści stan wpisu) albo po „wstecz” i „dalej” (powrót na wpis karty bez karty). Pierwszy „wstecz” niczego wtedy nie zmieniał, a gdy w karcie przeszło się strzałką do innego miejsca, otwierał region na miejscu sprzed karty.

Teraz wpis karty zawsze pokazuje kartę. Po przeładowaniu albo „dalej” na taki wpis karta otwiera się znowu dla miejsca z adresu i przejmuje istniejący wpis, bez nowego (`cardFromHistory` w `capitals/index.ts`; znacznik `fmCard` przechowuje `main.ts` przy starcie). Gdy „dalej” zmienia adres (po zamknięciu karty przesunięto pasek na inne miejsce), znacznik `fmView` jak w B-077 mówi routerowi, żeby nie otwierał regionu od nowa. Wpis karty bez miejsca w adresie traci znacznik, bo karty nie da się odtworzyć. Link z miejscem bez znacznika dalej otwiera samą mapę na miejscu. Kolejność kroków wstecz jest ta sama co w B-077: najpierw zamyka się karta (mapa zostaje na bieżącym miejscu), potem wychodzi się z regionu.

Danie z karty, z paska albo z ikony na mapie na telefonie wychodziło do 22 grudnia 2026 z regionu na mapę Włoch. Teraz otwiera się nad planszą, patrz niżej.

### Danie nad planszą (22 grudnia 2026)

Szymon zgłosił, że stuknięcie dania na planszy wyrzuca z widoku regionu. Danie otwarte na planszy ma teraz własny wpis w historii (`#dish/…`, znacznik `fmBoardDish`), a plansza zostaje (`openBoardDish` i `closeBoardDish` w `main.ts`):

- **telefon:** karta dania wysuwa się z dołu nad planszą (`liftSheet`: ta sama dolna karta co na mapie Włoch, przeniesiona nad nakładkę). „Wstecz”, pociągnięcie w dół, stuknięcie planszy, Escape i „← Lazio” chowają ją, a plansza stoi w tym samym kadrze, z tym samym paskiem. Danie z dużej karty miejsca leży nad tą kartą, więc „wstecz” wraca najpierw do niej;
- **komputer:** danie jest jak dotąd w panelu obok, ale „wstecz” i Escape wracają z niego do planszy, nie do całych Włoch;
- **kolejne danie** (podobne danie, inne danie z planszy) podmienia ten sam wpis, więc jedno „wstecz” zawsze wraca do planszy; „dalej” otwiera danie znowu przy planszy;
- **objaśnienie otwarte z dania** (np. „What's in it”) zamyka planszę, ale „wstecz”, ✕ i Escape wracają do niej z tym samym daniem (od 22 grudnia 2026, znacznik `fmFromBoard`; `node scripts/check-board-explainer.mjs <adres>`). Kalendarz sezonów jest na osobnej stronie, więc go to nie dotyczy;
- **bez zmian:** po przeładowaniu strony z otwartym daniem „wstecz” pokazuje danie na mapie Włoch, a następne „wstecz” planszę.

Sprawdza to `node scripts/check-board-dish.mjs <adres>` (telefon, także w widoku listy, i komputer, także przy ograniczonym ruchu; tylko Chrome).

„✕ Close” we wszystkich innych objaśnieniach (wspólna rama w `explainers/explainer.css`) ma na telefonie 44 px zamiast 36 px, także na ekranach dotykowych szerszych niż 520 px. Komputer z myszą zostaje przy 38 px.

### Porządki po B-072 i B-080 (B-076, B-089)

- **Miejsce z adresu bez dużej karty** (ukryte miejsce, np. Largo Maradona w Neapolu pod `?region`): gdy po przeładowaniu albo „dalej” karta się nie otworzy, wpis traci znacznik `fmCard`, jak wpis bez miejsca w adresie. Wcześniej następna karta przejmowała ten wpis bez własnego, a „wstecz” wychodził z regionu.
- **„Wstecz” na mapę Włoch z kartą dania w panelu.** Na komputerze po wyjściu z regionu (Escape) z daniem w panelu obok adres to `#dish/…`, a „wstecz” zostawiał pusty adres z tym samym daniem w panelu. Na telefonie po daniu z karty regionu drugi „wstecz” wpisywał danie we wpis mapy (`syncHash` przy zamknięciu regionu), więc karta dania zostawała, a następny krok wychodził ze strony. Teraz „wstecz” na wpis bez adresu, gdy panel pokazuje kartę dania, okolicy albo miejsca, przywraca panel z chwili, gdy objaśnienie albo planer (`#plan`) dodało swój wpis (`mapUnder` w `main.ts`; bez niego panel startowy). Tak samo po daniu z planera i dwóch „wstecz”. Bez zmian zostaje „wstecz” z otwartego regionu na komputerze, gdy danie otwarto w panelu obok: region się zamyka, a danie z „← Sardinia” zostaje pod adresem `#dish/…` (B-080).
- **Ukryte miejsca w pasku** (`chip: false`): stuknięte miejsce trafia do adresu tak samo jak miejsce z karty, a link z nim przybliża mapę jak przy zwykłym miejscu (`pinHidden` w `capitals/index.ts`). Prawdziwe ukryte miejsce ma tylko Neapol, a mapa z papieru Kampanii go nie rysuje: nie da się go stuknąć, a link zostawia całą mapę. Sprawdzone na Sycylii 2D z miejscem ukrytym na próbę.
- **Fokus po zamknięciu dużej karty** wraca na przycisk „Open the big card”, który ją otworzył, także w Safari (iPhone). Safari nie daje przyciskom fokusu po stuknięciu, więc przycisk bierze go sam przed otwarciem karty. Karta otwarta stuknięciem miejsca na mapie nie ma takiego elementu (mapa to płótno), więc fokus wraca na stronę jak dotąd.
- **Przesunięcie w bok po treści karty** w rozwiniętym pasku zmienia kartę jak na nagłówku. Treść karty nie przekazywała ruchu do rzędu kart (`overscroll-behavior: contain` na obu osiach), a teraz zatrzymuje go tylko w pionie. Kierunek ruchu rozpoznaje przeglądarka (blokada osi), bez własnego progu: przewijanie treści w pionie działa jak dotąd, a pociągnięcie w dół na górze treści dalej zwija pasek.
- **„ResizeObserver loop”** w konsoli WebKitu: obserwator nakładki mapy z papieru zmieniał jej rozmiar, a ten sam rozmiar obserwował spód mapy (`base.ts`). Teraz nakładka zgłasza spodowi nowy rozmiar wprost (`resized()`), a ostry wycinek spodu rysuje się po przybliżeniu jak wcześniej.

Sprawdzone w Chrome i WebKit w emulacji telefonu 390 × 844 i na komputerze 1440 × 900, razem z zachowaniami z B-077 i B-080. Przesunięcia palcem sprawdzone tylko w Chrome, na prawdziwym iPhonie jeszcze nie.

Po B-089 (B-098):

- **„Wstecz” z dania otwartego z planszy przy ograniczonym ruchu** (`prefers-reduced-motion`). Na telefonie danie z paska albo z dużej karty wychodziło wtedy z planszy na mapę Włoch (od 22 grudnia 2026 otwiera się nad planszą). Bez wyjazdu planszy w lewo zamknięcie kończyło się od razu, a jego `syncHash` (`onClose` w `main.ts`) wpisywał w wpis planszy adres panelu spod niej, więc pierwszy „wstecz” wychodził od razu na mapę. Teraz wpis planszy zostaje i „wstecz” wraca na planszę jak przy ruchu dozwolonym; plansza otwarta z fokusu (B-131) od B-158 też wraca na planszę (wcześniej do fokusu, bo to ten sam adres). Bez ograniczonego ruchu bez zmian.
- **Ukryte miejsce w otwartym zbliżeniu** (`pinHidden`): sprawdza prostokąt zbliżenia (`insetBounds`) przed prostokątem winietki, jak kadr kamery. Dziś bez widocznej różnicy: na mapie 2D Sycylii każde miejsce ma prostokąt winietki, a winietki chowa tylko makieta 3D (`?island3d`, `old-plots.ts`), gdzie nie ma ukrytych miejsc.
- **Bez zmian:** objaśnienia bez wjazdu z lewej (np. Family) przy przejściu do dania nadpisują swój wpis w każdym trybie ruchu, więc „wstecz” z dania wraca do dania sprzed objaśnienia, nie do objaśnienia (naprawione w B-142, niżej). Na komputerze przy ograniczonym ruchu „wstecz” z planszy z daniem w panelu obok zostawia pusty adres (z ruchem `#dish/…`); od 22 grudnia 2026 to „wstecz” wraca najpierw z dania do planszy.

Po B-098 (B-142):

- **„Wstecz” z dania otwartego z objaśnienia bez wjazdu z lewej** (Family, Pasta shape, plansza okolicy, paszport; kalendarz sezonów tak samo, choć dziś otwiera się na stronie Seasons) wraca do objaśnienia, w każdym trybie ruchu; kolejny „wstecz” wraca do dania sprzed objaśnienia, a „dalej” znowu do dania z objaśnienia. Miejsce z planszy okolicy wraca tak samo. Inne objaśnienie otwarte z Family (np. „What's in it”) z daniem w adresie wracało do Family po drodze przez kartę dania (naprawione w B-161, niżej): między objaśnieniami zostawał wpis `#dish/…` z routera (`openDish` → `syncHash`, potem `pushState` w `showExplainer`); bez dania w adresie tego wpisu nie było. Mechanizm z B-098 jest wspólny: przejście z objaśnienia pod inny adres idzie przez `closeTo` (`explainers/close-to.ts`), które po zamknięciu przywraca wpis objaśnienia sprzed `syncHash` i dodaje nowy wpis. Wpis objaśnienia ma znacznik `fmXp` (`showExplainer` w `main.ts`), więc „wstecz” albo „dalej” na niego otwiera objaśnienie znowu na tym samym wpisie (z kartą dania pod spodem), bez nowego wpisu. Adres objaśnienia z daniem wpisany ręcznie dalej dodaje wpis karty dania pod objaśnieniem, jak dotąd. Zamknięcie ✕ i Esc bez zmian. Objaśnienie otwiera się na nowo z adresu: zakładka albo zaznaczenie zmienione w nim przed przejściem, których nie ma w adresie, wracają do stanu z adresu.

Po B-142 (B-161):

- **„Wstecz” z drugiego objaśnienia** (Family → „What's in it”) wraca od razu do Family, także gdy adres drugiego objaśnienia ma danie (`#explainer/roman-pasta/carbonara`). Router otwierał wtedy kartę dania (`openDish` → `syncHash`) w nowym wpisie, który `closeTo` dopiero co dodał, i dopisywał objaśnienie jako kolejny wpis. Teraz `closeTo` oznacza nowy wpis znacznikiem `fmXp` (poza planszami stolic, które mają `fmBoard`), więc router przejmuje go jak przy „wstecz” na wpis objaśnienia. Bez dania w adresie bez zmian.

Po B-130 (B-145):

- **Ręcznie wpisany `#explainer/capitals/<klucz bez planszy>`** (stolica bez planszy albo nieznane id), gdy wpis pod spodem pokazuje to samo (mapa albo ta sama karta dania): `route` cofa się z nowego wpisu przeglądarki (`history.back()`), więc „wstecz” nie stoi już w miejscu. Usunąć wpisu przeglądarka nie pozwala: zostaje jako „dalej”, a przejście na niego od razu wraca. Bez zmian: otwarta plansza, fokus regionu, planer, link w aplikacji, start z adresu i danie (`#explainer/capitals/fontina` otwiera kartę dania).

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

## Płynne przybliżanie do mapy z papieru: pilot na Sardynii (B-079)

Kierunek B-078 (słowa Szymona): „przybliżanie całej mapy Włoch od razu pokazuje te plansze, bez dodatkowych ekranów, seamless integration przy przybliżaniu”. Pilot sprawdza pierwszy krok z badania R-001: czy plansza da się położyć we wspólnej kamerze mapy kraju i ile to kosztuje. Reszta mapy, nakładka planszy, kliknięcia, adres i historia są bez zmian.

**Flaga:** od B-094 pilot jest **domyślny** (D-033, 15 grudnia 2026; Szymon po sprawdzeniu na telefonie: „seamless działał dobrze na telefonie. Możemy go zostawić jako default”). Bez parametrów adresu Sardynia przy przybliżaniu dostaje spód z papieru i naklejki. Wyłącza go `?seamless=off`; `?demo=off` wyłącza wszystkie dema, w tym pilota, chyba że w adresie jest też `?seamless` (np. `?demo=off&seamless` to sam pilot). Lista dem w `?demo=…` (np. `?demo=thumbs` albo `?demo=areas`) pilota nie wyłącza, bo wybiera dema planszy i mapy, a pilot jest teraz zwykłym zachowaniem mapy. `?seamless` i `?demo=seamless` działają jak dotąd, tylko niczego już nie dokładają. `?seamless=img` rysuje to samo bitmapą, do porównania; gdy narysowanie bitmapy się nie uda, spodu na tej stronie nie ma i nie ma kolejnych prób (B-085). Z `?seamless=off` nic z tego się nie wczytuje ani nie wykonuje. Do B-094 pilot był tylko za flagą, więc „bez flagi” w opisach i pomiarach niżej to dzisiejsze `?seamless=off`. Do B-095 region pilota był jeden (`SEAMLESS_REGION`); od B-095 regiony wymienia `SEAMLESS_REGIONS` w `src/main.ts` (Sardynia i Kalabria, niżej; od B-103 także Basilicata, Apulia, Kampania i Molise, od B-104 Lacjum, Abruzja, Umbria i Toskania, od B-105 Liguria, Piemont i Lombardia, od B-106 Emilia-Romania i Wenecja Euganejska, od B-126 Dolina Aosty, Trydent-Górna Adyga i Friuli-Wenecja Julijska, od B-124 Sycylia).

- **Koszt domyślności (B-094).** Na starcie mapy pilot dokłada tylko to, co dotąd dokładała flaga: cień lądu i granice prowincji Sardynii rysują się osobnymi ścieżkami we własnych grupach (cztery elementy więcej: dwie grupy po jednej ścieżce; granice prowincji z dwóch siatek zamiast jednej) i herb Cagliari dostaje klasę `seamless-under`. Przy ×1 mapa wygląda tak samo jak z `?seamless=off` (na komputerze 12 pikseli wygładzania na brzegu cienia Sardynii, na telefonie żadnego). DOM mapy przy ×1 i ×4 jest bez parametrów taki sam jak dawniej z `?seamless`, a z `?seamless=off` taki sam jak dawniej bez flagi (Chrome, komputer i telefon). Kawałki pilota (`seamless` 3,9, `sardegna` 18,5, `art` 4,0 i `plot-geo` 1,2 kB gzip oraz CSS mapy z papieru 5,1 kB) dalej nie wczytują się przy starcie, tylko przy pierwszym przybliżeniu powyżej ×1,8 z Sardynią w kadrze; na telefonie Sardynia bywa w kadrze także przy przybliżaniu innych regionów (np. Lacjum przy ×2,5), więc wczytywały się i wtedy (do B-095; od B-095 tylko, gdy gest celuje w Sardynię, niżej). Plansza Cagliari z mapą z papieru, mapy z papieru spod `?region` i inne regiony są bez zmian. Przy ograniczonym ruchu (`prefers-reduced-motion`) winiety naklejek stoją jak na mapie z papieru (grupa naklejek ma klasę `fm`, reguła w `regions/flat/flat.css`).

**Co widać:** przy przybliżaniu Sardynii powyżej ×2,2 na miejscu wyspy z mapy kraju pojawia się spód jej mapy z papieru: płycizna, wybrzeże i cztery arkusze wysokości z cieniami. Krycie rośnie liniowo po log k od 0 przy ×2,2 do 1 przy ×4 (mniej więcej wtedy Sardynia wypełnia mapę na komputerze), a region ISTAT pod spodem gaśnie w drugiej połowie pasma (krycie 1 − p²), więc przy pełnym kryciu nie ma podwójnego wybrzeża. Nazwy, stolice, wioski i znaczniki warstw zostają nad spodem; winiet, podpisów, ramy, tytułu i szpilek planszy nie ma (od B-086 herb Cagliari i wioski gasną, a winiety stoją jako naklejki, niżej). Kliknięcia przechodzą przez spód do regionu i prowincji jak dotąd (od B-147 tylko do regionu).

**Po pilocie (B-085, prośba Szymona: „pozbyłbym się granic pomniejszych regionów dla lepszej widoczności”):**

- Przerywane granice prowincji Sardynii gasną razem z regionem ISTAT, w tym samym paśmie i tą samą krzywą (1 − p²); przy ×4 i dalej ich nie widać. Tylko kreski: prowincje zostają klikalne, z podświetleniem pod kursorem i zaznaczeniem jak dotąd (ich wypełnienia są nad spodem; od B-147 prowincji się nie klika ani nie podświetla, zostaje tylko wyróżnienie prowincji pochodzenia dania). Inne regiony bez zmian.
- Tą samą krzywą gaśnie cień lądu mapy kraju pod Sardynią, więc laguny (Stagno di Cagliari, Cabras, Santa Giusta) mają zwykłe morze zamiast przyciemnionego. Cień arkuszy samego spodu zostaje.
- Kolor, który region pokazuje wypełnieniem, leży nad spodem jako półprzezroczysta nakładka (krycie 0,7) w kształcie lądu mapy z papieru: „Your passport” (od przygaszonego do akcentu według spróbowanych dań), nitka bez dania z Sardynii i przygaszenie, gdy wybrany jest inny region. Poza tymi stanami nakładki nie ma. Obrys wybranego regionu był nad spodem już wcześniej.
- Jak: `main.ts` (tylko z flagą) rysuje cień lądu i granice prowincji Sardynii jako osobne ścieżki we własnych grupach, a reszta Włoch ma je jak dotąd (`meshWhere` w `src/map/geo.ts`). Przy zoomie zmienia się tylko krycie tych dwóch grup i regionu. Nakładka (`path.seamless-tint`, `style.css`) kopiuje z regionu klasy `thread-on`, `selected` i zmienną `--pp`, gdy się zmienią (MutationObserver). Pomiar w Chrome na komputerze (×1 → ×12 w 3 s, mediana z 3): z flagą przed zmianą 36,5 klatki/s, po niej 41,7; najdłuższa klatka 67 ms w obu, czyli bez regresji (różnica mieści się w rozrzucie). Bez flagi DOM mapy przy ×4 jest taki sam jak przed zmianą.

**Krok 2: papierowe naklejki zamiast voxelowych ikon (B-086, D-021; słowa Szymona: „ukrycie istniejących voxelowych ikon; niech zostaną papierowe na mapie, które będą na dużym oddaleniu wciąż małe”):**

- **Co gaśnie** (tylko Sardynia, w tym samym paśmie ×2,2–×4 i tą samą krzywą co region, 1 − p²): herb Cagliari (nazwa „Cagliari” zostaje i dalej otwiera planszę), pięć wiosek planszy Cagliari (Cabras, Barbagia, Gavoi, Ogliastra, Gallura: obrazek działki z cieniem, pieczątka dania pod nim i nazwa), przerywane szlaki od Cagliari do tych wiosek (przy otwartym daniu albo kursorze na stolicy) i klocki działek z `?demo=blocks`. Inne regiony bez zmian. Nie gasną znaczniki, które nie są ikonami voxelowymi: nazwy regionów, pinezka miejsca otwartego dania, pinezki i liczniki warstw (This month, Your passport, Thread, Places); leżą nad naklejkami jak dotąd. Miniatury `thumbs` są tylko na planszy, nie na mapie kraju.
- **Co je zastępuje:** siedem naklejek z winietami mapy z papieru (te same rysunki co na planszy, `sticker()` z `regions/flat/art.ts`): Castello w Cagliari, laguna Cabras, piekarnia w Barbagii, chata w Gavoi, ognisko pasterzy obok Gavoi, Ogliastra i Gallura. Stoją tam, gdzie na planszy (punkt miejsca przesunięty o `off` km z `regions/flat/sardegna.ts`), przeliczone jak spód, z tym samym obrotem. Są tej samej wielkości co na planszy, 26 km szerokości, więc rosną z przybliżeniem: na komputerze ok. 45 px przy ×3, 60 px przy ×4 i 120 px przy ×8, na telefonie 27 px przy ×4 i 54 px przy ×8. Pojawiają się razem ze spodem (krycie 0 przy ×2,2, 1 przy ×4). Bez podpisów, kropek, linii do punktów, pieczątek trzech miejsc w samym Cagliari (targ, trattoria, cukiernia), ramy, tytułu i nakładki planszy. Obwódka i cień naklejki są rysunkiem (`unfilter.ts`), nie filtrem SVG. Rożen pasterzy stoi nieruchomo; reszta ruchu winiet (ogień, dym, łódź, flaga, owce) zostaje (od B-087 stoi w trakcie gestu, niżej).
- **Kliknięcie:** naklejka otwiera planszę Cagliari na tym miejscu, tym samym adresem co miejsce w pasku kart (`#explainer/capitals/cagliari/<miejsce>`, np. `…/cagliari/pastori`). Castello otwiera samą planszę, jak herb stolicy. Kliknięcia przechodzą z ikon na naklejki przy kryciu spodu 0,6, kiedy jedne i drugie są mniej więcej równie widoczne; przy pełnym kryciu ikon nie ma (`visibility: hidden`, nie da się w nie kliknąć ani przejść do nich tabulatorem). Prowincje pod naklejkami dalej się klikają. Naklejka ma kursor ręki, dymek z nazwą i obsługę klawiatury (Enter, spacja).
- **Telefon:** obszar trafienia to winieta z zapasem 1 km, a gdy na ekranie wychodzi mniejszy niż 44 px, kwadrat 44 px wokół jej środka (poprawiany przy zoomie). Do B-087 na telefonie przy ×3,2–×4 obszary sąsiadów zachodziły na siebie o 10–25 px (Barbagia i Gavoi, ognisko pasterzy i Gavoi, ognisko i Cabras), a stuknięcie w części wspólnej trafiało w naklejkę stojącą niżej na mapie; od B-087 powiększenie obszaru nie wchodzi na sąsiada (niżej).
- **Warstwy:** w „This month” naklejek nie ma (jak stolic i wiosek), w „Your passport”, nitce i Places są przygaszone i nieklikalne, jak stolice. Tabulator przechodzi przez naklejki tylko wtedy, gdy są klikalne. Spód i naklejki mają `display: none` także wtedy, gdy Sardynii nie ma w kadrze (np. przy przybliżeniu na Rzymie).
- **Koszt:** naklejki wczytują się razem z modułem pilota (od ×1,8; kawałek `sardegna` z rysunkami i `flat.css`, który mapa z papieru i tak wczytuje; do B-091 także ze scenami dużej karty), przy zoomie zmienia się tylko krycie ich grupy i obszar trafienia. Przy kryciu 0 grupa ma `display: none`, więc animacje winiet stoją. Pomiar w Chrome na komputerze (×1 → ×12 w 3 s, z flagą, 10 przebiegów na przemian przed i po zmianie): mediana 28,6 klatki/s przed i 24,0 po (ok. −16%), najdłuższa klatka w medianie 133 i 167 ms. Komputer był w trakcie pomiaru mocno obciążony innymi procesami (średnie obciążenie 3–43), więc rozrzut jest duży (15–39 klatek/s w obu wariantach), a liczby trzeba sprawdzić na spokojnej maszynie. Powtórka po poprawkach z recenzji (5 przebiegów na przemian, obciążenie 10–29): 23,9 → 19,7 klatki/s, najdłuższa klatka 150 → 233 ms, czyli znów ok. −18%. Wniosek z tego pomiaru, że ruch winiet nie zmienia wyniku (25,4 klatki/s bez animacji wobec 25,2 z animacjami) a koszt to obwódka i cień jako kopie kształtów, okazał się błędny: na spokojniejszej maszynie wychodzi odwrotnie (B-087, niżej). Bezczynna mapa przy ×8 to 4 ms pracy głównego wątku na 3 s. Bez flagi DOM mapy przy ×4 jest taki sam jak przed zmianą.

**Po kroku 2: lżejsze wczytywanie i tańszy ruch (B-091 i B-087, D-026 i D-027, 15 grudnia 2026):**

- **Wczytywanie.** Pilot czyta z mapy z papieru Sardynii tylko samą mapę: `SARDEGNA_MAP` w `regions/flat/sardegna.ts` (geometria, miejsca, winiety SVG). Sceny i znaczniki dużej karty oraz ozdoby mapy na Canvas dokłada plansza (`SARDEGNA_FLAT` w `sardegna-board.ts`); winiety dioramy przeszły z `art.ts` do `art-dio.ts`, a scena ogniska pasterzy do `scenes/pastori.ts`. Pliki pobierane od ×1,8 (`npm run build`, gzip): przed 56,0 kB (`seamless` 3,7, `sardegna` 43,0, `art` 9,4), po 26,3 kB (3,9, 18,5, 4,0); w `sardegna` zostaje głównie `sardegna.flat.json`. Sceny są teraz w kawałku planszy `regions` (230,1 → 260,7 kB gzip), który wczytuje się dopiero przy otwarciu planszy. Plansza pokazuje dalej wszystkie 9 scen.
- **Koszt naklejek.** Pomiar przed zmianą pokazał, że drogi jest ruch winiet, a nie kopie kształtów: zdjęcie obwódki i cienia (albo także nieruchomej kopii) nie dawało nic, a bez animacji było ok. 12% więcej klatek (29,0 → 32,6 klatki/s, 10 przebiegów na przemian). Sama pauza (`animation-play-state: paused`) nie pomagała (29,3). Sprawdzona też bitmapa nieruchomych warstw każdej naklejki (cień, obwódka i nieruchoma kopia jako PNG, z winiety zostają tylko części z ruchem): bez zysku (29,8 wobec 29,0; bez ruchu 31,6 wobec 32,6) i z dłuższą najdłuższą klatką przy dorysowywaniu w większej rozdzielczości, więc jej nie ma. Zostało: **w trakcie gestu winiety naklejek stoją** (klasa `seamless-moving` na grupie naklejek, `animation: none`, a dym i iskry znikają jak przy ograniczonym ruchu) i ruszają 200 ms po ostatnim kroku zoomu albo przesunięcia. Pomiar po (Chrome, komputer 1440 × 900, ×1 → ×12 w 3 s, 10 przebiegów na przemian, obciążenie 7–17): przed 34,1 klatki/s (najdłuższa klatka 83 ms), po 38,1 (67 ms), bez naklejek 42,5, bez flagi 52,4. Naklejki kosztują teraz ok. 10% klatek zamiast ok. 20%. Telefon 390 × 844 (6 przebiegów): Chrome 37,3 → 43,4 (najdłuższa 150 → 83 ms, obciążenie 5–23), WebKit z Playwrighta 30,0 → 30,4 (bez zmiany). Prawdziwego iPhone'a nie sprawdzano.
- **Telefon: obszary trafienia.** Kwadrat 44 px wokół małej naklejki nie wchodzi już na sąsiada: z każdym sąsiadem rozdziela je oś, na której winiety stoją dalej od siebie, i obszar sięga na niej najwyżej do połowy odstępu środków; mniejszy niż sama winieta (z zapasem 1 km) nie bywa. Przy ×3,2 najmniejsze obszary to 29 × 31 px (Gavoi) i 29 × 33 px (ognisko), przy ×4 36 × 39 px, od ×5 znów 44 px. Zostają paski, gdzie zachodzą same winiety: przy ×3,2 Barbagia i Gavoi 16 × 2 px, ognisko i Gavoi 2 × 14 px, ognisko i Cabras 9 × 3 px; przy ×5 ognisko i Gavoi 3 × 17 px (jak przed zmianą).
- **Fokus i nazwy.** Gdy naklejka z fokusem wypada z kolejności tabulatora (oddalenie poniżej progu kliknięć, warstwa „Your passport”, nitka, Places), fokus z niej schodzi (`blur`). Ognisko pasterzy ma w nazwie dostępnej i dymku „Shepherds’ fire, beside Gavoi” zamiast „Pastori, beside Gavoi” (pole `name` miejsca w `sardegna.ts`, ten sam napis co na planszy); pozostałe nazwy są takie jak na planszy. Bez dań w nazwie, bo są w danych miast (ok. 510 kB).
- **Bez zmian:** naklejek trzech miejsc w samym Cagliari (targ, trattoria, cukiernia) nie ma, bo mapa z papieru nie ma dla nich winiet (na planszy to pieczątki dań). Rożen pasterzy dalej stoi: na planszy obraca go pętla `requestAnimationFrame` (`spin()` w `regions/flat/index.ts`), która na mapie kraju chodziłaby w każdej klatce. Wioski Cagliari pojawiają się dalej z opóźnieniem do 4,6 s (obrazki działek z workera, `map-plots.ts`), poza pilotem. Bez flagi DOM mapy przy ×4 jest taki sam jak przed zmianą.

**Jak to działa** (`src/map/seamless.ts`, kilka linii w `src/main.ts`):

- Moduł i dane Sardynii (`sardegna.flat.json`, 91 kB, wspólny kawałek z mapą z papieru) wczytują się przez `import()` dopiero wtedy, gdy Sardynia jest w kadrze i przybliżenie przekracza ×1,8. Przy przewijaniu kółkiem spód jest gotowy, zanim zoom dojdzie do ×2,2.
- Każdy wierzchołek mapy z papieru przechodzi z km planszy do (długość, szerokość), odwrotnie niż w `regions/flat/index.ts` (`metrics`), a potem przez projekcję mapy kraju. Ścieżki liczą się raz i od nowa tylko po zmianie okna (`render`). Przy zoomie zmienia się tylko krycie warstwy i regionu.
- Cienie arkuszy to ciemne kopie przesunięte o 0,35 × 0,55 km, bez `feDropShadow`. Płycizna (kreska szeroka na 7 km) i cienie mają rzadsze wierzchołki (co 1 km i 0,8 km), bo gruba kreska z zaokrąglonymi łączeniami była najdroższą częścią warstwy. Po tej zmianie Chrome na komputerze przy ×12 miał ok. 34–40 zamiast 26–30 klatek. Kolory są przepisane z `flat.css`.

### Pomiary (14 grudnia 2026)

Strona z `vite build` i `vite preview`, przeglądarki bez okna: Chrome 159 (systemowy), WebKit 27.2 z Playwrighta, Firefox 161 (systemowy, przez WebDriver BiDi). Komputer 1440 × 900 (DPR 2) i telefon 390 × 844 (DPR 3; w WebKit i Chrome emulacja iPhone'a z dotykiem, w Firefoksie tylko wielkość okna). Gest: przybliżanie Sardynii od ×1 do ×12 w 3 s, jedno syntetyczne zdarzenie kółka na klatkę, takie samo we wszystkich przeglądarkach (także na telefonie, bo Playwright nie umie szczypania). „Pierwszy” to przybliżanie zaraz po wejściu na stronę, „drugi” to ponowny gest ×2 → ×12 na tej samej stronie. Mediana z 3 przebiegów. Klatki bez okna są niższe niż na prawdziwym ekranie, więc liczy się porównanie z flagą i bez niej, nie same liczby.

| Przeglądarka | Urządzenie | Wariant | 1. gest: klatki/s · najdłuższa klatka (ms) | 2. gest: klatki/s · najdłuższa (ms) | skok do ×4: spód widoczny po (ms) | wczytanie: gotowe po (ms) · najdłuższa klatka w 3 s (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| Chrome | komputer | bez flagi | 41,3 · 83 | 39,4 · 83 | – | – |
| Chrome | komputer | SVG | 36,5 · 83 | 32,3 · 67 | 49 | 57 · 83 |
| Chrome | komputer | bitmapa | 42 · 283 | 47,7 · 83 | 502 | 2434 · 283 |
| Chrome | telefon | bez flagi | 52,7 · 100 | 52,7 · 67 | – | – |
| Chrome | telefon | SVG | 45,9 · 83 | 46,7 · 83 | 43 | 48 · 83 |
| Chrome | telefon | bitmapa | 36,7 · 300 | 29,2 · 67 | 420 | 1046 · 300 |
| WebKit | komputer | bez flagi | 35,1 · 185 | 38,4 · 54 | – | – |
| WebKit | komputer | SVG | 33,4 · 188 | 39,4 · 56 | 80 | 41 · 188 |
| WebKit | komputer | bitmapa | 27,1 · 314 | 29,2 · 59 | 542 | 312 · 174 |
| WebKit | telefon | bez flagi | 39,2 · 216 | 46,9 · 51 | – | – |
| WebKit | telefon | SVG | 34,3 · 232 | 40,1 · 56 | 254 | 40 · 232 |
| WebKit | telefon | bitmapa | 26,9 · 398 | 44,1 · 54 | 537 | 392 · 213 |
| Firefox | komputer | bez flagi | 39 · 150 | 43,4 · 134 | – | – |
| Firefox | komputer | SVG | 37,5 · 101 | 41,6 · 134 | 51 | 45 · 101 |
| Firefox | komputer | bitmapa | 32,2 · 266 | 36,1 · 117 | 401 | 380 · 150 |
| Firefox | telefon | bez flagi | 56,9 · 50 | 56,7 · 51 | – | – |
| Firefox | telefon | SVG | 56,7 · 66 | 56,8 · 52 | 46 | 40 · 66 |
| Firefox | telefon | bitmapa | 52,3 · 252 | 56,9 · 52 | 375 | 369 · 51 |

„Wczytanie”: od przekroczenia ×1,8 (`import()`) do gotowego spodu, w trakcie gestu. W Chrome bitmapa czeka wtedy do końca gestu (ok. 2,4 s na komputerze), bo zapis PNG (`toBlob`) odkłada się, póki strona jest zajęta.

- **Czas do widocznego spodu.** Przy przewijaniu kółkiem 0 ms po przekroczeniu ×2,2: moduł wczytuje się od ×1,8 w 40–60 ms. Najgorszy przypadek to jeden skok od razu do ×4 (świeża strona): ścieżki SVG są widoczne po 40–80 ms na komputerze, w WebKit na telefonie po ok. 250 ms; bitmapa po 0,4–0,5 s we wszystkich trzech, z najdłuższą klatką 0,25–0,34 s, gdy się rysuje.
- **Pamięć.** Wariant SVG: 11 elementów, ok. 23 tys. wierzchołków, sterta JS w Chrome netto ok. +0,3 MB (po odśmieceniu z flagą 6,3 → 6,8 MB, bez flagi 6,3 → 6,5 MB). Bitmapa: płótno 2390 × 3000 (7,2 Mpx, ok. 29 MB pamięci obrazu po zdekodowaniu PNG). Mieści się w limicie płótna Safari na iOS (bok 4096, 16,7 Mpx), ale na iPhonie to i tak jedna duża bitmapa na region.
- **Wybór: ścieżki SVG (domyślnie).** Bitmapa była wyraźnie tańsza w klatkach tylko w Chrome na komputerze. W pozostałych przypadkach była podobna albo droższa, a jej narysowanie zatrzymuje stronę na 0,25–0,4 s (z `feDropShadow` w obrazie SVG WebKit stał 2,3–2,9 s, dlatego bitmapa rysuje się na Canvas 2D). Do tego jedna macierz nie oddaje dokładnie układu km planszy (do 0,9 km różnicy, niżej) i przy ×12 bitmapa jest miękka. SVG kosztuje 11–18% klatek w Chrome, 0–15% w WebKit i 0–4% w Firefoksie. Najdłuższa klatka przy wczytaniu jest taka jak najdłuższa klatka tego samego gestu bez flagi (różnica do 20 ms).

### Dopasowanie konturów

Wybrzeże mapy z papieru (4942 wierzchołki, 16 pierścieni) i granica ISTAT Sardynii na mapie kraju (824 wierzchołki, uproszczona do 15% punktów), w obu kierunkach (odległość wierzchołka od najbliższego odcinka drugiego konturu). Piksele CSS mapy dla skali k; przy k = 1 1 km to 0,58 px na komputerze i 0,26 px na telefonie.

| | km | komputer ×3 / ×6 / ×12 (px) | telefon ×3 / ×6 / ×12 (px) |
| --- | --- | --- | --- |
| papier → ISTAT, mediana | 0,55 | 1,0 / 1,9 / 3,8 | 0,4 / 0,9 / 1,7 |
| papier → ISTAT, średnia | 1,03 | 1,8 / 3,6 / 7,1 | 0,8 / 1,6 / 3,2 |
| papier → ISTAT, 95% | 4,6 | 7,9 / 15,9 / 31,8 | 3,6 / 7,1 / 14,2 |
| papier → ISTAT, najwięcej | 13,3 | 23 / 46 / 92 | 10 / 21 / 41 |
| ISTAT → papier, średnia | 0,57 | 1,0 / 2,0 / 3,9 | 0,4 / 0,9 / 1,8 |
| ISTAT → papier, najwięcej | 3,85 | 6,7 / 13,3 / 26,6 | 3,0 / 6,0 / 11,9 |
| bitmapa: jedna macierz a dokładne przeliczenie, średnio / najwięcej | 0,51 / 0,94 | 0,9 / 1,8 / 3,5 · 1,6 / 3,3 / 6,5 | 0,4 / 0,8 / 1,6 · 0,7 / 1,5 / 2,9 |

- Średnie przesunięcie bliskie zeru (0,1–0,2 km), więc przeliczenie jest dobre. Sprawdzenie na miastach: odwrócone punkty Sassari, Olbii, Alghero, Oristano i Iglesias leżą 0,1–0,4 km od prawdziwych.
- Duże odległości są tylko w lagunach: w Stagno di Cagliari i lagunach Cabras i Santa Giusta mapa z papieru ma wodę, a ISTAT ląd. Tylko 224 z 4942 wierzchołków (4,5%) leży dalej niż 5 km od granicy ISTAT. Gdzie indziej różnicę przykrywa płycizna (3,5 km na stronę wybrzeża), więc przenikanie nie pokazuje podwójnego brzegu.
- Obrót planszy względem mapy kraju (najlepsze podobieństwo km → piksele) to 2,31° zgodnie z ruchem wskazówek zegara na ekranie. Zgadza się z szacunkiem z R-001 (ok. 2,3°).

### Czego pilot nie sprawdził i co dalej

- Prawdziwy iPhone i Safari, gest szczypania i ekran z GPU (tu tylko emulacja bez okna).
- Krycie nakładki koloru warstwy (0,7) dobrane na oko; z bitmapą (`?seamless=img`) nakładka jest ścieżką i może rozjechać się z bitmapą o ułamek kilometra (jedna macierz, niżej).
- Kolejne kroki B-078: (1) kilka regionów naraz (Kalabria ma sąsiadów i maskę granicy, więc spód trzeba przyciąć do regionu); (2) wczytywanie w tle sąsiednich regionów i zwalnianie dalekich; (3) winiety i miejsca planszy jako kolejny poziom przybliżenia w tej samej kamerze, zamiast nakładki (na Sardynii winiety są od B-086, bez podpisów, pieczątek i dużej karty); (4) adres przez `replaceState` przy przybliżaniu, `pushState` tylko przy świadomym wejściu w miejsce.

## Kalabria i wzorzec dla kolejnych regionów (B-095)

D-034 (15 grudnia 2026): po Sardynii płynne przybliżanie dostaje Kalabria, pierwszy region z sąsiadami, jako wzorzec dla kolejnych; potem 13 regionów spod `?region` w paczkach po 3–4 (B-096), na końcu Sycylia 2D (B-097). Sardynia działa jak dotąd. Później (D-050) płynne przybliżanie pixel-artu Sycylii (B-097) odrzucono: Sycylia dostała je z mapą z papieru w B-124 (`PLAN-MAPY-PAPIER.md`, krok 7a).

**Co widać:** przy przybliżaniu Kalabrii to samo co na Sardynii: spód mapy z papieru (płycizna, wybrzeże, pięć arkuszy wysokości Pollino, Sila, Serre i Aspromonte z cieniami) przenika w paśmie ×2,2–×4, region ISTAT, jego granice prowincji i cień lądu gasną tą samą krzywą, herb Catanzaro gaśnie (nazwa zostaje), a na miejscu ikon stoi siedem naklejek z winietami mapy z papieru: Catanzaro, Sila, Rossano, Pizzo, Tropea, Spilinga i Reggio (24 km szerokości, jak na planszy). Kliknięcie otwiera planszę Catanzaro na tym miejscu (`#explainer/capitals/catanzaro/<miejsce>`), winieta Catanzaro samą planszę. Naklejek nie mają trzy miejsca w samym Catanzaro (osteria, salumeria, forno): na mapie z papieru to pieczątki dań, bez winiet. Pizzo, Tropea i Spilinga stoją w morzu 25–35 km od swoich miejsc, jak na planszy, ale bez linii i kropek (jak na Sardynii).

**Granica z Basilicatą.** Mapa z papieru Kalabrii pokazuje też ląd sąsiadów (Basilicata, Cilento, czubek Sycylii) bladym arkuszem, a jej kolorowe arkusze leżą w masce z granicy ISTAT poszerzonej o 2 km. Na mapie kraju sąsiedzi rysują się sami, więc cały spód Kalabrii (z nakładką koloru warstwy i bitmapą `?seamless=img`) leży w masce `clipPath`: ląd Kalabrii z granic ISTAT mapy kraju i jej morze przybrzeżne (6,5 km od lądu, bez pasa 1,5 km wokół lądu sąsiadów). Maskę liczy raz `node scripts/seamless-clip.mjs 18 calabria` (mapshaper z `devDependencies`: bufor, wycięcie, scalenie) z `public/data/regions.topo.json`, tego samego pliku, który rysuje mapa kraju; wynik to `src/map/clip/calabria.json` (583 wierzchołki, 10,5 kB, 4,2 kB gzip). Granica lądowa maski to wspólny łuk Kalabrii i Basilicaty z mapy kraju: wszystkie 87 jego wierzchołków są w masce, a żaden inny wierzchołek maski nie leży w Basilicacie, więc papier nie wystaje na sąsiada i nie zostawia dziury; nad nim jak dotąd leży czarna granica regionów. Pas 1,5 km usuwa wybrzeże i płyciznę sąsiadów (Maratea, Zatoka Tarencka, Sycylia za Cieśniną Mesyńską); płycizna Kalabrii kończy się przy granicy na wybrzeżu skosem. Przed maską wierzchołki mapy z papieru daleko poza nią odpadają (pierścienie przycięte do prostokąta maski z zapasem ok. 7 km), więc ląd sąsiadów dalej od granicy nie trafia do ścieżek; obraz się nie zmienia.

**Dopasowanie konturów** (jak w B-079, wybrzeże Kalabrii bez granicy lądowej i bez wybrzeży sąsiadów): wybrzeże ISTAT → mapa z papieru średnio 0,35 km, mediana 0,31, 95% 0,85, najwięcej 1,53 km (Sardynia: 0,57 i 3,85), średnie przesunięcie 0,0 / 0,04 km. Miasta z mapy z papieru po odwróceniu leżą 0,1–0,4 km od prawdziwych (Crotone, Vibo, Lamezia, Locri, Cosenza), Castrovillari 0,8 km. Obrót planszy względem mapy kraju 2,57° w przeciwną stronę niż Sardynia (2,31°), liczony dokładnie dla każdego wierzchołka. Georeferencji nie trzeba poprawiać. Wierzchołki mapy z papieru dalej niż 3 km od wybrzeża ISTAT Kalabrii leżą tylko na wybrzeżach sąsiadów, które maska wycina.

**Wczytywanie.** Każdy region osobno: `SEAMLESS_REGIONS` w `src/main.ts` (kod ISTAT → `import()` samej mapy z papieru i maski) to jedyne miejsce z listą regionów, a moduł `src/map/seamless.ts` jest wspólny i nie zna żadnego regionu. Mapa Kalabrii bez scen dużej karty to `CALABRIA_MAP` w `regions/flat/calabria.ts`; sceny i znaczniki karty przeszły do `calabria-board.ts` (`CALABRIA` dla planszy), jak Sardynia w B-091. Region wczytuje się dopiero przy przybliżeniu powyżej ×1,8, gdy gest celuje w niego: punkt gestu (kursor przy kółku i przesuwaniu, środek palców) albo środek kadru leży w prostokącie regionu z zapasem 24 px (od B-103 w samym regionie, nie w prostokącie, niżej w „Paczka 1”). Przyciski +/− i kadrowanie regionu (dotknięcie regionu, wybór z panelu) nie mają punktu gestu, wtedy liczy się środek kadru: na telefonie środek części mapy nad kartą panelu, tak jak kadruje `zoomToFeature`, bo środek całej mapy leży pod kartą i szerokie regiony (Puglia, Toskania) by go nie obejmowały. Wczytany region rysuje się jak dotąd, gdy jest choć trochę w kadrze. Sprawdzone w Chrome (zdarzenia kółka, telefon i komputer): przybliżanie Kalabrii pobiera tylko `seamless`, wspólne kawałki i `calabria` (bez `sardegna`), Sardynii tylko `sardegna` (bez `calabria`), a Lacjum ×2,5 nic (przed zmianą: kod Sardynii na telefonie i komputerze; przybliżanie Kalabrii też pobierało wtedy Sardynię).

| Kawałek (gzip) | Sardynia przed | Sardynia po | Kalabria po |
| --- | --- | --- | --- |
| `seamless` (moduł) | 3,9 | 4,5 | 4,5 |
| `unfilter` (wspólny, wydzielony z kawałka Sardynii) | – | 1,4 | 1,4 |
| CSS mapy z papieru | 5,1 | 5,1 | 5,1 |
| `art` i `plot-geo` | 5,1 | 5,1 | 5,1 |
| dane regionu (mapa, winiety; Kalabria z maską 4,2) | 18,5 | 16,9 | 45,2 |
| razem | 32,6 | 33,1 | 61,4 |

Mapa z papieru Kalabrii (`calabria.flat.json`, 223 kB) jest ok. 2,5 raza większa niż Sardynii, bo zawiera ląd i góry sąsiadów. Kawałek planszy `regions` zmalał z 260,7 do 217,5 kB gzip; plansza Kalabrii dociąga teraz kawałek `calabria` (40,9 kB), który przy przybliżaniu i tak już jest w pamięci.

**Stan przenikania osobno dla każdego regionu.** Do B-095 krycie gasnących ikon (`--seamless-fade`) i klasy `seamless-swap`, `seamless-full` leżały na grupie kamery wspólnie, więc przy dwóch regionach herb jednego gasłby od przybliżania drugiego. Teraz ikona ma `data-seamless="<kod>"` obok klasy `.seamless-under`, grupa kamery ma `--seamless-fade-<kod>`, `seamless-swap-<kod>` i `seamless-full-<kod>`, a reguły CSS dla regionu dopisuje `src/map/seamless.ts` (`underCss`) przy jego wczytaniu. Kliknięcia naklejek włącza klasa `seamless-swap` na grupie naklejek regionu. Sprawdzone na jednej stronie: Sardynia ×5 (herb Cagliari ukryty, Catanzaro widoczny), oddalenie, Kalabria ×2,6 i ×5, Basilicata ×4 (Kalabria w kadrze rysuje się), kliknięcie naklejki Sila otwiera `…/catanzaro/sila`. DOM Sardynii przy ×1 i ×4 (komputer, telefon, `?design=voxel`, `?seamless=img`) różni się od przed zmianą tylko tymi nazwami, `data-seamless` i oddzielonymi od reszty cieniem lądu i granicami prowincji Kalabrii (dwie grupy po jednej ścieżce); ścieżki spodu i naklejek Sardynii są takie same. Z `?seamless=off` DOM mapy przy ×4 jest taki sam jak przed zmianą. Plansza Catanzaro (z `?seamless=off` też) otwiera się z pieczątkami i dużą kartą osterii z trzema znacznikami, plansza Cagliari i mapa z papieru Bari spod `?region` otwierają się bez błędów w konsoli; z `?design=voxel` przy Kalabrii ×5 herb, wioski i trasy Kalabrii są ukryte; przy ograniczonym ruchu naklejki Kalabrii nie mają animacji (bez niego 32).

**Pomiar klatek** (przybliżanie ×1 → ×12 w 3 s nad regionem, zdarzenie kółka na klatkę, Playwright bez okna, przebiegi na przemian, mediana klatek na sekundę). Komputer był w czasie pomiaru mocno obciążony przez inne prace (średnie obciążenie 20–50, chwilami ponad 400), więc liczby nadają się do porównania w wierszu, nie między wierszami ani z wcześniejszymi pomiarami.

Koszt spodu z papieru (wydanie po B-095, 4 przebiegi na wariant):

| Przeglądarka, ekran | Kalabria | Kalabria, `?seamless=off` | Sardynia | Sardynia, `?seamless=off` |
| --- | --- | --- | --- | --- |
| Chrome 1440×900 | 27,9 | 41,9 | 33,8 | 49,1 |
| Chrome 390×844 | 22,1 | 40,8 | 37,8 | 55,7 |
| WebKit 1440×900 | 14,4 | 27,6 | 23,5 | 30,0 |
| WebKit 390×844 | 17,6 | 27,3 | – | – |

Przed i po B-095 (6 przebiegów na wariant; „przed” przy przybliżaniu Kalabrii tylko wczytywało Sardynię i niczego nie rysowało):

| Przeglądarka, ekran | Kalabria przed | Kalabria po | Sardynia przed | Sardynia po |
| --- | --- | --- | --- | --- |
| Chrome 1440×900 | 25,2 | 20,2 | 24,4 | 24,9 |
| Chrome 390×844 | 35,5 | 24,7 | 28,5 | 25,1 |
| WebKit 1440×900 | 25,9 | 15,7 | 15,3 | 12,9 |

Kalabria ze spodem z papieru ma ok. 55–65% klatek mapy bez spodu (Sardynia ok. 70–80%): spód Kalabrii jest większy (ląd i góry sąsiadów do maski, pięć arkuszy wysokości) i rysuje się w masce. Próbne wyłączenie samej maski, naklejek albo spodu w Chrome na komputerze nie wskazało jednego winowajcy. Sardynia przed i po jest w granicach rozrzutu. Do powtórzenia na nieobciążonym komputerze i na prawdziwym telefonie przed paczkami B-096; gdyby spadek był odczuwalny, pierwsze do sprawdzenia jest uproszczenie arkuszy sąsiadów przy maskowaniu albo bitmapa (`?seamless=img`).

### Porządki po B-095 (B-102)

- **Linie od naklejek w morzu.** Naklejka, która stoi dalej od swojego miejsca niż 1,2 szerokości winiety (`LEAD_VIG` w `src/map/seamless.ts`), dostaje cienką przerywaną linię (`.fm .lead`, jak na planszy) do kropki na prawdziwym punkcie miejsca (`.seamless-pin`). Kalabria: Pizzo 40 km, Tropea 35, Spilinga 31 (winieta 24 km); Rossano 28 i Reggio 26 bez linii. Reguła jest ogólna, dla każdego regionu z `SEAMLESS_REGIONS`; miejsca z `near` (bez własnego punktu) linii nie mają.
- **Miejsca na placu w Catanzaro** (osteria, salumeria, forno) mają od B-102 winiety (`VIG_CALABRIA`) zamiast pieczątek w Zatoce Squillace; punkt to miasto (`at`), więc linie do niego prowadzą z morza.
- **Tańsza maska.** Pierścienie spodu bez części wspólnej z maską (ląd sąsiadów w jej prostokącie) odpadają przed rzutem (`outsideMask`): 55 pierścieni, ok. 1,4 tys. z ok. 23 tys. wierzchołków grupy spodu Kalabrii; żaden nie przecina maski, więc wygląd jest ten sam. Zysk w klatkach niezmierzony (WebKit bez GPU: mediana 17 ms przed i po).
- **Przyciski +/−** przybliżają wokół środka całego SVG, który na wąskim oknie z kartą leży wyżej niż środek części nad kartą, więc `targetedRegions` sprawdza oba środki (na prawdziwym telefonie przycisków nie ma: `@media (hover: none)`).

### Jak dodać kolejny region (B-096)

Wzorzec dla regionu z mapą z papieru, który ma sąsiadów (wszystkie 13 spod `?region`). Mapy, winiety i miejsca już są (`regions/flat/<region>.ts`, eksport `REGION`, bez scen dużej karty, więc nie trzeba ich dzielić jak Kalabrii).

1. **Maska:** `node scripts/seamless-clip.mjs <kod ISTAT> <nazwa>` → `src/map/clip/<nazwa>.json` (ok. 2 s).
2. **Wpis w `SEAMLESS_REGIONS`** (`src/main.ts`; w B-103 dla Basilicaty, Apulii, Kampanii i Molise dokładnie tak): `'<kod>': () => Promise.all([import('./explainers/capitals/regions/flat/<nazwa>'), import('./map/clip/<nazwa>.json')]).then(([m, c]) => ({ R: m.REGION, clip: c.default }))`. Reszta (granice prowincji, cień lądu, herb, wioski w `?design=voxel`, naklejki, reguły CSS) idzie z listy sama.
3. **Dopasowanie konturów:** odległości wybrzeża ISTAT od wybrzeża mapy z papieru i miasta z `marks` po odwróceniu, jak wyżej. Kalabria i Sardynia nie wymagały poprawek (do 1,5 i 3,9 km na pojedynczych wierzchołkach, średnio 0,35–0,57 km). Większy rozjazd to znak innego `center` albo innego rzutu w generatorze (`scripts/flat-map/build.mjs`).
4. **Naklejki:** naklejkę dostaje miejsce z `vig` i punktem w `PLOT_WHERE` (albo `at`, albo `near`) oraz winieta stolicy. Nazwa to `name` miejsca albo identyfikator wielką literą; gdzie podpis planszy jest inny, dopisać `name` (jak ognisko pasterzy na Sardynii). `name` zmienia też podpis na planszy (`regions/flat/index.ts`, `layoutOf`), więc wpisać dokładnie pierwszą część nazwy tagu (przed „ · ”), np. „Valle d’Itria”; wtedy plansza się nie zmienia. Pieczątki (`stamp`) naklejek nie mają.
5. **Domyślna plansza (D-035):** stolica do `REGION_CITIES` w `src/explainers/capitals/index.ts`; mapa zostaje w `FLAT_LAZY` (`regions/index.ts`), więc plansza wczytuje ten sam kawałek co płynne przybliżanie, a `?region` i `?board3x3` działają jak dotąd. Nagłówek pliku `regions/flat/<region>.ts` poprawić.
6. **Zrzuty** przy ×4, ×8–×12: oba końce granic z każdym sąsiadem na wybrzeżu, wyspy, laguny i jeziora (w jeziorze mapy z papieru po pełnym przenikaniu widać morze mapy kraju, jak w lagunach Sardynii), naklejki na telefonie; pomiar klatek przed i po.

Czas: kroki 1–5 to ok. 30–60 minut na region przy gotowym wzorcu, z zrzutami i pomiarem klatek (krok 6) ok. 1–1,5 godziny; paczka 3–4 regionów to ok. pół dnia pracy wykonawcy plus sprawdzenie. Koszt rośnie przy regionie z wieloma sąsiadami i wyspami (więcej końców granic do obejrzenia) i przy dużej mapie (Toskania, Puglia: 30,8 i 28,2 kB gzip danych).

**Pułapki:**

- **Plansza spod `?region`.** Naklejka otwiera `#explainer/capitals/<stolica>/<miejsce>`, a bez `?region` stolice 13 regionów otwierały dawną planszę 3×3, nie mapę z papieru. Rozstrzygnięte w D-035: mapa z papieru jest domyślną planszą regionu z płynnym przybliżaniem (krok 5).
- **Dwaj sąsiedzi z mapą z papieru.** Każdy region przycina się do własnej maski, więc granica lądowa się zgadza, ale pas 1,5 km wokół lądu sąsiada zostawia przy końcu granicy na wybrzeżu mały klin morza bez płycizny obu regionów. Potwierdzone w B-103 (niżej, „Paczka 1”): klin ok. 1,5 km, przy ×10 kilka pikseli, wyraźny w zbliżeniu ×12.
- **Granica państwa (B-129).** Maska odejmuje od pasa morza także ląd sąsiednich państw (Francja, Szwajcaria, Austria, Słowenia, San Marino), więc spód z papieru Piemontu, Lombardii, Ligurii, Doliny Aosty, Trydentu, Wenecji Euganejskiej i Friuli nie sięga 6,5 km za granicę, gdzie mapa kraju nic nie rysuje. W repozytorium nie ma geometrii tych państw: `scripts/seamless-clip.mjs` ma zgrubną linię granicy (`BORDER`, ±3 km, pas 14 km) i kilka wielokątów lądu przy morzu (`LAND`: Menton i Monako; Słowenia od Gorizii po zatokę Koper, bo Triest leży 3–9 km od granicy i pas wokół linii wszedłby w Zatokę Triesteńską; San Marino). Pas i `LAND` nie mogą sięgać morza Włoch. Regiony bez granicy państwa (wszystkie dziś z maską) wychodzą z tego samego pliku co przed zmianą. Po zmianie granic albo przy nowym regionie granicznym sprawdź wynik na mapie.
- **Maska po `npm run geo`.** Nowe granice ISTAT (inne uproszczenie) to nowe łuki: maski wszystkich regionów trzeba policzyć od nowa, inaczej papier rozjedzie się z granicą o ułamek kilometra.
- **Pasmo przenikania** (×2,2–×4, `FADE_K0`, `FADE_K1` w `src/map/seamless.ts`) jest wspólne i dobrane dla regionów wielkości Sardynii i Kalabrii; małe regiony (Liguria, Molise, Umbria) wypełniają ekran później (Molise przy ×4: niżej). Wspólne pasmo daje prostszy kod, osobne trzeba by dodać do wpisu regionu.
- **Kolory arkuszy** są przepisane z `flat.css` do `COLOR.sheets` (do `p5`); mapa z szóstym pasem wysokości powtórzy ostatni kolor.
- **Kilka regionów w kadrze** rysuje kilka spodów naraz. W WebKicie przesuwanie przy ×4 spada z ok. 40 klatek przy jednym spodzie do 17–24 przy trzech i 12–14 przy pięciu, a na telefonie przy ×3 do 9 (B-103, niżej). To największy koszt kolejnych paczek.
- **Celowanie gestu w region** idzie po kształcie regionu, nie po prostokącie (od B-103, niżej): prostokąty sąsiadów zachodzą na siebie.
- **Naklejki poza regionem.** Naklejki nie leżą w masce (tylko spód), więc te, które na planszy stoją na bladym arkuszu sąsiada, na mapie kraju stoją na sąsiednim regionie, także na jego spodzie z papieru. Obszary trafienia (B-087) nie wiedzą o naklejkach innego regionu.

### Paczka 1: południe (B-103)

D-036 (paczki geograficzne, jedna PR na paczkę) i D-035 (mapa z papieru domyślną planszą regionu): Basilicata (17), Apulia (16), Kampania (15) i Molise (14) według kroków wyżej, bez zmian w `seamless.ts` poza komentarzem. Pomiary 15 grudnia 2026 na zbudowanej stronie (`vite preview`, przed = `main` bez tych regionów, po = gałąź), Playwright: Chrome i WebKit, komputer 1440×900 i telefon 390×844.

**Dopasowanie konturów** (wybrzeże ISTAT → mapa z papieru, sam region; skrypt z B-095 daje dla Kalabrii te same 0,35 / 1,53 km):

| Region | średnio | najwięcej | wierzchołki | obrót planszy |
| --- | --- | --- | --- | --- |
| Basilicata | 0,33 km | 0,92 km | 20 | 2,36° |
| Apulia | 0,31 km | 1,74 km | 372 | 2,79° |
| Kampania | 0,43 km | 1,76 km | 219 | 1,50° |
| Molise | 0,41 km | 1,26 km | 14 | 1,39° |

W drugą stronę (mapa z papieru → ISTAT) wychodzą tylko jeziora Lesina i Varano oraz saliny Margherita di Savoia (woda na papierze, ląd w ISTAT, do 7,9 km, jak laguny Sardynii) i wybrzeża sąsiadów przy granicy, które maska wycina. Miasta z `marks` po odwróceniu leżą do 0,06 km od punktów OSM generatora. Georeferencji nie trzeba poprawiać. Maski: Basilicata 1 pierścień, 3,3 kB gzip; Apulia 2 (z Tremiti), 6,0; Kampania 1 (pas morza łączy Capri, Ischię i Procidę z lądem), 4,7; Molise 1, 2,3.

**Wczytywanie.** Pierwsze przybliżenie pobiera wspólne kawałki (`seamless` 4,5, `unfilter` 1,4 i jego CSS 5,2, `art` 4,0, `plot-geo` 1,2, `kit` 3,8 kB gzip) i jeden region: Basilicata 20,4 + maska 3,3, Apulia 28,2 + 6,0, Kampania 21,4 + 4,7, Molise 18,4 + 2,3 kB gzip. Kawałek `regions` (218,2 kB) bez zmian. Sprawdzone kółkiem na komputerze i telefonie: Potenza, Matera i Maratea pobierają tylko Basilicatę, Bari i Tremiti tylko Apulię, Neapol i Capri tylko Kampanię, Campobasso i Termoli tylko Molise, Cosenza tylko Kalabrię, Cagliari tylko Sardynię; Lacjum (Rzym ×2,5, Cassino ×3) i Abruzja (Pescara ×3) nic. Duża Apulia wczytuje się osobno i nie ciągnie sąsiadów.

**Celowanie gestu (zmiana we wspólnym kodzie `src/main.ts`).** Prostokąty regionów południa zachodzą na siebie, więc reguła z B-095 (prostokąt z zapasem 24 px) przy Potenzy pobierała też Apulię i Kampanię, przy Bari Molise–Basilicatę, a przy Cassino (Lacjum) Molise i Kampanię. Teraz punkt celuje w jeden region: ten, na którego lądzie leży (punkt w wielokącie granicy, `regionHas` w `main.ts`); nad morzem najbliższy, do którego jest najwyżej 24 px, albo, w środku zatoki, najbliższy z tych, w których prostokącie leży (Zatoka Neapolitańska → Kampania, Manfredonia → Apulia, Tarent → Kalabria albo Basilicata). Przy przybliżaniu kółkiem lub palcami liczy się tylko punkt gestu, przy przesuwaniu także środek kadru, więc przesunięcie z Neapolu nad Potenzę wczytuje Basilicatę. Przejście kamery z `zoomToFeature` (dotknięcie regionu, wybór z panelu) celuje w środek kadru docelowego: dawniej dotknięcie Basilicaty na telefonie prowadziło środek kadru przez Apulię i pobierało też ją. Cel zeruje tylko przejście, które go ustawiło (`end`, `interrupt` i `cancel`), więc drugie przejście w trakcie pierwszego zachowuje swój cel, a przejście przerwane przed startem (kółko w tej samej klatce) nie zostawia starego celu. Bez tego przesunięcie nad Neapolem po takim przerwaniu wczytywało Basilicatę. `regionAt` liczy się przy każdym kroku zoomu powyżej ×1,8, póki któryś region jest niewczytany. Dlatego najpierw odsiewa regiony po prostokącie, kończy od razu, gdy wśród nich nie ma niewczytanego regionu, a ląd i odległość liczy na granicach po rzucie zapisanych przy k = 1, bez rzutu na krok. Sardynia i Kalabria wczytują się jak dotąd.

**Domyślna plansza (D-035).** Matera, Bari, Neapol i Campobasso są w `REGION_CITIES`: adres `#explainer/capitals/<stolica>` i `#explainer/capitals/<stolica>/<miejsce>`, stolica z mapy, z listy stolic i danie z planszy (np. orecchiette → `bari/orecchiette`) otwierają mapę z papieru, na telefonie z paskiem dań miejsca jak Kalabria; `?board3x3` daje planszę 3×3, `?region` mapę z papieru. Naklejki otwierają swoje miejsca (sprawdzone: `matera/senise`, `bari/lecce`, `bari/andria`, `bari/itria`, `napoli/vesuvio`, `campobasso/termoli`, `campobasso/agnone`, herby stolic). Zakładka stolicy na telefonie (Rzym → Bari) otwiera mapę z papieru bez paska, tak samo jak Rzym → Catanzaro. Dopisane `name` (Valle d’Itria, Castel Volturno, Sorrento, San Pietro Avellana, Conca Casale, San Martino) to pierwsze części tagów, więc podpisy plansz się nie zmieniły.

**Pułapki z listy wyżej, co wyszło:**

- **Klin morza** jest przy końcach granic dwóch regionów z mapą z papieru: Basilicata–Kalabria (Tyrreńskie i Jońskie), Basilicata–Apulia (Jońskie), Molise–Apulia (Adriatyk). Ciemne wcięcie bez płycizny ok. 1,5 km, przy ×12 na komputerze 15–25 px. Przy sąsiedzie bez mapy z papieru (Basilicata–Kampania, Kampania–Lacjum, Molise–Abruzja) go nie ma. Nie poprawione; możliwa poprawka: w `seamless-clip.mjs` nie odejmować pasa `GAP_KM` wokół sąsiada, który też ma spód (wtedy oba spody zachodzą na siebie w morzu).
- **Molise i wspólne pasmo przenikania.** Przy ×4 papier jest już cały nieprzezroczysty, a Molise zajmuje mały kawałek kadru; większość naklejek Molise stoi poza nim (Capracotta, Agnone i San Pietro Avellana na Abruzji, Conca Casale na Lacjum, Campobasso na Kampanii, San Martino na Apulii), bo tak stoją na planszy. Pasmo zostawione wspólne.
- **Naklejki poza regionem** są też w innych regionach (Matera na Apulii, Picerno i Sarconi na Kampanii, Rotonda na Kalabrii, Altamura na Basilicacie). Jedyne zachodzenie grafik naklejek dwóch regionów: Castel Volturno (Kampania) i Conca Casale (Molise), do 22 × 4 px.
- **Kilka regionów w kadrze.** Pięć spodów naraz (×2,5–×4) rysuje się bez błędów. Klatki niżej.
- **Wyspy i jeziora:** Ischia, Procida, Capri, Tremiti, Lesina, Varano i saliny w porządku; w jeziorach po przenikaniu widać morze mapy kraju.
- `?design=voxel` (Kampania ×5) chowa spód, herb i wioski jak w Sardynii; `?seamless=off` niczego nie wczytuje, `?seamless=img` rysuje Apulię bitmapą.

**Klatki.** Mediana z 3 przebiegów, klatki na sekundę; przybliżanie ×1→×10 w 3 s, potem przesuwanie przy ×6 (pięć regionów: ×1,5→×3 i przesuwanie przy ×2,6 po wczytaniu wszystkich). Przed = w tym miejscu nie było spodu. Przesuwanie przy Potenzy i Campobasso wczytuje w trakcie gestu sąsiadów spod środka kadru, więc to nie są liczby jednego regionu.

| | Chrome komputer | Chrome telefon | WebKit komputer | WebKit telefon |
| --- | --- | --- | --- | --- |
| Potenza, przybliżanie | 55 → 39 | 56 → 47 | 35 → 26 | 32 → 25 |
| Potenza, przesuwanie | 60 → 58 | 60 → 58 | 60 → 19 | 58 → 28 |
| Bari, przybliżanie | 53 → 37 | 56 → 49 | 34 → 24 | 35 → 23 |
| Bari, przesuwanie | 60 → 60 | 60 → 60 | 59 → 47 | 60 → 51 |
| Neapol, przybliżanie | 56 → 43 | 55 → 52 | 35 → 25 | 36 → 26 |
| Neapol, przesuwanie | 60 → 60 | 60 → 58 | 59 → 56 | 60 → 41 |
| Campobasso, przybliżanie | 54 → 43 | 55 → 49 | 34 → 28 | 35 → 27 |
| Campobasso, przesuwanie | 60 → 58 | 60 → 57 | 58 → 36 | 56 → 41 |
| pięć regionów, przybliżanie | 48 → 40 | 50 → 39 | 29 → 21 | 25 → 20 |
| pięć regionów, przesuwanie | 60 → 56 | 60 → 59 | 51 → 9 | 36 → 9 |

Kontrola (tylko komputer): Kalabria (Cosenza) i Rzym bez zmian w obu przeglądarkach (WebKit 25 → 25 i 34 → 35 przy przybliżaniu, przesuwanie 57–59). Mobilny WebKit w Playwrighcie nie ma myszy, więc kółko i przeciąganie na telefonie idą zdarzeniami wysłanymi ze strony.

**Kilka spodów w kadrze (runda 2 recenzji).** Wszystkie regiony południa wczytane, przy miejscu ×4 na komputerze i ×3 na telefonie najpierw jedno przesunięcie bez pomiaru, potem mierzone przesuwanie (2 s) i przybliżanie (×k → ×1,6k w 1,5 s). Spody ponad liczbę i ich naklejki chowa CSS. Mediana z 3 przebiegów, przed = stan po rundzie 1, po = z odsiewem w `regionAt`. Maszyna była obciążona innymi procesami, więc rozrzut jest duży: „3 spody” przy Potenzy na komputerze dały w pierwszym przebiegu 25 → 16, a w powtórce z 5 przebiegami 17,6 → 17,1. Odsiew w `regionAt` nie zmienia więc klatek w granicach pomiaru. Koszt jest w rysowaniu, nie w celowaniu.

| WebKit, przesuwanie (przybliżanie) | 1 spód | 3 spody | 5 spodów | bez spodów, z naklejkami | `?seamless=off` |
| --- | --- | --- | --- | --- | --- |
| komputer, Potenza ×4 | 40 → 40 (32 → 29) | 18 → 17 (15 → 16) | 12 → 14 (11 → 14) | 23 → 37 (21 → 23) | 58 → 59 (38 → 35) |
| komputer, Neapol ×4 | 39 → 40 (28 → 28) | 33 → 24 (21 → 19) | 14 → 14 (17 → 16) | 33 → 35 (24 → 25) | 57 → 57 (34 → 34) |
| telefon, Potenza ×3 | 39 → 41 (17 → 17) | 18 → 16 (14 → 14) | 9 → 9 (9 → 10) | 13 → 12 (12 → 12) | 57 → 56 (39 → 40) |
| telefon, Neapol ×3 | 44 → 43 (19 → 18) | 15 → 15 (13 → 14) | 9 → 8 (11 → 10) | 12 → 11 (14 → 13) | 53 → 53 (38 → 37) |

Chrome kontrolnie (komputer ×4): przesuwanie 59–60 przy jednym i 54–59 przy pięciu spodach, przybliżanie 31–40 przy jednym i 15–19 przy pięciu (`?seamless=off` 42–53).

Co daje najwięcej (WebKit, Potenza, pięć regionów wczytanych, przesuwanie): wszystko 12 klatek na komputerze i 8 na telefonie; bez naklejek 37 i 18; bez spodów (same naklejki) 31 i 11; bez spodów i naklejek 54 i 51. Koszt dzielą więc spody i naklejki, a przy ×3–×4 naklejki kosztują tyle co spody albo więcej (przy ×6 w rundzie 1 było ich w kadrze mniej). Widoczność po kształcie zamiast po prostokącie (`regionInView`) niewiele da: przy Potenzy, Neapolu i Bari ×4–×6 ląd wszystkich pięciu regionów jest naprawdę w kadrze, na komputerze i na telefonie. Prostokąt rysuje region bez lądu w kadrze tylko na skraju (Kalabria przy Neapolu ×6 na komputerze, przy Campobasso ×6 na telefonie). Możliwe kierunki dla właściciela: tańsze naklejki (np. bitmapa winiety albo naklejki tylko przy wyższym przybliżeniu) i tańszy spód przy kilku regionach (np. bitmapa jak `?seamless=img`, która w rundzie 1 dała 36 zamiast 15). Limit spodów i bitmapa nie są wprowadzone w tej pozycji.

Wcześniejszy pomiar rundy 1 (komputer, ×6, drugie przesunięcie po pierwszym, które wczytało sąsiadów): jeden spód w kadrze 42–56 klatek (Kalabria 55, Sardynia 56, Apulia 42, Kampania 46), trzy spody (Potenza) 19, Campobasso (trzy spody) 35, przed 56; `?seamless=img` 36, `?seamless=off` 59.

### Paczka 2: centrum (B-104)

D-036 i D-035 jak w paczce 1: Lacjum (12), Abruzja (13), Umbria (10) i Toskania (09) według kroków z „Jak dodać kolejny region”. Mapy z papieru, winiety i miejsca tych regionów już były (`regions/flat/lazio.ts`, `abruzzo.ts`, `umbria.ts`, `toscana.ts`, wszystkie z `REGION`, bez scen dużej karty, więc bez dzielenia na „-board”), brakowało masek, wpisów i domyślnej planszy. D-115 (zostaje żywe SVG) i D-114 (styl naklejek bez zmian, diorama to B-215): ta paczka nic nie zmienia w sposobie rysowania. Bez zmian w `seamless.ts` ani w celowaniu gestu z B-103.

**Co dodane.** Maski z `node scripts/seamless-clip.mjs <kod> <nazwa>` (`src/map/clip/`; surowo / gzip: Lacjum 3 pierścienie, 14,1 / 5,5 kB; Abruzja 1, 7,8 / 3,0; Umbria 2, 7,1 / 2,8; Toskania 7, 19,2 / 7,5). Cztery wpisy w `SEAMLESS_REGIONS` (`src/main.ts`) i cztery w `CARD_DATA` (`src/map/focus-card.ts`; duża karta miejsca w fokusie regionu bierze tę samą mapę co spód i tagi stolicy z jej pliku). Rzym, L’Aquila, Perugia i Florencja w `REGION_CITIES` (`capitals/index.ts`, D-035): adres `#explainer/capitals/<stolica>` i `…/<miejsce>`, stolica z listy i danie z planszy otwierają mapę z papieru (na telefonie z paskiem dań), `?board3x3` planszę 3×3, `?region` mapę jak dotąd. Dopisane `name` (Campagna Romana, Campo Imperatore, Val di Chiana, Val d’Orcia) to pierwsze części tagów, jak w B-103, więc podpisy plansz się nie zmieniły. Pozostałe naklejki mają podpis z identyfikatora i on już się zgadza z planszą. Naklejki: Lacjum 4 + Rzym, Abruzja 7 + L’Aquila, Umbria 5 + Perugia, Toskania 6 + Florencja; pieczątki miast (Rzym 6, L’Aquila 2, Perugia 3, Florencja 4) naklejek nie mają, jak w Kalabrii. Winiet nie dorysowywano.

**Wczytywanie.** Kawałki regionu osobno, dopiero przy przybliżeniu powyżej ×1,8 z gestem na jego lądzie (wspólne kawałki jak w paczce 1: `seamless`, `unfilter`, `art`, `plot-geo`, `kit`). Dane + maska (gzip): Lacjum 26,8 + 5,5; Abruzja 23,3 + 3,0; Umbria 21,8 + 2,8; Toskania 30,8 + 7,5 kB. Kawałek `regions` (planszy) bez zmiany (gzip 89 539 → 89 545 B); kawałki map regionów to te same co przy `?region`. Główna paczka `main` (gzip): 19 353 → 19 522 B (surowo 55 078 → 55 891 B; cztery wpisy i cztery wiersze `CARD_DATA`). Sprawdzone kółkiem w Chrome (komputer): Rzym i Cassino pobierają tylko Lacjum (przed zmianą nic), L’Aquila tylko Abruzję, Perugia tylko Umbrię, Florencja tylko Toskanię; Matera, Neapol, Campobasso, Catanzaro i Cagliari pobierają to samo co przed zmianą (Puglia, Campania, Molise, Calabria, Sardegna).

**Domyślna plansza.** Na komputerze adres stolicy otwiera fokus regionu (B-131), adres z miejscem fokus z dużą kartą miejsca (B-137), jak Matera i Catanzaro; na telefonie plansza z paskiem dań (B-168). Sprawdzone: `roma/ariccia`, `laquila/navelli`, `perugia/spoleto`, `firenze/siena`, naklejka Amatrice (`roma/amatrice`), Campotosto, Trasimeno, Colonnata otwierają kartę, Esc zamyka kartę i zostaje fokus, Esc z fokusu wychodzi, „wstecz” wraca, Tab trafia na naklejki (`Ladispoli: open the place on the Lazio map`); Matera, Catanzaro i Cagliari bez zmian; konsola bez błędów.

**Klatki** (Chrome na komputerze 1440×900, `vite preview`, przesuwanie myszką ok. ×3 nad Umbrią, w kadrze cztery regiony paczki, wszystkie wczytane; tylko dla informacji, komputer jest stary i obciążony, a punktem odniesienia jest iPhone, D-115): przed (`main`, bez spodów centrum) 60, 60, 60; po 40, 50, 31 klatek na sekundę. Telefon (Chrome, 390×844, ten sam ruch): 60 przed i po (mniej regionów w kadrze). Nie mierzono WebKitu (brak w tym środowisku) ani prawdziwego telefonu.

**Nie sprawdzone.** Dopasowanie konturów (wybrzeże ISTAT → mapa z papieru) liczbowo: w repozytorium nie ma skryptu z B-095 (liczono doraźnie), a mapy są te same co od 12 grudnia; obejrzane tylko zrzuty centrum Włoch ×3 i ×12–×14 nad Perugią i Rzymem (wybrzeże i jeziora zgadzają się z mapą kraju). Klin morza przy końcach granic Lacjum–Kampania (Tyrreńskie), Abruzja–Molise (Adriatyk) i Lacjum–Toskania nie oglądany osobno; reguła jest ta sama co w „Pułapki” wyżej (Lacjum–Kampania i Abruzja–Molise to dwaj sąsiedzi z mapą z papieru, więc klin ok. 1,5 km jest tam możliwy).

### Paczka 3: północny zachód (B-105)

D-036 i D-035 jak w paczkach 1 i 2: Liguria (07), Piemont (01) i Lombardia (03) według kroków z „Jak dodać kolejny region”, tym samym mechanizmem co B-104. Mapy z papieru, winiety i miejsca już były (`regions/flat/liguria.ts`, `piemonte.ts`, `lombardia.ts`, `REGION` bez scen dużej karty), brakowało masek, wpisów i domyślnej planszy. D-115 i D-114: sposób rysowania i styl naklejek bez zmian. W `seamless.ts` tylko komentarz w nagłówku (lista regionów).

**Co dodane.** Maski z `node scripts/seamless-clip.mjs <kod> <nazwa>` (`src/map/clip/`, granice ISTAT z `public/data/regions.topo.json`; surowo / gzip: Liguria 1 pierścień, 9,7 / 4,0 kB; Piemont 1, 14,1 / 5,8; Lombardia 2, 15,9 / 6,3). Skrypt ma od B-129 przebieg granicy państwa (Francja, Szwajcaria) i obcy ląd przy Mentonie, więc morze Ligurii nie wchodzi na Francję; granica z Toskanią (paczka 2) to wspólny łuk ISTAT, a pas morza odejmuje sąsiadów jak w paczce 2 (maski Toskanii i Emilii nie liczono od nowa). Trzy wpisy w `SEAMLESS_REGIONS` i trzy w `CARD_DATA`. Genua, Turyn i Mediolan w `REGION_CITIES` (D-035; `?board3x3` planszę 3×3, `?region` mapę jak dotąd). Dopisane `name`: Pra’ (`basilico`), Valle Grana (`castelmagno`), Carrù (`carru`), czyli pierwsze części tagów planszy; pozostałe naklejki (Liguria 2 + Genua, Piemont 4 + Turyn, Lombardia 7 + Mediolan) mają podpis z identyfikatora zgodny z planszą. Pieczątki miast naklejek nie mają. Winiet nie dorysowywano.

**Wczytywanie.** Jak w paczce 2: osobne kawałki regionu przy przybliżeniu powyżej ×1,8 z gestem na jego lądzie. Dane + maska (gzip): Liguria 16,3 + 4,1; Piemont 24,0 + 5,9; Lombardia 24,9 + 6,4 kB. Główna paczka `main` (gzip): 19 522 → 19 840 B (surowo 55 891 → 56 520 B). Sprawdzone kółkiem w Chrome (komputer): Genua pobiera tylko Ligurię, Mediolan tylko Lombardię, Turyn tylko Piemont (plus maski).

**Domyślna plansza.** Jak w paczce 2: na komputerze adres stolicy otwiera fokus regionu, adres z miejscem fokus z dużą kartą miejsca; na telefonie plansza z paskiem dań. Sprawdzone (Chrome, komputer 1440×900 i telefon 390×844): `genova/recco`, `torino/langhe`, `milano/risaia` i `milano` otwierają mapę z papieru, Tab trafia na naklejki lub przyciski, Esc z karty zamyka kartę (komputer), „wstecz” wraca, `roma/ariccia` bez zmian, konsola bez błędów. Kalabria, Sardynia i paczki 1 i 2: kodu ani danych tych regionów nie ruszano (wpisy dopisane na końcu listy), ale pobierania kawałków nie porównywano z `main` osobno.

**Klatki.** Nie mierzono (stary Mac, D-115); WebKitu i prawdziwego telefonu w środowisku nie było.

**Nie sprawdzone.** Dopasowanie konturów liczbowo (jak w paczce 2); obejrzane zrzuty Ligurii ×~20 nad Genuą (wybrzeże i płycizna zgodne z mapą kraju, bez dziury na granicy) i Lombardii ×~10 (spód z papieru kończy się na granicy regionu). Klin morza przy granicy Liguria–Toskania (Ligure, Spezia) i przy Mentonie nie oglądany osobno.

### Paczka 4: północny wschód (B-106)

Ostatnia paczka B-096 (D-036, D-035): Emilia-Romania (08) i Wenecja Euganejska (05) według kroków z „Jak dodać kolejny region”, tym samym mechanizmem co B-104 i B-105; z nią wszystkie 13 regionów spod `?region` ma płynne przybliżanie i mapę z papieru jako domyślną planszę (B-004). D-115 i D-114: sposób rysowania i styl naklejek bez zmian. W `seamless.ts` tylko komentarz w nagłówku (lista regionów).

**Co dodane.** Maski z `node scripts/seamless-clip.mjs <kod> <nazwa>` (`src/map/clip/`, granice ISTAT; surowo / gzip: Emilia-Romania 4 pierścienie, 14,4 / 5,7 kB; Wenecja Euganejska 1 pierścień, 13,0 / 5,1 kB). Wenecja ma jeden pierścień: wyspy laguny leżą w pasie morza i skleiły się z lądem, więc nic nie odpada; delta Padu to wspólny łuk ISTAT Emilii i Wenecji, a granica z Austrią i Słowenią jest już w skrypcie (B-129), więc maski nie liczono od nowa dla sąsiadów. Dwa wpisy w `SEAMLESS_REGIONS` i dwa w `CARD_DATA`. Bolonia i Wenecja w `REGION_CITIES` (`?board3x3` planszę 3×3, `?region` mapę jak dotąd). Dopisane `name` (pierwsze części tagów planszy): Rimini (`piadina`), Zibello (`culatello`), Langhirano (`prosciutto`), Ferrara (`cappellacci`), Treviso (`radicchio`), Verona (`pandoro`), Vicenza (`baccala`), Lagoon (`laguna`); pozostałe naklejki mają podpis z identyfikatora zgodny z planszą. Pieczątki naklejek nie mają. Winiet nie dorysowywano.

**Wczytywanie.** Jak w paczkach 2 i 3: osobne kawałki regionu przy przybliżeniu powyżej ×1,8 z gestem na jego lądzie. Dane + maska (gzip): Emilia-Romania 25,5 + 5,9; Wenecja Euganejska 21,5 + 5,3 kB. Główna paczka `main` (gzip): 19,84 → 19,92 kB (surowo 56 520 → 56 929 B). Sprawdzone kółkiem w Chrome (komputer): Bolonia pobiera tylko Emilię-Romanię, Wenecja tylko Wenecję Euganejską (plus maski).

**Domyślna plansza i regresje.** Jak w paczce 2: na komputerze adres stolicy otwiera fokus regionu, adres z miejscem fokus z dużą kartą; na telefonie plansza z paskiem dań. Sprawdzone (Chrome, 1440×900 i 390×844): `bologna`, `bologna/piadina`, `bologna/osteria`, `venezia`, `venezia/laguna`, `venezia/rialto` otwierają mapę z papieru, Tab trafia na przyciski lub naklejki, Esc z karty zamyka kartę (komputer), „wstecz” wraca, `?board3x3#explainer/capitals/venezia` daje planszę 3×3, konsola bez błędów. Porównanie z `main` (kółko nad stolicą, lista pobranych kawałków): Genua, Turyn, Mediolan, Rzym i Neapol pobierają dokładnie te same pliki przed i po; na `main` Bolonia i Wenecja nie pobierały nic.

**Klatki.** Nie mierzono (stary Mac, D-115); WebKitu i prawdziwego telefonu w środowisku nie było.

**Nie sprawdzone.** Dopasowanie konturów liczbowo (jak w paczkach 2 i 3); obejrzane zrzuty Emilii-Romanii i Wenecji ×~5 i laguny z bliska (wybrzeże, płycizna i wyspy zgodne z mapą kraju, delta Padu bez dziury). Klin morza przy końcu granicy Emilia–Marche (Cattolica, Marche bez spodu z papieru) i Emilia–Wenecja w delcie nie oglądany osobno; Ligurię, Toskanię i Lombardię (granice z paczek 2 i 3) tylko na zrzucie ×~5.

### Paczka 5: Alpy i północny wschód (B-126)

Dolina Aosty (02), Trydent-Górna Adyga (04) i Friuli-Wenecja Julijska (06), trzy regiony, które do B-126 nie miały mapy z papieru ani planszy 3×3. Mapy według kroków z „Jak dodać kolejny region” (generator, maska, wpis w `SEAMLESS_REGIONS` i `CARD_DATA`, domyślna plansza), a miejsca, dania i fakty z B-125 (`regions/flat/four-regions.ts`, przepisane bez zmian: tagi do `cities/aosta.ts`, `trento.ts` i `trieste.ts`, punkty jako `at` w `FlatSpot`). Marche to B-127.

**Wejście bez planszy stolicy** (`PLAN-MAPY-PAPIER.md` § 7c, sposób 1, propozycja planu). Aosta, Trento i Trieste są w `CAPITAL_IDS`, `CITIES`, `CAPITAL_OF_REGION`, `REGION_CITIES` i `FLAT_LAZY`, ale tylko jako nośnik tagów i adresów: `City.build` rzuca wyjątek, a lista `BOARDLESS` w `capitals/members.ts` mówi, że planszy 3×3 nie ma i nie będzie (D-001, B-038 „później”). Konsekwencje w kodzie: (1) `?board3x3` ich nie dotyczy (`useRegion` i `stripMode` w `capitals/index.ts`); (2) nieudane wczytanie mapy (`prepare` daje null) nie wywołuje silnika 3×3, tylko pokazuje komunikat w oknie planszy; (3) `sprites.worker.ts` i `map-plots.ts` (wioski w `?design=voxel`) pomijają te miasta; (4) `SHIELDS` jest `Partial`: stolice bez planszy nie mają herbu, więc na mapie Włoch stoi przy nich kropka (nie `built`), ale klik w nią w fokusie nadal otwiera mapę (`hasShield` w `placeCapitals` w `main.ts`); (5) panel regionu i karta dania dostają przycisk „Food capital” (`CAPITAL_OF_REGION`, `CAPITAL_OF`); (6) trzy miasta wchodzą do list budowanych z `CAPITAL_IDS` (np. zakładki miast; nie sprawdzano, czy przy mapie z papieru są widoczne), a strony `dev/city-views.ts`, `dev/city-phone.ts` i `dev/city-carousel.ts` iterują `CAPITAL_IDS`/`CITIES` i dla nich nie zadziałają (poza zakresem). Na telefonie region i stolica otwierają planszę z paskiem dań (B-168), na komputerze fokus regionu (B-131), adres z miejscem fokus z dużą kartą (B-137).

**Co dodane.** Dane map (`node scripts/flat-map/build.mjs aosta|trentino|friuli`, wpisy w `regions.mjs`; nowa laguna Marano i Grado w `LAGOONS` w `build.mjs`; wyniki w `regions/data/`, surowo: Dolina Aosty 92 kB, Trydent 180 kB, Friuli 147 kB), maski (`node scripts/seamless-clip.mjs 02 aosta`, `04 trentino`, `06 friuli`; po 1 pierścieniu: 4,0, 9,4 i 8,8 kB surowo), pliki regionów `regions/flat/aosta.ts`, `trentino.ts`, `friuli.ts` (`REGION`, `LEDE`, `ALT`, bez scen dużej karty; 4, 5 i 6 winiet łącznie z winietą stolicy, po 2 pieczątki w stolicy), trzy wpisy w `SEAMLESS_REGIONS`, `CARD_DATA` i `FLAT_LAZY`.

**Wczytywanie.** Jak w paczkach 2–4: osobne kawałki regionu przy przybliżeniu powyżej ×1,8 z gestem na jego lądzie. Dane + maska (gzip): Dolina Aosty 11,4 + 1,7; Trydent 23,4 + 3,7; Friuli 19,0 + 3,4 kB, plus wspólny kawałek `four-regions` (tagi, 6,6 kB gzip; Marche usuwa tree-shaking, bo nic go nie importuje). Główna paczka `main`: surowo 56 929 → 57 712 B, gzip według Vite 19,74 → 19,93 kB (paczka 4 podaje 19,92 kB dla 56 929 B, czyli inny sposób liczenia gzip; porównuj tylko różnice). Sprawdzone kółkiem w Chrome (komputer): Mediolan, Wenecja i Rzym pobierają dokładnie te same pliki co na `main` (Lombardia, Wenecja Euganejska, Lacjum, po jednym kawałku danych i masce); Aosta pobiera Dolinę Aosty i Piemont (sąsiad w kadrze), Trento Trydent i Wenecję Euganejską.

**Domyślna plansza i regresje.** Chrome 1440×900 i 390×844 (emulacja dotyku). Kliknięcie regionu i stolicy (Aosta, Trento, Triest) otwiera fokus z mapą z papieru (`#explainer/capitals/<miasto>`), na telefonie planszę z paskiem. Adresy `aosta/arnad`, `aosta/valpelline`, `trento/funes`, `trento/trattoria`, `trieste/montasio`, `trieste/pasticceria`, także z `?board3x3`, otwierają dużą kartę miejsca; `#explainer/capitals/ancona` i `#region/11` (Marche) bez zmian (mapa Włoch, fokus wektorowy). Esc z karty zostawia fokus, drugi Esc go zdejmuje, „wstecz” wraca na mapę Włoch, Tab trafia na przyciski, tak jak w Wenecji. Nieudane wczytanie pliku regionu: na serwerze deweloperskim (telefon, bez `?board3x3`) komunikat „The map could not be loaded”, bez wyjątku. Na zbudowanej stronie zerwane żądanie pliku regionu przeładowuje stronę raz (`vite:preloadError` w `src/explainers/index.ts`, najwyżej raz na minutę), a gdy plik dalej się nie wczytuje, jest ten sam komunikat, albo zwykła plansza 3×3 dla stolic, które ją mają (B-221; wcześniej strona przeładowywała się w pętli).

**Granice państwa.** Zrzuty (8 kroków kółka nad granicą) przy granicy z Francją (Dolina Aosty), z Austrią i Szwajcarią (Trydent) i z Słowenią przy Trieście (Friuli): spód z papieru kończy się na granicy ISTAT, bez pasa za granicą (Trydent oglądany przy zachodniej granicy z Lombardią i Szwajcarią, nie przy północnej z Austrią; przy granicy Doliny Aosty widać wąski jasny pas lądu na stronie francuskiej, nie porównywany z Piemontem). Przerywana granica Friuli ma `borderClip` na lądzie; na planszy Friuli czerwony obrys regionu biegnie także po wybrzeżu (jak w innych regionach, nie porównywano), a przerywanej linii w morzu nie widać.

**Klatki.** Nie mierzono (stary Mac, D-115); WebKitu i prawdziwego telefonu w środowisku nie było.

**Nie sprawdzone.** Dopasowanie konturów liczbowo (jak w paczkach 2–4); klin morza przy końcu granicy Friuli–Wenecja Euganejska na wybrzeżu (Lignano, Bibione) i przy Trieście oglądany tylko na zrzucie. Mapy i winiety obejrzane na komputerze (wszystkie trzy) i na telefonie (Friuli); tryb nocny nie.

### Paczka 6: Marche (B-127)

Marche (11), ostatni region bez mapy z papieru: po tej paczce ma ją 20 z 20. Ta sama droga co w paczce 5: wpis w `regions.mjs` (ISTAT `Marche`), `regions/data/marche.flat.json` (148 kB surowo), maska `src/map/clip/marche.json` (2 pierścienie, 7,7 kB surowo), `regions/flat/marche.ts` (6 winiet łącznie z Ankoną, pieczątki stoccafisso i brodetto, miejsca z `four-regions.ts` bez zmian w treści), wejście bez planszy stolicy (`cities/ancona.ts`, `ancona` w `BOARDLESS`, kropka zamiast herbu) i `'11'` w `SEAMLESS_REGIONS`, `CARD_DATA` i `FLAT_LAZY`. Fokus wektorowy (B-153) zostaje dla `?pixel` (Sycylia).

**Wczytywanie.** Dane Marche (gzip według Vite) 21,3 kB plus maska; wspólny kawałek `four-regions` urósł do 8,9 kB gzip, bo tagi Marche przestały być usuwane przez tree-shaking. Główna paczka `main`: 57,94 → 58,18 kB (gzip 20,17 → 20,22).

**Sprawdzone** (Chrome, `vite preview`, 1440×900 i 390×844 z emulacją dotyku): kliknięcie regionu i Ankony; siedem adresów `#explainer/capitals/ancona/<id>` z dużą kartą, także z `?board3x3`; `#region/11`; „Food capital” z karty dania (brodetto) i z panelu (komputer); płynne przybliżenie nad Marche (kółko i szczypanie); Esc, Tab i „wstecz” na komputerze; `#region/19`, `?pixel#region/19`, `#region/02`, `?seamless=off` (region i adres Ankony); brak błędów w konsoli. Tryb nocny (telefon) i `?region` (komputer) działają. Nieudane wczytanie pliku regionu (serwer deweloperski, telefon, `?board3x3`) pokazuje komunikat. Zrzuty końców granicy na wybrzeżu (Gabicce, Tronto): mały klin morza bez płycizny, jak w „Pułapkach” (dwaj sąsiedzi z mapą z papieru, niepoprawione). Maska `marche.json` nie obejmuje San Marino (sprawdzone punktem w wielokącie); `seamless-clip.mjs` bez zmian.

**Klatki.** Nie mierzono (stary Mac, D-115); WebKitu i prawdziwego telefonu w środowisku nie było.

**Nie sprawdzone.** Dopasowanie konturów liczbowo, Esc i Tab na telefonie, arkusz porównawczy `dev/vignette-sheet.html` (nie zna regionów z paczek 5 i 6).

## Fokus regionu po kliknięciu (B-131)

D-052 (16 grudnia 2026): kliknięcie regionu z mapą z papieru w kamerze mapy kraju (`SEAMLESS_REGIONS` w `src/main.ts`; dziś Sardynia, Kalabria, Basilicata, Apulia, Kampania, Molise z paczki 1; Lacjum, Abruzja, Umbria i Toskania z paczki 2; Liguria, Piemont i Lombardia z paczki 3; Emilia-Romania i Wenecja Euganejska z paczki 4; Dolina Aosty, Trydent-Górna Adyga i Friuli-Wenecja Julijska z paczki 5; Sycylia z B-124; Marche z paczki 6, czyli 20 z 20 regionów) nie otwiera planszy wjeżdżającej z lewej, tylko robi fokus regionu w tej samej kamerze. Od B-153 (D-058, 17 grudnia 2026) fokus ma każdy region; od B-127 fokus wektorowy (niżej) dostaje już tylko Sycylia z `?pixel` (w B-153 takich regionów było 14). Z `?seamless=off` fokusu nie ma w żadnym regionie, a kliknięcie działa jak przed B-131. Kod: `enterFocus`, `leaveFocus`, `exitFocusBack` w `src/main.ts`, `zoom(k, inView, off)` i `focus()` w `src/map/seamless.ts`, reguły `.region-focus` w `src/style.css`.

- **Wejście:** kliknięcie (stuknięcie) w dowolnym miejscu regionu, także w jego prowincję przy dużym przybliżeniu, albo w herb jego stolicy, na komputerze i telefonie; od B-168 i B-170 na telefonie region ze stolicą z planszą otwiera planszę, nie fokus (niżej). Kamera leci do regionu jak `zoomToFeature`, ale co najmniej do ×4 (`FOCUS_K` = `FADE_K1`, pełne krycie spodu), więc spód wyłania się jak przy płynnym przybliżaniu. Przy ograniczonym ruchu kamera przeskakuje bez animacji. Kadr przy 1440 × 900 i 390 × 844: od ×4,2 (Apulia na telefonie) do ×9 (Molise, górna granica kadru), więc każdy region mieści się w kadrze przy pełnym kryciu. Panel regionu obok mapy; na telefonie karta zwinięta do tytułu regionu. Link do fokusu, przeładowanie i zmiana okna w fokusie dają na telefonie ten sam kadr co kliknięcie (B-151): mapę kraju w fokusie `render` dopasowuje nad kartą w połowie, jak na starcie, a nie nad kartą zwiniętą. Wcześniej strona otwarta z linku liczyła ją nad zwiniętą kartą, więc ta sama ramka regionu wychodziła przy innym przybliżeniu (Kampania ×6,1 zamiast ×7,4, Toskania ×5,0 zamiast ×6,0), a region przy górnej granicy ×9 (Umbria) był w kadrze o jedną piątą większy niż po kliknięciu.
- **Wejście scrollem (komputer):** gest, który kończy się przy co najmniej ×4 (`FOCUS_K`), daje ten sam fokus co kliknięcie, bez lotu kamery i bez wpisu w historii (`scrollFocus` w `src/main.ts`). Wybiera region pod kursorem (przybliżanie) albo w środku kadru (przesuwanie). Fokus przechodzi na sąsiada dopiero, gdy ląd bieżącego regionu jest dalej niż ćwierć krótszego boku mapy. Oddalenie poniżej ×2,2 wraca do panelu startowego. Działa tylko w warstwie Capitals i z panelu startowego albo panelu regionu (scroll nie zamyka dania). Po wyjściu przez morze albo Esc scroll nie włącza tego regionu od nowa, póki mapa się nie oddali albo nie przejdzie na inny region. Kliknięcie regionu albo otwarcie planszy z takiego fokusu dokłada mu wpis (`ownFocus`), więc „wstecz” wraca do tego kadru. Pliki regionu pobierają się po najechaniu (`prefetchSeamless`, 120 ms zwłoki). Telefon bez zmian (D-070).
- **Plansza z fokusu (komputer):** otwiera ją winieta stolicy, przycisk „Food capital” i drugie kliknięcie w ląd regionu (`opensBoard`; nie podwójne kliknięcie ani w trakcie lotu kamery, a przy otwartym daniu kliknięcie wraca do panelu regionu). przenika nad mapą zamiast wjeżdżać z lewej. Kamera leci 0,5 s do kadru planszy (`boardMorph` w `src/main.ts`, `boardView` w `src/map/seamless.ts`), plansza buduje się niewidoczna i pokazuje się, gdy jest gotowa (`onReady`, najpóźniej po 2,5 s). Zamknięcie: plansza gaśnie, potem jak dotąd (D-053). Winieta stolicy trafia na swoje miejsce z dokładnością 2–8 px (kamera mapy nie ma obrotu planszy, do ok. 3°). Wjazd z lewej zostaje dla planszy otwartej spoza fokusu i z `?board3x3`; przy ograniczonym ruchu plansza pokazuje się od razu.
- **Małe ikony miejsc (domyślne; `?icons=off` przywraca naklejki; `src/map/place-icons.ts`):** zamiast naklejek rosnących z mapą ikony 54 px o stałym rozmiarze stoją nad prawdziwym punktem miejsca, tak samo na mapie kraju i na planszy, więc przy przejściu nie przeskakują. Pod ikoną zawsze leży karteczka z taśmą (NAKLEJKI.md, zasada 7) z nazwą i krążkami dań; Szymon wybrał ją 22 grudnia 2026 zamiast ramki, która szukała wolnego miejsca obok ikony. Ikona z karteczką to jeden blok: gdy bloki na siebie wchodzą, rozsuwają się, a z przybliżaniem wracają na punkt (w kadrze fokusu przy 1440 × 900 dalej niż 15 px stoi 45 ze 132, najwięcej w Kalabrii). Miejsce na krążki jest liczone też bez fokusu, więc wejście w fokus nie przestawia ikon. Kreski do punktów leżą pod wszystkimi ikonami. Przy stolicy krążki to miejsca w niej (zamiast szlaku); w Rzymie są w lupie miasta, która leży na mapie i rośnie razem z nią, a bloki ją omijają (na kraju widać ją w fokusie). Na telefonie ikony mają 40 px, a bloki na planszy trzymają się widocznego kadru. Układ ikon nie omija nazw miast i krain, tylko nazwy schodzą spod ikon (B-245, `settleNames`, fokus i plansza): zakryta bierze pierwsze wolne miejsce (miasto po drugiej stronie kropki, nad nią albo pod nią, kraina trochę obok), a gdy go nie ma i zakryte jest co najmniej 20%, znika. Na planszy ikony leżą w osobnym SVG nad mapą (`iconLayer` w `regions/flat/index.ts`), a kliknięcie rozpoznaje `pick()`. Filtr kategorii przygasza miejsca i dania spoza wyboru (`applyCats` w `src/main.ts`), a układ zostaje. Dym i iskry w ikonach się ruszają (na słabym komputerze zatrzymuje je `src/motion-off.ts`), rożen stoi.
- **Ikony i dania jako bitmapy (`bakeIcons` w `src/map/place-icons.ts`):** rysunki ikon i dań na karteczkach zamieniają się po wczytaniu w obrazki PNG w rozdzielczości ekranu, bo jako SVG rysowały się od nowa w każdej klatce przybliżania. Ruchome winiety zostają w SVG nad nieruchomą bitmapą i chowają się na czas gestu. Pomiar 23 grudnia 2026 (Chrome bez okna, 1440 × 900, DPR 2, kółko ×5 → ×9 → ×5, klatki na sekundę przed → po): plansza Sycylii 15–17 → 60, fokus Sycylii 20–23 → 28–60, fokus Sardynii 19–21 → 42–60. Safari, Firefoksa i telefonu nie mierzono.
- **Spód dioramy maluje się w workerze** (`dio.worker.ts`, wołany z `bake()` w `seamless.ts`): obraz do 12 Mpx malowany na głównym wątku zatrzymywał pierwsze przybliżenie regionu. Worker maluje procesorem (`willReadFrequently`), bo z kartą graficzną zajmował ją na ponad sekundę i obraz na ekranie i tak stał. Bez workera albo `OffscreenCanvas` maluje główny wątek, jak dawniej. Najdłuższa klatka przy pierwszym przybliżeniu (Chrome, 1440 × 900, DPR 2): Sycylia 650–917 → 100–183 ms, Sardynia 817–917 → 117, Lacjum 1033–1233 → 133–150; spód pojawia się po podobnym czasie. Safari, Firefox i telefon niezmierzone.
- **Sąsiedzi:** płaskie, przyciemnione sylwetki w ciepłym brązie (`--map-focus-dim`), bez granic prowincji; herby i nazwy ich stolic (w stylu `voxel` także wioski i szlaki) gasną do połowy. Przyciemnienie, nie rozmycie (filtr rozmycia jest w Safari za drogi). Spody z papieru i naklejki sąsiadów są wyłączone (`display: none`, a ich region, cień i herb wracają do mapy kraju) i nie wczytują się w czasie fokusu, więc w kadrze rysuje się jeden spód. Warstwy paszportu i nitki zostają przy swoich kolorach.
- **Region z fokusem:** naklejki mają podpisy z nazwami miejsc jak na mapie z papieru (karteczka z nazwą i drugim wierszem, np. „beside Gavoi”, w km mapy i skali `ui` regionu), więc nie wchodzą na siebie; chowają się, gdy czcionka wychodzi na ekranie mniejsza niż 7 px. Nazwę stolicy niesie wtedy podpis winiety miasta, więc nazwa z mapy kraju się chowa (gdy podpisów nie widać, zostaje). Winiety ruszają się jak w płynnym przybliżaniu (w trakcie gestu stoją, B-087). Kliknięcie naklejki miejsca otwiera od B-137 samą dużą kartę miejsca nad mapą kraju (niżej), a winieta stolicy planszę (D-053).
- **Adres i historia:** adres fokusu regionu z mapą z papieru to adres planszy stolicy, `#explainer/capitals/<miasto>` (fokus wektorowy ma adres regionu, niżej); na komputerze link i zmiana adresu otwierają fokus zamiast planszy, a adres z miejscem od B-137 fokus z dużą kartą miejsca (niżej); od B-170 na telefonie ten sam adres otwiera planszę (B-170, niżej). Wejście kliknięciem dodaje jeden wpis w historii (znacznik `fmFocus`), przeniesienie fokusu na sąsiada go podmienia. Plansza stolicy dalej otwiera się przyciskiem „Food capitals” w panelu i winietą stolicy, ale zdejmuje fokus (D-053): sąsiedzi wracają pod planszą, kamera zostaje, a plansza przejmuje wpis fokusu w historii (bez znacznika `fmFocus`, bez `history.back`). „Wstecz” z planszy wraca więc do widoku sprzed fokusu, a po wejściu w fokus z linku wychodzi ze strony jak plansza otwarta z linku. (Zmienione 22 grudnia 2026: „wstecz” wraca do regionu, sekcja „Wstecz z planszy do regionu”.)
- **Wyjście:** kliknięcie w morze, Esc, oddalenie poniżej ×2,2 (`FOCUS_OUT_K` = `FADE_K0`; liczy się tylko krok, który oddala, więc gest przerywający lot wejścia, np. przesunięcie albo przybliżenie, fokusu nie zdejmuje) albo inny wybór w panelu lub wyszukiwarce: sąsiedzi wracają, kamera zostaje, a wpis fokusu znika z historii (`history.back`, jak duża karta miejsca w B-077), więc następny „wstecz” nie stoi w miejscu. Po oddaleniu region zostaje wybrany w panelu. „Wstecz” przeglądarki wraca do panelu, zaznaczenia i kadru sprzed fokusu; „dalej” wraca do fokusu. Kliknięcie przygaszonego sąsiada przenosi fokus (do B-153 tylko sąsiada z mapą z papieru).
- **Duża karta miejsca w fokusie (B-137, D-054):** naklejka miejsca albo wiersz listy miejsc w panelu otwiera samą dużą kartę miejsca z planszy (scena, fakty, dania, paszport, przeglądanie ← →, na telefonie gesty palca) nad mapą kraju; fokus, kamera i panel zostają pod spodem. Kartę wydzielono z domknięcia `createFlatBoard` do `createFlatCard` w `src/explainers/capitals/regions/flat/card.ts`; plansza jest jednym gospodarzem karty (nakładka, pauza mapy, wpis `fmCard` na telefonie jak dotąd), fokus drugim (`src/map/focus-card.ts`). Fokus wczytuje kartę leniwie, w tle zaraz po wejściu w fokus: moduł karty, mapę z papieru regionu w wersji planszy (Sardynia i Kalabria mają sceny i znaczniki tylko w `sardegna-board.ts` i `calabria-board.ts`) i tagi z pliku samego miasta (`cities/<miasto>.ts`), bez kawałka wszystkich miast (`cities`, 510 kB); kawałek startowy mapy się nie zmienia. Na telefonie karta leży w `body` na cały ekran (`.fm-card-over` w `flat.css`), nad kartą od dołu i paskiem.
- **Scena trattorii w Mediolanie** (25 grudnia 2026, `scenes/milano.ts`): karta pokazywała powiększoną winietę katedry, teraz ma własne wnętrze z trzema daniami miejsca i dwoma znacznikami faktów („On one plate”, „Why yellow”). Fakt o miejskim przepisie (De.Co.) nie ma znacznika, bo nie ma go na rysunku; stoi w tekście obok.
- **Lista miejsc w panelu fokusu:** panel regionu z fokusem ma sekcję „Places on the map” przed daniami: te same miejsca co naklejki (bez winiety stolicy), w kolejności z danych mapy, z pełną nazwą z karty, drugą częścią nazwy i daniami, w wierszach jak lista dań. Pojawia się, gdy spód regionu i dane karty są wczytane, i znika z fokusem (po oddaleniu region zostaje wybrany bez niej). Poza fokusem panel jest jak dotąd.
- **Historia karty:** karta ma własny wpis z własnym adresem `#explainer/capitals/<miasto>/<miejsce>` (znacznik `fmFocusCard`), nad wpisem fokusu. „Wstecz” zamyka kartę i zostawia fokus, następny „wstecz” wychodzi z fokusu; „dalej” otwiera kartę znowu. ✕, Esc, przesunięcie w dół i danie z karty zdejmują wpis karty `history.back()` tylko wtedy, gdy jest na wierzchu, a zdarzenie po nim nie idzie do routera (`fcPop` w `main.ts`), więc nie otwiera fokusu ani planszy od nowa; to samo przy ograniczonym ruchu. Strzałki w karcie podmieniają adres bez nowego wpisu. Póki karta jest otwarta, `syncHash` nie nadpisuje jej adresu (np. po oznaczeniu dania w karcie). Link z miejscem: wpis linku przejmuje adres fokusu, a karta dostaje wpis nad nim (adres miejsca wpisany w fokusie tego regionu staje się od razu wpisem karty); przeładowanie z otwartą kartą otwiera ją znowu na tym samym wpisie. Miejsce bez dużej karty w adresie otwiera planszę jak dotąd, a gdy plansza tego miasta jest otwarta, jej adresy miejsc obsługuje sama plansza. Wpis planszy stolicy ma znacznik `fmBoard` (`showExplainer`), bo pasek kart na telefonie wpisuje do jego adresu bieżące miejsce: taki wpis po przeładowaniu i „dalej” wraca jak dotąd jako plansza na tym miejscu, a wpis dużej karty otwartej na planszy (`fmCard`) jako plansza z kartą (B-080), a nie fokus. Fokus z kartą dają tylko wpis karty z fokusu (`fmFocusCard`) i adres z miejscem bez znaczników (link z zewnątrz, wpisany adres). Gdy kawałek karty fokusu się nie wczyta (sieć), naklejka, lista i link z miejscem otwierają planszę na tym miejscu, jak przed B-137.
- **Wybór regionu z wyszukiwarki i z listy regionów** w panelu startowym (B-137) robi fokus jak kliknięcie na mapie (lot kamery, sąsiedzi, wpis w historii; z widoku listy wyszukiwarka najpierw przełącza na mapę), od B-153 w każdym regionie. Danie, prowincja i miejsce z wyszukiwarki działają jak dotąd. Przycisk „← region” w karcie dania i prowincji robi od B-152 to samo co wybór regionu z listy: fokus z nowym wpisem w historii, więc „wstecz” wraca do dania (karta dania otwarta w fokusie tego regionu nie ma własnego wpisu, więc fokus tylko wraca do kadru i panelu regionu); z widoku listy na komputerze najpierw mapa.
- **Wpis planszy zostaje planszą (B-158, D-065).** Plansza otwarta z fokusu przejmuje wpis fokusu, więc ma jego adres (`#explainer/capitals/<miasto>`), ale znacznik `fmBoard`. Router zamieniał każdy powrót na ten adres w fokus, więc wybór innego regionu w wyszukiwarce przy otwartej planszy na komputerze (np. Kampania → plansza Neapolu → Toskania) i „wstecz” dawały fokus Kampanii zamiast planszy; na telefonie tak samo danie z planszy i „wstecz” (wyszukiwarka pod planszą jest tam nieaktywna, a od B-170 region ze stolicą z planszą otwiera planszę, nie fokus). Teraz „wstecz” i „dalej” na wpis ze znacznikiem `fmBoard` otwierają planszę, jak wpis planszy z miejscem (B-137), w każdym trybie ruchu (`route` w `main.ts`). Bez zmian: link, wpisany adres i przeładowanie (start strony czyści stan wpisu) dają fokus, a „wstecz” z planszy wraca do widoku sprzed fokusu. Fokus wektorowy (Lacjum, plansza Rzymu) tego błędu nie miał, bo jego adres to `#region/<kod>`. Danie z wyszukiwarki otwiera się na komputerze w panelu obok planszy bez nowego wpisu, a na telefonie wyszukiwarka pod planszą jest nieaktywna. Ten sam region z wyszukiwarki (Kampania przy planszy Neapolu) robi fokus na wpisie planszy, bo adres jest ten sam, więc „wstecz” wraca do widoku sprzed fokusu, a „dalej” (wpis zostaje ze znacznikiem `fmBoard`) otwiera planszę, nie fokus.
- **Dwie poprawki historii po B-158 (B-167, D-072; 18 grudnia 2026).** (1) Ten sam region z wyszukiwarki przy jego planszy (Kampania przy planszy Neapolu) robił fokus na wpisie planszy z jego znacznikiem `fmBoard`, więc „wstecz” wracało do widoku sprzed fokusu, a „dalej” otwierało planszę zamiast fokusu. Teraz `enterFocus` zdejmuje `fmBoard` z wpisu o tym samym adresie, więc „dalej” daje fokus. (2) Danie z wyszukiwarki przy otwartej planszy na komputerze (panel obok, bez wpisu) dostaje wpis `#dish/<id>` (`openDishBeside` w `main.ts`); kolejne dania z wyszukiwarki podmieniają ten wpis. „Wstecz” wraca do planszy z jej tekstem w panelu obok (`boardPanel`, jak `backToCity`), następny „wstecz” do widoku sprzed fokusu. Esc albo ✕ zamyka planszę, a „wstecz” po nim otwiera ją znowu. Telefon bez zmian (wyszukiwarka pod planszą jest tam `inert`). B-173, B-143 (18 grudnia 2026): powrót do planszy rozpoznaje oprócz `openHash` adres tego samego miasta (`#explainer/capitals/<miasto>` z miejscem albo bez), bo plansza sama podmienia swój adres; adres innego miasta (wpisany, „dalej”) otwiera jego planszę jak dotąd. `backToCity` i powrót z dania z planszy czyszczą `boardPanel`/`cityBack`; przy ograniczonym ruchu „wstecz” z planszy z daniem w panelu obok zostawia adres `#dish/<id>` zamiast pustego, a gdy przed planszą był inny adres (`#region/…`, `#dish/…`), wraca on jak w B-131. Znacznik `fmBoard` na wpisie fokusu po „dalej” (B-150) nie dotyczy tego mechanizmu i został bez zmian.
- **Porządki historii po B-173 i B-131 (B-175, B-138, D-079; 19 grudnia 2026).** (1) Danie z planszy przy daniu z wyszukiwarki obok (wpis `#dish/<id>` nad planszą, `boardPanel`) podmienia ten wpis na `#dish/<danie z planszy>` (`showDish` w `main.ts`); „wstecz” wraca do planszy z jej panelem jak dotąd. (2) „Drugi wstecz” po daniu z samej planszy: w żadnej ścieżce nie dał fokusu regionu, ale po „wstecz” z planszy otwartej z fokusu panel i kadr zostawały z fokusu (×4+, dla dania panel „← Kampania” w kadrze Kampanii); to ten sam błąd co niżej; drugiego „wstecz” z fokusem regionu nie odtworzono, stanu sprzed B-167 nie sprawdzano. Ograniczenie z B-175 („← Napoli” zostawia wpis `#dish/<id>` nad planszą) i martwy krok po ✕/Esc na planszy z fokusu z wpisanego adresu opisuje B-186 niżej. (3) `hashchange` używa warunku `sameBoard` (openHash albo adres tego samego miasta), a `showExplainer` pomija tylko openHash albo adres samego miasta bez miejsca (inne miejsce przechodzi przez zamknięcie i otwarcie), a zakładka miasta (telefon) aktualizuje `openCity` (`ctx.onCity`) i zachowuje `fmBoard` we wpisie. (4) Plansza otwarta z fokusu zapamiętuje mapę sprzed fokusu (`boardUnder`): „wstecz” przywraca kadr i, przy pustym adresie, panel (`exitFocusBack`); adres niepusty otwiera router. (5) ✕, Esc i „← All of Italy” na planszy z własnym wpisem (`fmOwn`: plansza z nowego wpisu albo przejęcia wpisu fokusu) zdejmują ten wpis (`popBoard`, `history.back` jak przy wyjściu z fokusu), więc nie zostaje martwy krok „wstecz”, a „dalej” otwiera planszę znowu; widok sprzed fokusu wraca tak samo jak po „wstecz”. Plansza z linku albo przeładowania (pierwszy wpis) zostaje przy dawnym zachowaniu. Bez zmian: podpisy naklejek w fokusie to nazwy z planszy (`Reggio`, `Montenero`: pierwszy człon nazwy miejsca w kawałku `cities`, te same co na planszy; różnic nie ma poza `pascoli` z własnym `name`), a „← CAMPANIA” zamyka zbliżenie planszy także przy otwartym daniu.
- **Porządki po B-175 (B-186, D-095; 19 grudnia 2026).** (1) „← Napoli” (`backToCity`) po daniu z wyszukiwarki obok planszy (wpis `#dish/<id>` nad planszą, `boardPanel`) zdejmuje ten wpis (`popBoard(null)`, `history.back` z pominięciem routera), więc po powrocie do planszy „wstecz” prowadzi do widoku sprzed planszy, a nie do dania, którego już nie widać; „dalej” z planszy otwiera wpis dania znowu (z daniem z planszy, które go podmieniło, B-175). (2) Fokus z nowego wpisu, który dodała przeglądarka (adres wpisany w pasek albo zmieniony w trakcie sesji, link `<a href="#…">`, `location.hash`) nad samą mapą z panelem, dostaje znacznik `fmFocus` jak fokus z kliknięcia, więc plansza otwarta z niego ma `fmOwn`, a ✕, Esc i „← All of Italy” zdejmują wpis zamiast zostawiać martwy krok „wstecz”. Taki wpis zawsze ma pod sobą wpis tej strony, a wyjście z fokusu przywraca widok sprzed niego (`focusUnder`) i wpisuje jego adres we wpis pod spodem. Dlatego nie dostaje znacznika wpis dodany przy otwartym objaśnieniu, planszy, planerze albo innym fokusie ani nad wpisem ze znacznikiem aplikacji (`fmXp`, `fmFocus` i inne; wpis pod spodem straciłby to, co otwiera): tam ✕/Esc podmieniają wpis jak dotąd. Rozpoznaje go Navigation API (`navigate` z `navigationType` `push` i `hashChange`; `pushState` aplikacji ma `hashChange` false), sprawdzane w pierwszej linii `hashchange` i przekazywane przez `route` do `enterFocus`. „Wstecz” i „dalej” (`traverse`), start strony i przeładowanie znacznika nie dają, więc plansza z fokusu na pierwszym wpisie (link, przeładowanie, także po powrocie na ten wpis „wstecz” z dalszej sesji) dalej tylko podmienia wpis na pusty adres i strona zostaje, jak przed B-186. Wyjście z samego fokusu (Esc, morze) na takim wpisie też go zdejmuje, jak po kliknięciu. Przeglądarka bez Navigation API zostaje przy dawnym zachowaniu (martwy krok po fokusie z wpisanego adresu).
- **Wybrany region z mapą z papieru poza fokusem (B-149)** jest jasny jak wybrany region wektorowy (`.seamless-tint.selected`, ten sam kolor co najechanie w B-147), także przy pełnym kryciu spodu, np. z otwartą kartą dania. W fokusie spód zostaje bez rozjaśnienia, bo wybór widać po przyciemnionych sąsiadach. Przerysowanie mapy (start z adresem, zmiana okna) nie gubi już zaznaczenia regionu.

Sprawdzone w Chrome (komputer 1440 × 900 i telefon 390 × 844 z dotykiem, Playwright, serwer `vite`): wejście w Sardynię i Kampanię, Kampania → Basilicata → Kampania → Lacjum (plansza Rzymu, „wstecz” wraca do mapy), Esc, morze, „wstecz” i „dalej”, oddalenie kółkiem, link i przeładowanie, `?seamless=off`, danie z panelu i „wstecz”, zmiana okna, naklejka i dwa razy „wstecz”, ograniczony ruch, warstwa paszportu; konsola bez błędów. Przesuwanie w fokusie Kampanii (×7,4, komputer, trzy przebiegi): Chrome 59–60 klatek/s (bez fokusu w tym samym kadrze, z trzema spodami: 52–55), WebKit 35–42 (bez fokusu 26–29). Prawdziwego iPhone'a nie sprawdzano.

### Dania na naklejkach w fokusie (B-223)

Karteczki naklejek w fokusie mają krążki dań, a miejsca w stolicy (szlak pieczątek, w Rzymie lupa z PR #100) stoją na mapie kraju jak na planszy. Układ, karteczki, pieczątki i lupa są w `regions/flat/marks.ts`, wspólne dla planszy (`flat/index.ts`) i `src/map/seamless.ts`. Nazwy i dania pochodzą z tagów stolicy (`cityTags` w `src/map/focus-places.ts`), więc przybliżenie do regionu pobiera dodatkowo plik jej miasta (Rzym 12 kB, Mediolan 19 kB gzip).

- **Kliknięcia:** krążek na karteczce otwiera kartę dania (osobny przycisk, co najmniej 32 px, w szerz najwyżej do sąsiedniego krążka), winieta i nazwa dużą kartę miejsca. Pieczątka w stolicy otwiera kartę miejsca, jak na planszy: miejsce bywa z kilkoma daniami, a pieczątka pokazuje jedno.
- **Lista miejsc w panelu** ma teraz też miejsca w stolicy.
- **Poza fokusem** naklejki są bez podpisów i dań, jak dotąd: pokazane we wszystkich regionach naraz karteczki zakrywają się na granicach (przy ×4 Spoleto leży na Amatrice).
- **Regiony:** we wszystkich 20 są wszystkie naklejki sprzed zmiany, a po `unfilter` nie zostaje żaden filtr SVG.
- **Pomiar** (Lacjum, Chrome bez okna, kółko 3 s, mediana z 5 na przemian, obciążenie komputera ok. 27): ×1 → ×12 bez fokusu 32,0 → 30,7 klatki/s; ×3 dalej już w fokusie 30,7 → 23,7 (−23%, w każdej z 5 par wolniej; do powtórzenia na nieobciążonym komputerze).
- **Znane braki:** kadr fokusu liczy się z granic regionu, więc przy 1440 × 900 brzeg panelu ucina krążki Ascoli Piceno i Campofilone (Marche); przygaszona nazwa Perugii leży na karteczce Val di Chiana (Toskania).

### Panel regionu zaczyna się od jedzenia (B-225)

Kolejność (`renderPanel` w `src/panel.ts`): nazwa, jedna linia postępu z linkiem do paszportu, „Places on the map”, „Dishes”, planer, profil kuchni, karta „Food capital”. „Dishes” to od razu pełna lista dań; gdy dojdą miejsca (`fillPlaces`), zostają w niej tylko dania spoza miejsc, a pusta sekcja znika. Dania są ukryte (`hidden`), nie usunięte: po wyjściu z fokusu przez oddalenie `dropFocus` je przywraca bez przerysowania panelu. Karta „Food capital” zostaje na końcu także w fokusie, bo plansza jest osobnym widokiem. Sprawdzone w Chrome 1440 × 900 (Lacjum, Sardynia, Wenecja, Marche, `?pixel` Sycylia, `?seamless=off`): dolna krawędź pierwszego wiersza z daniem jest najniżej na 392 px.

### „Wstecz” z dania do regionu (B-229)

Danie otwarte z fokusu swojego regionu (krążek na mapie, wiersz panelu, karta miejsca) dostaje własny wpis w historii ze znacznikiem `fmFocusDish`; fokus zostaje pod nim. „Wstecz” wraca do regionu w tym samym kadrze, a „← Lazio” i kliknięcie regionu zdejmują wpis dania. Plansza otwarta z takiego dania ma wpis nad nim. Gdy fokus skończy się na daniu (plansza, danie z innego regionu), widok sprzed fokusu czeka w `dishUnder`, więc kolejny „wstecz” wraca na całą mapę. Fokus ze scrolla nie ma wpisu, więc „wstecz” z regionu wychodzi wtedy ze strony. Sprawdzone w Chrome, 9 ścieżek (komputer i telefon).

### Telefon: stuknięcie regionu otwiera planszę stolicy (B-168, D-070)

17 grudnia 2026. Na telefonie (`isPhone()`) stuknięcie regionu na mapie albo herbu jego stolicy, gdy region ma planszę stolicy (`CAPITAL_OF_REGION`), otwiera planszę tą samą drogą co „Food capitals” w karcie regionu (`showExplainer('capitals', …)`: ten sam wjazd i ten sam wpis w historii), bez fokusu regionu. Regiony bez planszy zostają z fokusem, komputer bez zmian (kliknięcie regionu = fokus). Zmienia to B-131 i B-153 tylko na telefonie: zdania o fokusie po kliknięciu regionu dotyczą na telefonie już tylko regionów bez planszy. „Wstecz” z planszy wraca na mapę Włoch w widoku sprzed stuknięcia (adres bez wpisu), „dalej” otwiera planszę. Wyszukiwarka, lista regionów i link `#region/<kod>` robiły wtedy dalej fokus; poprawia to B-170 (niżej).

#### Telefon: wyszukiwarka, lista regionów i linki też otwierają planszę (B-170, D-071)

18 grudnia 2026. Na telefonie region ze stolicą z planszą, wybrany z wyszukiwarki, z listy regionów w panelu startowym, przyciskiem „← region” w karcie dania (wszystkie przez `pickRegion`) albo linkiem `#region/<kod>` (start strony, przeładowanie, zmiana adresu; router), otwiera od razu planszę stolicy jak stuknięcie na mapie. Jeden wspólny warunek, `phoneBoard(code)` w `src/main.ts` (telefon, `canFocus`, plansza w `CAPITAL_OF_REGION`), używa go też `goRegion`. Z widoku listy `pickRegion` najpierw przełącza na mapę, jak dotąd. Adres `#region/<kod>` przy starcie strony i po ręcznej zmianie adresu zamienia się na adres planszy (`#explainer/capitals/<miasto>`) w tym samym wpisie historii, więc „wstecz” z planszy wychodzi do widoku sprzed zmiany adresu, a nie znowu na `#region/<kod>`, który otworzyłby planszę ponownie; link w aplikacji (adres jeszcze stary) dodaje wpis planszy, jak stuknięcie. „Wstecz” z planszy wraca do dania (z „← region”) albo do widoku sprzed wyboru.

Adres `#explainer/capitals/<miasto>` (link do planszy regionu z mapą z papieru) na telefonie otwiera planszę, a nie fokus regionu z B-131: to „link do regionu” w rozumieniu D-071, a bez tej zmiany `#region/<kod>` i adres planszy dawałyby na telefonie różne rzeczy dla tego samego regionu. Dlatego gałąź B-131 w routerze działa tylko na komputerze (`!isPhone()`). Tak samo adres z miejscem (`#explainer/capitals/<miasto>/<miejsce>`): na telefonie otwiera planszę na tym miejscu (pasek kart na jego karcie), a nie fokus regionu z dużą kartą miejsca z B-137, więc gałąź B-137 w routerze też działa tylko na komputerze. Regiony bez planszy (Dolina Aosty, Trydent i Friuli do B-126, Marche do B-127, dziś żaden) i komputer bez zmian: fokus. B-151 (kadr fokusu z linku na telefonie) dotyczy więc tylko regionów bez planszy.

### Fokus wektorowy (B-153, D-058)

Regiony bez mapy z papieru w kamerze mapy kraju (od B-127 żaden domyślnie; Toskania, Umbria, Lacjum i Abruzja od B-104, Piemont, Lombardia i Liguria od B-105, Emilia-Romania i Wenecja Euganejska od B-106, Dolina Aosty, Trydent i Friuli od B-126, Marche od B-127 oraz Sycylia od B-124 mają spód z papieru; z `?pixel` Sycylia wraca do pixel-artu bez spodu z papieru, bo wpis `'19'` znika wtedy z `SEAMLESS_REGIONS`) mają ten sam fokus bez spodu z papieru. Kod rozróżnia oba rodzaje jednym warunkiem, `paper(code)` w `src/main.ts`: region z mapą z papieru w `SEAMLESS_REGIONS` i planszą stolicy. Mapy z papieru z B-104, B-105 i B-106, z B-126 (Dolina Aosty, Trydent, Friuli), B-124 (Sycylia) i B-127 (Marche) podmieniły spód w swoich regionach same, gdy region trafił do `SEAMLESS_REGIONS` (a jego duża karta miejsca do `CARD_DATA` w `src/map/focus-card.ts`); kodu fokusu wektorowego się przy tym nie zmienia.

- **Kamera, sąsiedzi i wyjście** jak wyżej: kadr regionu co najmniej ×4 (Sycylia ×4,0, Toskania ×4,9, Marche ×8,6 na komputerze), sąsiedzi przyciemnieni bez granic prowincji (także sąsiedzi z mapą z papieru, wtedy bez spodu), wyjście morzem, Esc, oddaleniem poniżej ×2,2 i „wstecz”. Kliknięcie sąsiada przenosi fokus między regionami obu rodzajów (Lacjum → Kampania → Lacjum) bez nowego wpisu w historii.
- **Co widać w regionie:** region jasny (`.region.selected`) z obrysem w kolorze akcentu, przerywane granice jego prowincji jako rysunek (osobna ścieżka `.prov-focus`, bo pozostałe granice prowincji w fokusie znikają), herb i nazwa stolicy, od B-157 miasta i pieczątki dań (niżej), znaczniki warstw i pinezka otwartego dania jak na mapie kraju. Nic ciężkiego się nie wczytuje; w tle idą tylko plik miasta stolicy dla listy miejsc (niżej) i lista miast (2,8 kB).
- **Miasta i pieczątki dań (B-157, D-061):** w warstwie Capitals region w fokusie ma kropki i nazwy miast oraz pieczątki swoich dań. Miasta to punkty z `scripts/flat-map/osm-places.json` (OpenStreetMap, ten sam plik, z którego biorą miasta mapy z papieru), leżące w regionie, bez stolicy (ma herb albo kropkę); plik wczytuje się leniwie przy pierwszym fokusie wektorowym (kawałek `osm-places`, 2,8 kB, gzip 1,5 kB). Lista jest nierówna: Toskania ma 9 miast, Lombardia 10, Marche 2 (Pesaro, Ascoli Piceno), Sycylia 1 (Mesyna), Dolina Aosty żadnego. Nazwa stoi z prawej kropki, a gdy tam wchodzi na pieczątkę, herb, nazwę stolicy albo inną nazwę, z lewej; inaczej się chowa (kropka zostaje, większe miasta mają pierwszeństwo). Pieczątki to dania regionu z włączonych kategorii (filtry), ta sama pieczątka co na mapie napojów (`.marker`, 26 px, ikona dania), postawione tak samo (`placeDrinks` w `src/wine/place.ts`): w `coords`, w środku prowincji, a bez prowincji w punkcie regionu; pieczątki bliżej niż dwie komórki siatki w kadrze fokusu stoją w siatce. Grupa, która wchodzi na herb stolicy, wisi pod nim (dania z prowincji MI pod Milano), a pieczątki, które w kadrze fokusu dalej na siebie albo na herb wchodzą (sąsiednie siatki), rozsuwają się parami jak miejsca otwartej okolicy w warstwie Places. Miejsca liczą się raz na region, filtry i rozmiar okna, więc wybór dania (na telefonie karta od dołu idzie do połowy) ich nie przestawia. Pieczątka (kliknięcie, stuknięcie, Enter) otwiera danie jak wiersz panelu: fokus zostaje, pieczątka dania jest większa, a „wstecz” działa jak po daniu z panelu. W innych warstwach, w regionach z mapą z papieru i z `?seamless=off` nie ma ani miast, ani pieczątek. Kod: `drawFocusMarks` w `src/main.ts`.
- **Panel:** dania regionu jak dotąd, a gdy stolica ma planszę, przed nimi „Places on the board”: miejsca z planszy (tagi z chipem, jak lista „On the board” obok planszy) z pliku samego miasta (`src/map/focus-places.ts`, wczytywany leniwie). Wiersz otwiera planszę na tym miejscu (`#explainer/capitals/<miasto>/<miejsce>`), bo duża karta miejsca (`createFlatCard`) potrzebuje mapy z papieru z miejscami. Region bez planszy stolicy (Dolina Aosty, Trydent i Friuli do B-126, Marche do B-127, dziś żaden) ma same dania, bez listy miejsc i bez przycisku „Food capitals”.
- **Plansza** otwiera się herbem stolicy regionu z fokusem (w fokusie podpis herbu to „open the city”) i przyciskiem „Food capitals” w panelu, i zdejmuje fokus jak w D-053: przejmuje wpis fokusu, „wstecz” wraca do mapy bez fokusu. (Zmienione 22 grudnia 2026: „wstecz” wraca do regionu, sekcja „Wstecz z planszy do regionu”.) Sycylia ma za herbem planszę Palermo (mapa z papieru od B-124; z `?pixel` mapa 2D z pikseli). Kropka stolicy regionu bez planszy w fokusie tylko kadruje region znowu.
- **Adres:** `#region/<kod ISTAT>` (np. `#region/09` Toskania, `#region/11` Marche), bo adres planszy stolicy dalej otwiera planszę: linki do plansz, `scripts/bench-boards.mjs` i `docs/ux-handoff/shoot.mjs` działają jak dotąd. Link, przeładowanie i „dalej” na ten adres dają fokus; `#region/<kod>` regionu z mapą z papieru otwiera jego fokus pod adresem planszy stolicy, a z `?seamless=off` region jest tylko wybrany.
- **Telefon:** stuknięcie regionu albo herbu robi fokus z kartą zwiniętą do tytułu regionu, jak w regionach z mapą z papieru, zamiast karty regionu od dołu (B-147). Od B-168 (D-070) region ze stolicą z planszą albo mapą z papieru otwiera od razu planszę (niżej); od B-127 ma ją każdy region. Planszę otwiera też herb stolicy w fokusie albo „Food capitals” w karcie.

Sprawdzone (Playwright, serwer `vite`) w Chrome i WebKit, komputer 1440 × 900 i telefon 390 × 844 z dotykiem, z ograniczonym ruchem i bez: kliknięcie Toskanii, Lacjum, Sycylii, Marche i Doliny Aosty, Toskania → Umbria, Lacjum → Kampania → Lacjum, herb → plansza → „wstecz” i „dalej”, wiersz listy miejsc → plansza na miejscu, Esc, morze, oddalenie kółkiem, wyszukiwarka i lista regionów, „← region” z karty dania i „wstecz” do dania, link `#region/09` i przeładowanie, `?seamless=off`, a w regionach z mapą z papieru te same przebiegi co w B-131 i B-137 z wynikiem jak na `main` (poza Lacjum, które zamiast planszy Rzymu robi teraz fokus; od B-168 tylko na komputerze, bo na telefonie stuknięcie Lacjum otwiera planszę Rzymu, B-168/B-170); konsola bez błędów. Sprawdzone w B-171 (Chrome, komputer 1440 × 900, ×1): na tym kadrze kliknięcie środka Kampanii trafia w nazwę Neapolu (`g.capital-btn`), a region i herb stolicy poza fokusem dają fokus, nie planszę; adres fokusu Kampanii (`#explainer/capitals/napoli`) jest taki sam jak planszy, różni je znacznik `fmBoard` we wpisie historii. Przesuwanie w fokusie (komputer, trzy przebiegi): Toskania i Sycylia Chrome 60 klatek/s, WebKit 59–62 (bez fokusu w tym samym kadrze tak samo, bo nie ma spodów); Lacjum w WebKit 58–60, a bez fokusu w tym samym kadrze, z dwoma spodami sąsiadów, 36–45. Kawałek startowy rośnie o ok. 1 kB; lista miejsc wczytuje w tle moduł `focus-places` (2,9 kB) i plik miasta (23–49 kB, gzip 9–20 kB).

Miasta i pieczątki (B-157) sprawdzone (Playwright, serwer `vite`), komputer 1440 × 900 i telefon 390 × 844 z dotykiem. Chrome i WebKit: kliknięcie Toskanii i pieczątki (na telefonie stuknięcie), „wstecz” i „dalej” (wynik jak po daniu z panelu), Enter na pieczątce (fokus klawiatury zostaje na niej), warstwa This month i powrót, filtr jednej kategorii, herb → plansza → „wstecz”, Marche i Esc, Lacjum → Kampania (bez miast i pieczątek), `#explainer/capitals/napoli` i `?seamless=off` (bez nich). Chrome, wszystkie 14 regionów fokusu wektorowego na komputerze i telefonie: żadne dwie pieczątki nie stoją bliżej niż 27 px, żadna nie wchodzi na herb ani kropkę stolicy, a żadne miasto nie stoi na stolicy; na telefonie stuknięcie pieczątki nie przestawia pozostałych. Konsola bez błędów. Zrzuty obejrzane: Toskania, Lombardia, Wenecja Euganejska, Dolina Aosty, Marche i Sycylia. Po `npm run build` fokus wektorowy doczytuje tylko `osm-places` (2,8 kB) ponad to, co doczytywał w B-153; kawałek startowy rośnie o 4,3 kB (gzip 1,3 kB), a wspólny kawałek mapy dań i napojów o 0,9 kB (`place.ts` przeniesiony z kawałka napojów).

## Styl mapy (B-093)

Szymon zdecydował 15 grudnia 2026 (D-032), że voxelowe ikony z mapy Włoch są domyślnie wyłączone, a ich kod zostaje pod przyszły wybór designu mapy. Styl wybiera jedna funkcja, `mapDesign()` w `src/demo-flags.ts`; przełącznik w interfejsie podepnie się tam.

| Styl | Adres | Na mapie Włoch |
| --- | --- | --- |
| `plain` (domyślny) | bez parametru | herby stolic, nazwy miast i regionów, granice prowincji, warstwy (This month, Your passport, nitki, Places), pinezka otwartego dania; bez wiosek, szlaków i klocków |
| `voxel` | `?design=voxel` | jak przed B-093: po przybliżeniu do regionu wokół stolic ich wioski (obrazki działek z cieniem, pieczątką dania i nazwą), przerywane szlaki do nich (otwarte danie, kursor na stolicy; flaga demo `routes`) i klocki z `?demo=blocks` |

- **Co się nie zmienia:** plansze miast po kliknięciu stolicy albo jej regionu (z miniaturami `thumbs` i mini-mapką `minimap`, które są tylko na planszy), dania w panelu, mapy z papieru spod `?region` i pilot płynnego przybliżania (domyślny od B-094).
- **Wczytywanie.** W stylu `plain` `main.ts` nie wczytuje `src/map-plots.ts` (osobny kawałek `map-plots`, 3,2 kB gzip, z własnym CSS) i nie uruchamia workera obrazków działek (`sprites.worker`, 564 kB), który wcześniej liczył wioski wszystkich miast w tle zaraz po starcie. W stylu `voxel` moduł wczytuje się przed znacznikami mapy (`await import`), więc jego warstwa leży pod pinezką dania i znacznikami warstw jak dotąd.
- **Pilot płynnego przybliżania** (domyślny od B-094) w stylu `plain`: spód z papieru i naklejki Sardynii, herb Cagliari gaśnie pod spodem; wiosek nie ma w żadnym regionie, więc na Sardynii nie ma czego przygaszać. W stylu `voxel` pilot też jest włączony: `?design=voxel` wygląda jak `?seamless` przed B-093 (wioski w innych regionach, na Sardynii gasną pod naklejkami), a `?design=voxel&seamless=off` jak `?design=voxel` przed B-094.
- Flagi `?demo=routes` i `?demo=blocks` działają tylko w stylu `voxel`; `?demo=off` dalej wyłącza wszystkie dema.
- **Błąd wczytania modułu wiosek** (B-100): gdy `map-plots` się nie wczyta (brak sieci, plik spod starej nazwy po wdrożeniu), mapa startuje w stylu `plain` z ostrzeżeniem w konsoli, zamiast stanąć. Przy błędzie wstępnego pobierania strona może się raz przeładować (`vite:preloadError` w `src/explainers/index.ts`). Reguły `.map-route` w `src/style.css` (ukrycie szlaków w warstwach) zostają: w stylu `plain` nic nie łapią, ale w `voxel` szlaki z `map-plots.ts` mają tę klasę.

## Mapy z papieru: spoczynek w WebKicie i wejście w Firefoksie (B-088, 15 grudnia 2026)

Po B-074 zostały dwa koszty: WebKit z otwartą mapą, na której nic się nie dzieje, miał 17–27 klatek na sekundę, a Kalabria w Firefoksie przez pierwsze sekundy po wejściu 4–13. Pomiar: `vite build` i `vite preview`, WebKit 27.2 i Chrome z Playwrighta bez okna, Firefox 161 systemowy przez WebDriver BiDi z oknem (bez okna rysuje bez GPU, ok. 1 klatki na sekundę, więc się nie nadaje), komputer 1440 × 900 (DPR 2) i telefon 390 × 844 (DPR 3), 2–3 przebiegi na przemian przed i po zmianie. Spoczynek to 4 s po 6 s od otwarcia mapy, wejście to 3,5 s od pojawienia się mapy.

- **WebKit w spoczynku: ruch winiet we własnych warstwach** (`regions/flat/motion.ts`). Przyczyna: każdy krok animacji winiety odświeżał warstwę całego SVG mapy. Przy zatrzymanych animacjach było 59 klatek, bez ziarna papieru dalej 19, a `will-change` na grupach wewnątrz SVG albo `isolation` dawały mniej (14–16). Ruchome kopie winiet (nieruchoma kopia z obwódką zostaje w mapie) i ruchome ozdoby (łodzie) przechodzą do małych SVG nad mapą, każde z `will-change: transform`. Podpis i pieczątki dań tego samego miejsca idą do drugiej, nieruchomej warstwy nad nią, bo podpis leży na dolnym brzegu winiety (w pierwszej wersji ruchoma winieta przykrywała górny brzeg podpisu), a pieczątki z ilustracjami w warstwie z ruchem kosztowały w Kalabrii 56 → 42–46 klatek. Położenie w procentach nakładki, jak obraz spodu, więc warstwy idą za gestem. Przy ograniczonym ruchu (`prefers-reduced-motion`, `?noanim`) nic się nie przenosi.

  | | Sardynia | Kalabria | Apulia (`?region`) |
  | --- | --- | --- | --- |
  | WebKit, komputer | 17–28 → 58–59 | 16–25 → 58–59 | 26–49 → 59 |
  | WebKit, telefon | 25–29 → 58–59 | 22–25 → 58–59 | 45–53 → 59 |
  | Chrome, komputer i telefon | 60 → 60 | 60 → 60 | 60 → 60 |

  Przy okazji WebKit szybciej rusza się w trakcie gestu: przybliżanie kółkiem na komputerze 14–21 → 42–53 klatek, przesuwanie 23–41 → 52–60, na telefonie przesuwanie 3–16 → 60. Chrome bez zmian (przybliżanie 58–59, przesuwanie 59–60). Wygląd: zrzuty z zatrzymanym ruchem i bez ziarna przed i po (Sardynia, Kalabria, Apulia, komputer i telefon, po przybliżeniu przyciskiem, w nocy, Chrome) różnią się tylko wygładzaniem brzegów w przeniesionych miejscach (0,2–0,8% pikseli o więcej niż 16 z 255), bo warstwa leży na całych pikselach; kolejność rysowania w obrębie miejsca jest jak dawniej. Duża karta na telefonie, obracający się rożen i wstrzymanie ruchu przy otwartej karcie działają jak dotąd. Przeniesione miejsca leżą teraz nad wszystkim, co zostało w SVG mapy (nazwy krain, miasteczka, miejsca bez ruchu), więc gdyby kiedyś winieta z ruchem zachodziła na cudzy podpis, przykryłaby go. Warstwy w kadrze przy wejściu to razem ok. 0,1–0,55 Mpx (pojedyncza do 0,09), po przybliżeniu do ok. 2 Mpx (pojedyncza do 0,35).
- **Firefox przy wejściu: obraz spodu jednym rysowaniem, bez pasów** (`base.ts`). Pomiar pokazał, że to nie żywa grupa `.fm-base` z filtrami i maskami kosztowała najwięcej: bez filtrów i masek, a nawet ukryta, do pierwszego obrazu dawała ok. 17 klatek zamiast 3–14. Kosztem były same pasy: każdy z 12 pasów to osobne czytanie całego dokumentu SVG, więc obraz całej mapy rysował się 2,9–4,3 s przy zajętym głównym wątku (2–3 s). Pasy wprowadził B-054, kiedy obraz miał filtry cieni; od B-074 obraz jest tani i na płótnie z GPU jest gotowy po 0,2–0,3 s. Wejście w Kalabrii: 5–17 → 30–43 klatek (telefon 8–13 → 45–46), w Sardynii 23–44 → 43–49 (z warstwami ruchu z punktu wyżej Kalabria 15–17 → 41–43, Sardynia 40–43 → 48), w Apulii spod `?region` 5 → 22–38 (tam dawniej także spoczynek po 6 s miał 12–30 klatek, bo pasy jeszcze się rysowały; teraz 60). Po przybliżeniu kółkiem ruch wraca do 60 klatek po ok. 1 s zamiast 2–2,5 s. Żywa grupa `.fm-base` zostaje do pierwszego obrazu jak dotąd (0,1–0,3 s).
- **`ENOUGH` zostaje 0,85 w Firefoksie i WebKicie.** Sprawdzone 0,98: brzegi arkuszy nie są ostrzejsze (na zrzutach przy wejściu ostry wycinek wychodzi wręcz odrobinę miękciej niż obraz całej mapy, na telefonie obraz całej mapy już wystarcza i zrzuty są identyczne), a dodatkowy obraz zaraz po wejściu obniża klatki wejścia w Firefoksie (Kalabria 37–41 → 23–31 w tej samej serii, Sardynia 43–47 → 26–43), a WebKit raz na trzy wejścia stanął po nim na 3,1 s.
- Komentarz o filtrze cienia nad maską granicy w `index.ts` mówi teraz, że dotyczy tylko żywego SVG.

Niesprawdzone: prawdziwy iPhone i Safari z ekranem, Firefox na Windowsie i Linuksie, Firefox na telefonie (tylko wielkość okna).

## Ziarno papieru bez trybu mieszania (B-139, 16 grudnia 2026)

Safari na iPhonie kładło ziarno `.fm-grain` (jasny szum z `mix-blend-mode: multiply`) bez mnożenia, jako jasną zasłonę na mapę i naklejki; z `?nograin` (flaga usunięta w B-107, D-040) zasłony nie było, emulacja WebKit na Macu błędu nie pokazuje (D-055). Szum z `grainUrl()` w `regions/flat/index.ts` jest teraz ciemny i półprzezroczysty, a warstwa ma zwykłe mieszanie, z tym samym kryciem co dawniej (0,5 na mapie, 0,35 w dużej karcie). Krycie piksela 1 − 0,9·v/255 to dawne przyciemnienie kanału niebieskiego, brązowy kolor piksela zostawia czerwonemu i zielonemu słabsze przyciemnienie, jak przy mnożeniu. Wygląd prawie bez zmian: w emulacji WebKit (Cagliari, `?seamless=off`, iPhone 13 i 1440 × 900, ten sam szum przed i po) średnia różnica kanałów 1,7–1,9 z 255 na mapie i 0,6 w karcie, żaden piksel o więcej niż 16; niebieski bez zmian, na morzu czerwony jaśniejszy o ok. 5, na lądzie ciemniejszy o ok. 1. Nocna zasłona `.fm-veil` też jest bez `multiply` (B-140, D-080): kolor `#00071f` z kryciem 0,55 zamiast `#14204a` z 0,6 (te same liczby w `canvas.ts`); w emulacji WebKit (Cagliari i Catanzaro, NIGHT) średnia różnica kanałów od dawnej nocy 1,9–3,4 z 255, odchylenie średnie poniżej 0,7. W dużej karcie nocy nie ma; `?nograin` wyłącza teraz ziarno także w niej.

Niesprawdzone: prawdziwy iPhone (sprawdza właściciel przed merge'em).

## Lupa Palermo (B-224, 22 grudnia 2026)

Pięć miejsc w Palermo (Ballarò, meusa, friggitoria, La Cala, cukiernia) stoi na planie starego miasta w lupie, jak w Rzymie; wcześniej na telefonie nie mieściły się przy podpisie miasta. Lupa (`inset` w `regions/flat/sicilia.ts`) leży na morzu na południowy zachód od wyspy, bo nad Palermo nie ma miejsca. Plan ma morze (`sea`) i ulice (`streets`), punkty z OpenStreetMap. Kiosk z meusą i friggitoria nie mają w opisie adresu, więc stoją tam, gdzie to danie się sprzedaje.

## Lupa Neapolu (22 grudnia 2026)

Pizzeria, Caffè Gambrinus i zatoka stoją w lupie na morzu na południowy zachód od Neapolu (`inset` w `regions/flat/campania.ts`). Brzeg, ulice i punkty z OpenStreetMap; pizzeria nie ma w opisie adresu, więc stoi przy Via dei Tribunali. Promień 30 km i odsunięcie są dobrane tak, żeby lupa mieściła się też w fokusie regionu na mapie kraju (okno 1440 × 900). Róża wiatrów, podziałka, łódki i nazwa morza ustąpiły jej miejsca.

## Krążki dań na telefonie (22 grudnia 2026)

Na planszy w telefonie krążek dania ma 24 px (było 20), a dotyk łapie też 8 px dookoła karteczki (28 px), więc pole ma 44 px wysokości; między sąsiadami wygrywa bliższy, a krążek przed dolnym brzegiem ikony nad nim (`pick` w `src/map/place-icons.ts`). W rzędzie krążki stoją co 26 px, więc na szerokość pole jest mniejsze. Od karteczek pod ikonami (ten sam dzień) widać na planszy wszystkie krążki; wcześniej w ciasnych regionach część chowała się do przybliżenia. Komputer bez zmian. Sprawdza to `node scripts/check-board-touch.mjs <adres>`.

## Lupa Palermo nad miastem (22 grudnia 2026)

Na prośbę właściciela lupa stoi na morzu nad Palermo, a nie na południowy zachód od wyspy (tak było w B-224). Miejsce dały dwie zmiany: pole mapy planszy (`viewBox` w `sicilia.flat.json`, `pad` w `scripts/flat-map/regions.mjs`) sięga 64 km wyżej, a fokus Sycylii na mapie kraju ma własny kadr (`FOCUS_FRAME` w `src/main.ts`): z lupą, bez pustego morza do Lampedusy. Pelagie są przez to poza kadrem fokusu; nie ma tam dań, a mapę można przesunąć.

## Flaga regionu (22 grudnia 2026)

Przy nazwie regionu stoi jego flaga (`src/region-flag.ts`, B-247): panel regionu i dania, panel planszy stolicy, duża karta miejsca, a na telefonie także minimapa, bo sama plansza nie ma tam nagłówka. Flagę ma każdy z 20 regionów (od 25 grudnia 2026). Rysunek jest uproszczony: układ, barwy i główny znak jak w źródle podanym przy każdym wpisie w `FLAGS`, herb powiększony, napisy („Regione Lazio”) pominięte. Część flag jest tylko w użyciu, bez własnej ustawy; mówi o tym komentarz przy wpisie.

## Wstecz z planszy do regionu (22 grudnia 2026)

Decyzja właściciela, zamiast B-138 i historii z D-053. Na komputerze „wstecz”, Esc i przycisk w panelu planszy stolicy (teraz „← Lazio”, nie „← All of Italy”) wracają do regionu, z którego ją otwarto; następny „wstecz” wraca do całych Włoch w kadrze sprzed regionu. „Dalej” otwiera region, potem planszę. Telefon bez zmian: tam region od razu jest planszą.

Plansza ma własny wpis w historii nad wpisem regionu (`fmBoard` i `fmRegion`), a nie przejmuje jego wpisu. Oba wpisy mają ten sam adres, więc przejście między nimi obsługuje `popstate` w `src/main.ts` (`hashchange` wtedy nie przychodzi). Przeładowana plansza otwiera się jako region, jak dotąd, bez martwego kroku. Sprawdza to `node scripts/check-board-back.mjs <adres>`.

## Ląd za granicą w fokusie regionu (22 grudnia 2026)

- **Co:** w fokusie regionu na komputerze Francja, Szwajcaria, Austria, Słowenia i dalsi sąsiedzi (także Korsyka, Malta i San Marino) są szarobrązowym lądem (`--map-abroad`), a nie morzem. Mapa całych Włoch i telefon bez zmian.
- **Dane:** `node scripts/flat-map/country.mjs abroad` → `src/map/data/abroad.json` (23 kB, te same kafle wysokości co spód kraju, minus granice ISTAT). Rysuje je `src/map/relief.ts`, więc z `?relief=off` ich nie ma.

## Drobne poprawki (22 grudnia 2026)

- **Lista „Places on the map” (B-232):** opis miejsca, który tylko powtarza nazwę dania z linii niżej („fregola con arselle” nad „Fregola con arselle”), nie pokazuje się; `placeRowsHtml` w `src/panel.ts`, więc w każdym regionie, na planszy i na telefonie.
- **Spód kraju (B-213):** wybrzeże ma też 6 najmniejszych wysp (m.in. Linosę), a herby i nazwy stolic w paszporcie i nitce mają krycie 0,6 zamiast 0,35. Gdy spód się nie wczyta, mapa działa bez niego (B-207).
- **Szwy na końcach granic (B-218, B-219):** Lacjum–Kampania, Abruzja–Molise, Lacjum–Toskania, Emilia–Wenecja i Emilia–Marche obejrzane przy ok. ×10 na komputerze, bez klina morza w lądzie.

## Widok startowy z jedzeniem (B-230, 22 grudnia 2026)

- **Danie flagowe przy każdej stolicy:** pieczątka jak w fokusie, stuknięcie otwiera kartę dania. Danie to pierwsze `featured` regionu w `data/regions/`, a przy filtrze kategorii w razie braku pierwsze pasujące danie regionu; nowego pola w danych nie ma. Kolejność `featured` w pliku decyduje więc o tym, co stoi na mapie (`placeCapitals` i `drawFlagships` w `main.ts`).
- **Komputer:** pieczątka stoi obok herbu, po stronie bez nazwy. **Telefon:** do ×1,8 sama pieczątka w miejscu stolicy, bez herbu i nazwy, bo obok siebie się nie mieszczą.
- **Ukryta** od ×2,2, w fokusie i w pozostałych warstwach: po przybliżeniu pieczątka przy stolicy myliłaby się z miejscem dania.
- **„Wstecz”** z dania otwartego z mapy startowej (pieczątka, pasek, wyszukiwarka) wraca do niej i do całego kraju. Wcześniej wychodził ze strony. Widok listy bez zmian.
- **Warstwa „Capitals” nazywa się „Dishes”** (adres i kod dalej `capitals`), podpis mapy to „Tap a dish or a region”.
- **Panel powitalny:** pasek „Start with a dish” (8 dań, `STARTERS` w `panel.ts`), potem „This month in Italy”, planer niżej.
- **Bez zmian:** kadr Włoch na komputerze. Ogranicza go wysokość okna, a górę Alp już dziś zasłania pasek przycisków.

## Próba: żywa mapa kraju (`?fun`, B-250, 22 grudnia 2026)

Za flagą `?fun`, domyślny widok bez zmian. Kod: `src/map/fun.ts` i `src/map/fun.css`, wczytywane razem ze spodem kraju (z `?relief=off` próby nie ma).

- **Co się rusza:** fale płyną, piana przy brzegu jaśnieje i gaśnie, 7 statków (3 promy między prawdziwymi portami, 2 kutry, 2 żaglówki; trasy schematyczne, `SHIPS`), dym nad Etną. Brzeg ma pas płycizny; nie ma go wzdłuż granicy lądowej.
- **Warstwy:** `.fun-under` pod `#map`, więc ląd, nazwy i dania zasłaniają statki; `.fun-over` nad mapą tylko z dymem. Wszystko poza SVG mapy i tylko `transform` i `opacity`: ruch wewnątrz `<svg>` przeglądarka liczy w głównym wątku.
- **Kiedy stoi:** gest i lot kamery, lista, objaśnienie, `?noanim`, ograniczony ruch, za słaby komputer (`motion-off.ts`). Od ×2,2 i w fokusie statki, płycizna i dym znikają, a fale stoją.
- **Pomiar (Chrome na Macu, w spoczynku):** główny wątek ok. 1–2 ms na sekundę, 60 klatek/s.
- **Test:** `node scripts/check-fun.mjs <adres serwera deweloperskiego>`, także czy trasy omijają ląd.

Niesprawdzone: prawdziwy iPhone, Safari i Firefox.

## Próba: mapa kraju w stylu dioramy (`?fun=paper`, B-252, 22 grudnia 2026)

To samo żywe morze co w `?fun`, ale ląd i morze przy brzegu są z papieru jak na dioramach regionów (D-114). Domyślny widok i samo `?fun` bez zmian.

- **Obrazy, nie malowanie na żywo:** `node scripts/build-country-paper.mjs` maluje kodem `regions/flat/dio-paint.ts` (bez zmian w nim) ląd i pasy morza z `country-relief.json`. Wynik: `src/map/data/country-paper-land.webp` (ok. 300 kB), `country-paper-sea.webp` (ok. 200 kB) i `country-paper.json`. Skrypt trzeba puścić po zmianie danych albo malowania.
- **Lżej niż na regionie:** jednostka malowania to 2,2 km zamiast 1 km (inaczej cienie miałyby poniżej piksela), bez progu 800 m i bez drobnych arkuszy, brzegi gór wygładzone. Bez ramy, winiet i karteczek.
- **Do ×4** (`PAPER_K` w `fun.ts`): dalej wraca zwykły spód kraju, bo zaczyna się fokus regionu, a obraz robi się miękki. Regiony bez dioramy są w fokusie nadal płaskie, więc tam styl się zmienia.
- **Bez obrazów** (błąd sieci) zostaje wygląd `?fun`.

Niesprawdzone: prawdziwy iPhone, Safari i Firefox.

## Próba: przybliżanie w jakości planszy (`?hq`, 22 grudnia 2026)

Za flagą `?hq`, domyślny widok bez zmian. Kod: `src/map/raster.ts` i miejsca z `HQ` w `src/map/seamless.ts`.

- **Spód jako obraz (wszystkie regiony z sąsiadami):** wybrzeże i arkusze z miękkimi cieniami jak na planszy, z ziarnem, rysowane raz na region (do 4 Mpx). Punkty są te same co w ścieżkach SVG (rzut mapy kraju), więc granice się schodzą. Gdy obraz się nie uda, region rysuje się ścieżkami.
- **Ostry wycinek:** po 220 ms bez ruchu, gdy obrazowi brakuje ponad 10% rozdzielczości ekranu (od ok. ×10), tylko dla regionów, w których prostokącie leży środek ekranu (do 8 Mpx).
- **Kampania:** od ×4 nazwy, dania i ozdoby planszy (kompas, podziałka, łodzie, szczyt) bez fokusu, także na telefonie.
- **Czas (WebKit na Macu):** obraz regionu 0,5–1 s (przy obciążonym komputerze do 2,3 s), wycinek 0,2–0,7 s od startu do pokazania.
- **Znany kłopot:** na telefonie przy ok. ×4 podpisy sąsiednich regionów nachodzą na siebie (każdy region układa swoje osobno). Tak jest też bez flagi, ale dania w podpisach Kampanii zajmują więcej miejsca.
- **Bez zmian:** winiety stoją w trakcie gestu, naklejki sąsiadów są żywym SVG, plansza po stuknięciu jest osobna.

Niesprawdzone: prawdziwy iPhone.

## Mapa kraju: mniej ikon z daleka (22 grudnia 2026)

Szymon (zrzut z telefonu): „Jest zbyt tłoczno na niej i nic nie widać”, zostawić „tylko ładną ikonkę głównego miasta i jedzenia”. Ikony rozsuwały się tylko w swoim regionie, więc karteczki sąsiednich regionów leżały na sobie (telefon, ×2,6, dziewięć regionów: 67 miejsc, 106 nałożeń). Teraz mapa bez fokusu ma wspólny układ (`countryLayout` w `src/map/place-icons.ts`):

- zawsze widać stolicę regionu i dwa dania z regionu na jej karteczce (najpierw `featured`); w fokusie i na planszy wracają tam miejsca w stolicy;
- inne miejsce, ze swoimi daniami, pojawia się dopiero wtedy, gdy niczego nie zasłania; od ×4 karteczka może stanąć też pod punktem albo obok;
- ikony są w pełni kryjące już od ok. ×2,5 (`seamless.ts`), więc nie prześwitują przez nie herby.

Fokus regionu i plansza mają układ jak dotąd. Sprawdza to `node scripts/check-country-icons.mjs <adres>`.

## Ikony nie skaczą przy przybliżaniu (22 grudnia 2026)

Szymon (telefon): „Przybliżając na telefonie, część winiet skacze w różne miejsca”. Układ liczył się od zera co 3% przybliżenia i od razu wchodził na ekran. Teraz (`src/map/place-icons.ts`):

- **Mapa kraju, strona zostaje:** miejsce stoi po tej samej stronie punktu, dopóki się tam mieści, także gdy zwolni się miejsce nad punktem.
- **Plansza i fokus, układ rośnie z poprzedniego:** ikony startują z przesunięć z poprzedniego układu, które z każdą zmianą przybliżenia maleją (`FORGET`), a pary trzymają oś rozsuwania, dopóki druga nie jest dwa razy lepsza (`axisOf`). Ostatni układ jest wspólny dla mapy i planszy (`regionLaid`), więc przy przejściu między nimi ikony stoją w miejscu.
- **Dosunięcie do kadru (plansza na telefonie):** gdy punkt miejsca wychodzi za krawędź, karteczka wysuwa się za nim stopniowo. Wcześniej dosunięcie włączało się i wyłączało od razu, więc ikona na krawędzi przepychała sąsiadów. Odłożenie go na koniec gestu nie pomogło: każda przerwa w ruchu palców dawała skok tam i z powrotem.
- **Reszta zmian jest płynna** (ok. 0,2 s, `glide`); przy ograniczonym ruchu i na słabym komputerze od razu.

Skutek uboczny: ikona może stać obok punktu, choć nad nim jest już wolne miejsce. Sprawdza to `node scripts/check-icon-jumps.mjs <adres>`. Niesprawdzone: prawdziwy iPhone.

## Lupa Bolonii (22 grudnia 2026)

Salumeria, Osteria del Sole, sfoglina i trattoria stoją w lupie na pustej Toskanii pod Apeninami (`inset` w `regions/flat/emilia.ts`). Ulice i punkty z OpenStreetMap. Salumeria i osteria są rozsunięte, bo naprawdę dzieli je ok. 60 m. Sfoglina i trattoria nie mają w opisie adresu, więc stoją przy Mercato delle Erbe i przy Via del Pratello. Podpis „Toscana” przesunął się na prawo od lupy.

## Same herby na mapie startowej (22 grudnia 2026)

Szymon: pikselowe herby były pozostałością po starej wersji, a dania flagowe „mało tam służą”. Porównanie na mapie (kropki, gładkie herby, gładkie herby bez dań) wygrał wariant z samymi herbami.

- **Herby:** 20 gładkich tarcz zamiast 16 pikselowych i 4 kropek, te same na mapie, w nagłówku planszy, w panelu i na liście miejsc w mieście.
- **Dania flagowe (B-230)** stoją na mapie kraju tylko z włączonym filtrem kategorii, bo inaczej filtr z daleka nic by nie zmieniał. Pasek „Start with a dish” i „wstecz” bez zmian.
- **Telefon do ×1,8:** sam herb bez nazwy miasta (`bare` w `placeCapitals`), odsunięty od sąsiadów; od ×1,8 z nazwą.

Sprawdza to `node scripts/check-country-icons.mjs <adres>` (widok startowy, filtr, powrót).

## Danie rozkłada się na kartce miejsca (B-255, 22 grudnia 2026)

Danie kliknięte w dużej kartce miejsca nie zamyka jej i nie otwiera panelu, tylko rozkłada się na niej w dół jak kartka złożona na trzy (`openSheet` i `fold` w `regions/flat/card.ts`). `?dishcard=off` przywraca panel.

- **Treść:** ta sama co w panelu (`renderPanel`), przewijana w kartce. Podobne danie rozkłada się w tym samym miejscu; region, objaśnienie i inne linki zamykają kartkę miejsca.
- **Układ:** na komputerze na kolumnie z tekstem, scena zostaje obok. Na telefonie i w wąskim oknie na całej kartce, pod „Back to the map”.
- **Adres i „wstecz”:** `#explainer/capitals/<miasto>/<miejsce>/<danie>`, własny wpis w historii (`fmDish`). „Wstecz”, „Fold it up” i Esc składają samo danie, następne „wstecz” zamyka kartkę. Link i przeładowanie otwierają kartkę z daniem. Na planszy na komputerze kartka nie ma wpisu w historii, więc danie też nie.
- **Panel regionu (B-257, komputer):** miejsca z winietami z mapy, pod każdym jego dania (`placeGroupsHtml` w `src/panel.ts`). Winieta z nazwą otwiera kartkę miejsca, danie kartkę dania na środku (B-261). Stolica stoi pierwsza, z daniami wszystkich swoich miejsc, a jej nagłówek otwiera planszę. Panel obok planszy stolicy i fokus bez mapy z papieru mają dawną listę.
- **Danie na środku (B-261, komputer, region w fokusie):** ikona na mapie, wiersz w panelu i wyszukiwarka otwierają danie jako kartkę na środku (`src/map/dish-card.ts`), z mapką regionu (punkty miejsc) i winietami miejsc. To ten sam stan i adres co danie w panelu (`#dish/<id>`, wpis `fmFocusDish`): `setPanel` w `src/main.ts` wybiera tylko, gdzie je narysować (`dishOnCard`). Miejsce otwiera się nad daniem, „wstecz” wraca do dania. W panelu danie staje nadal na telefonie, po odświeżeniu strony i z linku, po zamknięciu planszy miasta oraz gdy jest z innego regionu. Danie kliknięte w kartce miejsca rozkłada się na niej, jak dotąd.
- **Ruch:** ok. 0,7 s; przy ograniczonym ruchu i `?noanim` kartka pojawia się od razu.
- **Test:** `node scripts/check-dish-card.mjs <adres serwera>`.

### Książka stolicy (B-237, B-265)

Szymon, 22 grudnia 2026: stolica nie dawała się kliknąć, tylko jej „dzielnice”, a z trzech prototypów wybrał książkę pop-up z daniami pod każdym miejscem. Kliknięcie samej stolicy (ikona albo podpis) w fokusie regionu, na planszy i na telefonie otwiera książkę (`src/map/city-book.ts`).

- **Strony:** spis (miejsca w mieście, pod każdym jego dania), dalej jedna rozkładówka na miejsce. Kliknięte miejsce przewraca na swoją stronę, a kliknięte danie dodatkowo rozkłada się na niej. Na telefonie książka składa się w poziomie: scena u góry, tekst na dole.
- **Historia:** każda strona i każde danie to wpis z tym samym adresem (znacznik `fmBook`). „Wstecz” cofa strony, a na końcu zamyka książkę; „✕ Back to the map” zdejmuje wszystkie jej wpisy naraz. Książka nie ma własnego adresu, więc po przeładowaniu wraca to, co było pod nią.
- **Plansza regionu z fokusu:** kliknięcie stolicy już jej nie otwiera, robi to nagłówek stolicy w panelu.
- **Ograniczenia:** bez małych ikon miejsc i na mapie z Canvas stolica na planszy nie ma pola trafienia. Na planszy książkę otwiera tylko mysz albo dotyk; w fokusie ikona stolicy ma też klawiaturę.
- **Duża scena miasta (B-271, 25 grudnia 2026):** Rzym i Mediolan mają na stronie spisu i na okładce własną scenę całego miasta z pięciu arkuszy (`scenes/stolice.ts`, pole `cityScene` w pliku `*-board.ts`). To wzór do oceny; stolice bez tego pola pokazują jak dotąd powiększoną winietę. Zestawienie budowli w jednym kadrze jest umowne (nagłówek pliku), napisów na scenach nie ma.
- **Sceny miast, paczka 2 (B-271, 25 grudnia 2026):** Florencja (zachód słońca), Wenecja (świt, widok z wody) i Neapol (lato, zaułek z praniem) w `scenes/stolice-2.ts`. Każda paczka ma własny plik i jedną linijkę `cityScene` na miasto. Na telefonie widać x od 27 do 293, więc główne motywy stoją między 40 a 280.
- **Sceny miast, paczka 3 (B-271, 25 grudnia 2026):** Palermo (wiosenne popołudnie), Turyn (śnieżny wieczór) i Bolonia (jesienny deszcz, widok spod portyku) w `scenes/stolice-3.ts`.
- **Sceny miast, paczka 4 (B-271, 25 grudnia 2026):** Genua (wieczór), Bari (letni poranek) i Cagliari (różowy świt) w `scenes/stolice-4.ts`. Wygląd budowli sprawdzony ze zdjęciami i artykułami w Wikipedii; lista źródeł jest w opisie PR.
- **Sceny miast, paczka 5 (B-271, 25 grudnia 2026):** Triest (zimowa bora), Perugia (jesienne popołudnie) i Matera (wieczór) w `scenes/stolice-5.ts`, według zdjęć i artykułów w Wikipedii.
- **Sceny miast, paczka 6 (B-271, 25 grudnia 2026):** Ankona (letni poranek w porcie), Trydent (wiosna) i Aosta (zimowy targ Sant'Orso) w `scenes/stolice-6.ts`, według zdjęć i artykułów w Wikipedii. Drobne rzeczy (liście, śnieg) rysuj na pełnych arkuszach: na własnym dostają białą krawędź.
- **Sceny miast, paczka 7 (B-271, 25 grudnia 2026):** L'Aquila (zachód słońca, pochód Perdonanzy), Campobasso (Boże Ciało, Misterium na barkach) i Catanzaro (wietrzna wiosna pod mostem Bisantis) w `scenes/stolice-7.ts`. Tym samym wszystkie 20 stolic ma własną scenę.
- **Test:** `node scripts/check-city-book.mjs <adres serwera>`.

## Próba: region jak książka pop-up (`?pop`, B-268, 25 grudnia 2026)

Za flagą `?pop`, domyślny widok bez zmian. Kod: `lay` i `rise` w `src/map/place-icons.ts`, ruch w `regions/flat/flat.css` (`pi-rise`, `pi-hop`).

- **Co się dzieje:** w czasie dolotu karteczki z nazwami leżą na mapie bez winiet. Po dolocie winiety wstają od podstawy, od stolicy na zewnątrz, a na końcu na karteczki wyskakują dania. Całość trwa ok. 1,4 s. Tak samo na planszy na telefonie.
- **Kiedy nie:** plansza otwarta z fokusu, ikony widoczne jeszcze przed fokusem (możliwe przy przewijaniu) i ograniczony ruch.
- **Odrzucone:** pochylenie całej mapy w czasie dolotu. Przy pierwszym wejściu prawie go nie widać, bo spód regionu dochodzi po dolocie.
- **Pomiar (Chrome na Macu, 1440 × 900, DPR 2, drugie wejście w Sycylię, po 3 przebiegi):** 53–56 klatek/s z flagą i bez.
- **Test:** `node scripts/check-pop.mjs <adres>`.

Niesprawdzone: prawdziwy iPhone, Safari, Firefox i słaby komputer (kod pomija tam ruch przez `still` z `motion-off.ts`).

## Płaska mapa domyślnie, diorama za flagą (25 grudnia 2026)

Wszystkie regiony mają płaską mapę z papieru, na planszy, w fokusie na mapie kraju i na kartach miejsc. Każdy region ma na niej ramę i roślinę (bez rośliny Lacjum i Sardynia; flaga `DECOR`), a osiem (`DIO_REGIONS`) także winiety dioramy (`*-dio.ts`, dokłada je `flat/dio-vigs.ts`; `?dio=off` wyłącza). Teren i morze dioramy działają tylko z `?dio=on`: `dio-paint.ts` wczytuje się razem z dioramą, `?hq` albo `?render=canvas`.
