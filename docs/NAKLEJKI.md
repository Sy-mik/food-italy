# Naklejki na mapach z papieru: standard

Ustalone 12 grudnia 2026. Szymon zauważył, że naklejki Pizzo i Tropea na mapie Kalabrii wyglądają prawie tak samo
i mają za mało szczegółów. Standard dotyczy winiet w `regions/flat/` (`art.ts` dla Sardynii, `calabria.ts` i
kolejnych regionów). Wzór zgodny ze standardem: Pizzo i Tropea w `calabria.ts`.

Winieta to rysunek w polu 100 × 80 jednostek z podstawą na y = 80. Na mapie ma szerokość `vigW` km, czyli około
70 px przy podstawowym przybliżeniu na komputerze. Duża karta pokazuje ją w powiększeniu (`sceneVignette`), jeśli
miejsce nie ma własnej sceny.

## Zasady

1. **Jeden znak miejsca.** Każda winieta ma jeden prawdziwy, rozpoznawalny obiekt (budowlę, krajobraz) z własną
   sylwetką, czytelną przy około 70 px. Nie ogólny „dom na klifie” ani „domek z czerwonym dachem”. Przykłady: zamek
   Murata w Pizzo, Santa Maria dell'Isola na skale w Tropei, łuk wiaduktu w Catanzaro, Etna za Cieśniną Mesyńską
   w Reggio.
2. **Produkt duży i z przodu.** Danie albo produkt miejsca zajmuje 1/4–1/3 szerokości winiety i może być przesadzony
   skalą (tartufo, warkocz cebuli, para caciocavallo).
3. **Trzy plany.** W tle pejzaż (morze, góry, pole), w środku znak miejsca, z przodu produkt i jeden ślad człowieka
   (stolik, stragan, łódź, stół).
4. **Różne układy u sąsiadów.** Winiety bliżej siebie niż około 50 km mają różny zarys górnej krawędzi i nie
   powtarzają układu, na przykład morza z tej samej strony i klifu.
5. **Kolor przewodni.** Każda winieta ma dominantę inną niż jej sąsiedzi, na przykład Pizzo: kakao i żółty tuf,
   Tropea: biel i fiolet cebuli.
6. **Szczegół.** 10–20 kształtów. Najmniejszy szczegół ma co najmniej 2 jednostki, bo mniejszy znika na mapie. Okna,
   dachówki i fakturę rysuje kreska `.l` (ciemna, półprzezroczysta) albo `.lw` (jasna).
7. **Ruch.** Najwyżej 1–2 ruchome rzeczy (łódź, parasol, dym, kołyszący się produkt). Animacje SVG kosztują
   odmalowanie mapy w każdej klatce, patrz pomiary wydajności mapy Sardynii.
8. **Bez napisów w rysunku.** Napis na mapie jest za mały do przeczytania (dawny „GELATI” w Pizzo).
9. **Fakty.** Znak i produkt zgadzają się z tekstem miejsca na planszy stolicy (`cities/<stolica>.ts`). To, co
   rysunek dodaje spoza tekstu (budowle, krajobraz), jest wpisane w nagłówku pliku regionu.

## Sprawdzenie

Arkusz porównawczy: wszystkie winiety regionu obok siebie, raz w wielkości z mapy (78 px), raz powiększone. Każdą
trzeba rozpoznać w małym rzędzie bez czytania podpisu, a dwie sąsiednie nie mogą wyglądać tak samo.
