// Mapy regionów z papieru (styl C prototypu prototypes/sardegna-2d.html) zamiast makiety 3D: rozmowa 11 grudnia
// 2026, Szymon wybrał ten styl dla Sardynii; 12 grudnia doszła Kalabria. Region z pasów wysokości wyciętych jak arkusze
// papieru, miejsca to naklejki z ręcznie rysowanymi winietami, a na nich ruch (ogień, rożen, dym, łódź, owce, flaga).
// Kliknięte miejsce otwiera dużą kartę ze sceną i dłuższym opisem (openCard; własne sceny ma tylko część miejsc,
// pozostałe pokazują swoją winietę w powiększeniu). ?island3d przywraca makietę 3D Sardynii (regions/index.ts).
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
import { sticker, sceneVignette } from './art';
import type { FlatRegion, FlatLayout, SpotLayout, StampLayout } from './region';
import { unfilter } from './unfilter';
import { createBase } from './base';
import { liftMotion } from './motion';
import { createCanvasMap, type MapLayer } from './canvas';

export { SARDEGNA_FLAT } from './sardegna-board';
export { SARDEGNA_FLAT_LEDE, SARDEGNA_FLAT_ALT } from './sardegna';
export { CALABRIA } from './calabria-board';
export { CALABRIA_FLAT_LEDE, CALABRIA_FLAT_ALT } from './calabria';
export type { FlatRegion } from './region';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
/** piksele płótna planszy na kilometr (płótno jest puste, liczy się tylko jego rozmiar dla przybliżania) */
const U = 4;
const add = (a: number[], b: number[]): [number, number] => [a[0] + b[0], a[1] + b[1]];
/** Kadr i miary mapy regionu: viewBox, punkt (długość, szerokość) → km mapy (północ u góry), wielkość winiety. */
function metrics(R: FlatRegion) {
  const [VX, VY, VW, VH] = R.geo.viewBox, c = R.geo.center;
  const KM_LAT = 110.99, KM_LON = 111.32 * Math.cos((c[0] * Math.PI) / 180);
  const geo = (p: readonly number[]): [number, number] => [(p[0] - c[1]) * KM_LON, -(p[1] - c[0]) * KM_LAT];
  /** winieta: pole rysunku 100 × 80 o szerokości VIG_W km */
  const VIG_W = R.vigW ?? 26;
  return { VX, VY, VW, VH, geo, VIG_W, VS: VIG_W / 100, VH2: VIG_W * 0.4 };
}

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
/** Pieczątka miejsca bez dania (osteria, okienko z winem, tratturo): pierścień i rysunek `glyph` (SVG 20 × 20). */
function glyphSvg(glyph: string, x: number, y: number, r: number) {
  return `<g filter="url(#fm-stickC)"><circle cx="${x}" cy="${y}" r="${r}" fill="#76604a"/><circle cx="${x}" cy="${y}" r="${r * 0.74}" fill="#fbf4e4"/>
    <svg class="vig" x="${x - r * 0.6}" y="${y - r * 0.6}" width="${r * 1.2}" height="${r * 1.2}" viewBox="0 0 20 20">${glyph}</svg></g>`;
}
/** Podpis miejsca na papierowej karteczce; zwraca też szerokość (pieczątki stoją na prawo od niej). */
function label(x: number, y: number, text: string, sub?: string, k = 1) {
  const w = Math.max(text.length * 2.55 + 6, sub ? sub.length * 1.7 + 5 : 0) * k, h = (sub ? 10.4 : 7.2) * k;
  return { w, svg: `<g transform="rotate(${(text.length % 3) - 1.2} ${x} ${y})" filter="url(#fm-stickC)"><rect class="lbl-bg" x="${x - w / 2}" y="${y - 5.2 * k}" width="${w}" height="${h}" rx="${k}"/><text class="lbl" x="${x}" y="${y}" text-anchor="middle">${esc(text)}</text>${sub ? `<text class="lbl2" x="${x}" y="${y + 3.9 * k}" text-anchor="middle">${esc(sub)}</text>` : ''}</g>` };
}

interface Hit { tag: number; rects: number[][]; circle?: number[]; box: number[] }

/** Gdzie stoją miejsca (km mapy): winiety z podpisami i pieczątki w stolicy. Wspólne dla SVG (buildMap) i Canvas (canvas.ts). */
function layoutOf(R: FlatRegion, tags: (TagInfo | null)[], T: Record<string, number>): FlatLayout {
  const { geo } = metrics(R), SPOTS = R.spots;
  const where = PLOT_WHERE[R.city] ?? {}, cityPt = geo(REGION_CAPITALS[R.code].coords);
  const spots: SpotLayout[] = [], stamps: StampLayout[] = [];
  // `at`: własny punkt miejsca na tej mapie (PLOT_WHERE bywa celowo przesunięty dla innej mapy)
  const spotPt = (id: string) => { const a = SPOTS[id]?.at ?? where[id]; return a ? geo(a) : null; };
  for (const t of tags) {
    if (!t || t.chip === false) continue;
    const s = SPOTS[t.id], tag = T[t.id];
    if (!s) { console.warn('regions/flat: no place on the paper map for', t.id); continue; }
    if (s.stamp) continue;
    const pt = s.near ? null : spotPt(t.id), base = pt ?? spotPt(s.near ?? '');
    if (!base || !s.vig) { console.warn('regions/flat: no point for', t.id); continue; }
    const nearName = s.near ? shortName(tags[T[s.near]] ?? t) : '';
    spots.push({ tag, id: t.id, vig: s.vig, pt, at: add(base, s.off ?? [0, 0]), name: s.name ?? shortName(t), sub: s.near ? `beside ${nearName}` : s.sub, dishes: t.dishes ?? [] });
  }
  for (const t of tags) {
    const s = t && SPOTS[t.id];
    if (!t || !s?.stamp || t.chip === false) continue;
    stamps.push({ tag: T[t.id], id: t.id, at: add(cityPt, s.stamp), dish: s.dish ?? t.dishes?.[0], glyph: s.glyph, short: s.short ?? shortName(t) });
  }
  return { spots, stamps, city: { vig: R.cityVig, at: add(cityPt, R.cityOff), pt: cityPt, name: REGION_CAPITALS[R.code].name } };
}

/** Mapa SVG i prostokąty miejsc (jednostki mapy, km). */
function buildMap(R: FlatRegion, L: FlatLayout) {
  const { VX, VY, VW, VH, VIG_W, VS, VH2 } = metrics(R), GEO = R.geo;
  // k: skala podpisów i pieczątek na większych mapach (Kalabria i Sardynia: 1)
  const k = R.ui ?? 1, sr = 4.3 * k, sd = 9.4 * k;
  const hits: Hit[] = [];
  let places = '';
  for (const { tag, id, vig, pt, at: [ax, ay], name, sub, dishes: ds } of L.spots) {
    const top = ay - VH2, bottom = ay + VH2;
    let g = '';
    if (pt && Math.hypot(pt[0] - ax, pt[1] - bottom) > 5 * k) g += `<path class="lead" d="M${pt[0].toFixed(1)} ${pt[1].toFixed(1)}L${ax.toFixed(1)} ${bottom.toFixed(1)}"/>`;
    if (pt) g += `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="${1.2 * k}" fill="#fbf4e4" stroke="#2a1c12" stroke-width="${0.4 * k}"/>`;
    g += sticker(R.vig[vig], `translate(${(ax - VIG_W / 2).toFixed(2)} ${top.toFixed(2)}) scale(${VS})`, 'fm-stickV');
    const ly = bottom + 5.6 * k;
    const { svg, w } = label(ax, ly, name, sub, k);
    const stamps = ds.map((d, i) => stampSvg(d, ax + w / 2 + 5.2 * k + i * sd, ly - 1.2 * k, sr, `${id}-${i}`)).join('');
    places += `<g class="fm-pl" data-tag="${tag}">${g}${svg}${stamps}</g>`;
    const rv = [ax - VIG_W / 2, top - 2, ax + VIG_W / 2, ly + 5 * k], rl = [ax - w / 2, ly - 6 * k, ax + w / 2 + 10 * k + ds.length * sd, ly + 5 * k];
    hits.push({ tag, rects: [rv, rl], box: [Math.min(rv[0], rl[0]), rv[1], Math.max(rv[2], rl[2]), rl[3]] });
  }
  // stolica: winieta miasta (bez tagu) i miejsca w niej jako pieczątki obok
  const { at: [cx, cy], pt: cityPt } = L.city;
  let city = sticker(R.vig[L.city.vig], `translate(${(cx - VIG_W / 2).toFixed(2)} ${(cy - VH2).toFixed(2)}) scale(${VS})`, 'fm-stickV');
  city += `<circle cx="${cityPt[0].toFixed(1)}" cy="${cityPt[1].toFixed(1)}" r="${1.2 * k}" fill="#fbf4e4" stroke="#2a1c12" stroke-width="${0.4 * k}"/>`;
  city += label(cx, cy + VH2 + 5.6 * k, L.city.name, undefined, k).svg;
  for (const { tag, id, at: [sx, sy], dish: d, glyph, short } of L.stamps) {
    places += `<g class="fm-pl fm-st" data-tag="${tag}"><path class="lead" d="M${cityPt[0].toFixed(1)} ${(cityPt[1] + 1).toFixed(1)}L${sx.toFixed(1)} ${(sy - 5 * k).toFixed(1)}"/>
      ${glyph ? glyphSvg(glyph, sx, sy, 4.8 * k) : d ? stampSvg(d, sx, sy, 4.8 * k, id) : ''}<text class="stl" x="${sx.toFixed(1)}" y="${(sy + 8.6 * k).toFixed(1)}" text-anchor="middle">${esc(short)}</text></g>`;
    hits.push({ tag, rects: [[sx - 7 * k, sy + 5 * k, sx + 7 * k, sy + 10 * k]], circle: [sx, sy, 6.5 * k], box: [sx - 22 * k, sy - 26 * k, sx + 22 * k, sy + 16 * k] });
  }
  const A = GEO.areas, marks = GEO.marks;
  const txt = (names: string[] | undefined, cls: string, up = false) => (names ?? []).map((a) => { const p = A[a];
    return p ? `<text class="${cls}" x="${p[0]}" y="${p[1]}" text-anchor="middle">${esc(up ? a.toUpperCase() : a)}</text>` : ''; }).join('');
  const area = txt(R.areas, 'area') + txt(R.outAreas, 'area out') + txt(R.seas, 'area seaname', true);
  const towns = Object.entries(R.towns).map(([key, n]) => { const p = marks[key]; if (!p) return ''; const [x, y] = p, left = R.townsLeft?.includes(key);
    return `<circle cx="${x}" cy="${y}" r="${0.75 * k}" fill="#2a1c12"/><text class="town" x="${x + (left ? -1.6 : 1.6) * k}" y="${y + 1.1 * k}" text-anchor="${left ? 'end' : 'start'}">${esc(n)}</text>`; }).join('');
  const bands = GEO.bands;
  // sąsiedzi na mapie (geo.region): ląd to blady arkusz, kolorowe arkusze regionu leżą w masce z jego granicy, poszerzonej
  // o 2 km w morze (wybrzeże ISTAT leży miejscami w głębi lądu z siatki). Filtr cienia na grupie zewnętrznej (żeby maska go
  // nie cięła) działa tylko w żywym SVG: do pierwszego obrazu spodu (ok. 0,1–0,3 s), z ?oldfx albo gdy obraz się nie uda.
  // W obrazie spodu (base.ts, unshadow) cień to kopie w środku jednej maski, więc kończy się na granicy regionu
  const reg = GEO.region, inReg = (el: string) => (reg ? `<g filter="url(#fm-paper)"><g mask="url(#fm-reg)">${el}</g></g>` : el.replace('/>', ' filter="url(#fm-paper)"/>'));
  const bb = R.borderBox;
  const regDefs = reg ? `<mask id="fm-reg" maskUnits="userSpaceOnUse" x="${VX - 100}" y="${VY - 100}" width="${VW + 200}" height="${VH + 200}"><path d="${reg}" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></mask>
    <clipPath id="fm-land"><path d="${GEO.coast}"/></clipPath>${R.borderClip ? `<clipPath id="fm-bb"><path d="${R.borderClip}"/></clipPath>` : bb ? `<clipPath id="fm-bb"><rect x="${bb[0]}" y="${bb[1]}" width="${bb[2] - bb[0]}" height="${bb[3] - bb[1]}"/></clipPath>` : ''}` : '';
  const land = reg
    ? `<path class="nb" d="${GEO.coast}" filter="url(#fm-paper)"/>${inReg(`<path class="p0" d="${GEO.coast}"/>`)}`
    : `<path class="p0" d="${GEO.coast}" filter="url(#fm-paper)"/>`;
  const border = reg && (bb || R.borderClip) ? `<g clip-path="url(#fm-land)"><path class="border" d="${reg}" clip-path="url(#fm-bb)"/></g>` : '';
  const svg = `<svg class="fm-map" viewBox="${VX} ${VY} ${VW} ${VH}" preserveAspectRatio="none" overflow="visible" aria-hidden="true"${k !== 1 ? ` style="--fm-k:${k}"` : ''}><defs>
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
  ${R.decor}
  <g class="fm-city">${city}</g>${places}</svg>`;
  return { svg, hits };
}

/** Ziarno papieru: szum na płótnie jako tło nakładki (raz na stronę). Ciemny i półprzezroczysty, w zwykłym mieszaniu,
 *  bez mix-blend-mode (B-139, D-055): jasny szum z multiply Safari na iPhonie kładł bez mnożenia, jako jasną zasłonę na
 *  mapę i naklejki. Szum daje prawie to samo co dawne mnożenie przez jasny szum (v, v·0,97, v·0,9 przy v = 200…255): krycie
 *  piksela a = 1 − 0,9·v/255 to przyciemnienie kanału niebieskiego (dokładne na każdym tle), a brązowy kolor piksela
 *  sprawia, że czerwony i zielony ciemnieją słabiej, jak przy mnożeniu. Tło odniesienia R i G = 170 to kompromis między
 *  papierem a morzem: na morzu czerwony wychodzi jaśniejszy o ok. 5 z 255, na lądzie ciemniejszy o ok. 1 (B-139, pomiar
 *  w docs/WIDOK-PLANSZY.md). Krycie warstwy (.fm-grain w flat.css) działa jak dawniej. */
let grain = '';
function grainUrl() {
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d')!, im = g.createImageData(160, 160);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = (200 + Math.random() * 55) / 255, a = 1 - 0.9 * v;
    im.data[i] = (170 * 0.1 * v) / a; im.data[i + 1] = (170 * 0.07 * v) / a; im.data[i + 2] = 0; im.data[i + 3] = 255 * a;
  }
  g.putImageData(im, 0, 0);
  return (grain = c.toDataURL());
}

/** Rożen: obrót wokół osi to spłaszczanie w pionie, ze stroną skóry (spit-a) i mięsa (spit-b). */
interface Spit { el: SVGGElement; cx: number; cy: number; a: number; per: number; ph: number; sa: HTMLElement | null; sb: HTMLElement | null; card: boolean }
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
// TYMCZASOWE przełączniki (też ?nograin) do testu w Firefoksie (12 grudnia 2026, do usunięcia po teście): ?nofx: mapa bez filtrów SVG
// (cieni arkuszy i obwódek naklejek), ?noanim: bez ruchu, ?noscale: przybliżanie bez skalowania obrazu w trakcie gestu,
// ?oldfx: stare filtry SVG zamiast rysunku z unfilter.ts
const TEST_Q = new URLSearchParams(location.search);
const still = () => reduceMotion.matches || TEST_Q.has('noanim');

/** bieżąca mapa (najwyżej jedna naraz): przez nią openFlatCard otwiera kartę */
type Go = (tag: number) => void;
let current: { openCard: (tag: number, openDish: (id: string) => void, go?: Go) => void; syncCard: (tag: number) => void } | null = null;
/** Duża karta miejsca nad mapą (RegionModel.card w regions/index.ts, woła ją capitals/index.ts po kliknięciu miejsca);
 *  `go`: przejście do innego miejsca strzałkami karty (capitals/index.ts przypina je i przybliża, potem otwiera kartę). */
export function openFlatCard(tag: number, openDish: (id: string) => void, go?: Go) { current?.openCard(tag, openDish, go); }
/** Wskazano inne miejsce (np. w panelu obok, gdy karta jest otwarta): karta innego miejsca się zamyka (RegionModel.syncCard). */
export function syncFlatCard(tag: number) { current?.syncCard(tag); }

/** createBoard silnika dla mapy z papieru regionu R (RegionModel.make w regions/index.ts); `canvas`: mapa rysowana na Canvas
 *  w stylu dioramy (canvas.ts, B-056; na razie tylko Sardynia pod ?render=canvas), bez tego SVG jak dotąd */
export const flatBoard = (R: FlatRegion, canvas = false) => (cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}) => createFlatBoard(R, cv, city, opts, canvas);

function createFlatBoard(R: FlatRegion, cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}, canvas = false): Board {
  const { VX, VY, VW, VH } = metrics(R), SPOTS = R.spots, frame = R.frame;
  const W = Math.round(VW * U), H = Math.round(VH * U);
  cv.width = W; cv.height = H;
  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const known: Record<string, number> = {};
  TAGS.forEach((t, i) => { if (t) known[t.id] = i; });
  const T = new Proxy(known, { get: (o, k) => o[k as string] ?? 0 });
  const lay = layoutOf(R, TAGS, known);
  const { svg, hits } = buildMap(R, lay);
  const stage = cv.parentElement!, stagewrap = cv.closest<HTMLElement>('.cp-stagewrap'), cp = cv.closest<HTMLElement>('.cp');
  // mapa: na Canvas (canvas.ts) albo SVG nad pustym płótnem planszy (niżej, svgLayer)
  const layer: MapLayer = canvas && stagewrap ? createCanvasMap({ R, cv, stage, stagewrap, lay, metrics: metrics(R), night: !!opts.night }) : svgLayer();

  /** Mapa jako SVG nad pustym płótnem planszy, ze spodem jako obrazem (base.ts) i naklejkami bez filtrów (unfilter.ts). */
  function svgLayer(): MapLayer {
    // nakładka nad płótnem: ta sama wielkość i położenie (płótno przybliża i przesuwa board-view.ts)
    stage.classList.add('fm-stage'); stagewrap?.classList.add('fm-sea');
    const wrap = document.createElement('div');
    wrap.className = 'fm';
    wrap.innerHTML = svg;
    if (TEST_Q.has('nofx')) wrap.querySelectorAll('[filter]').forEach((e) => e.removeAttribute('filter'));
    if (TEST_Q.has('noanim')) wrap.querySelectorAll<SVGElement>('*').forEach((e) => (e.style.animation = 'none'));
    stage.append(wrap);
    // filtry naklejek i cieni jako zwykły rysunek (unfilter.ts; ?oldfx: TYMCZASOWO stare filtry do porównania)
    // spód mapy (morze, arkusze z cieniami, granica: grupa .fm-base) jako obraz, przeliczany tylko po zatrzymaniu (base.ts)
    const base = TEST_Q.has('oldfx') ? null : createBase(wrap.querySelector<SVGSVGElement>('svg.fm-map')!, wrap, stage, [VX, VY, VW, VH]);
    if (!TEST_Q.has('oldfx')) unfilter(wrap);
    // ruch winiet we własnych warstwach nad mapą (motion.ts): w WebKicie odświeżał całe SVG mapy w każdej klatce
    if (!still()) liftMotion(wrap.querySelector<SVGSVGElement>('svg.fm-map')!, wrap);
    // ziarno papieru i nocna zasłona na cały obszar mapy (także morze poza płótnem), pod nazwą miasta i przyciskami
    const paper = document.createElement('div');
    paper.className = 'fm-paper';
    paper.innerHTML = `<div class="fm-grain" style="background-image:url(${grainUrl()})"></div><div class="fm-veil"></div>`;
    stage.after(paper);
    if (TEST_Q.has('nograin')) paper.querySelector<HTMLElement>('.fm-grain')!.style.display = 'none';
    // Przybliżanie zmienia szerokość płótna co klatkę. Nakładka nie zmienia wtedy rozmiaru (to rysowałoby całe SVG
    // z filtrami od nowa w każdej klatce), tylko skaluje się transformacją jak gotowy obraz; ostro, w nowym rozmiarze,
    // rysuje się dopiero, gdy płótno przez SETTLE ms stoi (pomiar 12 grudnia 2026: przy przybliżaniu kółkiem GPU
    // 770–820 → ok. 165 ms na sekundę, płynność 45–54 → 60 klatek, wolne klatki 10–26% → 0).
    // Pojedyncza zmiana (przycisk ZOOM IN / OUT skacze od razu do 2×, zmiana okna) rysuje się od razu: skalowanie
    // obrazu dałoby tylko rozmycie i SETTLE ms czekania. Obraz skaluje się dopiero, gdy zmiany idą seriami (kółko,
    // gładzik, dwa palce, płynne przybliżanie do miejsca), czyli następna przychodzi przed upływem BURST ms.
    const SETTLE = 180, BURST = 120;
    const liveSvg = wrap.querySelector<SVGSVGElement>('svg.fm-map')!;
    let rw = 0, rh = 0, settle = 0, last = -Infinity;
    const settleNow = () => {
      const w = cv.offsetWidth, h = cv.offsetHeight;
      if (w !== rw || h !== rh) base?.resized();
      settle = 0; rw = w; rh = h;
      wrap.style.width = `${rw}px`; wrap.style.height = `${rh}px`; wrap.style.transform = ''; wrap.style.willChange = '';
      if (TEST_Q.has('svghide')) liveSvg.style.visibility = '';
    };
    const sync = () => {
      wrap.style.left = `${cv.offsetLeft}px`; wrap.style.top = `${cv.offsetTop}px`;
      const w = cv.offsetWidth, h = cv.offsetHeight, now = performance.now(), burst = now - last < BURST;
      last = now;
      if (!rw || !rh || !w || !h || (!burst && !settle) || TEST_Q.has('noscale')) { clearTimeout(settle); settleNow(); return; }
      // własna warstwa tylko na czas gestu: na stałe trzymała rozmyte kafelki tam, gdzie winiety się ruszają
      if (w !== rw || h !== rh) wrap.style.willChange = 'transform';
      // TYMCZASOWE ?svghide: na czas gestu bez SVG (tylko obraz spodu), próba, czy to SVG spowalnia Firefoksa
      if (TEST_Q.has('svghide') && (w !== rw || h !== rh)) liveSvg.style.visibility = 'hidden';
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
      // najpierw pieczątki stolicy (małe, obok winiety miasta), potem winiety
      for (const h of hits) if (h.circle && Math.hypot(p[0] - h.circle[0], p[1] - h.circle[1]) <= h.circle[2]) return h.tag;
      for (const h of hits) if (h.rects.some((r) => inR(p, r))) return h.tag;
      return 0;
    }
    return {
      root: wrap, tagAt,
      highlight(tag) { wrap.querySelectorAll('.fm-pl').forEach((g) => g.classList.toggle('on', +(g as SVGElement).dataset.tag! === tag)); },
      setNight(v) { paper.classList.toggle('fm-night', v); },
      destroy() {
        ro.disconnect(); clearTimeout(settle); base?.destroy();
        wrap.remove(); paper.remove(); stage.classList.remove('fm-stage'); stagewrap?.classList.remove('fm-sea');
      },
    };
  }
  const px = (b: number[]): [number, number, number, number] => [(b[0] - VX) * U, (b[1] - VY) * U, (b[2] - VX) * U, (b[3] - VY) * U];
  // kursor ręki nad miejscem (board.signAt nic nie zwraca, więc capitals/index.ts zostawia kursor domyślny)
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !cardEl) cv.style.cursor = layer.tagAt(e.clientX, e.clientY) ? 'pointer' : ''; };
  cv.addEventListener('pointermove', onMove);

  /* ---------- ruch: rożen (pętla) i przerwa w animacjach, gdy otwarta jest duża karta ---------- */
  let spits: Spit[] = [], raf = 0;
  let cardEl: HTMLElement | null = null, cardFrom: Element | null = null, uid = 0, cardTag = 0;
  /** znaczniki sceny otwartej karty: zamknięcie dymka (true, gdy był otwarty) i sprzątanie */
  let hsTipClose: (() => boolean) | null = null, hsStop: (() => void) | null = null;
  function collect() {
    // rożna mapy SVG (na Canvas obraca je canvas.ts) i sceny otwartej karty
    const root = layer.root;
    const els = [...(root ? root.querySelectorAll<SVGGElement>('[data-spit]') : []), ...(cardEl ? cardEl.querySelectorAll<SVGGElement>('[data-spit]') : [])];
    spits = els.map((el) => {
      const [cx, cy, a, per, ph] = el.dataset.spit!.split(' ').map(Number);
      return { el, cx, cy, a, per, ph, sa: el.querySelector<HTMLElement>('.spit-a'), sb: el.querySelector<HTMLElement>('.spit-b'), card: !root?.contains(el) };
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
    // na Canvas mapa nie ma rożnów w DOM: pętla chodzi tylko, gdy karta ma swoje
    if (!st && spits.length) raf = requestAnimationFrame(spin);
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
    const before = location.hash, [, , c] = before.split('/'), id = TAGS[cardTag]?.id;
    dropCard();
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
  /** Zamknięcie przez użytkownika (przycisk, Escape, przesunięcie w dół): karta i jej wpis w historii; `then` po zdjęciu wpisu. */
  function closeCard(then?: () => void) {
    if (!cardEl) return;
    dropCard();
    if (histTok && history.state?.fmCard === histTok) {
      afterPop = then ?? null; popFrom = location.hash;
      history.back();
      // zapas, gdyby popstate nie przyszedł
      if (then) window.setTimeout(() => { if (afterPop === then) { afterPop = null; then(); } }, 800);
      return;
    }
    histTok = '';
    then?.();
  }
  /** Zdejmuje kartę z ekranu, bez historii (przejście do innej karty, wskazanie innego miejsca, zamknięcie mapy). */
  function dropCard() {
    if (!cardEl) return;
    hsStop?.(); hsStop = hsTipClose = null;
    cardEl.remove(); cardEl = null;
    cp?.classList.remove('fm-card-open');
    layer.pause?.(false);
    window.removeEventListener('keydown', onKey, true);
    collect();
    if (!raf) spin(performance.now());
    if (cardFrom instanceof HTMLElement && cardFrom.isConnected) cardFrom.focus({ preventScroll: true });
  }
  function openCard(tag: number, openDish: (id: string) => void, go?: Go) {
    const t = TAGS[tag], s = t && SPOTS[t.id];
    if (!t || !s) return;
    dropCard();
    cardFrom = document.activeElement; cardTag = tag; cardDish = openDish; cardGo = go;
    const u = `${++uid}`, name = shortName(t);
    const vig = s.vig ?? R.cityVig, own = R.scenes?.[t.id];
    // własne sceny regionu (R.scenes); inaczej winieta z mapy w powiększeniu
    const scene = own ? own(u) : sceneVignette(R.vig[vig], esc(name), u);
    const kicker = s.near ? `Beside ${shortName(TAGS[T[s.near]] ?? t)} · no single place` : s.stamp ? `In ${REGION_CAPITALS[R.code].name}` : `${s.sub ? `${s.sub} · ` : ''}${R.name}`;
    const ds = (t.dishes ?? []).map(byDish).filter((d) => !!d);
    // znaczniki na scenie: numer ciekawostki (1, 2, …) tylko dla tych, które mają punkt na rysunku
    const hsAt = own ? R.hotspots?.[t.id] ?? {} : {}, hsN: number[] = [];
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
    // telefon: wpis w historii dla karty (jeden na kartę; przejście do innej karty zostaje przy tym samym wpisie). Gdy
    // bieżący wpis już jest wpisem karty (strzałki, przeładowanie albo „dalej” z otwartą kartą: capitals/index.ts,
    // cardFromHistory), karta go przejmuje, bez nowego wpisu (B-080)
    if (phone && history.state?.fmCard) histTok = history.state.fmCard;
    else if (phone) {
      histTok = `${Date.now()}-${u}`;
      history.pushState({ ...(history.state ?? {}), fmCard: histTok }, '', location.href);
    }
    if (!TEST_Q.has('oldfx')) unfilter(cardEl.querySelector('.fm-card-scene') ?? cardEl);
    cp?.classList.add('fm-card-open');
    // mapa pod kartą stoi (SVG: .fm-card-open w flat.css; Canvas: bez rysowania, póki karta jest otwarta)
    layer.pause?.(true);
    cardEl.querySelector<HTMLButtonElement>('.fm-card-x')!.onclick = () => closeCard();
    cardEl.onclick = (e) => { if (e.target === cardEl) closeCard(); };
    wireDishes(cardEl);
    cardEl.querySelectorAll<HTMLButtonElement>('.fm-mark [data-mark]').forEach((b) => (b.onclick = () => toggleMark(b.closest<HTMLElement>('.fm-mark')!.dataset.dish!, b.dataset.mark as Mark)));
    cardEl.querySelectorAll<HTMLElement>('.fm-pp').forEach((b) => passFill(b, false));
    // „Open your passport” na telefonie: najpierw zdjęcie wpisu karty z historii, potem przejście (jak dania, wireDishes)
    cardEl.querySelectorAll<HTMLAnchorElement>('.fm-pp-a').forEach((a) => a.addEventListener('click', (e) => {
      if (!histTok || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const href = a.getAttribute('href')!;
      closeCard(() => { location.hash = href; });
    }));
    if (hsCount) wireHotspots(cardEl, t, hsAt, hsN);
    cardEl.querySelector<HTMLButtonElement>('.fm-card-prev')?.addEventListener('click', () => page('prev', true));
    cardEl.querySelector<HTMLButtonElement>('.fm-card-next')?.addEventListener('click', () => page('next', true));
    // telefon: przesunięcie palcem w bok przechodzi do sąsiedniej karty (pionowe przewija treść); przesunięcie w dół,
    // gdy treść jest przewinięta na samą górę, ciągnie kartę za palcem i po 110 px (albo szybkim ruchu) ją zamyka (B-077).
    // Nasłuchy na całej karcie, nie tylko na treści: od B-091 przycisk zamknięcia ma na telefonie własny pasek nad treścią,
    // a tam palec najczęściej łapie kartę; pasek z poprzednim i następnym miejscem na dole zostaje poza gestem, jak dotąd
    const inner = cardEl.querySelector<HTMLElement>('.fm-card-in')!, box = cardEl.querySelector<HTMLElement>('.fm-card-box')!;
    let sw: number[] | null = null, top = false, pull = 0;
    const unpull = () => { pull = 0; box.classList.remove('fm-card-drag'); box.style.transform = ''; };
    box.addEventListener('touchstart', (e) => {
      sw = e.touches.length === 1 && !(e.target as Element).closest('.fm-card-nav') ? [e.touches[0].clientX, e.touches[0].clientY, performance.now()] : null;
      top = phone && !!sw && inner.scrollTop <= 0;
      if (pull) unpull();
    }, { passive: true });
    if (phone) box.addEventListener('touchmove', (e) => {
      if (!sw || !top || e.touches.length !== 1) { if (pull) unpull(); return; }
      const dx = e.touches[0].clientX - sw[0], dy = e.touches[0].clientY - sw[1];
      // ruch w górę albo w bok: zwykłe przewijanie i przesuwanie, karta już nie jedzie za palcem
      if (dy <= 0 || inner.scrollTop > 0 || (!pull && (dy < 10 || dy < Math.abs(dx) * 1.4))) { if (pull) unpull(); if (dy < 0 || inner.scrollTop > 0) top = false; return; }
      pull = dy; box.classList.add('fm-card-drag'); box.style.transform = `translateY(${Math.round(dy * 0.7)}px)`;
    }, { passive: true });
    box.addEventListener('touchend', (e) => {
      const p = e.changedTouches[0];
      if (!sw || !p) return;
      const dx = p.clientX - sw[0], dy = p.clientY - sw[1], ms = performance.now() - sw[2], fast = ms < 1000;
      sw = null;
      if (pull) {
        const go = dy > 110 || (dy > 50 && ms < 300);
        unpull();
        if (go) closeCard();
        return;
      }
      if (fast && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) page(dx < 0 ? 'next' : 'prev');
    }, { passive: true });
    box.addEventListener('touchcancel', () => { sw = null; if (pull) unpull(); }, { passive: true });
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
    root.querySelectorAll<HTMLButtonElement>('.dish-row').forEach((b) => (b.onclick = () => { const id = b.dataset.id!; closeCard(() => cardDish(id)); }));
  }
  const me = { openCard, syncCard: (tag: number) => { if (cardEl && tag !== cardTag) dropCard(); } };
  current = me;

  let hl = 0;
  return {
    size: [W, H], tags: TAGS, T,
    destroy() {
      dropCard(); offProgress(); cancelAnimationFrame(raf);
      window.removeEventListener('popstate', onPop); window.removeEventListener('hashchange', onHash); raf = 0; layer.destroy(); cv.removeEventListener('pointermove', onMove);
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
    bounds: () => px(frame),
    mainBounds: () => px(frame),
    setSigns() {},
    plotSprites: () => ({}),
    signAt: () => null,
    tagBounds(tag) { const h = hits.find((x) => x.tag === tag); return h ? px(h.box) : null; },
    rot: () => 0,
    project: () => [0, 0],
    hide() {},
  };
}
