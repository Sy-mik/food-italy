// Spód z papieru całych Włoch (B-203, krok 1 z 3 podziału B-201; domyślny od B-209, ?relief=off wyłącza): wybrzeże i 5 arkuszy wysokości
// (scripts/flat-map/country.mjs → data/country-relief.json) w kamerze mapy kraju, pod regionami. Jedna grupa 7 ścieżek bez
// filtrów, przeliczana tylko przy zmianie rozmiaru okna (render()), nie w klatkach zoomu. Kolory jak .p0–.p5 map regionów.
// Moduł z danymi (~170 kB) ładuje main.ts dynamicznym import() poza główną paczką (loadRelief), dopiero gdy widać mapę kraju.
import type { GeoProjection } from 'd3-geo';
import data from './data/country-relief.json';
import abroad from './data/abroad.json'; // ląd sąsiednich państw, widoczny w fokusie regionu (.abroad w style.css)

const COLORS = ['#f0e1b6', '#dcd59c', '#bcbf7f', '#9ca566', '#7f8e52', '#66753f'];
type Rings = number[][][]; // wielokąty → pierścienie → [x0, y0, dx, dy, …] w setnych stopnia

function toPath(polys: Rings, projection: GeoProjection) {
  let d = '';
  for (const rings of polys) for (const r of rings) {
    let x = r[0], y = r[1];
    for (let k = 0; k < r.length; k += 2) {
      if (k) { x += r[k]; y += r[k + 1]; }
      const p = projection([x / 100, y / 100]);
      if (p) d += (k ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    }
    d += 'z';
  }
  return d;
}

/** Tworzy grupę przed `before` w `parent`; zwraca funkcję przerysowania po zmianie projekcji. */
export function createRelief(parent: SVGGElement, before: Element | null, projection: GeoProjection) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'relief-base');
  g.style.pointerEvents = 'none';
  parent.insertBefore(g, before);
  const layers = [data.coast, ...Object.values(data.bands), abroad] as Rings[];
  const paths = layers.map((_, i) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    if (COLORS[i]) p.setAttribute('fill', COLORS[i]); else p.setAttribute('class', 'abroad'); // na wierzchu: zakrywa spód wystający za granicę
    g.append(p);
    return p;
  });
  return () => layers.forEach((l, i) => paths[i].setAttribute('d', toPath(l, projection)));
}
