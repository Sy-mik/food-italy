# Moduł Seasons: stan, decyzje i wnioski

*6 grudnia 2026. Strona `/seasons/` obok Food i Drinks. Pełny plan (po angielsku, kroki S0–S8) leży w pliku `docs/Flavours of Italy — Seasons module plan.md`. Ten plik zbiera to, co z planu wyszło w praktyce: stan kroków, decyzje z uzasadnieniem i sprawy otwarte. Dopisuj „Stan” pod krokiem, tak jak w `PLAN-UX.md`.*

## Stan kroków

| Krok | Co | Stan |
| --- | --- | --- |
| S0 | Źródło przy każdym produkcie, poprawki miesięcy | zrobione |
| S1 | Produkty w `data/seasons/produce.json` ze schematem | zrobione |
| S2 | Strona `/seasons/`: widok miesiąca, kalendarz, karta produktu | zrobione |
| S3 | Profile smaku produktów (szkice → `npm run taste:apply`) | zrobione |
| S4 | Warianty sezonowe i widok porównania | zrobione (4 produkty); sery: daty zamiast wariantów (5 wpisów, 4 sery) |
| S5 | Wartości odżywcze i odznaki UE | zrobione (20 produktów, 5 serów, 6 wędlin; sól z sodu; paski kalorii i tłuszczu; 2 notatki sezonowe) |
| S6 | Smak win i pary „Drink this month” | zrobione: „Drink this month” z par i wąskich grup `goesWith` (profile smaku win robi sesja Drinks) |
| S7 | Wejścia do modułu z reszty strony | zrobione, poza linijką w karcie wina (czeka na S6) |
| S8 | `seasonSlide()` i seria story na grudzień | zrobione (`npm run export december`) |

Produktów jest 29 (plan podawał 28): 27 z planu i 2 sycylijskie dodane 7 grudnia 2026.

## Decyzje i wnioski

### Źródła sezonów (S0)
- Każdy miesiąc musi stać na stronie źródła. Przy weryfikacji zmieniłem miesiące m.in. szparagów, miecznika, pistacji, kasztanów, bergamotki, karczocha, bakłażana i borowików, a część źródeł podmieniłem, bo nie podawały miesięcy wprost.
- `regions` w `produce.json` to moje przypisanie na podstawie pola `place`, nie dane ze źródła.

### Smak (S3)
- Trufle i szafran mają sam opis aromatu zamiast profilu (domyślny wariant planu). Bergamotka ma i profil, i aromat, bo jej smak jest wyraźny.
- Gdy produkt ma już danie z profilem (np. radicchio, San Marzano), wartości są przepisane 1:1 (`sameAs`), żeby karta produktu i karta dania się nie różniły.

### Warianty sezonowe (S4)
- Cztery warianty ze źródłem: Moro w grudniu vs Tarocco w szczycie (progi cukier/kwas z dyscyplinarza IGP), radicchio precoce vs tardivo (bielenie w wodzie łagodzi goryczkę), cavolo nero przed i po przymrozku, świeża oliwa vs ta sama wiosną (polifenole spadają).
- Wszystkie różnią się o 1 punkt na osi, więc strona pisze „Close profiles”. To zgodne z regułą planu (liczą się różnice od 2 punktów) i nie zawyżam szacunków, żeby różnica „wyszła”.
- Pominięte: San Marzano (nie znalazłem pomiaru pomidora zimowego ze szklarni vs letniego, tylko ogólne twierdzenia) i sery z mleka letniego vs zimowego (potrzebne osobne źródła).

### Sery (S4, druga część, 7 grudnia 2026)
- **Żaden ser nie dostał drugiego profilu smaku.** Źródła opisują różnicę lata i zimy kolorem, konsystencją i aromatem, a tych osi sześciokąt nie ma. Fontina ma już `rich` 5. Wymyślanie zmian na osiach łamie regułę „nic zmyślonego”.
- Zamiast tego `data/seasons/cheese.json` (schemat `CheeseSeasonSchema`): kiedy ser się **robi**, **zakłada do dołów** albo **otwiera**. To nie są miesiące jedzenia, bo ser najpierw dojrzewa; strona pisze to pod sekcją „Cheese” w widoku miesiąca.
- Odstępstwo od planu: dane leżą w osobnym pliku zamiast pola `season` w `Dish`, żeby nie ruszać `data/regions`, które edytują inne sesje.
- Wpisy:
  - **Fontina Alpeggio**, czerwiec–wrzesień. Disciplinare (luty 2026): wzmianka „Alpeggio” tylko dla mleka z letnich pastwisk, zielona placka kazeinowa, dojrzewanie min. 80 dni (strona liczy z tego „od sierpnia”, jako wyliczenie). Konsorcjum opisuje różnicę: ciemniejsza skórka, intensywnie żółte ciasto, miękkie i topliwe, wobec jasnej, słodkiej Fontiny z całego roku. To jedyny ser z opisaną różnicą, pokazaną tekstem („Compare”).
  - **Castelmagno di Alpeggio**, maj–październik (disciplinare z MASAF, art. 2 i 5, odczyt 7 grudnia 2026): zwierzęta na alpejskim pastwisku od początku maja do końca października, co najmniej 90% lokalnej flory, cała produkcja na alpeggio powyżej 1000 m, dojrzewanie min. 60 dni. Wcześniej było czerwiec–wrzesień i 1500 m z it.wikipedia: to zasady prezydium Slow Food, nie DOP, więc je zastąpiłem.
  - **Formaggio di fossa**: według disciplinare (MASAF, wersja z października 2024) dwa okresy zakładania dołów, wiosenny 1 marca – 20 czerwca i letni 21 czerwca – 21 września, ser zamknięty 80–100 dni, po letnim okresie co najmniej trzy miesiące przerwy. Wiersz „into the pits” to więc marzec–wrzesień (bez „traditionally”). Otwarcie zostaje w listopadzie z „traditionally” (dzień św. Katarzyny i targi w Sogliano, it.wikipedia); tekst dodaje, że ser z letniego okresu wychodzi między wrześniem a końcem grudnia (wyliczenie z 80–100 dni).
  - **Pecorino Romano**: robiony od października do lipca (disciplinare, MASAF).
- **Bez wpisu, bo źródło nic nie mówi o porach roku** albo mówi tylko historycznie: Parmigiano Reggiano (badania z PubMed nieprzeczytane, strony za cookie wall), Gorgonzola, Asiago (malga latem tylko w artykule bez przypisów; „Prodotto della Montagna” to wysokość, nie pora roku), Montasio, Puzzone di Moena (konsorcjum sprzedaje wersję „di malga”, ale bez opisu), Fromadzo (letnie pastwisko i zimowe siano, bez miesięcy i bez różnicy w serze), Pecorino Toscano (dawne „marzolino”), Canestrato di Moliterno (dawna transhumancja), Fiore Sardo, Casciotta, oba caciocavallo, mozzarella i burrata.
- Pecorino Romano z bobem 1 maja zostaje przy produkcie „fave”, bez osobnego wpisu.

### Wartości odżywcze: CREA zamiast BDA (S5)
- **BDA (IEO)** pozwala na użycie niekomercyjne z cytatem, ale **każde użycie komercyjne wymaga pisemnej zgody**, a plik Excel jest za darowiznę tylko do celów osobistych i badawczych. Plan przewiduje posty z partnerami i sponsorami, więc to ryzyko. ([warunki](https://bda.ieo.it/?page_id=146), [prawa](https://bda.ieo.it/?page_id=148))
- **CREA, Tabelle di composizione degli alimenti, aktualizacja 2019** pozwala używać danych „w różnych celach (naukowych, edukacyjnych, komercyjnych…)” pod warunkiem podania źródła. BDA i tak opiera się głównie na CREA. ([strona tabel](https://www.alimentinutrizione.it/sezioni/tabelle-nutrizionali))
- Szymon zatwierdził CREA 6 grudnia 2026. To nie jest porada prawna: przy sponsoringu warto i tak napisać krótko do CREA.
- Cytat wymagany przez CREA (w karcie i w `data/nutrition.json`): *Tabelle di composizione degli alimenti, Aggiornamento 2019, a cura di L. Marletta e E. Camilli, CREA Centro di ricerca Alimenti e Nutrizione*, z adresami crea.gov.it/alimenti-e-nutrizione i alimentinutrizione.it.

### Dopasowanie produktów do CREA
- Dane pobiera `node scripts/fetch-crea.mjs` (parser stron pozycji). Brak składnika na stronie = brak pola, nigdy 0; „tr” (ślad) = 0.
- 18 z 27 produktów ma wartości. 14 to dopasowania dokładne (m.in. Radicchio di Treviso IGP tardivo, Carciofo Romanesco IGP, San Marzano, Pistacchio di Bronte DOP, *Tuber melanosporum*), 4 ogólne: oliwa nowa → oliwa extra vergine, czereśnie z Vignoli → czereśnie, cebula z Tropei → cebula, opuncja z Etny → opuncja. Karta to podpisuje.
- **Bez wartości i bez zamiennika**: trufla biała, szafran, winobranie, cavolo nero, puntarelle, miecznik, moeche, bergamotka oraz szparag biały (CREA ma „szparagi uprawne” bez rozróżnienia białe/zielone, a zielone mają inne witaminy). Nie podstawiamy podobnej żywności, np. kapusty włoskiej za cavolo nero.

### Sery i wędliny w CREA (S5, 7 grudnia 2026)
- Te same tabele i ten sam skrypt (`node scripts/fetch-crea.mjs`), klucz `dish:<id>` w `data/nutrition.json`; `npm run check` pilnuje, żeby wskazywał ser albo wędlinę z `data/regions`.
- **Tylko dopasowania dokładne**, bo skład serów mocno zależy od dojrzewania: Fontina, Gorgonzola, Mozzarella di bufala campana DOP, Parmigiano Reggiano DOP, Pecorino romano; Bresaola della Valtellina IGP, Mortadella Bologna IGP, Prosciutto di Parma DOP, Prosciutto di San Daniele DOP, Speck Alto Adige IGP, Soppressata di Calabria.
- **Bez wartości:** Pecorino Toscano i Fiore Sardo (CREA ma tylko ogólne „pecorino”), trzy caciocavallo (ogólne „caciocavallo”, bez rodzaju), lardo di Colonnata i di Arnad (pozycja 191010 to smalec do smarowania, a nie dojrzewający lardo) oraz sery i wędliny, których CREA nie ma wcale. Zasada jak przy szparagu białym.
- **Sól:** sód z CREA × 2,5 (1169/2011, załącznik I), z % wartości referencyjnej 6 g. Bez odznak. Pokazujemy ją też przy produktach, żeby odznaka „High in calcium” przy serze nie stała bez soli obok.
- **Tłuszcze nasycone w gramach pominięte:** CREA podaje je jako % kwasów tłuszczowych, nie w gramach, a przeliczenie wymagałoby współczynnika, którego tabela nie daje. Procenty pokazujemy w pasku „What the fat is made of” (niżej).
- Tabela jest wspólna (`src/seasons/nutrition-html.ts`): karta produktu na `/seasons/` i karta sera lub wędliny na mapie dań, wczytywana osobnym kawałkiem przez `import()`. Ser bez pozycji w CREA nie ma sekcji wcale.
- **Odznaki białka przy serach i wędlinach są widoczne** (decyzja Szymona, 7 grudnia 2026). Argument z niskich kalorii (radicchio) tu nie działa: wszystkie 11 pozycji ma „High protein”, od mortadeli (22% energii z białka) po bresaolę (87%). Przy produktach sezonowych odznaka białka zostaje ukryta (`shownBadges(n, protein)` w `nutrition-html.ts`, włączona tylko w `dishNutritionHtml`).

### Skąd pochodzą kalorie (S5, 7 grudnia 2026)
- Zamiast rombu (cztery osie w różnych jednostkach, łatwy do pomylenia z sześciokątem smaku) jeden pasek: białko, tłuszcz i węglowodany w % energii. Szymon wybrał go 7 grudnia 2026.
- `energySplit`/`energyBar` w `nutrition-html.ts`. Współczynniki są te same, z których CREA liczy energię: białko 4, tłuszcz 9, węglowodany przyswajalne 3,75, błonnik 2 kcal/g. Suma zgadza się z kcal w tabeli dla wszystkich 31 pozycji. Błonnik jest doliczony do węglowodanów.
- Udział białka w pasku to ten sam podział, z którego liczy się odznaka „protein”, więc pasek ją tłumaczy (bresaola 87%, mortadela 22%). Zaokrąglenie metodą największej reszty, żeby trzy liczby dawały razem 100. `npm run check` sprawdza sumę, zgodność z odznaką i bresaolę policzoną ręcznie (87/12/1).
- Pasek jest na karcie produktu, na karcie sera lub wędliny i w porównaniu dwóch produktów (dwa paski). Kolory z kategorii dań (ser, primo, antipasto); kolor zawsze z podpisem i liczbą.

### Z czego jest tłuszcz (S5, 7 grudnia 2026)
- Drugi pasek pod paskiem kalorii, na prośbę Szymona: nasycone, jednonienasycone i wielonienasycone kwasy tłuszczowe w % wszystkich kwasów tłuszczowych, tak jak podaje CREA (pole `fattyAcids` w `data/nutrition.json`, `fatSplit`/`fatBar` w `nutrition-html.ts`). Bez przeliczania na gramy.
- Suma poniżej 100 to kwasy niezidentyfikowane, pokazane jako „Other” (np. wędliny ok. 10%). Suma powyżej 100 (oliwa 100,6, Fontina 100,8, Parmigiano 100,1) jest skalowana do 100.
- Tylko gdy 100 g ma co najmniej 3 g tłuszczu (próg „low fat” z 1924/2006): przy mniejszej ilości podział nic nie mówi o jedzeniu. Dlatego bresaola (2 g) go nie ma.
- 9 pozycji ma pasek: oliwa, pistacja, Fontina, Gorgonzola, Parmigiano, mortadela, oba prosciutto, speck. Mozzarella, Pecorino Romano, soppressata i warzywa nie mają w CREA kwasów tłuszczowych.
- Kolory: trzy odcienie złota z odcinka „Fat”, żeby pasek czytał się jak jego powiększenie i żeby złoto nie znaczyło dwóch różnych rzeczy.
- **Odznaki tłuszczu (7 grudnia 2026, decyzja Szymona):** „High monounsaturated fat” i „High unsaturated fat” z 1924/2006 (co najmniej 45% / 70% kwasów z danej grupy i ponad 20% energii z niej) plus zdanie z 432/2012 „Replacing saturated fats with unsaturated fats…”, którego warunkiem jest odznaka „High unsaturated fat”. Brzmienie sprawdzone w kopii rozporządzeń na legislation.gov.uk, bo EUR-Lex blokuje skrypty.
  - Gramy grupy kwasów liczone ostrożnie: tłuszcz × 0,8 × udział (kwasy tłuszczowe to zwykle 83–96% tłuszczu). Oliwa wychodzi na 62% energii z jednonienasyconych, pistacja na 41%, czyli daleko od progu.
  - Pokazujemy je przy produktach sezonowych (oliwa, pistacja), a przy serach i wędlinach nie. Mortadela (46%) i prosciutto di Parma (45,3%) przechodzą „High monounsaturated fat”, San Daniele (44%) już nie, a przy wędlinie taka odznaka czyta się jak zachęta. Skład tłuszczu i tak pokazuje pasek. Zdanie o tłuszczach i tak nie przysługuje wędlinom: mają poniżej 70% kwasów nienasyconych.
  - Na slajdzie story zostaje tylko „High unsaturated fat” (obejmuje „monounsaturated”), żeby wiersz się zmieścił.

### Zdania o zdrowiu (S5, 7 grudnia 2026)
- Po jednym zdaniu na składnik, **dosłownie** z załącznika rozporządzenia 432/2012 (EUR-Lex, tekst skonsolidowany z 17.05.2021), w `HEALTH_CLAIM` w `src/seasons/claims.ts`. Wersji skonsolidowanej z 20.08.2025 nie czytałem; przed sponsorowanym postem warto porównać.
- Warunek użycia z rozporządzenia: żywność jest co najmniej „źródłem” składnika według 1924/2006. Karta pokazuje zdanie tylko przy odznace „Source of” albo „High in”; `npm run check` sprawdza, że żadne zdanie nie stoi bez odznaki.
- Wybór zdań: odporność (C), wzrok (A), tworzenie krwi (foliany), ochrona komórek (E), mięśnie (potas, magnez), kości (wapń), transport tlenu (żelazo). Przy potasie celowo nie „ciśnienie krwi”, bo potas mają przede wszystkim słone szynki.
- Bez zdań o błonniku i białku (432/2012 stawia im inne warunki) i bez żadnego tekstu pisanego od siebie.

### Odznaki (S5)
- Liczy je `src/seasons/claims.ts` z progów rozporządzenia 1924/2006 i wartości referencyjnych z 1169/2011 (oba odczytane z EUR-Lex): „Source of” od 15% wartości referencyjnej w 100 g, „High in” od 30%.
- **Błonnik: tylko 3 g / 6 g na 100 g.** Rozporządzenie dopuszcza też 1,5 g / 3 g na 100 kcal, ale wtedy prawie każde niskokaloryczne warzywo byłoby „High fibre”.
- **Białko: liczone, ale ukryte w karcie.** Próg to udział energii z białka (12% / 20%), więc radicchio (16 kcal) czy pomidor dostałyby „High protein”. Prawnie dozwolone, ale mylące. Pominięcie dozwolonej odznaki jest zawsze bezpieczne.
- Oliwa dostaje „High in vitamin E”, bo próg liczy się na 100 g, czyli dużo więcej, niż zjada się naraz. Zgodne z regułą, zostawione.
- Ręczne przeliczenie 5 produktów (pomarańcza czerwona, oliwa, czereśnie, kasztany, cime di rapa) jest wpisane na sztywno w `npm run check` jako test.
- Wartości CREA bywają zaskakujące (np. witamina A w San Marzano 610 µg), ale cytujemy je tak, jak są.

### Nowe produkty sycylijskie (7 grudnia 2026)
- **Mandarino tardivo di Ciaculli**, styczeń–marzec, szczyt marzec. Miesiące ze strony prezydium Slow Food („Si raccoglie da gennaio a marzo”); szczyt z it.wikipedii (przydomek „marzuḍḍu” od dojrzewania w marcu, strona bez przypisów). CREA: zwykłe mandaryny (008060), dopasowanie ogólne. W grudniu go nie ma.
- **Limone di Siracusa IGP**, październik–marzec, szczyt grudzień–styczeń (ocena redakcyjna). Femminello kwitnie cały rok; bierzemy zimowe zbiory *primofiore* (od 1 października; it.wikipedia: zielone do grudnia, „invernale” od grudnia do marca). *Bianchetto* (od 15 kwietnia) i *verdello* (od 1 lipca) pominięte, żeby produkt nie stał w kalendarzu przez cały rok. Disciplinare (italiaatavola.net) podaje primofiore do 14 kwietnia; nie czytałem go sam, więc marzec zostaje z Wikipedii. CREA: zwykłe cytryny (008030), dopasowanie ogólne.
- Oba mają piktogram `orange`, jak pomarańcza i bergamotka, i żadnego dania na mapie (granita z cytryną nie ma osobnego rekordu). Profile smaku są w `data/taste-drafts/produce.json`.
- **Kalafior pominięty.** it.wikipedia podaje miesiące dla grup odmian w całych Włoszech (od października do maja), a o fioletowym kalafiorze z Sycylii piszą tylko sprzedawcy nasion. Nie znalazłem sycylijskiego źródła z miesiącami. Tak samo carota novella di Ispica: strona nie podaje miesięcy.

### Wejścia i Instagram (S7, S8)
- Przycisk „In season” w karcie dania otwiera kartę produktu (danie z produktem sezonowym) albo kalendarz z zaznaczoną sagrą lub świętem. Stare adresy `#explainer/seasons[/<danie>]` przekierowują tak samo.
- `seasonSlide(productId, month)` w `dev/story-kit.ts`: pasek miesięcy, odznaki IGP/DOP, profil smaku, przy wariancie dwa profile, zdanie `why` i źródła. Poprawiony też import `hexSvg` w story kit (funkcja przeszła do `src/hex.ts`).
- `npm run check -- --links` nie przechodzi, ale wyłącznie na źródłach dań: gamberorosso i fodors odpowiadają 403 skryptom, it.wikipedia ogranicza liczbę zapytań (strony działają sprawdzane pojedynczo), formaggiomontasio.net ma błędny certyfikat SSL. Żadne źródło modułu Seasons nie zawodzi.

### Notatki „Through the season” (S5, 7 grudnia 2026)
- Pole `seasonalNote` w `data/nutrition.json`. Wpisuje je `NOTES` w `scripts/fetch-crea.mjs`, żeby ponowne pobranie CREA ich nie kasowało. Karta pokazuje notatkę pod tabelą, z linkiem DOI do badania.
- Abstrakty przeczytane przez API Europe PMC i DOAJ, bo PubMed i PMC zwracają skryptom stronę z cookies albo captchą. Pełnych tekstów nie czytałem, więc notatki nie podają liczb, tylko kierunek zmiany.
- **Radicchio:** Nicoletto i Pimpini, *Italian Journal of Agronomy* 2010 (doi:10.4081/ija.2010.43). Witamina C, fenole i zdolność przeciwutleniająca spadają w trakcie bielenia (pomiar w dniu 0, 10 i 20). Notatka powtarza też wniosek autorów, że bielone radicchio to nadal zdrowe warzywo, żeby nie straszyć.
- **Świeża oliwa:** Krichene, Salvador i Fregapane, *J. Agric. Food Chem.* 2015 (doi:10.1021/acs.jafc.5b02187). 18 miesięcy, cztery oliwy jednoodmianowe. Sekoiridoidy (główne fenole goryczki) rozkładają się w czasie przechowywania, w 25 °C dużo szybciej niż w 15 °C. Fenoli proste przybywa, dlatego notatka mówi „main phenols (secoiridoids)”, a nie „fenole”.
- **Pomarańcza czerwona pominięta:** Habibi i in., *Antioxidants* 2020, mierzyli przechowywanie w chłodni (antocyjany rosną), a nie porę roku. Badania zbiorów są sprzeczne: w Tarocco barwnik rośnie przy późniejszym zbiorze, a w Moro przy ostatnim zbiorze spada.

### Odznaki na slajdzie story (S5/S8, 7 grudnia 2026)
- `seasonSlide()` dostał wiersz „Per 100 g” z odznakami z `shownBadges` (te same co w karcie produktu, bez białka) i dopisek w źródłach: „Nutrition: CREA 2019 (pozycja CREA przy dopasowaniu ogólnym), EU Reg. 1924/2006”. Cytat CREA jest wymagany przez warunki użycia, więc stoi zawsze przy odznakach.
- Bez zdań o zdrowiu i bez pasków na slajdzie: zdania z 432/2012 bez kontekstu tabeli łatwo odczytać jako opis całego produktu, a paski nie mieszczą się w strefie bezpiecznej.
- Cytryna z Syrakuz weszła na okładkę grudnia (10 produktów), więc lista na okładce i odstępy na slajdach produktów są ciaśniejsze (sześciokąt 480 zamiast 500 px). `npm run export december` przechodzi, 6 slajdów.

## „Drink this month” (S6, 7 grudnia 2026)
- Wariant wybrany przez Szymona: najpierw **pary** (wino, którego `pairs` wskazuje danie z „Cook this month” albo ser z tego miesiąca), potem **wąskie grupy**: wino z `goesWith` pasującym do produktu w sezonie. Mapowanie produkt → grupa jest nasze (`PRODUCT_GROUP` w `src/seasons/drink-month.ts`): białe i czarne trufle oraz porcini → „truffles-mushrooms”, miecznik → „fish”, moeche → „shellfish”. Bez ogólnej grupy „vegetables”: „goes with vegetables” to nie „with radicchio”.
- Każde wino występuje raz: w parach albo w pierwszej pasującej grupie. W grupie najpierw wina `featured`/`canon`, widać 6, resztę pod „N more”. Przy filtrze regionu tylko wina z regionu (`region` albo `alsoIn`). Bez win sekcja jest ukryta.
- Dane win (~520 KB JSON) wczytuje `src/seasons/wine-index.ts` przez `import()` po narysowaniu miesiąca, więc główny pakiet Seasons nie rośnie. `data/wines` tylko do odczytu.
- Same pary dawały 0 win w sześciu miesiącach; z grupami każdy miesiąc ma co najmniej 10 (grudzień 10, maj 40). `npm run check` pilnuje minimum 3 win w każdym miesiącu, braku powtórzeń i filtra regionu. Więcej par przyjdzie z etapu 2 T4 (konsorcja) w sesji Drinks.
- Profile smaku win (pierwsza część S6 z planu) robi sesja Drinks: 113 z 357 win ma `taste`.

## Sprawy otwarte

- [x] Odznaki białka: widoczne przy serach i wędlinach, ukryte przy produktach sezonowych (7 grudnia 2026).
- [x] S6 „Drink this month” (7 grudnia 2026), bez edycji `data/wines`.
- [ ] S7: linijka „Good with this month's …” w karcie wina na stronie napojów. To kod sesji Drinks (`src/wine/panel.ts`), więc najpierw uzgodnić.
- [x] Notatki o sezonowej zmianie wartości (7 grudnia 2026): radicchio i świeża oliwa. Pomarańcza czerwona czeka na badanie zmian w trakcie sezonu na drzewie.
- [x] Odznaki na slajdzie story (7 grudnia 2026): wiersz „Per 100 g” z odznakami jak w karcie produktu (bez białka), cytat CREA w linijce źródeł.
- [x] Karta sera na mapie dań: kafel „When it's made” (Fontina, Castelmagno, formaggio di fossa, Pecorino Romano) otwiera `/seasons/#cheese/<ser>`, czyli bieżący albo najbliższy miesiąc robienia lub otwarcia, z zaznaczonym wierszem.
- [x] Disciplinare formaggio di fossa i Castelmagno (7 grudnia 2026, PDF-y z MASAF): Castelmagno di Alpeggio maj–październik, doły marzec–wrzesień w dwóch okresach.
- [x] Nowe produkty sycylijskie: mandarynka z Ciaculli i cytryna z Syrakuz (7 grudnia 2026). Kalafior czeka na źródło z miesiącami dla Sycylii.
- [x] Odznaki tłuszczu (7 grudnia 2026): oliwa i pistacja dostają „High monounsaturated fat”, „High unsaturated fat” i zdanie z 432/2012; sery i wędliny nie.
- [ ] Czy partner od diety śródziemnomorskiej ma przejrzeć teksty o wartościach odżywczych?
- [x] Na telefonie nazwa strony w nagłówku skracała się do „Flav…”: teraz łamie się na dwie linijki (do 520 px).
