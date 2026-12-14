// Wspólne geodane i projekcja mapy Włoch. Bez wiedzy o daniach i winach, więc korzysta z nich każda strona
// (docs/PLAN-WINA.md, krok 0): granice regionów i prowincji ISTAT z public/data, projekcja, „środek” obszaru.
import { geoArea, geoConicConformal, type GeoProjection } from 'd3-geo';
import { feature, mesh, neighbors } from 'topojson-client';
import polylabel from 'polylabel';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';

export type RegionProps = { reg_istat_code: string; reg_name: string };
export type ProvProps = RegionProps & { prov_istat_code: string; prov_acr: string; prov_name: string };
export type Geo<P> = Feature<Polygon | MultiPolygon, P>;

/** Stożkowa konforemna dopasowana do Włoch. Skalę i przesunięcie ustawia potem `fitExtent`. */
export const createProjection = (): GeoProjection => geoConicConformal().parallels([38, 44]).rotate([-12.5, 0]);

export const loadTopo = (name: string) => fetch(`${import.meta.env.BASE_URL}data/${name}.topo.json`).then((r) => r.json());

/** Regiony, siatka granic między nimi i cztery odcienie lądu (--land-1…4) dobrane tak, żeby sąsiednie regiony się różniły. */
export async function loadRegions() {
  const topo = await loadTopo('regions');
  const regions = (feature(topo, topo.objects.regions) as unknown as FeatureCollection<Polygon | MultiPolygon, RegionProps>).features;
  const landTint: number[] = [];
  neighbors(topo.objects.regions.geometries).forEach((ns: number[], i: number) => {
    const used = new Set(ns.filter((j) => j < i).map((j) => landTint[j]));
    landTint[i] = [1, 2, 3, 4].find((c) => !used.has(c)) ?? 1;
  });
  const borders = mesh(topo, topo.objects.regions, (a: any, b: any) => a !== b);
  return { regions, borders, landTint };
}

/** Prowincje i siatka granic między prowincjami tego samego regionu (granice regionów rysuje się osobno). */
export async function loadProvinces() {
  const t = await loadTopo('provinces');
  const provinces = (feature(t, t.objects.provinces) as unknown as FeatureCollection<Polygon | MultiPolygon, ProvProps>).features;
  const provincesMesh = mesh(t, t.objects.provinces, (a: any, b: any) => a !== b && a.properties.reg_istat_code === b.properties.reg_istat_code);
  /** ta sama siatka tylko w regionach, dla których `keep(kod ISTAT regionu)` (pilot ?seamless rysuje Sardynię osobno) */
  const meshWhere = (keep: (reg: string) => boolean) =>
    mesh(t, t.objects.provinces, (a: any, b: any) => a !== b && a.properties.reg_istat_code === b.properties.reg_istat_code && keep(a.properties.reg_istat_code));
  return { provinces, provincesMesh, meshWhere };
}

/** Największy wielokąt danego obszaru — by centroid nie „uciekał” w stronę wysp. */
export function mainland<P>(f: Geo<P>): Feature<Polygon, P> {
  if (f.geometry.type === 'Polygon') return f as Feature<Polygon, P>;
  let best = f.geometry.coordinates[0];
  let bestA = -1;
  for (const c of f.geometry.coordinates) {
    const a = geoArea({ type: 'Polygon', coordinates: c });
    if (a > bestA) { bestA = a; best = c; }
  }
  return { ...f, geometry: { type: 'Polygon', coordinates: best } };
}

/** Punkt najgłębiej wewnątrz obszaru (w pikselach) — centroid regionów w kształcie łuku (np. Liguria) wypada w morzu.
 *  Wyniki są w pamięci podręcznej; po zmianie projekcji (fitExtent) trzeba wywołać `clear()`. */
export function createInterior(projection: GeoProjection) {
  const cache = new Map<string, [number, number]>();
  const interior = <P>(key: string, f: Geo<P>): [number, number] => {
    if (!cache.has(key)) {
      const rings = mainland(f).geometry.coordinates.map((ring) => ring.map((c) => projection(c as [number, number])!));
      const p = polylabel(rings, 0.5);
      cache.set(key, [p[0], p[1]]);
    }
    return cache.get(key)!;
  };
  return Object.assign(interior, { clear: () => cache.clear() });
}
