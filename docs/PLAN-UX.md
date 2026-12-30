# Plan UX: porządki po przeglądzie (do realizacji w Claude Code)

> **Zamknięty 13 grudnia 2026** (zakończony, bez planu następcy): kroki 0–7 zrobione 5–6 grudnia 2026. Jedyna otwarta sprawa zostaje zapisana niżej w kroku 6: na telefonie krążki „This month” na północy trochę na siebie zachodzą.

*5 grudnia 2026 · Szymon. Źródła: `docs/ux-handoff/README.md` (zrzuty i opis problemów), `docs/ux-handoff/REVIEW-UX.md` (przegląd i kierunek). Ten plik jest listą zadań. Odhaczaj kroki i dopisuj „Stan” pod sekcją, tak jak w `PLAN-ROZWOJU.md`.*

## Decyzje, na których stoi plan

1. **Gamifikacja: zostaje „Eat”, znika „Explore”** (Szymon, 5 grudnia 2026).
   - Zostają: „Tried it / Want to try” (`src/progress.ts`), postęp regionu, paszport z pieczątkami, odznakami i szlakami (`src/passport/`), toasty NEW STAMP / BADGE / TRAIL DONE.
   - Znikają: monety (kopanie w scenach), złote monety, sakiewka w nagłówku, kłódka i ceny planszy.
   - Strange pizzas stają się zwykłą, darmową planszą. Nitki zostają jako kuratorowane szlaki dań, bez nagrody. Sceny 8-bit zostają jako frajda.
   - To wycofuje `PLAN-ROZWOJU.md` §11 i nagrodę z §12.
2. **Kierunek „Vintage ricettario” zostaje.** Nowe wartości trafiają do `src/tokens.css`, zgodnie z `docs/STYL.md`.
3. **Mapa kraju bez pinezek dań** („Capitals, not pins”) zostaje widokiem domyślnym.
4. **Plansze miast: bez informacji turystycznej i bez dolnego panelu** (decyzja z 4 grudnia).
5. **Reguła trzech języków graficznych:**
   - plakat/ricettario: wszystko, co się czyta i czym się nawiguje;
   - rycina/infografika: wiedza (diagramy, warstwy z danymi);
   - 8-bit: zabawa (sceny, paszport, plansze stolic, Strange pizzas).
   Krój pikselowy nie pojawia się w nawigacji ani w tekście ciągłym.

## Zasady pracy

- Jeden krok to jeden commit. Kroki w kolejności, bo późniejsze zakładają wcześniejsze.
- Po każdym kroku `npm run build` (zawiera `check`, `check:icons`, `tsc`).
- Sprawdzenie wzrokowe: `node docs/ux-handoff/shoot.mjs`, potem porównanie z zrzutami z `docs/ux-handoff/screens/` (desktop 1440×900, telefon 390×844). Przy krokach z interfejsem dołącz nowe zrzuty do `docs/ux-handoff/screens/after/`.
- UI i treści po angielsku, komentarze w kodzie i dokumentacja po polsku.
- Kryteria „Gotowe” poniżej są do sprawdzenia, a nie ozdobą.

---

> 30 grudnia 2026: dolny pasek telefonu to teraz Map · Dishes · My trip · More; paszport jest w More (`docs/PLAN-PLANER.md`, „My trip”).

## Krok 0. Wycięcie monet (zrobić najpierw, bo upraszcza wszystko dalej)

**Usunąć pliki:** `src/coins.ts`, `src/coins-ui.ts`, `src/coins.css`, `src/posts.ts`, `src/posts-data.ts`, `src/explainers/lock.ts`.

**Zmienić:**
- `src/pixel/index.ts`: usunąć `coinHtml`, licznik akcji, `mine()`, napis „+1 … coin” (`.pixel-coin`, `.pixel-coin-pop`, style w `pixel.css`). Przycisk akcji i REPLAY zostają.
- `src/explainers/index.ts`: usunąć `isUnlocked`, `postById`, `mountLock` i gałąź kłódki (ok. linii 113). `ctx.free` przestaje być potrzebne.
- `src/explainers/menu.ts`: podpis Strange pizzas bez „unlock with coins”, np. „A confused tourist’s pizza menu”.
- `src/explainers/capitals/index.ts`: `gold: isMined(...)` zastąpić stanem „tried” z `progress.ts` (spróbowane danie = złota tabliczka) albo usunąć wyróżnienie.
- `src/threads.ts`: postęp nitki liczyć z „tried” albo z „odwiedzone w tej sesji”. **Rekomendacja: z „tried”**, bo jest trwałe i uczciwe. Usunąć jokery, „THREAD DONE · +1 golden coin” i podpowiedź „Play the 8-bit scene to dig it up”. „Next on the thread” prowadzi do następnego niespróbowanego dania.
- `src/panel.ts`: usunąć `isMined`, `coinMenuHtml`, kropki monet w „Keep exploring” (`.next-coin`). W `nextPicks` pierwszeństwo mają dania niespróbowane zamiast niewykopanych. Tekst w „Threads to follow” bez monet, np. „Short trails of dishes that belong together.”
- `src/main.ts`: usunąć `initCoinsUi`, `onCoinsChange` (linie 22–24, 510). `refreshThreadBoxes` podpiąć pod `onProgressChange`.
- `scripts/check-data.ts`: usunąć sprawdzanie `POSTS` i cen.
- Klucz `flavours-of-italy:coins:v1` w localStorage zostawić w spokoju (nie czyścimy danych użytkownika, po prostu przestajemy go czytać).

**Gotowe, gdy:** `grep -rn "coin\|isMined\|posts-data\|jokers" src scripts` nie zwraca nic poza treścią merytoryczną (seasons, pasta-atlas); Strange pizzas otwiera się z menu bez kłódki; scena 8-bit działa bez monety; nitki pokazują postęp z „tried”; build przechodzi.

**Dokumentacja:** w `PLAN-ROZWOJU.md` nad §11 dopisać „Wycofane 5 grudnia 2026, patrz `docs/PLAN-UX.md`”, a w §12 skreślić nagrodę.

**Stan (5 grudnia 2026): zrobione.** Jedna zmiana względem planu (decyzja Szymona: nitki zostają jako odkrywanie w aplikacji, osobno od paszportu): postęp nitek liczy się nie z „tried”, a z **odwiedzonych dań**, czyli kart otwartych choć raz.
- Nowy `src/visited.ts`: klucz `flavours-of-italy:visited:v1`. Przy pierwszym starcie zapis zaczyna się od wykopanych pieniążków ze starego klucza (te dania były otwarte, więc postęp nitek się nie cofa). Starego klucza nie kasujemy.
- Kartę oznacza `renderPanel` (gałąź `dish`). „Next on the thread” i „Keep exploring” wolą dania jeszcze nieotwarte. Po przejściu całej nitki pojawia się napis „You have followed the whole thread.”, bez nagrody.
- Style nitek i „Keep exploring” przeniesione z `coins.css` do `src/threads.css`. Kropki nie są już złotymi monetami: przerywane, a po otwarciu dania pełne w kolorze kategorii.
- Plansza stolic: złota tabliczka = danie oznaczone „Tried it”.
- `ExplainerContext` bez `free` i `onDish` (używała ich tylko kłódka).

---

## Krok 1. Błędy z przeglądu (README §6, punkty 8 i 12–19)

| # | Problem | Gdzie zacząć |
|---|---|---|
| 8 | Karta otwarta z linku/wyszukiwarki nie przesuwa mapy, gdy mapa jest już przybliżona na innym regionie; lista nie przewija się do dania | `openDish` w `src/main.ts`: warunek `state.k < PROVINCE_K` pomija zoom. Zoomować, gdy region dania ≠ widoczny region. W widoku listy przewinąć do pozycji (`listview.ts`) |
| 12 | Szuflada Filters na desktopie wychodzi za prawą krawędź (`d08`) | `.filters-panel` w `style.css` (zakotwiczenie do prawej). Krok 3 i tak przenosi Filters, ale napraw teraz |
| 13 | Popover monet ucięty (`d12`) | Znika w kroku 0 |
| 14 | Telefon, Filters: opisy diagramów wychodzą poza karty, prześwituje lista (`m06`) | `.diagrams` w szufladzie: `min-width: 0`, zawijanie tekstu, tło na całą wysokość |
| 15 | Telefon, mapa: ucięte „Torino”, mapa nie wyśrodkowana nad sheetem (`m02`) | dopasowanie widoku w `main.ts` z uwzględnieniem wysokości sheetu i marginesu na etykiety |
| 16 | Telefon, paszport szerszy niż ekran, zakładki bez sygnału przewijania (`m10`) | `src/passport/passport.css`: `max-width: 100%`, skalowanie okładki; gradient na krawędzi paska zakładek |
| 17 | Telefon, plansza stolic: ucięte etykiety działek, zakładki miast bez wskazówki (`m08`) | `src/explainers/capitals/`: etykiety przyciągane do krawędzi kadru; gradient na pasku zakładek |
| 18 | Skróty prowincji raz pełne, raz „AT, CN” zależnie od wczytania granic | jedna funkcja nazwy miejsca, która nie zależy od tego, czy TopoJSON prowincji się wczytał (nazwy prowincji jako mała stała w kodzie) |
| 19 | Zmiana adresu na inne objaśnienie przy otwartym objaśnieniu nic nie robi | `openExplainer` w `src/explainers/index.ts`: `if (active) return;` zamienić na zamknięcie aktywnego i otwarcie nowego. Potem usunąć obejście z `shoot.mjs` |

**Gotowe, gdy:** każdy punkt sprawdzony na zrzucie z `shoot.mjs` (desktop i telefon).

**Stan (5 grudnia 2026): zrobione.** Sprawdzone na wersji lokalnej (`vite preview`), bo `shoot.mjs` robi zrzuty strony na produkcji.
- 8: `openDish` przesuwa mapę także wtedy, gdy środek regionu dania jest poza kadrem (`inView` w `main.ts`). Lista przewija się do otwartego dania, jeśli go nie widać (`listview.ts`).
- 12: okienko Filters jest przypięte do prawej krawędzi przycisku, szerokość `min(380px, 100vw − 24px)`.
- 14: szuflada nie dziedziczy już `nowrap` z nagłówka, opisy diagramów się zawijają, a jej wysokość sięga do dołu ekranu (`--drawer-h` liczone przy otwarciu).
- 15: na telefonie szerszy margines z boków mapy (44 px), więc „Torino” się mieści. Pozycja `half` sheetu na start należy do kroku 3.
- 16: paszport ma 28 px zapasu na ramkę okładki, a pasek zakładek zanika przy prawej krawędzi. Bieżąca zakładka już wcześniej przewijała się do środka.
- 17: plansza mieści się w kadrze bez przewijania (commit `3f62a32`, zmiana z równoległej sesji). Po ZOOM IN podpisy działek częściowo w kadrze przyciągają się do jego krawędzi, a podpisy działek całkiem poza kadrem się nie rysują. Pasek zakładek miast zanika przy prawej krawędzi i przewija się do bieżącego miasta.
- 18: nazwy prowincji to stała w `src/province-names.ts`. `npm run check` sprawdza jej zgodność z TopoJSON.
- 19: zmiana adresu na inne objaśnienie zamyka bieżące i otwiera nowe (`showExplainer` w `main.ts`, przez `pendingExplainer`). Obejście w `shoot.mjs` (`about:blank` przed każdym adresem) zostaje, dopóki zmiana nie trafi na produkcję.

---

## Krok 2. Karta ↔ mapa

1. Otwarcie dania wyraźnie wyróżnia region (dziś „jaśniejszy krem na kremie”, `d04`): obrys w kolorze akcentu i lekko przygaszone sąsiednie regiony. Kolory jako tokeny (`--map-selected-stroke`, `--map-dim`).
2. Miejsce pochodzenia dania (`coords`, a bez nich `place` lub `provinces`) dostaje znacznik na mapie, gdy karta jest otwarta. Dania „Across the region” bez znacznika, tylko wyróżniony region.
3. Linie szlaków z miasta do wiosek tylko dla zaznaczonego dania albo najechanej stolicy, a nie wszystkie naraz (punkt 22).
4. Lista po lewej podświetla otwarte danie i przewija się do niego (punkt 8, część „lista”).

**Gotowe, gdy:** na zrzucie carbonary (`d06`) widać wyróżnione Lazio i znacznik Rzymu; na zrzucie regionu (`d04`) nie ma linii przecinających sąsiednie regiony, dopóki nic nie jest zaznaczone.

**Stan (5 grudnia 2026): zrobione.**
- Wybrany region (region albo danie) ma obrys w kolorze akcentu (`--map-selected-stroke`, osobna ścieżka `.region-outline` nad granicami), a pozostałe regiony mają jednolity, wyblakły kolor `--map-dim`. Przezroczystość odpadła, bo prześwitywało przez nią morze. Kod: `drawFocus` w `main.ts`.
- Miejsce pochodzenia: danie z `coords` (37) dostaje pinezkę, danie z `provinces` (132) ma zaznaczone prowincje (`.province.origin`), a danie „Across the region” (32) tylko wyróżniony region. Samego `place` bez współrzędnych żadne danie nie ma. Carbonara ma `provinces: RM`, więc zamiast pinezki Rzymu zaznaczona jest prowincja.
- Linie do wiosek w widoku regionu (`map-plots.ts`, `lines`) są widoczne tylko do wiosek otwartego dania i od stolicy pod kursorem. Najechanie na sam region ich nie pokazuje.
- Punkt 4 (lista) zrobiony w kroku 1.

---

## Krok 3. Nagłówek i start

**Nagłówek na desktopie:** logo · wyszukiwarka · **Explore ▾** · **✦ Passport 0/20**.
- **Explore ▾** zastępuje „Diagrams 8 ▾”. Zawartość: lista plansz (jak dziś), a na dole sekcja „Dishes by 8-bit scene” jako zwijana grupa (dzisiejsze megamenu „8-bit 200”). Kod: `quicklinks` w `src/panel.ts` (ok. linii 182–205).
- Menu „8-bit 200” znika z nagłówka.
- **Filters** schodzą z nagłówka na pasek nad mapą/listą, obok przełącznika Map | List (filtrują to, co tam widać). Na telefonie tak samo: pasek nad mapą/listą zamiast przycisku w nagłówku.
- Skrót „◷ <miesiąc>” (`now-ui.ts`, wariant `menu`) przenieść do Explore jako pierwszą pozycję „This month in Italy”, żeby w nagłówku nie było czwartego przycisku.
- Jeden styl przycisków w nagłówku: Passport wyróżniony (bordowy), Explore zwykły. Bez fontu pikselowego.

**Start:**
- Domyślny widok to **mapa** na desktopie i telefonie: `loadViewPrefs` w `src/main.ts` (linie 520–530), fallback `'map'`. Zapamiętany wybór użytkownika dalej działa. Klucz `view:v2` podbić do `v3`, żeby wszyscy raz zaczęli od mapy.
- Telefon: sheet startuje w pozycji `half`, nie `peek`.
- Panel startowy w kolejności: krótkie powitanie (2 zdania) → „This month in Italy” → postęp i paszport (jeden blok) → „Threads to follow” → regiony. Usunąć powtórzenia: nitki są tylko tutaj (sakiewka zniknęła w kroku 0).

**Gotowe, gdy:** w nagłówku desktopu są dokładnie 4 elementy; świeży profil otwiera się na mapie; na telefonie widać mapę i połowę panelu z „This month” (od 23 grudnia 2026 większa mapa z daniami i sam tytuł panelu; `?home=off` pokazuje dawny układ).

**Stan (5 grudnia 2026): zrobione, z jednym otwartym pytaniem (telefon).**
- Nagłówek desktopu: logo · wyszukiwarka · **Explore ▾** · **✦ Passport 0/20**. W Explore jest najpierw zwijane „This month in Italy” (`nowHtml('explore')`), potem lista plansz z opisami, a na dole zwijane „Dishes by 8-bit scene”. Menu „Diagrams”, „8-bit” i skrót miesiąca zniknęły z nagłówka. Kliknięcie linku zamyka całe menu, także grupy zagnieżdżone (`wireLinks`).
- Bez fontu pikselowego w nawigacji: nazwy scen (`.ql-head`, `.ql-scene`) i licznik paszportu są fontem UI.
- **Filters** stoją na pasku nad mapą (`.view-bar`, obok Map | List), a w widoku listy przenoszą się do jej nagłówka (`renderListView` przypina `#filters-wrap` do `.lv-controls`). Na telefonie szuflada jest `position: fixed` od paska do dołu ekranu. Lista plansz zniknęła z szuflady: plansze są w Explore, a na telefonie w panelu startowym (sekcja „Explore”, do kroku 7).
- Domyślny widok to mapa (`view:v3`). Telefon startuje z sheetem w pozycji `half`, a mapa dopasowuje się do miejsca nad nim.
- Panel startowy: powitanie (2 zdania) → This month → postęp i paszport → Threads → (telefon: Explore) → regiony.
- **Do decyzji:** na telefonie nad sheetem w pozycji `half` zostaje ok. 290 px wysokości na Włochy. Mapa jest mała, a nazwy stolic z herbami zachodzą na siebie (Genova, Bologna). Opcje: (a) zostawić, (b) niższy `half` na starcie (np. 40% ekranu), (c) dopasować mapę do `peek`, a sheet `half` niech zasłoni południe. Zrzut: `docs/ux-handoff/screens/after/m-start-step3.png`.
  **Rozstrzygnięte (6 grudnia 2026): opcja (b).** `half` to 40% ekranu nad dolnym paskiem (wcześniej 52%). Na 390×844 mapa nad sheetem ma 414 px zamiast ok. 300. Zrzut: `docs/ux-handoff/screens/after/m-start-40.png`.

---

## Krok 4. Karta dania

Nowa kolejność w `renderPanel` (`src/panel.ts`, gałąź `dish`, ok. linii 255–280):

1. ← powrót
2. Stempel + nazwa + tłumaczenie (na desktopie też przed sceną, dziś scena jest pierwsza)
3. Kategoria i plakietki DOP/IGP
4. ✓ Tried it / ☆ Want to try + jedna linia „Emilia-Romagna · 0 of 10 tried”, w której nazwa regionu prowadzi do jego strony w paszporcie. **Usunąć osobny przycisk Passport** z karty.
5. Opis
6. Scena 8-bit, niższa (proporcja ok. 3:1 zamiast dzisiejszej). Usunąć plakietkę nitki nad nazwą (`threadChipsHtml`), bo nitka jest w „Keep exploring”.
7. Taste profile
8. Where to eat
9. **Go deeper:** wszystkie objaśnienia dania (dziś 7 osobnych `how-btn`) jako jedna sekcja z siatką małych kafli 2×N: glif + krótka nazwa („Family”, „Pasta shape”, „Food capital: Bologna”). Bez opisów w kafelku, opis w `title`. Jedna funkcja zamiast siedmiu powtórzonych szablonów.
10. Keep exploring (nitka + 3 sugestie)
11. Region / From + Sources (fakty na dół, razem ze źródłami)

**Gotowe, gdy:** karta Tagliatelle al ragù na desktopie mieści się w ok. 2,5 ekranu (dziś 5, `d05-*`); pierwszy ekran pokazuje nazwę, przyciski Tried/Want i opis.

**Stan (6 grudnia 2026): zrobione.** Karta Tagliatelle al ragù ma 2,6 wysokości panelu (2170 / 825 px na desktopie 1440×900). Pierwszy ekran: nazwa, kategoria, Tried/Want, opis i początek sceny.
- Linia pod przyciskami: „Emilia-Romagna · 0 of 10 tried”. Nazwa regionu prowadzi do jego strony w paszporcie (`a[data-route]`, obsługiwane w `wireLinks`). Osobny przycisk Passport zniknął z karty.
- Scena 8-bit w proporcji 3:1 (`object-fit: cover`, kadr przesunięty w dół, `object-position: 50% 75%`). Stoi pod opisem. Plakietka nitki nad nazwą zniknęła razem z kodem (`threadChipsHtml`).
- „Go deeper”: jedna funkcja `deeperHtml`, kafle 2×N z glifem i krótką nazwą, opis w `title`.
- Na telefonie zniknęło przestawianie kolejności przez CSS (`order`), bo nazwa jest już pierwsza w kodzie.

**Lokale wyżej (30 grudnia 2026).** „Where to eat it” stoi zaraz po „How to order it”, na karcie i na stronie dania (wcześniej na telefonie zaczynało się ok. 1550 px od góry karty). Powyżej czterech lokali widać trzy, reszta jest zwinięta.

**Pełniejsza karta (22 grudnia 2026).** Między opisem a sceną stoi „Place and story” (`storyHtml` w `src/panel.ts`): miejsce z planszy stolicy regionu, do 3 ciekawostek, reszta zwinięta, i link do karty miejsca na mapie. Teksty są w `cities/<miasto>.ts`, wczytywane przy karcie (`cityTags`). Które miejsca i fakty dotyczą dania, rozstrzyga `src/dish-places.ts`, wspólny ze stronami dań (`docs/STRONY.md`); przykłady pilnuje `npm run check`. 12 dań nie ma miejsca na planszy i karta jest u nich bez tej sekcji. Wykres smaku jest o ok. 1/3 niższy; przy porównaniu dwóch dań wraca do pełnej szerokości.

**Przewodnik po daniu (22 grudnia 2026).** Przed „Place and story” stoją składniki, „How to order it”, „How to spot a good one” i „History” (`guideHtml` w `src/panel.ts`), te same teksty są na stronie dania. Pochodzą z pola `guide` w `data/regions/*.json`. Każde zdanie ma pokrycie w `sources`, a pole bez wiarygodnego źródła zostaje puste. Mają je dania Lacjum i Sycylii (po 10), kolejne regiony w B-244. Wyszukiwarka szuka też po `guide.ingredients` („rennet” znajduje pecorino romano).

---

## Krok 5. Wspólna rama objaśnień

1. Jeden komponent ramy w `src/explainers/index.ts` (albo `frame.ts`), z którego korzystają wszystkie plansze:
   - pasek u góry na papierze: „Explore / <nazwa>” małym tekstem, tytuł Bodoni kursywą w jednym rozmiarze (token), opcjonalne jedno zdanie wstępu;
   - **„✕ Close”** zawsze w prawym górnym rogu, ten sam styl, Esc zamyka, fokus wraca na przycisk, który otworzył planszę;
   - ta sama maksymalna szerokość treści i ten sam pierścień fokusu.
   Plansze przestają rysować własny nagłówek i własny przycisk zamknięcia (seasons, borders, families, pasta-atlas, aging, roman-pasta, strange-pizzas, passport).
2. Paszport może zostać na ciemnym tle jako „przedmiot”, ale z tą samą ramą (pasek na ciemnym wariancie tokenów).
3. **Plansze stolic** to poziom mapy, a nie diagram: zostają w miejscu mapy (`host`), ale bez „✕ Back to the map”. Jedyna droga wyjścia to okruszki w panelu („← Lombardy · All of Italy”) i Esc.
4. Nagłówki zgodne z `STYL.md`: bez kapitalików z rozstrzeleniem („FLAVOURS OF ITALY”, „FOOD CAPITAL · LOMBARDY”). Plakietki „About” w panelu stolic fontem UI, nie pikselowym (panel to UI). Pikselowe etykiety działek na samej planszy zostają.

**Gotowe, gdy:** zrzuty `d20-*` mają identyczny pasek i przycisk zamknięcia w tym samym miejscu; w planszy stolic jest jedna droga powrotu.

**Stan (6 grudnia 2026): zrobione.** Rama to wspólne klasy na istniejących nagłówkach plansz (`.xp-bar`, `.xp-kicker`, `.xp-h1`, przycisk `.xp-x`) i jeden blok w `explainer.css`. Tam są tokeny `--xp-title-font` i `--xp-kicker-font` oraz pozycja przycisku. Klasy w selektorach są podwójne, bo CSS plansz ładuje się później.
- „✕ Close” na wszystkich 10 planszach: `position: fixed`, 12 px od góry i 14 px od prawej (telefon: 8/8). Pomiar: ten sam prostokąt na każdej planszy (desktop 1340,12 · 86×38). Esc zamyka, fokus wraca na element, który otworzył planszę. Napisy „Back to the map” i „Back to the dish” zniknęły razem z kodem, który je podmieniał.
- Kicker zawsze ma postać „Explore / <nazwa>” (przedrostek dokłada CSS). Bez kapitalików: „BONUS BOARD” to teraz „Strange pizzas · bonus board”, „FOOD CAPITAL · LOMBARDY” to „Food capital · Lombardy”. Tytuł to Bodoni kursywą w jednym rozmiarze (desktop 28 px, telefon ok. 21 px).
- Własne style przycisków zamknięcia w CSS plansz zostały usunięte (24 reguły).
- Paszport: ta sama rama na ciemnym tle (jasny przycisk, `--muted` w kolorze złota).
- Stolice w miejscu mapy (desktop): bez przycisku. Powrót przez „← All of Italy” w panelu albo Esc. **Na telefonie** stolice zajmują cały ekran i nie mają panelu z okruszkami, więc „✕ Close” zostaje. Plakietki „About” i nagłówek panelu stolic są fontem UI; pikselowe etykiety działek na planszy zostają.
- Nie ruszałem maksymalnej szerokości treści (układy plansz bardzo się różnią). Pierścień fokusu `#e0a21a` jest wspólny dla przycisków w nakładce, tak jak wcześniej.

---

## Krok 6. Mapa z warstwami (soczewkami)

Przełącznik warstw na mapie, obok Map | List: **Capitals** (domyślna) · **This month** · **Your passport**. Kolejne (Taste borders, Pasta origins, Thread) później, z tych samych klocków.

- **This month:** glify produktów i pinezki sagr z `src/explainers/seasons/now.ts` (`seasonNow`) w miejscach `at`; kliknięcie otwiera kalendarz na bieżącym miesiącu. To jest etap 4 z `PLAN-ROZWOJU.md` §17.
- **Your passport:** regiony z postępem 0–10 (wypełnienie albo pieczątka na regionie; **nie** mgła wojny, którą Szymon odrzucił), klik otwiera stronę regionu w paszporcie.
- **Thread** (później): numerki i linia aktywnej nitki, reszta przygaszona (`PLAN-ROZWOJU.md` §12, „nitka na mapie”).
- Warstwa w adresie, np. `#map/this-month`, żeby dało się nią dzielić.

**Gotowe, gdy:** obie warstwy działają na desktopie i telefonie, a mapa kraju bez warstwy wygląda jak dziś.

**Stan (6 grudnia 2026): zrobione (bez warstwy Thread, zgodnie z planem „później”).** Moduł `src/map-layers.ts` ma własną grupę SVG `.map-layer` (nad wioskami, pod stolicami) i klasę `layer-…` na `#map`. Przełącznik `#layer-toggle` stoi obok Map | List; na telefonie, gdzie Map | List jest w dolnym pasku, to pierwszy element na mapie.
- **Capitals:** mapa bez zmian.
- **This month:** wszystkie produkty w sezonie, święta i sagry z `seasonNow` (bez limitów panelu) w punktach `at`, krążki z glifami jak w panelu. Kliknięcie albo Enter otwiera kalendarz (`#explainer/seasons`, bieżący miesiąc). Stolice są przygaszone i nieklikalne. Linie do wiosek są schowane.
- **Your passport:** wypełnienie regionu akcentem proporcjonalnie do spróbowanych dań z kanonu (`--pp` od 0 do 1, `color-mix`). Regiony z pieczątką dostają etykietę „✦ 2/10”. Pozostałe regiony nie mają etykiety, bo 20 etykiet zasłaniało mapę na telefonie; ich liczbę pokazuje dymek po najechaniu. Kliknięcie regionu albo etykiety otwiera jego stronę w paszporcie.
- Adres: `#map/this-month`, `#map/passport` (przełącznik nadpisuje adres przez `replaceState`, tylko gdy nie wskazuje on dania ani planszy). Link do warstwy przełącza też z listy na mapę.
- Poprawki po przeglądzie (6 grudnia): na telefonie Filters nad mapą to sama ikonka, a przełącznik warstw ma krótkie etykiety („Capitals · This month · Passport”), więc wszystko mieści się w jednym rzędzie obok domku. Pasek nad mapą zawija się zamiast wychodzić za prawy brzeg (telefon poziomo). Szuflada filtrów kończy się nad dolnym paskiem. Na niskim, szerokim ekranie (telefon poziomo, 844×390), gdzie dolnego paska nie ma, Explore i Passport wróciły do nagłówka. W stolicach „MILANO ON THE PLATE” to teraz „Milano on the plate”, a plakietka „About” (`.cp-place-tog`) jest fontem UI.
- Otwarte: na telefonie krążki „This month” na północy trochę na siebie zachodzą.
- **Thread (6 grudnia 2026):** numerki dań w kolejności nitki i przerywana linia między nimi; regiony z daniami nitki zostają w kolorze, reszta przygaszona. Numerek wypełniony kolorem kategorii oznacza danie już otwarte, a kliknięcie numerka otwiera danie. Miejsce dania: punkt `coords`, potem środek pierwszej prowincji, na końcu stolica regionu; dwa dania w tym samym miejscu są przesunięte na ekranie. Thread nie ma przycisku w przełączniku (na telefonie brak miejsca). Włącza ją link „Show on the map” w ramce nitki na karcie dania, a adres to `#map/thread/<id>`. Gdy warstwa jest włączona, nad mapą stoi etykieta „Thread: … ✕”. Włączenie oddala mapę do widoku całych Włoch, a przygaszenie od otwartego dania jest wtedy wyłączone (czerwony obrys regionu zostaje). Mapa jest tam mała, bo sheet na starcie zajmuje połowę ekranu (pytanie z kroku 3).

---

## Krok 7. Telefon: dolny pasek

Dolny pasek z 4 pozycjami: **Map · List · Explore · Passport**. W nagłówku zostaje logo i lupa. Bottom sheet siedzi nad paskiem. Rozwiązuje punkt 23 (brak paszportu z poziomu mapy).

**Gotowe, gdy:** z każdego ekranu na telefonie paszport i Explore są jednym dotknięciem.

**Stan (6 grudnia 2026): zrobione (przed krokami 5 i 6, za zgodą).** Pasek `#tabbar` w `index.html` widać tylko do 800 px szerokości.
- Map i List obsługuje wspólny nasłuch `[data-view]`. Przełącznik Map | List nad mapą i w nagłówku listy znika na telefonie.
- Explore otwiera to samo menu co w nagłówku desktopu (`details.xm-menu`), na całą szerokość nad paskiem. Kliknięcie poza menu zamyka je, ale przycisk w pasku jest z tego wyłączony.
- Passport z licznikiem `0/20` prowadzi do `#explainer/passport`.
- Karta (sheet), strona dania w widoku listy i powiadomienie paszportu stoją nad paskiem (`--tabbar-h`, wysokości w `bottom-sheet.ts` liczone bez paska). Sekcja „Explore” w panelu startowym na telefonie zniknęła.
- Otwarta plansza (objaśnienie) zasłania pasek, bo ma `position: fixed; inset: 0`. Wyjście z niej to nadal ✕. Do ujednolicenia w kroku 5.

---

## Poza zakresem tego planu

- Nowe plansze stolic (Genua, Rzym, §18–19): wstrzymane do zakończenia kroków 0–4. *Stan 13 grudnia 2026: plansze Genui i Rzymu już są (`capitals/cities/genova.ts`, `roma.ts`, od e5f3439).*
- Nowe mechaniki gry: żadnych, dopóki ten plan nie jest skończony.
- Motyw „4X”: później, na tokenach z kroków 2–5.
