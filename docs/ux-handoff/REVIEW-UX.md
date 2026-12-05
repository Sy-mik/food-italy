# Flavours of Italy: przegląd UX i kierunek

*5 grudnia 2026. Na podstawie `docs/ux-handoff` (38 zrzutów, README) i `docs/PLAN-ROZWOJU.md`. Nie zmienia kodu, kierunek „Vintage ricettario” zostaje.*

## Diagnoza w jednym akapicie

Treść jest bardzo mocna, ale aplikacja jest dziś zbiorem świetnych mini-aplikacji wokół mapy, która sama mówi o jedzeniu niewiele. Na mapie kraju są tylko stolice (`d02`). Na mapie regionu dania nie są powiązane z listą, a otwarta karta dania nie pokazuje, skąd danie jest (carbonara w `d06`: Lazio nie jest wyróżnione, Rzym nie jest zaznaczony). Najlepsze „mapy jedzenia” w aplikacji są schowane w pełnoekranowych objaśnieniach: Seasons (`d20-seasons`), Taste borders, mapa pochodzenia makaronów. Dlatego lista wygrywa jako start, a mapa jest tłem. Większość problemów z README (start na liście, 5 przycisków w nagłówku, różne „chromy” objaśnień, długa karta) wynika z tego jednego.

## Kierunek: mapa z soczewkami

Zamiast kolejnych osobnych ekranów: **jedna mapa, wiele soczewek** (tak jak 39 „soczewek” w italiaciv). To jest też dokładnie „gamifikacja jako warstwa na mapie”.

- Przełącznik soczewek na mapie (lewy górny róg, obok Map | List): **Capitals** (domyślna, jak dziś, bez pinezek dań: decyzja „Capitals, not pins” zostaje), **This month** (dane z Seasons), **Your passport** (pieczątki i postęp na regionach; nie mgła wojny, tylko wypełnienie albo pieczątka na spróbowanych), **Taste borders**, **Pasta origins**, **Thread** (aktywna nitka: numerki i linia, reszta przygaszona).
- Dwie z tych warstw są już w planie: §17 etap 4 („warstwa na mapie this month”) i §12 („nitka na mapie”). Rekomendacja to po prostu potraktować je jako system, a nie dwa wyjątki.
- Objaśnienia, które są mapą, stają się soczewkami. Objaśnienia, które mapą nie są (Families, Aging, Roman pastas, Strange pizzas, paszport), zostają planszami we wspólnej ramie (P2).
- Motyw „4X / plansza strategiczna” z przyszłości to wtedy naturalne rozwinięcie soczewek, a nie osobny tryb.

## Priorytety

### P0. Błędy, niezależnie od redesignu (1–2 dni)

README punkty 12–19: wychodząca za ekran szuflada Filters (`d08`), ucięty popover monet (`d12`), ucięte opisy w Filters na telefonie (`m06`), „Torino” i centrowanie mapy (`m02`), paszport szerszy niż ekran (`m10`), ucięte etykiety działek (`m08`), niespójne skróty prowincji, zmiana adresu między objaśnieniami. Do tego dokładam **punkt 8 (karta nie przesuwa mapy ani listy)** jako błąd, nie kwestię gustu: to podstawowa więź między kartą a mapą.

### P1. Rdzeń: mapa, karta, nagłówek (największy zwrot)

1. **Start na mapie**, na desktopie i telefonie. Panel startowy zaczyna się od „This month in Italy” (już zrobione), potem nitki i regiony. Lista zostaje jako drugi widok. Na telefonie sheet startuje w połowie, nie zwinięty.
2. **Karta ↔ mapa:** otwarcie dania (z listy, linku, wyszukiwarki) przybliża region, wyraźnie go wyróżnia (dziś krem na kremie, `d04`), zaznacza miejsce pochodzenia i przewija listę. Linie szlaków tylko dla zaznaczonego dania albo stolicy, nie wszystkie naraz (`d04`, punkt 22).
3. **Nagłówek do trzech rzeczy:** wyszukiwarka · **Explore ▾** (diagramy i plansze) · **jedna pigułka postępu** („✦ 0/20 · ● 0”, otwiera paszport z sakiewką). Filters schodzą na pasek mapy/listy, bo filtrują to, co tam widać (to też naprawia wychodzenie za ekran). Menu „8-bit 200” wychodzi z nagłówka: nowa osoba nie wie, co to jest, a lista scen może być sekcją w Explore albo stroną w paszporcie.
4. **Karta dania krótsza i w kolejności czytania:** stempel + nazwa (też na desktopie, dziś pierwsza jest scena 8-bit) → Tried / Want + jedna linia „Emilia-Romagna 0/10” → opis → scena 8-bit (niższa, jak pasek) → profil smaku → Where to eat → **„Go deeper”: objaśnienia jako mała siatka kafli 2×N zamiast stosu dużych kart** → Keep exploring → źródła. Wyrzucić z karty przycisk Passport (pieczątka i toast już do niego prowadzą) i plakietkę nitki nad nazwą (nitka jest w Keep exploring). Cel: ok. 2,5 ekranu zamiast 5. Warto to zrobić **przed fazą 3**, bo „Where to eat” urośnie.

### P1. Jeden model postępu

Dziś na jednej karcie są 4–5 mechanik naraz (`d05-*`). Mechaniki są dobre, brakuje jednego zdania, które je spina. Proponuję regułę i trzymanie się jej w tekstach i ikonach:

- **Eat → stamp** (paszport, tylko za „Tried it”).
- **Explore → coin** (sceny 8-bit; monety odblokowują plansze bonusowe).
- **Thread → golden coin.**

W panelu startowym jeden blok „How it works” z tymi trzema liniami (zwijany po pierwszej wizycie). W nagłówku jedna pigułka zamiast dwóch przycisków. Przy monecie w scenie podpis „coin 1/3”, żeby było wiadomo, co się dzieje. I zasada na przyszłość: **żadnej nowej mechaniki**, dopóki te trzy nie są zrozumiałe.

### P2. Wspólna rama objaśnień

Jeden komponent dla wszystkich plansz: pasek u góry na papierze, ścieżka „Explore / Taste borders”, tytuł Bodoni kursywą w jednym rozmiarze, „✕ Close” zawsze w tym samym miejscu, Esc, ten sam fokus, ta sama maksymalna szerokość. Paszport może mieć ciemne tło jako „przedmiot”, ale z tą samą ramą.

**Plansze stolic:** zostawiłbym je w miejscu mapy, bo to najgłębszy poziom przybliżenia, a nie diagram. Wtedy usunąć „✕ Back to the map” i zostawić jedną drogę: okruszki w panelu („← Lombardy · All of Italy”). Bez informacji turystycznej i dolnego panelu, zgodnie z decyzją z 4 grudnia.

### P2. Reguła trzech języków graficznych

- **Plakat / ricettario:** wszystko, co czytasz i czym nawigujesz (UI, dania, panele).
- **Rycina / infografika:** wiedza (diagramy, soczewki z danymi, źródła i pewność).
- **8-bit:** zabawa i nagrody (sceny, monety, paszport, plansze stolic, Strange pizzas).

Wniosek praktyczny: krój pikselowy nigdy w nawigacji ani w tekście ciągłym. Łamią to dziś przycisk „8-bit 200” i plakietki „About” w panelu stolic (`d20-capitals-milano`). Pikselowe etykiety działek na samej planszy są w porządku. Kroje jako tokeny (`--font-ui`, `--font-display`, `--font-play`), żeby motyw 4X mógł je podmienić.

### P3. Telefon

Docelowo dolny pasek z 4 pozycjami: **Map · List · Explore · Passport**. Rozwiązuje brak dostępu do paszportu i monet z mapy (punkt 23) i odciąża nagłówek, w którym zostaje logo i lupa. Filters na pasku nad mapą/listą, jak na desktopie.

## Czego nie ruszać

Paleta, twarde cienie, pieczątki dań, jakość i uczciwość objaśnień (oznaczenia pewności, źródła), sceny 8-bit i plansze stolic jako wyróżnik, układ lista/szczegół i bottom sheet. Mapa kraju bez pinezek dań jako widok domyślny.

## Odpowiedzi na pytania z README §8

1. **Start:** mapa z soczewką Capitals, a w panelu „This month” na górze. Nie osobny ekran sezonu.
2. **Postęp:** Eat → stamp, Explore → coin, Thread → golden coin; jedna pigułka w nagłówku, jedno miejsce (paszport z sakiewką).
3. **Rama objaśnień:** jedna wspólna. Wyjątek tylko dla stolic jako poziomu mapy.
4. **Krótsza karta:** nowa kolejność + „Go deeper” jako siatka kafli; bez zakładek (ukrywają treść na telefonie i psują przewijanie).
5. **Języki graficzne:** czytanie = plakat, wiedza = rycina, zabawa = 8-bit.

## Proponowana kolejność

1. P0 (błędy) i synchronizacja karta ↔ mapa.
2. Nagłówek i start na mapie.
3. Karta dania i model postępu (jeden sprint, bo dotykają tych samych elementów).
4. Wspólna rama objaśnień, potem soczewki (najpierw This month i Your passport, bo dane już są).
5. Dolny pasek na telefonie.

Sugeruję wstrzymać nowe plansze stolic (Genua, Rzym z §18–19) do czasu kroków 1–3: każda nowa plansza dokłada treści do układu, który najpierw trzeba uporządkować.
