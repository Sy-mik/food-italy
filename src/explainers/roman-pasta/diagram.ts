// Rysunek rozłożonego dania: każda warstwa to grupa SVG, którą index.ts przesuwa i podświetla.
// Faktury (pieprz, ser, makaron) powstają z generatora z ziarnem, więc rysunek jest zawsze taki sam.
import { ORDER, PARTS, type DishKey, type PartId } from './content';

const NS = 'http://www.w3.org/2000/svg';
export const VIEW = { desktop: '0 0 1000 800', mobile: '226 34 508 766' };
const CX = 480;
const RX = 178;
const RY = 48;
// Paleta ilustracji (jedzenie), niezależna od tokenów interfejsu.
const COL = {
  ink: '#2a1c12', paper: '#fbf4e4', pasta: '#edc76e', pastaDark: '#c79a3f', pastaBase: '#e3b95f',
  meat: '#c4664a', fat: '#f6e6d2', crisp: '#8e3a1f', glaze: '#2f6f86',
};

type Attrs = Record<string, string | number>;
function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element): SVGElementTagNameMap[K] {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, String(attrs[k]));
  parent?.appendChild(n);
  return n;
}
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function inEllipse(r: () => number, rx: number, ry: number): [number, number] {
  const a = r() * Math.PI * 2;
  const d = Math.sqrt(r());
  return [Math.cos(a) * rx * d, Math.sin(a) * ry * d];
}

export interface Callout { g: SVGGElement; num: SVGTextElement; name: SVGTextElement; sub: SVGTextElement }
export interface Diagram {
  svg: SVGSVGElement;
  layers: Record<PartId, SVGGElement>;
  callouts: Record<PartId, Callout>;
  /** Pokazuje wariant warstwy właściwy dla dania (np. kształt makaronu). */
  showVariant(dish: DishKey): void;
  /** Sos carbonary na skali 0–100: surowy, kremowy (50, zwykły rysunek), ścięty. */
  setHeat(t: number): void;
  /** Pozycja i skala warstwy: rozłożona albo złożona na talerzu. */
  pos(id: PartId, plated: boolean): [x: number, y: number, scale: number];
}

let uid = 0;

export function buildDiagram(): Diagram {
  const prefix = `rp${++uid}-`;
  const svg = el('svg', { viewBox: VIEW.desktop, role: 'group', 'aria-label': 'Exploded diagram of the dish', class: 'rp-diagram' });
  const defs = el('defs', {}, svg);
  const note = el('text', { x: CX, y: 560, class: 'rp-plated-note' }, svg);
  note.textContent = 'Press “Take it apart” to see the layers';

  const layers = {} as Record<PartId, SVGGElement>;
  const variants: Partial<Record<PartId, Partial<Record<DishKey | '_', SVGGElement>>>> = {};

  const makeLayer = (id: PartId) => (layers[id] = el('g', { class: 'rp-layer', 'data-part': id, tabindex: 0, role: 'button' }));
  const sidePath = (rx: number, ry: number, t: number) =>
    `M${-rx},0 L${-rx},${t} A${rx},${ry} 0 0 0 ${rx},${t} L${rx},0 A${rx},${ry} 0 0 1 ${-rx},0 Z`;
  const disc = (g: Element, top: string, side: string, t: number) => {
    el('path', { d: sidePath(RX, RY, t), fill: side, stroke: COL.ink, 'stroke-width': 1.6, class: 'rp-side' }, g);
    el('ellipse', { rx: RX, ry: RY, fill: top, stroke: COL.ink, 'stroke-width': 1.6, class: 'rp-top' }, g);
  };
  /** Przezroczysta „płaszczyzna” dla warstw sypkich (pieprz, ser, guanciale). */
  const plane = (g: Element) =>
    el('ellipse', { rx: RX, ry: RY, fill: COL.paper, 'fill-opacity': 0.55, stroke: COL.ink, 'stroke-width': 1.2, 'stroke-dasharray': '5 5', class: 'rp-top rp-plane-edge' }, g);
  const clipped = (g: Element, id: string, rx = RX - 8, ry = RY - 5) => {
    const cp = el('clipPath', { id: prefix + id }, defs);
    el('ellipse', { rx, ry }, cp);
    return el('g', { 'clip-path': `url(#${prefix}${id})` }, g);
  };
  const ghost = (g: Element) =>
    el('ellipse', { rx: RX, ry: RY, fill: 'none', stroke: COL.ink, 'stroke-width': 1.3, 'stroke-dasharray': '3 6', class: 'rp-ghost' }, g);

  // --- miska
  {
    const g = makeLayer('bowl');
    const R = 222;
    const r = 52;
    el('path', { d: `M${-R},0 C${-R + 8},92 -120,118 -78,124 L78,124 C120,118 ${R - 8},92 ${R},0 Z`, fill: '#efe3c9', stroke: COL.ink, 'stroke-width': 1.8, class: 'rp-side' }, g);
    el('path', { d: `M${-R + 14},34 C-150,84 150,84 ${R - 14},34`, fill: 'none', stroke: COL.glaze, 'stroke-width': 5, class: 'rp-side' }, g);
    el('path', { d: `M${-R + 24},48 C-150,94 150,94 ${R - 24},48`, fill: 'none', stroke: COL.glaze, 'stroke-width': 1.5, class: 'rp-side' }, g);
    el('ellipse', { cy: 124, rx: 78, ry: 10, fill: '#e2d2b0', stroke: COL.ink, 'stroke-width': 1.5, class: 'rp-side' }, g);
    el('ellipse', { rx: R, ry: r, fill: COL.paper, stroke: COL.ink, 'stroke-width': 1.8, class: 'rp-top' }, g);
    el('ellipse', { rx: R - 30, ry: r - 9, fill: '#ece0c4', stroke: COL.ink, 'stroke-width': 1.1, class: 'rp-top' }, g);
    el('ellipse', { cx: -60, cy: -18, rx: 70, ry: 8, fill: '#fff', opacity: 0.5, class: 'rp-tex' }, g);
  }

  // --- woda z gotowania
  {
    const g = makeLayer('water');
    disc(g, '#bcd7dd', '#8fb6c0', 10);
    const tex = el('g', { class: 'rp-tex' }, clipped(g, 'water'));
    const r = rng(7);
    for (let i = 0; i < 4; i++) el('ellipse', { cx: -30 + i * 18, cy: 4, rx: 40 + i * 34, ry: 10 + i * 9, fill: 'none', stroke: '#fff', 'stroke-width': 1.4, opacity: 0.7 - i * 0.14 }, tex);
    for (let i = 0; i < 70; i++) {
      const [x, y] = inEllipse(r, RX - 12, RY - 6);
      el('circle', { cx: x, cy: y, r: 0.8 + r() * 1.8, fill: '#fff', opacity: 0.85 }, tex);
    }
  }

  // --- makaron: cztery kształty
  {
    const g = makeLayer('pasta');
    disc(g, COL.pastaBase, COL.pastaDark, 14);
    const c = clipped(g, 'pasta');
    const v: Partial<Record<DishKey, SVGGElement>> = {};
    const longPasta = (dish: DishKey, w: number, seed: number, hole: boolean, square: boolean) => {
      const tex = el('g', { class: 'rp-tex' }, c);
      const r = rng(seed);
      const cap = square ? 'square' : 'round';
      for (let i = 0; i < 34; i++) {
        const [x1, y1] = inEllipse(r, RX + 30, RY + 10);
        const [x2, y2] = inEllipse(r, RX + 30, RY + 10);
        const [c1x, c1y] = inEllipse(r, RX, RY);
        const [c2x, c2y] = inEllipse(r, RX, RY);
        const d = `M${x1},${y1} C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`;
        el('path', { d, fill: 'none', stroke: COL.ink, 'stroke-width': w + 2.4, 'stroke-linecap': cap }, tex);
        el('path', { d, fill: 'none', stroke: COL.pasta, 'stroke-width': w, 'stroke-linecap': cap }, tex);
        if (hole) el('path', { d, fill: 'none', stroke: COL.pastaDark, 'stroke-width': 1.6 }, tex);
        else el('path', { d, fill: 'none', stroke: '#fff3cf', 'stroke-width': w * 0.28, opacity: 0.8, transform: 'translate(-0.8,-0.8)' }, tex);
      }
      v[dish] = tex;
    };
    longPasta('cacio', 6, 11, false, true);
    longPasta('carbonara', 4, 23, false, false);
    longPasta('amatriciana', 7, 31, true, false);
    const tex = el('g', { class: 'rp-tex' }, c);
    const r = rng(5);
    for (let i = 0; i < 44; i++) {
      const [x, y] = inEllipse(r, RX - 10, RY - 4);
      const tube = el('g', { transform: `translate(${x},${y}) rotate(${r() * 180}) scale(1,${0.55 + r() * 0.3})` }, tex);
      el('rect', { x: -19, y: -8, width: 38, height: 16, rx: 3, fill: COL.pasta, stroke: COL.ink, 'stroke-width': 1.5 }, tube);
      for (let k = -12; k <= 12; k += 6) el('line', { x1: k, y1: -7, x2: k, y2: 7, stroke: COL.pastaDark, 'stroke-width': 1.2 }, tube);
      el('ellipse', { cx: 19, rx: 3.5, ry: 7.5, fill: '#a77a2c', stroke: COL.ink, 'stroke-width': 1.2 }, tube);
    }
    v.gricia = tex;
    variants.pasta = v;
  }

  // --- sos: cztery warianty
  let runny!: SVGGElement;
  let curds!: SVGGElement;
  {
    const g = makeLayer('sauce');
    const tops: Record<DishKey, [string, string]> = {
      cacio: ['#f1e6c4', '#d8c595'], gricia: ['#eedcae', '#cdb57a'], carbonara: ['#f0c443', '#c99a1f'], amatriciana: ['#c63c27', '#8f2416'],
    };
    const v: Partial<Record<DishKey, SVGGElement>> = {};
    ORDER.forEach((d, n) => {
      const tex = el('g', { class: 'rp-tex' }, g);
      disc(tex, tops[d][0], tops[d][1], 8);
      const c = clipped(tex, 'sauce-' + d);
      const r = rng(41 + n * 13);
      const spot = () => inEllipse(r, RX - 14, RY - 6);
      el('ellipse', { cx: -50, cy: -14, rx: 72, ry: 11, fill: '#fff', opacity: 0.45 }, c);
      el('ellipse', { cx: 70, cy: 18, rx: 34, ry: 6, fill: '#fff', opacity: 0.3 }, c);
      if (d === 'gricia' || d === 'amatriciana') {
        for (let i = 0; i < 26; i++) { const [x, y] = spot(); el('ellipse', { cx: x, cy: y, rx: 3 + r() * 5, ry: 1.6 + r() * 2, fill: '#f5b945', opacity: 0.55, stroke: '#c9861f', 'stroke-width': 0.6 }, c); }
      }
      if (d === 'amatriciana') {
        for (let i = 0; i < 22; i++) { const [x, y] = spot(); el('path', { d: `M${x},${y} q${4 + r() * 6},${-5 - r() * 3} ${10 + r() * 6},0 q-4,${5 + r() * 3} ${-10 - r() * 6},0`, fill: '#9e2516', opacity: 0.9 }, c); }
      }
      if (d === 'carbonara') {
        for (let i = 0; i < 30; i++) { const [x, y] = spot(); el('circle', { cx: x, cy: y, r: 1.5 + r() * 3, fill: '#f8d977', opacity: 0.9 }, c); }
        // za chłodno: rzadkie, smugi żółtka i nierozpuszczony ser
        runny = el('g', { class: 'rp-h-runny', opacity: 0 }, c);
        el('ellipse', { rx: RX, ry: RY, fill: '#f6e3a0' }, runny);
        for (let i = 0; i < 9; i++) { const [x, y] = spot(); el('ellipse', { cx: x, cy: y, rx: 16 + r() * 22, ry: 3 + r() * 5, fill: '#f0a91f', opacity: 0.75 }, runny); }
        for (let i = 0; i < 45; i++) { const [x, y] = spot(); el('path', { d: `M${x},${y} q3,-3 ${5 + r() * 5},0`, fill: 'none', stroke: '#fffaf0', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, runny); }
        // za gorąco: grudki jajka w wodnistym sosie i nitki sera
        curds = el('g', { class: 'rp-h-curds', opacity: 0 }, c);
        el('ellipse', { rx: RX, ry: RY, fill: '#d9b765' }, curds);
        for (let i = 0; i < 60; i++) {
          const [x, y] = spot();
          const s = 7 + r() * 9;
          el('path', { d: `M${x - s},${y} q${s * 0.1},${-s * 0.8} ${s * 0.8},${-s * 0.55} q${s * 0.7},${-s * 0.35} ${s},${s * 0.3} q${s * 0.4},${s * 0.6} ${-s * 0.5},${s * 0.65} q${-s},${s * 0.4} ${-s * 1.3},${-s * 0.4} Z`, fill: i % 3 ? '#f7d662' : '#fbe9a6', stroke: '#a9781b', 'stroke-width': 1.3 }, curds);
        }
        for (let i = 0; i < 14; i++) { const [x, y] = spot(); el('path', { d: `M${x},${y} q${10 + r() * 8},${-6 - r() * 5} ${22 + r() * 12},${2 - r() * 4}`, fill: 'none', stroke: '#fff8e2', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, curds); }
      }
      if (d === 'cacio') {
        for (let i = 0; i < 40; i++) { const [x, y] = spot(); el('circle', { cx: x, cy: y, r: 0.8 + r() * 1.2, fill: COL.ink, opacity: 0.55 }, c); }
      }
      v[d] = tex;
    });
    variants.sauce = v;
  }

  // --- guanciale
  {
    const g = makeLayer('guanciale');
    plane(g);
    const tex = el('g', { class: 'rp-tex' }, clipped(g, 'guanciale', RX - 6, RY - 2));
    const r = rng(91);
    for (let i = 0; i < 30; i++) {
      const [x, y] = inEllipse(r, RX - 18, RY - 8);
      const p = el('g', { transform: `translate(${x},${y}) rotate(${-30 + r() * 60}) scale(1,.7)` }, tex);
      el('rect', { x: -14, y: -7, width: 28, height: 14, rx: 2.5, fill: COL.meat, stroke: COL.crisp, 'stroke-width': 1.6 }, p);
      el('rect', { x: -14, y: -7, width: 28, height: 6, rx: 2.5, fill: COL.fat, stroke: COL.crisp, 'stroke-width': 1.2 }, p);
    }
  }

  // --- wino (kropla obok guanciale)
  const DROP = 'M0,-34 C10,-18 22,-4 22,10 A22,22 0 0 1 -22,10 C-22,-4 -10,-18 0,-34 Z';
  {
    const g = makeLayer('wine');
    const tex = el('g', { class: 'rp-tex' }, g);
    el('path', { d: DROP, fill: '#eadf8f', stroke: COL.ink, 'stroke-width': 1.6 }, tex);
    el('path', { d: 'M-10,2 C-12,10 -8,18 -2,20', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 }, tex);
  }

  // --- pecorino
  {
    const g = makeLayer('pecorino');
    plane(g);
    const tex = el('g', { class: 'rp-tex' }, clipped(g, 'pecorino', RX - 6, RY - 2));
    const r = rng(55);
    for (let i = 0; i < 120; i++) {
      const [x, y] = inEllipse(r, RX - 12, RY - 5);
      const a = r() * Math.PI;
      const l = 6 + r() * 9;
      const dx = Math.cos(a) * l;
      const d = `M${x},${y} q${dx / 2},${-3 - r() * 3} ${dx},${Math.sin(a) * l * 0.5}`;
      el('path', { d, fill: 'none', stroke: '#b9a678', 'stroke-width': 4.4, 'stroke-linecap': 'round' }, tex);
      el('path', { d, fill: 'none', stroke: '#fbf3dc', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, tex);
    }
  }

  // --- pieprz (w amatricianie z płatkami chili)
  {
    const g = makeLayer('pepper');
    plane(g);
    const c = clipped(g, 'pepper', RX - 6, RY - 2);
    const v: Partial<Record<DishKey | '_', SVGGElement>> = {};
    for (const kind of ['_', 'amatriciana'] as const) {
      const tex = el('g', { class: 'rp-tex' }, c);
      const r = rng(kind === '_' ? 3 : 4);
      for (let i = 0; i < 160; i++) {
        const [x, y] = inEllipse(r, RX - 10, RY - 4);
        const s = 1.4 + r() * 2.8;
        const a = r() * 6;
        const chilli = kind === 'amatriciana' && i % 3 === 0;
        el('path', {
          d: `M${x + Math.cos(a) * s},${y + Math.sin(a) * s} L${x + Math.cos(a + 2.2) * s},${y + Math.sin(a + 2.2) * s} L${x + Math.cos(a + 4.1) * s * 0.8},${y + Math.sin(a + 4.1) * s * 0.8} Z`,
          fill: chilli ? '#c8321c' : i % 4 ? COL.ink : '#5a4330',
        }, tex);
      }
      v[kind] = tex;
    }
    variants.pepper = v;
  }

  // kontur „tej warstwy tu nie ma” i obrys, który jest też polem kliknięcia
  for (const p of PARTS) {
    const g = layers[p.id];
    if (p.id === 'wine') {
      el('path', { d: DROP, fill: 'none', stroke: COL.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 4', class: 'rp-ghost' }, g);
      el('path', { d: DROP, class: 'rp-outline' }, g);
    } else if (p.id === 'bowl') {
      ghost(g);
      el('path', { d: 'M-222,0 C-214,92 -120,118 -78,124 L78,124 C120,118 214,92 222,0', class: 'rp-outline' }, g);
      el('ellipse', { rx: 224, ry: 54, class: 'rp-outline' }, g);
    } else {
      ghost(g);
      el('ellipse', { rx: RX + 2, ry: RY + 2, class: 'rp-outline' }, g);
    }
  }

  // warstwy malujemy od dołu, żeby góra stosu była z przodu
  const root = el('g', {}, svg);
  for (const id of ['bowl', 'water', 'pasta', 'sauce', 'guanciale', 'wine', 'pecorino', 'pepper'] as const) root.appendChild(layers[id]);

  // --- podpisy z liniami odnoszącymi
  const callouts = {} as Record<PartId, Callout>;
  const calloutRoot = el('g', {}, svg);
  for (const p of PARTS) {
    const g = el('g', { class: 'rp-callout', 'data-part': p.id }, calloutRoot);
    const L = p.side === 'L';
    const ly = p.y - 18;
    let ax = CX + (L ? -118 : 118);
    let ay = p.y + 8;
    let ex = CX + (L ? -(RX + 24) : RX + 24);
    if (p.id === 'wine') { ax = CX + RX + 30; ay = 228; ex = CX + RX + 60; }
    if (p.id === 'bowl') { ax = CX - 150; ay = p.y + 40; }
    const bx = L ? 262 : 698;
    const tx = L ? bx - 26 : bx + 26;
    const anchor = L ? 'end' : 'start';
    el('polyline', { points: `${ax},${ay} ${ex},${ly} ${bx + (L ? 16 : -16)},${ly}`, class: 'rp-leader' }, g);
    el('circle', { cx: ax, cy: ay, r: 3.5, class: 'rp-dot' }, g);
    const bg = el('g', { class: 'rp-badge-g' }, g);
    el('circle', { cx: bx, cy: ly, r: 16, class: 'rp-badge' }, bg);
    const num = el('text', { x: bx, y: ly + 1, class: 'rp-num' }, bg);
    const name = el('text', { x: tx, y: ly + 2, class: 'rp-name', 'text-anchor': anchor }, g);
    const sub = el('text', { x: tx, y: ly + 26, class: 'rp-sub', 'text-anchor': anchor }, g);
    el('rect', { x: L ? 10 : bx - 20, y: ly - 26, width: L ? bx + 10 : 300, height: 60, class: 'rp-hit' }, g);
    callouts[p.id] = { g, num, name, sub };
  }

  const PLATED_Y: Record<PartId, number> = { bowl: 360, water: 350, pasta: 346, sauce: 342, guanciale: 338, wine: 338, pecorino: 335, pepper: 332 };

  return {
    svg,
    layers,
    callouts,
    showVariant(dish) {
      for (const set of Object.values(variants)) {
        const want = set[dish] ? dish : '_';
        for (const [k, node] of Object.entries(set)) node.style.display = k === want ? '' : 'none';
      }
    },
    setHeat(t) {
      const ramp = (v: number) => String(Math.min(1, Math.max(0, v)));
      runny.setAttribute('opacity', ramp((45 - t) / 20));
      curds.setAttribute('opacity', ramp((t - 55) / 20));
    },
    pos(id, plated) {
      if (id === 'wine') return plated ? [CX + 40, PLATED_Y.wine, 0.6] : [CX + RX + 10, 222, 1];
      if (!plated) return [CX, PARTS.find((p) => p.id === id)!.y, 1];
      return [CX, PLATED_Y[id], id === 'bowl' ? 1 : 0.9];
    },
  };
}
