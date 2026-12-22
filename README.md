# Mapa smaków Włoch

Interaktywna mapa kulinarna Włoch. Widok całego kraju pokazuje regiony i ich stolice. Po przybliżeniu (albo kliknięciu regionu) region staje się mapą z papieru, na której każde miejsce ma ikony swoich dań; panel obok wymienia miejsca i pozostałe dania regionu.

Stack: Vite + TypeScript + D3 (`d3-geo`, `d3-zoom`). Bez backendu, a cała baza wiedzy to pliki JSON w repozytorium.

```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # walidacja danych (dodaj --links, by sprawdzić linki źródeł)
npm run build    # check + typy + build do dist/
npm run geo      # ponowne wygenerowanie granic (pobiera dane ISTAT)
```

## Struktura

```
data/regions/NN-nazwa.json   ← baza wiedzy: jeden plik na region (NN = kod ISTAT)
data/places/NN-nazwa.json    ← „Where to eat it”: lokale polecane dla dań (src/places.ts)
src/monetize.ts              ← linki partnerskie GetYourGuide i adres darowizn (puste = wyłączone)
src/planner/                 ← planer wyjazdu #plan (docs/PLAN-PLANER.md), ładowany przy wejściu
src/icons/*.svg              ← ikony dań (viewBox 0 0 64 64)
src/icon-palette.ts          ← paleta i limity ikon (npm run check:icons)
src/tokens.css               ← tokeny stylu (docs/STYL.md)
scripts/build-pages.ts       ← strony dań i regionów dla Google (docs/STRONY.md), po vite build
dev/icons.html               ← arkusz kontaktowy ikon (tylko w trybie dev)
src/schema.ts                ← schemat danych (zod)
src/categories.ts            ← kategorie dań
src/main.ts                  ← mapa, zoom, układ ikon
src/panel.ts                 ← panel boczny
src/explainers/              ← objaśnienia „How it's made” (makieta 3D, three.js)
public/data/*.topo.json      ← uproszczone granice regionów i prowincji
scripts/                     ← generowanie granic i walidacja danych
```

## Jak dodać danie

1. Otwórz plik regionu w `data/regions/`, np. `07-liguria.json`.
2. Dopisz obiekt do tablicy `dishes`:

```json
{
  "id": "trofie-al-pesto",
  "name": { "it": "Trofie al pesto", "pl": "Trofie z pesto" },
  "category": "primo",
  "provinces": ["GE"],
  "coords": [9.15, 44.35],
  "place": "Recco",
  "featured": false,
  "icon": "pesto",
  "tags": ["PAT"],
  "description": { "pl": "Krótki skręcany makaron podawany z pesto, ziemniakami i fasolką." },
  "sources": ["https://it.wikipedia.org/wiki/Trofie"]
}
```

| Pole | Znaczenie |
|---|---|
| `id` | unikalny, kebab-case |
| `category` | `antipasto`, `primo`, `secondo`, `pizza`, `street`, `dolce`, `formaggio`, `salume`, `pane`, `prodotto` |
| `provinces` | sigle prowincji (`GE`, `NA`…). Bez tego pola danie dotyczy całego regionu |
| `coords` | `[lon, lat]` dokładnego miejsca, ma pierwszeństwo przed prowincją |
| `featured` | `true` podbija danie w wyszukiwarce i na arkuszu ikon (od a6275db nie na mapie całych Włoch) |
| `icon` | nazwa pliku z `src/icons` bez `.svg`. Domyślnie używana jest ikona kategorii |
| `tags` | `DOP`, `IGP`, `STG`, `PAT`, `Slow Food` |
| `guide` | opcjonalny przewodnik po angielsku: `ingredients` (małą literą), `history`, `order`, `good`; pole bez wiarygodnego źródła zostaje puste, źródła idą do `sources` |
| `sources` | co najmniej jedno źródło |

3. Uruchom `npm run check`. Skrypt sprawdza schemat, unikalność `id`, istnienie ikon oraz to, czy podane prowincje leżą w danym regionie.

### Nowa ikona

Dodaj plik `src/icons/<nazwa>.svg` z `viewBox="0 0 64 64"`, w stylu pozostałych ikon: kontur `#2a1c12` o grubości 2.5 i kolory tylko z palety w `src/icon-palette.ts` (zasady w `docs/STYL.md`). Ikona zostanie wczytana automatycznie i możesz jej użyć w polu `icon`. Sprawdź ją poleceniem `npm run check:icons` i obejrzyj na arkuszu kontaktowym: `npm run dev`, potem http://localhost:5173/dev/icons.html.

## Objaśnienia „How it's made”

Danie może mieć pełnoekranowe objaśnienie, jak powstaje: klikalną makietę 3D (three.js) z panelem kroków i animacją każdego kroku. W karcie dania pojawia się wtedy przycisk **How it's made**. Pierwsze objaśnienie to Parmigiano Reggiano.

- Kod objaśnienia leży w osobnym katalogu, np. `src/explainers/parmigiano/`: `steps.ts` (teksty kroków), `model3d.ts` (makieta), `scene2d.svg`, `scene2d.ts` i `scene2d.css` (animacje kroków w panelu), `index.ts` (układ i sterowanie).
- Danie wskazuje objaśnienie polem `"explainer": "<id>"`. Dozwolone `id` są w `src/explainers/ids.ts`, więc `npm run check` odrzuci literówkę.
- Nowe objaśnienie: dodaj katalog, wpisz `id` do `ids.ts` i loader do `LOADERS` w `src/explainers/index.ts`.
- three.js ładuje się dopiero po kliknięciu przycisku (osobny plik ~640 kB, ~165 kB gzip), więc mapa startuje tak samo szybko jak wcześniej.
- Escape albo przycisk „Back to the map” zamyka objaśnienie i wraca do karty dania. Strzałki przełączają kroki.

## Miejsca „Where to eat it”

Lokale są osobną kolekcją w `data/places/NN-nazwa.json` (jeden plik na region, `{ "region": "15", "places": [...] }`), bo jeden lokal serwuje wiele dań. Karta dania pokazuje sekcję „Where to eat it”, gdy danie ma choć jeden otwarty lokal. Pola (schemat `PlaceSchema` w `src/schema.ts`):

- `id`, `name`, `type` (pizzeria, trattoria, pasticceria…), `comune`, `province` (sigla), opcjonalnie `address`, `website`, `coords` (`[lon, lat]`, na przyszłe pinezki).
- `dishes`: `[{ "dish": "<id dania>", "note": "krótko, po angielsku, własnymi słowami" }]`.
- `recommendedBy`: np. `Michelin Guide`, `Gambero Rosso`. Wpisuj tylko, gdy jedno ze źródeł wpisu pokazuje to polecenie.
- `sources`: strona, która potwierdza, że lokal istnieje i działa (przewodnik, lista stowarzyszenia, recenzja). Same Wikipedie nie wystarczą. Opisów z przewodników nie kopiujemy.
- `verifiedAt` (RRRR-MM-DD) i `status` (`open` / `closed`). `npm run check` ostrzega o wpisach starszych niż rok, odrzuca nieznane dania i prowincje spoza regionu.

Link „Open in Maps” to wyszukiwanie w Mapach Google po nazwie i adresie, więc niczego z Google nie przechowujemy.

## Linki partnerskie i darowizny

Dwa ustawienia w `src/monetize.ts` (obiekt `MONETIZE`), oba domyślnie puste. Pusty wpis oznacza, że odpowiedniego elementu nie ma na stronie, a strona wygląda jak bez tej funkcji.

- `gygPartnerId`: identyfikator partnera GetYourGuide (`partner_id` z panelu partnera). Po wpisaniu pod listą „Where to eat it” w karcie dania (i pod „Where to eat” w karcie miejsca warstwy Places) pojawia się jeden link „Food tours in <miasto> on GetYourGuide”. Miasto to gmina lokali z listy, a gdy lokale są w kilku gminach, region. Nazwy są po angielsku (Rome, Naples, Genoa; mapa `CITY_EN` w `src/strings.ts`), tak samo w podpisach lokali; miasta bez angielskiej nazwy zostają po włosku. Przy linku stoi oznaczenie „Affiliate link · we may earn a commission”, a w stopce panelu startowego krótkie wyjaśnienie.
- `donateUrl`: pełny adres strony darowizn (`https://…`). Po wpisaniu w panelu startowym, nad stopką, pojawia się przycisk „Support the map” z dopiskiem, że to dobrowolne wsparcie. Adres, który nie zaczyna się od `https://`, jest pomijany i przycisku nie ma.

Wpisz wartość między apostrofy, uruchom `npm run build` i opublikuj stronę jak zwykle. Żeby wszystko wyłączyć, wyczyść oba pola. Strona nie ładuje skryptów partnera ani analityki, to zwykłe linki. Próg „zostawić albo usunąć” i skąd brać liczby: `docs/PLAN-ZARABIANIE.md`.

## Planer wyjazdu (`#plan`)

Widok na cały ekran pod adresem `#plan`: turysta wybiera regiony z lokalami (dziś pięć, każdy plik w `data/places/` to region) i liczbę dni w każdym, a dostaje plan dzień po dniu: dania do spróbowania, lokale z „Where to eat it” z adresem i datą sprawdzenia („Checked December 2026” z `verifiedAt`), małą mapę trasy i wydruk („Print / Save as PDF”). Plan jest w adresie, np. `#plan/liguria:2,emilia-romagna:3`, więc można nim podzielić się linkiem. Wejście: „Plan a food trip” w panelu startowym i w karcie regionu z lokalami.

- Kod w `src/planner/`, ładowany dopiero przy wejściu na `#plan`; paczka startowa rośnie tylko o link w panelu i obsługę adresu (ok. 0,4 kB gzip).
- Linki GetYourGuide (jeden na miasto) pojawiają się tylko przy wpisanym `gygPartnerId` w `src/monetize.ts`, z tym samym oznaczeniem co pod „Where to eat it”.
- Reguła podziału lokali na dni, skąd miasto na mapie (lokale nie mają współrzędnych) i próg: `docs/PLAN-PLANER.md`.

## Warstwa Places: miejsca z kanału

Okolice i miejsca z postów kanału „Italia raccontata”, np. plaże przy Mondello. Na mapie to warstwa **Places** w przełączniku warstw. W kodzie i danych nazywają się `areas` (okolice) i `spots` (miejsca), bo słowo `places` zajmują już lokale „Where to eat it”.

Stan na 13 grudnia 2026: jest jedna okolica, Zatoka Mondello (`mondello-capo-gallo` w `data/areas/19-sicilia.json`), z ośmioma miejscami, od plaży Mondello po sanktuarium Santa Rosalia i Castello Utveggio. Wskazuje dużą planszę `mondello-monti` (`src/explainers/areas/boards/`, opis w `docs/PLAN-MODEL-OSM.md`). Okolica ma stan `draft` i nie ma jeszcze posta, więc na mapie i w wyszukiwarce widać ją tylko z flagą `?demo=areas`.

- Dane: `data/areas/NN-nazwa.json`, jeden plik na region, teksty w `en` i `pl`.
- Miejsce trafia na mapę tylko wtedy, gdy ma opublikowany albo zaplanowany post. Okolica w stanie `draft` jest widoczna tylko z flagą demo, a stan `live` wymaga linku do posta.
- Na stronie są tylko fakty trwałe ze źródłem. Ceny i godziny podaje sam post.
- Plan i decyzje: `docs/PLAN-MIEJSCA.md`.

## Kierunek rozwoju

Dane są zagnieżdżone według kodów ISTAT: region → prowincja → gmina. Kolejny poziom (gminy albo obszary historyczne, np. Langhe czy Cilento) można dodać jako nową warstwę widoczną przy większym zoomie, bez przebudowy istniejących danych.

## Licencje danych

Granice administracyjne: © ISTAT, CC-BY, via [openpolis/geojson-italy](https://github.com/openpolis/geojson-italy).

Nazwy miast i szczyty: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL (`scripts/flat-map/osm-places.json`).

Współrzędne lokali planera (`coords` w `data/places/`): © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL, przez Nominatim.
