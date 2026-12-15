# Plan: mapy regionów z papieru

*13 grudnia 2026. Stan kodu na commit 90ca666. Zastępuje `MAKIETY-REGIONOW.md` i `PLAN-SYCYLIA.md`, które opisują makiety 3D. Zasady wyglądu winiet i mapy są w `NAKLEJKI.md`. Odhaczaj kroki i dopisuj „Stan” pod krokiem, tak jak w innych planach.*

Numery B-… i D-… w nawiasach to pozycje i decyzje z backlogu produktu, który jest prowadzony poza tym repo.

## Po co

Od 11 grudnia 2026 płaskie mapy 2D zastępują makiety 3D: najpierw Sycylia w pixel-arcie (9df3280), tego samego dnia Sardynia z papieru (b2c240c), 13 grudnia Kalabria i mapy z papieru dla pozostałych stolic z planszą (90ca666). W tych dniach praca szła prawie wyłącznie w 2D: rysunki miejsc na Sycylii (8d57177, 9988119, 028c684), duża karta miejsca na Sardynii (d5bb865…89ecf60) i szybsze przybliżanie (90ca666). Do dziś ten wątek nie miał planu, a plany makiet opisywały stan sprzed zmiany.

Ten plik zbiera stan map z papieru, decyzje, kolejne kroki i sprawy do rozstrzygnięcia.

## Decyzje

1. **Mapa z papieru 2D jest standardem map regionów** (Szymon, 13 grudnia 2026; D-001).
   - Makiety 3D (`?island3d`, `?hd`) zostają w kodzie, ale nie dostają nowych prac.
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

## Stan

### Które regiony i jak się je otwiera

Domyślny widok wybiera `REGION_CITIES` w `capitals/index.ts`, a mapy regionów są opisane w `DEFS` i `FLAT_LAZY` w `regions/index.ts`.

| Region (stolica) | Domyślnie | Inne widoki |
| --- | --- | --- |
| Sycylia (Palermo) | płaska mapa w pixel-arcie, `regions/sicilia-2d.ts` (od 9df3280) | `?island3d` albo `?hd`: makieta 3D; `?board3x3`: plansza 3×3 |
| Sardynia (Cagliari) | mapa z papieru, `regions/flat/sardegna.ts` (od b2c240c) | `?island3d`: makieta 3D; `?board3x3`: plansza 3×3 |
| Kalabria (Catanzaro) | mapa z papieru, `regions/flat/calabria.ts` (od 90ca666) | `?board3x3`: plansza Catanzaro; makiety 3D nie ma |
| 13 pozostałych stolic z planszą | plansza 3×3 | `?region`: mapa z papieru |

Mapy pod `?region` (`FLAT_LAZY`, dane każdej ok. 250 kB ładują się osobno): Apulia (Bari), Kampania (Neapol), Toskania (Florencja), Lombardia (Mediolan), Piemont (Turyn), Emilia-Romania (Bolonia), Wenecja Euganejska (Wenecja), Lacjum (Rzym), Liguria (Genua), Abruzja (L’Aquila), Molise (Campobasso), Umbria (Perugia), Basilicata (Matera). Regiony bez planszy stolicy (Dolina Aosty, Trydent-Górna Adyga, Friuli-Wenecja Julijska, Marche) nie mają mapy.

### Sycylia: pixel-art, nie papier

Mapa Sycylii powstała przed mapami z papieru i ma inny styl:

- 12 rysunków miejsc w pikselach (`sicilia-2d-marks.ts`);
- ruch w 12 klatkach na sekundę: auta na autostradach, promy, łodzie i dym nad Etną;
- produkty sezonowe jako piktogramy.

Kliknięte miejsce otwiera nad mapą działkę z dawnej planszy Palermo (`closeup2d`). Dużej karty Sycylia nie ma.

### Mapy z papieru (`regions/flat/`)

- **Jak działa:** `flatBoard(region)` w `index.ts` daje silnikowi planszę, która udaje zwykłą planszę (`Board`), tak jak mapa Sycylii. Płótno jest puste, a nad nim leży SVG tej samej wielkości. Dzięki temu przybliżanie, gesty, panel z miejscami, pasek kart na telefonie i adresy miejsc działają jak przy makiecie. Mapa nie ma obrotu, a NIGHT kładzie na nią granatową zasłonę.
- **Ustawienia regionu:** typ `FlatRegion` (`region.ts`), po jednym pliku na region. W pliku są geometria, winiety, miejsca, podpisy, ozdoby i sceny.
- **Rysunki:** wspólne klocki winiet są w `kit.ts`, winiety Sardynii, ozdoby i `sceneVignette` w `art.ts`, a kolory i ruch to klasy w `flat.css`.
- **Geometria** (wybrzeże i arkusze wysokości z kafli Tilezen, granica ISTAT jako maska kolorowych arkuszy):
  - Sardynia: `prototypes/sardegna-2d-src/` (`gen.mjs`, potem `flat.mjs`);
  - Kalabria: `prototypes/calabria-2d-src/`, którego nie ma w repo;
  - pozostałe regiony: `scripts/flat-map/build.mjs`, który wymaga `d3-contour` spoza `package.json`.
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

Kliknięte miejsce na mapie z papieru otwiera nad stroną dużą kartę (`openFlatCard` w `flat/index.ts`, d5bb865…89ecf60). Na karcie są:

- scena miejsca;
- dania z przyciskami „Tried it / Want to try”;
- dłuższe fakty i źródła;
- pieczątka regionu z paszportu;
- przejście do sąsiednich miejsc strzałkami w karcie, klawiszami ← → albo przesunięciem palcem.

Karta otwiera się też w trybie `?phone=cards`.

Mechanizm karty jest wspólny dla wszystkich map z papieru: Sardynii, Kalabrii i map pod `?region`. Własne sceny mają Sardynia (wszystkie miejsca, B-067) i Kalabria (Osteria, Salumeria i Forno w Catanzaro, B-036); numerowane znaczniki na scenach (`hotspots`) mają tylko część z nich. W pozostałych miejscach karta pokazuje winietę z mapy w powiększeniu (`sceneVignette`).

Sceny Sardynii (`scenes` w `sardegna.ts`) są podłączone we wszystkich 9 miejscach:

- **od 12 grudnia 2026 (3):** ognisko pasterzy (`scenePastori` w `art.ts`, od B-091 w `flat/scenes/pastori.ts`), laguna Cabras i Gavoi (`flat/scenes/`); Szymon zatwierdził rysunki Cabras i Gavoi;
- **podłączone w B-067 (6):** Barbagia, Gallura, Ogliastra oraz trzy pieczątki w Cagliari: Mercato, Trattoria i Pasticceria (`flat/scenes/`, narysowane w 90ca666 i do B-067 nieimportowane). Wcześniej karty Barbagii, Ogliastry i Gallury pokazywały winietę miejsca, a karty pieczątek winietę samego miasta (Castello). Rysunki są bez zmian i bez znaczników (`hotspots`) na scenach. Nie ma zapisu, że Szymon je oglądał.

### Tymczasowe flagi testowe (90ca666)

Flagi są w `flat/index.ts` (`TEST_Q`) i mają zniknąć, gdy skończą się testy w Firefoksie:

| Flaga | Co robi |
| --- | --- |
| `?nofx` | mapa bez filtrów SVG |
| `?noanim` | bez ruchu |
| `?noscale` | przybliżanie bez skalowania obrazu w trakcie gestu |
| `?oldfx` | stare filtry SVG zamiast rysunku z `unfilter.ts` i bez obrazu spodu |
| `?nograin` | bez ziarna papieru |
| `?svghide` | na czas gestu bez SVG, widać tylko obraz spodu |

### Makiety 3D

Kod makiet zostaje: `regions/sardegna.ts`, `regions/sicilia.ts`, sceny w `regions/scenes/` i `regions/scenes-sicilia/`, `?hd` i `?scenes`. Sprawy otwarte z `MAKIETY-REGIONOW.md` i `PLAN-SYCYLIA.md` są odłożone (B-034, B-049).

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
6. **Kolejne regiony** w kolejności przyjętej w § Sprawy otwarte. Każdy region przechodzi tę samą drogę:
   - winiety w stylu dioramy;
   - sceny dużej karty, jeśli Szymon ich chce;
   - przegląd.

   Czy mapa z papieru regionu spod `?region` ma zastąpić domyślną planszę 3×3 (dopisanie stolicy do `REGION_CITIES`), decyduje Szymon dla każdego regionu osobno; decyzja z 13 grudnia mówi tylko, że plansze 3×3 zostają.

**Kontrola przed oddaniem** (z `MAKIETY-REGIONOW.md`, dostosowana do map 2D):

- każde miejsce regionu: wskazanie, przybliżenie i duża karta;
- tryb nocny;
- `?board3x3` i `?region`;
- telefon: pasek kart i `?phone=cards`;
- konsola bez błędów, `npm run build`.

## Sprawy otwarte

- **Kolejność regionów** (propozycja do decyzji Szymona, nie przesądzenie):
  1. Sardynia jako wzór silnika i stylu (kroki 3–5).
  2. Kalabria: jest już domyślna, a jej winiety powstały według standardu z 12 grudnia.
  3. Sąsiedzi z południa, których już widać jako blady arkusz na mapie Kalabrii: Basilicata, Kampania, Apulia.
  4. Środek: Lacjum, Toskania, Umbria, Abruzja, Molise.
  5. Północ: Lombardia, Piemont, Emilia-Romania, Wenecja Euganejska, Liguria.

  Inne możliwe kryteria: liczba miejsc na planszy stolicy, gotowość winiet albo to, które regiony pojawią się wkrótce w postach.
- **Sycylia.** Zostaje w pixel-arcie czy przechodzi na papier w stylu dioramy? Dziś to jedyna domyślna mapa 2D w innym stylu i bez dużej karty.
- **Sześć scen Sardynii z 90ca666.** Podłączone w obecnym stylu (D-024, B-067). Otwarte zostaje, czy po przejściu na dioramę trzeba je przerysować (próba ma scenę Cabras w stylu dioramy).
- **Generator Kalabrii poza repo.** `prototypes/calabria-2d-src/` i `prototypes/calabria-2d.html` leżą tylko w głównym katalogu roboczym, nieśledzone. `d3-contour` dla `scripts/flat-map/build.mjs` nie jest w `package.json`.
- **Telefon:** oddalanie gestem czasem otwierało widok wszystkich kart (B-053). W aplikacji nic nie otwiera kart na gest dwoma palcami: w emulacji Chrome (390 × 844) duża karta i rozwinięty pasek otworzyły się 0 razy na 8 prób w każdym wariancie, przed zmianą i po niej. Najbardziej prawdopodobna przyczyna (niesprawdzona na iPhonie): szczypanie trafiało do przeglądarki zamiast do mapy, a ściśnięcie strony w Safari na iPhonie otwiera przegląd kart przeglądarki. Działo się tak, gdy jeden palec zaczął przesuwać mapę przed dotknięciem drugiego albo gdy palec leżał na pasku kart lub przycisku. Ściśnięcia strony Chrome nie pokazuje, więc miarą jest rozsunięcie palców: przed zmianą w tych sytuacjach przybliżała się cała strona (8 na 8 prób), po zmianie (`touch-action: pan-x pan-y` na `.cp-strip`, `phone-strip.css`) w żadnej. Bez zmian zostają `?phone=cards` i plansze 3×3 na telefonie (szczypanie przybliża tam całą stronę, bo plansza nie ma własnego) oraz telefon w poziomie (szerokość od 700 px to układ komputera, bez paska kart). Do sprawdzenia na prawdziwym iPhonie.
- **Licencja wysokości:** kafle Tilezen wymagają podpisu źródeł, a warunków użycia komercyjnego nie potwierdzono (jak w `PLAN-MODEL-OSM.md` § Otwarte sprawy).
