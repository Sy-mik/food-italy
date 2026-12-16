// Sprawdzenie czcionek przed zrzutem slajdów (scripts/export-carousel.mjs, scripts/export-story.mjs, B-122).
// Czcionki stron to Bodoni Moda i Libre Franklin z arkusza Google Fonts w src/tokens.css. Przeglądarka pobiera plik
// odmiany dopiero wtedy, gdy strona jej używa, więc nie pytamy o stałą listę odmian (story bez tekstu Bodoni kursywą 500
// nie ma czego wczytać i nie znaczy to, że nie ma internetu). Po document.fonts.ready sprawdzamy dwie rzeczy, każdą
// z własnym komunikatem:
//   1. arkusz z deklaracjami (@font-face) się wczytał: dla każdej z dwóch rodzin jest choć jedna deklaracja
//      (bez arkusza document.fonts.check() odpowiada „tak” dla każdej czcionki, bo nie zna jej deklaracji);
//   2. żaden plik czcionki, który strona zaczęła pobierać, nie skończył się błędem (status "error").
// Odmiany zadeklarowane, ale nieużyte (status "unloaded"), są w porządku. Nie pytamy document.fonts.check() o tekst
// slajdów: arkusz Google dzieli rodzinę na części o zachodzących na siebie zakresach znaków (np. „œ” jest i w latin,
// i w latin-ext), a check() wymaga wczytania wszystkich, choć przeglądarka rysuje tekst z jednej (fałszywy alarm
// na karuzeli stolicy).
export const WEB_FONTS = ['Bodoni Moda', 'Libre Franklin'];

/** Rzuca błąd z opisem przyczyny, gdy czcionki slajdów (.slide) nie są gotowe; w przeciwnym razie nic nie robi. */
export async function checkFonts(page) {
  const problem = await page.evaluate(async (families) => {
    await document.fonts.ready;
    const unq = (s) => s.trim().replace(/^["']|["']$/g, '');
    const faces = [...document.fonts];
    const missing = families.filter((n) => !faces.some((f) => unq(f.family) === n));
    if (missing.length)
      return `Brak deklaracji czcionek ${missing.join(', ')}: arkusz Google Fonts z src/tokens.css się nie wczytał (brak internetu albo zablokowany fonts.googleapis.com?)`;
    const failed = [...new Set(faces.filter((f) => f.status === 'error').map((f) => `${unq(f.family)} ${f.style} ${f.weight}`))];
    if (failed.length)
      return `Pliki czcionek się nie wczytały: ${failed.join(', ')} (brak internetu albo zablokowany fonts.gstatic.com?)`;
    return '';
  }, WEB_FONTS);
  if (problem) throw new Error(problem);
}
