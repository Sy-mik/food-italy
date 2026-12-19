// Mała mapa trasy planera (B-083): regiony z granic ISTAT w tej samej projekcji co mapa główna, miasta w kolejności dni
// połączone linią. Bez kafli i zewnętrznych map. Miasto stawiamy (docs/PLAN-PLANER.md):
// 0) w środku dokładnych współrzędnych lokali gminy (`coords` w data/places), 1) w stolicy regionu (src/region-capitals.ts), 2) w miejscu dania z tego regionu, które ma `place` równe gminie
// i `coords`, 3) w punkcie najgłębiej wewnątrz prowincji lokalu (przybliżenie, podpisane pod mapą).
import { geoPath } from 'd3-geo';
import type { Feature } from 'geojson';
import { createInterior, createProjection, loadProvinces, loadRegions, type Geo, type ProvProps, type RegionProps } from '../map/geo';
import { REGION_CAPITALS } from '../region-capitals';
import { dishesByRegion } from '../data';
import { cityName, regionName } from '../strings';
import { placeRegions, places } from '../places';

/** Przystanek trasy: miasto i pierwszy dzień w nim (numer w kółku, jak na liście dni). */
export interface Stop { town: string; code: string; province: string; day: number }

const W = 400, H = 300, PAD = 28;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

let regionsP: Promise<Geo<RegionProps>[]> | null = null;
let provincesP: Promise<Geo<ProvProps>[]> | null = null;
const regionsGeo = () => (regionsP ??= loadRegions().then((r) => r.regions));
// granice prowincji pobiera już mapa główna, więc zwykle są w pamięci przeglądarki
const provincesGeo = () => (provincesP ??= loadProvinces().then((p) => p.provinces));

/** [lon, lat] miasta z danych w repo, albo null, gdy trzeba sięgnąć po środek prowincji. */
function townCoords(s: Stop): [number, number] | null {
  // lokale z dokładnymi coords (bez coordsApprox): środek ich punktów
  const at = places.filter((p) => p.status === 'open' && p.comune === s.town && p.province === s.province && p.coords && !p.coordsApprox).map((p) => p.coords!);
  if (at.length) return [at.reduce((a, c) => a + c[0], 0) / at.length, at.reduce((a, c) => a + c[1], 0) / at.length];
  const cap = REGION_CAPITALS[s.code];
  if (cap && cap.name === s.town) return cap.coords;
  const d = dishesByRegion(s.code).find((x) => x.place === s.town && x.coords);
  return d?.coords ?? null;
}

/** Czy któreś miasto stoi tylko w przybliżeniu (środek prowincji): wtedy podpis pod mapą o tym mówi. */
export const anyApprox = (stops: Stop[]) => stops.some((s) => !townCoords(s));

/** Rysuje mapę do `host` (zastępuje zawartość). Bez trasy: całe Włochy z regionami, w których są lokale. */
export async function drawRoute(host: HTMLElement, codes: string[], stops: Stop[]) {
  const regions = await regionsGeo();
  const need = stops.some((s) => !townCoords(s));
  const provinces = need ? await provincesGeo().catch(() => [] as Geo<ProvProps>[]) : [];
  if (!host.isConnected) return;
  const chosen = new Set(codes);
  const offered = new Set(placeRegions.map((r) => r.code));
  const focus = codes.length ? regions.filter((r) => chosen.has(r.properties.reg_istat_code)) : regions;
  const projection = createProjection().fitExtent([[PAD, PAD], [W - PAD, H - PAD]], { type: 'FeatureCollection', features: focus } as any);
  const path = geoPath(projection);
  const interior = createInterior(projection);
  const pt = (s: Stop): [number, number] | null => {
    const c = townCoords(s);
    if (c) return projection(c) as [number, number];
    const prov = provinces.find((p) => p.properties.prov_acr === s.province);
    return prov ? interior(s.province, prov) : null;
  };
  const cls = (r: Geo<RegionProps>) => {
    const c = r.properties.reg_istat_code;
    return chosen.has(c) ? 'pm-land pm-chosen' : !codes.length && offered.has(c) ? 'pm-land pm-offered' : 'pm-land';
  };
  // przystanki z miejscem na mapie (kolejne dni w jednym mieście index.ts scala już w jeden przystanek)
  const pts = stops.map((s) => ({ s, p: pt(s) })).filter((x): x is { s: Stop; p: [number, number] } => !!x.p);
  const line = pts.length > 1 ? `<path class="pm-route" d="M${pts.map((x) => x.p.map((v) => v.toFixed(1)).join(',')).join('L')}"/>` : '';
  // Kółka, które zachodziłyby na wcześniejsze (Genova i Recco), odsuwamy: najpierw od kółka, na które wchodzą, potem
  // w kolejnych kierunkach co 45°, o 22–40 px, i łączymy cienką linią z kropką w prawdziwym miejscu. Każdy numer dnia
  // jest widoczny, a linia trasy dalej biegnie przez prawdziwe miejsca.
  const R = 9, GAP = 2 * R + 2;
  const placed: [number, number][] = [];
  const free = (c: [number, number]) => c[0] >= R && c[0] <= W - R && c[1] >= R && c[1] <= H - R && placed.every((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) >= GAP);
  const centers = pts.map(({ p }) => {
    let c: [number, number] = p;
    if (!free(c)) {
      const near = placed.reduce((a, o) => (Math.hypot(o[0] - p[0], o[1] - p[1]) < Math.hypot(a[0] - p[0], a[1] - p[1]) ? o : a), placed[0] ?? p);
      const base = Math.hypot(p[0] - near[0], p[1] - near[1]) > 0.5 ? Math.atan2(p[1] - near[1], p[0] - near[0]) : -Math.PI / 2;
      search: for (const d of [22, 30, 40]) for (let k = 0; k < 8; k++) {
        const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 4);
        const t: [number, number] = [p[0] + d * Math.cos(a), p[1] + d * Math.sin(a)];
        if (free(t)) { c = t; break search; }
      }
    }
    placed.push(c);
    return c;
  });
  const leaders = pts.map(({ p }, i) => {
    const c = centers[i];
    if (c === p) return '';
    return `<line class="pm-leader" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${c[0].toFixed(1)}" y2="${c[1].toFixed(1)}"/><circle class="pm-spot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5"/>`;
  }).join('');
  // kółka na wierzchu, podpisy pod nimi; podpis staje po prawej, po lewej, nad albo pod kółkiem, gdzie nie zachodzi na
  // inne kółko ani podpis (Genova i Recco leżą tuż obok siebie). Gdy nigdzie się nie mieści, zostaje samo kółko:
  // nazwa i tak jest na liście dni.
  type Box = [number, number, number, number];
  const boxes: Box[] = centers.map((p) => [p[0] - 10, p[1] - 10, p[0] + 10, p[1] + 10]);
  const hit = (b: Box) => b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H || boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const labels = pts.map(({ s }, i) => {
    const p = centers[i], town = cityName(s.town);
    const w = town.length * 7.2 + 4, h = 15;
    // najpierw po bokach i nad/pod kółkiem, potem na ukos (róg kółka), potem dalej od kółka
    const tries: [Box, number, number, string][] = [];
    for (const g of [11, 19, 27]) {
      tries.push(
        [[p[0] + g, p[1] - h / 2, p[0] + g + w, p[1] + h / 2], g + 1, 0, 'start'],
        [[p[0] - g - w, p[1] - h / 2, p[0] - g, p[1] + h / 2], -g - 1, 0, 'end'],
        [[p[0] - w / 2, p[1] - g - h, p[0] + w / 2, p[1] - g], 0, -g - 8, 'middle'],
        [[p[0] - w / 2, p[1] + g, p[0] + w / 2, p[1] + g + h], 0, g + 8, 'middle'],
        [[p[0] + g - 4, p[1] - g - h + 4, p[0] + g - 4 + w, p[1] - g + 4], g - 3, -g - 4, 'start'],
        [[p[0] + g - 4, p[1] + g - 4, p[0] + g - 4 + w, p[1] + g - 4 + h], g - 3, g + 4, 'start'],
        [[p[0] - g + 4 - w, p[1] - g - h + 4, p[0] - g + 4, p[1] - g + 4], -g + 3, -g - 4, 'end'],
        [[p[0] - g + 4 - w, p[1] + g - 4, p[0] - g + 4, p[1] + g - 4 + h], -g + 3, g + 4, 'end'],
      );
    }
    const ok = tries.find(([b]) => !hit(b));
    if (!ok) return '';
    boxes.push(ok[0]);
    return `<text class="pm-town" x="${(p[0] + ok[1]).toFixed(1)}" y="${(p[1] + ok[2]).toFixed(1)}" dy="0.35em" text-anchor="${ok[3]}">${esc(town)}</text>`;
  }).join('');
  const marks = centers.map((p, i) => `<g class="pm-stop" transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"><circle r="9"/><text class="pm-no" dy="0.35em">${pts[i].s.day}</text></g>`).join('');
  const label = codes.length ? `Route map: ${stops.map((s) => cityName(s.town)).join(', then ')}` : `Map of Italy with the regions you can plan: ${[...offered].map(regionName).join(', ')}`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <rect class="pm-sea" width="${W}" height="${H}"/>
    ${regions.map((r) => `<path class="${cls(r)}" d="${path(r as Feature) ?? ''}"/>`).join('')}
    ${line}${leaders}${labels}${marks}</svg>`;
}
