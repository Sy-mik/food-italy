# Strony dań i regionów dla wyszukiwarek (B-081)

Aplikacja ma adresy z `#` (`#dish/carbonara`), których wyszukiwarka nie traktuje jako osobnych stron. Dlatego `npm run build` po `vite build` uruchamia `scripts/build-pages.ts` (osobno: `npm run pages`, wymaga gotowego `dist/`), który dopisuje do `dist/`:

- `dish/<id>/` – strona każdego dania: opis, ilustracja, przewodnik (`guide`, jeśli danie go ma), podpisy z planszy miasta (z linkiem do niej), gdzie zjeść, co wypić, inne dania regionu, źródła,
- `region/<nazwa>/` – strona każdego regionu z listą dań,
- `place/<miasto>/<miejsce>/` – strona każdego miejsca z planszy stolicy (B-264, 174 strony): scena z dużej karty (`scene.svg`), opis, dania, ciekawostki, inne miejsca regionu, źródła. Bez miejsc ukrytych (`chip: false`). Kolory scen generator bierze z klas `.c-*` w `regions/flat/flat.css`,
- `dishes/` – spis wszystkich dań (link w stopce panelu, po nim robot trafia do reszty; ten sam link stoi w `index.html`, więc działa też bez uruchamiania kodu),
- `sitemap.xml` i `pages.css` (`src/tokens.css` + `src/pages.css`).

Treść pochodzi tylko z `data/` i z opisów miejsc na planszach stolic (`src/explainers/capitals/cities/`), więc nowe danie dostaje stronę samo. Generator przerywa build, gdy dwie strony mają ten sam tytuł lub opis albo gdy link prowadzi do pliku, którego nie ma.

Rysunek dania na stronie i na obrazku podglądu jest ten sam co w aplikacji: w stylu okładek (`src/illustrations/cover/`), a gdy danie go nie ma, zwykła ilustracja.

Przycisk na stronie dania, które ma lokal, otwiera planer z tym daniem (`#plan//<id>`), a obok stoi link do mapy (`#dish/<id>`). U pozostałych dań przycisk prowadzi na mapę. Adresy w aplikacji się nie zmieniły.

**„Share”** (B-262, `src/share.ts`) na karcie dania, regionu i miejsca, a na telefonie też na karcie regionu w pasku pod planszą, wysyła adres tej strony, nie adres z `#`: część po `#` nie trafia na serwer, więc komunikator nie miałby podglądu. Ekran dotykowy otwiera systemowe udostępnianie, komputer kopiuje link. Nazwę w adresie regionu liczy `regionSlug` (`src/strings.ts`), wspólny dla przycisku i generatora. Test na buildzie: `scripts/check-share.mjs`.

**Obrazek podglądu linku** (B-263, `scripts/og-image.ts`): strona główna (`og.png`, znaczniki w `index.html`) i każda strona dania i regionu ma `og.png` 1200 × 630 (`og:image`), papierową kartkę z ilustracją, nazwą i pochodzeniem; region pokazuje trzy pierwsze dania z ilustracją, danie bez ilustracji samą nazwę, a miejsce swoją scenę (bez cieni arkuszy, bo rysowały się 2–3 s). Rysuje go resvg, bez przeglądarki, fontami z `scripts/fonts/` (licencja OFL).

**Adres publiczny** (`canonical`, `sitemap.xml`) jest w stałej `SITE` w skrypcie i w `<link rel="canonical">` w `index.html` (także znaczniki `og:`), `drinks/index.html` i `seasons/index.html`. Przy zmianie domeny popraw wszystkie cztery miejsca.

**`robots.txt`** nie ma: wyszukiwarki czytają go tylko z korzenia domeny (`sy-mik.github.io/robots.txt`), a strona leży w podfolderze. Mapę witryny zgłasza się ręcznie w Google Search Console. Dodamy go razem z własną domeną.

**Poza zakresem:** adresy ścieżkowe w samej aplikacji, analityka, wersje językowe, strony win i sezonów.
