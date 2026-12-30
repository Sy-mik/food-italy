// Mapy regionów z papieru (styl C prototypu prototypes/sardegna-2d.html) zamiast makiety 3D: rozmowa 11 grudnia
// 2026, Szymon wybrał ten styl dla Sardynii; 12 grudnia doszła Kalabria. Region z pasów wysokości wyciętych jak arkusze
// papieru, miejsca to naklejki z ręcznie rysowanymi winietami, a na nich ruch (ogień, rożen, dym, łódź, owce, flaga).
// Kliknięte miejsce otwiera dużą kartę ze sceną i dłuższym opisem (card.ts, od B-137 osobno; własne sceny ma tylko część
// miejsc, pozostałe pokazują swoją winietę w powiększeniu). Makietę 3D Sardynii (?island3d) usunięto w B-108 (D-040).
//
// Wszystko, czym regiony się różnią, jest w ustawieniach regionu (region.ts; sardegna.ts, calabria.ts): geometria,
// winiety, miejsca, podpisy, ozdoby, sceny. flatBoard(region) daje createBoard dla silnika.
//
// Mapa udaje Board silnika (engine.ts) jak regions/sicilia-2d.ts: płótno planszy jest puste i przezroczyste, a nad nim
// leży SVG tej samej wielkości (pointer-events: none), więc przybliżanie, gesty, panel z miejscami, pasek kart na
// telefonie i adresy miejsc działają jak przy makiecie. Miejsce pod kursorem liczy tagAt z prostokątów winiet.
// Bez obrotu (mapa ma północ u góry); NIGHT kładzie na mapę granatową zasłonę.
import './flat.css';
import type { Board, City, TagInfo } from '../../engine';
import { sticker } from './art';
import { createFlatCard, grainUrl } from './card';
import { esc, insetSvg, label, layoutOf, metrics, stampSvg, trailStamp } from './marks';
import type { FlatRegion, FlatLayout } from './region';
import { unfilter } from './unfilter';
import { createBase } from './base';
import { liftMotion } from './motion';
import { pickFrame } from './frame';
import { still, watchMotion } from '../../../../motion-off';
import type { createCanvasMap as CreateCanvasMap, MapLayer } from './canvas';

import { isPhone } from '../../../../bottom-sheet';
import { regionPlant } from '../../../../region-plant';
import { SMALL_ICONS } from '../../../../demo-flags';
import { createPlaceIcons, iconsOf, settleNames } from '../../../../map/place-icons';
import { openCityBook } from '../../../../map/city-book';

export { SARDEGNA_FLAT } from './sardegna-board';
export { SARDEGNA_FLAT_LEDE, SARDEGNA_FLAT_ALT } from './sardegna';
export { CALABRIA } from './calabria-board';
export { CALABRIA_FLAT_LEDE, CALABRIA_FLAT_ALT } from './calabria';
export type { FlatRegion } from './region';

let createCanvasMap: typeof CreateCanvasMap | undefined;
/** kod mapy na Canvas (?render=canvas) tylko z flagą; przed planszą */
export async function loadCanvasMap() { ({ createCanvasMap } = await import('./canvas')); }

/** piksele płótna planszy na kilometr (płótno jest puste, liczy się tylko jego rozmiar dla przybliżania) */
const U = 4;
/** Tytuł z wyciętych liter, każda na swoim skrawku (NAKLEJKI.md, zasada 10); szerokości liter z kroju strony. */
function titleSvg(R: FlatRegion) {
  const c = document.createElement('canvas').getContext('2d')!;
  c.font = 'italic 600 90px "Bodoni Moda", Georgia, serif';
  const [x0, y0] = R.titleAt ?? [R.frame[0] + 2, R.frame[1] + 12], y = 0;
  let x = 0;
  return `<g class="fm-title" transform="translate(${x0} ${y0}) scale(${R.ui ?? 1})">${[...R.name].map((ch, i) => {
    const w = c.measureText(ch).width / 10, cx = x + w / 2, a = [-3, 2, -1.5, 3, -2.5, 1, 2.5, -2][i % 8];
    x += w + 1.6;
    return `<g transform="translate(${cx.toFixed(2)} ${y}) rotate(${a})"><g filter="url(#fm-paper)"><path fill="#fbf3df" d="M${(-w / 2 - 0.8).toFixed(2)}-6L${(w / 2 + 0.9).toFixed(2)}-5.6 ${(w / 2 + 0.6).toFixed(2)} 3.2 ${(-w / 2 - 0.6).toFixed(2)} 3z"/></g><text y="1.6" text-anchor="middle">${esc(ch)}</text></g>`;
  }).join('')}</g>`;
}
/** Łebek szpilki na prawdziwym punkcie miejsca (NAKLEJKI.md, zasada 8): zamiast pustego kółka. */
const pinHead = (x: number, y: number, k: number, edge = true) => `<g filter="url(#${edge ? 'fm-stickC' : 'fm-paper'})"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${1.15 * k}" fill="#b8372a"/><circle cx="${(x - 0.35 * k).toFixed(1)}" cy="${(y - 0.4 * k).toFixed(1)}" r="${0.38 * k}" fill="#ffe6dc" opacity=".8"/></g>`;

interface Hit { tag: number; rects: number[][]; circle?: number[]; box: number[] }

/** Mapa SVG i prostokąty miejsc (jednostki mapy, km). */
function buildMap(R: FlatRegion, L: FlatLayout, dio = false, icons = false, decor = dio) {
  // diorama: taśma, szpilki i tytuł dioramy, a w oprawie (`decor`) jej winiety; układ miejsc i karteczki z pieczątkami bez zmian
  const vigs = decor ? { ...R.vig, ...R.dio?.vig } : R.vig;
  const { VX, VY, VW, VH, VIG_W, VS, VH2 } = metrics(R), GEO = R.geo;
  // k: skala podpisów i pieczątek na większych mapach (Kalabria i Sardynia: 1)
  const k = R.ui ?? 1, sr = 4.3 * k, sd = 9.4 * k;
  const hits: Hit[] = [];
  let places = '';
  for (const { tag, id, vig, pt, at: [ax, ay], name, sub, dishes: ds } of L.spots) {
    const top = ay - VH2, bottom = ay + VH2;
    let g = '';
    if (pt && Math.hypot(pt[0] - ax, pt[1] - bottom) > 5 * k) g += `<path class="lead" d="M${pt[0].toFixed(1)} ${pt[1].toFixed(1)}L${ax.toFixed(1)} ${bottom.toFixed(1)}"/>`;
    if (pt) g += pinHead(pt[0], pt[1], k);
    g += sticker(vigs[vig], `translate(${(ax - VIG_W / 2).toFixed(2)} ${top.toFixed(2)}) scale(${VS})`, 'fm-stickV');
    const ly = bottom + 5.6 * k;
    const { svg, left, w, cx, cy, bottom: lb } = label(ax, ly, name, sub, k, ds.length, dio);
    const stamps = ds.map((d, i) => stampSvg(d, cx(i), cy, sr)).join('');
    places += `<g class="fm-pl" data-tag="${tag}">${g}${svg}${stamps}</g>`;
    const rv = [ax - VIG_W / 2, top - 2, ax + VIG_W / 2, lb], rl = [left, ly - 6 * k, left + w, lb];
    hits.push({ tag, rects: [rv, rl], box: [Math.min(rv[0], rl[0]), rv[1], Math.max(rv[2], rl[2]), rl[3]] });
  }
  // stolica: winieta miasta (bez tagu) i miejsca w niej jako pieczątki obok
  const { at: [cx, cy], pt: cityPt } = L.city;
  // małe ikony: miejsca rysuje createPlaceIcons (svgLayer); tu zostają tylko pola, do których plansza przybliża widok
  if (icons) {
    places = ''; hits.length = 0;
    const box = ([x, y]: number[]) => [x - VIG_W / 2, y - VIG_W * 0.8, x + VIG_W / 2, y + 8 * k];
    for (const s of L.spots) { const [ox, oy] = R.spots[s.id].off ?? [0, 0]; hits.push({ tag: s.tag, rects: [], box: box([s.at[0] - ox, s.at[1] - oy]) }); }
    for (const s of L.stamps) hits.push({ tag: s.tag, rects: [], box: box(R.inset ? s.at : cityPt) });
  }
  let city = sticker(vigs[L.city.vig], `translate(${(cx - VIG_W / 2).toFixed(2)} ${(cy - VH2).toFixed(2)}) scale(${VS})`, 'fm-stickV');
  city += pinHead(cityPt[0], cityPt[1], k);
  city += label(cx, cy + VH2 + 5.6 * k, L.city.name, undefined, k, 0, dio).svg;
  if (R.inset && !icons) places += insetSvg(R, cityPt, k);
  for (const st of icons ? [] : L.stamps) {
    const { svg, rect } = trailStamp(R, st, cityPt, k, { dio }), [sx, sy] = st.at;
    places += `<g class="fm-pl fm-st" data-tag="${st.tag}">${svg}</g>`;
    hits.push({ tag: st.tag, rects: [rect], circle: [sx, sy, 6.5 * k], box: [sx - 22 * k, sy - 26 * k, sx + 22 * k, sy + 16 * k] });
  }
  const A = GEO.areas, marks = GEO.marks;
  const txt = (names: string[] | undefined, cls: string, up = false) => (names ?? []).map((a) => { const p = A[a];
    return p ? `<text class="${cls}" x="${p[0]}" y="${p[1]}" text-anchor="middle">${esc(up ? a.toUpperCase() : a)}</text>` : ''; }).join('');
  const area = txt(R.areas, 'area') + txt(R.outAreas, 'area out') + txt(R.seas, 'area seaname', true);
  const towns = Object.entries(R.towns).map(([key, n]) => { const p = marks[key]; if (!p) return ''; const [x, y] = p, left = R.townsLeft?.includes(key);
    return `<g class="fm-town">${dio ? pinHead(x, y, k, false) : `<circle cx="${x}" cy="${y}" r="${0.75 * k}" fill="#2a1c12"/>`}<text class="town" data-dot="${x} ${y}" x="${x + (left ? -1 : 1) * (dio ? 2 : 1.6) * k}" y="${y + 1.1 * k}" text-anchor="${left ? 'end' : 'start'}">${esc(n)}</text></g>`; }).join('');
  const bands = GEO.bands;
  // sąsiedzi na mapie (geo.region): ląd to blady arkusz, kolorowe arkusze regionu leżą w masce z jego granicy, poszerzonej
  // o 2 km w morze (wybrzeże ISTAT leży miejscami w głębi lądu z siatki). Filtr cienia na grupie zewnętrznej (żeby maska go
  // nie cięła) działa tylko w żywym SVG: do pierwszego obrazu spodu (ok. 0,1–0,3 s), albo gdy obraz się nie uda.
  // W obrazie spodu (base.ts, unshadow) cień to kopie w środku jednej maski, więc kończy się na granicy regionu
  const reg = GEO.region, inReg = (el: string) => (reg ? `<g filter="url(#fm-paper)"><g mask="url(#fm-reg)">${el}</g></g>` : el.replace('/>', ' filter="url(#fm-paper)"/>'));
  const bb = R.borderBox;
  const regDefs = reg ? `<mask id="fm-reg" maskUnits="userSpaceOnUse" x="${VX - 100}" y="${VY - 100}" width="${VW + 200}" height="${VH + 200}"><path d="${reg}" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></mask>
    <clipPath id="fm-land"><path d="${GEO.coast}"/></clipPath>${R.borderClip ? `<clipPath id="fm-bb"><path d="${R.borderClip}"/></clipPath>` : bb ? `<clipPath id="fm-bb"><rect x="${bb[0]}" y="${bb[1]}" width="${bb[2] - bb[0]}" height="${bb[3] - bb[1]}"/></clipPath>` : ''}` : '';
  const land = reg
    ? `<path class="nb" d="${GEO.coast}" filter="url(#fm-paper)"/>${inReg(`<path class="p0" d="${GEO.coast}"/>`)}`
    : `<path class="p0" d="${GEO.coast}" filter="url(#fm-paper)"/>`;
  const border = reg && (bb || R.borderClip) ? `<g clip-path="url(#fm-land)"><path class="border" d="${reg}" clip-path="url(#fm-bb)"/></g>` : '';
  const svg = `<svg class="fm-map${dio ? ' fm-dio' : ''}" viewBox="${VX} ${VY} ${VW} ${VH}" preserveAspectRatio="none" overflow="visible" aria-hidden="true"${k !== 1 ? ` style="--fm-k:${k}"` : ''}><defs>
    <filter id="fm-paper" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx=".35" dy=".55" stdDeviation=".45" flood-color="#1d1208" flood-opacity=".45"/></filter>
    <filter id="fm-stickC" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius=".9" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
      <feDropShadow in="edge" dx=".3" dy=".5" stdDeviation=".35" flood-color="#1d1208" flood-opacity=".45" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="fm-stickV" x="-30%" y="-90%" width="160%" height="210%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.6" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
      <feDropShadow in="edge" dx="1.2" dy="2" stdDeviation="1.4" flood-color="#1d1208" flood-opacity=".5" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    ${regDefs}
  </defs>
  <g class="fm-base"><rect class="sea" x="${VX - 300}" y="${VY - 300}" width="${VW + 600}" height="${VH + 600}"/>
  <path class="shallow" d="${GEO.coast}" stroke-width="7" filter="url(#fm-paper)"/>
  ${land}
  ${R.bands.map((th, i) => inReg(`<path class="p${i + 1}" d="${bands[th]}"/>`)).join('')}
  ${border}</g>${area}${towns}
  ${R.decor}${dio ? titleSvg(R) : ''}
  <g class="fm-city">${icons ? '' : city}</g>${places}</svg>`;
  return { svg, hits };
}

/** Rożen na mapie: obrót wokół osi to spłaszczanie w pionie, ze stroną skóry (spit-a) i mięsa (spit-b). */
interface Spit { el: SVGGElement; cx: number; cy: number; a: number; per: number; ph: number; sa: HTMLElement | null; sb: HTMLElement | null }

/** bieżąca mapa (najwyżej jedna naraz): przez nią openFlatCard otwiera kartę */
type Go = (tag: number) => void;
let current: { openCard: (tag: number, openDish: (id: string) => void, go?: Go) => void; syncCard: (tag: number) => void } | null = null;
/** Duża karta miejsca nad mapą (RegionModel.card w regions/index.ts, woła ją capitals/index.ts po kliknięciu miejsca);
 *  `go`: przejście do innego miejsca strzałkami karty (capitals/index.ts przypina je i przybliża, potem otwiera kartę). */
export function openFlatCard(tag: number, openDish: (id: string) => void, go?: Go) { current?.openCard(tag, openDish, go); }
/** Wskazano inne miejsce (np. w panelu obok, gdy karta jest otwarta): karta innego miejsca się zamyka (RegionModel.syncCard). */
export function syncFlatCard(tag: number) { current?.syncCard(tag); }

/** createBoard silnika dla mapy z papieru regionu R (RegionModel.make w regions/index.ts); `canvas`: mapa rysowana na Canvas
 *  w stylu dioramy (canvas.ts, B-056; na razie tylko Sardynia pod ?render=canvas), bez tego SVG jak dotąd;
 *  `dio`: to samo SVG z terenem i morzem dioramy (dio-paint.ts, tylko z ?dio=on); `decor`: rama, roślina i winiety dioramy, także na płaskiej mapie
 *  (B-277; DECOR w demo-flags.ts, wszystkie regiony; winiety tam, gdzie region je ma) */
export const flatBoard = (R: FlatRegion, canvas = false, dio = false, decor = dio) => (cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}) => createFlatBoard(R, cv, city, opts, canvas, dio && !canvas, decor && !canvas);

function createFlatBoard(R0: FlatRegion, cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}, canvas = false, dio = false, decor = false): Board {
  // winiety dioramy odrobinę większe, bo są główną ozdobą mapy (jak w canvas.ts, vigSize)
  const R = decor && R0.dio?.vig ? { ...R0, vigW: (R0.vigW ?? 26) * 1.12 } : R0;
  const { VX, VY, VW, VH } = metrics(R), SPOTS = R.spots, frame = R.frame;
  const W = Math.round(VW * U), H = Math.round(VH * U);
  cv.width = W; cv.height = H;
  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const known: Record<string, number> = {};
  TAGS.forEach((t, i) => { if (t) known[t.id] = i; });
  const T = new Proxy(known, { get: (o, k) => o[k as string] ?? 0 });
  const lay = layoutOf(R, TAGS, known);
  const { svg, hits } = buildMap(R, lay, dio, SMALL_ICONS && !canvas, decor);
  const stage = cv.parentElement!, stagewrap = cv.closest<HTMLElement>('.cp-stagewrap'), cp = cv.closest<HTMLElement>('.cp');
  // mapa: na Canvas (canvas.ts) albo SVG nad pustym płótnem planszy (niżej, svgLayer)
  const layer: MapLayer = canvas && stagewrap && createCanvasMap ? createCanvasMap({ R, cv, stage, stagewrap, lay, metrics: metrics(R), night: !!opts.night }) : svgLayer();

  /** Mapa jako SVG nad pustym płótnem planszy, ze spodem jako obrazem (base.ts) i naklejkami bez filtrów (unfilter.ts). */
  function svgLayer(): MapLayer {
    // nakładka nad płótnem: ta sama wielkość i położenie (płótno przybliża i przesuwa board-view.ts)
    stage.classList.add('fm-stage'); stagewrap?.classList.add('fm-sea');
    const wrap = document.createElement('div');
    wrap.className = 'fm';
    wrap.innerHTML = svg;
    stage.append(wrap);
    // filtry naklejek i cieni jako zwykły rysunek (unfilter.ts)
    // spód mapy (morze, arkusze z cieniami, granica: grupa .fm-base) jako obraz, przeliczany tylko po zatrzymaniu (base.ts)
    const painter = dio ? import('./dio-paint').then((m) => m.dioPainter(R)) : undefined;
    const base = createBase(wrap.querySelector<SVGSVGElement>('svg.fm-map')!, wrap, stage, [VX, VY, VW, VH], painter && (async (...a) => (await painter)(...a)));
    unfilter(wrap);
    // ruch winiet we własnych warstwach nad mapą (motion.ts): w WebKicie odświeżał całe SVG mapy w każdej klatce
    if (!still()) liftMotion(wrap.querySelector<SVGSVGElement>('svg.fm-map')!, wrap);
    watchMotion();
    // ziarno papieru i nocna zasłona na cały obszar mapy (także morze poza płótnem), pod nazwą miasta i przyciskami
    const paper = document.createElement('div');
    paper.className = 'fm-paper';
    paper.innerHTML = `<div class="fm-grain" style="background-image:url(${grainUrl()})"></div><div class="fm-veil"></div>${decor ? `<div class="fm-frame ${pickFrame(R)}">${regionPlant(R.code)}</div>` : ''}`;
    stagewrap?.classList.toggle('fm-dio-on', dio); stagewrap?.classList.toggle('fm-framed', decor);
    stage.after(paper);
    // Przybliżanie zmienia szerokość płótna co klatkę. Nakładka nie zmienia wtedy rozmiaru (to rysowałoby całe SVG
    // z filtrami od nowa w każdej klatce), tylko skaluje się transformacją jak gotowy obraz; ostro, w nowym rozmiarze,
    // rysuje się dopiero, gdy płótno przez SETTLE ms stoi (pomiar 12 grudnia 2026: przy przybliżaniu kółkiem GPU
    // 770–820 → ok. 165 ms na sekundę, płynność 45–54 → 60 klatek, wolne klatki 10–26% → 0).
    // Pojedyncza zmiana (przycisk ZOOM IN / OUT skacze od razu do 2×, zmiana okna) rysuje się od razu: skalowanie
    // obrazu dałoby tylko rozmycie i SETTLE ms czekania. Obraz skaluje się dopiero, gdy zmiany idą seriami (kółko,
    // gładzik, dwa palce, płynne przybliżanie do miejsca), czyli następna przychodzi przed upływem BURST ms.
    const icons = SMALL_ICONS ? iconLayer(wrap) : null;
    const SETTLE = 180, BURST = 120;
    let rw = 0, rh = 0, settle = 0, last = -Infinity;
    const settleNow = () => {
      const w = cv.offsetWidth, h = cv.offsetHeight;
      if (w !== rw || h !== rh) base?.resized();
      settle = 0; rw = w; rh = h;
      wrap.style.width = `${rw}px`; wrap.style.height = `${rh}px`; wrap.style.transform = ''; wrap.style.willChange = '';
    };
    const sync = () => {
      wrap.style.left = `${cv.offsetLeft}px`; wrap.style.top = `${cv.offsetTop}px`;
      icons?.sync();
      const w = cv.offsetWidth, h = cv.offsetHeight, now = performance.now(), burst = now - last < BURST;
      last = now;
      if (!rw || !rh || !w || !h || (!burst && !settle)) { clearTimeout(settle); settleNow(); return; }
      // własna warstwa tylko na czas gestu: na stałe trzymała rozmyte kafelki tam, gdzie winiety się ruszają
      if (w !== rw || h !== rh) wrap.style.willChange = 'transform';
      wrap.style.transform = w === rw && h === rh ? '' : `scale(${w / rw}, ${h / rh})`;
      clearTimeout(settle); settle = window.setTimeout(settleNow, SETTLE);
    };
    const ro = new ResizeObserver(sync);
    ro.observe(cv); ro.observe(stage);
    sync();
    paper.classList.toggle('fm-night', !!opts.night);

    /** punkt ekranu w jednostkach mapy */
    const toMap = (x: number, y: number) => { const r = cv.getBoundingClientRect(); return [VX + ((x - r.left) / r.width) * VW, VY + ((y - r.top) / r.height) * VH]; };
    const inR = (p: number[], r: number[]) => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3];
    function tagAt(x: number, y: number) {
      if (!cv.offsetWidth) return 0;
      const p = toMap(x, y);
      if (icons) return known[icons.pick(p)?.key.split('/')[1] ?? ''] ?? 0;
      // najpierw pieczątki stolicy (małe, obok winiety miasta), potem winiety
      for (const h of hits) if (h.circle && Math.hypot(p[0] - h.circle[0], p[1] - h.circle[1]) <= h.circle[2]) return h.tag;
      for (const h of hits) if (h.rects.some((r) => inR(p, r))) return h.tag;
      return 0;
    }
    // stolica nie ma numeru miejsca, więc kursor nad nią zgłasza osobno hoverCity
    let hlKey = '', overCity = false;
    const mark = () => icons?.highlight(overCity ? R.city : hlKey);
    return {
      root: wrap, tagAt,
      hoverCity(v) { if (v !== overCity) { overCity = v; mark(); } },
      dishAt: icons ? (x, y) => icons.pick(toMap(x, y))?.dish : undefined,
      cityAt: icons ? (x, y) => icons.pick(toMap(x, y))?.key === R.city : undefined,
      highlight(tag) { hlKey = tag ? `${R.city}/${TAGS[tag]?.id}` : ''; mark(); wrap.querySelectorAll('.fm-pl').forEach((g) => g.classList.toggle('on', +(g as SVGElement).dataset.tag! === tag)); },
      setNight(v) { paper.classList.toggle('fm-night', v); },
      destroy() {
        ro.disconnect(); clearTimeout(settle); base?.destroy();
        icons?.destroy(); wrap.remove(); paper.remove(); stage.classList.remove('fm-stage'); stagewrap?.classList.remove('fm-sea', 'fm-dio-on', 'fm-framed');
      },
    };
  }
  /** Małe ikony miejsc nad mapą: osobne SVG, które przy przybliżaniu nie skaluje się z mapą, więc ikony mają stały rozmiar. */
  function iconLayer(wrap: HTMLElement) {
    const el = document.createElement('div');
    el.className = 'fm';
    // stały rozmiar i własna warstwa: ruch ikon przy przybliżaniu nie odświeża mapy pod nimi
    el.style.cssText = 'width:1px;height:1px;will-change:transform';
    el.innerHTML = '<svg class="fm-map" overflow="visible" aria-hidden="true"><g><g></g></g></svg>';
    stage.append(el);
    const cam = el.querySelector<SVGGElement>('svg > g')!;
    let k = 0;
    const edge = decor ? 16 : 0; // karteczki nie wchodzą pod ramę (12 px na telefonie, flat.css)
    const pi = createPlaceIcons({ before: cam.firstElementChild!, uid: `fm-${R.code}`, R, L: lay, icons: iconsOf(R, lay, decor ? { ...R.vig, ...R.dio?.vig } : R.vig), project: (at) => at, home: () => Math.min(stage.clientWidth / VW, stage.clientHeight / VH), laid: (hit) => settleNames(wrap, hit),
      view: isPhone() ? () => { const r = (stagewrap ?? stage).getBoundingClientRect(), x = VX * k - cv.getBoundingClientRect().left; return [r.left + x + edge, r.right + x - edge]; } : undefined });
    pi.g.style.display = '';
    pi.reproject(); pi.focus(true);
    return {
      sync() {
        el.style.left = `${cv.offsetLeft}px`; el.style.top = `${cv.offsetTop}px`;
        k = cv.offsetWidth / VW;
        if (!k) return;
        cam.setAttribute('transform', `scale(${k}) translate(${-VX} ${-VY})`);
        pi.hit(k);
      },
      pick: (p: number[]) => pi.pick(p[0] * k, p[1] * k),
      highlight: pi.highlight,
      destroy() { el.remove(); },
    };
  }
  const px = (b: number[]): [number, number, number, number] => [(b[0] - VX) * U, (b[1] - VY) * U, (b[2] - VX) * U, (b[3] - VY) * U];
  // kursor ręki nad miejscem (board.signAt nic nie zwraca, więc capitals/index.ts zostawia kursor domyślny)
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || card.isOpen()) return;
    const city = !!layer.cityAt?.(e.clientX, e.clientY);
    layer.hoverCity?.(city);
    cv.style.cursor = city || layer.tagAt(e.clientX, e.clientY) ? 'pointer' : '';
  };
  const onLeave = () => layer.hoverCity?.(false);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerleave', onLeave);

  /* ---------- ruch: rożen (pętla) i przerwa w animacjach, gdy otwarta jest duża karta ---------- */
  let spits: Spit[] = [], raf = 0, cardOpen = false;
  function collect() {
    // rożna mapy SVG (na Canvas obraca je canvas.ts); rożna sceny otwartej karty obraca sama karta (card.ts)
    const root = layer.root;
    spits = (root ? [...root.querySelectorAll<SVGGElement>('[data-spit]')] : []).map((el) => {
      const [cx, cy, a, per, ph] = el.dataset.spit!.split(' ').map(Number);
      return { el, cx, cy, a, per, ph, sa: el.querySelector<HTMLElement>('.spit-a'), sb: el.querySelector<HTMLElement>('.spit-b') };
    });
  }
  function spin(t: number) {
    raf = 0;
    // mapa pod otwartą kartą stoi
    if (cardOpen) return;
    const st = still();
    for (const s of spits) {
      const c = st ? 1 : Math.cos(2 * Math.PI * (t / 1000 / s.per + s.ph));
      const k = (c < 0 ? -1 : 1) * Math.max(Math.abs(c), 0.07), skin = c >= 0;
      s.el.setAttribute('transform', `translate(${s.cx} ${s.cy}) rotate(${s.a}) scale(1 ${k.toFixed(3)})`);
      if (s.sa && s.sb && (s.sa.style.display === 'none') === skin) { s.sa.style.display = skin ? '' : 'none'; s.sb.style.display = skin ? 'none' : ''; }
    }
    if (!st && spits.length) raf = requestAnimationFrame(spin);
  }
  collect(); spin(0);

  /* ---------- duża karta miejsca (card.ts); plansza jest jej gospodarzem: nakładka, pauza mapy, historia na telefonie ---------- */
  /* Telefon: otwarta karta ma jeden wpis w historii (B-077), więc „wstecz” przeglądarki i gest wstecz na iPhonie zamykają
     kartę i zostawiają mapę regionu, zamiast wychodzić z regionu. Wpis ma ten sam adres; przejście strzałkami do innej
     karty nie dodaje wpisu (adres miejsca podmienia phone-strip.ts, replaceState). Zamknięcie przyciskiem albo
     przesunięciem w dół zdejmuje wpis (history.back). Po zdjęciu wpisu adres pokazuje miejsce z ostatniej karty. Gdy
     w karcie zmieniło się miejsce, krok wstecz zmienia adres, a router (main.ts, hashchange) otworzyłby region od nowa:
     znacznik fmView w stanie historii (czas i adres) mówi mu, że plansza została i ten adres już jest właściwy. */
  let histTok = '', afterPop: (() => void) | null = null, popFrom = '';
  const onPop = () => {
    if (!histTok || history.state?.fmCard === histTok) return;
    histTok = '';
    const before = location.hash, [, , c] = before.split('/'), id = TAGS[card.tag()]?.id;
    card.drop();
    const h = before.startsWith('#explainer/capitals/') && c && id ? `#explainer/capitals/${c}/${encodeURIComponent(id)}` : '';
    if (h && h !== before) {
      // znacznik tylko na chwilę: zdejmuje go router po użyciu albo ten zegar, gdy hashchange nie przyszedł
      const stamp = Date.now();
      history.replaceState({ ...(history.state ?? {}), fmView: { t: stamp, h } }, '', h);
      window.setTimeout(() => { if (history.state?.fmView?.t === stamp) { const { fmView: _, ...rest } = history.state; history.replaceState(rest, ''); } }, 1000);
    }
    // przejście do dania z karty (wireDishes) czeka na zdjęcie wpisu, a gdy adres się zmienił, także na hashchange (onHash)
    if (afterPop && popFrom === before) { const then = afterPop; afterPop = null; then(); }
  };
  const onHash = () => { const then = afterPop; afterPop = null; then?.(); };
  window.addEventListener('popstate', onPop);
  window.addEventListener('hashchange', onHash);
  /** duża karta albo książka stolicy nad mapą: mapa pod nią stoi */
  const shown = (open: boolean) => {
    cp?.classList.toggle('fm-card-open', open);
    layer.pause?.(open);
    cardOpen = open;
    if (open) { cancelAnimationFrame(raf); raf = 0; } else { collect(); if (!raf) spin(performance.now()); }
  };
  const card = createFlatCard(R, TAGS, {
    place: () => {
      const phone = !!cv.closest('.cp-strip');
      return { parent: phone ? cp ?? document.body : document.body, phone, keep: phone };
    },
    shown,
    // telefon: wpis w historii dla karty (jeden na kartę; przejście do innej karty zostaje przy tym samym wpisie). Gdy
    // bieżący wpis już jest wpisem karty (strzałki, przeładowanie albo „dalej” z otwartą kartą: capitals/index.ts,
    // cardFromHistory), karta go przejmuje, bez nowego wpisu (B-080)
    opened(_tag, u) {
      const phone = !!cv.closest('.cp-strip');
      if (phone && history.state?.fmCard) histTok = history.state.fmCard;
      else if (phone) {
        histTok = `${Date.now()}-${u}`;
        history.pushState({ ...(history.state ?? {}), fmCard: histTok }, '', location.href);
      }
    },
    userClose(then) {
      if (histTok && history.state?.fmCard === histTok) {
        afterPop = then ?? null; popFrom = location.hash;
        history.back();
        // zapas, gdyby popstate nie przyszedł
        if (then) window.setTimeout(() => { if (afterPop === then) { afterPop = null; then(); } }, 800);
        return true;
      }
      histTok = '';
      return false;
    },
    hasEntry: () => !!histTok,
  });
  // „wstecz” z objaśnienia otwartego w książce stolicy (B-238): plansza stoi na wpisie książki, więc książka wraca
  if (history.state?.fmBook && location.hash.split('/')[2] === R.city) openCityBook(R, TAGS, shown);
  const me = { openCard: card.open, syncCard: (tag: number) => { if (card.isOpen() && tag !== card.tag()) card.drop(); } };
  current = me;

  let hl = 0;
  return {
    size: [W, H], tags: TAGS, T,
    destroy() {
      card.destroy(); cancelAnimationFrame(raf);
      window.removeEventListener('popstate', onPop); window.removeEventListener('hashchange', onHash); raf = 0; layer.destroy(); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerleave', onLeave);
      cv.style.cursor = '';
      if (current === me) current = null;
    },
    rotate() {},
    setNight(v) { layer.setNight(v); },
    highlight(tag) {
      if (tag === hl) return;
      hl = tag;
      layer.highlight(tag);
    },
    setQuiet() {},
    tagAt: (x, y) => layer.tagAt(x, y),
    openCity: (x, y) => !!layer.cityAt?.(x, y) && openCityBook(R, TAGS, shown),
    bounds: () => px(frame),
    mainBounds: () => px(frame),
    setSigns() {},
    plotSprites: () => ({}),
    signAt(x, y) { const dish = layer.dishAt?.(x, y); return dish ? { tag: layer.tagAt(x, y), dish } : null; },
    tagBounds(tag) { const h = hits.find((x) => x.tag === tag); return h ? px(h.box) : null; },
    rot: () => 0,
    project: () => [0, 0],
    hide() {},
  };
}
