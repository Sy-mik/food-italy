# Strony dań i regionów dla wyszukiwarek (B-081)

Aplikacja ma adresy z `#` (`#dish/carbonara`), których wyszukiwarka nie traktuje jako osobnych stron. Dlatego `npm run build` po `vite build` uruchamia `scripts/build-pages.ts` (osobno: `npm run pages`, wymaga gotowego `dist/`), który dopisuje do `dist/`:

- `dish/<id>/` – strona każdego dania: opis, ilustracja, przewodnik (`guide`, jeśli danie go ma), podpisy z planszy miasta (z linkiem do niej), gdzie zjeść, co wypić, inne dania regionu, źródła,
- `region/<nazwa>/` – strona każdego regionu z listą dań,
- `dishes/` – spis wszystkich dań (link w stopce panelu, po nim robot trafia do reszty),
- `sitemap.xml` i `pages.css` (`src/tokens.css` + `src/pages.css`).

Treść pochodzi tylko z `data/` i z opisów miejsc na planszach stolic (`src/explainers/capitals/cities/`), więc nowe danie dostaje stronę samo. Generator przerywa build, gdy dwie strony mają ten sam tytuł lub opis albo gdy link prowadzi do pliku, którego nie ma.

Przycisk na stronie otwiera danie na mapie (`#dish/<id>`). Adresy w aplikacji się nie zmieniły.

**Adres publiczny** (`canonical`, `sitemap.xml`) jest w stałej `SITE` w skrypcie i w `<link rel="canonical">` w `index.html`, `drinks/index.html` i `seasons/index.html`. Przy zmianie domeny popraw wszystkie cztery miejsca.

**`robots.txt`** nie ma: wyszukiwarki czytają go tylko z korzenia domeny (`sy-mik.github.io/robots.txt`), a strona leży w podfolderze. Mapę witryny zgłasza się ręcznie w Google Search Console. Dodamy go razem z własną domeną.

**Poza zakresem:** adresy ścieżkowe w samej aplikacji, analityka, wersje językowe, strony win i sezonów.
