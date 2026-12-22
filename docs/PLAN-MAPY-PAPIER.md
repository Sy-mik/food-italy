# Plan: mapy regionów z papieru

*13 grudnia 2026, uzupełniany przy kolejnych krokach: stan kodu podają daty i pozycje przy wpisach (tabela regionów w § Stan według kodu z 16 grudnia 2026, B-130). Zastępuje `MAKIETY-REGIONOW.md` i `PLAN-SYCYLIA.md`, które opisują makiety 3D. Zasady wyglądu winiet i mapy są w `NAKLEJKI.md`. Odhaczaj kroki i dopisuj „Stan” pod krokiem, tak jak w innych planach.*

Numery B-… i D-… w nawiasach to pozycje i decyzje z backlogu produktu, który jest prowadzony poza tym repo.

## Po co

Od 11 grudnia 2026 płaskie mapy 2D zastępują makiety 3D: najpierw Sycylia w pixel-arcie (9df3280), tego samego dnia Sardynia z papieru (b2c240c), 13 grudnia Kalabria i mapy z papieru dla pozostałych stolic z planszą (90ca666). W tych dniach praca szła prawie wyłącznie w 2D: rysunki miejsc na Sycylii (8d57177, 9988119, 028c684), duża karta miejsca na Sardynii (d5bb865…89ecf60) i szybsze przybliżanie (90ca666). Do dziś ten wątek nie miał planu, a plany makiet opisywały stan sprzed zmiany.

Ten plik zbiera stan map z papieru, decyzje, kolejne kroki i sprawy do rozstrzygnięcia.

## Decyzje

1. **Mapa z papieru 2D jest standardem map regionów** (Szymon, 13 grudnia 2026; D-001).
   - Makiety 3D (`?island3d`, `?hd`) zostawały w kodzie bez nowych prac; usunięto je w B-108 (D-040).
   - Plansze stolic 3×3 zostają, ale bez nowych plansz i działek.
   - Warunek powrotu: decyzja Szymona o powrocie do 3D albo nowych plansz stolic.
2. **Styl: diorama z papieru** (Szymon, 13 grudnia 2026, po próbie czterech stylów na mapie Sardynii; D-010).
   - Arkusze mają grubość i postrzępiony brzeg, morze składa się z warstw głębokości, a mapę oświetla światło (domyślnie złota godzina).
   - Do tego elementy rękodzieła: szpilki, taśma, wycięte litery i zgięcia mapy.
   - Winiety stoją jak papierowe figurki i wstają, gdy wchodzą w kadr. Mapę otacza rama z motywem tkackim.
   - Diorama zastępuje dotychczasowy wygląd winiet, czyli naklejki z białą obwódką i ciemną kreską. Zasady są w `NAKLEJKI.md`.
   - Wzór to strona próby `poc/style-poc.html` w folderze produktu fabryki, poza tym repo (zakładka „Diorama z papieru”, wszystkie przełączniki włączone, światło: złota godzina). Kod rysowania jest w `poc/src/template.html` (`STYLES.diorama`).
   - Odrzucone: druk risograph (zmienia charakter strony), atlas fantasy (wysokość tylko z symboli, winiety trzeba by przerysować na kreskę), obecny styl bez zmian.
   - Warunek powrotu: wynik testu 5 s w Firefoksie (gładzik) albo w Safari gorszy niż 20 ms dla 95% klatek.
3. **Silnik na Canvas to osobny krok, najpierw Sardynia** (Szymon, 13 grudnia 2026; D-012, B-056).
   - Sardynia dostaje silnik za przełącznikiem `?render=canvas`, a domyślna mapa się nie zmienia.
   - Silnik wypala warstwy do bitmap i rysuje ostry wycinek po zatrzymaniu, tak jak w próbie, gdzie w Chrome działało to płynnie.
   - Winiety Sardynii w stylu dioramy (B-013) powstają dopiero po silniku.
4. **Kolejność regionów jest do decyzji.** Propozycja jest w § Sprawy otwarte.
5. **Mapy z papieru dla reszty Włoch** (Szymon, 15 grudnia 2026; D-049, D-050). Opis w kroku 7.
   - Sycylia przechodzi na papier. Dolina Aosty, Trydent-Górna Adyga, Friuli-Wenecja Julijska i Marche dostają mapy z papieru bez plansz 3×3 stolic (D-001).
   - Kolejność: plan (B-123), Sycylia (B-124), treść czterech regionów (B-125), dwie paczki map (B-126, B-127).
   - Mapa z papieru Sycylii będzie domyślna, a pixel-art zostaje za flagą. Płynne przybliżanie Sycylii wchodzi do B-124 według wzorca B-095, więc płynne przybliżanie pixel-artu (B-097) jest odrzucone.
   - Plansze 3×3 Aosty, Ancony, Trydentu i Triestu (B-038) zostają „później” i nie są drogą do map tych regionów.
   - Odrzucone: nowe plansze 3×3 tych stolic (sprzeczne z D-001); wszystkie pięć regionów w jednej pozycji.

## Stan

### Które regiony i jak się je otwiera

Domyślny widok wybiera `REGION_CITIES` w `capitals/index.ts`, a mapy regionów są opisane w `DEFS` i `FLAT_LAZY` w `regions/index.ts`.

| Region (stolica) | Domyślnie | Inne widoki |
| --- | --- | --- |
| Sycylia (Palermo) | mapa z papieru, `regions/flat/sicilia.ts` przez `FLAT_LAZY` (od B-124, D-050) | `?pixel`: pixel-art `regions/sicilia-2d.ts` (od 9df3280) bez płynnego przybliżania; `?board3x3`: plansza 3×3 (makieta 3D `?island3d` / `?hd` usunięta w B-108) |
| Sardynia (Cagliari) | mapa z papieru, `regions/flat/sardegna.ts` (od b2c240c) | `?board3x3`: plansza 3×3 (makieta 3D `?island3d` usunięta w B-108) |
| Kalabria (Catanzaro) | mapa z papieru, `regions/flat/calabria.ts` (od 90ca666) | `?board3x3`: plansza Catanzaro; makiety 3D nie ma |
| Basilicata (Matera), Apulia (Bari), Kampania (Neapol), Molise (Campobasso) | mapa z papieru, `regions/flat/<region>.ts` przez `FLAT_LAZY` (od B-103, D-035) | `?board3x3`: plansza 3×3 |
| 9 pozostałych stolic z planszą | plansza 3×3 | `?region`: mapa z papieru |

Mapy z `FLAT_LAZY` (dane każdej ok. 250 kB ładują się osobno): domyślne od B-103 Basilicata (Matera), Apulia (Bari), Kampania (Neapol) i Molise (Campobasso), stolice w `REGION_CITIES`, a regiony w `SEAMLESS_REGIONS` (płynne przybliżanie na mapie Włoch); pod `?region` Toskania (Florencja), Lombardia (Mediolan), Piemont (Turyn), Emilia-Romania (Bolonia), Wenecja Euganejska (Wenecja), Lacjum (Rzym), Liguria (Genua), Abruzja (L’Aquila) i Umbria (Perugia). Z regionów bez planszy stolicy Dolina Aosty, Trydent-Górna Adyga i Friuli-Wenecja Julijska mają mapy od B-126, a Marche od B-127; plan tych map jest w kroku 7 (B-125–B-127).

### Sycylia: pixel-art za `?pixel`

Mapa Sycylii w pixel-arcie powstała przed mapami z papieru i ma inny styl:

- 12 rysunków miejsc w pikselach (`sicilia-2d-marks.ts`);
- ruch w 12 klatkach na sekundę: auta na autostradach, promy, łodzie i dym nad Etną;
- produkty sezonowe jako piktogramy.

Kliknięte miejsce otwiera nad mapą działkę z dawnej planszy Palermo (`closeup2d`). Dużej karty pixel-art nie ma.

Od B-124 domyślna jest mapa z papieru, a pixel-art został za flagą `?pixel` (decyzja 5, krok 7).

### Mapy z papieru (`regions/flat/`)

- **Jak działa:** `flatBoard(region)` w `index.ts` daje silnikowi planszę, która udaje zwykłą planszę (`Board`), tak jak mapa Sycylii. Płótno jest puste, a nad nim leży SVG tej samej wielkości. Dzięki temu przybliżanie, gesty, panel z miejscami, pasek kart na telefonie i adresy miejsc działają jak przy makiecie. Mapa nie ma obrotu, a NIGHT kładzie na nią granatową zasłonę.
- **Ustawienia regionu:** typ `FlatRegion` (`region.ts`), po jednym pliku na region. W pliku są geometria, winiety, miejsca, podpisy, ozdoby i sceny.
- **Rysunki:** wspólne klocki winiet są w `kit.ts`, winiety Sardynii, ozdoby i `sceneVignette` w `art.ts`, a kolory i ruch to klasy w `flat.css`.
- **Geometria** (wybrzeże i arkusze wysokości z kafli Tilezen, granica ISTAT jako maska kolorowych arkuszy):
  - Sardynia: `prototypes/sardegna-2d-src/` (`gen.mjs`, potem `flat.mjs`);
  - Kalabria: `prototypes/calabria-2d-src/` (`node prototypes/calabria-2d-src/gen.mjs`, potem `node prototypes/calabria-2d-src/flat.mjs`, który zapisuje `regions/data/calabria.flat.json`; makieta: `node prototypes/calabria-2d-src/build.mjs <plik.html>`). Wejście: `calabria.relief.json` z repo i `.geo-cache/limits_IT_regions.geojson` z `npm run geo`. Wynik z 15 grudnia 2026 jest bajt w bajt taki jak `calabria.flat.json` w repo (B-115);
  - pozostałe regiony: `scripts/flat-map/build.mjs <region>`;
  - `d3-contour` jest w `devDependencies` (B-115).
- **Wydajność (90ca666, po testach Szymona w Firefoksie):**
  - spód mapy (morze, arkusze z cieniami, granica) rysuje się raz do płótna, a po zatrzymaniu dochodzi ostry wycinek (`base.ts`), tylko gdy gotowy obraz nie wystarcza dla widoku (B-054: każde takie rysowanie zatrzymywało klatki, a z nimi ruch winiet, w Firefoksie na 1–4 s, w WebKicie na ok. 3 s). Do B-088 Firefox rysował obraz w pasach na płótnie bez GPU; od B-088 wszystkie przeglądarki rysują go jednym obrazem (`docs/WIDOK-PLANSZY.md`, B-088);
  - cienie arkuszy w obrazie spodu to od 15 grudnia 2026 trzy przesunięte ciemne kopie zamiast filtra `feDropShadow`, a arkusze Kalabrii leżą w jednej masce granicy zamiast osobnej maski pod filtrem dla każdego (B-074, `unshadow` w `base.ts`). Pomiar (Playwright, mediana z 3, przybliżenie kółkiem, potem przesuwanie):

    | Przeglądarka | Przed | Po |
    | --- | --- | --- |
    | WebKit, Mac (Sardynia, Kalabria) | po przybliżeniu 3,3–3,4 s bez klatek, przesuwanie zaraz potem 0 klatek/s | najdłuższa przerwa 0,2–0,3 s, przesuwanie zaraz potem 17–40 klatek/s |
    | WebKit, iPhone 390 × 844 | po przybliżeniu 3,3–4 s bez klatek, przesuwanie zaraz potem 0–8 klatek/s | najdłuższa przerwa 0,1–0,4 s (raz na 3: 0,6 s), przesuwanie zaraz potem 16–21 klatek/s |
    | Firefox, Kalabria | po przybliżeniu 3,5 s po 2–4 klatki/s | 0,5–1,5 s poniżej 15 klatek/s, potem 60 |
    | Chrome | 55–60 klatek/s | bez zmian |

    Cień jaśnieje schodkami zamiast gładko i nie wychodzi już za granicę Kalabrii na bladego sąsiada. Przesuwanie bez wcześniejszego przybliżenia się nie zmieniło. Pomiar „przed” szedł przy większym obciążeniu komputera (inne sesje), więc liczby klatek są orientacyjne; przerwy po przybliżeniu nie. WebKit w spoczynku miał dalej 17–27 klatek/s, bo ruch winiet odświeżał całą warstwę SVG (`?noanim`: 60); od B-088 ruchome winiety mają własne warstwy (`motion.ts`) i jest ok. 59;
  - filtry SVG naklejek i cieni są zamienione na zwykły rysunek (`unfilter.ts`);
  - w trakcie gestu nakładka skaluje się jak obraz;
  - zasłona nocy jest w dzień ukryta;
  - zdarzenia kółka i szczypania łączą się w jeden krok przybliżenia na klatkę (`board-view.ts`).
- **Winiety:** dziś wyglądają według standardu naklejek z 12 grudnia 2026 (wzór: Pizzo i Tropea w `calabria.ts`). Ten standard zastępuje diorama (decyzja 2). Na razie w stylu dioramy są tylko winiety Sardynii na mapie pod `?render=canvas` (krok 4).

### Duża karta miejsca

Kliknięte miejsce na mapie z papieru otwiera nad stroną dużą kartę (`openFlatCard` w `flat/index.ts`, d5bb865…89ecf60). Od B-137 kartę buduje `createFlatCard` w `flat/card.ts` (9028eb1), a otwiera ją też fokus regionu na mapie kraju: naklejka miejsca albo wiersz listy miejsc w panelu (`src/map/focus-card.ts`). Na karcie są:

- scena miejsca;
- dania z przyciskami „Tried it / Want to try”;
- dłuższe fakty i źródła;
- pieczątka regionu z paszportu;
- przejście do sąsiednich miejsc strzałkami w karcie, klawiszami ← → albo przesunięciem palcem.

Karta otwierała się też w trybie `?phone=cards` (wariant usunięty w B-109, D-040).

Mechanizm karty jest wspólny dla wszystkich map z papieru: Sardynii, Kalabrii i pozostałych map z `FLAT_LAZY`. Własne sceny mają Sardynia (wszystkie miejsca, B-067) i Kalabria (Osteria, Salumeria i Forno w Catanzaro, B-036); numerowane znaczniki na scenach (`hotspots`) mają tylko część z nich. W pozostałych miejscach karta pokazuje winietę z mapy w powiększeniu (`sceneVignette`).

Sceny Sardynii (`scenes` w `sardegna.ts`) są podłączone we wszystkich 9 miejscach:

- **od 12 grudnia 2026 (3):** ognisko pasterzy (`scenePastori` w `art.ts`, od B-091 w `flat/scenes/pastori.ts`), laguna Cabras i Gavoi (`flat/scenes/`); Szymon zatwierdził rysunki Cabras i Gavoi;
- **podłączone w B-067 (6):** Barbagia, Gallura, Ogliastra oraz trzy pieczątki w Cagliari: Mercato, Trattoria i Pasticceria (`flat/scenes/`, narysowane w 90ca666 i do B-067 nieimportowane). Wcześniej karty Barbagii, Ogliastry i Gallury pokazywały winietę miejsca, a karty pieczątek winietę samego miasta (Castello). Rysunki są bez zmian i bez znaczników (`hotspots`) na scenach. Nie ma zapisu, że Szymon je oglądał.

### Tymczasowe flagi testowe (90ca666)

Flagi testu w Firefoksie `?nofx`, `?noscale`, `?oldfx`, `?nograin` i `?svghide` usunięto w B-107 (D-040), razem z gałęzią kodu bez `createBase` i `unfilter`. Zostaje `?noanim` (bez ruchu) i `?bench`.

### Makiety 3D

Kod makiet 3D (`regions/sardegna.ts`, `regions/sicilia.ts`, `regions/old-plots.ts`, `regions/scenes/`, `regions/scenes-sicilia/`, `?hd`, `?scenes`) i dane `sicilia2.relief.json` usunięto w B-108 (D-040; archiwum: `docs/MAKIETY-REGIONOW.md` § Archiwum usuniętego kodu); `sardegna.relief.json` zostaje jako wejście generatora map z papieru (`prototypes/sardegna-2d-src/gen.mjs`). Sprawy otwarte z `MAKIETY-REGIONOW.md` i `PLAN-SYCYLIA.md` są odłożone (B-034, B-049).

## Kroki

Każdy krok to osobny commit, a po każdym jest przegląd.

1. **Plan i uzgodnienie planów z kodem** (B-051, B-037). Ten plik, nagłówki zamkniętych planów i poprawki stanu w pozostałych planach.
   **Stan (13 grudnia 2026): zrobione.**
2. **Zasady dioramy w `NAKLEJKI.md`** (B-055). Opis stylu na podstawie próby.
   **Stan (13 grudnia 2026): zrobione.** Kod map jeszcze się nie zmienił.
3. **Silnik na Canvas, Sardynia za `?render=canvas`** (B-056).
   - Warstwy (morze, arkusze, podpisy) są wypalone do bitmap, a po zatrzymaniu dochodzi ostry wycinek.
   - Animacje rysują się na bieżąco, także w trakcie gestu (dziś ruszają dopiero, gdy mapa stoi, B-054).
   - Przełącznik `?bench` uruchamia test 5 s.
   - Pozostałe regiony i domyślna mapa Sardynii bez zmian.

   **Gotowe, gdy:** mapa Sardynii pod `?render=canvas` ma te same miejsca, kartę, panel i adresy co dziś, a test 5 s daje 95% klatek poniżej 20 ms w Chrome, Firefoksie (gładzik) i Safari.

   **Stan (13 grudnia 2026): kod gotowy w `flat/canvas.ts`.** Do sprawdzenia zostały Firefox i Safari.
   - Kamera zostaje w `board-view.ts`. Płótno planszy jest puste i przezroczyste, łapie kliknięcia, a mapę rysuje płótno `.fm-cv` nad oknem planszy.
   - Wygląd jest z próby (`poc/style-poc.html`, diorama), czyli razem z ramą, światłem, szpilkami, tytułem i skrawkami z taśmą. Rysunki winiet pochodzą z `art.ts`, a ich nowy wygląd to krok 4.
   - Miejsca i ich rozmieszczenie liczy `layoutOf` w `flat/index.ts`, wspólny dla SVG i Canvas. Ozdoby mapy na Canvas są w `dio` w `flat/sardegna.ts`.
   - `?bench` działa tylko z `?render=canvas`. Wynik pokazuje się w prawym górnym rogu i trafia do `window.__bench`.
   - Wynik w Chrome bez okna (1440 × 900, DPR 1 i 2) i na telefonie (390 × 844, DPR 3): średnio 16,7 ms, 95% klatek poniżej 16,8 ms, żadnej klatki powyżej 33 ms. Klatki są ograniczone odświeżaniem 60 Hz.
4. **Winiety Sardynii w stylu dioramy** (B-013, po kroku 3). Winiety to figurki z białym brzegiem, cieniem u podstawy i wstawaniem. Etykiety stoją na skrawkach z taśmą, a do tego dochodzą szpilki miast, tytuł z wyciętych liter, rama i światło, według `NAKLEJKI.md`.
   **Gotowe, gdy:** arkusz porównawczy z § Sprawdzenie w `NAKLEJKI.md` przechodzi, a Szymon zatwierdzi wygląd.

   **Stan (14 grudnia 2026): kod gotowy, tylko pod `?render=canvas`.** Czeka na zatwierdzenie wyglądu przez Szymona.
   - Siedem winiet narysowanych od nowa w stylu dioramy: `VIG_DIO` w `art.ts` (od B-091 `art-dio.ts`), kolory jako klasy `d-*` w `flat.css`, podpięte w `dio.vig` w `sardegna.ts` (od B-091 `sardegna-board.ts`). Mapa SVG zostaje przy `VIG`; duża karta pokazuje od B-067 własne sceny wszystkich miejsc, więc winiet nie używa.
   - Rysunki są bez kresek, z produktem miejsca z przodu: bottarga w Cabras, culurgiones w Ogliastrze i zuppa gallurese na stole w Gallurze są nowe. Każda winieta ma najwyżej dwie ruchome rzeczy.
   - Biały brzeg, cień, cień u podstawy, pochylenie, wstawanie i etykiety z taśmą były już w `canvas.ts` z kroku 3. Rożen dostał własny brzeg i cień, więc za obracającym się prosięciem nie zostaje biała plama.
   - Cień winiet zostaje stały, niezależny od światła (`NAKLEJKI.md`, zasada 4).
   - Test 5 s w Chrome bez okna, przed i po zmianie (1440 × 900 przy DPR 1 i 2, 390 × 844 przy DPR 3): średnio 16,7 ms, 95% klatek poniżej 16,8 ms, żadnej klatki powyżej 33 ms. Klatki są ograniczone odświeżaniem 60 Hz. Firefox i Safari są do sprawdzenia, jak w kroku 3.
5. **Diorama domyślna na Sardynii.** Decyzja Szymona po krokach 3–4. Potem trzeba usunąć tymczasowe flagi testowe i sprawdzić, czy `base.ts` i `unfilter.ts` są jeszcze potrzebne.
   **Uwaga (17 grudnia 2026):** zatwierdzona pozycja B-110 usuwa mapę na Canvas (`?render=canvas`, `flat/canvas.ts`), na której stoją kroki 3–5. Czy diorama ma zostać domyślnym stylem (wtedy trzeba ją przenieść na SVG albo zostawić Canvas), czy zostaje obecny styl naklejek, a kroki 3–5 się zamyka, rozstrzyga Szymon. Do jego decyzji tekst kroków 3–5 zostaje bez zmian.
   **Stan (21 grudnia 2026): domyślna na Sardynii** (D-114, D-115), ale na SVG, nie na Canvas: `dio-paint.ts` rysuje teren i morze do obrazu spodu (`base.ts` na planszy, `dioCutout` w `src/map/seamless.ts` na mapie kraju), reszta to SVG jak dotąd. Wyłącznik: `?dio=off`. Do sprawdzenia zostają iPhone i Safari. Regiony z sąsiadami (`geo.region`) wymagają jeszcze maski granicy w `dio-paint.ts`.
6. **Kolejne regiony** w kolejności przyjętej w § Sprawy otwarte. Każdy region przechodzi tę samą drogę:
   - winiety w stylu dioramy;
   - sceny dużej karty, jeśli Szymon ich chce;
   - przegląd.

   Mapa z papieru jest domyślną planszą regionu, który dostaje płynne przybliżanie (D-035, 15 grudnia 2026): stolica trafia do `REGION_CITIES` razem z wpisem regionu w `SEAMLESS_REGIONS`, jak Matera, Bari, Neapol i Campobasso w B-103, a plansza 3×3 zostaje pod `?board3x3`. D-035 zastępuje wcześniejsze założenie, że o każdym regionie decyduje Szymon osobno.
7. **Mapy z papieru dla reszty Włoch** (B-123–B-127, decyzja 5). Po tym kroku każdy z 20 regionów będzie miał mapę z papieru: Sycylia przechodzi z pixel-artu na papier, a Dolina Aosty, Trydent-Górna Adyga, Friuli-Wenecja Julijska i Marche dostają pierwszą mapę. Plan dopisany 15 grudnia 2026 (B-123); fakty o kodzie według commitu 9d3c92d.

   **Stan kodu przed krokiem:**
   - Kliknięcie Doliny Aosty, Trydentu-Górnej Adygi, Friuli-Wenecji Julijskiej albo Marche na mapie Włoch, także ich stolicy, otwiera panel regionu z daniami: te regiony nie mają wpisu w `CAPITAL_OF_REGION` (`members.ts`), więc `goRegion` w `src/main.ts` woła `selectRegion`. Od B-153 `goRegion` robi w nich fokus wektorowy (`canFocus`, `enterFocus`, adres `#region/<kod>`: panel z daniami, bez listy miejsc), a `selectRegion` zostaje tylko z `?seamless=off`. Stolica ma kropkę zamiast herbu (`built` w `placeCapitals`), a panel regionu nie ma przycisku „Food capital” (`capitalOfRegion` w `src/panel.ts`). Adres `#explainer/capitals/aosta` otwierał Mediolan, bo nieznany klucz daje `CAPITAL_IDS[0]` (`cityId` w `capitals/index.ts`); od B-130 `route` w `src/main.ts` nie otwiera planszy dla klucza bez niej (stolica bez planszy albo nieznane id: mapa Włoch; danie takiego regionu: jego karta).
   - Dane: po 10 dań w `data/regions/02-valle-d-aosta.json`, `04-trentino-alto-adige.json`, `06-friuli-venezia-giulia.json` i `11-marche.json`; stolice z punktami w `REGION_CAPITALS` (`src/region-capitals.ts`: Aosta, Trento, Trieste, Ancona). Tych regionów nie ma w `CAPITAL_IDS`, `CITIES`, `PLOT_WHERE` ani w herbach (`SHIELDS` w `shields.ts`).
   - Generator geometrii (`scripts/flat-map/regions.mjs`) nie ma wpisów dla tych czterech regionów ani dla Sycylii (Sardynia i Kalabria mają własne generatory w `prototypes/`; Kalabria jest w repo od B-115, `prototypes/calabria-2d-src/gen.mjs`). `osm-places.json` ma Aostę, Trento, Bolzano, Triest, Udine, Pordenone, Gorycję, Anconę, Ascoli Piceno i Pesaro, a z Sycylii tylko Mesynę; brakujące punkty wpisuje się w `regions.mjs` jako [długość, szerokość].
   - Mapa z papieru opiera się na wpisie stolicy. `FlatRegion.city` (`regions/flat/region.ts`) to id miasta z `cities/`: z niego biorą się tagi (`createFlatBoard` czyta z miasta tylko `tags`) i punkty miejsc (`PLOT_WHERE[R.city]` albo `at` w miejscu). Mapę otwiera `build()` w `capitals/index.ts` dla stolicy z `REGION_CITIES` albo pod `?region`; dane ładuje `FLAT_LAZY` w `regions/index.ts`. Naklejki płynnego przybliżania otwierają `#explainer/capitals/<R.city>/<miejsce>` (`createStickers` w `src/map/seamless.ts`).

   **Wspólne zasady:**
   - Winiety według obecnego standardu naklejek z 12 grudnia 2026 (klocki w `kit.ts`, wzór: Pizzo i Tropea w `calabria.ts`), tak jak 13 map z `FLAT_LAZY`. Przejście na dioramę idzie dla nich tą samą drogą co dla pozostałych regionów (kroki 5 i 6); ten krok go nie przesądza.
   - Płynne przybliżanie według wzorca B-095 (`WIDOK-PLANSZY.md`, „Jak dodać kolejny region”): maska z `scripts/seamless-clip.mjs`, wpis w `SEAMLESS_REGIONS` (`src/main.ts`), naklejki z `vig` i punktem miejsca, herb stolicy gaśnie pod spodem.
   - Mapa z papieru jest domyślną planszą regionu (D-035), także tam, gdzie planszy 3×3 nie ma.
   - Kolejność jak w decyzji 5: B-124, B-125, B-126, B-127. B-125 zależy tylko od tego planu, więc zależności nie blokują jej przed B-124.

   **7a. Sycylia na papierze** (B-124; po B-106 i B-108).
   - **Geometria:** wpis `sicilia` w `regions.mjs` (ISTAT: `Sicilia`), wynik `regions/data/sicilia.flat.json`. `build.mjs` potrzebuje `d3-contour`, który od B-115 jest w `package.json`. Punkt wyjścia dla kadru to ramka pixel-artu (`BOX` w `sicilia-2d.ts`: 11,95–15,85° E, 36,45–38,9° N). Wyspy Liparyjskie muszą być w kadrze, bo miejsce `eolie` ma winietę (punkt Saliny w `PLOT_WHERE.palermo`: 14,87° E, 38,56° N). Czy mapa obejmuje pozostałe wyspy (Egady, Pantelleria, Pelagie), rozstrzyga B-124. Czubek Kalabrii będzie bladym arkuszem, tak jak Sycylia na mapie Kalabrii.
   - **Miejsca:** tagi planszy Palermo (`cities/palermo.ts`, 16 tagów). Pięć miejsc w samym Palermo (`TOWN` w `sicilia-2d.ts`: Ballarò, meusa, friggitoria, Cala, pasticceria) to pieczątki (`stamp`, `short`), jak trzy miejsca Catanzaro. Jedenaście pozostałych ma punkty w `PLOT_WHERE.palermo` i dostaje winiety.
   - **Winiety:** 12 rysunków pixel-artu (`sicilia-2d-marks.ts`: Palermo i jedenaście miejsc) to piksele, więc winiety trzeba narysować od nowa. Rysunek pixel-artu podpowiada znak miejsca, a znak i produkt mają się zgadzać z tekstem tagu (`NAKLEJKI.md`, zasada 9).
   - **Duża karta:** `openFlatCard`, jak na innych mapach z papieru. Bez własnych scen karta pokazuje winietę w powiększeniu (`sceneVignette`). Od B-236 (22 grudnia 2026) własną scenę ma każde miejsce z winietą na mapie, we wszystkich 20 regionach (`regions/flat/<region>-board.ts`, `scenes/`, wspólne postacie w `scenes/figures.ts`); winieta miasta zostaje przy pieczątkach dań w stolicach.
   - **Pixel-art za flagą** (decyzja 5). Za flagą zostają `sicilia-2d.ts`, `sicilia-2d-marks.ts` i zbliżenia z dawnej planszy Palermo (`closeup2d`). Nazwa flagi to propozycja do B-124: `?pixel` (dziś nieużywana). Po B-108 Sycylia nie ma już `?island3d` ani `?hd`, więc `sicily2d()` w `regions/index.ts` (dziś: brak `?island3d` i `?hd`) staje się sprawdzeniem tej flagi w `DEFS.palermo` i w `closeup()`. Bez flagi mapa z papieru Sycylii musi dostać z `closeup()` null, jak Sardynia (`regions/index.ts`, linia 144): inaczej `closeup('palermo', …)` przechodzi dalej do `OLD_PLOTS.palermo` (linia 145) i `SCENE_OF.palermo` (linie 146–149) i kładzie zbliżenia na mapie z papieru. Jeśli B-108 usunie te gałęzie razem z Sycylią 3D, B-124 sprawdza, że nic z nich nie zostało. Stan po B-108: gałęzie `OLD_PLOTS`, `SCENE_OF` i `sicily2d()` usunięto, `DEFS.palermo` i `closeup('palermo', …)` (`closeup2d`) są bezwarunkowe, a `closeup()` zwraca null dla reszty. Mapa z papieru idzie jak pozostałe przez `FLAT_LAZY`, więc plansza i płynne przybliżanie pobierają ten sam kawałek (D-035); `regionModel` bierze `DEFS` przed `FLAT_LAZY`, więc `DEFS.palermo` musi działać tylko pod flagą. `?board3x3` dalej otwiera planszę Palermo 3×3 (D-001).
   - **Warstwy pixel-artu** (produkty sezonowe jako piktogramy, auta, promy, dym nad Etną): co z nich przechodzi na papier, rozstrzyga B-124. Mapy z papieru mają dziś tylko ozdoby (`decor`: kompas, skala, łodzie, szczyty).
   - **Płynne przybliżanie** według wzorca B-095 zamiast georeferencji pixel-artu (B-097 odrzucona): maska `node scripts/seamless-clip.mjs 19 sicilia`, wpis `'19'` w `SEAMLESS_REGIONS`. Za Cieśniną Mesyńską leży Kalabria ze spodem z papieru: do sprawdzenia zrzutami przy ×8–×12, czy dwa spody i pas `GAP_KM` zostawiają w cieśninie szczelinę albo zachodzą na siebie (por. klin morza w B-103).
   - **B-098:** prostokąt zbliżenia (`insetBounds` w `capitals/index.ts`) jest tylko na mapie pixel-art, bo `closeup()` daje zbliżenie na mapie 2D tylko Sycylii (mapy z papieru dostają null). Od B-098 `pinHidden` sprawdza `insetBounds ?? tagBounds`. Po B-124 dotyczy to tylko mapy za flagą.

   **Gotowe, gdy:** domyślna mapa Sycylii to mapa z papieru z 16 miejscami planszy Palermo (11 winiet i 5 pieczątek), z dużą kartą, panelem i adresami miejsc. Flaga pokazuje pixel-art ze zbliżeniami jak dziś, a `?board3x3` planszę 3×3. Płynne przybliżanie przechodzi kroki 3 i 6 wzorca z `WIDOK-PLANSZY.md` (dopasowanie konturów, zrzuty, pomiar klatek). Kontrola przed oddaniem (niżej) przechodzi.

   **Stan (21 grudnia 2026): zrobione w B-124** (PR do przeglądu). Mapa z papieru jest domyślna: `scripts/flat-map/regions.mjs` (wpis `sicilia`; nowe pole `keep` w `build.mjs` odcina Wyspy Pelagie, w kadrze zostają Liparyjskie, Ustica, Egady i Pantelleria), `regions/data/sicilia.flat.json`, `regions/flat/sicilia.ts` (12 winiet: miasto i 11 miejsc, 5 pieczątek Palermo, bez własnych scen dużej karty), maska `src/map/clip/sicilia.json`, wpisy `'19'` w `SEAMLESS_REGIONS` i `CARD_DATA`. Flaga to `?pixel` (`PIXEL` w `src/demo-flags.ts`): `DEFS.palermo` i `closeup()` działają tylko z nią, a `SEAMLESS_REGIONS['19']` znika. Warstwy pixel-artu (produkty sezonowe, auta, promy, dym) zostają tylko za flagą. Stan na 17 grudnia 2026 (przed B-124): B-124 idzie po B-106, a cały łańcuch płynnego przybliżania (poprawki Kalabrii B-102 i paczki B-104–B-106; B-104 i B-105 scalone, B-106 gotowa w PR; paczki B-103–B-106 domykają płynne przybliżanie i mapę z papieru jako domyślną planszę dla 13 regionów, B-096 i B-004) czeka na werdykt próby B-114, czyli wybór sposobu rysowania mapy z papieru od oddalenia do pełnej planszy, z pomiarem w Safari na iPhonie. Po B-106 idą też 7c i, za nią, 7d.

   **7b. Treść czterech regionów** (B-125; po B-123). Tylko ramy; miejsc i faktów ten plan nie wybiera.
   - **Ile:** 5–7 miejsc na region (liczba z pozycji B-125). Każde w kształcie tagu planszy (`TagInfo` w `engine.ts`: `id`, nazwa „miejsce · co”, tekst, dania, `more`, źródła) i z punktem [długość, szerokość].
   - **Źródła:** jak przy Catanzaro (PLAN-ROZWOJU § 21): otwarte hasła it.wikipedia i źródła dań z `data/regions/`. Dania tylko z bazy (pliki wyżej). Punkt (`coords`) mają dziś 3 dania Doliny Aosty, 1 Trydentu-Górnej Adygi, 2 Friuli-Wenecji Julijskiej i 1 Marche; pozostałe mają prowincje albo cały region.
   - **Motywy:** jeden na region (PLAN-ROZWOJU § 21, zasada 3). Punkt wyjścia to § 21, „Motywy pozostałych mniejszych regionów”. Dolina Aosty: alpejskie hale z fontiną, lardo z Arnad, mocetta. Marche: Ancona, oliwki z Ascoli, makaron z Campofilone. Dla Trydentu-Górnej Adygi i Friuli-Wenecji Julijskiej repo motywu nie podaje (§ 21 wymienia tylko stolice Trento i Trieste): do ustalenia w B-125.
   - **Zapis:** gdzie zapisać miejsca, ustala B-125; B-126 ma je przepisać do kodu bez zmian.
   - **Akceptacja:** Szymon akceptuje miejsca i motywy przed rysowaniem.

   **Gotowe, gdy:** każdy z czterech regionów ma motyw i 5–7 miejsc z daniami z bazy, punktem i źródłem każdego faktu, a Szymon je zaakceptował.

   **Stan (16 grudnia 2026): propozycja w `src/explainers/capitals/regions/flat/four-regions.ts`, czeka na akceptację Szymona** (lista „do akceptacji” na górze pliku: motywy i 25 miejsc). Plik nie jest jeszcze nigdzie importowany.

   **7c. Paczka 5: Dolina Aosty, Trydent-Górna Adyga, Friuli-Wenecja Julijska** (B-126; po B-125 i B-106).
   - **Geometria:** wpisy w `regions.mjs` (ISTAT: `Valle d'Aosta/Vallée d'Aoste`, `Trentino-Alto Adige/Südtirol`, `Friuli-Venezia Giulia`), wynik `regions/data/<region>.flat.json`. Do tego plik regionu `regions/flat/<region>.ts` (`REGION`, `LEDE`, `ALT`, bez scen, jak 13 map z `FLAT_LAZY`) i wpis w `FLAT_LAZY`.
   - **Miejsca i winiety:** z B-125, winiety według standardu naklejek, duża karta (`openFlatCard`, winieta w powiększeniu).
   - **Wejście bez planszy stolicy.** Plansz 3×3 dla tych stolic nie robimy (D-001; B-038 zostaje „później”). Wejście ma działać jak przy innych mapach: region i stolica na mapie Włoch (`goRegion`), przycisk „Food capital” w panelu regionu (`capitalOfRegion`) i w karcie dania (`CAPITAL_OF` w `panel.ts`), adres z miejscem, naklejki (klucz `${R.city}/${id}`) i pasek na telefonie. Dwa sposoby wynikające z kodu:
     1. **Wpis miasta bez planszy.** Stolica w `CAPITAL_IDS`, `CITIES`, `CAPITAL_OF_REGION` i `REGION_CITIES` tylko jako nośnik tagów z B-125 i adresów, bez kafla i działek. Panel, pasek, karta, `FLAT_LAZY`, `SEAMLESS_REGIONS` i naklejki działają wtedy bez zmian. Koszty:
        - `City.build` jest w typie wymagane (`engine.ts`);
        - `?board3x3` i nieudane wczytanie mapy (`lazyFlat` daje wtedy undefined) budują planszę 3×3 przez `engineFor(city).createBoard`, więc taki wpis musi zawsze dostać mapę z papieru;
        - w `?design=voxel` wioski z działek liczą `renderPlotPixels` w `sprites.worker.ts` i `renderPlotSprites` w `map-plots.ts` (gdy worker się nie wczyta), więc takie miasta trzeba w nich pominąć;
        - stolica trafia do zakładek miast (`tabs` z `CAPITAL_IDS`);
        - `SHIELDS` i `CAPITAL_NAMES` to `Record<CapitalId, …>`, więc każda stolica potrzebuje herbu albo wyjątku z kropką.
     2. **Mapa kluczowana regionem.** Tagi i dania w samym `FlatRegion` (punkty przez `at`, bez `PLOT_WHERE`), a objaśnienie otwiera mapę po kluczu regionu zamiast id miasta. Bez udawanego miasta, zakładki i pytania o `?board3x3`. Koszt: `capitals/index.ts` jest napisany wokół `CapitalId` (`cityId` i `CITIES[cityId]` w panelu, kartach, `openDish` i zakładkach), tak samo `phone-strip.ts`, `cityOf` i `goRegion` w `main.ts`, `CAPITAL_OF` i `scripts/check-data.ts`. Potrzebny jest nowy klucz w adresie i w naklejkach, a sprawdzić trzeba wszystkie 16 stolic.

     Propozycja: sposób 1, bo zmienia mniej wspólnego kodu, a jego koszty da się wyliczyć z góry. Wybór zapada przy B-126.
   - **Płynne przybliżanie:** maski i wpisy `'02'`, `'04'`, `'06'` w `SEAMLESS_REGIONS`.
   - **Granica państwa:** wszystkie trzy regiony graniczą z zagranicą (Francja, Szwajcaria, Austria, Słowenia), a Dolina Aosty i Trydent-Górna Adyga nie mają morza. `seamless-clip.mjs` odejmuje od pasa 6,5 km wokół regionu tylko inne regiony z `regions.topo.json`, czyli regiony Włoch, więc przy granicy państwa maska sięga 6,5 km za granicę, gdzie mapa kraju nic nie rysuje. Do rozstrzygnięcia przy B-126; ten sam przypadek pojawi się wcześniej przy Ligurii, Piemoncie i Lombardii (B-105) i Wenecji Euganejskiej (B-106). Na wybrzeżu Friuli i Wenecji Euganejskiej będzie klin morza jak w B-103 („Pułapki” w `WIDOK-PLANSZY.md`).

   **Gotowe, gdy:** trzy mapy są domyślne dla swoich regionów i otwierają się wszystkimi wejściami z punktu wyżej. Kontrola przed oddaniem przechodzi, z tym że zamiast planszy pod `?board3x3` (tych plansz nie ma) sprawdza się, że `?board3x3` i nieudane wczytanie mapy nie otwierają pustej planszy. Płynne przybliżanie przechodzi kroki 3 i 6 wzorca, razem ze zrzutami przy granicy państwa.

   **Stan (21 grudnia 2026): zrobione w B-126, czeka na przegląd i merge.** Wybrany sposób 1 (wpis miasta bez planszy): `aosta`, `trento` i `trieste` w `CAPITAL_IDS`, `CITIES`, `CAPITAL_OF_REGION`, `REGION_CITIES` i `FLAT_LAZY`, lista `BOARDLESS` w `capitals/members.ts` (jej pilnują `?board3x3`, nieudane wczytanie mapy, worker i `map-plots.ts`), `SHIELDS` jako `Partial` (kropka zamiast herbu na mapie Włoch). Mapy `regions/flat/aosta.ts`, `trentino.ts`, `friuli.ts`, wpisy w `regions.mjs`, maski, wpisy w `SEAMLESS_REGIONS` i `CARD_DATA`. Opis i pomiary: `WIDOK-PLANSZY.md`, „Paczka 5”. Marche (7d) dostaje to samo wejście: `marche` w `BOARDLESS`.

   **7d. Paczka 6: Marche** (B-127; po B-126). Jak 7c: wpis w `regions.mjs` (ISTAT: `Marche`), `regions/flat/marche.ts`, miejsca z B-125, wejście tym sposobem, który wybrał B-126, i wpis `'11'` w `SEAMLESS_REGIONS`. Marche graniczy z pięcioma regionami z mapą z papieru (Emilia-Romania, Toskania, Umbria, Lacjum, Abruzja), a na wybrzeżu z Emilią-Romanią i Abruzją, więc przy obu końcach granicy na wybrzeżu będzie klin morza, chyba że wcześniej poprawi go B-128. Przy San Marino maska ma ten sam kłopot z granicą państwa co w 7c.

   **Gotowe, gdy:** jak w 7c, dla Marche.

   **Stan (21 grudnia 2026): zrobione w B-127, czeka na przegląd i merge.** Wejście sposobem 1 jak w 7c (`ancona` w `BOARDLESS`), mapa `regions/flat/marche.ts`, maska bez zmian w skrypcie (San Marino jest już w `LAND`). Klin morza na końcach granicy na wybrzeżu zostaje (B-128). Opis: `WIDOK-PLANSZY.md`, „Paczka 6”.

**Kontrola przed oddaniem** (z `MAKIETY-REGIONOW.md`, dostosowana do map 2D):

- każde miejsce regionu: wskazanie, przybliżenie i duża karta;
- tryb nocny;
- `?board3x3` i `?region`;
- telefon: pasek kart (`?phone=cards` usunięto w B-109, D-040);
- konsola bez błędów, `npm run build`.

## Spód z papieru całych Włoch (domyślnie; `?relief=off` wyłącza, B-203, B-209)

Pierwszy krok B-201 (mapa kraju od wczytania jako papier): mapa kraju rysuje pod regionami wybrzeże i 5 arkuszy wysokości (progi 150, 400, 800, 1300 i 2000 m; kolory `.p0`–`.p5` jak w mapach regionów), a regiony są nad nim przezroczyste, z cienkim obrysem; najechanie i wybór zalewają region półprzezroczystym kolorem. Od B-209 (krok 2) spód jest domyślny: `?relief=off` przywraca dawny wygląd (do porównania), stare `?relief` działa jak włączony. W paszporcie i nitce kolory regionów leżą na spodzie: regiony ze spróbowanym daniem i regiony nitki z kryciem 0,8, więc rzeźba prześwituje, a przygaszone z kryciem 0,92, żeby zostały od nich wyraźnie inne. Dane spodu ładują się dopiero, gdy widać mapę kraju: wejście na `#plan` albo objaśnienie na pełnym ekranie odkłada je do zamknięcia. Dane to `src/map/data/country-relief.json` (ok. 170 kB), wygenerowane `node scripts/flat-map/country.mjs` (kafle Tilezen Terrain Tiles terrarium zoom 7 z `.geo-cache/`, atrybucja według warunków Tilezen/Mapzen dla danych wysokości; granice ISTAT z openpolis/geojson-italy, CC-BY; jeziora Natural Earth, domena publiczna); rysuje je `src/map/relief.ts` raz, jako 6 ścieżek bez filtrów, przeliczanych tylko przy zmianie rozmiaru okna. Fokus regionu zostaje bez zmian (krok 3 B-201, po werdykcie B-114).

## Sprawy otwarte

- **Kolejność regionów** (propozycja do decyzji Szymona, nie przesądzenie):
  1. Sardynia jako wzór silnika i stylu (kroki 3–5).
  2. Kalabria: jest już domyślna, a jej winiety powstały według standardu z 12 grudnia.
  3. Sąsiedzi z południa, których już widać jako blady arkusz na mapie Kalabrii: Basilicata, Kampania, Apulia.
  4. Środek: Lacjum, Toskania, Umbria, Abruzja, Molise.
  5. Północ: Lombardia, Piemont, Emilia-Romania, Wenecja Euganejska, Liguria.

  Inne możliwe kryteria: liczba miejsc na planszy stolicy, gotowość winiet albo to, które regiony pojawią się wkrótce w postach. Sycylia i cztery regiony z kroku 7 wejdą do tej kolejności, gdy będą miały mapy z papieru.
- **Sycylia: rozstrzygnięte** (15 grudnia 2026, D-050). Przechodzi na papier, a ta mapa będzie domyślna (B-124, krok 7). Pixel-art zostaje za flagą; nazwa to propozycja do B-124, np. `?pixel`. Do B-124 domyślny jest pixel-art.
- **Sześć scen Sardynii z 90ca666.** Podłączone w obecnym stylu (D-024, B-067). Otwarte zostaje, czy po przejściu na dioramę trzeba je przerysować (próba ma scenę Cabras w stylu dioramy).
- **Makieta Kalabrii poza repo.** Generator `prototypes/calabria-2d-src/` jest w repo od B-115, a `d3-contour` w `package.json`; geometria Sycylii i czterech regionów z kroku 7 nie czeka już na generator. Zbudowana makieta `prototypes/calabria-2d.html` leży dalej tylko w głównym katalogu roboczym, nieśledzona; da się ją odtworzyć przez `build.mjs` (wynik identyczny). O niej decyduje Szymon.
- **Telefon:** oddalanie gestem czasem otwierało widok wszystkich kart (B-053). W aplikacji nic nie otwiera kart na gest dwoma palcami: w emulacji Chrome (390 × 844) duża karta i rozwinięty pasek otworzyły się 0 razy na 8 prób w każdym wariancie, przed zmianą i po niej. Najbardziej prawdopodobna przyczyna (niesprawdzona na iPhonie): szczypanie trafiało do przeglądarki zamiast do mapy, a ściśnięcie strony w Safari na iPhonie otwiera przegląd kart przeglądarki. Działo się tak, gdy jeden palec zaczął przesuwać mapę przed dotknięciem drugiego albo gdy palec leżał na pasku kart lub przycisku. Ściśnięcia strony Chrome nie pokazuje, więc miarą jest rozsunięcie palców: przed zmianą w tych sytuacjach przybliżała się cała strona (8 na 8 prób), po zmianie (`touch-action: pan-x pan-y` na `.cp-strip`, `phone-strip.css`) w żadnej. Bez zmian zostają `?phone=cards` (usunięty w B-109) i plansze 3×3 na telefonie (szczypanie przybliża tam całą stronę, bo plansza nie ma własnego) oraz telefon w poziomie (szerokość od 700 px to układ komputera, bez paska kart). Do sprawdzenia na prawdziwym iPhonie.
- **Licencja wysokości:** kafle Tilezen wymagają podpisu źródeł, a warunków użycia komercyjnego nie potwierdzono (jak w `PLAN-MODEL-OSM.md` § Otwarte sprawy).
