// Sardynia jako mapa z papieru (styl C prototypu prototypes/sardegna-2d.html) zamiast makiety 3D: rozmowa 11 grudnia
// 2026, Szymon wybrał ten styl i poprosił, żeby zastąpił widok Sardynii. Wyspa z pasów wysokości wyciętych jak arkusze
// papieru, miejsca to naklejki z ręcznie rysowanymi winietami, a na nich ruch (ogień, rożen, dym, łódź, owce, flaga).
// Kliknięte miejsce otwiera dużą kartę ze sceną i dłuższym opisem (openCard; własne sceny mają ognisko pasterzy,
// Cabras i Gavoi, pozostałe miejsca pokazują swoją winietę w powiększeniu). ?island3d przywraca makietę 3D (regions/index.ts).
//
// Mapa udaje Board silnika (engine.ts) jak regions/sicilia-2d.ts: płótno planszy jest puste i przezroczyste, a nad nim
// leży SVG tej samej wielkości (pointer-events: none), więc przybliżanie, gesty, panel z miejscami, pasek kart na
// telefonie i adresy miejsc działają jak przy makiecie. Miejsce pod kursorem liczy tagAt z prostokątów winiet.
// Bez obrotu (mapa ma północ u góry); NIGHT kładzie na mapę granatową zasłonę.
//
// Z danych: wybrzeże i pasy wysokości z regions/data/sardegna.flat.json (z sardegna.relief.json, Tilezen Terrain Tiles,
// generator w prototypes/sardegna-2d-src/: gen.mjs, potem flat.mjs), punkty miejsc z plot-geo.ts, Cagliari
// z region-capitals.ts, treści miejsc z tagów planszy Cagliari (cities/cagliari.ts). Umowne: kolory arkuszy, rysunki,
// przesunięcia winiet od punktów, położenie ogniska pasterzy (obok Gavoi) i trzech pieczątek w zatoce Cagliari.
import './flat.css';
import GEO from '../data/sardegna.flat.json';
import type { Board, City, TagInfo } from '../../engine';
import { dishes, dishesByRegion, ICONS, iconFor, type DishEntry } from '../../../../data';
import { illustrationFor } from '../../../../illustrations';
import { dishRowsHtml } from '../../../../panel';
import { markOf, onProgressChange, toggleMark, triedAt, type Mark } from '../../../../progress';
import { canon, triedIn } from '../../../../passport/rules';
import { regionStamp, stampDate, tiltFor } from '../../../../passport/pixelart';
import { passportHref } from '../../../../passport/toast';
import { regionName } from '../../../../strings';
import { PLOT_WHERE } from '../../plot-geo';
import { REGION_CAPITALS } from '../../../../region-capitals';
import { VIG, sticker, compass, scaleBar, boat, nuraghe, scenePastori, sceneVignette } from './art';
import { sceneCabras } from './scenes/cabras';
import { sceneGavoi } from './scenes/gavoi';

export const SARDEGNA_FLAT_LEDE = 'All of Sardinia as a paper map, north at the top: the island is cut from stacked sheets, one for each band of height, and the pictures of the places are drawn much larger than they really are. Cagliari is on the southern coast. The places in the countryside stand where they really are; the shepherds’ fire and the three places inside Cagliari are placed by eye. Pick a place to open its big card.';
export const SARDEGNA_FLAT_ALT = 'Paper-cut map of Sardinia with north at the top and the sea around it. The island is cut from stacked sheets of coloured paper, one for each band of height, greener and darker towards the mountains in the centre and east. Paper stickers mark the food places: Cagliari’s walled hill and tower on the southern coast with three dish stamps in its gulf, a reed boat on the Cabras lagoon in the west, a bakery with stacks of flat bread near Nuoro, a stone hut with sheep and cheeses at Gavoi, a fire with a suckling pig on a turning spit beside it, a stone tower above the sea in Ogliastra and a granite farmhouse with cork oaks in Gallura.';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const [VX, VY, VW, VH] = GEO.viewBox;
/** piksele płótna planszy na kilometr (płótno jest puste, liczy się tylko jego rozmiar dla przybliżania) */
const U = 4;
const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((GEO.center[0] * Math.PI) / 180);
/** punkt (długość, szerokość) na mapie: 1 jednostka = 1 km, północ u góry */
const geo = (p: readonly number[]): [number, number] => [(p[0] - GEO.center[1]) * KM_LON, -(p[1] - GEO.center[0]) * KM_LAT];
const add = (a: number[], b: number[]): [number, number] => [a[0] + b[0], a[1] + b[1]];

/** Miejsca na mapie, według id tagu: winieta przesunięta o `off` od swojego punktu (`near`: punkt innego miejsca, bez
 *  kropki), `sub`: miasto pod nazwą; miejsca w Cagliari to pieczątki przesunięte o `stamp` od miasta. */
interface Spot { vig?: string; off?: number[]; near?: string; sub?: string; stamp?: number[]; short?: string }
const SPOTS: Record<string, Spot> = {
  gallura: { vig: 'gallura', off: [2, -2] },
  barbagia: { vig: 'carasau', off: [11, -11], sub: 'Nuoro' },
  gavoi: { vig: 'gavoi', off: [-1, 8] },
  ogliastra: { vig: 'ogliastra', off: [13, 9], sub: 'Lanusei' },
  cabras: { vig: 'cabras', off: [-11, 0] },
  pastori: { vig: 'pastori', near: 'gavoi', off: [-35, -13] },
  mercato: { stamp: [-12, 14], short: 'Market' },
  trattoria: { stamp: [0, 19], short: 'Trattoria' },
  pasticceria: { stamp: [12, 14], short: 'Pastry shop' },
};
/** winieta samego miasta (bez tagu: miejsca w nim to pieczątki) */
const CITY_OFF = [-2, -17];
const AREAS_SHOWN = ['Nurra', 'Logudoro', 'Anglona', 'Baronia', 'Planargia', 'Marmilla', 'Campidano', 'Sulcis', 'Iglesiente', 'Sarrabus', 'Trexenta'];
const TOWNS: Record<string, string> = { sassari: 'Sassari', olbia: 'Olbia', oristano: 'Oristano', alghero: 'Alghero', iglesias: 'Iglesias' };
/** winieta: 26 km szerokości (ok. 18% szerokości wyspy), pole rysunku 100 × 80 */
const VIG_W = 26, VS = VIG_W / 100, VH2 = VIG_W * 0.4;
/** wyspa z winietami (do kadru całej mapy) */
const ISLAND = [-92, -140, 88, 142];

const shortName = (t: TagInfo) => t.name.split(' · ')[0];
const byDish = (id: string) => dishes.find((d) => d.id === id);

/* ---------- paszport w dużej karcie: „Tried it / Want to try” przy daniu i pieczątka regionu ----------
   Ten sam magazyn co panel dania i paszport (src/progress.ts): oznaczenie tutaj liczy się wszędzie. Pieczątka to ta
   sama pieczątka wjazdowa co w paszporcie (passport/pixelart.ts); pojawia się po pierwszym spróbowanym daniu regionu.
   Rozmowa 11–12 grudnia 2026, punkt 6 listy ulepszeń karty. */
function markRow(d: DishEntry) {
  const m = markOf(d.id);
  return `<div class="mark-row fm-mark" role="group" aria-label="${esc(d.name.it)}: your list" data-dish="${esc(d.id)}">
    <button type="button" class="mark-btn mark-tried" data-mark="tried" aria-pressed="${m === 'tried'}"><span aria-hidden="true">✓</span> Tried it</button>
    <button type="button" class="mark-btn mark-want" data-mark="want" aria-pressed="${m === 'want'}"><span aria-hidden="true">☆</span> Want to try</button></div>`;
}
const passHtml = (code: string) => `<div class="fm-pp" data-region="${esc(code)}"><span class="fm-pp-stamp" data-on=""></span>
  <p class="fm-pp-t"><b>${esc(regionName(code))}</b> in your passport<br><span class="fm-pp-n"></span></p>
  <a class="fm-pp-a" href="${passportHref(code)}">Open your passport</a></div>`;
/** Licznik i pieczątka regionu; `thud`: nowa pieczątka uderza w kartę (bez ruchu przy ograniczonym ruchu). */
function passFill(box: HTMLElement, thud: boolean) {
  const code = box.dataset.region!, all = canon(dishesByRegion(code)), tried = triedIn(code);
  box.querySelector('.fm-pp-n')!.textContent = !tried.length ? `Try any of its ${all.length} dishes to get the stamp.`
    : tried.length === all.length ? `All ${all.length} dishes tried: region complete.` : `${tried.length} of ${all.length} dishes tried.`;
  const slot = box.querySelector<HTMLElement>('.fm-pp-stamp')!, on = tried.length > 0;
  if (slot.dataset.on === (on ? '1' : '0')) return;
  slot.dataset.on = on ? '1' : '0';
  slot.classList.remove('fm-pp-thud');
  if (!on) { slot.replaceChildren(); slot.removeAttribute('role'); slot.removeAttribute('aria-label'); return; }
  const ts = tried.map((d) => triedAt(d.id)).filter((x): x is number => Number.isFinite(x));
  const c = regionStamp(code, ts.length ? stampDate(Math.min(...ts)) : null);
  slot.replaceChildren(c);
  slot.setAttribute('role', 'img'); slot.setAttribute('aria-label', `${regionName(code)} stamp`);
  slot.style.setProperty('--tilt', `${tiltFor(Number(code) * 3)}deg`);
  if (thud) { void slot.offsetWidth; slot.classList.add('fm-pp-thud'); }
}

/** Pieczątka dania na mapie: pierścień w kolorze kategorii, w środku ilustracja talerza albo ikona. */
function stampSvg(id: string, x: number, y: number, r: number, uid: string) {
  const d = byDish(id);
  if (!d) return '';
  const ri = r * 0.74, illo = illustrationFor(id);
  const pic = illo
    ? `<image href="${illo}" x="${x - ri}" y="${y - ri}" width="${ri * 2}" height="${ri * 2}" clip-path="url(#fm-cp-${uid})" preserveAspectRatio="xMidYMid slice"/>`
    : `<svg x="${x - ri * 0.8}" y="${y - ri * 0.8}" width="${ri * 1.6}" height="${ri * 1.6}" viewBox="0 0 64 64">${ICONS.get(iconFor(d)) ?? ''}</svg>`;
  return `<g filter="url(#fm-stickC)"><circle cx="${x}" cy="${y}" r="${r}" fill="var(--cat-${d.category})"/>
    <clipPath id="fm-cp-${uid}"><circle cx="${x}" cy="${y}" r="${ri}"/></clipPath><circle cx="${x}" cy="${y}" r="${ri}" fill="#fbf4e4"/>${pic}</g>`;
}
/** Podpis miejsca na papierowej karteczce; zwraca też szerokość (pieczątki stoją na prawo od niej). */
function label(x: number, y: number, text: string, sub?: string) {
  const w = Math.max(text.length * 2.55 + 6, sub ? sub.length * 1.7 + 5 : 0), h = sub ? 10.4 : 7.2;
  return { w, svg: `<g transform="rotate(${(text.length % 3) - 1.2} ${x} ${y})" filter="url(#fm-stickC)"><rect class="lbl-bg" x="${x - w / 2}" y="${y - 5.2}" width="${w}" height="${h}" rx="1"/><text class="lbl" x="${x}" y="${y}" text-anchor="middle">${esc(text)}</text>${sub ? `<text class="lbl2" x="${x}" y="${y + 3.9}" text-anchor="middle">${esc(sub)}</text>` : ''}</g>` };
}

/** Znaczniki na scenach karty (punkt 7 listy ulepszeń, 12 grudnia 2026): ciekawostka (klucz z `more` tagu) → punkt
 *  sceny w polu 320 × 200. Tylko tam, gdzie na rysunku jest coś, na co da się wskazać; ognisko odczytane z siatki
 *  nałożonej na scenę (sceny Cabras i Gavoi rysuje sesja food-italy-35 w scenes/: przesunięty element = nowy punkt). */
const HOTSPOTS: Record<string, Record<string, [number, number]>> = {
  pastori: { 'The pig': [110, 136], 'The salt': [225, 134], Flavours: [24, 178], 'Other ways': [206, 178] },
  // Cabras i Gavoi: punkty z kodu scen od food-italy-35 (12 grudnia 2026)
  cabras: { 'What it is': [252, 160], 'The lagoon': [62, 125], 'At the table': [299, 177] },
  gavoi: { 'The villages': [250, 95], 'The name': [154, 165], 'The cheese': [214, 177], History: [203, 143] },
};
/** sceny własne (nie powiększona winieta): tylko na nich są znaczniki */
const OWN_SCENES = new Set(['pastori', 'cabras', 'gavoi']);

interface Hit { tag: number; rects: number[][]; circle?: number[]; box: number[] }

/** Mapa SVG i prostokąty miejsc (jednostki mapy, km). */
function buildMap(tags: (TagInfo | null)[], T: Record<string, number>) {
  const where = PLOT_WHERE.cagliari ?? {}, cityPt = geo(REGION_CAPITALS['20'].coords);
  const hits: Hit[] = [];
  let places = '';
  const spotPt = (id: string) => (where[id] ? geo(where[id]) : null);
  for (const t of tags) {
    if (!t || t.chip === false) continue;
    const s = SPOTS[t.id], tag = T[t.id];
    if (!s) { console.warn('regions/flat: no place on the paper map for', t.id); continue; }
    if (s.stamp) continue;
    const pt = s.near ? null : spotPt(t.id), base = pt ?? spotPt(s.near ?? '');
    if (!base || !s.vig) { console.warn('regions/flat: no point for', t.id); continue; }
    const [ax, ay] = add(base, s.off ?? [0, 0]), top = ay - VH2, bottom = ay + VH2;
    let g = '';
    if (pt && Math.hypot(pt[0] - ax, pt[1] - bottom) > 5) g += `<path class="lead" d="M${pt[0].toFixed(1)} ${pt[1].toFixed(1)}L${ax.toFixed(1)} ${bottom.toFixed(1)}"/>`;
    if (pt) g += `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="1.2" fill="#fbf4e4" stroke="#2a1c12" stroke-width=".4"/>`;
    g += sticker(VIG[s.vig], `translate(${(ax - VIG_W / 2).toFixed(2)} ${top.toFixed(2)}) scale(${VS})`, 'fm-stickV');
    const ly = bottom + 5.6, nearName = s.near ? shortName(tags[T[s.near]] ?? t) : '';
    const { svg, w } = label(ax, ly, shortName(t), s.near ? `beside ${nearName}` : s.sub);
    const ds = t.dishes ?? [];
    const stamps = ds.map((d, i) => stampSvg(d, ax + w / 2 + 5.2 + i * 9.4, ly - 1.2, 4.3, `${t.id}-${i}`)).join('');
    places += `<g class="fm-pl" data-tag="${tag}">${g}${svg}${stamps}</g>`;
    const rv = [ax - VIG_W / 2, top - 2, ax + VIG_W / 2, ly + 5], rl = [ax - w / 2, ly - 6, ax + w / 2 + 10 + ds.length * 9.4, ly + 5];
    hits.push({ tag, rects: [rv, rl], box: [Math.min(rv[0], rl[0]), rv[1], Math.max(rv[2], rl[2]), rl[3]] });
  }
  // Cagliari: winieta miasta (bez tagu) i trzy miejsca jako pieczątki w zatoce
  const [cx, cy] = add(cityPt, CITY_OFF);
  let city = sticker(VIG.castello, `translate(${(cx - VIG_W / 2).toFixed(2)} ${(cy - VH2).toFixed(2)}) scale(${VS})`, 'fm-stickV');
  city += `<circle cx="${cityPt[0].toFixed(1)}" cy="${cityPt[1].toFixed(1)}" r="1.2" fill="#fbf4e4" stroke="#2a1c12" stroke-width=".4"/>`;
  city += label(cx, cy + VH2 + 5.6, 'Cagliari').svg;
  for (const t of tags) {
    const s = t && SPOTS[t.id];
    if (!t || !s?.stamp || t.chip === false) continue;
    const tag = T[t.id], [sx, sy] = add(cityPt, s.stamp), d = t.dishes?.[0];
    places += `<g class="fm-pl fm-st" data-tag="${tag}"><path class="lead" d="M${cityPt[0].toFixed(1)} ${(cityPt[1] + 1).toFixed(1)}L${sx.toFixed(1)} ${(sy - 5).toFixed(1)}"/>
      ${d ? stampSvg(d, sx, sy, 4.8, t.id) : ''}<text class="stl" x="${sx.toFixed(1)}" y="${(sy + 8.6).toFixed(1)}" text-anchor="middle">${esc(s.short ?? shortName(t))}</text></g>`;
    hits.push({ tag, rects: [[sx - 7, sy + 5, sx + 7, sy + 10]], circle: [sx, sy, 6.5], box: [sx - 22, sy - 26, sx + 22, sy + 16] });
  }
  const area = AREAS_SHOWN.map((a) => { const p = (GEO.areas as Record<string, number[]>)[a]; return p ? `<text class="area" x="${p[0]}" y="${p[1]}" text-anchor="middle">${a}</text>` : ''; }).join('');
  const marks = GEO.marks as Record<string, number[]>;
  const towns = Object.entries(TOWNS).map(([k, n]) => { const [x, y] = marks[k]; const left = k === 'olbia';
    return `<circle cx="${x}" cy="${y}" r=".75" fill="#2a1c12"/><text class="town" x="${x + (left ? -1.6 : 1.6)}" y="${y + 1.1}" text-anchor="${left ? 'end' : 'start'}">${n}</text>`; }).join('');
  const bands = GEO.bands as Record<string, string>;
  const svg = `<svg class="fm-map" viewBox="${VX} ${VY} ${VW} ${VH}" preserveAspectRatio="none" aria-hidden="true"><defs>
    <filter id="fm-paper" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx=".35" dy=".55" stdDeviation=".45" flood-color="#1d1208" flood-opacity=".45"/></filter>
    <filter id="fm-stickC" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius=".9" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
      <feDropShadow in="edge" dx=".3" dy=".5" stdDeviation=".35" flood-color="#1d1208" flood-opacity=".45" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="fm-stickV" x="-30%" y="-90%" width="160%" height="210%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.6" result="d"/><feFlood flood-color="#fbf4e4"/><feComposite in2="d" operator="in" result="edge"/>
      <feDropShadow in="edge" dx="1.2" dy="2" stdDeviation="1.4" flood-color="#1d1208" flood-opacity=".5" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect class="sea" x="${VX}" y="${VY}" width="${VW}" height="${VH}"/>
  <path class="shallow" d="${GEO.coast}" stroke-width="7" filter="url(#fm-paper)"/>
  <path class="p0" d="${GEO.coast}" filter="url(#fm-paper)"/>
  ${['200', '450', '750', '1100'].map((th, i) => `<path class="p${i + 1}" d="${bands[th]}" filter="url(#fm-paper)"/>`).join('')}
  ${area}${towns}
  <g filter="url(#fm-stickC)">${nuraghe(marks.barumini[0], marks.barumini[1], 0.32)}</g>
  <g color="#fbf4e4">${compass(-96, 112, 1)}</g>${scaleBar(60, 136, '#fbf4e4')}
  <g filter="url(#fm-stickC)">${boat(-90, 70, 0.34)}</g>
  <g class="fm-city">${city}</g>${places}</svg>`;
  return { svg, hits };
}

/** Ziarno papieru: szum na płótnie jako tło nakładki (raz na stronę). */
let grain = '';
function grainUrl() {
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d')!, im = g.createImageData(160, 160);
  for (let i = 0; i < im.data.length; i += 4) { const v = 200 + Math.random() * 55; im.data[i] = v; im.data[i + 1] = v * 0.97; im.data[i + 2] = v * 0.9; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  return (grain = c.toDataURL());
}

/** Rożen: obrót wokół osi to spłaszczanie w pionie, ze stroną skóry (spit-a) i mięsa (spit-b). */
interface Spit { el: SVGGElement; cx: number; cy: number; a: number; per: number; ph: number; sa: HTMLElement | null; sb: HTMLElement | null; card: boolean }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** bieżąca mapa (najwyżej jedna naraz): przez nią openFlatCard otwiera kartę */
type Go = (tag: number) => void;
let current: { openCard: (tag: number, openDish: (id: string) => void, go?: Go) => void; syncCard: (tag: number) => void } | null = null;
/** Duża karta miejsca nad mapą (RegionModel.card w regions/index.ts, woła ją capitals/index.ts po kliknięciu miejsca);
 *  `go`: przejście do innego miejsca strzałkami karty (capitals/index.ts przypina je i przybliża, potem otwiera kartę). */
export function openFlatCard(tag: number, openDish: (id: string) => void, go?: Go) { current?.openCard(tag, openDish, go); }
/** Wskazano inne miejsce (np. w panelu obok, gdy karta jest otwarta): karta innego miejsca się zamyka (RegionModel.syncCard). */
export function syncFlatCard(tag: number) { current?.syncCard(tag); }

export function createFlatBoard(cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}): Board {
  const W = Math.round(VW * U), H = Math.round(VH * U);
  cv.width = W; cv.height = H;
  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const known: Record<string, number> = {};
  TAGS.forEach((t, i) => { if (t) known[t.id] = i; });
  const T = new Proxy(known, { get: (o, k) => o[k as string] ?? 0 });
  const { svg, hits } = buildMap(TAGS, known);

  // nakładka nad płótnem: ta sama wielkość i położenie (płótno przybliża i przesuwa board-view.ts)
  const stage = cv.parentElement!, stagewrap = cv.closest<HTMLElement>('.cp-stagewrap'), cp = cv.closest<HTMLElement>('.cp');
  stage.classList.add('fm-stage'); stagewrap?.classList.add('fm-sea');
  const wrap = document.createElement('div');
  wrap.className = 'fm';
  wrap.innerHTML = svg;
  stage.append(wrap);
  // ziarno papieru i nocna zasłona na cały obszar mapy (także morze poza płótnem), pod nazwą miasta i przyciskami
  const paper = document.createElement('div');
  paper.className = 'fm-paper';
  paper.innerHTML = `<div class="fm-grain" style="background-image:url(${grainUrl()})"></div><div class="fm-veil"></div>`;
  stage.after(paper);
  const sync = () => {
    wrap.style.left = `${cv.offsetLeft}px`; wrap.style.top = `${cv.offsetTop}px`;
    wrap.style.width = `${cv.offsetWidth}px`; wrap.style.height = `${cv.offsetHeight}px`;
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
    // najpierw pieczątki Cagliari (małe, obok winiety miasta), potem winiety
    for (const h of hits) if (h.circle && Math.hypot(p[0] - h.circle[0], p[1] - h.circle[1]) <= h.circle[2]) return h.tag;
    for (const h of hits) if (h.rects.some((r) => inR(p, r))) return h.tag;
    return 0;
  }
  const px = (b: number[]): [number, number, number, number] => [(b[0] - VX) * U, (b[1] - VY) * U, (b[2] - VX) * U, (b[3] - VY) * U];
  // kursor ręki nad miejscem (board.signAt nic nie zwraca, więc capitals/index.ts zostawia kursor domyślny)
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !cardEl) cv.style.cursor = tagAt(e.clientX, e.clientY) ? 'pointer' : ''; };
  cv.addEventListener('pointermove', onMove);

  /* ---------- ruch: rożen (pętla) i przerwa w animacjach, gdy otwarta jest duża karta ---------- */
  let spits: Spit[] = [], raf = 0;
  let cardEl: HTMLElement | null = null, cardFrom: Element | null = null, uid = 0, cardTag = 0;
  /** znaczniki sceny otwartej karty: zamknięcie dymka (true, gdy był otwarty) i sprzątanie */
  let hsTipClose: (() => boolean) | null = null, hsStop: (() => void) | null = null;
  function collect() {
    const els = [...wrap.querySelectorAll<SVGGElement>('[data-spit]'), ...(cardEl ? cardEl.querySelectorAll<SVGGElement>('[data-spit]') : [])];
    spits = els.map((el) => {
      const [cx, cy, a, per, ph] = el.dataset.spit!.split(' ').map(Number);
      return { el, cx, cy, a, per, ph, sa: el.querySelector<HTMLElement>('.spit-a'), sb: el.querySelector<HTMLElement>('.spit-b'), card: !wrap.contains(el) };
    });
  }
  function spin(t: number) {
    raf = 0;
    const st = still();
    for (const s of spits) {
      if (cardEl && !s.card) continue;
      const c = st ? 1 : Math.cos(2 * Math.PI * (t / 1000 / s.per + s.ph));
      const k = (c < 0 ? -1 : 1) * Math.max(Math.abs(c), 0.07), skin = c >= 0;
      s.el.setAttribute('transform', `translate(${s.cx} ${s.cy}) rotate(${s.a}) scale(1 ${k.toFixed(3)})`);
      if (s.sa && s.sb && (s.sa.style.display === 'none') === skin) { s.sa.style.display = skin ? '' : 'none'; s.sb.style.display = skin ? 'none' : ''; }
    }
    if (!st) raf = requestAnimationFrame(spin);
  }
  collect(); spin(0);

  /* ---------- duża karta miejsca ---------- */
  // kolejność kart przy przeglądaniu (← →): jak lista miejsc w panelu obok, w kółko
  const ORDER = TAGS.flatMap((t, i) => (t && t.chip !== false && SPOTS[t.id] ? [i] : []));
  let cardDish: (id: string) => void = () => {}, cardGo: Go | undefined, navFocus: '' | 'prev' | 'next' = '';
  /** następne albo poprzednie miejsce; `button`: po przejściu fokus na tym samym przycisku nowej karty */
  function page(dir: 'prev' | 'next', button = false) {
    const i = ORDER.indexOf(cardTag);
    if (!cardEl || i < 0 || ORDER.length < 2) return;
    const tag = ORDER[(i + (dir === 'next' ? 1 : ORDER.length - 1)) % ORDER.length];
    navFocus = button ? dir : '';
    if (cardGo) cardGo(tag); else openCard(tag, cardDish);
  }
  const onKey = (e: KeyboardEvent) => {
    if (!cardEl) return;
    // Escape: najpierw dymek znacznika na scenie, potem karta
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (!hsTipClose?.()) closeCard(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      e.stopImmediatePropagation(); e.preventDefault(); page(e.key === 'ArrowLeft' ? 'prev' : 'next'); return;
    }
    // Tab nie wychodzi z karty (okno modalne): z ostatniego elementu wraca do pierwszego i odwrotnie
    if (e.key !== 'Tab') return;
    const f = [...cardEl.querySelectorAll<HTMLElement>('button, a[href]')].filter((el) => el.offsetParent);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === first || !cardEl.contains(at))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (at === last || !cardEl.contains(at))) { e.preventDefault(); first.focus(); }
  };
  function closeCard() {
    if (!cardEl) return;
    hsStop?.(); hsStop = hsTipClose = null;
    cardEl.remove(); cardEl = null;
    cp?.classList.remove('fm-card-open');
    window.removeEventListener('keydown', onKey, true);
    collect();
    if (!raf) spin(performance.now());
    if (cardFrom instanceof HTMLElement && cardFrom.isConnected) cardFrom.focus({ preventScroll: true });
  }
  function openCard(tag: number, openDish: (id: string) => void, go?: Go) {
    const t = TAGS[tag], s = t && SPOTS[t.id];
    if (!t || !s) return;
    closeCard();
    cardFrom = document.activeElement; cardTag = tag; cardDish = openDish; cardGo = go;
    const u = `${++uid}`, name = shortName(t);
    const vig = s.vig ?? 'castello';
    // własne sceny: ognisko pasterzy (art.ts), laguna Cabras i Gavoi (scenes/, sesja food-italy-35, 12 grudnia 2026)
    const scene = t.id === 'pastori' ? scenePastori(u) : t.id === 'cabras' ? sceneCabras(u) : t.id === 'gavoi' ? sceneGavoi(u) : sceneVignette(VIG[vig], esc(name), u);
    const kicker = s.near ? `Beside ${shortName(TAGS[T[s.near]] ?? t)} · no single place` : s.stamp ? 'In Cagliari' : `${s.sub ? `${s.sub} · ` : ''}Sardegna`;
    const ds = (t.dishes ?? []).map(byDish).filter((d) => !!d);
    // znaczniki na scenie: numer ciekawostki (1, 2, …) tylko dla tych, które mają punkt na rysunku
    const hsAt = OWN_SCENES.has(t.id) ? HOTSPOTS[t.id] ?? {} : {}, hsN: number[] = [];
    let hsCount = 0;
    (t.more ?? []).forEach(([k], i) => { if (hsAt[k]) hsN[i] = ++hsCount; });
    // pasek na dole karty: poprzednie i następne miejsce z nazwami, w środku numer karty
    const at = ORDER.indexOf(tag), n = ORDER.length;
    const navBtn = (dir: 'prev' | 'next') => {
      const o = TAGS[ORDER[(at + (dir === 'next' ? 1 : n - 1)) % n]]!, os = SPOTS[o.id];
      const lbl = `<span class="fm-card-nl">${esc(os?.short ?? shortName(o))}</span>`, arrow = `<span aria-hidden="true">${dir === 'next' ? '→' : '←'}</span>`;
      return `<button type="button" class="fm-card-${dir}" aria-label="${dir === 'next' ? 'Next' : 'Previous'} place: ${esc(shortName(o))}">${dir === 'next' ? lbl + arrow : arrow + lbl}</button>`;
    };
    const nav = at >= 0 && n > 1 ? `<nav class="fm-card-nav" aria-label="Places on the map">${navBtn('prev')}<span class="fm-card-n">${at + 1} / ${n}</span>${navBtn('next')}</nav>` : '';
    // telefon (pasek kart): karta na całą nakładkę; inaczej okno nad całą stroną, także nad panelem obok, który
    // pokazuje ten sam opis miejsca (rozmowa 11 grudnia 2026: tekst był widać dwa razy)
    const phone = !!cv.closest('.cp-strip');
    cardEl = document.createElement('div');
    cardEl.className = `fm-card${phone ? ' fm-card-phone' : ''}`;
    cardEl.setAttribute('role', 'dialog'); cardEl.setAttribute('aria-modal', 'true'); cardEl.setAttribute('aria-labelledby', `fm-ct-${u}`);
    // Escape zamyka tylko kartę (explainers/index.ts pomija zamknięcie objaśnienia, gdy jest element z data-own-escape)
    cardEl.dataset.ownEscape = '';
    // fokus na treść karty, nie na przycisk (po kliknięciu myszą obwódka na przycisku wyglądała jak zaznaczenie);
    // treść przewija się pod przyciskiem, który stoi w miejscu
    cardEl.innerHTML = `<div class="fm-card-box"><button type="button" class="fm-card-x">✕ Back to the map</button>
      <div class="fm-card-in" tabindex="-1"><div class="fm-card-left"><div class="fm-card-scene">${scene}<div class="fm-grain" style="background-image:url(${grainUrl()})"></div></div>
        ${t.more?.length ? `<dl class="fm-card-facts">${t.more.map(([k, v], i) => `<div data-fact="${i}"><dt>${hsN[i] ? `<span class="fm-hs-n" aria-hidden="true">${hsN[i]}</span>` : ''}${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</div>
      <div class="fm-card-text"><p class="fm-card-k">${esc(kicker)}</p><h2 id="fm-ct-${u}">${esc(name)}</h2>
        ${ds.map((d) => `<div class="fm-card-dish" data-dish="${esc(d.id)}">${dishRowsHtml([d])}${markRow(d)}</div>`).join('')}
        <p>${esc(t.text)}</p>
        ${t.src?.length ? `<p class="fm-card-src">Sources: ${t.src.map(([l, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(', ')}</p>` : ''}
        ${ds[0] ? passHtml(ds[0].region) : ''}
      </div></div>${nav}</div>`;
    (phone ? cp : document.body)?.append(cardEl);
    cp?.classList.add('fm-card-open');
    cardEl.querySelector<HTMLButtonElement>('.fm-card-x')!.onclick = closeCard;
    cardEl.onclick = (e) => { if (e.target === cardEl) closeCard(); };
    wireDishes(cardEl);
    cardEl.querySelectorAll<HTMLButtonElement>('.fm-mark [data-mark]').forEach((b) => (b.onclick = () => toggleMark(b.closest<HTMLElement>('.fm-mark')!.dataset.dish!, b.dataset.mark as Mark)));
    cardEl.querySelectorAll<HTMLElement>('.fm-pp').forEach((b) => passFill(b, false));
    if (hsCount) wireHotspots(cardEl, t, hsAt, hsN);
    cardEl.querySelector<HTMLButtonElement>('.fm-card-prev')?.addEventListener('click', () => page('prev', true));
    cardEl.querySelector<HTMLButtonElement>('.fm-card-next')?.addEventListener('click', () => page('next', true));
    // telefon: przesunięcie palcem w bok przechodzi do sąsiedniej karty (pionowe przewija treść)
    const inner = cardEl.querySelector<HTMLElement>('.fm-card-in')!;
    let sw: number[] | null = null;
    inner.addEventListener('touchstart', (e) => { sw = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY, performance.now()] : null; }, { passive: true });
    inner.addEventListener('touchend', (e) => {
      const p = e.changedTouches[0];
      if (!sw || !p) return;
      const dx = p.clientX - sw[0], dy = p.clientY - sw[1], fast = performance.now() - sw[2] < 1000;
      sw = null;
      if (fast && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) page(dx < 0 ? 'next' : 'prev');
    }, { passive: true });
    window.addEventListener('keydown', onKey, true);
    collect();
    if (!raf) spin(performance.now());
    (navFocus ? cardEl.querySelector<HTMLElement>(`.fm-card-${navFocus}`) ?? inner : inner).focus({ preventScroll: true });
    navFocus = '';
  }
  /** Znaczniki na scenie: przyciski z numerami ciekawostek nad rysunkiem (położenie jak przycięcie sceny: slice), dymek
   *  z ciekawostką po kliknięciu, a najechanie na znacznik albo na ciekawostkę na liście podświetla parę. */
  function wireHotspots(card: HTMLElement, t: TagInfo, at: Record<string, [number, number]>, nums: number[]) {
    const scene = card.querySelector<HTMLElement>('.fm-card-scene')!, facts = [...card.querySelectorAll<HTMLElement>('.fm-card-facts [data-fact]')];
    const more = t.more ?? [];
    const btns = more.flatMap(([k], i) => {
      const p = at[k];
      if (!p || !nums[i]) return [];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fm-hs'; b.dataset.fact = String(i); b.textContent = String(nums[i]);
      b.setAttribute('aria-label', `${nums[i]}: ${k}`); b.setAttribute('aria-expanded', 'false');
      scene.append(b);
      return [{ b, i, p }];
    });
    const tip = document.createElement('div');
    tip.className = 'fm-hs-tip'; tip.setAttribute('role', 'status'); tip.hidden = true;
    scene.append(tip);
    let open = -1;
    const box = () => { const W = scene.clientWidth, H = scene.clientHeight, k = Math.max(W / 320, H / 200); return { W, H, k, ox: (W - 320 * k) / 2, oy: (H - 200 * k) / 2 }; };
    function place() {
      const g = box();
      for (const { b, p } of btns) { b.style.left = `${g.ox + p[0] * g.k}px`; b.style.top = `${g.oy + p[1] * g.k}px`; }
      if (open >= 0) placeTip();
    }
    function placeTip() {
      const it = btns.find((x) => x.i === open);
      if (!it) return;
      const g = box(), x = g.ox + it.p[0] * g.k, y = g.oy + it.p[1] * g.k, w = Math.min(290, g.W - 16);
      tip.style.width = `${w}px`;
      tip.style.left = `${Math.max(8, Math.min(g.W - w - 8, x - w / 2))}px`;
      // nad znacznikiem, gdy jest w dolnej połowie sceny, inaczej pod nim
      if (y > g.H / 2) { tip.style.top = ''; tip.style.bottom = `${g.H - y + 20}px`; } else { tip.style.bottom = ''; tip.style.top = `${y + 20}px`; }
    }
    const light = (i: number) => {
      for (const { b, i: j } of btns) b.classList.toggle('on', j === i);
      facts.forEach((f) => f.classList.toggle('on', +f.dataset.fact! === i));
    };
    function show(i: number) {
      open = i;
      const [k, v] = more[i];
      tip.innerHTML = `<b>${esc(k)}</b> ${esc(v)}`;
      tip.hidden = false;
      for (const { b, i: j } of btns) b.setAttribute('aria-expanded', String(j === i));
      light(i); placeTip();
    }
    function hide() {
      if (open < 0) return false;
      open = -1; tip.hidden = true;
      for (const { b } of btns) b.setAttribute('aria-expanded', 'false');
      light(-1);
      return true;
    }
    for (const { b, i } of btns) {
      b.onclick = (e) => { e.stopPropagation(); if (open === i) hide(); else show(i); };
      b.onmouseenter = b.onfocus = () => light(i);
      b.onmouseleave = b.onblur = () => light(open);
    }
    // podświetlają się tylko ciekawostki ze znacznikiem na scenie
    facts.filter((f) => nums[+f.dataset.fact!]).forEach((f) => { f.onmouseenter = () => light(+f.dataset.fact!); f.onmouseleave = () => light(open); });
    // stuknięcie w scenę poza znacznikiem zamyka dymek
    scene.addEventListener('click', (e) => { if (!(e.target as Element).closest('.fm-hs, .fm-hs-tip')) hide(); });
    const ro2 = new ResizeObserver(place);
    ro2.observe(scene);
    place();
    hsTipClose = hide;
    hsStop = () => ro2.disconnect();
  }
  /** oznaczenie dania (tutaj, w panelu obok albo w innej karcie przeglądarki): przyciski, kropki przy daniach, pieczątka */
  function refreshMarks() {
    if (!cardEl) return;
    cardEl.querySelectorAll<HTMLElement>('.fm-card-dish').forEach((g) => {
      const d = byDish(g.dataset.dish!), m = d && markOf(d.id);
      if (!d) return;
      g.querySelectorAll<HTMLButtonElement>('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mark === m)));
      const list = g.querySelector('.dish-list');
      if (list) { list.outerHTML = dishRowsHtml([d]); wireDishes(g); }
    });
    cardEl.querySelectorAll<HTMLElement>('.fm-pp').forEach((b) => passFill(b, true));
  }
  const offProgress = onProgressChange(refreshMarks);
  function wireDishes(root: HTMLElement) {
    root.querySelectorAll<HTMLButtonElement>('.dish-row').forEach((b) => (b.onclick = () => { const id = b.dataset.id!; closeCard(); cardDish(id); }));
  }
  const me = { openCard, syncCard: (tag: number) => { if (cardEl && tag !== cardTag) closeCard(); } };
  current = me;

  let hl = 0;
  return {
    size: [W, H], tags: TAGS, T,
    destroy() {
      closeCard(); offProgress(); cancelAnimationFrame(raf); raf = 0; ro.disconnect(); cv.removeEventListener('pointermove', onMove);
      wrap.remove(); paper.remove(); stage.classList.remove('fm-stage'); stagewrap?.classList.remove('fm-sea'); cv.style.cursor = '';
      if (current === me) current = null;
    },
    rotate() {},
    setNight(v) { paper.classList.toggle('fm-night', v); },
    highlight(tag) {
      if (tag === hl) return;
      hl = tag;
      wrap.querySelectorAll('.fm-pl').forEach((g) => g.classList.toggle('on', +(g as SVGElement).dataset.tag! === tag));
    },
    setQuiet() {},
    tagAt,
    bounds: () => px(ISLAND),
    mainBounds: () => px(ISLAND),
    setSigns() {},
    plotSprites: () => ({}),
    signAt: () => null,
    tagBounds(tag) { const h = hits.find((x) => x.tag === tag); return h ? px(h.box) : null; },
    rot: () => 0,
    project: () => [0, 0],
    hide() {},
  };
}
