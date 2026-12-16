// Karuzela modułu „Taste borders” (M5, src/explainers/borders): jedna soczewka granic smaku na kanał.
// Przykład: soczewka „arancina” (Sycylia). Slajd 1: mapa soczewki z rozmytymi strefami i legendą; 2: zachód (arancina),
// 3: wschód (arancino), 4: środek wyspy, gdzie nie wiemy, i co mówi Accademia della Crusca. Każde twierdzenie ma tag
// pewności modułu (Source, General knowledge, Simplified, Not checked) i nazwę źródła; teksty z data.ts, nic nie dopisujemy.
// Mapę rysuje sam moduł: montujemy objaśnienie poza kadrem (mount z index.ts, soczewka przez ctx.dishId), czekamy na mapę
// z geodanych, przenosimy jej <svg> na slajd i odmontowujemy objaśnienie. Pinezek, trasy i skutera na mapie nie ma:
// ich ikonki 8-bit skalowałyby się razem z mapą o ułamek, a pixel art skalujemy tylko całkowicie (ikonki są w tekście,
// 96 px = 8 × piksel ikonki). Slajdy 2–4 są ułożone pod soczewkę arancina (strony zachód/wschód, notatki prowincji
// i wybrane wpisy evidence); inna soczewka wymaga własnego układu slajdów. Eksport: npm run export:carousel -- borders.
import '../src/tokens.css';
import '../src/explainers/borders/borders.css';
import './carousel.css';
import './module-carousel.css';
import { mount } from '../src/explainers/borders';
import { LENSES, S, TAGTXT, type SourceKey, type Tag } from '../src/explainers/borders/data';
import { spriteImg } from '../src/explainers/borders/sprites';
import { esc, renderModuleCarousel, slot } from './module-carousel';

const LENS = 'arancina';
const L = LENSES.find((l) => l.id === LENS)!;
/** największy kadr mapy na slajdzie (px) */
const MAP_W = 936, MAP_H = 620;

const tag = (t: Tag) => `<span class="tb-tag tb-${t}">${TAGTXT[t]}</span>`;
const src = (k?: SourceKey) => (k ? ` <span class="mc-tb-from">${esc(S[k].label)}</span>` : '');
const claim = (t: Tag, text: string, k?: SourceKey) => `<li>${tag(t)}<p class="m-text">${text}${src(k)}</p></li>`;

/** Mapa soczewki narysowana przez moduł; kadr na strefy soczewki. */
async function lensMap(): Promise<SVGSVGElement> {
  const root = document.createElement('div');
  root.className = 'work';
  document.body.append(root);
  const unmount = mount(root, () => {}, { dishId: L.id });
  try {
    const t0 = performance.now();
    let svg: SVGSVGElement | null = null;
    while (!(svg = root.querySelector<SVGSVGElement>('svg.tb-map'))?.querySelector('.tb-zones')) {
      if (!svg) throw new Error('Mapa granic smaku się nie wczytała (geodane public/data/*.topo.json)');
      if (performance.now() - t0 > 30_000) throw new Error('Mapa granic smaku nie narysowała się w 30 s');
      await new Promise((ok) => setTimeout(ok, 50));
    }
    const b = svg.querySelector<SVGGElement>('.tb-zones')!.getBBox(), pad = 6;
    const w = b.width + 2 * pad, h = b.height + 2 * pad, k = Math.min(MAP_W / w, MAP_H / h);
    svg.setAttribute('viewBox', `${b.x - pad} ${b.y - pad} ${w} ${h}`);
    svg.style.width = `${Math.floor(w * k)}px`;
    svg.style.height = `${Math.floor(h * k)}px`;
    return svg;
  } finally {
    unmount();
    root.remove();
  }
}

renderModuleCarousel(async () => {
  const map = await lensMap();
  // nazwy prowincji z geodanych mapy (te same co w dymkach modułu)
  const name = (a: string) => map.querySelector(`.tb-prov[data-a="${a}"] title`)?.textContent ?? a;
  const provs = (v: string) => Object.keys(L.prov).filter((a) => L.prov[a] === v).map(name).join(', ');
  const [cA, cB] = Object.keys(L.cats);
  const pin = (cat: string) => L.pins.find((p) => p.cat === cat)!;
  const ev = (t: Tag, has: string) => L.evidence.find((e) => e.tag === t && e.text.includes(has))!;
  const unknown = Object.keys(L.prov).filter((a) => L.prov[a] === '?');
  // zdanie o środku wyspy z jawnego pola soczewki (część intro), nie z kolejności zdań w intro
  if (!L.unknown) throw new Error(`Soczewka ${L.id} nie ma pola unknown (zdanie o strefie „nie wiemy” dla slajdu In between)`);
  const [first, rest] = L.title.split(/ or /);
  const side = (cat: string, where: string, extra: string) => {
    const c = L.cats[cat], p = pin(cat);
    return `<p class="kicker">${where} · ${esc(provs(cat))}</p>
      <h1 class="mc-tb-h">${spriteImg(c.sprite, 96)}<span>${esc(c.label.split(' (')[0])}<small>${esc(c.label.match(/\((.*)\)/)?.[1] ?? '')}</small></span></h1>
      <ul class="mc-tb-claims">${claim(p.tag, `<b>${esc(p.name)}.</b> ${p.text}`, p.s)}${extra}</ul>`;
  };

  const slides = [
    `<p class="kicker">Taste borders</p>
     <h1>${esc(first)} or <em>${esc(rest)}</em></h1>
     <p class="m-lead">${esc(L.sub)}</p>
     ${slot('map', 'mc-tb-slidemap')}
     <div class="mc-tb-keys">${[cA, cB].map((k) => `<span><i class="tb-sw" style="background:${L.cats[k].color}"></i>${spriteImg(L.cats[k].sprite, 48)}${esc(L.cats[k].label)}</span>`).join('')}
       <span><i class="tb-sw tb-sw-unk"></i>We don’t know (${unknown.length} provinces)</span></div>`,
    side(cA, 'West', claim('gen', esc(L.notes.PA))),
    side(cB, 'East', claim(ev('simp', 'Trapani').tag, ev('simp', 'Trapani').text)),
    `<p class="kicker">In between · ${esc(unknown.map(name).join(', '))}</p>
     <h1 class="mc-tb-h">${spriteImg('q', 96)}<span>Unknown<small>in between</small></span></h1>
     <ul class="mc-tb-claims">${claim('unchk', esc(L.unknown))}${claim(ev('src', 'Crusca').tag, ev('src', 'Crusca').text, ev('src', 'Crusca').s)}</ul>`,
  ];
  return { root: 'tb', slides, nodes: { map } };
});
