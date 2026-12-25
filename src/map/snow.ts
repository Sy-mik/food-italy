// Próba ?snow (B-270): śnieg nad Alpami na mapie kraju. Jak żywe morze (fun.ts): warstwa HTML poza #map, w ruchu tylko
// transform i opacity, a gest, region, lista i ograniczony ruch ją zatrzymują (klasy w fun.css). Warstwa leży nad mapą, więc
// płatek przed każdym spadaniem (jeszcze przezroczysty) dostaje nowe miejsce, wolne od nazw, herbów i dań.
import type { GeoProjection } from 'd3-geo';
import type { Fun } from './fun';
import './fun.css';
import './snow.css';

type LonLat = [number, number];
/** pas Alp po włoskiej stronie, od Liguryjskich po Julijskie: [przy granicy, od strony niziny] */
const ALPS: [LonLat, LonLat][] = [
  [[7.6, 44.2], [8, 44.35]], [[7.1, 44.5], [7.5, 44.65]], [[6.95, 45.1], [7.45, 45.2]], [[7, 45.7], [7.7, 45.55]], [[7.9, 45.85], [8.15, 45.7]], [[8.4, 46.2], [8.7, 45.9]],
  [[9, 45.8], [9, 45.7]], [[9.5, 46.2], [9.6, 45.85]], [[10.3, 46.4], [10.5, 45.85]], [[11.1, 46.75], [11.5, 46.05]], [[12.1, 46.8], [12.3, 46.1]], [[12.6, 46.5], [12.7, 46.15]], [[13.4, 46.4], [13.4, 46.2]],
];
const COUNT = 22;
/** ramka spadania jednego płatka (px), jak .snow-drop w snow.css */
const W = 12, H = 19;
const mix = (a: LonLat, b: LonLat, t: number): LonLat => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];

export function createSnow(svg: SVGSVGElement, projection: GeoProjection): Fun {
  const layer = document.createElement('div');
  layer.className = 'fun fun-over snow';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `<div class="fun-cam">${Array.from({ length: COUNT }, (_, i) => `<div class="snow-drop off"><i style="animation-duration:${6 + (i % 5)}s;animation-delay:${-((i * 3.7) % 10).toFixed(1)}s"></i></div>`).join('')}</div>`;
  svg.after(layer);
  const cam = layer.querySelector<HTMLElement>('.fun-cam')!, drops = [...layer.querySelectorAll<HTMLElement>('.snow-drop')];
  let size = 1;
  /** nowe miejsca dla płatków z `list`; `hitOnly`: tylko dla tych, które teraz coś zasłaniają */
  function place(list: HTMLElement[], hitOnly = false) {
    const o = cam.getBoundingClientRect(), k = o.width / cam.offsetWidth, w = W * size * k, h = H * size * k;
    if (!k || layer.classList.contains('near')) return;
    const names = [...svg.querySelectorAll('.labels text, .capitals > g, .map-layer > *, .origin-pin > *')]
      .filter((e) => e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true).map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    const free = (x: number, y: number, me: HTMLElement, others = true) => {
      const hits = (r: DOMRect) => x < r.right && x + w > r.left && y < r.bottom && y + h > r.top;
      return !names.some(hits) && !(others && drops.some((d) => d !== me && !d.classList.contains('off') && hits(d.getBoundingClientRect())));
    };
    for (const d of list) {
      const now = d.getBoundingClientRect();
      if (hitOnly && !d.classList.contains('off') && free(now.x, now.y, d, false)) continue;
      d.classList.add('off');
      for (let tries = 0; tries < 80; tries++) {
        const at = Math.random() * (ALPS.length - 1), n = Math.floor(at), a = ALPS[n], b = ALPS[n + 1];
        const deep = Math.random(), [px, py] = projection(mix(mix(a[0], a[1], deep), mix(b[0], b[1], deep), at - n))!;
        const x = px - (W / 2) * size, y = py - (H / 2) * size;
        if (!free(o.x + x * k, o.y + y * k, d)) continue;
        d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${size})`;
        d.classList.remove('off');
        break;
      }
    }
  }
  layer.addEventListener('animationiteration', (e) => place([(e.target as HTMLElement).parentElement!]));
  return {
    draw(width) {
      size = width < 600 ? 0.7 : 1;
      requestAnimationFrame(() => place(drops)); // po klatce, w której mapa ustawi nazwy
    },
    camera(t, near) {
      layer.classList.toggle('near', near);
      if (!near) cam.style.transform = `translate(${t.x}px,${t.y}px) scale(${t.k})`;
    },
    rest(on) {
      layer.classList.toggle('rest', on);
      if (!on) place(drops, true); // nazwy mają stały rozmiar na ekranie, więc po przybliżeniu leżą inaczej względem płatków
    },
  };
}
