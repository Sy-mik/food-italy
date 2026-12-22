/** Karta wysuwana od dołu (tylko telefon, szerokość do 800 px): panel leży na mapie w jednej z trzech pozycji.
 *  peek: sam uchwyt i tytuł, half: 40% ekranu (od 6 grudnia 2026, wcześniej 52%: mapa nad nim była za mała), full: do nagłówka. Przeciąga się ją za uchwyt albo za treść:
 *  w górę, dopóki nie jest pełna, i w dół, gdy treść jest przewinięta do początku. Na desktopie nic nie robi. */
export type SheetState = 'peek' | 'half' | 'full';

const ORDER: SheetState[] = ['peek', 'half', 'full'];
const PEEK_PX = 108;
const mq = matchMedia('(max-width: 800px)');
export const isPhone = () => mq.matches;

export function createSheet(sheet: HTMLElement, handle: HTMLElement, scroller: HTMLElement, header: HTMLElement) {
  let state: SheetState = 'peek';
  /** Zablokowana karta nie reaguje na gesty, a jej wysokość ustala CSS (strona dania na cały ekran w widoku listy). */
  let locked = false;
  /** Karta nad planszą stolicy (danie, main.ts liftSheet): zwinięcie zamyka danie, zamiast zostawić sam tytuł. */
  let onDismiss: (() => void) | null = null;

  const heights = (): Record<SheetState, number> => {
    // dolny pasek (krok 7) zabiera dół ekranu; karta stoi nad nim
    const vh = window.innerHeight - (document.getElementById('tabbar')?.offsetHeight ?? 0);
    const full = Math.round(vh - header.getBoundingClientRect().bottom - 8);
    return { peek: PEEK_PX, half: Math.min(full, Math.round(vh * 0.4)), full };
  };

  function apply(h: number, animate: boolean) {
    sheet.classList.toggle('dragging', !animate);
    sheet.style.height = `${Math.round(h)}px`;
  }

  function set(s: SheetState) {
    if (s === 'peek' && onDismiss) { onDismiss(); return; }
    state = s;
    sheet.dataset.state = s;
    handle.setAttribute('aria-expanded', String(s !== 'peek'));
    handle.setAttribute('aria-label', s === 'full' ? 'Collapse panel' : 'Expand panel');
    if (!isPhone() || locked) { sheet.style.height = ''; return; }
    apply(heights()[s], true);
  }

  /** Dokąd puścić kartę: najbliższa pozycja, a przy szybkim ruchu następna w jego kierunku. */
  function snap(h: number, velocity: number) {
    const hs = heights();
    let target = ORDER.reduce((a, b) => (Math.abs(hs[b] - h) < Math.abs(hs[a] - h) ? b : a));
    if (Math.abs(velocity) > 0.45) {
      // pozycje rosną od peek do full: w górę bierzemy pierwszą wyższą, w dół ostatnią niższą
      const up = velocity > 0;
      const cands = ORDER.filter((s) => (up ? hs[s] > h + 4 : hs[s] < h - 4));
      target = cands.length ? cands[up ? 0 : cands.length - 1] : up ? 'full' : 'peek';
    }
    set(target);
  }

  /** Wspólne śledzenie ruchu palca: wysokość startowa, ostatnie położenia do liczenia prędkości. */
  let startY = 0, startH = 0, lastY = 0, lastT = 0, vel = 0;
  const begin = (y: number) => { startY = lastY = y; lastT = performance.now(); startH = sheet.getBoundingClientRect().height; vel = 0; };
  const move = (y: number) => {
    const now = performance.now();
    if (now > lastT) vel = (lastY - y) / (now - lastT); // dodatnia = w górę
    lastY = y; lastT = now;
    const hs = heights();
    apply(Math.max(hs.peek - 30, Math.min(hs.full + 20, startH + (startY - y))), false);
  };
  const end = () => snap(sheet.getBoundingClientRect().height, vel);

  // uchwyt: przeciąganie albo stuknięcie (kolejna pozycja)
  let moved = false;
  handle.addEventListener('pointerdown', (e) => {
    if (!isPhone() || locked) return;
    handle.setPointerCapture(e.pointerId);
    moved = false;
    begin(e.clientY);
  });
  handle.addEventListener('pointermove', (e) => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    if (Math.abs(e.clientY - startY) > 4) moved = true;
    if (moved) move(e.clientY);
  });
  handle.addEventListener('pointerup', (e) => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    handle.releasePointerCapture(e.pointerId);
    if (moved) end();
    else set(state === 'half' ? 'full' : state === 'peek' || onDismiss ? 'half' : 'peek');
  });

  // treść: przejmujemy gest tylko wtedy, gdy przewijanie i tak nie miałoby sensu
  let decided: 'sheet' | 'scroll' | null = null;
  scroller.addEventListener('touchstart', (e) => {
    if (!isPhone() || locked || e.touches.length !== 1) { decided = 'scroll'; return; }
    decided = null;
    begin(e.touches[0].clientY);
  }, { passive: true });
  scroller.addEventListener('touchmove', (e) => {
    if (decided === 'scroll') return;
    const y = e.touches[0].clientY, dy = y - startY;
    if (decided === null) {
      if (Math.abs(dy) < 6) return;
      decided = (dy < 0 && state !== 'full') || (dy > 0 && scroller.scrollTop <= 0) ? 'sheet' : 'scroll';
      if (decided === 'scroll') return;
    }
    e.preventDefault();
    move(y);
  }, { passive: false });
  scroller.addEventListener('touchend', () => { if (decided === 'sheet') end(); decided = null; });

  // obrót telefonu albo przejście między telefonem a desktopem
  window.addEventListener('resize', () => set(state));

  set('peek');
  return {
    get state() { return state; },
    set,
    /** Podnosi kartę co najmniej do `s` (pełnej nie obniża). */
    raise(s: SheetState) { if (ORDER.indexOf(state) < ORDER.indexOf(s)) set(s); },
    /** Ile pikseli od dołu mapy zasłania karta w danej pozycji (0 na desktopie). */
    inset(s: SheetState = state) { return isPhone() ? heights()[s] : 0; },
    /** Co robi zwinięcie karty; null: zwija się do tytułu, jak zwykle. */
    dismiss(fn: (() => void) | null) { onDismiss = fn; },
    lock(v: boolean) { if (locked !== v) { locked = v; set(state); } },
  };
}
