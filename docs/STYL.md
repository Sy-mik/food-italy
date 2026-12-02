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
- **Ile znaczników:** na widoku kraju zawsze 3 dania na region (wyróżnione, potem z dokładnym miejscem), rozsunięte tak, żeby ikony sąsiednich regionów się nie nakładały. Po przybliżeniu na prowincję przypada 2, potem 4, 6 i wszystkie dania, w miarę zoomu. Pełna lista jest zawsze w panelu.
- **Ikony:** viewBox 64×64, kontur `--ink` 2,5 px, zaokrąglone łączenia, 3–5 kolorów wypełnienia z 12-kolorowej palety ikon w `src/icon-palette.ts` (talerze i miski w kolorze `plate`, ciemniejszym niż środek znacznika, żeby nie znikały). Waga do 2 kB. Pilnuje tego `npm run check:icons`, a wszystkie ikony obok siebie pokazuje arkusz kontaktowy `dev/icons.html`. Ikona zajmuje 62% średnicy znacznika.
- **Chipy filtrów:** włączony ma pełne tło w kolorze kategorii i tekst `--cat-*-on`. Wyłączony jest przezroczysty, ma przekreślony tekst i krycie 55%.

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
