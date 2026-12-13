// Spód mapy z papieru jako obraz (13 grudnia 2026). Morze, płycizna, arkusze wysokości z cieniami i granica to największe
// i najbardziej złożone kształty mapy; Firefox rysował je od nowa w każdej klatce przybliżania (Szymon testował gładzikiem:
// płynnie było tylko bez cieni). Teraz ta część (grupa .fm-base w SVG mapy) rysuje się do bitmapy:
//  - raz na start: cała mapa z zapasem dookoła w niższej rozdzielczości (`low`), widać ją w trakcie gestu i przesuwania;
//  - po każdym zatrzymaniu (zmiana rozmiaru nakładki, koniec przewijania): ostry wycinek tego, co widać (`high`).
// W trakcie gestu płótna skalują się razem z nakładką jak obraz, więc nic się nie przelicza. Wygląd zostaje oryginalny,
// z miękkimi cieniami feDropShadow (przeglądarka liczy je raz na obraz, nie co klatkę). Napisy, naklejki i ruch zostają
// w SVG nad obrazem. Gdy obraz się nie uda (np. przeglądarka nie narysuje SVG na płótnie), grupa zostaje w SVG jak dawniej.

const NS = 'http://www.w3.org/2000/svg';
/** najwięcej pikseli jednego płótna (pamięć: 4 bajty na piksel) */
const MAX_PX = 12e6, MAX_SIDE = 8192;
/** mniej pikseli dla obrazu całej mapy: rysuje się raz na start, na głównym wątku, a ostry wycinek i tak go przykrywa */
const LOW_PX = 6e6;
/** po ilu ms bez zmian rysuje się ostry wycinek */
const SETTLE = 160;

/** Style z klas (flat.css) wpisane wprost: obraz SVG nie widzi arkuszy stylów strony. `dpr`: piksele obrazu na piksel CSS,
 *  dla kresek bez skalowania (vector-effect: non-scaling-stroke, np. granica), które w obrazie liczą się w jego pikselach. */
function inlined(src: Element, dpr: number) {
  return new XMLSerializer().serializeToString(inlineClone(src, dpr));
}
/** Kopia `src` ze stylami wpisanymi wprost (jak inlined, bez serializacji); też do winiet wypalanych w canvas.ts. */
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

export interface Base { destroy(): void }

/**
 * Zamienia grupę `.fm-base` w `svg` na obraz pod nim. `wrap`: nakładka (pozycjonowana, w niej płótna obrazu),
 * `stage`: okno z przewijaniem, `vb`: viewBox mapy [x, y, w, h] w jednostkach mapy.
 */
export function createBase(svg: SVGSVGElement, wrap: HTMLElement, stage: HTMLElement, vb: number[]): Base | null {
  const group = svg.querySelector<SVGGElement>('.fm-base');
  if (!group || typeof XMLSerializer === 'undefined') return null;
  const [VX, VY, VW, VH] = vb;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  // definicje (filtry cieni, maski, przycięcia) i sama grupa, ze stylami wpisanymi wprost
  const defs = svg.querySelector('defs');
  const defsXml = defs ? new XMLSerializer().serializeToString(defs) : '';
  const bodyXml = inlined(group, dpr);

  let dead = false, seq = 0, timer = 0, low: HTMLCanvasElement | null = null, high: HTMLCanvasElement | null = null;

  /** Rysuje prostokąt mapy `box` [x, y, w, h] na nowym płótnie o szerokości `pw` pikseli. */
  async function draw(box: number[], pw: number, maxPx = MAX_PX) {
    const [x, y, w, h] = box;
    let px = Math.max(1, Math.round(pw)), ph = Math.max(1, Math.round((pw * h) / w));
    const k = Math.min(1, MAX_SIDE / Math.max(px, ph), Math.sqrt(maxPx / (px * ph)));
    px = Math.max(1, Math.floor(px * k)); ph = Math.max(1, Math.floor(ph * k));
    const doc = `<svg xmlns="${NS}" viewBox="${x} ${y} ${w} ${h}" width="${px}" height="${ph}" preserveAspectRatio="none">${defsXml}${bodyXml}</svg>`;
    const url = URL.createObjectURL(new Blob([doc], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = px; c.height = ph;
      c.getContext('2d')!.drawImage(img, 0, 0, px, ph);
      c.className = 'fm-base-img';
      c.setAttribute('aria-hidden', 'true');
      // położenie w procentach nakładki: idzie za jej rozmiarem i skalą jak SVG
      const pc = (v: number) => `${(v * 100).toFixed(4)}%`;
      c.style.left = pc((x - VX) / VW); c.style.top = pc((y - VY) / VH);
      c.style.width = pc(w / VW); c.style.height = pc(h / VH);
      return c;
    } finally { URL.revokeObjectURL(url); }
  }

  /** Prostokąt mapy widoczny w oknie, z zapasem 10%, w jednostkach mapy, i jego szerokość w pikselach ekranu. */
  function visible(): [number[], number] | null {
    const s = stage.getBoundingClientRect(), r = wrap.getBoundingClientRect();
    if (!r.width || !r.height || !s.width || !s.height) return null;
    const sx = VW / r.width, sy = VH / r.height, mx = s.width * 0.1, my = s.height * 0.1;
    const x = VX + (s.left - mx - r.left) * sx, y = VY + (s.top - my - r.top) * sy;
    return [[x, y, (s.width + 2 * mx) * sx, (s.height + 2 * my) * sy], (s.width + 2 * mx) * dpr];
  }

  async function sharpen() {
    timer = 0;
    const v = visible();
    if (!v || dead) return;
    const my = ++seq;
    try {
      const c = await draw(v[0], v[1]);
      if (dead || my !== seq) return;
      high?.remove(); high = c;
      wrap.insertBefore(c, svg);
    } catch (e) { console.warn('regions/flat: sharp base image failed', e); }
  }
  const schedule = () => { if (dead) return; clearTimeout(timer); timer = window.setTimeout(sharpen, SETTLE); };

  const ro = new ResizeObserver(schedule);
  ro.observe(wrap); ro.observe(stage);
  stage.addEventListener('scroll', schedule, { passive: true });

  // cała mapa z zapasem (sąsiedzi i morze poza viewBoxem bywają widoczne), piksel na piksel ekranu przy starcie
  (async () => {
    try {
      const box = [VX - VW * 0.6, VY - VH * 0.3, VW * 2.2, VH * 1.6];
      // szerokość nakładki bywa jeszcze nieustalona na starcie: bierzemy większą z nakładki i okna
      const cw = Math.max(wrap.getBoundingClientRect().width, stage.clientWidth), pw = Math.max(800, (cw / VW) * box[2] * dpr);
      const c = await draw(box, pw, LOW_PX);
      if (dead) return;
      low = c;
      wrap.insertBefore(c, high ?? svg);
      // obraz gotowy: grupa w SVG już niepotrzebna (zostaje w DOM, ukryta, na wypadek ponownego rysowania)
      group.style.display = 'none';
      schedule();
    } catch (e) { console.warn('regions/flat: base image failed, the map keeps drawing it in SVG', e); }
  })();

  return {
    destroy() {
      dead = true; clearTimeout(timer); ro.disconnect(); stage.removeEventListener('scroll', schedule);
      low?.remove(); high?.remove();
    },
  };
}
