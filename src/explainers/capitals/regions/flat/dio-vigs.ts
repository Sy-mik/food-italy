// Winiety dioramy osobno od map regionów: domyślne w regionach z oprawą (DECOR w demo-flags.ts), z ?dio=off się nie wczytują.
import type { FlatRegion } from './region';

const LOAD: Record<string, () => Promise<{ VIG_DIO: Record<string, string> }>> = {
  '01': () => import('./piemonte-dio'), '02': () => import('./aosta-dio'), '03': () => import('./lombardia-dio'), '04': () => import('./trentino-dio'), '05': () => import('./veneto-dio'), '06': () => import('./friuli-dio'), '07': () => import('./liguria-dio'), '08': () => import('./emilia-dio'), '09': () => import('./toscana-dio'), '10': () => import('./umbria-dio'), '11': () => import('./marche-dio'), '12': () => import('./lazio-dio'), '13': () => import('./abruzzo-dio'),
  '14': () => import('./molise-dio'), '15': () => import('./campania-dio'), '16': () => import('./puglia-dio'), '17': () => import('./basilicata-dio'), '18': () => import('./calabria-dio'), '19': () => import('./sicilia-dio'), '20': () => import('./art-dio'),
};
/** region z winietami dioramy w `dio.vig`; region bez dioramy wraca bez zmian */
export async function withDio(R: FlatRegion): Promise<FlatRegion> {
  const m = await LOAD[R.code]?.();
  return m ? { ...R, dio: { ...R.dio, vig: m.VIG_DIO } } : R;
}
