// Karuzela modułu „Aging timeline” (M4, src/explainers/aging) na post „Same cheese, 12 vs 36 months”: Parmigiano Reggiano
// w trzech wiekach z widoku „Side by side” modułu (Product.compare: 12, 24 i 36 miesięcy). Slajd 1: ser w 12 i 36 miesiącach,
// potem po jednym slajdzie na wiek (rysunek z pieczątką DOP, klasa wieku, krok z disciplinare, wygląd i smak), na końcu
// profil smaku 12 vs 36 miesięcy na jednym sześciokącie (src/hex.ts, jak w karcie dania). Teksty, liczby i rysunki z data.ts
// i draw.ts modułu; każdy tekst ma odznakę źródła jak w module: Spec (disciplinare DOP), Official sheet (konsorcjum),
// Estimate (nasz szacunek). Dopisane są tylko tytuł posta i stopka o źródłach na ostatnim slajdzie (streszczenie listy
// źródeł modułu, „What is checked and what is not”). Eksport: npm run export:carousel -- aging.
import '../src/tokens.css';
import '../src/explainers/aging/aging.css';
import './carousel.css';
import './module-carousel.css';
import { PRODUCTS, type Product, type Src } from '../src/explainers/aging/data';
import { DRAW, NS, interp, pickBy, stamp } from '../src/explainers/aging/draw';
import { hexSvg, type HexAxis } from '../src/hex';
import { esc, renderModuleCarousel, slot } from './module-carousel';

const P = PRODUCTS.find((p) => p.id === 'parmigiano')!;
const [YOUNG, , OLD] = P.compare;
// te same nazwy odznak i osi co w module (aging/index.ts)
const SRC: Record<Src, string> = {
  spec: '<span class="ag-badge ag-spec">Spec</span>',
  cons: '<span class="ag-badge ag-cons">Official sheet</span>',
  est: '<span class="ag-badge ag-est">Estimate</span>',
};
const HEX: HexAxis[] = [
  { key: 'sweet', label: 'Sweet' }, { key: 'sour', label: 'Sour' }, { key: 'bitter', label: 'Bitter' },
  { key: 'salty', label: 'Salty' }, { key: 'umami', label: 'Umami' }, { key: 'rich', label: 'Richness' },
];
const months = (m: number) => `${m} months`;
const classAt = (p: Product, m: number) => p.classes.find((k) => m >= k.from && (m < k.to || k.to === p.max));

/** Rysunek produktu w wieku `m` z pieczątką DOP, jak w widoku „Side by side” modułu. */
function art(m: number, uid: string, mini = false) {
  const svg = document.createElementNS(NS, 'svg') as SVGSVGElement;
  svg.setAttribute('viewBox', '0 0 640 380');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${P.name} at ${months(m)}`);
  const v = interp(P.kf, m); v.age = m;
  DRAW[P.draw](svg, P, v, { uid, mini });
  stamp(svg, P, m, 590, 46, 1.1);
  return svg;
}

const cover = `<p class="kicker">Aging timeline · ${esc(P.name)} ${esc(P.tag)}</p>
  <h1>Same cheese, <em>${YOUNG} vs ${OLD} months</em></h1>
  <div class="mc-ag-pair">${[YOUNG, OLD].map((m) => `<figure>${slot(`cover-${m}`, 'mc-ag-art')}<figcaption>${months(m)}<small>${esc(classAt(P, m)!.name)}</small></figcaption></figure>`).join('')}</div>
  <p class="m-lead">${esc(P.region)}. ${esc(P.minNote)}.</p>`;

const ages = P.compare.map((m) => {
  const c = classAt(P, m)!, pin = P.pins.find((x) => x.at === m), look = pickBy(P.looks, m), taste = pickBy(P.tastes, m);
  return `<p class="kicker">${esc(P.name)} · ${months(m)}</p>
    <h1 class="mc-ag-h">${esc(c.name)} ${SRC[c.src]}<small>${esc(c.note)}</small></h1>
    ${slot(`age-${m}`, 'mc-ag-art')}
    ${pin ? `<p class="m-text mc-ag-line">${SRC[P.stepsSrc ?? 'spec']} ${esc(pin.step)}</p>` : ''}
    <div class="mc-sec"><p class="fact-k">What it looks like ${SRC.est}</p><p class="m-text">${esc(look.text)}</p></div>
    <div class="mc-sec"><p class="fact-k">How it tastes ${SRC[taste.src]}</p><p class="m-text">${taste.text}</p></div>`;
});

const ty = interp(P.kf, YOUNG).taste, to = interp(P.kf, OLD).taste;
const describe = (m: number, t: typeof ty) => `${months(m)}: ` + HEX.map((a) => `${a.label} ${t[a.key as keyof typeof t]} of 5`).join(', ');
const taste = `<p class="kicker">Taste profile · 0 to 5 ${SRC.est}</p>
  <h1>${YOUNG} vs ${OLD} <em>months</em></h1>
  <p class="mc-ag-legend"><span><i class="sw"></i>${months(YOUNG)} · ${esc(classAt(P, YOUNG)!.name)}</span><span><i class="sw sw-b"></i>${months(OLD)} · ${esc(classAt(P, OLD)!.name)}</span></p>
  ${hexSvg(ty, HEX, to, `Estimated taste profile of ${P.name}. ${describe(YOUNG, ty)}. Compared with ${describe(OLD, to)}`)}
  <p class="credit">Ages, class names and the DOP minimum: Parmigiano Reggiano specification (disciplinare, art. 3, 9, 15). Quote at 24 months: consortium.
    Drawings, “What it looks like” texts and taste values (0–5) are our estimates; quoted words are the consortium’s.</p>`;

renderModuleCarousel(() => ({
  root: 'ag',
  slides: [cover, ...ages, taste],
  nodes: {
    [`cover-${YOUNG}`]: art(YOUNG, 'c1', true), [`cover-${OLD}`]: art(OLD, 'c2', true),
    ...Object.fromEntries(P.compare.map((m, i) => [`age-${m}`, art(m, `a${i}`)])),
  },
}));
