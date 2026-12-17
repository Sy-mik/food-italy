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

Danie z karty (albo z paska) na telefonie wychodzi z regionu na mapę Włoch z kartą dania w karcie na dole (`#dish/…`, przybliżenie na region i pinezka). Tak ma być: telefon nie ma panelu obok mapy regionu, więc danie otwiera się na mapie (`openDish` w `capitals/index.ts`). Na komputerze danie otwiera się w panelu obok, region zostaje, a po zamknięciu regionu mapa Włoch też pokazuje kartę dania (z „← Sardinia”). Na telefonie karta dania zajmuje dolną połowę ekranu (uchwyt jak zawsze), „← Sardinia” (40 px) przechodzi do karty regionu, a „wstecz” wraca do mapy regionu na tym samym miejscu.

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

- **„Wstecz” z dania otwartego z planszy przy ograniczonym ruchu** (`prefers-reduced-motion`). Na telefonie danie z paska albo z dużej karty wychodzi z planszy na mapę Włoch (`go` w `capitals/index.ts`). Bez wyjazdu planszy w lewo zamknięcie kończyło się od razu, a jego `syncHash` (`onClose` w `main.ts`) wpisywał w wpis planszy adres panelu spod niej, więc pierwszy „wstecz” wychodził od razu na mapę. Teraz wpis planszy zostaje i „wstecz” wraca na planszę jak przy ruchu dozwolonym; plansza otwarta z fokusu (B-131) od B-158 też wraca na planszę (wcześniej do fokusu, bo to ten sam adres). Bez ograniczonego ruchu bez zmian.
- **Ukryte miejsce w otwartym zbliżeniu** (`pinHidden`): sprawdza prostokąt zbliżenia (`insetBounds`) przed prostokątem winietki, jak kadr kamery. Dziś bez widocznej różnicy: na mapie 2D Sycylii każde miejsce ma prostokąt winietki, a winietki chowa tylko makieta 3D (`?island3d`, `old-plots.ts`), gdzie nie ma ukrytych miejsc.
- **Bez zmian:** objaśnienia bez wjazdu z lewej (np. Family) przy przejściu do dania nadpisują swój wpis w każdym trybie ruchu, więc „wstecz” z dania wraca do dania sprzed objaśnienia, nie do objaśnienia (naprawione w B-142, niżej). Na komputerze przy ograniczonym ruchu „wstecz” z planszy z daniem w panelu obok zostawia pusty adres (z ruchem `#dish/…`).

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

**Flaga:** od B-094 pilot jest **domyślny** (D-033, 15 grudnia 2026; Szymon po sprawdzeniu na telefonie: „seamless działał dobrze na telefonie. Możemy go zostawić jako default”). Bez parametrów adresu Sardynia przy przybliżaniu dostaje spód z papieru i naklejki. Wyłącza go `?seamless=off`; `?demo=off` wyłącza wszystkie dema, w tym pilota, chyba że w adresie jest też `?seamless` (np. `?demo=off&seamless` to sam pilot). Lista dem w `?demo=…` (np. `?demo=thumbs` albo `?demo=areas`) pilota nie wyłącza, bo wybiera dema planszy i mapy, a pilot jest teraz zwykłym zachowaniem mapy. `?seamless` i `?demo=seamless` działają jak dotąd, tylko niczego już nie dokładają. `?seamless=img` rysuje to samo bitmapą, do porównania; gdy narysowanie bitmapy się nie uda, spodu na tej stronie nie ma i nie ma kolejnych prób (B-085). Z `?seamless=off` nic z tego się nie wczytuje ani nie wykonuje. Do B-094 pilot był tylko za flagą, więc „bez flagi” w opisach i pomiarach niżej to dzisiejsze `?seamless=off`. Do B-095 region pilota był jeden (`SEAMLESS_REGION`); od B-095 regiony wymienia `SEAMLESS_REGIONS` w `src/main.ts` (Sardynia i Kalabria, niżej; od B-103 także Basilicata, Apulia, Kampania i Molise).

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

D-034 (15 grudnia 2026): po Sardynii płynne przybliżanie dostaje Kalabria, pierwszy region z sąsiadami, jako wzorzec dla kolejnych; potem 13 regionów spod `?region` w paczkach po 3–4 (B-096), na końcu Sycylia 2D (B-097). Sardynia działa jak dotąd. Później (D-050) płynne przybliżanie pixel-artu Sycylii (B-097) odrzucono: Sycylia dostanie je z mapą z papieru w B-124 (`PLAN-MAPY-PAPIER.md`, krok 7a).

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

**Celowanie gestu (zmiana we wspólnym kodzie `src/main.ts`).** Prostokąty regionów południa zachodzą na siebie, więc reguła z B-095 (prostokąt z zapasem 24 px) przy Potenzy pobierała też Apulię i Kampanię, przy Bari Molise–Basilicatę, a przy Cassino (Lacjum) Molise i Kampanię. Teraz punkt celuje w jeden region: ten, na którego lądzie leży (`geoContains`); nad morzem najbliższy, do którego jest najwyżej 24 px, albo, w środku zatoki, najbliższy z tych, w których prostokącie leży (Zatoka Neapolitańska → Kampania, Manfredonia → Apulia, Tarent → Kalabria albo Basilicata). Przy przybliżaniu kółkiem lub palcami liczy się tylko punkt gestu, przy przesuwaniu także środek kadru, więc przesunięcie z Neapolu nad Potenzę wczytuje Basilicatę. Przejście kamery z `zoomToFeature` (dotknięcie regionu, wybór z panelu) celuje w środek kadru docelowego: dawniej dotknięcie Basilicaty na telefonie prowadziło środek kadru przez Apulię i pobierało też ją. Cel zeruje tylko przejście, które go ustawiło (`end`, `interrupt` i `cancel`), więc drugie przejście w trakcie pierwszego zachowuje swój cel, a przejście przerwane przed startem (kółko w tej samej klatce) nie zostawia starego celu. Bez tego przesunięcie nad Neapolem po takim przerwaniu wczytywało Basilicatę. `regionAt` liczy się przy każdym kroku zoomu powyżej ×1,8, póki któryś region jest niewczytany. Dlatego najpierw odsiewa regiony po prostokącie, kończy od razu, gdy wśród nich nie ma niewczytanego regionu, a ląd i odległość liczy na granicach po rzucie zapisanych przy k = 1, bez `geoContains` i bez rzutu na krok. Sardynia i Kalabria wczytują się jak dotąd.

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

## Fokus regionu po kliknięciu (B-131)

D-052 (16 grudnia 2026): kliknięcie regionu z mapą z papieru w kamerze mapy kraju (`SEAMLESS_REGIONS` w `src/main.ts`; dziś Sardynia, Kalabria, Basilicata, Apulia, Kampania i Molise) nie otwiera planszy wjeżdżającej z lewej, tylko robi fokus regionu w tej samej kamerze. Od B-153 (D-058, 17 grudnia 2026) fokus ma każdy region; pozostałe 14 regionów dostaje fokus wektorowy (niżej). Z `?seamless=off` fokusu nie ma w żadnym regionie, a kliknięcie działa jak przed B-131. Kod: `enterFocus`, `leaveFocus`, `exitFocusBack` w `src/main.ts`, `zoom(k, inView, off)` i `focus()` w `src/map/seamless.ts`, reguły `.region-focus` w `src/style.css`.

- **Wejście:** kliknięcie (stuknięcie) w dowolnym miejscu regionu, także w jego prowincję przy dużym przybliżeniu, albo w herb jego stolicy, na komputerze i telefonie. Kamera leci do regionu jak `zoomToFeature`, ale co najmniej do ×4 (`FOCUS_K` = `FADE_K1`, pełne krycie spodu), więc spód wyłania się jak przy płynnym przybliżaniu. Przy ograniczonym ruchu kamera przeskakuje bez animacji. Kadr przy 1440 × 900 i 390 × 844: od ×4,2 (Apulia na telefonie) do ×9 (Molise, górna granica kadru), więc każdy region mieści się w kadrze przy pełnym kryciu. Panel regionu obok mapy; na telefonie karta zwinięta do tytułu regionu. Link do fokusu, przeładowanie i zmiana okna w fokusie dają na telefonie ten sam kadr co kliknięcie (B-151): mapę kraju w fokusie `render` dopasowuje nad kartą w połowie, jak na starcie, a nie nad kartą zwiniętą. Wcześniej strona otwarta z linku liczyła ją nad zwiniętą kartą, więc ta sama ramka regionu wychodziła przy innym przybliżeniu (Kampania ×6,1 zamiast ×7,4, Toskania ×5,0 zamiast ×6,0), a region przy górnej granicy ×9 (Umbria) był w kadrze o jedną piątą większy niż po kliknięciu.
- **Sąsiedzi:** płaskie, przyciemnione sylwetki w ciepłym brązie (`--map-focus-dim`), bez granic prowincji; herby i nazwy ich stolic (w stylu `voxel` także wioski i szlaki) gasną do połowy. Przyciemnienie, nie rozmycie (filtr rozmycia jest w Safari za drogi). Spody z papieru i naklejki sąsiadów są wyłączone (`display: none`, a ich region, cień i herb wracają do mapy kraju) i nie wczytują się w czasie fokusu, więc w kadrze rysuje się jeden spód. Warstwy paszportu i nitki zostają przy swoich kolorach.
- **Region z fokusem:** naklejki mają podpisy z nazwami miejsc jak na mapie z papieru (karteczka z nazwą i drugim wierszem, np. „beside Gavoi”, w km mapy i skali `ui` regionu), więc nie wchodzą na siebie; chowają się, gdy czcionka wychodzi na ekranie mniejsza niż 7 px. Nazwę stolicy niesie wtedy podpis winiety miasta, więc nazwa z mapy kraju się chowa (gdy podpisów nie widać, zostaje). Winiety ruszają się jak w płynnym przybliżaniu (w trakcie gestu stoją, B-087). Kliknięcie naklejki miejsca otwiera od B-137 samą dużą kartę miejsca nad mapą kraju (niżej), a winieta stolicy planszę (D-053).
- **Adres i historia:** adres fokusu regionu z mapą z papieru to adres planszy stolicy, `#explainer/capitals/<miasto>` (fokus wektorowy ma adres regionu, niżej); link i zmiana adresu otwierają fokus zamiast planszy, a adres z miejscem od B-137 fokus z dużą kartą miejsca (niżej). Wejście kliknięciem dodaje jeden wpis w historii (znacznik `fmFocus`), przeniesienie fokusu na sąsiada go podmienia. Plansza stolicy dalej otwiera się przyciskiem „Food capitals” w panelu i winietą stolicy, ale zdejmuje fokus (D-053): sąsiedzi wracają pod planszą, kamera zostaje, a plansza przejmuje wpis fokusu w historii (bez znacznika `fmFocus`, bez `history.back`). „Wstecz” z planszy wraca więc do widoku sprzed fokusu, a po wejściu w fokus z linku wychodzi ze strony jak plansza otwarta z linku.
- **Wyjście:** kliknięcie w morze, Esc, oddalenie poniżej ×2,2 (`FOCUS_OUT_K` = `FADE_K0`; liczy się tylko krok, który oddala, więc gest przerywający lot wejścia, np. przesunięcie albo przybliżenie, fokusu nie zdejmuje) albo inny wybór w panelu lub wyszukiwarce: sąsiedzi wracają, kamera zostaje, a wpis fokusu znika z historii (`history.back`, jak duża karta miejsca w B-077), więc następny „wstecz” nie stoi w miejscu. Po oddaleniu region zostaje wybrany w panelu. „Wstecz” przeglądarki wraca do panelu, zaznaczenia i kadru sprzed fokusu; „dalej” wraca do fokusu. Kliknięcie przygaszonego sąsiada przenosi fokus (do B-153 tylko sąsiada z mapą z papieru).
- **Duża karta miejsca w fokusie (B-137, D-054):** naklejka miejsca albo wiersz listy miejsc w panelu otwiera samą dużą kartę miejsca z planszy (scena, fakty, dania, paszport, przeglądanie ← →, na telefonie gesty palca) nad mapą kraju; fokus, kamera i panel zostają pod spodem. Kartę wydzielono z domknięcia `createFlatBoard` do `createFlatCard` w `src/explainers/capitals/regions/flat/card.ts`; plansza jest jednym gospodarzem karty (nakładka, pauza mapy, wpis `fmCard` na telefonie jak dotąd), fokus drugim (`src/map/focus-card.ts`). Fokus wczytuje kartę leniwie, w tle zaraz po wejściu w fokus: moduł karty, mapę z papieru regionu w wersji planszy (Sardynia i Kalabria mają sceny i znaczniki tylko w `sardegna-board.ts` i `calabria-board.ts`) i tagi z pliku samego miasta (`cities/<miasto>.ts`), bez kawałka wszystkich miast (`cities`, 510 kB); kawałek startowy mapy się nie zmienia. Na telefonie karta leży w `body` na cały ekran (`.fm-card-over` w `flat.css`), nad kartą od dołu i paskiem.
- **Lista miejsc w panelu fokusu:** panel regionu z fokusem ma sekcję „Places on the map” przed daniami: te same miejsca co naklejki (bez winiety stolicy), w kolejności z danych mapy, z pełną nazwą z karty, drugą częścią nazwy i daniami, w wierszach jak lista dań. Pojawia się, gdy spód regionu i dane karty są wczytane, i znika z fokusem (po oddaleniu region zostaje wybrany bez niej). Poza fokusem panel jest jak dotąd.
- **Historia karty:** karta ma własny wpis z własnym adresem `#explainer/capitals/<miasto>/<miejsce>` (znacznik `fmFocusCard`), nad wpisem fokusu. „Wstecz” zamyka kartę i zostawia fokus, następny „wstecz” wychodzi z fokusu; „dalej” otwiera kartę znowu. ✕, Esc, przesunięcie w dół i danie z karty zdejmują wpis karty `history.back()` tylko wtedy, gdy jest na wierzchu, a zdarzenie po nim nie idzie do routera (`fcPop` w `main.ts`), więc nie otwiera fokusu ani planszy od nowa; to samo przy ograniczonym ruchu. Strzałki w karcie podmieniają adres bez nowego wpisu. Póki karta jest otwarta, `syncHash` nie nadpisuje jej adresu (np. po oznaczeniu dania w karcie). Link z miejscem: wpis linku przejmuje adres fokusu, a karta dostaje wpis nad nim (adres miejsca wpisany w fokusie tego regionu staje się od razu wpisem karty); przeładowanie z otwartą kartą otwiera ją znowu na tym samym wpisie. Miejsce bez dużej karty w adresie otwiera planszę jak dotąd, a gdy plansza tego miasta jest otwarta, jej adresy miejsc obsługuje sama plansza. Wpis planszy stolicy ma znacznik `fmBoard` (`showExplainer`), bo pasek kart na telefonie wpisuje do jego adresu bieżące miejsce: taki wpis po przeładowaniu i „dalej” wraca jak dotąd jako plansza na tym miejscu, a wpis dużej karty otwartej na planszy (`fmCard`) jako plansza z kartą (B-080), a nie fokus. Fokus z kartą dają tylko wpis karty z fokusu (`fmFocusCard`) i adres z miejscem bez znaczników (link z zewnątrz, wpisany adres). Gdy kawałek karty fokusu się nie wczyta (sieć), naklejka, lista i link z miejscem otwierają planszę na tym miejscu, jak przed B-137.
- **Wybór regionu z wyszukiwarki i z listy regionów** w panelu startowym (B-137) robi fokus jak kliknięcie na mapie (lot kamery, sąsiedzi, wpis w historii; z widoku listy wyszukiwarka najpierw przełącza na mapę), od B-153 w każdym regionie. Danie, prowincja i miejsce z wyszukiwarki działają jak dotąd. Przycisk „← region” w karcie dania i prowincji robi od B-152 to samo co wybór regionu z listy: fokus z nowym wpisem w historii, więc „wstecz” wraca do dania (karta dania otwarta w fokusie tego regionu nie ma własnego wpisu, więc fokus tylko wraca do kadru i panelu regionu); z widoku listy na komputerze najpierw mapa.
- **Wpis planszy zostaje planszą (B-158, D-065).** Plansza otwarta z fokusu przejmuje wpis fokusu, więc ma jego adres (`#explainer/capitals/<miasto>`), ale znacznik `fmBoard`. Router zamieniał każdy powrót na ten adres w fokus, więc wybór innego regionu w wyszukiwarce przy otwartej planszy (np. Kampania → plansza Neapolu → Toskania) i „wstecz” dawały fokus Kampanii zamiast planszy; na telefonie tak samo danie z planszy i „wstecz”. Teraz „wstecz” i „dalej” na wpis ze znacznikiem `fmBoard` otwierają planszę, jak wpis planszy z miejscem (B-137), w każdym trybie ruchu (`route` w `main.ts`). Bez zmian: link, wpisany adres i przeładowanie (start strony czyści stan wpisu) dają fokus, a „wstecz” z planszy wraca do widoku sprzed fokusu. Fokus wektorowy (Lacjum, plansza Rzymu) tego błędu nie miał, bo jego adres to `#region/<kod>`. Danie z wyszukiwarki otwiera się na komputerze w panelu obok planszy bez nowego wpisu, a na telefonie wyszukiwarka pod planszą jest nieaktywna. Ten sam region z wyszukiwarki (Kampania przy planszy Neapolu) robi fokus na wpisie planszy, bo adres jest ten sam, więc „wstecz” wraca do widoku sprzed fokusu, a „dalej” (wpis zostaje ze znacznikiem `fmBoard`) otwiera planszę, nie fokus.
- **Wybrany region z mapą z papieru poza fokusem (B-149)** jest jasny jak wybrany region wektorowy (`.seamless-tint.selected`, ten sam kolor co najechanie w B-147), także przy pełnym kryciu spodu, np. z otwartą kartą dania. W fokusie spód zostaje bez rozjaśnienia, bo wybór widać po przyciemnionych sąsiadach. Przerysowanie mapy (start z adresem, zmiana okna) nie gubi już zaznaczenia regionu.

Sprawdzone w Chrome (komputer 1440 × 900 i telefon 390 × 844 z dotykiem, Playwright, serwer `vite`): wejście w Sardynię i Kampanię, Kampania → Basilicata → Kampania → Lacjum (plansza Rzymu, „wstecz” wraca do mapy), Esc, morze, „wstecz” i „dalej”, oddalenie kółkiem, link i przeładowanie, `?seamless=off`, danie z panelu i „wstecz”, zmiana okna, naklejka i dwa razy „wstecz”, ograniczony ruch, warstwa paszportu; konsola bez błędów. Przesuwanie w fokusie Kampanii (×7,4, komputer, trzy przebiegi): Chrome 59–60 klatek/s (bez fokusu w tym samym kadrze, z trzema spodami: 52–55), WebKit 35–42 (bez fokusu 26–29). Prawdziwego iPhone'a nie sprawdzano.

### Fokus wektorowy (B-153, D-058)

Regiony bez mapy z papieru w kamerze mapy kraju (dziś Piemont, Dolina Aosty, Lombardia, Trydent, Wenecja Euganejska, Friuli, Liguria, Emilia-Romania, Toskania, Umbria, Marche, Lacjum, Abruzja i Sycylia) mają ten sam fokus bez spodu z papieru. Kod rozróżnia oba rodzaje jednym warunkiem, `paper(code)` w `src/main.ts`: region z mapą z papieru w `SEAMLESS_REGIONS` i planszą stolicy. Mapy z papieru z B-104–B-106 podmienią więc spód w swoich regionach same, gdy region trafi do `SEAMLESS_REGIONS` (a jego duża karta miejsca do `CARD_DATA` w `src/map/focus-card.ts`); kodu fokusu wektorowego się przy tym nie zmienia.

- **Kamera, sąsiedzi i wyjście** jak wyżej: kadr regionu co najmniej ×4 (Sycylia ×4,0, Toskania ×4,9, Marche ×8,6 na komputerze), sąsiedzi przyciemnieni bez granic prowincji (także sąsiedzi z mapą z papieru, wtedy bez spodu), wyjście morzem, Esc, oddaleniem poniżej ×2,2 i „wstecz”. Kliknięcie sąsiada przenosi fokus między regionami obu rodzajów (Lacjum → Kampania → Lacjum) bez nowego wpisu w historii.
- **Co widać w regionie:** region jasny (`.region.selected`) z obrysem w kolorze akcentu, przerywane granice jego prowincji jako rysunek (osobna ścieżka `.prov-focus`, bo pozostałe granice prowincji w fokusie znikają), herb i nazwa stolicy, od B-157 miasta i pieczątki dań (niżej), znaczniki warstw i pinezka otwartego dania jak na mapie kraju. Nic ciężkiego się nie wczytuje; w tle idą tylko plik miasta stolicy dla listy miejsc (niżej) i lista miast (2,8 kB).
- **Miasta i pieczątki dań (B-157, D-061):** w warstwie Capitals region w fokusie ma kropki i nazwy miast oraz pieczątki swoich dań. Miasta to punkty z `scripts/flat-map/osm-places.json` (OpenStreetMap, ten sam plik, z którego biorą miasta mapy z papieru), leżące w regionie, bez stolicy (ma herb albo kropkę); plik wczytuje się leniwie przy pierwszym fokusie wektorowym (kawałek `osm-places`, 2,8 kB, gzip 1,5 kB). Lista jest nierówna: Toskania ma 9 miast, Lombardia 10, Marche 2 (Pesaro, Ascoli Piceno), Sycylia 1 (Mesyna), Dolina Aosty żadnego. Nazwa stoi z prawej kropki, a gdy tam wchodzi na pieczątkę, herb, nazwę stolicy albo inną nazwę, z lewej; inaczej się chowa (kropka zostaje, większe miasta mają pierwszeństwo). Pieczątki to dania regionu z włączonych kategorii (filtry), ta sama pieczątka co na mapie napojów (`.marker`, 26 px, ikona dania), postawione tak samo (`placeDrinks` w `src/wine/place.ts`): w `coords`, w środku prowincji, a bez prowincji w punkcie regionu; pieczątki bliżej niż dwie komórki siatki w kadrze fokusu stoją w siatce. Grupa, która wchodzi na herb stolicy, wisi pod nim (dania z prowincji MI pod Milano), a pieczątki, które w kadrze fokusu dalej na siebie albo na herb wchodzą (sąsiednie siatki), rozsuwają się parami jak miejsca otwartej okolicy w warstwie Places. Miejsca liczą się raz na region, filtry i rozmiar okna, więc wybór dania (na telefonie karta od dołu idzie do połowy) ich nie przestawia. Pieczątka (kliknięcie, stuknięcie, Enter) otwiera danie jak wiersz panelu: fokus zostaje, pieczątka dania jest większa, a „wstecz” działa jak po daniu z panelu. W innych warstwach, w regionach z mapą z papieru i z `?seamless=off` nie ma ani miast, ani pieczątek. Kod: `drawFocusMarks` w `src/main.ts`.
- **Panel:** dania regionu jak dotąd, a gdy stolica ma planszę, przed nimi „Places on the board”: miejsca z planszy (tagi z chipem, jak lista „On the board” obok planszy) z pliku samego miasta (`src/map/focus-places.ts`, wczytywany leniwie). Wiersz otwiera planszę na tym miejscu (`#explainer/capitals/<miasto>/<miejsce>`), bo duża karta miejsca (`createFlatCard`) potrzebuje mapy z papieru z miejscami. Region bez planszy stolicy (Dolina Aosty, Trydent, Friuli, Marche) ma same dania, bez listy miejsc i bez przycisku „Food capitals”.
- **Plansza** otwiera się herbem stolicy regionu z fokusem (w fokusie podpis herbu to „open the city”) i przyciskiem „Food capitals” w panelu, i zdejmuje fokus jak w D-053: przejmuje wpis fokusu, „wstecz” wraca do mapy bez fokusu. Sycylia ma za herbem planszę Palermo (mapa 2D z pikseli). Kropka stolicy regionu bez planszy w fokusie tylko kadruje region znowu.
- **Adres:** `#region/<kod ISTAT>` (np. `#region/09` Toskania, `#region/11` Marche), bo adres planszy stolicy dalej otwiera planszę: linki do plansz, `scripts/bench-boards.mjs` i `docs/ux-handoff/shoot.mjs` działają jak dotąd. Link, przeładowanie i „dalej” na ten adres dają fokus; `#region/<kod>` regionu z mapą z papieru otwiera jego fokus pod adresem planszy stolicy, a z `?seamless=off` region jest tylko wybrany.
- **Telefon:** stuknięcie regionu albo herbu robi fokus z kartą zwiniętą do tytułu regionu, jak w regionach z mapą z papieru, zamiast planszy (stolica z planszą) albo karty regionu od dołu (B-147). Planszę otwiera herb stolicy w fokusie albo „Food capitals” w karcie.

Sprawdzone (Playwright, serwer `vite`) w Chrome i WebKit, komputer 1440 × 900 i telefon 390 × 844 z dotykiem, z ograniczonym ruchem i bez: kliknięcie Toskanii, Lacjum, Sycylii, Marche i Doliny Aosty, Toskania → Umbria, Lacjum → Kampania → Lacjum, herb → plansza → „wstecz” i „dalej”, wiersz listy miejsc → plansza na miejscu, Esc, morze, oddalenie kółkiem, wyszukiwarka i lista regionów, „← region” z karty dania i „wstecz” do dania, link `#region/09` i przeładowanie, `?seamless=off`, a w regionach z mapą z papieru te same przebiegi co w B-131 i B-137 z wynikiem jak na `main` (poza Lacjum, które zamiast planszy Rzymu robi teraz fokus); konsola bez błędów. Przesuwanie w fokusie (komputer, trzy przebiegi): Toskania i Sycylia Chrome 60 klatek/s, WebKit 59–62 (bez fokusu w tym samym kadrze tak samo, bo nie ma spodów); Lacjum w WebKit 58–60, a bez fokusu w tym samym kadrze, z dwoma spodami sąsiadów, 36–45. Kawałek startowy rośnie o ok. 1 kB; lista miejsc wczytuje w tle moduł `focus-places` (2,9 kB) i plik miasta (23–49 kB, gzip 9–20 kB).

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

Safari na iPhonie kładło ziarno `.fm-grain` (jasny szum z `mix-blend-mode: multiply`) bez mnożenia, jako jasną zasłonę na mapę i naklejki; z `?nograin` zasłony nie było, emulacja WebKit na Macu błędu nie pokazuje (D-055). Szum z `grainUrl()` w `regions/flat/index.ts` jest teraz ciemny i półprzezroczysty, a warstwa ma zwykłe mieszanie, z tym samym kryciem co dawniej (0,5 na mapie, 0,35 w dużej karcie). Krycie piksela 1 − 0,9·v/255 to dawne przyciemnienie kanału niebieskiego, brązowy kolor piksela zostawia czerwonemu i zielonemu słabsze przyciemnienie, jak przy mnożeniu. Wygląd prawie bez zmian: w emulacji WebKit (Cagliari, `?seamless=off`, iPhone 13 i 1440 × 900, ten sam szum przed i po) średnia różnica kanałów 1,7–1,9 z 255 na mapie i 0,6 w karcie, żaden piksel o więcej niż 16; niebieski bez zmian, na morzu czerwony jaśniejszy o ok. 5, na lądzie ciemniejszy o ok. 1. Nocna zasłona `.fm-veil` dalej używa `multiply`.

Niesprawdzone: prawdziwy iPhone (sprawdza właściciel przed merge'em).
