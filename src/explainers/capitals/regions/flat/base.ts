// Spód mapy z papieru jako obraz (13 grudnia 2026). Morze, płycizna, arkusze wysokości z cieniami i granica to największe
// i najbardziej złożone kształty mapy; Firefox rysował je od nowa w każdej klatce przybliżania (Szymon testował gładzikiem:
// płynnie było tylko bez cieni). Teraz ta część (grupa .fm-base w SVG mapy) rysuje się do bitmapy:
//  - raz na start: cała mapa z zapasem dookoła w niższej rozdzielczości (`low`), widać ją w trakcie gestu i przesuwania;
//  - po zatrzymaniu (zmiana rozmiaru nakładki, koniec przewijania): ostry wycinek tego, co widać (`high`), ale tylko
//    wtedy, gdy żaden gotowy obraz nie pokrywa widoku w wystarczającej rozdzielczości (B-054, niżej przy ENOUGH).
// W trakcie gestu płótna skalują się razem z nakładką jak obraz, więc nic się nie przelicza. Cienie arkuszy (filtr
// feDropShadow fm-paper) rysują się w obrazie jako przesunięte ciemne kopie (unshadow, B-074): obraz z filtrem zatrzymywał
// w WebKicie klatki na 3–3,5 s. Napisy, naklejki i ruch zostają w SVG nad obrazem. Gdy obraz się nie uda (np. przeglądarka
// nie narysuje SVG na płótnie), grupa zostaje w SVG jak dawniej, z filtrami.

import type { BasePainter } from './dio-paint';

const NS = 'http://www.w3.org/2000/svg';
/** najwięcej pikseli jednego płótna (pamięć: 4 bajty na piksel) */
const MAX_PX = 12e6, MAX_SIDE = 8192;
/** mniej pikseli dla obrazu całej mapy: rysuje się raz na start, na głównym wątku, a ostry wycinek i tak go przykrywa */
const LOW_PX = 6e6;
/** po ilu ms bez zmian rysuje się ostry wycinek (dłużej niż przerwy między ruchami palców na gładziku, żeby nie rysował
 *  się w środku gestu, i niż SETTLE nakładki w index.ts, po którym nakładka dostaje nowy rozmiar) */
const SETTLE = 300;

/** Silnik przeglądarki (B-054, pomiary 14 grudnia 2026 na macOS: Firefox 161, Chrome, WebKit 27.2 z Playwright, w tym
 *  emulacja iPhone'a 390 × 844). Narysowanie obrazu spodu SVG na płótnie, gdy cienie arkuszy były jeszcze feDropShadow:
 *  - Chrome: rysuje poza głównym wątkiem bez przestojów (54–59 klatek przez cały pomiar);
 *  - Firefox: drawImage na płótnie z GPU wracało od razu, ale potem przez 1–4 s strona prawie nie dostawała klatek; na
 *    płótnie bez GPU ten sam obraz to 0,4–1,9 s głównego wątku na Sardynii i ok. 3 s w Kalabrii. Dlatego do B-088 Firefox
 *    rysował na płótnie bez GPU w 12 poziomych pasach jednego dokumentu (#svgView) z klatką między nimi;
 *  - WebKit (Safari, a na iPhonie każda przeglądarka): jak Firefox z GPU, po każdym obrazie ok. 3–3,5 s bez klatek.
 *  Po zamianie cieni na kopie i jednej masce arkuszy (unshadow, B-074, 15 grudnia 2026) WebKit po przybliżeniu stoi
 *  najwyżej 0,2–0,4 s, a pas w Firefoksie to ok. 25 ms rysowania. Pasy przestały być potrzebne i same stały się kosztem
 *  (B-088, Firefox z oknem, 3 przebiegi na przemian): każdy pas to osobne czytanie całego dokumentu SVG, więc obraz całej
 *  mapy z wejścia w Kalabrii rysował się 2,9–4,3 s, a pierwsze 3,5 s miały 5–13 klatek na sekundę (główny wątek zajęty
 *  ok. 2–3 s; bez żywej grupy .fm-base do pierwszego obrazu było niewiele lepiej, ok. 17). Jednym obrazem na płótnie z GPU
 *  jest gotowy po 0,2–0,3 s, a wejście ma 30–42 klatki (Sardynia 23–44 → 43–49); po przybliżeniu kółkiem ruch wraca do
 *  60 klatek po ok. 1 s zamiast 2–2,5 s. Teraz wszystkie przeglądarki rysują tak samo. */
/** Ostry wycinek rysuje się tylko wtedy, gdy obraz, który już jest (cała mapa albo poprzedni wycinek), pokrywa widok
 *  w mniej niż ENOUGH potrzebnej rozdzielczości. Wcześniej rysował się po każdym przesunięciu, także bez przybliżenia,
 *  i po dwa razy po każdym geście (drugi raz, gdy nakładka dostawała nowy rozmiar), a w Firefoksie i WebKicie każde
 *  rysowanie zatrzymywało klatki (wyżej), więc ruch winiet ruszał dopiero, gdy mapa długo stała. Tam obraz całej mapy
 *  z wejścia (ok. 0,9 rozdzielczości ekranu, LOW_PX) wystarcza bez przybliżenia. Chrome rysuje ostry wycinek tanio, więc
 *  tam wystarcza tylko pełna rozdzielczość (0,98: zaokrąglenie wymiarów płótna).
 *  B-088 sprawdziło 0,98 także w Firefoksie i WebKicie: brzegi arkuszy nie są ostrzejsze (na zrzutach przy wejściu wycinek
 *  wychodzi wręcz odrobinę miękciej niż obraz całej mapy, na telefonie obraz całej mapy już wystarcza), a dodatkowy obraz
 *  zaraz po wejściu obniża w Firefoksie klatki wejścia (Kalabria 37–41 → 23–31, Sardynia 43–47 → 26–43), a WebKit potrafi po nim stanąć
 *  (raz na 3: 3,1 s bez klatek). Dlatego zostaje 0,85.
 *  Chromium ma w userAgent „Chrome/” (także Edge i Opera); Chrome, Firefox i Edge na iPhonie to WebKit bez tego znaku. */
const UA = navigator.userAgent;
const SLOW = /Firefox\//.test(UA) || (/AppleWebKit\//.test(UA) && !/Chrome\/|Chromium\//.test(UA));
const ENOUGH = SLOW ? 0.85 : 0.98;

/** obraz spodu: płótno, prostokąt mapy [x, y, w, h], który pokrywa, i piksele płótna na jednostkę mapy */
interface Shot { c: HTMLCanvasElement | null; box: number[]; ppu: number }

/** Kopia `src` ze stylami z klas (flat.css) wpisanymi wprost: obraz SVG nie widzi arkuszy stylów strony. `dpr`: piksele
 *  obrazu na piksel CSS, dla kresek bez skalowania (vector-effect: non-scaling-stroke, np. granica), które w obrazie liczą
 *  się w jego pikselach. Też do winiet wypalanych w canvas.ts. */
export function inlineClone(src: Element, dpr = 1) {
  const copy = src.cloneNode(true) as Element;
  const a = [src, ...src.querySelectorAll('*')], b = [copy, ...copy.querySelectorAll('*')];
  a.forEach((o, i) => {
    const c = b[i] as SVGElement, cs = getComputedStyle(o);
    if (o.localName === 'g' || o.matches('path, rect, circle, ellipse, polygon, polyline, line')) {
      const nonScaling = cs.vectorEffect === 'non-scaling-stroke', k = nonScaling ? dpr : 1;
      const px = (v: string) => { const n = parseFloat(v); return Number.isFinite(n) ? String(n * k) : v; };
      c.setAttribute('fill', cs.fill); c.setAttribute('stroke', cs.stroke);
      c.setAttribute('stroke-width', px(cs.strokeWidth));
      if (cs.strokeDasharray && cs.strokeDasharray !== 'none') c.setAttribute('stroke-dasharray', cs.strokeDasharray.split(/[ ,]+/).map(px).join(' '));
      c.setAttribute('stroke-linejoin', cs.strokeLinejoin); c.setAttribute('stroke-linecap', cs.strokeLinecap);
      if (cs.opacity !== '1') c.setAttribute('opacity', cs.opacity);
      if (cs.fillOpacity !== '1') c.setAttribute('fill-opacity', cs.fillOpacity);
      if (cs.strokeOpacity !== '1') c.setAttribute('stroke-opacity', cs.strokeOpacity);
      if (nonScaling) c.setAttribute('vector-effect', 'non-scaling-stroke');
    }
    c.removeAttribute('class');
  });
  return copy;
}

/** Cień arkusza bez filtra (B-074): kopie w kolorze cienia przesunięte o [część wektora feDropShadow, krycie względem
 *  flood-opacity]. Przy brzegu arkusza nakładają się wszystkie, dalej coraz mniej, więc cień jaśnieje schodkami jak po
 *  rozmyciu (dwie kopie dawały przy przybliżeniu widoczny podwójny brzeg; dobrane na oko z porównania zrzutów). */
const COPIES = [[0.5, 0.3], [0.95, 0.3], [1.45, 0.3]];
const SHAPES = 'path, rect, circle, ellipse, polygon, polyline, line';

/** Zamienia w kopii spodu (ze stylami wpisanymi wprost) filtry samego cienia (feDropShadow, np. fm-paper) na przesunięte
 *  ciemne kopie elementu pod nim (COPIES), jak pilot B-079 (src/map/seamless.ts) i unfilter.ts. Obraz SVG z feDropShadow
 *  zatrzymywał w WebKicie klatki na 3–3,5 s po każdym rysowaniu, a kopie są zwykłym wypełnieniem.
 *  Arkusze regionu z sąsiadami (Kalabria) leżą w masce granicy (index.ts, inReg: osobna maska pod filtrem dla każdego
 *  arkusza). Maski też są drogie (w Firefoksie ok. 3 s słabego ruchu, w WebKicie 1,5–2,5 s przestoju z kopiami w każdej
 *  masce), więc kolejne arkusze w tej samej masce łączą się w jedną, z kopiami cienia w środku. Cień z filtra leżał pod całą
 *  zamaskowaną grupą, więc wychodził też za granicę regionu na bladego sąsiada; z kopiami w masce kończy się na granicy. */
function unshadow(copy: Element, defs: Element | null) {
  const maskOf = (el: Element) => (el.children.length === 1 && el.firstElementChild!.localName === 'g' ? el.firstElementChild!.getAttribute('mask') : null);
  for (const el of [...copy.querySelectorAll('[filter]')]) {
    const id = /url\(#([^)]+)\)/.exec(el.getAttribute('filter') ?? '')?.[1];
    const f = id ? defs?.querySelector(`filter[id="${CSS.escape(id)}"]`) : null;
    // tylko filtr z samym cieniem; inne (naklejki z obwódką) zostają
    const ds = f && f.children.length === 1 ? f.querySelector(':scope > feDropShadow') : null;
    if (!ds) continue;
    const num = (a: string, d: number) => { const v = parseFloat(ds.getAttribute(a) ?? ''); return Number.isFinite(v) ? v : d; };
    const dx = num('dx', 2), dy = num('dy', 2), op = num('flood-opacity', 1), color = ds.getAttribute('flood-color') ?? '#000';
    // zamaskowany arkusz (<g filter><g mask>…</g></g>): kopie w masce, przed treścią; inaczej przed elementem
    const inner = maskOf(el) ? el.firstElementChild! : null, src = inner ? [...inner.children] : [el];
    for (const [k, o] of COPIES) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('transform', `translate(${dx * k} ${dy * k})`);
      for (const e of src) {
        const sh = e.cloneNode(true) as Element;
        sh.removeAttribute('filter'); sh.removeAttribute('opacity');
        // krycie na wypełnieniu i konturze, nie na grupie: grupa z kryciem to osobna warstwa wielkości całej wyspy
        for (const s of [...(sh.matches(SHAPES) ? [sh] : []), ...sh.querySelectorAll(SHAPES)]) {
          if (s.getAttribute('fill') !== 'none') s.setAttribute('fill', color);
          if (s.getAttribute('stroke') && s.getAttribute('stroke') !== 'none') s.setAttribute('stroke', color);
          s.setAttribute('fill-opacity', String(op * o)); s.setAttribute('stroke-opacity', String(op * o)); s.removeAttribute('opacity');
        }
        g.append(sh);
      }
      if (inner) inner.insertBefore(g, inner.firstChild); else el.before(g);
    }
    el.removeAttribute('filter');
  }
  // sąsiednie arkusze w tej samej masce: jedna maska (treść następnych przechodzi do pierwszej grupy)
  for (const parent of [copy, ...copy.querySelectorAll('g')]) {
    let prev: Element | null = null;
    for (const el of [...parent.children]) {
      const m = maskOf(el);
      if (m && prev && maskOf(prev) === m && !el.attributes.getNamedItem('transform')) {
        prev.firstElementChild!.append(...el.firstElementChild!.children);
        el.remove();
      } else prev = m ? el : null;
    }
  }
  return copy;
}

export interface Base {
  /** nakładka dostała nowy rozmiar (index.ts, po zatrzymaniu przybliżania): ostry wycinek po SETTLE ms */
  resized(): void;
  destroy(): void;
}

/**
 * Zamienia grupę `.fm-base` w `svg` na obraz pod nim. `wrap`: nakładka (pozycjonowana, w niej płótna obrazu),
 * `stage`: okno z przewijaniem, `vb`: viewBox mapy [x, y, w, h] w jednostkach mapy. `paint`: rysuje spód wprost na
 * płótnie (diorama, dio-paint.ts) zamiast z grupy `.fm-base`; grupa zostaje wtedy tylko na czas pierwszego obrazu.
 */
export function createBase(svg: SVGSVGElement, wrap: HTMLElement, stage: HTMLElement, vb: number[], paint?: BasePainter): Base | null {
  const group = svg.querySelector<SVGGElement>('.fm-base');
  if (!group || typeof XMLSerializer === 'undefined') return null;
  const [VX, VY, VW, VH] = vb;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  // definicje (filtry cieni, maski, przycięcia) i sama grupa, ze stylami wpisanymi wprost
  const defs = svg.querySelector('defs');
  const defsXml = defs ? new XMLSerializer().serializeToString(defs) : '';
  const bodyXml = paint ? '' : new XMLSerializer().serializeToString(unshadow(inlineClone(group, dpr), defs));

  let dead = false, seq = 0, timer = 0, low: Shot | null = null, high: Shot | null = null, pending: Shot | null = null;

  /** Wymiary płótna dla prostokąta `box` o szerokości `pw` pikseli, przycięte do `maxPx` pikseli i MAX_SIDE na bok. */
  function sizeOf(box: number[], pw: number, maxPx: number) {
    const [, , w, h] = box;
    const px = Math.max(1, Math.round(pw)), ph = Math.max(1, Math.round((pw * h) / w));
    const k = Math.min(1, MAX_SIDE / Math.max(px, ph), Math.sqrt(maxPx / (px * ph)));
    return [Math.max(1, Math.floor(px * k)), Math.max(1, Math.floor(ph * k))];
  }
  /** Rysuje prostokąt mapy `box` [x, y, w, h] na nowym płótnie o szerokości `pw` pikseli; null, gdy `live()` przestało
   *  być prawdą, zanim obraz był gotowy (mapa zamknięta albo nowszy wycinek). */
  async function draw(box: number[], pw: number, maxPx = MAX_PX, live = () => !dead) {
    const [x, y, w, h] = box;
    const [px, ph] = sizeOf(box, pw, maxPx);
    const c = document.createElement('canvas');
    c.width = px; c.height = ph;
    if (paint) {
      if (!(await paint(c, box, px / w, live)) || !live()) return null;
      return place(c, box);
    }
    const doc = `<svg xmlns="${NS}" viewBox="${x} ${y} ${w} ${h}" width="${px}" height="${ph}" preserveAspectRatio="none">${defsXml}${bodyXml}</svg>`;
    const url = URL.createObjectURL(new Blob([doc], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!live()) return null;
      c.getContext('2d')!.drawImage(img, 0, 0, px, ph);
      return place(c, box);
    } finally { URL.revokeObjectURL(url); }
  }
  /** Położenie obrazu w procentach nakładki: idzie za jej rozmiarem i skalą jak SVG. */
  function place(c: HTMLCanvasElement, [x, y, w, h]: number[]) {
    const pc = (v: number) => `${(v * 100).toFixed(4)}%`;
    c.className = 'fm-base-img';
    c.setAttribute('aria-hidden', 'true');
    c.style.left = pc((x - VX) / VW); c.style.top = pc((y - VY) / VH);
    c.style.width = pc(w / VW); c.style.height = pc(h / VH);
    return c;
  }

  /** Widok: prostokąt mapy widoczny w oknie (`view`) i z zapasem 10% (`box`), w jednostkach mapy, szerokość `box`
   *  w pikselach ekranu (`pw`) i potrzebne piksele na jednostkę mapy (`ppu`). */
  function visible() {
    const s = stage.getBoundingClientRect(), r = wrap.getBoundingClientRect();
    if (!r.width || !r.height || !s.width || !s.height) return null;
    const sx = VW / r.width, sy = VH / r.height, mx = s.width * 0.1, my = s.height * 0.1;
    const x = VX + (s.left - r.left) * sx, y = VY + (s.top - r.top) * sy;
    return {
      view: [x, y, s.width * sx, s.height * sy],
      box: [x - mx * sx, y - my * sy, (s.width + 2 * mx) * sx, (s.height + 2 * my) * sy],
      pw: (s.width + 2 * mx) * dpr, ppu: dpr / sx,
    };
  }
  const sharp = () => high?.c ?? null;
  /** Gęstość, jakiej wymaga widok `v`: pełna rozdzielczość ekranu, ale nie więcej, niż zmieści płótno wycinka (MAX_PX,
   *  MAX_SIDE). Bez tego na dużym ekranie (np. 2560 × 1440 przy DPR 2) przycięty wycinek nigdy nie wystarczał i rysował się
   *  od nowa po każdym przesunięciu. */
  const need = (v: NonNullable<ReturnType<typeof visible>>) => Math.min(v.ppu, sizeOf(v.box, v.pw, MAX_PX)[0] / v.box[2]);
  /** czy obraz `o` pokrywa widok `v` w wystarczającej rozdzielczości (z dokładnością do pół jednostki mapy na brzegach) */
  const fits = (o: Shot | null, v: NonNullable<ReturnType<typeof visible>>) => {
    if (!o || o.ppu < need(v) * ENOUGH) return false;
    const [x, y, w, h] = v.view, [bx, by, bw, bh] = o.box, e = 0.5;
    return x >= bx - e && y >= by - e && x + w <= bx + bw + e && y + h <= by + bh + e;
  };

  async function sharpen() {
    timer = 0;
    const v = visible();
    if (!v || dead) return;
    // to, co już jest albo właśnie się rysuje, wystarcza: bez nowego obrazu (patrz ENOUGH)
    if (fits(low, v) || fits(high, v) || fits(pending, v)) return;
    const my = ++seq, req: Shot = { c: null, box: v.box, ppu: need(v) };
    pending = req;
    try {
      const c = await draw(v.box, v.pw, MAX_PX, () => !dead && my === seq);
      if (!c || dead || my !== seq) return;
      high?.c?.remove(); high = { c, box: v.box, ppu: c.width / v.box[2] };
      wrap.insertBefore(c, svg);
    } catch (e) { console.warn('regions/flat: sharp base image failed', e); }
    finally { if (pending === req) pending = null; }
  }
  const schedule = () => {
    if (dead) return;
    clearTimeout(timer); timer = window.setTimeout(sharpen, SETTLE);
  };

  // rozmiar nakładki zmienia index.ts we własnym ResizeObserver (settleNow), więc mówi o nim przez resized(); obserwowana
  // tutaj nakładka dawała w WebKicie „ResizeObserver loop completed with undelivered notifications” (B-089)
  const ro = new ResizeObserver(schedule);
  ro.observe(stage);
  stage.addEventListener('scroll', schedule, { passive: true });

  // cała mapa z zapasem (sąsiedzi i morze poza viewBoxem bywają widoczne), piksel na piksel ekranu przy starcie
  (async () => {
    try {
      const box = [VX - VW * 0.6, VY - VH * 0.3, VW * 2.2, VH * 1.6];
      // szerokość nakładki bywa jeszcze nieustalona na starcie: bierzemy większą z nakładki i okna
      const cw = Math.max(wrap.getBoundingClientRect().width, stage.clientWidth), pw = Math.max(800, (cw / VW) * box[2] * dpr);
      // w trakcie rysowania liczy się jak rysowany wycinek: sharpen nie zaczyna drugiego obrazu tego samego widoku
      const req: Shot = { c: null, box, ppu: sizeOf(box, pw, LOW_PX)[0] / box[2] };
      pending = req;
      const c = await draw(box, pw, LOW_PX).finally(() => { if (pending === req) pending = null; });
      if (!c || dead) return;
      low = { c, box, ppu: c.width / box[2] };
      // pod ostrym wycinkiem, jeśli zdążył się narysować (funkcja: TS zawęża `high` do null)
      wrap.insertBefore(c, sharp() ?? svg);
      // obraz gotowy: grupa w SVG już niepotrzebna (zostaje w DOM, ukryta, na wypadek ponownego rysowania)
      group.style.display = 'none';
      schedule();
    } catch (e) { console.warn('regions/flat: base image failed, the map keeps drawing it in SVG', e); }
  })();

  return {
    resized: schedule,
    destroy() {
      dead = true; clearTimeout(timer); ro.disconnect(); stage.removeEventListener('scroll', schedule);
      low?.c?.remove(); high?.c?.remove();
    },
  };
}
