// Próba ?fun (B-250): żywe morze na mapie kraju. Wszystko, co się rusza, leży poza #map: ruch w samym SVG przerysowywałby
// całą mapę w każdej klatce. Pod mapą (.fun-under) są fale, płycizna z pianą i statki, więc ląd, nazwy i dania zawsze je
// zasłaniają; nad mapą (.fun-over) tylko dym Etny. Animacje CSS zmieniają wyłącznie transform i opacity (fun.css).
import type { GeoProjection } from 'd3-geo';
import type { ZoomTransform } from 'd3-zoom';
import relief from './data/country-relief.json';
import paper from './data/country-paper.json';
import landUrl from './data/country-paper-land.webp';
import seaUrl from './data/country-paper-sea.webp';
import './fun.css';

type LonLat = [number, number];
type Ship = { name: string; art: keyof typeof ART; /** czas całej trasy (s) */ sec: number; /** miejsce na trasie przy starcie, 0–1 */ at: number; loop?: boolean; path: LonLat[] };
/** Trasy schematyczne: promy między prawdziwymi portami (tam i z powrotem), łodzie w kółko (`loop`). Statek nie wpływa na
 *  ląd: pilnuje tego scripts/check-fun.mjs. */
export const SHIPS: Ship[] = [
  { name: 'Napoli–Palermo', art: 'ferry', sec: 150, at: 0.2, path: [[14.2, 40.76], [14.08, 40.6], [13.6, 39.3], [13.4, 38.2]] },
  { name: 'Civitavecchia–Olbia', art: 'ferry', sec: 130, at: 0.3, path: [[11.74, 42.07], [10.8, 41.5], [9.72, 41]] },
  { name: 'Ancona–Split', art: 'ferry', sec: 140, at: 0.35, path: [[13.52, 43.66], [14.6, 43.5], [16.1, 43.35]] },
  { name: 'San Benedetto', art: 'fish', sec: 120, at: 0.1, loop: true, path: [[14.3, 42.95], [15.1, 42.75], [15.4, 42.5], [14.7, 42.65]] },
  { name: 'Mazara del Vallo', art: 'fish', sec: 130, at: 0.6, loop: true, path: [[12.4, 37.4], [12.1, 37], [12.9, 36.6], [13.2, 36.95]] },
  { name: 'Liguria', art: 'sail', sec: 140, at: 0.6, loop: true, path: [[8.6, 43.85], [9.3, 43.95], [9.5, 43.5], [8.7, 43.4]] },
  { name: 'Golfo di Taranto', art: 'sail', sec: 150, at: 0.5, loop: true, path: [[17.3, 40.1], [17.7, 39.7], [18.3, 39.3], [17.6, 39.2]] },
];
/** papierowy ląd i morze (?fun=paper) do tego przybliżenia: dalej jest fokus regionu z własnym spodem, a obraz robi się miękki */
const PAPER_K = 4;
const ETNA: LonLat = [14.995, 37.75];

// rysunki dziobem w prawo, linia wody na y = 0; wzór łodzi: `boat` i `fishBoat` w regions/flat/art.ts (tamte kolory są w flat.css planszy)
const wake = '<path d="M-15 2.5q-5 2-10 .5M-14 5q-7 2-13 0" fill="none" stroke="#fbf4e4" stroke-width="1" stroke-linecap="round" opacity=".7"/>';
// dym i kołysanie to elementy HTML: animację wewnątrz <svg> przeglądarka liczy w głównym wątku
const puffs = (cls: string) => [0, 1, 2].map((i) => `<i class="${cls}" style="animation-delay:${-i * 1.3}s"></i>`).join('');
const ART = {
  ferry: `${wake}<g stroke="#2a1c12" stroke-width=".9" stroke-linejoin="round"><path fill="#b8321f" d="M-5-7v-6h4.500v6z"/><path fill="#fbf4e4" d="M-11-3v-4.500H7L9.500-3z"/><path fill="#2a1c12" d="M-15-3h31l-4 7h-24z"/></g><path d="M-14 0h27.500" stroke="#fbf4e4" stroke-width="1"/><path d="M-8-5h13" stroke="#2f6f86" stroke-width="1.300" stroke-dasharray="1.500 1.700"/>`,
  fish: `${wake}<g stroke="#2a1c12" stroke-width=".9" stroke-linejoin="round"><path fill="#a9713a" d="M-12-2h23l-3 6h-17z"/><path fill="#b8321f" d="M-12-2h23l-.700 1.600h-21.800z"/><path fill="#fbf4e4" d="M-6-2v-6h6.500v6z"/><path fill="none" d="M4-2v-11M4-12L-11-3"/></g>`,
  sail: `<g stroke="#2a1c12" stroke-width=".9" stroke-linejoin="round"><path fill="#a9713a" d="M-11-1h22l-4 5H-7z"/><path fill="#fbf4e4" d="M0-2v-19L11-2z"/><path fill="#e0a526" d="M-1.500-2L-9-2l7.500-14z"/></g>`,
};

/** Wybrzeże bez granicy lądowej, inaczej piana szłaby przez Alpy: z największego pierścienia zostaje odcinek
 *  Ventimiglia → Muggia biegnący południem. W stopniach; wyspy w całości. */
export function shoreline(): { pts: LonLat[]; closed: boolean }[] {
  const rings = (relief.coast as number[][][]).map(([r]) => {
    const pts: LonLat[] = [];
    let x = 0, y = 0;
    for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push([x / 100, y / 100]); }
    return pts;
  }).sort((a, b) => b.length - a.length);
  const main = rings.shift()!;
  const near = ([lo, la]: LonLat) => main.reduce((best, p, i) => (Math.hypot(p[0] - lo, p[1] - la) < Math.hypot(main[best][0] - lo, main[best][1] - la) ? i : best), 0);
  const a = near([7.53, 43.78]), b = near([13.75, 45.6]);
  const arc = (i: number, j: number) => (i <= j ? main.slice(i, j + 1) : [...main.slice(i), ...main.slice(0, j + 1)]);
  const south = [arc(a, b), arc(b, a)].sort((p, q) => Math.min(...p.map((c) => c[1])) - Math.min(...q.map((c) => c[1])))[0];
  return [{ pts: south, closed: false }, ...rings.map((pts) => ({ pts, closed: true }))];
}

/** Trasa jako @keyframes w px mapy przy k = 1. Statek płynie równo, w porcie chwilę stoi i zawraca dziobem do przodu. */
function voyage(s: Ship, i: number, projection: GeoProjection, size: number) {
  const out = s.path.map((c) => projection(c)!);
  const pts = s.loop ? [...out, out[0]] : [...out, ...out.slice(0, -1).reverse()];
  const len = pts.slice(1).map((p, j) => Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]));
  const total = len.reduce((a, b) => a + b, 0), hold = s.loop ? 0 : 4;
  const frames: string[] = [];
  let run = 0;
  len.forEach((l, j) => {
    const [p, q] = [pts[j], pts[j + 1]], flip = q[0] < p[0] ? -size : size;
    // po zwrocie w porcie (połowa trasy) postój; 0,01% odstępu między klatkami to odwrócenie w miejscu
    const pct = (r: number, late: boolean) => (r / total) * (100 - 2 * hold) + (r > total / 2 + 0.01 || (late && r > total / 2 - 0.01) ? hold : 0);
    const at = ([x, y]: number[], t: number) => frames.push(`${t.toFixed(3)}%{transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${flip},${size})}`);
    at(p, pct(run, true) + 0.01);
    run += l;
    at(q, pct(run, false));
  });
  // brakujące 0% i 100% (postój w porcie startowym): przeglądarka wzięłaby transform none, czyli róg mapy
  const first = frames[0].replace(/^[^{]+/, '0%'), last = frames.at(-1)!.replace(/^[^{]+/, '100%');
  return `@keyframes fun-ship-${i}{${first}${frames.join('')}${last}}`;
}

export interface Fun {
  /** po zmianie rozmiaru okna (nowy rzut) */
  draw(width: number, height: number): void;
  /** krok kamery; `near`: za blisko na widok kraju, statki i dym znikają, a fale stoją */
  camera(t: ZoomTransform, near: boolean): void;
  /** gest albo lot kamery: ruch stoi */
  rest(on: boolean): void;
}

export function createFun(svg: SVGSVGElement, projection: GeoProjection, asPaper = false): Fun {
  const layer = (cls: string, html: string) => {
    const el = document.createElement('div');
    el.className = `fun ${cls}`;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = html;
    return el;
  };
  const ships = SHIPS.map((s, i) => `<div class="fun-ship" style="animation:fun-ship-${i} ${s.sec}s linear ${-s.at * s.sec}s infinite">${s.art === 'ferry' ? puffs('fun-puff') : ''}<svg viewBox="-30 -24 60 32" style="animation-delay:${-i * 0.7}s">${ART[s.art]}</svg></div>`).join('');
  const under = layer('fun-under', `<div class="fun-waves"><div></div></div>${asPaper ? '<div class="fun-cam fun-sea-cam"></div>' : ''}<div class="fun-cam"><svg class="fun-shore"><path class="fun-shoal wide"/><path class="fun-shoal"/></svg><svg class="fun-shore fun-foam"><path/></svg>${ships}</div>`);
  const over = layer('fun-over', `<div class="fun-cam"><div class="fun-etna">${puffs('fun-plume')}</div></div>`);
  const style = document.createElement('style');
  under.append(style);
  svg.before(under);
  svg.after(over);
  const waves = under.querySelector<HTMLElement>('.fun-waves')!, cams = [under, over].map((l) => l.querySelector<HTMLElement>('.fun-cam:not(.fun-sea-cam)')!);
  const seaCam = under.querySelector<HTMLElement>('.fun-sea-cam');
  const etna = over.querySelector<HTMLElement>('.fun-etna')!, shore = shoreline();
  // ?fun=paper: pasy morza pod statkami, ląd w #map nad ścieżkami spodu kraju (.relief-base), które zostają na bliskie
  // przybliżenie. Zanim oba obrazy dojdą (albo gdy się nie wczytają), mapa wygląda jak przy samym ?fun.
  let sea: HTMLImageElement | null = null, land: SVGImageElement | null = null, paperOut = false;
  const showPaper = () => { const on = !!land && !paperOut; svg.classList.toggle('paper', on); under.classList.toggle('on-paper', on); };
  if (asPaper) {
    const imgs = [seaUrl, landUrl].map((src) => Object.assign(new Image(), { src, alt: '' }));
    void Promise.all(imgs.map((i) => i.decode())).then(() => {
      sea = imgs[0]; sea.className = 'fun-sea';
      seaCam!.append(sea);
      land = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      land.setAttribute('class', 'fun-land'); land.setAttribute('href', landUrl); land.setAttribute('preserveAspectRatio', 'none');
      svg.querySelector('.relief-base')!.after(land);
      placePaper(); showPaper();
    }).catch((e) => console.warn('fun: paper images failed to load', e));
  }
  /** nowy rzut różni się od rzutu obrazów tylko skalą i przesunięciem */
  function placePaper() {
    if (!sea || !land) return;
    const a = projection.scale() / paper.scale, [tx, ty] = projection.translate(), [x, y, w, h] = paper.box;
    const at = { x: tx + a * x, y: ty + a * y, width: a * w, height: a * h };
    for (const [k, v] of Object.entries(at)) land.setAttribute(k, String(v));
    Object.assign(sea.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.width}px`, height: `${at.height}px` });
  }
  const both = (cls: string, on: boolean) => { under.classList.toggle(cls, on); over.classList.toggle(cls, on); };
  return {
    draw(width, height) {
      placePaper();
      const d = shore.map(({ pts, closed }) => `M${pts.map((c) => projection(c)!.map((v) => v.toFixed(1)).join(' ')).join('L')}${closed ? 'z' : ''}`).join('');
      under.querySelectorAll('.fun-shore').forEach((s) => { s.setAttribute('width', String(width)); s.setAttribute('height', String(height)); });
      under.querySelectorAll('.fun-shore path').forEach((p) => p.setAttribute('d', d));
      const size = width < 600 ? 0.7 : 1, [x, y] = projection(ETNA)!;
      style.textContent = SHIPS.map((s, i) => voyage(s, i, projection, size)).join('\n');
      etna.style.transform = `translate(${x}px,${y}px) scale(${size * 1.5})`;
      under.style.setProperty('--fun-size', String(size)); // węższa płycizna na telefonie, inaczej zalewa małe wyspy
    },
    camera(t, near) {
      both('near', near);
      if (seaCam && t.k >= PAPER_K !== paperOut) { paperOut = !paperOut; showPaper(); }
      // deseń fal ma stały rozmiar na ekranie i jest zaczepiony o mapę (kafel 26 × 12), jak #waves w main.ts
      waves.style.transform = `translate(${t.x % 26}px,${t.y % 12}px)`;
      const at = `translate(${t.x}px,${t.y}px) scale(${t.k})`;
      if (!near) for (const c of cams) c.style.transform = at;
      if (seaCam && !paperOut) seaCam.style.transform = at;
    },
    rest(on) { both('rest', on); },
  };
}
