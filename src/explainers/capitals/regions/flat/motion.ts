// Ruch winiet mapy z papieru w osobnych warstwach (B-088, 15 grudnia 2026). WebKit (Safari, a na iPhonie każda
// przeglądarka) w spoczynku miał 17–27 klatek na sekundę, bo każdy krok animacji winiety (ogień, dym, łódź, flaga,
// owce) odświeżał warstwę całego SVG mapy, a ta jest wielkości mapy w przybliżeniu. Ruchome kopie winiet (art.ts,
// sticker; obwódka i nieruchoma kopia zostają w mapie) i ruchome ozdoby (łodzie) przechodzą więc do małych SVG nad
// mapą, każde z will-change: transform, czyli we własnej warstwie: krok animacji odświeża tylko ją. Podpis i pieczątki
// dań miejsca, które w mapie leżały nad winietą, idą do drugiej warstwy nad nią, bez ruchu. Pomiar w spoczynku (WebKit
// z Playwrighta, komputer i telefon): 17–27 → ok. 59 klatek. Same małe SVG bez will-change nic nie dają (rysują się
// w warstwę mapy), a will-change na grupach wewnątrz SVG mapy WebKit pomija (wychodziło gorzej).
//
// Położenie i wielkość w procentach nakładki (.fm), jak obraz spodu (base.ts): idą za jej rozmiarem i skalą w trakcie
// gestu. Kolejność rysowania w obrębie miejsca jest jak w mapie; warstwy leżą w kolejności miejsc, ale nad wszystkim, co
// zostało w SVG mapy (nazwy krain, miasteczka, ozdoby bez ruchu, miejsca bez ruchu, obwódki winiet innych miejsc). Te
// stoją z dala od winiet z ruchem, więc w spoczynku wygląda to tak samo (zrzuty przed i po w B-088).

const NS = 'http://www.w3.org/2000/svg';
/** ruch: klasy a-* (flat.css) i rożen (data-spit, obraca go spin() w index.ts) */
const ANIM = '[class^="a-"], [class*=" a-"], [data-spit]';

/** Przodkowie `el` aż do `root` (bez niego), od najbliższego. */
function* ancestors(el: Element, root: Element) {
  for (let n = el.parentElement; n && n !== root; n = n.parentElement) yield n;
}

/** Macierz z układu `el` (z jego własną transformacją) do układu `root`. */
function toRoot(el: Element, root: Element) {
  let m = new DOMMatrix();
  for (let n: Element | null = el; n && n !== root; n = n.parentElement) {
    const t = (n as SVGGraphicsElement).transform?.baseVal;
    if (t?.numberOfItems) { const c = t.consolidate()!.matrix; m = new DOMMatrix([c.a, c.b, c.c, c.d, c.e, c.f]).multiply(m); }
  }
  return m;
}

/** Prostokąt elementów `els` w układzie `root` [x0, y0, x1, y1] (bez ruchu: wołać z .fm-measure na mapie). */
function boxOf(els: Element[], root: Element) {
  let b: number[] | null = null;
  for (const el of els) {
    try {
      const r = (el as SVGGraphicsElement).getBBox(), m = toRoot(el, root);
      if (!r.width && !r.height) continue;
      for (const [x, y] of [[r.x, r.y], [r.x + r.width, r.y], [r.x, r.y + r.height], [r.x + r.width, r.y + r.height]]) {
        const q = m.transformPoint({ x, y });
        b = b ? [Math.min(b[0], q.x), Math.min(b[1], q.y), Math.max(b[2], q.x), Math.max(b[3], q.y)] : [q.x, q.y, q.x, q.y];
      }
    } catch { /* element bez wymiarów */ }
  }
  return b;
}

/** Przenosi ruch z `svg` (mapa, viewBox w km) do osobnych warstw w `wrap`. Wywoływać po unfilter(). */
export function liftMotion(svg: SVGSVGElement, wrap: HTMLElement) {
  const [VX, VY, VW, VH] = (svg.getAttribute('viewBox') ?? '').split(/[ ,]+/).map(Number);
  if (!VW || !VH) return;
  const moves = (e: Element) => (e.matches(ANIM) || !!e.querySelector(ANIM)) && !e.matches('.still');
  // warstwy w kolejności z mapy: [grupa, z której pochodzą (jej kopia bez dzieci obejmuje je w warstwie, dla .fm-pl.on
  // i data-tag) albo null, elementy]
  const layers: { from: Element | null; els: Element[] }[] = [];
  const seen = new Set<Element>();
  for (const el of svg.querySelectorAll(ANIM)) {
    if (el.closest('.still')) continue;
    const place = el.closest('.fm-pl, .fm-city');
    if (place) {
      if (seen.has(place)) continue;
      seen.add(place);
      // dzieci miejsca: przed pierwszym ruchomym zostają w mapie (kreska, kropka, obwódka i nieruchoma kopia winiety),
      // od pierwszego do ostatniego ruchomego idą do warstwy z ruchem, a po nim (podpis, pieczątki dań) do warstwy bez
      // ruchu nad nią: podpis leży na dolnym brzegu winiety, a pieczątki z ilustracjami w warstwie z ruchem rysowałyby
      // się od nowa w każdej klatce (w Kalabrii 56 → 42–46 klatek)
      const kids = [...place.children], i0 = kids.findIndex(moves), i1 = kids.length - 1 - [...kids].reverse().findIndex(moves);
      layers.push({ from: place, els: kids.slice(i0, i1 + 1) });
      if (i1 + 1 < kids.length) layers.push({ from: place, els: kids.slice(i1 + 1) });
    } else {
      // ozdoba poza miejscami (łódź): najbardziej zewnętrzna ruchoma winieta
      const g = [el, ...ancestors(el, svg)].reverse().find((a) => a.matches('g.vig:not(.still)'));
      if (g && !seen.has(g)) { seen.add(g); layers.push({ from: null, els: [g] }); }
    }
  }
  if (!layers.length) return;
  // --fm-k (FlatRegion.ui, skala podpisów w flat.css) z SVG mapy
  const k = svg.style.getPropertyValue('--fm-k');
  // wymiary bez ruchu (getBBox liczy też transformacje z animacji, więc w każdej fazie wychodziłyby inne); animacje
  // ruszą od nowa po przeniesieniu i tak, a mapa dopiero co powstała
  svg.classList.add('fm-measure');
  const boxes = layers.map((l) => boxOf(l.els, svg));
  svg.classList.remove('fm-measure');
  layers.forEach(({ from, els }, i) => {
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
    if (k) s.style.setProperty('--fm-k', k);
    const pc = (v: number) => `${(v * 100).toFixed(4)}%`;
    s.style.left = pc((x - VX) / VW); s.style.top = pc((y - VY) / VH);
    s.style.width = pc(w / VW); s.style.height = pc(h / VH);
    // grupa miejsca (kopia bez dzieci, z tą samą klasą, data-tag i transformacją) i transformacje grup nad nią albo nad
    // ozdobą (zwykle żadnych) w jednej macierzy
    const up = toRoot((from ?? els[0]).parentElement ?? svg, svg);
    let into: Element = s;
    if (!up.isIdentity) { const outer = document.createElementNS(NS, 'g'); outer.setAttribute('transform', up.toString()); s.append(outer); into = outer; }
    if (from) { const shell = from.cloneNode(false) as Element; into.append(shell); into = shell; }
    into.append(...els);
    wrap.append(s);
  });
}
