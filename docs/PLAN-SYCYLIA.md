# Makieta Sycylii: poprawki i większa rozdzielczość

> **Zamknięty 13 grudnia 2026** (zastąpiony przez `PLAN-MAPY-PAPIER.md`). Od 9df3280 (11 grudnia 2026) domyślna jest płaska mapa 2D Sycylii (`regions/sicilia-2d.ts`); makieta 3D z tego planu działała pod `?island3d` i `?hd`; kod, sceny i dane (`sicilia2.relief.json`) usunięto w B-108 (D-040; archiwum: `docs/MAKIETY-REGIONOW.md` § Archiwum usuniętego kodu). Sprawy z § Co zostało są odłożone.

Plan od 9 grudnia 2026 (noc). Szymon poprosił o przegląd makiety Sycylii („Palermo wygląda dziwnie, czy możemy zrobić większą rozdzielczość całej wyspy?”), a potem o plan i początek pracy, gdy go nie ma. Zasady makiet regionów są w `MAKIETY-REGIONOW.md`.

## Co widać teraz

Zrzuty z 9 grudnia, szeroki ekran, przybliżenie na Ballarò.

1. **Dwie rozdzielczości obok siebie.** Kafel miasta leży w skali 0,5: voxel kafla to pół pola wyspy. Pole wyspy ma ok. 830 m. Przy przybliżeniu drobne kamienice stoją wśród dwa razy grubszych klocków terenu i to jest główne „dziwne” wrażenie.
2. **Kafel na cokole.** Brzegi kafla są prostymi liniami. Tam, gdzie teren wyspy leży niżej niż poziom kafla, schodzi do niego szara skała.
3. **Koniec morza przy Palermo.** Pas morza ma 16 pól (ok. 13 km). Przy przybliżeniu 4,5× za nim widać beżowe tło.
4. **Okolica nie wygląda jak duże miasto.** Pola pszenicy i brązowe plamy dochodzą do samego kafla. Monte Pellegrino to kilka grubych stopni.
5. **Znane wcześniej.** Podpisy „Catania” i „Etna coast” zachodzą na siebie. Bronte chowa się za Etną.

## Pomiar silnika

- Świat Sycylii ma 392 × 392 pola × 88 warstw, czyli 13,5 mln komórek. Zajętych jest 117 tys. (0,9%), a do rysowania zostaje 104 tys. voxeli.
- Czas budowy:

  | Etap | Czas |
  | --- | --- |
  | model | 60 ms |
  | budowa świata | 125 ms |
  | lista jednego obrotu (`buildList`) | 795 ms |

  Lista jest wolna, bo przechodzi dwa razy po całej gęstej tablicy i liczy promienie cienia.
- Podwójna rozdzielczość w poziomie w tej samej gęstej tablicy daje 784² × 88 ≈ 54 mln komórek. Z wyższą Etną to ok. 100 mln, czyli kilkaset MB i kilka sekund budowy.
- **Wniosek:** duże światy potrzebują zapisu voxeli, który trzyma tylko zajęte miejsca. Zajętych voxeli będzie ok. 0,5 mln, a nie 54 mln. Skorzysta też największa plansza okolic, `mondello-monti` (344 × 912 × 192 warstwy, ok. 60 mln komórek).

## Kierunek

Dokładnie 2× gęściej: 2,4 pola na km, czyli pole ok. 415 m.

- Kafel miasta (dziś w skali 0,5) i Mondello leżą wtedy na wyspie voxel w voxel, bez szwu.
- Nowa makieta jest za flagą w adresie, a obecna zostaje bez zmian, aż Szymon ją zatwierdzi. Tak samo powstawały `?region` i `?scenes`.

## Decyzje dla Szymona

| | Pytanie | Propozycja |
| --- | --- | --- |
| D1 | Skala zbliżeń z działek wiejskich (Trapani, Marsala, Scopello, Modica, Katania, Salina) | 1:1 z nową wyspą. Działka zajmuje wtedy ok. 17 km zamiast 33 km, za to voxel działki = voxel wyspy. Druga możliwość to zostawić 33 km, ale wtedy działka byłaby grubsza od wyspy. |
| D2 | Przewyższenie | Przy polu 415 m Etna z 58 voxelami wygląda płaściej (przewyższenie 7× zamiast 14×). Propozycja: Etna ok. 90 voxeli. |
| D3 | Telefon | Na razie zostaje obecna makieta (1×). Większa wymaga pomiaru pamięci na prawdziwym telefonie. |
| D4 | Winietki w widoku całej wyspy | Zostają tej samej wielkości co dziś, budowane w skali 2 (klocek winietki = 2 × 2 × 2 voxele). Druga możliwość to narysować je od nowa drobniej. |

## Kroki

0. **Plan i pomiary bazowe.** Sumy kontrolne list voxeli dla:
   - makiety Sycylii i Sardynii;
   - planszy 3×3;
   - Neapolu (świat z dopłatą `pad`);
   - `mondello-monti`.

   Każda zmiana silnika musi dać te same sumy.
1. **Dane.** Rzeźba Sycylii 2,4 pola na km z kafli wysokości zoom 10, jako osobny region `sicilia2` w `build-region-relief.mjs`, z osobnym plikiem. Stare pliki zostają bajt w bajt.
2. **Silnik.** Rzadki zapis voxeli (bloki zakładane przy pierwszym zapisie) i lista bez obróconej kopii świata. Wynik dla istniejących plansz bez zmian. Pomiar pamięci i czasu.
3. **Model.** `sicilia.ts` dostaje skalę K: wszystkie stałe w polach (promienie, pas morza, wygładzanie, trasy łodzi, światła) mnożone przez K. Przy K = 1 suma kontrolna musi się zgadzać z bazową.
4. **Zbliżenia.** Kafel miasta i Mondello w skali 1 (voxel w voxel), działki według D1. Dopasowanie do brzegu i poziom działki sprawdzone na nowej wyspie.
5. **Kamera i podpisy.** Przy płótnie dwa razy większym trzeba sprawdzić:
   - `zoomMax` i kadr zbliżenia (`insetBounds`);
   - napisy 8 px, chmury, łodzie i ludzi, bo w widoku całej wyspy wyjdą o połowę mniejsze;
   - mory na szachownicach pól przy dopasowaniu do ekranu.
6. **Okolica Palermo i morze.** Zabudowa Conca d'Oro wokół kafla, Monte Pellegrino z prawdziwej rzeźby, szerszy pas morza albo morze wygasające w tło.
7. **Przegląd.** Lista kontrolna z `MAKIETY-REGIONOW.md`: każde miejsce, obrót, noc, `?board3x3`, telefon, konsola, `npm run build`.

## Stan

- 9 grudnia, noc: krok 0 w toku. Sesja przerwana przez błąd API przed krokiem 3.
- 9 grudnia, południe: kroki 0, 1, 3 i 4 zrobione, krok 2 odłożony, krok 5 częściowo. Szymon przyjął D1–D4 według propozycji („OK, kontynuujmy”), commit lokalny b10082f.
- 9 grudnia, popołudnie: kroki 5 i 6 zrobione w tym, co się dało (niżej). Wszystko za flagą `?hd` na planszy Palermo; bez flagi makieta jest ta sama co rano (poza poprawką świateł i podpisów niżej). Wypchnięte i opublikowane 9 grudnia jako d3ba67c i d085aa5, razem z silnikiem z `perf-build` (faf98be, 31e6db1).

### Co jest zrobione

- **Krok 0.** Sumy kontrolne są tylko dla makiety Sycylii, bo `createWorld` i `buildList` się nie zmieniły (sumy Sardynii, planszy 3×3, Neapolu i `mondello-monti` będą potrzebne przy rzadkim zapisie, krok 2). Sumy makiety przy K = 1 (voxele, tagi, światła, kominy, lampki, podpisy, aktorzy w pięciu chwilach, `IslandInfo` dla zbliżeń) liczy skrypt `.geo-cache/ref/sic-hash.mts` (`npx tsx .geo-cache/ref/sic-hash.mts $PWD [2]`); wynik bazowy jest w `.geo-cache/ref/base-k1b.txt`, kopia plików sprzed zmian w `.geo-cache/ref/backup-1209/`.
- **Krok 1.** `npm run region:relief -- sicilia2` daje `regions/data/sicilia2.relief.json`: bok 784 pola, 2,4 pola na km, kafle zoom 10. Stare pliki rzeźby są bajt w bajt te same.
- **Krok 3.** `sicilia.ts` ma skalę K (`make(K, relief)`, `useSiciliaHd()`). Przy K = 1 wszystkie sumy kontrolne zgadzają się z bazowymi. Przy K = 2:
  - teren, brzeg, pas morza i pokrycie liczą się na gęstej siatce; łaty pól, rzędy winnic i pasy szklarni idą po polach podstawowych, więc mają tę samą wielkość w km co dziś, a murki na Iblei są cienkimi liniami;
  - winietki, świątynia w Agrigento i łodzie są budowane w skali 2 (`World.scale`, D4), a ich kod widzi wyspę w polach podstawowych (widok zgrubny `C` w `sicilia.ts`); teren pod winietkami ma schodki pól zgrubnych, żeby klocki leżały równo;
  - Etna ma 90 voxeli (D2), progi stromizny są przeliczone na nowe przewyższenie.
- **Krok 4.** Zbliżenia z dawnej planszy (`old-plots.ts`) przy K = 2 leżą na wyspie voxel w voxel (D1): kafel miasta i Mondello mają tę samą wielkość co dziś, działki wiejskie są o połowę mniejsze w km. Największe przybliżenie kamery jest dobrane tak, żeby voxel zbliżenia miał na ekranie tę samą wielkość co przy K = 1. Obejrzane na zrzutach: Ballarò, Mondello, Trapani, Katania, Marsala, Scopello, Modica i Salina, a Katania także po obrocie i nocą. `?scenes` razem z `?hd` zostaje przy zbliżeniach z dawnej planszy, bo sceny są pisane dla K = 1.
  - Przy przybliżeniu na działkę wiejską sąsiednie winietki (w skali 2) wyglądają grubo obok drobnego terenu i działki. To argument za drugą możliwością D4 albo za chowaniem winietek pod zbliżeniem.
- **Krok 5, część.** Silnik ma skalę nakładek `Geo.ui`: przy K = 2 podpisy, kompas, etykieta z szyldami i nazwa w rogu są dwa razy większe w pikselach płótna, więc na ekranie wyglądają jak dziś. Przy `ui = 1` każda zmiana to mnożenie albo dzielenie przez 1, więc zwykłe plansze rysują się tak samo.
- **Poprawka niezależna od K.** Światła nocne w winietkach Katanii, Acireale i Modiki trafiały poza świat (`w.light` w polu dodaje początek pola drugi raz), więc nocą te miejsca były ciemne. Teraz idą przez `put.light`.

### Pomiary przy K = 2

| | K = 1 | K = 2 |
| --- | --- | --- |
| świat (pola × warstwy) | 392² × 88 = 13,5 mln | 784² × 138 = 84,8 mln |
| voxele | 117 tys. | 458 tys. |
| model + budowa świata (Node) | 55 + 130 ms | 234 + 476 ms |
| lista jednego obrotu, obecny silnik | ok. 0,5 s | 2,2–2,6 s |
| lista jednego obrotu, silnik z `perf-build` (od 9 grudnia na main) | ok. 0,1 s | 0,4–0,55 s |
| obrót w Chrome (klik → następna klatka) | — | ok. 2,9 s |
| sterta JS w Chrome po odśmieceniu | — | ok. 460 MB |

Gęste tablice świata przy K = 2 to ok. 254 MB, tyle co działająca już plansza `mondello-monti`. **Krok 2 (rzadki zapis voxeli) jest odłożony:** na komputerze makieta działa bez niego, a telefon zostaje przy K = 1 (D3). Wróci, jeśli `?hd` ma zostać domyślne. Lista bez obróconej kopii świata jest od 9 grudnia na main (faf98be); rzadki zapis trzeba będzie budować na niej.

### Krok 5 i 6: wynik

- **Podpisy nie zachodzą na siebie** (silnik, `plotLabels`): gdy zwykłe miejsce podpisu nachodzi na wcześniejszy, podpis idzie na następne miejsce z listy albo o wysokość podpisu niżej lub wyżej. Dotyczy wszystkich plansz, ale zmienia tylko te, gdzie podpisy nachodziły: na obecnej makiecie Sycylii rozchodzą się „Catania” i „Etna coast”, przy `?hd` także „Palermo” i „Mondello”, „Marsala” i „Belice valley”. Plansze 3×3 (Mediolan, Neapol) bez zmian.
- **Chmury** przy `ui = 2` są dwa razy większe i szybsze, więc na ekranie wyglądają jak na zwykłych planszach.
- **Teren przy K = 2:** granice stref (gaje cytrusowe, winnice, murki Iblei, lasy, szklarnie) falują o kilka km gładkim szumem, zamiast iść prostą linią po równoleżniku i południku. Monti di Palermo (wzgórza wokół Conca d'Oro powyżej 140 m) mają makię, trawy, sosny i wychodnie wapienia zamiast pól pszenicy.
- **Okolica Palermo, ustalenia:**
  - Kafel miasta przy K = 2 ma 120 pól, czyli ok. 50 km. Przykrywa całą Conca d'Oro i Monte Pellegrino, więc zabudowa równiny i Pellegrino z rzeźby nie byłyby widoczne. Na południe od kafla, ok. 25 km od miasta, pola pszenicy odpowiadają okolicy Corleone.
  - Cokołu przy K = 2 nie ma: teren wyspy pod kaflem jest na poziomie jego gruntu. Szare ściany przy południowym brzegu kafla to strome wapienne zbocza z rzeźby.
  - Pasa morza nie da się poszerzyć: najbliższe pole lądu leży 35 pól od brzegu świata, a pas ma już 32. Szerszy pas wymagałby większego świata albo pasa przyciętego prosto przy brzegu świata.

### Co zostało

Stan na 9 grudnia wieczorem, punkt 1 zrobiony 11 grudnia. D1–D4 są przyjęte, kroki 0, 1 i 3–6 zrobione i opublikowane; wszystko poniżej dotyczy makiety za `?hd`, chyba że napisano inaczej.

**Do zrobienia**

1. ~~**Winietki obok zbliżeń** (D4).~~ Zrobione 11 grudnia. Okazało się, że głównym kłopotem nie były sąsiednie winietki, tylko własna winietka miejsca: przy K = 2 jest w skali 2, więc wystawała spod zbliżenia jako grubszy dubel (Katania, Marsala z doliną Belice, Modica, wieża w Mondello). Teraz wyspa chowa winietki miejsc, które zbliżenie zastępuje, i pokazuje teren, który był pod nimi przed ich budową:
   - silnik: `World.remember(true)` zapisuje w dzienniku każdy zapis voxela w polu z tagiem (stara i nowa wartość) oraz światła, kominy i lampki pola; `Board.hide(tagi)` przywraca z dziennika voxele sprzed budowy (tylko tam, gdzie wciąż stoi to, co pole zostawiło), bez ich świateł, kominów i lampek; `hide([])` wraca do całej wyspy;
   - listy rysowania są na wariant (cała wyspa i jeden wariant naraz); lista wariantu liczy się w tle w tych samych kawałkach co lista następnego obrotu, a do tego czasu widać poprzedni obraz (przy `?hd` ok. 1–3 s);
   - `sicilia.ts` włącza dziennik tylko na czas budowy winietek; nocne światła winietek mają ich tag, żeby znikały razem z nimi; zbliżenie (`old-plots.ts`, `Closeup.hide`) chowa te same miejsca, które je otwierają; sąsiednie winietki zostają (np. miasto Palermo obok Mondello);
   - plansze, które nie wołają `hide`, mają listy i światy bit w bit te same co przedtem (sumy list wszystkich plansz w czterech obrotach, świat `mondello-monti`, sumy makiety K = 1);
   - koszt: przy otwartym zbliżeniu na `?hd` ok. 95 MB więcej sterty (lista wariantu z buforami dużego płótna); wariant trzyma tylko obrót bieżący i przygotowany następny, więc obroty przy otwartym zbliżeniu nie dokładają (Katania i trzy obroty: 598 → 615 MB); po powrocie do wyspy tyle co przedtem. Także obecna makieta (K = 1) na tym zyskuje: znikają drobne kawałki winietki Katanii wystające spod zbliżenia;
   - sprawdzone: chowanie i cofanie zostawia świat bit w bit taki sam dla wszystkich ośmiu zbliżeń przy K = 1 i K = 2 (także łańcuch 16 przełączeń), nic z tagiem schowanego miejsca nie zostaje; zrzuty wszystkich miejsc przy K = 1 i `?hd`, obrót, noc, powrót, przeskok między zbliżeniami, obrót i powrót 300 ms po otwarciu (wariant jeszcze się liczy), telefon;
   - kafel miasta (Ballarò i reszta Palermo) niczego nie chowa: zakrywa całe miasto wyspy, więc wariant kosztowałby bez widocznej różnicy;
   - obrót przy zbliżeniu centruje kadr na prostokącie zbliżenia, jak przybliżenie (miejsce schowane na wyspie nie ma własnego prostokąta);
   - zostaje: ruchomi aktorzy wyspy przy schowanej winietce (np. kuter pod Katanią) nie mają tagu, więc dalej są grubsi obok zbliżenia.
   - Przy okazji widać, że każde otwarte zbliżenie zostawia ok. 27 MB sterty, także bez tej zmiany; do sprawdzenia w kroku 7.
2. **Krok 7, przegląd.** Każde miejsce przy K = 2 z bliska, obrót we wszystkich czterech stronach, noc, przejścia zbliżenie → wyspa → zbliżenie. Etna z 90 voxelami (D2) w widoku całej wyspy jest wyraźnie płaściejsza niż przy K = 1; do obejrzenia przy przeglądzie, czy to nie przeszkadza.
3. **Pomiary w przeglądarce po zmianach silnika.** Obrót przy K = 2 w Chrome (przed zmianami ok. 2,9 s, lista w Node teraz 0,4–0,55 s), czas otwarcia planszy, sterta JS. Do tego Safari, które przy dużych płótnach nie było sprawdzane. Sesja silnika (food-italy-00) przygotowuje budowanie listy następnego obrotu w tle (`turns` w `createBoard`); wtedy trzeba dopilnować, żeby zbliżenie na makiecie (drugie `createBoard` w `capitals/index.ts`) obracało się razem z wyspą.
4. **Telefon z `?hd`.** D3 mówi, że telefon zostaje przy K = 1, ale flaga działa też na telefonie: zmierzyć pamięć (ok. 460 MB sterty na komputerze) i zdecydować, czy na telefonie flagę ignorować.
5. **Mory** na szachownicach pól przy dopasowaniu do ekranu: na zrzutach 1440 × 900 ich nie widać, do sprawdzenia na innych szerokościach okna.

**Decyzje na później**

6. **Czy `?hd` ma zostać domyślne na komputerze.** Wtedy wraca krok 2 (rzadki zapis voxeli, budowany na silniku z faf98be), bo gęste tablice to ok. 254 MB, a plik rzeźby `sicilia2` (1,85 MB) ładowałby się przy każdym wejściu na Palermo.
7. **Okolica Palermo i morze.** Przy K = 2 kafel miasta ma ok. 50 km i przykrywa Conca d'Oro i Monte Pellegrino, a pasa morza nie da się poszerzyć w obecnym świecie (wyżej). Zostaje jak jest, chyba że Szymon zechce mniejszy kafel miasta albo większy świat z szerszym pasem.
