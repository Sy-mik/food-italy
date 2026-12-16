# Flavours of Italy: zrzuty ekranu i opis UX (przekazanie do przeglądu designu)

*5 grudnia 2026. Zrzuty z wersji produkcyjnej https://sy-mik.github.io/food-italy/ (gałąź `main`), Chrome bez okna, czysty profil (bez postępów i monet).*
*Desktop 1440×900, telefon 390×844 @2x. Pliki są w `screens/`: prefiks `d` to desktop, `m` to telefon.*

Kontekst dla agenta: interfejs i treści są po angielsku, dokumentacja projektu po polsku. Zasady stylu są w `docs/STYL.md`, a tokeny w `src/tokens.css`. Kierunek wizualny „Vintage ricettario” (stara włoska książka kucharska i plakat ENIT z lat 50.) jest **wybrany**. Przegląd ma go dopracować, a nie zastąpić. W przyszłości ma dojść drugi motyw „4X / plansza strategiczna”, więc wartości powinny trafiać do tokenów.

---

## 1. Czym jest aplikacja

Interaktywna mapa kulinarna Włoch: 200 dań w 20 regionach (po 10 na region). Użytkownik:

- przegląda dania na **mapie** (region → prowincja → wioska) albo na **liście**,
- otwiera **kartę dania**: ilustracja, scena 8-bit, opis, profil smaku, „gdzie zjeść”, źródła,
- zaznacza **„Tried it” / „Want to try”**, zbiera **pieczątki w paszporcie** (20 regionów) i **monety** za odkrywanie,
- idzie **„nitkami”** (*Threads*), czyli krótkimi szlakami dań, np. „Ragù, two ways”,
- otwiera **8 interaktywnych diagramów** (objaśnień): sezony i sagry, anatomia rzymskich past, rodziny dań, kształty makaronu, dojrzewanie, granice smaku, plansze stolic (izometryczne miasta w pikselach), dziwne pizze (bonus za monety).

Statyczna strona, bez kont. Postęp jest zapisywany w localStorage.

## 2. Mapa ekranów

| # | Ekran | Zrzuty |
|---|---|---|
| 1 | Start: widok listy (domyślny) + panel „Benvenuti” | `d01`, `m01` |
| 2 | Start: widok mapy (stolice regionów) | `d02`, `d03` (dymek), `m02`–`m04` (bottom sheet w 3 pozycjach) |
| 3 | Region (zoom na mapie + lista dań w panelu) | `d04`, `d04b`, `m04b` |
| 4 | Karta dania | `d05-*` (5 ekranów przewijania), `d06`, `m05`, `m05b` |
| 5 | Wyszukiwarka | `d07`, `m07` |
| 6 | Filtry kategorii | `d08`, `m06` (na telefonie razem z listą diagramów) |
| 7 | Menu w nagłówku: Diagrams, 8-bit, monety | `d10`, `d11`, `d12` |
| 8 | Objaśnienia (pełnoekranowe nakładki) | `d20-explainer-*`, `m08`–`m10` |

## 3. Układ i nawigacja

### Desktop
- **Nagłówek** (stały): logo „Flavours of Italy” + podtytuł, wyszukiwarka, potem pięć przycisków: `Passport 0/20` (bordowy, wyróżniony), monety (`● 0`), `Diagrams 8 ▾`, `8-bit 200 ▾` (font pikselowy), `☰ Filters`.
- **Dwie kolumny:** po lewej obszar roboczy (mapa albo lista, ok. 72% szerokości), po prawej panel (ok. 400 px), który zmienia treść: start → region → prowincja → danie.
- Przełącznik **Map | List** jest w lewym górnym rogu obszaru roboczego. W liście obok są „Group: Region / Category / Your list” i „Jump to…”.
- Plakietka u dołu mapy podpowiada poziom: „Regional capitals · click a city or a region” (od B-147 ten sam napis po przybliżeniu; wcześniej „Provinces · click one for its dishes”).
- Nawigacja wstecz: czerwony link „← All of Italy” / „← Emilia-Romagna” na górze panelu, ⌂ na mapie, Esc.

### Telefon (≤ 800 px)
- Nagłówek: logo, ikona lupy, `☰ Filters`. **Paszport, monety, Diagrams i 8-bit znikają z nagłówka.** Diagramy są w szufladzie Filters, a paszport jest w panelu startowym.
- Mapa na cały ekran, a panel to **bottom sheet** z trzema pozycjami (pasek 108 px / połowa / pełny).
- Lista jest domyślnym widokiem także na telefonie (`m01`), więc mapy na starcie w ogóle nie widać.

### Adresy URL
`#dish/<id>`, `#dish/<id>/vs/<id>` (porównanie smaku), `#explainer/<id>[/<param>]`, np. `#explainer/capitals/milano`. Region i widok mapy nie mają adresu.

## 4. Ekrany po kolei

**Start / lista (`d01`)** Siatka 3 kolumny × N, pogrupowana po regionach. Każda pozycja to okrągła pieczątka z ilustracją (pierścień w kolorze kategorii), nazwa włoska (Bodoni), tłumaczenie, „kategoria · miejsce”, opcjonalna plakietka DOP/IGP/STG. Panel po prawej: powitanie, licznik „0 of 200 dishes tried” z paskiem, przycisk paszportu, 3 karty „Threads to follow”, siatka 20 regionów z liczbą dań.

**Start / mapa (`d02`, `d03`)** Ciemne morze z rytowanymi falami, ląd w 4 kremowych odcieniach, etykiety regionów kursywą. Na mapie stolice regionów: miasta z planszą (Milano, Torino, Bologna, Firenze, Napoli) mają herb i czerwony napis, pozostałe tylko kropkę. Po najechaniu pojawia się ciemny dymek, np. „Firenze · open the city”. Na mapie krajowej nie ma ikon dań (świadoma decyzja, patrz pamięć projektu „Capitals, not pins”).

**Region (`d04`, `m04b`)** Zoom na region, granice prowincji linią przerywaną, przerywane „szlaki” z miasta do wiosek, z których pochodzą produkty, i małe izometryczne klocki wiosek (np. Mantova). Panel: „← All of Italy”, nazwa, „10 dishes”, postęp, „Stamps in your passport”, karta „Food capital: Bologna”, lista 10 dań.

**Karta dania (`d05-*`, `d06`, `m05`)** Od góry: scena 8-bit z przyciskiem akcji (CUT, TWIRL, POUND) i ukrytą monetą → plakietka nitki („THREAD Ragù, two ways 0/5”) → pieczątka 112 px + nazwa 34 px + tłumaczenie → chip kategorii → `Tried it` / `Want to try` → „Emilia-Romagna: 0 of 10 tried” → `Passport` → opis → **stos kart objaśnień** (Family, Pasta shape, Taste border, Food capital… bywa 4–5 kart) → „Taste profile” (wykres sześciokątny + „Heat”, „Similar taste”, „Compare with…”) → Region / From → „Where to eat it” (karty lokali z plakietkami przewodników i linkami) → „Keep exploring” (nitka + 3 sugestie z opisem relacji) → Sources. Na telefonie nazwa stoi **przed** sceną 8-bit, na desktopie **po** niej.

**Wyszukiwarka (`d07`, `m07`)** Combobox z rozwijaną listą, wyniki na ciemnym tle z pieczątką, podświetlonym fragmentem i „kategoria · region”.

**Filtry (`d08`, `m06`)** 10 chipów kategorii w kolorach kategorii z ikoną. Na telefonie siatka 2 kolumny, pod nią „Interactive diagrams” jako duże karty.

**Menu w nagłówku (`d10`–`d12`)** Diagrams: lista 8 pozycji kursywą z glifem. 8-bit: megamenu 3 kolumn z 200 daniami pogrupowanymi po czasowniku sceny (ROLL, TWIRL, SLICE, FRY, STACK, TOSS, POUND). Monety: portfel z monetami na kategorię („0 · found 0/49”) i lista nitek.

**Objaśnienia (`d20-*`, `m08`–`m10`)** Każde to osobna mini-aplikacja:
- *Seasons* (`d20-…-seasons`, `m09`): pasek 12 miesięcy z kropkami, mapa z pinezkami (w sezonie / sagry / święta), lista po prawej, „Play the year”.
- *Roman pastas*: rozłożony „wybuchowy” rysunek warstw, łańcuch cacio e pepe → gricia → carbonara / amatriciana, lista części i metoda.
- *Dish families*: oś czasu 1700–2000, węzły i krawędzie trzech typów (udokumentowane / opowiadane / pokrewne), legenda pewności.
- *Pasta shapes*: „plansza okazów” w sekcjach (Strands, Ribbons, Tubes…), filtr sosów, przełącznik „Specimen plate | Map of origins”, karta szczegółu po prawej.
- *Aging*: duży rysunek sera, suwak osi czasu z progami DOP, profil smaku zmieniający się z wiekiem, plakietki „Spec / Estimate / Official sheet”.
- *Taste borders*: mapa stref (masło / smalec / oliwa) z rozmyciem i kreskowaniem, legenda z liczbą prowincji, „What this map stands on” ze źródłami.
- *Food capitals* (`d20-…-capitals-*`, `m08`): izometryczne miasto w pikselach (three.js) z działkami-satelitami, etykiety pikselowym fontem, mini-mapka regionu, kompas, przyciski ZOOM IN / ROTATE / NIGHT / REPLAY. **Jedyne objaśnienie, które zostawia nagłówek aplikacji i prawy panel** (wjeżdża w miejsce mapy).
- *Strange pizzas*: menu pizzerii „del Turista Confuso”, duża ilustracja pizzy, mierniki „Tourist shock / Italian shrug”, scenka 8-bit z dialogiem.
- *Passport* (`d20-…-passport`, `m10`): ciemnobrązowe tło, bordowa okładka paszportu, OPEN, strzałki stron, zakładki regionów.

## 5. System wizualny w skrócie

- Papier `#f6ead2` / `#fbf4e4`, atrament `#2a1c12`, akcent `#b8321f`, morze `#2f6f86`. 10 kolorów kategorii.
- Bodoni Moda (nazwy, nagłówki, kursywa w tytułach), Libre Franklin (UI), plus **trzeci krój pikselowy** (8-bit, plansze stolic, paszport, plakietki „About”).
- Twarde cienie offsetowe bez rozmycia (`3px 3px 0`), kontury 1,5–2 px, promień 4 px.
- Trzy języki graficzne naraz: płaskie ilustracje „plakat lat 50.” (pieczątki dań), grafika 8-bit (sceny, paszport, miasta izometryczne), rycina/infografika (diagramy).

## 6. Obserwacje UX: problemy i pytania do przeglądu

Kolejność mniej więcej od najważniejszych. Tam, gdzie to błąd, a nie kwestia gustu, jest to zaznaczone.

### Hierarchia i pierwsze wrażenie
1. **Start na liście, nie na mapie.** Produkt nazywa się mapą („Regional dishes on the map”), a pierwszy ekran to gęsta siatka 200 pozycji, na telefonie także (`d01`, `m01`). Mapa jest o jedno kliknięcie dalej.
2. **Nagłówek ma 5 równorzędnych przycisków** (Passport, monety, Diagrams, 8-bit, Filters) o różnych stylach: bordowy wypełniony, ikona z liczbą, zwykły, pikselowy font, zwykły z ikoną. Nie wiadomo, co jest główne. Do tego „8-bit 200” nie mówi nowej osobie, co to jest.
3. **Panel startowy powtarza nagłówek i listę:** paszport jest i w nagłówku, i w panelu, nitki i w panelu, i w menu monet, a regiony i w panelu, i w „Jump to…”.
4. **Pusta przestrzeń w widoku mapy na desktopie** (`d02`): Włochy zajmują środkową część obszaru, a po bokach są duże połacie morza.

### Karta dania
5. **Bardzo długa karta** (5 ekranów na desktopie, `d05-*`), w której ważne elementy schodzą w dół. Scena 8-bit stoi na desktopie nad nazwą dania, więc pierwsze, co widać, to pikselowa animacja, a nie nazwa.
6. **Stos kart objaśnień** (Family, Pasta shape, Taste border, Food capital, What's in it…): 3–5 identycznie wyglądających dużych kart z czerwonym kółkiem jedna pod drugą. Wizualnie dominują nad opisem dania.
7. **Trzy „systemy postępu” na jednej karcie:** Tried it / Want to try, licznik regionu, przycisk Passport, plakietka nitki 0/5, moneta w scenie 8-bit, a niżej jeszcze „Keep exploring” z kropkami monet. Mechanik jest więcej, niż użytkownik zdąży zrozumieć.
8. Otwarcie karty z linku albo wyszukiwarki **nie przewija listy ani nie przesuwa mapy** do dania. Lista po lewej zostaje na Piemoncie (`d05-dish-card-top`), a na telefonie mapa zostaje na poprzednim regionie (`m05`: karta Pesto z Ligurii, mapa pokazuje Sycylię). Brak związku między kartą a tym, co widać obok.

### Spójność objaśnień
9. **Każde objaśnienie ma inny „chrom”:** przycisk zamknięcia raz jest jasną pigułką „← Back to the map” (paszport), raz ciemnym „✕ Back to the map”, raz samym ✕ (telefon). Raz ma pomarańczową obwódkę fokusu, raz nie. Szerokość kontenera też się różni (Strange pizzas jest wyśrodkowane i węższe), a nagłówek bywa na papierze albo na ciemnym brązie.
10. **Plansza stolic działa inaczej niż reszta:** zostawia nagłówek i panel aplikacji, a pozostałe zakrywają cały ekran. W panelu jest wtedy jednocześnie „← All of Italy” i „✕ Back to the map”, więc są dwie drogi wyjścia o różnych nazwach.
11. **Mieszanie trzech języków graficznych** (plakat, 8-bit, rycina) bez jasnej reguły, kiedy który. Na przykład paszport ma pikselową mapę, a pozostałe mapy są wektorowe.

### Błędy układu (do naprawy niezależnie od redesignu)
12. **Szuflada Filters na desktopie wychodzi poza prawą krawędź ekranu** (`d08`): widać tylko 5 z 10 kategorii, a napisy są ucięte.
13. **Popover monet jest ucięty u dołu** (`d12`): druga nitka urywa się, trzeciej nie widać, a pod spodem prześwituje panel.
14. **Telefon, Filters** (`m06`): opisy diagramów wychodzą poza karty („…cacio e pepe and ama”, „…which sau”), a na dole prześwituje lista spod szuflady.
15. **Telefon, mapa** (`m02`): etykieta „Torino” jest ucięta przy lewej krawędzi, a mapa nie jest wyśrodkowana pionowo nad sheetem.
16. **Telefon, paszport** (`m10`): okładka jest szersza niż ekran i ucięta po bokach, a zakładki regionów są przycięte bez sygnału, że można je przewijać.
17. **Telefon, plansza stolic** (`m08`): etykiety działek są ucięte na krawędziach („ina”, „nza”, „Ber”), a zakładki miast przewijają się poziomo bez wskazówki.
18. **Skróty prowincji są niespójne:** na liście raz „Asti, Cuneo”, a raz „AT, CN” / „TO” / „AO”, zależnie od tego, czy granice prowincji zdążyły się wczytać (`d01` i `d05` porównane).
19. **Zmiana adresu na inne objaśnienie przy już otwartym objaśnieniu nic nie robi:** zostaje poprzednie, bo nowe otwiera się tylko po przeładowaniu.

### Drobniejsze
20. Typografia nagłówków objaśnień jest bardzo różna: Bodoni kursywa 40 px, Bodoni prosty 60 px, pikselowy 12 px „BONUS BOARD”, kapitaliki „FLAVOURS OF ITALY”. STYL.md zakazuje kapitalików z rozstrzeleniem, a paszport i plansze ich używają.
21. Wyróżnienie aktywnego regionu na mapie jest słabe: jaśniejszy krem na kremie (`d04`).
22. Na mapie regionu linie szlaków przecinają cały region i sąsiednie, przez co robi się szum (`d04`).
23. Na telefonie nie ma bezpośredniego dostępu do paszportu ani monet z poziomu mapy: są tylko w panelu startowym.

## 7. Co warto zachować (mocne strony)

- Spójna paleta „papier + atrament + morze” i twarde cienie: aplikacja ma charakter.
- Pieczątki dań z ilustracjami w pierścieniu koloru kategorii są czytelne nawet przy 40 px.
- Objaśnienia (zwłaszcza Pasta shapes, Aging, Taste borders, Families) są jakościowo bardzo mocne i rzetelne: oznaczenia pewności, źródła.
- Plansze stolic i sceny 8-bit dają frajdę i są wyróżnikiem.
- Wzorzec „lista po lewej, szczegół po prawej” i bottom sheet na telefonie działają.

## 8. Pytania otwarte dla projektanta

1. Co ma być ekranem startowym: mapa, lista, czy „co jest teraz w sezonie” (plan, `docs/PLAN-ROZWOJU.md` §17)?
2. Jak uporządkować mechaniki postępu (tried / paszport / monety / nitki) w jeden zrozumiały system i gdzie ma żyć jego wejście w nagłówku?
3. Jedna wspólna „rama” dla wszystkich objaśnień (nagłówek, zamknięcie, szerokość, tło) czy świadomie różne?
4. Jak skrócić kartę dania: zakładki, zwijane sekcje, „więcej” dla objaśnień?
5. Reguła użycia trzech języków graficznych (plakat / 8-bit / rycina).

## 9. Jak odtworzyć zrzuty

Skrypt Playwright (`playwright-core`, kanał `chrome`) jest w repozytorium w `docs/ux-handoff/shoot.mjs`. Uruchomienie: `node docs/ux-handoff/shoot.mjs`. Uwaga: przed każdym objaśnieniem trzeba przeładować stronę (`about:blank` → URL), patrz punkt 19.
