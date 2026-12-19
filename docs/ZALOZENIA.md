# Mapa smaków Włoch: założenia projektu i stan prac

*Stan na 2 grudnia 2026*

## 1. Cel

Interaktywna mapa kulinarna Włoch. Dania są pokazane jako ikony SVG w miejscach, z których pochodzą. Projekt zaczyna od poziomu regionów, ale baza wiedzy ma rosnąć: przybliżenie mapy odsłania coraz mniejsze obszary i coraz bardziej lokalne specjały.

**Inspiracje** (tylko pomysły na działanie mapy, bez kopiowania grafik i treści):
- [italiaciv.it](https://italiaciv.it/): bardzo szczegółowy podział terytorialny. To kierunek na przyszłość, nie wymóg na teraz.
- [tasteatlas.com/map](https://www.tasteatlas.com/map): dania jako ikony bezpośrednio na mapie.

## 2. Założenia funkcjonalne

| Założenie | Jak zostało zrealizowane |
|---|---|
| Mapa interaktywna | Przeciąganie, zoom kółkiem i przyciskami, podświetlanie obszaru pod kursorem, dymki z nazwami |
| Dania jako SVG | Własne ikony w jednym stylu: po jednej dla każdej kategorii i kilka dla konkretnych dań. Obwódka ikony ma kolor kategorii |
| Na początek całe regiony | Widok krajowy pokazuje regiony z herbami albo kropkami stolic i nazwami; ikon dań na nim nie ma od 5 grudnia 2026 (a6275db), dania regionu są w panelu |
| Po przybliżeniu mniejsze obszary | Od skali ×2,2 widać granice prowincji (tylko rysunek; od B-147 kursor i kliknięcia łapie region). Pieczątki dań stoją w swojej prowincji albo miejscowości w fokusie regionu bez mapy z papieru (B-157) |
| Baza wiedzy ma rosnąć | Dane leżą w plikach JSON (jeden na region), mają schemat i walidator. Struktura pozwala dodać kolejne poziomy szczegółowości |
| Język | Interfejs i opisy po angielsku, dla turystów (D-039); nazwy dań po włosku, z angielskim tłumaczeniem tam, gdzie jest (`name.en`) |

## 3. Założenia techniczne

- **Stack:** Vite + TypeScript + D3 (`d3-geo`, `d3-zoom`), rysowanie w SVG. Nie ma backendu ani mapy kafelkowej, więc całość to statyczna strona, którą łatwo hostować.
- **Projekcja:** stożkowa konforemna, dopasowana do Włoch.
- **Geodane:** granice regionów i prowincji ISTAT (CC-BY) z repozytorium [openpolis/geojson-italy](https://github.com/openpolis/geojson-italy), w wersji 1.01.2026. Skrypt `npm run geo` pobiera je, upraszcza do 15% punktów (zachowując małe wyspy) i zapisuje jako TopoJSON (ok. 80 kB regiony, ok. 155 kB prowincje). Prowincje wczytują się w tle. Współrzędne lokali (`coords` w `data/places/`) pochodzą z OpenStreetMap przez Nominatim (ODbL); `coordsApprox: true` oznacza środek ulicy albo miasta, a pole `sources` lokali zostaje bez OSM.
- **Ikony:** pliki `src/icons/*.svg` (viewBox 64×64, kontur `#2a1c12`), wczytywane automatycznie i osadzane jako `<symbol>`.
- **Rozmiar ikon:** pieczątki dań w fokusie regionu mają stały rozmiar na ekranie przy każdym zoomie (B-157).
- **Bez nakładania ikon:** pieczątki leżące blisko siebie stoją w siatce, a te, które dalej na siebie wchodzą, rozsuwają się parami. Miejsca liczą się raz na region, filtry i rozmiar okna, nie przy zmianie zoomu (B-157, `drawFocusMarks` w `src/main.ts`).
- **Położenie „środka” obszaru:** używany jest punkt najgłębiej wewnątrz kształtu (polylabel), a nie zwykły środek ciężkości. Dzięki temu pieczątki dań nie lądują w morzu przy regionach o kształcie łuku, np. w Ligurii.

## 4. Model danych

Każdy region ma jeden plik: `data/regions/NN-nazwa.json`, gdzie `NN` to kod ISTAT regionu.

Danie ma trzy poziomy dokładności położenia. Wyższy poziom ma pierwszeństwo:
1. `coords` [lon, lat]: konkretna miejscowość, np. Recco czy Amatrice.
2. `provinces` (sigle, np. `GE`): jedna lub kilka prowincji.
3. Brak obu pól: danie całego regionu.

Pozostałe pola: `id`, `name.it` (opcjonalnie `name.en` i `name.pl`), `category` (10 kategorii), `featured` (od 5 grudnia 2026, a6275db, nie na mapie: podbija danie w wyszukiwarce `src/search.ts` i na arkuszu ikon `dev/icons.html`), `icon`, `tags` (DOP/IGP/STG/PAT/Slow Food), `description.en` i/lub `description.pl` (nowe opisy po angielsku), `sources` (co najmniej jedno źródło), a opcjonalnie też `place`, `explainer`, `scene`, `taste` i `canon` (`src/schema.ts`).

**Decyzje:**
- Regiony są identyfikowane kodem ISTAT, a prowincje siglą. Sigle są czytelne przy ręcznej edycji, a reforma sardyńska z 2026 r. przenumerowała kody prowincji na Sardynii.
- Walidator `npm run check` sprawdza schemat, unikalność `id`, istnienie ikon i to, czy prowincja leży w danym regionie. Z opcją `--links` sprawdza też, czy linki do źródeł działają.
- Każde danie wymaga źródła. Opisy są zwięzłe i niczego nie zmyślamy. Tam, gdzie pochodzenie dania jest sporne (np. tiramisù), opis mówi o tym wprost.

## 5. Wykonane prace

- Konfiguracja projektu (Vite, TS, D3, zod), `.gitignore` oraz repozytorium git (jeszcze bez commita).
- Skrypt geodanych `scripts/build-geo.mjs` i uproszczone granice w `public/data/`.
- Mapa (`src/main.ts`): dwa poziomy zoomu, przybliżanie do klikniętego regionu, klikalne prowincje (od B-147 tylko rysunek), klastrowanie ikon (usunięte w c2b3792, 4 grudnia 2026), obsługa klawiatury (Enter/Spacja na ikonie, Esc resetuje widok).
- Panel boczny (`src/panel.ts`) z czterema widokami:
  - start, z listą regionów i liczbą dań,
  - region,
  - prowincja, z jej specjałami i osobną listą dań regionalnych (usunięta w B-148),
  - karta dania.
- Filtr 10 kategorii.
- Układ responsywny: na telefonie panel jest pod mapą (dziś karta wysuwana od dołu, `src/bottom-sheet.ts`).
- 15 ikon SVG.
- **Startowa baza: 71 dań w 20 regionach** (2–6 na region), z linkami do włoskiej Wikipedii. Wszystkie linki zostały sprawdzone.
- Walidator danych, README z instrukcją dodawania dań, ten dokument.

**Weryfikacja:** build, sprawdzenie typów i `npm run check --links` przechodzą. Klikanie było testowane w przeglądarce bez okna, na desktopie i na ekranie telefonu:
- widok krajowy, Liguria, Emilia-Romania i Kalabria,
- kliknięcie prowincji Genua,
- karta dania.

Konsola nie zgłaszała błędów, a w Kalabrii ikony na siebie nie nachodzą.

## 6. Znane ograniczenia

- ~~Na widoku krajowym północ (Trydent, Wenecja Euganejska, Friuli) jest gęsta. Ikony sąsiednich regionów mogą częściowo zasłaniać nazwy.~~ *Nieaktualne od 5 grudnia 2026 (a6275db): na widoku krajowym nie ma ikon dań.*
- ~~Grupa ikon jest ustawiana w średnim położeniu swoich dań, więc przy wybrzeżu może lekko wyjść w morze (np. Tropea/Spilinga).~~ *Nieaktualne: grup ikon nie ma od 4 grudnia 2026 (c2b3792); pieczątki w fokusie (B-157) stoją w siatce.*
- Danie należy do jednego regionu. Strefa Parmigiano Reggiano obejmuje też część prowincji Mantua w Lombardii, a dziś zapisujemy to tylko w opisie.
- Opisy są opracowaniem własnym na podstawie Wikipedii. Przed publikacją warto je zweryfikować.
- Zmiana rozmiaru okna przywraca widok całych Włoch, chyba że wybrany jest region albo otwarta okolica warstwy Places: wtedy kadr wraca do nich (`ResizeObserver` w `src/main.ts`).
- ~~Nie ma wyszukiwarki ani linków do konkretnego dania lub regionu w URL.~~ *Nieaktualne: wyszukiwarka jest w `src/search.ts`, a linki mają postać `#dish/<id>` i `#region/<kod ISTAT>`.*

## 7. Następne kroki (propozycja)

1. **Więcej treści:** 8–15 dań na region, więcej dań przypisanych do prowincji i miejscowości, więcej własnych ikon.
2. ~~**Wyszukiwarka i linki w URL** (np. `#/danie/pesto-genovese`), żeby można było udostępniać konkretne miejsca.~~ *Zrobione: `src/search.ts`, `#dish/<id>`.*
3. **Trzecia warstwa zoomu:** gminy albo obszary historyczno-kulinarne (Langhe, Cilento, Salento…) jako nowy typ obszaru w danych.
4. **Dania z kilku regionów** (`regions: []`) albo strefy produkcji DOP jako osobne kształty.
5. **Dodatkowe filtry:** sezon, składnik, wino do dania.
6. ~~Pierwszy commit i hosting statyczny (np. GitHub Pages lub Netlify).~~ *Zrobione: GitHub Pages (`.github/workflows/pages.yml`).*
