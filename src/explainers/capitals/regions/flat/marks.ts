// Znaki miejsc na mapie z papieru (układ, karteczki z podpisem, pieczątki dań, lupa miasta): wspólne dla planszy (index.ts)
// i naklejek w kamerze mapy kraju (src/map/seamless.ts). Osobny plik, żeby mapa kraju nie wczytywała kodu planszy.
import { dishes, ICONS, iconFor } from '../../../../data';
import { illustrationFor } from '../../../../illustrations';
import { REGION_CAPITALS } from '../../../../region-capitals';
import { PLOT_WHERE } from '../../plot-geo';
import type { TagInfo } from '../../engine';
import type { FlatLayout, FlatRegion, SpotLayout, StampLayout } from './region';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const add = (a: number[], b: number[]): [number, number] => [a[0] + b[0], a[1] + b[1]];
/** Kadr i miary mapy regionu: viewBox, punkt (długość, szerokość) → km mapy (północ u góry), wielkość winiety. */
export function metrics(R: FlatRegion) {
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
export function stampSvg(id: string, x: number, y: number, r: number, uid: string, filter = 'fm-stickC') {
  const d = byDish(id);
  if (!d) return '';
  const ri = r * 0.74, illo = illustrationFor(id);
  const pic = illo
    ? `<image href="${illo}" x="${x - ri}" y="${y - ri}" width="${ri * 2}" height="${ri * 2}" clip-path="url(#fm-cp-${uid})" preserveAspectRatio="xMidYMid slice"/>`
    : `<svg x="${x - ri * 0.8}" y="${y - ri * 0.8}" width="${ri * 1.6}" height="${ri * 1.6}" viewBox="0 0 64 64">${ICONS.get(iconFor(d)) ?? ''}</svg>`;
  return `<g filter="url(#${filter})"><circle cx="${x}" cy="${y}" r="${r}" fill="var(--cat-${d.category})"/>
    <clipPath id="fm-cp-${uid}"><circle cx="${x}" cy="${y}" r="${ri}"/></clipPath><circle cx="${x}" cy="${y}" r="${ri}" fill="#fbf4e4"/>${pic}</g>`;
}
/** Pieczątka miejsca bez dania (osteria, okienko z winem, tratturo): pierścień i rysunek `glyph` (SVG 20 × 20). */
function glyphSvg(glyph: string, x: number, y: number, r: number, filter = 'fm-stickC') {
  return `<g filter="url(#${filter})"><circle cx="${x}" cy="${y}" r="${r}" fill="#76604a"/><circle cx="${x}" cy="${y}" r="${r * 0.74}" fill="#fbf4e4"/>
    <svg class="vig" x="${x - r * 0.6}" y="${y - r * 0.6}" width="${r * 1.2}" height="${r * 1.2}" viewBox="0 0 20 20">${glyph}</svg></g>`;
}
/** Podpis miejsca na papierowej karteczce; `n` pieczątek dań leży na samej karteczce, na prawo od tekstu. Tekst stoi
 *  pod winietą, a karteczka rośnie w prawo i w dół (górna krawędź jak bez pieczątek, żeby nie wchodziła na własną winietę), tam gdzie dawniej stały pieczątki obok niej: ustawienia regionów
 *  (off) są dobrane do tego miejsca. Zwraca lewą krawędź i szerokość karteczki oraz środki pieczątek (cx, cy). */
export function label(x: number, y: number, text: string, sub?: string, k = 1, n = 0, tape = false, filter = 'fm-stickC') {
  const tw = Math.max(text.length * (n ? 2.8 : 2.55) + 6, sub ? sub.length * 1.7 + 5 : 0) * k, sd = 9.4 * k, w = tw + (n ? n * sd + 0.4 * k : 0);
  const h0 = (sub ? 10.4 : 7.2) * k, h = n ? Math.max(h0, 10.6 * k) : h0, top = y - 5.2 * k, left = x - tw / 2, tx = x, dy = (h - h0) / 2; // dy: tekst na środku wyższej karteczki z pieczątkami
  return { left, w, bottom: top + h, cy: top + h / 2, cx: (i: number) => left + tw + 4.7 * k + i * sd, svg: `<g transform="rotate(${(text.length % 3) - 1.2} ${x} ${y})" filter="url(#${filter})"><rect class="lbl-bg" x="${left}" y="${top}" width="${w}" height="${h}" rx="${k}"/><text class="lbl" x="${tx}" y="${y + dy}" text-anchor="middle">${esc(text)}</text>${sub ? `<text class="lbl2" x="${tx}" y="${y + dy + 3.9 * k}" text-anchor="middle">${esc(sub)}</text>` : ''}</g>${tape ? tapeSvg(left, top, w, k) : ''}` };
}
/** Dwa paski taśmy w górnych rogach karteczki (NAKLEJKI.md, zasada 7), przekrzywione w przeciwne strony. */
const tapeSvg = (left: number, top: number, w: number, k: number) => [[left + 0.8 * k, -28], [left + w - 0.8 * k, 26]].map(([x, a]) => `<g transform="translate(${x.toFixed(2)} ${(top + 0.5 * k).toFixed(2)}) rotate(${a}) scale(${k})"><path fill="#e8ce96" fill-opacity=".85" d="M-2.3-.85h4.6v1.7h-4.6z"/><path fill="#b8553a" fill-opacity=".35" d="M-1.9-.85h.4v1.7h-.4zM-.9-.85h.4v1.7h-.4zM.1-.85h.4v1.7h-.4zM1.1-.85h.4v1.7h-.4z"/></g>`).join('');
/** PROTOTYP lupy: [lon, lat] → km mapy względem środka wycinka (skala r / span). */
function insetPt(ins: NonNullable<FlatRegion['inset']>, [lon, lat]: number[]): [number, number] {
  const kx = 111.32 * Math.cos((ins.center[1] * Math.PI) / 180), f = ins.r / ins.span;
  return [(lon - ins.center[0]) * kx * f, -(lat - ins.center[1]) * 110.99 * f];
}
/** PROTOTYP lupy: okrągły wycinek z planem miasta (papier, rzeka, dzielnice), linia do punktu miasta. */
export function insetSvg(R: FlatRegion, cityPt: [number, number], k: number, filter = 'fm-stickC', clip = 'fm-ins-clip') {
  const ins = R.inset!, [ox, oy] = add(cityPt, ins.off), r = ins.r;
  const P = (ll: number[]) => { const [x, y] = insetPt(ins, ll); return [ox + x, oy + y]; };
  const river = 'M' + ins.river.map((ll) => P(ll).map((v) => v.toFixed(2)).join(' ')).join('L');
  // linia od miasta do krawędzi wycinka
  const dx = cityPt[0] - ox, dy = cityPt[1] - oy, d = Math.hypot(dx, dy), ex = ox + (dx / d) * r, ey = oy + (dy / d) * r;
  const labels = ins.labels.map(([t, lon, lat]) => { const [x, y] = P([lon, lat]); return `<text class="ins-area" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="font-size:${2.6 * k}px">${esc(t)}</text>`; }).join('');
  return `<g class="fm-inset"><path class="lead" d="M${cityPt[0].toFixed(1)} ${cityPt[1].toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}"/>
    <circle cx="${cityPt[0].toFixed(1)}" cy="${cityPt[1].toFixed(1)}" r="${2.2 * k}" fill="none" stroke="#fbf4e4" stroke-width="${0.5 * k}"/>
    <g filter="url(#${filter})"><circle cx="${ox}" cy="${oy}" r="${r + 1.6 * k}" fill="#fbf4e4"/><circle cx="${ox}" cy="${oy}" r="${r}" fill="#efe2c2"/></g>
    <clipPath id="${clip}"><circle cx="${ox}" cy="${oy}" r="${r}"/></clipPath>
    <g clip-path="url(#${clip})">
      ${[...Array(9)].map((_, i) => `<path d="M${ox - r} ${oy - r + i * r / 4}h${2 * r}M${ox - r + i * r / 4} ${oy - r}v${2 * r}" stroke="#d9c79f" stroke-width="${0.25 * k}" fill="none"/>`).join('')}
      <path d="${river}" stroke="#4f8fa6" stroke-width="${3.2 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${river}" stroke="#86b9c9" stroke-width="${1.4 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      ${labels}
    </g>
    <circle cx="${ox}" cy="${oy}" r="${r}" fill="none" stroke="#76604a" stroke-width="${0.7 * k}"/>
    <g transform="rotate(-2 ${ox} ${oy - r})" filter="url(#${filter})"><rect class="lbl-bg" x="${ox - 15 * k}" y="${oy - r - 5.6 * k}" width="${30 * k}" height="${7.6 * k}" rx="${k}"/>
      <text class="lbl" x="${ox}" y="${oy - r - 0.2 * k}" text-anchor="middle">${esc(ins.title)}</text></g></g>`;
}

/** Miejsce stolicy na mapie: pieczątka z podpisem i linią od miasta (w lupie bez linii); `rect`: prostokąt trafienia (km).
 *  `filter` i `uid`: identyfikatory w dokumencie, gdy na jednej mapie jest kilka regionów (src/map/seamless.ts). */
export function trailStamp(R: FlatRegion, { id, at: [sx, sy], dish, glyph, short }: StampLayout, cityPt: [number, number], k: number, { dio = false, filter = 'fm-stickC', uid = id } = {}) {
  const pic = glyph ? glyphSvg(glyph, sx, sy, 4.8 * k, filter) : dish ? stampSvg(dish, sx, sy, 4.8 * k, uid, filter) : '';
  const lead = R.inset ? '' : `<path class="lead" d="M${cityPt[0].toFixed(1)} ${(cityPt[1] + 1).toFixed(1)}L${sx.toFixed(1)} ${(sy - 5 * k).toFixed(1)}"/>`;
  if (R.stampCards) {
    // karteczka z podpisem pod pieczątką (jak miejsca na mapie), pieczątka stoi na jej górnej krawędzi
    const ly = sy + 9.6 * k, { svg, w } = label(sx, ly, short, undefined, k, 0, dio, filter), hw = Math.max(w / 2, 5 * k);
    return { svg: lead + svg + pic, rect: [sx - hw, sy - 5 * k, sx + hw, ly + 2.4 * k] };
  }
  return { svg: `${lead}${pic}<text class="stl" x="${sx.toFixed(1)}" y="${(sy + 8.6 * k).toFixed(1)}" text-anchor="middle">${esc(short)}</text>`, rect: [sx - 7 * k, sy + 5 * k, sx + 7 * k, sy + 10 * k] };
}

/** Gdzie stoją miejsca (km mapy): winiety z podpisami i pieczątki w stolicy. Wspólne dla SVG (buildMap) i Canvas (canvas.ts). */
export function layoutOf(R: FlatRegion, tags: (TagInfo | null)[], T: Record<string, number>): FlatLayout {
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

