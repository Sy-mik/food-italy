# Makiety regionów i sceny na mapie

> **Zamknięty 13 grudnia 2026** (zastąpiony przez `PLAN-MAPY-PAPIER.md`). Od b2c240c (11 grudnia 2026) Sardynia otwiera się domyślnie jako mapa z papieru 2D; makieta 3D opisana niżej działała pod `?island3d`; kod i sceny (`regions/sardegna.ts`, `regions/scenes/`) usunięto w B-108 (D-040), opis zostaje jako historia.

## Archiwum usuniętego kodu (B-107–B-109)

Kod nie jest trzymany w repo. Ostatnia wersja jest w historii gita, w commicie `25d2151` (ostatni `main` przed usunięciem).

Usunięte ścieżki (w `src/explainers/capitals/regions/`):

- `sicilia.ts`, `sardegna.ts`, `old-plots.ts`
- `data/sicilia2.relief.json`
- `scenes/` (7 plików: `barbagia`, `cabras`, `cagliari`, `gallura`, `gavoi`, `kit`, `ogliastra`)
- `scenes-sicilia/` (4 pliki: `base`, `catania`, `modica`, `palermo`)

Podgląd i przywrócenie:

```
git show 25d2151:src/explainers/capitals/regions/sicilia.ts
git checkout 25d2151 -- src/explainers/capitals/regions/sicilia.ts
```

Przywrócony kod może się nie kompilować z nowszym `engine.ts`.

W tym samym commicie są też usunięte flagi B-107 (`?oldfx`, `?nofx`, `?nograin`, `?noscale`, `?svghide`) i warianty paska B-109 (`?phone=cards|bare|strip`) w `regions/flat/index.ts`, `capitals/index.ts` i `phone-strip.ts`.


Zasady i wnioski z pilotażu Sardynii (8–9 grudnia 2026). Kod jest na `main` od commitu 25c0fec „Region maps”. Ta sama metoda jest w próbie dla Sycylii; jej stan opisuje `PLAN-MODEL-OSM.md`.

## Decyzje Szymona

- **Cały region zamiast planszy 3×3.** Miejsca stoją na uproszczonym modelu całej wyspy, a nie na działkach zawieszonych w powietrzu.
- **Makieta jest domyślna dla Sardynii.** Plansza Cagliari otwiera wyspę z każdego wejścia (mapa, lista, wyszukiwarka, telefon).
  - Dawną planszę 3×3 pokazuje adres z `?board3x3`.
  - Inne regiony są dostępne tylko próbnie, pod `?region`; tak działa Sycylia na planszy Palermo.
- **Zbliżenie na mapie, nie w okienku.** Kliknięcie miejsca przybliża kamerę na wyspie i kładzie w tym miejscu szczegółową scenę.
  - Pierwsza wersja otwierała scenę na środku ekranu. Zasłaniała mapę i nie dawała poczucia, gdzie miejsce leży.
- **Scena ma tę samą orientację co mapa.** Woda leży po tej stronie, po której jest na wyspie:
  - w Cabras laguna jest na zachodzie;
  - w Ogliastrze morze jest na wschodzie;
  - w Cagliari zatoka jest na południu.

  Pierwsza wersja Cabras miała lagunę u góry i to było pierwsze, co Szymon poprawił.

## Jak to działa

| Co | Gdzie |
| --- | --- |
| Rzeźba wyspy z kafli wysokości | `scripts/build-region-relief.mjs` (`npm run region:relief`) → `regions/data/*.relief.json` |
| Model wyspy z winietami miejsc | `regions/sardegna.ts`; tagi miejsc wzięte z planszy CAGLIARI |
| Które miasta mają makietę domyślnie | `REGION_CITIES` w `capitals/index.ts` |
| Sceny miejsc | `regions/scenes/*.ts`; wspólne części (teren, dom, postać, drzewa, owce, murki) w `kit.ts` |
| Która scena należy do którego miejsca | `SCENE_DEFS` i `SCENE_OF` w `regions/index.ts`; jedna scena może obsługiwać kilka miejsc |
| Scena położona na mapie | `.cp-inset` w `capitals/index.ts`: przezroczysta plansza (`opts.clear`, `noLabel`), pozycja liczona w każdej klatce |

Szczegóły działania sceny na mapie:

- **Skala:** jeden voxel sceny to pół voxela mapy.
- **Wyrównanie:** środek obrysu miejsc sceny na wyspie pokrywa się ze środkiem tych samych miejsc w scenie.
- **Wygląd:** brzegi sceny wygasają miękką elipsą. Scena obraca się razem z wyspą i ma wersję nocną.
- **Sceny wspólne:**
  - Gavoi ma jedną scenę z ogniskiem pasterzy.
  - Hala targowa, trattoria i pasticceria w Cagliari mają jedną wspólną scenę.

  Kliknięcie drugiego miejsca z tej samej sceny tylko przesuwa kamerę, bez budowania sceny od nowa.

Sceny Sardynii: Cabras, Barbagia (carasau), Gavoi z ogniskiem pasterzy, Ogliastra, Gallura i Cagliari.

## Wnioski

- **Scena wciąż wygląda jak wklejony płat.** Kształt rombu widać, zwłaszcza tam, gdzie scena ma własne wzgórza. Trochę pomaga:
  - te same rodzaje terenu dookoła sceny co na mapie;
  - cienkie boki (ląd tylko do −1);
  - skala pół voxela;
  - miękka maska.
- **Lepsza droga przyszła z próby Sycylii.** Tam linię brzegu i wysokości sceny bierze się wprost z modelu wyspy (`scenes-sicilia/base.ts`, `islandPatch`).
  - Rzeźba sceny to 2 × (wysokość wyspy − stała). Scenę wyrównuje się po środku, więc wystarczy, że zgadza się nachylenie.
  - Warto przenieść to na sceny Sardynii, zanim powstaną kolejne regiony.
- **Kolor wody:** woda w scenie Cagliari jest jaśniejsza niż morze na mapie. Kolor wody trzeba ujednolicić.
- **Telefon:**
  - karty miejsc przybliżają tylko kamerę, bez sceny na mapie;
  - podpis źródeł wysokości stoi nad planszą.
- **Detal:** flamingi w Cabras wyglądają jak różowe słupki.
- **Praca bez Szymona:** sceny powstały, gdy Szymon był od komputera. Zrobienie wszystkich miejsc regionu naraz zadziałało, ale wygląd ocenia się dopiero w przeglądarce, po kolei w każdym miejscu.

## Kontrola przed oddaniem

- każde miejsce regionu: przybliżenie i scena we właściwym miejscu, woda po właściwej stronie;
- obrót i tryb nocny przy otwartej scenie;
- przejście między miejscami jednej sceny (bez przebudowy);
- `?board3x3` (dawna plansza) i `?region` (próbne makiety);
- telefon;
- konsola bez błędów, `npm run build`.
