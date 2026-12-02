# Mapa smaków Włoch: plan rozwoju

2 grudnia 2026 · Szymon

> Ten plik to główna wersja planu, rozwijana razem z kodem. Powstał z dokumentu [Mapa smaków Włoch: plan rozwoju](https://claude.ai/artifact/HsXVVWHQwSZm9W95qhjRaJ), który nie jest już aktualizowany.

## W skrócie

**Rekomendacja:** nie wybierać między mapą a gamifikacją. Gamifikacja „spróbuj je wszystkie” to warstwa na mapie, a nie osobny produkt, bo lista do odhaczania to dokładnie ta sama baza dań. Proponowana kolejność: (1) wyszukiwarka, linki w URL i „kanon” ok. 10 dań na region, (2) tani MVP gry bez backendu, (3) pilotaż miejsc „gdzie zjeść” na kilkunastu ikonicznych daniach, (4) pilotaż ilustracji w wysokiej jakości. Szczegółowe ilustracje warto robić dwutorowo: proste znaczniki SVG na mapie i bogate ilustracje w karcie dania.

Na końcu dokumentu jest lista decyzji do podjęcia.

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
3. **Redesign strony:** nagłówek i filtry, panel i karta dania, kontrolki, wygląd mapy (kadrowanie, ląd, morze, etykiety, gęsta północ), wersja mobilna (np. panel jako wysuwany arkusz). Przy okazji interfejs przechodzi na angielski.
4. **Znaczniki:** poprawa 15 obecnych i około 20 nowych dla dań ikonicznych.
5. **Pilotaż ilustracji:** te same 3–5 dań w stylu płaskim i półrealistycznym obok siebie, potem wybór stylu.
