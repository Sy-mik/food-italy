# Mapa smaków Włoch: plan rozwoju

2 grudnia 2026 · Szymon

> Ten plik to główna wersja planu, rozwijana razem z kodem. Powstał z dokumentu [Mapa smaków Włoch: plan rozwoju](https://claude.ai/artifact/HsXVVWHQwSZm9W95qhjRaJ), który nie jest już aktualizowany.

## W skrócie

**Rekomendacja:** nie wybierać między mapą a gamifikacją. Gamifikacja „spróbuj je wszystkie” to warstwa na mapie, a nie osobny produkt, bo lista do odhaczania to dokładnie ta sama baza dań. Proponowana kolejność: (1) wyszukiwarka, linki w URL i „kanon” ok. 10 dań na region, (2) tani MVP gry bez backendu, (3) pilotaż miejsc „gdzie zjeść” na kilkunastu ikonicznych daniach, (4) pilotaż ilustracji w wysokiej jakości. Szczegółowe ilustracje warto robić dwutorowo: proste znaczniki SVG na mapie i bogate ilustracje w karcie dania.

Na końcu dokumentu jest lista decyzji do podjęcia.

> **Miejsca z kanału (7 grudnia 2026):** okolice i miejsca z postów „Italia raccontata” (pierwsza: Zatoka Mondello) jako warstwa Places na mapie, karty i plansza okolicy. Plan, kroki i decyzje: `docs/PLAN-MIEJSCA.md`.

> **Profil kuchni regionu i miasta (7 grudnia 2026):** blok „Cuisine profile” w panelu regionu i na planszy stolicy: na czym się gotuje, główne produkty i charakter kuchni. Plan, kroki i decyzje: `docs/PLAN-PROFIL.md`.

## 1. Stan projektu dziś

| Obszar | Stan |
| --- | --- |
| Stos | Vite + TypeScript + D3 (`d3-geo`, `d3-zoom`), rysowanie w SVG, statyczna strona bez backendu |
| Geodane | Granice regionów i prowincji ISTAT jako TopoJSON (ok. 80 kB + 155 kB) |
| Dane | 71 dań w 20 regionach (2–6 na region), jeden plik JSON na region, schemat zod i walidator `npm run check` |
| Ikony | 15 ręcznie pisanych, płaskich SVG (ok. 0,5 kB każda, viewBox 64×64, jeden kontur). Spójne, czytelne w małym rozmiarze, ale bez detali |
| Mapa | Dwa poziomy zoomu (regiony, prowincje), klastrowanie ikon, panel boczny, filtr kategorii, wersja mobilna |
| Braki | Wyszukiwarka, linki w URL, miejsca „gdzie zjeść”, dania z kilku regionów, git ma zero commitów, brak hostingu |

Fundament jest dobry: dane są oddzielone od kodu, mają schemat i walidację źródeł. Najsłabszym punktem jest skala treści (71 dań), a nie technologia.

**Wzorce.** italiaciv.it to mapa Włoch w stylu gry strategicznej 4X (heksy, 7 896 gmin, 39 „soczewek” danych). Strona renderuje się tylko w JS, więc opis pochodzi z jej metadanych. Ciekawy dla nas jest klimat gry i szczegółowość terytorialna, a nie treść. TasteAtlas nie dał się automatycznie pobrać, więc opieram się na ogólnej wiedzy: dania jako duże, półrealistyczne ilustracje na mapie, oceny i rankingi oraz listy restauracji, w których warto zjeść dane danie.

## 2. Potrawy, a potem miejsca „gdzie zjeść”

### Najpierw wyszukiwanie

Bez tego reszta nie ma sensu. Wyszukiwarka po stronie klienta (np. MiniSearch lub Fuse.js) po nazwie włoskiej i polskiej, aliasach (arancina/arancino), składnikach i miejscowości. Do tego routing w URL (`#/danie/pesto-genovese`, `#/region/07`), żeby dało się udostępnić danie. Przy kilkuset daniach indeks to kilkadziesiąt kB, więc backend nie jest potrzebny.

**Stan (2 grudnia 2026):** zrobione bez zewnętrznej biblioteki, w `src/search.ts` (około 150 linii). Pole w nagłówku, na telefonie zwinięte do lupy. Szuka po nazwie włoskiej, angielskiej i polskiej, miejscowości, regionie, kategorii, oznaczeniach (DOP, IGP…) i opisie, bez akcentów i apostrofów („ragu” → ragù, „nduja” → 'nduja). Wyniki to dania i regiony (region pasujący od początku słowa jest pierwszy), z obsługą strzałek, Enter i Escape. Klawisz „/” przenosi do wyszukiwarki. Linki do dań działają jako `#dish/<id>`. Jeszcze brakuje aliasów (arancina/arancino, „gnocchi” dla canederli) i wyszukiwania po składnikach; do tego potrzebne byłoby nowe pole w danych.

**Widok listy (2 grudnia 2026, prośba Szymona):** przełącznik „Map / List” na górze obszaru mapy. Lista pokazuje wszystkie dania z filtrem kategorii, domyślnie pogrupowane po regionie (z postępem „3/10 tried”), do wyboru też po kategorii i „Your list” (Want to try, Tried, Not tried yet). Kliknięcie otwiera kartę dania jak na mapie, otwarte danie jest podświetlone. Wybór widoku i grupowania zapamiętany w przeglądarce. Kod: `src/listview.ts`.

**Poprawki widoku listy (2 grudnia 2026, po przeglądzie na telefonie):** lista jest domyślnym widokiem (zapis wyboru dopiero po kliknięciu „Map” lub „List”). Na górze jeden przyklejony wiersz: przełącznik Map/List, „Group” i „Jump to…”, pod nim liczba dań i postęp. Nagłówki sekcji przyklejają się podczas przewijania. Na telefonie w widoku listy nie ma karty od dołu: danie otwiera się na całym ekranie z „← Back to list”, a powrót wraca w to samo miejsce listy. Karta od dołu zostaje w widoku mapy. Parmigiano Reggiano (3D) na razie poza menu diagramów (`hidden` w `src/explainers/menu.ts`), dalej dostępne z karty dania.

**Filtry kategorii w nagłówku (2 grudnia 2026):** dziesięć chipów kategorii zniknęło z nagłówka także na desktopie. Są pod przyciskiem „Filters” (desktop: okienko pod przyciskiem, telefon: szuflada) z licznikiem aktywnych kategorii i „Show all”. Nagłówek desktopu ma teraz dwa rzędy zamiast trzech–czterech.

**Drobne poprawki (2 grudnia 2026):** nagłówek na desktopie w jednym rzędzie: Passport, „Diagrams ▾” i „8-bit ▾” (wszystkie sceny z daniami w kolumnach jednego okienka); na węższych ekranach znika podtytuł i liczniki, a wyszukiwarka się zwęża. Wyszukiwarka zna aliasy (`src/search-aliases.ts`): arancino, knödel, bolognese, lasagna, cannoli, margherita, eggplant parmesan itd., w wynikach jako „also: …”. Akcje GitHub podbite do wersji na Node 24 (checkout v7, setup-node v7, upload-pages-artifact v5, deploy-pages v5).

### Model danych miejsc

Miejsca jako osobna kolekcja, a nie pole w daniu. Jedno miejsce serwuje wiele dań, a jedno danie ma wiele miejsc. Proponuję pliki `data/places/NN-region.json`:

```json
{
  "id": "da-michele-napoli",
  "name": "L'Antica Pizzeria da Michele",
  "type": "pizzeria",
  "coords": [14.2627, 40.8497],
  "comune": "Napoli",
  "province": "NA",
  "website": "https://…",
  "osm": "node/123456",
  "dishes": [
    { "dish": "pizza-napoletana", "note": "Tylko marinara i margherita" }
  ],
  "recommendedBy": ["AVPN", "Slow Food"],
  "sources": ["https://…"],
  "verifiedAt": "2026-12-02",
  "status": "open"
}
```

- `type`: trattoria, osteria, pizzeria, pasticceria, friggitoria, rosticceria, forno, caseificio, mercato, bar.
- `recommendedBy` mówi, *dlaczego* to miejsce jest na liście. To odróżnia mapę od zwykłego wyszukiwania w Google Maps.
- `verifiedAt` i `status` są potrzebne, bo lokale się zamykają. Walidator powinien ostrzegać o wpisach starszych niż ok. 12 miesięcy, podobnie jak dziś sprawdza linki.
- Walidator sprawdza też, czy każde `dish` istnieje w bazie dań.

### Skąd brać dane

| Źródło | Do czego | Uwagi |
| --- | --- | --- |
| Listy stowarzyszeń i konsorcjów (AVPN dla pizzy neapolitańskiej, konsorcja DOP z listami producentów, Locali Storici d'Italia) | Rdzeń rekomendacji | Najlepsze dopasowanie do idei „gdzie zjeść *to* danie”. Fakty (że lokal jest na liście) można podać, tekstów nie kopiujemy |
| Przewodniki: Slow Food *Osterie d'Italia*, Gambero Rosso, Michelin Bib Gourmand | Rekomendacje i `recommendedBy` | Tylko fakt rekomendacji i link, bez przepisywania opisów |
| OpenStreetMap (Overpass API) | Współrzędne, adres, strona www, godziny | Licencja ODbL: wymaga atrybucji i udostępnienia bazy na tej samej licencji. Do lokalizacji, nie do oceny „najlepsze” |
| Google Places API | Tylko podgląd lub link „otwórz w Mapach” | Regulamin zabrania trwałego przechowywania danych, więc nie nadaje się na źródło bazy |
| TasteAtlas, TripAdvisor | Inspiracja | Nie scrapować: prawa autorskie i regulaminy |
| Własne wizyty, później zgłoszenia użytkowników | Uzupełnienie | Zgłoszenia wymagają moderacji, więc dopiero z backendem |

Mogę przygotować skrypt pomocniczy: wpisujesz nazwę lokalu i miasto, skrypt pobiera z OSM współrzędne i adres i tworzy szkic wpisu, a Ty tylko zatwierdzasz. Kuratela zostaje ręczna, ale bez przepisywania współrzędnych.

### Etapy

1. **Wyszukiwarka i URL.**
2. **Schemat miejsc i pilotaż:** 30–50 miejsc dla ok. 15 ikonicznych dań (pizza w Neapolu, focaccia i pesto w Genui, tortellini w Bolonii, arancine w Palermo, carbonara w Rzymie…). Sekcja „Gdzie zjeść” w karcie dania i link „otwórz w Mapach”.
3. **Warstwa miejsc na mapie** widoczna od zoomu prowincji: małe pinezki, osobne od ikon dań.
4. **Skala:** skrypt OSM, alert o nieaktualnych wpisach, potem zgłoszenia.

**Stan (4 grudnia 2026, etap 2 rozpoczęty):** schemat miejsc (`PlaceSchema` w `src/schema.ts`), pliki `data/places/NN-region.json`, walidacja w `npm run check` i sekcja „Where to eat it” w karcie dania (nazwa, typ, gmina, plakietki „poleca”, notatka, „Open in Maps ↗”, „Source ↗”). Pierwsza partia: 7 lokali w Neapolu (pizza napoletana, pizza fritta, sfogliatella, babà). Zasada: każdy lokal ma źródło z dnia sprawdzenia, a `recommendedBy` tylko wtedy, gdy źródło pokazuje polecenie. Współrzędnych jeszcze nie ma (potrzebne dopiero do pinezek). Strony gamberorosso.it blokują automatyczne pobieranie (Cloudflare), więc `npm run check --links` zgłosi je jako 403.
**Genua i Recco (4 grudnia 2026):** 13 lokali w `data/places/07-liguria.json` (farinata, focaccia genovese, focaccia di Recco, pesto, pansoti, torta pasqualina, pandolce). Źródła: italia.it, National Geographic, Michelin, Gambero Rosso. Bez miejsc na razie: cima, cappon magro, sardenaira. Gdy źródła podają różne numery domów, wpisujemy tylko ulicę.
**Sycylia (4 grudnia 2026):** 13 lokali w `data/places/19-sicilia.json`: Palermo (pani ca meusa, cannolo, cassata, arancine, pasta con le sarde, sarde a beccafico), Katania (pasta alla Norma), Trapani (cuscus), Noto i Taormina (granita). Źródła: italia.it, Michelin, Gambero Rosso, Scatti di Gusto (2024), Dissapore (2017). Bez miejsc na razie: caponata.
**Emilia-Romania (4 grudnia 2026):** 16 lokali w `data/places/08-emilia-romagna.json`: Bolonia (tortellini, tagliatelle, lasagne, mortadella), Ferrara (cappellacci), Rimini (piadina). Nowy typ miejsca `salumeria`. Źródła: Scatti di Gusto (2023–2024), Bologna Welcome (lista Michelin 2026), Gambero Rosso International (2024, da się pobrać, w przeciwieństwie do gamberorosso.it). Bez miejsc na razie: parmigiano, prosciutto di Parma, aceto balsamico (potrzebne listy caseifici i acetaie z konsorcjów).
**Rzym (4 grudnia 2026):** 17 lokali w `data/places/12-lazio.json` (carbonara, cacio e pepe, amatriciana, carciofi alla giudia, saltimbocca, supplì, abbacchio, maritozzo). Źródła: Gambero Rosso International (2024–2025), Scatti di Gusto (2022–2023). Bez miejsc na razie: porchetta di Ariccia, pecorino romano.
**Następne miasta:** Florencja (lampredotto), Mediolan (risotto, cotoletta).

**Ograniczenie silnika mapy.** Obecna mapa D3 z uproszczonymi granicami dobrze pokazuje regiony i prowincje, ale nie ulice. Na poziomie konkretnego lokalu wystarczy na razie link do Map Google/OSM. Przejście na MapLibre z kaflami wektorowymi (np. OpenFreeMap) ma sens dopiero, gdy miejsc będą setki, i oznacza przepisanie warstwy mapy. Radzę odłożyć tę decyzję.

## 3. SVG w wysokiej jakości z detalami

### Realistyczna ocena

Jest tu konflikt: na mapie ikona ma 24–36 px i detale tam znikają albo zamieniają się w szum. Obecne płaskie ikony są w tej roli dobre. TasteAtlas pokazuje duże ilustracje, bo jego mapa jest zbliżona i ma mało obiektów naraz. Dlatego proponuję **dwa poziomy grafiki**:

| Poziom | Gdzie | Styl | Format |
| --- | --- | --- | --- |
| Znacznik | Mapa, lista, filtr | Prosty, gruby kontur, 3–5 kolorów, czytelny w 28 px | Ręcznie pisany SVG, ok. 1 kB |
| Ilustracja | Karta dania, udostępnianie, odznaki | Bogata, z detalami, jednolita perspektywa i talerz | SVG z wektoryzacji albo WebP 512–768 px |

Nie każde danie potrzebuje własnego znacznika. Wystarczą znaczniki kategorii i ok. 50–80 znaczników dla najbardziej ikonicznych dań. Ilustrację powinno mieć każde danie.

### Jak to zrobić przy setkach dań

- **Ręcznie pisane SVG (przeze mnie):** dobre dla znaczników. Szczegółowe ilustracje generowane jako kod SVG wychodzą przeciętnie i niespójnie, więc nie polecam tego dla poziomu „ilustracja”.
- **Generacja AI + wektoryzacja:** obraz z modelu (Recraft generuje od razu SVG i trzyma styl z obrazów referencyjnych, inne opcje to Flux, Imagen, GPT Image) i ewentualnie wektoryzacja (vtracer). Koszt to kilka groszy do kilkudziesięciu groszy za obraz. Wektoryzowane ilustracje ważą 30–200 kB, więc dla karty dania lekki WebP jest często lepszy niż SVG.
- **Ilustrator na zlecenie:** najwyższa jakość i pełne prawa, ale koszt rzędu kilkudziesięciu do stu kilkudziesięciu zł za ilustrację.

### Spójność stylu

1. Krótka karta stylu: paleta ok. 12 kolorów, grubość konturu, perspektywa (np. 3/4 z góry), zawsze ten sam talerz albo deska, bez tła, światło z lewej góry.
2. Stały prompt stylu i 6–8 zatwierdzonych obrazów referencyjnych.
3. Strona „arkusz kontaktowy” w projekcie: wszystkie ikony i ilustracje obok siebie, żeby od razu widzieć odstające.
4. Automatyczne sprawdzenia w `npm run check`: viewBox, kolory tylko z palety (dla znaczników), limit wagi pliku.

**Rekomendacja:** teraz dopracować system znaczników i dorobić \~20 znaczników ikonicznych dań. Ilustracje zrobić pilotażowo dla 10 dań w jednym narzędziu i dopiero po ocenie skalować.

## 4. Gamifikacja „spróbuj je wszystkie”

### Zamiast czy razem?

**Razem, jako warstwa.** Mapa z bazą dań to fundament, a gra jest najtańszym sposobem, żeby nadać mu cel i powód do powrotów. Sama encyklopedia dań jest jedną z wielu. Sama lista do odhaczania bez mapy to zwykły tracker. Połączenie mapy, która „odkrywa się” w miarę jedzenia, z kuratorowaną listą to wyróżnik. Dobrze pasuje też do klimatu gry strategicznej z italiaciv.

### MVP bez backendu

- Przy każdym daniu: **Spróbowane / Chcę spróbować**, zapis w przeglądarce (localStorage).
- **Postęp** na region i ogólny (np. Liguria 4/10).
- **Mgła wojny:** regiony bez spróbowanych dań są wyszarzone i „odkrywają się” wraz z postępem.
- **Odznaki:** np. „Cała Sycylia”, „Szlak serów DOP”, „Północ–Południe”, „20 regionów”.
- **Eksport/import** postępu do pliku i obrazek do udostępnienia („Spróbowałem 47 ze 200 dań”).
- Później: bonus za zjedzenie w polecanym miejscu, zdjęcie jako pamiątka.

**Stan (2 grudnia 2026):** zrobione „Spróbowane / Chcę spróbować” i postęp. Mgłę wojny pominęliśmy (decyzja Szymona: „pomińmy mgłę wojny”).

- Zapis w `src/progress.ts`: localStorage pod kluczem `flavours-of-italy:progress:v1`, jeden znacznik na danie (`tried` albo `want`, wzajemnie się wykluczają), synchronizacja między kartami przeglądarki.
- Karta dania: przyciski „✓ Tried it” i „☆ Want to try” oraz postęp regionu („Lazio: 4 of 10 tried”). Kliknięcie nie restartuje sceny 8-bit.

**Paszport z pieczątkami (2 grudnia 2026):** odznaki i postęp pokazuje „Food passport” w stylu 8-bit (`src/passport/`), otwierany przyciskiem „✦ Passport” w nagłówku, w postępie (panel startowy i region) i w karcie dania, adres `#explainer/passport[/<region lub danie>]`. Nie ma własnego zapisu: wszystko liczy z `src/progress.ts`, do którego doszło tylko opcjonalne pole `at` (data oznaczenia „tried”, do dat na pieczątkach).
- Okładka (złote godło z mapy w pikselach), strona posiadacza (postać 8-bit, której kapelusz rośnie z rangą, liczniki, klikalna mapa regionów, strefa MRZ), strona odznak i 20 stron wiz.
- Strona regionu: pieczątka wjazdowa (tło regionu ze sceny 8-bit przepuszczone przez dithering, jednokolorowy tusz, data pierwszego dania, stolica), 10 miejsc na pieczątki dań w kolorze kategorii, złota pieczęć „10” za komplet. Kliknięcie dania pozwala oznaczyć je wprost z paszportu, a pieczątka „uderza” w stronę.
- 12 odznak (`src/passport/rules.ts`): Primo timbro, Dieci assaggi, Da nord a sud, Isolano, Via dei formaggi (5 serów DOP), Pastaio, Dolce vita, Cibo di strada, Regione completa, Cinquanta, Grand Tour, Tutto!. Rangi: Turista → Assaggiatore → Buongustaio → Intenditore → Maestro → Leggenda.
- Po oznaczeniu dania na mapie pojawia się powiadomienie „NEW STAMP” albo „BADGE” z linkiem do paszportu.
- Szlaki (zrobione 2 grudnia 2026, `src/passport/trails.ts`): 9 gotowych tras jako strony paszportu za odznakami: Via Emilia (weekend), Palermo di strada, Roma in quattro primi, Una giornata a Napoli, Bacari di Venezia, Colline toscane e umbre, Da Bari al Salento, La via dei prosciutti, Formaggi delle Alpi. Każda ma przystanki (miasto, współrzędne, dania z Kanonu 200), mapkę trasy w pikselach i złotą pieczęć „OK” za komplet; po ukończeniu trasy pojawia się powiadomienie „TRAIL DONE”. Adres strony: `#explainer/passport/trail-<id>`.
- Panel startowy: postęp ogólny z paskiem, rozwijana lista „Want to try”, przy regionach liczba spróbowanych („3/10”). Panel regionu: pasek postępu.
- Listy dań i pinezki na mapie: znaczek ✓ (zielony) albo ☆ (żółty).
- Dalej: odznaki, eksport/import postępu i obrazek do udostępnienia.

### Warunek: zamknięty „kanon”

Cel „spróbuj wszystkie” działa tylko przy skończonej, sensownej liście. Proponuję **Kanon 200**: 10 dań na region (część z pola `featured`, plus nowe pole `canon`), a reszta bazy jako dania bonusowe. To daje też konkretny cel dla rozbudowy treści.

### Później

Konta i synchronizacja między urządzeniami (np. Supabase), znajomi, rankingi. Dopiero wtedy pojawiają się koszty, prywatność (RODO) i moderacja, więc warto to robić, gdy MVP się sprawdzi.

## 5. Proponowana kolejność

| Faza | Zakres | Dlaczego teraz |
| --- | --- | --- |
| 0. Porządki | Pierwszy commit, repo na GitHubie, hosting (Netlify lub GitHub Pages) | Dziś nie ma żadnej historii zmian |
| 1. Odkrywanie | Wyszukiwarka, linki w URL, Kanon 200 (rozbudowa danych do \~10 na region), dania z kilku regionów | Fundament dla gry i dla miejsc |
| 1b. Design | Karta stylu i tokeny, arkusz kontaktowy ikon, redesign strony i mapy, dopracowane znaczniki, pilotaż ilustracji (3–5 dań w dwóch stylach). Szczegóły w sekcji 8 | Gra opiera się na wyglądzie mapy (mgła wojny, odznaki), więc styl trzeba ustalić wcześniej |
| 2. Gra MVP | Spróbowane/chcę spróbować, postęp, mgła wojny, odznaki, eksport | Używa tylko istniejących danych, cała statyczna, szybki efekt |
| 3. Gdzie zjeść | Schemat miejsc, pilotaż 30–50 miejsc, karta dania, pinezki na mapie | Najdroższe w utrzymaniu, więc po sprawdzeniu, czy produkt „żyje” |
| 4. Ilustracje | Ilustracje dla całego kanonu (karta stylu i pilotaż są już w fazie 1b) | Gdy lista dań jest stabilna, żeby nie generować dwa razy |
| 5. Społeczność | Konta, synchronizacja, zgłoszenia miejsc, ewentualnie MapLibre | Dopiero gdy są użytkownicy |

Kolejność potwierdzona 2 grudnia: gra przed miejscami. Na start wszystko tylko po angielsku, więc faza 1 obejmuje też przejście interfejsu i opisów na angielski oraz pola językowe w schemacie (`en`, później `pl` i `it`).

## 6. Podjęte decyzje (2 grudnia 2026)

| Temat | Decyzja | Co to zmienia w planie |
| --- | --- | --- |
| Kolejność | Gra przed miejscami | Faza 2 to gra, faza 3 to miejsca |
| Źródła miejsc | Ręczna kuratela na podstawie list stowarzyszeń i przewodników | OpenStreetMap tylko jako pomoc przy współrzędnych i adresach |
| Styl ilustracji | Porównać płaski i półrealistyczny, raczej półrealistyczny, generowane przez AI | Pilotaż: te same 3–5 dań w obu stylach obok siebie, potem wybór |
| Konta | Tylko zapis w przeglądarce | Faza 2 bez backendu |
| Języki | Docelowo angielski, polski i włoski, na start tylko angielski | Faza 1: interfejs i opisy po angielsku, schemat z polami per język |
| Styl wizualny | Vintage ricettario (papier, ciemne morze, Bodoni, znaczniki jak pieczątki), z furtką na motyw 4X w przyszłości | Karta stylu w `docs/STYL.md`, tokeny w `src/tokens.css`. Porównanie wariantów: `prototypes/style-options.html` |
| Design przed grą | Poprawa ikon, ilustracji i designu strony przed gamifikacją (decyzja z 2 grudnia, po przeglądzie planu) | Nowa faza 1b. Ilustracje na pełną skalę zostają w fazie 4, po ustaleniu kanonu |

## 7. „Jak to powstaje”: diagramy i animacje

To dobry pomysł i mocny wyróżnik: mapa mówi, *skąd* coś jest, a animacja *jak* powstaje i *dlaczego* tylko tam. Pasuje też do gry, np. odznaka „Wiem, jak to się robi”.

- **Gdzie w aplikacji:** najgłębszy poziom to karta dania lub produktu, z przyciskiem „How it's made”, który otwiera pełnoekranową animację krok po kroku. Mapa może w niej pokazać strefę produkcji, np. strefę DOP Parmigiano.
- **Dwa rodzaje:** „jak powstaje” (proces: Parmigiano Reggiano, Prosciutto di Parma, Aceto Balsamico Tradizionale, Mozzarella di Bufala, makaron) oraz „z czego się składa” (przekrój: pizza napoletana, cannolo, lasagne, arancina).
- **Format:** animowane SVG z krokami zamiast wideo. Jest lekkie, tekst da się tłumaczyć, styl jest spójny z mapą, a treść łatwo poprawić.
- **Koszt:** każda animacja jest robiona osobno, więc warto ją mieć dla 20–30 flagowych produktów i dań, nie dla wszystkich.
- **Dane:** kroki jako JSON (tytuł, tekst, liczby, źródła), a ilustracja osobno. Dzięki temu tłumaczenie nie wymaga ruszania grafiki.

**Prototyp:** [How Parmigiano Is Made](https://claude.ai/artifact/JHwEmDMCL1fwhX5PCkoTQr), 11 animowanych kroków po angielsku, od mleka do testu młotkiem. Plik w projekcie: `prototypes/parmigiano-how-its-made.html`. Fakty z Wikipedii (IT i EN), przed publikacją do sprawdzenia z oficjalnym regulaminem produkcji (disciplinare).

**Stan (2 grudnia 2026):** zamiast samych płaskich animacji wybraliśmy klikalną makietę 3D (three.js) z panelem kroków, a animacje SVG zostały jako ilustracje kroków w panelu. Prototyp: [Parmigiano dairy 3D](https://claude.ai/artifact/BPfbNq8ibz9X2jKbUYc6cV), plik `prototypes/parmigiano-dairy-3d.html`. Makieta jest już w aplikacji: przycisk „How it's made” w karcie Parmigiano Reggiano, kod w `src/explainers/`, pole danych `explainer` (opis w README).

Drugi typ objaśnienia, „What's in it” (z czego składa się danie), ma pierwszą planszę: diagram anatomiczny past rzymskich (cacio e pepe, gricia, carbonara, amatriciana) jako rozłożony przekrój warstw w SVG. Prototyp: `prototypes/roman-pasta-anatomy.html`, kod w `src/explainers/roman-pasta/`, przycisk w kartach carbonary, cacio e pepe i amatriciany. Teksty przycisków obu typów są w `src/explainers/ids.ts`.

**Pasty rzymskie, 22 grudnia 2026:** do 980 px opis wybranej części jest kartą od dołu, a rysunek przewija się tak, żeby warstwa była nad nią. Pod diagramem jest „Where to eat it” z `data/places` (gricia nie ma jeszcze lokali ani własnego dania). Sprawdzenie: `scripts/check-roman-pasta.mjs`. Próba za `?heat`: suwak temperatury sosu w carbonarze (surowy, kremowy, ścięty), bez stopni na skali, bo źródła mierzą inne sosy.

**Mapa granic smaku (2 grudnia 2026):** pięć zakładek: masło, smalec czy oliwa; ryż, polenta czy makaron; makaron z jajkiem, z mąki i wody czy z semoliny; arancina czy arancino (przybliżenie na Sycylię); gnocco fritto i jego nazwy (przybliżenie na Emilię). Strefy są przypisane per prowincja i celowo rozmyte filtrem SVG, paski oznaczają wspólny teren, kreskowanie „nie wiemy”. Przycisk „Show as hard lines” pokazuje ostre granice z pieczątką „FALSE PRECISION”. Każde twierdzenie ma tag: Source, General knowledge, Simplified albo Not checked. Na dole „road trip” Aosta–Palermo z pikselową Vespą. Kod w `src/explainers/borders/` (dane i źródła w `data.ts`, przycisk „Taste border” w kartach dań z `members.ts`), w menu diagramów jako „Taste borders”, adres `#explainer/borders/<zakładka>`. Prototyp: `prototypes/taste-borders.html`. Niesprawdzone: Pasta di Gragnano IGP, Maccheroncini di Campofilone IGP, „chisolino” w Piacenzy, ryż koło Oristano.

## 8. Design strony, ikony i ilustracje (faza 1b)

Wcześniejsze wersje planu mówiły tylko o ikonach i ilustracjach. Samego interfejsu nie omawiały. Przegląd zrzutów ekranu (desktop 1440 px i telefon 390 px, 2 grudnia 2026) wykazał takie problemy:

| Obszar | Problem |
| --- | --- |
| Mapa, widok krajowy | Włochy zajmują około połowy szerokości mapy, prawa część to puste morze. Nazwy regionów nachodzą na ikony (Trydent, Friuli, Wenecja, Umbria, Molise, Apulia). Ląd jest płaski, a poza Włochami nie ma żadnego kontekstu |
| Znaczniki | Większość dań używa ikony kategorii, więc mapa się powtarza: w Lacjum są dwie identyczne miski, a carbonara wygląda tak samo jak amatriciana. Kategorię odróżnia tylko kolor obwódki, a cztery kategorie mają podobne czerwienie |
| Nagłówek i filtry | Dziesięć chipów o jednakowej wadze zajmuje dużo miejsca. Stan „włączony” wygląda prawie tak samo jak domyślny, więc trudno poznać, że to filtr. Szeryf i bezszeryfowy system-ui są wymieszane bez reguły |
| Panel | Ekran powitalny to tekst i lista. W karcie dania jest mała ikona, surowy URL źródła i dużo pustego miejsca. Brakuje hierarchii i obrazu |
| Telefon | Chipy są ucięte bez żadnej podpowiedzi, że da się je przewijać. Etykiety na mapie są nieczytelne. Stopka z licencją zajmuje stale trzy linie. Panel ma tylko 45% wysokości |
| Drobne | Kolory wpisane na sztywno zamiast tokenów. Emoji jako favicon. Plakietka „Widok: regiony” ma mało treści |

Kolejność prac:

1. **Karta stylu i tokeny** (zrobione 2 grudnia: `docs/STYL.md`, `src/tokens.css`): paleta (około 12 kolorów, w tym rozróżnialne kolory kategorii), typografia, odstępy, promienie, cienie, grubość konturu ikon. Wszystko jako zmienne CSS i krótki dokument `docs/STYL.md`.
2. **Arkusz kontaktowy i walidacja:** strona ze wszystkimi znacznikami obok siebie, w rozmiarze 28 px i dużym. `npm run check` sprawdza viewBox, kolory z palety i wagę pliku.
3. **Redesign strony** (zrobione 2 grudnia: styl Vintage w całej aplikacji, interfejs po angielsku, 3 duże ikony na region i więcej po przybliżeniu, scena 8-bit w palecie Vintage): nagłówek i filtry, panel i karta dania, kontrolki, wygląd mapy (kadrowanie, ląd, morze, etykiety, gęsta północ), wersja mobilna (np. panel jako wysuwany arkusz). Przy okazji interfejs przechodzi na angielski.
4. **Znaczniki:** poprawa 15 obecnych i około 20 nowych dla dań ikonicznych.
5. **Pilotaż ilustracji** (zrobione 2 grudnia, wybrany styl A): te same 5 dań (carbonara, pizza napoletana, tiramisù, arancine, Parmigiano Reggiano) w dwóch stylach. A to płaski druk w stylu plakatu z lat 50., a B to półrealistyczny gwasz jak w starej książce kucharskiej. Wspólne założenia: kremowy talerz z terakotowym rantem, widok 3/4 z góry, światło z lewej góry, tło w kolorze papieru. Obrazy wygenerowała Figma AI (gpt-image-2.5-flare), a do projektu trafiły jako WebP 768 px po 52–83 kB. Porównanie: `prototypes/illustration-pilot.html` (obok siebie, w karcie dania, w małym rozmiarze, cała seria), obrazy w `prototypes/illustrations/`. Prompty są w pliku Figmy „Flavours of Italy · Illustration pilot”.

   **Stan ilustracji (22 grudnia 2026): 193 z 202 dań.** Styl A wybrany po pilotażu, zasady i stały prompt w `docs/STYL.md`. Pliki: źródło `art/illustrations/<id-dania>.webp`, a na stronę trafia `src/illustrations/<id-dania>.svg` w stylu plakatu, zrobiony przez `scripts/trace-illustrations.py` (od 3 grudnia). Strona wykrywa je sama (`src/illustrations.ts`), bez zmian w kodzie. Pokazujemy je w okrągłej pieczątce (`src/stamp.ts`): 112 px przy nazwie w karcie dania oraz na listach i w wyszukiwarce. Duży kwadratowy obraz w karcie usunęliśmy na prośbę użytkownika. Na mapie zostają ręcznie rysowane ikony, bo w 30 px ilustracja zamienia się w plamę. Wrócić do tego, gdy ilustracje będą miały wszystkie dania (np. tylko przy dużym przybliżeniu).

   **Brakuje 9 dań**, bo 22 grudnia skończyły się kredyty Figma AI. Opisy do stałego promptu ze `STYL.md` (sery i wędliny na desce, fagiolina w misce):
   - `lardo-di-colonnata`: a thick rectangular slab of pure white cured pork back fat with one thin pink streak of meat, its top covered with a dark crust of rosemary, crushed black pepper and coarse salt, and four thin white slices curling in front, with a rosemary sprig
   - `zelten`: a flat oval golden-brown fruit cake, its glossy top decorated with whole blanched almonds arranged like flower petals around red candied cherries, one slice cut showing a dense inside packed with figs, raisins and nuts
   - `carne-salada`: large thin slices of bright ruby-red raw cured beef draped in a rosette, with a heap of cooked beige borlotti beans beside them and a few juniper berries
   - `rocciata`: a thin-dough strudel roll bent into an open horseshoe ring, its pale golden crust brushed with bright crimson red liqueur and sprinkled with sugar, one end cut to show a spiral filling of apple pieces, walnuts and raisins
   - `fagiolina-del-trasimeno`: a small deep terracotta earthenware bowl filled to the brim with very tiny oval beans in many colours, cream, black, brown, salmon pink and speckled, with a drizzle of golden olive oil on top
   - `fromadzo`: a low flat round wheel of semi-hard cheese with straight sides and a grey-brown rind, a wedge cut out showing straw-yellow paste with small scattered round holes and tiny green specks of mountain herbs, the wedge standing in front, with a small sprig of alpine herbs on top
   - `mocetta`: an irregular elongated piece of dark air-dried leg meat crusted with mountain herbs and pepper, cut to show a very dark purplish-red lean face, with several thin dark slices laid over two pieces of dark rye bread in front
   - `asiago`: a large wide wheel of cheese with a smooth golden-amber rind and slightly rounded sides, a big wedge cut out showing pale straw-yellow paste full of irregular medium-sized holes, the wedge lying in front
   - `moeche`: three whole small soft-shell crabs fried in a light golden batter, legs and small claws clearly spread out, greenish-brown shell showing through the crisp golden coating, with a lemon wedge

   vtracer instalujemy w jednorazowym venv (`python3 -m venv … && pip install vtracer`), bo systemowy Python go nie ma.
   **Uwagi praktyczne:** Figma AI ma limit kredytów: 2 grudnia skończył się po ok. 70 obrazach, 22 grudnia po 34, a Figma podała wtedy, że odnowi się 1 stycznia 2027. Linki do obrazów z Figmy wygasają po 7 dniach, a pobieranie często się urywa: pobierać z ponawianiem i sprawdzać cały plik (`magick -regard-warnings plik.png null:`) przed konwersją do WebP.

## 9. Profil smaku „Taste Diamond” (próba)

Pomysł z 2 grudnia 2026: każde danie i produkt dostaje mały diagram profilu smaku w karcie dania, a jego miniatura może stać obok dania na liście regionu.

**Prototyp:** [Taste Diamond](https://claude.ai/artifact/Uk6qxYAvphyTN2avoDsJhN), plik `prototypes/taste-diamond.html`. 15 przykładowych dań i dwa warianty wyglądu na tych samych danych:

- **A, romb:** rogi Salty (góra), Richness (prawo), Sweet (dół), Sour (lewo), pod spodem trzy kropkowe skale: Umami, Bitter, Heat. Dania wytrawne „wskazują” w górę i w prawo, desery w dół, octy i cytrusy w lewo.
- **B, sześciokąt:** Sweet, Sour, Bitter, Salty, Umami, Richness, a Heat osobno.

Romb z czterema smakami podstawowymi (słodki, słony, kwaśny, gorzki) sprawdziłem jako pierwszy i odpadł: carbonara, cacio e pepe czy pesto wychodziły jako cienka kreska, bo kuchnię włoską najbardziej odróżniają tłustość i umami.

**Dane:** jedno pole w schemacie dania, wszystkie wartości 0–5:

```json
"taste": { "sweet": 0, "salty": 4, "sour": 0, "bitter": 0, "umami": 4, "rich": 5, "heat": 1 }
```

**Skąd wartości:** to szacunki z typowego przepisu (składniki i proporcje), nie pomiary ani ankiety. Nie ma publicznego zbioru danych, który tak ocenia włoskie dania. W karcie dania podpis „Estimated”. Ograniczenie: produkty, których charakter to głównie aromat (trufle, szafran, bergamotka), diagram oddaje słabo.

**Decyzja (2 grudnia 2026):** wariant B, sześciokąt.

**Stan (2 grudnia 2026):** sześciokąt jest w aplikacji jako przykład. Pole `taste` w `src/schema.ts` (opcjonalne, liczby całkowite 0–5), rysowanie w `src/taste.ts`, sekcja „Taste profile” w karcie dania pod opisem. Wartości ma 15 dań z prototypu: carbonara, cacio e pepe, pesto genovese, orecchiette alle cime di rapa, Parmigiano Reggiano, Gorgonzola, ’nduja, Aceto Balsamico Tradizionale, bergamotka, radicchio di Treviso, pizza napoletana, sarde in saor, caponata, tiramisù, cannolo. `npm run check` pokazuje, ile dań kanonu ma profil, i ostrzega o brakach.

**Plan rozszerzenia na resztę dań (185 z Kanonu 200):**

1. **Kotwice skali.** Te 15 dań to wzorce: np. słodki 5 = cannolo, gorzki 4 = radicchio, kwaśny 5 = bergamotka, tłustość 5 = carbonara, ostrość 5 = ’nduja. Każde nowe danie oceniamy względem nich, żeby skala była spójna w całej bazie.
2. **Cztery paczki po makroregionach:** północ (8 regionów), centrum (4), południe (6), wyspy (2). Do każdego dania krótkie uzasadnienie z przepisu (które składniki dają dany smak), żeby przegląd był szybki.
3. **Przegląd paczki:** strona z wszystkimi sześciokątami obok siebie, jak arkusz w prototypie, i z uzasadnieniami. Szymon zaznacza, co poprawić, a dopiero potem wartości trafiają do `data/regions`.
**Stan (3 grudnia 2026): wszystkie 200 dań ma profil smaku.** 185 nowych wartości przyszło w czterech paczkach (`data/taste-drafts/`: north, center, south, islands), każda wartość z jednym zdaniem uzasadnienia z przepisu. Szymon zdecydował wpisać je od razu, bez osobnego przeglądu, więc poprawki robimy na bieżąco: zmiana w szkicu, potem `npm run taste:apply` (pole `taste` przed `description`, nadpisuje). Arkusz wszystkich sześciokątów z uzasadnieniami: `npm run dev`, potem `/dev/taste-review.html`. Punkt 4 (domknięcie) zrobiony: danie kanonu bez `taste` to teraz błąd w `npm run check`. Zasada spójności: „heat” liczy tylko chili i pieprz, a ostry smak dojrzałego sera nie podnosi ostrości.

4. **Domknięcie:** gdy cały kanon ma `taste`, ostrzeżenie w `npm run check` zamieniamy na błąd dla dań kanonu.
**Porównanie i podobne dania (3 grudnia 2026):** pod sześciokątem w karcie dania „Similar taste” (3 najbliższe profile, odległość na 7 osiach, inna kategoria liczona jako trochę dalej) i „Compare with…” (wyszukiwarka dań). Wybrane danie nakłada się jako drugi, przerywany niebieski obrys; liczby obu dań przy osiach, dwie skale ostrości i jedno zdanie o różnicach, liczonych dopiero od 2 punktów (mniejsza różnica to szum szacunku). Adres do udostępnienia: `#dish/<id>/vs/<id>`. Kod w `src/taste.ts`. Ograniczenie widoczne w porównaniach: sześciokąt nie zna składników, więc np. carbonara i bagna càuda wychodzą prawie tak samo (słone, umami, bardzo tłuste).

5. **Później (opcjonalnie):** miniatura sześciokąta na liście dań regionu, filtr „coś słodkiego / gorzkiego / ostrego”, a w grze odznaka za spróbowanie dań z każdego „rogu” sześciokąta.

Ograniczenie: produkty, których charakter to głównie aromat (trufle, szafran), diagram oddaje słabo. Dla nich można później dodać krótką notkę o aromacie.

## 10. Sceny 8-bit w karcie dania (kierunek przyjęty)

Pomysł z 2 grudnia 2026: po otwarciu karty dania nad nazwą gra krótka scena w stylu 8-bit, żeby mapa była bardziej „playful”. Szymon: „Chciałbym w tym kierunku też to rozwijać”.

**Prototyp:** [Dish cards 8-bit](https://claude.ai/artifact/ASFms28BDRjUjZjN7NbJQB), plik `prototypes/pixel-dish-cards.html`.

**Zasada:** jedno danie, jedna czynność z tego, jak powstaje. Scena 128×64 px na canvasie (bez obrazków), 12 klatek/s, gra raz przez ok. 3 s przy otwarciu karty, potem spokojna pętla. Kliknięcie odtwarza ją ponownie. Dźwięk domyślnie wyłączony, przy „ogranicz ruch” od razu ostatnia klatka.

**Sceny w prototypie:** ROLL (Parmigiano Reggiano), TOSS (pizza napoletana), POUND (pesto alla genovese), TWIRL (cacio e pepe), FRY (arancini), STACK (tiramisù) i scena zapasowa REVEAL (kelner podnosi kopułę, pod nią ikona kategorii), która działa dla każdego dania bez własnej sceny.

**Jak skalować na Kanon 200:**

1. **Wspólne części:** postać (czapki, fartuchy, pozy), tła regionalne (dolina Padu, wybrzeże Ligurii, Rzym, Etna, kuchnia, piec), rekwizyty. Nowa scena to głównie oś czasu na 30–60 linii.
2. **Ok. 10 czynności pokrywa większość kanonu:** roll (sery w kręgach), toss/stretch (pizza, focaccia, piadina), pound/stir (pesto, polenta, risotto), fry (arancini, supplì, frittelle), stack/fill (tiramisù, lasagne, cannoli), slice/hang (prosciutto, culatello, salami), twirl/roll pasta (pasta ręczna), bake (chleby, ciasta), pour (wina, oliwa, ocet), pick (owoce, warzywa).
3. **Dane:** opcjonalne pole dania, np. `"scene": "roll"`, z parametrami (kolory, rekwizyt, tło). Bez pola danie dostaje scenę REVEAL w kolorze kategorii.
4. **Kolejność:** najpierw silnik + REVEAL + 6 scen z prototypu w aplikacji, potem kolejne czynności paczkami po makroregionach, z arkuszem do przeglądu jak w prototypie.

**Stan (2 grudnia 2026):** wpięte w aplikację (decyzja Szymona: „Wpiąć w aplikację”). Kod w `src/pixel/` (`engine.ts`: rysowanie, postać, tła; `scenes.ts`: sceny; `index.ts`: wstawienie w kartę), pole `scene` w `src/schema.ts` (enum w `src/pixel/ids.ts`: roll, toss, pound, twirl, fry, stack). Scena stoi nad nagłówkiem karty w `src/panel.ts`. Własną scenę ma 6 dań: parmigiano-reggiano (roll), pizza-napoletana (toss), pesto-genovese (pound), cacio-e-pepe (twirl), arancine (fry), tiramisu (stack). Pozostałe dostają scenę REVEAL z własną ikoną dania pod kopułą. Dźwięku z prototypu w aplikacji nie ma.

**Interakcja (2 grudnia 2026):** po intrze kliknięcie w scenę albo przycisk akcji (np. „▶ TOSS”) odgrywa krótką akcję na stanie końcowym, bez restartu. Część akcji się kumuluje: ser toczy się dalej, arancini piętrzą się na talerzu, przybywa kakao. Kliknięcie w trakcie intra przeskakuje do jego końca, w trakcie akcji czeka w kolejce (najwyżej jedno). „↻ REPLAY” gra całość od nowa. Każda scena ma w `scenes.ts` pole `act` (czasownik, opis, czas trwania).

**Linki:** każde danie i objaśnienie ma adres do udostępnienia: `#dish/<id>`, `#explainer/<id>[/<dishId>]`. Pasek skrótów w nagłówku prowadzi do anatomii past rzymskich i do dań ze scenami 8-bit.

### Kolejne sceny: lista (2 grudnia 2026)

Każda scena obsługuje grupę dań, tak jak ROLL wszystkie sery w kręgach. Kolejność według liczby dań i wyróżnionych (★), które obejmie. Każda ma intro i akcję po kliknięciu.

| # | Scena | Intro | Akcja po kliknięciu | Tło | Dania |
|---|---|---|---|---|---|
| 1 | **SLICE** | Wędliniarz kroi na krajalnicy z kołem, plasterki opadają na papier | kolejny plaster, stosik rośnie | sklep z wędlinami pod sufitem | ~16: speck★, San Daniele★, Norcia★, lucanica★, Parma, culatello, mortadella, bresaola, lardo… |
| 2 | **FOLD** | Nonna zawija nadzienie w ciasto na stolnicy | kolejny pierożek w rzędzie | wiejska kuchnia | 8: tortellini★, agnolotti del plin★, culurgiones★, cappellacci, pansoti, casoncelli… |
| 3 | **BAKE** | Piekarz wsuwa łopatą chleb do pieca i go wyjmuje | kolejny bochenek z pieca | piekarnia z ceglanym piecem | ~12: farinata★, piadina★, focaccia, pane di Altamura, carasau, grissini… |
| 4 | **CATCH** | Rybak w łódce wyciąga sieć, ryby podskakują | kolejny rzut sieci, czasem „dziwny” połów (but, ośmiornica) | laguna, port | ~12: sarde in saor★, cacciucco, brodetto, vongole, baccalà, bottarga… |
| 5 | **PICK** | Rolnik zbiera do kosza papryki, cebule, pomidory | kolejny owoc w koszu | pole z rzędami upraw | ~11: peperoni cruschi★, cipolla di Tropea★, San Marzano, radicchio, szafran… |
| 6 | **STRETCH** | Serowar ciągnie masę serową w gorącej wodzie | mocniej, zawiązanie kulki, plusk | mleczarnia | 5: mozzarella★, burrata★, caciocavallo★… |
| 7 | **STIR** | Mieszanie w garnku, szafran barwi risotto | chochla bulionu, kłąb pary | kuchnia | ~10: risotto alla milanese★, ribollita★, risi e bisi, zupy… |
| 8 | **GRILL** | Mięso na węglach, płomienie | przewrócenie, buchają płomienie | podwórko z grillem | 5: bistecca★, arrosticini★, bombette, abbacchio… |
| 9 | **SHAPE** | Nonna w Bari przeciąga nożem kawałki ciasta | kolejna orecchietta wylatuje na sito | zaułek w Bari | 4: orecchiette★, cavatelli★, malloreddus, strascinati |
| 10 | **STRUM** | Arkusz ciasta na strunach *chitarry* daje spaghetti | „brzdęk” strun gra nutę 8-bit | kuchnia w Abruzji | spaghetti alla chitarra★, pici, tajarin, inne cięte ręcznie |
| 11 | **DIG** | Pies węszy i wykopuje trufle | pies kopie znowu | las dębowy | 3: strangozzi al tartufo★, trufle z Alby i Molise |
| 12 | **PIPE** | Cukiernik wyciska ricottę do rurek cannoli | kolejna rurka z wisienką | cukiernia | cannolo★, maritozzo, pasticciotto, cassata |
| 13 | **RISE** | Ciasto rośnie w formie, panettone wisi do góry nogami | ciasto podskakuje, bąbel | cukiernia | panettone, pandoro, pandolce, zelten, parrozzo… |
| 14 | **SPICE** | Ktoś je chleb z 'nduja, z ust bucha ogień | kolejny gryz, większy płomień | kalabryjski taras | 'nduja★, ventricina, soppressata |
| 15 | **DRIP** (żart) | Jedna kropla octu balsamicznego z beczki | „12 YEARS LATER…”, kolejna kropla | strych z beczkami | aceto balsamico tradizionale |

**Szybkie zyski:** istniejące sceny pasują do kolejnych dań: ROLL (fontina, montasio, asiago, pecorino, castelmagno, fiore sardo…), TWIRL (carbonara★, amatriciana★, vongole), STACK (lasagne, vincisgrassi★, parmigiana, pizzoccheri★), FRY (supplì, olive ascolane★, panzerotti, pizza fritta). Warunek: tło sceny brane z regionu dania, a nie przypięte do sceny (supplì pod Etną byłoby nie na miejscu), i kolory warstw zależne od dania (lasagne to nie tiramisù).

**Kolejność prac (decyzja Szymona 2 grudnia: „róbmy wg tego”):**

1. Tła zależne od regionu (Alpy, dolina Padu, Liguria, wzgórza środkowych Włoch, Rzym, południe z morzem, Wezuwiusz/Etna) dla scen plenerowych.
2. Przypisanie istniejących scen kolejnym daniom (szybkie zyski powyżej), z wariantami kolorów.
3. Sceny SLICE, FOLD i BAKE (razem ok. 36 dań, w tym 9 wyróżnionych).
4. Potem CATCH, PICK, STRETCH i dalej według tabeli.

**Stan (2 grudnia 2026, kroki 1–3 zrobione):**

- **Tła regionalne** w `src/pixel/engine.ts`: doszły Alpy (też Abruzja), wzgórza środkowych Włoch (Toskania, Umbria, Marche, Molise) i południe z morzem (Apulia, Basilicata, Kalabria, Sardynia). Mapowanie kod regionu → tło w `backdropFor`. Sceny plenerowe (ROLL, POUND, TWIRL, FRY) biorą tło z regionu dania, sceny „pod dachem” mają własne wnętrza.
- **Warianty dań** w `src/pixel/scenes.ts`: kolory kręgu sera (pecorino jasne, fontina i asiago ciemniejsza skórka), makaronu (carbonara, amatriciana, vongole), warstw (lasagne, parmigiana, pizzoccheri), wędliny, kształt pierożka i pieczywa.
- **Nowe sceny:** SLICE (krajalnica, plastry na papierze), FOLD (nonna zawija pierożki, rząd na tacy), BAKE (łopata do pieca, pieczywo na półkach). Każda ma akcję po kliknięciu.
- **Dane:** własną scenę ma 65 z 200 dań (wcześniej 6): roll 12, slice 16, bake 12, fold 8, stack 6, fry 5, twirl 4, toss 1, pound 1.
- **Skróty „8-bit”** w nagłówku: jedno danie-wizytówka na scenę (`SCENE_SHOWCASE` w `src/pixel/ids.ts`).

**Stan (3 grudnia 2026, krok 4 częściowo):** doszły sceny CATCH, PICK i STRETCH, razem 31 dań. Własną scenę ma teraz 96 z 200 dań.

- **CATCH** (13 dań): rybak w łódce zarzuca sieć, wyciąga połów i wysypuje go do skrzynki. Tło własne: morze z cyplem, a dla Wenecji Euganejskiej laguna z dzwonnicą i palami (`bricole`). Połów zależy od dania: sardynki, dorsz (baccalà, stoccafisso), cefal (bottarga), mieszany (cacciucco, brodetto, cappon magro), kraby (moeche), małże i omułki. Co trzecia akcja wyciąga but albo ośmiornicę, które wracają do wody z napisem „OOPS!”.
- **PICK** (13 dań): rolnik przechodzi wzdłuż grządki i rzuca plony do kosza. Tło z regionu dania. Rodzaje upraw: krzak na tyczce (papryka, pomidory, strąki), przy ziemi (cebula, radicchio, szafran, lukrecja), drzewo (bergamotka) i karczoch.
- **STRETCH** (5 dań): serowar ciągnie masę serową z kadzi z gorącą wodą i formuje ser. Mozzarella i burrata trafiają do misy z zimną wodą, a caciocavallo wiszą parami na drążku.
- **Arkusz przeglądu:** `npm run dev`, potem `/dev/scene-sheet.html` (parametry `?scene=catch`, `?dish=a,b`, `?z=4`, `?t=…`, `?a=…`, `?n=…`).
- **STIR** (16 dań, dopisane 3 grudnia): kucharz miesza w dużym garnku na palniku. Do garnka wpada dodatek dania (szafran do risotta, chleb do ribollity, ser do fonduty, wino do carbonade i brasato), a zawartość zmienia kolor. Akcja: chochla bulionu z garnka obok i kłąb pary. Gęste dania (polenta, ragù) bulgoczą częściej.
- **GRILL** (8 dań, dopisane 3 grudnia): mięso na ruszcie nad żarem, na tle regionu. Kucharz kładzie je szczypcami, mięso się przypieka, jest obracane i dostaje paski z rusztu, a płomienie buchają. Co czwarte kliknięcie płomień jest za wysoki: kucharz odskakuje, napis „HOT!”. Kształty: bistecca, szaszłyki (arrosticini), roladki (bombette, torcinelli), kotleciki (abbacchio), płat z papryką (pampanella), prosiak (porceddu), gołębie na rożnie (palomba).
- **Kolejne sceny (3 grudnia 2026)**, razem 31 dań:
  - **SHAPE** (8): nonna odcina kawałki z wałka ciasta, przeciąga je i rzuca na sito (orecchiette, cavatelli, malloreddus, strascinati, fileja, canederli, strangolapreti, pallotte cacio e ova).
  - **DIG** (4): pies trufflarz węszy i wykopuje truflę, białą albo czarną, a trifolau zbiera je na chustę. Co czwarta akcja daje kość i napis „WOOF!”.
  - **SPICE** (3): chleb z 'nduja albo plastrem ventriciny, gryz, czerwona twarz i ogień z ust, większy z każdym gryzem. Od trzeciego gryzu dym z głowy.
  - **DRIP** (1, żart): strych z „batterią” pięciu beczek, jedna kropla octu balsamicznego spada do butelki. Akcja: czarna plansza „12 YEARS LATER...” (potem 24, 36…), strażnik siwieje, przybywa pajęczyn, a butelka powoli się napełnia.
  - **PIPE** (4): cukiernik nadziewa rękawem cannoli, maritozzi, pasticciotti i cassatę i odstawia je na blat.
  - **RISE** (6): ciasto rośnie w trzech podskokach, piecze się i dostaje wykończenie (cukier na pandoro, syrop na babà). Kształty: panettone, pandoro, pandolce, gubana, babà, torcolo. Akcja: szturchnięcie, ciasto podskakuje i pęka bąbel.
  - **STRUM** (1): płat ciasta przeciśnięty wałkiem przez struny chitarry, spaghetti wypadają pod spód. Akcja: brzdęk strun i nuty.
  - **CUT** (4, nowa scena spoza listy): nonna rozwałkowuje płat, zwija go i kroi nożem na wstążki, które rozwija w gniazda (tajarin, maccheroncini di Campofilone, tagliatelle, lagane). Chitarra zostaje tylko dla spaghetti alla chitarra, bo pozostałe makarony kroi się nożem.
- Własną scenę ma teraz 151 z 200 dań. Pozostałe 49 to głównie desery pieczone, ciastka, kanapki uliczne, wędliny bez krajalnicy i dania mięsne z patelni; dostają scenę zapasową REVEAL. Kandydaci na kolejne sceny: PAN (saltimbocca, cotoletta, fegato, frico), SANDWICH (lampredotto, pani ca meusa, morzello, porchetta), SCOOP (granita, tartufo di Pizzo).
- **PAN, SANDWICH i SCOOP (3 grudnia 2026)**, plus dopisania do istniejących scen, razem 23 dania:
  - **PAN** (8): coś ląduje na patelni, skwierczy, a kucharz podrzuca to coraz wyżej (cotoletta, saltimbocca, fegato alla veneziana, frico, kaiserschmarrn, seadas, pasta alla norma, scrippelle).
  - **SANDWICH** (5): uliczny stragan; sprzedawca przekrawa bułkę, nakłada nadzienie z garnka albo z porchetty i podaje kanapkę. Akcja: kolejny klient w innym kolorze (lampredotto, pani ca meusa, morzello, obie porchetty).
  - **SCOOP** (2): granita w kolejnych smakach (cytryna, kawa z bitą śmietaną, morwa, migdał, truskawka) z brioszką albo tartufo di Pizzo obtoczone w kakao.
  - **SLICE** dostał 3 wędliny (signora di Conca Casale, ciauscolo, pitina), a **BAKE** kształty tarty, kopuły i placka (pastiera, torta pasqualina, fiadone, panforte, parrozzo).
- Własną scenę ma teraz 174 z 200 dań. Zostały głównie ciastka i desery bez wspólnej czynności (cantucci, sfogliatella, strudel, gianduiotto, confetti…), sery i kilka dań mięsnych (vitello tonnato, bollito, cima).
- **Domknięcie (3 grudnia 2026): wszystkie 200 dań ma własną scenę.** Ostatnia partia, 26 dań:
  - **WRAP** (5): ciasto rozciągnięte tak cienko, że prześwituje przez obrus, nadzienie i zwijanie. Gotowe jako rulon (strudel), spirala (rocciata, presnitz), róża (pitta 'mpigliata) albo muszla (sfogliatella).
  - **AGE** (2): gorgonzola przekłuwana igłami, z każdą akcją przybywa niebieskich żyłek; formaggio di fossa opuszczany do dołu w piaskowcu w sierpniu i wyciągany w listopadzie.
  - **DUNK** (2): cantucci maczane w vin santo; taralli toną we wrzątku i wypływają, gdy są gotowe („FLOAT!”).
  - Dopisane do istniejących scen: PIPE (gianduiotto, wyciskany i owijany w złotko), BAKE (tegole, zelten, frustingo, pardulas, seupa valpellinentze, zuppa gallurese), SLICE (lonzino di fico, vitello tonnato), STIR (bigoli in salsa, brovada e muset, cuscus trapanese, bollito misto, cima alla genovese, spätzle, confetti di Sulmona w miedzianym kotle), SHAPE (pici jako ręcznie wałkowane sznurki).
  - Scena zapasowa REVEAL zostaje dla nowych dań, zanim dostaną własną.

## 11. Pieniążki za odkrywanie (plan, 3 grudnia 2026)

> **Wycofane 5 grudnia 2026** (decyzja Szymona po przeglądzie UX): monety, złote monety, sakiewka i kłódka znikają, Strange pizzas są darmowe. Gamifikacja zostaje tylko jako „Eat”: Tried it, paszport, odznaki, szlaki. Plan prac: `docs/PLAN-UX.md`.

Pomysł Szymona: z każdego dania da się „wykopać” jeden pieniążek, a pieniążki odblokowują kolejne treści. Na przykład „Strange pizzas” wymagają kilku rodzajów pieniążków. Gamifikacja ma być **nieinwazyjna**. Propozycja została przyjęta („ok”).

### Zasady

- **Pieniążek ma typ = kategorię dania** (pizza, formaggio, primo, salume, dolce… 10 rodzajów, kolory `--cat-*`). Każde danie daje jeden pieniążek swojej kategorii, tylko raz.
- **Kopanie = sceny 8-bit.** Każda scena ma już akcję po kliknięciu (ROLL, TOSS, SLICE…, a REVEAL ma PEEK), więc pieniążek dostaje każde danie z Kanonu 200, nie tylko 120 z własną sceną. Po 3 akcjach w scenie danego dania wyskakuje pieniążek „+1” w kolorze kategorii i leci do licznika. Nie trzeba nowej mechaniki, nagradzamy to, co ludzie i tak klikają.
- **Ceny to mieszanki typów,** jak przepis albo koszt w grze 4X. Na przykład „Strange pizzas”: 2× pizza + 1× formaggio + 1× street. Dzięki temu gracz ma powód zajrzeć do innych kategorii i regionów.
- **Rzadkość jest nierówna:** w bazie jest 49 primi, 32 dolci, 28 secondi, 23 salumi, 19 serów, 15 prodotti, 13 street, po 9 antipasti i pane, ale tylko 3 pizze. Pieniążek pizzy jest więc rzadki i cenny. W cenach dawać go najwyżej 2, a w jednym poście najwyżej 1 pieniążek antipasto albo pane.
- **Wydawanie:** pieniążki się wydaje, a odblokowana treść już się nie zamyka. Saldo = zdobyte − wydane (liczone, nie przechowywane osobno). Wariant awaryjny, jeśli bonusów będzie mało i wybór przestanie mieć znaczenie: progi (otwiera się, gdy masz 3 pizze i 1 ser, nic nie znika).

### Czego nie robimy (nieinwazyjność)

1. **Nie zamykamy niczego, co już jest otwarte.** Mapa, karty dań, objaśnienia, profil smaku i źródła zostają darmowe. Za pieniążki jest tylko nowa treść dodatkowa („posty”).
2. **Link zawsze się otwiera.** Wejście z adresu (`#explainer/…`, np. z posta na Instagramie) pokazuje treść bez kłódki. Kłódka działa tylko przy przeglądaniu w aplikacji.
3. **Pieniążki nie są za „✓ Tried it”.** Pieczątki w paszporcie są za jedzenie, pieniążki za odkrywanie strony. Inaczej „spróbowane” przestaje być uczciwe.
4. **Bez presji:** bez serii dni, liczników czasu, wyskakujących okien. Mały licznik obok „✦ Passport”, dyskretny komunikat (jak toast „NEW STAMP”). Przy „ogranicz ruch” pieniążek bez animacji.

### Co odblokowujemy („posty”)

Nowe, dodatkowe plansze w aplikacji, np. „Strange pizzas” (`prototypes/strange-pizza-menu.html`) i story w stylu tego o lasagne (`dev/lasagne-story.ts`) do obejrzenia w aplikacji. Każdy post ma w danych cenę (`cost: { pizza: 2, formaggio: 1, street: 1 }`).

### Technicznie

- Zapis lokalny, osobny klucz `flavours-of-italy:coins:v1`: `{ mined: Record<dishId, true>, unlocked: string[] }`. Typ pieniążka wynika z kategorii dania, więc go nie zapisujemy. Licznik akcji na danie tylko w pamięci sesji.
- Moduł `src/coins.ts` (wzorem `src/progress.ts`: nasłuch zmian, synchronizacja kart), haczyk w `src/pixel/index.ts` po zakończonej akcji, licznik w nagłówku, strona „sakiewki” w paszporcie (10 rodzajów pieniążków w pikselach).
- `npm run check` sprawdza, że każdy koszt da się zapłacić z istniejących dań (np. nie więcej pieniążków „pizza” niż dań kategorii pizza).

### Kolejność

1. `src/coins.ts` + kopanie w scenach + licznik i toast.
2. Pierwszy post za pieniążki: „Strange pizzas” z prototypu, z ekranem kłódki i ceną.
3. Strona sakiewki w paszporcie, potem kolejne posty (story z `dev/`).

**Stan (3 grudnia 2026, krok 1 zrobiony):**

- `src/coins.ts`: zapis pod `flavours-of-italy:coins:v1` (`mined`, `unlocked`), `mine()`, `wallet()` (saldo na kategorię, na razie bez wydatków), synchronizacja kart.
- Kopanie w `src/pixel/index.ts`: każde kliknięcie akcji (przycisk albo scena) liczy się do pieniążka dania. Po 3 akcjach pojawia się napis „+1 … coin” nad sceną. Obok przycisków sceny jest mała moneta: przerywany kontur, który wypełnia się z każdą akcją, a po wykopaniu jest pełna w kolorze kategorii. Licznik akcji jest tylko w pamięci sesji.
- Licznik w nagłówku obok „✦ Passport” (`src/coins-ui.ts`): moneta i liczba, a po rozwinięciu saldo w 10 kategoriach („1/49”) i krótka instrukcja. Na telefonie jest tam, gdzie link do paszportu (panel startowy).
- Zamiast osobnego toastu wystarcza napis „+1” w scenie i krótkie „podbicie” licznika (mniej inwazyjne).

**Stan (3 grudnia 2026, krok 2 zrobiony): „Strange pizzas” za pieniążki.**

- Plansza z prototypu w `src/explainers/strange-pizzas/` (objaśnienie `strange-pizzas`, osobny plik ładowany po otwarciu, style pod `.sp`). Usunięte z prototypu: napis „PROTOTYPE”, notka o zablokowanej Wikipedii, obsługa adresu prototypu. Link do pizzy: `#explainer/strange-pizzas/<id pizzy>`.
- Cena w `src/posts-data.ts`: 2× pizza, 1× formaggio, 1× street. `npm run check` sprawdza, czy post jest objaśnieniem, a cena da się zapłacić daniami z bazy.
- Zapis zakupu w `src/coins.ts`: `unlocked: { postId: zapłacone }`, czyli dokładnie to, czym zapłacono. Do wydania = wykopane − zapłacone; jokery = ukończone nitki − zapłacone jokery (`src/posts.ts`). Płacimy najpierw pieniążkami kategorii, braki pokrywa joker. Monety w kartach, nitki i „Keep exploring” liczą się dalej z wykopanych, więc wydawanie ich nie cofa.
- Kłódka (`src/explainers/lock.ts`) sprawdzana w `openExplainer`, przed wczytaniem planszy, więc działa z każdego wejścia (menu „Diagrams”, sakiewka, linki w aplikacji). Pokazuje cenę, co masz, wiersz jokera i przy brakach po 3 dania z niewykopanym pieniążkiem danej kategorii (kliknięcie otwiera kartę dania).
- **Link zawsze działa:** adres, z którym otwarto stronę (`route(initialHash, true)`), otwiera planszę bez kłódki i bez płacenia. Taki podgląd nie zapisuje zakupu.
- Sakiewka w nagłówku pokazuje pieniążki do wydania (pogrubione) i ile znaleziono („found 2/49”); licznik w nagłówku to suma do wydania z jokerami.

## 12. Klikanie dalej: „Keep exploring” i nitki (3 grudnia 2026)

> **Zmiana 5 grudnia 2026:** nitki zostają jako kuratorowane szlaki dań bez nagrody (bez złotej monety). Postęp nitki liczy się ze „Tried it”. Patrz `docs/PLAN-UX.md`, krok 0.

Pytanie Szymona: co zachęci do klikania kolejnych dań po kolei? Przyjęta odpowiedź („Oki”): najpierw prosta sekcja linków w karcie dania, potem tematyczne nitki z nagrodą.

### Krok 1: „Keep exploring” w karcie dania (zrobione 3 grudnia 2026)

- Sekcja nad źródłami, do 3 linków (`nextPicks` w `src/panel.ts`): **krewny z rodziny** (`FAMILY_OF`), **najbliższy smak** (`similarDishes` z `src/taste.ts`) i **następne danie regionu** (po kolei, w kółko, więc da się przejść cały region).
- Pierwszeństwo mają dania z niewykopanym pieniążkiem (sekcja 11). Żadne danie nie powtarza się w dwóch linkach.
- Przy każdym daniu mała moneta: przerywany kontur = pieniążek jeszcze w ziemi, pełna w kolorze kategorii = wykopany.

### Krok 2: nitki (*Threads*), plan

- Nitka to krótki tematyczny ciąg 4–6 dań. Nazwa celowo inna niż szlaki w paszporcie: szlaki są do jedzenia na miejscu, nitki do odkrywania w aplikacji.
- W karcie dania na nitce: „Następne na nitce →” i postęp („Ragù 2/5”). Kolejność jest podpowiedzią, nie wymogiem. Liczy się wykopany pieniążek każdego dania nitki.
- **Nagroda: złoty pieniążek-joker,** wydawany jako dowolny typ. Rozwiązuje rzadkość pizzy (3 dania na mapie).
- Treść z istniejących danych, bez pisania nowej: rodziny (gałąź lasagne), granice smaku (masło → oliwa), atlas makaronów (kształt → sos), sezony („grudzień”), sceny 8-bit (wszystkie SLICE: „u wędliniarza”).
- Pierwsze 3 nitki: z rodzin i z atlasu makaronów. „Strange pizzas” (sekcja 11, krok 2) po nitkach, bo joker pomaga za nie zapłacić.

**Stan (3 grudnia 2026, krok 2 zrobiony):**

- Dane w `src/threads-data.ts` (czysty plik, sprawdzany przez `npm run check`: 4–6 istniejących dań, bez powtórek). Logika i ramka w `src/threads.ts`.
- Trzy nitki: **Ragù, two ways** (tagliatelle → lasagne → vincisgrassi → ragù napoletano → timballo teramano), **Pasta shapes, north to south** (agnolotti del plin → tortellini → pici → amatriciana → orecchiette → malloreddus), **Butter, lard or olive oil** (focaccia genovese → piadina → sfogliatella → pastiera).
- W karcie dania, na górze „Keep exploring”: ramka nitki z postępem („Thread 3/4”), monetami dań (klikalne, bieżące obwiedzione) i przyciskiem „Next on the thread” do następnego dania z niewykopanym pieniążkiem. Gdy brakuje już tylko pieniążka z otwartego dania, zamiast przycisku jest podpowiedź, żeby zagrać scenę.
- Postęp i jokery nie mają własnego zapisu: wynikają z wykopanych pieniążków (1 joker = 1 ukończona nitka). Po ukończeniu powiadomienie „THREAD DONE · +1 golden coin”, a w sakiewce w nagłówku wiersz „Golden coin (any type) 1/3”. Ramka odświeża się po wykopaniu bez przerysowania karty.

**Stan (4 grudnia 2026): wejście do nitek.** Wcześniej nitki było widać tylko w karcie dania, które do nich należy. Teraz lista wszystkich nitek jest:
- w panelu startowym („Threads to follow”, też na telefonie): nazwa, jedno zdanie, monety postępu i „Start →” / „Continue →” / „Done”. Przycisk otwiera pierwsze danie z niewykopanym pieniążkiem;
- w sakiewce w nagłówku, pod saldem (wersja skrócona, linki `#dish/…`; menu zamyka się po kliknięciu).
Obie listy odświeżają się po wykopaniu pieniążka (`refreshThreadBoxes`).

Dalej (uzgodnione 4 grudnia): finał nitki z treścią (dla Ragù: story o lasagne z drzewem i profilem smaku, ten sam materiał co story na Instagram), link `#thread/<id>`, potem nitka na mapie (numerki i linia, reszta przygaszona) i kolejne nitki z jednym „aha” na końcu (arancina/arancino, „co jeść w grudniu”, „u wędliniarza”).

## 13. Plansze stolic: działki Mediolanu (plan, 4 grudnia 2026)

Plansza Mediolanu (`src/explainers/capitals/cities/milano.ts`) ma w środku Piazza del Duomo, a dookoła do ośmiu działek 40×40. Każda działka leży w prawdziwym kierunku od miasta (w układzie planszy +x to południe, +y to zachód) i ma przynajmniej jedno danie z bazy, które da się na niej podświetlić.

### Rozkład

|                | wschód (j=0)                     | środek (j=1)                        | zachód (j=2)                 |
| -------------- | -------------------------------- | ----------------------------------- | ---------------------------- |
| północ (0,·)   | Valtellina ✓                     | Brianza: verza + maiale ✓           | Panettone (bez geografii) ✓  |
| środek (1,·)   | Bergamo: casoncelli ✓            | [ DUOMO ]                           | Novara: gorgonzola ✓         |
| południe (2,·) | Mantova: zucca ✓                 | Bassa: marcite + stalla ✓           | Risaia ✓                     |

Valtellina leży na północny wschód od Mediolanu, a Brianza prawie dokładnie na północ, więc 5 grudnia przenieśliśmy Valtellinę z (0,1) na (0,0). Górna krawędź płótna ucina tam wszystko powyżej z ≈ 21 + (x + y) / 2, dlatego grzbiet przy rogu jest niższy, najwyższy szczyt stoi od zachodu, a funkcja wysokości ma clamp.

### Działki, od najważniejszej

1. **Marcite + stalla (2,1), Bassa milanese. Zrobione 4 grudnia 2026.** Cotoletta i ossobuco to cielęcina, a wcześniej nie miały żadnej działki. Marcite to łąki wodne, które upowszechnili cystersi z Chiaravalle. Woda z fontanili ma przez cały rok ponad 10°C, więc trawa rośnie pod nią całą zimę, a krowy mają paszę i mleko przez cały rok. Na planszy są cienkie strugi wody na zielonej trawie (zimą z parą) wśród oszronionych pól, głowica fontanile, obora z fienile i portykiem, krowy z cielętami i bańki na mleko. Dania: cotoletta-alla-milanese, ossobuco.
2. **Valtellina (0,0). Zrobione (od 5 grudnia na (0,0)).** Tarasy z murkami, gryka (pizzoccheri), suszarnia bresaoli, winnice Nebbiolo. Dania: pizzoccheri, bresaola-valtellina.
3. **Novara, piwnice gorgonzoli (1,2). Zrobione 5 grudnia 2026.** Z tyłu oszronione ściernisko ryżowe i droga, po której przyjeżdża cysterna z mlekiem. Na środku mleczarnia z rampą, szyldem i chłodnią mleka, z przodu zejście do piwnicy. Piwnica jest w przekroju podstawy, na obu widocznych ścianach: ceglane łuki, kręgi na ciemnych półkach, dwa przekrojone kręgi z niebieską żyłką i serowar, który nakłuwa krąg igłą. Działka stoi przed tunelem metra: przy małym y wszystko powyżej z ≈ y + 6 zasłania metro, więc z tyłu są tylko niskie rzeczy. Doszły 3 materiały (`celB`, `gzR`, `gzP`). Po tej działce i materiałach Torino w rejestrze zostało 1 wolne miejsce z 255. Novara leży w Piemoncie, ale kierunki działek są orientacyjne, a większość gorgonzoli DOP powstaje właśnie tam. Danie: gorgonzola (dopisane w `members.ts`).
4. **Brianza, verza + maiale (0,1). Zrobione 5 grudnia 2026.** Oszronione pole kapusty włoskiej (do cassoeuli zbiera się ją po pierwszym przymrozku), chlewik z zagrodą i świniami, dom, wiata z kiełbasami po świniobiciu, kapliczka Sant'Antonio (17 stycznia). Pas od x ≈ 26 zasłania Galleria, więc tam jest tylko łąka i drzewa. Danie: cassoeula.
5. **Mantova (2,0). Zrobione 5 grudnia 2026.** Zamiast lodowni (brak źródeł, że ma związek z daniem) jest corte mantovana: sad topolowy, pole dyń (pomarańczowe i szarozielone), grusze i pigwy na mostardę, dom i ceglana stodoła z portykiem otwartym na południe. Pod portykiem sfoglina przy stole z tortelli, a w obejściu dynie schną na słomie i stoi wóz. Z przodu wał (argine) i Pad z barką. Działka nie zasłania niczego na kafelku głównym, bo leży w kolumnach ekranu na prawo od niego, ale stoi przy prawej krawędzi płótna. Bez nowych materiałów. Danie: tortelli-di-zucca (dopisane w `members.ts`).
6. **Bergamo (1,0). Zrobione 5 grudnia 2026.** Z tyłu wzgórze Città Alta na murach weneckich: kamienna skarpa z białym kordonem, bastion, drzewa na murach, biała Porta San Giacomo, ciasne kamienice, Campanone i kaplica z kopułą. Kolejka linowa z czerwonym wagonikiem zjeżdża do dolnego miasta. Od ulicy na południe (+x) laboratorium casoncelli z zieloną markizą, tacą świeżych casoncelli i stolikami. W podstawowym widoku Duomo i Palazzo Reale zasłaniają pas przy dużym y (lewy dolny róg działki), dlatego wszystko, co ważne, stoi z tyłu albo od południa. Bez nowych materiałów. Danie: casoncelli (dopisane w `members.ts`).

7. **Panettone (0,2). Zrobione 5 grudnia 2026.** Pole bez geografii: panettone jako jedyne danie Mediolanu nie miało własnej działki (tylko jarmark na placu). Mediolańska casa di ringhiera z dwoma skrzydłami i długimi balkonami z żelazną balustradą, pod otwartymi belkami rzędy panettone wiszących do góry nogami (złota foremka na górze, kopułka w dół), piec z ceglanym kominem pod tylnym skrzydłem, mąka, rodzynki i kandyzowana skórka, a od ulicy niski sklep z szyldem i kolejką. Dachu nad stojakiem nie ma, bo zasłaniał panettone. W obrocie 3 tylne skrzydło lekko zachodzi na przedni róg kafla głównego. Bez nowych materiałów.

Wszystkie 8 pól wokół Duomo jest zajętych. Dalej: więcej dań z Lombardii w bazie (np. polenta taragna, missoltini, sbrisolona, torrone di Cremona, mostarda, taleggio), które mogą dostać miejsce na istniejących działkach.

Przy każdej działce: wpis w `tags` z kartą faktów i źródłami, zrzuty widoku podstawowego i trzech obrotów (wysokie budynki z tyłu działki potrafią zasłonić przekrój kafla głównego).

## 14. Plansze stolic: działki Florencji (5 grudnia 2026)

Plansza Florencji (`src/explainers/capitals/cities/firenze.ts`) ma w środku Piazza del Duomo. Zbudowane są cztery działki: Val di Chiana (2,0), Colonnata (0,2), Livorno (1,2) oraz Siena z Val d'Orcia (2,1). Bez działki zostały dwa dania toskańskie z bazy: pecorino-toscano i cantucci. Zasady są te same co w Mediolanie: +x to południe, +y to zachód, kierunki orientacyjne.

### Rozkład

|                | wschód (j=0)                       | środek (j=1)                                  | zachód (j=2)                 |
| -------------- | ---------------------------------- | --------------------------------------------- | ---------------------------- |
| północ (0,·)   | Casentino (bez dań w bazie)        | Prato / Mugello: cantucci                     | Colonnata: lardo ✓           |
| środek (1,·)   | Arezzo (wolne)                     | [ DUOMO ]                                     | Livorno: cacciucco ✓         |
| południe (2,·) | Val di Chiana ✓                    | Siena + Val d'Orcia: pici, panforte ✓         | Maremma: pecorino ✓          |

**Val di Chiana przeniesiona 5 grudnia 2026.** Dolina leży na południowy wschód od Florencji, a działka stała na (2,2), czyli na południowym zachodzie. Teraz jest na (2,0), a (2,2) czeka na Maremmę.

**Materiały:** limit 255 zniknął 5 grudnia 2026. Voxele trzymają id materiału w `Uint16Array`, więc rejestr mieści do 65535 kolorów i nowe działki mogą dodawać własne.

### Działki, od najważniejszej

1. **Colonnata (0,2). Zrobione 5 grudnia 2026.** Grzbiet Alp Apuańskich wzdłuż północnej krawędzi (wyższy od wschodu) z kamieniołomem: białe stopnie cięcia po 4 voxele, wycięte bloki, mały dźwig i usypisko odłamków. Niżej kasztanowce, kościół z dzwonnicą, kamienne domy z dachami z łupka, placyk ze stołem z chlebem i lardo oraz larderia ze schodami do piwnicy. Piwnica jest w przekroju podstawy (y = 39 i x = 39): kamienne sklepienia, marmurowa posadzka, conche ze słoniną pod solą, pieprzem i rozmarynem, lardaiolo. Ciężarówka zwozi blok marmuru na placyk. W widoku podstawowym to lewy róg i nic jej nie zasłania; po obrocie trafia do górnego rogu, więc wysokość ma clamp z ≤ 20 + (39 − y + x) / 2. Bez nowych materiałów. Danie: lardo-di-colonnata (dopisane w `members.ts`).
2. **Livorno (1,2). Zrobione 5 grudnia 2026.** Od wschodu kamienice nad kanałem (fosso) z mostem i łódkami, potem nabrzeże z targiem rybnym (skrzynki z rybami) i osterią z szyldem, markizą, garnkiem cacciucco i stołami. Od y = 23 morze z odblaskami, sześć łodzi rybackich dziobem w morze, kuter, który pływa po porcie, i ceglana Fortezza Vecchia z okrągłą wieżą i flagą. Morze i kanał widać w przekroju podstawy. Działka stoi przed lewą ścianą kafla głównego, więc kamienice od wschodu są niższe (h 9–10) i tylko trochę zachodzą na brzeg placu przy baptysterium. Bez nowych materiałów. Danie: cacciucco (dopisane w `members.ts`).
3. **Siena / Val d'Orcia (2,1). Zrobione 5 grudnia 2026.** Działka stoi przed ścianą +x kafla głównego z przekrojem piwnicy trattorii: kolumna przy (x, y) zasłania go, gdy jest wyższa niż x + 3 (tylko dla y ≤ x + 4). Dlatego z tyłu są niskie wzgórza Val d'Orcia (pola pszenicy i ścierniska, biała droga z cyprysami, podere na szczycie, przed nim stół, przy którym ktoś wałkuje pici, bele słomy), a z przodu Siena: ceglany mur z bramą, Palazzo Pubblico z kamiennym parterem, Torre del Mangia od zachodu (niższa niż w rzeczywistości, bo wyżej zasłaniałyby ją szyldy dań z kafla głównego), Campo z cegły z trawertynowymi liniami, Fonte Gaia, kamienice i stragan z panforte (ciemne i białe krążki). W rzeczywistości Val d'Orcia leży na południe od Sieny; działka odwraca tę kolejność. Etykieta działki to „Siena”, bo do Sieny należy podstawa działki. Dania: pici (tag `orcia`), panforte (tag `siena`).
4. **Maremma (2,2). Zrobione.** Niskie wzgórza z makią i dębami korkowymi przy tylnym rogu (nie zasłaniają przedniego rogu kafla głównego), pastwisko z siwym bydłem maremmana (jasne rogi) i buttero na koniu, drugi buttero jeździ jako aktor wzdłuż pastwiska. Od zachodu wydmy z piniami i morze w przekroju ściany y = 39 (z odblaskami jak w Livorno). Z przodu kamienny casale z szyldem i stołem z serami, owce z pasterzem i białym psem, a w przekroju ściany x = 39 dojrzewalnia: półki z krążkami pecorino i serowar. Pinie niskie (korona do z ≈ 8), bo wyższe zakrywały pastwisko. Danie: pecorino-toscano.
5. **Prato (0,1). Następna.** Biscottificio: długie wałki ciasta krojone ukośnie na cantucci, obok Vin Santo, do tego kawałek murów i Castello dell'Imperatore. Danie: cantucci. To tylna działka za kafelkiem głównym: kamienice od północy i kopuła mogą zasłaniać jej przednią część (w Mediolanie Galleria zasłania Brianzę od x ≈ 26), więc rzeczy do pokazania stawiamy przy małym x. Jedno danie, które słabo wygląda na planszy, więc może poczekać.

**Wolne pola (0,0) i (1,0), wschód:** Casentino i Mugello. W bazie nie ma dla nich dania toskańskiego (na przykład tortelli di patate, prosciutto del Casentino, marroni del Mugello). Zostają puste, dopóki takie danie nie trafi do bazy.

Przy każdej działce: dania dopisane w `members.ts` (CAPITAL_OF), wpis w `tags` z kartą faktów i źródłami, zrzuty widoku podstawowego i trzech obrotów.

## 15. Plansze stolic: Bolonia (5 grudnia 2026)

Plansza Bolonii (`src/explainers/capitals/cities/bologna.ts`) ma w środku Piazza Maggiore. Zespół placu jest odbity jak w Neapolu, żeby fasady patrzyły na widza: San Petronio stoi od północy z niedokończoną fasadą (marmur na dole, goła cegła wyżej), Palazzo d'Accursio z wieżą zegarową od wschodu, obok fontanna Neptuna, a w tylnym rogu Due Torri (Asinelli i przechylona Garisenda). Od zachodu Palazzo dei Banchi z portykiem od strony placu, a za nim uliczka Quadrilatero. Od południa rząd z portykiem od ulicy. W przekroju podstawy są ukryty kanał (od zachodu) i piwnica trattorii (od południa). Osie są takie same jak w innych miastach: +x to południe, +y to zachód, kierunki orientacyjne.

Miejsca z opisami na kaflu głównym: salumeria w Quadrilatero (mortadella, tortellini), Osteria del Sole (od 1465 roku, jedzenie przynosi się własne), sfoglina (tortellini, tagliatelle, złota miara 8 mm) i trattoria (tagliatelle al ragù, lasagne).

**Kolory:** nowe materiały Bolonii (cegła, tynki, mortadela, szynka, sfoglia, parmigiano, miedź, beczki, piadina) jako pierwsze mają id powyżej 255. Działają dzięki zmianie na `Uint16Array` (zob. sekcja 14).

### Rozkład

|                | wschód (j=0)                        | środek (j=1)                          | zachód (j=2)                                     |
| -------------- | ----------------------------------- | ------------------------------------- | ------------------------------------------------ |
| północ (0,·)   | Ferrara: cappellacci di zucca ✓     | (wolne: równina, konopie)             | Zibello nad Padem: culatello ✓                   |
| środek (1,·)   | Imola / Romania (wolne)             | [ PIAZZA MAGGIORE ]                   | Modena i Reggio: parmigiano, acetaia ✓           |
| południe (2,·) | Rimini: piadina ✓                   | Apeniny: crescentine, tigelle (wolne) | Langhirano: prosciutto di Parma ✓                |

### Działki

1. **Modena i Reggio (1,2). Zrobione 5 grudnia 2026.** Caseificio z otwartą ścianą od zachodu: dwa miedziane kotły w kształcie dzwonu, serowarzy, formy z serem. Z tyłu magazyn z kołami parmigiano na regałach aż pod dach, otwarty od południa. Pastwisko z krowami, topole przy drodze, cysterna z mlekiem. Dom z acetaią: otwarty strych z dwiema bateriami beczek coraz mniejszych, z różnych drewien. Dania: parmigiano-reggiano, aceto-balsamico-tradizionale.
2. **Rimini (2,0). Zrobione 5 grudnia 2026.** Morze od wschodu, plaża z parasolami w trzech kolorowych rzędach, leżaki, kabiny w pasy, wieżyczka ratownika, palmy na promenadzie, kiosk z piadiną w zielono-białe pasy, dwa pastelowe hotele, żaglówka. Danie: piadina-romagnola.
3. **Zibello (0,2). Zrobione 7 grudnia 2026.** Pad od północy, wał ze ścieżką na koronie, topole, łódka, zagroda ze świniami, ściernisko. Ceglany dom z otwartą ścianą od zachodu: culatelli wiszą rzędami pod belkami. Pod podwórzem, w przekroju lewej krawędzi (y = 39), ceglana piwnica z culatelli na sznurkach i lampami. Pasma mgły suną znad rzeki (ruch w `plotActors`). Danie: culatello-di-zibello.
4. **Langhirano (2,2). Zrobione 7 grudnia 2026.** Dwa niskie wzgórza z tyłu (winnica w rzędach, drzewa), wysoka dojrzewalnia z wąskimi oknami na każdym piętrze i otwartą ścianą od zachodu: trzy piętra stojaków z szynkami. Nad bramą złota korona książęca z pięcioma szpicami. Druga, niższa dojrzewalnia i stół z degustacją na podwórzu. Danie: prosciutto-di-parma.
5. **Ferrara (0,0). Zrobione 7 grudnia 2026.** Castello Estense: niski ceglany czworobok z czterema wieżami, fosa i most. Pole dyni violina w rzędach. Z boku (małe y) dom i stół sfogliny: sfoglia, rząd cappellacci, dynie na taczce. Wieża Asinelli zasłania w widoku podstawowym pas wzdłuż przekątnej działki (front zamku i most), dlatego stół stoi z boku. Danie: cappellacci-di-zucca.

**Źródła i rozbieżności (7 grudnia 2026).** EUR-Lex nie odpowiadał przy pobieraniu, więc numer rozporządzenia jest tylko przy culatello (1263/96, za it.wikipedia). Karta szynki nie podaje minimalnego czasu dojrzewania: Visit Emilia-Romagna i it.wikipedia piszą o 12 miesiącach, strona konsorcjum nie podaje liczby, do sprawdzenia w aktualnym disciplinare. Visit Emilia-Romagna dopuszcza „sól i pieprz”, konsorcjum tylko wieprzowinę i sól: karta idzie za konsorcjum. Opis cappellacci w `data/regions/08-emilia-romagna.json` mówi o parmigiano, it.wikipedia o „formaggio grana”: karta pisze „grana”, JSON bez zmian.

Wolne pola: (0,1), (1,0), (2,1). Ich dań (crescentine, tigelle i inne) nie ma w kanonie.

Przy każdej działce: dania dopisane w `members.ts` (CAPITAL_OF), wpis w `tags` z kartą faktów i źródłami, zrzuty widoku podstawowego, trzech obrotów i nocy.

## 16. Plansze stolic: Turyn (5 grudnia 2026)

Plansza Turynu (`src/explainers/capitals/cities/torino.ts`) ma w środku Piazza Castello. Od północy stoi Palazzo Reale z ogrodzeniem i dwoma posągami przy bramie. Na środku Palazzo Madama: od zachodu biała fasada Juvarry, od wschodu ceglany zamek z okrągłymi wieżami. Na wschodzie, w prześwicie między kamienicami, Mole Antonelliana z iglicą i gwiazdą (w rzeczywistości kilkaset metrów dalej, przy via Po). Kamienice z podcieniami stoją od wschodu, południa i zachodu. Osie są takie same jak w innych miastach: +x to południe, +y to zachód.

Miejsca z opisami na kaflu głównym: cioccolateria (gianduiotto) od ulicy w południowo-zachodniej kamienicy, bar z vermouthem (Carpano, 1786, sklep przy tym placu) i piola z piwnicą w przekroju (vitello tonnato, agnolotti) w pierzei południowej od ulicy, piekarnia z grissini w północno-zachodniej kamienicy od ulicy. Wszystkie stoją na ścianach +x albo +y, bo wejścia od strony placu zasłania w widoku podstawowym Palazzo Madama i pierzeja południowa. Herb w `shields.ts`: złoty byk na niebieskim polu.

Wszystkie 10 dań piemonckich z bazy ma już miejsce na planszy. Kolejne działki potrzebują nowych dań w bazie.

### Rozkład

|                | wschód (j=0)                              | środek (j=1)                              | zachód (j=2)                          |
| -------------- | ----------------------------------------- | ----------------------------------------- | ------------------------------------- |
| północ (0,·)   | Vercelli: ryż, panissa                    | Canavese (wolne)                          | Valli di Lanzo: toma                  |
| środek (1,·)   | Monferrato: bagna càuda ✓                 | [ PIAZZA CASTELLO ]                       | Val di Susa: kasztany                 |
| południe (2,·) | Langhe: trufla, tajarin, brasato ✓        | Carrù: bollito misto ✓                    | Valle Grana: castelmagno ✓            |

### Zrobione

1. **Langhe (2,0).** Wzgórza z winnicami Nebbiolo w jesiennych kolorach, ceglany zamek na szczycie, rzędy leszczyny od południa, las dębowy od zachodu, po którym chodzi trifolau z psem. Dania: tartufo-bianco-alba, tajarin, brasato-al-barolo. Karta wspomina też o leszczynie z gianduiotto.
2. **Valle Grana (2,2).** Grzbiet ze śniegiem przy tylnej krawędzi (małe x, z ≤ 12: nie zasłania kafla głównego), hala z krowami, kamienna baita z otwartą dojrzewalnią (kręgi sera na półkach), kaplica z dzwonnicą, potok. Danie: castelmagno.
3. **Monferrato (1,0).** Wzgórze z rzędami Barbery, pole cardo gobbo (tylne rzędy stoją, przednie przysypane z bladym garbem), ceglana cascina, a pod nią w przekroju od strony +x infernot wykuty w kamieniu (tufU1/tufU2, butelki w niszach, świeca). Infernot są koło Casale, cardo gobbo w Nizza Monferrato: działka zbiera je razem. Danie: bagna-cauda (przeniesiona z pioli).
4. **Carrù (2,1).** Grudzień, szron. Stalla z fienile i zagroda z białymi krowami piemontese, rynek w dzień Fiera del Bue Grasso: zagrody z wołami, namiot z garami bollito, wieża kościoła na przednim rogu (wysokie rzeczy daleko od tylnej krawędzi). Danie: bollito-misto-piemontese (przeniesione z pioli).

### Dalej, od najważniejszego

1. **Kafel główny: bicerin.** Kawiarnia z bicerin (kawa, czekolada, śmietanka). W rzeczywistości przy Piazza della Consolata, więc jak inne miejsca: zebrana przy placu i opisana w komentarzu. Napój nie jest daniem z bazy; można dodać danie albo zostawić tag bez dań. Musi stać na ścianie +x albo +y.
2. **Kafel główny: Porta Palazzo.** Stragany z owocami i warzywami w wolnym północno-zachodnim rogu kafla (mniej więcej x 0–26, y 97–119). Targ naprawdę leży na północ od placu. Fakty (np. „największy targ pod gołym niebem w Europie”) trzeba sprawdzić przed wpisaniem.
3. **Vercelli (0,0).** Zalane pola ryżowe z cascina, płasko, więc mieści się pod limitem tylnego rogu (płótno ucina powyżej z ≈ 20). Danie do dodania: panissa. Uwaga: Mediolan ma już risaię, więc trzeba czymś odróżnić (np. inna pora roku).
4. **Val di Susa (1,2).** Kasztanowce, suszarnia kasztanów, Alpy w tle. Działka stoi przed ścianą +y kafla głównego, więc od wschodu (małe y) tylko niskie rzeczy, wyższe przy zachodniej krawędzi. Dania do dodania (np. kasztany, toma).
5. **Valli di Lanzo (0,2).** Hala i dojrzewalnia sera toma. Lewy róg w widoku podstawowym, górny po obrocie: wysokość z clampem jak Colonnata (sekcja 14). Danie do dodania: toma di Lanzo.
6. **Canavese (0,1).** Winnice Erbaluce. Najsłabsze jedzeniowo, na koniec. Tylna działka za Palazzo Reale (h 21–24): rzeczy do pokazania przy małym x.
7. **Tramwaj.** Usunięty, bo na chodniku pierzei południowej kolidował ze stolikami. Można go puścić via Garibaldi albo wzdłuż wschodniej pierzei.

Przy każdej działce: fakty sprawdzone w sieci przed wpisaniem do karty, nowe dania dopisane do bazy i do `members.ts` (CAPITAL_OF), wpis w `tags` ze źródłami, zrzuty widoku podstawowego, trzech obrotów i nocy, podświetlenie każdego tagu.

## 17. Strona główna: co jest teraz w sezonie i najbliższe sagry (plan, 5 grudnia 2026)

Kalendarz sezonów i sagr już istnieje (`src/explainers/seasons/`, prototyp `prototypes/seasons-and-sagre.html`), ale otwiera się tylko z karty dania przyciskiem „In season”. Na stronie głównej (panel startowy „Benvenuti”) dochodzi krótka sekcja na dziś: co jest teraz w sezonie i jakie sagry są w toku albo najbliżej. Dzięki temu strona przy każdej wizycie wygląda trochę inaczej, a ktoś, kto jedzie do Włoch, od razu widzi, na co trafi.

### Co pokazujemy

Sekcja **„This month in Italy”** w panelu startowym, nad „Threads to follow” (też na telefonie):

1. **In season now:** do 4 produktów z `PRODUCE`, których `months` obejmuje bieżący miesiąc. Najpierw te w szczycie (`peak`), potem reszta. Przy każdym glif, nazwa, miejsce i do 2 dań z `dishes`, które otwierają kartę dania. Produkty bez dań w bazie (np. puntarelle) pokazujemy, ale na końcu.
2. **Feasts:** święta z `FEASTS` w tym miesiącu, w jednej linii z daniami (w grudniu: Santa Lucia 13 grudnia → arancine, Christmas → panettone, pandoro, panforte…).
3. **Sagre:** do 3 pozycji z `SAGRE`:
   - **„On now”**, gdy `start ≤ dziś ≤ end` (5 grudnia 2026: Fiera del Tartufo Bianco w Albie do 6 grudnia, Mostra del Radicchio Tardivo w Martellago do 13 grudnia);
   - potem **najbliższe** po dacie `start` (albo `end`, gdy brak `start`), np. Bagna della Merla w Turynie, 28–31 stycznia 2027;
   - dla sagr bez potwierdzonej daty (`confirmed: false`) albo z datą z minionej edycji tylko tekst `usual` („usually in late September”), bez żadnej daty. To ta sama zasada co w `data.ts`: nie wymyślamy dat.
4. Link **„See the whole calendar →”**, który otwiera kalendarz sezonów od razu na bieżącym miesiącu.

Gdy w danym miesiącu nie ma żadnej sagry z datą, sekcja mówi to wprost i podaje 1–2 sagry z najbliższego miesiąca z tekstem `usual`.

### Technicznie

- Czysta funkcja `seasonNow(today: Date)` w nowym pliku `src/explainers/seasons/now.ts`: zwraca produkty, święta i sagry (on now / next / usual). Bez DOM, żeby dało się ją sprawdzać w `npm run check` dla kilku dat.
- „Dziś” bierzemy z zegara przeglądarki (strona jest statyczna). Do testów przełącznik w adresie, np. `?today=2027-04-10`, obok `?demo` w `src/demo-flags.ts`.
- Rozmiar: `data.ts` ma ok. 200 linii, więc import do głównego pakietu jest akceptowalny. Jeśli zrobi się większy, sekcja renderuje się z pustym miejscem i dociąga dane przez `import()`, tak jak cały kalendarz.
- Kalendarz musi umieć otworzyć się na zadanym miesiącu (parametr przy wejściu z linku).
- Daty sagr są z 2026 roku. Po minionej edycji pozycja przechodzi sama na tekst `usual`, więc strona nie kłamie, ale bez odświeżania danych sekcja „Sagre” z czasem ubożeje. Przed każdym sezonem trzeba sprawdzić daty na nowo (pole `edition`, linki w `src`). Warto, żeby `npm run check` ostrzegał o sagrach, których `end` minął ponad 30 dni temu, a nie ma daty następnej edycji.

### Etapy

1. `seasonNow` + przełącznik `?today=` + sprawdzenie w `npm run check` dla 4 dat (grudzień, kwiecień, lipiec, wrzesień).
2. Sekcja w panelu startowym: produkty, święta, sagry, link do kalendarza. Styl jak „Threads to follow”: krótko, bez zdjęć, glify z `seasons/glyphs.ts`.
3. Otwieranie kalendarza na bieżącym miesiącu.
4. Później: warstwa na mapie „this month” (glify produktów i pinezki sagr w miejscach `at`, reszta przygaszona) oraz nitka „What to eat in December” (zob. sekcja 12), z tych samych danych.
5. Później: odświeżenie dat sagr na 2027 i ostrzeżenie w `npm run check` o przeterminowanych datach.

Poza zakresem: powiadomienia, kalendarz `.ics`, scrapowanie stron z sagrami (zasada z `data.ts` zostaje: ręczna kuratela ze źródłami).

**Stan (5 grudnia 2026): etapy 1–3 zrobione.**
- Logika: `src/explainers/seasons/now.ts`, czyli `seasonNow(date)` i `today()` z przełącznikiem `?today=RRRR-MM-DD`. Przełącznik jest tutaj, a nie w `demo-flags.ts`, bo moduł musi się wczytać w `npm run check`. Daty porównujemy jako lokalne RRRR-MM-DD, ostatni dzień sagry się liczy.
- Sagry dzielą się na trzy rodzaje:
  - **on now:** znany start i koniec;
  - **z datą:** potwierdzona edycja w tym miesiącu albo w ciągu ~2 miesięcy, pokazujemy tekst `dates`;
  - **usually:** reszta, tylko zwyczajowy termin.
  Gdy w miesiącu nic nie ma, sekcja bierze zwyczajowe terminy z najbliższego miesiąca, który je ma.
- Wygląd: `src/now-ui.ts` i `src/now.css`, trzy warianty z tych samych danych:
  - sekcja „This month in Italy” w panelu startowym;
  - rozwijany skrót „◷ <miesiąc>” w nagłówku obok paszportu i monet (desktop);
  - zwijany pasek nad widokiem listy na telefonie, bo tam panelu startowego nie widać.
- Kalendarz już otwierał się na bieżącym miesiącu. Teraz bierze „dziś” z `today()`, więc `?today=` działa też w nim.
- `npm run check` sprawdza reguły dla 6 dat, w tym granicę Alby (6 i 7 grudnia) oraz kwiecień 2027, kiedy zostają tylko zwyczajowe terminy.
- Zostają etapy 4–5.

## 18. Plansze stolic: Genua (5 grudnia 2026)

Plik: `src/explainers/capitals/cities/genova.ts`. Liguria (`'07'`) prowadzi teraz do Genui, a 10 dań regionu ma przycisk „Food capital”. Cima i sardenaira są na liście dań, ale nie mają jeszcze miejsca na planszy.

**Kafel główny.** Bez odbicia lustrzanego: morze naprawdę leży na południu (z przodu po prawej). Teren to amfiteatr wokół portu, a nie kilka prostych pasów:
- funkcja `lev`: zbocze rośnie coraz stromiej w głąb planszy i ku bokom, od nabrzeża na z = 0 do około z = 34 w tylnych rogach
- na górze zieleń, fort i kolejka zębata na Righi, która jedzie po zboczu
- płaskie tarasy wcięte w zbocze (`FLATS`): plac i trattoria przy San Lorenzo (z = 3), Piazza De Ferrari (z = 7), Via Garibaldi (z = 13)
- kamienice (`casa`) stoją każda na swoim kawałku zbocza: dach liczy się od najwyższego pola, a od strony doliny fasada schodzi niżej, jak w Genui
- domy przy porcie są niższe, żeby było widać spadek
- na krawędziach planszy przekrój pokazuje ziemię i skałę, a w środku mury oporowe

Fasada San Lorenzo naprawdę patrzy na zachód, czyli na widza.

**Miejsca z opisami:**

| Miejsce | Dania |
|---|---|
| focacceria pod Sottoripą | focaccia genovese |
| sciamadda | farinata, torta pasqualina |
| trattoria w caruggi, z piwnicą w przekroju y = N − 1 | pesto, pansoti, cappon magro |
| pasticceria przy placu San Lorenzo | pandolce |

**Scenografia:** Lanterna z herbem, San Giorgio, Porto Antico (Bigo, Biosfera, akwarium), galeon i falochron.

**Smaczki bez opisów (De André).** Zrobione jak mural w Neapolu: bez portretu, bez nazwiska i bez tekstów piosenek (`buildEasterEggs`):
- creuza wzdłuż zachodniej krawędzi, a na stopniach ktoś z gitarą, jako aluzja do „Crêuza de mä”
- biała tabliczka z czerwonym „29r” (Via del Campo 29 rosso) i gitary w witrynie domu przy Via Gramsci

**Działki.** Rząd i = 2 to otwarte morze, więc działki idą wzdłuż wybrzeża:

| Działka | Położenie | Co jest | Danie |
|---|---|---|---|
| (1, 0) | wschód | Recco: focacceria na promenadzie, łodzie na kamykach, wiadukt kolei | focaccia di Recco |
| (1, 2) | zachód | Pra’: szklarnie z bazylią na tarasach nad torami | pesto |

Morze na obu działkach jest od strony dużego x.

**Herb.** Czerwony krzyż na bieli, czyli to samo pole co w herbie Mediolanu. Dlatego w głowicy jest złota korona, żeby na mapie odróżnić sąsiednie regiony.

**Fakty pominięte celowo:**
- rok najstarszej wzmianki o farinacie: źródła podają 1447 albo 1477
- szczegóły mistrzostw pesto w moździerzu: niepotwierdzone
- cima: strona Visit Genoa zwraca 404

**Następne miejsca:**
- Camogli z łodziami rybackimi albo Portofino na (0, 0)
- Sanremo z sardenairą na (0, 2) lub (2, 2), jeśli przyjmiemy działkę na wodzie
- cima w trattorii, gdy znajdzie się źródło

## 19. Plansze stolic: Rzym (5 grudnia 2026)

Plik: `src/explainers/capitals/cities/roma.ts`. Lacjum (`'12'`) prowadzi teraz do Rzymu, a wszystkie 10 dań regionu ma przycisk „Food capital”.

**Kafel główny.** Osią planszy jest Tyber: płynie z północy na południe pasem y = 87..95, dwa pola poniżej ulic, między murami z trawertynu. Na rzece są Isola Tiberina i trzy mosty, a w przekroju od południa widać koryto.
- wschodni brzeg (w głąb planszy): Panteon z Piazza della Rotonda, Koloseum, Campo de' Fiori, Getto z Portykiem Oktawii, na południu Testaccio
- zachodni brzeg: kopuła św. Piotra na północy, Janikul, plac na Trastevere przy przednim rogu
- odbity jest tylko Panteon: portyk patrzy na południe (naprawdę na północ), żeby było go widać
- Koloseum ma pełny mur zewnętrzny od północy i niższy pierścień od południa, jak naprawdę, więc z podstawowego widoku widać wnętrze
- przy rzece nie stoją wyższe domy na Trastevere, bo zasłaniałyby wyspę

Kierunki są orientacyjne: Campo de' Fiori leży tu na wschód od Getta, a naprawdę na północny zachód.

**Miejsca z opisami:**

| Miejsce | Dania |
|---|---|
| trattoria na placu na Trastevere | carbonara, amatriciana, saltimbocca |
| rosticceria na Trastevere | supplì |
| trattoria przy Portyku Oktawii (Getto) | carciofi alla giudia |
| Campo de' Fiori: targ i norcineria | cacio e pepe |
| pasticceria przy Campo de' Fiori | maritozzo |
| Testaccio: trattoria pod Monte dei Cocci, hala targowa, dawna rzeźnia | abbacchio |

**Scenografia bez opisów:** Panteon, Koloseum, św. Piotr, piramida Cestiusza z murem Aureliana, Palatyn i Circus Maximus, wyspa. Ruch: wioślarze na Tybrze, skutery na bulwarze, chmara szpaków nad rzeką.

**Działki:**

| Działka | Położenie | Co jest | Dania |
|---|---|---|---|
| (2, 0) | południowy wschód | Ariccia: wiadukt nad zalesioną doliną (wciętą w podstawę działki), kościół z kopułą, fraschetta z całą porchettą na ladzie | porchetta di Ariccia |
| (2, 1) | południe | Campagna Romana: akwedukt z wyrwą, Via Appia z piniami, stado owiec, szałas ze słomy, wiata z serami | pecorino romano, abbacchio |
| (0, 0) | północny wschód | Amatrice (5 grudnia 2026): Monti della Laga ze śniegiem i bukami, kamienna zagroda z owcami, dom z otwartą suszarnią guanciale, chlewik, stoły sagry pod lampkami i miedziane kotły, miasteczko z wieżą | amatriciana |
| (1, 2) | zachód | Ladispoli (5 grudnia 2026): rzędy karczochów romanesco (przy kaflu głównym tylko do z = 3), casale ze skrzynkami, ape z ładunkiem, pinie na wydmie, stragan sagry ze smażonymi karczochami, Torre Flavia w morzu | carciofi alla giudia |

**Herb.** Ciemnoczerwone pole, złoty krzyż grecki i ukośny rząd złotych pikseli zamiast liter S.P.Q.R.

**Fakty.** Numery rozporządzeń (pecorino romano 1107/96, abbacchio 507/2009, porchetta 567/2011, carciofo romanesco 2066/2002, amatriciana 2020/395) są potwierdzone wyszukiwaniem z 5 grudnia 2026. Pominięte celowo:
- udział Sardynii w produkcji pecorino romano: jedyna liczba (95%) pochodzi z jednego nieoficjalnego źródła
- wysokość Monte Testaccio: źródła podają od 35 do 54 m
- rok zamknięcia rzeźni: 1975 albo 1973
- pierwsza wzmianka o supplì: 1847 albo 1874
- procent guanciale w specyfikacji amatriciany

Adresy źródeł w opisach sprawdzone 5 grudnia 2026: 12 odpowiada, Britannica i Gambero Rosso odrzucają automaty (403), ale strony istnieją. Opis supplì opiera się na Wikipedii. Czas dojrzewania pecorino romano (5 i 8 miesięcy) wypadł z opisu: nie udało się go potwierdzić w żadnym źródle, które da się otworzyć.

**Mapa.** Współrzędne działek w `plot-geo.ts` są celowo odsunięte od Rzymu (Ariccia na wschód, Campagna na południe), bo prawdziwe miejsca leżą kilkanaście kilometrów od miasta i znaki zlewałyby się w jeden.

**Następne miejsca:**
- carciofi alla romana do bazy i do działki Ladispoli; rok pierwszej sagry w Ladispoli (1950?) się nie zgadza z numeracją edycji, więc w opisie go nie ma
- warzywniki Maccarese na (2, 2), przedni róg (musi zostać niski): puntarelle, broccolo romanesco
- Sabina (0, 1): oliwa DOP; Tuscia i Monti Cimini (0, 2): Nocciola Romana DOP
- quinto quarto na Testaccio, gdy coda alla vaccinara albo trippa trafi do bazy
- forno z pizza bianca przy Campo de' Fiori
- Frascati albo Marino z winnicą na (1, 0)

Sagra w Amatrice: koniec sierpnia, od połowy lat 60. (ARSIAL); rok 1966 podaje tylko jedno źródło, więc w opisie go nie ma.

## 20. Plansze stolic: Wenecja (6 grudnia 2026)

Plik: `src/explainers/capitals/cities/venezia.ts`. Wenecja Euganejska (`'05'`) prowadzi teraz do Wenecji, a 5 weneckich dań ma przycisk „Food capital”. Na razie jest tylko kafel główny, bez działek.

**Kafel główny.** Bez odbicia lustrzanego: Bacino di San Marco leży naprawdę na południu (z przodu po prawej).
- lustro wody jest na z = −1, a bruk na z = 1 (`G`), więc nabrzeża mają dwa voxele wysokości
- Canal Grande to łamana z szerokością (`CG`): wpływa od północy, pod mostem Rialto biegnie prosto, potem idzie wzdłuż osi widzenia (dlatego widać go w całości), zawraca i uchodzi do basenu między San Marco a Punta della Dogana
- małe kanały (`RII`) i mostki nad nimi (`BRIDGES`) to listy prostokątów
- domy stawia wypełniacz `fill`: bierze każde wolne pole i wstawia kamienicę, między domami zostają wąskie calli; domy przy Canal Grande dostają białą loggię
- woda ma własne kolory (`lag1`, `lag2`, `lag3`, `lagS`)
- na przekroju krawędzi planszy widać pale wbite w muł

**Miejsca z opisami:**

| Miejsce | Dania |
|---|---|
| targ Rialto: Pescheria i stragany Erberii | moeche, sarde in saor |
| bàcaro przy targu | sarde in saor |
| trattoria na Zattere | bigoli in salsa, risi e bisi, fegato alla veneziana |

**Scenografia:** most Rialto, bazylika św. Marka, dzwonnica, Pałac Dożów, Libreria, wieża zegarowa, Salute i Dogana, San Giorgio Maggiore, kościół Frari, gondole i vaporetto.

**Odstępstwa od planu miasta, żeby było widać najważniejsze:**
- nie ma Prokuracji południowych, bo zasłaniały cały plac; plac otwiera się na ogrody
- dzwonnica stoi dalej na zachód niż naprawdę, żeby nie zasłaniać fasady bazyliki i wieży zegarowej
- domy przy moście Rialto i przed bàcaro są niższe
- dzwonnica Frari stoi za kościołem

**Herb.** Złoty lew św. Marka na czerwieni (barwy sztandaru). Herb miasta ma pole błękitne, ale na mapie zlewałby się z Turynem.

**Działka Treviso (0, 1), zbudowana 6 grudnia 2026.** Treviso leży na północ od Wenecji. Tag `radicchio` obejmuje pole, szopę i podwórze, a tag `tiramisu` osterię.
- od wschodu (małe y) jest pole radicchio tardivo po przymrozkach, za nim rów z ogłowionymi wierzbami i droga, po której jeździ rowerzysta (`plotActors`)
- szopa do bielenia jest otwarta od zachodu (y = 37); w środku są trzy betonowe wanny z wodą, w nich pęki z korzeniami (czerwone pędy z białym nerwem)
- na podwórzu z przodu stoi stół do obierania (toelettatura), leżą palety skrzynek i stoi trójkołowiec
- w tylnym rogu jest dom z malowaną fasadą (Treviso, „urbs picta”); pod portykiem osteria z tacą tiramisù
- zabudowa Cannaregio prawie nie zasłania tej działki, w przeciwieństwie do Galerii w Mediolanie
- opis tiramisù: Le Beccherie (Linguanotto, Alba Campeol, w karcie od 1972) i spór z Friuli (Pieris, Tolmezzo, lista PAT z 2017), bez rozstrzygania
- nowe materiały: `radG`, `radG2`, `radR`, `radR2`, `radW`, `sav`, `cacao`, `fresco`

**Działka Werona (1, 2), zbudowana 6 grudnia 2026.** Werona leży na zachód od Wenecji. Tag `pandoro` obejmuje piekarnię, a Arena jest scenografią bez tagu.
- działka stoi przed ścianą +y kafla głównego, więc przy małym y jest tylko niski bruk Piazza Bra z fontanną i ławkami (z ≤ y + 6)
- Arena to elipsa: mur z dwoma rzędami arkad, schodkowa widownia i piasek; od północy stoi „Ala”, czyli cztery łuki zewnętrznego pierścienia
- piekarnia jest otwarta od x = 37 (w widoku podstawowym ściana z prawej): piec z ogniem, regały ze srebrnymi formami-gwiazdami i rosnącym ciastem, piekarze
- od zachodu (y = 37) jest lada pod markizą, na niej pandori (gwiazda na trzech piętrach, cukier na czubku) i jeden przekrojony
- stoliki na Liston stoją przed Areną od zachodu
- kompas planszy zachodzi na lewy róg działki (jak w Rzymie), ale nie zasłania lady
- nowe materiały: `arenaS`, `arenaS2`, `arenaF`, `pdoro`, `pdoroI`

**Działka Asiago (0, 2), zbudowana 6 grudnia 2026.** Płaskowyż Asiago leży na północny zachód od Wenecji. Tag `asiago` obejmuje całą działkę.
- z tyłu (małe x i y) jest wzgórze ze świerkami, przed nim kamienny murek i hala z krowami (brązowe i łaciate) przy pozzy, czyli stawie
- z przodu po prawej stoi długa kamienna stajnia pod gontem
- z przodu po lewej jest casara, otwarta od zachodu (y = 37): miedziany kocioł nad ogniem, serowar, prasa z kręgami pod kamieniem (pressato) i regały z dojrzewającymi kręgami (d’allevo); przed nią stół z kręgami
- Wikipedie (it i en) podają różne czasy dojrzewania mezzano, vecchio i stravecchio, więc karta podaje tylko 20–40 dni dla pressato
- `plot-geo.ts` dostało wpisy dla Wenecji: radicchio (Treviso), pandoro (Werona), asiago
- nowe materiały: `cowB`, `cowW`, `cowK`, `spr1`, `spr2`, `shing`, `shing2`, `asR`, `asI`

**Działka Vicenza (2, 2), zbudowana 6 grudnia 2026.** Vicenza leży na zachód, ale zachodnie miejsca zajęły Werona i Asiago, więc stoi w przednim rogu (kierunki są orientacyjne). Tag `baccala` obejmuje sklep i trattorię.
- tylny róg działki (małe x + y) dotyka przedniego rogu kafla głównego, więc tam jest tylko niski bruk placu z dwiema kolumnami
- Bazylika Palladiana (scenografia): dwie kondygnacje serlian, posągi na balustradzie, dach z zielonej miedzi jak odwrócony kadłub; obok Torre Bissara
- sklep ze sztokfiszem ma przed sobą (od +x) dwa drewniane stojaki z rybami i kamień, na którym sprzedawca je tłucze
- trattoria: kuchnia otwarta od y = 37 (tegami z gliny na ogniu, deska z polentą), z przodu taras pod pergolą ze stolikami
- pierwsza wersja miała ryby i stoliki w środku budynków; w rzucie były ciemne i prawie niewidoczne, więc wyszły na zewnątrz, a belki pergoli są rzadkie, żeby nie zasłaniały stolików
- nowe materiały: `verdR`, `verdR2`, `stock`, `stock2`, `cocc`, `polY`, `bacc`

**Działka laguna (0, 0), zbudowana 6 grudnia 2026.** Burano i Sant’Erasmo leżą na północny wschód od Wenecji. Tag `laguna` (danie: moeche) obejmuje ladę z bussolai i łódź rybaka.
- woda ma lustro na z = 0, ląd stoi na z = 1; pod wodą muł na przekroju
- Sant’Erasmo (małe y): rzędy fioletowych karczochów, dom, skrzynki castraure i niska okrągła Torre Massimiliana (scenografia)
- Burano (duże y): kolorowe domy po obu stronach kanału, który biegnie wzdłuż y (pierwsza wersja z kanałem wzdłuż x chowała ladę za domami), kościół San Martino i dzwonnica pochylona ku zachodowi
- na przednim nabrzeżu Burano lada z bussolai pod markizą, obok łódź rybaka z koszami zielonych krabów; między wyspami pływa łódka (`plotActors`)
- karta podaje tylko fakty z Wikipedii (it); nazw koszy i sortowania krabów tam nie ma, więc w opisie ich nie ma
- nowe materiały: `burB`, `burG`, `burV`, `burO`, `buss`, `crab`

Plansza Wenecji ma teraz pięć działek. Wolne zostały (1, 0), (2, 0) i (2, 1) od strony morza.

## 21. Plansze stolic: regiony bez dużych miast (plan, 6 grudnia 2026)

Każdy region dostaje planszę z tą samą siatką 3×3 (kafel główny i działki według kierunków świata), więc działki dalej trafiają na mapę przez `plot-geo.ts`. W małych regionach kuchnia nie siedzi w mieście, tylko w krajobrazie wokół niego, więc plansza to „miasteczko i krajobraz”, a nie „miasto i przedmieścia”. Mały capoluogo to atut: mieści się na kaflu w całości (zamek, piazza, targ), bez kłopotów z zasłanianiem, jakie mają Galeria w Mediolanie czy Palazzo Madama w Turynie.

### Zasady

1. Domyślnie plansza stoi w stolicy regionu (Aosta, L'Aquila, Campobasso, Catanzaro, Perugia, Ancona, Trento, Trieste).
2. Wyjątek: „serce kuchni” zamiast stolicy, tylko gdy stolica naprawdę nie ma jedzenia. Na razie jedyny taki przypadek to Basilicata (Matera zamiast Potenzy).
3. Każda plansza ma jeden motyw wizualny, żeby się nie powtarzały.

### Decyzje (6 grudnia 2026, zaakceptowane przez użytkownika)

- Basilicata: plansza w Materze. Ikona na mapie stoi przy Materze, a nie przy Potenzy (wpis w `REGION_CAPITALS` i `CAPITAL_OF_REGION` trzeba będzie zmienić albo dodać wyjątek).
- Pierwsza z tych plansz: Kalabria.

### Kalabria: Catanzaro, motyw „ostro i morze”

- Kafel główny: Catanzaro na grzbiecie, osteria z morzello, do tego soppressata i pitta 'mpigliata. Morze z dwóch stron, więc teren może być stromy, jak w Genui.
- Sila (N): las, hala, caciocavallo silano.
- Rossano (NE): korzeń lukrecji, wytwórnia.
- Pizzo (W): gelateria z tartufo di Pizzo.
- Tropea i Spilinga (SW): czerwona cebula na klifie nad morzem, 'nduja (fileja z Vibo też tutaj).
- Reggio (S): gaje bergamotki, Cieśnina.

**Zrobione (7 grudnia 2026):** plansza `src/explainers/capitals/cities/catanzaro.ts`, wpisana w `members.ts`, `cities/index.ts`, `plot-geo.ts` i `shields.ts` (uproszczone godło: trzy wzgórza pod koroną na czerwonym polu).

- Kafel główny: stare miasto na płaskowyżu (z = 16), od zachodu wąwóz Fiumarelli z jednym betonowym łukiem wiaduktu (Ponte Bisantis, scenografia), od południa zbocze z wagonikiem kolejki i Lido nad Morzem Jońskim. Jedzenie stoi na placu na południowym końcu płaskowyżu, na zewnątrz: osteria z garnkiem morzello, salumeria z soppressatą i papryczkami na żerdzi, piekarnia z pittą 'mpigliatą.
- Działki: Sila (0, 1) na cokole z = 8 (inaczej miasto zasłania jej przód), Rossano (0, 0) z concio i kominem, Pizzo (1, 2) z lodziarnią i zamkiem nad klifem, Tropea (2, 2) z osobnym tagiem Spilinga ('nduja i fileja), Reggio (2, 1) z gajem bergamotki, niska przy tylnej krawędzi.
- Fakty w opisach pochodzą tylko z otwartych stron it.wikipedia (te same, co źródła dań w `data/regions/18-calabria.json`, plus hasło Amarelli).

**Dalej:** wolne działki (0, 2) na północnym zachodzie, (1, 0) i (2, 0) od strony Morza Jońskiego. Pomysły: Diamante (papryczki) albo cedr z Riviera dei Cedri na (0, 2); tych produktów nie ma jeszcze w bazie dań. Do sprawdzenia w źródle: barwy herbu Catanzaro (kolor wzgórz przyjęty jako zielony).

### Molise: Campobasso, motyw „transumanza i trufle”

- Kafel główny: miasteczko na wzgórzu z zamkiem Monforte; przez planszę biegnie tratturo ze stadem (transumanza jest na liście UNESCO).
- Agnone (NW): caciocavallo dojrzewający w grotach; obok Capracotta z pezzatą.
- Termoli (NE): port, brodetto alla termolese.
- Montenero di Bisaccia (NE): ventricina.
- San Pietro Avellana (W): las i pies szukający białej trufli.
- Conca Casale (W): signora di Conca Casale.
- San Martino in Pensilis (E): pampanella.
- Na kafel główny lub wolne działki: cavatelli, fiadone, torcinelli.

**Zrobione (7 grudnia 2026):** plansza w Campobasso, szczegóły w sekcji 26. Zmiany względem planu: Agnone i Capracotta dzielą działkę północno-zachodnią, San Pietro Avellana stoi z Conca Casale na zachodniej, a Termoli z San Martino in Pensilis na północno-wschodniej. Caciocavallo nie dojrzewa w grotach: hasło mówi o przewiewnym pomieszczeniu.

### Abruzja: L'Aquila, motyw „Gran Sasso i szafran” (propozycja z 8 grudnia 2026; zbudowane tego samego dnia, opis w §27)

Kierunki policzone ze współrzędnych miejsc z `data/regions/13-abruzzo.json` i z gmin: prawie cała kuchnia Abruzji leży na wschód od L'Aquili, więc widz stoi na wschodzie (osie jak w Palermo: +x północny wschód, +y południowy wschód, `north: [1, -1]`), a działki zajmują przednie sloty.

- Kafel główny: L'Aquila w kotlinie pod Gran Sasso; trattoria ze spaghetti alla chitarra (rama ze strunami na stole) i pallotte cacio e ova. Scenografia do sprawdzenia w źródłach: Fontana delle 99 cannelle, bazylika Collemaggio, forteca hiszpańska. Tu zaczyna się tratturo L'Aquila–Foggia, ten sam pas, który jest na planszy Campobasso (Montenero), więc z przodu znów stado, tym razem na starcie.
- (2, 0) północ, Campotosto (−6°, 24 km): jezioro, mortadella di Campotosto.
- (2, 1) północny wschód, Campo Imperatore (56°, 18 km) i Teramo (36°, 42 km): płaskowyż z owcami i rożnami arrosticini; osobny tag Teramo ze scrippelle 'mbusse i timballo teramano.
- (2, 2) wschód, wybrzeże: Pescara (80°) z parrozzo, trabocchi koło San Vito Chietino (94°), Vasto (104°) z ventricina vastese.
- (1, 2) południowy wschód, Navelli (114°, 30 km) i Sulmona (128°, 55 km): fioletowe pola krokusów szafranu, pracownia confetti.
- Wolne: tylne sloty (zachód i południe).

Decyzje (użytkownik napisał „ok kontynuujmy”, rozstrzygnięcia moje): (1) motyw i osie jak wyżej; (2) na wybrzeżu dwa tagi: Pescara z parrozzo oraz Vasto z ventricina i trabocco; (3) tratturo na kafelku głównym tylko jako krótki początek szlaku przy Collemaggio. Teramo trafiło na działkę północną razem z Campotosto (zob. §27).

### Basilicata: Matera, motyw „miasto w skale”

- Kafel główny: Sassi jako amfiteatr na zboczu (stromy teren czyta się dobrze, patrz Genua), piekarnia z pane di Matera, wnętrza w skale.
- Senise (S): peperoni cruschi suszone na sznurach na balkonach.
- Rotonda (S): melanzana rossa di Rotonda.
- Sarconi i Moliterno (SW): fasola, canestrato w grotach.
- Picerno (W): lucanica.
- Vulture (N): krowy podolica (caciocavallo podolico), aglianico jako łącznik do zakładki z winem.
- Na kafel główny: lagane e ceci, strascinati, crapiata.

**Zrobione (7 grudnia 2026):** plansza w Materze, szczegóły w sekcji 24. Zmiany względem planu: strascinati trafiły do Picerno (oba dania są z prowincji Potenza), a pastwiska z podolicami nie noszą nazwy Vulture, bo żadne z czytanych haseł nie łączy podolic z konkretnym miejscem w Basilicacie.

### Motywy pozostałych mniejszych regionów (do rozpisania)

Dolina Aosty i Marche (oraz Trydent-Górna Adyga i Friuli-Wenecja Julijska) według decyzji z 15 grudnia 2026 (D-049, D-050) mają mapy z papieru zamiast plansz 3×3 (B-126, B-127): plan i stan w `PLAN-MAPY-PAPIER.md`, krok 7 (motywy i miejsca: 7b, B-125).

- Valle d'Aosta: alpejskie hale z fontiną, lardo z Arnad, mocetta.
- Abruzja: L'Aquila; propozycja układu niżej.
- Umbria: Perugia; Norcia, soczewica z Castelluccio, Trasimeno. Zbudowane 8 grudnia 2026, opis w §28.
- Marche: Ancona; oliwki z Ascoli, makaron z Campofilone.

## 22. Plansze stolic: Palermo (7 grudnia 2026)

Plik: `src/explainers/capitals/cities/palermo.ts`. Sycylia (`'19'`) prowadzi teraz do Palermo, a wszystkie 10 dań regionu ma przycisk „Food capital”. Decyzja: jedna plansza na całą wyspę. Katania jest działką, a nie drugim miastem. Kiedyś klik w tę działkę może otwierać osobną planszę Katanii (ten sam pomysł co dzielnice Rzymu).

**Osie.** To pierwsza plansza z obróconymi osiami: +x to północny wschód (morze), +y to południowy wschód. Widz stoi na wodzie od wschodu, a północ wypada po prawej (`north: [1, -1]`, kompas pokazuje to sam). Dzięki temu Cassaro biegnie prosto wzdłuż x, od Porta Nuova do Porta Felice, a nabrzeże jest proste jak w Genui.

**Kafel główny.** Scenografia bez opisów:
- katedra z czterema wieżami, kopułą i portykiem od strony Cassaro
- Teatro Massimo z zieloną kopułą na końcu Via Maqueda
- Quattro Canti ze ściętymi narożnikami
- Santa Caterina z kopułą z majoliki, Fontana Pretoria, San Cataldo z trzema czerwonymi kopułami, dzwonnica Martorany
- San Giovanni degli Eremiti w ogrodzie z palmami, Porta Nuova, Porta Felice
- zatoczka La Cala z łodziami

**Miejsca z opisami:**

| Miejsce | Dania |
|---|---|
| targ Ballarò (pięć rzędów straganów) | caponata |
| budka z pani câ meusa przy Cali | pani câ meusa |
| friggitoria przy Cali | arancine |
| trattoria na nabrzeżu Cali | pasta con le sarde, sarde a beccafico |
| cukiernia w klasztorze Santa Caterina | cannolo, cassata |

**Działki:**

| Działka | Położenie | Co jest | Dania |
|---|---|---|---|
| (1, 2) | południowy wschód | Katania: Etna ze śniegiem i dymem, pole bakłażanów, targ rybny, słoń z lawy, trattoria; osobny tag dla chiosco z granitą | pasta alla Norma, granita |
| (0, 0) | zachód | Trapani: baseny solne, pryzmy soli pod dachówką, wiatrak z obracanymi skrzydłami, dom ze stołem z cuscus | cuscus trapanese |
| (2, 0) | północ | Mondello: Monte Pellegrino z różowym zamkiem, turkusowa zatoka, kabiny, pawilon kąpielowy na palach, budki z ośmiornicą | (bez dania) |
| (0, 2) | południe | Modica: miasto na tarasach, kościół z kopułą na szczycie schodów, pracownia czekolady; osobny tag Ragusa: krowy za murkiem, sery ragusano na belce | (bez dań) |
| (0, 1) | południowy zachód | Marsala: baglio z dziedzińcem, piwnica i beczki na placu, winnica; osobny tag dolina Belice: gaj oliwny | (bez dań) |
| (1, 0) | północny zachód | Scopello: budynek tonnary z łukami, czarne łodzie, rzędy kotwic, faraglioni w wodzie, stół z tuńczykiem i bottargą | (bez dania) |
| (2, 2) | wschód | Wyspy Liparyjskie: Salina z białymi domami i tarasami kaparów, dymiące Stromboli, wodolot | (bez dania) |

Na działce Katanii doszedł trzeci tag, Bronte: gaj pistacji na lawie za polem bakłażanów.

Mondello, Modica, Ragusa, Bronte, Marsala, Belice, Scopello i Wyspy Liparyjskie nie mają dań w bazie (kanon 200 jest zamknięty), więc ich tagi mają sam opis i kartę faktów, bez szyldów dań. Gdyby dopisać produkty spoza kanonu (jak cytryna z Sorrento), kandydaci to: cioccolato di Modica, pistacchio di Bronte, ragusano.

Odkąd są działki w rogach (2, 0) i (0, 2), plansza w widoku podstawowym jest pomniejszona, żeby zmieścić wszystko. Kompas przestał przez to nachodzić na Katanię.

Etna stoi przy zewnętrznej krawędzi działki (duże y). Na działce (1, 2) wysokość musi zostać pod z ≈ 13 + y, bo inaczej zasłania kafel główny.

**Herb.** Złoty orzeł na czerwonym polu.

**Fakty ze źródłami** (sprawdzone 7 grudnia 2026): pani câ meusa (Italia.it), arancina/arancino (Geopop za Accademia della Crusca, jak w „Taste borders”), cukiernia Santa Caterina (Gambero Rosso, 2019), Sale Marino di Trapani IGP (rozporządzenie (UE) 1175/2012), Cioccolato di Modica IGP (rozporządzenie (UE) 2018/1529) i obróbka na zimno w 40 °C (Visit Sicily), Pistacchio Verde di Bronte DOP (rozporządzenie (UE) 21/2010), Cappero delle Isole Eolie DOP (rozporządzenie (UE) 2020/624), tonnara w Scopello (XIII wiek, ostatni połów w 1984: Italia.it), Marsala (Woodhouse 1773, DOC 1969: Italia.it, strona Cantine Florio po francusku).

**Fakty pominięte celowo:**
- skąd nazwa pasta alla Norma: historia z Nino Martoglio to tradycja, a nie udokumentowany fakt; Wikipedii nie dało się otworzyć
- Cous Cous Fest w San Vito Lo Capo (od 1998 roku według wyszukiwarki): strona Italia.it nie pokazała treści
- wiek i pochodzenie targu Ballarò: strona Visit Sicily zwraca 404
- rok otwarcia cukierni Santa Caterina: artykuł go nie podaje
- Ragusano DOP: rozporządzenie (WE) 1263/96 jest dostępne tylko jako PDF, załącznika nie dało się przeczytać
- zbiór pistacji co dwa lata: strony Visit Sicily i Italia.it zwracają 404
- Nocellara del Belice DOP (rozporządzenie (WE) 134/98 według wyszukiwarki): strony WIPO nie dało się otworzyć
- Marsala jako „pierwsze DOC we Włoszech”: źródła mówią tylko „jedno z pierwszych”

**Znane ograniczenia:**
- pałac w Katanii jest niski, a Etna ścięta od strony miasta, żeby nie zasłaniały targu
- budki z ośmiornicą w Mondello są częściowo schowane za parasolami
- jeżowce w Mondello pominięte: nie sprawdziłem, czy ich połów jest dziś dozwolony

**Następne miejsca:**
- wolny został tylko slot (2, 1), otwarte morze na północnym wschodzie (np. Cefalù albo Ustica)
- Noto albo Syrakuzy (granita migdałowa, pomidor z Pachino) zmieszczą się tylko jako dodatkowy tag na działce Modiki
- w obrocie podstawowym kopuła Teatro Massimo zasłania przedni skraj działki Scopello

## 23. Plansze stolic: Bari (7 grudnia 2026)

Plik: `src/explainers/capitals/cities/bari.ts`. Apulia (`'16'`) prowadzi teraz do Bari, a wszystkie 10 dań regionu ma przycisk „Food capital”. Plansza jest wpisana w `members.ts`, `cities/index.ts`, `plot-geo.ts`, `shields.ts` (tarcza dzielona w pionie: biel i czerwień) i `materials.ts` (materiały `ba…`).

**Osie.** Widok od morza, jak w Palermo i Genui. Osie są obrócone o 180° względem pozostałych miast: +x to północ (Adriatyk), +y to wschód, `north: [1, 0]`. Widz stoi na północnym wschodzie, na wodzie.

**Kafel główny.**
- Bari Vecchia jako półwysep: bazylika San Nicola za murem obronnym od północy, katedra z dzwonnicą, Castello Svevo od zachodu (scenografia bez tagów).
- Od południa siatka Murattiano za bulwarem z palmami; w południowo-zachodnim rogu ogród, niski, żeby nie zasłaniał Altamury.
- Od wschodu stary port: molo z łodziami, Teatro Margherita na palach; od zachodu port z promem. Latarnia morska stoi na końcu molo.
- Jedzenie stoi na wschodnim brzegu starego miasta, na zewnątrz: panificio (focaccia barese, taralli), friggitoria (panzerotti), stoły z orecchiette przed łukiem. Trattoria z tiellą i fave e cicorie stoi na lungomare przy molo.

**Działki.**
- Andria (1, 0), zachód: masseria z serowarnią, burraty na stole, krowy, Castel del Monte na wzgórzu.
- Altamura (0, 0), południowy zachód: kamienna piekarnia z piecem, bochny na deskach, łan pszenicy twardej.
- Valle d'Itria (0, 2), południowy wschód: trulli, czerwona ziemia, macelleria con fornello z pionowymi rożnami bombette.
- Lecce (1, 2), wschód: fasada z miodowego kamienia, kawiarnia z pasticciotti.

**Przybliżenia.**
- Lecce leży naprawdę na południowym wschodzie (128° od Bari), tak jak Valle d'Itria (ok. 135°), ale dalej. Slot południowo-wschodni jest jeden, więc Lecce stoi na wschodnim.
- Stoły z orecchiette wzorowane są na Strada Arco Basso, która naprawdę leży po zachodniej stronie starego miasta, przy zamku. Na planszy stoją od wschodu, żeby było je widać, a tag nazywa się „Bari Vecchia”, bez nazwy ulicy.
- Fakty w opisach pochodzą tylko z haseł it.wikipedia podanych w źródłach dań w `data/regions/16-puglia.json`.

**Znane ograniczenia:**
- bazylika i katedra są z tego samego białego kamienia co domy, więc odróżnia je głównie bryła i szary dach (zamek jest z ciemniejszego kamienia)
- działka Lecce zasłania południowo-wschodni róg Murattiano
- obejrzany tylko widok podstawowy za dnia; widoki obrócone i nocny do sprawdzenia

**Następne miejsca:**
- wolne sloty: (0, 1) na południu (np. Taranto i małże albo Gioia del Colle), (2, 0), (2, 1), (2, 2) to otwarte morze
- Matera jako osobna plansza Basilicaty (§21): leży 20 km od Altamury, więc piekarnie nie powinny się dublować

## 24. Plansze stolic: Matera (7 grudnia 2026)

Plik: `src/explainers/capitals/cities/matera.ts`. Basilicata (`'17'`) prowadzi teraz do Matery, a wszystkie 10 dań regionu ma przycisk „Food capital”. Znak stolicy na mapie stoi w Materze zamiast w Potenzy (`region-capitals.ts`). Plansza jest wpisana w `members.ts`, `cities/index.ts`, `plot-geo.ts`, `shields.ts` (błękitne pole, srebrny wół, złote M; herb z hasła it.wikipedia Matera, bez korony na rogach i dewizy) i `materials.ts` (materiały `mt…`).

**Osie.** Obrócone o 45°: +x to południowy wschód, +y to południowy zachód, `north: [-1, -1]`. Widz stoi na południu. Dzięki temu cztery działki z jedzeniem (zachód, południowy zachód, południe) leżą na przednich slotach, a puste sloty z tyłu i po prawej patrzą na Apulię, gdzie Altamura jest już na planszy Bari.

**Kafel główny** (w osiach e = x − y na wschód i s = x + y na południe):
- Piano po lewej, płasko na z = 22, kwartały niskich domów z dachówką;
- Sassi schodzą tarasami na wschód; Barisano w głębi, Caveoso z przodu, ostroga Civity z katedrą i dzwonnicą pośrodku; domy z tufu wchodzą w zbocze, w ścianach skały są otwory grot;
- Madonna de Idris na stożku skały i San Pietro Caveoso nad wąwozem (scenografia);
- po prawej wąwóz Gravina z potokiem i kładką linową, za nim niska Murgia z kozami;
- Caveoso obniża się ku przodowi, a przed tarasami z jedzeniem stoją tylko domy niższe od tarasu, żeby ich nie zasłaniały.

**Jedzenie** (na płaskich tarasach `FLATS` w Sasso Caveoso, na zewnątrz):
- piec publiczny: wylot z żarem, ława z rogalami i surowymi bochnami, stół ze stemplami rodzin, chłopiec z deską ciasta na głowie;
- vicinato: domy wokół dziedzińca, miedziany kocioł crapiaty na ogniu, długi stół;
- osteria w skale z łukowym wejściem i miskami lagane e ceci.

**Działki:**
- (0, 1) pastwiska na północnym zachodzie: dęby, krowy podolica z długimi rogami, kamienna stajnia z caciocavallo na żerdzi; cokół z = 8, bo Piano zasłania przód działki; punkt na mapie przybliżony;
- (0, 2) Picerno na zachodzie: wieś na pagórku, suszarnia lucaniki, chlewik, stół ze strascinati;
- (1, 2) Sarconi i Moliterno na południowym zachodzie: fasola na tyczkach i na płachcie, owce i kozy, stół z serami, wieża zamku;
- (2, 2) Senise i Rotonda na południu: pole czerwonych bakłażanów i wysoki dom z sertami papryki.

**Fakty** w opisach pochodzą tylko z haseł it.wikipedia podanych w źródłach tagów. Rozbieżności z opisami dań w `data/regions/17-basilicata.json` (poprawione 8 grudnia 2026: opisy przepisane według haseł ze źródeł dań, lucanica dostała drugie źródło Lucanica di Picerno, caciocavallo podolico stracił tag „Slow Food”):
- lucanica: w danych „paprika”, w haśle Lucanica di Picerno nasiona dzikiego kopru i wariant z papryczką słodką albo ostrą;
- lagane e ceci: w danych „chilli”, w haśle Cucina lucana czosnek albo por i liść laurowy;
- canestrato: koszyki z sitowia i piwnice (fondaci) są w danych, ale nie w haśle Canestrato di Moliterno;
- caciocavallo podolico: tag „Slow Food” w danych nie ma oparcia w treści hasła.

**Obejrzane:** widok podstawowy, dwa obrócone i nocny (zrzuty z playwright-core).

**Dalej:** wolne sloty (0, 0) na północy, (1, 0) na północnym wschodzie, (2, 0) na wschodzie (Murgia, Montescaglioso) i (2, 1) na południowym wschodzie (wybrzeże jońskie, Metaponto). Ser na żerdzi na pastwiskach jest mały i słabo widoczny.

## 25. Plansze stolic: Cagliari (7 grudnia 2026)

Plik: `src/explainers/capitals/cities/cagliari.ts`. Jedna plansza na całą Sardynię (`'20'`); wszystkie 10 dań regionu ma przycisk „Food capital”. Plansza jest wpisana w `members.ts`, `cities/index.ts`, `plot-geo.ts`, `shields.ts` (tarcza czwarta: srebrny krzyż na czerwieni i zamek o trzech wieżach na skale nad morzem; bez palm, trytonów i korony) i `materials.ts` (materiały `ca…`).

**Osie.** Jak w Bari: +x to północ, +y to wschód, `north: [1, 0]`. Widz stoi na północnym wschodzie, w głębi wyspy, a morze jest z tyłu. Cała reszta Sardynii leży na północ od Cagliari, więc działki z jedzeniem zajmują trzy przednie sloty. Wschód jest po lewej stronie ekranu, zachód po prawej (kompas to pokazuje).

**Kafel główny:**
- pośrodku Castello na wapiennym płaskowyżu (z = 14) z murami, katedrą z kopułą i dzwonnicą, Palazzo Regio, wieżami San Pancrazio i dell'Elefante oraz bastionem Saint Remy (scenografia);
- z tyłu Marina i port: nabrzeże z palmami, dwa mola, prom, łodzie; w zatoce pływa łódź rybacka;
- na zachodzie (prawa strona ekranu) laguna Santa Gilla z trzcinami, pomostem i flamingami, przed nią mierzeja La Playa; dalej Stampace i rzymski amfiteatr wykuty w skale;
- na wschodzie (lewa strona) Monte Urpinu z piniami, saliny Molentargius z hałdami soli i flamingami (flamingi też latają nad salinami), staw Bellarosa, plaża Poetto z parasolami i Sella del Diavolo;
- na północnym brzegu pas pszenicy Campidano.

**Jedzenie** (na zewnątrz, twarzą do widza):
- pasticceria w Villanovie, pod wschodnim murem Castello: schodkowa lada z tacami pardulas;
- trattoria obok: stoły z talerzami malloreddus, kobieta odciska kluski na koszu;
- hala targowa San Benedetto: stragany z rybami, arselle i bottargą, misa z terakoty z fregolą, stół z miskami fregoli z arselle.

**Działki:**
- (2, 0) Cabras na północnym zachodzie: laguna z łodziami (jedna pływa), wieś rybaków, bottarga na dwóch stojakach, stół solenia, skrzynki cefali;
- (2, 1) Barbagia na północy, trzy tagi: piekarnia z piecem i stosami pane carasau; Gavoi z okrągłym szałasem pasterza, półkami fiore sardo i owcami; ognisko pasterzy z prosiętami na rożnach i krzakami mirtu. Działka stoi przed północnym brzegiem kafla, więc przy tylnej krawędzi nic nie jest wyższe niż ok. 12;
- (2, 2) Ogliastra i Gallura na północnym wschodzie, dwa tagi: grządki ziemniaków i mięty, stół z culurgiones, patelnia seadas z garnkiem miodu; dalej na północ granitowe głazy, dęby korkowe, stazzo z piecem i weselny stół z zuppą gallurese.

**Fakty** w opisach pochodzą tylko z haseł it.wikipedia podanych w źródłach tagów (hasła dań oraz Cagliari, Cabras, Stagno di Cabras, Cucina sarda). Decyzje i rozbieżności:
- seadas stoją w Ogliastrze, bo hasło Seada podaje pochodzenie z gór północnej Ogliastry i Barbagii di Ollolai (Dorgali, Urzulei);
- porceddu nie ma punktu na mapie (`plot-geo.ts`): hasło wiąże je z pasterzami, nie z miejscem;
- punkt „Barbagia” stoi w Nuoro i jest przybliżony: carasau piecze się w całej Barbagii i na całej wyspie;
- laguna Santa Gilla jest tylko scenografią: według hasła Stagno di Cagliari rybołówstwo tam zanikło, więc opis nie mówi, skąd są arselle;
- fiore sardo: w danych (`20-sardegna.json`) „lightly smoked”, w haśle Fiore Sardo nie ma wędzenia; opis na planszy go nie wspomina (poprawione w danych 8 grudnia 2026);
- zuppa gallurese: w danych „fresh cheese and pecorino”, w haśle ser krowi i ewentualnie dojrzały pecorino (poprawione w danych 8 grudnia 2026);
- do sprawdzenia w źródle: barwy krzyża w herbie. Hasło Simboli di Cagliari mówi tylko „croce di San Giovanni Battista”; przyjęty srebrny krzyż na czerwieni (jak w herbie Sabaudii).

**Obejrzane:** widok podstawowy, trzy obrócone i nocny (zrzuty z playwright-core).

**Dalej:** wolne sloty (1, 0) na zachodzie (Carloforte i Sulcis: tuńczyk, cassulli; tych dań nie ma jeszcze w bazie) i (1, 2) na wschodzie. Słabe miejsca: patelnia seadas i piec chlebowy w Barbagii są małe; pasticceria jest mniejsza niż trattoria; Sella del Diavolo wygląda bardziej jak stożek niż siodło. Następna plansza z gotowym planem: Campobasso (sekcja 21).

## 26. Plansze stolic: Campobasso (7 grudnia 2026)

Plik: `src/explainers/capitals/cities/campobasso.ts`. Molise (`'14'`) prowadzi teraz do Campobasso, a wszystkie 10 dań regionu ma przycisk „Food capital”. Plansza jest wpisana w `members.ts`, `cities/index.ts`, `plot-geo.ts`, `shields.ts` (sześć srebrnych wież, trzy i trzy, na czerwieni, w głowicy złota korona; herb z sekcji „Simboli” hasła Campobasso, bo strona „Stemma di Campobasso” zwraca 404) i `materials.ts` (materiały `cb…`). Motyw: „transumanza i trufle”.

**Osie.** Obrócone o 45°: +x to północny zachód, +y to północny wschód, `north: [1, 1]`. Widz stoi na północy. Według współrzędnych z it.wikipedia zamek Monforte stoi na północny zachód od miasta: San Bartolomeo, katedra i dworzec schodzą od niego kolejno na południowy wschód. Prawie cały Molise leży na północ od Campobasso, więc działki zajmują cztery przednie sloty, a tylne zostają wolne.

**Kafel główny:**
- po prawej wzgórze z zamkiem Monforte: czworobok z gwelfowymi blankami, cztery okrągłe ścięte wieże w narożach, wysoka prostokątna wieża w środku (dziś stacja meteo, maszt na szczycie), brama od strony kościoła Santa Maria Maggiore, nad nią krzyż z różami;
- stare miasto wachlarzem na stokach od strony miasta, kamienne domy na tarasach, San Bartolomeo z okrągłą Torre Terzano; na stoku zachodnim park z drzewami i ścieżką zakosami (Via Matris);
- w głębi centrum murattiano w prostopadłej siatce: trzy bloki ogrodów z fontannami, aleja z dwoma rzędami drzew („città giardino”) i neoklasyczna katedra z kolumnami (scenografia);
- z przodu, z zachodu na wschód, tratturo: szeroki pas trawy ze stadem (stoi i idzie), pasterz z psem, kamienne słupki; za nim ściernisko.

**Jedzenie** (plac przed centrum, na zewnątrz, twarzą do widza):
- trattoria: stoły z cavatelli z żeberkami w sosie (wariant z Campobasso z hasła Cavatelli), stół z semolą i rządkami makaronu;
- cukiernia: schodkowa lada z tacami casciatelli, okrągłych i półksiężyców (tak hasło Fiadone nazywa wersję z Molise);
- sagra: długie palenisko z żarem, torcinelli na ruszcie, lada, stoły, sznury lampek.

**Działki:**
- (2, 1) północny zachód: Agnone (kamienne domy, mleczarnia, cynowany miedziany kocioł na ogniu, żerdź z parami gruszek caciocavallo, dzwon z odlewni jako scenografia) i osobny tag Capracotta (łąka Prato Gentile, owce, dwa kotły z gotującą się owcą, długi stół);
- (2, 0) zachód: San Pietro Avellana (las bukowo-dębowy, wieś w lesie, trufiarz z psem, stół z truflami) i osobny tag Conca Casale (Monte Corno, wieś w niecce, belka z trzema dużymi signore); punkt pośredni: San Pietro Avellana leży na zachód-północny zachód (ok. 57° od północy), Conca Casale prawie dokładnie na zachodzie;
- (2, 2) północ: Montenero di Bisaccia (miasteczko na wzgórzu z wieżą, żerdź z ventricinami, stół z cavatelli i ventricina, pas tratturo Magno z owcami, plaża z parasolami, Trigno i morze z przodu);
- (1, 2) północny wschód: Termoli (borgo w murach na cyplu, kościół, molo z łodziami, kocioł brodetto i kosze świeżej papryki na nabrzeżu, nieużywany trabucco) i osobny tag San Martino in Pensilis (miasteczko na wzgórzu, ceglany piec, blacha pampanelli na liściach winorośli).

**Fakty** w opisach pochodzą tylko z dosłownie przeczytanych haseł it.wikipedia podanych w źródłach tagów. Pominięte, bo były tylko w streszczeniu narzędzia: kształt Castello Svevo i katedry w Termoli, data corsa dei carri w San Martino, mleczarnie rodzinne w Agnone, Misteri w Campobasso. UNESCO bez roku (infobox hasła Transumanza podaje 2023, prawdopodobnie rozszerzenie wpisu). Pies trufiarza jest tylko na rysunku, hasło Tuber magnatum go nie wspomina.

**Rozbieżności z opisami dań w `data/regions/14-molise.json`** (poprawione 8 grudnia 2026: wszystkie dziesięć opisów przepisane według haseł ze źródeł dań):
- caciocavallo di Agnone: w danych „aged hanging in pairs”, w haśle pary wiszą po ok. 20 dniach suszenia, a dojrzewanie (3 miesiące do 2 lat) odbywa się w przewiewnym pomieszczeniu;
- pezzata: w danych „mutton… potatoes, tomatoes and herbs in a copper pot”, w haśle Capracotta tylko „pecora bollita”, bez dodatków i bez kotła;
- tartufo bianco: w danych „one of Italy's largest producers… woods of Upper Molise”, w haśle „una delle prime regioni” i miejsca Frosolone, Spinete, San Pietro Avellana;
- brodetto alla termolese: w danych garnek gliniany, pomidory, czosnek, zielona papryka i „never stirred, only shaken”; hasło Brodetto podaje tylko świeżą paprykę (dlatego garnek na planszy jest żelazny, nie gliniany);
- ventricina di Montenero: w danych pęcherz i kostki; hasło nie ma przepisu z Montenero (kostki i dojrzewanie dotyczą wersji z Vasto), nazwa pochodzi od żołądka;
- pampanella: w danych ocet, słodka papryka i piec opalany drewnem; w haśle czosnek, peperoncino i piec;
- signora di Conca Casale: „made only in one small village” tylko częściowo (strefa produkcji to gmina Conca Casale, ale tekst mówi o górach koło Venafro);
- cavatelli: „shaped with the fingers” nie ma w haśle;
- fiadone: w haśle sery także dojrzałe, wersja z Molise to casciatello z nadzieniem od serów i kiełbasy po rodzynki;
- torcinelli: „sold at village feasts” nie ma w haśle (są sagry); hasło samo sobie przeczy co do nadzienia (grasica albo wątroba i flaki).

**Obejrzane:** widok podstawowy, trzy obrócone, nocny i telefon (390 px), każde miejsce w powiększeniu; wszystkie 11 tagów widać w każdym obrocie, nic nie wychodzi poza płótno (policzone z listy voxeli).

**Dalej:** wolne tylne sloty (0, 0) na południu (Sepino i Saepinum na tratturo Pescasseroli–Candela), (0, 1) na południowym wschodzie (Gildone z sagrą torcinelli) i (1, 0) na południowym zachodzie. Słabe miejsca: centrum murattiano zajmuje ok. 40% kafla; signore (już w kształcie ula) wiszą na tle ściany domu, więc słabiej odcinają się od tła.

## 27. Plansze stolic: L'Aquila (8 grudnia 2026)

Plansza Abruzji, `src/explainers/capitals/cities/laquila.ts`, materiały z przedrostkiem `aq`. Propozycja w §21.

**Osie i położenie.** Jak w Palermo: +x to północny wschód, +y to południowy wschód, widz stoi na wschodzie (`north: [1, -1]`). Kierunki z L'Aquili policzone ze współrzędnych gmin: Campotosto −6°, Teramo 36°, Campo Imperatore 56°, Pescara 80°, Navelli 114°, Vasto 104°, Sulmona 128°. Wszystkie działki są więc w przednich slotach, tylne zostają wolne.

**Kafel główny** (położenie zabytków ze współrzędnych na it.wikipedia):
- Miasto na niskim wzgórzu w środku kotliny. W środku dzwonnica (scenografia).
- Na tarasie na skraju miasta trattoria (tag `trattoria`): stół z chitarrą i makaronem, talerze maccheroni z pallottine, gliniany tegame z pallotte cacio e ova.
- Wzdłuż tylnej krawędzi (południowy zachód) rzeka Aterno z topolami. Przy niej Fontana delle 99 cannelle: mur z białego i różowego kamienia z maskami i korytkami, plan trapezu. Scenografia, bez tagu.
- Z przodu Forte spagnolo: kwadrat z czterema lancetowatymi bastionami skierowanymi na cztery strony świata, sucha fosa, most, park. Scenografia.
- Po lewej bazylika Collemaggio z fasadą w biało-różową szachownicę i trzema rozetami. Z jej placu rusza tratturo L'Aquila–Foggia ze stadem (tag `tratturo`, bez dań). To ten sam szlak, który przechodzi przez działkę Montenero na planszy Campobasso.
- Pola uprawne w kotlinie wokół miasta.

**Działki:**
- (2, 0) północ: jezioro Campotosto (sztuczne, trzy zapory, lungolago) z zaporą od wschodu, wieś ze stołem mortadel (całe rzędami, jedna przekrojona: różowa z białą sztabką słoniny) i drewniane koryto (scifone). Mortadele leżą, bo wieszania nie ma w źródle. W przednim rogu Teramo (tag `teramo`, 36°, więc według kierunku pasowałoby do slotu północno-wschodniego, ale tam stoi Campo Imperatore, a Teramo leży za Gran Sasso na północny wschód od Campotosto). W Teramo domy między rzekami Vezzola i Tordino, katedra, stół ze scrippelle 'mbusse w rosole i timballo z warstw scrippelle.
- (2, 1) północny wschód: Campo Imperatore. Płaskowyż z owcami, Gran Sasso na zewnętrznej krawędzi, hotel, kopuły obserwatorium, kolejka linowa (wagonik jeździ), Fonte Vetica z kioskiem, dwiema fornacelle z arrosticini i stołem z chlebem.
- (2, 2) wschód: po prawej Pescara (tag `pescara`): ujście rzeki, piaszczysta plaża, cukiernia z ladą kopuł parrozzo, jedna przekrojona. Po lewej Vasto (tag `vasto`): domy na cyplu, żerdź z ventricinami; w morzu trabocco: kładka z desek prostopadle do brzegu, platforma na palach z chatką i kołowrotem, trzy antenny i sieć.
- (1, 2) południowy wschód: Navelli (tag `navelli`) na południowym stoku wzgórza z kościołem na szczycie, fioletowe pola szafranu ze zbieraczami, sito ze znamionami nad żarem. W lewym rogu Sulmona (tag `sulmona`): sklep z bukietami confetti na ladzie i miedziane misy z migdałami w cukrze. Gór Maiella i Morrone nie ma na działce (jako mała góra wyglądały źle), są tylko w tekście.

**Źródła.** Wszystkie teksty tagów z it.wikipedia czytanej dosłownie: Spaghetti alla chitarra (pod adresem Maccheroni alla chitarra), Pallotte cacio e ova, Arrosticini, Mortadella di Campotosto, Parrozzo, Zafferano dell'Aquila, Confetto di Sulmona, Ventricina, Scrippelle 'mbusse, Timballo alla teramana, Lago di Campotosto, Campo Imperatore, Trabucco (pesca), Costa dei Trabocchi, Navelli, Tratturo L'Aquila-Foggia, Teramo, Pescara, Vasto, Sulmona, L'Aquila, Fontana delle 99 cannelle, Basilica di Santa Maria di Collemaggio, Forte spagnolo, Stemma dell'Aquila. Herb: srebrne pole, czarny orzeł ze skrzydłami opuszczonymi, złota korona; bez liter P.H.S. i dewizy IMMOTA MANET.

**Rozbieżności z `data/regions/13-abruzzo.json`** (poprawione 8 grudnia 2026 według haseł ze źródeł dań):
1. `pallotte-cacio-e-ova`: JSON pisze „a meatless shepherd dish”. it.wikipedia mówi o daniu z resztek, żeby nic nie zmarnować, prawdopodobnie z okolic Chieti; o pasterzach nic.
2. `mortadella-di-campotosto`: „hung in pairs”. Strona przeszukana pod tym kątem: słów appese, a coppie, in coppia na niej nie ma.

Sprawdzone i zgodne: D'Annunzio przy parrozzo (pierwszy go spróbował i napisał madrygał), XIII wiek przy szafranie (przywiózł go z Hiszpanii dominikanin z rodziny Santucci z Navelli), nadzienie timballo (strona Timballo alla teramana: sos z pallottine i ser, zwykle mozzarella). Trzy rozety Collemaggio potwierdzone dosłownym tekstem strony.

**Co sprawdzone.** Zrzuty w czterech obrotach i w nocy, przybliżenia działek, widok strony z kliknięciem tagu Trattoria, widok na telefonie (390 px). Wszystkie 9 tagów widoczne w każdym obrocie, nic poza płótnem. `npx tsc` i `npm run check` przechodzą.

**Ruch.** Spacerowicze chodzą po wolnych pasach (sprawdzone próbkowaniem `actors(t)`: wszyscy czterej widoczni przez cały cykl), stado idzie tylko po pasie tratturo, stojące owce są na placu. Wagonik kolejki nie wjeżdża w stacje; mija tylko szczyty dwóch słupów.

**Słabe miejsca.** Chitarra stoi już na osobnym stole z dala od ściany (rama 6×4), ale w pełnym widoku nadal jest drobna. Trabocco jest gęste i mało czytelne w małej skali. Gran Sasso to kopuła z jednym grzbietem, nie prawdziwy masyw. Wzgórze miasta jest okrągłym talerzem z szarym brzegiem, tak samo jak w Campobasso.

**Równoległa sesja.** Inna sesja przez pomyłkę nadpisała na dwie minuty niezacommitowany `laquila.ts` własnym szkicem i sama przywróciła moją wersję. Sprawdziłem, że nic nie zginęło.

## 28. Plansze stolic: Perugia (8 grudnia 2026)

Plansza Umbrii, `src/explainers/capitals/cities/perugia.ts`, materiały z przedrostkiem `pg`. Pierwsza mała plansza zbudowana według `docs/ZASADY-PLANSZ.md`: dwa duże pola poza siatką 3×3 (`World.field`, `world: { pad: [130, 0], top: 150 }`), bez zmian w silniku.

**Osie i położenie.** +x to zachód, +y to północ (`north: [0, 1]`), widz stoi na północnym zachodzie. Prawie cała kuchnia Umbrii leży od Perugii na południowy wschód (kierunki ze współrzędnych gmin: Asyż 105°, Spoleto 146°, Norcia 122°, Castelluccio 115°), a `pad` dokłada miejsce tylko od strony małych x i y, więc ten kierunek musi wypaść po stronie ujemnej. Dlatego układ odwrócony względem pierwszego pomysłu (widz na południowym wschodzie): wtedy pola wypadłyby przed miastem. Trasimeno (−86°) jest na działce zachodniej.

**Kafel główny:**
- Akropol na wydłużonym wzgórzu; na szczycie wyrównany Corso Vannucci i Piazza IV Novembre.
- Na placu Fontana Maggiore (dwie wieloboczne misy, brązowa czasza) i Palazzo dei Priori z blankami i schodami wachlarzowymi, na nich gryf i lew. Scenografia.
- Cukiernia z torcolo na ladzie (tag `forno`), palenisko z trzema testi i deska z tortą al testo (tag `testo`).
- Na równinie od północnego zachodu jarmark z porchettą: cały prosiak na ladzie, plastry, kolejka, lampki (tag `porchetta`).
- Wysoka dzwonnica San Pietro na zboczu i Tybr z topolami wzdłuż wschodniej krawędzi (scenografia, umowne).

**Działki i pola:**
- (2, 1) zachód: Trasimeno z trzema wyspami, Castiglione del Lago na cyplu z Rocca del Leone na planie pięciokąta, zagony i worki fagioliny, łódź rybaków (pływa).
- (0, 1) wschód: Asyż na zboczu Monte Subasio, bazylika San Francesco, piekarnia z rocciatami.
- (0, 0) południowy wschód: Spoleto. Rocca Albornoziana (dwa dziedzińce, sześć wież), wąwóz i Ponte delle Torri (dziewięć łuków), trattoria z rożnem gołębi nad brytfanną i stołem strangozzi z czarną truflą.
- Pole Norcia (za Spoleto, dalej na południowy wschód): płaskowyż na wysokości 9 voxeli, mury dookoła miasta, bazylika San Benedetto, norcineria z gruszkowatymi szynkami, kiełbasami i truflami, stół z pasta alla norcina, poszukiwacz trufli z psem w dębach.
- Pole Castelluccio (najdalej, na wschód od Norcii): Piano Grande na 30 voxelach w łatach soczewicy, maków, chabrów i margerytek, Castelluccio na wzgórzu od zachodu, las w kształcie Italii, owce, a od wschodu masyw Vettore (62) z Cima del Redentore (61). Wysokości obu pól na jednej skali (1 voxel ≈ 35 m ponad 300 m n.p.m.).

**Źródła.** Teksty tagów tylko z it.wikipedia czytanej dosłownie: Perugia, Basilica di San Pietro (Perugia), Fontana Maggiore, Palazzo dei Priori (Perugia), Torcolo di San Costanzo, Torta al testo, Porchetta, Cucina umbra, Lago Trasimeno, Castiglione del Lago, Assisi, Rocciata, Spoleto, Ponte delle Torri, Strangozzi, Norcia, Prosciutto di Norcia, Norcino, Tuber melanosporum, Castelluccio (Norcia), Lenticchia di Castelluccio di Norcia (zalążek), Monte Vettore. Strony Palomba alla ghiotta, Fagiolina del Trasimeno, Piano Grande i Pasta alla norcina nie istnieją (404); te dania opisane z Cucina umbra. Pięciu nacięć torcolo nie ma w tekście (na stronie „senza fonte”), różowego kamienia Asyżu też nie, więc domy Asyżu są z jasnego kamienia jak w Perugii. Herb: „Di rosso, al grifone d'argento, coronato d'oro” (strona Perugia, Simboli); pozy gryfa blazon nie podaje, na tarczy jest wspięty (umowne).

**Rozbieżności z `data/regions/10-umbria.json`** (do poprawienia według źródeł dań, nie poprawiam tutaj):
1. `palomba-alla-ghiotta`: JSON pisze o dzikim gołębiu polewanym sosem z wina, oliwek, kaparów i szałwii. Cucina umbra: gołąb (piccione) z rożna, pod nim leccarda, sos z tego, co skapnie, i z podrobów; wina, oliwek, kaparów i szałwii na stronie nie ma.
2. `fagiolina-del-trasimeno`: „multicoloured”, „since Etruscan times”, „with olive oil”. Hasła nie ma; Cucina umbra i Castiglione del Lago podają tylko, że to prezydium Slow Food.
3. `lenticchie-castelluccio`: „They need no soaking” i „small, fragrant”. Hasło soczewicy to zalążek z IGP; Cucina umbra mówi tylko o duszeniu z pomidorem, zwłaszcza w Boże Narodzenie.
4. `rocciata`: „apples, nuts, raisins and cinnamon” jako skład podstawowy. Hasło Rocciata: nadzienie to orzechy, cukier, oliwa i jabłka; uva sultanina, cynamon, alchermes, kakao, suszone figi, orzeszki piniowe i marmolada to dodatki „secondo le diverse varianti”. Rozbieżność drobna: rodzynki i cynamon są wariantem, nie podstawą, a w JSON brakuje cukru i oliwy.
5. `strangozzi-al-tartufo`: „black truffle from around Norcia and Spoleto”. Hasło Strangozzi i Cucina umbra mówią o czarnej trufli z Norcii; Spoleto jako miejsca trufli tam nie ma (Spoleto to strefa pochodzenia makaronu, razem z Foligno).
6. `torta-al-testo`: dwa źródła różnią się składem: hasło Torta al testo pisze o sodzie oczyszczonej (bicarbonato), Cucina umbra o drożdżach (lievito). Na planszy jest wersja z hasła własnego.

Sprawdzone i zgodne: porchetta (hasło Porchetta: „svuotato, disossato”, sól, pieprz, czosnek, dziki koper w Umbrii; Ariccia rości sobie przepis, Umbria wywodzi ją z Norcii), strangozzi bez jajka, pasta alla norcina (penne lub tagliatelle, śmietana i kiełbasa, w starej wersji ricotta owcza), torcolo na święto San Costanzo, szynka z Norcii (gruszkowata, co najmniej 8,5 kg i 12 miesięcy), palomba jako specjalność Spoleto.

**Co sprawdzone.** Zrzuty w czterech obrotach i w nocy, przybliżenia placu i Piano Grande, widok strony z kliknięciem tagu Castelluccio, widok telefonu (390 px) z przewinięciem do kart Norcia i Castelluccio. Wszystkie 8 tagów widoczne w każdym obrocie, nic poza płótnem (skrypt liczący piksele przez `engineFor`, sprawdzony najpierw na L'Aquili i Neapolu). `npx tsc`, `npm run check` i `npm run build` przechodzą. Ruch: spacerowicze nie wchodzą w bloki ani nie wiszą w powietrzu, łódź na Trasimeno zawsze na wodzie (próbkowanie `actors` i `plotActors` przez 400 s).

**Słabe miejsca.** Silnik robi świat kwadratowy, więc dopłata 130 voxeli w x dokłada też pustą przestrzeń w y; strona przycina widok do treści, ale płótno jest duże (1432×878). W obrocie 3 Norcia chowa się za blokiem Castelluccio i jej podpis wypada na nim. W obrocie 2 podpis Castelluccio mieści się na samym dole płótna, a Vettore stoi z przodu i zasłania część równiny. Na telefonie pierwszy widok pokazuje tylko kafel główny; pola Norcii i Castelluccio widać po przewinięciu kart. Fontana Maggiore ginie między straganami placu. Dzwonnica San Pietro (70 m, najwyższa budowla Perugii według hasła bazyliki) jest na planszy niższa od proporcji. Las w kształcie Italii jest w tej skali ciemną plamą. Podpis Trasimeno na desktopie wypada pod przyciskami. Tarcza z gryfem jest mało czytelna w 10 pikselach.

