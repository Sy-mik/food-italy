# Zarabianie: linki partnerskie GetYourGuide i darowizny (B-082)

*15 grudnia 2026. Pozycja B-082 z backlogu produktu (decyzja D-025). Ustawienia i to, gdzie pojawiają się elementy: `README.md`, sekcja „Linki partnerskie i darowizny”.*

## Co jest na stronie

- **Link partnerski GetYourGuide:** jeden pod listą lokali „Where to eat it” w karcie dania i pod „Where to eat” w karcie miejsca warstwy Places. Prowadzi do wyszukiwania wycieczek kulinarnych (`q=<miasto albo region> Italy food tour`, nazwa po angielsku, np. `Rome Italy food tour`; `CITY_EN` w `src/strings.ts`, B-090; „Italy” od B-132, bo Syracuse, Rome czy Florence to też miasta w USA) z `partner_id`. Ma `rel="sponsored noopener"` i oznaczenie „Affiliate link · we may earn a commission” przy samym linku. Stopka panelu startowego wyjaśnia, co to znaczy.
- **Przycisk darowizn:** jeden, w panelu startowym nad stopką, z dopiskiem „Voluntary donation”.
- Lokale są dziś w 5 regionach: Liguria, Emilia-Romagna, Lazio, Campania i Sicilia (`data/places/`). Link pojawia się tylko tam, gdzie jest lista lokali, więc nowy region z lokalami dostanie go sam.
- Bez skryptów i widżetów partnera, bez pikseli śledzących i bez analityki.

## Do zrobienia przez właściciela

1. Założyć konto partnerskie (raport projektu: program działa przez Awin, prowizja 7%, ciasteczko 30 dni) i wpisać identyfikator w `src/monetize.ts`.
2. **Sprawdzić format linku w panelu partnera.** Kod buduje adres `https://www.getyourguide.com/s/?q=…&partner_id=…`. Jeśli program przez Awin wymaga innego linku (np. przekierowania Awin), trzeba zmienić tylko funkcję `gygHref` w `src/monetize.ts`. Nie sprawdzaliśmy, czy kliknięcia z takiego linku się liczą.
3. Wpisać adres strony darowizn, jeśli ma być przycisk.

## Próg: zostawić czy usunąć

Liczymy dopiero od **1 000 sesji** od włączenia linków.

| Kliknięcia w linki partnerskie / sesje | Decyzja |
| --- | --- |
| ≥ 2% | zostawić |
| < 0,5% | usunąć |
| 0,5–2% | do decyzji właściciela (raport tego nie rozstrzyga) |

**Skąd liczby:**

- **Kliknięcia:** panel partnera (Awin albo GetYourGuide) pokazuje kliknięcia w linki z danym identyfikatorem.
- **Sesje:** strona nie ma analityki i B-082 jej nie dodaje. Źródło ustala właściciel (np. statystyki hostingu, jeśli są, albo osobna decyzja o lekkiej analityce).

**Usunięcie:** wyczyścić `gygPartnerId` w `src/monetize.ts`. Link, oznaczenie i notka w stopce znikają, a strona wygląda jak przed B-082. Kod można zostawić albo usunąć osobnym PR. Przycisk darowizn wyłącza się tak samo, polem `donateUrl`.
