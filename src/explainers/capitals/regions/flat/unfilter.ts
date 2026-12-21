// Filtry SVG mapy z papieru zamienione na zwykły rysunek (12 grudnia 2026). Szymon testował na Firefoksie: przybliżanie
// gładzikiem było wyraźnie płynniejsze bez filtrów (próba bez filtrów, przełącznik ?nofx usunięty w B-107), bo Firefox liczy feMorphology i rozmyte
// feDropShadow na procesorze, od nowa przy każdej zmianie skali. Wygląd zostaje prawie ten sam:
//  - naklejka (feMorphology dilate + feFlood + feDropShadow): kopia rysunku z grubym konturem w kolorze obwódki
//    (sylwetka poszerzona o promień) i pod nią ta sama sylwetka przesunięta, ciemna, półprzezroczysta jako cień;
//  - sam cień (feDropShadow): przesunięta ciemna kopia elementu pod nim.
// Cień jest ostry, bez rozmycia (papier wycięty nożyczkami); krycie trochę mniejsze, bo rozmycie rozkładało je szerzej.
// Parametry czytane z samej definicji filtra, więc działa dla każdego regionu i dla scen dużej karty bez zmian w nich.
// Filtr innego rodzaju (np. samo rozmycie) zostaje nietknięty.

const SHAPES = 'path, circle, ellipse, rect, polygon, polyline, line, text';
const DROP = 'image, svg, clipPath, mask, defs, linearGradient, radialGradient, pattern, filter, title, desc';
/** krycie cienia bez rozmycia względem flood-opacity filtra */
const SHADOW_K = 0.75;
/** Poszerzenie sylwetki względem promienia feMorphology przy dużych naklejkach (r ≥ 2: winiety): ich obwódka z filtra
 *  wychodziła szersza i chowała pod sobą kropkę miejsca (Cabras). Małe naklejki (podpisy, pieczątki: prostokąty i koła)
 *  ostre łączenia odtwarzają dokładnie, więc bez poszerzenia. Dobrane na oko z porównania zrzutów. */
const edgeK = (r: number) => (r >= 2 ? 1.3 : 1);

interface Spec { r: number; edge: string; dx: number; dy: number; color: string; op: number }

function specOf(f: Element): Spec | null {
  const ds = f.querySelector('feDropShadow'), morph = f.querySelector('feMorphology'), flood = f.querySelector(':scope > feFlood');
  if (!ds) return null;
  if (morph && morph.getAttribute('operator') !== 'dilate') return null;
  // innych prymitywów niż te, które umiemy narysować, nie zgadujemy
  const known = new Set(['feDropShadow', 'feMorphology', 'feFlood', 'feComposite', 'feMerge']);
  if ([...f.children].some((c) => !known.has(c.localName))) return null;
  const num = (el: Element, a: string, d: number) => { const v = parseFloat(el.getAttribute(a) ?? ''); return Number.isFinite(v) ? v : d; };
  return {
    r: morph ? num(morph, 'radius', 0) : 0,
    edge: flood?.getAttribute('flood-color') ?? '#fbf4e4',
    dx: num(ds, 'dx', 2), dy: num(ds, 'dy', 2),
    color: ds.getAttribute('flood-color') ?? '#000',
    op: num(ds, 'flood-opacity', 1) * SHADOW_K,
  };
}

/** Skala elementu względem układu filtrowanej grupy (jej własna transformacja się nie liczy: w niej działa filtr). */
function scaleIn(el: Element, root: Element) {
  let k = 1;
  for (let n: Element | null = el; n && n !== root; n = n.parentElement) {
    const t = (n as SVGGraphicsElement).transform?.baseVal;
    if (!t || !t.numberOfItems) continue;
    const m = t.consolidate()!.matrix;
    k *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  }
  return k;
}

/** Kopia `g` jako jednolita sylwetka: kolor `color`, poszerzona o `r` (w układzie `g`). */
function silhouette(g: Element, color: string, r: number) {
  const copy = g.cloneNode(true) as Element;
  copy.removeAttribute('filter');
  // style z oryginału (klasy kopii zostaną zdjęte, żeby nie łapała animacji ani podświetlenia)
  const src = [g, ...g.querySelectorAll('*')], dst = [copy, ...copy.querySelectorAll('*')];
  src.forEach((o, i) => {
    const c = dst[i] as SVGElement;
    if (o.matches(SHAPES)) {
      const cs = getComputedStyle(o), hasFill = cs.fill !== 'none', hasStroke = cs.stroke !== 'none';
      const sw = (hasStroke ? parseFloat(cs.strokeWidth) || 0 : 0) + (2 * r * edgeK(r)) / scaleIn(o, g);
      c.style.fill = hasFill ? color : 'none';
      c.style.stroke = sw > 0 ? color : 'none';
      c.style.strokeWidth = String(sw);
      // feMorphology poszerza kwadratem, więc w narożnikach sięga dalej niż okrągły kontur (kropka miejsca wystawała
      // spod dachu chaty w Cabras): ostre łączenia, przy bardzo ostrych kątach ścięte
      c.style.strokeLinejoin = 'miter'; c.style.strokeMiterlimit = '2'; c.style.strokeLinecap = 'round';
      c.style.strokeDasharray = 'none'; c.style.opacity = ''; c.style.fillOpacity = '1'; c.style.strokeOpacity = '1';
      c.style.vectorEffect = 'none'; c.style.paintOrder = 'normal';
      // czcionka szła z klas (np. .fm .lbl), a kopia ich nie ma: bez tego tekst wychodził w 16 jednostkach mapy
      if (o.localName === 'text') {
        c.style.fontFamily = cs.fontFamily; c.style.fontSize = cs.fontSize; c.style.fontStyle = cs.fontStyle;
        c.style.fontWeight = cs.fontWeight; c.style.letterSpacing = cs.letterSpacing; c.style.textAnchor = cs.textAnchor;
      }
    }
    if (c !== copy) { c.removeAttribute('class'); c.removeAttribute('opacity'); c.removeAttribute('filter'); c.removeAttribute('id'); }
    c.style.animation = 'none';
  });
  copy.querySelectorAll(DROP).forEach((e) => e.remove());
  // rożen (data-spit) obraca pętla spin() w index.ts, która zbiera wszystkie [data-spit]: kopia bez niego, inaczej
  // pętla kręciłaby też sylwetkę (a przed pierwszą klatką kopia nie ma jeszcze położenia, więc stałaby w rogu sceny)
  copy.querySelectorAll('[data-spit]').forEach((e) => e.remove());
  copy.removeAttribute('data-spit');
  copy.removeAttribute('class'); copy.removeAttribute('id');
  copy.setAttribute('aria-hidden', 'true');
  return copy;
}

/** Wrzuca `el` w grupę z przesunięciem i kryciem (cień), z zachowaniem własnej transformacji `el`. */
function offset(el: Element, dx: number, dy: number, op: number) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('transform', `translate(${dx} ${dy})`);
  // Krycie grupy to osobna warstwa rysowana na boku (Firefox robi ją na procesorze, a cienie arkuszy mają rozmiar całej
  // wyspy). Przy jednym kształcie wystarczy krycie jego wypełnienia i konturu; grupa tylko przy wielu kształtach (winieta),
  // gdzie nakładające się kształty inaczej dawałyby ciemniejsze plamy.
  const shapes = [...(el.matches(SHAPES) ? [el] : []), ...el.querySelectorAll(SHAPES)] as SVGElement[];
  if (shapes.length === 1) { shapes[0].style.fillOpacity = String(op); shapes[0].style.strokeOpacity = String(op); }
  else g.setAttribute('opacity', String(op));
  g.setAttribute('aria-hidden', 'true');
  g.append(el);
  return g;
}

/** Zamienia filtry naklejki i cienia wewnątrz `root` na zwykły rysunek. Wywoływać po wstawieniu do dokumentu. */
export function unfilter(root: Element) {
  const specs = new Map<string, Spec | null>();
  // .fm-base (spód mapy) rysuje się do obrazu, a jego cienie zamienia na kopie base.ts (unshadow, B-074), więc go nie ruszamy
  const targets = [...root.querySelectorAll('[filter]')].filter((e) => !e.closest('defs, filter, .fm-base'));
  for (const g of targets) {
    const id = /url\(#([^)]+)\)/.exec(g.getAttribute('filter') ?? '')?.[1];
    if (!id) continue;
    if (!specs.has(id)) { const f = root.querySelector(`filter[id="${CSS.escape(id)}"]`) ?? document.getElementById(id); specs.set(id, f ? specOf(f) : null); }
    const s = specs.get(id);
    if (!s) continue;
    // cień: sylwetka (poszerzona, jeśli naklejka) w kolorze cienia, przesunięta; potem obwódka; potem sam rysunek
    // dx, dy filtra są w układzie grupy (z jej własną transformacją), a przesunięcie cienia leży na zewnątrz niej
    const t = (g as SVGGraphicsElement).transform?.baseVal, m = t?.numberOfItems ? t.consolidate()!.matrix : null;
    const dx = m ? m.a * s.dx + m.c * s.dy : s.dx, dy = m ? m.b * s.dx + m.d * s.dy : s.dy;
    const shadow = offset(silhouette(g, s.color, s.r), dx, dy, s.op);
    g.before(shadow);
    if (s.r > 0) g.before(silhouette(g, s.edge, s.r));
    g.removeAttribute('filter');
  }
}
