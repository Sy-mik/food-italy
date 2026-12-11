/* Rysunki miejsc na płaskiej mapie Sycylii (regions/sicilia-2d.ts).
 *
 * Umowne: wszystko tutaj jest rysowane od nowa, ręcznie, bez patrzenia na działki z planszy Palermo. Rysunek pokazuje to, z czego
 * miejsce słynie (katedra i czerwone kopuły w Palermo, łazienki na palach w Mondello, wiatrak i kopce soli w Trapani, słoń z lawy
 * w Katanii, schody i fasada San Giorgio w Modice…), w widoku z ukosa z południa, w skali dużo większej niż prawdziwa.
 * Z danych: tylko punkt, przy którym rysunek stoi (PLOT_WHERE w plot-geo.ts), i linia brzegu, do której się dosuwa (sicilia-2d.ts).
 *
 * 1 znak = 1 punkt projektu mapy = 2 piksele płótna, czyli ta sama gęstość co font podpisów; 3 piksele rysunku na jeden piksel mapy.
 * Spacja = przezroczyste. Wokół znaków wypukłych (budynki, drzewa, łodzie) dokłada się ciemny obrys, płaskie (saliny, pola, murki,
 * piana, lawa) leżą na mapie bez obrysu. */

export const MPAL: Record<string, string> = {
  k: '#1b130c', x: '#3a2a20', w: '#fbf4e4', W: '#e6d9bd', V: '#c9b994',
  j: '#e2bd7c', J: '#b38a52', t: '#d0683f', T: '#9c4428', d: '#f2c447', D: '#b8862a',
  r: '#c8392b', R: '#8e2219', g: '#2f6a2a', G: '#5e9a3a', n: '#9bd36a',
  o: '#7f8f4e', O: '#b3c27c', c: '#7a4a2a', C: '#a8703f', v: '#5a1f3e', y: '#f5d83a', Y: '#d8b02a',
  m: '#a59a86', M: '#6e6252', l: '#2f2b2a', L: '#57504c', b: '#3d7fd0', B: '#e9eef2',
  // płaskie: saliny, piana, wał, pole, murek, lawa, piasek
  p: '#efc9cf', q: '#c9eef0', S: '#d9bf7f', s: '#f0dc9c', f: '#8fbf55', F: '#6f9f40', i: '#c8bca4', z: '#3a3434', Z: '#4d4542', h: '#ecd79a',
};
const FLAT = 'pqSsfFizZh';

export interface Mark {
  rows: string[];
  /** ile górnych wierszy stoi na morzu (łazienki na palach, skały, łodzie); reszta stoi na lądzie */
  sea?: number;
  /** dolne wiersze, które muszą leżeć na lądzie (podstawa budynków); domyślnie dolna połowa */
  base?: number;
  /** środek śmigieł wiatraka (piksele rysunku), obracają się w klatkach mapy */
  mill?: [number, number];
}

export const MARKS: Record<string, Mark> = {
  // katedra z basztami i kopułą, za nią czerwone kopuły San Giovanni degli Eremiti, palma, dachy starego miasta
  palermo: { rows: [
    '  d               d             ',
    ' jJj      d      jJj            ',
    ' jJj     dDd     jJj     G n    ',
    'jjjJJ   WWWVV   jjjJJ   GnGnG   ',
    'jxjxJ  WWWWVVV  jxjxJ  GnG GnG  ',
    'jjjjJ  WxWxWxV  jjjjJ     c     ',
    'jxjxJjjjjjjjjJJjjxjxJ     c     ',
    'jjjjJj j j j j jjjjjJ rr  c  rr ',
    'jjjjJjjjjjjjjjjjjjjjJrRRr c rRRr',
    'jxjxJjxjjxjjxjjxjjxjJrRRrjcjrRRr',
    'jjjjJjjjjjjjjjjjjjjjJjjjjjjjjjjj',
    'jjjjJjxxjjjxxxjjjxxjJjjxjjjjxjjj',
    'jjjjJjxxjjjxxxjjjxxjJjjxjjjjxjjj',
    'tTtTtTtTtTtTtTtTtTtTtTtTtTtTtTtT',
    'WxWWtTWxWWWxWWtTWxWWtTWxWWWxWWtT',
  ], base: 3 },
  // łazienki w stylu liberty na palach w zatoce, piana, plaża z parasolami
  mondello: { rows: [
    '            GnG            ',
    '     GnG    WwW    GnG     ',
    '     WwWWWWWWwWWWWWWwW     ',
    '     WxWwxWwWxWwWxwWxW     ',
    '     WwWwWwWwWwWwWwWwW     ',
    '     JJJJJJJJJJJJJJJJJ     ',
    '      M   M   M   M   M    ',
    '  qq  Mqqq Mqqq Mqqq Mqq   ',
    'qqqqqqqqqqqqqqqqqqqqqqqqqqq',
    'h rwrwr hhhh bwbwb hhh rwrw',
    'hrwrwrwrhhhbwbwbwbhhhrwrwrw',
    'hhhhchhhhhhhhhchhhhhhhhhchh',
    'hhhhchhhhhhhhhchhhhhhhhhchh',
    ' hhhhhhhhhhhhhhhhhhhhhhhhh ',
    '   hhhhhhhhhhhhhhhhhhhhh   ',
  ], sea: 9, base: 3 },
  // wiatrak (śmigła dorysowuje mapa), kopce soli pod dachówkami, baseny salin między wałami
  trapani: { rows: [
    '                             ',
    '                             ',
    '    tTt                      ',
    '   tTTTt                     ',
    '   WWWWW              w      ',
    '   WWxWW      w      wWw     ',
    '   WWWWW     wWw    wWWWw    ',
    '   WWxWW    wWWWw  wWWWWWw   ',
    '   WWWWW   wWWWWWw tTtTtTt   ',
    'SSSSSSSSSStTtTtTtSSSSSSSSSSSS',
    'SpppSqqqSpppSqqqSpppSqqqSpppS',
    'SpppSqqqSpppSqqqSpppSqqqSpppS',
    'SSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
    'SqqqSpppSqqqSpppSqqqSpppSqqqS',
    'SSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
  ], mill: [5, 2], base: 6 },
  // baglio: dziedziniec w murach z bramą, beczki, rzędy winorośli
  marsala: { rows: [
    '      tttttttttttttt         ',
    '     tTTTTTTTTTTTTTTt        ',
    '     WWWWWWWWWWWWWWWW        ',
    '     WxWWWWxccxWWWWxW  CcC   ',
    '     WWWWWWcCCcWWWWWW CcCcC  ',
    '     WWWWWWcCCcWWWWWW CcCcC  ',
    'GvGSGvGSGvGSGvGSGvGSGvGSGvGSG',
    'gGgSgGgSgGgSgGgSgGgSgGgSgGgSg',
    'SSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
    'GvGSGvGSGvGSGvGSGvGSGvGSGvGSG',
    'gGgSgGgSgGgSgGgSgGgSgGgSgGgSg',
  ], base: 5 },
  // stary gaj oliwny i kamienna tłocznia z kamieniem młyńskim
  belice: { rows: [
    '  oOo      oOo       tTTTTTt ',
    ' oOOOo    oOOOo     tTTTTTTTt',
    ' ooOoo    ooOoo     WWWWWWWWW',
    '  ooo      ooo      WWcCcWWVW',
    '   c   oOo  c       WWcCcWWVW',
    '   c  oOOOo c  mmm  WWcCcWWVW',
    '      ooOoo   mMmMm          ',
    ' oOo   ooo    mmmmm  oOo     ',
    'oOOOo   c      mmm  oOOOo    ',
    'ooOoo   c           ooOoo    ',
    ' ooo                 ooo     ',
    '  c                   c      ',
  ], base: 4 },
  // faraglioni w morzu, czarna łódź, tonnara z wieżą na brzegu
  tonnara: { rows: [
    '  nG                        ',
    ' mmmM       G               ',
    ' mmMM      mmM              ',
    ' mmMM      mMM              ',
    'mmmMMM    mmMMM    llll     ',
    'qqqqqqq  qqqqqqq  qqqqqq    ',
    '                            ',
    '       ttttttt     j        ',
    '      tTTTTTTTt   jjj       ',
    '      jjjjjjjjj   jxj  tttt ',
    '      jxjjxjjxj   jjj  jjjj ',
    '      jjjjjjjjj   jjj  jxjj ',
  ], sea: 6, base: 3 },
  // pistacje z czerwonymi gronami orzechów na czarnej lawie
  bronte: { rows: [
    '   GgG        GgG      ',
    '  GrGgG      GgGrG     ',
    '  GgGrG      GrGgG     ',
    '   GgG   GgG  GgG      ',
    '    c   GrGgG  c       ',
    ' zZzcz  GgGrGzzcZz     ',
    'zzZzzzzzzGgGzzzzzzzZz  ',
    ' zzzZzzzzzczzzZzzzzz   ',
    '   zzzzZzzzzzzzzz      ',
  ], base: 4 },
  // bliźniacze wulkany Saliny z tarasami kaparów i biały dom
  eolie: { rows: [
    '     tTt         tTt      ',
    '    jJjJj       jJjJj     ',
    '   GGGGGGG     GGGGGGG    ',
    '  jJjJjJjJj   jJjJjJjJj   ',
    ' GGnGGGGnGGG GGGnGGGGnGG  ',
    'jJjJjJjJjJjJjJjJjJjJjJjJ  ',
    'GGnGGGGGnGGGGGnGGGGGnGGGw ',
    '                  wwW WWw ',
    '                  wxW WxW ',
  ], base: 2 },
  // kiosk z granitą pod pasiastą markizą, kubki i brioszka
  granita: { rows: [
    '  rwrwrwrwrwrw ',
    ' rwrwrwrwrwrwrw',
    '  c xxxxxxxx c ',
    '  c xywxyyxB c ',
    '  WWWWWWWWWWWW ',
    '  WjjjjjjjjjjW ',
    '  WjjjjjjjjjjW ',
  ], base: 3 },
  // fontanna ze słoniem z lawy (Liotru) i obeliskiem, katedra z czarnego kamienia, kramy targu rybnego
  catania: { rows: [
    '           B           d      ',
    '           w          lLl     ',
    '           w         lLLLl    ',
    '  MMM   MmmrmmM     lLLLLLl   ',
    ' MmmmM MmmmmmmmM    WWWWWWW   ',
    ' MmkmMMmmmmmmmmmM  WVWVWVWVW  ',
    ' MmmmMmmmmmmmmmmM  WVWVWVWVW  ',
    ' Mw MMmmmmmmmmmmM  WWWWWWWWW  ',
    ' Mm  Mm  Mm   MmM  WVWxxxWVW  ',
    '  M  Mm  Mm   Mm   WVWxxxWVW  ',
    '  M  Mm  Mm   Mm  rwrwr bwbwb ',
    'WWWWWWWWWWWWWWWWW c   c c   c ',
  ], base: 3 },
  // fasada San Giorgio z dzwonnicą na szczycie schodów, domy na zboczu
  modica: { rows: [
    '          d          ',
    '         dDd         ',
    '         jjj         ',
    '         jxj         ',
    '        JjjjJ        ',
    '        jjxjj        ',
    '       JJJJJJJ       ',
    '       jjjjjjj       ',
    '       jxjjjxj       ',
    '       jjjjjjj       ',
    '      JJJJJJJJJ      ',
    '      jjjjjjjjj      ',
    '  tT  jxjjxjjxj  tT  ',
    ' tTTt jjjjxjjjj tTTt ',
    ' jjxjWWWWWWWWWWWjxjj ',
    ' jxjWWWWWWWWWWWWWjxj ',
    ' jjWWWWWWWWWWWWWWWjj ',
  ], base: 3 },
  // płaskowyż: pastwiska za kamiennymi murkami, krowy modicane, masseria
  ragusano: { rows: [
    '                   tTTt    ',
    '                  tTTTTt   ',
    '                 VWxWWWW   ',
    'iiiiiiiiiiiii    VWWWcWW   ',
    'ifffffffffffi              ',
    'iff ccccc ffFiiiiiiiiiiiiii',
    'iff cCcccCc FifffffffffffFi',
    'iff  c  c  FiffwwwwwfffFFFi',
    'ifffffffFFFFifwwlwwwwmffFFi',
    'iiiiiiiiiiiiiff w  w  ffFFi',
    '            iiiiiiiiiiiiiii',
  ], base: 4 },
};

const outlined = (ch: string) => ch !== ' ' && !FLAT.includes(ch);
const memo = new Map<string, { cv: HTMLCanvasElement; w: number; h: number }>();
/** Rysunek miejsca na płótnie 1 piksel = 1 punkt: obrys wokół znaków wypukłych i cień rzucany na południowy wschód. */
export function markCanvas(id: string) {
  const hit = memo.get(id); if (hit) return hit;
  const rows = MARKS[id].rows, w = Math.max(...rows.map((r) => r.length)) + 4, h = rows.length + 4;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!;
  const at = (x: number, y: number) => rows[y - 1]?.[x - 1] ?? ' ';
  const solid = (x: number, y: number) => outlined(at(x, y));
  const any = (x: number, y: number) => at(x, y) !== ' ';
  const edge = (x: number, y: number) => !any(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1));
  // cień: obrys i wypukłe znaki przesunięte o 2 w prawo i 1 w dół
  g.fillStyle = 'rgba(27,19,12,0.32)';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x - 2, y - 1) || edge(x - 2, y - 1)) g.fillRect(x, y, 1, 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = at(x, y);
    if (ch !== ' ') { g.clearRect(x, y, 1, 1); g.fillStyle = MPAL[ch]; g.fillRect(x, y, 1, 1); }
    else if (edge(x, y)) { g.clearRect(x, y, 1, 1); g.fillStyle = MPAL.k; g.fillRect(x, y, 1, 1); }
  }
  const s = { cv, w, h }; memo.set(id, s); return s;
}
