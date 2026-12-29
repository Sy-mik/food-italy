// Małe ikony miejsc (dawne naklejki: ?icons=off), te same na mapie kraju (src/map/seamless.ts, createStickers) i na
// planszy stolicy (regions/flat/index.ts, svgLayer). Ikona ma stały rozmiar na ekranie i stoi nad prawdziwym punktem
// miejsca, a pod nią zawsze leży karteczka z nazwą i krążkami dań (przy stolicy: miejsc w niej, zamiast szlaku). Gdy ikony
// z karteczkami na siebie wchodzą, rozsuwają się o tyle, ile trzeba, więc z przybliżaniem wracają na swoje miejsca. Układ
// zależy od przybliżenia i poprzedniego układu (wspólnego dla mapy i planszy), więc przy przejściu z mapy do planszy
// ikony stoją w miejscu, a przy przybliżaniu nie przeskakują na drugą stronę punktu. Region z lupą miasta (`inset`,
// Rzym) ma miejsca stolicy w lupie: ona leży na mapie i rośnie razem z nią, a ikony z karteczkami ją omijają.
// Mapa kraju bez fokusu regionu pokazuje mniej (countryLayout): zawsze stolicę z daniami flagowymi regionu, a inne miejsca
// dopiero wtedy, gdy przy tym przybliżeniu mieszczą się na swoim punkcie i nie zasłaniają niczego, także w sąsiednim regionie.
import { sticker, tapeSvg } from '../explainers/capitals/regions/flat/art';
import { inlineClone } from '../explainers/capitals/regions/flat/base';
import { esc, glyphSvg, insetSvg, stampSvg, trailStamp } from '../explainers/capitals/regions/flat/marks';
import type { FlatLayout, FlatRegion } from '../explainers/capitals/regions/flat/region';
import { unfilter } from '../explainers/capitals/regions/flat/unfilter';
import { isPhone } from '../bottom-sheet';
import { still as calm, watchMotion } from '../motion-off';
import { dishes } from '../data';
import { POP } from '../demo-flags';

/** kategorie dań dla filtra: styl z main.ts (applyCats) przygasza elementy, których `data-cats` nie zawiera wybranej kategorii */
const cats = (pucks: Puck[]) => `data-cats="${pucks.map((q) => dishes.find((d) => d.id === q.dish)?.category ?? '').join(' ')}"`;

const NS = 'http://www.w3.org/2000/svg';
/** px ekranu: ikona (na telefonie mniejsza, region ma tam ok. 230 px), odstęp między ikonami, wysokość ikony nad punktem */
const PHONE = isPhone(), W = PHONE ? 40 : 54, H = W * 0.8, GAP = 4, LIFT = 6;
/** promień i rozstaw krążków, wysokość karteczki, wielkość pisma, zapas pola dotyku dookoła (karteczka 28 px + 2 × 8 = 44 px) */
const [R, STEP, LH, FS, SLACK] = PHONE ? [12, 26, 28, 14, 8] : [10, 22, 24, 16, 0];
/** stolica w fokusie i na planszy: obrazek większy od miejsc; na mapie całych Włoch zwykły, bo tam jest ciasno */
const CAP = PHONE ? 1.4 : 1.6;
/** przejście ikony na nowe miejsce: stała czasowa (ms, 95% drogi po trzech) i droga (px), od której w ogóle jest płynne */
const GLIDE = 60, GLIDE_MIN = 4;
type Box = [number, number, number, number];
/** krążek na podpisie: danie miejsca albo miejsce w stolicy (`key`) z daniem lub rysunkiem */
interface Puck { /** danie flagowe przy stolicy: tylko na mapie kraju bez fokusu, zamiast miejsc w stolicy */ star?: boolean; dish?: string; glyph?: string; key?: string; label: string }
export interface PlaceIcon { key: string; art: string; label: string; name: string; at: [number, number]; pucks: Puck[] }
export interface PlaceHit { key: string; dish?: string }

/** Ikony regionu z układu mapy z papieru: miejsca na swoich punktach (bez przesunięcia `off`) i stolica z miejscami w niej. */
export function iconsOf(M: FlatRegion, L: FlatLayout, vigs: Record<string, string> = M.vig): PlaceIcon[] {
  const it = (id: string) => dishes.find((d) => d.id === id)?.name.it ?? id;
  return [
    // stolica pierwsza: jej podpis wybiera miejsce przed innymi
    { key: M.city, art: vigs[L.city.vig], name: L.city.name, label: L.city.name, at: L.city.pt,
      pucks: M.inset ? [] : L.stamps.map((s) => ({ key: `${M.city}/${s.id}`, dish: s.dish, glyph: s.glyph, label: `${s.short}: open the place` })) },
    ...L.spots.map((s): PlaceIcon => {
      const [ox, oy] = M.spots[s.id].off ?? [0, 0];
      return { key: `${M.city}/${s.id}`, art: vigs[s.vig], name: s.name, label: s.pt ? s.name : `${s.name}, ${s.sub}`, at: [s.at[0] - ox, s.at[1] - oy],
        pucks: s.dishes.map((d) => ({ dish: d, label: `${it(d)}. Open the dish` })) };
    }),
  ];
}

/** Oś rozsuwania pary (0: poziomo, 1: pionowo): ta, na której brakuje mniej, a raz wybrana zostaje, dopóki druga nie jest
 *  dwa razy lepsza. Bez pamięci mała zmiana przybliżenia odwracała wybór i przestawiała całą okolicę.
 *  `first`: skłonność przy pierwszym wyborze (powyżej 1: w poziomie). */
function axisOf(mem: Map<number, 0 | 1>, key: number, ox: number, oy: number, first = 1) {
  const was = mem.get(key), bias = was === undefined ? first : was ? 0.5 : 2, a = ox <= oy * bias ? 0 : 1;
  mem.set(key, a);
  return a;
}
/** blok do ustawienia od zera: punkt miejsca, szerokość, wysokość i zakres środka w poziomie */
type Fresh = { px: number; py: number; w: number; h: number; lo: number; hi: number };
/** Układ od zera: z kilku rozsunięć (`starts`: środki dolnych krawędzi) każdy blok podchodzi do najbliższego wolnego miejsca przy
 *  swoim punkcie, a wygrywa układ o najkrótszych kreskach. Samo rozsuwanie parami potrafiło się zapętlić o krawędź widoku.
 *  `wall`: pole, na które nie wolno wejść (lupa miasta). */
function settle(bs: Fresh[], wall: Box | null, starts: number[][][]): number[][] {
  // po złej stronie sąsiada (na odwrót niż leżą punkty) kreski się krzyżują: kosztuje to tyle px drogi
  const CROSS = 40;
  // `EPS`: rozsuwanie kończy się, gdy brakuje najwyżej 0,1 px
  const EPS = 0.2;
  const cost = (i: number, at: number[][], x: number, y: number, max = Infinity) => {
    const b = bs[i];
    let c = Math.hypot(x - b.px, y - (b.py - LIFT));
    if (c >= max || (wall && x + b.w / 2 > wall[0] - GAP + EPS && x - b.w / 2 < wall[2] + GAP - EPS && y > wall[1] - GAP + EPS && y - b.h < wall[3] + GAP - EPS)) return Infinity;
    for (let j = 0; j < bs.length; j++) {
      if (j === i) continue;
      const q = at[j], o = bs[j], side = Math.abs(x - q[0]) >= (b.w + o.w) / 2 + GAP - EPS, level = Math.abs(y - q[1]) >= (y > q[1] ? b.h : o.h) + GAP - EPS;
      if (!side && !level) return Infinity;
      if (!(side && (x - q[0]) * (b.px - o.px) >= 0) && !(level && (y - q[1]) * (b.py - o.py) >= 0)) c += CROSS;
    }
    return c;
  };
  let best = starts[0], total = Infinity;
  for (const start of starts) {
    const at = start.map((p) => [...p]);
    for (let round = 0, moved = true; moved && round < 8; round++) {
      moved = false;
      bs.forEach((b, i) => {
        // kandydaci: własny punkt i miejsca tuż przy krawędziach sąsiadów i lupy
        const hw = b.w / 2, xs = [b.px], ys = [b.py - LIFT];
        at.forEach((q, j) => { if (j !== i) { const d = hw + bs[j].w / 2 + GAP; xs.push(q[0] - d, q[0] + d); ys.push(q[1] - bs[j].h - GAP, q[1] + b.h + GAP); } });
        if (wall) { xs.push(wall[0] - GAP - hw, wall[2] + GAP + hw); ys.push(wall[1] - GAP, wall[3] + GAP + b.h); }
        let min = cost(i, at, at[i][0], at[i][1]) - 0.5, to: number[] | null = null;
        for (const raw of xs) {
          const x = Math.max(b.lo, Math.min(b.hi, raw));
          if (Math.abs(x - b.px) >= min) continue;
          for (const y of ys) { if (Math.abs(y - b.py + LIFT) >= min) continue; const c = cost(i, at, x, y, min); if (c < min) { min = c; to = [x, y]; } }
        }
        if (to) { at[i] = to; moved = true; }
      });
    }
    // najdłuższa kreska liczy się podwójnie
    const all = at.map(([x, y], i) => cost(i, at, x, y)), sum = all.reduce((s, c) => s + c, Math.max(...all));
    if (sum < total) { total = sum; best = at; }
  }
  return best;
}
/** ostatni układ regionu (osie par i przesunięcia ikon od punktów), wspólny dla fokusu na mapie kraju i planszy */
const regionLaid = new Map<string, { axes: Map<number, 0 | 1>; off?: number[][] }>(), capAxes = new Map<number, 0 | 1>();
/** tak szybko przesunięcia z poprzedniego układu maleją ze zmianą przybliżenia (3% zmiany zostawia 90%) */
const FORGET = 3.5;

type Block = { x: number; y: number; w: number };
/** regiony na mapie kraju: bloki (punkt w px mapy przy k = 1, szerokość na ekranie), stolica pierwsza, i odbiór układu */
/* `sides`: strona punktu, po której miejsce ostatnio stało */
const country = new Map<string, { sides: (number | undefined)[]; blocks: () => Block[]; apply: (at: ([number, number] | null)[], k: number) => void }>();
const BH = H + LH;
let countryK = 0;
/** Wspólny układ mapy kraju: stolice rozsuwają się między sobą, pozostałe miejsca stoją przy swoim punkcie albo ich nie ma. */
function countryLayout(k: number, force = false) {
  if (!force && k === countryK) return;
  countryK = k;
  const all = [...country.values()].map((c) => ({ c, bs: c.blocks() }));
  const caps = all.map(({ bs: [b] }) => ({ px: b.x * k, py: b.y * k, x: b.x * k, y: b.y * k - LIFT, w: b.w }));
  const gap = (a: { x: number; y: number; w: number }, b: { x: number; y: number; w: number }) => [(a.w + b.w) / 2 + GAP - Math.abs(a.x - b.x), BH + GAP - Math.abs(a.y - b.y)];
  for (let step = 0, moved = true; moved && step < 80; step++) {
    moved = false;
    caps.forEach((a, i) => caps.slice(i + 1).forEach((b, n) => {
      const [ox, oy] = gap(a, b);
      if (ox <= 0.1 || oy <= 0.1) return;
      moved = true;
      if (!axisOf(capAxes, i * 100 + i + 1 + n, ox, oy)) { const s = b.px < a.px ? -1 : 1; a.x -= (s * ox) / 2; b.x += (s * ox) / 2; } else { const s = b.py < a.py ? -1 : 1; a.y -= (s * oy) / 2; b.y += (s * oy) / 2; }
    }));
  }
  const taken: Block[] = [...caps];
  all.forEach(({ c, bs }, i) => c.apply(bs.map((b, j) => {
    if (!j) return [caps[i].x, caps[i].y];
    // nad punktem, a z bliska (od pełnego krycia spodu) także pod nim albo obok
    const side = b.w / 2 + LIFT, tries = k < 4 ? [[0, -LIFT]] : [[0, -LIFT], [0, BH + LIFT], [side, BH / 2], [-side, BH / 2]];
    // najpierw strona, po której miejsce już stoi: zwolnienie lepszej nie jest powodem do przeskoku
    const spots = tries.map(([dx, dy], side) => ({ x: b.x * k + dx, y: b.y * k + dy, w: b.w, side })), old = spots[c.sides[j] ?? 0];
    const q = [...(old ? [old] : []), ...spots].find((c) => !taken.some((t) => gap(c, t).every((v) => v > 0)));
    c.sides[j] = q?.side;
    if (!q) return null;
    taken.push(q);
    return [q.x, q.y];
  }), k));
}

/** Nazwy krain i miast w km mapy z papieru, które schodzą spod ikon (B-245). Nazwa stoi w swoim miejscu, a gdy
 *  zachodzi na nią ikona, karteczka albo lupa, bierze pierwsze wolne miejsce obok: miasto po drugiej stronie kropki, nad nią
 *  albo pod nią, kraina i morze trochę wyżej, niżej albo w bok. Bez wolnego miejsca zostaje, a zakryta w co najmniej 20% znika,
 *  miasto razem z kropką. Gdy zakryta jest sama kropka, nazwa się nie przesuwa. `hit`: czy w punkcie (km) leży ikona. */
export function settleNames(root: Element, hit: (x: number, y: number) => boolean) {
  const all = [...root.querySelectorAll<SVGTextElement>('text.area, text.town')].filter((t) => t.getClientRects().length), placed: Box[] = [];
  // podpisy szczytów stoją; omija je tylko nazwa przesunięta, bo własne miejsca nazw są dobrane ręcznie
  const peaks = [...root.querySelectorAll<SVGTextElement>('text.peak')].map((t) => t.getBBox());
  // odczyty przed zapisami, żeby przeglądarka liczyła układ raz: pole nazwy w jej własnym miejscu
  const home = all.map((t) => {
    if (!t.dataset.home) t.dataset.home = `${t.getAttribute('x')} ${t.getAttribute('y')} ${t.getAttribute('text-anchor')}`;
    const [x, y, anchor] = t.dataset.home.split(' '), b = t.getBBox(), left = anchor === 'middle' ? +x - b.width / 2 : anchor === 'end' ? +x - b.width : +x;
    return { t, x: left, y: +y, w: b.width, h: b.height, up: +t.getAttribute('y')! - b.y, dot: t.dataset.dot?.split(' ').map(Number) };
  });
  // miasta przed krainami: ich nazwa musi zostać przy kropce, więc wybierają pierwsze
  home.sort((a, b) => +!a.dot - +!b.dot).forEach(({ t, x, y, w, h, up, dot }) => {
    const free = (dx: number, dy: number, max: number) => {
      const X = x + dx, Y = y + dy - up;
      let n = 0;
      for (let i = 0; i < 20; i++) if (hit(X + (w * (i + 0.5)) / 20, Y + h * (i % 2 ? 0.35 : 0.65))) n++;
      if ((dx || dy) && peaks.some((p) => X < p.x + p.width && X + w > p.x && Y < p.y + p.height && Y + h > p.y)) return false;
      return n < max && !placed.some((p) => X < p[2] && X + w > p[0] && Y < p[3] && Y + h > p[1]);
    };
    const side = dot ? 2 * (dot[0] - (x + w / 2)) : 0, mid = dot ? dot[0] - (x + w / 2) : 0;
    const near = !dot ? [1, -1, 1.8, -1.8].flatMap((v) => [0, 0.35, -0.35].map((u) => [w * u, h * v])).concat([[w * 0.4, 0], [-w * 0.4, 0]])
      : hit(dot[0], dot[1]) ? [] : [[side, 0], [mid, -h * 0.85], [mid, h * 0.85]];
    const at = [[0, 0], ...near].find(([dx, dy]) => free(dx, dy, 1)) ?? (free(0, 0, 4) ? [0, 0] : null);
    (t.closest<SVGElement>('.fm-town') ?? t).style.visibility = at ? '' : 'hidden';
    if (!at) return;
    t.setAttribute('transform', `translate(${at[0].toFixed(2)} ${at[1].toFixed(2)})`);
    placed.push([x + at[0], y + at[1] - up, x + at[0] + w, y + at[1] - up + h]);
  });
}

/** ?pop: region, którego winiety już stoją; plansza otwarta z fokusu nie podnosi ich drugi raz */
let risen = '';

/** Rysunki jako bitmapy: ikony mają stały rozmiar na ekranie, a jako SVG (tysiące ścieżek, dania po ok. 80 kB) rysowały się od nowa
 *  w każdej klatce przybliżania (Sycylia, Chrome: ok. 20 klatek na sekundę, bez nich 60). Wspólne dla mapy kraju i planszy. */
const baked = new Map<string, Promise<string>>();
/** obrazek `src` jako PNG w × h pikseli */
async function bake(src: string, w: number, h: number) {
  const img = new Image(), c = document.createElement('canvas');
  img.src = src;
  await img.decode();
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res));
  c.width = c.height = 0;
  if (!blob) throw new Error('toBlob');
  return URL.createObjectURL(blob);
}
/** gotowa bitmapa spod klucza albo nowa; nieudana nie zostaje w pamięci */
function bakeOnce(key: string, make: () => Promise<string>) {
  let p = baked.get(key);
  if (!p) baked.set(key, (p = make().catch((e) => { baked.delete(key); throw e; })));
  return p;
}
/** największe powiększenie ikony pod kursorem (.pi-art w flat.css) */
const HOVER = 1.35, DPR = Math.min(3, window.devicePixelRatio || 1);
/** ruch winiety (klasy a-* z flat.css) i ten jego rodzaj, którego w spoczynku nie widać (dym, śnieg, błysk) */
const MOVES = '[class^="a-"], [class*=" a-"]', FADES = '.a-spark, .a-smoke, .a-smoke-big, .a-jump, .a-drip, .a-fall, .a-glint';
/** od tylu razy bliżej niż cały region w oknie ruszają się wszystkie winiety, bez najeżdżania (na telefonie jedyny sposób) */
const NEAR = 1.4;
/** wszystkie naraz to za dużo dla tej przeglądarki (Safari: każda ruchoma winieta kosztuje ok. 6 ms na klatkę): zostaje ruch pod kursorem */
let crowded = false;
/** Winieta z sticker() na dwa stany (flat.css, .pi-art): w spoczynku nieruchomy obrazek (pi-rest), a pod kursorem albo z bliska
 *  żywy rysunek na obrazku bez ruchomych części (pi-base), żeby pod śmigłami wiatraka nie stały drugie. Przed unfilter(). */
function splitArt(art: Element) {
  const [flat, ...live] = art.children, moves = live.some((v) => v.querySelector(MOVES));
  const wrap = (cls: string, el: Element) => { const w = document.createElementNS(NS, 'g'); w.setAttribute('class', cls); w.append(el); return w; };
  flat.querySelectorAll(FADES).forEach((e) => e.remove());
  const base = flat.cloneNode(true) as Element;
  art.prepend(wrap('pi-rest', flat));
  if (!moves) { live.forEach((v) => v.remove()); return; }
  base.querySelectorAll(MOVES).forEach((e) => e.remove());
  art.firstElementChild!.after(wrap('pi-base', base));
}
/** Zamienia rysunki ikon i dań w `g` na bitmapy, po kolei; w SVG zostaje tylko żywy rysunek ruchomej winiety (splitArt).
 *  Gdy bitmapa się nie uda, zostaje SVG. */
async function bakeIcons(g: Element, icons: PlaceIcon[]) {
  // obwódka i cień wychodzą poza pole winiety, stąd zapas
  const m = W * 0.25, x = -W / 2 - m, y = -H - m, w = W + 2 * m, h = H + 2 * m;
  for (const [i, art] of [...g.querySelectorAll('.pi-art')].entries()) for (const flat of art.querySelectorAll(':scope > :is(.pi-rest, .pi-base)')) {
    // plansza zamknięta w trakcie: poza dokumentem nie ma stylów, a bitmapa bez kolorów zostałaby w `baked`
    if (!g.isConnected) return;
    const s = DPR * HOVER * (i ? 1 : CAP);
    try {
      const href = await bakeOnce(`${s} ${flat.classList} ${icons[i].art}`, async () => {
        const xml = [...flat.children].map((e) => new XMLSerializer().serializeToString(inlineClone(e))).join('');
        const url = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" viewBox="${x} ${y} ${w} ${h}" width="${w * s}" height="${h * s}">${xml}</svg>`], { type: 'image/svg+xml' }));
        try { return await bake(url, w * s, h * s); } finally { URL.revokeObjectURL(url); }
      });
      const el = document.createElementNS(NS, 'image');
      for (const [k, v] of Object.entries({ href, x, y, width: w, height: h })) el.setAttribute(k, String(v));
      flat.replaceChildren(el);
    } catch (e) { console.warn('place icon stays as SVG', icons[i].key, e); }
  }
  // dania: krążek na karteczce ma stały rozmiar, a w lupie miasta rośnie z mapą
  for (const el of g.querySelectorAll('.seamless-puck image, .pi-lens image')) {
    const src = el.getAttribute('href')!, px = el.closest('.pi-lens') ? 256 : Math.ceil(+el.getAttribute('width')! * DPR);
    try { el.setAttribute('href', await bakeOnce(`${px} ${src}`, () => bake(src, px, px))); } catch (e) { console.warn('dish stays as SVG', src, e); }
  }
}

export function createPlaceIcons(o: {
  /** grupa ikon staje przed tym elementem, w układzie kamery (skala k) */
  before: Element;
  /** przedrostek identyfikatorów (mapa i plansza są w dokumencie naraz) */
  uid: string;
  R: FlatRegion; L: FlatLayout;
  icons: PlaceIcon[];
  /** punkt miejsca (km mapy z papieru) → px mapy przy k = 1 */
  project: (at: [number, number]) => [number, number];
  /** skala, przy której w oknie mieści się cały region */
  home: () => number;
  /** widoczny zakres x (px od początku mapy): ikony z kadru i ich karteczki nie wychodzą za jego krawędź */
  view?: () => [number, number];
  /** po każdym układzie ikon w fokusie i na planszy, a na mapie kraju też po każdym ruchu, bo nazwy pokazują się później niż ikony (settleNames) */
  laid?: (hit: (x: number, y: number) => boolean) => void;
  /** bez nich (plansza) ikony tylko się rysują, a kliknięcia rozpoznaje pick() */
  open?: (key: string, trigger: Element) => void; openDish?: (id: string) => void;
}) {
  if (o.open) {
    const [city, ...rest] = o.icons, ds = dishes.filter((d) => d.region === o.R.code);
    const stars = [...ds.filter((d) => d.featured), ...ds.filter((d) => !d.featured)].slice(0, 2);
    o.icons = [{ ...city, pucks: [...city.pucks, ...stars.map((d) => ({ star: true, dish: d.id, label: `${d.name.it}. Open the dish` }))] }, ...rest];
  }
  const vig = `${o.uid}-piV`, dot = `${o.uid}-piC`, lensF = `${o.uid}-piL`;
  const stick = (id: string, r: number, dy: number) => `<filter id="${id}"><feMorphology in="SourceAlpha" operator="dilate" radius="${r}"/><feFlood flood-color="#fbf4e4"/><feDropShadow dx="${dy / 2}" dy="${dy}" flood-color="#1d1208" flood-opacity=".5"/></filter>`;
  // rożen kręci na planszy pętla w regions/flat/index.ts; mała ikona stoi w położeniu startowym
  const still = (art: string) => art.replace(/data-spit="(\S+) (\S+) (\S+)[^"]*"/g, 'transform="translate($1 $2) rotate($3)"');
  // lupa miasta: plan i pieczątki w km mapy z papieru (`b`: pole trafienia), widać ją w fokusie i na planszy
  const { R: M, L } = o, ins = M.inset, ui = M.ui ?? 1, [cx, cy] = L.city.pt;
  const stamps = ins ? L.stamps.map((s) => {
    const { svg, rect: [x0, y0, x1, y1] } = trailStamp(M, s, L.city.pt, ui, { filter: lensF });
    return { key: `${M.city}/${s.id}`, s, svg, b: [x0, Math.min(y0, s.at[1] - 5 * ui), x1, y1] as Box };
  }) : [];
  const lens = ins ? `<g class="pi-lens seamless-label"><g class="seamless-inset">${insetSvg(M, L.city.pt, ui, lensF, `${o.uid}-ins`)}</g>${stamps.map(({ key, s, svg, b }) =>
    `<g class="seamless-sticker fm-pl" data-key="${esc(key)}" ${cats([{ dish: s.dish, label: s.short }])} role="button" tabindex="-1" aria-label="${esc(`${s.short}: open the place`)}"><title>${esc(s.short)}</title>${svg}<rect class="seamless-hit" x="${b[0]}" y="${b[1]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}"/></g>`).join('')}</g>` : '';
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'seamless-stickers place-icons fm');
  g.style.setProperty('--fm-k', String(ui));
  g.style.setProperty('--pi-fs', `${FS}px`);
  g.style.display = 'none';
  g.innerHTML = `<defs>${stick(vig, 3.6, 2)}${stick(dot, 0.6, 0.8)}${stick(lensF, 0.9, 0.5)}</defs>${lens}` + o.icons.map(() => '<g class="pi-lead"><path class="pi-stem"/><circle class="pi-pin" r="3"/></g>').join('') + o.icons.map((p, i) => `<g class="pi-place${i ? '' : ' pi-capital'}">
    <g class="seamless-sticker" data-key="${esc(p.key)}" ${cats(p.pucks)} role="button" tabindex="-1" aria-label="${esc(`${p.label}: open the place`)}">
      <g class="pi-icon"><g class="pi-art">${sticker(still(p.art), `translate(${-W / 2} ${-H}) scale(${W / 100})`, vig)}</g><rect class="seamless-hit" x="${-W / 2}" y="${-H}" width="${W}" height="${H}"/></g>
      <g class="pi-label"><rect class="pi-shade" x="1" y="${-LH / 2 + 2}" height="${LH}" rx="2"/><rect class="pi-box seamless-hit" y="${-LH / 2}" height="${LH}" rx="2"/><text x="7" y="5">${esc(p.name)}</text><g class="pi-tape"/></g></g>
    <g class="pi-pucks">${p.pucks.map((q, j) => `<g class="seamless-puck" data-puck="${j}" ${cats([q])} role="button" tabindex="-1" aria-label="${esc(q.label)}"><title>${esc(q.label)}</title>${q.glyph ? glyphSvg(q.glyph, 0, 0, R, dot) : q.dish ? stampSvg(q.dish, 0, 0, R, dot) : ''}<rect class="seamless-hit" x="${-STEP / 2}" y="${-LH / 2}" width="${STEP}" height="${LH}"/></g>`).join('')}</g></g>`).join('');
  g.querySelectorAll('.pi-art').forEach(splitArt);
  o.before.before(g);
  unfilter(g);
  void bakeIcons(g, o.icons);
  const svg = (o.before as SVGElement).ownerSVGElement!;
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = `italic 600 ${FS}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'serif'}`;
  // kreski i punkty leżą pod wszystkimi ikonami: kreska jednego miejsca nie przecina karteczki innego
  const leads = [...g.querySelectorAll<SVGGElement>('g.pi-lead')];
  const items = [...g.querySelectorAll<SVGGElement>('g.pi-place')].map((el, i) => ({
    el, lead: leads[i], p: o.icons[i], x: 0, y: 0, w: 0,
    // ikona względem swojego punktu (px): gdzie stoi, dokąd idzie i czy ją widać
    ox: 0, oy: 0, tx: 0, ty: 0, on: false, lw: ctx.measureText(o.icons[i].name).width + 14,
    icon: el.querySelector<SVGGElement>('.pi-icon')!, stem: leads[i].querySelector<SVGPathElement>('.pi-stem')!, label: el.querySelector<SVGGElement>('.pi-label')!,
    box: el.querySelector<SVGRectElement>('.pi-box')!, shade: el.querySelector('.pi-shade')!, tape: el.querySelector('.pi-tape')!,
    pucks: [...el.querySelectorAll<SVGGElement>('.seamless-puck')],
  }));
  /** pola trafienia z ostatniego układu (px od początku mapy), krążki przed ikonami */
  let zones: { b: Box; hit: PlaceHit; art?: boolean }[] = [];
  let k = 0, laidK = 0, active = false, focused = false, freshAt = -Infinity, freshKey = '';
  let last = regionLaid.get(o.R.code)!;
  if (!last) regionLaid.set(o.R.code, (last = { axes: new Map() }));
  /** krążki w tym widoku: przy stolicy dania flagowe (mapa kraju) albo miejsca w niej (fokus, plansza) */
  const shown = (it: (typeof items)[number]) => it.pucks.flatMap((el, j) => (!!o.open && !focused && it === items[0] ? !!it.p.pucks[j].star : !it.p.pucks[j].star) ? [{ el, q: it.p.pucks[j] }] : []);
  const scaleOf = (it: (typeof items)[number]) => (it === items[0] && (!o.open || focused) ? CAP : 1);
  const width = (it: (typeof items)[number]) => Math.max(W * scaleOf(it), it.lw + shown(it).length * STEP);

  const wire = (el: Element, go: () => void) => {
    const run = (e: Event) => { e.stopPropagation(); if (active) go(); };
    el.addEventListener('click', run);
    el.addEventListener('keydown', (e) => { const key = (e as KeyboardEvent).key; if (key === 'Enter' || key === ' ') { e.preventDefault(); run(e); } });
  };
  /** wskazana ikona nad sąsiednimi (dym Etny ginął pod karteczką Acireale), potem z powrotem na swoje miejsce w kolejności */
  const raise = (i: number, up: boolean) => {
    const { el } = items[i], next = up ? null : items[i + 1]?.el ?? null;
    if (el.nextElementSibling !== next && !el.contains(document.activeElement)) g.insertBefore(el, next);
  };
  for (const [i, it] of items.entries()) {
    it.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { it.el.classList.add('pi-over'); raise(i, true); } });
    it.el.addEventListener('pointerleave', (e) => { it.el.classList.remove('pi-over'); if (e.pointerType === 'mouse') raise(i, false); });
    const main = it.el.querySelector<SVGGElement>('.seamless-sticker')!;
    wire(main, () => o.open?.(it.p.key, main));
    it.pucks.forEach((el, j) => wire(el, () => { const q = it.p.pucks[j]; if (q.key) o.open?.(q.key, el); else o.openDish?.(q.dish!); }));
  }

  const lensEl = g.querySelector<SVGGElement>('.pi-lens'), stampEls = [...g.querySelectorAll<SVGGElement>('.pi-lens > .seamless-sticker')];
  stampEls.forEach((el, i) => wire(el, () => o.open?.(stamps[i].key, el)));

  /** prostokąt w km mapy z papieru → px od początku mapy */
  const toPx = ([x0, y0, x1, y1]: Box) => [o.project([x0, y0]), o.project([x1, y1])].flat().map((v) => v * k) as Box;
  let lensAt: Box | null = null;
  // pola są w px z chwili układu (laidK), jak w pick()
  const names = () => o.laid?.((x, y) => {
    const [px, py] = o.project([x, y]).map((v) => v * laidK), inside = (b: Box) => px > b[0] && px < b[2] && py > b[1] && py < b[3];
    // rysunek ikony zwęża się ku górze: jej górne rogi są puste i niczego nie zasłaniają
    return zones.some(({ b, art }) => inside(b) && !(art && py < b[1] + (b[3] - b[1]) * 0.35 && Math.abs(px - (b[0] + b[2]) / 2) > (b[2] - b[0]) / 4)) || (!!lensAt && inside(lensAt));
  });
  function nearer() {
    const near = !crowded && k >= NEAR * o.home();
    // ruch tylu winiet naraz może być za ciężki dla słabego komputera
    if (near && !g.classList.contains('pi-near')) watchMotion(() => { crowded = true; nearer(); });
    g.classList.toggle('pi-near', near);
  }
  function layout(force = true) {
    const keep = laidK ? Math.exp(-FORGET * Math.abs(Math.log(k / laidK))) : 1;
    laidK = k;
    nearer();
    if (o.open && !focused) { countryLayout(k, force); return; }
    const pts = items.map((it) => [it.x * k, it.y * k]);
    // blok: ikona i karteczka pod nią; `at` to środek jego dolnej krawędzi
    const bw = items.map(width), bh = items.map((it) => H * scaleOf(it) + LH);
    // start z poprzedniego układu, nie od zera: inaczej mała zmiana przybliżenia potrafiła dać zupełnie inny układ
    const at = pts.map(([x, y], i) => { const [dx, dy] = last.off?.[i] ?? [0, 0]; return [x + dx * keep, y - LIFT + dy * keep]; });
    const lx = cx + (ins?.off[0] ?? 0), ly = cy + (ins?.off[1] ?? 0), lr = (ins?.r ?? 0) + 1.6 * ui;
    const lensBox = ins && focused ? toPx([lx - lr, ly - lr - 5 * ui, lx + lr, ly + lr]) : null;
    const [v0, v1] = o.view?.() ?? [-Infinity, Infinity];
    // punkt za krawędzią luzuje dosunięcie stopniowo; wyłączone od razu przestawiałoby ikonę i sąsiadów o pół karteczki
    const lo = pts.map(([x], i) => v0 + bw[i] / 2 - 2 * Math.max(0, v0 - x)), hi = pts.map(([x], i) => v1 - bw[i] / 2 + 2 * Math.max(0, x - v1));
    // pary rozsuwane po osi, na której brakuje mniej, zawsze w stronę, po której leżą ich punkty (nie chwilowe położenie
    // bloków), żeby przy przybliżaniu sąsiednie miejsca nie zamieniały się miejscami
    const spread = (at: number[][], axes: Map<number, 0 | 1>, first = 1, steps = 80, home = pts) => { for (let step = 0; step < steps; step++) {
      let moved = false;
      for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
        const dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], w = (bw[i] + bw[j]) / 2;
        // `at` to dolna krawędź, więc w pionie liczy się wysokość tego bloku, który leży niżej
        if (w + GAP - Math.abs(dx) <= 0.1 || (dy < 0 ? bh[i] : bh[j]) + GAP - Math.abs(dy) <= 0.1) continue;
        const sx = home[j][0] < home[i][0] ? -1 : 1, sy = home[j][1] < home[i][1] ? -1 : 1, ox = w + GAP - sx * dx, oy = (sy < 0 ? bh[i] : bh[j]) + GAP - sy * dy;
        const a = axisOf(axes, i * 100 + j, ox, oy, first), push = a ? (oy / 2) * sy : (ox / 2) * sx;
        at[i][a] -= push; at[j][a] += push;
        moved = true;
      }
      at.forEach((p, i) => {
        const hw = bw[i] / 2;
        if (lensBox) {
          // lupa stoi w miejscu: blok wychodzi z niej najkrótszą drogą
          const [a, d] = [[0, lensBox[0] - GAP - (p[0] + hw)], [0, lensBox[2] + GAP - (p[0] - hw)], [1, lensBox[1] - GAP - p[1]], [1, lensBox[3] + GAP - (p[1] - bh[i])]]
            .reduce((m, c) => (Math.abs(c[1]) < Math.abs(m[1]) ? c : m));
          if (p[0] + hw > lensBox[0] && p[0] - hw < lensBox[2] && p[1] > lensBox[1] && p[1] - bh[i] < lensBox[3]) { p[a] += d; moved = true; }
        }
        const x = Math.max(lo[i], Math.min(hi[i], p[0]));
        if (Math.abs(x - p[0]) > 0.1) { p[0] = x; moved = true; }
      });
      if (!moved) break;
    } return at; };
    // plansza po otwarciu dopiero dobiera przybliżenie: układ z pierwszego nie może być startem następnego
    const now = performance.now(), key = [k, v0, v1, ...bw].join(), young = !o.open && now - freshAt < 1000 && key !== freshKey;
    if (last.off && !young) spread(at, last.axes);
    else {
      if (now - freshAt >= 1000) freshAt = now;
      freshKey = key;
      at.forEach((p, i) => { p[0] = pts[i][0]; p[1] = pts[i][1] - LIFT; });
      const starts = [1, 2, 0.5, 4, 0.25].flatMap((first) => [12, 80].map((steps) => spread(at.map((p) => [...p]), new Map(), first, steps)));
      // i czterdzieści z punktami lekko przesuniętymi, zawsze tak samo: przy kilkunastu miejscach (Sycylia) dają dużo krótsze kreski
      let seed = 11;
      const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;
      for (let n = 0; n < 40; n++) {
        const home = pts.map(([x, y]) => [x + rnd() * 80, y + rnd() * 104]);
        starts.push(spread(home.map(([x, y]) => [x, y - LIFT]), new Map(), [1, 2, 0.5, 4, 0.25][n % 5], n % 2 ? 80 : 12, home));
      }
      settle(pts.map(([px, py], i) => ({ px, py, w: bw[i], h: bh[i], lo: lo[i], hi: hi[i] })), lensBox, starts).forEach((p, i) => { at[i] = p; });
      // następne układy trzymają osie tego
      last.axes.clear();
      at.forEach((p, i) => { for (let j = i + 1; j < at.length; j++) last.axes.set(i * 100 + j, Math.abs(at[j][0] - p[0]) >= (bw[i] + bw[j]) / 2 + GAP - 0.2 ? 0 : 1); });
    }
    last.off = at.map(([x, y], i) => [x - pts[i][0], y + LIFT - pts[i][1]]);
    zones = lensBox ? stamps.map((s) => ({ b: toPx(s.b), hit: { key: s.key } })) : [];
    lensAt = lensBox;
    draw(at);
    names();
  }
  /** ikony, karteczki i pola trafienia w podanych miejscach (null: miejsca teraz nie widać) */
  function draw(at: (number[] | null)[]) {
    items.forEach((it, i) => {
      const a = at[i];
      for (const el of [it.el, it.lead]) el.style.display = a ? '' : 'none';
      if (!a) { it.on = false; return; }
      const row = shown(it);
      it.pucks.forEach((el) => (el.style.display = row.some((r) => r.el === el) ? '' : 'none'));
      const px = it.x * k, py = it.y * k, x = a[0] - px, y = a[1] - py, w = it.lw + row.length * STEP, left = x - w / 2, mid = y - LH / 2;
      if (it.w !== w) {
        it.w = w;
        for (const el of [it.box, it.shade]) el.setAttribute('width', w.toFixed(1));
        it.tape.innerHTML = tapeSvg(0, -LH / 2, w, 2.4);
      }
      const s = scaleOf(it);
      row.forEach(({ q }, j) => {
        const qx = left + it.lw + STEP * (j + 0.5) - 3;
        // w górę pole sięga o zapas na własną ikonę, inaczej krążek tuż pod nią miałby na telefonie mniej niż 44 px
        zones.unshift({ b: [px + qx - STEP / 2, py + mid - LH / 2 - SLACK, px + qx + STEP / 2, py + mid + LH / 2], hit: q.key ? { key: q.key } : { key: it.p.key, dish: q.dish } });
      });
      zones.push({ b: [px + x - (W * s) / 2, py + y - LH - H * s, px + x + (W * s) / 2, py + y - LH], hit: { key: it.p.key }, art: true }, { b: [px + left, py + y - LH, px + left + w, py + y], hit: { key: it.p.key } });
      // pola trafienia są już w nowym miejscu, a rysunek dochodzi do niego płynnie; miejsce dopiero pokazane staje od razu
      const jump = !it.on || calm() || g.style.display === 'none' || Math.hypot(x - it.ox, y - it.oy) < GLIDE_MIN;
      it.on = true; it.tx = x; it.ty = y;
      if (jump) put(it, x, y);
      else { put(it, it.ox, it.oy); if (!glideRaf) { glideT = performance.now(); glideRaf = requestAnimationFrame(glide); } }
    });
  }
  /** ikona, kreska, karteczka i krążki w odległości x, y (px) od punktu miejsca */
  function put(it: (typeof items)[number], x: number, y: number) {
    it.ox = x; it.oy = y;
    // karteczka lekko przekrzywiona wokół swojego środka, krążki idą za nią
    const left = x - it.w / 2, mid = y - LH / 2, tilt = (it.p.name.length % 3) - 1.2, slope = Math.tan((tilt * Math.PI) / 180);
    it.icon.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - LH).toFixed(1)}) scale(${scaleOf(it)})`);
    it.stem.setAttribute('d', `M0 0L${x.toFixed(1)} ${(y - 4).toFixed(1)}`);
    it.label.setAttribute('transform', `translate(${left.toFixed(1)} ${mid.toFixed(1)}) rotate(${tilt.toFixed(1)} ${(it.w / 2).toFixed(1)} 0)`);
    shown(it).forEach(({ el }, j) => {
      const qx = left + it.lw + STEP * (j + 0.5) - 3;
      el.setAttribute('transform', `translate(${qx.toFixed(1)} ${(mid + (qx - x) * slope).toFixed(1)})`);
    });
  }
  let glideRaf = 0, glideT = 0;
  function glide(now: number) {
    const f = 1 - Math.exp(-Math.max(0, now - glideT) / GLIDE);
    glideT = now; glideRaf = 0;
    for (const it of items) {
      const dx = it.tx - it.ox, dy = it.ty - it.oy;
      if (!it.on || (!dx && !dy)) continue;
      if (Math.hypot(dx, dy) < 0.5) { put(it, it.tx, it.ty); continue; }
      put(it, it.ox + dx * f, it.oy + dy * f);
      glideRaf ||= requestAnimationFrame(glide);
    }
  }
  // szerokość liczona przed wczytaniem kroju pisma byłaby z kroju zastępczego; układ z niej nie może być startem następnego,
  // bo wynik zależałby od tego, czy krój zdążył się wczytać
  void document.fonts.load(ctx.font).then(() => {
    const was = items.map((it) => it.lw);
    for (const it of items) it.lw = ctx.measureText(it.p.name).width + 14;
    if (items.some((it, i) => Math.abs(it.lw - was[i]) > 0.5)) last.off = undefined;
    if (k) layout();
  });
  const place = () => { for (const it of items) for (const el of [it.lead, it.el]) el.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${1 / k})`); };

  function sync() {
    const on = !!o.open && g.style.display !== 'none' && g.classList.contains('seamless-swap') && !svg.matches('.layer-this-month, .layer-passport, .layer-thread, .layer-areas');
    if (on === active) return;
    active = on;
    if (!on && g.contains(document.activeElement)) (document.activeElement as SVGElement).blur();
    g.querySelectorAll('[role="button"]').forEach((el) => el.setAttribute('tabindex', on ? '0' : '-1'));
  }
  if (o.open) new MutationObserver(sync).observe(svg, { attributes: true, attributeFilter: ['class'] });
  let movingT = 0, riseT = 0;
  /** winiety leżą, póki kamera leci; `rise` woła focus() i każdy ruch kamery (moving) */
  function rise() {
    clearTimeout(riseT);
    riseT = window.setTimeout(() => {
      risen = o.R.code;
      // od stolicy na zewnątrz, jak rozkładana strona
      const [cap] = items, far = items.map((it) => Math.hypot(it.x - cap.x, it.y - cap.y)), max = Math.max(...far) || 1;
      items.forEach((it, i) => it.el.style.setProperty('--pi-wait', `${Math.round((far[i] / max) * 550)}ms`));
      g.classList.replace('pi-flat', 'pi-rise');
      riseT = window.setTimeout(() => g.classList.remove('pi-rise'), 1400);
    }, 220);
  }
  function lay(on: boolean) {
    if (!on) { if (risen === o.R.code) risen = ''; clearTimeout(riseT); g.classList.remove('pi-flat', 'pi-rise'); return; }
    // ikony już widoczne (wejście przewijaniem) stoją dalej
    if (!POP || calm() || risen === o.R.code || (o.open && g.style.display !== 'none' && +(g.style.opacity || 0) > 0.3)) { risen = o.R.code; return; }
    g.classList.add('pi-flat');
    rise();
  }
  if (o.open) country.set(o.uid, { sides: [], blocks: () => items.map((it) => ({ x: it.x, y: it.y, w: width(it) })), apply: (at, nk) => { if (focused) return; k = laidK = nk; place(); zones = []; draw(at); } });
  return {
    g, sync,
    hit(nk: number) {
      if (nk === k) return;
      k = nk;
      place();
      if (Math.abs(Math.log(k / (laidK || 1e-9))) > 0.03) layout(false);
    },
    moving() {
      if (g.classList.contains('pi-flat')) rise();
      g.classList.add('seamless-moving');
      clearTimeout(movingT);
      movingT = window.setTimeout(() => { g.classList.remove('seamless-moving'); if (laidK !== k) layout(); else names(); }, 200);
    },
    focus(on: boolean) { g.classList.toggle('seamless-focused', on); if (on !== focused) { focused = on; lay(on); if (k) { last.off = undefined; layout(); } } },
    reproject() {
      for (const it of items) [it.x, it.y] = o.project(it.p.at);
      if (lensEl) {
        // km → px mapy: macierz liczona w punkcie miasta, jak spód regionu
        const p = o.project([cx, cy]), [a, b] = o.project([cx + 1, cy]).map((v, i) => v - p[i]), [c, d] = o.project([cx, cy + 1]).map((v, i) => v - p[i]);
        lensEl.setAttribute('transform', `matrix(${[a, b, c, d, p[0] - a * cx - c * cy, p[1] - b * cx - d * cy].map((v) => v.toFixed(5)).join(' ')})`);
      }
      if (k) { place(); layout(); }
    },
    /** miejsce albo danie w punkcie (px od początku mapy przy bieżącym przybliżeniu) */
    pick(x: number, y: number): PlaceHit | null {
      // układ liczy się od nowa dopiero po zmianie przybliżenia o 3% (hit), więc pola są w px z chwili układu
      x *= laidK / k; y *= laidK / k;
      // najbliższe pole w zasięgu palca; trafione wprost ma odległość 0, a z równych wygrywa pierwsze (krążki przed ikonami)
      let best: PlaceHit | null = null, min = Infinity;
      for (const { b, hit } of zones) {
        const d = Math.max(b[0] - x, x - b[2], b[1] - y, y - b[3], 0);
        if (d <= SLACK && d < min) { min = d; best = hit; }
      }
      return best;
    },
    /** podświetlenie miejsca wskazanego poza mapą (panel planszy) */
    highlight(key: string) {
      stampEls.forEach((el, i) => el.classList.toggle('on', stamps[i].key === key));
      // najpierw powroty (od końca, bo każda wraca przed następną), potem wskazana, żeby została na wierzchu
      for (let i = items.length - 1; i >= 0; i--) if (items[i].p.key !== key) raise(i, false);
      for (const [i, it] of items.entries()) {
        if (it.p.key === key) raise(i, true);
        it.el.querySelector('.seamless-sticker')!.classList.toggle('on', it.p.key === key);
        it.pucks.forEach((el, j) => el.classList.toggle('on', !!key && it.p.pucks[j].key === key));
      }
    },
  };
}
