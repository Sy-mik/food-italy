# Karta stylu: Vintage ricettario

*2 grudnia 2026. Kierunek wybrany z trzech wariantów w `prototypes/style-options.html`, z furtką na styl 4X w przyszłości.*

Tokeny CSS są w `src/tokens.css`. Ten plik opisuje zasady, a tokeny są jedynym miejscem, gdzie wpisujemy wartości kolorów i rozmiarów.

## Idea

Stara włoska książka kucharska skrzyżowana z plakatem turystycznym ENIT z lat 50. Mapa jest wydrukowana na papierze: ciemne morze z rytowanymi falami, ciepły ląd i atramentowy kontur. Znaczniki dań wyglądają jak kolorowe pieczątki. Karta dania przypomina stronę z przepisem, z oprawioną ilustracją.

## Kolory

| Rola | Token | Wartość |
| --- | --- | --- |
| Atrament (tekst, kontury) | `--ink` | `#2a1c12` |
| Tekst drugorzędny | `--ink-muted` | `#76604a` |
| Papier (tło strony, nagłówek) | `--paper` | `#f6ead2` |
| Papier jasny (panel, karty) | `--paper-light` | `#fbf4e4` |
| Akcent (linki, „wstecz”, przycisk akcji) | `--accent` | `#b8321f` |
| Morze | `--sea` | `#2f6f86` |
| Cień lądu na morzu | `--sea-shadow` | `#173e4c` |
| Ląd: 4 odcienie na zmianę | `--land-1` … `--land-4` | `#f3dfb1`, `#ead09b`, `#f6e7c4`, `#e8cf9f` |
| Sąsiedzi regionu z fokusem (B-131): płaskie, przyciemnione sylwetki | `--map-focus-dim` | `#a68d6b` |

**Kolory kategorii.** Różnią się odcieniem i jasnością, więc da się je odróżnić również przy daltonizmie. `--cat-*-on` to kolor tekstu na pełnym tle kategorii: zawsze ten, który daje kontrast co najmniej 4,5:1.

| Kategoria | Kolor | Tekst na nim |
| --- | --- | --- |
| antipasto | `#5b7a1e` | biały |
| primo | `#d99a14` | atrament |
| secondo | `#6e2a22` | biały |
| pizza | `#cf3b22` | biały |
| street | `#e0782a` | atrament |
| dolce | `#b3437a` | biały |
| formaggio | `#2f7ca3` | biały |
| salume | `#9c2f55` | biały |
| pane | `#8f5d28` | biały |
| prodotto | `#2f6b58` | biały |

Kontrasty tekstu: atrament na papierze 13,8:1, tekst drugorzędny na jasnym papierze 5,4:1, akcent na jasnym papierze 5,5:1.

**Kolory stylów win** (strona win, `docs/PLAN-WINA.md`, krok 3). Tokeny `--wine-*` i `--wine-*-on` w `src/tokens.css`. Kolory różnią się odcieniem i jasnością. Najbliższa para ma ΔE (CIE76) 14 w symulacji protanopii, deuteranopii i tritanopii (macierze Machado 2009). Dla porównania: kategorie dań schodzą do ΔE 2–3. Ikony stylów też się od siebie różnią (kieliszek, flet, butelka, karafka), więc kolor nie jest jedynym sygnałem.

| Styl | Kolor | Tekst na nim | Kontrast tekstu |
| --- | --- | --- | --- |
| red | `#7a1f2b` | biały | 10,2:1 |
| white | `#e3cf6a` | atrament | 10,5:1 |
| rosato | `#e58fa0` | atrament | 6,9:1 |
| sparkling | `#34789a` | biały | 4,9:1 |
| frizzante | `#9cc6d8` | atrament | 9,0:1 |
| sweet | `#c47a1e` | atrament | 4,8:1 |
| fortified | `#8a4b2a` | biały | 6,7:1 |

Najbliższe pary: protanopia rosato/frizzante ΔE 17, deuteranopia red/fortified 17, tritanopia rosato/sweet 14. Ikony win (`src/wine/icons`) używają palety dań poszerzonej o kolory wina i szkła (`WINE_ICON_PALETTE` w `src/icon-palette.ts`), a `npm run check:icons` sprawdza oba katalogi.

**Kolory innych napojów** (`docs/PLAN-NAPOJE.md`, krok N2). Tokeny `--drink-*` i `--drink-*-on`, sprawdzane razem z kolorami win (12 kolorów).

| Rodzaj | Kolor | Tekst na nim | Kontrast tekstu |
| --- | --- | --- | --- |
| Grappa | `#c8c9c0` | ink | 9,87 |
| Liqueur | `#7fb069` | ink | 6,53 |
| Vermouth | `#5b3f78` | `#fff` | 8,65 |
| Aperitivo bitter | `#d23a52` | `#fff` | 4,70 |
| Amaro | `#232c3a` | `#fff` | 14,07 |

Przy 12 kolorach najbliższa para ma ΔE 11 (deuteranopia: rosato/grappa), a w protanopii i tritanopii co najmniej 14. To mniej niż 14 w samych winach, dlatego każdy rodzaj ma inny kształt ikony (karafka z winogronami, butelka likieru, szklanka z lodem, kieliszek z plasterkiem pomarańczy, ciemna butelka amaro). Ikony używają też koloru `amaro-dark` (`#3b2418`) z `WINE_ICON_PALETTE`.

## Typografia

- **Bodoni Moda** (700, kursywa 500): nazwa strony (kursywa), nazwy dań, nagłówki panelu, etykiety regionów na mapie (kursywa 600).
- **Libre Franklin** (400, 600): cały interfejs, opisy, chipy, dane.
- Cztery rozmiary: 34 px (nazwa dania), 22 px (nagłówki), 17 px (opis), 14 px (interfejs). Nic poniżej 13 px, poza etykietami na mapie (11 px).
- Bez tekstu wielkimi literami z rozstrzeleniem.

## Kształty

- Promień 4 px. Kontury 1,5–2 px w kolorze atramentu.
- Cień: twardy, przesunięty, bez rozmycia (`3px 3px 0` dla przycisków, `6px 6px 0` dla ilustracji). To efekt druku, nie miękki cień z interfejsu.
- Ilustracja w karcie dania: ramka 2 px i wewnętrzna cienka linia, jak passe-partout.

## Mapa

- Morze `--sea` z deseniem fal: jasne łuki o przezroczystości około 16%.
- Ląd w czterech odcieniach na zmianę, granice regionów atramentem 0,9 px. Ląd rzuca na morze płaski cień przesunięty w prawo i w dół.
- Etykiety regionów: Bodoni kursywa z obwódką w kolorze lądu. Etykieta stoi pod ikonami swojego regionu, a gdy tam zasłania inne ikony lub etykiety, nad nimi, z prawej albo z lewej. Gdy nigdzie się nie mieści, jest ukryta (nazwa zostaje w dymku i panelu).
- Wybrany region podświetlony jaśniej. Prowincje rysowane przerywaną linią atramentu.

## Znaczniki i ikony

- **Znacznik = pieczątka.** Krążek w kolorze kategorii, w środku jasny krążek `--paper-light`, kontur atramentem 1,6 px i płaski cień-elipsa pod spodem. Rozmiar 34 px (na małych ekranach do 60% mniej). Wybrany znacznik ×1,35.
- **Ile znaczników:** na widoku całego kraju są same herby stolic z nazwami (na telefonie do ×1,8 same herby). Dania pojawiają się po przybliżeniu albo po włączeniu filtra kategorii, a pełna lista jest zawsze w panelu.
- **Herby stolic** (`src/explainers/capitals/shields.ts`): gładka tarcza 24×28, kontur `--ink` 2 px, płaskie barwy, jedno godło z czytelną sylwetką przy 18 px. Bez korony nad tarczą, dewiz i napisów. Barwy i godło według blazonu ze źródła.
- **Ikony:** viewBox 64×64, kontur `--ink` 2,5 px, zaokrąglone łączenia, 3–5 kolorów wypełnienia z 12-kolorowej palety ikon w `src/icon-palette.ts` (talerze i miski w kolorze `plate`, ciemniejszym niż środek znacznika, żeby nie znikały). Waga do 2 kB. Pilnuje tego `npm run check:icons`, a wszystkie ikony obok siebie pokazuje arkusz kontaktowy `dev/icons.html`. Ikona zajmuje 62% średnicy znacznika.
- **Chipy filtrów:** włączony ma pełne tło w kolorze kategorii i tekst `--cat-*-on`. Wyłączony jest przezroczysty, ma przekreślony tekst i krycie 55%.

## Ilustracje dań (styl A, „Flat print”, wybrany 2 grudnia 2026)

Pilotaż: `prototypes/illustration-pilot.html`. Od 22 grudnia 2026 (B-259) ilustracje są wycięte z tła jak papierowe figurki i stoją wszędzie: na mapie, listach i w kartach. Docelowo dania mają być rysowane od nowa z warstw papieru (B-260). Danie ma być przede wszystkim łatwe do rozpoznania, a nie apetyczne.

**Zasady:**
- **Styl:** płaski druk jak plakat turystyczny z lat 50. Płaskie plamy koloru bez gradientów, ciemnobrązowy kontur atramentem (`#2a1c12`) o równej grubości, lekkie ziarno papieru i drobne przesunięcie druku.
- **Paleta:** szafranowy żółty, pomidorowa czerwień, oliwkowa zieleń, terakota i krem, a gdy danie tego wymaga, brąz kakao lub słomkowy.
- **Kompozycja:** widok 3/4 z góry, światło z lewej góry (prosty płaski cień), danie na środku z szerokim marginesem, jeden obiekt.
- **Podstawa:** kremowy talerz z cienkim terakotowym rantem. Sery i wędliny leżą na okrągłej drewnianej desce.
- **Tło obrazu źródłowego:** jednolite, w kolorze papieru `#f6ead2`; skrypt je wycina. Bez tekstu, stołu i rekwizytów (wyjątek: widelczyk lub nóż, gdy pomaga zrozumieć danie).
- **Plik:** generacja 1024×1024 (Figma AI, model gpt-image-2.5-flare), źródło zapisane jako WebP 768 px, jakość 82, zwykle 50–85 kB.
- **Na stronie:** figurka z białym brzegiem `#fffaf0` i miękkim cieniem, bez krążka (`src/stamp.ts`, na mapie `stampSvg` w `regions/flat/marks.ts`). W karcie dania ma 112 px i stoi przy nazwie, na listach i w wyszukiwarce 34–40 px, na mapie ok. 22 px. Kategorię mówi napis w karcie i filtr. Danie bez ilustracji pokazuje pieczątkę: pierścień w kolorze kategorii z ikoną.
- **Nowa ilustracja:** zapisz obraz jako `art/illustrations/<id-dania>.webp` (id z `data/regions/*.json`) i uruchom `python scripts/trace-illustrations.py`. Skrypt zrobi z niego `src/illustrations/<id-dania>.svg` w stylu plakatu, a strona wykryje go sama.
- **Na stronie jest SVG, nie WebP** (wybór użytkownika z 3 grudnia 2026, porównanie: `prototypes/illustration-svg.html`). Obraz zmniejszamy do 512 px, sprowadzamy do 16 kolorów i obrysowujemy (vtracer), a na końcu wycinamy z tła. Wychodzi płaski sitodruk, który pasuje do stylu A. Pliki mają 15–150 kB, a po gzipie są około 4 razy mniejsze. WebP w `art/` to źródło, nie trafia na stronę.
- **Kontrola w małym rozmiarze:** zanim dodasz partię, obejrzyj ją wyciętą w kółko 52 px. Danie musi być rozpoznawalne.

**Stały prompt.** W miejsce `{opis}` wpisz, co widać na talerzu, konkretnie i ze składnikami. Nie zmieniaj reszty:

> Flat vintage illustration of {opis} on a round cream ceramic plate with a thin terracotta rim. Style: 1950s Italian travel poster and vintage cookbook print. Flat colour shapes, no gradients, bold dark-brown ink outline (#2a1c12) of even weight, limited palette of saffron yellow, tomato red, olive green, terracotta and cream, subtle paper grain and slight print misregistration. Three-quarter view from above, light from top left shown by a simple flat shadow. Plate centred with generous margin, single object, plain warm paper background colour #f6ead2, no text, no table, no props.

Dla serów i wędlin zamień „on a round cream ceramic plate with a thin terracotta rim” na „on a round wooden board”.

**Kontrola:** każdą nową ilustrację porównaj z serią na stronie pilotażu, w zakładce „Series”. Szukaj innego kąta, światła, palety albo tła i odrzucaj obrazy, które odstają.

## Styl okładek (G, od 22 grudnia 2026)

Wyszedł z okładki książeczki o Sycylii z puszką sardynek (`docs/druk/ksiazeczka-sycylia/okladki-sicily/` w folderze nadrzędnym). Używamy go w druku (okładki, plansze miejsc) i w daniach na stronie (mapa, listy, karty), na stałe i bez flagi. Danie bez takiego rysunku pokazuje zwykłą ilustrację. Gotowe dania: Sycylia.

**Wspólne zasady:**
- **Jeden bohater.** Jeden duży przedmiot albo jedzenie robi układ całego obrazu. Bez talerza i bez kilku małych rysunków obok siebie.
- **Kontur:** ciemny atrament `#241a22`, gruby, o równej grubości, z zaokrąglonymi łączeniami.
- **Kolory:** płaskie, 2–4 mocne na rysunek, bez gradientów. Bierzemy je z samego jedzenia i miejsca (Bronte: zieleń i fiolet pistacji, czerń lawy), nie z flagi. Stałe: krem `#fff6e0`, żółty `#f7c51e`, czerwony `#d3261c`, pomarańczowy `#e8842a`, fiolet `#74305a`, zieleń `#4f8f34`.
- **Skrót ważniejszy niż przepis:** pokazujemy to, po czym danie się poznaje (ogony sarde a beccafico, śmietana na granicie), także kosztem proporcji.

**Dania (ikony):**
- Pole 100 × 100, kontur 4, drobne kreski 2–3, biały brzeg `#fffaf0` dookoła całej sylwetki, pojedynczy jasny odblask. SVG do około 10 kB.
- Najwyżej 2–3 duże kształty. Danie ma być rozpoznawalne w 22 px; sprawdzamy je na zieleni mapy w 22, 27 i 44 px obok reszty serii.
- Bez ziarna: poniżej około 100 px i tak go nie widać.
- Nowe danie dopisujemy do skryptu (`scripts/cover-dishes-sicilia.mjs`). Skrypt zapisuje `src/illustrations/cover/<id-dania>.svg`, a strona sama go wykrywa.
- Automatyczne przerabianie starych ilustracji na ten styl nie działa: talerze zostają, a kolory się psują.

**Winiety miejsc na mapie (Sycylia, od 22 grudnia 2026):**
- Wyglądają jak wycięte z plansz miejsc: jedzenie w skali krajobrazu (Etna jest pistacją), bez oczu i buziek, pod spodem zwykle czarna ziemia albo ciemna woda, czasem mały człowiek dla skali.
- Pole 100 × 80, podstawa na dolnej krawędzi, kontur 2–2,6, drobne kreski 1–1,5. Linia lekko drży. Biały brzeg dodaje mapa.
- Cień robi rzadkie ziarno: jedna ścieżka kropek w kolorze atramentu, bo mapa usuwa gradienty i filtry.
- Przed dodaniem sprawdzamy rysunek w 40 i 54 px. Dwa podobne kształty nad łukiem układają się w buzię.
- Rysunek nie wychodzi dużo ponad pole: wyższy zasłania podpis sąsiada, a panel ucina mu czubek.
- Plik: `src/explainers/capitals/regions/flat/sicilia-vig.ts`, na stałe, bez flagi.

**Druk i duże obrazy (od około 100 px):**
- Cienie robi ziarno tej samej czerni zamiast półtonów, kolor jest minimalnie przesunięty względem konturu, a linie lekko drżą.
- Tytuł: Bodoni Moda, kursywa 800, tylko nazwa miejsca albo regionu.
- Plansza miejsca ma proporcje 320 × 200. Wzór i skrypt: `docs/druk/ksiazeczka-sycylia/plansze-bronte/`.
- Na stronie: duże karty Bronte, Modiki, Marsali i Ragusy (id `ragusano`: most z serami i osioł z serami) pokazują na zmianę po dwa takie obrazy zamiast sceny z papieru (`src/illustrations/cover-places/`, `regions/flat/cover-scenes.ts`). Ciekawostki stoją wtedy pod obrazem, a na telefonie na końcu karty. Cukiernia Santa Caterina w Palermo ma jeden taki obraz: Fontana Pretoria jako cassata. Katania też ma jeden: targ z góry, z plastrami bakłażana zamiast parasoli (`catania-c.webp`). Salina też ma jeden: Stromboli wybucha kwiatem kapara (plik `eolie-a.webp`). Scopello też ma jeden: bliźniacze skały jako bottarga (plik `tonnara-b.webp`, bo id miejsca to `tonnara`), a Trapani wiatrak z salin jako młynek do soli. Acireale tak samo: Etna jako brioszka, której odrywają czubek (`granita-b.webp`, id `granita`). Poza Sycylią pierwszy jest Mediolan: tramwaj wyjeżdża z kości ossobuco (`trattoria-milanese-b.webp`). Obraz dobiera się po samym id miejsca, więc id musi być jedno na wszystkie stolice (`trattoria` jest w wielu miastach). Castelvetrano (id `belice`) ma trzy na zmianę: świątynia z oliwek, oliwka w siatce i czarny chleb jako pastwisko.

## Telefon

- **Do 800 px szerokości:** mapa zajmuje cały ekran, a panel jest kartą wysuwaną od dołu (src/bottom-sheet.ts). Karta ma trzy pozycje: pasek (108 px), pół ekranu i pełny ekran. Przeciąga się ją za uchwyt albo za treść, a stuknięcie w uchwyt przechodzi do następnej pozycji. Wybór regionu lub dania podnosi kartę do połowy, a mapa kadruje się w części nad kartą.
- **Nagłówek w jednym rzędzie:** tytuł i przycisk „Filters”, który rozwija kategorie w siatce. Liczba przy przycisku mówi, ile kategorii jest włączonych. Skróty (anatomia past, sceny 8-bit) są w panelu startowym w sekcji „Try these”.
- **Karta dania:** nazwa stoi przed sceną 8-bit, żeby było ją widać w zwiniętej karcie.
- **Dotyk:** zoom dwoma palcami, więc przyciski +/− są ukryte i zostaje tylko ⌂ w prawym górnym rogu. Nie ma dymków. Cele dotyku mają co najmniej 40–44 px.
- **Telefon w poziomie** (wysokość do 500 px): panel zostaje z boku (340 px), nagłówek jest zwarty jak na telefonie.

## Furtka na styl 4X

Żeby później dało się dodać motyw „plansza strategiczna” bez przepisywania aplikacji:

1. **Tylko tokeny.** Kolory, fonty, promienie i cienie bierzemy wyłącznie z `src/tokens.css`. Motyw 4X to drugi zestaw wartości pod `[data-style="board"]`.
2. **Kształt znacznika w jednej funkcji.** Rysowanie znacznika (pieczątka teraz, heks później) jest w jednym miejscu kodu i przyjmuje kategorię oraz stan.
3. **Mgła jako osobna warstwa.** Mapa ma osobną grupę SVG na nakładki regionów. W fazie gry trafi tam mgła nad nieodkrytymi regionami. W stylu vintage będzie to sepiowe kreskowanie, w 4X szare.
4. **Kolory makroregionów** (północ, centrum, południe, wyspy) są zdefiniowane jako tokeny, chociaż styl vintage ich nie używa.


## Profil smaku wina (sześciokąt, docs/PLAN-WINA.md krok 11)

Skala 0–5 na osiach Sweet, Acidity, Tannin, Body, Alcohol, Aroma. To szacunek, na karcie podpisany „Estimated · 0 to 5”, tak jak profil dań. Zasady, żeby wina dało się porównywać ze sobą:

- **Alcohol**: punkt zaczepienia to minimalny `titolo alcolometrico` z *disciplinare* (infoboks artykułu it.wikipedia ze źródeł wina): do 10,5% → 1, 11–11,5% → 2, 12–12,5% → 3, 13–13,5% → 4, od 14% → 5; wina wzmacniane → 5. W winach słodkich (Brachetto, Moscato) bierzemy alkohol rzeczywisty (*alcole svolto*), bo to on czuć w kieliszku, a nie całkowity z cukrem. Gdy w źródle jest kilka wersji, bierzemy tę, którą opisuje wpis; gdy nie ma liczby, szacunek według stylu.
- **Sweet**: wina wytrawne 0, z lekką słodyczą lub Extra Dry 1–2, wina słodkie (passito, vendemmia tardiva) 4–5.
- **Tannin**: białe i musujące białe 0, różowe 1, lekkie czerwone 1–2, Nebbiolo, Aglianico, Sagrantino 5.
- **Acidity, Body, Aroma**: szacunek według szczepu, stylu i opisu w źródle; różnica o 1 punkt to szum szacunku.
- Inne napoje dostaną własne osie (sweetness, bitterness, herbal, citrus-fruit, alcohol, body), opisane tutaj, gdy dojdą dane.
