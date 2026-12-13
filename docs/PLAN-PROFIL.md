# Plan: profil kuchni regionu i miasta (do realizacji w Claude Code)

*Stan na 7 grudnia 2026. Repo: `food-italy`.*

## Po co

Po wybraniu regionu na mapie albo miasta (plansza stolicy) użytkownik ma od razu zobaczyć, czym ta kuchnia jest, zanim zacznie czytać listę dań: na czym się gotuje, jakie produkty są jej podstawą i na czym polega jej charakter. Dziś panel regionu i plansza miasta pokazują tylko listę dań i miejsc. Brakuje krótkiego obrazu całości.

Pomysł Szymona z 7 grudnia 2026: „po wybraniu miasta/regionu pojawia się na przykład profil smakowy: jakich produktów głównie używają i na czym polega ich kuchnia”.

## Co już mamy, a czego nie (sprawdzone 7 grudnia 2026)

**Średni sześciokąt smaku regionu niewiele mówi.** Średnia z profili `taste` dań każdego regionu różni się od średniej Włoch najwyżej o 1,2 punktu na osi, a w `docs/PLAN-ROZWOJU.md` (sekcja 9) różnica poniżej 2 punktów to szum szacunku. Najmocniejsze odchylenia z liczenia:

| Region | Odchylenie od średniej Włoch |
|---|---|
| Calabria | ostrość +1,2, tłustość −0,7 |
| Sicilia | słodycz +1,1 |
| Campania | słodycz +1,0, słoność −0,7 |
| Molise | ostrość +1,0, słodycz −1,0, umami +0,9 |
| Basilicata | tłustość −1,0 |
| Lazio | słoność +0,8, tłustość +0,8, słodycz −0,8 |
| Veneto | słodycz +0,8 |

Pozostałe regiony mieszczą się w ±0,7. Do tego dziesięć dań kanonu to za mała i za bardzo dobrana próbka, żeby z niej wnioskować o kuchni. Dlatego wspólny sześciokąt regionu nie powinien być główną częścią bloku (decyzja D3).

**Dania nie mają listy składników.** `DishSchema` w `src/schema.ts` nie ma pola ze składnikami, więc „główne produkty” nie dadzą się policzyć z dań. Trzeba je wypisać.

**Co da się wziąć z istniejących danych:**

- Tłuszcz, baza skrobiowa i ciasto na makaron per region i prowincja: `LENSES` w `src/explainers/borders/data.ts` (`fat`: masło, smalec, oliwa; `starch`: ryż, polenta, makaron; `dough`: jajko, mąka z wodą, semolina). Z tagami Source, General knowledge, Simplified i linkiem do `#explainer/borders/<zakładka>`.
- Produkty sezonowe z polem `regions` w `data/seasons/produce.json` i `cheese.json`: od 1 (Valle d’Aosta, Liguria, Molise, Sardegna i inne) do 9 (Sicilia) na region. Za mało, żeby z tego robić listę, ale wystarczy na linki z listy produktów.
- Dania kanonu w kategoriach `prodotto`, `formaggio`, `salume`, `pane`: od 0 (Sicilia) do 7 na region. Też tylko jako linki.

## Propozycja: blok „Cuisine profile”

Jeden krótki blok, ten sam w trzech miejscach. Interfejs po angielsku:

1. **Na czym się gotuje** (z danych, bez nowego tekstu): jedna linia z trzech soczewek granic smaku, na przykład „Cooks with butter · Rice and polenta before pasta · Egg pasta”. Każdy element prowadzi do `#explainer/borders/<zakładka>`. Gdy region jest mieszany (`butter+lard`), linia mówi to wprost.
2. **Podstawowe produkty** (nowy tekst): 5–8 produktów, z których ta kuchnia się bierze, na przykład dla Lombardii: masło, ryż, polenta, sery z mleka krowiego, szafran, dziczyzna i ryby jeziorne. Produkt, który ma kartę dania albo wpis sezonowy, staje się linkiem. Pozostałe są zwykłym tekstem.
3. **Na czym polega ta kuchnia** (nowy tekst): 2–3 zdania o charakterze kuchni, na przykład „kuchnia równiny i gór: długie gotowanie, nabiał, ryż zamiast makaronu, mało oliwy”. Każde zdanie ma źródło albo tag jak w granicach smaku.
4. **Opcjonalnie** (decyzja D3): jedno zdanie o odchyleniu smaku od średniej Włoch, tylko gdy różnica wynosi co najmniej 1 punkt („Hotter than the Italian average”), z dopiskiem, że liczone z dziesięciu dań kanonu.

### Gdzie się pokazuje

- **Panel regionu** (`src/panel.ts`, widok po kliknięciu regionu na mapie): blok nad listą dań, zwinięty do pierwszej linii i produktów, z rozwinięciem „About the cuisine”.
- **Plansza miasta na desktopie** (`.cp-side` w `src/explainers/capitals/index.ts`): pod `cp-side-lede`, nad „On the board”.
- **Plansza miasta na telefonie** (`.cp-cards`): przy `cp-info-lede` na końcu kart albo jako karta na samej górze listy, bez `data-tag`, żeby nie przejmowała kamery przy przewijaniu (`onCardsScroll` bierze tylko karty z `data-tag`). Po zmianie sprawdzić, że otwarcie miasta dalej centruje kafel główny.

## Decyzje do potwierdzenia przed startem

Claude Code: zanim zaczniesz krok 1, pokaż tę tabelę Szymonowi i zapytaj o każdą pozycję. Nie zgaduj.

| # | Decyzja | Propozycja | Dlaczego |
|---|---|---|---|
| D1 | Region czy miasto | Jeden profil na region. Plansza miasta pokazuje profil swojego regionu z nagłówkiem „The cuisine of <region>” | Plansze ma tylko 13 miast. Dwa teksty o tym samym podwajają pracę i źródła. Własny profil miasta (na przykład kuchnia Wenecji różna od Veneto) dopiero później, gdy będzie potrzebny |
| D2 | Źródła tekstu | Wikipedia (it, en), strony konsorcjów DOP/IGP, `disciplinari` i portale turystyczne prowadzone przez Regione | Ta sama granica jak dla napojów (portale regionalne tak, media i przewodniki nie). Dziś ta zasada obejmuje tylko „Goes well with”, więc przeniesienie jej na kuchnię to decyzja Szymona |
| D3 | Sześciokąt regionu | W v1 bez średniego sześciokąta. Co najwyżej jedno zdanie o odchyleniu ≥ 1 punkt, z zastrzeżeniem o próbce | Różnice między regionami mieszczą się w szumie (tabela wyżej). Wykres sugerowałby precyzję, której dane nie mają |
| D4 | Nazwa w interfejsie | „Cuisine profile”, nie „Taste profile” | „Taste profile” to już sześciokąt w karcie dania. Dwie rzeczy o tej samej nazwie by się myliły |
| D5 | Język danych | Teksty `en` i `pl` od początku | Tak jak dania (`description.en`, `description.pl`) i Places (D3 w `PLAN-MIEJSCA.md`) |
| D6 | Pilot | Lombardia (plansza Milano) i Puglia (plansza Bari): północ masła i ryżu kontra południe oliwy i semoliny | Dwa skrajne przypadki od razu pokażą, czy blok odróżnia regiony |

## Podjęte decyzje (7 grudnia 2026)

Szymon przyjął z bloku tylko punkty 2 i 3: podstawowe produkty i 2–3 zdania o kuchni. Linia „na czym się gotuje” (punkt 1) i zdanie o smaku (punkt 4) odpadają, więc nie ma też kroku 4.

| # | Decyzja |
|---|---|
| D1 | Jeden profil na region. Plansza miasta pokazuje profil swojego regionu |
| D2 | Źródła: Wikipedia (it, en), konsorcja DOP/IGP i `disciplinari`, portale turystyczne prowadzone przez Regione. Media i przewodniki nie |
| D3 | Bez sześciokąta regionu i bez zdania o odchyleniu smaku (wynika z wyboru punktów 2 i 3) |
| D4 | Nazwa „Cuisine profile” (propozycja przyjęta domyślnie, Szymon może zmienić przy pilocie) |
| D5 | Teksty `en` i `pl` od początku (propozycja przyjęta domyślnie) |
| D6 | Pilot: Lombardia (Milano) i Puglia (Bari) |

## Zasady pracy

Te same co w `docs/PLAN-UX.md` i `docs/PLAN-MIEJSCA.md`:

- Jeden krok to jeden commit. Kroki po kolei.
- Po każdym kroku `npm run build` (zawiera `check`, `check:wines`, `check:icons`, `tsc`).
- Przy krokach z interfejsem zrzuty przez `node docs/ux-handoff/shoot.mjs` (desktop 1440×900, telefon 390×844).
- UI i treści po angielsku (plus `pl` w danych), komentarze w kodzie i dokumentacja po polsku.
- Niczego nie zmyślamy. Każdy produkt i każde zdanie o kuchni ma źródło albo tag General knowledge lub Simplified.
- Po każdym kroku zatrzymaj się i pokaż wynik.

## Model danych

Nowy plik na region w `data/cuisine/<kod>.json`, na przykład `data/cuisine/03.json`:

```json
{
  "region": "03",
  "staples": [
    { "name": { "en": "Butter", "pl": "Masło" }, "link": null, "tag": "src", "source": "https://..." },
    { "name": { "en": "Carnaroli and Vialone rice", "pl": "Ryż carnaroli i vialone" }, "link": "dish:risotto-alla-milanese", "tag": "src", "source": "https://..." }
  ],
  "summary": [
    { "en": "…", "pl": "…", "tag": "gen" },
    { "en": "…", "pl": "…", "tag": "src", "source": "https://..." }
  ],
  "verifiedAt": "2026-12-08"
}
```

- `link`: `dish:<id>` albo `season:<id>` albo `null`. Walidator sprawdza, że cel istnieje.
- `tag`: `src` | `gen` | `simp` | `unchk`, te same znaczenia co `TAGTXT` w `src/explainers/borders/data.ts`. Przy `src` pole `source` jest wymagane.
- Schemat Zod w `src/schema.ts`, ładowanie w `src/data.ts`, sprawdzanie w `npm run check`. Brak pliku dla regionu to ostrzeżenie, nie błąd, dopóki nie ma wszystkich 20.

## Krok 0. Decyzje i dokument

Szymon odpowiada na D1–D6, wynik trafia do sekcji „Podjęte decyzje” w tym pliku. Jedna linia z linkiem do tego planu w `docs/PLAN-ROZWOJU.md`.

## Krok 1. Schemat i walidator

Schemat i walidacja `data/cuisine/` (linki `dish:`/`season:` muszą istnieć, `src` wymaga `source`). Bez interfejsu. Linia z `LENSES` odpadła (decyzje z 7 grudnia).

## Krok 2. Pilot: Lombardia i Puglia

Dwa pliki z produktami i 2–3 zdaniami, każde ze źródłem. Blok w panelu regionu i na planszy miasta (desktop i telefon). Zrzuty przed i po. Tu zatrzymujemy się na ocenę Szymona: czy blok jest za długi, czy produkty są właściwe, czy forma działa na telefonie.

**Stan (7 grudnia 2026):** pilot zrobiony. `data/cuisine/03-lombardia.json` (8 produktów) i `16-puglia.json` (7 produktów), po 3 zdania, wszystko z it.wikipedii („Cucina lombarda”, „Cucina pugliese”). Blok w `src/cuisine.ts` i `src/cuisine.css`: w panelu regionu pod postępem, na planszy miasta na desktopie nad „On the board”, na telefonie na górze kart. Przewijanie przez blok trzyma w oknie całe miasto. Uwaga do źródeł Apulii: hasło nie ma zdania o oliwie ani chlebie, wymienia tylko oliwy DOP i chleby DOP. Przy paczkach warto dołożyć źródło z konsorcjum albo portalu Regione. Czeka na ocenę Szymona.

## Krok 3. Paczki po makroregionach

Po akceptacji pilota cztery paczki jak przy profilach smaku: północ (pozostałe 6), centrum (4), południe (5), wyspy (2). Szkice w `data/cuisine/`, każdy z uzasadnieniem i źródłami, przegląd paczki przed commitem. Po ostatniej paczce brak pliku dla regionu staje się błędem w `npm run check`.

**Stan (13 grudnia 2026):** wszystkie cztery paczki zrobione, profil ma każdy z 20 regionów. Pilot przyjęty bez zmian (nazwa „Cuisine profile”, pole `pl`). Północ i centrum: commity `c537619` i `57f422c`. Południe (Abruzzo, Molise, Campania, Basilicata, Calabria) i wyspy (Sicilia, Sardegna): B-012, 7–8 produktów i 3 zdania na region, wszystko z it.wikipedii („Cucina abruzzese”, „molisana”, „campana”, „napoletana”, „lucana”, „calabrese”, „siciliana”, „sarda”). Hasło o Molise jest krótkie i mówi tylko o produktach i kilku daniach, więc zdania o tym regionie opisują produkty, a nie charakter kuchni. `npm run check` zgłasza brak pliku dla regionu jako błąd.

## Poza zakresem

- Osobne profile miast (patrz D1).
- Profile prowincji i gmin.
- Profil w zakładce Drinks (wina mają własne sześciokąty, `docs/PLAN-WINA.md`).
- Pole składników w `DishSchema`. Byłoby przydatne, ale to osobny, duży projekt na 200 dań.
