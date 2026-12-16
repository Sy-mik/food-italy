// Sprawdzenie czcionek przed zrzutem slajdów (scripts/export-carousel.mjs, scripts/export-story.mjs, B-122).
// Czcionki stron to Bodoni Moda i Libre Franklin z arkusza Google Fonts w src/tokens.css. Przeglądarka pobiera plik
// odmiany dopiero wtedy, gdy strona jej używa, więc nie pytamy o stałą listę odmian (story bez tekstu Bodoni kursywą 500
// nie ma czego wczytać i nie znaczy to, że nie ma internetu). Po document.fonts.ready sprawdzamy trzy rzeczy, każdą
// z własnym komunikatem:
//   1. arkusz z deklaracjami (@font-face) się wczytał: dla każdej z dwóch rodzin jest choć jedna deklaracja
//      (bez arkusza document.fonts.check() odpowiada „tak” dla każdej czcionki, bo nie zna jej deklaracji);
//   2. żaden plik czcionki nie skończył się błędem (status "error");
//   3. każda odmiana tych rodzin, której tekst na slajdach faktycznie używa, jest wczytana dla tego tekstu.
// Odmiany zadeklarowane, ale nieużyte (status "unloaded"), są w porządku.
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
    // odmiany użyte w tekście slajdów: styl, grubość i pierwsza rodzina z font-family elementu z własnym tekstem
    const used = new Map();
    for (const el of document.querySelectorAll('.slide, .slide *')) {
      const text = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').trim();
      if (!text) continue;
      const cs = getComputedStyle(el), family = unq(cs.fontFamily.split(',')[0]);
      if (!families.includes(family)) continue;
      const font = `${cs.fontStyle} ${cs.fontWeight} 40px "${family}"`;
      used.set(font, (used.get(font) ?? '') + text);
    }
    const notLoaded = [...used].filter(([font, text]) => !document.fonts.check(font, text)).map(([font]) => font.replace(' 40px', ''));
    if (notLoaded.length) return `Czcionki użyte na slajdach nie są wczytane: ${notLoaded.join(', ')}`;
    return '';
  }, WEB_FONTS);
  if (problem) throw new Error(problem);
}
