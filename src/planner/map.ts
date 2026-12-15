// Mała mapa trasy planera (B-083): regiony z granic ISTAT w tej samej projekcji co mapa główna, miasta w kolejności dni
// połączone linią. Bez kafli i zewnętrznych map. Lokale nie mają współrzędnych, więc miasto stawiamy (docs/PLAN-PLANER.md):
// 1) w stolicy regionu (src/region-capitals.ts), 2) w miejscu dania z tego regionu, które ma `place` równe gminie
// i `coords`, 3) w punkcie najgłębiej wewnątrz prowincji lokalu (przybliżenie, podpisane pod mapą).
import { geoPath } from 'd3-geo';
import type { Feature } from 'geojson';
import { createInterior, createProjection, loadProvinces, loadRegions, type Geo, type ProvProps, type RegionProps } from '../map/geo';
import { REGION_CAPITALS } from '../region-capitals';
import { dishesByRegion } from '../data';
import { regionName } from '../strings';
import { placeRegions } from '../places';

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
  // kółka na wierzchu, podpisy pod nimi; podpis staje po prawej, po lewej, nad albo pod kółkiem, gdzie nie zachodzi na
  // inne kółko ani podpis (Genova i Recco leżą tuż obok siebie). Gdy nigdzie się nie mieści, zostaje samo kółko:
  // nazwa i tak jest na liście dni.
  type Box = [number, number, number, number];
  const boxes: Box[] = pts.map(({ p }) => [p[0] - 10, p[1] - 10, p[0] + 10, p[1] + 10]);
  const hit = (b: Box) => b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H || boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const labels = pts.map(({ s, p }) => {
    const w = s.town.length * 7.2 + 4, h = 15;
    const tries: [Box, number, number, string][] = [
      [[p[0] + 11, p[1] - h / 2, p[0] + 11 + w, p[1] + h / 2], 12, 0, 'start'],
      [[p[0] - 11 - w, p[1] - h / 2, p[0] - 11, p[1] + h / 2], -12, 0, 'end'],
      [[p[0] - w / 2, p[1] - 12 - h, p[0] + w / 2, p[1] - 12], 0, -19, 'middle'],
      [[p[0] - w / 2, p[1] + 12, p[0] + w / 2, p[1] + 12 + h], 0, 19, 'middle'],
    ];
    const ok = tries.find(([b]) => !hit(b));
    if (!ok) return '';
    boxes.push(ok[0]);
    return `<text class="pm-town" x="${(p[0] + ok[1]).toFixed(1)}" y="${(p[1] + ok[2]).toFixed(1)}" dy="0.35em" text-anchor="${ok[3]}">${esc(s.town)}</text>`;
  }).join('');
  const marks = pts.map(({ s, p }) => `<g class="pm-stop" transform="translate(${p[0].toFixed(1)},${p[1].toFixed(1)})"><circle r="9"/><text class="pm-no" dy="0.35em">${s.day}</text></g>`).join('');
  const label = codes.length ? `Route map: ${stops.map((s) => s.town).join(', then ')}` : `Map of Italy with the regions you can plan: ${[...offered].map(regionName).join(', ')}`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <rect class="pm-sea" width="${W}" height="${H}"/>
    ${regions.map((r) => `<path class="${cls(r)}" d="${path(r as Feature) ?? ''}"/>`).join('')}
    ${line}${labels}${marks}</svg>`;
}
