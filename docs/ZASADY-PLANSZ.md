# Zasady plansz: rozmiar, obrys, góry i wulkany

Zasady przyjęte 8 grudnia 2026 (decyzje Szymona po próbach `mondello-monti`, dużej planszy Wezuwiusza i Neapolu z wulkanem w tle). Dotyczą plansz stolic, plansz okolic warstwy Places i dużych plansz pojedynczych miejsc. Zastępują wcześniejsze założenie, że wszystko musi się zmieścić w kaflu 120 × 120 i działkach 40 × 40.

Stan: kod, który to umożliwia, powstał na gałęzi `osm-pilot` i jest w `main` od scalenia `9c6346a` (8 grudnia 2026).

## Zasady

1. **Plansza może być większa i nie musi być kwadratem.** Rozmiar i obrys dobieramy do tego, co plansza ma pokazać. Kafel może być dłuższy (Mondello ma 120 × 190), pole może być elipsą (Wezuwiusz w Neapolu) albo złożona z klocków różnej wielkości.
2. **Nie ograniczamy się do rozmiaru działki.** Miasto może mieć pole dowolnej wielkości i kształtu poza siatką 3×3. Siatka 3×3 zostaje domyślnym układem dla zwykłych działek z daniami, bo z niej biorą się kierunki świata i pozycje na mapie (`plot-geo.ts`).
3. **Góry i wulkany mają robić wrażenie.** Nie przycinamy ich wysokości po to, żeby zmieściły się w działce albo niczego nie zasłaniały. Dla porównania: Etna na działce Palermo ma 27 voxeli, Wezuwiusz w tle Neapolu 66 (Somma 56), przy masywie szerszym niż kafel główny. „Wrażenie” to nie tylko wysokość: Wezuwiusz jest szerszy niż wyższy i ma dwa garby obok siebie, jak na pocztówce.
7. **Plansza ma żyć.** Dym nad kraterem, zwierzęta, ptaki, charakterystyczne drzewa i ludzie w ruchu są mile widziane, także gdy są umowne. Zapisujemy w nagłówku pliku, że to scenografia.
4. **Pokazujemy cały obiekt, nie jego fragment.** Jeśli plansza pokazuje plażę, zatokę albo górę, ma ją pokazać w całości. Gdy się nie mieści, powiększamy planszę.
5. **Zasłanianie jest mniej ważne niż dotąd.** Duża góra może zasłonić część planszy w niektórych obrotach. Obroty nadal oglądamy, ale zasłonięcie nie jest już powodem, żeby coś obniżać albo przesuwać.
6. **Duży obiekt stoi na planszy miasta jako pole, nie na osobnej planszy.** Próba z osobną planszą Wezuwiusza (objaśnienie `closeups`, przycisk „SEE IT UP CLOSE”) została 8 grudnia 2026 wieczorem usunięta: Szymon uznał, że samotny widok wulkanu nie jest potrzebny. To, co było na niej najlepsze (obserwatorium, ścieżka na krater z turystami), przeszło na pole w Neapolu. Rzeczy związane z obiektem (tu tarasy pomidorów) stawiamy na nim samym zamiast na osobnej działce obok. Kod `closeups` nie trafił do żadnego commita, więc nie ma go w historii gita.

8. **Pola wokół miasta stoją w prawdziwych kierunkach.** Skoro pole nie musi leżeć w slocie siatki, stawiamy je tam, gdzie wypada kierunek od miasta (współrzędne z `plot-geo.ts`), a miejsca leżące dalej w tym samym kierunku stoją dalej od kafla. Odległości wolno ścisnąć, kierunków nie zmieniamy. Przykład: w Neapolu Wezuwiusz stoi na wschód od miasta, pola pomidorów u jego południowego podnóża, Gragnano dalej na południowy wschód, Sorrento na południe.

9. **Plansza jest od razu zbudowana, bez animacji budowy** (decyzja Szymona, 9 grudnia 2026). Dotyczy plansz stolic, makiet regionów, zbliżeń na makiecie, plansz okolic i stron w `dev/`. Silnik domyślnie rysuje gotową planszę (`createBoard` bez `t`), a przycisku REPLAY nie ma. Parametr `?cpt=<sekunda>` zostaje tylko do zrzutów ekranu. Ruch na gotowej planszy (rozdział 7: dym, zwierzęta, ludzie, płynny obrót) zostaje.

## Co z danych, a co umowne

- Proporcje wysokości między szczytami bierzemy ze źródeł (Monte Gallo 562 m i Monte Pellegrino 606 m; Gran Cono 1281 m i Monte Somma 1132 m). Po zmianie kształtu mierzymy faktyczne szczyty w voxelach, bo mnożnik w funkcji wysokości to nie to samo co wysokość szczytu.
- Kształt, stromość, odległości i scenografia mogą być umowne. Nagłówek pliku planszy wymienia, co jest z danych, a co umowne.
- Fakty w opisach miejsc mają źródło, jak na pozostałych planszach.

## Koszty, o których trzeba pamiętać

- **Wielkość postaci.** Większy świat to mniejsze postacie i domy w widoku całej planszy. Mondello z całą plażą: około 2,4 raza mniejsze niż na planszy 120 × 120. Neapol z wulkanem w tle: około 20% mniejszy.
- **Telefon.** Okno planszy na telefonie pokazuje kafel główny w skali 1:1, więc duże pole w tle albo szczyt wulkanu nie mieści się w pierwszym widoku. To jest otwarte i wymaga osobnego rozwiązania.
- **Podpisy.** Pole poza siatką dostaje podpis jak działka; gdy pole i działka mają ten sam tag, podpis się powtarza (w Neapolu dwa razy „Vesuvio”).

## Jak to zrobić w kodzie

| Potrzeba | Gdzie |
| --- | --- |
| Wyższy sufit świata (domyślnie 84 voxele) | `world.zmax` planszy okolicy lub dużej planszy; `City.world.zmax` dla miasta |
| Margines płótna nad wysokim obiektem | `world.top` / `City.world.top` (piksele) |
| Plansza okolicy o własnym boku i obrysie | `AreaBoard.world = { side, origin, top, zmax }`; pola, w których nic nie stoi, zostają puste |
| Dłuższy kafel „na wesoło” | `makeBuild(NY, xs)` w `areas/boards/mondello-play.ts` |
| Pole poza siatką 3×3 na planszy miasta | `World.field(x0, y0, wx, wy, tag, top, fn)`; `top` zwraca 0 tam, gdzie pola nie ma |
| Miejsce na takie pole | `City.world.pad = [x, y]`: dodatkowe pola przed układem 3×3, o współrzędnych ujemnych |
| Silnik dla miasta z własnym światem | `engineFor(city)` zamiast `createBoard` / `renderPlotSprites` |

Silnik trzyma wysokość voxela w 16 bitach, więc szczyty powyżej 127 voxeli są bezpieczne.

## Kontrola przed oddaniem

- widok startowy i wszystkie trzy obroty;
- tryb nocny;
- telefon (okno planszy i karty);
- konsola bez błędów, `npm run check`, `npm run build`;
- w opisie zmian: co jest umowne i czego nie sprawdzono.

## Przykłady

- `areas/boards/mondello-monti.ts`: cała plaża, Monte Gallo i Monte Pellegrino, obrys z klocków.
- `capitals/cities/napoli.ts`, `buildVolcano`: Wezuwiusz jako pole-elipsa w tle planszy miasta, z tarasami pomidorów, domem z piennolo, obserwatorium i ścieżką na krater na zboczach; budynki na stromym stoku są wcięte w teren.

Następna w kolejce jest Etna na planszy Palermo, tym samym sposobem co Wezuwiusz w Neapolu.
