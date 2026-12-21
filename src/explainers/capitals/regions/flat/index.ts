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
import { dishes, ICONS, iconFor } from '../../../../data';
import { illustrationFor } from '../../../../illustrations';
import { PLOT_WHERE } from '../../plot-geo';
import { REGION_CAPITALS } from '../../../../region-capitals';
import { sticker } from './art';
import { createFlatCard, grainUrl } from './card';
import type { FlatRegion, FlatLayout, SpotLayout, StampLayout } from './region';
import { unfilter } from './unfilter';
import { createBase } from './base';
import { liftMotion } from './motion';
import { dioPainter } from './dio-paint';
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
/** Podpis miejsca na papierowej karteczce; `n` pieczątek dań leży na samej karteczce, na prawo od tekstu. Tekst stoi
 *  pod winietą, a karteczka rośnie w prawo i w dół (górna krawędź jak bez pieczątek, żeby nie wchodziła na własną winietę), tam gdzie dawniej stały pieczątki obok niej: ustawienia regionów
 *  (off) są dobrane do tego miejsca. Zwraca lewą krawędź i szerokość karteczki oraz środki pieczątek (cx, cy). */
function label(x: number, y: number, text: string, sub?: string, k = 1, n = 0, tape = false) {
  const tw = Math.max(text.length * (n ? 2.8 : 2.55) + 6, sub ? sub.length * 1.7 + 5 : 0) * k, sd = 9.4 * k, w = tw + (n ? n * sd + 0.4 * k : 0);
  const h0 = (sub ? 10.4 : 7.2) * k, h = n ? Math.max(h0, 10.6 * k) : h0, top = y - 5.2 * k, left = x - tw / 2, tx = x, dy = (h - h0) / 2; // dy: tekst na środku wyższej karteczki z pieczątkami
  return { left, w, bottom: top + h, cy: top + h / 2, cx: (i: number) => left + tw + 4.7 * k + i * sd, svg: `<g transform="rotate(${(text.length % 3) - 1.2} ${x} ${y})" filter="url(#fm-stickC)"><rect class="lbl-bg" x="${left}" y="${top}" width="${w}" height="${h}" rx="${k}"/><text class="lbl" x="${tx}" y="${y + dy}" text-anchor="middle">${esc(text)}</text>${sub ? `<text class="lbl2" x="${tx}" y="${y + dy + 3.9 * k}" text-anchor="middle">${esc(sub)}</text>` : ''}</g>${tape ? tapeSvg(left, top, w, k) : ''}` };
}
/** Dwa paski taśmy w górnych rogach karteczki (NAKLEJKI.md, zasada 7), przekrzywione w przeciwne strony. */
const tapeSvg = (left: number, top: number, w: number, k: number) => [[left + 0.8 * k, -28], [left + w - 0.8 * k, 26]].map(([x, a]) => `<g transform="translate(${x.toFixed(2)} ${(top + 0.5 * k).toFixed(2)}) rotate(${a}) scale(${k})"><path fill="#e8ce96" fill-opacity=".85" d="M-2.3-.85h4.6v1.7h-4.6z"/><path fill="#b8553a" fill-opacity=".35" d="M-1.9-.85h.4v1.7h-.4zM-.9-.85h.4v1.7h-.4zM.1-.85h.4v1.7h-.4zM1.1-.85h.4v1.7h-.4z"/></g>`).join('');
/** Tytuł z wyciętych liter, każda na swoim skrawku (NAKLEJKI.md, zasada 10); szerokości liter z kroju strony. */
function titleSvg(R: FlatRegion) {
  const c = document.createElement('canvas').getContext('2d')!;
  c.font = 'italic 600 90px "Bodoni Moda", Georgia, serif';
  let x = R.frame[0] + 2;
  const y = R.frame[1] + 12;
  return `<g class="fm-title">${[...R.name].map((ch, i) => {
    const w = c.measureText(ch).width / 10, cx = x + w / 2, a = [-3, 2, -1.5, 3, -2.5, 1, 2.5, -2][i % 8];
    x += w + 1.6;
    return `<g transform="translate(${cx.toFixed(2)} ${y}) rotate(${a})"><g filter="url(#fm-paper)"><path fill="#fbf3df" d="M${(-w / 2 - 0.8).toFixed(2)}-6L${(w / 2 + 0.9).toFixed(2)}-5.6 ${(w / 2 + 0.6).toFixed(2)} 3.2 ${(-w / 2 - 0.6).toFixed(2)} 3z"/></g><text y="1.6" text-anchor="middle">${esc(ch)}</text></g>`;
  }).join('')}</g>`;
}
/** Łebek szpilki na prawdziwym punkcie miejsca (NAKLEJKI.md, zasada 8): zamiast pustego kółka. */
const pinHead = (x: number, y: number, k: number, edge = true) => `<g filter="url(#${edge ? 'fm-stickC' : 'fm-paper'})"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${1.15 * k}" fill="#b8372a"/><circle cx="${(x - 0.35 * k).toFixed(1)}" cy="${(y - 0.4 * k).toFixed(1)}" r="${0.38 * k}" fill="#ffe6dc" opacity=".8"/></g>`;

/** PROTOTYP lupy: [lon, lat] → km mapy względem środka wycinka (skala r / span). */
function insetPt(ins: NonNullable<FlatRegion['inset']>, [lon, lat]: number[]): [number, number] {
  const kx = 111.32 * Math.cos((ins.center[1] * Math.PI) / 180), f = ins.r / ins.span;
  return [(lon - ins.center[0]) * kx * f, -(lat - ins.center[1]) * 110.99 * f];
}
/** PROTOTYP lupy: okrągły wycinek z planem miasta (papier, rzeka, dzielnice), linia do punktu miasta. */
function insetSvg(R: FlatRegion, cityPt: [number, number], k: number) {
  const ins = R.inset!, [ox, oy] = add(cityPt, ins.off), r = ins.r;
  const P = (ll: number[]) => { const [x, y] = insetPt(ins, ll); return [ox + x, oy + y]; };
  const river = 'M' + ins.river.map((ll) => P(ll).map((v) => v.toFixed(2)).join(' ')).join('L');
  // linia od miasta do krawędzi wycinka
  const dx = cityPt[0] - ox, dy = cityPt[1] - oy, d = Math.hypot(dx, dy), ex = ox + (dx / d) * r, ey = oy + (dy / d) * r;
  const labels = ins.labels.map(([t, lon, lat]) => { const [x, y] = P([lon, lat]); return `<text class="ins-area" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="font-size:${2.6 * k}px">${esc(t)}</text>`; }).join('');
  return `<g class="fm-inset"><path class="lead" d="M${cityPt[0].toFixed(1)} ${cityPt[1].toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}"/>
    <circle cx="${cityPt[0].toFixed(1)}" cy="${cityPt[1].toFixed(1)}" r="${2.2 * k}" fill="none" stroke="#fbf4e4" stroke-width="${0.5 * k}"/>
    <g filter="url(#fm-stickC)"><circle cx="${ox}" cy="${oy}" r="${r + 1.6 * k}" fill="#fbf4e4"/><circle cx="${ox}" cy="${oy}" r="${r}" fill="#efe2c2"/></g>
    <clipPath id="fm-ins-clip"><circle cx="${ox}" cy="${oy}" r="${r}"/></clipPath>
    <g clip-path="url(#fm-ins-clip)">
      ${[...Array(9)].map((_, i) => `<path d="M${ox - r} ${oy - r + i * r / 4}h${2 * r}M${ox - r + i * r / 4} ${oy - r}v${2 * r}" stroke="#d9c79f" stroke-width="${0.25 * k}" fill="none"/>`).join('')}
      <path d="${river}" stroke="#4f8fa6" stroke-width="${3.2 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${river}" stroke="#86b9c9" stroke-width="${1.4 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      ${labels}
    </g>
    <circle cx="${ox}" cy="${oy}" r="${r}" fill="none" stroke="#76604a" stroke-width="${0.7 * k}"/>
    <g transform="rotate(-2 ${ox} ${oy - r})" filter="url(#fm-stickC)"><rect class="lbl-bg" x="${ox - 15 * k}" y="${oy - r - 5.6 * k}" width="${30 * k}" height="${7.6 * k}" rx="${k}"/>
      <text class="lbl" x="${ox}" y="${oy - r - 0.2 * k}" text-anchor="middle">${esc(ins.title)}</text></g></g>`;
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
    const ins = R.inset, ia = ins?.at[t.id];
    const at = ins && ia ? add(add(cityPt, ins.off), insetPt(ins, ia)) : add(cityPt, s.stamp);
    stamps.push({ tag: T[t.id], id: t.id, at, dish: s.dish ?? t.dishes?.[0], glyph: s.glyph, short: s.short ?? shortName(t) });
  }
  return { spots, stamps, city: { vig: R.cityVig, at: add(cityPt, R.cityOff), pt: cityPt, name: REGION_CAPITALS[R.code].name } };
}

/** Mapa SVG i prostokąty miejsc (jednostki mapy, km). */
function buildMap(R: FlatRegion, L: FlatLayout, dio = false) {
  // ?dio: winiety, taśma, szpilki i tytuł dioramy; układ miejsc i karteczki z pieczątkami bez zmian
  const vigs = dio ? { ...R.vig, ...R.dio?.vig } : R.vig;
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
    const stamps = ds.map((d, i) => stampSvg(d, cx(i), cy, sr, `${id}-${i}`)).join('');
    places += `<g class="fm-pl" data-tag="${tag}">${g}${svg}${stamps}</g>`;
    const rv = [ax - VIG_W / 2, top - 2, ax + VIG_W / 2, lb], rl = [left, ly - 6 * k, left + w, lb];
    hits.push({ tag, rects: [rv, rl], box: [Math.min(rv[0], rl[0]), rv[1], Math.max(rv[2], rl[2]), rl[3]] });
  }
  // stolica: winieta miasta (bez tagu) i miejsca w niej jako pieczątki obok
  const { at: [cx, cy], pt: cityPt } = L.city;
  let city = sticker(vigs[L.city.vig], `translate(${(cx - VIG_W / 2).toFixed(2)} ${(cy - VH2).toFixed(2)}) scale(${VS})`, 'fm-stickV');
  city += pinHead(cityPt[0], cityPt[1], k);
  city += label(cx, cy + VH2 + 5.6 * k, L.city.name, undefined, k, 0, dio).svg;
  if (R.inset) places += insetSvg(R, cityPt, k);
  for (const { tag, id, at: [sx, sy], dish: d, glyph, short } of L.stamps) {
    const pic = glyph ? glyphSvg(glyph, sx, sy, 4.8 * k) : d ? stampSvg(d, sx, sy, 4.8 * k, id) : '';
    const lead = R.inset ? '' : `<path class="lead" d="M${cityPt[0].toFixed(1)} ${(cityPt[1] + 1).toFixed(1)}L${sx.toFixed(1)} ${(sy - 5 * k).toFixed(1)}"/>`;
    if (R.stampCards) {
      // karteczka z podpisem pod pieczątką (jak miejsca na mapie), pieczątka stoi na jej górnej krawędzi
      const ly = sy + 9.6 * k, { svg, w } = label(sx, ly, short, undefined, k, 0, dio);
      places += `<g class="fm-pl fm-st" data-tag="${tag}">${lead}${svg}${pic}</g>`;
      hits.push({ tag, rects: [[sx - Math.max(w / 2, 5 * k), sy - 5 * k, sx + Math.max(w / 2, 5 * k), ly + 2.4 * k]], circle: [sx, sy, 6.5 * k], box: [sx - 22 * k, sy - 26 * k, sx + 22 * k, sy + 16 * k] });
      continue;
    }
    places += `<g class="fm-pl fm-st" data-tag="${tag}">${lead}
      ${pic}<text class="stl" x="${sx.toFixed(1)}" y="${(sy + 8.6 * k).toFixed(1)}" text-anchor="middle">${esc(short)}</text></g>`;
    hits.push({ tag, rects: [[sx - 7 * k, sy + 5 * k, sx + 7 * k, sy + 10 * k]], circle: [sx, sy, 6.5 * k], box: [sx - 22 * k, sy - 26 * k, sx + 22 * k, sy + 16 * k] });
  }
  const A = GEO.areas, marks = GEO.marks;
  const txt = (names: string[] | undefined, cls: string, up = false) => (names ?? []).map((a) => { const p = A[a];
    return p ? `<text class="${cls}" x="${p[0]}" y="${p[1]}" text-anchor="middle">${esc(up ? a.toUpperCase() : a)}</text>` : ''; }).join('');
  const area = txt(R.areas, 'area') + txt(R.outAreas, 'area out') + txt(R.seas, 'area seaname', true);
  const towns = Object.entries(R.towns).map(([key, n]) => { const p = marks[key]; if (!p) return ''; const [x, y] = p, left = R.townsLeft?.includes(key);
    return `${dio ? pinHead(x, y, k, false) : `<circle cx="${x}" cy="${y}" r="${0.75 * k}" fill="#2a1c12"/>`}<text class="town" x="${x + (left ? -1 : 1) * (dio ? 2 : 1.6) * k}" y="${y + 1.1 * k}" text-anchor="${left ? 'end' : 'start'}">${esc(n)}</text>`; }).join('');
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
  <g class="fm-city">${city}</g>${places}</svg>`;
  return { svg, hits };
}

/** Rożen na mapie: obrót wokół osi to spłaszczanie w pionie, ze stroną skóry (spit-a) i mięsa (spit-b). */
interface Spit { el: SVGGElement; cx: number; cy: number; a: number; per: number; ph: number; sa: HTMLElement | null; sb: HTMLElement | null }
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
// ?noanim: bez ruchu (flaga pomiarowa, zostaje; pozostałe flagi testu w Firefoksie usunięto w B-107, D-040)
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
 *  w stylu dioramy (canvas.ts, B-056; na razie tylko Sardynia pod ?render=canvas), bez tego SVG jak dotąd;
 *  `dio`: to samo SVG w stylu dioramy (?dio, dio-paint.ts), tylko regiony z `R.dio` i bez sąsiadów */
export const flatBoard = (R: FlatRegion, canvas = false, dio = false) => (cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}) => createFlatBoard(R, cv, city, opts, canvas, dio && !canvas);

function createFlatBoard(R0: FlatRegion, cv: HTMLCanvasElement, city: City, opts: { night?: boolean } = {}, canvas = false, dio = false): Board {
  // diorama: winiety odrobinę większe, bo są główną ozdobą mapy (jak w canvas.ts, vigSize)
  const R = dio ? { ...R0, vigW: (R0.vigW ?? 26) * 1.12 } : R0;
  const { VX, VY, VW, VH } = metrics(R), SPOTS = R.spots, frame = R.frame;
  const W = Math.round(VW * U), H = Math.round(VH * U);
  cv.width = W; cv.height = H;
  const TAGS: (TagInfo | null)[] = [null, ...city.tags];
  const known: Record<string, number> = {};
  TAGS.forEach((t, i) => { if (t) known[t.id] = i; });
  const T = new Proxy(known, { get: (o, k) => o[k as string] ?? 0 });
  const lay = layoutOf(R, TAGS, known);
  const { svg, hits } = buildMap(R, lay, dio);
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
    if (TEST_Q.has('noanim')) wrap.querySelectorAll<SVGElement>('*').forEach((e) => (e.style.animation = 'none'));
    stage.append(wrap);
    // filtry naklejek i cieni jako zwykły rysunek (unfilter.ts)
    // spód mapy (morze, arkusze z cieniami, granica: grupa .fm-base) jako obraz, przeliczany tylko po zatrzymaniu (base.ts)
    const base = createBase(wrap.querySelector<SVGSVGElement>('svg.fm-map')!, wrap, stage, [VX, VY, VW, VH], dio ? dioPainter(R) : undefined);
    unfilter(wrap);
    // ruch winiet we własnych warstwach nad mapą (motion.ts): w WebKicie odświeżał całe SVG mapy w każdej klatce
    if (!still()) liftMotion(wrap.querySelector<SVGSVGElement>('svg.fm-map')!, wrap);
    // ziarno papieru i nocna zasłona na cały obszar mapy (także morze poza płótnem), pod nazwą miasta i przyciskami
    const paper = document.createElement('div');
    paper.className = 'fm-paper';
    paper.innerHTML = `<div class="fm-grain" style="background-image:url(${grainUrl()})"></div><div class="fm-veil"></div>${dio ? '<div class="fm-light"></div><div class="fm-frame"></div>' : ''}`;
    stagewrap?.classList.toggle('fm-dio-on', dio);
    stage.after(paper);
    // Przybliżanie zmienia szerokość płótna co klatkę. Nakładka nie zmienia wtedy rozmiaru (to rysowałoby całe SVG
    // z filtrami od nowa w każdej klatce), tylko skaluje się transformacją jak gotowy obraz; ostro, w nowym rozmiarze,
    // rysuje się dopiero, gdy płótno przez SETTLE ms stoi (pomiar 12 grudnia 2026: przy przybliżaniu kółkiem GPU
    // 770–820 → ok. 165 ms na sekundę, płynność 45–54 → 60 klatek, wolne klatki 10–26% → 0).
    // Pojedyncza zmiana (przycisk ZOOM IN / OUT skacze od razu do 2×, zmiana okna) rysuje się od razu: skalowanie
    // obrazu dałoby tylko rozmycie i SETTLE ms czekania. Obraz skaluje się dopiero, gdy zmiany idą seriami (kółko,
    // gładzik, dwa palce, płynne przybliżanie do miejsca), czyli następna przychodzi przed upływem BURST ms.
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
        wrap.remove(); paper.remove(); stage.classList.remove('fm-stage'); stagewrap?.classList.remove('fm-sea', 'fm-dio-on');
      },
    };
  }
  const px = (b: number[]): [number, number, number, number] => [(b[0] - VX) * U, (b[1] - VY) * U, (b[2] - VX) * U, (b[3] - VY) * U];
  // kursor ręki nad miejscem (board.signAt nic nie zwraca, więc capitals/index.ts zostawia kursor domyślny)
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !card.isOpen()) cv.style.cursor = layer.tagAt(e.clientX, e.clientY) ? 'pointer' : ''; };
  cv.addEventListener('pointermove', onMove);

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
  const card = createFlatCard(R, TAGS, {
    place: () => {
      const phone = !!cv.closest('.cp-strip');
      return { parent: phone ? cp ?? document.body : document.body, phone };
    },
    shown(open) {
      cp?.classList.toggle('fm-card-open', open);
      layer.pause?.(open);
      cardOpen = open;
      if (open) { cancelAnimationFrame(raf); raf = 0; } else { collect(); if (!raf) spin(performance.now()); }
    },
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
  const me = { openCard: card.open, syncCard: (tag: number) => { if (card.isOpen() && tag !== card.tag()) card.drop(); } };
  current = me;

  let hl = 0;
  return {
    size: [W, H], tags: TAGS, T,
    destroy() {
      card.destroy(); cancelAnimationFrame(raf);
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
