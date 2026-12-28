// Wspólny wyłącznik ruchu winiet map z papieru: ograniczony ruch w systemie, ?noanim albo za słaby komputer.
// Słabość mierzymy klatkami, bo liczba rdzeni i pamięć nic nie mówią o karcie graficznej. Klasa .calm na <html> zatrzymuje
// animacje CSS (regions/flat/flat.css), a still() pętle w JS.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'flavours-of-italy:calm';
/** poniżej tylu klatek na sekundę ruch się wyłącza; mniej niż 30, bo tyle daje iPhone w trybie oszczędzania baterii */
const MIN_FPS = 24;
/** przerwa na wczytanie i narysowanie mapy, potem czas pomiaru (ms) */
const WAIT = 3000, SPAN = 2000;

let calm = new URLSearchParams(location.search).has('noanim');
try { calm ||= !!sessionStorage.getItem(KEY); } catch { /* bez sessionStorage */ }
const mark = () => document.documentElement.classList.toggle('calm', calm);
mark();

export const still = () => reduced.matches || calm;

let timer = 0;
const calmDown = () => {
  calm = true; mark();
  try { sessionStorage.setItem(KEY, '1'); } catch { /* bez sessionStorage */ }
};
/** Mapa z ruchem właśnie się pokazała: jeśli po chwili klatek jest za mało, ruch gaśnie do końca sesji karty (albo robi się `slow`). */
export function watchMotion(slow = calmDown) {
  clearTimeout(timer);
  if (still()) return;
  const id = (timer = window.setTimeout(() => {
    let t0 = performance.now(), last = t0, n = 0, stalls = 0;
    const step = () => {
      // nowsza mapa zaczęła własny pomiar albo karta przeglądarki w tle (tam klatek nie ma)
      if (id !== timer || document.hidden) return;
      const now = performance.now();
      // jednorazowe zamarcie (Safari przy otwieraniu planszy: kilka sekund) to wczytywanie, nie słaby komputer: pomiar od nowa
      if (now - last > 500 && stalls++ < 3) { t0 = now; n = 0; }
      last = now;
      n++;
      const dt = now - t0;
      if (dt < SPAN) { requestAnimationFrame(step); return; }
      if ((n * 1000) / dt >= MIN_FPS) return;
      slow();
    };
    requestAnimationFrame(step);
  }, WAIT));
}
