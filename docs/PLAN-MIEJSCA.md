# Plan: miejsca z kanału na mapie (do realizacji w Claude Code)

*Zapisany 7 grudnia 2026, uzupełniany przy kolejnych krokach: stan podają daty przy wpisach. Repo: `food-italy`. Krok 7 dotyczy repo `sycylia-pipeline`.*

## Po co

Kanał „Italia raccontata” i strona Flavours of Italy mają się nawzajem zasilać. Post o miejscu dostaje ze strony planszę albo mapę jako slajd do zapisania. Strona dostaje pinezkę miejsca z kartą i linkiem do posta. Pierwszy test: plaże przy Mondello.

Trzy zasady nadrzędne. Jeśli któryś krok z nimi koliduje, wygrywają zasady:

1. **Post nie czeka na stronę.** Post powstaje ze zdjęć i tekstu w `sycylia-pipeline`. Plansza wchodzi do niego jako slajd, jeśli jest gotowa. Jeśli nie jest, post wychodzi bez niej.
2. **Jedna plansza na okolicę, nie na miejsce.** Okolica Mondello i Capo Gallo to jedna plansza z kilkoma miejscami, która obsłuży kilka postów.
3. **Tylko miejsca z postów.** Nie budujemy katalogu turystycznego. Miejsce trafia na mapę, gdy ma opublikowany albo zaplanowany post. To ta sama logika co zamknięty kanon dań. *9 grudnia 2026, decyzja Szymona: zasada nie obowiązuje, plansze i miejsca rozwijamy niezależnie od postów (zob. D3 w `docs/PLAN-MODEL-OSM.md`, sekcja dużej planszy).*

## Decyzje do potwierdzenia przed startem

Claude Code: zanim zaczniesz krok 1, pokaż tę tabelę Szymonowi i zapytaj o każdą pozycję. Nie zgaduj.

| # | Decyzja | Propozycja | Dlaczego |
|---|---|---|---|
| D1 | Nazwy | W interfejsie warstwa **Places**. W kodzie i danych `areas` (okolice) i `spots` (miejsca) | `data/places/` i `src/places.ts` to już lokale „Where to eat it”, więc słowo `places` w kodzie jest zajęte |
| D2 | Gdzie to żyje | Warstwa mapy w części Food (`src/map-layers.ts`), nie osobna strona | Przełącznik warstw i adresy `#map/…` już istnieją, a miejsca mają stać obok dań |
| D3 | Język | Dane w `en` i `pl`. Interfejs strony po angielsku jak dotąd. Slajdy eksportowane na kanał po polsku | Kanał jest po polsku, strona po angielsku |
| D4 | Plansze a zasada „bez obrazów AI” z `kanal.md` | Plansze i mapy rysowane kodem wolno użyć jako slajd-mapę. Ilustracji dań z `src/illustrations/` (generowane w Figma AI) w postach nie używamy | Plansza to schemat orientacyjny, nie udawane zdjęcie. Decyzja należy do Szymona |
| D5 | Lista miejsc na pierwszej planszy | Kandydaci: plaża w Mondello, Addaura, Capo Gallo, Barcarello, Sferracavallo, Isola delle Femmine | Listę i kolejność ustala Szymon, bo to jego okolica i jego post |
| D6 | Fakty praktyczne | Na stronie tylko fakty trwałe (rodzaj plaży, dojście, czy jest odcinek bezpłatny). Ceny i godziny tylko w poście, z datą sprawdzenia | Strona nie może kłamać po sezonie. `kanal.md` wymaga źródła i daty dla każdego faktu |

## Podjęte decyzje (7 grudnia 2026)

Szymon przyjął wszystkie propozycje z tabeli bez zmian.

| # | Decyzja |
|---|---|
| D1 | W interfejsie warstwa **Places**. W kodzie i danych `areas` (okolice) i `spots` (miejsca) |
| D2 | Warstwa mapy w części Food (`src/map-layers.ts`), nie osobna strona |
| D3 | Dane w `en` i `pl`. Interfejs strony po angielsku. Slajdy na kanał po polsku |
| D4 | Plansze i mapy rysowane kodem wolno użyć w poście jako slajd z mapą. Ilustracji dań z `src/illustrations/` w postach nie używamy |
| D5 | Pierwsza plansza, w tej kolejności: plaża w Mondello, Addaura, Capo Gallo, Barcarello, Sferracavallo, Isola delle Femmine |
| D6 | Na stronie tylko fakty trwałe. Ceny i godziny tylko w poście, z datą sprawdzenia |

**Nazwa okolicy (7 grudnia 2026, decyzja Szymona przy kroku 1).** Na OpenStreetMap połowa listy D5 leży poza Zatoką Mondello. Zatoka sięga od Monte Pellegrino (Addaura) do Monte Gallo. Barcarello i Sferracavallo leżą po drugiej stronie Capo Gallo, a Isola delle Femmine to osobna gmina na zachód od Palermo. Okolica nazywa się więc `mondello-capo-gallo`, „Mondello and Capo Gallo” / „Mondello i Capo Gallo”, zamiast roboczego `golfo-di-mondello`. W dalszej części planu nazwa jest już poprawiona, a przykład w „Modelu danych” zostaje jako ilustracja schematu.

## Zasady pracy

Te same co w `docs/PLAN-UX.md`:

- Jeden krok to jeden commit. Kroki po kolei.
- Po każdym kroku `npm run build` (zawiera `check`, `check:wines`, `check:icons`, `tsc`).
- Przy krokach z interfejsem zrzuty przez `node docs/ux-handoff/shoot.mjs` (desktop 1440×900, telefon 390×844) do `docs/ux-handoff/screens/after/`.
- UI i treści po angielsku, komentarze w kodzie i dokumentacja po polsku.
- Niczego nie zmyślamy. Każdy fakt o miejscu ma źródło. Położenie i układ okolicy sprawdź na mapie (OpenStreetMap), zanim cokolwiek postawisz na planszy.
- Mapa kraju bez włączonej warstwy Places ma wyglądać dokładnie jak dziś.
- Po każdym kroku zatrzymaj się i pokaż wynik. Kroki 3 i 4 są najdroższe: nie zaczynaj ich bez wyraźnego „tak”.

## Model danych

Jeden plik na region, obok dań i lokali: `data/areas/NN-nazwa.json`. Schemat (zod) w `src/schema.ts`, walidacja w `scripts/check-data.ts`.

```json
{
  "region": "19",
  "areas": [
    {
      "id": "golfo-di-mondello",
      "name": { "en": "Gulf of Mondello", "pl": "Zatoka Mondello" },
      "province": "PA",
      "coords": [13.32, 38.20],
      "lede": { "en": "…", "pl": "…" },
      "status": "draft",
      "board": "mondello",
      "posts": [{ "url": "https://www.instagram.com/p/…", "title": "…", "date": "2026-12-20" }],
      "verifiedAt": "2026-12-07",
      "spots": [
        {
          "id": "mondello-beach",
          "name": { "en": "Mondello beach", "pl": "Plaża w Mondello" },
          "kind": "beach",
          "coords": [13.325, 38.203],
          "text": { "en": "…", "pl": "…" },
          "tip": { "en": "…", "pl": "…" },
          "facts": [{ "label": { "en": "Getting there", "pl": "Dojazd" }, "value": { "en": "…", "pl": "…" } }],
          "dishes": ["arancine"],
          "eat": [],
          "sources": ["https://…"]
        }
      ]
    }
  ]
}
```

| Pole | Znaczenie |
|---|---|
| `status` | `draft` albo `live`. `draft` widać tylko lokalnie i z flagą z `src/demo-flags.ts`. `live` wymaga co najmniej jednego wpisu w `posts` |
| `board` | id planszy z kroku 4. Bez tego pola okolica ma samą kartę i pinezki |
| `posts` | linki do opublikowanych postów. To one uzasadniają obecność miejsca na mapie |
| `kind` | krótka lista: `beach`, `town`, `nature`, `sight`, `market`. Nowy rodzaj dopisujemy dopiero, gdy potrzebuje go post |
| `text` | opis ze źródłami, 1–3 zdania |
| `tip` | uwaga mieszkańca od Szymona (o której przyjść, gdzie stanąć). Bez źródła, w karcie wyraźnie podpisana jako uwaga autora. Claude Code tego pola nie wypełnia sam |
| `facts` | tylko fakty trwałe (D6), każdy pokryty przez `sources` |
| `dishes` | id dań z `data/regions`, które warto zjeść w pobliżu |
| `eat` | id lokali z `data/places`. Nowy lokal dodajemy według dotychczasowych zasad (źródło, `verifiedAt`) |
| `verifiedAt` | walidator ostrzega po 12 miesiącach, tak jak przy lokalach |

Współrzędne w przykładzie są orientacyjne. Sprawdź je przed wpisaniem.

## Krok 0. Decyzje i dokumenty

- Przejdź z Szymonem tabelę decyzji D1–D6 i wpisz wynik do tego pliku (sekcja „Podjęte decyzje”, z datą).
- Dopisz krótką sekcję o warstwie Places do `README.md` i odnośnik w `docs/PLAN-ROZWOJU.md`.

**Gotowe, gdy:** każda decyzja ma odpowiedź Szymona zapisaną w tym pliku.

## Krok 1. Dane i walidator

- `AreaSchema`, `SpotSchema`, `AreasFileSchema` w `src/schema.ts`. Loader w nowym `src/areas.ts`, wzorem `src/places.ts`.
- `scripts/check-data.ts`: unikalne `id` okolic i miejsc, prowincja leży w regionie, `dishes` i `eat` istnieją, `live` ma `posts`, każde miejsce ma źródło, ostrzeżenie o `verifiedAt` starszym niż rok, ostrzeżenie o pustym `pl`.
- Pierwszy plik `data/areas/19-sicilia.json` z okolicą `mondello-capo-gallo` w stanie `draft`. Miejsca z listy D5. Pole `tip` zostaje puste do uzupełnienia przez Szymona.

**Gotowe, gdy:** `npm run check` przechodzi, a celowo zepsuty wpis (nieznane danie, `live` bez posta) jest odrzucany.

**Stan (7 grudnia 2026): zrobione.**
- `AreaSchema`, `SpotSchema`, `AreasFileSchema` w `src/schema.ts`, loader `src/areas.ts` (`areas`, `areaById`, `spotById`, `spotMapsHref`). Link do map to wyszukiwanie po współrzędnych, bo miejsce nie ma adresu.
- Id okolic i miejsc są unikalne we wspólnym zbiorze, bo adresy `#area/` i `#spot/` nie mogą na siebie trafiać.
- Sprawdzone celowym zepsuciem pliku: prowincja spoza regionu, `live` bez posta, nieznane danie, nieznany lokal, powtórzone id i brak źródeł dają błąd. Stary `verifiedAt` i pusty tekst `pl` dają ostrzeżenie.
- `data/areas/19-sicilia.json`: okolica i sześć miejsc z D5. Współrzędne pochodzą z OpenStreetMap (Nominatim). Teksty i fakty pochodzą z it.wikipedia (Mondello, Addaura, Sferracavallo, Isola delle Femmine, rezerwaty Capo Gallo i Isola delle Femmine, obszar morski chroniony Capo Gallo – Isola delle Femmine). Wpisane są tylko zdania z tekstu stron, bez streszczeń.
- Puste celowo: `tip` (dla Szymona), `dishes` i `eat`. Żadne źródło nie łączy dań z kanonu ani lokali z `data/places` z tymi miejscami, więc nic nie wpisano.
- Do uzupełnienia ze źródeł: czy w Mondello jest bezpłatny odcinek plaży (D6). Wikipedia tego nie podaje, więc zostaje do sprawdzenia na stronie gminy Palermo. Ścieżka od Torre di Mondello do latarni jest według it.wikipedia płatna, bo prawo do niej rości sobie prywatny właściciel. To nie jest fakt trwały, więc go nie wpisano.

## Krok 2. Warstwa Places i karty

Najmniejsza wersja, która już nadaje się do podlinkowania z posta. Bez planszy.

- `src/map-layers.ts`: nowa warstwa w `LAYERS`, adres `#map/areas`. Na widoku kraju jedna pinezka na okolicę z liczbą miejsc. Po przybliżeniu regionu osobne pinezki miejsc. Stolice przygaszone, tak jak w warstwie This month.
- Karta okolicy w panelu (`src/panel.ts`): nazwa, `lede`, lista miejsc, sekcja „From the channel” z linkami z `posts`, przycisk planszy, jeśli jest `board`.
- Karta miejsca: `text`, `tip` podpisany jako uwaga autora, `facts`, dania w pobliżu (istniejące `dishRowsHtml`), lokale z `eat`, źródła, „Checked <miesiąc rok>” z `verifiedAt`, link „Open in Maps” zrobiony tak samo jak przy lokalach (wyszukiwanie, niczego z Google nie przechowujemy).
- Adresy: `#area/<id>` i `#spot/<id>`, obsłużone w `route()` w `src/main.ts` obok `#dish/<id>`. Link zawsze się otwiera, także dla `draft` z flagą demo.
- Telefon: karta w dolnym arkuszu (`src/bottom-sheet.ts`), pinezki nie nachodzą na siebie.
- Wyszukiwarka (`src/search-core.ts`): okolice i miejsca w stanie `live`.

**Gotowe, gdy:** `#spot/mondello-beach` otwiera kartę na desktopie i telefonie, warstwa włącza się i wyłącza z przełącznika, a mapa bez warstwy nie zmieniła się względem zrzutów sprzed kroku.

**Stan (7 grudnia 2026): zrobione.**
- Warstwa `areas` w `src/map-layers.ts`, w przełączniku jako **Places**, adres `#map/areas`. Przycisk jest tylko wtedy, gdy jest co pokazać: okolica `live` albo draft z `?demo=areas` (nowa flaga w `src/demo-flags.ts`, dokłada się do domyślnych jak `blocks`). Dziś wszystko jest draftem, więc na produkcji przycisku nie ma.
- Pinezki nie nachodzą na siebie. Miejsca bliżej niż 30 px na ekranie łączą się w krążek z liczbą (na widoku kraju i regionu: jeden krążek „6”). Kliknięcie krążka otwiera kartę okolicy i przybliża do jej miejsc. Przy otwartej okolicy miejsca się nie łączą: stojące za blisko są rozpychane, a kreska wskazuje prawdziwy punkt. Bez tego na telefonie nawet przy największym zoomie (40) zostawały dwie trójki. Podpis stoi po prawej, po lewej albo pod pinezką, a gdy nigdzie się nie mieści, zostaje sam dymek. Podpis otwartego miejsca jest stawiany pierwszy. Stolice są przygaszone jak w This month.
- Karty w `src/panel.ts`: okolica (lede, lista miejsc, „From the channel”, przycisk planszy przy polu `board`) i miejsce (opis, „From the author” dla `tip`, fakty, „Open in Maps” po współrzędnych, „Eat nearby” z `dishRowsHtml`, lokale z `eat`, źródła, „Checked <miesiąc rok>”). Draft ma dopisek „Draft · not on the public map yet”. Lokal w karcie miejsca i w „Where to eat it” rysuje wspólne `placeItemHtml`.
- Adresy `#area/<id>` i `#spot/<id>` w `route()` i `syncHash()` (`src/main.ts`). Link zawsze się otwiera, także do draftu bez flagi: wtedy na mapie są pinezki tylko tej okolicy. Kadr na miejsca okolicy przetrwa też pierwsze dopasowanie mapy po starcie (`ResizeObserver`), które wcześniej wracało do całego regionu.
- Wyszukiwarka (`src/search.ts`): okolice i miejsca widoczne na mapie, po nazwach `en` i `pl`.
- Sprawdzone w przeglądarce (lokalny `vite preview`, desktop i telefon): przełącznik włącza i wyłącza warstwę, krążek → karta okolicy, pinezka → karta miejsca, „←” i lista w karcie, brak błędów w konsoli. Mapa bez warstwy jest identyczna co do piksela ze zrzutem sprzed kroku (desktop i telefon). Zrzuty: `docs/ux-handoff/screens/after/places-*.png`.
- Do zrobienia przy pierwszej okolicy `live`: na telefonie czwarty przycisk warstwy zawija pasek nad mapą, a przycisk menu (Filters) spada do drugiego rzędu (`places-m-layer-country.png`). Granice regionów są uproszczone, więc przy największym zoomie linia brzegu jest kanciasta, a pinezka Capo Gallo stoi tuż przy niej w morzu. Współrzędne są dobre, to brzeg na mapie jest zgrubny.

## Krok 3. Plansza okolicy: przygotowanie silnika

Silnik voxeli (`src/explainers/capitals/engine.ts`) ma zostać bez zmian w rysowaniu. Zmienia się to, co plansza opisuje: dotąd tagi miały tylko miejsca związane z jedzeniem („bez informacji turystycznej” w komentarzu do `TagInfo`), teraz plansza okolicy ma tagi miejsc.

Najpierw przeczytaj `capitals/index.ts`, `engine.ts`, `members.ts`, `plot-geo.ts` i jedno miasto (`cities/palermo.ts`). Potem zaproponuj Szymonowi wariant i poczekaj na odpowiedź:

- **A.** Okolica jako kolejne „miasto” w objaśnieniu `capitals`, z flagą rodzaju.
- **B (rekomendowany).** Nowe objaśnienie `areas` w `src/explainers/areas/`, które używa tego samego `createBoard` i typu `City`, a wspólny układ nakładki jest wydzielony z `capitals/index.ts`. Powód: `capitals` jest spięte z daniami (`CAPITAL_OF`, lista dań w panelu, szyldy z ikonami dań), a okolica ma listę miejsc.

**Decyzja (7 grudnia 2026, Szymon): wariant B z wydzieleniem wspólnego widoku.** W `capitals/index.ts` z daniami są spięte: `CapitalId` (herby, zakładki, `PLOT_WHERE`), szyldy dań, lista „On the board” z daniami, karta dania w panelu obok. Ogólna jest tylko obsługa widoku (około 250 linii): skale, płynne przybliżanie, dwa palce, przeciąganie, ROTATE / NIGHT / REPLAY, okno przyklejone na telefonie z kartami. Ta część idzie do wspólnego modułu. Start dopiero po commicie planszy Cagliari z równoległej sesji, żeby nie mieszać zmian w plikach `capitals/`.

W obu wariantach:

- Tag planszy wskazuje `spot` z danych przez `id`. Teksty karty biorą się z `data/areas`, nie są pisane drugi raz w pliku planszy.
- Adres `#explainer/areas/<id okolicy>[/<id miejsca>]`: otwiera planszę z podświetlonym miejscem (`highlight`). Dopisz id do `src/explainers/ids.ts` i loader w `src/explainers/index.ts`.
- Widok na telefonie taki jak w miastach: plansza w przyklejonym oknie, pod nią karty miejsc, przybliżenie do miejsca z karty.
- Popraw komentarz przy `TagInfo`, żeby opisywał oba zastosowania.

**Gotowe, gdy:** pusta plansza testowa z dwoma tagami otwiera się z adresu, kliknięcie tagu pokazuje kartę miejsca z danych, a wszystkie 11 miast działa jak wcześniej (zrzuty).

**Stan (7 grudnia 2026): zrobione.**
- `src/explainers/capitals/board-view.ts`: wspólny widok planszy wycięty z `capitals/index.ts` bez zmian w działaniu. Zawiera szkielet HTML (`boardLayout`), skale, przybliżenie do miejsca, płynne przejścia, dwa palce, przeciąganie, ZOOM / ROTATE / NIGHT / REPLAY i telefon z kartami (`scrollToCard`, przewijanie kieruje kamerą). `capitals/index.ts` zmalał z 564 do 404 linii i zostało w nim to, co dotyczy dań i miast.
- Nowe objaśnienie `areas` (`src/explainers/areas/`, id w `ids.ts`, loader w `explainers/index.ts`), adres `#explainer/areas/<okolica>[/<miejsce>]`. To nakładka na całą stronę, nie plansza w miejscu mapy jak stolice. Na telefonie jest okno z planszą i karty miejsc jak w miastach. Plansza (`boards/<id>.ts`, typ `AreaBoard`) ma tylko geometrię i listę `spots`. Tagi składa `areaCity()` z `data/areas`: nazwa, opis, fakty i źródła. Tag na planszy pokazuje kartę miejsca z przyciskiem „OPEN THE CARD” (prowadzi do `#spot/<id>`). Karta miejsca na mapie ma link „See it on the board”, a karta okolicy przycisk „Open the board”.
- `data/areas/19-sicilia.json`: `"board": "mondello"`. Plansza `boards/mondello.ts` to na razie **wersja testowa**: płaski kafel z morzem, plażą z parasolami (tag `mondello-beach`) i skalistym wzgórzem (tag `capo-gallo`). Krok 4 ją zastąpi.
- Walidator: plansza z pola `board` istnieje, jest dla tej okolicy, a jej miejsca są w okolicy. Ostrzega o miejscach bez tagu (dziś cztery, bo plansza testowa ma dwa tagi).
- `TagInfo` w `engine.ts` opisuje oba zastosowania.
- Sprawdzone: zrzuty 12 plansz stolic z ostatniego commita (desktop w miejscu mapy, telefon z kartami, plus przybliżenie do działki Palermo) przed zmianą i po niej. Różnice nie przekraczają 0,71% pikseli, tyle samo co między dwiema seriami tej samej wersji (ruch ludzi, dymu i łodzi). Cagliari nie było w commicie, więc nie ma go w porównaniu. Plansza okolicy: legenda, najechanie na płótno, link z miejscem, „OPEN THE CARD”, „See it on the board” na desktopie i telefonie, bez błędów w konsoli. Zrzuty: `docs/ux-handoff/screens/after/places-board-*.png`.
- Krok zrobiony w osobnej kopii repo (git worktree) od ostatniego commita, bo równoległa sesja miała w `capitals/` niezacommitowane plansze Cagliari i Campobasso.

## Krok 4. Plansza „Mondello”, wersja 1

> 8 grudnia 2026: sposób budowania plansz okolic zmienia `docs/PLAN-MODEL-OSM.md` (mapa okolicy z OpenStreetMap bez działek „w kierunku” i zbliżenia miejsc). Wersja 1 opisana niżej zostaje planszą wskazaną w danych do czasu podmiany.
>
> 9 grudnia 2026: wersja 1 (`boards/mondello.ts`) usunięta w 1734bcb. Okolica Mondello wskazuje teraz dużą planszę `mondello-monti` (`"board": "mondello-monti"` w `data/areas/19-sicilia.json`), opisaną w `docs/PLAN-MODEL-OSM.md`. Opis i stan wersji 1 niżej są historyczne.

Krok z limitem. Pliki miast mają 450–1050 linii, więc łatwo tu utonąć.

- Przed budową: krótki opis planszy do akceptacji (5–10 zdań, jak nagłówek w `cities/palermo.ts`): skąd patrzy widz, co jest na kaflu głównym, które miejsca są działkami. Propozycja wyjściowa: widz na morzu, zatoka na kaflu głównym, Monte Gallo po jednej stronie i Monte Pellegrino po drugiej. Sprawdź układ na OpenStreetMap i poproś Szymona o 3–5 zdjęć referencyjnych z archiwum.
- **Wersja 1 to sam kafel główny i najwyżej dwie działki.** Kolejne działki dochodzą dopiero z kolejnymi postami.
- Materiały z `materials.ts`. Nowe materiały (piasek, płytka woda, skała) dopisz oszczędnie i w palecie z `docs/STYL.md`.
- Bez postaci i animacji w wersji 1, poza tym, co silnik daje za darmo (noc, obrót).
- Zapisz w tym pliku czas: ile trwała sesja Claude Code i ile rund poprawek zrobił Szymon.

**Gotowe, gdy:** Szymon rozpoznaje okolicę bez podpisów, każde miejsce z danych ma swój tag na planszy, plansza działa na telefonie, a czas jest zapisany.

**Stan (8 grudnia 2026): wersja 1 zbudowana, czeka na ocenę Szymona.**
- Opis planszy przyjęty („kontynuujmy” po propozycji). **Zbudowana bez zdjęć referencyjnych**, bo ich nie było: układ z OpenStreetMap, budowle tylko te, które opisują źródła miejsc (it.wikipedia). Zdjęcia nadal się przydadzą do drugiej rundy.
- Widz stoi na morzu na wschód od zatoki i patrzy na zachód (północ w prawo, `north: [1, -1]`). Punkty z OSM (Piazza Mondello, Antico Stabilimento Balneare, Valdesi, Faro di Capo Gallo, Addaura) są przeliczone na kafel w skali ok. 22 voxeli na km. Przeliczenie jest w nagłówku `boards/mondello.ts`.
- Kafel główny:
  - łuk plaży z parasolami i Antico Stabilimento Balneare na palach (tag `mondello-beach`);
  - borgo z Torre della Tonnara na Piazza Mondello: cylinder na ściętym stożku z wieńcem u góry, według it.wikipedia;
  - wille w ogrodach na równinie („miasto-ogród” ze źródła);
  - Monte Gallo i cypel z latarnią (tag `capo-gallo`);
  - zbocze Monte Pellegrino i niski skalisty brzeg Addaury z nadmorską drogą i kilkoma domami (tag `addaura`).
- Działki:
  - (1, 0) na północny zachód: wioska Sferracavallo z portem i falochronem (tag `sferracavallo`) i skały Barcarello pod zboczem cypla (tag `barcarello`);
  - (0, 0) na zachód: Isola delle Femmine z wysepką i ruiną wieży (tag `isola-delle-femmine`).
- Wszystkie sześć miejsc ma tag, więc ostrzeżenie walidatora zniknęło. Bez postaci i bez własnych animacji. Nowych materiałów nie było trzeba, wszystkie pochodzą z zacommitowanego `materials.ts`. Plik ma 256 linii.
- Wysokość gór jest przycięta do `min(x, y) + 10`, żeby kafel główny nie zasłaniał tylnych działek. Sprawdzone na zrzutach we wszystkich czterech obrotach.
- Sprawdzone na desktopie i telefonie:
  - każde z sześciu miejsc otwiera się z adresu `#explainer/areas/mondello-capo-gallo/<miejsce>`, na desktopie da się je wskazać kursorem, a stuknięcie w planszę na telefonie przewija do karty;
  - tryb nocny działa, latarnia świeci;
  - każda karta na telefonie ma obrazek z planszy;
  - konsola jest bez błędów.
- Zrzuty: `docs/ux-handoff/screens/after/places-board-*.png`, zastępują zrzuty planszy testowej z kroku 3.
- Słabe miejsca do oceny:
  - kształt brzegu jest uproszczony z punktów OSM (Overpass był przeciążony, linii brzegu nie pobrałem);
  - wygląd Stabilimento i ruiny wieży jest umowny, poza tym, co mówią źródła;
  - cypel jest niższy niż w rzeczywistości, przez przycięcie wysokości;
  - Addaura to wąski pas pod Pellegrino z trzema domami, a jej obrazek na karcie telefonu jest prawie pusty;
  - falochron portu, kwadratowa ruina wieży na wysepce i wygląd latarni są umowne: źródła i OSM mówią tylko, że są;
  - port ma tag `barcarello`, bo opis Barcarello w danych mówi o małym porcie.
- **Czas:** sesja Claude Code 09:24–09:42 (8 grudnia 2026), rundy poprawek Szymona: 0 (do uzupełnienia po ocenie).

## Krok 5. Eksport slajdów do karuzeli

W repo jest już eksport story: `npm run export`, `scripts/export-story.mjs`, `dev/story-kit.ts` (PNG 1080×1920, kontrola strefy bezpiecznej i fontów). Karuzela kanału ma inny format: od B-111 domyślnie 4:5, 1080×1350, a `--ratio 3:4` daje dawne 1080×1440 (`scripts/export-carousel.mjs`; pierwotnie 3:4 według `kanal.md`).

- Nowy zestaw `dev/carousel-kit.ts` i strona `dev/<okolica>-carousel.html`. Skrypt `npm run export:carousel -- <okolica>` (flagi tylko po `--`) zapisuje `exports/<okolica>-NN.png`. Wymóg slajdu z profilem smaku dotyczy tylko story, tu go nie ma.
- Slajdy, które eksport produkuje:
  1. **Mapa do zapisania:** cała plansza z numerami miejsc i legendą (domyślnie po angielsku, `--lang pl` po polsku).
  2. **Po jednym zbliżeniu na miejsce:** przybliżony fragment planszy, nazwa i jeden konkret z `facts` albo `tip`.
- Plansza skalowana tylko o całkowitą krotność, bez wygładzania (`image-rendering: pixelated`), żeby piksele zostały ostre.
- Teksty slajdów z pól `en`, a z `--lang pl` z pól `pl`. Kontrola strefy bezpiecznej jak w story.
- Eksport nie składa całego posta. Zdjęcia i kolejność zostają w `sycylia-pipeline`, a Szymon wstawia slajdy z planszą między zdjęcia.

**Gotowe, gdy:** `npm run export:carousel -- mondello-capo-gallo` daje pliki 1080×1350 (z `--ratio 3:4`: 1080×1440), czytelne na telefonie w skali siatki profilu, a błąd strefy bezpiecznej przerywa eksport.

**Stan (14 grudnia 2026): zrobione, czeka na ocenę Szymona.**
- `dev/carousel-kit.ts` (`renderCarousel(okolica, { rotation })`), `dev/carousel.css`, strona `dev/mondello-capo-gallo-carousel.html`, skrypt `scripts/export-carousel.mjs`. Eksport daje 9 plików: mapa i 8 zbliżeń, w kolejności miejsc z planszy `mondello-monti`. Skrypt sprawdza wymiary zapisanych PNG.
- Plansza powstaje raz, bez nieba i chmur (papier slajdu za nią), w pierwszym obrocie, w którym widać wszystkie miejsca. Dla Mondello to obrót 1: w startowym Barcarello stoi za Monte Gallo. Inny obrót: `renderCarousel(…, { rotation })`.
- Cała plansza ma 2836 × 1650 pikseli, więc na slajd 1 jest **zmniejszona dokładnie 3 razy** (piksel ze środka bloku 3 × 3, bez mieszania kolorów). Powiększenie całkowite nie jest tu możliwe. Zbliżenia są powiększone 1–4 razy (`image-rendering: pixelated`), największa krotność, przy której miejsce mieści się w kadrze.
- Numery i legenda są w HTML z pól `pl` (od B-111 domyślnie z pól `en`, `--lang pl` daje polskie). Konkret na slajdzie zbliżenia to `tip`, a bez niego pierwszy fakt. Brak obu przerywa eksport. Pod planszą jest podpis źródeł (OSM, kafle wysokości), jak pod planszą na stronie.
- Strefa bezpieczna: wszystko w `.frame` (ramka 72–84 px od krawędzi). Eksport przerywa się bez zapisu plików, gdy treść się nie mieści albo jakikolwiek element, także numer na planszy, wystaje z ramki.

## Krok 6. Publikacja i indeks dla kanału

- Po opublikowaniu posta: wpis w `posts`, `status: "live"`, deploy.
- Build zapisuje `public/data/site-index.json`: lista dań, okolic i miejsc (`id`, nazwy, adres karty). Z tego pliku korzysta `sycylia-pipeline`, żeby wiedzieć, co już jest na stronie.

**Gotowe, gdy:** okolica jest widoczna na produkcji bez flagi demo, a indeks jest dostępny pod adresem strony.

**Stan (14 grudnia 2026): indeks zrobiony, publikacja czeka na post.**
- `scripts/build-site-index.ts` (`npm run index:site`, część `npm run build` przed `vite build`) zapisuje `public/data/site-index.json`, a build kopiuje go do `dist/data/`. Plik jest generowany i pominięty w `.gitignore`, bez daty w treści.
- Zawartość: `dishes` (`id`, `name`, `region`, `href`), `areas` (`id`, `name`, `region`, `href`, `spots`), `spots` (`id`, `name`, `area`, `href`). `href` jest względny wobec strony głównej (`#dish/<id>`, `#area/<id>`, `#spot/<id>`), więc nie zależy od `BASE_PATH`.
- Reguła jak na stronie bez flag demo: wszystkie dania, okolice tylko w stanie `live`, miejsca tylko z takich okolic. Dziś Mondello jest draftem, więc `areas` i `spots` są puste.

## Krok 7. Zmiany w repo `sycylia-pipeline`

Osobna sesja Claude Code w tamtym repo. Zadania zakładaj w Linear według `CLAUDE.md` (projekt Italia raccontata, propozycja nowej etykiety `Strona`).

- `docs/kanal.md`, nowa sekcja „Strona i plansze”:
  - trzy zasady nadrzędne z początku tego planu,
  - wynik decyzji D4 (co ze strony wolno pokazać w poście),
  - link: podpisy na Instagramie nie mają klikalnych linków, więc adres strony idzie do bio, a w podpisie pada jej nazwa,
  - slajd z planszą liczy się jako slajd „mapa/podsumowanie do zapisania” w szablonie E i jako slajd praktyczny w szablonie A.
- `.claude/skills/post/SKILL.md`, nowy punkt po briefie:
  - sprawdź w `site-index.json`, czy temat ma na stronie danie, okolicę albo miejsce, i dopisz to do notatek posta,
  - na końcu wypisz „do dopisania na stronie”: brakujące miejsca i dania (1–3 na post, nie więcej).
- Post o plażach przy Mondello powstaje równolegle, zwykłym trybem `/post`, i nie czeka na kroki 3–5.

**Gotowe, gdy:** `/post` dla tematu z okolicą na stronie podaje link do karty i listę braków.

## Poza zakresem

- Zdjęcia na kartach miejsc (wybór zdjęć to wąskie gardło kanału, nie dokładamy go stronie).
- Osobna zakładka „Stories” z tekstami postów. Wraca po 10–15 opublikowanych postach.
- Miejsca bez posta, rankingi, katalog całych Włoch.
- Krótki film z planszy do rolki (obrót, noc, powtórka budowy). Dobry pomysł na później, gdy plansza się sprawdzi w karuzeli.
- Polska wersja interfejsu strony. Wraca, gdy z kanału zacznie przychodzić ruch.

## Pomiar po pierwszym teście

Zapisz tutaj po publikacji posta o Mondello:

| Co | Wynik |
|---|---|
| Czas Claude Code na kroki 1–2 (dane, warstwa, karty) | |
| Czas Claude Code na kroki 3–4 (plansza) i liczba rund poprawek | |
| Czas własny Szymona na planszę (opis, zdjęcia, przegląd) | |
| Czy slajd z planszą wszedł do posta | |
| Po 7 dniach: zapisy/zasięg i udostępnienia/zasięg na tle innych postów | |

Reguła decyzji: szablon E zakłada 40–50 minut pracy na post. Jeśli czas własny Szymona na planszę jest wyraźnie większy niż na sam post, plansze robimy tylko dla wybranych tematów, a pozostałe miejsca dostają pinezkę i kartę (kroki 1–2). Jeśli jest podobny albo mniejszy, plansza okolicy staje się stałym elementem serii.
