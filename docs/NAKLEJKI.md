# Diorama z papieru: standard map z papieru

Pierwsza wersja z 12 grudnia 2026 opisywała naklejki (wzór: Pizzo i Tropea w `calabria.ts`). 13 grudnia 2026 Szymon wybrał nowy styl po próbie czterech stylów na mapie Sardynii: dioramę z papieru. Ten plik opisuje ją zamiast naklejek. Standard dotyczy map z papieru w `regions/flat/` (mapa, winiety, etykiety, rama) i dużej karty miejsca.

**Wzór:** strona próby stylów `style-poc.html` z 13 grudnia 2026. Leży w folderze `poc/` produktu w fabryce projektów (repo `project-maker`), poza tym repo. Oglądać ją trzeba w zakładce „Diorama z papieru”, ze wszystkimi przełącznikami włączonymi i światłem „złota godzina”. Kod rysowania jest w `poc/src/template.html`:

- `STYLES.diorama`: `drawSea`, `drawSheet`, `drawLabels`, `sprite`, `label`, `drawPlace` i paleta `pal`;
- `LIGHT`: światło;
- `OPT`: przełączniki;
- `buildFrame`: rama.

Liczby niżej pochodzą z tego kodu. Na mapie 1 jednostka = 1 km, jak w `regions/flat/`.

**Stan kodu:** domyślna jest wszędzie płaska mapa z papieru (decyzja Szymona, 25 grudnia 2026). Osiem regionów (Piemont, Lombardia, Wenecja Euganejska, Toskania, Lacjum, Kampania, Sycylia, Sardynia) ma na niej od 28 grudnia 2026 oprawę z dioramy (B-277): ramę, roślinę w rogu i winiety `*-dio.ts`. Od 29 grudnia winiety `*-dio.ts` mają też Liguria, Emilia-Romania, Apulia i Kalabria. Pozostałe osiem ma ramę i roślinę, a winiety zwykłe. Lista regionów z winietami: `dio-vigs.ts`; flaga oprawy: `DECOR` w `src/demo-flags.ts`, `?dio=off` ją wyłącza; `DIO_REGIONS`: regiony z terenem dla `?dio=on`. Teren i morze dioramy (`dio-paint.ts`) działają tylko z `?dio=on`; bez flagi ich kod się nie wczytuje. Wcześniej, od 21 grudnia 2026, diorama była domyślna na Sardynii (decyzja Szymona, D-114), na planszy i w płynnym przybliżaniu mapy kraju (tam rama tylko w fokusie regionu). Rysuje ją SVG, a teren i morze to obraz z `dio-paint.ts`. Bez paralaksy, wstawania i kołysania figurek (są tylko na Canvas). 22 grudnia 2026 doszła Sycylia (B-246), a 25 grudnia jej winiety w tym stylu (`sicilia-dio.ts`); ląd sąsiada za morzem (Kalabria) to blady arkusz (`splitCoast` w `dio-paint.ts`), a granica na lądzie wymaga jeszcze maski. Region może mieć własne ramy (`frames`, losowane przy wejściu, `frame.ts`): Sycylia ma majolikę w kolorach Caltagirone, samą albo z cytrynami. W lewym dolnym rogu ramy rośnie klikalna roślina regionu (`src/region-plant.ts`, prototyp B-251: opuncja). Pozostałe mapy w repo wciąż wyglądają według naklejek z 12 grudnia (SVG, `unfilter.ts`, `base.ts`). Przejście opisuje `PLAN-MAPY-PAPIER.md`, kroki 3–5:

- silnik na Canvas, najpierw Sardynia za `?render=canvas` (B-056): zrobione;
- winiety Sardynii w nowym stylu (B-013): zrobione (`VIG_DIO` w `art-dio.ts`, dokłada je `dio-vigs.ts`); z `?dio=off` mapa ma `VIG`; duża karta Sardynii pokazuje od B-067 własne sceny wszystkich miejsc, a nie winiety.

Winieta to rysunek w polu 100 × 80 jednostek z podstawą na y = 80; próba używa pola 120 × 100 z ziemią na y ≈ 84. Duża karta pokazuje winietę w powiększeniu (`sceneVignette`), jeśli miejsce nie ma własnej sceny.

## Zasady

1. **Arkusze z grubością.** Każdy pas wysokości (wybrzeże i kolejne progi) to osobny arkusz kartonu.
   - Grubość widać tylko po stronie cienia. Pod arkuszem leżą trzy kopie jego kształtu w kolorze arkusza przyciemnionym o 42%, przesunięte o 0,3, 0,6 i 0,9 km w kierunku cienia.
   - Arkusz rzuca miękki cień na arkusz niżej (przy złotej godzinie: przesunięcie 2,3 km na wschód i 1 km na południe, rozmycie 3 km).
   - Na arkuszu leży ziarno papieru (szum, mnożenie 16%) i włókna kartonu (nakładka 18%).
   - Wyższe arkusze przy przybliżaniu lekko zbliżają się do oka (paralaksa: współczynnik `1 + h · 0,0026 · (skala / skala całości)^0,8` dla arkusza na wysokości h).
2. **Postrzępiony brzeg.** Krawędź cięcia to białe włókna, a nie gładka linia.
   - Wzór włókien (`FIBRES_W`) to 700 krótkich białych kresek (krycie 50–100%) na kaflu 256 px. Idzie wzdłuż brzegu pasem szerokości 0,7 km.
   - Na wierzchu leży cienka jasna linia (`rgba(255,252,240,.6)`, 0,2 km).
   - Tym samym brzegiem kończą się warstwy morza.
3. **Morze z warstw głębokości.**
   - Pod spodem jest głębokie morze `#2f6f86` (to samo co `--sea` mapy kraju, B-254) z włóknami (nakładka 22%) i falami w tym samym wzorze co na mapie kraju: ciągłe białe łuki, krycie 16%, co 12 km, rzędy co 6 km.
   - Na nim leżą dwie warstwy papieru wycięte wzdłuż wybrzeża: do 26 km od brzegu `#3a7a8b` i do 12 km `#4f92a1`. Każda ma miękki cień i postrzępiony brzeg. Fale widać więc tylko na najgłębszym morzu.
   - Przy samym brzegu jest płycizna: trzy pasy `#7fb3b8` sięgające 7, 4,5 i 2,5 km od brzegu (kreski grubości 14, 9 i 5 km na linii wybrzeża), z kryciem 18%, 30% i 45%.
4. **Światło.** Kierunek, długość i kolor cienia są wspólne dla arkuszy, warstw morza i łodzi. Domyślne jest światło złotej godziny, ze słońcem od zachodu. Cień winiet jest stały, niezależny od światła (zasada 6), tak jak w próbie: B-013 go tak zostawiło, bo na mapie jest na razie tylko złota godzina, a jej cień też pada w prawo i w dół. Do powrotu, gdy dojdzie przełącznik światła.

   | Światło | Cień (przesunięcie x, y; rozmycie) | Kolor cienia | Ton lądu (złota godzina) albo całego kadru |
   | --- | --- | --- | --- |
   | złota godzina (domyślne) | 2,3; 1,0; 3,0 | `rgba(80,36,8,.42)` | mnożenie `#ffcf8f` 24%; od lewej rozjaśnienie `rgba(255,214,150,.22)`, które gaśnie ku prawej; oba tylko na lądzie, morze zostaje czyste (B-254); jaśniejsza krawędź arkuszy od strony słońca (`rgba(255,226,170,.55)`) |
   | dzień | 0,5; 1,3; 2,6 | `rgba(30,22,12,.38)` | brak |
   | wieczór | 0,7; 1,0; 3,6 | `rgba(8,10,34,.5)` | mnożenie `#56619f` 52%; ciepłe plamy światła w miastach i przy miejscach, najmocniejsza przy ognisku |

   Czy wieczór ma zastąpić dzisiejszą zasłonę trybu NIGHT, jest do decyzji.
5. **Paleta** (`pal` w próbie).
   - Arkusze od najniższego: `#efe2bd`, `#d3d39a`, `#aac27f`, `#86a565`, `#66854f`.
   - Płycizna: `#7fb3b8`. Morze bez warstw głębokości: `#3f7f90`. Przy włączonych warstwach morza głębokie morze i obie warstwy mają kolory wpisane wprost w `drawSea` (zasada 3), więc `seaDeep` (`#2f6878`) i `table` (`#cbb994`) nie są nigdzie używane.
   - Winiety: woda `#5d9fae`, jasna woda `#cfe6e4`, trzcina `#d9b25e`, zielona trzcina `#7d9a4f`, ściana `#efe1c4`, ciemny `#4a3a2c`, łódź `#a9643b`, skóra `#e2b48f`, koszula `#c2452f`, ziemia `#b8b37a`, kamień `#bdb3a2`, drewno `#8a5a36`, mięso `#c98352`, wełna `#f4efe4`, dachówka `#b4553a`, liście `#5f8a45`.
   - Dopisane przy Toskanii: zielony marmur z Prato `#3f6b58`, różowy marmur `#d9a091`, pasek mięsa w lardo `#e3a596`.
   - Dopisane przy winietach Sardynii (B-013): ściana w cieniu `#d9c6a0`, kamień w cieniu `#9b9080`, trzcina w cieniu `#b38c3e`, ciemne liście `#476d38`, ciemna trawa `#959a5c`, ogień `#d9502f`, `#f29b38` i `#ffe08a` (z próby), chleb `#ecc983` i przypieczony `#c9944a`, skórka sera `#c4a15e`, granit `#d6ccbc` i w cieniu `#ac9f8c`, korek `#b4532a`, porfir `#b65a3c` i w cieniu `#8e4029`, ryba `#b9c4c2`, bottarga `#c8742a` i jej odblask `#e6a85a`, ciasto `#f3e6c2`, blacha `#a7a49b`, dym `#e6dfd2`.
   - Dopisane przy winietach Lombardii (B-258): marmur `#f3e4da` i w cieniu `#cfbab1`, kobalt witraży `#2b5a8c`, dynia `#d9772b` i w cieniu `#b4571d`, kwitnąca gryka `#e6b0ad`, ryj `#c97f7c`, świnia `#ecb9a8` i w cieniu `#d39a8a`, jasna kapusta `#a9c07a`, żyłki gorgonzoli `#3b7f86`.
   - Dopisane przy winietach Sycylii: popiół wulkanu `#8a807b` i w cieniu `#6a615e`, czarna lawa `#4c484b` i w cieniu `#373437`, bakłażan `#4b2a57`, cytryna `#f0c93a`.
   - W kodzie to klasy `d-*` w `flat.css`.
   - Papier etykiet: `#fbf3df`. Tekst: `#3b2e22`, drugi wiersz `#7a6a58`.

   Nowe kolory dopisujemy do palety, a nie wprost do rysunku.
6. **Winiety jako stojące papierowe figurki.**
   - **Wygląd:** bez czarnych konturów; szczegół robią plamy koloru, nie kreska. Postacie są smuklejsze niż dziś.
   - **Biały brzeg:** sylwetka rysunku w kolorze `#fffaf0`, poszerzona o 3,2 jednostki pola, jak brzeg wycięcia nożyczkami.
   - **Cień brzegu:** miękki, `rgba(25,18,10,.45)`, rozmycie 6, przesunięcie 2 i 3 jednostki.
   - Te liczby są w jednostkach pola 120 × 100 z próby; w polu 100 × 80 z repo wychodzą o 1/6 mniejsze.
   - **Cień u podstawy:** płaska elipsa `rgba(25,18,10,.22)` przesunięta lekko w prawo.
   - **Pochylenie:** figurka pochyla się zależnie od miejsca w kadrze; lewe w lewo, prawe w prawo, ze ścięciem do 0,11 przy brzegu kadru.
   - **Wstawanie:** gdy winieta wchodzi w kadr, wstaje od podstawy. Skala w pionie rośnie od zera z lekkim przestrzeleniem przez 560 ms, kolejne winiety ruszają co 90 ms. Potem figurka lekko się kołysze (±0,012 rad). Wstawanie i kołysanie to wyjątek od zasady 9 w `ZASADY-PLANSZ.md` („bez animacji budowy”), dopuszczony decyzją Szymona z 13 grudnia 2026 (D-010); przy `prefers-reduced-motion` figurki stoją od razu i się nie kołyszą, tak jak dziś ruch na mapie zatrzymuje `still()` w `src/explainers/capitals/regions/flat/index.ts`.
   - **Wielkość:** winiety rosną wolniej niż mapa (wykładnik 0,55), do 260 px, a na wąskim ekranie są o 30% mniejsze.
   - **Treść rysunku zostaje jak w standardzie z 12 grudnia:**
     - jeden prawdziwy, rozpoznawalny znak miejsca, czytelny przy około 70 px;
     - produkt miejsca duży i z przodu (1/4–1/3 szerokości);
     - trzy plany;
     - sąsiedzi bliżej niż około 50 km mają inny zarys i inny kolor przewodni;
     - najmniejszy szczegół co najmniej 2 jednostki;
     - najwyżej 1–2 ruchome rzeczy. Małe ikony na mapie i na planszy w spoczynku stoją, a ruszają się pod kursorem albo wszystkie naraz od 1,4 przybliżenia całego regionu (`NEAR` w `place-icons.ts`); na telefonie działa tylko przybliżenie. Dym, śnieg i błyski widać dopiero w ruchu (`FADES`). Ruch ma każda winieta, także w płaskim stylu, i musi go być widać przy 54 px (rusza się największa rzecz, nie drobiazg). Klasa `a-*` nigdy na elemencie z atrybutem `transform`. Test: `scripts/check-vig-motion.mjs` (z `flat` na końcu: płaski styl wszystkich regionów z listą najsłabiej widocznych);
     - żadnych napisów w rysunku.
   - **Stolica regionu wyróżniona** (decyzja Szymona, 22 grudnia 2026): w fokusie i na planszy obrazek 1,6 raza większy (telefon 1,4; `CAP` w `place-icons.ts`), karteczka purpurowa `#7a1f2b` ze złotą krawędzią i bez taśmy. Na mapie całych Włoch zwykły rozmiar, bo jest tam ciasno. Rzym stoi na cokole ze złotym laurem (`lazio-dio.ts`).
7. **Etykiety na skrawku papieru z taśmą.**
   - Nazwa miejsca stoi pod figurką na skrawku `#fbf3df` o lekko krzywych bokach, z miękkim cieniem (`rgba(25,18,10,.35)`).
   - Nazwa jest pisana szeryfową kursywą (pogrubioną), drugi wiersz mniejszym bezszeryfowym krojem.
   - Skrawek trzymają dwa paski taśmy w rogach: `rgba(232,206,150,.78)` w poprzeczne paski `rgba(184,85,58,.35)`, przekrzywione w przeciwne strony.
8. **Szpilki przy miastach.**
   - Miasto oznacza łebek szpilki zamiast kropki: koło o promieniu 1,15 km w kolorze `#b8372a`, z cieniem `rgba(20,10,0,.45)` i jasnym odblaskiem u góry z lewej.
   - Nazwa miasta stoi obok, bezszeryfowo.
   - Nazwy krain są pisane szeryfową kursywą z jasnym odbiciem, jak wytłoczone.
9. **Fakty.** Znak i produkt zgadzają się z tekstem miejsca na planszy stolicy (`cities/<stolica>.ts`). To, co rysunek dodaje spoza tekstu (budowle, krajobraz), jest wpisane w nagłówku pliku regionu.
10. **Tytuł z wyciętych liter i zgięcia mapy.**
    - Każda litera nazwy regionu stoi na własnym skrawku `#fbf3df` z cieniem i jest lekko obrócona (do ±0,07 rad). Litery są pisane szeryfową kursywą w kolorze `#b4553a`.
    - Przez środek mapy biegną dwa zgięcia, pionowe i poziome. Każde to jasna linia `rgba(255,250,235,.22)` i obok niej ciemna `rgba(20,10,0,.16)`.
11. **Rama z motywem tkackim.**
    - Kadr mapy obejmuje pas szerokości 18 px w kolorze `#a8462f`, z ziarnem i miękkim cieniem padającym na mapę.
    - Na pasie co 22 px powtarza się motyw `#f3e3c3`: romb z czerwonym kwadratem w środku i krótkimi kreskami po bokach.
    - Od środka pas zamyka cienka jasna linia.
    - Motyw jest ogólnym wzorem geometrycznym w duchu tkaniny, a nie kopią konkretnej tkaniny ani wzoru z regionu.
    - Region może mieć własne ramy (`frames` w `*-board.ts`, klasy w `flat.css`). Lacjum ma trzy: mozaikę, purpurę ze złotem i terakotę, każdą z wilczycą kapitolińską; jedna losuje się przy wejściu na region, a plansza otwarta z fokusu ma tę samą (decyzja Szymona, 22 grudnia 2026).
    - Rama należy do kadru, nie do mapy, więc nie przesuwa się ani nie skaluje.
12. **Wydajność przez wypalanie warstw do bitmap** (B-056). Diorama jest płynna tylko wtedy, gdy kosztowne rzeczy rysują się raz:
    - morze, arkusze i podpisy to osobne bitmapy; na start rysuje się cała mapa w niższej rozdzielczości, a po zatrzymaniu (160 ms bez ruchu) ostry wycinek tego, co widać;
    - winiety z brzegiem i cieniem oraz etykiety rysują się raz do obrazków;
    - rama rysuje się raz na rozmiar kadru.

    W każdej klatce zostaje tylko składanie bitmap, ruch, ton światła i rama. Rozmycia, cienie i filtry są dozwolone tylko w tym, co się wypala.

## Kolejny region w dioramie

Wzory: Lacjum (sąsiedzi na lądzie) i Sycylia (wyspa). Zasada Szymona z 22 grudnia 2026: każdy region ma własny charakter, a jego stolica jest najważniejszym obrazkiem na mapie.

1. **Rama z regionu.** Motyw i kolory biorą się z historii albo rzemiosła regionu (Lacjum: wilczyca kapitolińska, Sycylia: majolika z Caltagirone), najlepiej w 2–3 wersjach losowanych przy wejściu (`frames`). Symbol musi być czytelny na telefonie i nie może chować się pod przyciskami.
2. **Stolica dostojna.** Większy obrazek i purpurowa karteczka są już dla wszystkich regionów. Przy przerysowaniu stolica dostaje najbardziej rozpoznawalną budowlę i cokół z ozdobą w kolorach regionu, jak Rzym.
3. **Pozostałe miejsca spokojniejsze.** Jeden znak miejsca i duży produkt z przodu, bez cokołu, żeby nie konkurowały ze stolicą.
4. **Granica na lądzie** wymaga maski (`mask`, `src/map/clip/<region>.json`). Wyspom i regionom za cieśniną wystarcza podział wybrzeża (`splitCoast`).
5. **Region bez morza** (Lombardia): granica dookoła działa z tą samą maską, a duże jeziora potrzebują `lakes: true`, bo wąska woda tonie w cieniu arkuszy. Ramy Lombardii: ostrołuki z witrażami Duomo albo kłosy ryżu z dyniami, obie z biscione Viscontich.
6. **Morze i duże jezioro naraz** (Wenecja Euganejska): `lakes` jako prostokąt [x, y, w, h] km wokół jeziora (Garda), bo `true` zamalowałoby też morze. Lagunę, która w granicy ISTAT jest lądem, w fokusie kryje woda z `dioCutout`. Ramy: koronka z Burano albo murrine z Murano, obie z lwem św. Marka.
7. **Nazwy krain i miast** nie mogą leżeć pod obrazkami miejsc: zakryta sama przeskakuje na wolne miejsce obok albo znika (`settleNames` w `src/map/place-icons.ts`). Ważna nazwa, która znika, wymaga ręcznego przesunięcia. Toskania przesuwa je przez `geo.areas` (Chianti, Garfagnana), opuszcza Grosseto, a winiety Livorno i Val di Chiana są niskie po stronie sąsiedniego miasta (Piza, Arezzo). Ramy: papier marmurkowy albo biało-zielony marmur katedry, obie z lilią Florencji.
8. **Winieta mieści się w swoim polu od góry.** Na Sycylii obrazki stoją blisko siebie: karteczka Acireale zakrywa górę obrazka Katanii, a za wysoka kopuła Modiki zasłaniała nazwę Iblei. Dlatego Etna w Katanii jest niska i dymi w lewo, a pełny stożek ma tylko ona; Bronte ma sam stok lawy, Acireale kiosk.
9. **Lupa miasta i roślina** (Kampania, B-272, 25 grudnia 2026) nie mogą stać w tym samym rogu: na komputerze lupa Neapolu przeszła do zatoki Salerno, a na telefonie została na zachodzie, bo w zatoce wypychała karteczki miejsc daleko na północ (`inset` w `campania.ts`). Ramy: płytki w duchu ceramiki z Vietri sul Mare (ryby, cytryny, kwiaty) z osiołkiem Richarda Dölkera z lat 30. XX wieku, dziś znakiem tej ceramiki (napolike.it/vietri-sul-mare-ceramica-dove-comprarla), albo jedwab w duchu San Leucio, królewskiej kolonii tkaczy z 1789 roku (en.wikipedia.org/wiki/San_Leucio), z herbem regionu: czerwony pas na bieli, legge regionale 21 luglio 1971 n. 1. Układ płytek i wzór jedwabiu są umowne. Roślina: pomidor San Marzano, sezon z `data/seasons/produce.json`.
10. **Jeziora, gdy w kadrze jest cudze morze** (Piemont, 25 grudnia 2026): `lakes: true` maluje jasną wodą także Morze Liguryjskie, z widocznym szwem na telefonie, więc prostokąt obejmuje tylko północ kadru. Kadr jest wąski jak w Lombardii, żeby region był większy na telefonie. Ramy: haft „bandera” (tulipany wełną na kremowym płótnie, dwory Piemontu, XVIII wiek; it.wikipedia.org/wiki/Ricamo_bandera) z herbem regionu (legge regionale 16 gennaio 1984 n. 4) albo orzechy laskowe i winogrona z Langhe ze złotym bykiem Turynu (it.wikipedia.org/wiki/Stemma_di_Torino). Kolory haftu i układ wzorów są umowne. W rogu zamiast rośliny biała trufla przy korzeniach dębu, sezon z `data/seasons/produce.json`. Winieta Novary zostaje tylko w Lombardii: gorgonzola i jej miejsce należą w danych do planszy Mediolanu.
11. **Ramy bez dioramy** (dwanaście regionów, B-277, 28 grudnia 2026). Znak na środku ramy: klasa `fm-crest` i obrazek z klasy regionu (`flat.css`). Kolory i układ wzorów są umowne, motywy ze źródeł:
    - Liguria: krzyż św. Jerzego z herbu Genui; płytki laggioni z gwiazdami, robione w Ligurii na wzór hiszpańskich azulejos (XV–XVI wiek; Pessa, Ramagli, „Azulejos e Laggioni”, Genova 2013) albo biało-niebieska ceramika Savony i Albisoli (żaglówki dodane od siebie). Roślina: bazylia w doniczce, w szklarniach cały rok (disciplinare Basilico Genovese DOP); nie ma jej w `produce.json`, więc karteczka prowadzi do pesto (`link` w `region-plant.ts`).
    - Emilia-Romania: kogut, winogrona i kłosy z płócien drukowanych rdzą w Romanii (it.wikipedia.org/wiki/Stampa_a_ruggine) albo goździk „al garofano” z manufaktury Ferniani w Faenzy, XVIII wiek (katalog zabytków, sigecweb.beniculturali.it, ICCD8141790). Lupa Bolonii odsunięta w lewo, żeby kogut na niej nie stał.
    - Apulia: pumo z Grottaglie, pąk w liściach akantu na szczęście; luminarie z Salento (łuki i rozety z lampek, Scorrano) albo ceramika z Grottaglie.
    - Kalabria: pino laricio z herbu regionu (legge regionale 15 giugno 1992 n. 6); tkanina w duchu Longobucco z gałązką winorośli i gronami (artsandculture.google.com/story/FgVhwGEs8QgA8A) albo bergamotki i peperoncino z `produce.json`.
    - Dolina Aosty: srebrny lew na czerni z czerwoną głowicą, z pieczęci księstwa (it.wikipedia.org/wiki/Bandiera_della_Valle_d'Aosta); koronki klockowe z Cogne albo rzeźbiona w drewnie rozeta (rozety bez źródła na wzór lokalny, tylko na snycerkę z Fiera di Sant'Orso). Roślina: łąka z koniczyną alpejską (it.wikipedia.org/wiki/Fontina); goryczka i szarotka dodane od siebie.
    - Trydent-Górna Adyga: orły Trydentu i Tyrolu z herbu regionu (it.wikipedia.org/wiki/Stemma_del_Trentino-Alto_Adige); haft stosiną pawiego pióra na skórze z Val Sarentino (suedtirolerland.it, „Ricamo su cuoio”; tulipany i serca umowne) albo jabłka Val di Non.
    - Friuli-Wenecja Julijska: złoty orzeł nad koroną z herbu; mozaiki w duchu Akwilei: węzły Salomona albo romby i trójkąty (archeocartafvg.it, „1909 la scoperta”). Roślina: rzepa na brovadę (qualigeo.eu).
    - Umbria: trzy ceri z Gubbio z flagi regionu; tovaglie perugine z niebieskim gryfem (sigecweb.beniculturali.it) albo ceramika z Deruty. Roślina: soczewica z makami i chabrami (it.wikipedia.org/wiki/Castelluccio_(Norcia)).
    - Marche: dzięcioł zielony, totem Picenów, z herbu regionu; koronka z Offidy albo liście dębu z majoliki Urbino i Casteldurante („a cerquate”, bez sprawdzonego źródła).
    - Abruzja: presentosa, gwiazda z dwoma sercami (italia.it); majolika z Castelli bez czerwieni, bo do końca XVIII wieku jej nie używano (it.wikipedia.org/wiki/Maiolica_di_Castelli), albo filigran.
    - Molise: dzwon z Agnone; koronka z Isernii (movio.beniculturali.it) albo zboże ze święta w Jelsi, 26 lipca (quotidiano.net).
    - Basilicata: cuccù, gwizdek-kogut z Matery; stemple do chleba, najczęściej z kogutem (sigecweb.beniculturali.it, ICCD5713360), albo sznury suszonych papryk. Roślina: czerwona oberżyna z Rotondy (qualigeo.eu).
    - Rośliny Lacjum i Sardynii (29 grudnia 2026): karczoch romanesco, sezon z `produce.json`, a lupa Rzymu na komputerze stoi wyżej, żeby na nią nie wchodził; mirt, bo Sardynia nie ma produktu w `produce.json`: karteczka prowadzi do likieru mirto w Drinks, jagody dojrzewają od listopada do stycznia (it.wikipedia.org/wiki/Myrtus_communis).
12. **Tytuł** tam, gdzie nie zasłania go minimapa i nie ucina telefon (`titleAt`).

## Sprawdzenie

- **Arkusz porównawczy:** wszystkie winiety regionu obok siebie, raz w wielkości z mapy (nominalnie 78 px; naprawdę zależy od `vigW` i kadru regionu, przy oknie 1440 × 800 od 61 do 104 px, i w tej wielkości pokazuje je arkusz), raz powiększone. Każdą trzeba rozpoznać w małym rzędzie bez czytania podpisu, a dwie sąsiednie nie mogą wyglądać tak samo. Strona: `npm run dev`, potem `/dev/vignette-sheet.html` (`?region=sardegna` albo wszystkie regiony naraz; `?w=&h=` inne okno).
- **Porównanie z próbą:** mapa regionu w złotej godzinie obok `style-poc.html`. Na mapie mają być widoczne grubość arkuszy, postrzępiony brzeg, warstwy morza, szpilki, taśma, tytuł, zgięcia i rama.
- **Przybliżanie i oddalanie:** winiety wstają przy wejściu w kadr, pochylają się zależnie od miejsca i nie migają, gdy dochodzi ostry wycinek.
- **Test 5 s (`?bench`):** 95% klatek poniżej 20 ms w Firefoksie (gładzik) i w Safari. Gorszy wynik jest warunkiem powrotu do decyzji o stylu.
