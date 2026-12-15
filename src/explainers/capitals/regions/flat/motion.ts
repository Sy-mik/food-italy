// Ruch winiet mapy z papieru w osobnych warstwach (B-088, 15 grudnia 2026). WebKit (Safari, a na iPhonie każda
// przeglądarka) w spoczynku miał 17–27 klatek na sekundę, bo każdy krok animacji winiety (ogień, dym, łódź, flaga,
// owce) odświeżał warstwę całego SVG mapy, a ta jest wielkości mapy w przybliżeniu. Ruchome kopie winiet (art.ts,
// sticker: nieruchoma kopia pod obwódką zostaje w mapie) i ruchome ozdoby (łodzie) przechodzą więc do małych SVG nad
// mapą, każde z will-change: transform, czyli we własnej warstwie: krok animacji odświeża tylko ją. Pomiar w spoczynku
// (WebKit z Playwrighta, komputer i telefon): 17–27 → ok. 55–60 klatek. Same małe SVG bez will-change nic nie dają
// (rysują się w warstwę mapy), a will-change na grupach wewnątrz SVG mapy WebKit pomija (wychodziło gorzej).
//
// Położenie i wielkość w procentach nakładki (.fm), jak obraz spodu (base.ts): idą za jej rozmiarem i skalą w trakcie
// gestu. Kolejność rysowania: ruchome kopie leżą teraz nad całą mapą (podpisami i pieczątkami innych miejsc też);
// winiety stoją z dala od cudzych podpisów, więc w spoczynku wygląda to tak samo (zrzuty przed i po w B-088).

const NS = 'http://www.w3.org/2000/svg';
/** ruch: klasy a-* (flat.css) i rożen (data-spit, obraca go spin() w index.ts) */
const ANIM = '[class^="a-"], [class*=" a-"], [data-spit]';

/** Macierz z układu `el` (z jego własną transformacją) do układu `root`. */
function toRoot(el: Element, root: Element) {
  let m = new DOMMatrix();
  for (let n: Element | null = el; n && n !== root; n = n.parentElement) {
    const t = (n as SVGGraphicsElement).transform?.baseVal;
    if (t?.numberOfItems) { const c = t.consolidate()!.matrix; m = new DOMMatrix([c.a, c.b, c.c, c.d, c.e, c.f]).multiply(m); }
  }
  return m;
}

/** Przenosi ruchome winiety z `svg` (mapa, viewBox w km) do osobnych warstw w `wrap`. Wywoływać po unfilter(). */
export function liftMotion(svg: SVGSVGElement, wrap: HTMLElement) {
  const [VX, VY, VW, VH] = (svg.getAttribute('viewBox') ?? '').split(/[ ,]+/).map(Number);
  if (!VW || !VH) return;
  // najbardziej zewnętrzne ruchome grupy winiet (.vig bez .still, z ruchem w środku)
  const groups = [...svg.querySelectorAll<SVGGElement>('g.vig:not(.still)')].filter((g) => !g.parentElement?.closest('g.vig:not(.still)') && (g.matches(ANIM) || g.querySelector(ANIM)));
  if (!groups.length) return;
  // wymiary bez ruchu (getBBox liczy też transformacje z animacji, więc w każdej fazie wychodziłyby inne); animacje
  // ruszą od nowa po przeniesieniu i tak, a mapa dopiero co powstała
  svg.classList.add('fm-measure');
  const boxes = groups.map((g) => {
    try {
      const b = g.getBBox(), m = toRoot(g, svg);
      if (!b.width && !b.height) return null;
      const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => m.transformPoint({ x, y }));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    } catch { return null; }
  });
  svg.classList.remove('fm-measure');
  groups.forEach((g, i) => {
    const b = boxes[i];
    if (!b) return;
    // zapas na ruch (dym unosi się ponad winietę); co wychodzi dalej, i tak się rysuje (overflow: visible w flat.css)
    const [x0, y0, x1, y1] = b, p = Math.max(x1 - x0, y1 - y0) * 0.15;
    const x = x0 - p, y = y0 - p * 2, w = x1 - x0 + 2 * p, h = y1 - y0 + 3 * p;
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'fm-lift');
    s.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    s.setAttribute('preserveAspectRatio', 'none');
    s.setAttribute('aria-hidden', 'true');
    const pc = (v: number) => `${(v * 100).toFixed(4)}%`;
    s.style.left = pc((x - VX) / VW); s.style.top = pc((y - VY) / VH);
    s.style.width = pc(w / VW); s.style.height = pc(h / VH);
    // transformacje grup nad winietą (zwykle żadnych): grupa w nowym SVG dostaje je w jednej macierzy
    const up = toRoot(g.parentElement!, svg);
    if (up.isIdentity) s.append(g);
    else { const outer = document.createElementNS(NS, 'g'); outer.setAttribute('transform', up.toString()); outer.append(g); s.append(outer); }
    wrap.append(s);
  });
}
