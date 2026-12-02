// Płaskie animacje SVG pokazywane w panelu dla każdego kroku.
import './scene2d.css';
import svgMarkup from './scene2d.svg?raw';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag: string, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  return e;
};

export interface Scene2D {
  show(step: number): void;
  dispose(): void;
}

/** Wstawia rysunek do `host` i zwraca sterowanie scenami. */
export function mountScene2D(host: HTMLElement): Scene2D {
  host.innerHTML = svgMarkup;
  const svg = host.querySelector<SVGSVGElement>('svg')!;
  const scenes = [...svg.querySelectorAll<SVGGElement>('.scene')];
  const q = <T extends Element>(id: string) => svg.querySelector<T>(`#pr-${id}`)!;

  // Ten sam „losowy” układ przy każdym otwarciu.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Ziarna skrzepu w kotle (krok 4) i opadające ziarna (krok 5).
  const vatHalfWidth = (y: number) => 160 - (y - 235) * (100 / 150);
  const grains = (target: string, n: number, sink: boolean) => {
    const g = q<SVGGElement>(target);
    for (let i = 0; i < n; i++) {
      const y = 232 + rnd() * 150;
      const x = 400 + (rnd() * 2 - 1) * vatHalfWidth(y);
      const c = el('ellipse', {
        cx: x.toFixed(1), cy: y.toFixed(1), rx: 5, ry: 3.2, fill: '#fffaf0', stroke: '#c9b77a', 'stroke-width': 1,
        transform: `rotate(${Math.round(rnd() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})`,
      }) as SVGElement;
      if (sink) {
        c.setAttribute('class', 'sinker');
        c.style.setProperty('--dy', `${(395 - y).toFixed(0)}px`);
        c.style.setProperty('--d', `${(1 + rnd() * 1.2).toFixed(2)}s`);
      } else {
        c.setAttribute('class', 'grain');
        c.style.setProperty('--d', `${(0.4 + (i / n) * 3).toFixed(2)}s`);
      }
      g.appendChild(c);
    }
  };
  grains('grains4', 170, false);
  grains('grains5', 110, true);

  // Zbliżenie „ziaren ryżu” (krok 4).
  const rice = q<SVGGElement>('rice');
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 62;
    const x = 672 + Math.cos(a) * r, y = 132 + Math.sin(a) * r;
    rice.appendChild(el('ellipse', { cx: x.toFixed(1), cy: y.toFixed(1), rx: 9, ry: 4.5, transform: `rotate(${Math.round(rnd() * 180)} ${x.toFixed(1)} ${y.toFixed(1)})` }));
  }

  // Regały z kręgami (krok 9).
  const shelves = q<SVGGElement>('shelves');
  [50, 180, 310].forEach((top) => {
    for (let i = 0; i < 5; i++) {
      const x = 92 + i * 128, y = top + 40;
      const g = el('g', {});
      g.appendChild(el('path', { d: `M${x} ${y + 14} L${x} ${y + 56} A55 14 0 0 0 ${x + 110} ${y + 56} L${x + 110} ${y + 14} Z`, class: 'rind ink', fill: '#f1dc9c' }));
      g.appendChild(el('ellipse', { cx: x + 55, cy: y + 14, rx: 55, ry: 14, class: 'rind-top ink', fill: '#f7e8b8' }));
      shelves.appendChild(g);
    }
  });

  // Liczniki (dni w solance, miesiące dojrzewania).
  let frames: number[] = [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const runCounters = (scene: Element) => {
    frames.forEach(cancelAnimationFrame);
    frames = [];
    scene.querySelectorAll<SVGElement>('[data-count]').forEach((node) => {
      const to = Number(node.dataset.count), ms = Number(node.dataset.ms) || 2000, start = performance.now() + 400;
      if (reduce) { node.textContent = String(to); return; }
      node.textContent = '0';
      const tick = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - start) / ms));
        node.textContent = String(Math.round(p * to));
        if (p < 1) frames.push(requestAnimationFrame(tick));
      };
      frames.push(requestAnimationFrame(tick));
    });
  };

  return {
    show(step) {
      scenes.forEach((s) => s.classList.remove('active'));
      void svg.getBoundingClientRect(); // restart animacji CSS
      scenes[step]?.classList.add('active');
      if (scenes[step]) runCounters(scenes[step]);
    },
    dispose() {
      frames.forEach(cancelAnimationFrame);
      host.innerHTML = '';
    },
  };
}
